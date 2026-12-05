# Lessons from the shipped tools

Five tools were built on this shell: **Savvy Ring Lab** (Savvy spice-box lid + labels, SVG rings), **Offset Lab** (two-ink riso/offset print of a photo, Virgin/Concept palette), **Halftone Symbols** (Verus plus/circle halftone), **Warp Lab** (perspective type warp, Virgin) and **Cut Lab** (Virgin-style sliced type). Lineage: Ring Lab → Offset Lab → Halftone Symbols / Warp Lab → Cut Lab. The template in `assets/` already fixes everything below; this file explains why, so you don't reintroduce the bugs when you extend it.

## What worked — keep doing it

- **One shell, one token set.** Every tool used the same 13 CSS variables derived from `--foreground`/`--popover` with `color-mix`, so light theme swaps three values. Never fork the tokens per tool.
- **Panel built from a `SECTIONS` array** of row tuples `[key,label,min,max,step,unit]` → markup string → one `wire()` pass. Adding a control is one line.
- **State object `S` + `DEF` defaults**, persisted to `localStorage` under a versioned key (`'<tool>-tc1'`), plus open/closed section state and theme.
- **Undo/redo as JSON snapshots**, committed on slider *release* (`change`), not every `input`.
- **Double-click a slider to reset it**, per-section reset, global reset in the header.
- **Brand swatch groups in the color popover** with a "Custom colour…" escape hatch.
- **Fast preview, sharp export**: render small while dragging (640 px), re-render at 1200 after 180 ms idle, sharpen to the zoom level after 350 ms (Halftone). Export renders at the chosen size.
- **Procedural samples** (Halftone draws its sample images on a canvas) instead of 1 MB of base64 JPEGs (Offset).
- **Export through `window.claude.use('downloads')`** with graceful fallbacks: clipboard, or show the image in the panel to right-click.
- **Brand rules in code**: Ring Lab's brand-safe randomizer (≤2 secondary colors) and per-color locks that survive randomize/presets.

## Bugs that recurred — the template fixes these; don't bring them back

| # | Problem | Seen in | Fix in template |
|---|---|---|---|
| 1 | No keyboard shortcuts despite undo/zoom existing | all | ⌘/Ctrl+Z, ⇧⌘Z, ⌘0 fit, ⌘1 100%, ⌘± zoom, Space-drag pan |
| 2 | Numbers can't be scrubbed; value box ignores arrow keys | all | Drag the label/value to scrub (Shift = fine ×0.1, Alt = coarse ×10); ↑/↓ step |
| 3 | `role="button"` section header containing a real reset `<button>` (nested interactive) | all | Header is a real `<button>` for the toggle; reset button is a sibling |
| 4 | `prefers-color-scheme` ignored because boot always forces `dark` | all | Theme defaults to `system` until the user toggles |
| 5 | `resize` handler calls `fit()` and throws away the user's pan/zoom | all | Fit on first load, on "Fit", or when the artboard size changes — not on resize |
| 6 | No pinch zoom; canvas `touch-action:none` traps page scroll on phones | all | Two-pointer pinch; on mobile the canvas only captures gestures that start on the artboard |
| 7 | Status line is `role=status` and announces every render ("Printed in 34 ms") | all | Separate polite live region only for user-triggered results (saved, copied, errors) |
| 8 | Undo/redo resets the view | Halftone | `go()` re-renders without `fit()` |
| 9 | Status message timer re-renders and stops a playing animation | Halftone | Status never triggers render |
| 10 | Same file re-upload does nothing; object URLs never revoked | Offset | Clear `input.value`, revoke URLs, cap source at 2400 px |
| 11 | Changing image silently rewrites a setting without committing undo | Offset | Any state change goes through `set()` + `commit()` |
| 12 | Selecting an artboard pushes an undo step | Ring | Selection is view state, not document state |
| 13 | Clipboard fallback reuses the settings-import textarea → "Could not read those settings" | Ring | Dedicated fallback dialog |
| 14 | Toolbar zoom centre ignores the panel width | Ring | One `viewCentre()` helper, panel width read from CSS var `--panel-w` |
| 15 | Section reset doesn't reset values a macro slider drives; empty sections show a dead reset | Halftone, Offset | `keysOf(section)` includes macro-driven keys; hide reset when empty |
| 16 | Defaults silently overwritten by a macro at boot | Halftone | Compute `DEF` once, document it |
| 17 | Disabled buttons show `cursor:progress` | Halftone, Offset | `cursor:not-allowed`; busy state uses `aria-busy` |
| 18 | 24 px icon buttons, 1 px slider track, 12 px inputs (iOS zooms on focus) | all | 28 px hit areas (larger hit box than visual), 16 px font on inputs ≤760 px |
| 19 | Imported settings JSON applied without validation | Ring, Warp | `sanitize(o)` against `DEF` types and hex regex |
| 20 | Exported SVG has duplicate ids / unclipped pieces | Cut | Prefix ids per group; clip to artboard |
| 21 | Debug globals shipped (`window.__cut`) | Cut | Don't |
| 22 | Dead copied CSS (toolbar/picker/theme rules in a tool without them) | Cut | Template is modular: delete whole blocks you don't use |
| 23 | Wording drift ("Add lines" button vs "add points" status; "Logo angle 26°" sets −26) | Warp, Cut | One noun per concept; labels show the real value |
| 24 | Palette hex values drift by one digit between tools | Virgin tools | Palettes live in `references/brands.md`; copy from there |
| 25 | Proprietary client font embedded as base64 | Cut | Ask first; prefer a "Load font…" upload |
| 26 | Colors stored upper-case in one tool, lower-case in another; US/UK spelling mixed | all | Upper-case hex; pick one spelling per tool (match the user's language) |

## Per-tool notes worth reusing

- **Ring Lab**: per-color lock toggles, palette presets, "apply palette to all", real-inch SVG export. Missing: PNG export, export-all.
- **Offset Lab**: plate view (show each ink separately), auto threshold from image brightness, median-cut GIF encoder (better than Halftone's top-N), in-panel fallback image.
- **Halftone Symbols**: one "Abstract ↔ Faithful" macro slider driving 8 parameters (great UX — keep macros, but make section resets aware of them), segmented control, checkerboard for transparent output, parameter-sweep animation exported as MP4/WebM (MediaRecorder) and GIF, zoom-aware re-render.
- **Warp Lab**: font upload via opentype.js, editable mesh with snapping (7 px, Alt disables), node delete with Backspace, single-path SVG export.
- **Cut Lab**: paper.js boolean ops for clean SVG pieces, starting-point presets, on-canvas handles, fixed stage (no pan/zoom) — fine for single-artboard tools, but then drop the toolbar CSS too.
