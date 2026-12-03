# AE course notes (49 lessons, beginner course, project = "5 must-see venues in London" travel vlog advert)

## Ep0-7 Intro
- Premiere = raw editing/cutting many clips on few tracks. AE = post-production: VFX, motion graphics, animation, color grade, compositing. Workflow: edit in Premiere -> export -> AE for grade, VFX, audio, motion graphics.
- Interface 5 parts: Composition panel (center, visual), Timeline (bottom, layers over time), Project panel (left, links/assets), Tools (top), work panels right (Align, Character, Paragraph, Effects & Presets). Window > Workspace > All Panels / Reset; save custom workspace.
- Comp panel bottom: magnification (Fit), grid/guides (title/action safe), current time, Resolution (Full/Half/Third/Quarter) -> lower res for faster preview.
- Double-clicking a layer opens it in a Layer viewer tab -> comp "disappears"; click back on comp tab.
- View > Show Layer Controls if bounding box missing.
- Layers stack like paper: top = most visible. Drag to reorder; Cmd/Ctrl-click multi-select. Layer label colors for organization.
- Every layer has Transform: Anchor Point, Position, Scale, Rotation, Opacity.
- Current Time Indicator (CTI, blue line): comp panel shows only what's under CTI; a layer not under CTI is invisible in comp.
- Spacebar = preview (RAM preview); green bar = cached frames. Work area (blue handles under ruler) limits/loops preview region. Drag whole work area bar to move it.
- Compositions: create via New Comp button / Cmd/Ctrl+N / Composition > New Composition. Key settings: name, 1920x1080, frame rate (25fps Europe; 30/29.97 US), duration, bg color. Edit later: right-click comp > Composition Settings (Cmd/Ctrl+K).
- Precomp-style organization: main sequence comp containing 7 section comps -> easy to reorder, keeps main timeline clean. Double-click comp layer to open in tab.
- Project panel = links panel. Files are linked, not embedded. Renamed/moved file -> color bars placeholder; fix: right-click > Reload Footage or Replace Footage > File. Info header shows dims, duration, fps, usage count. Widen panel to show columns.
- Organize: folders "Comps", "Images", "Video", "Audio", "Solids". Import: double-click empty project panel, import a folder (keeps folder structure), or drag from Explorer.
- Add to comp: drag from project into timeline (starts at 0) or into comp viewer (goes to top of stack). Stills span whole comp length; video bar = clip length.
- 4 key animation principles: Position, Scale, Rotation, Opacity. Stopwatch turns blue when keyframed. U = reveal only keyframed properties.
- Keyframes = value at a time; AE interpolates between. Start/middle/end. Ending on same values as start => seamless loop. Keyframes per property separately.
- Easing: linear diamond keys = rigid; eased keys = smooth. Graph editor shows velocity curves. Keyframes also drive effects (linear wipe, color effects).

## Ep8 Simple video editing in AE
- AE isn't an editor; edit in Premiere first. In AE each clip = whole layer; you trim visible part.
- New comp preset HDTV 1080 25 (EU) / 29.97 (US).
- Add selected project item to comp: Cmd/Ctrl+/ .
- Trim: drag layer-bar ends, or Alt+[ (trim in-point to CTI), Alt+] (trim out-point to CTI). Drag bar body to slide. Shift while dragging = snap to other layer edges/CTI.
- Sequence clips: each clip under previous, start snapped to end of the one above (staircase). Uniform 5s per clip.
- Accidental double-click opens Layer panel tab; close it to return to comp.

## Ep9 Simple animation (position/scale/opacity circle A->B->A, 10s)
- Workflow: one property at a time. CTI first, then click stopwatch -> first key. Move CTI, change value (drag in comp or scrub value) -> auto key.
- Copy/paste keyframes (Cmd/Ctrl C/V at CTI) to return to exact same values => perfect loops.
- Scale keys at midpoints: 100 -> 50 (mid) -> 100 (B) -> 50 -> 100. Opacity 100 -> 30 -> 100 ...
- Diamond "Add/remove keyframe" button at left of property adds key at CTI without changing value.
- Moving keys changes timing (closer = faster). Double-click work area bar resets to full comp.
- Save As new versions per stage.

## Ep10 Easing
- Linear (diamond, default, constant speed, robotic), Ease Out (arrow-left shape: start slow leaving key; use on FIRST key), Ease In (arrow-right: slow arriving; use on LAST key), Easy Ease (hourglass: slow both sides; use on MIDDLE keys / both ends of a simple move). Keyboard: F9 = Easy Ease, Shift+F9 = Easy Ease In, Cmd/Ctrl+Shift+F9 = Easy Ease Out. Right-click key > Keyframe Assistant.
- Recipe: first key Ease Out, middle keys Easy Ease, last key Ease In -> smooth "swing/wave" motion; loop looks like a sine wave.
- Graph editor shows speed graph; linear = hard corners.
- Subtle properties (e.g. small opacity changes) can stay linear - easing makes no visible difference.
- Yo-yo demo: linear=abrupt; easy ease middle = slows at bottom; ease out/easy ease/ease in = continuous smooth swing.

## Ep11 Time stretching
- Retime a whole keyframe set: select all keys, Alt-drag the first/last key -> scales timing proportionally (10s -> 5s = twice as fast).
- Shift-drag CTI snaps to keys/layer ends. N = set work area END to CTI (B = set work area START). Double-click work area = full comp.
- Video speed: right-click layer > Time > Time Stretch: Stretch Factor 50% = 2x faster, 25% = 4x, 200% = half speed (slow-mo). Extend comp duration (Comp Settings) if the clip now overruns.

## Ep12 Precomposing
- Like Photoshop groups/smart objects. Select layers > right-click > Pre-compose (Cmd/Ctrl+Shift+C). Name it; "Move all attributes into the new composition"; "Adjust composition duration to time span of selected layers"; "Open new composition".
- Recolor the precomp layer label to match its section. Main comp -> few tidy section layers you can reorder.
- Effects/time stretch on a precomp apply to the whole group without touching original clips (e.g. time stretch the aquarium edit 50%).

## Ep13 Importing files
- Organize Project panel: Assets > Audio / Images (JPEG, PNG, PS artwork, Solids, Vectors) / Video ; Comps. Create folders yourself.
- PNG cutouts w/ transparency (prepared in Photoshop) layered over a JPEG bg = animatable photo scene. Right-click layer > Reveal > Reveal in Explorer to find source.
- Illustrator .ai files: one element per file/layer (Big Ben, clouds, buildings) over a white Solid (Layer > New > Solid, Cmd/Ctrl+Y). Vectors scale crisp.
- Shift-drag bounding-box handle = proportional scale. S = scale, T = opacity, P = position, R = rotation, A = anchor point. Cmd/Ctrl+D duplicate layer. Select multiple layers and drag one value -> all change. Cmd/Ctrl+A then U toggles keyframed props closed/open.
- Layered PSD: import as "Composition - Retain Layer Sizes", Editable Layer Styles -> each PS layer becomes AE layer in a new comp (with its own anchor/size). PS text layer: right-click > Create > Convert to Editable Text.
- Can import another .aep into a project (comes in as a folder with its comps/assets).

## Ep14 Creating shapes
- Shape layers = star icon. Types: simple (shape tool: Rectangle, Rounded Rect, Ellipse, Polygon, Star — Q cycles), editable (modified params), from text, from vectors.
- Set Fill/Stroke in toolbar BEFORE drawing. Shift = perfect proportions. While dragging: Up/Down arrows change roundness (rounded rect) or point count (polygon/star); Ctrl/Cmd-drag changes star inner radius.
- Preferences > General > "Center Anchor Point in New Shape Layers" ON — anchor point centered = correct scale/rotate pivot. (Otherwise Ctrl+Alt+Home centers anchor in layer content.)
- DESELECT all layers before drawing a new shape, or it gets added into the selected shape layer.
- Contents > Add: Round Corners (radius), Twist (angle), etc. Polystar Path: Points, Inner/Outer Radius, Inner/Outer Roundness -> badges, ninja stars, flowers.
- Text -> right-click > Create > Create Shapes from Text (one shape layer, one group per letter; original text hidden).
- AI layer -> right-click > Create > Create Shapes from Vector Layer (editable colors/paths; original hidden). Complex art: draw in Illustrator, convert.

## Ep15 Pen tool & paths
- G = pen tool. Group: Pen, Add Vertex, Delete Vertex, Convert Vertex, Mask Feather. AE calls anchor points "vertex points".
- Before drawing: set Fill = None (click word "Fill"), Stroke color + width (e.g. 10). RotoBezier OFF.
- "Click and curve" technique: click straight points first (open path) -> then Convert Vertex tool, drag out handles at each vertex (Shift = constrained angle). Click start point (circle cursor) to close a shape.
- Edit path: V, select layer, double-click path, click; Shift-select vertices to show all handles; drag handles. Space-drag = pan; mouse wheel zoom; magnification Fit.
- Deselect previous layer before drawing new path (else adds to it).
- Modify parametric shapes (rect/polystar): Contents > Rectangle Path / Polystar Path > right-click > Convert to Bezier Path, then add/delete/convert vertices.
- Uses: custom motion paths, custom shapes, masks.

## Ep16 Fill & stroke
- Toolbar Fill/Stroke swatches apply to selected shape layer. Click the WORD Fill/Stroke for type: None / Solid / Linear Gradient / Radial Gradient. Stroke width scrub or type.
- Illustrator-converted shapes: stroke greyed '?' -> Contents > Add > Stroke (and Add > Fill). 
- Dashes: Contents > shape > Stroke > Dashes "+" (Dash, Offset; "+" again = Gap; more "+" = Dash 2/Gap 2). Line Cap: Butt/Round/Projecting. Dash 0 + round cap = dotted line. Animate Offset = marching ants.
- Shapes-from-text = one layer, per-letter groups: set per-letter Fill/Stroke inside each group; eye toggle a stroke off.
- Gradient: gradient editor (click under bar to add stops, drag off to remove); drag gradient handles in comp to set direction/size. Gradient works on Stroke too (dashed handles).

## Ep17 Animating along a path (fish, satellite, butterfly)
- FIRST move the anchor point (Y = Pan Behind/Anchor Point tool) to the leading edge (fish head / behind butterfly head). The anchor point is the "rollercoaster wheels" riding the path.
- Make the path: (a) pen tool open path, Fill None, stroke; (b) Ellipse shape -> Contents > Ellipse Path > right-click Convert to Bezier Path; (c) Illustrator path -> Create Shapes from Vector Layer. Don't rescale the path layer after drawing.
- Copy path: open Contents > Shape/Group > Path 1 > select "Path" property, Cmd/Ctrl+C. Select target layer, P (Position), click the Position property name, CTI at start, Cmd/Ctrl+V -> position keyframes created along the path (with roving keys = circle icons, constant speed).
- Path pasted offset? With all keys selected, Shift+arrow keys nudge the whole motion path.
- Retiming: select all keys, Alt-drag last key to comp end.
- Roving keyframes: smooth constant speed. Add Easy Ease Out on first key, Easy Ease In on last -> rovers redistribute automatically.
- Orientation: manual rotation keys at each rover (snap CTI with Shift), then extra rotation keys at curve start/ends; Easy Ease groups of rotation keys. (Pro alternative: Layer > Transform > Auto-Orient > Orient Along Path, Cmd/Ctrl+Alt+O.)
- Can't rotate a pasted motion path -> precompose the object (+path) and rotate/position the precomp (satellite orbit tilted -20°).
- Fake depth on orbit: scale 20%->100% (front)->20%, opacity 30->100->30, keys aligned to position keys; double-click a key to type a value. Closed ellipse path + keys spanning comp = infinite loop.
- Animated precomp (butterfly flapping wings via left/right wing scale) can itself be moved along a path. Scale down as it lands (100->25%) for depth.

## Ep18 Effects & Presets panel
- Effect = single effect; Preset (.ffx, Animation Presets folder) = several effects + keyframes combined. Unlimited effects per layer, stacked top-down in Effect Controls (F3, tab next to Project panel).
- Apply: drag onto layer in timeline or comp, or double-click with layer selected. Preset keyframes START AT THE CTI — place CTI first!
- After applying, press U to see the preset's keyframes; drag/Alt-drag keys to change duration.
- Deconstruct presets: toggle fx switches one by one (e.g. "Digital" = Fractal Noise + Posterize + Glow + Tritone + Mosaic). Tweak each effect to customize.
- Need a layer to apply to: New Solid (Ctrl+Y). Background presets (Germs, Rose Lights) on solids; Image-Creative (Colorize Gold Dip, Greyscale, Sepia), Image-Special Effects (Bad TV), Stylize (CC Threshold RGB), Blur & Sharpen (Gaussian Blur) on footage.
- Search box in Effects & Presets. Work area B/N around keys + half resolution for smooth previews.
- Apply effects to a PRECOMP layer to treat the whole edit while preserving originals.

## Ep19 Type & animating type
- Type tool Cmd/Ctrl+T: click = point text (single line); drag = paragraph text box. Exit: V or deselect. Edit: double-click text layer.
- Character panel (font, size, color, tracking), Paragraph panel (alignment/justify center).
- Text presets: Animation Presets > Text > Animate In (Slow Fade On, Typewriter, Random Fade Up), Animate Out (fade out), Organic (Ripple), Fill and Stroke (Rotate Hue), Blurs (Joy Key uses EXPRESSIONS, no keys), Graphical (White Trim)...
- Preview presets: Effects & Presets panel menu > Browse Presets (Adobe Bridge thumbnails).
- Animate-In presets make the text invisible before the first key. Adjust speed by dragging keys.
- Manual subtle text animation (often better than flashy presets): P stopwatch at start, add 2nd key mid; go back to key 1 and Shift+Down arrow to push text below; T opacity 0 -> 100 at same keys; Easy Ease Out on first, Easy Ease In on last. Change direction by nudging key-1 position (Shift+arrows) watching the motion path stays straight.

## Ep20 Transition presets
- Animation Presets > Transitions - Dissolves / Movement / Wipes (Linear Wipe, Iris Points, Clock Wipe, Clamshell, Dissolve Vapor, Ripple, Slide and Drop).
- Put transition on TOP layer over the next clip (stacked, overlapping in time). Works on video, precomp and solid layers. Oversized image -> precomp it to fit frame first.
- Effect Controls: tweak Wipe Angle, Invert (alpha), direction, Feather. Transition Completion keys 0->100% = transition IN; swap to 100->0% to transition OUT.
- Duration ~1 s typically; drag keys to adjust.

## Ep21 Colour effects (Effects > Color Correction)
- Recipes from the course (Camden footage):
  - Toned B&W: Brightness & Contrast (contrast ~20) + Black & White + CC Toner.
  - Vintage: Vibrance ~80 + Color Balance (Midtone Red +100) + Photo Filter (Warming, density ~60).
  - Graphic duotone: Brightness & Contrast (contrast ~50) + Tint (Map Black To navy, Map White To red).
  - Vibrant pop: Curves (S-curve).  Psychedelic: Colorama.  Light & warm: Exposure + Photo Filter.  Monotone graphic: Tritone.
  - Subtle "rich & clear" fix for washed-out/bleached footage: Auto Contrast (Black Clip ~1%) or Auto Levels + Vibrance ~50.
- Camera raw footage usually benefits from a little contrast/vibrance pop. Toggle fx switch to compare before/after. Half res for smooth playback.

## Ep22 Adjustment layers
- Layer > New > Adjustment Layer (Ctrl+Alt+Y). Invisible itself; its effects apply to ALL layers BELOW it in the stack (not above). Place on top to grade a whole multi-clip edit; eye toggle = quick before/after.
- Change the look in one place instead of every clip. Can hold colour AND distortion effects (e.g. Auto Contrast + Vibrance 70 + Black&White + Warp "Fisheye").
- Examples: blue tint grade (B&W + Auto Contrast + Photo Filter), subtle photo filter, overexposure, vintage dreamy (colour + distortion).

## Ep23 Blending modes
- Timeline "Toggle Switches/Modes" (F4) to show Mode column. Categories: Normal, Darken (Multiply...), Lighten (Screen, Add, Linear Dodge...), Contrast (Overlay, Soft/Hard Light...), Comparative (Difference...), Color (Hue, Saturation, Color, Luminosity), Matte/Map, Utility.
- RULES: Multiply = whites disappear, darks blend (paper textures, dark splashes, gradient darkening). Screen = blacks disappear, lights blend (white type/splashes, light leaks, video over image). Overlay = contrast boost (duplicate video on top at 50% w/ Ramp+Levels vignette). Linear Dodge at 50% = dreamy double-exposure of two videos. Hard Light 80% = paper texture over toned video for "old history".
- Postcard recipe: video scaled/rotated onto a photo of a blank postcard; Corner Pin (Distort) to pin the 4 corners precisely; Roughen Edges (Stylize; border 8, complexity 10) for printed edge; Photo Filter warming 81 @50%; paper texture corner-pinned + Multiply @65% opacity; white type rotated + Screen.
- Modes work with the stack order; combine layers+modes+opacity.

## Ep24 Masking (non-destructive hide)
- Mask with shape tool: SELECT THE LAYER FIRST, then draw rectangle/ellipse on it -> mask (not a new shape layer). Pen tool on a selected layer also draws a mask.
- Mask props (M / MM): Mask Path, Mask Feather, Mask Opacity, Mask Expansion; mode Add / Subtract (invert) / Intersect / None. Several masks per layer (Mask 1..n). Cmd/Ctrl+D duplicates a mask; arrow keys (Shift = x10) nudge selected mask; double-click mask path for free-transform box.
- "Windows" effect: video masked by several shapes over black solid.
- Pen-drawn shape paths -> masks: draw shape layer (fill none, stroke) over target, copy its Contents>Shape>Path, select target layer, G, click once, paste => mask; set mode None->Add. If the target was scaled/rotated the pasted path is distorted -> precompose the target (again) so it's untransformed, then paste.
- Illustrator path: copy in Illustrator, select layer in AE, paste -> masks (crown of many masks).
- Sunglasses reflection recipe: video precomp, scaled/rotated over lens area, masks from lens shapes, inside precomp B&W + Warp Fisheye + gradient (blue->purple) shape in Screen; precomp layer in Multiply over the photo.
- Cmd/Ctrl+Alt+F = fit layer to comp.

## Ep25 Animate a shape-layer mask (bar grows from centre, type rises from behind it)
- Layer > Mask > New Mask (Ctrl+Shift+N) on a shape layer; double-click to resize the mask box.
- Bar reveal: Mask 1 Subtract covering left half, duplicate -> Mask 2 covering right half (overlap at centre; Ctrl+; shows guides). Keyframe Mask Path: key at start, then Shift+Left/Right nudge each mask off its end; add Mask Feather 50 px for soft ends. Easy Ease Out first / Easy Ease In last.
- Type rising out from behind bar: text layer, rectangle mask over the text; Position keys (start below bar via Shift+Down, end in place). Mask moves WITH the layer, so keyframe Mask Path at both keys to counter-move it so the mask stays fixed below/over the bar edge; set Subtract; Feather ~50 with the mask edge slightly above the bar line. Mirror it for a second line of text descending below the bar. Enlarge mask if text peeks. Easy ease.
- F2 = deselect all.

## Ep26 Track mattes
- Matte layer must sit DIRECTLY ABOVE the target; set target's TrkMat column (F4 switches): Alpha Matte / Alpha Inverted / Luma Matte / Luma Inverted. Matte layer auto-hidden. (AE 2023+: Track Matte pick-whip dropdown, can reference any layer.)
- Luma: white = visible, black = hidden, greys = partial. Alpha: opaque = visible.
- Text matte: white text over video -> video only inside letters; text stays editable.
- Image matte: B&W portrait photo -> Luma Inverted on a precomp of coloured fish video (+ gradient Multiply) -> silhouette fill; swap background solids colour beneath.
- Multi-layer target -> PRECOMPOSE it first (matte affects only one layer).
- Video matte = DOUBLE EXPOSURE: B&W portrait video as Luma Inverted over landscape precomp (video + gradient Screen). Treat the matte layer with Black&White + Auto Levels + Gaussian Blur (soft) or Threshold (hard graphic); effect order matters (blur under threshold = softer).
- Animated comp (falling grey snowflake shapes) as luma matte -> video appears inside animated shapes.

## Ep27 Null objects & parenting
- Layer > New > Null Object (Ctrl+Alt+Shift+Y): invisible layer, shows a box handle (needs Show Layer Controls). Animate the null; children follow ("aeroplane towing boxes").
- Parent & Link column (right-click column header > Columns > Parent & Link, or Shift+F4): drag pick-whip from child(ren) onto the null, or choose from dropdown. Multi-select children and pick-whip once.
- Butterfly swarm recipe: each butterfly = precomp with wing-flap loop; parent all to null; null Position keys off-screen L -> off-screen R (Shift+arrows), Scale 120 -> 70 (zoom-out feel). Then vary children individually: scale/position differences, slide layers in time a few frames so flaps are out of sync (break unison), and give one butterfly its own dive (scale 100 -> small, hold, -> 100 via copy/paste keys, ease).
- Children keep own transforms/animations on top of parent motion.

## Ep28 Exporting
- Pre-export checklist: (1) work area spans what you want to export (double-click work area = full comp; B/N for a section) (2) Resolution = FULL.
- Composition > Add to Adobe Media Encoder Queue (Ctrl+Alt+M). Format H.264 (.mp4, small, great for YouTube/social), Preset "Match Source - High bitrate", set Output File name/location, audio on/off, green Play to render. Queue many comps; keep working in AE while it renders.
- Render Queue (Ctrl+Shift+/... Composition > Add to Render Queue): Render Settings, Output Module (newer AE: QuickTime/ProRes/lossless; H.264 removed until AE 2023+ re-added H.264), Output To, Render. Blocks AE while rendering. Use for masters/alpha (ProRes 4444 / PNG sequence).
- Save a still: Composition > Save Frame As > File (Ctrl+Alt+S) -> render queue; set output module format JPEG/PNG.

## Ep29 10 handy tips + shortcuts (Win)
- V select, Ctrl+T type, Q shape (repeat to cycle), G pen, Y anchor point tool, H hand, W rotate tool. Layer > Transform > Center Anchor Point in Layer Content (Ctrl+Alt+Home).
- Zoom: mouse wheel or , and . ; / = 100%; Alt+/ = fit; Space-drag = pan.
- Window > Workspace > Reset; drag panel edges; double-click/` maximizes panel; F4 toggles Switches/Modes; F3 Effect Controls; right-click column headers to add/hide/reorder.
- Ctrl+R rulers; drag guides; Ctrl+; guides on/off; Ctrl+' grid; title/action safe button; Ctrl+Shift+H toggle layer controls; Layer > Transform > Flip Horizontal.
- Resolution: Ctrl+J full, Ctrl+Shift+J half, Ctrl+Alt+Shift+J quarter. Region of Interest button for heavy comps. Edit > Purge > All Memory & Disk Cache when slow.
- Ctrl+N comp, Ctrl+Y solid, Ctrl+/ add selected item to comp, Ctrl+Alt+F fit to comp, Ctrl+Alt+Shift+G fit to comp height, Ctrl+Alt+Shift+H fit to comp width. Gradient shape fitted to comp + Overlay = quick colour wash.
- B/N work area begin/end. Markers: drag from marker bin right side of timeline, or Shift+1..9 at CTI, press 1..9 to jump (comp markers). Shift-drag CTI snaps; Ctrl+Left/Right (or PageUp/PageDown) = 1 frame.
- Ctrl-click multi select; Ctrl+Up/Down select layer above/below; Ctrl+] / Ctrl+[ move layer up/down; F2 deselect; Ctrl+D duplicate; Alt-drag project item onto selected layer = REPLACE layer source keeping transforms/keys/trim; S/T/P/R/A; label colours; I / O jump to layer in/out; E show effects; U show keys (UU = all modified props).
- Alt+[ / Alt+] trim; Ctrl+Shift+D split layer; Ctrl+Shift+C precompose.
- Keys: Alt-drag end key to scale timing; J/K previous/next keyframe; to move a whole position animation: select ALL position keys, put CTI on one of them, then drag the object in comp; Ctrl-click a key toggles easing back to linear.
- Edit > Keyboard Shortcuts = visual map.

# SECTION 3 — FULL PROJECT: "London Top 5" travel-blog advert (~1:20, synced to music)
Final structure: Main Comp (1920x1080, 25fps, 1:20) containing 7 section precomps (1 Intro, 2 Hyde Park, 3 Aquarium, 4 Shoreditch, 5 Camden Town, 6 Tower of London, 7 Outro) + audio layer at bottom. Tabs open for each section.

## Ep31 Plan & design (WHEN/WHAT before animating)
5 steps before opening AE: (1) Project prep checklist: title, duration (~1 min), description, notes, ASSET LIST (graphics/video/audio/fonts) — don't start until all ticked. (2) Structure: sections? animated/video/image sequences? sync to music? logo idents? -> 7 sections: intro animation, 5 destination video/image edits, outro animation; "listen to the music to find sync points". (3) Timeline sheet: sketch sections across time. (4) Storyboard frames per section (rough -> detailed). (5) Design every key frame in Photoshop (one folder per section, frames 1-3), exact layouts/colours/type, then AE is "just building it".
- Storyboard: Intro F1 "5 TOP PLACES..." over map with destination pins popping in; F2 "TO VISIT IN" (red bg); F3 "LONDON" on British flag whose shapes animate in. Destination formula (repeat for all 5): number pin bounces down -> video/image edit with bold destination title on coloured bars that animate in -> title pans up revealing description copy. Pin colours alternate red/blue per section. Outro: bold type (pin as part of type) -> London skyline illustration builds below; clouds drift, helicopter flies, buses cross bridge, London Eye rotates.
- Design decision: consistent formula across repeated sections = cohesive & faster.

## Ep32 Project folder & document setup
- Disk template folder: 1 Plan & Design (planning, storyboards, design), 2 Work (versioned .aep saves), 3 Assets (audio, images[AI, JPG, PNG, PS], typefaces, video), 4 Exports. Duplicate for each new project.
- AE project panel mirrors it: Assets > Images (JPG, PNG, Vectors, PS Comps), Video, Audio; Comps > "- Pre comps" (dash keeps it on top). Label colours: comps red, assets yellow; drag Label column before Name.
- File > Project Settings > Time Display: timecode, footage start time 0.  Save into Work folder.

## Ep33 Intro frame 1: animating type + image
- Main comp: HDTV 1080 25, 1:20:00. Background Solid (Ctrl+Y) — colour hex copied from Photoshop eyedropper. Solids folder -> move into Assets/Images.
- Map JPG: Ctrl+/ into comp, S scale to fit, mode Screen, opacity 30% (blends B&W map into blue bg).
- Type: Lemon Milk, 150px, white, centered paragraph; align with rulers/guides to comp centre (select solid to see its centre handles); Layer > Transform > Center Anchor Point in Layer Content.
- Zoom-in title: Scale keys 15% @0s -> 100% @0.5s (Easy Ease Out/In), then continues to 130% @4s (slow drift = keeps it alive). Opacity 0 -> 100 over the first 0.5s.
- Background map scale 100% -> slightly bigger over 0-4s (subtle parallax zoom with the text).
- Label colours per layer type; N for work area end, zoom timeline to work area.

## Ep34 Bouncing pin
- pin.ai -> Create Shapes from Vector Layer, delete original, rename (Enter), fill white.
- Precompose single element to animate it in isolation (Ctrl+Shift+C), set precomp duration short (Ctrl+K -> 5s).
- Anchor point at the pin's bottom tip (Y tool) so squash scales from the ground.
- Drop: Position key @f0 with pin ~10x Shift+Up above; key @f6 landed. Squash: Scale keys @f6 (100), @f10 squash (drag top handle down — non-uniform), @f14 back to 100 (copy/paste). Opacity 0 -> 100 during fall. Ease: position Easy Ease Out / Easy Ease In; scale middle Easy Ease, last Ease In. Animations measured in FRAMES (zoom timeline fully in).
- Motion blur: layer switch (circles icon) + comp Motion Blur enable button.
- In main comp: scale precomp to 40%, Ctrl+D duplicate 5x, position per Photoshop design, then STAGGER each copy in time (drag layers along timeline) so they pop in one after another.

## Ep35 Simple chevron "wipe" transition (frame 1 -> 2)
- F2 deselect, draw rectangle shape, white fill, NO stroke; rename; Ctrl+Alt+F fit to comp; trim layer (Alt+[ at 2s, Alt+] ~3.5s).
- Make chevron: Rectangle Path -> Convert to Bezier; Add Vertex at middle of left edge, Shift+Left to push out a point; at right edge add vertex then move top+bottom right corners out (Shift+Right) for a notch -> arrow/chevron.
- Animate: Position key at layer start with the shape off-screen right; ~5-10 frames later covering the frame; HOLD (~0.5s centred around 3s); then out to the left off-screen over same duration. Easing: Ease Out on 1st & 3rd, Ease In on 2nd & 4th. Motion blur on. Trim layer end to last key.
- Swap content UNDER the white peak: CTI at middle of the white hold, Alt+] trim old type/pins/blue solid; new red Solid (hex from PS) under the map, Alt+[ to start at that point. Map layer continues across both frames (extend its scale key to 5s for continuous slow zoom).
- Reuse animation: Ctrl+D the title layer, slide its start to when the wipe leaves (Shift snap), edit text "TO VISIT IN..." — same zoom/fade animation re-used.
- Ctrl+A then U to collapse all keyframe views; F2.

## Ep36 British flag from layered PSD + time stretch
- Transition INTO white and stay: duplicate wipe layer, delete its exit keys, extend layer; trim layers beneath at the covered moment.
- PSD prepared for animation in Photoshop: each flag segment its own layer, named/colour-coded, segments EXTENDED beyond canvas with pointed ends so they look right while sliding in. Separate PSD with only the needed layers.
- Import PSD: Composition - Retain Layer Sizes + Editable Layer Styles -> comp + "<name> Layers" folder (file into Assets/Images/PS). Put comp in Pre-comps folder, add to main at 5s, Ctrl+K duration 5s.
- Inside: label colours by group (red/blue), hide all but white base, animate in build order: red vertical strip from below (0->0.5s), then left/right horizontal red strips from sides meeting in centre (0.5->1s), then four red diagonals together (keys set on ALL selected layers at once by clicking one stopwatch; then deselect and drag each layer off-screen along its own angle) (1->1.5s), then all blue triangles (1.5->2s) each dragged off-screen.
- Ease: Easy Ease Out on starts, Easy Ease In on ends (select columns of keys across layers). Motion blur on every layer. Delete leftover PSD text layer.
- "LONDON" = duplicate the earlier animated title layer, move to top, start when blue segments appear, retype.
- Whole sequence too slow? Time > Time Stretch the flag precomp to 70% instead of re-timing 30 keyframes; realign text start.
- When a section is finished: select all its layers in main comp -> Precompose "1 - Introduction" (move attributes, adjust duration, don't open) -> section = one tidy layer; file into Comps; label colour.

## Ep37 Synchronising to music (WHEN things happen)
- Process: (1) listen to the whole track several times (2) know how many sections you need (7) (3) listen for structural cues — intro build-up, changes, drops, build to end — and note timecodes on a paper timeline (found: 0, 8, 15 (repeat of phrase mid-way), 23, 38/39, 46, 58 build to end) (4) put markers in AE and cut sections to them.
- If too few obvious changes, split long repetitive passages where a phrase repeats; reserve a late cue for the outro.
- In AE: import audio (Assets/Audio), drag to comp, move to bottom of stack. Type timecode into CTI field (double-click time display) to jump; drag markers from the timeline's marker bin with Shift to snap to CTI (or * on numpad / Shift+number).
- Then audition each marker: CTI slightly before marker, spacebar, nudge marker until it lands exactly on the musical change ("right on cue"). Audio preview needs real-time playback; scrub audio with Ctrl-drag CTI. L = audio levels, LL = waveform.
- Sections then start on markers; transitions land on beats/changes.

## Ep38 Edit a video sequence (Hyde Park section 2)
- Import a whole folder of clips (keeps subfolders) -> Assets/Video.
- Section comp at exact marker length: Ctrl+Y solid named "2 - Hyde Park"; press 2 (jump CTI to comp marker 2), Alt+[; press 3, Alt+]; Precompose (adjust duration to span, open). Delete the copied markers inside (right-click marker > Delete All Markers). Ensure timecode starts at 0.
- 5 clips (path, fountain close-up, bee, swan, bench/cyclists), labels red. Order top-down = play order.
- Diagonal wipe between clips: CTI at 1s, Linear Wipe preset onto TOP clip; preset keys are IN -> reverse: Transition Completion 0% at key1, 100% at key2 (K jumps to next key). Tighten duration (~0.5s), Wipe Angle -75°, Easy Ease Out/In. Alt+] trim clip at end of its wipe.
- Next clip: drag directly under; copy the 2 wipe keyframes, select the next layer, CTI where its wipe should start, paste; then re-type Wipe Angle -75 (angle isn't keyed so it doesn't copy). Alt+[ trim its start at the previous wipe start, Alt+] at its own wipe end. Repeat down the stack (staircase).
- SLIP each clip (drag layer bar) so the best moment plays while visible — e.g. bee emerging from flower right as revealed; last clip ends with cyclists exiting frame on the final frame.

## Ep39 Duplicate & edit an animation (numbered pin)
- Ctrl+D the pin precomp IN THE PROJECT PANEL (so the intro pins aren't affected), rename "Pin 1", add to section comp.
- Inside: fill colour by hex (#274E9D blue; alternate red/blue per section), delete inner circle group (Contents > Group 1), add text "1" (190px white) centred.
- Parent the number text to the pin shape layer (pick-whip) with CTI after the anim so it rides the bounce/squash. Parenting does NOT pass opacity -> copy the pin's opacity keys and paste on the text at 0. Motion blur on both.
- Scale up & centre in the section comp. Exit: inside the pin comp (double-click from section comp keeps CTI time in sync) add 2 position keys at the moment the first video wipe happens, move the last one off-screen down (Shift+Down), Easy Ease Out/In — pin drops out as video slides in.
- Trim precomp duration to the anim end: copy CTI timecode, Ctrl+K paste into Duration.

## Ep40 Build a complex layout (title card over video)
- Centre guides (Ctrl+;). Title "HYDE PARK" 170px tracking 40 white centred; Ctrl+D -> subtitle 55px tracking 100 ("The stage of London's natural life", copy from provided copy doc); Ctrl+D -> body 33px, manual line break, leading 50.
- Legibility: full-frame rectangle (Ctrl+Alt+F) with Linear Gradient black-white-black, handles near edges, mode Multiply, opacity 30% -> subtle side vignette under the text ("gradient overlay"). Drop Shadow on small text: opacity 60%, direction straight down (180°), distance 7, softness 10.
- Decorative Illustrator icons (swan, bars) -> Create Shapes from Vector Layer, delete originals, fill white, scale 35%/60%, Ctrl+D bar and Shift-drag to mirror side. Rename layers (Enter), label colours. Balance vertical layout vs Photoshop design.
- Timing: Alt+[ trim all text/graphic layers (not the gradient) to start just after pin exits. Opacity 0 -> 100 keys on all at once (select layers, click one stopwatch). Then STAGGER by sliding layers: title first, subtitle starts when title's fade ends, bars after subtitle, swan + body after bars.
- Title also scales 20% -> 100% with anchor at BASELINE centre (Y tool) so it grows upward from its line.

## Ep41 Animate a mask (lines draw in from outside)
- Shape layer: Layer > Mask > New Mask -> mask fits the shape's bounds. Mask Path keys: at start mask pushed fully off the bar (Shift+Left for left bar, Shift+Right for right bar) -> line invisible; 2nd key (by ~3s) mask over bar -> line "draws" in from outside. Mirror timing on both bars (snap keys).
- Then slide swan + body text to start exactly when bars finish ("right on cue").
- Alt+/ fit view. Section 2 done; next sections reuse it.

## Ep42 Duplicate & edit comps (sections 3-6 from section 2 = TEMPLATE workflow)
- Project panel: select finished section comp, Ctrl+D, Enter to rename ("3 - Aquarium"), Ctrl+/ into main comp, Shift-drag start to snap to previous section end / marker. Repeat for 4 Shoreditch, 5 Camden Town, 6 Tower Bridge.
- Inside each duplicate, REPLACE footage with Alt-drag from Project onto the selected layer -> keeps trims, transition keys, effects. To pick a different moment: move the wipe keys out of the way, extend the trim, slip the clip, put keys back (Shift snap), re-trim Alt+].
- Gotcha: Alt-replacing with a SHORTER clip can leave nothing visible (source doesn't reach the trimmed range) -> delete and add the clip manually, then position it.
- Pins: duplicate the pin precomp in project (Pin 2, Pin 3...), Alt-drag to replace in the section; change number text; alternate colours (blue #274E9D / red #E0000C).
- Text: paste new headline/subtitle/body from the copy doc into the existing animated text layers (animation preserved); add manual line breaks for long lines.
- Icon: can't Alt-replace a shape layer with an AI file -> add new AI, Create Shapes from Vector, white fill, scale/position over old icon, trim start to match, copy old icon's opacity keys and paste on new at its start, delete old.

## Ep43 Animating still images (Ken Burns) + fitting sections to markers
- Section too short for its marker gap: inside comp Ctrl+K longer duration (e.g. 17s); in main comp drag layer out-point; snap CTI to next marker; double-click into the precomp (CTI time syncs) -> copy the time shown -> Ctrl+K paste as Duration. Section now ends exactly on the marker.
- Import a folder of JPGs; Ctrl+/ each; trim all to 2s (Alt+[ at 5s, Alt+] at 7s), then Shift-snap each to follow the previous (sequence). Extend last to comp end. Images placed under the type layers but above the videos as needed.
- Trim the title/text layers where images start; vary each still's move: (1) scale zoom-in on a detail (2) position pan (Shift-drag straight) (3) zoom-out + pan (4) zoom-in + pan (5) zoom-out. Set keys at layer in and out. UU shows modified props.
- Clean-up: delete clips hidden under stills; move stills under the remaining videos and slide the last video's wipe keys so the video wipes into the first still.
- Fade out the text block before images: at the text layers' end add opacity keys (diamond where keys exist, stopwatch where not) and go to 0.
- Lengthening section 6: extend comp, extend all text layers to end (Alt+] at comp end), stretch video layers and redistribute their wipe keys & starts so clips spread evenly.

## Ep44 Colour-enhancing footage (final polish pass, done AFTER structure)
- Order of work: build structure/animation first, then review whole timeline for flat footage and fix.
- Per-clip fixes: Auto Contrast (Black Clip up to ~5%) to deepen blacks/punch colours (underwater clips); Levels (Input Black ~15, Gamma ~1.3); Curves gentle S (pull shadows down, highlights up, mid slightly up). Curves per-channel (Blue etc.) for colour shifts; Reset button to undo effect settings. FX toggle for before/after. Not every section needs it.
- Final review: work area to end, half res, mute audio switch if needed (speaker icon), preview whole piece to check cuts land on music.

## Ep45 Build a 2D scene (outro skyline)
- Section 7 comp: Ctrl+Y white solid, trim from marker 7 to past the audio end (+ a few seconds so it doesn't end abruptly), precompose "7 - Outro", delete copied markers.
- TRACE GUIDE: save the Photoshop design frame as JPG, import, place at 20% opacity, LOCK it (and the bg solid). Ruler guide on the buildings' baseline.
- For each Illustrator building (London Eye, Big Ben, Tower Bridge, St Paul's, Gherkin, Shard, City Hall, War Museum): Ctrl+/, Create Shapes from Vector Layer, delete original, S scale & place on baseline over the trace guide; arrow-key nudge. Background skyline silhouettes left/right at 20% opacity.
- Select all buildings > Align panel > Align Bottom to make bases identical. Reorder stack for depth (silhouettes at bottom, Big Ben/City Hall on top) to match design.
- Clouds: same import/convert, scale to guide; reuse by Ctrl+D + Layer > Transform > Flip Horizontal + rescale; opacities 50/30/100/40/20/20/20 for depth layering. Label colours per group (buildings purple, clouds blue, text green).
- Type: colour picked from buildings red; "5 TOP PLACES TO VISIT IN" 113px tracking 97 centred; duplicate -> "LONDON" 390px blue #274E9D, the "O" replaced by the pin: left-align, kern pairs with Alt+Left/Right to match the guide, widen gap between L and N.
- Pin as letter: duplicate pin precomp ("Pin red and blue"), inner circle group fill red #E20613, outer blue #274E9D; scale/place in gap. Turn off guide layer when done.
- Advice: design complex scenes in Photoshop/Illustrator first, import a screenshot as a tracing guide, and keep AE for animation.

## Ep46 Animate the 2D scene (outro)
- Anchor point of EVERY building to its baseline-centre (Y tool) BEFORE animating.
- Select all buildings, S, stopwatch on one (keys all), 2nd key at 0.5s; back at key 1, UNLINK scale constraint (chain icon) on each, set Y scale to 0 (type in) -> buildings "spring up" from the ground (vertical-only scale).
- Stagger: slide each building layer so its first key sits between keys of the neighbour -> pop up in a ripple, not all at once. Motion blur on all.
- Clouds: start at 0.5s (as buildings rise), opacity 0->100 over 0.5s (set keys on all, type 0 once with all selected), position keys from start to comp END, each cloud nudged a different amount/direction (Shift+arrows x3..x7) -> slow parallax drift at varied speeds for the rest of the shot.
- Type at ~1.5s once scene established: both lines opacity 0->100 (0.5s); LONDON offset to start when line 1 finishes, Position from ~16x Shift+Down below up into place, Easy Ease Out/In. Pin drops in right when LONDON lands (layer starts on LONDON's 2nd key).
- Reused precomp too short for this section: open it, Ctrl+K extend duration, extend inner layer, then extend layer in parent.

## Ep47 Secondary 2D animation details
- London Eye: shape layer Contents groups -> rename (Enter) "Base"/"Wheel"; each group has its OWN Transform (Contents > Group > Transform: Group) with anchor/position/rotation. Wheel rotation keys from end of rise to comp end; double-click key -> Revolutions 0.2 (1 and 0.5 too fast) -> slow continuous spin.
- Tower Bridge: precompose (keep main comp clean when adding new art). Rename groups "Bridge Left/Right"; group anchor point to the hinge (bottom-left / bottom-right) with Anchor Point tool; Rotation -40 / +40 at 1s (open), 0 at 2s (closed). Buses: AI -> shapes, scale 10%, Ctrl+D + Flip Horizontal; start after bridge closes (Alt+[), Position keys to comp end, Shift-drag straight across; reorder bridge layer above buses so they drive "on" it.
- Helicopter: AI -> shapes, scale 25%, start with pin drop, position right -> left across skyline to comp end. Rotor illusion: blade group Opacity flicker keys (100,100,0,0 pattern 1-2 frames apart, Ctrl+Left/Right frame-step), copy/paste the block repeatedly to fill the layer, paste onto second blade. Too slow? Time Stretch layer to 30% (speeds flicker) then drag the out-point back to comp end and move last position key back to the end; re-paste flicker keys to fill.

## Ep48 Final export
- Trim main comp to content: Shift-snap CTI to end of last section, copy time display, Ctrl+K paste duration (~1:09).
- Checklist: Resolution Full, work area = whole comp, correct audio switches on (music on, section audio off).
- Add to Adobe Media Encoder Queue -> Output File into project Exports folder -> Format H.264, Preset "High Quality 1080p HD" (or Match Source - High bitrate) -> green Play. Older AE: Render Queue.
- Check exported file in a player, then upload/share.
