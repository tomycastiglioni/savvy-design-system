---
name: brand-tool-builder
description: Build single-file browser "brand tools" — small creative apps with a Toolcraft-style editor (dotted pan/zoom canvas, floating 300px controls panel, bottom toolbar) that generate on-brand graphics such as halftones, riso/offset prints, type warps, sliced logos, ring/pattern generators, packaging labels, social key visuals or texture effects, with brand palettes, presets, randomize, undo and PNG/SVG/GIF/video export. Use this whenever the user asks for a "lab", "tool", "generator", "playground" or "editor" to make visuals for a brand (Savvy, Verus, Virgin or any client), wants to turn an effect or design idea into an interactive tool, mentions Toolcraft, or wants to extend or fix one of their existing labs (Savvy Ring Lab, Offset Lab, Halftone Symbols, Warp Lab, Cut Lab) — even if they don't say "brand tool".
---

# Brand tool builder

A brand tool is one self-contained HTML page that turns a visual idea into a machine: the user drags sliders and picks brand colors, the artboard updates live, and they export finished assets. The user has shipped five of these (see `references/lessons.md`); this skill packages what worked into a modular kit so each new tool starts from a solid, consistent shell and you spend your effort on the generative idea itself.

The look and controls are a vanilla port of [Toolcraft](https://toolcraft.sh/components) (MIT, Pixel Point). Toolcraft itself is a React/Vite starter; we use the port because artifacts need a single file with no build step.

## Files

- `assets/kit/<module>.css|.js` — the kit, one pair per module, all on `window.TC`.
- `scripts/assemble.py` — joins chosen modules + your app into one HTML file. `--list` shows modules and sizes.
- `assets/starter/app.js` — a complete small tool (state → panel → render → export). Copy it as the starting point.
- `assets/starter.html`, `assets/gallery.html` — built examples. The gallery shows every control; open it when choosing controls.
- `references/components.md` — every control factory: options, behaviour, when to use which. Read before designing the panel.
- `references/shell.md` — tokens, layout sizes, store/wire/canvas/toolbar/export APIs, adding a custom control.
- `references/brands.md` — palettes and brand rules for Savvy, Verus, Virgin; how to add a brand.
- `references/lessons.md` — what worked and the 26 bugs the old tools had. Skim it before extending an old tool or writing a custom control.

## Workflow

### 1. Pin down the tool (briefly)

You need: what it makes (the generative idea), for which brand, the output (PNG sizes, SVG, GIF/video, print inches), and the artboard format(s). Infer what you can from context and their past tools; ask only about things that would change the build (usually the brand and the output). Don't interrogate — a reasonable default plus "tell me if you want X instead" is better.

### 2. Design the panel before writing code

Sketch the sections as data. Good tools have 4–7 sections ordered by how the user works: **source** (image/text) → **the effect's main look** → **detail/texture** → **color** → **format & export**. Rules that keep these tools pleasant (details in `components.md`):

- Lead with one or two **macro** controls that move many parameters at once (Halftone's "Abstract ↔ Faithful" was the best-loved control). Make section resets aware of macro-driven keys.
- Sliders are full width; segmented controls only for ≤4 short options, else a select; hide controls that don't apply instead of disabling them.
- Section titles name the thing ("Ink", "Paper", "Export"), never "Settings". Toggle labels don't start with "Enable". Units only for real measurements.
- Colors come from the brand palette first (picker shows brand groups on top, custom color as escape hatch). Encode brand rules — allowed pairs, "max two secondary colors" — in presets and the randomizer, not just in copy.
- Always give: presets ("starting points"), randomize (respecting per-color locks), double-click-to-reset, undo/redo, and an export section with sizes.

### 3. Assemble

Copy the starter, then change DEF, SECTIONS, SWATCHES and the render function:

```bash
python3 scripts/assemble.py --list
python3 scripts/assemble.py --title "Verus Halftone" --modules color,export,random \
  --app my-tool/app.js -o my-tool/index.html
```

Only include modules the tool uses — the full kit is large, and each module you skip is less code to reason about. If no shell is available (e.g. claude.ai without code execution), concatenate the same files by hand in the order `assemble.py` uses: core, panel, then dependencies before dependents, then app.

Rendering guidance:
- Keep render pure: `render(S, size) → canvas|svg`. Preview small while dragging (≈640 px long edge), re-render sharp after ~180 ms idle, and render export at the chosen size. Heavy loops get a time budget or a worker.
- Seeded randomness (`TC.rng(seed)`) so the same settings always produce the same image; store the seed in state.
- Generate sample inputs procedurally (draw them on a canvas) rather than embedding base64 photos.
- SVG export when the output is vector (prefix ids, clip to artboard); PNG for raster; GIF/video when the parameter animates.
- Don't embed a client's licensed font file without asking — offer "Load font…" instead.

### 4. Verify, then publish

Open the page in Chromium with Playwright: no console errors; drag a slider, undo, change a color, export (with `window.claude` absent the fallback must appear, not crash); reload restores state; check a 390 px wide viewport. Look at a screenshot — the art is the product, so judge it as a designer would and iterate on the render until it's good.

Publish as an artifact (claude-artifacts `publish_files` with the built `index.html`, or create the artifact directly in claude.ai). Then declare the `downloads` capability (`declare_capabilities` with `{downloads: true}`) so `TC.save` can offer real file saves — without it the kit falls back to clipboard / a save dialog, which works but is clunkier. For a new page: publish, then declare. Then tell the user, briefly: what the tool does, the sections, and anything you chose on their behalf.

Core API you'll use most (full reference in `shell.md` / `components.md`): `TC.createStore(DEF,{key,version,rules})` (`set`, `commit`, `undo`, `redo`, `subscribe`, `uiGet/uiSet` for view state outside undo; keys defaulting to `null` are transient), `TC.panel/section` + control factories → `TC.wire(root, store, {onAction})`, `TC.createCanvas(el,{world,onFiles}).artboard(id,{w,h,label})`, `TC.toolbar()`/`TC.wireToolbar`, `TC.bindHistoryKeys(store)`, `TC.save({filename,data})`, `TC.svgToPng`, `TC.encodeGif`, `TC.recordVideo`, `TC.rng(seed)`, `TC.randomPalette({slots,locks,rules})`, `TC.notify` (announced) vs `TC.status` (silent). UI strings live in `TC.strings` (US English by default; override for UK spelling or Spanish).

## Extending an existing lab

Read the artifact first. The old labs predate the kit: their shell matches visually, but they carry the bugs in `lessons.md`. For a small change, edit in place and fix any lesson-table bug you touch. For a bigger change, offer to port it onto the kit (move its render function and state into `starter/app.js` shape) — it's usually less work than patching five copies of the old shell.
