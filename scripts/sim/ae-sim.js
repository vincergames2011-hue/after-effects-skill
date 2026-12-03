// After Effects scripting SIMULATOR (Node). A strict model of the AE ExtendScript DOM, used for dry runs
// when After Effects isn't available, and to catch script bugs before touching a real project.
//
// It enforces the errors real AE throws: unknown matchNames, adding a property where AE doesn't allow it,
// setValue on a keyframed property, wrong-length ease arrays, bad key indices, parenting cycles,
// motion blur on cameras/lights, unbalanced undo groups, setting values of the wrong dimension.
// It does NOT render pixels or evaluate expressions (valueAtTime ignores expressions; snapshot writes a
// placeholder PNG). Keyframe interpolation in valueAtTime is linear (easing ignored).
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");

const G = global;
let undoDepth = 0;
function aeErr(msg) { const e = new Error(msg); return e; }

// ---------------- enums ----------------
G.PropertyValueType = { NO_VALUE: 6412, ThreeD_SPATIAL: 6413, ThreeD: 6414, TwoD_SPATIAL: 6415, TwoD: 6416, OneD: 6417, COLOR: 6418, CUSTOM_VALUE: 6419, MARKER: 6420, LAYER_INDEX: 6421, MASK_INDEX: 6422, SHAPE: 6423, TEXT_DOCUMENT: 6424 };
G.PropertyType = { PROPERTY: 6212, INDEXED_GROUP: 6213, NAMED_GROUP: 6214 };
G.KeyframeInterpolationType = { LINEAR: 6612, BEZIER: 6613, HOLD: 6614 };
G.BlendingMode = {}; ["NORMAL", "DISSOLVE", "DARKEN", "MULTIPLY", "COLOR_BURN", "LINEAR_BURN", "DARKER_COLOR", "ADD", "LIGHTEN", "SCREEN", "COLOR_DODGE", "LINEAR_DODGE", "LIGHTER_COLOR", "OVERLAY", "SOFT_LIGHT", "HARD_LIGHT", "LINEAR_LIGHT", "VIVID_LIGHT", "PIN_LIGHT", "HARD_MIX", "DIFFERENCE", "EXCLUSION", "SUBTRACT", "DIVIDE", "HUE", "SATURATION", "COLOR", "LUMINOSITY", "STENCIL_ALPHA", "SILHOUETE_ALPHA", "ALPHA_ADD"].forEach((n, i) => G.BlendingMode[n] = 5212 + i);
G.TrackMatteType = { NO_TRACK_MATTE: 5012, ALPHA: 5013, ALPHA_INVERTED: 5014, LUMA: 5015, LUMA_INVERTED: 5016 };
G.MaskMode = { NONE: 6812, ADD: 6813, SUBTRACT: 6814, INTERSECT: 6815, LIGHTEN: 6816, DARKEN: 6817, DIFFERENCE: 6818 };
G.LightType = { PARALLEL: 4412, SPOT: 4413, POINT: 4414, AMBIENT: 4415 };
G.ParagraphJustification = { LEFT_JUSTIFY: 7413, RIGHT_JUSTIFY: 7414, CENTER_JUSTIFY: 7415, FULL_JUSTIFY_LASTLINE_LEFT: 7416 };
G.ImportAsType = { COMP_CROPPED_LAYERS: 3812, FOOTAGE: 3813, COMP: 3814, PROJECT: 3815 };

const PVT = G.PropertyValueType;
const DIM = { [PVT.ThreeD_SPATIAL]: 3, [PVT.ThreeD]: 3, [PVT.TwoD_SPATIAL]: 2, [PVT.TwoD]: 2, [PVT.OneD]: 1, [PVT.COLOR]: 4 };

// ---------------- small value classes ----------------
G.KeyframeEase = function (speed, influence) {
    if (influence < 0.1 || influence > 100) throw aeErr("KeyframeEase: influence must be between 0.1 and 100 (got " + influence + ")");
    this.speed = speed; this.influence = influence;
};
G.MarkerValue = function (comment) { this.comment = comment || ""; this.duration = 0; };
G.Shape = function () { this.vertices = []; this.inTangents = []; this.outTangents = []; this.closed = true; };
function TextDocument(text) {
    this.text = text; this.fontSize = 36; this.fillColor = [1, 1, 1]; this.applyFill = true; this.font = "ArialMT";
    this.tracking = 0; this.leading = 0; this.autoLeading = true; this.justification = G.ParagraphJustification.LEFT_JUSTIFY;
    this.boxText = false; this.boxTextSize = undefined;
}
TextDocument.prototype.resetCharStyle = function () { this.fontSize = 36; this.tracking = 0; };
TextDocument.prototype.resetParagraphStyle = function () { this.justification = G.ParagraphJustification.LEFT_JUSTIFY; };
G.TextDocument = TextDocument;

// ---------------- files ----------------
class SimFile {
    constructor(p) { this._p = String(p).replace(/^~/, os.homedir()); this.encoding = "UTF-8"; this._buf = null; }
    get fsName() { return path.resolve(this._p); }
    get fullName() { return this.fsName.replace(/\\/g, "/"); }
    get name() { return path.basename(this._p); }
    get exists() { return fs.existsSync(this._p); }
    get length() { return this.exists ? fs.statSync(this._p).size : -1; }
    get modified() { return this.exists ? fs.statSync(this._p).mtime : null; }
    open(mode) { this._mode = mode; this._buf = (mode === "r" && this.exists) ? fs.readFileSync(this._p, "utf8") : ""; return true; }
    write(s) { this._buf += s; return true; }
    writeln(s) { this._buf += s + "\n"; return true; }
    read() { return this._buf; }
    close() { if (this._mode === "w" || this._mode === "a") fs.writeFileSync(this._p, this._buf); return true; }
    remove() { if (this.exists) fs.unlinkSync(this._p); return true; }
}
Object.defineProperty(SimFile.prototype, "parent", { get() { return new SimFolder(path.dirname(this.fsName)); } });
Object.defineProperty(SimFile.prototype, "path", { get() { return path.dirname(this.fsName).replace(/\\/g, "/"); } });
class SimFolder {
    constructor(p) { this._p = path.resolve(String(p).replace(/^~/, os.homedir())); }
    get fsName() { return this._p; }
    get fullName() { return this._p.replace(/\\/g, "/"); }
    get name() { return path.basename(this._p); }
    get exists() { return fs.existsSync(this._p) && fs.statSync(this._p).isDirectory(); }
    get parent() { return new SimFolder(path.dirname(this._p)); }
    create() { fs.mkdirSync(this._p, { recursive: true }); return true; }
    getFiles() { if (!this.exists) return null; return fs.readdirSync(this._p).map(n => { const q = path.join(this._p, n); return fs.statSync(q).isDirectory() ? new SimFolder(q) : new SimFile(q); }); }
    remove() { try { fs.rmdirSync(this._p); return true; } catch (e) { return false; } }   // like AE: only empty folders
}
G.File = function (p) { return new SimFile(p); }; G.File.prototype = SimFile.prototype;          // so `x instanceof File` works
G.Folder = function (p) { return new SimFolder(p); }; G.Folder.prototype = SimFolder.prototype;
// AE's install folder: a stand-in with a placeholder aerender.exe, so lib's aerender path is exercised (system.callSystem simulates it)
const SIM_APP = path.join(os.tmpdir(), "claude_ae_sim_app"); fs.mkdirSync(SIM_APP, { recursive: true });
if (!fs.existsSync(path.join(SIM_APP, "aerender.exe"))) fs.writeFileSync(path.join(SIM_APP, "aerender.exe"), "placeholder");
G.Folder.appPackage = new SimFolder(SIM_APP);
G.Folder.temp = { fsName: os.tmpdir(), fullName: os.tmpdir().replace(/\\/g, "/") };
G.$ = { sleep() {}, writeln(s) { process.stderr.write("[$.writeln] " + s + "\n"); }, global: G, version: "4.5 (sim)", getenv(n) { return process.env[n] || null; } };

// ---------------- properties ----------------
let PROP_UID = 1;
class Property {
    constructor(matchName, name, pvt, value, opts) {
        opts = opts || {};
        this.matchName = matchName; this.name = name; this.propertyValueType = pvt; this._value = value;
        this.propertyType = G.PropertyType.PROPERTY; this.keys = []; this.expression = ""; this.expressionEnabled = true;
        this.expressionError = ""; this.dimensionsSeparated = false; this.canSetExpression = true; this.isTimeVarying = false;
        this.parentProperty = null; this._uid = PROP_UID++; this.canVaryOverTime = opts.static ? false : true;
        this.isSpatial = (pvt === PVT.TwoD_SPATIAL || pvt === PVT.ThreeD_SPATIAL);
    }
    get value() { return this.valueAtTime(currentTimeOf(this), false); }
    get numKeys() { return this.keys.length; }
    get propertyDepth() { let d = 0, p = this.parentProperty; while (p) { d++; p = p.parentProperty; } return d; }
    _check(v) {
        const d = DIM[this.propertyValueType];
        if (d === undefined) return v;
        if (d === 1) { if (typeof v !== "number" || isNaN(v)) throw aeErr(`Unable to set value: "${this.name}" needs a number, got ${JSON.stringify(v)}`); return v; }
        if (!Array.isArray(v)) throw aeErr(`Unable to set value: "${this.name}" needs an array of ${d}, got ${JSON.stringify(v)}`);
        if (this.propertyValueType === PVT.COLOR) { if (v.length < 3 || v.length > 4) throw aeErr(`"${this.name}" color needs [r,g,b] 0..1`); if (v.some(x => x > 1.0001 || x < 0)) throw aeErr(`"${this.name}" color values must be 0..1, got ${JSON.stringify(v)} (use rgb("#hex"))`); return v.slice(0, 3).concat([1]); }
        if (v.length < 2 || v.length > 3) throw aeErr(`Unable to set value: "${this.name}" needs 2 or 3 values, got ${v.length}`);
        if (v.some(x => typeof x !== "number" || isNaN(x))) throw aeErr(`"${this.name}": value contains a non-number ${JSON.stringify(v)}`);
        const out = v.slice(0); while (out.length < d) out.push(d === 3 && this.matchName.indexOf("Scale") >= 0 ? 100 : 0);
        return out.slice(0, Math.max(d, 2));
    }
    _assertCanVary() { if (!this.canVaryOverTime) throw aeErr(`"${this.name}" can't be keyframed`); if (this.propertyValueType === PVT.NO_VALUE) throw aeErr(`"${this.name}" has no value`); }
    setValue(v) {
        if (this.keys.length) throw aeErr(`Unable to call "setValue" because the property "${this.name}" has keyframes. Use setValueAtTime.`);
        this._value = this._check(v); return true;
    }
    setValueAtTime(t, v) {
        this._assertCanVary();
        if (typeof t !== "number" || isNaN(t)) throw aeErr(`setValueAtTime: time must be a number on "${this.name}"`);
        v = this._check(v);
        const ex = this.keys.find(k => Math.abs(k.time - t) < 1e-6);
        if (ex) ex.value = v;
        else {
            const ease = DIM[this.propertyValueType] === undefined || this.isSpatial || this.propertyValueType === PVT.COLOR ? 1 : DIM[this.propertyValueType];
            const mk = () => Array.from({ length: ease }, () => new G.KeyframeEase(0, 16.666666667));
            this.keys.push({ time: t, value: v, inType: G.KeyframeInterpolationType.LINEAR, outType: G.KeyframeInterpolationType.LINEAR, inEase: mk(), outEase: mk() });
            this.keys.sort((a, b) => a.time - b.time);
        }
        this.isTimeVarying = true; return true;
    }
    setValuesAtTimes(ts, vs) { ts.forEach((t, i) => this.setValueAtTime(t, vs[i])); }
    _k(i) { if (typeof i !== "number" || i < 1 || i > this.keys.length || i !== Math.floor(i)) throw aeErr(`Keyframe index ${i} out of range on "${this.name}" (has ${this.keys.length})`); return this.keys[i - 1]; }
    setValueAtKey(i, v) { this._k(i).value = this._check(v); }
    keyValue(i) { const v = this._k(i).value; return Array.isArray(v) ? v.slice(0) : v; }
    keyTime(i) { return this._k(i).time; }
    removeKey(i) { this._k(i); this.keys.splice(i - 1, 1); this.isTimeVarying = this.keys.length > 0; }
    addKey(t) { this.setValueAtTime(t, this.valueAtTime(t, true)); return this.nearestKeyIndex(t); }
    nearestKeyIndex(t) { if (!this.keys.length) throw aeErr(`"${this.name}" has no keyframes`); let b = 1, bd = Infinity; this.keys.forEach((k, i) => { const d = Math.abs(k.time - t); if (d < bd) { bd = d; b = i + 1; } }); return b; }
    valueAtTime(t, preExpression) {
        if (!this.keys.length) return clone(this._value);
        const K = this.keys;
        if (t <= K[0].time) return clone(K[0].value);
        if (t >= K[K.length - 1].time) return clone(K[K.length - 1].value);
        for (let i = 0; i < K.length - 1; i++) {
            const a = K[i], b = K[i + 1];
            if (t >= a.time && t <= b.time) {
                if (a.outType === G.KeyframeInterpolationType.HOLD) return clone(a.value);
                const u = (t - a.time) / (b.time - a.time);
                if (typeof a.value === "number") return a.value + (b.value - a.value) * u;
                if (Array.isArray(a.value)) return a.value.map((x, j) => x + (b.value[j] - x) * u);
                return clone(a.value);
            }
        }
    }
    setInterpolationTypeAtKey(i, inT, outT) {
        const k = this._k(i), ok = Object.values(G.KeyframeInterpolationType);
        if (!ok.includes(inT) || (outT !== undefined && !ok.includes(outT))) throw aeErr("setInterpolationTypeAtKey: bad KeyframeInterpolationType");
        k.inType = inT; k.outType = outT === undefined ? inT : outT;
    }
    keyInInterpolationType(i) { return this._k(i).inType; }
    keyOutInterpolationType(i) { return this._k(i).outType; }
    setTemporalEaseAtKey(i, inE, outE) {
        const k = this._k(i);
        const need = (this.isSpatial || this.propertyValueType === PVT.COLOR || this.propertyValueType === PVT.SHAPE || DIM[this.propertyValueType] === 1) ? 1 : DIM[this.propertyValueType];
        [inE, outE === undefined ? inE : outE].forEach(arr => {
            if (!Array.isArray(arr) || arr.length !== need) throw aeErr(`setTemporalEaseAtKey: "${this.name}" needs an array of ${need} KeyframeEase objects, got ${Array.isArray(arr) ? arr.length : typeof arr}`);
            arr.forEach(e => { if (!(e instanceof G.KeyframeEase)) throw aeErr("setTemporalEaseAtKey: elements must be KeyframeEase"); });
        });
        k.inEase = inE; k.outEase = outE === undefined ? inE : outE;
    }
    keyInTemporalEase(i) { return this._k(i).inEase; }
    keyOutTemporalEase(i) { return this._k(i).outEase; }
    setSpatialTangentsAtKey() {} setRovingAtKey() {} setSpatialAutoBezierAtKey() {}
    addToMotionGraph() {}
    get parentLayer() { let p = this.parentProperty; while (p && !(p instanceof Layer)) p = p.parentProperty; return p; }
}
function clone(v) { return Array.isArray(v) ? v.slice(0) : v; }
function currentTimeOf(prop) { const l = prop.parentLayer; return l && l.containingComp ? l.containingComp.time : 0; }

class PropertyGroup {
    constructor(matchName, name, children, addable, indexed) {
        this.matchName = matchName; this.name = name; this._children = []; this.parentProperty = null;
        this._addable = addable || null; // map matchName -> factory, or null (fixed group)
        this.propertyType = indexed ? G.PropertyType.INDEXED_GROUP : G.PropertyType.NAMED_GROUP;
        this.enabled = true;
        (children || []).forEach(c => this._attach(c));
    }
    _attach(c) { c.parentProperty = this; this._children.push(c); return c; }
    get numProperties() { return this._children.length; }
    property(k) {
        if (typeof k === "number") { if (k < 1 || k > this._children.length) return null; return this._children[k - 1]; }
        const hit = this._children.find(c => c.matchName === k) || this._children.find(c => c.name === k);
        if (hit) return hit;
        if (!/^ADBE |^[A-Z]/.test(k)) return null;
        return null;
    }
    canAddProperty(mn) { return !!(this._addable && resolveAddable(this._addable, mn)); }
    addProperty(mn) {
        if (!this._addable) throw aeErr(`Can't add properties to "${this.name}" (${this.matchName})`);
        let fac = resolveAddable(this._addable, mn);
        if (!fac && this.matchName === "ADBE Effect Parade") {
            // AE has hundreds of effects; the simulator models ~30. Throw only on likely typos.
            const close = Object.keys(this._addable).concat(Object.keys(this._addable).map(k => this._addable[k].displayName))
                .filter(k => editDistance(k.toLowerCase(), String(mn).toLowerCase()) <= 3);
            if (close.length) throw aeErr(`Unknown effect "${mn}" - did you mean "${close[0]}"?`);
            sim.notes.push(`effect "${mn}" is not modelled by the simulator: check the matchName exists in your AE (its parameters are unknown here)`);
            fac = fac || (() => GRP(mn, mn, [], null));
        }
        if (!fac) throw aeErr(`Can't add property "${mn}" to "${this.name}" (${this.matchName}). Allowed: ${Object.keys(this._addable).slice(0, 25).join(", ")}...`);
        const p = fac(); return this._attach(p);
    }
    get parentLayer() { let p = this.parentProperty; while (p && !(p instanceof Layer)) p = p.parentProperty; return p; }
    remove() { const par = this.parentProperty; par._children.splice(par._children.indexOf(this), 1); }
    moveTo(i) { const par = this.parentProperty; par._children.splice(par._children.indexOf(this), 1); par._children.splice(i - 1, 0, this); }
    duplicate() { throw aeErr("duplicate() not simulated"); }
}
function editDistance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i].concat(new Array(b.length).fill(0)));
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
}
function resolveAddable(map, mn) { if (map[mn]) return map[mn]; const byName = Object.keys(map).find(k => map[k].displayName === mn); return byName ? map[byName] : null; }
function P(mn, name, pvt, v, o) { return new Property(mn, name, pvt, v, o); }
function GRP(mn, name, ch, add, idx) { return new PropertyGroup(mn, name, ch, add, idx); }
function fac(display, fn) { fn.displayName = display; return fn; }

// ---------- schema: transform ----------
function transformGroup(kind) {
    const three = kind === "camera" || kind === "light";
    const ch = [];
    if (kind === "camera" || kind === "light") ch.push(P("ADBE Anchor Point", "Point of Interest", PVT.ThreeD_SPATIAL, [960, 540, 0]));
    else ch.push(P("ADBE Anchor Point", "Anchor Point", PVT.ThreeD_SPATIAL, [0, 0, 0]));
    ch.push(P("ADBE Position", "Position", PVT.ThreeD_SPATIAL, three ? [960, 540, -2666.7] : [960, 540, 0]));
    ch.push(P("ADBE Position_0", "X Position", PVT.OneD, 960), P("ADBE Position_1", "Y Position", PVT.OneD, 540), P("ADBE Position_2", "Z Position", PVT.OneD, 0));
    if (kind !== "camera" && kind !== "light") ch.push(P("ADBE Scale", "Scale", PVT.ThreeD, [100, 100, 100]));
    ch.push(P("ADBE Orientation", "Orientation", PVT.ThreeD, [0, 0, 0]), P("ADBE Rotate X", "X Rotation", PVT.OneD, 0), P("ADBE Rotate Y", "Y Rotation", PVT.OneD, 0), P("ADBE Rotate Z", "Z Rotation", PVT.OneD, 0));
    if (kind !== "camera" && kind !== "light") ch.push(P("ADBE Opacity", "Opacity", PVT.OneD, 100));
    const g = GRP("ADBE Transform Group", "Transform", ch);
    g.property("ADBE Rotate Z").name = "Rotation";
    return g;
}

// ---------- schema: effects ----------
const FX = {
    "ADBE Linear Wipe": ["Linear Wipe", [["Transition Completion", PVT.OneD, 0], ["Wipe Angle", PVT.OneD, 90], ["Feather", PVT.OneD, 0]]],
    "ADBE Gaussian Blur 2": ["Gaussian Blur", [["Blurriness", PVT.OneD, 0], ["Blur Dimensions", PVT.OneD, 1], ["Repeat Edge Pixels", PVT.OneD, 0]]],
    "ADBE Drop Shadow": ["Drop Shadow", [["Shadow Color", PVT.COLOR, [0, 0, 0, 1]], ["Opacity", PVT.OneD, 127.5], ["Direction", PVT.OneD, 135], ["Distance", PVT.OneD, 5], ["Softness", PVT.OneD, 0], ["Shadow Only", PVT.OneD, 0]]],
    "ADBE Tint": ["Tint", [["Map Black To", PVT.COLOR, [0, 0, 0, 1]], ["Map White To", PVT.COLOR, [1, 1, 1, 1]], ["Amount to Tint", PVT.OneD, 100]]],
    "ADBE Vibrance": ["Vibrance", [["Vibrance", PVT.OneD, 0], ["Saturation", PVT.OneD, 0]]],
    "ADBE Fill": ["Fill", [["Fill Mask", PVT.OneD, 0], ["All Masks", PVT.OneD, 0], ["Color", PVT.COLOR, [1, 0, 0, 1]], ["Invert", PVT.OneD, 0], ["Horizontal Feather", PVT.OneD, 0], ["Vertical Feather", PVT.OneD, 0], ["Opacity", PVT.OneD, 1]]],
    "ADBE Slider Control": ["Slider Control", [["Slider", PVT.OneD, 0]]],
    "ADBE Point Control": ["Point Control", [["Point", PVT.TwoD_SPATIAL, [0, 0]]]],
    "ADBE Color Control": ["Color Control", [["Color", PVT.COLOR, [1, 0, 0, 1]]]],
    "ADBE Checkbox Control": ["Checkbox Control", [["Checkbox", PVT.OneD, 0]]],
    "ADBE Auto Contrast": ["Auto Contrast", [["Temporal Smoothing (seconds)", PVT.OneD, 0], ["Scene Detect", PVT.OneD, 0], ["Black Clip", PVT.OneD, 0.1], ["White Clip", PVT.OneD, 0.1], ["Blend With Original", PVT.OneD, 0]]],
    "ADBE Easy Levels2": ["Levels", [["Channel:", PVT.OneD, 1], ["Input Black", PVT.OneD, 0], ["Input White", PVT.OneD, 1], ["Gamma", PVT.OneD, 1], ["Output Black", PVT.OneD, 0], ["Output White", PVT.OneD, 1]]],
    "ADBE CurvesCustom": ["Curves", [["Channel", PVT.OneD, 1]]],
    "ADBE Black&White": ["Black & White", [["Reds", PVT.OneD, 40], ["Yellows", PVT.OneD, 60], ["Greens", PVT.OneD, 40], ["Cyans", PVT.OneD, 60], ["Blues", PVT.OneD, 20], ["Magentas", PVT.OneD, 80]]],
    "ADBE Photo Filter": ["Photo Filter", [["Filter", PVT.OneD, 1], ["Color", PVT.COLOR, [0.93, 0.54, 0.08, 1]], ["Density", PVT.OneD, 25], ["Preserve Luminosity", PVT.OneD, 1]]],
    "ADBE Brightness & Contrast 2": ["Brightness & Contrast", [["Brightness", PVT.OneD, 0], ["Contrast", PVT.OneD, 0], ["Use Legacy", PVT.OneD, 0]]],
    "ADBE Exposure2": ["Exposure", [["Channels:", PVT.OneD, 1], ["Exposure", PVT.OneD, 0], ["Offset", PVT.OneD, 0], ["Gamma Correction", PVT.OneD, 1]]],
    "ADBE Glo2": ["Glow", [["Glow Based On", PVT.OneD, 2], ["Glow Threshold", PVT.OneD, 153], ["Glow Radius", PVT.OneD, 10], ["Glow Intensity", PVT.OneD, 1]]],
    "ADBE Ramp": ["Gradient Ramp", [["Start of Ramp", PVT.TwoD_SPATIAL, [960, 0]], ["Start Color", PVT.COLOR, [0, 0, 0, 1]], ["End of Ramp", PVT.TwoD_SPATIAL, [960, 1080]], ["End Color", PVT.COLOR, [1, 1, 1, 1]], ["Ramp Shape", PVT.OneD, 1], ["Ramp Scatter", PVT.OneD, 0], ["Blend With Original", PVT.OneD, 0]]],
    "ADBE Corner Pin": ["Corner Pin", [["Upper Left", PVT.TwoD_SPATIAL, [0, 0]], ["Upper Right", PVT.TwoD_SPATIAL, [1920, 0]], ["Lower Left", PVT.TwoD_SPATIAL, [0, 1080]], ["Lower Right", PVT.TwoD_SPATIAL, [1920, 1080]]]],
    "ADBE Fractal Noise": ["Fractal Noise", [["Fractal Type", PVT.OneD, 1], ["Noise Type", PVT.OneD, 3], ["Invert", PVT.OneD, 0], ["Contrast", PVT.OneD, 100], ["Brightness", PVT.OneD, 0], ["Evolution", PVT.OneD, 0]]],
    "ADBE Motion Blur": ["Directional Blur", [["Direction", PVT.OneD, 0], ["Blur Length", PVT.OneD, 0]]],
    "CC Radial Fast Blur": ["CC Radial Fast Blur", [["Center", PVT.TwoD_SPATIAL, [960, 540]], ["Amount", PVT.OneD, 60], ["Zoom", PVT.OneD, 1]]],
    "ADBE Turbulent Displace": ["Turbulent Displace", [["Displacement", PVT.OneD, 1], ["Amount", PVT.OneD, 50], ["Size", PVT.OneD, 100], ["Offset (Turbulence)", PVT.TwoD_SPATIAL, [960, 540]], ["Complexity", PVT.OneD, 1], ["Evolution", PVT.OneD, 0]]],
    "ADBE Venetian Blinds": ["Venetian Blinds", [["Transition Completion", PVT.OneD, 0], ["Direction", PVT.OneD, 0], ["Width", PVT.OneD, 10], ["Feather", PVT.OneD, 0]]],
    "ADBE Radial Wipe": ["Radial Wipe", [["Transition Completion", PVT.OneD, 0], ["Start Angle", PVT.OneD, 0], ["Wipe Center", PVT.TwoD_SPATIAL, [960, 540]], ["Wipe", PVT.OneD, 1], ["Feather", PVT.OneD, 0]]],
    "ADBE Roughen Edges": ["Roughen Edges", [["Edge Type", PVT.OneD, 1], ["Edge Color", PVT.COLOR, [1, 1, 1, 1]], ["Border", PVT.OneD, 8], ["Edge Sharpness", PVT.OneD, 1], ["Fractal Influence", PVT.OneD, 1], ["Scale", PVT.OneD, 100], ["Stretch Width or Height", PVT.OneD, 0], ["Offset (Turbulence)", PVT.TwoD_SPATIAL, [0, 0]], ["Complexity", PVT.OneD, 2], ["Evolution", PVT.OneD, 0]]]
};
function effectFactory(mn) {
    const [disp, params] = FX[mn];
    return fac(disp, () => {
        // pp[3] = the real parameter id when AE's ids are not 1, 2, 3... (CC Particle Systems II, Levels)
        const g = GRP(mn, disp, params.map((pp, i) => P(mn + "-" + (pp[3] || String(i + 1).padStart(4, "0")), pp[0], pp[1], clone(pp[2]))));
        g.enabled = true; return g;
    });
}
FX["ADBE Spill2"] = ["Advanced Spill Suppressor", [["Method", PVT.OneD, 1], ["Suppression", PVT.OneD, 100]]];
FX["ADBE Matte Choker"] = ["Matte Choker", [["Geometric Softness 1", PVT.OneD, 4], ["Choke 1", PVT.OneD, 127], ["Gray Level Softness 1", PVT.OneD, 0.1], ["Geometric Softness 2", PVT.OneD, 0], ["Choke 2", PVT.OneD, 0], ["Gray Level Softness 2", PVT.OneD, 1], ["Iterations", PVT.OneD, 1]]];
FX["CC Particle Systems II"] = ["CC Particle Systems II", [["Birth Rate", PVT.OneD, 4, "0001"], ["Longevity (sec)", PVT.OneD, 2, "0002"], ["Position", PVT.TwoD_SPATIAL, [960, 540], "0004"],
    ["Radius X", PVT.OneD, 3, "0005"], ["Radius Y", PVT.OneD, 3, "0006"], ["Animation", PVT.OneD, 1, "0009"], ["Velocity", PVT.OneD, 1, "0010"], ["Inherit Velocity %", PVT.OneD, 0, "0011"],
    ["Gravity", PVT.OneD, 1, "0012"], ["Resistance", PVT.OneD, 0, "0013"], ["Direction", PVT.OneD, 360, "0014"], ["Extra", PVT.OneD, 1, "0015"], ["Particle Type", PVT.OneD, 1, "0018"],
    ["Birth Size", PVT.OneD, 0.15, "0019"], ["Death Size", PVT.OneD, 0.75, "0020"], ["Size Variation", PVT.OneD, 0.5, "0021"], ["Opacity Map", PVT.OneD, 3, "0022"], ["Max Opacity", PVT.OneD, 0.75, "0023"],
    ["Color Map", PVT.OneD, 1, "0024"], ["Birth Color", PVT.COLOR, [0.98, 0.98, 0.13, 1], "0025"], ["Death Color", PVT.COLOR, [0.78, 0.06, 0.06, 1], "0026"], ["Transfer Mode", PVT.OneD, 1, "0028"], ["Random Seed", PVT.OneD, 0, "0030"]]];
FX["ADBE Pro Levels2"] = ["Levels (Individual Controls)", [["Channel:", PVT.OneD, 1, "0001"], ["Input Black", PVT.OneD, 0, "0004"], ["Input White", PVT.OneD, 1, "0005"], ["Gamma", PVT.OneD, 1, "0006"],
    ["Alpha Input Black", PVT.OneD, 0, "0032"], ["Alpha Input White", PVT.OneD, 1, "0033"], ["Alpha Gamma", PVT.OneD, 1, "0034"]]];
FX["ADBE Threshold2"] = ["Threshold", [["Level", PVT.OneD, 0.5]]];
FX["ADBE Invert"] = ["Invert", [["Channel", PVT.OneD, 1], ["Blend With Original", PVT.OneD, 0]]];
const EFFECT_ADDABLE = {}; Object.keys(FX).forEach(mn => EFFECT_ADDABLE[mn] = effectFactory(mn));
// Keylight has nested groups (Screen Matte, ...): modelled by hand
EFFECT_ADDABLE["Keylight 906"] = fac("Keylight (1.2)", () => GRP("Keylight 906", "Keylight (1.2)", [
    // real Keylight: one flat list, section headings ("Screen Matte") are plain entries, not groups
    P("Keylight 906-0002", "View", PVT.OneD, 1, { static: true }), P("Keylight 906-0004", "Screen Colour", PVT.COLOR, [0, 0, 0, 1]),
    P("Keylight 906-0005", "Screen Gain", PVT.OneD, 100), P("Keylight 906-0006", "Screen Balance", PVT.OneD, 50),
    P("Keylight 906-0011", "Screen Matte", PVT.NO_VALUE, 0, { static: true }), P("Keylight 906-0012", "Clip Black", PVT.OneD, 0), P("Keylight 906-0013", "Clip White", PVT.OneD, 100),
    P("Keylight 906-0015", "Screen Shrink/Grow", PVT.OneD, 0), P("Keylight 906-0016", "Screen Softness", PVT.OneD, 0)]));

// ---------- schema: masks ----------
const MASK_ADDABLE = {
    "ADBE Mask Atom": fac("Mask", () => {
        const g = GRP("ADBE Mask Atom", "Mask " + (PROP_UID % 1000), [
            P("ADBE Mask Shape", "Mask Path", PVT.SHAPE, new G.Shape()), P("ADBE Mask Feather", "Mask Feather", PVT.TwoD, [0, 0]),
            P("ADBE Mask Opacity", "Mask Opacity", PVT.OneD, 100), P("ADBE Mask Offset", "Mask Expansion", PVT.OneD, 0)]);
        let mode = G.MaskMode.ADD;
        Object.defineProperty(g, "maskMode", { get: () => mode, set: v => { if (!Object.values(G.MaskMode).includes(v)) throw aeErr("maskMode: bad MaskMode"); mode = v; } });
        g.inverted = false; return g;
    })
};

// ---------- schema: shapes ----------
const VEC = {};
function vecGroupFactory() {
    return fac("Group", () => GRP("ADBE Vector Group", "Group 1", [
        GRP("ADBE Vectors Group", "Contents", [], VEC),
        GRP("ADBE Vector Transform Group", "Transform", [
            P("ADBE Vector Anchor", "Anchor Point", PVT.TwoD_SPATIAL, [0, 0]), P("ADBE Vector Position", "Position", PVT.TwoD_SPATIAL, [0, 0]),
            P("ADBE Vector Scale", "Scale", PVT.TwoD, [100, 100]), P("ADBE Vector Rotation", "Rotation", PVT.OneD, 0), P("ADBE Vector Group Opacity", "Opacity", PVT.OneD, 100)])]));
}
VEC["ADBE Vector Group"] = vecGroupFactory();
VEC["ADBE Vector Shape - Rect"] = fac("Rectangle", () => GRP("ADBE Vector Shape - Rect", "Rectangle Path 1", [P("ADBE Vector Shape Direction", "Shape Direction", PVT.OneD, 1, { static: true }), P("ADBE Vector Rect Size", "Size", PVT.TwoD, [100, 100]), P("ADBE Vector Rect Position", "Position", PVT.TwoD_SPATIAL, [0, 0]), P("ADBE Vector Rect Roundness", "Roundness", PVT.OneD, 0)]));
VEC["ADBE Vector Shape - Ellipse"] = fac("Ellipse", () => GRP("ADBE Vector Shape - Ellipse", "Ellipse Path 1", [P("ADBE Vector Shape Direction", "Shape Direction", PVT.OneD, 1, { static: true }), P("ADBE Vector Ellipse Size", "Size", PVT.TwoD, [100, 100]), P("ADBE Vector Ellipse Position", "Position", PVT.TwoD_SPATIAL, [0, 0])]));
VEC["ADBE Vector Shape - Star"] = fac("Polystar", () => GRP("ADBE Vector Shape - Star", "Polystar Path 1", [P("ADBE Vector Shape Direction", "Shape Direction", PVT.OneD, 1, { static: true }), P("ADBE Vector Star Type", "Type", PVT.OneD, 1, { static: true }), P("ADBE Vector Star Points", "Points", PVT.OneD, 5), P("ADBE Vector Star Position", "Position", PVT.TwoD_SPATIAL, [0, 0]), P("ADBE Vector Star Rotation", "Rotation", PVT.OneD, 0), P("ADBE Vector Star Inner Radius", "Inner Radius", PVT.OneD, 50), P("ADBE Vector Star Outer Radius", "Outer Radius", PVT.OneD, 100), P("ADBE Vector Star Inner Roundess", "Inner Roundness", PVT.OneD, 0), P("ADBE Vector Star Outer Roundess", "Outer Roundness", PVT.OneD, 0)]));
VEC["ADBE Vector Shape - Group"] = fac("Path", () => GRP("ADBE Vector Shape - Group", "Path 1", [P("ADBE Vector Shape Direction", "Shape Direction", PVT.OneD, 1, { static: true }), P("ADBE Vector Shape", "Path", PVT.SHAPE, new G.Shape())]));
VEC["ADBE Vector Graphic - Fill"] = fac("Fill", () => GRP("ADBE Vector Graphic - Fill", "Fill 1", [P("ADBE Vector Blend Mode", "Blend Mode", PVT.OneD, 1, { static: true }), P("ADBE Vector Composite Order", "Composite", PVT.OneD, 1, { static: true }), P("ADBE Vector Fill Rule", "Fill Rule", PVT.OneD, 1, { static: true }), P("ADBE Vector Fill Color", "Color", PVT.COLOR, [1, 0, 0, 1]), P("ADBE Vector Fill Opacity", "Opacity", PVT.OneD, 100)]));
VEC["ADBE Vector Graphic - Stroke"] = fac("Stroke", () => GRP("ADBE Vector Graphic - Stroke", "Stroke 1", [P("ADBE Vector Blend Mode", "Blend Mode", PVT.OneD, 1, { static: true }), P("ADBE Vector Composite Order", "Composite", PVT.OneD, 1, { static: true }), P("ADBE Vector Stroke Color", "Color", PVT.COLOR, [1, 1, 1, 1]), P("ADBE Vector Stroke Opacity", "Opacity", PVT.OneD, 100), P("ADBE Vector Stroke Width", "Stroke Width", PVT.OneD, 2), P("ADBE Vector Stroke Line Cap", "Line Cap", PVT.OneD, 1, { static: true }), P("ADBE Vector Stroke Line Join", "Line Join", PVT.OneD, 1, { static: true }), P("ADBE Vector Stroke Miter Limit", "Miter Limit", PVT.OneD, 4), GRP("ADBE Vector Stroke Dashes", "Dashes", [], { "ADBE Vector Stroke Dash 1": fac("Dash", () => P("ADBE Vector Stroke Dash 1", "Dash", PVT.OneD, 10)), "ADBE Vector Stroke Gap 1": fac("Gap", () => P("ADBE Vector Stroke Gap 1", "Gap", PVT.OneD, 10)), "ADBE Vector Stroke Offset": fac("Offset", () => P("ADBE Vector Stroke Offset", "Offset", PVT.OneD, 0)) })]));
VEC["ADBE Vector Filter - Trim"] = fac("Trim Paths", () => GRP("ADBE Vector Filter - Trim", "Trim Paths 1", [P("ADBE Vector Trim Start", "Start", PVT.OneD, 0), P("ADBE Vector Trim End", "End", PVT.OneD, 100), P("ADBE Vector Trim Offset", "Offset", PVT.OneD, 0), P("ADBE Vector Trim Type", "Trim Multiple Shapes", PVT.OneD, 1, { static: true })]));
VEC["ADBE Vector Filter - Repeater"] = fac("Repeater", () => GRP("ADBE Vector Filter - Repeater", "Repeater 1", [P("ADBE Vector Repeater Copies", "Copies", PVT.OneD, 3), P("ADBE Vector Repeater Offset", "Offset", PVT.OneD, 0), P("ADBE Vector Repeater Order", "Composite", PVT.OneD, 1, { static: true }), GRP("ADBE Vector Repeater Transform", "Transform", [P("ADBE Vector Repeater Anchor", "Anchor Point", PVT.TwoD_SPATIAL, [0, 0]), P("ADBE Vector Repeater Position", "Position", PVT.TwoD_SPATIAL, [100, 0]), P("ADBE Vector Repeater Scale", "Scale", PVT.TwoD, [100, 100]), P("ADBE Vector Repeater Rotation", "Rotation", PVT.OneD, 0), P("ADBE Vector Repeater Opacity 1", "Start Opacity", PVT.OneD, 100), P("ADBE Vector Repeater Opacity 2", "End Opacity", PVT.OneD, 100)])]));
VEC["ADBE Vector Filter - RC"] = fac("Round Corners", () => GRP("ADBE Vector Filter - RC", "Round Corners 1", [P("ADBE Vector RoundCorner Radius", "Radius", PVT.OneD, 10)]));
VEC["ADBE Vector Filter - Twist"] = fac("Twist", () => GRP("ADBE Vector Filter - Twist", "Twist 1", [P("ADBE Vector Twist Angle", "Angle", PVT.OneD, 0), P("ADBE Vector Twist Center", "Center", PVT.TwoD_SPATIAL, [0, 0])]));
VEC["ADBE Vector Filter - Wiggler"] = fac("Wiggle Paths", () => GRP("ADBE Vector Filter - Wiggler", "Wiggle Paths 1", [P("ADBE Vector Roughen Size", "Size", PVT.OneD, 10), P("ADBE Vector Roughen Detail", "Detail", PVT.OneD, 10), P("ADBE Vector Temporal Freq", "Wiggles/Second", PVT.OneD, 2)]));
VEC["ADBE Vector Filter - Merge"] = fac("Merge Paths", () => GRP("ADBE Vector Filter - Merge", "Merge Paths 1", [P("ADBE Vector Merge Type", "Mode", PVT.OneD, 2, { static: true })]));
VEC["ADBE Vector Filter - Offset"] = fac("Offset Paths", () => GRP("ADBE Vector Filter - Offset", "Offset Paths 1", [P("ADBE Vector Offset Amount", "Amount", PVT.OneD, 10)]));

// ---------- schema: text ----------
const TEXT_ANIM_PROPS = {};
[["ADBE Text Opacity", "Opacity", PVT.OneD, 100], ["ADBE Text Position 3D", "Position", PVT.ThreeD_SPATIAL, [0, 0, 0]], ["ADBE Text Scale 3D", "Scale", PVT.ThreeD, [100, 100, 100]],
 ["ADBE Text Rotation", "Rotation", PVT.OneD, 0], ["ADBE Text Blur", "Blur", PVT.TwoD, [0, 0]], ["ADBE Text Tracking Amount", "Tracking Amount", PVT.OneD, 0],
 ["ADBE Text Fill Color", "Fill Color", PVT.COLOR, [1, 0, 0, 1]], ["ADBE Text Anchor Point 3D", "Anchor Point", PVT.ThreeD, [0, 0, 0]], ["ADBE Text Skew", "Skew", PVT.OneD, 0]]
    .forEach(a => TEXT_ANIM_PROPS[a[0]] = fac(a[1], () => P(a[0], a[1], a[2], clone(a[3]))));
const TEXT_SELECTORS = {
    "ADBE Text Selector": fac("Range Selector", () => GRP("ADBE Text Selector", "Range Selector 1", [
        P("ADBE Text Percent Start", "Start", PVT.OneD, 0), P("ADBE Text Percent End", "End", PVT.OneD, 100), P("ADBE Text Percent Offset", "Offset", PVT.OneD, 0),
        GRP("ADBE Text Range Advanced", "Advanced", [P("ADBE Text Range Units", "Units", PVT.OneD, 1, { static: true }), P("ADBE Text Range Type2", "Based On", PVT.OneD, 1, { static: true }),
            P("ADBE Text Selector Mode", "Mode", PVT.OneD, 1, { static: true }), P("ADBE Text Selector Max Amount", "Amount", PVT.OneD, 100), P("ADBE Text Range Shape", "Shape", PVT.OneD, 1, { static: true }),
            P("ADBE Text Levels Max Ease", "Ease High", PVT.OneD, 0), P("ADBE Text Levels Min Ease", "Ease Low", PVT.OneD, 0), P("ADBE Text Randomize Order", "Randomize Order", PVT.OneD, 0, { static: true })])])),
    "ADBE Text Wiggly Selector": fac("Wiggly Selector", () => GRP("ADBE Text Wiggly Selector", "Wiggly Selector 1", [P("ADBE Text Wiggly Max Amount", "Max Amount", PVT.OneD, 100), P("ADBE Text Wiggly Min Amount", "Min Amount", PVT.OneD, -100), P("ADBE Text Temporal Freq", "Wiggles/Second", PVT.OneD, 2)]))
};
const TEXT_ANIMATORS = {
    "ADBE Text Animator": fac("Animator", () => GRP("ADBE Text Animator", "Animator 1", [GRP("ADBE Text Selectors", "Selectors", [], TEXT_SELECTORS), GRP("ADBE Text Animator Properties", "Properties", [], TEXT_ANIM_PROPS)]))
};

// ---------------- items ----------------
let ITEM_ID = 1;
class Item {
    constructor(name) { this.name = name; this.id = ITEM_ID++; this._parentFolder = null; this.label = 0; this.comment = ""; this.selected = false; }
    get parentFolder() { return this._parentFolder; }
    set parentFolder(f) { if (!(f instanceof FolderItem)) throw aeErr("parentFolder must be a FolderItem"); this._parentFolder = f; }
    remove() { project._items = project._items.filter(i => i !== this); if (this instanceof FolderItem) project._items.filter(i => i._parentFolder === this).forEach(i => i.remove()); }
}
class FolderItem extends Item {
    constructor(name) { super(name); this.typeName = "Folder"; const self = this; this.items = { addFolder: n => project._add(new FolderItem(n), self), addComp: (...a) => project.items.addComp(...a) }; }
    get numItems() { return project._items.filter(i => i._parentFolder === this).length; }
    item(i) { const l = project._items.filter(x => x._parentFolder === this); if (i < 1 || i > l.length) throw aeErr("FolderItem.item: index out of range"); return l[i - 1]; }
}
class SolidSource { constructor(c) { this.color = c; } }
G.SolidSource = SolidSource; G.FileSource = function () {};
class FootageItem extends Item {
    constructor(name, w, h, dur, src) { super(name); this.width = w; this.height = h; this.duration = dur; this.mainSource = src; this.typeName = "Footage"; this.hasVideo = true; this.pixelAspect = 1; this.frameRate = 25; }
}
class CompItem extends Item {
    get displayStartTime() { return this._dst || 0; } set displayStartTime(v) { this._dst = v; }
    constructor(name, w, h, pa, dur, fps) {
        super(name);
        if (!(w >= 4 && w <= 30000 && h >= 4 && h <= 30000)) throw aeErr("addComp: width/height must be 4..30000");
        if (!(dur > 0 && dur <= 10800)) throw aeErr("addComp: duration must be > 0 and <= 10800s");
        if (!(fps >= 1 && fps <= 999)) throw aeErr("addComp: frame rate must be 1..999");
        Object.assign(this, { width: w, height: h, pixelAspect: pa, duration: dur, frameRate: fps, typeName: "Composition", bgColor: [0, 0, 0], motionBlur: false, time: 0, workAreaStart: 0, workAreaDuration: dur, shutterAngle: 180, renderer: "ADBE Advanced 3d" });
        this._layers = []; this.layers = new LayerCollection(this);
        this.markerProperty = P("ADBE Marker", "Marker", PVT.MARKER, null); this.markerProperty._check = v => { if (!(v instanceof G.MarkerValue)) throw aeErr("markerProperty needs a MarkerValue"); return v; };
    }
    get frameDuration() { return 1 / this.frameRate; }
    get numLayers() { return this._layers.length; }
    layer(i) { if (typeof i === "string") return this.layers.byName(i); if (i < 1 || i > this._layers.length || i !== Math.floor(i)) throw aeErr(`comp.layer(${i}): index out of range (has ${this._layers.length})`); return this._layers[i - 1]; }
    get selectedLayers() { return this._layers.filter(l => l.selected); }
    openInViewer() { project.activeItem = this; return null; }
    saveFrameToPng(t, file) {
        if (!(file instanceof SimFile)) throw aeErr("saveFrameToPng: needs a File");
        // placeholder 1x1 PNG (the simulator can't render)
        fs.writeFileSync(file.fsName, Buffer.from("89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000D4944415478DA63F8FFFF3F0005FE02FEA7D6A50B0000000049454E44AE426082", "hex"));
        sim.notes.push("snapshot at " + t + "s is a placeholder image (simulator can't render)");
    }
    duplicate() { throw aeErr("duplicate() not simulated"); }
}
G.CompItem = CompItem; G.FolderItem = FolderItem; G.FootageItem = FootageItem;

// ---------------- layers ----------------
class Layer {
    constructor(comp, name, kind) {
        this.containingComp = comp; this._name = name; this._kind = kind;
        this._start = 0; this._in = 0; this._out = comp.duration;
        this.enabled = true; this.selected = false; this.locked = false; this.shy = false; this.solo = false; this.label = 0; this.comment = "";
        this._parent = null; this.nullLayer = false; this.source = null; this.hasVideo = kind !== "camera" && kind !== "light";
        this._mb = false; this._3d = kind === "camera" || kind === "light"; this.adjustmentLayer = false;
        this._blend = G.BlendingMode.NORMAL; this.trackMatteType = G.TrackMatteType.NO_TRACK_MATTE; this.trackMatteLayer = null; this.isTrackMatte = false;
        const tg = transformGroup(kind);
        if (kind !== "camera" && kind !== "light") tg.property("ADBE Position")._value = [comp.width / 2, comp.height / 2, 0];
        const ch = [GRP("ADBE Marker", "Marker"), tg];
        if (this.hasVideo) ch.push(GRP("ADBE Mask Parade", "Masks", [], MASK_ADDABLE, true), GRP("ADBE Effect Parade", "Effects", [], EFFECT_ADDABLE, true));
        this._root = GRP("ADBE Root", name, ch); this._root.parentProperty = this;
    }
    get index() { return this.containingComp._layers.indexOf(this) + 1; }
    get name() { return this._name; } set name(v) { if (typeof v !== "string" || !v.length) throw aeErr("layer name must be a non-empty string"); this._name = v; }
    get startTime() { return this._start; }
    set startTime(v) { const d = v - this._start; this._start = v; this._in += d; this._out += d; }
    // Real AE 2027 (verified): setting inPoint SLIDES the layer - outPoint moves by the same amount.
    get inPoint() { return this._in; } set inPoint(v) { const d = v - this._in; this._in = v; this._out += d; }
    get outPoint() { return this._out; } set outPoint(v) { if (v <= this._in) throw aeErr(`outPoint (${v}) must be after inPoint (${this._in})`); this._out = v; }
    get motionBlur() { return this._mb; }
    set motionBlur(v) { if (this._kind === "camera" || this._kind === "light") throw aeErr(`Can't set motionBlur on a ${this._kind} layer`); this._mb = !!v; }
    get threeDLayer() { return this._3d; }
    set threeDLayer(v) { if (this._kind === "camera" || this._kind === "light") throw aeErr(`Can't set threeDLayer on a ${this._kind} layer`); this._3d = !!v; }
    get blendingMode() { return this._blend; }
    set blendingMode(v) { if (!Object.values(G.BlendingMode).includes(v)) throw aeErr("blendingMode: not a BlendingMode value (got " + v + ")"); this._blend = v; }
    get parent() { return this._parent; }
    set parent(p) {
        if (p === null) { this._parent = null; return; }
        if (!(p instanceof Layer)) throw aeErr("parent must be a Layer or null");
        if (p.containingComp !== this.containingComp) throw aeErr("parent must be in the same comp");
        let q = p; while (q) { if (q === this) throw aeErr(`Parenting "${this.name}" to "${p.name}" would create a loop`); q = q._parent; }
        this._parent = p;
    }
    setParentWithJump(p) { this.parent = p; }
    property(k) {
        if (typeof k === "string") {
            const alias = { Transform: "ADBE Transform Group", Effects: "ADBE Effect Parade", Masks: "ADBE Mask Parade", Text: "ADBE Text Properties", Contents: "ADBE Root Vectors Group", Marker: "ADBE Marker" };
            k = alias[k] || k;
        }
        return this._root.property(k);
    }
    get numProperties() { return this._root.numProperties; }
    get transform() { return this.property("ADBE Transform Group"); }
    setTrackMatte(m, type) {
        if (!(m instanceof Layer) || m.containingComp !== this.containingComp) throw aeErr("setTrackMatte: matte must be a layer in the same comp");
        if (!Object.values(G.TrackMatteType).includes(type)) throw aeErr("setTrackMatte: bad TrackMatteType");
        if (m === this) throw aeErr("setTrackMatte: a layer can't be its own matte");
        this.trackMatteLayer = m; this.trackMatteType = type; m.isTrackMatte = true;
    }
    moveBefore(l) { this._move(l, 0); } moveAfter(l) { this._move(l, 1); }
    moveToBeginning() { const a = this.containingComp._layers; a.splice(a.indexOf(this), 1); a.unshift(this); }
    moveToEnd() { const a = this.containingComp._layers; a.splice(a.indexOf(this), 1); a.push(this); }
    _move(l, after) { const a = this.containingComp._layers; if (l === this) return; a.splice(a.indexOf(this), 1); a.splice(a.indexOf(l) + after, 0, this); }
    remove() { const a = this.containingComp._layers; a.splice(a.indexOf(this), 1); a.forEach(o => { if (o._parent === this) o._parent = null; }); }
    duplicate() { throw aeErr("duplicate() not simulated"); }
    applyPreset(f) { if (!f.exists) throw aeErr("applyPreset: file not found " + f.fsName); sim.notes.push("applyPreset " + f.name + " not simulated (no keyframes added)"); }
    sourceRectAtTime(t, ext) { return this._rect(); }
    _rect() { return { top: 0, left: 0, width: 100, height: 100 }; }
}
class AVLayer extends Layer {
    constructor(comp, src, kind) { super(comp, src ? src.name : "Layer", kind || "av"); this.source = src; if (src && src.duration && !(src instanceof CompItem && false)) this._out = Math.min(comp.duration, src.duration || comp.duration); this.property("ADBE Transform Group").property("ADBE Anchor Point")._value = [src.width / 2, src.height / 2, 0]; this.property("ADBE Transform Group").property("ADBE Position")._value = [comp.width / 2, comp.height / 2, 0]; }
    _rect() { return { top: 0, left: 0, width: this.source.width, height: this.source.height }; }
}
class TextLayer extends Layer {
    constructor(comp, text, box) {
        super(comp, text, "text");
        const doc = new TextDocument(text); if (box) { doc.boxText = true; doc.boxTextSize = box; }
        const td = P("ADBE Text Document", "Source Text", PVT.TEXT_DOCUMENT, doc);
        td._check = v => { if (!(v instanceof TextDocument) && typeof v !== "string") throw aeErr("Source Text needs a TextDocument or string"); return typeof v === "string" ? Object.assign(new TextDocument(v), { fontSize: td._value.fontSize }) : v; };
        const tp = GRP("ADBE Text Properties", "Text", [td, GRP("ADBE Text Path Options", "Path Options"), GRP("ADBE Text More Options", "More Options"), GRP("ADBE Text Animators", "Animators", [], TEXT_ANIMATORS, true)]);
        this._root._children.splice(1, 0, tp); tp.parentProperty = this._root;
        this.property("ADBE Transform Group").property("ADBE Position")._value = [comp.width / 2, comp.height / 2, 0];
    }
    _rect() {
        const d = this.property("ADBE Text Properties").property("ADBE Text Document").value;
        const lines = String(d.text).split(/\r|\n/), longest = Math.max.apply(null, lines.map(s => s.length));
        const w = longest * d.fontSize * 0.6 + Math.max(0, longest - 1) * d.tracking * d.fontSize / 1000, h = d.fontSize * (0.75 + (lines.length - 1) * 1.2);
        const left = d.justification === G.ParagraphJustification.CENTER_JUSTIFY ? -w / 2 : d.justification === G.ParagraphJustification.RIGHT_JUSTIFY ? -w : 0;
        return { top: -d.fontSize * 0.75, left, width: w, height: h };
    }
}
class ShapeLayer extends Layer {
    constructor(comp) {
        super(comp, "Shape Layer " + (comp._layers.filter(l => l instanceof ShapeLayer).length + 1), "shape");
        const root = GRP("ADBE Root Vectors Group", "Contents", [], VEC);
        this._root._children.splice(1, 0, root); root.parentProperty = this._root;
    }
    _rect() {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        const walk = (g, ox, oy) => {
            g._children.forEach(c => {
                if (c.matchName === "ADBE Vector Group") { const p = c.property("ADBE Vector Transform Group").property("ADBE Vector Position").value; walk(c.property("ADBE Vectors Group"), ox + p[0], oy + p[1]); }
                const box = (cx, cy, w, h) => { minX = Math.min(minX, ox + cx - w / 2); maxX = Math.max(maxX, ox + cx + w / 2); minY = Math.min(minY, oy + cy - h / 2); maxY = Math.max(maxY, oy + cy + h / 2); };
                if (c.matchName === "ADBE Vector Shape - Rect") { const s = c.property("ADBE Vector Rect Size").value, p = c.property("ADBE Vector Rect Position").value; box(p[0], p[1], s[0], s[1]); }
                if (c.matchName === "ADBE Vector Shape - Ellipse") { const s = c.property("ADBE Vector Ellipse Size").value, p = c.property("ADBE Vector Ellipse Position").value; box(p[0], p[1], s[0], s[1]); }
                if (c.matchName === "ADBE Vector Shape - Star") { const r = c.property("ADBE Vector Star Outer Radius").value; box(0, 0, 2 * r, 2 * r); }
                if (c.matchName === "ADBE Vector Shape - Group") { c.property("ADBE Vector Shape").value.vertices.forEach(v => box(v[0], v[1], 0, 0)); }
            });
        };
        walk(this.property("ADBE Root Vectors Group"), 0, 0);
        if (minX === Infinity) return { top: 0, left: 0, width: 0, height: 0 };
        return { top: minY, left: minX, width: maxX - minX, height: maxY - minY };
    }
}
class CameraLayer extends Layer {
    constructor(comp, name, poi) {
        super(comp, name, "camera");
        this.property("ADBE Transform Group").property("ADBE Anchor Point")._value = [poi[0], poi[1], 0];
        this.property("ADBE Transform Group").property("ADBE Position")._value = [poi[0], poi[1], -2666.7];
        const o = GRP("ADBE Camera Options Group", "Camera Options", [P("ADBE Camera Zoom", "Zoom", PVT.OneD, 2666.7), P("ADBE Camera Depth of Field", "Depth of Field", PVT.OneD, 0), P("ADBE Camera Focus Distance", "Focus Distance", PVT.OneD, 2666.7), P("ADBE Camera Aperture", "Aperture", PVT.OneD, 25.3), P("ADBE Camera Blur Level", "Blur Level", PVT.OneD, 100)]);
        this._root._attach(o);
    }
}
class LightLayer extends Layer {
    constructor(comp, name, poi) {
        super(comp, name, "light");
        let lt = G.LightType.SPOT;
        Object.defineProperty(this, "lightType", { get: () => lt, set: v => { if (!Object.values(G.LightType).includes(v)) throw aeErr("lightType: bad LightType"); lt = v; } });
        this.property("ADBE Transform Group").property("ADBE Anchor Point")._value = [poi[0], poi[1], 0];
        const o = GRP("ADBE Light Options Group", "Light Options", [P("ADBE Light Intensity", "Intensity", PVT.OneD, 100), P("ADBE Light Color", "Color", PVT.COLOR, [1, 1, 1, 1]), P("ADBE Light Cone Angle", "Cone Angle", PVT.OneD, 90), P("ADBE Light Cone Feather 2", "Cone Feather", PVT.OneD, 50), P("ADBE Light Falloff Type", "Falloff", PVT.OneD, 1, { static: true }), P("ADBE Light Shadow Darkness", "Shadow Darkness", PVT.OneD, 100)]);
        this._root._attach(o);
    }
}
G.Layer = Layer; G.AVLayer = AVLayer; G.TextLayer = TextLayer; G.ShapeLayer = ShapeLayer; G.CameraLayer = CameraLayer; G.LightLayer = LightLayer;

class LayerCollection {
    constructor(c) { this._c = c; }
    get length() { return this._c._layers.length; }
    _top(l) { this._c._layers.unshift(l); return l; }
    addSolid(color, name, w, h, pa, dur) {
        if (!Array.isArray(color) || color.length !== 3 || color.some(x => x < 0 || x > 1)) throw aeErr("addSolid: color must be [r,g,b] 0..1 (got " + JSON.stringify(color) + ")");
        if (typeof name !== "string") throw aeErr("addSolid: name must be a string");
        if (!(w >= 1 && h >= 1)) throw aeErr("addSolid: bad size");
        const src = project._add(new FootageItem(name, w, h, dur || this._c.duration, new SolidSource(color)), project._solidsFolder());
        return this._top(new AVLayer(this._c, src, "solid"));
    }
    addNull(dur) {
        const src = project._add(new FootageItem("Null " + (ITEM_ID), 100, 100, dur || this._c.duration, new SolidSource([1, 1, 1])), project._solidsFolder());
        const l = new AVLayer(this._c, src, "null"); l.nullLayer = true; l.name = "Null " + (this._c._layers.length + 1); return this._top(l);
    }
    addText(t) { if (t === undefined) t = ""; return this._top(new TextLayer(this._c, String(t))); }
    addBoxText(size, t) { if (!Array.isArray(size) || size.length !== 2) throw aeErr("addBoxText: size must be [w,h]"); return this._top(new TextLayer(this._c, String(t || ""), size)); }
    addShape() { return this._top(new ShapeLayer(this._c)); }
    addCamera(name, poi) { if (!Array.isArray(poi) || poi.length !== 2) throw aeErr("addCamera: centerPoint must be [x,y]"); return this._top(new CameraLayer(this._c, name, poi)); }
    addLight(name, poi) { if (!Array.isArray(poi) || poi.length !== 2) throw aeErr("addLight: centerPoint must be [x,y]"); return this._top(new LightLayer(this._c, name, poi)); }
    add(item, dur) {
        if (!(item instanceof FootageItem || item instanceof CompItem)) throw aeErr("layers.add: item must be footage or a comp");
        if (item === this._c) throw aeErr("Can't add a comp to itself");
        return this._top(new AVLayer(this._c, item, item instanceof CompItem ? "precomp" : "footage"));
    }
    byName(n) { return this._c._layers.find(l => l.name === n) || null; }
    precompose(indices, name, moveAll) {
        if (!Array.isArray(indices) || !indices.length) throw aeErr("precompose: needs an array of layer indices");
        const c = this._c, ls = indices.map(i => c.layer(i));
        const nc = project.items.addComp(name, c.width, c.height, 1, c.duration, c.frameRate);
        const firstIdx = Math.min.apply(null, indices);
        ls.forEach(l => { c._layers.splice(c._layers.indexOf(l), 1); l.containingComp = nc; nc._layers.push(l); });
        const pl = new AVLayer(c, nc, "precomp"); c._layers.splice(firstIdx - 1, 0, pl);
        return nc;
    }
}

// ---------------- project, render queue, app ----------------
const project = {
    _items: [], activeItem: null, file: null, bitsPerChannel: 8,
    get numItems() { return this._items.length; },
    item(i) { if (i < 1 || i > this._items.length) throw aeErr(`project.item(${i}) out of range`); return this._items[i - 1]; },
    _add(it, parent) { it._parentFolder = parent || this.rootFolder; this._items.push(it); return it; },
    _solidsFolder() { let f = this._items.find(i => i instanceof FolderItem && i.name === "Solids"); return f || this._add(new FolderItem("Solids")); },
    importFile(io) {
        if (!io || !io.file) throw aeErr("importFile needs ImportOptions");
        if (!io.file.exists) throw aeErr("importFile: file does not exist: " + io.file.fsName);
        const ext = path.extname(io.file.name).toLowerCase();
        const still = [".png", ".jpg", ".jpeg", ".psd", ".ai", ".tif", ".tiff", ".gif", ".bmp"].includes(ext);
        const it = this._add(new FootageItem(io.file.name, 1920, 1080, still ? 0 : 10, new G.FileSource()));
        it._ext = ext; it.file = io.file; it.hasAudio = [".wav", ".mp3", ".aif", ".aiff", ".m4a", ".mp4", ".mov"].includes(ext); return it;
    },
    dirty: true,
    save(f) { if (f) this.file = f; if (!this.file) throw aeErr("project.save(): project has never been saved; give a File"); fs.writeFileSync(this.file.fsName, "SIMULATED AE PROJECT\n" + JSON.stringify(this._items.map(i => i.name))); return true; },
    close() {},
    renderQueue: null
};
project.rootFolder = new FolderItem("Root"); project.rootFolder._parentFolder = null;
project.items = {
    addComp: (name, w, h, pa, dur, fps) => { if (typeof name !== "string") throw aeErr("addComp: name must be a string"); return project._add(new CompItem(name, w, h, pa, dur, fps)); },
    addFolder: n => project._add(new FolderItem(n))
};
G.RQItemStatus = { WILL_CONTINUE: 3012, NEEDS_OUTPUT: 3013, UNQUEUED: 3014, QUEUED: 3015, RENDERING: 3016, USER_STOPPED: 3017, ERR_STOPPED: 3018, DONE: 3019 };
const TEMPLATES = ["TIFF Sequence with Alpha", "Best Settings", "High Quality", "High Quality with Alpha", "H.264 - Match Render Settings - 15 Mbps", "H.264 - Match Render Settings - 5 Mbps", "H.264 - Match Render Settings - 40 Mbps", "Lossless", "Lossless with Alpha", "Apple ProRes 422 HQ", "Apple ProRes 4444"];
project.renderQueue = {
    _items: [], get numItems() { return this._items.length; },
    items: { add(c) { if (!(c instanceof CompItem)) throw aeErr("renderQueue.items.add needs a CompItem"); const om = { templates: TEMPLATES.slice(), _t: "High Quality", file: null, applyTemplate(n) { if (!TEMPLATES.includes(n)) throw aeErr(`Output module template "${n}" not found`); this._t = n; } }; const rq = { comp: c, status: G.RQItemStatus.QUEUED, render: true, timeSpanStart: 0, timeSpanDuration: c.duration, outputModule: i => { if (i !== 1) throw aeErr("outputModule index"); return om; }, remove: () => { const a = project.renderQueue._items; if (a.indexOf(rq) < 0) throw aeErr("render queue item already removed"); a.splice(a.indexOf(rq), 1); } }; project.renderQueue._items.push(rq); return rq; } },
    item(i) { return this._items[i - 1]; },
    render() {
        this._items.forEach(r => {
            if (!r.render || r.status !== G.RQItemStatus.QUEUED) return;
            const om = r.outputModule(1); if (!om.file) throw aeErr("Render: output file not set");
            if (r.timeSpanDuration <= 0 || r.timeSpanStart < 0) throw aeErr("Render: bad time span");
            fs.writeFileSync(om.file.fsName.replace(/\[#+\]/, "00000"), "SIMULATED RENDER of " + r.comp.name + " via " + om._t); r.status = G.RQItemStatus.DONE;
        });
        sim.notes.push("render() wrote placeholder files (simulator can't render video)");
    },
    queueInAME(go) { this._items.forEach(r => { if (!r.outputModule(1).file) throw aeErr("queueInAME: output file not set"); }); sim.notes.push("queueInAME: " + this._items.length + " item(s) would go to Media Encoder"); this._items = []; }
};
G.ImportOptions = function (file) { this.file = file; this.importAs = G.ImportAsType.FOOTAGE; this.canImportAs = t => [".psd", ".ai"].includes(path.extname(file.name).toLowerCase()) || t === G.ImportAsType.FOOTAGE; };

const MENU = { "Create Shapes from Vector Layer": 3973, "Convert Audio to Keyframes": 4218 };
G.app = {
    project, version: "25.0x0 (SIMULATOR)", isSimulator: true, buildName: "sim", language: 0,
    beginUndoGroup(n) { undoDepth++; }, endUndoGroup() { if (undoDepth <= 0) throw aeErr("endUndoGroup without beginUndoGroup"); undoDepth--; },
    newProject() { return project; },
    findMenuCommandId(n) { return MENU[n] || 0; },
    executeCommand(id) {
        if (id === 3973) {
            const c = project.activeItem; if (!(c instanceof CompItem)) throw aeErr("executeCommand 3973: no active comp");
            const sel = c.selectedLayers.filter(l => l.source && l.source._ext === ".ai");
            sel.forEach(l => { const s = new ShapeLayer(c); s.name = l.name + " Outlines"; s.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); c._layers.splice(c._layers.indexOf(l), 0, s); l.enabled = false; });
            return;
        }
        if (id === 4218) {
            const c = project.activeItem; if (!(c instanceof CompItem)) throw aeErr("Convert Audio to Keyframes: no active comp");
            const sel = c.selectedLayers.filter(l => l.source && l.source.hasAudio);
            if (!sel.length) return;                                   // real AE silently does nothing
            const n = c.layers.addNull(); n.name = "Audio Amplitude";
            ["Left Channel", "Right Channel", "Both Channels"].forEach(nm => {
                const fx = n.property("ADBE Effect Parade").addProperty("ADBE Slider Control"); fx.name = nm;
                const sl = fx.property(1);
                for (let f = 0; f < Math.round(c.duration * c.frameRate); f++) { const t = f / c.frameRate, ph = t % 0.5; sl.setValueAtTime(t, ph < 0.08 ? 30 : 2); }
            });
            sim.notes.push("Convert Audio to Keyframes: simulated amplitude = a beat every 0.5s");
            return;
        }
        sim.notes.push("executeCommand(" + id + ") not simulated");
    },
    scheduleTask() { return 0; }, cancelTask() {}, purge() {}, activate() {}
};
const sim = { notes: [] };
G.system = {
    callSystem(cmd) {
        const bat = String(cmd).match(/^"?([^"]+\.bat)"?\s*$/i);
        if (bat) {                                                   // lib._shell(): run the command line in the .bat, write its log
            const lines = fs.readFileSync(bat[1], "utf8").split(/\r?\n/), line = lines[2] || "";
            const m = line.match(/^(.*) > "([^"]+)" 2>&1$/), inner = m ? m[1].replace(/%%/g, "%") : line;
            let log = "";
            if (/aerender\.exe"/i.test(inner)) {
                const o = inner.match(/-output "([^"]+)"/), p = inner.match(/-project "([^"]+)"/);
                if (!p || !fs.existsSync(p[1])) log = "aerender ERROR: project file not found";
                else if (o) { fs.writeFileSync(o[1].replace(/\[(#+)\]/, (a, h) => "0".repeat(h.length)), "SIMULATED aerender output"); log = "PROGRESS: simulated aerender render"; sim.notes.push("aerender simulated (placeholder file)"); }
            } else log = G.system.callSystem(inner);
            if (m) fs.writeFileSync(m[2], log || "");
            return "";
        }
        if (/-version/.test(cmd) && /ffmpeg/i.test(cmd)) return "ffmpeg version 0.0-sim";
        const outs = String(cmd).match(/"([^"]+\.(gif|mp4|mov|png))"\s*$/i);
        if (outs) { fs.writeFileSync(outs[1], "SIMULATED " + outs[2]); sim.notes.push("system.callSystem simulated (placeholder " + outs[2] + ")"); return ""; }
        sim.notes.push("system.callSystem not run in simulator: " + String(cmd).slice(0, 80)); return "";
    },
    osName: "Windows (sim)"
};
G.BridgeTalk = { getSpecifier(n) { return null; }, isRunning() { return false; } };
G.__sim = sim;
module.exports = { sim, project };
