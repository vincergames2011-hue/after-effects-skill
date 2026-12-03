<div align="center">

# After Effects Skill for Claude Code

**Claude builds, animates and renders in Adobe After Effects for you, and teaches you how and *when* to use each technique.**

[![Self-test](https://github.com/vincergames2011-hue/after-effects-skill/actions/workflows/selftest.yml/badge.svg)](https://github.com/vincergames2011-hue/after-effects-skill/actions/workflows/selftest.yml)
![After Effects](https://img.shields.io/badge/After%20Effects-2024%E2%80%932027-9999FF?logo=adobeaftereffects&logoColor=white)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS-informational)
![Checks](https://img.shields.io/badge/self--test-69%2F69%20in%20real%20AE-brightgreen)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<img src="docs/images/new-fx.png" alt="Particles, a rigged character, cartoon FX and shape morphing, all rendered by the skill in After Effects" width="100%">

<sub>Every frame above was built by a script and rendered by After Effects. Top: snow, sparks, magic, bubbles and smoke particles. Bottom: a rigged character waving, a cartoon smear with speed lines, and shape morphing with a liquid blob.</sub>

</div>

---

## What it does

This is a [Claude Code skill](https://docs.claude.com/en/docs/claude-code/skills). Once it's installed, you can ask Claude things like:

> *"Make me a 10-second logo intro with a yellow accent and export it as MP4."*
> *"Add snow and a character that walks in and waves."*
> *"Why does my animation look robotic?"*

Claude then:

1. **Drives After Effects directly** by running ExtendScript in your open copy of AE, through a small runner that returns JSON. Each run is a single undo step.
2. **Checks its own work**: it renders frames, looks at them, and fixes what looks wrong.
3. **Exports** to MP4, MOV (with alpha), GIF or an image sequence using `aerender`.
4. **Coaches you**: it gives step-by-step recipes with real values and shortcuts, a decision guide for *when* to use each technique, and the order to build a whole project in.

## Features

| Area | What's included |
|---|---|
| **Core** | Comps, solids, nulls, text, shapes, footage import, Illustrator to shapes, anchor points that don't move the art, eased keyframes (`snappy`, `smooth`, `anticip`, `hold`), parenting, precomps, masks, track mattes, blend modes, markers |
| **Templates** | Lower third, logo reveal, kinetic type, counter, title card, typewriter, callout, bar chart, donut, progress bar, slideshow, countdown, confetti, burst |
| **Animation menu** | 27 entrance styles and 14 exit styles (`animateIn`, `animateOut`, `staggerIn`), plus hover, pulse, orbit, flicker, glitch, shake, parallax and path-follow |
| **Transitions** | Push, colour wipe, iris, zoom, cross-dissolve, whip pan |
| **Pro tools** | Expressions (wiggle, loopOut, overshoot), Trim Paths draw-on, Repeater, per-character text animators, 3D layers, cameras, dolly moves, lights |
| **Particles** | Snow, rain, dust, embers, sparks, magic, bubbles and smoke, built on CC Particle Systems II (ships with AE, no plugins). Weather is pre-rolled so the first frame is already full. |
| **Characters** | A rigged flat character with idle, walk, run, jump and wave. Walk speed comes from the stride, so the feet don't slide. `rig()` animates your own parented artwork the same way. |
| **Morphing & liquid** | Morphs between 9 shapes (circle, square, triangle, diamond, hexagon, star, heart, drop, blob) with colour; a wobbling liquid blob; a gooey merge; a liquid splash |
| **Cartoon FX** | Squash & stretch, smears, toon move (anticipate, shoot, overshoot, settle), speed and focus lines, impact frames, line boil, dust puffs |
| **Footage** | Green-screen keying (Keylight, spill suppression, choke) and audio beat detection for cutting to music |
| **Output** | Frame snapshots (PNG), project save, `exportVideo` to mp4, mov, gif or tif through `aerender`, Media Encoder queue |

<img src="docs/images/dataviz.png" alt="Animated infographic: donut chart, bar chart and progress bar" width="100%">

<sub>An animated infographic, `barChart` + `donut` + `progressBar` + `counter`, rendered at several points in time.</sub>

## Requirements

- **Claude Code**: the CLI, desktop app or IDE extension.
- **Adobe After Effects**, tested on **AE 2027 (Windows)**. Other recent versions should work; run the self-test to check.
- In AE, turn on **Edit → Preferences → Scripting & Expressions → "Allow Scripts to Write Files and Access Network"**.
- **Node.js** *(optional)*, for `-DryRun` mode, which checks scripts without After Effects.
- **ffmpeg** *(optional)*, for MP4 and GIF export. It's found on your PATH or in common install folders.

## Install

Clone the repo into your Claude Code skills folder:

```powershell
# Windows
git clone https://github.com/vincergames2011-hue/after-effects-skill.git "$HOME\.claude\skills\after-effects"
```

```bash
# macOS
git clone https://github.com/vincergames2011-hue/after-effects-skill.git ~/.claude/skills/after-effects
```

Start a new Claude Code session. The skill loads by itself whenever you mention After Effects.

## Quick start

Check that After Effects is found:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.claude\skills\after-effects\scripts\run-ae.ps1" -Check
```

Run the self-test once on a new machine. It runs 69 checks in a temporary project folder and then cleans up after itself:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.claude\skills\after-effects\scripts\run-ae.ps1" -File "$HOME\.claude\skills\after-effects\scripts\selftest.jsx" -TimeoutSec 550
```

Try an example. Add `-DryRun` to test it without After Effects:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.claude\skills\after-effects\scripts\run-ae.ps1" -File "$HOME\.claude\skills\after-effects\examples\promo-10s.jsx"
```

Or just ask Claude: *"Use After Effects to make a lower third for Jane Doe, Product Designer."*

### Writing your own build script

Every helper in `scripts/lib.jsx` is preloaded, and `return` sends a value back as JSON:

```js
var c = newComp("Hello", { duration: 5, bg: "#111111" });
var t = addText(c, "HELLO", { size: 180 });
animateIn(t, 0.3, "pop");
particles(c, "magic", { follow: t });
return snapshot(c, 1.5, Folder.temp.fsName + "/hello.png");
```

The full API, effect matchNames and worked examples are in [`references/scripting.md`](references/scripting.md).

## How it works

```
Claude ──► run-ae.ps1 / run-ae.sh ──► After Effects (ExtendScript + lib.jsx)
               │                              │
               └──── -DryRun ──► Node AE simulator (scripts/sim)
                                              ▼
                              {"ok":true,"result":...}  or  {"ok":false,"error":...,"userLine":n}
```

- **`scripts/lib.jsx`**: about 140 helpers and templates in ES3-safe ExtendScript.
- **`scripts/run-ae.ps1` / `run-ae.sh`**: wraps your script in an undo group and error handler, sends it to AE, and waits for the JSON result.
- **`scripts/sim/`**: a strict model of the AE scripting API for dry runs. It catches wrong matchNames, ES3 syntax AE would reject, setting a value on a keyframed property, bad ease arrays and parenting loops. It can't render pixels or evaluate expressions.
- **`SKILL.md` + `references/`**: the coaching side. It has a decision guide, recipes, animation principles, production order and shortcuts, all with *when-to-use* guidance.

## Repository layout

```
SKILL.md                 Skill entry point (loaded by Claude Code)
references/
  techniques.md          Step-by-step recipes with exact values
  advanced.md            Animation principles, Graph Editor, expressions, 3D, tracking, particles, rigs
  scripting.md           lib.jsx API, effect matchNames, worked examples
  project-workflow.md    Production order for a whole video
  shortcuts.md           Keyboard shortcuts (Windows and Mac)
  course-notes.md        Lesson-by-lesson notes behind the recipes
scripts/
  lib.jsx                Helper library
  run-ae.ps1, run-ae.sh  Runners for Windows and macOS
  selftest.jsx           69 checks covering every helper and template
  sim/                   Node.js After Effects simulator for -DryRun
examples/                Ready-to-run build scripts
docs/images/             README images (rendered by the skill)
```

## Testing

| What | Where | Result |
|---|---|---|
| Self-test, real AE 2027 (Windows) | `scripts/selftest.jsx` | **69 / 69 pass**, measuring real behaviour such as walk distance, jump height, stretch % and smear blur |
| Self-test, simulator | GitHub Actions, every push | 69 / 69, no ES3 problems |
| Doc examples, simulator | GitHub Actions | All examples in `references/scripting.md` and `examples/` |
| Export | `exportVideo` via aerender | mp4 and mov verified in real AE 2027 |

## Known limits

- **Puppet pins can't be placed by script** (an After Effects API limit). Characters use parented shape puppets, and realistic bending limbs still need the Puppet tool by hand.
- **Particles use the built-in CC Particle Systems II.** Advanced 3D particles need a paid plugin such as Trapcode Particular.
- Particle sizes are tuned for 1920×1080 and scale with the comp, but very small or very large comps may need tweaking.
- **The macOS runner (`run-ae.sh`) is included but hasn't been tested on a Mac yet.** Reports are welcome.
- On some GPU and driver combinations, AE's in-app Render Queue fails after the first render. That's why export uses `aerender` by default.

## Contributing

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). Please run the self-test, both dry run and real AE if you can, before opening a PR.

## Credits

The beginner recipes and production workflow come from the author's own notes on Gareth David's free course *Adobe After Effects for Beginners*. The advanced techniques, scripting library, simulator and tests are original to this project.

*Adobe and After Effects are trademarks of Adobe Inc. This project is not affiliated with or endorsed by Adobe.*

## License

[MIT](LICENSE)
