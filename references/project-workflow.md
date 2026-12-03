# Production workflow: from brief to export (course Section 3)

Use this for any full piece: advert, intro, explainer, music-synced edit. These are the course's steps in its order.

## Phase 1 — Plan (before opening AE)
- [ ] **Prep sheet:** title, target length (e.g. ~1 min), description, notes. **Asset list**: graphics, video, audio, fonts. Don't start until every asset is ticked.
- [ ] **Structure:** How many sections? Which are animated, which are video edits, which are image sequences? Is it synced to music? Any logo idents?
- [ ] **Timeline sheet:** sketch the sections across time.
- [ ] **Storyboard:** frames per section, rough first, then detailed.
- [ ] **Design every key frame** in Photoshop or Illustrator: exact layout, colours (note the hex values), type. Prepare art *for animation*: one element per layer, and pieces that slide in extended past the canvas.
- [ ] Use **one formula for repeated sections**, e.g. pin drops → video edit → title bars animate in → copy reveals. Alternate colours per section. This keeps the piece consistent and lets you build it from a template.

## Phase 2 — Set up
- [ ] Disk folders: `1 Plan & Design`, `2 Work` (versioned .aep), `3 Assets` (audio / images [AI, JPG, PNG, PS] / typefaces / video), `4 Exports`.
- [ ] Project panel: Assets > Audio, Images (JPG, PNG, Vectors, PS Comps, Solids), Video; Comps > "- Pre comps". Label colours: comps red, assets yellow.
- [ ] File > Project Settings > Time Display: timecode, start at 0.
- [ ] Main comp: HDTV 1080 25 (EU) or 29.97 (US); duration a little longer than needed.

## Phase 3 — Music sync (decides WHEN everything happens)
1. Listen to the whole track several times.
2. Note the structural cues on paper: intro build-up, changes, drops, a phrase repeating, the build to the end. The course found cues at 0, 8, 15, 23, 38, 46 and 58s for 7 sections.
3. If there aren't enough cues, split long passages where a phrase repeats. Keep a late cue for the outro.
4. In AE: audio at the bottom of the stack. Type each timecode into the time display, then add a comp marker there (Shift-drag from the marker bin, or Shift+1–9).
5. Audition each marker: CTI just before it, play, nudge it until it lands exactly on the change. L / LL shows the waveform. Ctrl-drag the CTI to scrub audio.
6. Sections start and end on markers. Transitions land on beats.

## Phase 4 — Build
1. **Intro section:** build it in the main comp, then select its layers and precompose them as "1 - Introduction" (Move all attributes, Adjust duration). Label colour, Comps folder.
2. **Section comps cut exactly to markers:**
   1. Make a solid named for the section.
   2. Press the marker number to jump the CTI, then Alt+[.
   3. Press the next marker number, then Alt+].
   4. Precompose with the duration adjusted.
   5. Delete the markers that came across with it.
3. **Template section:** build section 2 completely: pin, video wipes, title layout, mask lines.
4. **Duplicate the template:**
   1. Ctrl+D in the Project panel and rename it.
   2. Ctrl+/ into the main comp and Shift-snap it to the previous end.
   3. Inside the copy, Alt-drag new footage onto each layer; trims, keys and effects stay.
   4. Duplicate the pin precomp in the Project panel and change its number and colour.
   5. Paste the new copy into the existing animated text layers.
5. **Fit sections to markers:** Ctrl+K a longer duration in the precomp. In the main comp, extend the layer, snap the CTI to the next marker, double-click into the precomp (the time syncs), copy the time, then Ctrl+K and paste it as the duration.
6. **Outro / 2D scene:**
   1. Use the design as a locked trace guide at 20%.
   2. Bring in the AI art as shapes.
   3. Make it spring up, staggered.
   4. Add drifting clouds, the type, and the pin.
   5. Add the detail loops.
   6. Extend the outro past the end of the audio so it doesn't stop abruptly.

## Phase 5 — Polish
- [ ] Secondary motion: drifts, spins, blinking, vehicles. Small life added after the main beats work.
- [ ] Colour pass on flat footage: Auto Contrast, Levels, Curves, Vibrance.
- [ ] Review the whole piece at half resolution with audio. Check every cut lands on the music and every element starts "right on cue" (for example, the body text begins exactly when the lines finish drawing).

## Phase 6 — Export
- [ ] Trim the main comp duration to the content (Ctrl+K, paste the end timecode).
- [ ] Resolution Full; work area = the whole comp; music audio on, section audio off as needed.
- [ ] Media Encoder: H.264, "High Quality 1080p HD", Output to `4 Exports` → Play.
- [ ] Watch the file in a player, then deliver it.

## Rules of thumb on timing (from the course's choices)
- Entrances take ~0.5s and small hits 4–6 frames. Wipes take 5–10f in and out, with a ~0.5s hold. A still lasts ~2s on screen.
- A section's text starts after its pin exits. Each text element starts when the previous one's fade ends.
- Continuous background motion (zoom drift, clouds, wheel spin) runs from the end of the entrance to the end of the comp.
- Too slow overall? Time Stretch the precomp (e.g. 70%) rather than re-timing every key.
