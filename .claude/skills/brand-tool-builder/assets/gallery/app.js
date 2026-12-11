/* ==========================================================================
   Gallery: every kit component and variant, wired to one store.
   Right panel = core inputs; left panel = advanced controls.
   Build: python3 scripts/assemble.py --modules inputs,canvas,color,palette,gradient,curves,mixer,font,vector,anchor,media,collection,layers,xfer,export,random \
            --title "Kit gallery" --app assets/gallery/app.js -o assets/gallery.html
   ========================================================================== */
(function () {
  'use strict';
  const { $ } = TC;
  const SWATCHES = [
    { name: 'Primary', c: [['White', '#FFFFFF'], ['Black', '#000000'], ['Vanilla', '#FFF8F1'], ['Ecru', '#C7BCA1'], ['Savvy Gold', '#8E7E57']] },
    { name: 'Secondary', c: [['Maroon', '#6B484D'], ['Deep Green', '#175242'], ['Deep Blue', '#095972'], ['Golden Yellow', '#D79F32'], ['Lavender', '#A98EB1'], ['Red', '#B63D35'], ['Orange', '#F19E70'], ['Bright Mauve', '#C06F74']] },
    { name: 'Web', c: [['Near Black', '#171615'], ['Deep Green Dark', '#08261E'], ['Light Teal', '#EEF7F4'], ['Teal', '#6AE9B8'], ['Ecru 10', '#FCFBF9'], ['Ecru 20', '#F5F2EC'], ['Ecru 30', '#EEEAE1'], ['Ecru 80', '#D2C9B4']] },
    { name: 'Product grays', c: [['Cool Gray 01', '#767676'], ['Cool Gray 02', '#A3A3A3'], ['Cool Gray 03', '#D0D0D0'], ['Cool Gray 04', '#ECECEC'], ['Warm Gray 01', '#89837C'], ['Warm Gray 02', '#B2AAA1'], ['Warm Gray 03', '#D3CDC4'], ['Warm Gray 04', '#F5F2EC']] }
  ];
  TC.brand = TC.swatchGroups(SWATCHES);
  const sample = (a, b) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 30"><rect width="40" height="30" fill="${a}"/><circle cx="20" cy="15" r="9" fill="${b}"/></svg>`)}`;

  const DEF = {
    /* inputs */
    amount: 40, opacity: 0.8, offset: 0, steps: 4, band: [20, 70], weightName: 'Regular', angle: 45,
    span: [0, 100], title: 'Savvy Wealth', caption: 'Brand tools are built from one kit.', css: '.card { padding: 12px; }',
    mode: 'fill', align: 'center', ratio: '4:5', density: 'Medium', grain: true, outline: false, guides: true,
    /* colour */
    ink: '#8E7E57', ground: '#FFF8F1', tint: { hex: '#175242', opacity: 60 }, accents: ['#D79F32', '#095972', '#6B484D'],
    swatch: { family: 'Secondary', shade: 'Deep Green', hex: '#175242' },
    fill: { type: 'linear', angle: 90, stops: [{ color: '#08261E', opacity: 100, position: 0 }, { color: '#6AE9B8', opacity: 100, position: 100 }] },
    /* advanced */
    tone: TC.defaultCurves(), channels: TC.defaultMixer(),
    type: { family: 'Inter', weight: '600', size: 48, case: 'original', letterSpacing: 'tight', lineHeight: 'tight', color: '#171615', opacity: 100 },
    shift: { x: 0.2, y: -0.1 }, balance: { x: 0, y: 0 }, origin: 'center', sampleImg: 'gold',
    photo: null, gallery: null, docs: null,
    layers: { items: [{ id: 'l-text', name: 'Headline', visible: true }, { id: 'l-dots', name: 'Dot grid', visible: true }, { id: 'l-bg', name: 'Background', visible: true }] },
    size: '1080x1080'
  };
  const store = TC.createStore(DEF, { key: 'tc-gallery', version: 1 });

  const right = [
    TC.section({ title: 'Shape', help: 'Drag the label to scrub (Shift fine, Alt coarse); click the value to type; double-click a thumb to reset.', body: [
      TC.slider({ key: 'amount', label: 'Amount', min: 0, max: 100, unit: '%' }),
      TC.slider({ key: 'opacity', label: 'Opacity', min: 0, max: 1, step: 0.01 }),
      TC.slider({ key: 'offset', label: 'Offset', min: -50, max: 50, unit: 'px' }),
      TC.slider({ key: 'angle', label: 'Angle', min: -180, max: 180, unit: '°' }),
      TC.slider({ key: 'steps', label: 'Steps', min: 1, max: 8, variant: 'discrete' }),
      TC.slider({ key: 'band', label: 'Band', min: 0, max: 100, unit: '%' }),
      TC.slider({ key: 'weightName', label: 'Weight', names: ['Thin', 'Light', 'Regular', 'Medium', 'Bold'] })
    ].join('') }),
    TC.section({ title: 'Copy', body: [
      TC.text({ key: 'title', label: 'Headline', placeholder: 'Type a headline' }),
      TC.textarea({ key: 'caption', label: 'Caption', placeholder: 'A short caption' }),
      TC.textarea({ key: 'css', label: 'Custom CSS', code: true }),
      TC.rangeInput({ key: 'span', label: 'Span' })
    ].join('') }),
    TC.section({ title: 'Layout', body: [
      TC.segmented({ key: 'mode', label: 'Mode', options: [{ value: 'fill', label: 'Fill' }, { value: 'line', label: 'Line' }, { value: 'both', label: 'Both' }] }),
      TC.segmented({ key: 'align', label: 'Align', variant: 'dots', options: [{ value: 'left', label: 'Left', color: '#D79F32' }, { value: 'center', label: 'Center', color: '#6AE9B8' }, { value: 'right', label: 'Right', color: '#A98EB1' }] }),
      TC.segmented({ key: 'ratio', label: 'Aspect ratio', variant: 'chips', options: ['1:1', '4:5', '9:16', '16:9', 'Free'] }),
      TC.select({ key: 'density', label: 'Density', options: ['Low', 'Medium', 'High', 'Maximum'] }),
      TC.select({ key: 'size', label: 'Artboard', options: TC.EXPORT_SIZES.map((s) => ({ value: s.value, label: s.label })) }),
      TC.switchCtl({ key: 'grain', label: 'Grain' }),
      TC.checkbox({ key: 'outline', label: 'Outline' }),
      TC.checkbox({ key: 'guides', label: 'Guides' })
    ].join('') }),
    TC.section({ title: 'Color', keys: [], body: [
      TC.colorPair({ key: 'ink', label: 'Ink', lockable: true }, { key: 'ground', label: 'Ground', lockable: true }),
      TC.colorField({ key: 'tint', label: 'Tint', opacity: true }),
      TC.collection({ key: 'accents', label: 'Accents', min: 1, max: 6 }),
      TC.paletteField({ key: 'swatch', label: 'Brand palette', families: SWATCHES }),
      TC.gradientField({ key: 'fill', label: 'Fill' })
    ].join('') }),
    TC.section({ title: 'Presets', reset: false, body: [
      TC.actions({ label: 'Presets', actions: ['Classic', 'Night', 'Field', 'Tiles'], group: 'preset' }),
      TC.actions({ label: 'Tools', columns: 4, showLabels: false, actions: [{ value: 'shuffle', label: 'Shuffle colors', icon: 'shuffle' }, { value: 'flipH', label: 'Flip horizontal', icon: 'flipH' }, { value: 'flipV', label: 'Flip vertical', icon: 'flipV' }, { value: 'rotate', label: 'Rotate', icon: 'rotate' }] }),
      TC.actions({ label: 'Many presets', columns: 2, actions: Array.from({ length: 12 }, (_, i) => `Look ${i + 1}`), group: 'look' }),
      TC.buttons({ buttons: [{ value: 'gif', label: 'GIF', icon: 'film' }, { value: 'video', label: 'Video', icon: 'play' }, { value: 'json', label: 'JSON', icon: 'file' }], group: 'export' }),
      TC.button({ label: 'Ghost button', variant: 'ghost', action: 'ghost', full: true })
    ].join('') }),
    TC.section({ title: 'Transfer', reset: false, body: TC.settingsTransfer({ appId: 'tc-gallery' }) })
  ].join('');
  const footer = TC.button({ label: 'Export PNG', icon: 'download', action: 'png', variant: 'solid' }) + TC.button({ label: 'Export SVG', icon: 'download', action: 'svg' });
  TC.mount('#panel-mount', TC.panel({ title: 'Kit gallery', body: right, footer }));

  const left = [
    TC.section({ title: 'Layers', reset: false, body: TC.layersPanel({ key: 'layers', inline: true }) }),
    TC.section({ title: 'Type', body: TC.fontField({ key: 'type', label: 'Headline font' }) }),
    TC.section({ title: 'Tone', body: TC.curvesField({ key: 'tone', label: 'Curves' }) + TC.channelMixer({ key: 'channels', label: 'Channels' }) }),
    TC.section({ title: 'Position', body: [
      TC.vectorField({ key: 'shift', label: 'Shift', xLabel: 'X', yLabel: 'Y' }),
      TC.vectorField({ key: 'balance', label: 'White balance', variant: 'whiteBalance', xLabel: 'Temp', yLabel: 'Tint' }),
      TC.anchorGrid({ key: 'origin', label: 'Anchor' })
    ].join('') }),
    TC.section({ title: 'Images', body: [
      TC.imagePicker({ key: 'sampleImg', label: 'Sample', items: [{ value: 'gold', src: sample('#FFF8F1', '#8E7E57'), alt: 'Gold on vanilla' }, { value: 'green', src: sample('#08261E', '#6AE9B8'), alt: 'Teal on deep green' }, { value: 'blue', src: sample('#095972', '#F5F2EC'), alt: 'Ecru on deep blue' }] }),
      TC.fileDrop({ key: 'photo', label: 'Photo' }),
      TC.fileDrop({ key: 'gallery', label: 'Gallery', multiple: true }),
      TC.fileDrop({ key: 'docs', label: 'Files', kind: 'file', multiple: true, accept: '' })
    ].join('') })
  ].join('');
  const leftPanel = document.createElement('div');
  document.body.appendChild(leftPanel);
  TC.mount(leftPanel, TC.panel({ title: 'Advanced', side: 'left', body: left, footer: false, reset: false }));

  /* canvas: an artboard that shows a few values */
  const canvas = TC.createCanvas($('#canvas'), { world: $('#world'), onFiles: (files) => TC.fileDropTargets.photo && TC.fileDropTargets.photo(files) });
  const ab = () => { const d = TC.exportSize(store.get('size')); return canvas.artboard('main', { w: d.w, h: d.h, label: `Preview · ${d.w} × ${d.h}` }); };
  function render() {
    const S = store.all(), el = ab();
    const photo = S.photo && TC.isLiveBlob(S.photo.src) ? `<img src="${TC.esc(S.photo.src)}" alt="" style="position:absolute;inset:auto;left:8%;bottom:8%;width:30%;height:auto;transform:${TC.imageTransformCSS(S.photo.transform)}">` : '';
    el.style.background = TC.gradientCSS(S.fill);
    el.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:${S.origin.replace('-', ' ').replace('center center', 'center')};padding:8%;"><div style="${TC.fontCSS(S.type)};color:${TC.rgba(S.type.color, S.type.opacity)};font-size:${S.type.size * 2}px;max-width:80%;text-align:${S.align}">${TC.esc(TC.applyCase(S.title, S.type.case))}</div></div>
      <div style="position:absolute;right:8%;top:8%;display:flex;gap:12px">${S.accents.map((h) => `<span style="width:64px;height:64px;border-radius:50%;background:${h}"></span>`).join('')}</div>${photo}`;
  }

  const hooks = {
    onAction(value, group) {
      if (value === 'shuffle') { const p = TC.randomPalette({ slots: ['ink', 'ground'], current: store.all(), locks: (k) => TC.isLocked(store, k), rules: [TC.distinct(), TC.minContrast('ink', 'ground', 2), TC.maxFromGroup(SWATCHES, 'Secondary', 2)] }); store.replace(p, 'shuffle'); return; }
      if (value === 'png') { const d = TC.exportSize(store.get('size')), c = document.createElement('canvas'); c.width = d.w; c.height = d.h; const g = c.getContext('2d'); g.fillStyle = store.get('ground'); g.fillRect(0, 0, d.w, d.h); TC.canvasToBlob(c).then((b) => TC.save({ filename: TC.fileName('gallery', 'png'), data: b })); return; }
      if (value === 'svg') { TC.save({ filename: TC.fileName('gallery', 'svg'), data: `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="${store.get('ink')}"/></svg>` }); return; }
      if (value === 'gif') { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); const frames = []; for (let i = 0; i < 8; i++) { g.fillStyle = store.get('ground'); g.fillRect(0, 0, 64, 64); g.fillStyle = store.get('ink'); g.beginPath(); g.arc(8 + i * 6, 32, 8, 0, 7); g.fill(); frames.push(g.getImageData(0, 0, 64, 64)); } TC.save({ filename: TC.fileName('gallery', 'gif'), data: TC.encodeGif(frames, { delay: 80 }) }); return; }
      TC.notify(`${group}: ${value}`);
    }
  };
  TC.wire(document.body, store, hooks);
  TC.bindHistoryKeys(store);
  TC.wireToolbar(TC.mount('#toolbar-mount', TC.toolbar()), { store, canvas });
  store.subscribe(() => render());
  render();
})();
