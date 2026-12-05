/* ==========================================================================
   brand-tool kit · color.js — colorField, colorPair, picker popover (brand swatch groups, SV, hue, opacity, Hex/RGB/HSL/HSB, eyedropper). TC.colorBoxHTML/TC.bindColorBox for reuse.
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, round, clone, same, isEditable, normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, drag, icon } = TC;
  const Pop = TC.popover, WIRE = TC.portWirers, watch = TC.watchOther, labelHTML = TC.labelHTML, segHTML = TC.segHTML, bindSeg = TC.bindSeg;
  /* ========================================================================
     COLOR PICKER (popover): brand swatch groups, SV surface, hue, opacity,
     format select (Hex/RGB/HSL/HSB) + cells, optional EyeDropper.
     ======================================================================== */
  let pickerMode = 'hex';
  function createPicker({ label, groups, alpha, get, onInput, onCommit }) {
    const el = document.createElement('div');
    el.className = 'tc-pop tc-picker';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', `${label} color`);
    const brand = TC.swatchGroups(groups || TC.brand || []).filter((g) => g && g.colors && g.colors.length);
    const hasEye = 'EyeDropper' in window;
    el.innerHTML = `
      ${brand.length ? `<div class="pk-brand">${brand.map((g) => `<div class="pk-group" role="group" aria-label="${esc(g.name || 'Brand')}">
        ${g.name ? `<p class="pk-gname">${esc(g.name)}</p>` : ''}<div class="pk-grid">${g.colors.map((c) => { const hex = normHex(typeof c === 'string' ? c : c.hex) || '#000000'; const nm = typeof c === 'string' ? hex : (c.name || hex); return `<button type="button" class="pk-sw" data-hex="${hex}" style="--c:${hex}" title="${esc(nm)}" aria-label="${esc(nm)} ${hex}" aria-pressed="false"></button>`; }).join('')}</div></div>`).join('')}</div>` : ''}
      ${brand.length ? `<button type="button" class="pk-more" aria-expanded="false"><span>${esc(TC.strings.customColor)}</span>${icon('chevronDown', 12, 'class="caret"')}</button>` : ''}
      <div class="pk-custom">
      <div class="pk-sv" tabindex="0" role="slider" aria-roledescription="2D slider" aria-label="Saturation and brightness" aria-valuemin="0" aria-valuemax="100"><div class="pk-thumb"></div></div>
      <div class="pk-row hue"><div class="pk-rail"></div><input class="tc-range" type="range" min="0" max="360" step="1" aria-label="Hue"></div>
      ${alpha ? '<div class="pk-row alpha"><div class="pk-rail"></div><input class="tc-range" type="range" min="0" max="100" step="1" aria-label="Opacity"></div>' : ''}
      <div class="pk-foot">
        <select class="tc-sel sm pk-mode" aria-label="Color format">${['hex', 'rgb', 'hsl', 'hsb'].map((m) => `<option value="${m}">${m === 'hex' ? 'Hex' : m.toUpperCase()}</option>`).join('')}</select>
        <div class="pk-cells"></div>
        ${hasEye ? `<button type="button" class="ibtn ghost sm pk-eye" aria-label="Pick color from screen" title="Eyedropper">${icon('pipette', 12)}</button>` : ''}
      </div></div>`;
    const sv = $(el, '.pk-sv'), thumb = $(el, '.pk-thumb'), hue = $(el, '.pk-row.hue input'), al = alpha ? $(el, '.pk-row.alpha input') : null;
    const modeSel = $(el, '.pk-mode'), cells = $(el, '.pk-cells');
    let { hex, a } = get();
    let hsv = rgbToHsv(hexToRgb(hex));
    a = a == null ? 100 : a;
    const setFromHex = (h) => { const n = rgbToHsv(hexToRgb(h)); if (n.s === 0 || n.v === 0) n.h = hsv.h; if (n.v === 0) n.s = hsv.s; hsv = n; hex = normHex(h); };
    function channelValues() {
      const rgb = hexToRgb(hex);
      if (pickerMode === 'rgb') return [rgb.r, rgb.g, rgb.b];
      if (pickerMode === 'hsl') { const l = rgbToHsl(rgb); return [Math.round(l.h), Math.round(l.s * 100), Math.round(l.l * 100)]; }
      return [Math.round(hsv.h), Math.round(hsv.s * 100), Math.round(hsv.v * 100)];
    }
    function buildCells() {
      modeSel.value = pickerMode;
      const alphaCell = alpha ? `<input data-c="a" inputmode="numeric" aria-label="Opacity percent"><span class="pct" aria-hidden="true">%</span>` : '';
      if (pickerMode === 'hex') cells.innerHTML = `<input class="hexin" data-c="hex" spellcheck="false" autocomplete="off" aria-label="Hex color">${alphaCell}`;
      else { const names = pickerMode === 'rgb' ? ['Red', 'Green', 'Blue'] : pickerMode === 'hsl' ? ['Hue', 'Saturation', 'Lightness'] : ['Hue', 'Saturation', 'Brightness']; cells.innerHTML = names.map((n, i) => `<input data-c="${i}" inputmode="numeric" aria-label="${pickerMode.toUpperCase()} ${n}">`).join('') + alphaCell; }
      syncCells();
    }
    function syncCells() {
      const vals = channelValues();
      $$(cells, 'input').forEach((inp) => {
        if (inp === document.activeElement) return;
        const c = inp.dataset.c;
        inp.value = c === 'hex' ? hex : c === 'a' ? String(Math.round(a)) : String(vals[+c]);
      });
    }
    function paint() {
      sv.style.setProperty('--hue', `hsl(${hsv.h} 100% 50%)`);
      thumb.style.left = hsv.s * 100 + '%'; thumb.style.top = (1 - hsv.v) * 100 + '%'; thumb.style.background = hex;
      sv.setAttribute('aria-valuenow', String(Math.round(hsv.s * 100)));
      sv.setAttribute('aria-valuetext', `Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`);
      if (document.activeElement !== hue) hue.value = String(Math.round(hsv.h));
      if (al) { if (document.activeElement !== al) al.value = String(Math.round(a)); $(el, '.pk-row.alpha .pk-rail').style.setProperty('--solid', hex); }
      $$(el, '.pk-sw').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hex === hex)));
      syncCells();
    }
    const emit = (live) => { onInput(hex, a, live); paint(); };
    const fromHsv = () => { hex = rgbToHex(hsvToRgb(hsv)); };
    // surface drag
    const svAt = (e) => { const r = sv.getBoundingClientRect(); hsv = { h: hsv.h, s: clamp((e.clientX - r.left) / r.width), v: clamp(1 - (e.clientY - r.top) / r.height) }; fromHsv(); emit(true); };
    sv.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return; e.preventDefault(); sv.focus({ preventScroll: true }); sv.classList.add('dragging'); svAt(e);
      drag(e, sv, { move: svAt, end: () => { sv.classList.remove('dragging'); onCommit(); } });
    });
    sv.addEventListener('keydown', (e) => {
      const d = e.shiftKey ? 0.1 : 0.01; let { s, v } = hsv;
      if (e.key === 'ArrowLeft') s -= d; else if (e.key === 'ArrowRight') s += d; else if (e.key === 'ArrowUp') v += d; else if (e.key === 'ArrowDown') v -= d; else return;
      e.preventDefault(); hsv = { h: hsv.h, s: clamp(s), v: clamp(v) }; fromHsv(); emit(true);
    });
    sv.addEventListener('keyup', (e) => { if (e.key.startsWith('Arrow')) onCommit(); });
    hue.addEventListener('input', () => { hsv = Object.assign({}, hsv, { h: +hue.value }); fromHsv(); emit(true); });
    hue.addEventListener('change', onCommit);
    if (al) { al.addEventListener('input', () => { a = +al.value; emit(true); }); al.addEventListener('change', onCommit); }
    modeSel.addEventListener('change', () => { pickerMode = modeSel.value; buildCells(); });
    // cells
    cells.addEventListener('input', (e) => {
      const inp = e.target, c = inp.dataset.c; if (!c) return;
      if (c === 'hex') { inp.value = '#' + inp.value.replace(/[^0-9a-f]/gi, '').slice(0, 6).toUpperCase(); const h = inp.value.length === 7 ? normHex(inp.value) : null; if (h) { setFromHex(h); emit(true); } return; }
      const n = parseInt(inp.value, 10); if (!Number.isFinite(n)) return;
      if (c === 'a') { a = clamp(n, 0, 100); emit(true); return; }
      const vals = channelValues(); vals[+c] = n;
      if (pickerMode === 'rgb') setFromHex(rgbToHex({ r: clamp(vals[0], 0, 255), g: clamp(vals[1], 0, 255), b: clamp(vals[2], 0, 255) }));
      else if (pickerMode === 'hsl') setFromHex(rgbToHex(hslToRgb({ h: clamp(vals[0], 0, 360) % 360, s: clamp(vals[1], 0, 100) / 100, l: clamp(vals[2], 0, 100) / 100 })));
      else { hsv = { h: clamp(vals[0], 0, 360) % 360, s: clamp(vals[1], 0, 100) / 100, v: clamp(vals[2], 0, 100) / 100 }; fromHsv(); }
      emit(true);
    });
    cells.addEventListener('focusout', (e) => { if (e.target.matches('input')) { onCommit(); requestAnimationFrame(syncCells); } });
    cells.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); sv.focus(); }
      else if (e.key === 'Escape' && e.target.matches('input') && e.target.value !== '') { /* let popover close */ }
      else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && e.target.dataset.c && e.target.dataset.c !== 'hex') {
        e.preventDefault(); const n = (parseInt(e.target.value, 10) || 0) + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1);
        e.target.value = String(n); e.target.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    el.addEventListener('click', (e) => {
      const sw = e.target.closest('.pk-sw');
      if (sw) { setFromHex(sw.dataset.hex); emit(false); onCommit(); return; }
      if (e.target.closest('.pk-eye')) {
        new window.EyeDropper().open().then((r) => { setFromHex(r.sRGBHex); emit(false); onCommit(); }).catch(() => {});
      }
    });
    const more = $(el, '.pk-more'), custom = $(el, '.pk-custom');
    const setCustom = (open) => { if (!more) return; custom.hidden = !open; more.setAttribute('aria-expanded', String(open)); TC.storage.set('tc-picker-custom', open); };
    if (more) {
      const isBrand = $$(el, '.pk-sw').some((b) => b.dataset.hex === hex);
      setCustom(TC.storage.get('tc-picker-custom') || !isBrand);
      more.addEventListener('click', () => { setCustom(custom.hidden); TC.popover.reposition(); });
    }
    buildCells(); paint();
    return { el, sync() { const g = get(); if (normHex(g.hex) !== hex) setFromHex(g.hex); a = g.a == null ? 100 : g.a; paint(); } };
  }

  /* Generic colour box: .field-box.color with swatch button, hex input, optional opacity.
     get() -> {hex, a}; set({hex,a}, live); commit(). */
  TC.colorBoxHTML = function ({ id, label, opacity }) {
    return `<div class="field-box color">
      <button type="button" class="sw-btn" aria-label="Pick ${esc(label)}" aria-haspopup="dialog" aria-expanded="false"><span class="sw"></span></button>
      <input ${id ? `id="${id}"` : ''} class="hex" spellcheck="false" autocomplete="off" aria-label="${esc(label)} hex">
      ${opacity ? `<span class="op"><input inputmode="numeric" autocomplete="off" aria-label="${esc(label)} opacity"><span aria-hidden="true">%</span></span>` : ''}
    </div>`;
  }
  TC.bindColorBox = function (box, { label, groups, opacity, get, set, commit }) {
    const btn = $(box, '.sw-btn'), sw = $(box, '.sw'), hexIn = $(box, '.hex'), opIn = opacity ? $(box, '.op input') : null;
    let picker = null;
    const render = () => {
      const { hex, a } = get();
      sw.style.setProperty('--c', rgba(hex, opacity ? a : 100));
      if (document.activeElement !== hexIn) hexIn.value = normHex(hex) || '';
      if (opIn && document.activeElement !== opIn) opIn.value = String(Math.round(a == null ? 100 : a));
      if (picker) picker.sync();
    };
    btn.addEventListener('click', () => {
      if (Pop.isOpenFor(btn)) { Pop.close(false); return; }
      picker = createPicker({
        label, groups, alpha: opacity, get,
        onInput: (hex, a, live) => { set({ hex, a }, live); sw.style.setProperty('--c', rgba(hex, opacity ? a : 100)); hexIn.value = hex; if (opIn) opIn.value = String(Math.round(a)); },
        onCommit: commit
      });
      Pop.open(btn, picker.el, { onClose: () => { picker = null; commit(); }, focus: '.pk-sv' });
    });
    hexIn.addEventListener('input', () => {
      hexIn.value = '#' + hexIn.value.replace(/[^0-9a-f]/gi, '').slice(0, 6).toUpperCase();
      const h = hexIn.value.length === 7 ? normHex(hexIn.value) : null;
      if (h) sw.style.setProperty('--c', rgba(h, opacity ? get().a : 100));
    });
    const commitHex = () => { const h = normHex(hexIn.value); if (h && h !== normHex(get().hex)) set({ hex: h, a: get().a }, false); hexIn.value = normHex(get().hex); render(); };
    hexIn.addEventListener('blur', commitHex);
    hexIn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); hexIn.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); hexIn.value = normHex(get().hex); hexIn.blur(); }
    });
    if (opIn) {
      const commitOp = () => { const n = parseFloat(opIn.value); if (Number.isFinite(n)) { const v = Math.round(clamp(n, 0, 100)); if (v !== get().a) set({ hex: get().hex, a: v }, false); } render(); };
      opIn.addEventListener('blur', commitOp);
      opIn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); opIn.blur(); }
        else if (e.key === 'Escape') { e.preventDefault(); opIn.value = String(get().a); opIn.blur(); }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const v = clamp((parseFloat(opIn.value) || 0) + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1), 0, 100); opIn.value = String(v); set({ hex: get().hex, a: v }, false); render(); }
      });
    }
    render();
    return { render };
  }

  /** colorField({key, label, groups = TC.brand, opacity=false, showLabel=true, lockable=false})
      value "#RRGGBB" (upper-case) or {hex, opacity} when opacity is on.
      lockable: a lock toggle next to the label; locks are view state (TC.isLocked(store, key)),
      respected by TC.randomPalette and presets that call TC.applyUnlocked. */
  TC.colorField = function ({ key, label, groups, opacity = false, showLabel = true, lockable = false }) {
    const id = nid('col');
    const lab = labelHTML(id, label, showLabel);
    const lock = lockable ? `<button type="button" class="ibtn xxs pk-lock" aria-pressed="false" aria-label="Lock ${esc(label)}" data-tip="Lock ${esc(label)}">${icon('unlock', 12)}</button>` : '';
    const head = lockable ? `<div class="frow">${lab || '<span></span>'}${lock}</div>` : lab;
    return `<div class="fld tc-color" data-tc="${TC.reg('color', { key, label, groups, opacity, lockable })}">${head}${TC.colorBoxHTML({ id, label, opacity })}</div>`;
  };
  TC.isLocked = (store, key) => !!store.uiGet('lock:' + key, false);
  TC.setLocked = (store, key, on) => store.uiSet('lock:' + key, !!on);
  /** applyUnlocked(store, values) — replace() with locked colour keys left alone (one undo step) */
  TC.applyUnlocked = (store, values, label) => { const v = {}; Object.keys(values).forEach((k) => { if (!TC.isLocked(store, k)) v[k] = values[k]; }); store.replace(v, label || 'preset'); };
  WIRE.color = (el, o, store) => {
    const groups = o.groups || TC.brand;
    store.rule(o.key, o.opacity ? { fields: { opacity: { min: 0, max: 100, step: 1 } } } : {});
    const read = () => { const v = store.get(o.key); return typeof v === 'string' ? { hex: v, a: 100 } : { hex: (v && v.hex) || '#000000', a: v && v.opacity != null ? v.opacity : 100 }; };
    const box = TC.bindColorBox($(el, '.field-box'), {
      label: o.label, groups, opacity: o.opacity, get: read,
      set: ({ hex, a }, live) => store.set(o.key, o.opacity ? { hex: normHex(hex), opacity: Math.round(a) } : normHex(hex), { live, origin: el }),
      commit: () => store.commit()
    });
    const lock = $(el, '.pk-lock');
    const paintLock = () => {
      if (!lock) return; const on = TC.isLocked(store, o.key), l = `${on ? 'Unlock' : 'Lock'} ${o.label}`;
      lock.setAttribute('aria-pressed', String(on)); lock.innerHTML = icon(on ? 'lock' : 'unlock', 12); lock.setAttribute('aria-label', l); lock.dataset.tip = l; TC.refreshTip(lock);
    };
    if (lock) lock.addEventListener('click', () => { TC.setLocked(store, o.key, !TC.isLocked(store, o.key)); paintLock(); });
    paintLock();
    watch(store, el, o.key, box.render);
    return box;
  };
  /* Two colour fields side by side (Toolcraft "Pair" grid, gap 10). */
  TC.colorPair = (a, b) => `<div class="tc-color-pair">${TC.colorField(a)}${TC.colorField(b)}</div>`;

})(window.TC = window.TC || {});
