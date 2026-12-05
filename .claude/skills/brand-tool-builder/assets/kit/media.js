/* ==========================================================================
   brand-tool kit · media.js — imagePicker (preset thumbnails) and fileDrop (upload/drop, transforms).
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, round, clone, same, isEditable, normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, drag, icon } = TC;
  const Pop = TC.popover, WIRE = TC.portWirers, watch = TC.watchOther, labelHTML = TC.labelHTML, segHTML = TC.segHTML, bindSeg = TC.bindSeg;
  /* ========================================================================
     IMAGE PICKER: grid of 4:3 thumbs. 2 items -> 2 cols, 3/6 -> 3, else 4.
     ======================================================================== */
  TC.imagePicker = function ({ key, label = 'Image', items = [], columns }) {
    const cols = columns || (items.length === 2 ? 2 : items.length === 3 || items.length === 6 ? 3 : 4);
    const id = TC.reg('imagePicker', { key, label, items, cols }), lid = nid('ip');
    return `<div class="fld" data-tc="${id}" style="gap:10px"><label class="lbl" id="${lid}">${esc(label)}</label><div class="tc-imgpick c${cols}" role="radiogroup" aria-labelledby="${lid}">${items.map((it) => `<button type="button" role="radio" data-v="${esc(it.value)}" aria-checked="false" tabindex="-1" aria-label="${esc(it.alt || it.value)}"><span class="ip-frame"><img src="${esc(it.src)}" alt="" draggable="false" loading="lazy"></span></button>`).join('')}</div></div>`;
  };
  WIRE.imagePicker = (el, o, store) => {
    const bs = $$(el, 'button[role=radio]');
    const render = () => { const v = store.get(o.key) ?? (o.items[0] && o.items[0].value); bs.forEach((b) => { const on = b.dataset.v === v; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; }); };
    const grid = $(el, '.tc-imgpick');
    grid.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { store.set(o.key, b.dataset.v, { origin: el }); render(); } });
    grid.addEventListener('keydown', (e) => {
      const i = bs.indexOf(document.activeElement); if (i < 0) return;
      const n = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - o.cols, ArrowDown: i + o.cols, Home: 0, End: bs.length - 1 }[e.key];
      if (n == null || n < 0 || n >= bs.length) return; e.preventDefault(); bs[n].focus(); bs[n].click();
    });
    render(); watch(store, el, o.key, render);
    return { render };
  };

  /* ========================================================================
     FILE UPLOAD: dropzone (empty / single image + 90°, Flip H, Flip V /
     image grid with reorder / file list). Value: item | item[] where
     item = {id,name,type,size,src,w,h,transform:{rotate,flipH,flipV}}.
     ======================================================================== */
  /** fileDrop({key, label, kind:'image'|'file', multiple, accept, transforms, max=2400, emptyTitle, emptyDesc})
      Make the key's DEF null (object URLs are transient). TC.fileDropTargets[key](files) adds files (canvas drop/paste). */
  TC.fileDrop = function ({ key, label, kind = 'image', multiple = false, accept, transforms = true, max, emptyTitle, emptyDesc = 'or drag it onto the canvas' }) {
    const id = TC.reg('file', { key, label, kind, multiple, max, accept: accept || (kind === 'image' ? 'image/*' : ''), transforms, emptyTitle: emptyTitle || (kind === 'file' ? 'Click to upload a file' : 'Click to upload an image'), emptyDesc });
    return `<div class="fld" data-tc="${id}" style="gap:6px">${label ? `<label class="lbl">${esc(label)}</label>` : ''}
      <input type="file" hidden ${multiple ? 'multiple' : ''} accept="${esc(accept || (kind === 'image' ? 'image/*' : ''))}" aria-label="${esc(label || 'Upload')}">
      <div class="tc-drop" role="group"></div><div class="tc-drop-actions" hidden></div></div>`;
  };
  /* ---- object URLs: one registry; URLs no longer referenced by the state or the
     undo/redo history are revoked (so undo after "remove" still has its image). */
  const BLOBS = new Set();
  TC.blobURL = (blob) => { const u = URL.createObjectURL(blob); BLOBS.add(u); return u; };
  TC.isLiveBlob = (src) => !String(src || '').startsWith('blob:') || BLOBS.has(src);
  TC.gcBlobs = function (store) {
    if (!BLOBS.size) return;
    const h = store.history(), seen = JSON.stringify([store.all(), h.undo, h.redo]);
    BLOBS.forEach((u) => { if (!seen.includes(u)) { URL.revokeObjectURL(u); BLOBS.delete(u); } });
  };
  TC.MAX_SOURCE = 2400;
  /** loadImage(src) -> Promise<HTMLImageElement> */
  TC.loadImage = (src) => new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => rej(new Error('Could not read that image.')); img.src = src; });
  /** fileItem(file, {max}) -> {id, name, type, size, src, w, h, transform}; images over max px (long side) are downscaled */
  async function fileItem(file, o = {}) {
    const max = o.max || TC.MAX_SOURCE;
    const item = { id: nid('f'), name: file.name, type: file.type, size: file.size, src: '', transform: { rotate: 0, flipH: false, flipV: false } };
    if (!file.type.startsWith('image/')) { item.src = TC.blobURL(file); return item; }
    const tmp = URL.createObjectURL(file);
    try {
      const img = await TC.loadImage(tmp);
      let w = img.naturalWidth, h = img.naturalHeight;
      if (Math.max(w, h) > max && file.type !== 'image/svg+xml') {
        const k = max / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h);
        const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        const blob = await new Promise((r) => c.toBlob(r, type, 0.92));
        item.src = TC.blobURL(blob || file); item.downscaled = true;
      } else item.src = TC.blobURL(file);
      item.w = w; item.h = h;
    } catch (e) { item.src = TC.blobURL(file); }
    URL.revokeObjectURL(tmp);
    return item;
  }
  TC.fileItem = fileItem;
  const tfCss = (t) => (t ? `rotate(${t.rotate || 0}deg) scale(${t.flipH ? -1 : 1}, ${t.flipV ? -1 : 1})` : 'none');
  TC.imageTransformCSS = tfCss;
  WIRE.file = (el, o, store, hooks) => {
    const input = $(el, 'input[type=file]'), zone = $(el, '.tc-drop'), acts = $(el, '.tc-drop-actions');
    const items = () => { const v = store.get(o.key); return (o.multiple ? (Array.isArray(v) ? v : v ? [v] : []) : v ? [v] : []).filter((it) => it && TC.isLiveBlob(it.src)); };
    store.markTransient(o.key);   // object URLs do not survive a reload
    store.subscribe(TC.debounce(() => TC.gcBlobs(store), 500));
    const save = (arr) => { store.set(o.key, o.multiple ? arr : arr[0] || null, { origin: el }); render(); };
    const accepts = (f) => !o.accept || o.accept.split(',').some((a) => { a = a.trim(); return a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : a.startsWith('.') ? f.name.toLowerCase().endsWith(a) : f.type === a; });
    async function addFiles(list) {
      const files = Array.from(list || []).filter(accepts); if (!files.length) return;
      const made = await Promise.all((o.multiple ? files : files.slice(0, 1)).map((f) => fileItem(f, { max: o.max })));
      save(o.multiple ? items().concat(made) : made);
    }
    TC.fileDropTargets = TC.fileDropTargets || {};
    TC.fileDropTargets[o.key] = addFiles;
    function render() {
      const arr = items(), has = arr.length > 0, list = o.kind === 'file';
      zone.classList.toggle('has', has); zone.classList.toggle('list', list && has);
      zone.setAttribute('aria-label', has ? (o.multiple ? (list ? 'Drop files' : 'Drop image files') : list ? 'Replace file' : 'Replace image file') : `${o.emptyTitle}. ${o.emptyDesc}`);
      acts.hidden = true;
      if (!has) { zone.innerHTML = `<button type="button" class="dz-empty dz-browse">${icon('cloud', 24, 'style="stroke-width:1.5"')}<span><span>${esc(o.emptyTitle)}</span><span>${esc(o.emptyDesc)}</span></span></button>`; return; }
      if (list) {
        zone.innerHTML = `<div class="dz-list">${arr.map((it, i) => `<div class="dz-file" data-i="${i}"><span class="dz-fname">${icon('file', 16)}<span title="${esc(it.name)}">${esc(it.name)}</span></span><button type="button" class="ibtn ghost sm dz-x dz-rm" aria-label="Remove ${esc(it.name)}">${icon('x', 12)}</button></div>`).join('')}</div>
          <button type="button" class="btn sm dz-addfile dz-browse">${icon('plus', 12)}<span>Add a new file</span></button>`;
        return;
      }
      if (!o.multiple || arr.length === 1 && !o.multiple) {
        const it = arr[0];
        zone.innerHTML = `<div class="dz-single" style="${it.w ? `aspect-ratio:${it.w}/${it.h}` : ''}"><button type="button" class="rep dz-browse" aria-label="Replace ${esc(it.name)}"><img src="${esc(it.src)}" alt="${esc(it.name)}" style="transform:${tfCss(it.transform)}"></button>
          <button type="button" class="ibtn ghost sm dz-x dz-rm" data-i="0" aria-label="Remove ${esc(it.name)}">${icon('x', 12)}</button></div>`;
        if (o.transforms) {
          acts.hidden = false;
          acts.innerHTML = `<button type="button" class="btn sm" data-t="rotate">${icon('rotate', 12)}90°</button><button type="button" class="btn sm" data-t="flipH">${icon('flipH', 12)}Flip H</button><button type="button" class="btn sm" data-t="flipV">${icon('flipV', 12)}Flip V</button>`;
        }
        return;
      }
      zone.innerHTML = `<div class="dz-grid">${arr.map((it, i) => `<div class="dz-item" data-i="${i}"><img src="${esc(it.src)}" alt="${esc(it.name)}">
        <button type="button" class="dz-handle" aria-label="Reorder ${esc(it.name)} (arrow keys)">${icon('grip', 14)}</button>
        <button type="button" class="ibtn ghost xxs dz-rm" aria-label="Remove ${esc(it.name)}">${icon('x', 12)}</button></div>`).join('')}
        <button type="button" class="btn dz-add dz-browse" aria-label="Add image files">${icon('plus', 14)}</button></div>`;
    }
    zone.addEventListener('click', (e) => {
      if (e.target.closest('.dz-browse')) { input.click(); return; }
      const rm = e.target.closest('.dz-rm');
      if (rm) { const i = +(rm.dataset.i || rm.closest('[data-i]').dataset.i); const arr = items().slice(); arr.splice(i, 1); save(arr); const f = $(zone, '.dz-browse, .dz-rm'); if (f) f.focus(); }
    });
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]'); if (!b) return; const it = clone(items()[0]); const t = it.transform || {};
      if (b.dataset.t === 'rotate') t.rotate = ((t.rotate || 0) + 90) % 360; else t[b.dataset.t] = !t[b.dataset.t];
      it.transform = t; save([it]);
    });
    input.addEventListener('change', () => { const fl = Array.from(input.files || []); input.value = ''; addFiles(fl); });   // value reset: the same file can be chosen again
    // drag & drop target
    zone.addEventListener('dragenter', (e) => { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', (e) => { if (!zone.contains(e.relatedTarget)) zone.classList.remove('over'); });
    zone.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); zone.classList.remove('over'); addFiles(e.dataTransfer && e.dataTransfer.files); });
    // reorder (pointer drag on handle, or arrow keys on handle)
    zone.addEventListener('pointerdown', (e) => {
      const h = e.target.closest('.dz-handle'); if (!h || e.button > 0) return;
      e.preventDefault(); const tile = h.closest('.dz-item'); let from = +tile.dataset.i; tile.classList.add('dragging');
      drag(e, h, {
        move: (ev) => {
          const over = document.elementsFromPoint(ev.clientX, ev.clientY).find((n) => n.classList && n.classList.contains('dz-item') && n !== tile);
          if (!over) return; const grid = tile.parentNode, to = +over.dataset.i;
          grid.insertBefore(tile, to > from ? over.nextSibling : over);
          $$(grid, '.dz-item').forEach((n, k) => { n.dataset.i = k; }); from = +tile.dataset.i;
        },
        end: () => { tile.classList.remove('dragging'); const ids = $$(zone, '.dz-item img').map((im) => im.getAttribute('src')); const arr = items(); save(ids.map((s) => arr.find((it) => it.src === s)).filter(Boolean)); requestAnimationFrame(() => { const t = zone.querySelector(`.dz-item[data-i="${from}"] .dz-handle`); if (t) t.focus(); }); }
      });
    });
    zone.addEventListener('keydown', (e) => {
      const h = e.target.closest('.dz-handle'); if (!h) return;
      const i = +h.closest('.dz-item').dataset.i, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key]; if (d == null) return;
      e.preventDefault(); const arr = items().slice(), j = clamp(i + d, 0, arr.length - 1); if (i === j) return;
      const [m] = arr.splice(i, 1); arr.splice(j, 0, m); save(arr);
      const t = zone.querySelector(`.dz-item[data-i="${j}"] .dz-handle`); if (t) t.focus();
    });
    render(); watch(store, el, o.key, render);
    return { render, addFiles };
  };

})(window.TC = window.TC || {});
