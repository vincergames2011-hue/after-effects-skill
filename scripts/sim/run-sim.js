// node run-sim.js <wrapper.jsx> <result.json> <userStartLine>
// Runs a run-ae wrapper inside the After Effects simulator, like AfterFX.exe -r would.
// Adds {"simulator":{notes,es3Problems}} to the result so Claude knows what was NOT really tested.
"use strict";
const fs = require("fs"), vm = require("vm");
const [wrapperPath, resultPath, userStartArg] = process.argv.slice(2);
const userStart = parseInt(userStartArg || "1", 10);
const { sim } = require("./ae-sim.js");

// ExtendScript sets e.line; emulate it from the V8 stack
Object.defineProperty(Error.prototype, "line", {
    get() { const m = /run\.jsx:(\d+)/.exec(this.stack || ""); return m ? parseInt(m[1], 10) : undefined; },
    configurable: true
});

const code = fs.readFileSync(wrapperPath, "utf8");

// ExtendScript is ES3: flag syntax/APIs that Node accepts but After Effects would reject.
const lines = code.split(/\r?\n/), es3 = [];
const RULES = [
    [/\b(let|const)\s+[A-Za-z_$]/, "let/const (use var)"], [/=>/, "arrow function (use function)"], [/`/, "template literal (use + concatenation)"],
    [/\bclass\s+[A-Z]/, "class syntax"], [/\bJSON\.(parse|stringify)/, "JSON is not built in (use AE.json)"],
    [/\.(forEach|map|filter|reduce|some|every|find|findIndex|includes)\s*\(/, "ES5+ array method (use a for loop)"],
    [/\bObject\.(keys|assign|values|entries|defineProperty|create)\s*\(/, "ES5+ Object method"],
    [/\.(trim|startsWith|endsWith|padStart|repeat)\s*\(/, "ES5+ string method"], [/\.\.\.[A-Za-z_$[]/, "spread syntax"],
    [/\?[^;:?]*:[^;]*\?[^;]*:/, "chained ternary a ? x : b ? y : z (ExtendScript evaluates it wrongly - use if/else)"],
    [/\[\s*[^\]]*\b\w+\s*\]\s*\.indexOf\(|\b(arr|list|layers|items|names|keys|array)\w*\.indexOf\(/i, "Array.indexOf is missing in ExtendScript (string indexOf is fine)"]
];
for (let i = userStart - 1; i < lines.length; i++) {
    const src = lines[i].replace(/\/\/.*$/, "").replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
    for (const [re, msg] of RULES) if (re.test(src)) es3.push({ userLine: i - userStart + 2, problem: msg, code: lines[i].trim().slice(0, 120) });
}

let crashed = null;
try { vm.runInThisContext(code, { filename: "run.jsx" }); }
catch (e) { crashed = e; }

let result;
if (fs.existsSync(resultPath)) result = JSON.parse(fs.readFileSync(resultPath, "utf8"));
else result = { ok: false, error: crashed ? String(crashed) : "no result written", line: crashed ? crashed.line : null, note: "Script failed to compile or crashed outside the wrapper - in real AE this shows as a timeout." };
if (es3.length) { result.ok = false; result.error = (result.error ? result.error + " | " : "") + "ES3 problems: this would fail in real After Effects"; }
result.simulator = { notes: Array.from(new Set(sim.notes)), es3Problems: es3, warning: "Dry run in the AE simulator: API calls, property names, dimensions and logic are checked; pixels and expressions are not." };
fs.writeFileSync(resultPath, JSON.stringify(result));
