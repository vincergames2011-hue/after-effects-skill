# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.1.0] - 2026-12-03

### Added
- **Particles:** `particles()` with 8 presets (snow, rain, dust, embers, sparks, magic, bubbles, smoke) on CC Particle Systems II. Weather is pre-rolled so frame 1 is already full; `follow` makes an emitter track a layer.
- **Characters:** `character()` plus `idle`, `walk`, `run`, `jump`, `wave`, and `rig()` for custom parented art. Walk speed is derived from the stride so feet don't slide.
- **Morphing & liquid:** `shapePath`, `addMorph`, `morphTo` across 9 shapes, `liquidBlob`, `gooey`, `liquidSplash`.
- **Cartoon FX:** `squashStretch`, `smear`, `toonMove`, `speedLines`, `impactFrame`, `boil`, `dustPuff`.
- 5 new self-tests (69 total), all verified in real AE 2027.
- Decision-guide rows and `references/` sections explaining when to use each new technique.
- `examples/`, `tests/run-all.ps1` and GitHub Actions CI.

## [1.0.0] - 2026-12-02

### Added
- Core scripting library (`scripts/lib.jsx`), Windows and macOS runners, and an After Effects simulator for dry runs.
- Templates, 27 entrance / 14 exit animations, transitions, expressions, Trim Paths, text animators, 3D and cameras.
- Keying, audio beat detection, snapshots and `aerender`-based export.
- Coaching references: techniques, advanced principles, production workflow, shortcuts.
