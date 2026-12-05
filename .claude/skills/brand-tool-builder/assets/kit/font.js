/* ==========================================================================
   brand-tool kit · font.js — fontField: family picker (Google fonts + uploaded fonts), weight, size, tracking, leading, case.
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, round, clone, same, isEditable, normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, drag, icon } = TC;
  const Pop = TC.popover, WIRE = TC.portWirers, watch = TC.watchOther, labelHTML = TC.labelHTML, segHTML = TC.segHTML, bindSeg = TC.bindSeg;
  const titleCase = (s) => s.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
  /* ========================================================================
     FONT PICKER: font popover (search, category tabs, list, spacing/leading
     steps, upload), weight, size, case, colour+opacity.
     ======================================================================== */
  TC.fonts = [
    ['Inter', 'sans-serif', '100..900'], ['DM Sans', 'sans-serif', '100..900'], ['Manrope', 'sans-serif', '200..800'], ['Plus Jakarta Sans', 'sans-serif', '200..800'],
    ['Space Grotesk', 'sans-serif', '300..700'], ['Work Sans', 'sans-serif', '100..900'], ['Outfit', 'sans-serif', '100..900'], ['Sora', 'sans-serif', '100..800'],
    ['IBM Plex Sans', 'sans-serif', '100;200;300;400;500;600;700'], ['Poppins', 'sans-serif', '100;200;300;400;500;600;700;800;900'],
    ['Playfair Display', 'serif', '400..900'], ['Fraunces', 'serif', '100..900'], ['DM Serif Display', 'serif', '400'], ['Instrument Serif', 'serif', '400'],
    ['Libre Baskerville', 'serif', '400;700'], ['Lora', 'serif', '400..700'], ['EB Garamond', 'serif', '400..800'],
    ['Bebas Neue', 'display', '400'], ['Anton', 'display', '400'], ['Archivo Black', 'display', '400'], ['Syne', 'display', '400..800'], ['Unbounded', 'display', '200..900'],
    ['JetBrains Mono', 'monospace', '100..800'], ['IBM Plex Mono', 'monospace', '100;200;300;400;500;600;700'], ['Space Mono', 'monospace', '400;700'], ['DM Mono', 'monospace', '300;400;500'],
    ['Caveat', 'handwriting', '400..700'], ['Pacifico', 'handwriting', '400'], ['Dancing Script', 'handwriting', '400..700']
  ].map(([family, cat, w]) => ({ family, cat, w }));
  const FONT_CATS = [['all', 'All'], ['sans-serif', 'Sans'], ['serif', 'Serif'], ['display', 'Display'], ['monospace', 'Mono'], ['handwriting', 'Script'], ['uploaded', 'Yours']];
  const SPACING = [['tightest', 'Tightest', -0.1], ['tighter', 'Tighter', -0.05], ['tight', 'Tight', -0.025], ['normal', 'Normal', 0], ['wide', 'Wide', 0.025], ['wider', 'Wider', 0.05], ['widest', 'Widest', 0.1]];
  const LEADING = [['none', 'None', 1], ['tight', 'Tight', 1.25], ['snug', 'Snug', 1.375], ['normal', 'Normal', 1.5], ['relaxed', 'Relaxed', 1.625], ['spacious', 'Spacious', 1.75], ['loose', 'Loose', 2]];
  const CASES = [['original', 'As typed'], ['uppercase', 'Uppercase'], ['lowercase', 'Lowercase'], ['capitalize', 'Capitalize'], ['titleCase', 'Title Case']];
  const fontWeights = (f) => { if (!f) return ['400']; if (f.w.includes('..')) { const [a, b] = f.w.split('..').map(Number); const out = []; for (let w = Math.ceil(a / 100) * 100; w <= b; w += 100) out.push(String(w)); return out; } return f.w.split(';'); };
  const fallback = (cat) => ({ serif: 'serif', monospace: 'monospace', handwriting: 'cursive', display: 'sans-serif' }[cat] || 'sans-serif');
  const cssFamily = (f) => `"${f.family}", ${fallback(f.cat)}`;
  const loadedFontCss = new Set();
  /* One css2 request for many families. Only @font-face rules download here;
     font files load when text actually uses them. */
  TC.loadGoogleFonts = function (fonts) {
    const todo = fonts.filter((f) => f.cat !== 'uploaded' && !loadedFontCss.has(f.family));
    if (!todo.length) return;
    todo.forEach((f) => loadedFontCss.add(f.family));
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?' + todo.map((f) => `family=${encodeURIComponent(f.family).replace(/%20/g, '+')}:wght@${f.w}`).join('&') + '&display=swap';
    document.head.appendChild(link);
  };
  TC.fontCSS = function (v) {
    const f = TC.fonts.find((x) => x.family === v.family) || { family: v.family, cat: 'sans-serif' };
    return {
      fontFamily: cssFamily(f), fontWeight: v.weight, fontSize: v.size + 'px',
      letterSpacing: ((SPACING.find((s) => s[0] === v.letterSpacing) || SPACING[3])[2]) + 'em',
      lineHeight: String((LEADING.find((s) => s[0] === v.lineHeight) || LEADING[3])[2]),
      textTransform: { uppercase: 'uppercase', lowercase: 'lowercase', capitalize: 'capitalize' }[v.case] || 'none',
      color: rgba(v.color || '#FFFFFF', v.opacity == null ? 100 : v.opacity)
    };
  };
  TC.applyCase = (text, c) => (c === 'titleCase' ? String(text).toLowerCase().replace(/\b([a-z])([a-z]*)/g, (m, a, b, i, s) => (i > 0 && /^(a|an|and|the|of|in|on|to|for|or|by)$/.test(a + b) ? a + b : a.toUpperCase() + b)) : text);
  TC.fontField = function ({ key, label = 'Font', fonts }) {
    const id = TC.reg('font', { key, label, fonts }), wid = nid('fw'), sid = nid('fs'), cid = nid('fc'), tid = nid('ft');
    return `<div class="tc-font" data-tc="${id}">
      <div class="ft-row">
        <div class="fld"><label class="lbl" id="${tid}-l">${esc(label)}</label><button type="button" class="ft-trigger" id="${tid}" aria-haspopup="dialog" aria-expanded="false" aria-labelledby="${tid}-l ${tid}"><span class="ft-name">Inter</span>${icon('chevronDown', 12)}</button></div>
        <div class="fld"><label class="lbl" for="${wid}">Weight</label><select id="${wid}" class="tc-sel ft-weight"></select></div>
      </div>
      <div class="ft-row">
        <div class="fld"><label class="lbl" for="${sid}">Size</label><input id="${sid}" class="tc-in ft-size" inputmode="numeric" autocomplete="off"></div>
        <div class="fld"><label class="lbl" for="${cid}">Case</label><select id="${cid}" class="tc-sel ft-case">${CASES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
      </div>
      <div class="fld"><label class="lbl">Color</label>${TC.colorBoxHTML({ label: `${label} color`, opacity: true })}</div>
    </div>`;
  };
  WIRE.font = (el, o, store) => {
    const fonts = o.fonts || TC.fonts;
    const trig = $(el, '.ft-trigger'), nameEl = $(el, '.ft-name'), wSel = $(el, '.ft-weight'), size = $(el, '.ft-size'), caseSel = $(el, '.ft-case');
    const def = { family: 'Inter', weight: '400', size: 16, case: 'original', letterSpacing: 'normal', lineHeight: 'normal', color: '#FFFFFF', opacity: 100 };
    const val = () => Object.assign({}, def, store.get(o.key));
    const put = (patch, live) => { store.set(o.key, Object.assign({}, val(), patch), { live, origin: el }); render(); };
    const find = (fam) => fonts.find((f) => f.family === fam);
    const color = TC.bindColorBox($(el, '.field-box'), { label: `${o.label} color`, opacity: true, get: () => ({ hex: val().color, a: val().opacity }), set: ({ hex, a }, live) => put({ color: hex, opacity: Math.round(a) }, live), commit: () => store.commit() });
    function render() {
      const v = val(), f = find(v.family) || { family: v.family, cat: 'sans-serif', w: '400' };
      nameEl.textContent = f.family; nameEl.style.fontFamily = cssFamily(f); nameEl.style.fontWeight = v.weight; trig.title = f.family;
      TC.loadGoogleFonts([f]);
      const ws = fontWeights(f);
      wSel.innerHTML = ws.map((w) => `<option value="${w}">${w}</option>`).join(''); wSel.value = ws.includes(String(v.weight)) ? String(v.weight) : ws[0]; wSel.disabled = ws.length <= 1;
      if (document.activeElement !== size) size.value = String(v.size);
      caseSel.value = v.case; color.render();
    }
    const nearestWeight = (f, w) => { const ws = fontWeights(f).map(Number); return String(ws.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a), ws[0])); };
    wSel.addEventListener('change', () => put({ weight: wSel.value }, false));
    caseSel.addEventListener('change', () => put({ case: caseSel.value }, false));
    const commitSize = () => { const n = parseFloat(size.value); put({ size: size.value.trim() === '' ? def.size : Math.max(1, Math.round(Number.isFinite(n) ? n : val().size)) }, false); };
    size.addEventListener('blur', commitSize);
    size.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); size.blur(); }
      else if (e.key === 'Escape') { e.preventDefault(); size.value = String(val().size); size.blur(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); put({ size: Math.max(1, val().size + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1)) }, false); }
    });
    // ---- popover
    let cat = 'all', q = '', activeIdx = -1, pop = null;
    function open() {
      const listId = nid('fl');
      pop = document.createElement('div');
      pop.className = 'tc-pop tc-fontpop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', `${o.label} picker`);
      pop.innerHTML = `<div class="fp-search">${icon('search', 16)}<input type="text" role="combobox" aria-expanded="true" aria-controls="${listId}" aria-autocomplete="list" aria-label="Find font" placeholder="Find font" autocomplete="off" spellcheck="false"></div>
        <div class="fp-cats" role="group" aria-label="Font category"></div>
        <div class="fp-list" id="${listId}" role="listbox" aria-label="Fonts" tabindex="-1"></div>
        <div class="fp-foot">
          <div class="fp-step" title="Letter spacing">${icon('tracking', 16)}<input class="tc-range" type="range" min="0" max="6" step="1" aria-label="Letter spacing" data-k="letterSpacing"></div>
          <div class="fp-step" title="Line height">${icon('leading', 16)}<input class="tc-range" type="range" min="0" max="6" step="1" aria-label="Line height" data-k="lineHeight"></div>
        </div>
        <div class="fp-upload"><span>Brand font file</span><button type="button" class="btn sm fp-up">${icon('upload', 12)}Upload font</button><input type="file" hidden accept=".ttf,.otf,.woff,.woff2,font/*"></div>`;
      const search = $(pop, 'input[role=combobox]'), list = $(pop, '.fp-list'), cats = $(pop, '.fp-cats');
      TC.loadGoogleFonts(fonts);
      const filtered = () => fonts.filter((f) => (cat === 'all' || f.cat === cat) && f.family.toLowerCase().includes(q.trim().toLowerCase()));
      function drawCats() { cats.innerHTML = FONT_CATS.filter(([c]) => c !== 'uploaded' || fonts.some((f) => f.cat === 'uploaded')).map(([c, l]) => `<button type="button" data-c="${c}" aria-pressed="${c === cat}">${l}</button>`).join(''); }
      function drawList(scrollSel) {
        const fs = filtered(), cur = val().family;
        list.innerHTML = fs.length ? fs.map((f, i) => `<div class="fp-opt${i === activeIdx ? ' active' : ''}" role="option" id="${listId}-${i}" data-f="${esc(f.family)}" aria-selected="${f.family === cur}"><span style="font-family:${esc(cssFamily(f))}">${esc(f.family)}</span>${f.family === cur ? icon('check', 14) : ''}</div>`).join('') : '<div class="fp-empty">No fonts match your search.</div>';
        search.setAttribute('aria-activedescendant', activeIdx >= 0 && fs[activeIdx] ? `${listId}-${activeIdx}` : '');
        if (scrollSel) { const s = $(list, '[aria-selected=true]'); if (s) s.scrollIntoView({ block: 'center' }); }
        const a = $(list, '.fp-opt.active'); if (a) a.scrollIntoView({ block: 'nearest' });
      }
      const choose = (fam) => { const f = find(fam); if (!f) return; put({ family: f.family, weight: nearestWeight(f, +val().weight) }, false); drawList(false); };
      const preview = (fam) => el.dispatchEvent(new CustomEvent('tc-font-preview', { bubbles: true, detail: { key: o.key, family: fam } }));
      search.addEventListener('input', () => { q = search.value; activeIdx = filtered().length ? 0 : -1; drawList(false); });
      search.addEventListener('keydown', (e) => {
        const fs = filtered();
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); activeIdx = clamp(activeIdx + (e.key === 'ArrowDown' ? 1 : -1), 0, fs.length - 1); drawList(false); if (fs[activeIdx]) preview(fs[activeIdx].family); }
        else if (e.key === 'Enter') { e.preventDefault(); if (fs[activeIdx]) choose(fs[activeIdx].family); }
        else if (e.key === 'Tab' && !e.shiftKey) { /* move to categories */ }
      });
      cats.addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (!b) return; cat = b.dataset.c; activeIdx = -1; drawCats(); drawList(false); list.scrollTop = 0; });
      list.addEventListener('click', (e) => { const op = e.target.closest('.fp-opt'); if (op) choose(op.dataset.f); });
      list.addEventListener('mouseover', (e) => { const op = e.target.closest('.fp-opt'); if (op) preview(op.dataset.f); });
      list.addEventListener('mouseleave', () => preview(null));
      $$(pop, '.fp-step input').forEach((r) => {
        const steps = r.dataset.k === 'letterSpacing' ? SPACING : LEADING;
        r.value = String(Math.max(0, steps.findIndex((s) => s[0] === val()[r.dataset.k]))); TC.paintRange(r);
        r.setAttribute('aria-valuetext', steps[+r.value][1]);
        r.addEventListener('input', () => { TC.paintRange(r); r.setAttribute('aria-valuetext', steps[+r.value][1]); r.title = steps[+r.value][1]; put({ [r.dataset.k]: steps[+r.value][0] }, true); });
        r.addEventListener('change', () => store.commit());
      });
      const fileIn = $(pop, 'input[type=file]');
      $(pop, '.fp-up').addEventListener('click', () => fileIn.click());
      fileIn.addEventListener('change', async () => {
        const file = fileIn.files && fileIn.files[0]; if (!file) return;
        const family = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        try {
          const face = new FontFace(family, await file.arrayBuffer());
          await face.load(); document.fonts.add(face);
          if (!find(family)) fonts.push({ family, cat: 'uploaded', w: '400' });
          cat = 'uploaded'; drawCats(); choose(family);
        } catch (err) { $(pop, '.fp-upload span').textContent = 'Could not read that font file'; }
        fileIn.value = '';
      });
      drawCats(); drawList(true);
      Pop.open(trig, pop, { anchor: $(el, '.ft-row'), width: $(el, '.ft-row').offsetWidth, focus: search, onClose: () => { preview(null); pop = null; } });
    }
    trig.addEventListener('click', () => { if (Pop.isOpenFor(trig)) Pop.close(false); else open(); });
    render(); watch(store, el, o.key, render);
    return { render };
  };

})(window.TC = window.TC || {});
