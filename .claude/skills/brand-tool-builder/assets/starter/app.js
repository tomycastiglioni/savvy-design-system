/* ==========================================================================
   Starter: Savvy dot grid pattern generator.
   Shape of every tool: SWATCHES → DEF → SECTIONS (data) → store → panel →
   render (fast preview while dragging, sharp when idle) → export → presets.
   Build: python3 scripts/assemble.py --modules inputs,canvas,color,export,random \
            --title "Dot Grid" --app assets/starter/app.js -o assets/starter.html
   ========================================================================== */
(function () {
  'use strict';
  const { $ } = TC;

  /* ---- 1. Brand: copied from references/brands.md (never retype hex values) */
  const SWATCHES = [
    { name: 'Primary', c: [['White', '#FFFFFF'], ['Black', '#000000'], ['Vanilla', '#FFF8F1'], ['Ecru', '#C7BCA1'], ['Savvy Gold', '#8E7E57']] },
    { name: 'Secondary', c: [['Maroon', '#6B484D'], ['Deep Green', '#175242'], ['Deep Blue', '#095972'], ['Golden Yellow', '#D79F32'], ['Lavender', '#A98EB1'], ['Red', '#B63D35'], ['Orange', '#F19E70'], ['Bright Mauve', '#C06F74']] },
    { name: 'Web', c: [['Near Black', '#171615'], ['Deep Green Dark', '#08261E'], ['Light Teal', '#EEF7F4'], ['Teal', '#6AE9B8'], ['Ecru 10', '#FCFBF9'], ['Ecru 20', '#F5F2EC'], ['Ecru 30', '#EEEAE1'], ['Ecru 80', '#D2C9B4']] }
  ];
  TC.brand = TC.swatchGroups(SWATCHES);
  TC.setAccent('#CDF26B');   // UI accent: the interview's "UI accent color" (the only themeable part of the look)
  const GROUNDS = ['#000000', '#171615', '#08261E', '#175242', '#095972', '#6B484D', '#FFF8F1', '#F5F2EC'];   // brand rule: backgrounds

  /* ---- 2. Defaults: computed once, never rewritten at boot */
  const DEF = Object.freeze({
    ink: '#8E7E57', ground: '#FFF8F1',
    shape: 'circle', spacing: 36, dot: 45, stagger: false,
    size: '1080x1080', scale: 2
  });

  /* ---- 3. Panel as data */
  const SHAPES = [{ value: 'circle', label: 'Circle' }, { value: 'square', label: 'Square' }, { value: 'plus', label: 'Plus' }];
  const SIZES = TC.EXPORT_SIZES.slice(0, 5).map((s) => ({ value: s.value, label: s.label }));
  const PRESETS = {
    Classic: { ink: '#8E7E57', ground: '#FFF8F1', shape: 'circle', spacing: 36, dot: 45, stagger: false },
    Night: { ink: '#C7BCA1', ground: '#171615', shape: 'circle', spacing: 28, dot: 30, stagger: true },
    Field: { ink: '#6AE9B8', ground: '#08261E', shape: 'plus', spacing: 40, dot: 55, stagger: false },
    Tiles: { ink: '#095972', ground: '#F5F2EC', shape: 'square', spacing: 48, dot: 70, stagger: true }
  };
  const SECTIONS = [
    { title: 'Pattern', body: () => [
      TC.segmented({ key: 'shape', label: 'Shape', options: SHAPES }),
      TC.slider({ key: 'spacing', label: 'Spacing', min: 12, max: 120, step: 1, unit: 'px' }),
      TC.slider({ key: 'dot', label: 'Dot size', min: 5, max: 100, step: 1, unit: '%' }),
      TC.switchCtl({ key: 'stagger', label: 'Stagger rows' })
    ] },
    { title: 'Colors', body: () => [TC.colorPair({ key: 'ink', label: 'Ink', lockable: true }, { key: 'ground', label: 'Ground', lockable: true })] },
    { title: 'Presets', reset: false, body: () => [TC.actions({ label: 'Presets', showLabel: false, actions: Object.keys(PRESETS), columns: 2, group: 'preset' }), TC.button({ label: 'Shuffle colors', icon: 'shuffle', action: 'shuffle', full: true })] },
    { title: 'Artboard', body: () => [TC.select({ key: 'size', label: 'Size', options: SIZES }), TC.segmented({ key: 'scale', label: 'Export scale', options: TC.EXPORT_SCALES.slice(0, 3) })] }
  ];

  /* ---- 4. Store (undo/redo, persistence under a versioned key) + panel */
  const store = TC.createStore(DEF, { key: 'savvy-dot-grid', version: 1 });
  const footer = TC.button({ label: 'Export PNG', icon: 'download', action: 'png', variant: 'solid' }) + TC.button({ label: 'Export SVG', icon: 'download', action: 'svg' });
  TC.mount('#panel-mount', TC.panel({
    title: 'Dot Grid', footer,
    body: SECTIONS.map((s) => TC.section({ title: s.title, reset: s.reset, body: s.body().join('') })).join('')
  }));

  /* ---- 5. Canvas + artboard */
  const canvas = TC.createCanvas($('#canvas'), { world: $('#world') });
  const cv = document.createElement('canvas');
  const dims = () => TC.exportSize(store.get('size'));
  function syncArtboard() { const d = dims(); canvas.artboard('main', { w: d.w, h: d.h, label: `Dot grid · ${d.w} × ${d.h}` }).appendChild(cv); }

  /* ---- 6. Render: one draw function for preview, sharp and PNG export */
  function cells(S, w, h) {
    const out = [], sp = S.spacing, r = (sp * S.dot) / 200;
    for (let y = sp / 2, row = 0; y < h + sp; y += sp, row++) {
      const dx = S.stagger && row % 2 ? sp / 2 : 0;
      for (let x = sp / 2 - (dx ? sp : 0) + dx; x < w + sp; x += sp) out.push([x, y, r]);
    }
    return out;
  }
  function draw(ctx, w, h, S) {
    ctx.fillStyle = S.ground; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = S.ink;
    ctx.beginPath();
    cells(S, w, h).forEach(([x, y, r]) => {
      if (S.shape === 'circle') { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); }
      else if (S.shape === 'square') ctx.rect(x - r, y - r, r * 2, r * 2);
      else { const t = Math.max(1, r / 2.5); ctx.rect(x - r, y - t / 2, r * 2, t); ctx.rect(x - t / 2, y - r, t, r * 2); }
    });
    ctx.fill();
  }
  let sharpT = 0;
  function render(quality) {
    const d = dims(), S = store.all();
    const full = Math.min(2, (window.devicePixelRatio || 1) * Math.max(0.25, canvas.zoom / 100));
    const k = quality === 'fast' ? Math.min(1, 640 / Math.max(d.w, d.h)) : full;   // fast preview ≤ 640 px
    cv.width = Math.round(d.w * k); cv.height = Math.round(d.h * k);
    const ctx = cv.getContext('2d'); ctx.setTransform(k, 0, 0, k, 0, 0);
    draw(ctx, d.w, d.h, S);
    clearTimeout(sharpT);
    if (quality === 'fast') sharpT = setTimeout(() => render('sharp'), 180);
  }
  function svgString() {
    const d = dims(), S = store.all();
    const shapes = cells(S, d.w, d.h).map(([x, y, r]) => (S.shape === 'circle' ? `<circle cx="${+x.toFixed(2)}" cy="${+y.toFixed(2)}" r="${+r.toFixed(2)}"/>`
      : S.shape === 'square' ? `<rect x="${+(x - r).toFixed(2)}" y="${+(y - r).toFixed(2)}" width="${+(2 * r).toFixed(2)}" height="${+(2 * r).toFixed(2)}"/>`
        : (() => { const t = Math.max(1, r / 2.5); return `<path d="M${+(x - r).toFixed(2)} ${+(y - t / 2).toFixed(2)}h${+(2 * r).toFixed(2)}v${+t.toFixed(2)}h${+(-2 * r).toFixed(2)}zM${+(x - t / 2).toFixed(2)} ${+(y - r).toFixed(2)}h${+t.toFixed(2)}v${+(2 * r).toFixed(2)}h${+(-t).toFixed(2)}z"/>`; })())).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${d.w}" height="${d.h}" viewBox="0 0 ${d.w} ${d.h}"><defs><clipPath id="dg-clip"><rect width="${d.w}" height="${d.h}"/></clipPath></defs><rect width="${d.w}" height="${d.h}" fill="${S.ground}"/><g clip-path="url(#dg-clip)" fill="${S.ink}">${shapes}</g></svg>`;
  }

  /* ---- 7. Actions: export, presets, shuffle (brand-safe, respects locks) */
  async function exportPNG() {
    const d = dims(), k = store.get('scale'), c = document.createElement('canvas');
    c.width = d.w * k; c.height = d.h * k;
    const ctx = c.getContext('2d'); ctx.scale(k, k); draw(ctx, d.w, d.h, store.all());
    await TC.save({ filename: TC.fileName('savvy-dot-grid', 'png'), data: await TC.canvasToBlob(c) });
  }
  function shuffle() {
    const p = TC.randomPalette({
      slots: ['ink', { key: 'ground', from: ['Primary', 'Secondary', 'Web'] }], current: store.all(),
      locks: (k) => TC.isLocked(store, k),
      rules: [(q) => GROUNDS.includes(q.ground), TC.distinct(), TC.minContrast('ink', 'ground', 2), TC.maxFromGroup(SWATCHES, 'Secondary', 2)]
    });
    store.replace(p, 'shuffle');
  }
  const hooks = {
    onAction(value, group) {
      const btn = document.querySelector(`[data-action="${value}"]`);
      if (group === 'preset' && PRESETS[value]) { TC.applyUnlocked(store, PRESETS[value], 'preset'); TC.notify(`Preset: ${value}`); }
      else if (value === 'shuffle') shuffle();
      else if (value === 'png' || value === 'svg') {
        if (btn) btn.setAttribute('aria-busy', 'true');
        (value === 'png' ? exportPNG() : TC.save({ filename: TC.fileName('savvy-dot-grid', 'svg'), data: svgString() }))
          .catch((e) => TC.notify(e.message || 'Export failed', { error: true }))
          .finally(() => btn && btn.removeAttribute('aria-busy'));
      }
    }
  };

  /* ---- 8. Wire: every change goes through the store; render never fits or touches status */
  TC.wire(document.body, store, hooks);
  TC.bindHistoryKeys(store);
  TC.wireToolbar(TC.mount('#toolbar-mount', TC.toolbar()), { store, canvas });
  store.subscribe((key, source) => {
    if (key === 'size' || key === null) syncArtboard();   // artboard size change refits; undo keeps the view
    render(source === 'live' ? 'fast' : 'sharp');
  });
  let lastZoom = canvas.zoom;
  canvas.onChange(TC.debounce(() => { if (canvas.zoom !== lastZoom) { lastZoom = canvas.zoom; render('sharp'); } }, 350));   // sharpen to the zoom level
  syncArtboard();
  render('sharp');
})();
