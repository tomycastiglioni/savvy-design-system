/* ==========================================================================
   brand-tool kit · vector.js — vectorField: XY pad with value labels, colour variants.
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, round, clone, same, isEditable, normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, drag, icon } = TC;
  const Pop = TC.popover, WIRE = TC.portWirers, watch = TC.watchOther, labelHTML = TC.labelHTML, segHTML = TC.segHTML, bindSeg = TC.bindSeg;
  /* ========================================================================
     VECTOR PAD: label + locked axis values, XY pad (square or 142px compact),
     colour variants. value {x,y} in −1..1.
     ======================================================================== */
  const VEC_BG = {
    whiteBalance: 'linear-gradient(90deg,color-mix(in oklab, #2f7cff 72%, transparent),color-mix(in oklab, var(--foreground) 8%, transparent) 50%,color-mix(in oklab, #ff9a22 78%, transparent)),linear-gradient(180deg,color-mix(in oklab, #d84f9a 68%, transparent),transparent 49%,color-mix(in oklab, #42ba62 72%, transparent)),radial-gradient(circle at 50% 50%,color-mix(in oklab, var(--foreground) 7%, transparent),color-mix(in oklab, var(--background) 14%, transparent) 62%)',
    colorBalance: 'linear-gradient(90deg,color-mix(in oklab, #1dbdd3 70%, transparent),color-mix(in oklab, var(--foreground) 7%, transparent) 50%,color-mix(in oklab, #ff4a45 74%, transparent)),linear-gradient(180deg,color-mix(in oklab, #f2d94c 66%, transparent),transparent 50%,color-mix(in oklab, #315cff 70%, transparent)),radial-gradient(circle at 50% 50%,color-mix(in oklab, var(--foreground) 7%, transparent),color-mix(in oklab, var(--background) 14%, transparent) 62%)',
    chromaOffset: 'linear-gradient(90deg,color-mix(in oklab, #ff2f55 68%, transparent),transparent 38%,transparent 62%,color-mix(in oklab, #25c7ff 70%, transparent)),linear-gradient(180deg,color-mix(in oklab, #56ff72 54%, transparent),transparent 42%,transparent 58%,color-mix(in oklab, #7b5cff 62%, transparent)),radial-gradient(circle at 50% 50%,color-mix(in oklab, var(--foreground) 8%, transparent),color-mix(in oklab, var(--background) 14%, transparent) 62%)',
    toneBias: 'linear-gradient(90deg,color-mix(in oklab, #3f56ff 60%, transparent),color-mix(in oklab, var(--foreground) 7%, transparent) 50%,color-mix(in oklab, #ffb23f 68%, transparent)),linear-gradient(180deg,color-mix(in oklab, #f05bb5 55%, transparent),transparent 50%,color-mix(in oklab, #1fbf9a 60%, transparent)),radial-gradient(circle at 50% 50%,color-mix(in oklab, var(--foreground) 7%, transparent),color-mix(in oklab, var(--background) 14%, transparent) 62%)'
  };
  TC.vectorField = function ({ key, label = 'Vector', variant = 'default', shape, coord, xLabel = 'X', yLabel = 'Y', def = { x: 0, y: 0 } }) {
    const sq = (shape || (variant === 'default' ? 'square' : 'compact')) === 'square';
    const id = TC.reg('vector', { key, label, variant, coord: coord || (variant === 'default' ? 'screen' : 'cartesian'), xLabel, yLabel, def });
    const ax = (a, l) => `<span class="vec-axis" data-a="${a}"><button type="button" class="ibtn ghost xxs" aria-pressed="false" aria-label="Lock ${esc(label)} ${l} axis" title="Lock ${l}">${icon('unlock', 10)}</button><input inputmode="decimal" autocomplete="off" aria-label="${esc(label)} ${l} value"></span>`;
    return `<div class="tc-vec" data-tc="${id}">
      <div class="vec-head"><label class="lbl">${esc(label)}</label><span class="vec-axes">${ax('x', xLabel)}${ax('y', yLabel)}</span></div>
      <div class="vec-pad${sq ? ' square' : ''}" tabindex="0" role="slider" aria-label="${esc(label)} ${esc(xLabel)}/${esc(yLabel)} pad" aria-valuemin="-1" aria-valuemax="1">
        ${VEC_BG[variant] ? `<span class="vec-tint" style="background-image:${VEC_BG[variant]}"></span>` : ''}
        <span class="vec-dots"></span><span class="vec-gx"></span><span class="vec-gy"></span><span class="vec-h"></span><span class="vec-border"></span>
      </div>
    </div>`;
  };
  WIRE.vector = (el, o, store) => {
    const pad = $(el, '.vec-pad'), locks = { x: false, y: false };
    const val = () => Object.assign({ x: 0, y: 0 }, store.get(o.key));
    const fmt = (n) => (Math.abs(n) < 0.005 ? 0 : clamp(n, -1, 1)).toFixed(2);
    const put = (x, y, live) => { const v = val(), n = { x: locks.x ? v.x : round(clamp(x, -1, 1), 2), y: locks.y ? v.y : round(clamp(y, -1, 1), 2) }; if (n.x === v.x && n.y === v.y && live) return; store.set(o.key, n, { live, origin: el }); render(); };
    function render() {
      const v = val();
      pad.style.setProperty('--x', (v.x + 1) * 50 + '%');
      pad.style.setProperty('--y', (o.coord === 'screen' ? (v.y + 1) / 2 : 1 - (v.y + 1) / 2) * 100 + '%');
      pad.setAttribute('aria-valuenow', String(v.x)); pad.setAttribute('aria-valuetext', `${o.xLabel} ${fmt(v.x)}, ${o.yLabel} ${fmt(v.y)}`);
      ['x', 'y'].forEach((a) => {
        const wrap = $(el, `.vec-axis[data-a=${a}]`), inp = $(wrap, 'input'), b = $(wrap, 'button');
        if (document.activeElement !== inp) inp.value = fmt(v[a]);
        inp.disabled = locks[a]; b.setAttribute('aria-pressed', String(locks[a]));
        b.innerHTML = icon(locks[a] ? 'lock' : 'unlock', 10);
        b.setAttribute('aria-label', `${locks[a] ? 'Unlock' : 'Lock'} ${o.label} ${a === 'x' ? o.xLabel : o.yLabel} axis`);
      });
      pad.classList.toggle('lock-x', locks.x); pad.classList.toggle('lock-y', locks.y);
      pad.setAttribute('aria-disabled', String(locks.x && locks.y));
    }
    const at = (e) => { const r = pad.getBoundingClientRect(); const x = clamp((e.clientX - r.left) / r.width), yr = clamp((e.clientY - r.top) / r.height); return { x: x * 2 - 1, y: (o.coord === 'screen' ? yr : 1 - yr) * 2 - 1 }; };
    pad.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || (locks.x && locks.y)) return;
      e.preventDefault(); pad.focus({ preventScroll: true }); pad.classList.add('dragging');
      const start = { cx: e.clientX, cy: e.clientY, v: val() }; let axis = null;
      const upd = (ev) => {
        const p = at(ev);
        if (ev.shiftKey && !locks.x && !locks.y) {
          if (!axis) { const dx = ev.clientX - start.cx, dy = ev.clientY - start.cy; if (Math.hypot(dx, dy) < 2) return put(start.v.x, start.v.y, true); axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'; }
          return put(axis === 'x' ? p.x : start.v.x, axis === 'y' ? p.y : start.v.y, true);
        }
        axis = null; put(p.x, p.y, true);
      };
      upd(e);
      drag(e, pad, { move: upd, end: () => { pad.classList.remove('dragging'); store.commit(); } });
    });
    pad.addEventListener('dblclick', (e) => { e.preventDefault(); put(o.def.x, o.def.y, false); });
    pad.addEventListener('keydown', (e) => {
      const d = e.shiftKey ? 0.1 : 0.01, v = val(), up = o.coord === 'screen' ? -d : d;
      const m = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, up], ArrowDown: [0, -up] }[e.key];
      if (!m) return; e.preventDefault(); put(v.x + m[0], v.y + m[1], true);
    });
    pad.addEventListener('keyup', (e) => { if (e.key.startsWith('Arrow')) store.commit(); });
    $$(el, '.vec-axis').forEach((wrap) => {
      const a = wrap.dataset.a, inp = $(wrap, 'input');
      $(wrap, 'button').addEventListener('click', () => { locks[a] = !locks[a]; render(); });
      const commit = () => { const t = inp.value.trim().replace('−', '-').replace(',', '.'); if (/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t)) { const v = val(); put(a === 'x' ? +t : v.x, a === 'y' ? +t : v.y, false); } render(); };
      inp.addEventListener('blur', commit);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } if (e.key === 'Escape') { e.preventDefault(); inp.value = fmt(val()[a]); inp.blur(); } });
    });
    render(); watch(store, el, o.key, render);
    return { render };
  };

})(window.TC = window.TC || {});
