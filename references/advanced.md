# Beyond the beginner course: professional techniques

This file is **not** from the course. It is standard After Effects practice, added so the skill covers more than beginner level. Each technique says **when** to use it and **how** to do it, both by hand and with the `lib.jsx` helper.

---

## 1. Animation principles: what makes motion look professional
Use these to judge, or to critique, any animation:
- **Easing.** Nothing real starts or stops instantly; linear is only for constant motion. → `key(...)` eases by default.
- **Strong curves beat Easy Ease.** F9 (33%) is a soft default. Pros drag the Graph Editor influence to 70–90% for character.
  - "Expo out": fast start, long settle. Use for UI, text and slam-ins. → `{ease:"snappy"}`
  - Slow-slow: use for camera and heavy objects. → `{ease:"smooth"}`
- **Anticipation.** A small move the opposite way before the main action, e.g. a 3–5 frame dip before a jump, or scale 100→95 before a pop to 110. → `{ease:"anticip"}` on the wind-up.
- **Overshoot and settle.** Go past the target, then settle, e.g. scale 0→110→100 or a position bounce. Do it with keys, or with `overshoot(l,"scale")` after the last key.
- **Follow-through and overlap.** Parts finish at different times (antenna, hair, secondary text). → offset child layers by 2–4 frames; `stagger`.
- **Squash and stretch.** Keep the volume: if Y squashes to 80, X goes to about 110. → `dropBounce`.
- **Arcs.** Natural paths curve. Pull the Bezier handles on motion paths.
- **Hierarchy and timing.** The most important element moves first and biggest. Supporting elements follow in 2–6 frame steps.
- **Rest.** Give the viewer about 1–2 seconds of readable stillness (or a slow drift) after each reveal before the next action.

Frame cheat sheet at 25fps (1f = 40ms):

| Action | Frames |
|---|---|
| Micro hit | 3–5 |
| UI pop | 8–12 |
| Text reveal | 12–20 |
| Scene transition | 15–25 |
| Camera move | 50–125 |

## 2. Graph Editor (Shift+F3)
- **Speed graph** (default): its height = speed. A smooth hill = Easy Ease. A tall spike near the start = snappy.
- **Value graph**: shows the actual numbers. Use it to make curves for single properties.
- To shape a curve: select the keys, F9, then drag the yellow influence handles. Or right-click > Keyframe Velocity and type the Influence % (e.g. Outgoing 85 / Incoming 85).
- Position must be **Separate Dimensions** (right-click Position) to see an X/Y value graph.
- Rule: make the **speed graph** look like the motion you want to feel. A hard spike means a hit; a long tail means a float.

## 3. Expressions (Alt-click the stopwatch)
When to use: endless or procedural motion, relationships between layers, or anything you'd otherwise keyframe repetitively.

| Need | Expression | Helper |
|---|---|---|
| Random natural jitter (handheld, flicker, float) | `wiggle(2, 20)` (2 times/sec, 20px) | `wiggle(l,"position",2,20)` |
| Repeat the keyframes forever | `loopOut("cycle")` / `"pingpong"` / `"offset"` / `"continue"` | `loopKeys(l,"rotation","cycle")` |
| Constant spin or drift | `value + time*90` (90°/sec) | `expr(l,"rotation","value+time*90")` |
| Bounce and settle after the last key | inertial bounce | `overshoot(l,"scale",0.06,2.5,6)` |
| Follow another layer with a delay | `thisComp.layer("Lead").transform.position.valueAtTime(time-0.1)` | `expr(...)` |
| Link to a slider control | `effect("Slider Control")("Slider")` | Add Expression Controls > Slider |
| Clamp a value | `clamp(value, 0, 100)` | |
| Wiggle on one axis only | `[value[0], wiggle(2,30)[1]]` | |
| Smooth wiggle that slows down | `wiggle(2, linear(time,0,3,40,0))` | |
| Text counter | Source Text: `Math.round(linear(time,0,2,0,100)) + "%"` | |

The pick-whip (the spiral icon) links properties without typing. After Effects defaults to the JavaScript engine; array math in that engine is safest with `add()`, `sub()` and `mul()`.

## 4. Trim Paths: line and outline animation
When to use: lines drawing on, icons outlining, handwriting, map routes, progress rings, underline sweeps.
- Shape layer with a stroke (no fill) → Contents > Add > **Trim Paths**. Animate **End** 0→100% (snappy ease). Animate **Start** too, a few frames later, for a "travelling line" that draws on and then off.
- From the centre: Start and End both at 50 → Start to 0, End to 100.
- Set the **Offset** for a loading spinner, with `loopOut`.
- Round line caps look friendlier. Trim Multiple Shapes: Individually = all paths draw at once.
- Helpers: `addPath(c, [[x,y],...], {stroke,strokeWidth,closed})` then `drawOn(l, t0, t1, {fromCenter})`.

## 5. Text animators (per-character)
When to use: text that reveals letter by letter or word by word, typewriter, scramble, cascading titles. This is better than presets because you control everything.
- Text layer > Animate > Opacity (+ Position / Scale / Blur). Set the animator values to the *hidden* state (Opacity 0, Position Y +40).
- Range Selector > Advanced > **Shape: Ramp Up**, Based On: Characters / Words / Lines. Animate **Offset -100 → 100**.
- Ease High/Low in the Advanced section smooths each character.
- Typewriter: Opacity 0 animator, Shape Square, Offset 0→100 with linear keys.
- Helper: `textCascade(l, t, {dur, dist, by:"words", scale:0})`.

## 6. Shape power tools
- **Repeater** (Contents > Add > Repeater): copies with a cumulative offset. Use for patterns, radial bursts (rotation offset 360/copies), dotted lines, loaders. → `repeater(l, 12, [0,0], {rotation:30})`
- **Merge Paths** (combine/subtract shapes), **Offset Paths** (outlines), **Wiggle Paths** (hand-drawn wobble), **Zig Zag**, **Pucker & Bloat**.
- Shape groups have their own Transform. Animate the group for sub-parts (course Ep47) instead of making new layers.

## 7. 3D layers, cameras, lights
When to use: depth/parallax from flat layers, fly-throughs, a 2.5D look from Photoshop cut-outs.
- Turn on the 3D switch (cube icon) on layers and set Z positions: further back = bigger Z. Scale distant layers up to keep their apparent size.
- Layer > New > Camera (Ctrl+Alt+Shift+C), a 2-node camera with a point of interest. A 35–50mm lens looks natural.
- **Push-in:** animate the camera Position Z, smooth ease, over 2–5s. Move the point of interest with it. → `addCamera`, `dolly(cam, 0, 4, 400)`
- Parent the camera to a **3D null** and animate the null for an orbit or rig.
- Depth of Field: Camera Options > Depth of Field On, Focus Distance on the subject layer, Aperture to set blur strength.
- Lights (Ctrl+Alt+Shift+L) need layers with "Accepts Lights" and the **Classic 3D** or **Advanced 3D** renderer. Spot + Ambient makes a simple stage. → `addLight(c,"spot")`
- Parallax rule: foreground moves fastest and background slowest. Even without a camera, give layers different drift speeds (course clouds, Ep46).

## 8. Tracking, stabilising, roto, keying
| Task | Tool | Steps |
|---|---|---|
| Attach text or graphics to moving footage | **Track Motion** (Tracker panel) | Track a high-contrast point → Edit Target → a null → Apply. Parent the graphics to the null. |
| Put something on a moving wall or screen | **Planar** (Mocha AE) or **Track Perspective Corner Pin** | Track 4 points → Corner Pin onto the target layer. |
| Put 3D text into a filmed scene | **3D Camera Tracker** | Analyse → select solid points → right-click Create Text and Camera. |
| Smooth shaky footage | **Warp Stabilizer** | Apply; Smoothness 5–15%; use No Motion for a locked-off shot. |
| Cut a person out (no green screen) | **Roto Brush** | Double-click the layer → paint the subject → propagate → Refine Edge on hair. |
| Green or blue screen | **Keylight 1.2** | Pick the screen colour → Screen Matte view → Clip Black/White → Despill → Spill Suppressor; Matte Choker for edges. |

## 9. Puppet tool and character rigs
- **Puppet Position Pin tool** (Ctrl+P): pins on joints, then animate the pins for organic bends (arms, tails, flags). Advanced Pins add rotation and scale; Starch Pins stiffen areas.
- Rigs: parent the limbs to the body, with anchor points at the joints. Use DUIK (a free plugin) for IK.
- Scripted: `character()` builds a rigged puppet and `walk / run / idle / wave / jump` animate it; `rig()` takes your own parented art. Puppet pins can't be placed by script, so for bendy limbs (tails, cloth, noodle arms) coach the user through the Puppet tool.
- Walk cycle rules: one cycle = 2 steps (~1 s walking, ~0.6 s running). Contact pose = legs widest apart, body lowest; passing pose = legs together, body highest. Arms swing opposite to the legs. Running leans forward, bends the knees more, and the body is highest when both feet are off the ground. Move the character at the stride speed or the feet slide.

## 9b. Particles, morphing & liquid, cartoon FX
- **Particles:** CC Particle Systems II (built in) for weather (snow, rain, dust), fire (embers, smoke), magic trails and sparks. Keep them behind the subject, low opacity for dust, Add blend mode for anything glowing. Pre-roll weather so the first frame isn't empty. For celebrations use shape confetti; for lots of control (trails, 3D, textures) recommend Trapcode Particular.
- **Morphing:** works when both paths have the same point count and start at the same spot in the same direction; otherwise the shape twists through itself. Hold each shape a beat (0.2–0.4 s) so the viewer reads it, and morph colour with it.
- **Liquid:** the gooey trick is blur, then crush the alpha (Levels on Alpha, or Simple Choker). Bigger blur = shapes merge from further apart. Wobble the outline with a path expression for a living blob.
- **Cartoon FX:** squash & stretch on fast moves and impacts; anticipation before any big move; smears and speed lines only on the fastest 2–6 frames; impact frames are 1–3 frames long and land on the hit (often on a beat); line boil at 8–12 fps sells a hand-drawn look; dust puffs on landings and skids.

## 10. Workflow and team features
- **Essential Graphics / MOGRT:** expose text, colour and checkbox controls so editors can change titles in Premiere. Use it for lower-thirds and templates that get reused.
- **Expression Controls + nulls as a "controller"**: one slider drives many layers.
- **Proxies** (right-click > Create Proxy) and **Region of Interest** for heavy comps. Multi-frame rendering is automatic in AE 22+.
- **Collect Files** (File > Dependencies) when sending a project to someone else.
- Output for the web: H.264 via Media Encoder. Masters: ProRes 422 HQ. With transparency: ProRes 4444 + alpha, or a PNG sequence. Social formats: 1080x1920 (9:16) and 1080x1080 (1:1). Make an alternate comp of each and re-lay out the text inside the title-safe area.

## 11. Decision guide (additions to SKILL.md §2)
| You want to… | Use |
|---|---|
| Continuous or random motion forever | Expression (`wiggle`, `loopOut`, `time*n`) instead of hundreds of keys |
| Lines or icons drawing on | Trim Paths |
| Text revealing letter by letter | Text animator + Ramp Up range selector |
| Real depth or a fly-through | 3D layers + camera dolly, parented to a null |
| Graphics stuck to moving footage | Track Motion → null → parent |
| Snappy, modern UI feel | Strong ease curves (10/90) + overshoot + 2–4 frame staggers |
| A reusable title for editors | Essential Graphics → MOGRT |
| Snow, rain, dust, embers, sparks, magic, bubbles, smoke | `particles(c, preset)` (CC Particle Systems II) |
| A person or mascot walking, running, jumping, waving | `character()` + `walk/run/jump/wave/idle` (or `rig()` your own art) |
| One shape turning into another; logo ↔ icon | `addMorph` / `morphTo` with `shapePath` shapes (same point count) |
| Liquid, blobs, drops merging | `liquidBlob`, `gooey`, `liquidSplash` |
| Cartoon energy on a fast move or a hit | `toonMove` + `smear`, `speedLines`, `impactFrame`, `dustPuff`, `boil` |
