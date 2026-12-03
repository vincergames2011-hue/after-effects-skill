# Technique recipes (step by step, with course values)

Windows keys are shown; on Mac, Ctrl becomes Cmd and Alt becomes Option. Timings assume 25fps.

---

## Keyframes & easing
- Put the CTI where you want the key → click the property's stopwatch → move the CTI → change the value. A new key appears automatically. The ◆ button at the left of a property adds a key with the current value.
- **Easing:**
  - Easy Ease is F9 (hourglass shape).
  - Ease In is Shift+F9; use it on the last key, so the move slows as it arrives.
  - Ease Out is Ctrl+Shift+F9; use it on the first key, so the move slows as it leaves.
  - Ctrl-click a key to make it linear again.
- Smooth swing or yo-yo: Ease Out → Easy Ease on every middle key → Ease In. In the Graph Editor the speed curve looks like a sine wave.
- **Retime:** select all keys and Alt-drag the first or last key; the timing scales proportionally. Or right-click the layer > Time > Time Stretch (50% = 2x faster, 200% = half speed). Extend the comp (Ctrl+K) if the layer now runs past its end.
- Move a whole position animation: select all its position keys, put the CTI on one of them, and drag the object in the comp. Or nudge with Shift+arrows (10px).
- Set the same key on many layers: select the layers, click one stopwatch (every layer gets a key), then type the value once.
- To change a value, double-click the key and type it.

## Simple A→B→A loop (Ep9)
Position A→B→A over 10s. Scale 100→50 (middle)→100 (B)→50→100. Opacity 100→30→100. Copy and paste the first keys to the end so the loop is perfect. Ease as above.

## Subtle text entrance (Ep19) — the default for titles
1. P, stopwatch at the start, a second key ~0.5s later (the final position).
2. Go back to key 1 and press Shift+Down several times (text starts lower). Make sure the motion path is straight.
3. T: opacity 0 at key 1, 100 at key 2.
4. Easy Ease Out on the first key, Easy Ease In on the last.
5. For several lines, duplicate (Ctrl+D) and retype; the animation is reused. Stagger the layers so each starts as the previous one's fade ends.

## Punch-in title (Ep33)
Centre the anchor (Ctrl+Alt+Home). Scale 15%@0s → 100%@0.5s (Easy Ease Out/In), then 100 → 130%@4s for a slow drift. Opacity 0→100 over the first 0.5s. Scale the background map up slightly over the same 4s for parallax.

## Title growing from its baseline (Ep40)
Y tool: anchor at the text's baseline centre. Scale 20→100% + opacity, eased.

## Bouncing / landing pin with squash (Ep34)
1. Convert the AI file to shapes (right-click > Create > Create Shapes from Vector Layer), delete the original, precompose it alone, and set the precomp to 5s (Ctrl+K).
2. Anchor at the bottom tip.
3. Position: f0 = ~10× Shift+Up above; f6 = landed. Opacity 0→100 during the fall.
4. Scale: f6 = 100; f10 = squashed (drag the top handle down, non-uniform); f14 = 100 (paste key 1).
5. Easing: position Easy Ease Out/In; scale middle key Easy Ease, last key Ease In. Motion blur (layer switch + comp button).
6. In the parent comp: scale to 40%, Ctrl+D ×n, position each copy, **stagger them in time**.
7. Exit (Ep39): two position keys at the moment the next thing arrives; the second goes off-screen down; ease.

## Numbered pin variant (Ep39)
Ctrl+D the pin precomp in the **Project panel**. Change its fill hex. Delete the inner circle group. Add the number as text (190px). Parent the text to the pin shape. Copy the pin's opacity keys onto the text (parenting doesn't pass on opacity).

## Animate along a path (Ep17)
1. Anchor point on the leading edge (fish head).
2. Make the path: pen (G) with no fill, or Ellipse → Contents > Ellipse Path > right-click Convert to Bezier Path, or an Illustrator path converted to shapes. Don't scale the path layer afterwards.
3. Open Contents > Shape > Path 1 > select **Path**, Ctrl+C. On the target layer: P, click the word **Position**, CTI at the start, Ctrl+V. You get roving keys (constant speed).
4. Nudge the whole path: select all keys, Shift+arrows. Retime: Alt-drag the last key.
5. Ease Out on the first key and Ease In on the last; the rovers redistribute.
6. Orientation: Layer > Transform > Auto-Orient > Orient Along Path (Ctrl+Alt+O), or manual rotation keys.
7. To rotate or tilt the path (e.g. a satellite orbit at -20°), precompose the object and path, then rotate the precomp.
8. Fake depth on an orbit: scale 20→100 (front)→20 and opacity 30→100→30, aligned with the position keys.

## Nulls & parenting (Ep27)
Layer > New > Null Object (Ctrl+Alt+Shift+Y). Show the Parent column (Shift+F4) and pick-whip the children to the null (multi-select, then whip once).

Butterfly swarm:
- Null position from off-screen left to off-screen right; scale 120→70.
- Vary the children: different scales and offsets, and slide each a few frames in time so the wing flaps are out of sync.
- Give one child its own dive.

## Shapes (Ep14–16)
- Q cycles the shape tools. Set Fill/Stroke **before** drawing. Shift keeps proportions. While dragging, Up/Down changes roundness or point count, and Ctrl-drag changes a star's inner radius.
- Preferences > General > Center Anchor Point in New Shape Layers = ON. Press **F2 before drawing**.
- Contents > Add: Round Corners, Twist, Fill, Stroke, etc. Polystar Path: points, radii, roundness.
- Text → right-click > Create > Create Shapes from Text (one group per letter).
- Pen (G): click the straight points, then use Convert Vertex to drag out the handles. Click the start point to close the shape. Parametric shapes → right-click the Path > Convert to Bezier Path, then add or move vertices.
- **Fill/Stroke:** click the word Fill or Stroke to choose None / Solid / Linear Gradient / Radial Gradient; drag the gradient handles in the comp.
- **Stroke Dashes:** click "+" to add Dash, Offset and Gap. Dash 0 + Round Cap gives a dotted line. Animate Offset for marching ants.

## Chevron wipe transition (Ep35)
1. F2, then draw a rectangle with white fill and no stroke. Ctrl+Alt+F to fit it to the comp.
2. Convert to Bezier. Add a vertex in the middle of the left edge and push it out (Shift+Left) for the point. Add a vertex on the right edge and move the top and bottom corners out to make the notch.
3. Position keys:
   - Layer start: off-screen right.
   - 5–10f later: covering the frame.
   - Hold ~0.5s.
   - Then off-screen left over the same length of time.
4. Easing: Ease Out on keys 1 and 3, Ease In on keys 2 and 4. Turn on motion blur.
5. **While the wipe covers the frame**, trim the old layers (Alt+]) and start the new ones (Alt+[).
6. To transition *to* white and stay there, duplicate the wipe, delete its exit keys and extend the layer.

## Building from layered PSD pieces (Ep36, flag)
- In Photoshop: one layer per piece, extended past the canvas with pointed ends.
- Import as Composition – Retain Layer Sizes + Editable Layer Styles.
- Animate in build order, about 0.5s per group:
  - vertical strip from below;
  - horizontal strips from the sides;
  - diagonals together (key all layers at once, then drag each one off along its own angle);
  - triangles.
- Ease Out on the starts and Ease In on the ends. Turn on motion blur.
- If the whole build is too slow, Time Stretch the precomp to 70% instead of moving 30 keys.

## Effects & presets (Ep18, 20)
- Put the CTI first, then double-click the preset with the layer selected, or drag it onto the layer. Press U to see the keys; drag or Alt-drag them to retime.
- Deconstruct a preset: in Effect Controls (F3), toggle each fx switch and tweak.
- Presets for backgrounds need a solid (Ctrl+Y).
- Text presets are under Animation Presets > Text (Animate In/Out, Blurs, Organic…). To preview them, use Effects & Presets panel menu > Browse Presets.
- **Transition presets:**
  - Put the preset on the **top** clip, overlapping the next clip.
  - Transition Completion 0→100% = transition out; swap the keys for a transition in.
  - Tweak Wipe Angle and Feather. Aim for about 1s.

## Video-to-video wipe chain (Ep38)
1. Stack the clips; top = first.
2. Linear Wipe on the top clip at 1s. Reverse the keys so Completion goes 0%→100% over ~0.5s. Wipe Angle -75°. Easy Ease.
3. Alt+] trims the clip at the end of its wipe.
4. Copy the two wipe keys, select the next clip, put the CTI at its wipe start and paste. Retype the angle.
5. Alt+[ the next clip to start where the previous wipe starts.
6. Repeat the staircase down the stack.
7. **Slip** each clip (drag the layer bar) so its best moment plays while it is visible.

## Colour correction (Ep21, 44) — Effects > Color Correction
- Washed-out footage: Auto Contrast (Black Clip 1–5%) or Auto Levels + Vibrance ~50. Or Levels (Input Black ~15, Gamma ~1.3). Or a gentle Curves S (shadows down, highlights up).
- Toned B&W: Brightness & Contrast 20 + Black & White + CC Toner.
- Vintage: Vibrance 80 + Color Balance (Midtone Red +100) + Photo Filter Warming ~60.
- Graphic duotone: Brightness & Contrast 50 + Tint (black → navy, white → red).
- Pop: Curves S. Psychedelic: Colorama. Light and warm: Exposure + Photo Filter. Monotone: Tritone.
- Toggle fx for before/after. Do the grade **last**.

## Adjustment layers (Ep22)
Ctrl+Alt+Y puts an adjustment layer above the clips; its effects apply to every layer **below** it.

Example: Auto Contrast + Vibrance 70 + Black & White + Warp Fisheye for a vintage, dreamy look.

## Blend modes (Ep23) — F4 to show Mode
- **Multiply:** white disappears. Use for paper textures, dark splashes, and darkening gradients.
- **Screen:** black disappears. Use for light leaks, white type, and video over an image.
- **Overlay:** contrast. Example: duplicate the video on top at 50% + Ramp/Levels vignette.
- **Linear Dodge 50%:** dreamy double exposure of two videos.
- **Hard Light 80%:** old-history paper look.
- **Postcard recipe:**
  - Video corner-pinned (Distort > Corner Pin) onto a photo of a postcard.
  - Roughen Edges (border 8, complexity 10).
  - Photo Filter warming.
  - A paper texture, corner-pinned, Multiply at 65%.
  - Screen-mode white type.

## Masks (Ep24)
- **Select the layer first**, then draw with a shape tool or the pen; the result is a mask, not a new shape layer.
- M / MM shows Mask Path, Feather, Opacity and Expansion. Modes: Add, Subtract, Intersect, None.
- Ctrl+D duplicates a mask. Arrow keys nudge it. Double-click the path for a free-transform box.
- Shape-layer path → mask: copy the shape's Path, select the target, press G, click once, paste. Set the mode to Add. If the target is transformed, precompose it first.
- An Illustrator path pasted onto a layer becomes masks.

## Animated masks (Ep25, 41)
- **Bar grows from the centre:**
  1. Layer > Mask > New Mask (Ctrl+Shift+N) twice: Subtract over the left half, Subtract over the right half.
  2. Key the Mask Paths, then at the first key slide each mask off its end (Shift+Left/Right).
  3. Feather 50px. Ease.
- **Text rises out from behind a line:** the text moves up, but a mask on it must stay fixed. Keyframe Mask Path at both keys to counter-move the mask (it moves with the layer). Subtract, feather ~50, edge just above the line.
- **Lines draw in from outside:** New Mask on the bar; key 1 has the mask pushed fully off the bar, key 2 has it covering the bar. Mirror this for the opposite bar. Start the next elements exactly when the bars finish.

## Track mattes (Ep26)
- The matte sits **directly above** the target. Set the target's TrkMat column (F4) to Alpha, Alpha Inverted, Luma or Luma Inverted. AE 2023+ has a pick-whip dropdown instead.
- Luma: white = visible. Alpha: opaque = visible. A multi-layer target must be precomposed.
- **Text fill:** white text above the video, Alpha Matte.
- **Silhouette fill:** a B&W portrait as Luma Inverted over a colourful video precomp.
- **Double exposure:** a B&W portrait **video** as Luma Inverted over a landscape precomp (+ Screen gradient). Treat the matte with Black & White + Auto Levels + Gaussian Blur (soft) or Threshold (hard).
- An animated comp can be the matte: footage appears inside the moving shapes.

## Simple layout over video (Ep40)
- Type sizes:
  - Title 170px, tracking 40.
  - Subtitle 55px, tracking 100.
  - Body 33px, leading 50.
- Legibility:
  - A full-frame rectangle with a black-white-black Linear Gradient, Multiply at 30% (side vignette).
  - Drop Shadow on small text: 60%, 180°, distance 7, softness 10.
- Timing: trim all text to start after the previous element. Set opacity 0→100 on all of them at once, then **stagger**: title → subtitle → bars → icon and body.

## Ken Burns stills (Ep43)
- Import the folder. Trim each still to ~2s and Shift-snap them into a sequence.
- Give each still a different move, with keys at the layer's in and out points:
  1. zoom in on a detail;
  2. pan (Shift-drag straight);
  3. zoom out + pan;
  4. zoom in + pan;
  5. zoom out.
- Fade the text block before the stills start. Wipe the last video into the first still.

## 2D scene build and animation (Ep45–47)
- **Build:**
  - Use a Photoshop frame as a trace-guide JPG at 20% opacity, **locked**. Add a ruler guide on the baseline.
  - Convert each AI building to shapes, scale it onto the guide, and Align > Bottom.
  - Order the stack for depth. Background silhouettes at 20%.
  - Reuse clouds with Ctrl+D + Flip Horizontal. Vary opacity (20–100%) for depth.
- **Spring-up:** anchor every building at its baseline centre. Scale keys 0→0.5s; on the first key, unlink the constraint and set Y = 0. **Stagger** each building between its neighbour's keys. Motion blur.
- **Clouds:**
  - Opacity 0→100 as the buildings rise.
  - Position keys from start to comp end, each nudged a different amount (Shift+arrows ×3–7).
  - The result is a slow parallax drift at different speeds.
- **Type** at ~1.5s, once the scene is established: line 1 fades; "LONDON" rises (~16× Shift+Down → place); the pin drops when LONDON lands.
- **Group-level animation:**
  - Each shape group has its own Contents > Group > Transform.
  - London Eye wheel: rotation from the end of the rise to the comp end, with the second key set to Revolutions 0.2 (1 and 0.5 were too fast).
  - Bridge: precompose it; the halves' group anchors go at the hinges. Rotation -40/+40 at 1s → 0 at 2s.
  - Buses: start after the bridge closes, drive straight to the comp end, and sit below the bridge layer.
- **Rotor blink loop:**
  1. On a blade group's Opacity, set keys 100@f0, 100@f2, 0@f3, 0@f5.
  2. Paste the block repeatedly to fill the layer, and paste it onto the second blade.
  3. To go faster, Time Stretch the layer to 30%, re-extend the out point, move the last position key back to the end, and paste more blocks.

## Export (Ep28, 48)
1. Trim the comp to its content: Shift-snap the CTI to the end, copy the timecode, Ctrl+K and paste it as the Duration.
2. Checklist: Resolution **Full** (Ctrl+J); work area = the whole comp (double-click the work area bar); the right audio switches on.
3. Composition > Add to Adobe Media Encoder Queue (Ctrl+Alt+M). Format H.264. Preset "High Quality 1080p HD" or "Match Source – High bitrate". Set the Output File to the Exports folder, then press the green Play.
4. Render Queue (Ctrl+M) is for masters or alpha: ProRes 4444 or a PNG sequence. It blocks AE while rendering.
5. Still frame: Composition > Save Frame As > File (Ctrl+Alt+S) → PNG/JPEG.
