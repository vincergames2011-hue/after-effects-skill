#!/bin/bash
# macOS runner: same contract as run-ae.ps1.
#   run-ae.sh -c 'return describe();'
#   run-ae.sh -f build.jsx [-t 300]
#   run-ae.sh -f build.jsx --dry-run   # run in the AE simulator (needs node, no After Effects)
#   run-ae.sh --check
# Needs AE > Settings > Scripting & Expressions > "Allow Scripts to Write Files and Access Network" ON,
# and the first run asks macOS to let your terminal control After Effects (Automation permission).
# Override the app with AE_APP="Adobe After Effects 2025".
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"
CODE=""; FILE=""; TIMEOUT=180; CHECK=0; DRY=0
while [ $# -gt 0 ]; do
  case "$1" in
    -c) CODE="$2"; shift 2;;
    -f) FILE="$2"; shift 2;;
    -t) TIMEOUT="$2"; shift 2;;
    --check) CHECK=1; shift;;
    --dry-run) DRY=1; shift;;
    *) echo "unknown arg $1" >&2; exit 2;;
  esac
done

APP="${AE_APP:-}"
if [ $DRY = 0 ] && [ -z "$APP" ]; then
  APP="$(ls -d /Applications/Adobe\ After\ Effects*/Adobe\ After\ Effects*.app 2>/dev/null | sort -r | head -1)"
  APP="$(basename "${APP%.app}")"
fi
if [ $DRY = 0 ] && [ -z "$APP" ]; then
  echo '{"ok":false,"error":"After Effects not found in /Applications. Set AE_APP to the app name."}'; exit 2
fi
if [ $CHECK = 1 ] && [ $DRY = 0 ]; then
  RUN=false; pgrep -f "$APP" >/dev/null && RUN=true
  echo "{\"ok\":true,\"app\":\"$APP\",\"running\":$RUN}"; exit 0
fi
[ -n "$FILE" ] && CODE="$(cat "$FILE")"
[ -z "$CODE" ] && { echo "give -c or -f" >&2; exit 2; }

WORK="$(mktemp -d /tmp/claude-ae.XXXXXX)"
RESULT="$WORK/result.json"; WRAP="$WORK/run.jsx"
RESULT_JS="$RESULT"; command -v cygpath >/dev/null && RESULT_JS="$(cygpath -m "$RESULT")"   # Git Bash on Windows
{
  cat "$DIR/lib.jsx"
  cat <<EOF

(function () {
    var __out = new File("$RESULT_JS");
    function __w(s) { __out.encoding = "UTF-8"; __out.open("w"); __out.write(s); __out.close(); }
    app.beginUndoGroup("Claude");
    try {
        var __r = (function () {
EOF
  printf '%s\n' "$CODE"
  cat <<'EOF'
        })();
        __w(AE.json({ ok: true, result: (__r === undefined ? null : __r) }));
    } catch (e) {
        __w(AE.json({ ok: false, error: String(e), line: e.line }));
    } finally {
        app.endUndoGroup();
    }
})();
EOF
} > "$WRAP"

LIBLINES=$(wc -l < "$DIR/lib.jsx")
USERSTART=$(( LIBLINES + 8 ))          # lib + 7 wrapper lines before the user's code
CODELINES=$(printf '%s\n' "$CODE" | wc -l)
if [ $DRY = 1 ]; then
  command -v node >/dev/null || { echo '{"ok":false,"error":"--dry-run needs Node.js"}'; exit 2; }
  node "$DIR/sim/run-sim.js" "$WRAP" "$RESULT_JS" "$USERSTART" >/dev/null
else
  osascript -e "tell application \"$APP\" to DoScriptFile \"$WRAP\"" >/dev/null 2>&1 &
fi

END=$(( $(date +%s) + TIMEOUT ))
while [ ! -f "$RESULT" ] && [ "$(date +%s)" -lt "$END" ]; do sleep 0.5; done
if [ ! -f "$RESULT" ]; then
  echo "{\"ok\":false,\"error\":\"No result after ${TIMEOUT}s: a dialog is open in AE, the script is still running, Automation permission was denied, or 'Allow Scripts to Write Files' is off. Script kept at $WRAP\"}"
  exit 1
fi
sleep 0.2
OUT="$(cat "$RESULT")"
LINE=$(printf '%s' "$OUT" | sed -n 's/.*"line":\([0-9][0-9]*\).*/\1/p' | head -1)
if [ -n "$LINE" ]; then
  if [ "$LINE" -ge "$USERSTART" ] && [ "$LINE" -lt $(( USERSTART + CODELINES )) ]; then OUT="{\"userLine\":$(( LINE - USERSTART + 1 )),${OUT#\{}"
  elif [ "$LINE" -le "$LIBLINES" ]; then OUT="{\"libLine\":$LINE,${OUT#\{}"; fi
fi
echo "$OUT"; rm -rf "$WORK"
case "$OUT" in *'"ok":false'*) exit 1;; esac
