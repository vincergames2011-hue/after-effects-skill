# Contributing

Thanks for helping improve the skill. Issues and pull requests are welcome.

## Before you open a PR

1. Keep scripts **ES3-safe** (ExtendScript): no `let`/`const`, arrow functions, template literals, `Array.map/forEach/indexOf` or `JSON`. The simulator flags these.
2. Run the checks that don't need After Effects:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File tests\run-all.ps1
   ```
3. If you have After Effects, also run the real self-test and say which version you used:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File tests\run-all.ps1 -Real
   ```
4. New helper in `scripts/lib.jsx`? Add a test to `scripts/selftest.jsx`, document it in `references/scripting.md`, and add a row to the decision guide in `SKILL.md` saying **when** to use it.
5. If you add an effect, check its matchName and parameter IDs in real AE and add them to `scripts/sim/ae-sim.js`.

## Reporting bugs

Include your AE version and OS, the script you ran and the JSON the runner returned.

## Style

- Prefer one-call helpers with sensible defaults over many raw steps.
- Look at what you built: render a frame with `snapshot()` and check it before claiming it works.
