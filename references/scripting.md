# Scripting After Effects (lib.jsx API + examples)

Run code with `scripts/run-ae.ps1` (see SKILL.md §0). Your code is the body of a function: `return` sends a value back as JSON. All of `lib.jsx` is loaded first.

## API (lib.jsx)

Arguments named `c` take a comp object, a comp name, or nothing (= the active comp). Times are in seconds; `f(n)` converts frames to seconds. Colours are `"#RRGGBB"` or `[r,g,b]` in the range 0–1.

| Helper | What it does |
|---|---|
| `newComp(name, {width,height,duration,fps,bg,folder})` | Creates a comp (default 1920x1080, 10s, 25fps) and opens it. |
| `comp(name)` / `layer(c, nameOrIndex)` / `folder(name)` | Lookups. `folder` creates the folder if it's missing. |
| `addSolid(c, name, color)` / `addAdjustment(c)` / `addNull(c, name)` | Solid, adjustment layer, null. |
| `addText(c, "TEXT", {size,color,font,tracking,leading,justify,box,name})` | Text, centred, with the anchor centred. `font` = PostScript name, e.g. `"Arial-BoldMT"`. |
| `addShape(c, "rect"/"ellipse"/"star"/"polygon", {size,fill,stroke,strokeWidth,roundness,points,name})` | Shape layer, centred. `fill:null` = no fill. |
| `importFile(path, {comp,folder,asComp})` | Imports a file. With `comp` it adds the item as a layer and returns the layer. |
| `aiToShapes(layer)` | Create Shapes from Vector Layer; deletes the original. |
| `setAnchor(l, "center"/"bottom"/"top"/"left"/"right"/"bottomleft"/"bottomright")` | Moves the anchor without moving the art (only before position keys exist). |
| `key(l, prop, [[t,v],...], {ease:"linear"})` | Sets keys. `prop` = `"position"`, `"scale"`, `"rotation"`, `"opacity"`, `"anchor"`, or a Property object. Eased by default. |
| `ease(prop, influence, fromKey, toKey)` | Easy Ease on keys. |
| `motionBlur(layers)` | Turns on the layer switch and the comp switch. |
| `fadeUp(l, t, {dist,dur})` | Course text entrance: rise + fade, 0.5s. |
| `popIn(l, t, {from,dur,drift,driftEnd})` | Punch-in title: 15→100%, optional slow drift to e.g. 130%. |
| `springUp(l, t, {dur})` | Y scale 0→100 from the baseline. |
| `dropBounce(l, t, {height,squash})` | 6f drop + squash and recover. |
| `drift(l, t0, t1, [dx,dy])` | Slow linear drift (clouds). |
| `spin(l, t0, t1, revolutions)` | Continuous rotation (e.g. 0.2 revolutions). |
| `kenBurns(l, "in"/"out"/"pan", amount)` | Still-image move from the layer's in point to its out point. |
| `stagger([layers], seconds)` | Offsets each layer's start by i×seconds. |
| `wipeOut(l, t, {angle,dur,feather})` | Linear Wipe out (-75°, 0.5s) and trims the layer. |
| `addEffect(l, matchName)` | Adds an effect, e.g. `"ADBE Gaussian Blur 2"`, `"ADBE Linear Wipe"`, `"ADBE Drop Shadow"`, `"ADBE Tint"`, `"ADBE Vibrance"`, `"ADBE CurvesCustom"`, `"ADBE Easy Levels2"`. A display name also works in English AE. |
| `applyPreset(l, ffxPath, t)` | Applies an .ffx preset at time t. |
| `parent([children], parentLayer)` / `precompose(c, [layers], name)` | Parenting / precompose (moves all attributes). |
| `blend(l, "screen")` / `trackMatte(target, matte, "luma"/"alpha"/...)` | Blend mode / track matte (works on AE 2023+ and older). |
| `addMask(l, {rect:[x,y,w,h], mode, feather})` / `maskRect(x,y,w,h)` | Mask; `maskRect` builds Shape values for keying `"ADBE Mask Shape"`. |
| `marker(c, t, label)` | Comp marker (for music cues). |
| `key(..., {ease:"snappy"/"smooth"/"anticip"/"hold"/"linear"})` | Graph-Editor curves: snappy = 10% out / 90% in, smooth = 75/75, anticip = 85/15. Only the keys being set are changed. |
| `expr(l, prop, code)` / `wiggle(l, prop, freq, amp)` / `loopKeys(l, prop, "cycle"/"pingpong"/"offset"/"continue")` | Expressions. Throws if AE reports an expression error. |
| `overshoot(l, prop, amp, freq, decay)` | Bounce and settle after the last key. The last key must arrive with speed (linear). |
| `addPath(c, [[x,y],...], {stroke,strokeWidth,closed,fill,cap,name})` | Stroked bezier path layer (lines, routes, underlines). |
| `drawOn(l, t0, t1, {fromCenter, ease})` | Trim Paths draw-on (End 0→100, or from the centre). |
| `repeater(l, copies, [dx,dy], {rotation, scale})` | Shape Repeater (patterns, radial bursts). |
| `textCascade(l, t, {dur, dist, by:"chars"/"words"/"lines", scale})` | Per-character fade/rise with a Text Animator (Ramp Up, Offset -100→100). |
| `make3D(layers)` / `addCamera(c, name, zoom)` / `dolly(cam, t0, t1, dz, {dx,dy})` / `addLight(c, "spot"/"point"/"ambient"/"parallel", name, color, intensity)` | 3D, a camera push-in with a smooth ease, lights. |
| `hold(prop, keyIndex)` / `shiftPosition(l, dx, dy)` | Hold keyframe / move a layer, keyframes included. |
| `trim(l, inPoint, outPoint)` | Trims a layer. **Always use this**: in AE, setting `inPoint` on its own slides the whole layer. |
| `keyIndexAt(prop, t)` | Index of the key at exactly time t (more reliable than `nearestKeyIndex`). |
| `describe(compName?)` | Returns the project's comps, layers, timing, parents and keyed properties. |
| `snapshot(c, t, "C:/x/frame.png", {alpha})` | Renders one frame to PNG over the comp's background colour (as the viewer shows it), so you can check the result visually. `{alpha:true}` keeps transparency. |
| `AE.defaultFont` | Font for `addText` when `opts.font` is not given (PostScript name, default `"Arial-BoldMT"`). Set it once per project for a brand font. |
| `save(path?)` | Saves the project (to `path`, or in place). |
| `exportVideo(c, outPath, {quality, alpha, start, end, fps, width, overwrite, engine})` | One-call delivery by extension. `.mp4`: H.264, quality `"low"`/`"medium"`/`"high"` = 5/15/40 Mbps. `.mov`: High Quality, `alpha:true` for overlays. `.gif`: an MP4, then an ffmpeg palette GIF (`fps` 15, `width` 960). `shot_[#####].tif`: a TIFF sequence with alpha. Returns `{file, bytes, template, engine, note?}`; tell the user any `note`. |
| `render(c, outPath, template?, {start, end, overwrite, engine})` | One render with an exact Output Module template. An existing output file is deleted first (AE would otherwise stop on an "Overwrite?" dialog); `overwrite:false` throws instead. `engine:"aerender"` (default when aerender.exe exists): AE's separate renderer, which needs the project saved (untitled projects go to a temp `.aep`, unsaved changes are saved in place, a clean saved project isn't touched) and a unique comp name. `engine:"ae"`: the in-app Render Queue, with other queued items paused and restored. |
| `queueInAME(c, outPath)` | Sends the comp to Media Encoder. Without Media Encoder it falls back to `render()` and says so in `note`. |
| `keyOut(l, {color:"#00B140", clipBlack:20, clipWhite:80, choke:1, softness:1})` | Green/blue screen key: Keylight ("Claude Keylight"), Advanced Spill Suppressor ("Claude Spill") and Matte Choker ("Claude Choke", `choke:0` skips it). Keylight's settings are one flat list ("Screen Matte" is only a heading). Check the matte with a `snapshot` over a contrasting background. |
| `audioBeats(l, {threshold:0.5, minGap:0.2, channel:"both", markers, keepLayer})` | Beat times (s) from a layer with audio. It runs Convert Audio to Keyframes, takes each upward crossing of `threshold` × the loudest level, at least `minGap` apart, and removes the "Audio Amplitude" helper layer unless `keepLayer`. `markers:true` adds comp markers. Verified: a 120 BPM click gives 6 beats 0.5 s apart. |

### Templates (finished builds; each returns its layers so you can tweak them)
| Template | Result |
|---|---|
| `lowerThird(c, title, sub, {t:0.5, hold:4, x:150, y:900, accent, color, font, titleSize, subSize})` | The accent bar springs up, the title slides in, the subtitle cascades in by words, and everything exits together. Everything is parented to a rig null, so moving the null moves the whole strap. |
| `logoReveal(c, layerOrString, {t:0.3, accent, color, tagline})` | A ring draws on and bursts, 12 rays flash, the logo pops with overshoot, and an optional tagline cascades in. |
| `kineticType(c, words, timesOrSecondsPerWord, {size, colors})` | One word at a time, cycling through 4 entrance styles, each cut on the next word, with a slow push-in while on screen. Pass beat times from the music markers. |
| `counter(c, from, to, t0, t1, {prefix, suffix, decimals, commas, ease, justify})` | Number count-up with thousands separators. It is driven by a keyed 0–100 "Count" slider, so it eases with the same curve as the shape it labels. |
| `pushTransition(outL, inL, t, {dir, dur, ease})` | The outgoing layer slides away while the incoming layer follows it in. Motion blur on. |
| `colorWipe(c, t, {color, dur, hold, dir})` | A full-frame colour sweep: in, hold, out. Returns `coveredAt`, the time to cut the layers underneath. |
| `typewriter(textLayer, t, charsPerSecond)` | Hard-edged, letter-by-letter typing. |
| `callout(c, point, labelAt, "Label", {t, color, size})` | A dot pops, a line draws to the label, and the label fades up. |
| `rigNull(c, name)` | A null whose transform is neutral (anchor and position at 0,0), so parenting to it doesn't move the children. |
| `titleCard(c, title, sub, {t, accent, bg:[c1,c2]\|false, size, hold})` | Radial gradient background; the title tracks in, an accent line draws from the centre, and the subtitle blur-cascades. With `hold`, everything blurs out after that many seconds. |
| `slideshow(c, layers, {each:3, transition:"dissolve"\|"push"\|"zoom"\|"whip"\|"cut", transDur, kenBurns})` | Lays out stills, footage or precomps back to back, with an alternating Ken Burns zoom and the transition between them. |
| `barChart(c, values, {labels, colors, x, y, width, height, max, t, stagger, prefix, suffix})` | The axis draws on, bars spring up staggered, the value counters ride the bar tops (in sync), and the labels fade up. |
| `donut(c, percent, t, {radius, width, color, track, position, dur})` | A round-capped arc sweeps clockwise from 12 o'clock, with a counting % label. |
| `progressBar(c, t0, t1, {x, y, width, height, color, to, label})` | A rounded bar fills (Trim Paths) with a right-aligned % label. |
| `countdown(c, from, t, {each, size, color, accent})` | 3-2-1: each number punches in while a ring draws around it. |
| `burst(c, [x,y], t, {color, rays, radius})` | Impact or sparkle: a ring expands and rays shoot out (lasts 14 frames). |
| `confetti(c, t, {count:40, origin, colors, speed, spread, gravity, life})` | Physics confetti (expressions), precomposed into one layer. |
| `irisTransition(c, t, {color, center, dur, hold})` | A circle grows from a point to cover the frame, then shrinks away. Cut underneath at `.coveredAt`. |
| `zoomTransition(outL, inL, t, {dur, inFrom})` | The outgoing layer rushes past the camera and blurs out; the incoming layer settles in from 150 % (no borders). |
| `crossDissolve(outL, inL, t, {dur})` / `whipPan(outL, inL, t, {dir, dur})` | A plain dissolve (incoming moved on top) / a fast push with directional-blur streaks. |
| `gradientBg(c, c1, c2, {radial, animate})` / `vignette(c, {amount, feather})` | A slowly drifting gradient at the bottom of the stack / dark feathered edges on top. |

### Animation menu: one call per layer (all verified in AE 2027)
Set the layer's final position, scale and rotation first: entrances animate *to* those values, and exits animate *from* them and trim the layer.

| Call | Styles |
|---|---|
| `animateIn(l, t, style, {dur, ease, ...})` | `fade` `fadeUp` `fadeDown` `fromLeft` `fromRight` `fromTop` `fromBottom` `pop` `bounce` `blur` `zoom` `rotate` `flipX` `flipY` `wipeRight` `wipeLeft` `wipeDown` `wipeUp` `wipeCenter` `drop` `bounceDrop` `spring`, and for text only: `tracking` `cascade` `cascadeWords` `blurCascade` `typewriter` |
| `animateOut(l, t, style, {dur, ...})` | `fade` `fadeDown` `fadeUp` `toLeft` `toRight` `toTop` `toBottom` `shrink` `blur` `zoom` `wipeLeft` `wipeRight` `wipeUp` `wipeDown` |
| `staggerIn(layers, t, style, gap)` / `staggerOut(...)` | The same style on several layers, `gap` seconds apart (default 3 frames in / 2 frames out). |

Which style, and when:
- **UI, text, lists:** `fadeUp`, `fromBottom` or `cascadeWords`, with `staggerIn` gaps of 2–4 frames.
- **Titles:** `tracking` for elegant, `pop` or `bounce` for punchy, `blurCascade` for cinematic.
- **Icons and stickers:** `bounce`; for objects landing in a scene, `drop` or `bounceDrop`.
- **Panels and images:** `wipeRight` or `wipeUp`; `flipY` for cards.
- Exits should be shorter than entrances (about 0.3–0.4 s): use `fade`, `blur` or `toLeft` for anything that's done.

The individual helpers take more options:
- `slideIn` / `slideOut` `{from|to, dist}`
- `bounceIn {amount}`
- `blurIn {amount, scale}`
- `rotateIn {angle, from}`
- `flipIn {axis, angle}`
- `maskReveal {from, feather, reverse}`
- `trackingIn {from}`
- `bounceDrop {height, bounces, decay, fall, squash}`
- `textCascade {by, dist, scale, blur, rotation, shape}`

### Loops, motion and text extras
| Helper | Does |
|---|---|
| `shake(l, t, {dur, amp, freq})` | Decaying camera-shake jitter. It uses the position expression, so put it on a parent null or the camera. |
| `pulse(l, {amount, period, t})` / `hover(l, {amp, period, phase})` | A breathing scale loop / a gentle up-and-down float (keyframes are kept). |
| `orbit(l, {center, radius, radiusY, period, phase})` | A circular or elliptical orbit. |
| `flicker(l, t0, t1, {rate, chance, min})` | A neon or old-bulb flicker on opacity. |
| `glitch(l, t, {dur, amount, seed})` | Held position, scale and opacity jumps, then back to rest. |
| `pathFollow(l, points, t0, t1, {ease, autoOrient})` | Constant speed along points, with smooth roving corners and optional auto-orient. |
| `parallax(layers, t0, t1, dx, {depths})` | Layers drift by depth (back to front) for a 2.5D camera move. |
| `highlight(layer, t, {color, style:"marker"\|"underline"})` | A marker bar grows behind the text, or an underline draws under it. |
| `maskEllipse(cx, cy, w, h)` | Builds an ellipse Shape for masks (`maskRect` makes rectangles). |

### Particles (CC Particle Systems II, ships with AE; all presets verified in AE 2027)
| Call | Does |
|---|---|
| `particles(c, preset, {t, t1, pos, radius, follow, rate, life, vel, grav, size:[birth,death], scale, colors:[birth,death], opacity, burst, preroll, glow, seed, name})` | One particle layer. Presets: `snow` `rain` `dust` (fill the frame from the first frame: the layer is pre-rolled), `embers` `bubbles` (rise from the bottom), `sparks` (one-shot burst at `t` and `pos`, streak lines), `magic` (twinkling stars; `follow: wandLayer` makes the emitter ride on another layer), `smoke` (soft rising puffs at `pos`). Sizes, speeds and gravity are the effect's own units, tuned for 1920x1080. The effect is named "Claude Particles"; its params use ids `CC Particle Systems II-00NN` (0001 Birth Rate, 0004 Position, 0010 Velocity, 0012 Gravity, 0018 Particle Type, 0019/0020 Birth/Death Size, 0025/0026 colours). AE caps the producer radius at 1000 px. |
| `confetti(c, t, opts)` / `burst(c, pos, t, opts)` | Shape-layer confetti cannon / impact ring + rays (see Templates). Use these for celebrations and clicks; `particles` for weather, fire, magic and smoke. |

### Characters (shape-layer puppet; verified in AE 2027)
| Call | Does |
|---|---|
| `character(c, {pos:[x, groundY], height:420, color, backColor, skin, eyes, eyeColor, shadow, lineWidth, name})` | Builds a rigged stick/flat character: a Root null at the hips, torso, head (blinking eyes), upper and lower arms and legs, all parented with anchors on the joints, plus a ground shadow that follows and shrinks on jumps. Faces right. Returns the rig `R`. Give each character its own `name`. |
| `rig({root, torso, head, thighL, shinL, thighR, shinR, armL, foreL, armR, foreR}, {legLength})` | Uses your own art instead: anchors on the joints and parenting already set (hips > thighs > shins, hips > torso > head/arms > forearms). |
| `walk(R, t0, t1, {dir:1\|-1, inPlace, period:1, swing:22, speed})` / `run(R, t0, t1, opts)` | Walk or run cycle: legs, knees, arms, elbows, body bob and lean. The travel speed comes from the stride, so the feet don't slide (about 310 px/s for a 420 px tall character walking, 870 px/s running; measured in AE 2027). `dir:-1` mirrors the rig and goes left; `inPlace:true` for a scrolling background. |
| `idle(R, t0, t1)` / `wave(R, t0, t1)` / `jump(R, t, {height, air:0.55, dist})` | Breathing idle; front-arm wave over the head; jump with crouch (anticipation), take-off, airborne tuck and a landing squash. |
| | Actions can overlap and blend (each eases in and out over ~0.3 s). Every call rebuilds the rig's expressions from `R.acts`, so add actions in any order. |

### Shape morphing & liquid (verified in AE 2027)
| Call | Does |
|---|---|
| `shapePath(type, {size, n:32, points, inner, seed, wobble})` | A Shape for `circle` `square` `triangle` `diamond` `hexagon` `star` `heart` `drop` `blob`. Every type starts at the top and runs clockwise with the same point count, and sharp shapes keep their exact corners, so morphs don't twist. |
| `addMorph(c, shapes, times, {size, n, pos, colors, stroke, strokeWidth, hold, ease, name})` / `morphTo(l, t, shape, {dur, color})` | A shape layer whose outline (and fill colour) morphs through the shapes. Shapes can be type names or Shape objects with the same point count. |
| `liquidBlob(c, {size, color, wobble:0.12, speed, n:12, pos})` | A living blob: a `createPath` expression wobbles the outline forever. |
| `gooey(c, layers, {blur:25})` | The metaball look: layers that touch melt together. Precomposes them, then blur + a hard alpha threshold (Levels on alpha). |
| `liquidSplash(c, pos, t, {color, drops:14, size, speed, gravity})` | A drop hits: a core squashes out, droplets fly up and fall, all gooey. |

### Cartoon FX (verified in AE 2027)
| Call | Does |
|---|---|
| `squashStretch(l, {amount:0.25, max:0.6})` | Stretches along the direction of motion and squashes across it, from the layer's own speed (keeps volume). |
| `smear(l, {amount:0.06, max:150, stretch})` | Directional Blur that follows the motion direction and grows with speed ("Claude Smear"), plus squash & stretch. |
| `toonMove(l, t, [x,y], {dur:0.6, back:0.12, over:0.08})` | Anticipation (pull back) > fast move > overshoot > settle, with squash & stretch. |
| `speedLines(c, {style:"radial"\|"horizontal", color, count, center, inner, t0, t1, fps:12, dir, speed})` | Anime focus lines that flicker 12 times a second, or streaks flying past. |
| `impactFrame(c, t, {frames:2, lines, center, shake: layer})` | 1 frame inverted black/white + 1 threshold frame with focus lines, then back to normal; optional shake. |
| `boil(l, {amount:3, size:12, fps:8})` | Hand-drawn line boil (posterized Turbulent Displace). |
| `dustPuff(c, pos, t, {color, count:7, size:90, spread})` | Soft clouds puff out sideways (landings, skids, quick exits). |

### Effect matchNames (use these with `addEffect`)
| Effect | matchName | Effect | matchName |
|---|---|---|---|
| Gaussian Blur | `ADBE Gaussian Blur 2` | Linear Wipe | `ADBE Linear Wipe` |
| Directional Blur | `ADBE Motion Blur` | Radial Wipe | `ADBE Radial Wipe` |
| CC Radial Fast Blur | `CC Radial Fast Blur` | Venetian Blinds | `ADBE Venetian Blinds` |
| Drop Shadow | `ADBE Drop Shadow` | Glow | `ADBE Glo2` |
| Fill | `ADBE Fill` | Tint | `ADBE Tint` |
| Gradient Ramp | `ADBE Ramp` | Fractal Noise | `ADBE Fractal Noise` |
| Levels | `ADBE Easy Levels2` | Curves | `ADBE CurvesCustom` |
| Auto Contrast | `ADBE Auto Contrast` | Vibrance | `ADBE Vibrance` |
| Black & White | `ADBE Black&White` | Photo Filter | `ADBE Photo Filter` |
| Brightness & Contrast | `ADBE Brightness & Contrast 2` | Exposure | `ADBE Exposure2` |
| Corner Pin | `ADBE Corner Pin` | Turbulent Displace | `ADBE Turbulent Displace` |
| Threshold | `ADBE Threshold2` | Invert | `ADBE Invert` |
| Levels (Individual Controls) | `ADBE Pro Levels2` | CC Particle Systems II | `CC Particle Systems II` |
| Roughen Edges | `ADBE Roughen Edges` | Slider / Point / Color / Checkbox Control | `ADBE Slider Control` / `ADBE Point Control` / `ADBE Color Control` / `ADBE Checkbox Control` |

Set effect parameters by index: `fx.property(1)` is the first parameter in Effect Controls. If you're unsure of a matchName, add the effect by hand in AE and read it with `app.project.activeItem.selectedLayers[0].property("ADBE Effect Parade").property(1).matchName`.

You can also use the raw AE scripting DOM: `app.project`, `CompItem`, `layer.property("ADBE Transform Group")` and so on. Use matchNames (`"ADBE Opacity"`), not display names, so scripts work in any AE language.

## Example 1: intro title card (course Ep33 + Ep19)
```js
var c = newComp("Intro", { duration: 6, bg: "#274E9D" });
var bg = addSolid(c, "BG", "#274E9D");
var t1 = addText(c, "5 TOP PLACES", { size: 150, tracking: 40, name: "Title" });
popIn(t1, 0, { drift: 130, driftEnd: 4 });
var t2 = addText(c, "TO VISIT IN LONDON", { size: 55, tracking: 100, name: "Sub" });
tprop(t2, "position").setValue([960, 680]);   // place it below the title (no key)
fadeUp(t2, 0.6);
motionBlur([t1, t2]);
return describe("Intro");
```

## Example 2: pins dropping in, staggered (Ep34)
```js
var c = comp("Intro");
var pins = [];
for (var i = 0; i < 5; i++) {
    var p = addShape(c, "ellipse", { size: [80, 80], fill: "#E0000C", name: "Pin " + (i + 1) });
    tprop(p, "position").setValue([500 + i * 230, 850]);
    dropBounce(p, 1.0, { height: 250 });
    pins.push(p);
}
stagger(pins, f(4));   // 4 frames apart
return snapshot(c, 2, Folder.temp.fsName + "/pins.png");
```

## Example 3: skyline springs up + clouds drift (Ep46)
```js
var c = comp("Outro");
var buildings = [];
for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).name.indexOf("bld") === 0) buildings.push(c.layer(i));
for (var j = 0; j < buildings.length; j++) springUp(buildings[j], 0);
stagger(buildings, f(3));
var clouds = [];
for (var k = 1; k <= c.numLayers; k++) if (c.layer(k).name.indexOf("cloud") === 0) clouds.push(c.layer(k));
for (var m = 0; m < clouds.length; m++) {
    key(clouds[m], "opacity", [[0.5, 0], [1, 100]]);
    drift(clouds[m], 0.5, c.duration, [(m % 2 ? 1 : -1) * (30 + m * 15), 0]);
}
return buildings.length + " buildings, " + clouds.length + " clouds";
```
(String `indexOf` is fine in ES3; it's `Array.indexOf` that is missing.)

**ExtendScript traps (verified in AE 2027):**
- Chained ternaries give wrong results. Write `var n = 1; if (a) n = 2; else if (b) n = 3;`, not `a ? 2 : b ? 3 : 1`.
- `"x=" + [1,2]` throws. Write `"x=" + String([1,2])` or `.join()`. The same goes for Error objects: use `String(e)`.
- `layer.inPoint = t` moves the outPoint as well. Use `trim(layer, tIn, tOut)`.

## Example 4: music markers + section comps (Ep37–38)
```js
var main = comp("Main");
var cues = [0, 8, 15, 23, 38, 46, 58];
for (var i = 0; i < cues.length; i++) marker(main, cues[i], String(i + 1));
return "markers set";
```

## Example 5: export
```js
return queueInAME("Main", "D:/Project/4 Exports/final.mp4");
```

## Example 6: modern motion-graphics title (pro tools)
```js
var c = newComp("Promo", { duration: 5, bg: "#111111" });
var t = addText(c, "LAUNCH DAY", { size: 160, tracking: 60, name: "Title" });
textCascade(t, 0.3, { dur: 0.8, dist: 60 });
var u = addPath(c, [[660, 640], [1260, 640]], { stroke: "#E0000C", strokeWidth: 8, name: "Underline" });
drawOn(u, 0.9, 1.4, { fromCenter: true });
var cam = addCamera(c, "Cam", 2666);
make3D([t, u]);
dolly(cam, 0, 5, 250);
var dot = addShape(c, "ellipse", { size: [24, 24], fill: "#E0000C", name: "Dot" });
tprop(dot, "position").setValue([1290, 640]);
key(dot, "scale", [[1.4, [0, 0]], [1.6, [100, 100]]], { ease: "linear" });
overshoot(dot, "scale");
motionBlur([t, u, dot]);
return snapshot(c, 2, Folder.temp.fsName + "/promo.png");
```

## Example 7: 10-second promo from templates (dry-run first)
```js
var c = newComp("Promo10", { duration: 10, bg: "#0E0E14" });
var logo = logoReveal(c, "NOVA", { t: 0.3, accent: "#FFD400", tagline: "DESIGN STUDIO" });
var w = colorWipe(c, 2.6, { color: "#FFD400" });
logo.logo.outPoint = w.coveredAt; logo.ring.outPoint = w.coveredAt; logo.rays.outPoint = w.coveredAt; logo.tagline.outPoint = w.coveredAt;
var words = kineticType(c, ["WE", "MAKE", "THINGS", "MOVE"], [3.2, 3.7, 4.2, 4.9], { colors: ["#FFFFFF", "#FFD400"] });
var stat = counter(c, 0, 250, 6.2, 7.6, { suffix: "+ PROJECTS", size: 120 });
trim(stat, 6.2, 10);
lowerThird(c, "NOVA STUDIO", "novastudio.example", { t: 7.8, hold: 2, accent: "#FFD400" });
return describe("Promo10").comps[0].layers.length + " layers";
```

## Example 8: explainer scene with the animation menu (verified in AE 2027)
```js
var c = newComp("Explainer", { duration: 8, bg: "#12141C" });
gradientBg(c, "#1E2333", "#0C0E15", { radial: true });
var head = addText(c, "WHY IT WORKS", { size: 64, tracking: 120 });
tprop(head, "position").setValue([960, 160]);
animateIn(head, 0.2, "tracking");
var pts = [];
var lines = ["Faster setup", "Half the cost", "Zero downtime"];
for (var i = 0; i < lines.length; i++) {
    var l = addText(c, lines[i], { size: 54, justify: "left" });
    setAnchor(l, "left");
    tprop(l, "position").setValue([300, 380 + i * 110]);
    pts.push(l);
}
staggerIn(pts, 0.8, "fromLeft", f(4));                    // list slides in, 4 frames apart
highlight(pts[1], 1.8, { style: "underline", color: "#FF4D5A" });
donut(c, 50, 1.2, { position: [1400, 500], radius: 170 });
var icon = addShape(c, "star", { size: [90, 90], fill: "#FFD400", name: "Star" });
tprop(icon, "position").setValue([1400, 800]);
animateIn(icon, 2.2, "bounce"); hover(icon, { amp: 10 });
staggerOut(pts.concat([head]), 6.8, "fade");               // tidy exit
vignette(c);
return snapshot(c, 3, Folder.temp.fsName + "/explainer.png");
```
