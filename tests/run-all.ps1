<#
Runs every check that does not need After Effects:
  1. scripts/selftest.jsx in the AE simulator (-DryRun)
  2. every script in examples/
  3. every "## Example" code block in references/scripting.md
Exits 1 if anything fails. Needs Node.js. Used by CI; run it locally before a PR:
  powershell -NoProfile -ExecutionPolicy Bypass -File tests\run-all.ps1
Add -Real to run the self-test in real After Effects as well.
#>
param([switch]$Real)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$runner = Join-Path $root 'scripts\run-ae.ps1'
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('ae-skill-tests-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Force $tmp | Out-Null
$fail = 0

function Invoke-Check([string]$name, [string]$file, [string[]]$extra) {
    $out = & powershell -NoProfile -ExecutionPolicy Bypass -File $runner -File $file @extra | Out-String
    try { $r = $out | ConvertFrom-Json } catch { $r = $null }
    $ok = $r -and $r.ok
    if ($ok -and $r.result -and ($r.result.PSObject.Properties.Name -contains 'failed') -and $r.result.failed -gt 0) { $ok = $false }
    if ($ok -and $r.simulator -and $r.simulator.es3Problems -and @($r.simulator.es3Problems).Count -gt 0) { $ok = $false }
    if ($ok) { Write-Host "PASS  $name" -ForegroundColor Green }
    else {
        Write-Host "FAIL  $name" -ForegroundColor Red
        Write-Host ($out.Substring(0, [Math]::Min(3000, $out.Length)))
        $script:fail++
    }
    return $r
}

# 1. self-test
$st = Invoke-Check 'selftest (simulator)' (Join-Path $root 'scripts\selftest.jsx') @('-DryRun', '-TimeoutSec', '300')
if ($st -and $st.result) {
    Write-Host ("      {0} passed, {1} failed" -f $st.result.passed, $st.result.failed)
    foreach ($t in @($st.result.results)) { if (-not $t.ok) { Write-Host ("      x {0}: {1}" -f $t.name, $t.info) -ForegroundColor Red } }
}

# 2. examples
Get-ChildItem (Join-Path $root 'examples') -Filter *.jsx | ForEach-Object {
    Invoke-Check ("example " + $_.Name) $_.FullName @('-DryRun') | Out-Null
}

# 3. doc examples. Some of them work on comps the user already has ("Intro", "Outro", "Main"),
#    so a fixture creates those first, only when the example asks for one with comp("...").
$fixture = @'
function __fx(name, build) { try { return comp(name); } catch (e) { var c = newComp(name, { duration: 70 }); if (build) build(c); return c; } }
__fx("Intro");
__fx("Outro", function (c) {
    for (var i = 0; i < 4; i++) addShape(c, "rect", { size: [120, 300 + i * 60], name: "bld" + (i + 1) });
    for (var j = 0; j < 2; j++) addShape(c, "ellipse", { size: [220, 90], name: "cloud" + (j + 1) });
});
__fx("Main");
'@
$doc = [IO.File]::ReadAllText((Join-Path $root 'references\scripting.md'), [Text.Encoding]::UTF8)
$rx = [regex]'(?ms)^## (Example [^\r\n]*)\r?\n```js\r?\n(.*?)\r?\n```'
foreach ($m in $rx.Matches($doc)) {
    $title = $m.Groups[1].Value
    $f = Join-Path $tmp (($title -replace '[^A-Za-z0-9]+', '_') + '.jsx')
    $code = $m.Groups[2].Value
    if ($code -match '(comp|queueInAME)\("') { $code = $fixture + $code }
    [IO.File]::WriteAllText($f, $code)
    Invoke-Check ("docs: " + $title) $f @('-DryRun') | Out-Null
}

# 4. optional: real After Effects
if ($Real) {
    Invoke-Check 'selftest (real After Effects)' (Join-Path $root 'scripts\selftest.jsx') @('-TimeoutSec', '550') | Out-Null
}

Remove-Item -Recurse -Force $tmp
if ($fail) { Write-Host "$fail check(s) failed" -ForegroundColor Red; exit 1 }
Write-Host 'All checks passed' -ForegroundColor Green
