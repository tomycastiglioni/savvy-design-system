/* ==========================================================================
   brand-tool kit · anchor.js — anchorGrid: 3x3 anchor picker. TC.anchorOrigin(value).
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, round, clone, same, isEditable, normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, drag, icon } = TC;
  const Pop = TC.popover, WIRE = TC.portWirers, watch = TC.watchOther, labelHTML = TC.labelHTML, segHTML = TC.segHTML, bindSeg = TC.bindSeg;
  const titleCase = (s) => s.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
  /* ========================================================================
     ANCHOR GRID: 3x3 radiogroup. value 'top-left' ... 'bottom-right'
     TC.anchorOrigin(v) -> "0% 0%" etc. for transform-origin / object-position.
     ======================================================================== */
  const ANCHORS = ['top-left', 'top-center', 'top-right', 'center-left', 'center', 'center-right', 'bottom-left', 'bottom-center', 'bottom-right'];
  TC.anchorOrigin = (v) => { const i = Math.max(0, ANCHORS.indexOf(v)); return `${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%`; };
  TC.anchorGrid = function ({ key, label = 'Anchor' }) {
    const id = TC.reg('anchor', { key, label }), lid = nid('an');
    return `<div class="fld" data-tc="${id}"><label class="lbl" id="${lid}">${esc(label)}</label><div class="tc-anchor" role="radiogroup" aria-labelledby="${lid}">${ANCHORS.map((a) => `<button type="button" role="radio" data-v="${a}" aria-checked="false" tabindex="-1" aria-label="${titleCase(a)}"><span class="ad" aria-hidden="true"></span></button>`).join('')}</div></div>`;
  };
  WIRE.anchor = (el, o, store) => {
    const bs = $$(el, 'button[role=radio]');
    const render = () => { const v = store.get(o.key) || 'center'; bs.forEach((b) => { const on = b.dataset.v === v; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; }); };
    $(el, '.tc-anchor').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { store.set(o.key, b.dataset.v, { origin: el }); render(); } });
    $(el, '.tc-anchor').addEventListener('keydown', (e) => {
      const i = bs.indexOf(document.activeElement); if (i < 0) return;
      const r = Math.floor(i / 3), c = i % 3;
      const n = { ArrowLeft: r * 3 + Math.max(0, c - 1), ArrowRight: r * 3 + Math.min(2, c + 1), ArrowUp: Math.max(0, r - 1) * 3 + c, ArrowDown: Math.min(2, r + 1) * 3 + c, Home: 0, End: 8 }[e.key];
      if (n == null) return; e.preventDefault(); bs[n].focus(); bs[n].click();
    });
    render(); watch(store, el, o.key, render);
    return { render };
  };

})(window.TC = window.TC || {});
