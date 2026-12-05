#!/usr/bin/env python3
"""Assemble a single-file brand tool from the kit.

  python3 assemble.py --modules color,gradient,export --title "Name" --app app.js \
      [--css app.css] [--body body.html] -o out.html
  python3 assemble.py --list

Output: one self-contained HTML file: doctype, title, Inter font link, kit CSS
(core + panel + requested modules, in dependency order), optional app CSS, the
body (default: canvas/world, panel mount, toolbar mount, live region), kit JS,
then the app JS. Dependencies are added automatically. Standard library only.
"""
import argparse
import html
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.normpath(os.path.join(HERE, '..', 'assets', 'kit'))

# Load order. Every module is <name>.css + <name>.js in assets/kit/.
MODULES = [
    ('core', 'tokens, light/dark/system theme, reset, utils, icons, colour math, store (undo, persistence, sanitize), wire, tooltips, popover, dialog, status/notify'),
    ('panel', 'panel shell (h1, reset all, collapse), sections, field rows, value label, drag-to-scrub, status footer'),
    ('inputs', 'slider (all variants), range, text, textarea, select, segmented, switch, checkbox, buttons, actions'),
    ('canvas', 'dotted infinite canvas, artboards, pan/zoom/pinch, fit, file drop + paste, toolbar'),
    ('color', 'colour field + picker (brand swatches, Custom colour, SV, hue, opacity, Hex/RGB/HSL/HSB), locks'),
    ('palette', 'family grid + shade rail from brand swatch groups'),
    ('gradient', 'gradient editor: type, angle, stops'),
    ('curves', 'RGB/R/G/B tone curves'),
    ('mixer', 'RGB channel mixer'),
    ('font', 'font picker (Google fonts + upload), weight, size, tracking, leading, case'),
    ('vector', 'XY pad'),
    ('anchor', '3x3 anchor grid'),
    ('media', 'image picker + file drop (re-upload, URL revocation, 2400 px cap)'),
    ('collection', 'growable list of colours'),
    ('layers', 'layers list: select (view state), rename, hide, reorder, add, delete'),
    ('xfer', 'settings export/import/copy/paste, validated against DEF'),
    ('export', 'TC.save via claude downloads + clipboard/dialog fallbacks, PNG/SVG helpers, size presets, GIF encoder, video recorder'),
    ('random', 'seeded rng, pick, brand-safe palette randomizer with locks and rules'),
]
ORDER = [m for m, _ in MODULES]
DEPS = {
    'panel': ['core'],
    'inputs': ['panel'],
    'canvas': ['core'],
    'color': ['panel'],
    'palette': ['panel'],
    'gradient': ['color'],
    'curves': ['inputs'],
    'mixer': ['inputs'],
    'font': ['color'],
    'vector': ['panel'],
    'anchor': ['panel'],
    'media': ['panel'],
    'collection': ['color'],
    'layers': ['panel'],
    'xfer': ['panel'],
    'export': ['core'],
    'random': ['core'],
}

THEME_BOOT = """<script>
/* apply the saved theme before first paint (default: follow the OS) */
try { var t = JSON.parse(localStorage.getItem('tc-theme')); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) {}
</script>"""

DEFAULT_BODY = """<main class="tc-canvas" id="canvas" aria-label="Canvas"><div class="tc-world" id="world"></div></main>
<div id="panel-mount"></div>
<div id="toolbar-mount"></div>
<div id="tc-live" class="tc-sr" aria-live="polite"></div>"""


def resolve(names):
    for n in names:
        if n not in ORDER:
            sys.exit(f'assemble.py: unknown module "{n}". Use --list to see modules.')
    want = set(['core', 'panel']) | set(names)
    changed = True
    while changed:
        changed = False
        for n in list(want):
            for d in DEPS.get(n, []):
                if d not in want:
                    want.add(d)
                    changed = True
    return [m for m in ORDER if m in want]


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def kit_file(name, ext):
    p = os.path.join(KIT, f'{name}.{ext}')
    return read(p) if os.path.exists(p) else ''


def safe_script(js):
    # a literal "</script" inside JS would end the tag early
    return js.replace('</script', '<\\/script')


def main():
    ap = argparse.ArgumentParser(description='Assemble a single-file brand tool from the kit.')
    ap.add_argument('--modules', default='', help='comma-separated kit modules (deps added automatically)')
    ap.add_argument('--title', default='Brand tool')
    ap.add_argument('--app', help='app JavaScript file (runs after the kit)')
    ap.add_argument('--css', help='app CSS file (after the kit CSS)')
    ap.add_argument('--body', help='HTML body file (default: canvas, panel mount, toolbar mount, live region)')
    ap.add_argument('-o', '--out', help='output HTML file')
    ap.add_argument('--list', action='store_true', help='list modules with descriptions and sizes')
    a = ap.parse_args()

    if a.list:
        for name, desc in MODULES:
            size = sum(os.path.getsize(os.path.join(KIT, f'{name}.{e}')) for e in ('css', 'js') if os.path.exists(os.path.join(KIT, f'{name}.{e}')))
            deps = ','.join(DEPS.get(name, [])) or '-'
            print(f'{name:<11} {size / 1024:6.1f} KB  deps: {deps:<7} {desc}')
        return
    if not a.app or not a.out:
        ap.error('--app and -o are required (or use --list)')

    mods = resolve([m.strip() for m in a.modules.split(',') if m.strip()])
    css = '\n'.join(f'/* ---- kit: {m} ---- */\n' + kit_file(m, 'css') for m in mods if kit_file(m, 'css').strip())
    js = '\n'.join(f'/* ---- kit: {m} ---- */\n' + kit_file(m, 'js') for m in mods if kit_file(m, 'js').strip())
    app_css = read(a.css) if a.css else ''
    body = read(a.body) if a.body else DEFAULT_BODY
    app_js = read(a.app)

    out = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(a.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap">
{THEME_BOOT}
<style>
{css}
{('/* ---- app ---- */' + chr(10) + app_css) if app_css else ''}
</style>
</head>
<body>
{body}
<script>
{safe_script(js)}
</script>
<script>
{safe_script(app_js)}
</script>
</body>
</html>
"""
    with open(a.out, 'w', encoding='utf-8') as f:
        f.write(out)
    print(f'{a.out}: {len(out.encode("utf-8")) / 1024:.1f} KB · modules: {", ".join(mods)}')


if __name__ == '__main__':
    main()
