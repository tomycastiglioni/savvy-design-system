# Shell reference

The editor shell every tool shares: tokens, layout, the store, wiring, canvas/toolbar, export and persistence. Code lives in `assets/kit/<module>.css|js`; `scripts/assemble.py` inlines what a tool uses into one HTML file. Everything attaches to one `window.TC`.

## Contents

- [Build](#build)
- [Tokens](#tokens)
- [Accent](#accent)
- [Layout anatomy](#layout-anatomy)
- [Store API](#store-api)
- [Wire and hooks](#wire-and-hooks)
- [Canvas API](#canvas-api)
- [Toolbar and shortcuts](#toolbar-and-shortcuts)
- [Export API](#export-api)
- [Random](#random)
- [Status and announcements](#status-and-announcements)
- [Persistence and versioning](#persistence-and-versioning)
- [Theme](#theme)
- [Adding a custom control module](#adding-a-custom-control-module)

## Build

```bash
python3 scripts/assemble.py --list                      # modules, sizes, deps
python3 scripts/assemble.py --modules color,export,random --title "Dot Grid" \
  --app app.js [--css app.css] [--body body.html] -o tool.html
```

`core` and `panel` are always included; dependencies resolve automatically (`gradient`, `font`, `collection` → `color`; `curves`, `mixer` → `inputs`). Output order: doctype, title, Inter font link, a tiny theme boot script (applies a saved theme before first paint), kit CSS, app CSS, body, kit JS, app JS. Default body:

```html
<main class="tc-canvas" id="canvas" aria-label="Canvas"><div class="tc-world" id="world"></div></main>
<div id="panel-mount"></div>
<div id="toolbar-mount"></div>
<div id="tc-live" class="tc-sr" aria-live="polite"></div>
```

A claude.ai artifact that saves files must declare the downloads capability (`capabilities: {downloads: true}`) when it is published; without it `TC.save` falls back to clipboard/dialog.

## Tokens

Dark is the `:root` default; light overrides the base values (`:root[data-theme='light']`, and the same under `prefers-color-scheme: light` while no theme is chosen). Everything else is derived with `color-mix`, so never fork tokens per tool. The look is fixed (comfortable density, 10 px radius, sections as cards, stacked labels with value chips, bar sliders with a neutral fill, accent-filled selections): **the accent is the only thing a tool changes** (see [Accent](#accent)); don't restyle the rest per tool.

| Token | Dark | Use |
|---|---|---|
| `--background` | `#000` | canvas |
| `--foreground` | `oklch(.977 0 0)` | text, icons; base for derived tokens |
| `--popover` | `oklch(.205 0 0)` | panel/popover base |
| `--accent` | `#CDF26B` | selected segment / anchor / chip, switch on, checkbox, solid button, panel brand dot. Set with `TC.setAccent` |
| `--accent-fg` | `#111111` | text/icons on the accent (derived) |
| `--accent-line` | `#CDF26B` dark / `#7B9140` light | accent as a line on the panel: focus ring, selected swatch / image / pin (derived, ≥ 3:1) |
| `--ring` | `var(--accent-line)` | focus rings (2 px outline, 2 px offset) |
| `--link` | `#70B0FA` | selection tint, drop overlay |
| `--muted`, `--muted-fg` | `#262626`, `oklch(.708 0 0)` | quiet surfaces / values |
| `--primary`, `--primary-fg` | light/dark pair | legacy neutral pair (not used by panel controls) |
| `--destructive` | `hsl(0 84% 60%)` | errors, red channel |
| `--panel-bg` | popover 75% (light 92%) | panel, toolbar (with blur) |
| `--menu-bg` | popover 98% | menus, dialog |
| `--line`, `--line-hover`, `--line-focus` | fg 12 / 20 / 30% | field borders |
| `--line-div`, `--line-sel`, `--line-soft` | fg 8 / 10 / 5% | dividers |
| `--field`, `--btn`, `--btn-hover` | fg 5 / 10 / 15% | inputs, buttons |
| `--row-hover`, `--menu-hover` | fg 3 / 5% | hovers |
| `--label`, `--label-strong` | fg 60 / 54% | status, notes outside panels |
| `--surface`, `--surface-2` | fg 7 / 11% (light 5.5 / 9%) | fields, slider bar, segmented track, chips |
| `--card` | fg 4.5% (light 3.5%) | section cards |
| `--edge` | fg 8% (light 10%) | field / button / panel borders |
| `--text`, `--text-2` | fg 88 / 66% | labels; values and secondary text |
| `--bar-fill` | fg 15% | slider fill (neutral, never the accent) |
| `--shadow` | small drop shadow | selected segment / anchor |
| `--r`, `--r-sm`, `--r-lg` | `10px`, `8px`, `12px` | fields + buttons; bars + small keys; panel + cards |
| `--ctl`, `--bar` | `32px`, `36px` | control height; slider bar height |
| `--pad`, `--gap` | `16px`, `18px` | header padding; space between rows |
| `--dots` | fg 10% | canvas dot grid |
| `--track` | muted-fg 38% | native range rail (picker hue / opacity) |
| `--checker` | grey checkerboard | transparency |
| `--font`, `--mono` | Inter / system mono | |
| `--ease`, `--spring` | easing curves | |
| `--panel-width` | `312px` | right panel width |
| `--panel-w` | `var(--panel-width)` | space the right panel takes (0 on mobile) |
| `--panel-left-width` | `300px` | left panel width |
| `--panel-lw` | `0` / left width with `html.has-left-panel` | space the left panel takes |

## Accent

The panel's one configurable colour; it comes from the interview's **UI accent color** answer. Call it once at the top of the app (the starter does), before or after mounting:

```js
TC.setAccent('#CDF26B');   // default when never called: #CDF26B
```

`TC.setAccent(hex)` sets `--accent` on `<html>` and derives `--accent-fg` (`#111111` or `#FFFFFF`, whichever contrasts more on the accent) and `--accent-line` (the accent pushed toward white on dark / black on light until it reaches 3:1 against the panel; `#CDF26B` → `#CDF26B` dark, `#7B9140` light). It re-derives on every theme change. `TC.accent()` returns the current hex; `TC.accentFg(hex)` and `TC.accentLine(hex, 'dark'|'light')` are the pure helpers. Without JS, `:root { --accent: … }` sets the fill, but then `--accent-fg` / `--accent-line` keep the lime defaults, so prefer the function.

## Layout anatomy

- **Canvas** `.tc-canvas`: fixed, full viewport, dot grid (24 px × zoom, dots 1.5 px), `.tc-world` inside carries `translate(--ox, --oy) scale(--z)`.
- **Artboards** `.tc-artboard`: absolutely positioned in world px, laid out in a centred row (80 px gap), label above (scaled 1/zoom). Children `canvas|svg|img` fill it. `.checker` for transparent output.
- **Right panel** `.tc-panel`: fixed 10 px from top/right, `--panel-width` (312 px) wide, max height viewport − 20, 12 px radius, blur. Header 50 px (accent brand dot + title 14/600, icon buttons 28 px, hairline below). Body: 6 px padding, sections as 12 px-radius cards 6 px apart (header 44 px, title 13/600 sentence case; body padding 0/12/14, 18 px between rows). Labels 13/500 above their control; slider values in a boxed mono chip right of the label. Controls 32 px, 10 px radius. Footer: 6 px padding, 2-column export grid (a `full` solid button is 42 px), 16 px status line.
- **Left panel** `.tc-panel.left` (optional): same, on the left, `--panel-left-width`.
- **Toolbar** `.tc-toolbar`: bottom 10 px, centred in the space between the panels; 28 px buttons, 4 px padding, dividers between groups.
- **Mobile ≤ 760 px**: `--panel-w`/`--panel-lw` = 0; the page scrolls; canvas is `58svh` (min 300 px) on top with `touch-action: pan-y` (artboard `none`); panels stack below full width; toolbar sits at the canvas bottom; inputs use 16 px text.

## Store API

```js
const store = TC.createStore(DEF, { key: 'savvy-dot-grid', version: 1, transient: [], rules: {}, limit: 100, migrate });
```

`DEF` is computed once and never rewritten at boot (lessons #16). Keys whose DEF is `null` are transient (uploads): not persisted, not exported/imported, skipped by reset-all.

| Method | |
|---|---|
| `get(k)`, `all()`, `defaults(k)` | read |
| `set(k, v, {live, origin})` / `set({k: v, …}, o)` | `live:true` while dragging (no history); a non-live set is one undo step |
| `commit()` | closes a live gesture as one undo step |
| `replace(values, label)` | several keys, one undo step (presets, randomize, import) |
| `reset(keys?, {origin})` | back to DEF (default: all non-transient keys), one step |
| `undo()`, `redo()`, `canUndo()`, `canRedo()`, `history()` | history (snapshots, limit 100) |
| `subscribe(fn(key \| null, source, origin))` | sources: `live`, `set`, `commit`, `replace`/label, `reset`, `undo`, `redo`, `validate`; `key` is `null` for multi-key changes |
| `uiGet(k, fallback)`, `uiSet(k, v)` | **view state**: persisted, never in history, no emit (section open, locks, selection, tabs) |
| `rule(k, r)`, `rules()` | sanitizer rules: `{min, max, step}`, `{oneOf}`, `{fields: {…}}`, `{any: true}`, `{minLen, maxLen}` |
| `sanitize(obj)` | only known, valid, non-transient keys (hex regex + upper-case, clamped numbers, options) |
| `validate()` | re-sanitizes the live state after controls registered their rules (runs in `wire`) |
| `markTransient(k)`, `isTransient(k)` | |
| `save()`, `clearSaved()` | persistence (writes are debounced 200 ms and flushed on `pagehide`) |

`TC.bindHistoryKeys(store)` adds ⌘/Ctrl+Z, ⇧⌘Z and Ctrl+Y (native undo wins inside text fields).

**Rules of thumb**: every change goes through `set()`/`commit()` (lessons #11); render from `store.all()` in a subscriber; never call `fit()` from render or undo (#8); status never triggers render (#9).

## Wire and hooks

```js
TC.mount('#panel-mount', TC.panel({ title, body, footer }));
TC.wire(document.body, store, {
  onAction(value, group) {},            // buttons, actions, presets
  onChange(key, value, source) {}       // every store change (optional; subscribe works too)
});
```

`wire` binds each `[data-tc]` once (safe to call again after adding markup), runs module root wirers (hide empty section resets, scroll fades, label overflow), validates the store, and sets up tooltips (`[data-tip]`). Controls dispatch bubbling `tc:input` (live) / `tc:change` events from their element and `tc:action` from buttons; layers fire `tc:select`. Each wired element gets `el._tc = {get, set, reset, render, keys}`.

Other core helpers: `TC.esc`, `clamp`, `round`, `clone`, `snap`, `fmt(v, step, unit)`, `debounce`, `slug`, `nid`, `$`/`$$`, `isEditable`, `icon(name, size)` (names in `TC.P`), colour math (`normHex`, `hexToRgb`, `rgbToHex`, `rgbToHsv`, `hsvToRgb`, `rgbToHsl`, `hslToRgb`, `rgba`, `luminance`, `contrast`, `mixHex`), `swatchGroups(SWATCHES)`, `swatchHexes(groups, name)`, `storage.get/set/remove` (safe when localStorage throws), `popover.open/close`, `dialog({title, body, buttons, onButton})`, `drag(e, el, {move, end})`, `strings` (UI words; override for spelling).

## Canvas API

```js
const canvas = TC.createCanvas($('#canvas'), { world: $('#world'), onFiles(files, 'drop'|'paste') {}, min: 10, max: 800, fitPad: 48, gap: 80, autoFit: true, keys: true });
const el = canvas.artboard('main', { w: 1080, h: 1080, label: 'Post · 1080 × 1080' });   // create or update; returns the element
```

| | |
|---|---|
| `artboard(id, {w, h, label, x, y, className})` | first artboard and any **size change** schedule a fit; same size = no-op |
| `removeArtboard(id)`, `artboards()` | |
| `fit(pad)` | fits all artboards into the area left by `--panel-w`, `--panel-lw` and the toolbar |
| `reset()` (100 %), `zoomIn()`, `zoomOut()` (ladder 10…800 %), `setZoom(z, anchor)`, `center()` | |
| `zoom`, `offset`, `viewCentre()`, `toWorld(clientX, clientY)` | |
| `onChange(fn(zoom, offset))` | e.g. re-render sharper after zoom (debounce) |

Gestures: wheel/trackpad pans; ⌘/Ctrl+wheel and trackpad pinch zoom at the cursor (Safari gesture events too); two-finger touch pinch; Space+drag and middle-drag pan; files dropped on the canvas and images pasted (ignored while typing in a field) go to `onFiles`. On mobile, gestures that don't start on an artboard scroll the page. Add `data-no-pan` to on-canvas handles that need touch drags. **Window resize never refits.**

## Toolbar and shortcuts

```js
TC.wireToolbar(TC.mount('#toolbar-mount', TC.toolbar({ history: true, zoom: true, theme: true, fit: true })), { store, canvas });
```

Groups: undo, redo | zoom out, % (click = 100 %), zoom in | theme, fit. Undo/redo disable at the ends of history; ←/→ move between buttons.

| Keys | |
|---|---|
| ⌘/Ctrl+Z, ⇧⌘Z / Ctrl+Y | undo / redo |
| ⌘/Ctrl+0 | fit |
| ⌘/Ctrl+1 | 100 % |
| ⌘/Ctrl + / − | zoom in / out |
| Space + drag | pan |

## Export API

| | |
|---|---|
| `await TC.save({filename, data, type})` | `data`: string, Blob or ArrayBuffer. Tries `window.claude.use('downloads')` (pre-warmed at load, 10 s timeout); `declined` → "Cancelled" (never retried), `rate_limited`/`too_large` → message. Otherwise copies text/SVG/JSON or PNG to the clipboard, else opens a **dedicated fallback dialog** (image preview or textarea, Copy + Download). Returns `'downloads'|'clipboard'|'dialog'|'cancelled'|'failed'`. |
| `TC.fileName(base, ext)` | `base-YYYYMMDD-HHMM.ext` |
| `await TC.canvasToBlob(canvas, type, quality)` | |
| `await TC.svgToPng(svg, w, h, {background})` | rasterise an SVG string |
| `TC.svgIds(svg, prefix)` | prefix ids + references before combining SVGs (lessons #20) |
| `await TC.copyPNG(blobOrCanvas)`, `await TC.copyText(text)` | booleans |
| `TC.EXPORT_SIZES`, `TC.exportSize(value)`, `TC.EXPORT_SCALES` | presets for a size select / scale segmented |
| `TC.encodeGif(frames, {delay, loop, colors})` | frames: ImageData or canvases; one median-cut palette; returns a Blob |
| `await TC.recordVideo(canvas, {fps, seconds, drawFrame(t, i), bitrate})` | MediaRecorder, MP4 if supported else WebM; returns `{blob, ext, type}`; throws if unsupported |
| `TC.videoType()` | chosen MIME or `null` |

Pattern: render exports with the same draw function as the preview, at the chosen size; set `aria-busy="true"` on the button while it runs.

## Random

`TC.rng(seed)` → `{seed, next(), int(a, b), range(a, b), pick(arr), shuffle(arr), chance(p)}` (mulberry32). `TC.seed()`, `TC.pick(arr, rnd)`.

`TC.randomPalette({slots, groups = TC.brand, current, locks, rules, rnd, tries})` picks brand colours for slots (`'ink'` or `{key, from: ['Primary', 'Web']}`), keeps locked slots (`locks: (k) => TC.isLocked(store, k)`), retries until every rule passes (or returns the best try). Rules: `TC.maxFromGroup(groups, 'Secondary', 2)` (Savvy), `TC.minContrast('ink', 'ground', 2)`, `TC.distinct()`, or any `(palette) => bool`. Apply with `store.replace(p, 'shuffle')`.

## Status and announcements

- `TC.status(text, {error})`: the footer line. **Not announced**; use for render info.
- `TC.notify(text, {error, ms})`: footer line **and** the polite live region `#tc-live`; only for user-triggered results (saved, copied, imported, errors). Clears after 4 s.

## Persistence and versioning

The store saves `{v, state, ui}` to `localStorage['<key>-v<version>']` (debounced, flushed on `pagehide`). On load the state is sanitized against DEF (malformed JSON, wrong types, off-palette strings, out-of-range numbers are dropped or clamped). Theme is stored separately (`tc-theme`). Bump `version` when DEF changes shape; pass `migrate(oldState, oldVersion)` to carry values over, otherwise old saves are ignored. In sandboxed frames where storage throws, `TC.storage` falls back to memory.

## Theme

`TC.theme.mode()` (`'system'|'light'|'dark'`), `resolved()`, `set(mode)`, `toggle()`, `onChange(fn)`. Default is **system** (follows `prefers-color-scheme`, live) until the user toggles.

## Adding a custom control module

1. Create `assets/kit/<name>.css` and `<name>.js` (IIFE on `window.TC`), add the module to `MODULES` and `DEPS` in `scripts/assemble.py`.
2. Factory: register options and return markup with `data-tc`:

```js
TC.stepper = function (o) {   // {key, label, min, max}
  return `<div class="fld" data-tc="${TC.reg('stepper', o)}"><span class="lbl">${TC.esc(o.label)}</span>
    <div class="tc-stepper"><button type="button" class="ibtn sm" data-d="-1" aria-label="Less ${TC.esc(o.label)}">${TC.icon('minus')}</button>
    <output></output><button type="button" class="ibtn sm" data-d="1" aria-label="More ${TC.esc(o.label)}">${TC.icon('plus')}</button></div></div>`;
};
```

3. Wirer: read/write the store, return `{render}` (wire re-renders it when the key changes from elsewhere; the control's own live updates are skipped):

```js
TC.wirers.stepper = (el, o, store) => {
  store.rule(o.key, { min: o.min, max: o.max, step: 1 });          // used by sanitize/import
  const out = el.querySelector('output');
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-d]'); if (!b) return;
    store.set(o.key, TC.clamp(store.get(o.key) + +b.dataset.d, o.min, o.max), { origin: el });
  });
  const render = () => { out.textContent = store.get(o.key); };
  render();
  return { render };          // optional: keys (for section reset), noReset, noWatch
};
```

Use `store.set(k, v, {live: true, origin: el})` during drags and `store.commit()` on release; put view-only state in `store.uiGet/uiSet`; reuse `TC.drag`, `TC.scrub`, `TC.popover`, `TC.bindSlider`, `TC.bindColorBox`; give every interactive element a name, a 28 px hit area and keyboard support.
