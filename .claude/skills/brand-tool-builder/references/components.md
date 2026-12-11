# Component catalog

Every control is a **factory** that returns an HTML string and registers its options; `TC.wire(root, store, hooks)` then binds all of them to one store. Controls read and write `store` keys only: live drags use `store.set(k, v, {live:true})` and one `store.commit()` on release, so each gesture is one undo step. A control's `key` must exist in `DEF` with the value shape listed below.

See it all running in `assets/gallery.html` (built from `assets/gallery/app.js`).

## Contents

- [Design rules](#design-rules)
- [panel](#panel-module): `panel`, `section`, `note`, `hr`, `row`, `scrub`
- [inputs](#inputs-module): `slider`, `rangeInput`, `text`, `textPair`, `textarea`, `select`, `selectPair`, `segmented`, `switchCtl` / `toggle`, `checkbox`, `button`, `buttons`, `actions`
- [color](#color-module): `colorField`, `colorPair`, `colorBoxHTML` / `bindColorBox`, locks
- [palette](#palette-module): `paletteField`
- [gradient](#gradient-module): `gradientField`
- [curves](#curves-module): `curvesField`
- [mixer](#mixer-module): `channelMixer`
- [font](#font-module): `fontField`
- [vector](#vector-module): `vectorField`
- [anchor](#anchor-module): `anchorGrid`
- [media](#media-module): `imagePicker`, `fileDrop`
- [collection](#collection-module): `collection`
- [layers](#layers-module): `layersPanel`
- [xfer](#xfer-module): `settingsTransfer`
- [canvas / toolbar / export / random](#non-control-modules)
- [Choosing a control](#choosing-a-control)

## Design rules

From the Toolcraft rules plus what the shipped tools taught (`lessons.md`). Must = invariant, should = default.

- **Sliders are full width** (must). Never put a slider in an inline row.
- **Segmented: at most 4 options**, labels ≤ 9 characters and ≤ 24 in total (must). Past that, use `select` — or `variant:'chips'` for 5–6 very short options (aspect ratios, sizes).
- **Don't restyle the panel per tool** (must). The look is fixed; only the accent changes, via `TC.setAccent(hex)` (`shell.md` → Accent).
- **No disabled controls: hide what doesn't apply** (should). Exceptions are state, not applicability: undo/redo at the end of history, collection −/+ at min/max.
- **Section titles name the thing**, 1–3 words: Background, Motion, Export. Never "Controls", "Settings", "Sliders", "Inputs" (must).
- **Toggle labels don't start with "Enable"**: "Grain", not "Enable grain" (must).
- **Units only for real measurements** (`px`, `%`, `°`, `pt`). Compact units take no space (`70%`), word units take one (`5 cols`). Never `x` as a slider unit.
- **Labels show the real value**: if a control sets −26, the label says −26 (lessons #23). One noun per concept across labels, buttons and status text.
- **Help behind a `?`** (`section({help})`) and only when it adds meaning.
- **Selects are full width with the label above**; two-column pairs only for short related pairs (Format / Resolution).
- **`text` is one line**; multiline is `textarea`, structured content is `textarea({code:true})`, capped at 12 visible lines.
- **Actions**: label above, 2 columns; an odd trailing button stays on the left.
- **Ten controls in a section** is a review threshold.
- **Colours come from `references/brands.md`**, upper-case hex (`sanitize` upper-cases on load/import).
- **One spelling per tool**: override `TC.strings` (e.g. `TC.strings.customColor = 'Custom colour…'`) to match the user's language.
- Controls are 32 px high (36 px at ≤ 760 px, inputs get 16 px text so iOS doesn't zoom); icon buttons keep 28 px hit areas.

---

## panel module

### `TC.panel({title, body, footer, id, reset = true, collapse = true, side = 'right'})`
The floating panel: header with the tool name as `<h1>`, reset-all button (spins; `store.reset()` + notify "Reset to defaults"), collapse button (`aria-expanded`). `footer` is the export button area (2-column grid; add class `full` to span both) above the status line; `footer: false` omits both. `side: 'left'` (only when the tool needs it: layers, several sources, a list of pieces; controls stay on the right) makes a second panel on the left (`--panel-left-width`, default 300 px) and sets `html.has-left-panel` so fit/centre/toolbar account for it. Collapsed state is view state (`store.uiGet('panel:'+id)`).

### `TC.section({title, body, id, collapsible = true, collapsed = false, reset = true, help, keys = [], plain})`
A titled group, drawn as a card (sentence-case title, reset + collapse buttons on the right). The title is a real `<button>` (toggle) and the reset is a sibling button (never nested). Reset resets every key of the controls inside **plus `keys`** (use it for keys a macro slider drives) as one undo step, and is hidden when the section has no resettable keys. Open state persists as view state (`store.uiGet('sec:'+id)`). `plain: true` (or no title) renders a headerless block. `help` adds a `?` tooltip. Collapse animates `grid-template-rows` (180 ms; off with reduced motion).

### `TC.note(text)`, `TC.hr()`, `TC.row(a, b)`
Small grey note under the previous control; divider; two-column grid for short pairs.

### `TC.scrub(handle, {get, set(v, live), commit, min, max, step, perPx, onClick, enabled})`
Drag-to-scrub helper used by sliders' labels and value fields. Horizontal drag; **Shift = ×0.1, Alt = ×10**; 3 px threshold; per pixel = `max(step, (max−min)/200)` unless `perPx`. A press without movement calls `onClick`. Use it for custom numeric widgets.

---

## inputs module

### `TC.slider({key, label, min = 0, max = 100, step = 1, unit, variant, names, largeStep})`
Drawn as a 36 px bar under the label, with the value in a boxed mono chip to the right of the label. The fill is neutral (`--bar-fill`), never the accent; thumbs are invisible but focusable (focus rings the whole bar). Value shapes (decided by `DEF[key]`):

| DEF | Variant | Notes |
|---|---|---|
| `40` | continuous | fill from min; from 0 when the range spans 0 (bipolar) |
| `4` + `variant:'discrete'` | discrete | tick lines across the bar at each stop; only for semantic integer domains ≤ 32 positions |
| `[20, 70]` | range / band | fill between the two thumbs; they stop at each other; range defaults must differ |
| `'Regular'` + `names:[…]` | names | discrete over a list; stores the name |

Pointer: drag thumb (live, commit on release), press the track to jump the nearest thumb, double-click a thumb to reset it to `DEF`, drag the **label or value** to scrub. Keyboard: Arrow = step, Shift+Arrow / PageUp/Down = `largeStep` (default `step` for discrete, else `max(step, span/10)`), Home/End. Value field: click to type (several numbers for a range), Enter commits, Escape reverts, ↑/↓ steps (Shift ×10). Registers a store rule `{min,max,step}` (or `{oneOf: names}`) used when sanitizing saved/imported state. Lower-level: `TC.sliderHTML(o)` + `TC.bindSlider(el, o, {get, set(v, live), commit, def})` for sliders inside custom controls (see `mixer.js`).

### `TC.rangeInput({key, label, mono = true, full})`
Two small text fields for `[start, end]` (numbers if `DEF` is numeric). Use when exact numbers matter more than dragging.

### `TC.text({key, label, placeholder, commit = 'content', mono, maxLength})`
One line. `commit:'content'` (headline, caption): updates live per keystroke, one undo step on blur/Enter. `commit:'setting'` (file name, id): applies on blur/Enter; empty reverts to default. Escape reverts. `label: false` hides the label (keep `placeholder`). `TC.textPair(a, b)` puts two side by side.

### `TC.textarea({key, label, placeholder, code})`
Multiline; `code: true` is monospace. Min 84 px, grows to 12 lines then scrolls. ⌘/Ctrl+Enter commits.

### `TC.select({key, label, options})`
Custom listbox (not native) so it matches the panel. `options`: values or `{value, label}`; the stored value keeps the option's type (numbers stay numbers). Opens aligned to the end, flips up near the bottom; typeahead, ↑/↓, Enter, Escape, Tab; closes on outside click/scroll. Registers `{oneOf}`. `TC.selectPair(a, b)`.

### `TC.segmented({key, label, options, variant})`
Radiogroup (role `radio`, `aria-checked`); arrows move and select. ≤ 4 options on a recessed track; the selected option is an accent pill (`--accent` / `--accent-fg`). `variant:'dots'` shows a colour dot per option (`{value, label, color}`) — channels, ink plates. `variant:'chips'` draws the options as separate keys for 5–6 very short labels (`1:1`, `4:5`, `9:16`, `16:9`, `Free`). Low-level `TC.segHTML(label, options, value, variant, labelledBy)` (`variant`: `'dots'`/`true`, `'chips'` or nothing) + `TC.bindSeg(el, onPick)` return a setter.

### `TC.switchCtl({key, label})` (alias `TC.toggle`) and `TC.checkbox({key, label})`
Booleans. Switch for an on/off setting of the thing ("Grain"; label left, switch right, accent when on); checkbox for options in a list ("Outline", "Guides"; accent when checked).

### `TC.button({label, icon, action, variant: 'solid'|'ghost', size: 'sm', full, tip})`
`solid` is the accent button (one per panel: the main export; give it `full` to span the footer).
Fires `hooks.onAction(action, 'button')` and a bubbling `tc:action` event. Busy state: set `aria-busy="true"` (shows `cursor: progress`); disabled shows `not-allowed`.

### `TC.buttons({buttons: [{value, label, icon, primary}], group})`
A row of equal buttons (export formats). Fires `onAction(value, group)`.

### `TC.actions({label, actions, columns, showLabels = true, showLabel = true, group})`
A grid of small buttons (presets, tools). `actions`: strings or `{value, label, icon}`; `showLabels:false` makes icon buttons with tooltips. More than 4 rows turns into a prev / select / next navigator. Fires `onAction(value, group)`.

---

## color module

### `TC.colorField({key, label, groups = TC.brand, opacity = false, showLabel = true, lockable = false})`
A 32 px box: swatch button on the left, mono hex input (+ opacity %), label above. Value: `'#RRGGBB'` (upper-case), or `{hex, opacity}` with `opacity:true`. The picker popover shows the **brand swatch groups on top** (set `TC.brand = TC.swatchGroups(SWATCHES)` once, or pass `groups` in the brands.md format), then a **"Custom color…" disclosure** (open automatically when the current colour isn't a brand swatch; remembered) with the SV surface (arrows, Shift ×10), hue, opacity, format select (Hex / RGB / HSL / HSB) and the EyeDropper where the browser has one. Hex input accepts typing; Enter commits, Escape reverts; opacity ↑/↓ steps. `lockable` adds a lock toggle next to the label; locks are view state: `TC.isLocked(store, key)`, `TC.setLocked(store, key, on)`, and `TC.applyUnlocked(store, values)` applies a preset without touching locked keys.

### `TC.colorPair(a, b)`
Two colour fields side by side (ink / ground).

### `TC.colorBoxHTML({id, label, opacity})` + `TC.bindColorBox(box, {label, groups, opacity, get, set({hex, a}, live), commit})`
The bare colour box for colours inside other controls (gradient stops, collection items, font colour).

## palette module

### `TC.paletteField({key, label, families})`
Family grid (radios, 5 per row) + vertical shade rail. `families`: brand swatch groups (each group is a family, its colours the rail) or `[{name, shades, steps}]`. Value `{family, shade, hex}`; `TC.paletteHex(value, families)`. Keyboard: arrows in the grid; ↑/↓ Home/End on the rail. Use for "pick a brand colour family, then a tint"; use `colorField` when any brand colour is fine.

## gradient module

### `TC.gradientField({key, label, groups})`
Type (linear / radial / angular / diamond) + angle, a stop track (click to add, drag to move, arrows nudge; double-click or Delete removes), and stop rows (position %, colour box, opacity, remove). Value `{type, angle, stops: [{color, opacity, position}]}`. `TC.gradientCSS(value)` → CSS background.

## curves module

### `TC.curvesField({key, label, variant = 'rgb' | 'single'})`
Tone curves with RGB / R / G / B tabs (dots variant segmented). Click to add a point, drag to move; double-click or Delete removes a point. Value `{active, points: {RGB, R, G, B}}` (start from `TC.defaultCurves()`). `TC.curvesTables(value, n)` → lookup tables; `TC.curveEval`.

## mixer module

### `TC.channelMixer({key, label})`
Output channel tabs (R / G / B) and three −200…200 % source sliders (the kit slider, so scrub and keys work). The selected tab is view state. Value: start from `TC.defaultMixer()`; `TC.mixerMatrix(value)` → `feColorMatrix` values.

## font module

### `TC.fontField({key, label, fonts = TC.fonts})`
Family trigger opens a searchable popover with categories (Sans, Serif, Display, Mono, Script, Yours), letter-spacing and line-height steps, and **"Upload font"** (FontFace from a local file; the file stays on the user's machine — offer this instead of embedding a licensed brand font, lessons #25). Below: weight select, size, case select, colour (with opacity). Value `{family, weight, size, case, letterSpacing, lineHeight, color, opacity}`; `TC.fontCSS(value)` → CSS text; `TC.applyCase(text, case)`. Google fonts load on demand (one css2 request). Uploaded fonts don't survive a reload (the family falls back).

## vector module

### `TC.vectorField({key, label, variant, shape, coord, xLabel, yLabel, def})`
XY pad with editable axis values and per-axis locks. Value `{x, y}` in −1…1. `variant`: `default` (square, screen coordinates) or a tinted compact pad: `whiteBalance`, `colorBalance`, `chromaOffset`, `toneBias` (cartesian). Drag (live), arrows (Shift ×10), double-click resets.

## anchor module

### `TC.anchorGrid({key, label})`
3×3 radiogroup; value `'top-left' … 'bottom-right'`, `'center'`. `TC.anchorOrigin(value)` → `"0% 0%"` for `transform-origin` / `object-position`.

## media module

### `TC.imagePicker({key, label, items: [{value, src, alt}], columns})`
Thumbnail radiogroup (2 items → 2 columns, 3/6 → 3, else 4). Prefer procedural samples (an SVG/data URL or canvas) over big base64 photos.

### `TC.fileDrop({key, label, kind = 'image' | 'file', multiple, accept, transforms = true, max = 2400, emptyTitle, emptyDesc})`
Upload / drop zone. Single image: preview + replace + remove, and 90° / Flip H / Flip V. Multiple images: grid with drag or arrow-key reordering. Files: a list. Item: `{id, name, type, size, src, w, h, transform}`. Make the key's `DEF` **`null`** (object URLs are transient: not persisted, not exported). Handled for you: the input is cleared so the **same file can be chosen again**, images are **downscaled to `max` px** on the long side, and object URLs are **revoked once neither the state nor the undo/redo history uses them**. Route canvas drops/pastes with `TC.fileDropTargets[key](files)`. Helpers: `TC.fileItem(file, {max})`, `TC.loadImage(src)`, `TC.imageTransformCSS(t)`, `TC.isLiveBlob(src)`.

## collection module

### `TC.collection({key, label, min = 1, max = 8, groups, makeItem, addLabel, removeLabel})`
A growable list of colours (array of hex) with − / + in the header (disabled at the limits). `makeItem(arr)` picks the new colour (default: repeat the last).

## layers module

### `TC.layersPanel({key, title = 'Layers', inline})`
List with select, rename (double-click / F2; Enter, Escape), show/hide, delete (button / Delete), reorder (drag, or Alt+↑/↓), add. Value `{items: [{id, name, visible, kind}]}`. **Selection is view state** (no undo step): `TC.layerSelection(store, key)`; listen for the bubbling `tc:select` event `{key, id}`. `inline: true` drops the floating shell — put it in `TC.panel({side:'left'})` or a section.

## xfer module

### `TC.settingsTransfer({appId, fileName, version = 1, exclude})`
Export / Import (file) and Copy / Paste JSON. Payload `{source:'brand-tool-settings', appId, version, exportedAt, values}`. Import checks source, app and version, then **sanitizes against DEF** (types, hex regex, slider ranges, select options); invalid values are dropped, transient keys never travel. Applied as one undo step. Export uses `TC.save` when the export module is present. Paste falls back to its own textarea when the clipboard is blocked (artifact frames block reads).

---

## Non-control modules

Documented in `shell.md`: **canvas** (`TC.createCanvas`, artboards, pan/zoom), **toolbar** (`TC.toolbar`, `TC.wireToolbar`), **export** (`TC.save`, `TC.svgToPng`, `TC.encodeGif`, `TC.recordVideo`, size presets) and **random** (`TC.rng`, `TC.randomPalette`, rules).

## Choosing a control

| Need | Use | Not |
|---|---|---|
| A number in a range | `slider` | `text` |
| Exact pair of numbers | `rangeInput` | two sliders |
| A band within a range | `slider` with `[a, b]` DEF | two sliders |
| 2–4 short options | `segmented` | `select` |
| 5–6 tiny options (ratios, sizes) | `segmented` `variant:'chips'` | `select` |
| 5+ options or long labels | `select` | `segmented` |
| On/off for the thing | `switchCtl` | `checkbox` |
| Options in a list | `checkbox` | switches |
| Any brand colour | `colorField` | `paletteField` |
| Brand family, then tint | `paletteField` | a select of names |
| Several colours, count varies | `collection` | N colour fields |
| Position / offset in 2D | `vectorField` | two sliders |
| Alignment / origin | `anchorGrid` | a select |
| One of a few looks | `actions` (presets) or `imagePicker` | `select` |
| The user's image | `fileDrop` | a URL field |
