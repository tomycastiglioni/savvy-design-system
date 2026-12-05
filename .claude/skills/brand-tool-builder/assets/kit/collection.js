/* ==========================================================================
   brand-tool kit · collection.js — collection: a growable list of colours (− / + header).
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, round, clone, same, isEditable, normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, drag, icon } = TC;
  const Pop = TC.popover, WIRE = TC.portWirers, watch = TC.watchOther, labelHTML = TC.labelHTML, segHTML = TC.segHTML, bindSeg = TC.bindSeg;
  TC.collection = function ({ key, label, min = 1, max = 8, groups, addLabel, removeLabel, makeItem }) {
    const id = TC.reg('collection', { key, label, min, max, groups, makeItem });
    return `<div class="fld" data-tc="${id}" style="gap:8px"><div class="tc-coll"><label class="lbl">${esc(label)}</label><span class="tc-coll-btns">
      <button type="button" class="ibtn sm" data-d="-1" aria-label="${esc(removeLabel || `Remove ${label} item`)}">${icon('minus', 12)}</button>
      <button type="button" class="ibtn sm" data-d="1" aria-label="${esc(addLabel || `Add ${label} item`)}">${icon('plus', 12)}</button></span></div><div class="tc-color-pair tc-coll-items"></div></div>`;
  };
  WIRE.collection = (el, o, store) => {
    const wrap = $(el, '.tc-coll-items'), arr = () => store.get(o.key) || [];
    function render() {
      const a = arr();
      $(el, '[data-d="-1"]').disabled = a.length <= o.min; $(el, '[data-d="1"]').disabled = a.length >= o.max;
      wrap.innerHTML = a.map((_, i) => TC.colorBoxHTML({ label: `${o.label} ${i + 1}` })).join('');
      $$(wrap, '.field-box').forEach((box, i) => TC.bindColorBox(box, { label: `${o.label} ${i + 1}`, groups: o.groups, get: () => ({ hex: arr()[i], a: 100 }), set: ({ hex }, live) => { const n = arr().slice(); n[i] = hex; store.set(o.key, n, { live, origin: el }); }, commit: () => store.commit() }));
    }
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]'); if (!b) return; const a = arr().slice();
      if (+b.dataset.d > 0) a.push(o.makeItem ? o.makeItem(a) : a[a.length - 1] || '#FFFFFF'); else a.pop();
      store.set(o.key, a, { origin: el }); render();
    });
    render(); watch(store, el, o.key, render);
    return { render };
  };

})(window.TC = window.TC || {});
