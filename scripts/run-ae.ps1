<#
Runs ExtendScript inside Adobe After Effects (or the built-in simulator) and prints a JSON result.

  run-ae.ps1 -Code 'var c = newComp("Test"); return describe();'
  run-ae.ps1 -File C:\path\build.jsx
  run-ae.ps1 -File C:\path\build.jsx -DryRun   # run in the AE simulator (no After Effects needed)
  run-ae.ps1 -Check                            # find AfterFX.exe

Your code runs inside a function (so `return x` sends x back as JSON), wrapped in one undo group
("Claude"), with every helper from lib.jsx available. Output: {"ok":true,"result":...} or
{"ok":false,"error":"...","line":n,"userLine":n} where userLine is the line in YOUR code
(or "libLine" when the error is inside lib.jsx).

Real AE needs: Edit > Preferences > Scripting & Expressions > "Allow Scripts to Write Files and
Access Network" ON. If AE isn't running, AfterFX.exe -r starts it first (slow; raise -TimeoutSec).
Set $env:AE_EXE to override the AfterFX.exe path.
#>
param(
    [string]$Code,
    [string]$File,
    [int]$TimeoutSec = 180,
    [switch]$Check,
    [switch]$DryRun
)
$ErrorActionPreference = 'Stop'

function Find-AfterFX {
    if ($env:AE_EXE -and (Test-Path $env:AE_EXE)) { return $env:AE_EXE }
    $roots = @("$env:ProgramFiles\Adobe", "${env:ProgramFiles(x86)}\Adobe")
    Get-PSDrive -PSProvider FileSystem | ForEach-Object { $roots += (Join-Path $_.Root 'Program Files\Adobe') }
    $hits = foreach ($r in ($roots | Select-Object -Unique)) {
        if (Test-Path $r) { Get-ChildItem $r -Directory -Filter 'Adobe After Effects*' -ErrorAction SilentlyContinue |
            ForEach-Object { Join-Path $_.FullName 'Support Files\AfterFX.exe' } | Where-Object { Test-Path $_ } }
    }
    return ($hits | Sort-Object -Descending | Select-Object -First 1)
}

$exe = $null
if (-not $DryRun) {
    $exe = Find-AfterFX
    if (-not $exe) {
        Write-Output '{"ok":false,"error":"After Effects not found. Install it via Creative Cloud, or set $env:AE_EXE to the full path of AfterFX.exe. Use -DryRun to test the script in the simulator meanwhile."}'
        exit 2
    }
    if ($Check) {
        $running = [bool](Get-Process AfterFX -ErrorAction SilentlyContinue)
        Write-Output (@{ ok = $true; exe = $exe; running = $running } | ConvertTo-Json -Compress)
        exit 0
    }
}

if ($File) { $Code = [IO.File]::ReadAllText((Resolve-Path $File)) }
if (-not $Code) { throw 'Give -Code or -File' }

$lib = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'lib.jsx')).Replace("`r`n", "`n")
$Code = $Code.Replace("`r`n", "`n")
$work = Join-Path $env:TEMP ('claude-ae-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $work | Out-Null
$result = Join-Path $work 'result.json'
$wrapper = Join-Path $work 'run.jsx'
$resultJs = $result -replace '\\', '/'
$started = Join-Path $work 'started'
$startedJs = $started -replace '\\', '/'
$runId = Split-Path $work -Leaf

$pre = $lib + "`n`n(function () {`n" +
"    var __out = new File(`"$resultJs`");`n" +
"    function __w(s) { __out.encoding = `"UTF-8`"; __out.open(`"w`"); __out.write(s); __out.close(); }`n" +
"    if (`$.global[`"$runId`"]) return; `$.global[`"$runId`"] = true;   // never run twice if re-sent`n" +
"    try { var __s = new File(`"$startedJs`"); __s.open(`"w`"); __s.write(`"1`"); __s.close(); } catch (__e) {}`n" +
"    app.beginUndoGroup(`"Claude`");`n" +
"    try {`n" +
"        var __r = (function () {`n"
$post = "`n        })();`n" +
"        __w(AE.json({ ok: true, result: (__r === undefined ? null : __r) }));`n" +
"    } catch (e) {`n" +
"        __w(AE.json({ ok: false, error: String(e), line: e.line }));`n" +
"    } finally {`n" +
"        app.endUndoGroup();`n" +
"    }`n" +
"})();`n"
$userStart = ($pre -split "`n").Count            # first line of the user's code in run.jsx
$libLines = ($lib -split "`n").Count
[IO.File]::WriteAllText($wrapper, $pre + $Code + $post)

if ($DryRun) {
    $node = (Get-Command node -ErrorAction SilentlyContinue).Source
    if (-not $node) { Write-Output '{"ok":false,"error":"-DryRun needs Node.js (nodejs.org)."}'; exit 2 }
    & $node (Join-Path $PSScriptRoot 'sim\run-sim.js') $wrapper $result $userStart | Out-Null
} else {
    $deadline = (Get-Date).AddSeconds($TimeoutSec)
    if (-not (Get-Process AfterFX -ErrorAction SilentlyContinue)) {
        # AE is closed. "AfterFX -r script" on a cold start loses the script in AE 2027 (verified), so:
        # start AE plainly, wait for a responsive main window, then hand over like the warm path.
        Start-Process -FilePath $exe | Out-Null
        do {
            Start-Sleep -Seconds 1
            $p = Get-Process AfterFX -ErrorAction SilentlyContinue | Select-Object -First 1
        } until (($p -and $p.MainWindowHandle -ne 0 -and $p.Responding -and $p.MainWindowTitle -match 'After Effects') -or (Get-Date) -gt $deadline)
        Start-Sleep -Seconds 3
    }
    # The call operator hands the script to the running AE and returns at once.
    # (Start-Process / Process.Start lose the -r hand-off in AE 2027 - verified.)
    & $exe -r $wrapper | Out-Null
    # AE may still be loading or busy and drop the hand-off: re-send until the script reports it started.
    # The $.global guard in the wrapper makes a re-sent script a no-op if the first one did arrive.
    $resend = (Get-Date).AddSeconds(15)
    while (-not (Test-Path $result) -and (Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 500
        if (-not (Test-Path $started) -and (Get-Date) -gt $resend) { & $exe -r $wrapper | Out-Null; $resend = (Get-Date).AddSeconds(15) }
    }
}

if (-not (Test-Path $result)) {
    if (Test-Path $started) { $why = 'The script STARTED but did not finish: a long render, a modal dialog AE opened, or an endless loop. Check AE.' }
    else { $why = 'AE never started the script: a syntax error (run -DryRun to see it), a modal dialog already open in AE, AE still loading (raise -TimeoutSec), or Preferences > Scripting & Expressions > Allow Scripts to Write Files and Access Network is OFF.' }
    Write-Output ('{"ok":false,"error":"No result after ' + $TimeoutSec + 's. ' + $why + ' Script kept at ' + ($wrapper -replace '\\', '/') + '"}')
    exit 1
}
Start-Sleep -Milliseconds 200
$out = [IO.File]::ReadAllText($result)
try {
    $obj = $out | ConvertFrom-Json
    if ($obj.line) {
        if ($obj.line -ge $userStart -and $obj.line -lt ($userStart + ($Code -split "`n").Count)) { $obj | Add-Member userLine ($obj.line - $userStart + 1) }
        elseif ($obj.line -le $libLines) { $obj | Add-Member libLine $obj.line }
    }
    $out = $obj | ConvertTo-Json -Compress -Depth 50
} catch { }
Write-Output $out
Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
if ($out -match '"ok":\s*false') { exit 1 }
