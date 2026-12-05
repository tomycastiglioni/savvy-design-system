/* ==========================================================================
   brand-tool kit · gradient.js — gradientField: type + angle, stop track, stop rows. TC.gradientCSS(value).
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, round, clone, same, isEditable, normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, drag, icon } = TC;
  const Pop = TC.popover, WIRE = TC.portWirers, watch = TC.watchOther, labelHTML = TC.labelHTML, segHTML = TC.segHTML, bindSeg = TC.bindSeg;
  /* ========================================================================
     GRADIENT: type + angle, stop track (add/drag/remove), stop rows.
     value {type:'linear'|'radial'|'angular'|'diamond', angle, stops:[{color,opacity,position}]}
     ======================================================================== */
  const GRAD_MAX = 5, GRAD_MIN = 2;
  const stopCss = (s) => rgba(s.color, s.opacity == null ? 100 : s.opacity);
  TC.gradientCSS = function (v, forceLinear) {
    const stops = [...(v.stops || [])].sort((a, b) => a.position - b.position).map((s) => `${stopCss(s)} ${Math.round(clamp(s.position, 0, 100))}%`).join(', ');
    const t = forceLinear ? 'linear' : v.type;
    if (t === 'angular') return `conic-gradient(from 90deg, ${stops})`;
    if (t === 'diamond') return `radial-gradient(closest-corner at 50% 50%, ${stops})`;
    if (t === 'radial') return `radial-gradient(circle at 50% 50%, ${stops})`;
    return `linear-gradient(${Math.round(v.angle == null ? 90 : v.angle)}deg, ${stops})`;
  };
  TC.gradientField = function ({ key, label = 'Gradient', groups }) {
    const id = TC.reg('gradient', { key, label, groups }), tid = nid('gt'), aid = nid('ga');
    return `<div class="tc-grad" data-tc="${id}">
      <div class="gr-top">
        <div class="fld"><label class="lbl" for="${tid}">${esc(label)}</label><select id="${tid}" class="tc-sel gr-type">${['linear', 'radial', 'angular', 'diamond'].map((t) => `<option value="${t}">${t[0].toUpperCase() + t.slice(1)}</option>`).join('')}</select></div>
        <div class="fld"><label class="lbl" for="${aid}">Angle</label><div class="tc-ig"><input id="${aid}" class="tc-in mono gr-angle" inputmode="numeric" autocomplete="off" aria-label="Gradient angle"><span class="unit" aria-hidden="true">°</span></div></div>
      </div>
      <div class="gr-track" aria-label="Gradient stops track (click to add a stop)"><div class="gr-bar" aria-hidden="true"></div></div>
      <div class="gr-head"><label class="lbl">Stops</label><button type="button" class="ibtn ghost sm gr-add" aria-label="Add gradient stop">${icon('plus', 12)}</button></div>
      <div class="gr-list"></div>
    </div>`;
  };
  WIRE.gradient = (el, o, store) => {
    const track = $(el, '.gr-track'), bar = $(el, '.gr-bar'), list = $(el, '.gr-list'), typeSel = $(el, '.gr-type'), angle = $(el, '.gr-angle'), add = $(el, '.gr-add');
    let sel = 0, dragging = null, rowSig = '';
    const val = () => store.get(o.key) || { type: 'linear', angle: 90, stops: [] };
    const put = (patch, live) => { store.set(o.key, Object.assign({}, val(), patch), { live, origin: el }); update(); };
    const order = (stops) => stops.map((s, i) => ({ s, i })).sort((a, b) => a.s.position - b.s.position);
    const pinLeft = (p) => { const off = 2 * (1 - (p / 100) * 2); return Math.abs(off) < 0.01 ? `${p}%` : `calc(${p}% ${off > 0 ? '+' : '-'} ${Math.abs(off).toFixed(2)}px)`; };
    const posAt = (x) => { const r = track.getBoundingClientRect(); return Math.round(clamp((x - r.left) / r.width) * 100); };
    function setStop(i, patch, live) { const stops = val().stops.map((s, j) => (j === i ? Object.assign({}, s, patch) : s)); put({ stops }, live); }
    function addStop(position) {
      const v = val(); if (v.stops.length >= GRAD_MAX) return;
      const base = v.stops[sel] || { color: '#D9D9D9', opacity: 100 };
      const ns = { color: base.color, opacity: base.opacity == null ? 100 : base.opacity, position };
      const stops = [...v.stops, ns].sort((a, b) => a.position - b.position);
      sel = stops.indexOf(ns); put({ stops }, false); return sel;
    }
    function removeStop(i) {
      const v = val(); if (v.stops.length <= GRAD_MIN) return;
      const stops = v.stops.filter((_, j) => j !== i); sel = Math.min(i, stops.length - 1); put({ stops }, false);
      const pin = track.querySelector(`.gr-pin[data-i="${sel}"]`); if (pin) pin.focus();
    }
    function startPinDrag(e, i, pin) {
      e.preventDefault(); e.stopPropagation(); pin.focus({ preventScroll: true }); sel = i; dragging = i; pin.classList.add('dragging'); update();
      drag(e, pin, { move: (ev) => setStop(i, { position: posAt(ev.clientX) }, true), end: () => { dragging = null; pin.classList.remove('dragging'); store.commit(); update(); } });
    }
    function update() {
      const v = val(), stops = v.stops;
      if (document.activeElement !== typeSel) typeSel.value = v.type || 'linear';
      if (document.activeElement !== angle) angle.value = String(Math.round(v.angle == null ? 90 : v.angle));
      bar.style.setProperty('--g', TC.gradientCSS(v, true));
      add.disabled = stops.length >= GRAD_MAX;
      // pins (keyed by array index, kept across drags so pointer capture survives)
      let pins = $$(track, '.gr-pin');
      while (pins.length > stops.length) pins.pop().remove();
      for (let i = pins.length; i < stops.length; i++) {
        track.insertAdjacentHTML('beforeend', `<button type="button" class="gr-pin" data-i="${i}"><span class="pin-box"><span class="pin-sw"></span></span><svg viewBox="0 0 10 4" aria-hidden="true"><path d="M0 0H10L5.72 3.42Q5 4.08 4.28 3.42L0 0Z" fill="currentColor"/></svg></button>`);
      }
      pins = $$(track, '.gr-pin');
      pins.forEach((pin, i) => {
        const s = stops[i]; pin.dataset.i = i;
        pin.style.left = pinLeft(clamp(s.position, 0, 100));
        pin.setAttribute('aria-pressed', String(i === sel));
        pin.setAttribute('aria-label', `Gradient stop ${i + 1}, ${s.color} at ${Math.round(s.position)}% (arrows move, Delete removes)`);
        pin.querySelector('.pin-sw').style.setProperty('--c', stopCss(s));
        pin.style.zIndex = i === sel ? 11 : 10;
      });
      // rows: rebuild when order/count/selection changes, else patch values
      const ord = order(stops), sig = ord.map((x) => x.i).join(',') + '|' + sel;
      if (sig !== rowSig) {
        rowSig = sig;
        const focusedKey = document.activeElement && list.contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : null;
        list.innerHTML = ord.map(({ i }) => `<div class="gr-row" data-i="${i}" data-selected="${i === sel}"><div class="gr-grid">
          <div class="tc-ig"><input class="tc-in mono gr-pos" inputmode="numeric" autocomplete="off" aria-label="Stop ${i + 1} position" style="padding-left:5px"><span class="unit" aria-hidden="true">%</span></div>
          ${TC.colorBoxHTML({ label: `Stop ${i + 1}`, opacity: true })}
          <button type="button" class="ibtn ghost sm gr-rm" aria-label="Remove stop ${i + 1}">${icon('minus', 12)}</button>
        </div></div>`).join('');
        $$(list, '.gr-row').forEach((row) => {
          const i = +row.dataset.i;
          TC.bindColorBox($(row, '.field-box'), {
            label: `Stop ${i + 1}`, groups: o.groups, opacity: true,
            get: () => { const s = val().stops[i] || {}; return { hex: s.color || '#000000', a: s.opacity == null ? 100 : s.opacity }; },
            set: ({ hex, a }, live) => setStop(i, { color: hex, opacity: Math.round(a) }, live),
            commit: () => store.commit()
          });
        });
        if (focusedKey) { const f = $$(list, '[aria-label]').find((x) => x.getAttribute('aria-label') === focusedKey); if (f) f.focus(); }
      }
      $$(list, '.gr-row').forEach((row) => {
        const i = +row.dataset.i, s = stops[i]; if (!s) return;
        const pos = $(row, '.gr-pos'); if (document.activeElement !== pos) pos.value = String(Math.round(s.position));
        $(row, '.gr-rm').disabled = stops.length <= GRAD_MIN;
        const box = $(row, '.field-box');
        $(box, '.sw').style.setProperty('--c', stopCss(s));
        const hx = $(box, '.hex'); if (document.activeElement !== hx) hx.value = s.color;
        const op = $(box, '.op input'); if (document.activeElement !== op) op.value = String(Math.round(s.opacity == null ? 100 : s.opacity));
      });
    }
    typeSel.addEventListener('change', () => put({ type: typeSel.value }, false));
    const commitAngle = () => { const n = parseFloat(angle.value); if (Number.isFinite(n)) put({ angle: Math.round(n) }, false); else angle.value = String(val().angle); };
    angle.addEventListener('blur', commitAngle);
    angle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); angle.blur(); }
      else if (e.key === 'Escape') { e.preventDefault(); angle.value = String(val().angle); angle.blur(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); put({ angle: Math.round(val().angle + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 15 : 1)) }, false); }
    });
    add.addEventListener('click', () => addStop(50));
    track.addEventListener('pointerdown', (e) => {
      const pin = e.target.closest('.gr-pin');
      if (pin) { if (e.button === 0) startPinDrag(e, +pin.dataset.i, pin); return; }
      if (e.button > 0 || dragging !== null) return;
      const i = addStop(posAt(e.clientX));
      if (i != null) { const p = track.querySelector(`.gr-pin[data-i="${i}"]`); if (p) startPinDrag(e, i, p); }
    });
    track.addEventListener('dblclick', (e) => { const pin = e.target.closest('.gr-pin'); if (pin) { e.stopPropagation(); removeStop(+pin.dataset.i); } });
    track.addEventListener('keydown', (e) => {
      const pin = e.target.closest('.gr-pin'); if (!pin) return; const i = +pin.dataset.i;
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel === i) { e.preventDefault(); removeStop(i); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); sel = i; setStop(i, { position: clamp(val().stops[i].position + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 10 : 1), 0, 100) }, false); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = i; update(); }
    });
    track.addEventListener('focusin', (e) => { const pin = e.target.closest('.gr-pin'); if (pin && sel !== +pin.dataset.i) { sel = +pin.dataset.i; update(); } });
    const selectRow = (e) => { const row = e.target.closest('.gr-row'); if (row && +row.dataset.i !== sel) { sel = +row.dataset.i; update(); } };
    list.addEventListener('pointerdown', selectRow, true);
    list.addEventListener('focusin', selectRow);
    list.addEventListener('click', (e) => { const rm = e.target.closest('.gr-rm'); if (rm) removeStop(+rm.closest('.gr-row').dataset.i); });
    list.addEventListener('change', (e) => { if (e.target.matches('.gr-pos')) commitPos(e.target); });
    list.addEventListener('keydown', (e) => {
      if (!e.target.matches('.gr-pos')) return;
      if (e.key === 'Enter') { e.preventDefault(); commitPos(e.target); }
      if (e.key === 'Escape') { e.preventDefault(); rowSig = ''; update(); e.target.blur(); }
    });
    function commitPos(inp) { const i = +inp.closest('.gr-row').dataset.i, n = parseFloat(inp.value); if (Number.isFinite(n)) setStop(i, { position: Math.round(clamp(n, 0, 100)) }, false); }
    update();
    watch(store, el, o.key, () => { rowSig = ''; sel = Math.min(sel, val().stops.length - 1); update(); });
    return { render: update };
  };

})(window.TC = window.TC || {});
