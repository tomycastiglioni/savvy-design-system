/* ==========================================================================
   brand-tool kit · mixer.js — channelMixer: R/G/B output tabs, three source
   sliders −200..200 %. value {R:{R,G,B}, G:{…}, B:{…}}.
   TC.mixerMatrix(v) -> feColorMatrix values. Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, $, clone, round } = TC;
  const CH = { R: 'var(--destructive)', G: '#3BA641', B: '#147CE4' };
  const NAMES = { R: 'Red', G: 'Green', B: 'Blue' };
  TC.defaultMixer = () => ({ R: { R: 100, G: 0, B: 0 }, G: { R: 0, G: 100, B: 0 }, B: { R: 0, G: 0, B: 100 } });
  TC.mixerMatrix = (v) => { v = v || TC.defaultMixer(); const r = (c) => ['R', 'G', 'B'].map((k) => round(v[c][k] / 100, 3)).join(' '); return `${r('R')} 0 0 ${r('G')} 0 0 ${r('B')} 0 0 0 0 0 1 0`; };
  const SL = (c) => ({ label: NAMES[c], min: -200, max: 200, step: 1, unit: '%' });
  /** channelMixer({key, label='Channels'}) — the output channel tab is view state (not undoable) */
  TC.channelMixer = function ({ key, label = 'Channels' }) {
    const id = TC.reg('mixer', { key, label });
    return `<div class="tc-mixer" data-tc="${id}" role="group" aria-label="${esc(label)}">
      <div class="fld"><span class="lbl">${esc(label)}</span>${TC.segHTML(label + ' output channel', ['R', 'G', 'B'].map((c) => ({ value: c, label: c, color: CH[c] })), 'R', true)}</div>
      ${['R', 'G', 'B'].map((c) => `<div data-src="${c}">${TC.sliderHTML(SL(c))}</div>`).join('')}
    </div>`;
  };
  TC.wirers.mixer = (el, o, store) => {
    const val = () => store.get(o.key) || TC.defaultMixer();
    let active = store.uiGet('mixer:' + o.key, 'R');
    const sliders = {};
    const setSeg = TC.bindSeg($(el, '.seg'), (c) => { active = c; store.uiSet('mixer:' + o.key, c); render(); });
    ['R', 'G', 'B'].forEach((src) => {
      sliders[src] = TC.bindSlider($(el, `[data-src="${src}"] .fld`), SL(src), {
        get: () => val()[active][src],
        def: () => TC.defaultMixer()[active][src],
        set: (n, live) => { const v = clone(val()); v[active][src] = n; store.set(o.key, v, { live, origin: el }); },
        commit: () => store.commit()
      });
    });
    function render() { setSeg(active); ['R', 'G', 'B'].forEach((s) => sliders[s].render()); }
    const ch = { min: -200, max: 200, step: 1 }, inner = { fields: { R: ch, G: ch, B: ch } };
    store.rule(o.key, { fields: { R: inner, G: inner, B: inner } });
    render();
    return { render };
  };
})(window.TC = window.TC || {});
