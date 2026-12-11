/* ==========================================================================
   brand-tool kit · core.js
   Utilities, icons, colour math, storage, theme, THE store (undo/redo,
   persistence, sanitize), TC.wire dispatcher, popover manager, tooltips,
   dialog and the status / live-region helpers.

   Portions derived from Toolcraft (https://toolcraft.sh), MIT License:
   Copyright (c) 2026 Pixel Point
   Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software and associated documentation files (the "Software"), to deal
   in the Software without restriction, including without limitation the rights
   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   copies of the Software, and to permit persons to whom the Software is
   furnished to do so, subject to the following conditions:
   The above copyright notice and this permission notice shall be included in all
   copies or substantial portions of the Software.
   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
   SOFTWARE.
   ========================================================================== */
(function (TC) {
  'use strict';
  TC.version = '1.0.0';

  /* ------------------------------------------------------------- utilities */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const round = (v, d = 0) => { const m = 10 ** d; return Math.round(v * m) / m; };
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let uidN = 0;
  const nid = (p) => `${p || 'tc'}-${++uidN}`;
  const $ = (root, sel) => (sel === undefined ? document.querySelector(root) : root.querySelector(sel));
  const $$ = (root, sel) => Array.from(sel === undefined ? document.querySelectorAll(root) : root.querySelectorAll(sel));
  const isPlain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const isEditable = (t) => t instanceof Element && !!t.closest('input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]),textarea,select,[contenteditable]:not([contenteditable=false])');
  const prefersReduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const decimals = (step) => (String(step).split('.')[1] || '').length;
  const snap = (v, min, max, step) => clamp(Number((min + Math.round((v - min) / step) * step).toFixed(6)), min, max);
  const COMPACT_UNITS = new Set(['%', '°', 'px', 'pt', 'em', 'rem', 'in', 'mm', 'cm', 's', 'ms']);
  const unitSep = (u) => (!u || COMPACT_UNITS.has(u) || /^[^\p{L}\p{N}]+$/u.test(u) ? '' : ' ');
  /** fmt(12.5, 0.1, 'px') -> "12.5px"; word units get a space: "5 cols" */
  const fmt = (v, step = 1, unit = '') => { const n = String(Number(Number(v).toFixed(decimals(step)))); return unit ? n + unitSep(unit) + unit : n; };
  const numbersIn = (s) => Array.from(String(s).matchAll(/[-−]?\d*[.,]?\d+/g), (m) => Number(m[0].replace('−', '-').replace(',', '.'))).filter(Number.isFinite);
  const debounce = (fn, ms) => { let t; const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; d.flush = (...a) => { clearTimeout(t); fn(...a); }; d.cancel = () => clearTimeout(t); return d; };
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  Object.assign(TC, { esc, clamp, round, clone, same, nid, $, $$, isPlain, isEditable, prefersReduced, decimals, snap, fmt, numbersIn, debounce, slug });

  /* ------------------------------------------------------------- strings (one spelling per tool: override here) */
  TC.strings = Object.assign({
    color: 'color', customColor: 'Custom color…', resetAll: 'Reset all', collapse: 'Collapse', expand: 'Expand',
    saved: 'Saved', copied: 'Copied to clipboard', cancelled: 'Save cancelled'
  }, TC.strings || {});

  /* ------------------------------------------------------------- icons (Lucide-style 24px strokes) */
  const P = {
    plus: 'M5 12h14M12 5v14', minus: 'M5 12h14', x: 'M18 6 6 18M6 6l12 12',
    chevronDown: 'm6 9 6 6 6-6', chevronUp: 'm18 15-6-6-6 6', chevronLeft: 'm15 18-6-6 6-6', chevronRight: 'm9 18 6-6-6-6',
    check: 'M20 6 9 17l-5-5', search: 'M21 21l-4.3-4.3M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z',
    reset: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5',
    undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'm15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
    zoomIn: 'M21 21l-4.35-4.35M11 8v6M8 11h6M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', zoomOut: 'M21 21l-4.35-4.35M8 11h6M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41',
    moon: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z',
    target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    fit: 'M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3',
    eye: 'M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    eyeOff: 'M10.73 5.08a10.74 10.74 0 0 1 11.2 6.57 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-1.44 2.49M14.08 14.16a3 3 0 0 1-4.24-4.24M17.48 17.5a10.75 10.75 0 0 1-15.42-5.15 1 1 0 0 1 0-.7 10.75 10.75 0 0 1 4.45-5.14M2 2l20 20',
    trash: 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6',
    stack: 'M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5', folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
    lock: 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 11V7a5 5 0 0 1 10 0v4',
    unlock: 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 11V7a5 5 0 0 1 9.9-1',
    grip: 'M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01',
    cloud: 'M12 13v8M8 17l4-4 4 4M4.39 15.27A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.44 8.28',
    file: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4',
    rotate: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5',
    flipH: 'M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3M12 20v2M12 14v2M12 8v2M12 2v2',
    flipV: 'M21 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v3M21 16v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3M4 12H2M10 12H8M16 12h-2M22 12h-2',
    download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3', upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
    copy: 'M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2ZM4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2',
    paste: 'M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1ZM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
    pipette: 'm2 22 1-1h3l9-9M3 21v-3l9-9M15 6l3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z',
    shuffle: 'm18 14 4 4-4 4M18 2l4 4-4 4M2 18h2a4 4 0 0 0 3.3-1.7l5.4-8.6A4 4 0 0 1 16 6h6M2 6h2a4 4 0 0 1 3.6 2.2M22 18h-6a4 4 0 0 1-3.3-1.8l-.4-.4',
    wand: 'M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5',
    swap: 'M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4',
    image: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM9 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM21 15l-3.09-3.09a2 2 0 0 0-2.82 0L6 21',
    film: 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4',
    play: 'M6 3l14 9-14 9V3Z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
    help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01',
    tracking: 'M3 4v16M21 4v16M7.5 16 12 6l4.5 10M9 12.8h6', leading: 'M3 3h18M3 21h18M7.5 17 12 7l4.5 10M9 13.8h6', type: 'M4 7V4h16v3M9 20h6M12 4v16'
  };
  TC.P = P;
  TC.icon = (name, size = 14, extra = '') => `<svg ${extra} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${P[name] || ''}"/></svg>`;

  /* ------------------------------------------------------------- colour math */
  TC.HEX = /^#[0-9A-F]{6}$/i;
  function normHex(input) {
    let s = String(input == null ? '' : input).trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(s)) s = s.split('').map((c) => c + c).join('');
    return /^[0-9a-f]{6}$/i.test(s) ? '#' + s.toUpperCase() : null;
  }
  const hexToRgb = (h) => { const n = parseInt((normHex(h) || '#000000').slice(1), 16); return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }; };
  const rgbToHex = ({ r, g, b }) => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
  function rgbToHsv({ r, g, b }) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx };
  }
  function hsvToRgb({ h, s, v }) { const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return { r: f(5) * 255, g: f(3) * 255, b: f(1) * 255 }; }
  function rgbToHsl({ r, g, b }) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    return { h, s, l };
  }
  function hslToRgb({ h, s, l }) { const a = s * Math.min(l, 1 - l); const f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 }; }
  const rgba = (hex, op = 100) => { const { r, g, b } = hexToRgb(hex); return op >= 100 ? normHex(hex) : `rgb(${r} ${g} ${b} / ${round(op / 100, 3)})`; };
  /** WCAG relative luminance + contrast ratio */
  const lum = (hex) => { const c = hexToRgb(hex); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const mix = (a, b, t) => { const p = hexToRgb(a), q = hexToRgb(b); return rgbToHex({ r: p.r + (q.r - p.r) * t, g: p.g + (q.g - p.g) * t, b: p.b + (q.b - p.b) * t }); };
  Object.assign(TC, { normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, luminance: lum, contrast, mixHex: mix });

  /** Brand swatches: accept brands.md shape {name, c:[[name,hex]]} or {name, colors:[hex|{name,hex}]} */
  TC.swatchGroups = (groups) => (groups || []).map((g) => ({
    name: g.name || '',
    colors: (g.colors || g.c || []).map((c) => (Array.isArray(c) ? { name: c[0], hex: normHex(c[1]) } : typeof c === 'string' ? { name: normHex(c), hex: normHex(c) } : { name: c.name || normHex(c.hex), hex: normHex(c.hex) })).filter((c) => c.hex)
  })).filter((g) => g.colors.length);
  /** All hexes of a group (or of every group when name is omitted) */
  /** TC.brand: the tool's swatch groups (set once: TC.brand = TC.swatchGroups(SWATCHES)); default for colour pickers + randomPalette */
  TC.brand = TC.brand || null;
  TC.swatchHexes = (groups, name) => TC.swatchGroups(groups).filter((g) => !name || g.name === name).flatMap((g) => g.colors.map((c) => c.hex));
  TC.swatchName = (groups, hex) => { const h = normHex(hex); for (const g of TC.swatchGroups(groups)) for (const c of g.colors) if (c.hex === h) return c.name; return h; };

  /* ------------------------------------------------------------- storage (artifact frames may throw) */
  const mem = {};
  TC.storage = {
    get(k) { let raw; try { raw = window.localStorage.getItem(k); } catch (e) { raw = mem[k]; } if (raw == null) return null; try { return JSON.parse(raw); } catch (e) { return null; } },
    set(k, v) { const raw = JSON.stringify(v); try { window.localStorage.setItem(k, raw); } catch (e) { mem[k] = raw; } },
    remove(k) { try { window.localStorage.removeItem(k); } catch (e) { /* noop */ } delete mem[k]; }
  };

  /* ------------------------------------------------------------- theme: 'system' until the user toggles */
  const THEME_KEY = 'tc-theme';
  const themeSubs = new Set();
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
  TC.theme = {
    mode() { const m = document.documentElement.dataset.theme; return m === 'light' || m === 'dark' ? m : 'system'; },
    resolved() { const m = this.mode(); return m !== 'system' ? m : mq && mq.matches ? 'light' : 'dark'; },
    set(mode) {
      const root = document.documentElement;
      if (mode === 'light' || mode === 'dark') { root.dataset.theme = mode; TC.storage.set(THEME_KEY, mode); }
      else { delete root.dataset.theme; TC.storage.remove(THEME_KEY); }
      themeSubs.forEach((f) => f(this.resolved()));
    },
    toggle() { this.set(this.resolved() === 'dark' ? 'light' : 'dark'); },
    onChange(fn) { themeSubs.add(fn); return () => themeSubs.delete(fn); }
  };
  TC.toggleTheme = () => TC.theme.toggle();
  (function bootTheme() { const saved = TC.storage.get(THEME_KEY); if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved; })();
  if (mq) { const f = () => { if (TC.theme.mode() === 'system') themeSubs.forEach((fn) => fn(TC.theme.resolved())); }; mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener(f); }

  /* ------------------------------------------------------------- accent: the ONE configurable colour of the look
     TC.setAccent(hex) sets --accent and derives --accent-fg (near-black or white, whichever contrasts
     more on the accent) and --accent-line (the accent pushed toward white on dark / black on light until
     it reaches 3:1 on the panel), re-derived when the theme changes. Default (CSS): #CDF26B. */
  TC.ACCENT = '#CDF26B';
  const ACCENT_SURFACE = { dark: '#1A1A1A', light: '#FFFFFF' };
  let accentHex = null;
  TC.accentFg = (hex) => (contrast(hex, '#111111') >= contrast(hex, '#FFFFFF') ? '#111111' : '#FFFFFF');
  TC.accentLine = function (hex, scheme = TC.theme.resolved(), min = 3) {
    const bg = ACCENT_SURFACE[scheme] || ACCENT_SURFACE.dark, toward = scheme === 'light' ? '#000000' : '#FFFFFF';
    const base = normHex(hex) || TC.ACCENT;
    let c = base;
    for (let t = 0.08; contrast(c, bg) < min && t <= 1; t += 0.08) c = mix(base, toward, t);
    return c;
  };
  TC.setAccent = function (hex) {
    hex = normHex(hex) || TC.ACCENT;
    accentHex = hex;
    const s = document.documentElement.style;
    s.setProperty('--accent', hex);
    s.setProperty('--accent-fg', TC.accentFg(hex));
    s.setProperty('--accent-line', TC.accentLine(hex));
    return hex;
  };
  TC.accent = () => accentHex || TC.ACCENT;
  TC.theme.onChange(() => { if (accentHex) TC.setAccent(accentHex); });

  /* ------------------------------------------------------------- sanitize against DEF types */
  const INVALID = Symbol('invalid');
  function tplOf(arr) { const objs = arr.filter(isPlain); return objs.length ? Object.assign({}, ...objs) : arr.length ? arr[0] : null; }
  /** sanitizeValue(v, def, rule, fill) -> clean value or INVALID.
      rule: {min,max,step} for numbers / numeric tuples, {oneOf:[...]} for strings, {any:true} to accept JSON as is. */
  function sanitizeValue(v, d, rule, fill = true) {
    if (v === undefined) return INVALID;
    if (rule && rule.any) { try { return clone(v); } catch (e) { return INVALID; } }
    if (d === null || d === undefined) return INVALID;
    if (typeof d === 'number') {
      if (typeof v !== 'number' || !Number.isFinite(v)) return INVALID;
      let n = v;
      if (rule && Number.isFinite(rule.min) && Number.isFinite(rule.max)) n = clamp(n, rule.min, rule.max);
      if (rule && rule.step && Number.isFinite(rule.min)) n = snap(n, rule.min, Number.isFinite(rule.max) ? rule.max : Infinity, rule.step);
      return n;
    }
    if (typeof d === 'boolean') return typeof v === 'boolean' ? v : INVALID;
    if (typeof d === 'string') {
      if (typeof v !== 'string' || v.length > 20000) return INVALID;
      if (TC.HEX.test(d)) return normHex(v) || INVALID;           // colours: hex regex, upper-case
      if (rule && rule.oneOf && !rule.oneOf.map(String).includes(v)) return INVALID;
      return v;
    }
    if (Array.isArray(d)) {
      if (!Array.isArray(v) || v.length > 5000) return INVALID;
      if (d.length && d.every((x) => typeof x === 'number') && d.length <= 4) {     // numeric tuple (range slider)
        if (v.length !== d.length) return INVALID;
        const out = v.map((x) => sanitizeValue(x, 0, rule));
        if (out.includes(INVALID)) return INVALID;
        return rule && rule.sorted !== false && out.length === 2 ? out.sort((a, b) => a - b) : out;
      }
      const tpl = tplOf(d);
      const out = [];
      for (const item of v) {
        let s;
        if (tpl === null) s = ['string', 'number', 'boolean'].includes(typeof item) ? item : INVALID;
        else s = sanitizeValue(item, tpl, null, false);
        if (s !== INVALID) out.push(s);
      }
      if (rule && Number.isFinite(rule.minLen) && out.length < rule.minLen) return INVALID;
      return rule && Number.isFinite(rule.maxLen) ? out.slice(0, rule.maxLen) : out;
    }
    if (isPlain(d)) {
      if (!isPlain(v)) return INVALID;
      if (!Object.keys(d).length) return clone(v);
      const out = {};
      for (const k of Object.keys(d)) {
        const s = sanitizeValue(v[k], d[k], rule && rule.fields ? rule.fields[k] : null, fill);
        if (s !== INVALID) out[k] = s;
        else if (fill) out[k] = clone(d[k]);
      }
      return out;
    }
    return INVALID;
  }
  /** sanitize(obj, DEF, rules, skip) -> object with only the keys that passed */
  TC.sanitize = function (obj, DEF, rules = {}, skip) {
    const out = {};
    if (!isPlain(obj)) return out;
    for (const k of Object.keys(DEF)) {
      if (skip && skip.has(k)) continue;
      const s = sanitizeValue(obj[k], DEF[k], rules[k]);
      if (s !== INVALID) out[k] = s;
    }
    return out;
  };
  TC.sanitizeValue = (v, d, rule) => { const s = sanitizeValue(v, d, rule); return s === INVALID ? undefined : s; };

  /* ------------------------------------------------------------- THE store */
  /** createStore(DEF, {key, version, persist, transient, rules, limit, migrate})
      - state: get/all; live set vs commit (one undo step per gesture); undo/redo
      - persisted to localStorage under `${key}-v${version}` (state + ui view-state)
      - restored data is sanitized against DEF types; keys whose DEF is null are transient */
  TC.createStore = function (DEF, opts = {}) {
    const key = opts.key || 'brand-tool', version = opts.version || 1;
    const skey = `${key}-v${version}`;
    const def = clone(DEF);
    const rules = Object.assign({}, opts.rules);
    const transient = new Set(opts.transient || []);
    Object.keys(def).forEach((k) => { if (def[k] === null) transient.add(k); });
    const limit = opts.limit || 100;
    const undoStack = [], redoStack = [], subs = new Set();
    let values = clone(def), ui = {}, pending = null, pendingKeys = new Set(), pendingOrigin = null;
    const persist = opts.persist !== false;

    if (persist) {
      let saved = TC.storage.get(skey);
      if (!saved && opts.migrate) { for (let v = version - 1; v >= 1 && !saved; v--) { const old = TC.storage.get(`${key}-v${v}`); if (old) { try { saved = { state: opts.migrate(old.state, v), ui: old.ui }; } catch (e) { saved = null; } } } }
      if (isPlain(saved)) {
        try { Object.assign(values, TC.sanitize(saved.state, def, rules, transient)); } catch (e) { /* ignore corrupt state */ }
        if (isPlain(saved.ui)) ui = saved.ui;
      }
    }
    const write = () => {
      if (!persist) return;
      const state = {};
      Object.keys(values).forEach((k) => { if (!transient.has(k)) state[k] = values[k]; });
      try { TC.storage.set(skey, { v: version, state, ui }); } catch (e) { /* quota */ }
    };
    const save = debounce(write, 200);
    window.addEventListener('pagehide', () => save.flush());

    const emit = (k, source, origin) => subs.forEach((fn) => { try { fn(k, source, origin); } catch (e) { setTimeout(() => { throw e; }); } });
    function push(before) {
      if (same(before, values)) return false;
      undoStack.push(before); if (undoStack.length > limit) undoStack.shift();
      redoStack.length = 0; return true;
    }
    const api = {
      key, version,
      get: (k) => values[k],
      all: () => values,
      defaults: (k) => clone(k === undefined ? def : def[k]),
      /** set('k', v, {live, origin}) or set({k: v, ...}, {live, origin}) */
      set(k, v, o) {
        let patch;
        if (isPlain(k)) { patch = k; o = v || {}; } else { patch = { [k]: v }; o = o || {}; }
        const keys = Object.keys(patch);
        const one = keys.length === 1 ? keys[0] : null;
        if (o.live) {
          if (!pending) pending = clone(values);
          keys.forEach((x) => pendingKeys.add(x));
          pendingOrigin = o.origin || pendingOrigin;
          values = Object.assign({}, values, patch);
          emit(one, 'live', o.origin);
          return;
        }
        const before = pending || clone(values);
        pending = null; pendingKeys = new Set(); pendingOrigin = null;
        values = Object.assign({}, values, patch);
        if (push(before)) save();
        emit(one, o.source || 'set', o.origin);
      },
      /** end a live gesture: one undo step */
      commit() {
        if (!pending) return;
        const b = pending, ks = [...pendingKeys], origin = pendingOrigin;
        pending = null; pendingKeys = new Set(); pendingOrigin = null;
        if (push(b)) save();
        emit(ks.length === 1 ? ks[0] : null, 'commit', origin);
      },
      replace(next, label) { api.commit(); api.set(Object.assign({}, next), { source: label || 'replace' }); },
      /** reset(keys?) -> DEF values for those keys (default: all non-transient keys), one undo step */
      reset(keys, o = {}) {
        const ks = (keys || Object.keys(def).filter((k) => !transient.has(k))).filter((k) => k in def);
        if (!ks.length) return;
        api.commit();
        const patch = {}; ks.forEach((k) => { patch[k] = clone(def[k]); });
        api.set(patch, { source: 'reset', origin: o.origin });
      },
      undo() { api.commit(); if (!undoStack.length) return false; redoStack.push(clone(values)); values = undoStack.pop(); save(); emit(null, 'undo'); return true; },
      redo() { if (!redoStack.length) return false; undoStack.push(clone(values)); values = redoStack.pop(); save(); emit(null, 'redo'); return true; },
      canUndo: () => undoStack.length > 0 || !!pending,
      canRedo: () => redoStack.length > 0,
      history: () => ({ undo: undoStack, redo: redoStack }),
      subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
      /** view state (section open, locks, selection): persisted, never in undo history, no emit */
      uiGet: (k, fallback) => (k in ui ? ui[k] : fallback),
      uiSet(k, v) { ui = Object.assign({}, ui, { [k]: v }); save(); },
      /** validation rules, usually registered by controls at wire time */
      rule(k, r) { rules[k] = Object.assign({}, rules[k], r); },
      rules: () => rules,
      markTransient(k) { transient.add(k); },
      isTransient: (k) => transient.has(k),
      /** sanitize(obj) -> only the known, valid, non-transient keys */
      sanitize: (obj) => TC.sanitize(obj, def, rules, transient),
      /** re-check current values against rules (after controls registered them); no undo step */
      validate() {
        const clean = TC.sanitize(values, def, rules);
        let changed = false;
        Object.keys(def).forEach((k) => { if (transient.has(k)) return; const nv = k in clean ? clean[k] : clone(def[k]); if (!same(nv, values[k])) { values[k] = nv; changed = true; } });
        if (changed) { values = Object.assign({}, values); save(); emit(null, 'validate'); }
        return changed;
      },
      save: () => save.flush(),
      clearSaved: () => TC.storage.remove(skey)
    };
    return api;
  };

  /** ⌘/Ctrl+Z undo, ⇧⌘Z / Ctrl+Y redo. Native undo wins inside text fields. */
  TC.bindHistoryKeys = function (store, target = document) {
    const onKey = (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || isEditable(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); store.undo(); }
      else if ((k === 'z' && e.shiftKey) || (k === 'y' && e.ctrlKey && !e.metaKey)) { e.preventDefault(); store.redo(); }
    };
    target.addEventListener('keydown', onKey);
    return () => target.removeEventListener('keydown', onKey);
  };

  /* ------------------------------------------------------------- registry + wire */
  const REG = new Map();
  TC.REG = REG;
  TC.wirers = TC.wirers || {};          // type -> (el, opts, store, hooks) => {render, keys}
  TC.rootWirers = TC.rootWirers || [];   // (root, store, hooks) => void, run after controls
  /** reg(type, opts) -> id for data-tc. Options stay in JS (no JSON in attributes). */
  TC.reg = (type, o) => { const id = nid('tc'); REG.set(id, Object.assign({ type }, o)); return id; };
  /** watch(store, el, key|keys, render): re-render when one of the keys changes from elsewhere */
  TC.watch = function (store, el, keys, render) {
    const ks = [].concat(keys || []);
    return store.subscribe((k, src, origin) => { if ((k === null || ks.includes(k)) && !(origin === el && src === 'live')) render(); });
  };
  /** mount(target, html) -> first inserted element (target: element or selector; replaces target's content) */
  TC.mount = function (target, html) {
    const t = typeof target === 'string' ? document.querySelector(target) : target;
    t.innerHTML = html;
    return t.firstElementChild;
  };
  /** wire(root, store, hooks): binds every [data-tc] under root once, then module root wirers.
      hooks: {onAction(value, group), onChange(key, value, source)} */
  TC.wire = function (root, store, hooks = {}) {
    root = root || document.body;
    const els = root.matches && root.matches('[data-tc]') ? [root, ...$$(root, '[data-tc]')] : $$(root, '[data-tc]');
    els.forEach((el) => {
      if (el._tc) return;
      const o = REG.get(el.dataset.tc);
      if (!o || !TC.wirers[o.type]) return;
      const api = TC.wirers[o.type](el, o, store, hooks) || {};
      api.keys = api.keys || (o.key ? [o.key] : []);
      if (o.key) {
        api.get = api.get || (() => store.get(o.key));
        api.set = api.set || ((v) => store.set(o.key, v, { origin: el }));
        api.reset = api.reset || (() => store.reset(api.keys, { origin: el }));
        if (api.render && !api.noWatch) TC.watch(store, el, api.keys, api.render);
      }
      el._tc = api;
    });
    TC.rootWirers.forEach((fn) => fn(root, store, hooks));
    store._hooks = store._hooks || [];
    if (!store._hooks.includes(hooks)) {
      store._hooks.push(hooks);
      store.subscribe((k, src, origin) => {
        if (origin instanceof Element) {
          origin.dispatchEvent(new CustomEvent(src === 'live' ? 'tc:input' : 'tc:change', { bubbles: true, detail: { key: k, value: k == null ? undefined : store.get(k), source: src } }));
        }
        if (hooks.onChange) hooks.onChange(k, k == null ? undefined : store.get(k), src);
      });
    }
    store.validate();
    wireTooltips();
    return store;
  };
  /* helpers for module wirers that subscribe themselves (ported controls) */
  /** watchOther(store, el, key, render): re-render when key changes from anything but el */
  TC.watchOther = (store, el, key, render) => store.subscribe((k, src, origin) => { if ((k === null || k === key) && origin !== el) render(); });
  /** portWirers.type = fn — like TC.wirers, for wirers that call watchOther themselves */
  TC.portWirers = new Proxy(TC.wirers, { set(t, k, fn) { t[k] = (...a) => Object.assign({}, fn(...a) || {}, { noWatch: true }); return true; } });
  TC.labelHTML = (id, label, show = true) => (show && label ? `<label class="lbl" for="${id}">${esc(label)}</label>` : '');
  /** paintRange(input[type=range].tc-range): fill from min (or from 0 when the range spans 0) */
  TC.paintRange = function (r) {
    const min = +r.min, max = +r.max, v = +r.value, pct = (x) => ((x - min) / (max - min)) * 100 + '%';
    if (min < 0 && max > 0) { const o = pct(0), p = pct(v); r.style.setProperty('--a', v < 0 ? p : o); r.style.setProperty('--b', v < 0 ? o : p); }
    else { r.style.setProperty('--a', '0%'); r.style.setProperty('--b', pct(v)); }
  };
  TC.action = function (el, value, group, hooks) {
    if (hooks && hooks.onAction) hooks.onAction(value, group);
    el.dispatchEvent(new CustomEvent('tc:action', { bubbles: true, detail: { value, group } }));
  };

  /* ------------------------------------------------------------- drag helper (pointer capture) */
  TC.drag = function (e, el, { move, end }) {
    const id = e.pointerId;
    try { el.setPointerCapture(id); } catch (err) { /* synthetic */ }
    const mv = (ev) => { if (ev.pointerId === id) move && move(ev); };
    const up = (ev) => {
      if (ev.pointerId !== id) return;
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      try { el.releasePointerCapture(id); } catch (err) { /* noop */ }
      end && end(ev);
    };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };

  /* ------------------------------------------------------------- popover manager */
  const Pop = {
    cur: null,
    open(trigger, el, o = {}) {
      if (this.cur) this.close(false);
      if (!el.isConnected) document.body.appendChild(el);
      el.hidden = false;
      if (o.width) el.style.width = o.width + 'px';
      const anchor = o.anchor || trigger;
      const place = () => {
        const r = anchor.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, m = 8, gap = o.offset == null ? 6 : o.offset;
        let left = o.align === 'end' ? r.right - w : r.left;
        left = clamp(left, m, Math.max(m, innerWidth - w - m));
        let top = r.bottom + gap, origin = 'top';
        if (top + h > innerHeight - m && r.top - gap - h >= m) { top = r.top - gap - h; origin = 'bottom'; }
        top = clamp(top, m, Math.max(m, innerHeight - h - m));
        el.style.left = Math.round(left) + 'px'; el.style.top = Math.round(top) + 'px';
        el.style.setProperty('--origin', `${origin} ${o.align === 'end' ? 'right' : 'left'}`);
      };
      place();
      trigger.setAttribute('aria-expanded', 'true');
      const onDown = (e) => { if (!el.contains(e.target) && !trigger.contains(e.target)) this.close(false); };
      const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(true); } };
      const onFocusOut = (e) => { const t = e.relatedTarget; if (t && !el.contains(t) && !trigger.contains(t)) this.close(false); };
      const onScroll = (e) => { if (!el.contains(e.target)) place(); };
      document.addEventListener('pointerdown', onDown, true);
      el.addEventListener('keydown', onKey);
      el.addEventListener('focusout', onFocusOut);
      addEventListener('scroll', onScroll, true);
      addEventListener('resize', place);
      this.cur = { trigger, el, o, place, off() { document.removeEventListener('pointerdown', onDown, true); el.removeEventListener('keydown', onKey); el.removeEventListener('focusout', onFocusOut); removeEventListener('scroll', onScroll, true); removeEventListener('resize', place); } };
      const f = o.focus ? (typeof o.focus === 'string' ? el.querySelector(o.focus) : o.focus) : el.querySelector('button,input,select,[tabindex="0"]');
      if (f) requestAnimationFrame(() => f.focus({ preventScroll: true }));
    },
    close(restore) {
      const c = this.cur; if (!c) return;
      this.cur = null; c.off();
      c.trigger.setAttribute('aria-expanded', 'false');
      if (c.o.persist) c.el.hidden = true; else c.el.remove();
      if (c.o.onClose) c.o.onClose();
      if (restore) c.trigger.focus();
    },
    isOpenFor(trigger) { return !!(this.cur && this.cur.trigger === trigger); },
    reposition() { if (this.cur) this.cur.place(); }
  };
  TC.popover = Pop;

  /* ------------------------------------------------------------- tooltips: [data-tip], instant, above */
  let tipEl = null, tipFor = null, tipsWired = false;
  function showTip(target) {
    hideTip();
    if (!target.isConnected || !target.dataset.tip) return;
    tipFor = target;
    tipEl = document.createElement('div');
    tipEl.className = 'tip'; tipEl.setAttribute('aria-hidden', 'true');
    tipEl.textContent = target.dataset.tip;
    document.body.appendChild(tipEl);
    const r = target.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    const side = r.top - h - 4 < 4 ? 'bottom' : 'top';
    tipEl.dataset.side = side;
    tipEl.style.left = `${clamp(r.left + r.width / 2 - w / 2, 4, innerWidth - w - 4)}px`;
    tipEl.style.top = `${side === 'top' ? r.top - h - 4 : r.bottom + 4}px`;
  }
  function hideTip() { if (tipEl) tipEl.remove(); tipEl = null; tipFor = null; }
  TC.refreshTip = (el) => { if (tipFor === el) showTip(el); };
  function wireTooltips() {
    if (tipsWired) return; tipsWired = true;
    document.addEventListener('pointerover', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t && t !== tipFor && e.pointerType === 'mouse') showTip(t); });
    document.addEventListener('pointerout', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t && !t.contains(e.relatedTarget)) hideTip(); });
    document.addEventListener('focusin', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t && t.matches(':focus-visible')) showTip(t); });
    document.addEventListener('focusout', hideTip);
    document.addEventListener('pointerdown', hideTip, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  }

  /* ------------------------------------------------------------- dialog */
  /** dialog({title, body (HTML), buttons:[{label, value, primary, icon}], onButton(value, dlg) -> false keeps it open}) */
  TC.dialog = function ({ title, body, buttons = [{ label: 'Close', value: 'close' }], onButton, onClose } = {}) {
    const d = document.createElement('dialog');
    d.className = 'tc-dialog';
    const hid = nid('dlg');
    d.setAttribute('aria-labelledby', hid);
    d.innerHTML = `<div class="dl-head"><h2 id="${hid}">${esc(title || '')}</h2><button type="button" class="ibtn" data-dlg="close" aria-label="Close">${TC.icon('x')}</button></div>
      <div class="dl-body">${body || ''}</div>
      <div class="dl-foot">${buttons.map((b) => `<button type="button" class="btn${b.primary ? ' solid' : ''}" data-dlg="${esc(b.value)}">${b.icon ? TC.icon(b.icon) : ''}<span>${esc(b.label)}</span></button>`).join('')}</div>`;
    document.body.appendChild(d);
    const close = () => { if (d.open) d.close(); };
    d.addEventListener('close', () => { d.remove(); onClose && onClose(); });
    d.addEventListener('click', async (e) => {
      if (e.target === d) { close(); return; }
      const b = e.target.closest('[data-dlg]'); if (!b) return;
      const v = b.dataset.dlg;
      if (v === 'close') { close(); return; }
      const keep = onButton ? await onButton(v, d) : undefined;
      if (keep !== false) close();
    });
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    return d;
  };

  /* ------------------------------------------------------------- status + live region
     status(text): visible footer text, NOT announced (renders stay quiet).
     notify(text, {error}): user-triggered results (saved, copied, errors): visible + polite live region. */
  function liveRegion() {
    let r = document.getElementById('tc-live');
    if (!r) { r = document.createElement('div'); r.id = 'tc-live'; r.className = 'tc-sr'; r.setAttribute('aria-live', 'polite'); document.body.appendChild(r); }
    return r;
  }
  TC.status = function (text, o = {}) {
    $$('.pstatus').forEach((s) => { s.textContent = text || ''; s.classList.toggle('err', !!o.error); });
  };
  let notifyT;
  TC.notify = function (text, o = {}) {
    TC.status(text, o);
    const r = liveRegion();
    r.textContent = '';
    setTimeout(() => { r.textContent = text; }, 30);
    clearTimeout(notifyT);
    if (o.clear !== false) notifyT = setTimeout(() => { TC.status(''); r.textContent = ''; }, o.ms || 4000);
  };
})(window.TC = window.TC || {});
