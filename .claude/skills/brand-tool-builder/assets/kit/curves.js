/* ==========================================================================
   brand-tool kit · curves.js — curvesField: RGB/R/G/B tone curves. TC.curvesTables, TC.curveEval.
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, round, clone, same, isEditable, normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, drag, icon } = TC;
  const Pop = TC.popover, WIRE = TC.portWirers, watch = TC.watchOther, labelHTML = TC.labelHTML, segHTML = TC.segHTML, bindSeg = TC.bindSeg;
  /* ========================================================================
     CURVES: channel tabs (RGB/R/G/B with dots) + 232px graph (viewBox 18..250)
     value {active:'RGB', points:{RGB:[{x,y}],R,G,B}}
     ======================================================================== */
  const CH_COLORS = { RGB: 'var(--foreground)', R: 'var(--destructive)', G: '#3BA641', B: '#147CE4' };
  const IDENT = () => [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }, { x: 1, y: 1 }];
  TC.defaultCurves = () => ({ active: 'RGB', points: { RGB: IDENT(), R: IDENT(), G: IDENT(), B: IDENT() } });
  const normPts = (pts) => { const m = new Map(); (pts || []).forEach((p) => { const x = clamp(p.x); m.set(x, { x, y: clamp(p.y) }); }); return [...m.values()].sort((a, b) => a.x - b.x); };
  /* Port of lib/curve.ts: cubic Hermite with "smooth" (zero end curvature) or "monotone" (Fritsch-Carlson-like) tangents. */
  function curveEval(input, interp) {
    const pts = normPts(input), n = pts.length;
    const slope = (i) => (pts[i + 1].y - pts[i].y) / Math.max(Number.EPSILON, pts[i + 1].x - pts[i].x);
    let t = pts.map(() => 0);
    if (n === 2) { const s = slope(0); t = [s, s]; }
    else if (n > 2 && interp !== 'monotone') {
      t = pts.map((_, i) => (i === 0 || i === n - 1 ? 0 : (pts[i + 1].y - pts[i - 1].y) / Math.max(Number.EPSILON, pts[i + 1].x - pts[i - 1].x)));
      t[0] = (3 * slope(0) - t[1]) / 2; t[n - 1] = (3 * slope(n - 2) - t[n - 2]) / 2;
    } else if (n > 2) {
      const h = pts.slice(0, -1).map((p, i) => Math.max(Number.EPSILON, pts[i + 1].x - p.x)), s = pts.slice(0, -1).map((_, i) => slope(i));
      const endT = (iv, aiv, sl, asl) => { const tg = ((2 * iv + aiv) * sl - iv * asl) / (iv + aiv); if (Math.sign(tg) !== Math.sign(sl)) return 0; if (Math.sign(sl) !== Math.sign(asl) && Math.abs(tg) > Math.abs(3 * sl)) return 3 * sl; return tg; };
      t = pts.map((_, i) => {
        if (i === 0) return endT(h[0], h[1] ?? h[0], s[0], s[1] ?? s[0]);
        if (i === n - 1) return endT(h[i - 1], h[i - 2] ?? h[i - 1], s[i - 1], s[i - 2] ?? s[i - 1]);
        if (s[i - 1] * s[i] <= 0) return 0;
        const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
        return (w1 + w2) / (w1 / s[i - 1] + w2 / s[i]);
      });
    }
    return (xIn) => {
      const x = clamp(xIn); if (!n) return 0;
      if (x <= pts[0].x) return pts[0].y; if (x >= pts[n - 1].x) return pts[n - 1].y;
      let i = 1; while (x > pts[i].x) i++;
      const L = pts[i - 1], R = pts[i], dx = R.x - L.x, u = (x - L.x) / dx, u2 = u * u, u3 = u2 * u;
      return clamp((2 * u3 - 3 * u2 + 1) * L.y + (u3 - 2 * u2 + u) * dx * t[i - 1] + (-2 * u3 + 3 * u2) * R.y + (u3 - u2) * dx * t[i]);
    };
  }
  TC.curveEval = curveEval;
  /* SVG feComponentTransfer tableValues for R,G,B: channel(master(x)). */
  TC.curvesTables = function (v, n = 64, interp = 'smooth') {
    const p = (v && v.points) || {}; const m = curveEval(p.RGB || IDENT(), interp);
    const out = {};
    ['R', 'G', 'B'].forEach((c) => { const f = curveEval(p[c] || IDENT(), interp); const a = []; for (let i = 0; i < n; i++) a.push(round(f(m(i / (n - 1))), 4)); out[c] = a.join(' '); });
    return out;
  };
  TC.curvesField = function ({ key, label = 'Curves', variant = 'rgb' }) {
    const id = TC.reg('curves', { key, label, variant });
    const chans = variant === 'single' ? ['RGB'] : ['RGB', 'R', 'G', 'B'];
    return `<div class="tc-curves" data-tc="${id}" role="group" aria-label="${esc(label)}">
      <div class="fld">${variant === 'single' ? `<label class="lbl">${esc(label)}</label>` : `<label class="lbl">${esc(label)}</label>${segHTML(label + ' channel', chans.map((c) => ({ value: c, label: c, color: CH_COLORS[c] })), 'RGB', true)}`}</div>
      <div class="cv-wrap"><svg viewBox="18 18 232 232" aria-hidden="true"></svg><div class="cv-pts"></div></div>
    </div>`;
  };
  WIRE.curves = (el, o, store) => {
    const wrap = $(el, '.cv-wrap'), svg = $(el, 'svg'), ptsEl = $(el, '.cv-pts'), seg = $(el, '.seg');
    const interp = o.variant === 'single' ? 'monotone' : 'smooth', chans = o.variant === 'single' ? ['RGB'] : ['RGB', 'R', 'G', 'B'];
    let sel = null, dragI = null;
    const clipId = nid('cvclip');
    const val = () => { const v = store.get(o.key) || TC.defaultCurves(); return { active: o.variant === 'single' ? 'RGB' : v.active || 'RGB', points: Object.assign({ RGB: IDENT(), R: IDENT(), G: IDENT(), B: IDENT() }, v.points) }; };
    const put = (v, live) => { store.set(o.key, v, { live, origin: el }); paint(); };
    const setSeg = seg ? bindSeg($(seg, '.seg') || seg, (c) => { sel = null; put(Object.assign({}, val(), { active: c }), false); }) : null;
    const toSvg = (p) => [18 + p.x * 232, 250 - p.y * 232];
    const ptFrom = (e) => { const r = wrap.getBoundingClientRect(); return { x: clamp((e.clientX - r.left) / r.width), y: clamp(1 - (e.clientY - r.top) / r.height) }; };
    const isIdent = (pts) => normPts(pts).every((p) => Math.abs(p.x - p.y) < 1e-4);
    function pathFor(pts) {
      const f = curveEval(pts, interp), xs = [...new Set([0, ...normPts(pts).map((p) => p.x), 1])];
      const v = [toSvg({ x: 0, y: f(0) })];
      for (let i = 1; i < xs.length; i++) { const a = xs[i - 1], b = xs[i], c = Math.max(24, Math.ceil((b - a) * 512)); for (let s = 1; s <= c; s++) { const x = s === c ? b : a + ((b - a) * s) / c; v.push(toSvg({ x, y: f(x) })); } }
      return v.map(([x, y], i) => `${i ? 'L' : 'M'}${round(x, 2)} ${round(y, 2)}`).join('');
    }
    function paint() {
      const v = val(), act = v.active, pts = normPts(v.points[act]);
      if (setSeg) setSeg(act);
      const grid = [0.25, 0.5, 0.75].map((s) => { const p = 18 + s * 232; return `<line x1="${p}" x2="${p}" y1="18" y2="250"/><line x1="18" x2="250" y1="${p}" y2="${p}"/>`; }).join('');
      const ref = chans.every((c) => !isIdent(v.points[c])) ? '<path d="M18 250L250 18" fill="none" stroke="color-mix(in oklab, var(--foreground) 16%, transparent)" stroke-dasharray="4 5" stroke-width="1"/>' : '';
      svg.innerHTML = `<defs><clipPath id="${clipId}"><rect x="18" y="18" width="232" height="232" rx="6"/></clipPath></defs>
        <rect x="18" y="18" width="232" height="232" rx="6" fill="color-mix(in oklab, var(--background) 20%, transparent)"/>
        <g clip-path="url(#${clipId})" stroke="color-mix(in oklab, var(--foreground) 5%, transparent)" stroke-width="1">${grid}</g>
        <g clip-path="url(#${clipId})">${ref}${chans.filter((c) => c !== act).concat(act).map((c) => `<path d="${pathFor(v.points[c])}" fill="none" stroke="${CH_COLORS[c]}" stroke-width="${c === act ? 2 : 1.5}" opacity="${c === act ? 1 : 0.15}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g>
        <rect x="18" y="18" width="232" height="232" rx="6" fill="none" stroke="color-mix(in oklab, var(--foreground) 15%, transparent)" stroke-width="1"/>`;
      let btns = $$(ptsEl, '.cv-pt');
      if (btns.length !== pts.length) {
        const f = document.activeElement && ptsEl.contains(document.activeElement) ? +document.activeElement.dataset.i : null;
        ptsEl.innerHTML = pts.map((_, i) => `<button type="button" class="cv-pt" data-i="${i}"></button>`).join('');
        btns = $$(ptsEl, '.cv-pt'); if (f != null && btns[Math.min(f, btns.length - 1)]) btns[Math.min(f, btns.length - 1)].focus();
      }
      btns.forEach((b, i) => {
        const p = pts[i];
        b.style.left = p.x * 100 + '%'; b.style.top = (1 - p.y) * 100 + '%';
        b.style.setProperty('--c', i === sel ? 'var(--foreground)' : CH_COLORS[act]);
        b.setAttribute('aria-pressed', String(i === sel));
        b.classList.toggle('dragging', i === dragI);
        b.setAttribute('aria-label', `Curve point ${i + 1}: input ${Math.round(p.x * 255)}, output ${Math.round(p.y * 255)}`);
      });
      wrap.classList.toggle('has-sel', sel !== null || dragI !== null);
    }
    function constrain(pts, i, p) {
      if (i === 0 || i === pts.length - 1) return { x: pts[i].x, y: p.y };
      const prev = pts[i - 1], next = pts[i + 1], gap = Math.min(0.01, (next.x - prev.x) / 3);
      return { x: clamp(p.x, prev.x + gap, next.x - gap), y: p.y };
    }
    function move(i, p, live) {
      const v = val(), pts = normPts(v.points[v.active]); pts[i] = constrain(pts, i, p);
      put(Object.assign({}, v, { points: Object.assign({}, v.points, { [v.active]: pts }) }), live);
    }
    function startDrag(e, i, target) {
      dragI = i; sel = i; paint();
      drag(e, target, { move: (ev) => move(i, ptFrom(ev), true), end: () => { dragI = null; store.commit(); paint(); } });
    }
    function remove(i) {
      const v = val(), pts = normPts(v.points[v.active]); if (i <= 0 || i >= pts.length - 1) return;
      pts.splice(i, 1); sel = null; put(Object.assign({}, v, { points: Object.assign({}, v.points, { [v.active]: pts }) }), false);
    }
    wrap.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      const b = e.target.closest('.cv-pt');
      if (b) { e.preventDefault(); b.focus({ preventScroll: true }); startDrag(e, +b.dataset.i, b); return; }
      e.preventDefault();
      const v = val(), pts = normPts(v.points[v.active]), p = ptFrom(e), f = curveEval(pts, interp);
      if (Math.abs(f(p.x) - p.y) * 232 > 10) { if (sel !== null) { sel = null; paint(); } return; }
      const np = { x: p.x, y: f(p.x) }, next = normPts([...pts, np]), i = next.findIndex((q) => q.x === np.x);
      put(Object.assign({}, v, { points: Object.assign({}, v.points, { [v.active]: next }) }), true);
      startDrag(e, i, wrap);
    });
    wrap.addEventListener('dblclick', (e) => { const b = e.target.closest('.cv-pt'); if (b) { e.stopPropagation(); remove(+b.dataset.i); } });
    wrap.addEventListener('keydown', (e) => {
      const b = e.target.closest('.cv-pt'); if (!b) return; const i = +b.dataset.i;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = i; paint(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel === i) { e.preventDefault(); remove(i); }
      else if (e.key.startsWith('Arrow')) {
        e.preventDefault(); sel = i; const d = e.shiftKey ? 0.1 : 0.01, v = val(), p = normPts(v.points[v.active])[i];
        move(i, { x: p.x + (e.key === 'ArrowRight' ? d : e.key === 'ArrowLeft' ? -d : 0), y: clamp(p.y + (e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0)) }, false);
      }
    });
    document.addEventListener('pointerdown', (e) => { if (sel !== null && !wrap.contains(e.target)) { sel = null; paint(); } });
    paint(); watch(store, el, o.key, paint);
    return { render: paint };
  };

})(window.TC = window.TC || {});
