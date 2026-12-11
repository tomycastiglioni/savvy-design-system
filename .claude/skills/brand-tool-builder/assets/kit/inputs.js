/* ==========================================================================
   brand-tool kit · inputs.js — slider (default/discrete/range/band/names),
   rangeInput, text, textPair, textarea, select, selectPair, segmented,
   switchCtl (toggle), checkbox, button, buttons, actions.
   Every control reads/writes the store passed to TC.wire; live drags use
   store.set(k, v, {live:true}) and one store.commit() on release.
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, snap, fmt, numbersIn, decimals } = TC;
  const opt = (o) => (o !== null && typeof o === 'object' ? o : { value: o, label: String(o) });
  const eq = (a, b) => String(a) === String(b);

  /* ================================================================ slider */
  function sliderMarkup(dataTc, o) {
    const lid = nid('sl');
    const valueEl = o.names
      ? `<span class="val static" aria-hidden="true"></span>`
      : `<input class="val" type="text" inputmode="decimal" spellcheck="false" autocomplete="off" aria-label="${esc(o.label)} value">`;
    return `<div class="fld sldf"${dataTc ? ` data-tc="${dataTc}"` : ''}>
  <div class="frow"><span class="lbl scrub" id="${lid}">${esc(o.label)}</span>${valueEl}</div>
  <div class="sld" data-variant="${o.names || o.variant === 'discrete' ? 'discrete' : 'continuous'}"><div class="sld-track"><div class="sld-fill"></div></div></div>
</div>`;
  }
  /** slider({key, label, min=0, max=100, step=1, unit, variant:'continuous'|'discrete', names, largeStep})
      Value: number (one thumb) or [a, b] (two thumbs: make DEF an array). names: value is one of the names.
      Drawn as a 36px bar: label + value chip above, neutral fill from the start (from 0 when min < 0 < max,
      between the thumbs for a range), tick lines on discrete stops. Thumbs are invisible but focusable. */
  TC.slider = (o) => sliderMarkup(TC.reg('slider', o), o);
  TC.sliderHTML = (o) => sliderMarkup(null, o);

  const measure = (list) => {
    const c = measure.c || (measure.c = document.createElement('canvas').getContext('2d'));
    c.font = '400 12px Inter, sans-serif';
    return Math.ceil(Math.max(...list.map((t) => c.measureText(t).width)));
  };

  /** bindSlider(el, o, io) — io: {get(), set(v, live), commit(), def()} */
  TC.bindSlider = function (el, o, io) {
    const names = o.names || null;
    const min = names ? 0 : (o.min ?? 0), max = names ? names.length - 1 : (o.max ?? 100), step = names ? 1 : (o.step ?? 1);
    const unit = o.unit || '';
    const discrete = !!names || o.variant === 'discrete';
    const large = o.largeStep ?? (discrete ? step : Math.max(step, snap((max - min) / 10, 0, max - min, step)));
    const sld = $(el, '.sld'), track = $(el, '.sld-track'), fill = $(el, '.sld-fill');
    const input = $(el, 'input.val'), staticVal = $(el, '.val.static'), lbl = $(el, '.lbl');
    const toIdx = (v) => (names ? Math.max(0, names.indexOf(v)) : Number(v));
    const read = () => [].concat(io.get()).map(toIdx).map((x) => (Number.isFinite(x) ? clamp(x, min, max) : min));
    let vals = read();
    const two = vals.length > 1;
    let raw = vals.slice();
    const bipolar = !two && min < 0 && max > 0;
    const p = (v) => (max === min ? 0 : clamp((v - min) / (max - min), 0, 1));
    const pct = (f) => `${+(f * 100).toFixed(4)}%`;
    const pos = (v) => pct(p(v));
    const label = () => (names ? names[vals[0]] : two ? (vals[0] === vals[1] ? fmt(vals[0], step, unit) : `${fmt(vals[0], step, unit)} – ${fmt(vals[1], step, unit)}`) : fmt(vals[0], step, unit));
    const out = (arr) => (names ? names[arr[0]] : two ? arr.slice() : arr[0]);

    const positions = Math.round((max - min) / step) + 1;
    if (discrete && positions <= 32) for (let i = 1; i < positions - 1; i++) track.insertAdjacentHTML('beforeend', `<span class="sld-mark" style="left:${(i * step * 100) / (max - min)}%"></span>`);
    sld.insertAdjacentHTML('beforeend', vals.map((v, i) => `<div class="sld-thumb" role="slider" tabindex="0" data-i="${i}" aria-orientation="horizontal" aria-label="${esc(two ? `${o.label} ${i ? 'end' : 'start'}` : o.label)}" aria-valuemin="${min}" aria-valuemax="${max}"></div>`).join(''));
    const thumbs = $$(el, '.sld-thumb');
    if (input) {
      const ends = [min, max].map((v) => fmt(v, step, unit));
      const ref = two ? [`${ends[0]} – ${ends[1]}`, `${ends[1]} – ${ends[1]}`] : ends;
      input.style.setProperty('--vw', `${Math.max(measure(ref), measure(['0000'])) + 2}px`);
    }

    function paint() {
      thumbs.forEach((t, i) => {
        t.style.left = pos(raw[i]);
        t.setAttribute('aria-valuenow', vals[i]);
        t.setAttribute('aria-valuetext', names ? names[vals[i]] : fmt(vals[i], step, unit));
      });
      /* fill: the bar from the start, from 0 (bipolar) or between the thumbs (range) */
      let a = 0, b = p(raw[0]);
      if (two) { a = p(raw[0]); b = p(raw[1]); } else if (bipolar) { a = p(Math.min(raw[0], 0)); b = p(Math.max(raw[0], 0)); }
      fill.style.left = pct(a); fill.style.width = pct(Math.max(0, b - a));
      if (staticVal) staticVal.textContent = label();
      if (input && document.activeElement !== input) input.value = label();
    }
    const normalize = (next, snapIt) => {
      let r = next.map((v) => clamp(Number(v), min, max));
      if (snapIt) r = r.map((v) => snap(v, min, max, step));
      if (two && r[0] > r[1]) r = [r[1], r[0]];
      return r;
    };
    function apply(next, { live = false, keepRaw = false } = {}) {
      const prev = vals.join();
      vals = next;
      if (!keepRaw) raw = vals.slice();
      paint();
      if (live && prev === vals.join()) return;
      io.set(out(vals), live);
    }

    /* pointer: press track = nearest thumb jumps; drag = no transition; dblclick a thumb = reset it */
    let drag = null, lastDown = null;
    const valueAt = (x) => { const r = sld.getBoundingClientRect(); return min + clamp((x - r.left) / (r.width || 1), 0, 1) * (max - min); };
    const isDouble = (e, i) => e.detail >= 2 || (!!lastDown && lastDown.i === i && e.timeStamp - lastDown.t <= 340 && Math.hypot(e.clientX - lastDown.x, e.clientY - lastDown.y) <= 6);
    function moveTo(i, v, live) {
      if (two) v = i === 0 ? Math.min(v, raw[1]) : Math.max(v, raw[0]);
      raw[i] = discrete ? v : snap(v, min, max, step);
      const next = vals.slice(); next[i] = snap(raw[i], min, max, step);
      apply(next, { live, keepRaw: true });
    }
    function resetThumb(i) {
      const d = io.def(); if (d == null) return;
      const da = [].concat(d).map(toIdx);
      const next = vals.slice(); next[i] = da[i] ?? da[0];
      apply(normalize(next, true));
    }
    sld.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const th = e.target.closest('.sld-thumb');
      const v = valueAt(e.clientX);
      let i = 0;
      if (th) i = Number(th.dataset.i);
      else if (two) { const d0 = Math.abs(v - raw[0]), d1 = Math.abs(v - raw[1]); i = d0 < d1 ? 0 : d1 < d0 ? 1 : v > raw[1] ? 1 : 0; }
      if (th && isDouble(e, i)) { lastDown = null; e.preventDefault(); resetThumb(i); return; }
      lastDown = th ? { i, t: e.timeStamp, x: e.clientX, y: e.clientY } : null;
      e.preventDefault();
      thumbs[i].focus({ preventScroll: true });
      try { sld.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      sld.classList.add('pressing');
      if (th) th.classList.add('active');
      drag = { i, offset: th ? v - raw[i] : 0, moved: false };
      if (!th) moveTo(i, v, true);
    });
    sld.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (!drag.moved) { drag.moved = true; sld.classList.add('dragging'); }
      moveTo(drag.i, valueAt(e.clientX) - drag.offset, true);
    });
    const end = () => {
      if (!drag) return;
      sld.classList.remove('pressing', 'dragging');
      thumbs.forEach((t) => t.classList.remove('active'));
      drag = null;
      const snapped = normalize(vals, true);
      if (snapped.join() !== vals.join()) apply(snapped, { live: true });
      raw = vals.slice(); paint();
      io.commit();
    };
    sld.addEventListener('pointerup', end);
    sld.addEventListener('pointercancel', end);
    sld.addEventListener('lostpointercapture', end);

    /* keyboard: Arrow = step, Shift+Arrow / PageUp/Down = large step, Home/End */
    thumbs.forEach((t, i) => t.addEventListener('keydown', (e) => {
      const k = e.key;
      let d = null, v;
      if (k === 'ArrowRight' || k === 'ArrowUp') d = e.shiftKey ? large : step;
      else if (k === 'ArrowLeft' || k === 'ArrowDown') d = e.shiftKey ? -large : -step;
      else if (k === 'PageUp') d = large;
      else if (k === 'PageDown') d = -large;
      if (d !== null) v = vals[i] + d;
      else if (k === 'Home') v = two && i === 1 ? vals[0] : min;
      else if (k === 'End') v = two && i === 0 ? vals[1] : max;
      else return;
      e.preventDefault();
      if (two) v = i === 0 ? Math.min(v, vals[1]) : Math.max(v, vals[0]);
      const next = vals.slice(); next[i] = snap(clamp(v, min, max), min, max, step);
      if (next.join() !== vals.join()) apply(next);
    }));

    /* scrub: drag the label (or the value) horizontally; Shift fine, Alt coarse */
    if (!two) {
      const scrubCfg = (onClick) => ({ get: () => vals[0], set: (v) => apply([v], { live: true }), commit: () => io.commit(), min, max, step, onClick });
      TC.scrub(lbl, scrubCfg());
      if (input) TC.scrub(input, scrubCfg(() => { input.focus(); input.select(); }));
    }

    /* value label: type; Enter/blur commit, Esc revert, ArrowUp/Down step (Shift = large) */
    if (input) {
      let original = '', cancelled = false;
      input.addEventListener('focus', () => { original = input.value; cancelled = false; input.select(); });
      if (two) input.addEventListener('pointerdown', (e) => { if (document.activeElement !== input) { e.preventDefault(); input.focus(); } });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
        else if (e.key === 'Escape') { e.preventDefault(); cancelled = true; input.value = original; input.blur(); }
        else if (!two && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault();
          const base = numbersIn(input.value)[0] ?? vals[0];
          const d = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? large : step);
          apply([snap(clamp(base + d, min, max), min, max, step)]);
          input.value = label(); input.select();
        }
      });
      input.addEventListener('blur', () => {
        if (!cancelled) {
          const n = numbersIn(input.value);
          let next = null;
          if (two && n.length) next = normalize([n[0], n[1] ?? n[0]], true);
          else if (!two && n.length) next = [snap(clamp(n[0], min, max), min, max, step)];
          if (next && next.join() !== vals.join()) apply(next);
        }
        input.value = label();
      });
    }
    paint();
    return { render() { if (drag) return; vals = read(); raw = vals.slice(); paint(); }, min, max, step };
  };

  TC.wirers.slider = (el, o, store) => {
    if (o.names) store.rule(o.key, { oneOf: o.names });
    else store.rule(o.key, { min: o.min ?? 0, max: o.max ?? 100, step: o.step ?? 1 });
    return TC.bindSlider(el, o, {
      get: () => store.get(o.key), def: () => store.defaults(o.key),
      set: (v, live) => store.set(o.key, v, { live, origin: el }), commit: () => store.commit()
    });
  };

  /* ================================================================ range (two text fields) */
  /** rangeInput({key, label, mono=true, full}) — value [start, end] (numbers or strings, as in DEF) */
  TC.rangeInput = function (o) {
    const cls = `field-box${o.mono === false ? '' : ' mono'}`;
    return `<div class="${o.full ? 'fld' : 'rng'}" role="group" aria-label="${esc(o.label)}" data-tc="${TC.reg('range', o)}">
  <span class="lbl">${esc(o.label)}</span><div class="pair"><input class="${cls}" type="text" spellcheck="false" aria-label="${esc(o.label)} start"><input class="${cls}" type="text" spellcheck="false" aria-label="${esc(o.label)} end"></div></div>`;
  };
  TC.wirers.range = (el, o, store) => {
    const ins = $$(el, 'input');
    const numeric = () => typeof (store.defaults(o.key) || [])[0] === 'number';
    const cur = () => [].concat(store.get(o.key) || ['', '']);
    const render = () => { const v = cur(); ins.forEach((inp, i) => { if (document.activeElement !== inp) inp.value = v[i] ?? ''; }); };
    const commit = () => {
      const d = store.defaults(o.key) || ['', ''];
      const v = ins.map((inp, i) => {
        const t = inp.value.trim();
        if (t === '') return d[i];
        if (numeric()) { const n = numbersIn(t)[0]; return Number.isFinite(n) ? n : cur()[i]; }
        return t;
      });
      if (!TC.same(v, cur())) store.set(o.key, v, { origin: el });
      render();
    };
    ins.forEach((inp) => {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); inp.blur(); }
        if (e.key === 'Escape') { e.preventDefault(); inp.value = cur()[ins.indexOf(inp)]; inp.blur(); }
      });
      inp.addEventListener('blur', commit);
    });
    if (o.full === undefined && cur().some((x) => String(x).length > 7)) el.className = 'fld';
    render();
    return { render };
  };

  /* ================================================================ text / textarea */
  /** text({key, label, placeholder, commit:'content'|'setting', mono, label:false})
      content: every keystroke updates the store (one undo step per edit); setting: commits on Enter/blur. */
  TC.text = function (o) {
    const id = nid('txt');
    return `<div class="fld" data-tc="${TC.reg('text', o)}">
  ${o.label === false ? '' : `<label class="lbl" for="${id}">${esc(o.label)}</label>`}<input id="${id}" class="field-box${o.mono ? ' mono' : ''}" type="text" spellcheck="false" autocomplete="off"${o.placeholder ? ` placeholder="${esc(o.placeholder)}"` : ''}${o.label === false ? ` aria-label="${esc(o.ariaLabel || o.key)}"` : ''}${o.maxLength ? ` maxlength="${o.maxLength}"` : ''}>
</div>`;
  };
  TC.textPair = (a, b) => `<div class="grid2">${TC.text(a)}${TC.text(b)}</div>`;
  /** textarea({key, label, placeholder, code}) — multiline (sans) or code (mono); max 12 visible lines. ⌘/Ctrl+Enter commits. */
  TC.textarea = function (o) {
    const id = nid('ta');
    return `<div class="fld" data-tc="${TC.reg('textarea', o)}">
  <label class="lbl" for="${id}">${esc(o.label)}</label><textarea id="${id}" class="field-box${o.code ? ' code' : ''}" spellcheck="${o.code ? 'false' : 'true'}" rows="3"${o.placeholder ? ` placeholder="${esc(o.placeholder)}"` : ''}></textarea>
</div>`;
  };
  function wireText(el, o, store) {
    const inp = $(el, 'input, textarea');
    const multi = inp.tagName === 'TEXTAREA';
    const setting = o.commit === 'setting';
    let before = '';
    const render = () => { if (document.activeElement !== inp) inp.value = store.get(o.key) ?? ''; };
    inp.addEventListener('focus', () => { before = store.get(o.key) ?? ''; });
    inp.addEventListener('input', () => { if (!setting) store.set(o.key, inp.value, { live: true, origin: el }); });
    const commit = () => {
      if (setting) {
        let v = inp.value;
        if (!multi && v.trim() === '') v = store.defaults(o.key) ?? '';
        if (v !== store.get(o.key)) store.set(o.key, v, { origin: el });
      } else store.commit();
      render();
    };
    inp.addEventListener('blur', commit);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); if (setting) inp.value = store.get(o.key) ?? ''; else if (inp.value !== before) { inp.value = before; store.set(o.key, before, { live: true, origin: el }); } inp.blur(); }
      else if (e.key === 'Enter' && (!multi || e.metaKey || e.ctrlKey)) { e.preventDefault(); inp.blur(); }
    });
    render();
    return { render };
  }
  TC.wirers.text = wireText;
  TC.wirers.textarea = wireText;

  /* ================================================================ select (custom listbox) */
  /** select({key, label, options:[value | {value, label}], label:false}) — value keeps the option's type */
  TC.select = function (o) {
    const id = nid('sel');
    return `<div class="fld" data-tc="${TC.reg('select', o)}">
  ${o.label === false ? '' : `<span class="lbl" id="${id}-l">${esc(o.label)}</span>`}<button type="button" class="sel" id="${id}" aria-haspopup="listbox" aria-expanded="false"${o.label === false ? ` aria-label="${esc(o.ariaLabel || o.key)}"` : ` aria-labelledby="${id}-l ${id}"`}><span class="sel-val"></span>${TC.icon('chevronDown')}</button>
</div>`;
  };
  TC.selectPair = (a, b) => `<div class="grid2">${TC.select(a)}${TC.select(b)}</div>`;
  let openMenu = null;
  function closeMenu(focusTrigger) {
    if (!openMenu) return;
    const { menu, trigger, cleanup } = openMenu;
    openMenu = null; cleanup();
    trigger.setAttribute('aria-expanded', 'false'); trigger.removeAttribute('aria-controls');
    menu.remove();
    if (focusTrigger) trigger.focus();
  }
  TC.closeMenu = closeMenu;
  TC.wirers.select = (el, o, store) => {
    const trigger = $(el, '.sel'), valEl = $(el, '.sel-val');
    const options = o.options.map(opt);
    store.rule(o.key, { oneOf: options.map((x) => String(x.value)) });
    const wide = options.some((x) => String(x.label).length >= 32);
    const curIdx = () => Math.max(0, options.findIndex((x) => eq(x.value, store.get(o.key))));
    const render = () => { const c = options[curIdx()]; valEl.textContent = c.label; valEl.title = c.label; };
    const choose = (i) => { if (!eq(options[i].value, store.get(o.key))) store.set(o.key, options[i].value, { origin: el }); render(); };
    function open(viaKeyboard) {
      closeMenu();
      const id = nid('lb');
      const menu = document.createElement('div');
      menu.className = 'menu'; menu.id = id; menu.tabIndex = -1;
      menu.setAttribute('role', 'listbox');
      menu.setAttribute('aria-labelledby', (trigger.getAttribute('aria-labelledby') || trigger.id).split(' ')[0]);
      const cur = curIdx();
      menu.innerHTML = options.map((x, i) => `<div role="option" id="${id}-${i}" aria-selected="${i === cur}" data-i="${i}" title="${esc(x.label)}"><span>${esc(x.label)}</span>${TC.icon('check')}</div>`).join('');
      document.body.appendChild(menu);
      const items = [...menu.children];
      let active = cur;
      const setActive = (i, scroll, show = true) => {
        active = clamp(i, 0, items.length - 1);
        if (!show) { items[active].scrollIntoView({ block: 'nearest' }); return; }
        items.forEach((it, j) => it.classList.toggle('active', j === active));
        menu.setAttribute('aria-activedescendant', items[active].id);
        if (scroll) items[active].scrollIntoView({ block: 'nearest' });
      };
      const place = () => {
        const r = trigger.getBoundingClientRect(), fieldW = el.getBoundingClientRect().width;
        menu.style.minWidth = `${Math.max(128, r.width)}px`;
        if (wide) menu.style.maxWidth = `${fieldW}px`;
        const below = innerHeight - r.bottom - 8, above = r.top - 8;
        const up = below < Math.min(menu.scrollHeight, 200) && above > below;
        menu.style.maxHeight = `${Math.max(80, (up ? above : below) - 4)}px`;
        const w = menu.offsetWidth;
        menu.style.left = `${clamp(r.right - w, 8, innerWidth - w - 8)}px`;
        menu.style.top = up ? `${r.top - 4 - menu.offsetHeight}px` : `${r.bottom + 4}px`;
        menu.style.setProperty('--origin', up ? 'bottom right' : 'top right');
      };
      place();
      setActive(active, true, !!viaKeyboard);
      trigger.setAttribute('aria-expanded', 'true'); trigger.setAttribute('aria-controls', id);
      menu.focus({ preventScroll: true });
      let typed = '', typedAt = 0;
      const pick = (i) => { choose(i); closeMenu(true); };
      menu.addEventListener('pointermove', (e) => { const it = e.target.closest('[role=option]'); if (it) setActive(Number(it.dataset.i)); });
      menu.addEventListener('click', (e) => { const it = e.target.closest('[role=option]'); if (it) pick(Number(it.dataset.i)); });
      menu.addEventListener('keydown', (e) => {
        const k = e.key;
        if (k === 'ArrowDown') { e.preventDefault(); setActive(active + 1, true); }
        else if (k === 'ArrowUp') { e.preventDefault(); setActive(active - 1, true); }
        else if (k === 'Home') { e.preventDefault(); setActive(0, true); }
        else if (k === 'End') { e.preventDefault(); setActive(items.length - 1, true); }
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(active); }
        else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
        else if (k === 'Tab') closeMenu(false);
        else if (k.length === 1) {
          typed = e.timeStamp - typedAt > 600 ? k.toLowerCase() : typed + k.toLowerCase(); typedAt = e.timeStamp;
          const hit = options.findIndex((x) => String(x.label).toLowerCase().startsWith(typed));
          if (hit >= 0) setActive(hit, true);
        }
      });
      const outside = (e) => { if (!menu.contains(e.target) && !trigger.contains(e.target)) closeMenu(false); };
      const onScroll = (e) => { if (!menu.contains(e.target)) closeMenu(false); };
      document.addEventListener('pointerdown', outside, true);
      addEventListener('scroll', onScroll, true);
      addEventListener('resize', place);
      openMenu = { menu, trigger, cleanup: () => { document.removeEventListener('pointerdown', outside, true); removeEventListener('scroll', onScroll, true); removeEventListener('resize', place); } };
    }
    trigger.addEventListener('click', () => (openMenu && openMenu.trigger === trigger ? closeMenu(true) : open(false)));
    trigger.addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(true); } });
    render();
    return { render };
  };

  /* ================================================================ segmented */
  /** segmented({key, label, options:[value | {value, label, color}], variant:'default'|'dots'|'chips'})
      default/dots: ≤ 4 options, labels ≤ 9 chars, on one recessed track; selected = accent pill.
      chips: separate keys for 5–6 short options (aspect ratios, sizes). */
  TC.segHTML = function (label, options, value, variant, labelledBy) {
    const opts = options.map(opt);
    const dots = variant === true || variant === 'dots';
    return `<div class="seg${dots ? ' dots' : variant === 'chips' ? ' chips' : ''}" role="radiogroup" ${labelledBy ? `aria-labelledby="${labelledBy}"` : `aria-label="${esc(label)}"`}>${opts.map((x) => `<button type="button" role="radio" data-v="${esc(x.value)}" aria-checked="${eq(x.value, value)}" tabindex="${eq(x.value, value) ? 0 : -1}">${dots ? `<span class="dot" aria-hidden="true"${x.color ? ` style="background:${esc(x.color)}"` : ''}></span>` : ''}${esc(x.label)}</button>`).join('')}</div>`;
  };
  /** bindSeg(seg, onPick) -> setter(value) */
  TC.bindSeg = function (seg, onPick) {
    const btns = () => $$(seg, 'button[data-v]');
    seg.addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (b) onPick(b.dataset.v); });
    seg.addEventListener('keydown', (e) => {
      const bs = btns(), i = bs.indexOf(document.activeElement); if (i < 0) return;
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      const j = d ? (i + d + bs.length) % bs.length : e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault(); bs[j].focus(); onPick(bs[j].dataset.v);
    });
    return (v) => btns().forEach((b) => { const on = eq(b.dataset.v, v); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  };
  TC.segmented = function (o) {
    const lid = nid('seg');
    return `<div class="fld" data-tc="${TC.reg('segmented', o)}"><span class="lbl" id="${lid}">${esc(o.label)}</span>${TC.segHTML(o.label, o.options, null, o.variant, lid)}</div>`;
  };
  TC.wirers.segmented = (el, o, store) => {
    const options = o.options.map(opt);
    store.rule(o.key, { oneOf: options.map((x) => String(x.value)) });
    const setSeg = TC.bindSeg($(el, '.seg'), (v) => { const x = options.find((q) => eq(q.value, v)); if (x && !eq(x.value, store.get(o.key))) store.set(o.key, x.value, { origin: el }); render(); });
    const render = () => setSeg(store.get(o.key));
    render();
    return { render };
  };

  /* ================================================================ switch / checkbox */
  function toggleRow(kind, o) {
    const id = nid(kind);
    return `<div class="tog" data-tc="${TC.reg('toggle', o)}"><button type="button" id="${id}" class="${kind === 'switch' ? 'switch' : 'chk'}" role="${kind}" aria-checked="false">${kind === 'switch' ? '<span></span>' : TC.icon('check')}</button><label class="lbl strong" for="${id}">${esc(o.label)}</label></div>`;
  }
  /** switchCtl({key, label}) — boolean. Label names the thing ("Grain"), never "Enable grain". */
  TC.switchCtl = (o) => toggleRow('switch', o);
  TC.toggle = TC.switchCtl;
  /** checkbox({key, label}) — boolean; use for options in a list, switch for an on/off setting */
  TC.checkbox = (o) => toggleRow('checkbox', o);
  TC.wirers.toggle = (el, o, store) => {
    const btn = $(el, 'button');
    const render = () => btn.setAttribute('aria-checked', String(!!store.get(o.key)));
    btn.addEventListener('click', () => { store.set(o.key, !store.get(o.key), { origin: el }); render(); });
    render();
    return { render };
  };

  /* ================================================================ buttons / actions */
  const actIcon = (a) => (a.icon ? (TC.P[a.icon] ? TC.icon(a.icon, 12) : a.icon) : '');
  /** button({label, icon, action, variant:'solid'|'ghost'|'', size:'sm', full}) — click fires hooks.onAction(action, 'button') */
  TC.button = (o) => `<button type="button" class="btn${o.variant ? ' ' + o.variant : ''}${o.size === 'sm' ? ' sm' : ''}${o.full ? ' full' : ''}" data-action="${esc(o.action || o.label)}"${o.tip ? ` data-tip="${esc(o.tip)}"` : ''}>${o.icon ? TC.icon(o.icon, o.size === 'sm' ? 12 : 14) : ''}<span>${esc(o.label)}</span></button>`;
  /** buttons({buttons:[{value, label, icon, primary}], group}) — a row of full-height buttons */
  TC.buttons = function ({ buttons = [], group = 'buttons' }) {
    return `<div data-tc="${TC.reg('actions', { label: group, acts: buttons, group })}" class="tc-btnrow">${buttons.map((b) => `<button type="button" class="btn${b.primary ? ' solid' : ''}" data-v="${esc(b.value)}">${actIcon(b)}<span>${esc(b.label)}</span></button>`).join('')}</div>`;
  };
  /** actions({label, actions:[value | {value, label, icon}], columns, showLabels=true, showLabel=true, group})
      2 columns by default; an odd last button stays left; > 4 rows switch to prev / select / next navigation. */
  TC.actions = function ({ label = 'Actions', actions = [], columns, showLabels = true, showLabel = true, group }) {
    const acts = actions.map((a) => (typeof a === 'string' ? { value: a, label: a } : a));
    const cols = columns || (acts.length === 1 ? 1 : 2), nav = Math.ceil(acts.length / cols) > 4;
    const id = TC.reg('actions', { label, acts, group: group || label });
    const cls = columns ? `c${columns}` : acts.length === 1 ? 'c1 half' : 'c2';
    const lid = nid('ac');
    const body = nav
      ? `<div class="tc-acts-nav"><button type="button" class="ibtn" data-nav="-1" aria-label="Previous ${esc(label)}">${TC.icon('chevronLeft')}</button><select class="tc-sel" aria-labelledby="${lid}"><option value="" hidden>${esc(label)}…</option>${acts.map((a) => `<option value="${esc(a.value)}">${esc(a.label)}</option>`).join('')}</select><button type="button" class="ibtn" data-nav="1" aria-label="Next ${esc(label)}">${TC.icon('chevronRight')}</button></div>`
      : `<div class="tc-acts ${cls}" role="group" aria-labelledby="${lid}">${acts.map((a) => `<button type="button" class="btn sm" data-v="${esc(a.value)}"${showLabels ? '' : ` aria-label="${esc(a.label)}" data-tip="${esc(a.label)}"`}>${actIcon(a)}${showLabels ? `<span>${esc(a.label)}</span>` : ''}</button>`).join('')}</div>`;
    return `<div class="fld" data-tc="${id}">${showLabel ? `<span class="lbl" id="${lid}">${esc(label)}</span>` : `<span id="${lid}" class="tc-sr">${esc(label)}</span>`}${body}</div>`;
  };
  TC.wirers.actions = (el, o, store, hooks) => {
    let last = -1;
    const sel = $(el, 'select');
    const run = (i) => { const a = o.acts[i]; if (!a) return; last = i; if (sel) sel.value = a.value; TC.action(el, a.value, o.group, hooks); };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]'); if (b) run(o.acts.findIndex((a) => eq(a.value, b.dataset.v)));
      const n = e.target.closest('[data-nav]'); if (n) run((last + Number(n.dataset.nav) + o.acts.length) % o.acts.length);
    });
    if (sel) sel.addEventListener('change', () => run(o.acts.findIndex((a) => eq(a.value, sel.value))));
    return { keys: [], noWatch: true };
  };
  /* plain buttons made with TC.button: delegated once per wired root */
  TC.rootWirers.push((root, store, hooks) => {
    if (root._tcActions) return; root._tcActions = true;
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-action]');
      if (b && root.contains(b)) TC.action(b, b.dataset.action, 'button', hooks);
    });
  });
  TC._decimals = decimals;
})(window.TC = window.TC || {});
