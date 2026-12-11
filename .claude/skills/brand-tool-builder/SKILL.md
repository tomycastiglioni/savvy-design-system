---
name: brand-tool-builder
description: Build single-file browser "brand tools" — small creative apps with a Toolcraft-style editor (dotted pan/zoom canvas, floating 312px controls panel, bottom toolbar) that generate on-brand graphics such as halftones, riso/offset prints, type warps, sliced logos, ring/pattern generators, packaging labels, social key visuals or texture effects, with brand palettes, presets, randomize, undo and PNG/SVG/GIF/video export. Use this whenever the user asks for a "lab", "tool", "generator", "playground" or "editor" to make visuals for a brand (Savvy, Verus, Virgin or any client), wants to turn an effect or design idea into an interactive tool, mentions Toolcraft, or wants to extend or fix one of their existing labs (Savvy Ring Lab, Offset Lab, Halftone Symbols, Warp Lab, Cut Lab) — even if they don't say "brand tool".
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

### 1. Interview first (always, for every new tool)

Before writing any code for a new brand tool, interview the user. A tool built on a wrong guess about the brand, the output or the feel gets thrown away, and these answers are cheap to get. Skip only the questions the conversation has already answered, and say what you're assuming for those.

Ask in one or two short rounds, grouped, each question with a suggested default so the user can just say "yes". If a structured question tool is available (e.g. `AskUserQuestion` in Claude Code), use it with concrete options; otherwise a numbered list in one message. Cover:

1. **The idea and its source** — what the tool generates (halftone, pattern, type warp, label…) and from what: an uploaded image, typed text, a logo, pure generative.
2. **Brand** — which brand; guidelines or palette to follow; forbidden combinations; fonts (and whether a font file may be embedded or must be loaded by the user).
3. **Where the pieces are used** — social, web, print, packaging, motion; the formats and sizes (px or inches + DPI).
4. **Output** — PNG / SVG / GIF / video, transparent background or not, batch or single.
5. **Visual references** — screenshots, links, existing pieces the output should feel like (and ones it should *not*).
6. **UI accent color** — the panel's accent (default: lime `#CDF26B`, or the brand's primary); light, dark or system theme.
7. **Who uses it** — designers who want every knob, or non-designers who need a few macro controls and safe presets.
8. **Must-have and fixed controls** — what must be adjustable, what must stay locked to the brand (e.g. logo size, safe margins).
9. **Presets and randomize** — named starting points to ship with; what randomize may change and which brand rules it must respect.
10. **New tool or extend an existing lab** — and if extending, which one.

Then play the plan back in 3–5 lines (idea, brand, outputs, sections, accent) and build once they confirm. For a small change to an existing lab, a one-line check of what to change is enough — no full interview.

### 2. Design the panel before writing code

Sketch the sections as data. Good tools have 4–7 sections ordered by how the user works: **source** (image/text) → **the effect's main look** → **detail/texture** → **color** → **format & export**. Rules that keep these tools pleasant (details in `components.md`):

- Lead with one or two **macro** controls that move many parameters at once (Halftone's "Abstract ↔ Faithful" was the best-loved control). Make section resets aware of macro-driven keys.
- Sliders are full width; segmented controls only for ≤4 short options, else a select; hide controls that don't apply instead of disabling them.
- Section titles name the thing ("Ink", "Paper", "Export"), never "Settings". Toggle labels don't start with "Enable". Units only for real measurements.
- Colors come from the brand palette first (picker shows brand groups on top, custom color as escape hatch). Encode brand rules — allowed pairs, "max two secondary colors" — in presets and the randomizer, not just in copy.
- Always give: presets ("starting points"), randomize (respecting per-color locks), double-click-to-reset, undo/redo, and an export section with sizes.

### 3. Assemble

Copy the starter, then change DEF, SECTIONS, SWATCHES, the accent and the render function. Set the accent from the interview's "UI accent color" answer with `TC.setAccent(hex)` (the starter shows where); it derives the text-on-accent and focus-ring colours for both themes. The rest of the panel look (312px width, card sections, bar sliders, value chips) is fixed: never restyle it per tool. The controls panel is always on the right. Add a second panel on the left (`side:'left'`) only when the tool needs it: layers, several source images, or a list of pieces to pick from — the left says *what* you're editing, the right *how* it looks. Otherwise keep one panel.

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
