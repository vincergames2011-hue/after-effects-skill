---
name: after-effects
description: Adobe After Effects motion-graphics coach AND controller - drives After Effects directly by running ExtendScript (comps, layers, text, shapes, eased keyframes, expressions, Trim Paths, text animators, 3D cameras/lights, effects, masks, mattes, precomps, particles, rigged characters with walk/run/jump cycles, shape morphing and liquid, cartoon FX, snapshots, render/export) on Windows and macOS. Use when the user wants Claude to build, animate, edit, critique or render something in After Effects (AE), or asks how/when to animate in AE - keyframes, easing, graph editor, animation principles, shape layers, pen paths, masks, track mattes, text animation, expressions (wiggle, loopOut), Trim Paths, 3D/camera, tracking, keying, roto, presets, transitions, blend modes, adjustment layers, colour correction, precomps, nulls/parenting, motion blur, syncing to music, Ken Burns stills, 2D scene animation, or exporting with Media Encoder. Gives step-by-step recipes with real values and shortcuts, plus WHEN to use each technique and in what order to build a project.
---

# Adobe After Effects: how to animate and when to use each technique

This skill comes from Gareth David's 49-lesson course *Adobe After Effects for Beginners*. The course's final project is a 1:09 travel advert ("London Top 5"), 1920x1080 at 25fps, cut to music.

How to use this skill:
1. Work out what the user is building, then pick techniques with the **decision guide** below.
2. Give **step-by-step recipes**: the exact panel, property, shortcut and values to use. Recipes are in `references/techniques.md`.
3. For a whole video (advert, intro, explainer), follow the **production order** in `references/project-workflow.md`.
4. Shortcuts are in `references/shortcuts.md`. Windows keys are shown; on Mac, Ctrl becomes Cmd and Alt becomes Option.
5. `references/course-notes.md` has the notes lesson by lesson, if you need the exact source of a recipe.
6. `references/advanced.md` covers professional techniques beyond the course: animation principles, Graph Editor curves, expressions, Trim Paths, text animators, Repeater, 3D/camera/lights, tracking, keying, roto, Puppet, MOGRTs and social formats. Use it whenever the request goes past beginner level, or when critiquing motion.
7. **Critiquing an animation:** check it against the principles in `advanced.md` §1 (easing strength, hierarchy, stagger, overshoot, rest time, parallax) and give fixes with exact values.

Use AE vocabulary: comp, layer, CTI/playhead, stopwatch, keyframe, precomp, work area, Effect Controls (F3), switches/modes (F4).

---

## 0. Controlling After Effects directly

When the user wants something **made in AE** (not just explained), build it yourself by running ExtendScript in their running After Effects:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.claude\skills\after-effects\scripts\run-ae.ps1" -Check
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.claude\skills\after-effects\scripts\run-ae.ps1" -File C:\path\build.jsx
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.claude\skills\after-effects\scripts\run-ae.ps1" -Code 'return describe();'
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.claude\skills\after-effects\scripts\run-ae.ps1" -File C:\path\build.jsx -DryRun
```
On macOS use `bash ~/.claude/skills/after-effects/scripts/run-ae.sh --check | -f build.jsx | -c '...' [-t 300] [--dry-run]`; the first real run needs the Automation permission.

How it works:
- The script is wrapped in a function, so `return x` sends `x` back to you as JSON: `{"ok":true,"result":...}`, or `{"ok":false,"error":...,"userLine":n}`. `userLine` is the line in **your** code; `libLine` means the error came from inside `lib.jsx`.
- Each run is **one undo step** ("Claude"), so the user can undo a run with Ctrl+Z.
- All helpers from `scripts/lib.jsx` are preloaded. The full API, the templates, effect names and worked examples are in `references/scripting.md`; read it before writing a build script.

**`-DryRun` (the AE simulator).** This runs the script in `scripts/sim/ae-sim.js`, a strict model of the AE scripting API. It needs only Node.js, not After Effects.
- It catches: misspelled property or effect matchNames, ES3 syntax that AE would reject (`let`, `=>`, `forEach`, `JSON`…), setting a value on a keyframed property, wrong ease-array sizes, colours given as 0–255, parenting loops, bad layer indices, and logic errors.
- It cannot render pixels or evaluate expressions. Its `simulator.notes` lists what wasn't really checked.
- **Always dry-run a new build script first**, then run it for real. If AE isn't installed, dry-run it anyway, give the user the `.jsx` file, and tell them how to run it once AE is installed.

Loop:
1. `-Check` to confirm AE is found. If it isn't installed, work in dry-run mode (see above).
2. **First time on a machine:** run the self-test, `-File scripts/selftest.jsx -TimeoutSec 550`. It runs 69 checks on every helper and template in a temporary folder, then deletes the folder. If a check fails on this AE version, fix the helper before building.
3. `return describe();` to see the open project's comps and layers before changing anything. Never delete or overwrite the user's layers without asking.
4. Write the build to a `.jsx` file in the working folder, in small runs: setup → layers → animation. Dry-run it, fix it, then run it for real.
5. Check the result. `snapshot("Comp", t, "C:/.../frame.png")` renders a frame; open the PNG with Read and actually look at it, at several key times (the start, mid-entrance, and the settled state). Critique it against `advanced.md` §1, fix, and re-run.
6. Save the project with `save("C:/.../name.aep")`. Export only if asked: `exportVideo(comp, "C:/out/name.mp4")` (also `.mov`, `.gif`, `shot_[#####].tif`). It renders with **aerender**, AE's separate renderer, so it can be called many times in a row. It saves the project first (an untitled one to a temp `.aep`) and returns a `note` saying so: tell the user.

**Templates first.** For common requests, start from a finished template and adjust it, instead of building from scratch:

| Request | Template |
|---|---|
| Name or title strap | `lowerThird(c, "NAME", "Role", {accent, t, hold})` |
| Logo intro or outro | `logoReveal(c, logoLayerOrText, {accent, tagline})` |
| Words synced to music or a voice | `kineticType(c, words, beatTimes, {colors})` |
| Statistic or price | `counter(c, 0, 12500, t0, t1, {prefix:"$"})` |
| Scene change | `pushTransition(outL, inL, t, {dir})` / `colorWipe(c, t)` (cut the layers underneath at `.coveredAt`) |
| Typed text | `typewriter(textLayer, t, charsPerSec)` |
| Pointing at a detail | `callout(c, [x,y], [labelX,labelY], "Label", {t})` |
| Opening title | `titleCard(c, "TITLE", "Subtitle", {accent, hold})` |
| Charts, stats, KPIs | `barChart(c, values, {labels})`, `donut(c, pct, t)`, `progressBar(c, t0, t1, {to})`, `counter(...)` |
| Photo or clip montage | `slideshow(c, layers, {each, transition:"dissolve"\|"push"\|"zoom"\|"whip"})` |
| Countdown or celebration | `countdown(c, 3, t)`, `confetti(c, t)`, `burst(c, [x,y], t)` |
| More transitions | `irisTransition`, `zoomTransition`, `crossDissolve`, `whipPan` |
| Animate ANY layer in or out | `animateIn(l, t, "fadeUp"\|"pop"\|"bounce"\|"blur"\|"wipeRight"\|"tracking"\|...)`, `animateOut(l, t, "fade"\|...)`, `staggerIn(layers, t, style, gap)`: 27 entrance and 14 exit styles, listed in `scripting.md` |
| Life on a still layer | `hover`, `pulse`, `orbit`, `flicker`, `glitch`, `shake` (on a null), `parallax`, `pathFollow` |
| Look | `gradientBg(c, c1, c2, {radial})`, `vignette(c)`, `highlight(textLayer, t)` |
| Green or blue screen | `keyOut(footageLayer, {color:"#00B140", choke, clipBlack, clipWhite})`: Keylight + spill suppressor + matte choker |
| Cut to the beat | `audioBeats(musicLayer, {threshold:0.5, minGap:0.2, markers:true})` returns beat times in seconds; feed them to `kineticType`, `staggerIn` or cuts |
| Particles | `particles(c, "snow"\|"rain"\|"dust"\|"embers"\|"sparks"\|"magic"\|"bubbles"\|"smoke", {t, pos, follow})` |
| Characters | `R = character(c, {pos, color, skin})`, then `idle`, `walk`, `run`, `jump`, `wave(R, ...)`; `rig()` for your own parented art |
| Morphing & liquid | `addMorph(c, ["circle","star","heart"], [0,1,2], {colors})`, `morphTo`, `liquidBlob`, `gooey(c, layers)`, `liquidSplash` |
| Cartoon FX | `toonMove`, `squashStretch`, `smear`, `speedLines`, `impactFrame`, `boil`, `dustPuff` |
| Deliver | `exportVideo(c, path, {quality:"low"\|"medium"\|"high", alpha, start, end, fps, width})` by extension: mp4 / mov / gif / tif sequence |

Requirements and gotchas:
- In AE, turn on **Edit > Preferences > Scripting & Expressions > "Allow Scripts to Write Files and Access Network"**. Without it no result comes back, and the run times out. Tell the user to turn this on the first time.
- That same setting lets scripts start other programs (aerender, ffmpeg). AE can switch it back **off** after it freezes or crashes. If an export says "AE won't let scripts run other programs", ask the user to tick it again; don't change it yourself.
- If AE isn't open, the runner starts it, waits for its window, then sends the script (allow `-TimeoutSec 300` the first time). A timeout says whether the script **never started** (a syntax error, a dialog already open, the setting off) or **started but didn't finish** (a long render, or a modal dialog AE opened: take a screenshot). A modal dialog open in AE blocks scripts.
- **Exporting in-app breaks some AE installs.** On AE 2027 with Intel UHD graphics, the first Render Queue render works, then every later render and every `snapshot` fails ("Error Code 3… restart After Effects") until AE restarts, whatever the format or GPU setting. That's why `render`/`exportVideo` use aerender by default. `{engine:"ae"}` forces the in-app Render Queue (fine for a single export).
- Write scripts to `.jsx` files and pass `-File`. Inline code with double quotes breaks PowerShell's argument passing.
- ExtendScript is **ES3**: no `let`/`const`, no arrow functions, no `Array.indexOf`/`map`/`forEach`, no `JSON` (use `AE.json`). Use `var` and `for` loops.
- ExtendScript traps verified in real AE 2027 (all 69 self-test checks pass with these rules):
  - **No chained ternaries.** `a ? x : b ? y : z` silently returns the wrong branch. Use `if / else if`. A single `a ? x : y` is fine. The dry run flags chained ones.
  - **Never do `"text" + array` or `"text" + errorObject`.** It throws ("invalid numeric result" or "Object of type Error found"). Use `String(arr)`, `arr.join(", ")` or `String(e)`.
  - **Setting `layer.inPoint` slides the whole layer** (the outPoint moves too). To cut a layer, use `trim(layer, in, out)`, which sets the inPoint first and then the outPoint.
- Build with the recipes, not just raw keys. Course recipes: `fadeUp`, `popIn`, `springUp`, `dropBounce`, `drift`, `spin`, `kenBurns`, `stagger`, `wipeOut`, `motionBlur`. Pro tools: `key(...,{ease:"snappy"|"smooth"|"anticip"|"hold"})`, `wiggle`, `loopKeys`, `overshoot`, `addPath` + `drawOn`, `repeater`, `textCascade`, `make3D`/`addCamera`/`dolly`/`addLight`.
- Default to good motion without being asked: ease every move, use snappy curves for UI and text, stagger by 2–4 frames, add motion blur, and keep a slow drift after each entrance.

---

## 1. The core animation method (applies to everything)

1. **Set up before keying.** Put the anchor point where the object should pivot or grow from: Y tool (Pan Behind), or Ctrl+Alt+Home to centre it. Examples: a pin's bottom tip, a building's baseline centre, a fish's head, a bridge's hinge.
2. **One property at a time.** Move the CTI, click the stopwatch, move the CTI again and change the value. AE adds a key automatically. Shortcuts: P position, S scale, R rotation, T opacity, A anchor, U to show keyed properties, UU to show all changed properties.
3. **Exact returns and loops:** copy and paste keyframes, Ctrl+C/V at the CTI. If the last key has the same values as the first, the animation loops seamlessly.
4. **Ease every move that starts or stops in view:**
   - First key: **Easy Ease Out**, Ctrl+Shift+F9.
   - Middle keys: **Easy Ease**, F9.
   - Last key: **Easy Ease In**, Shift+F9.
   - Linear keys look robotic. Leave keys linear only for constant motion (drifts, spins, conveyor-style travel) or for tiny changes nobody will notice.
5. **Timing = spacing of keys.** Keys closer together give faster motion. To rescale a whole animation, select all its keys and Alt-drag the last one. For a layer or precomp, use Time > Time Stretch (50% = 2x faster).
6. **Count small actions in frames.** Zoom the timeline in and step with Ctrl+Left/Right. At 25fps: a drop takes about 6f, a squash 4f, a wipe 5–10f, and a fade or reveal about 12f (0.5s).
7. **Motion blur on anything that moves fast.** Turn on the layer switch (circles icon) **and** the comp Motion Blur button.
8. **Stagger, don't sync.** When several elements animate in, give them the same keys, then slide the layers in time so each starts when the previous one finishes (or halfway through it). Stagger reads as designed; everything moving at once reads as cheap.
9. **Keep something alive.** After a quick entrance, add a slow continuous move until the layer ends, such as scale 100→130% over 4s or a slow drift, so the frame never freezes.
10. **Preview smartly.** Spacebar plays. Set the work area with B and N. Use half resolution (Ctrl+Shift+J). Use full resolution (Ctrl+J) only for the final check.

## 2. Decision guide: which technique and when

| You want to… | Use | Why / when |
|---|---|---|
| Bring something on screen subtly (text, icons) | Position from slightly below (Shift+Down ×n) + Opacity 0→100, eased | Classy default. Better than flashy presets for most titles. |
| Make a title "punch in" | Scale 15→100% in 0.5s (eased) + opacity, then a slow 100→130% drift | Intros and big statements. |
| Have something grow from the ground or a line | Anchor at the base. Non-uniform scale: unlink, Y 0→100 | Buildings springing up, bars, charts. |
| Show an object landing with weight | Drop position (~6f) + squash scale (non-uniform, ~4f) + recover (~4f), anchor at the base | Pins, icons, logos. |
| Move along a curve | Draw the path, copy **Path**, paste onto **Position** → roving keys; Auto-Orient (Ctrl+Alt+O) | Fish, satellites, butterflies, vehicles. |
| Move many things together | **Null** + parenting (Shift+F4 pick-whip) | Swarms, rigs, camera-like group moves. Children keep their own animation. |
| Reveal or hide part of a layer | **Mask** (select the layer, then draw); animate Mask Path; add feather | Lines drawing on, bars growing from the centre, text rising out of a line. |
| Put video inside text or a shape | **Track matte**: matte layer directly above. Alpha for shapes and text, Luma for B&W images | Text fills, double exposure, silhouettes. |
| Treat many layers at once | **Precompose** (Ctrl+Shift+C), then apply effects or time-stretch to the precomp | Grading a whole edit, retiming a whole build, rotating a motion path, isolating art. |
| Grade or distort everything below | **Adjustment layer** (Ctrl+Alt+Y) | One look for many clips; the eye toggle gives before/after. |
| Combine textures, light leaks, overlays | **Blend modes** (F4) | Multiply drops whites (paper, dark splashes). Screen drops blacks (light leaks, white type). Overlay adds contrast. |
| Switch from one clip to another | Linear Wipe (angled ~-75°, ~0.5s, eased) on the **top** clip, or a full-frame shape "wipe" | Match the transition style across the whole piece. |
| Change scenes completely | A shape (e.g. a chevron) sweeps in, **holds** covering the frame, then sweeps out. Swap the layers underneath while it covers | Section changes in an intro. |
| Bring still photos to life | **Ken Burns**: a different zoom or pan per still, keys at the layer's in and out points | Image sequences inside video edits. |
| Fix flat footage | Auto Contrast / Levels / gentle S Curves + Vibrance, **at the end** | A polish pass after the structure is locked. |
| Add a quick canned effect | Effects & Presets (apply **after** placing the CTI, because preset keys start at the CTI) | Text Animate-In, transitions, backgrounds. Deconstruct and tweak them. |
| Make a looping secondary motion | Rotation with Revolutions (e.g. 0.2 over the shot), or an opacity flicker block pasted repeatedly | Ferris wheel, rotor blades, blinking lights. |
| Add weather or atmosphere | Particles: snow, rain or dust (pre-rolled so frame 1 is full), embers or smoke | Mood shots, seasonal promos, backgrounds behind titles. Keep it behind the subject and subtle. |
| Celebrate or punctuate a hit | Sparks burst, confetti, `burst` ring, impact frame, speed lines | On the beat or the moment of impact; 1–3 frames for impact frames. |
| Make a character walk, run, jump or wave | A rig with anchors on the joints (`character` / `rig`), cycles driven by expressions; travel at the stride speed | Explainers, mascots, story scenes. Anticipation (crouch) before a jump, squash on landing. |
| Turn one shape into another | Path morph with matching point counts, holding each shape ~0.3 s | Logo/icon transitions, playful infographics. |
| Make things feel liquid | Gooey (blur + alpha threshold), wobbling blob paths, splashes | Drinks, cosmetics, playful UI, transitions. |
| Give motion cartoon energy | Anticipation > fast move > overshoot, squash & stretch, smear blur, speed lines, dust puffs, line boil | Kids' content, games, social ads. Only on the fastest frames; don't smear everything. |

For the full step lists, see `references/techniques.md`.

## 3. When to do what: production order

Never start by animating. The course's order is:
1. **Plan:** title, length, an asset checklist (graphics, video, audio, fonts), sections, and sync points.
2. **Storyboard → design every key frame in Photoshop or Illustrator.** After that, AE is "just building it". Use one repeatable formula for repeated sections.
3. **Folder template:** `1 Plan & Design / 2 Work / 3 Assets / 4 Exports`. Mirror it in the Project panel.
4. **Music first:** listen several times, note the structural changes, and drop comp markers on them. Each section starts on a marker.
5. **Build section 1 fully.** Precompose it into a single layer.
6. **Build one repeated section as a template**, then Ctrl+D it in the Project panel and **Alt-drag to replace** footage. Paste in the new copy and change colours.
7. **Fit each section exactly to its markers.** Use Ctrl+K and paste the timecode.
8. **Secondary detail animation**, such as clouds drifting and small loops.
9. **Colour pass** on the footage.
10. **Final review**, then **export**: Full resolution, work area = the whole comp, audio on → Media Encoder H.264.

The full checklist is in `references/project-workflow.md`.

## 4. Organisation habits (they make the speed possible)

- Organise the Project panel with folders: Assets > Audio / Images (JPG, PNG, Vectors, PS Comps, Solids) / Video; Comps > "- Pre comps".
- Rename layers (select, Enter). Colour-code labels by type or group.
- Make one precomp per section; the main comp is just the sections plus the audio.
- Duplicate a comp **in the Project panel** before editing a reused precomp, otherwise every instance changes.
- Save versions with Save As at each stage, in the Work folder.
- Deselect (F2) before drawing a new shape. If a layer is selected, the shape gets added to it, or a mask is drawn on it.

## 5. Gotchas to warn about

- A preset's keys start at the CTI. Animate-In presets hide the layer before their first key.
- A pasted mask or path is distorted when the target layer is scaled or rotated. Precompose the target first.
- You can't rotate a pasted motion path. Precompose the object and rotate the precomp.
- Parenting does **not** pass on opacity. Copy the opacity keys onto the children.
- A track matte affects only the single layer directly below it. Precompose multi-layer targets.
- Alt-replacing footage with a shorter clip can leave a blank layer. Add the clip manually instead.
- Wipe Angle isn't keyed, so copying the wipe keys doesn't copy the angle. Retype it.
- Renamed or moved source files show colour bars. Fix with Replace Footage > File, or Reload.
- An Illustrator file converted to shapes may have no stroke or fill to edit. Use Contents > Add > Fill/Stroke.

## 6. Beyond this course

Expressions, Graph Editor curves, Trim Paths, text animators, Repeater, 3D/camera/lights, tracking, stabilising, roto, keying, Puppet and MOGRTs are covered in `references/advanced.md`. That file is standard AE practice, not from the course; say so when it matters.
