/* ==========================================================================
   brand-tool kit · palette.js — paletteField: family grid + shade rail. Families come from the brand (TC.familiesFromGroups).
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, round, clone, same, isEditable, normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, drag, icon } = TC;
  const Pop = TC.popover, WIRE = TC.portWirers, watch = TC.watchOther, labelHTML = TC.labelHTML, segHTML = TC.segHTML, bindSeg = TC.bindSeg;
  /* ========================================================================
     COLOR PALETTE: family grid (5 cols, 28px cells, 12px gap) + shade rail.
     value {family, shade, hex} ; TC.paletteHex(value, families)
     families: brand swatch groups ({name, c:[[name, hex]]} as in brands.md) or
     [{name, shades:[hex], steps:[label]}]. Each group is one family; its colours are the rail.
     ======================================================================== */
  const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
  /** familiesFromGroups(groups) -> [{name, steps:[colour names], shades:[hex]}] */
  TC.familiesFromGroups = (groups) => (groups || []).map((g) => (g.shades ? g : (() => { const n = TC.swatchGroups([g])[0]; return { name: n.name, steps: n.colors.map((c) => c.name), shades: n.colors.map((c) => c.hex) }; })()));
  const famOf = (fams, name) => fams.find((f) => f.name === name) || fams[0];
  TC.paletteHex = (v, fams) => { fams = TC.familiesFromGroups(fams); const f = famOf(fams, v && v.family); const steps = f.steps || SHADES; const i = Math.max(0, steps.indexOf(String(v && v.shade))); return f.shades[i]; };
  TC.paletteField = function ({ key, label = 'Color palette', families }) {
    const fams = TC.familiesFromGroups(families);
    if (!fams.length) throw new Error('paletteField needs families (brand swatch groups)');
    const id = TC.reg('palette', { key, label, fams });
    const rows = Math.ceil(fams.length / 5), h = Math.max(rows * 28 + Math.max(0, rows - 1) * 12, Math.max(...fams.map((f) => f.shades.length)) * 14);
    return `<div class="fld" data-tc="${id}"><div class="tc-pal">
      <div class="pal-grid" role="radiogroup" aria-label="${esc(label)} family">${fams.map((f) => `<button type="button" role="radio" class="pal-fam" data-f="${esc(f.name)}" aria-checked="false" tabindex="-1" aria-label="${esc(f.name)}" title="${esc(f.name)}" style="--c:${f.shades[Math.floor(f.shades.length / 2)]}"></button>`).join('')}</div>
      <div class="pal-div" aria-hidden="true"></div>
      <div class="pal-rail" style="height:${h}px" tabindex="0" role="slider" aria-orientation="vertical" aria-label="${esc(label)} shade" aria-valuemin="0"><div class="pal-ind"></div></div>
    </div></div>`;
  };
  WIRE.palette = (el, o, store) => {
    const fams = o.fams, rail = $(el, '.pal-rail'), ind = $(el, '.pal-ind'), radios = $$(el, '.pal-fam');
    const cur = () => store.get(o.key) || { family: fams[0].name, shade: String(steps(fams[0])[Math.floor(steps(fams[0]).length / 2)]) };
    let railFam = null;
    const steps = (f) => f.steps || SHADES;
    function render() {
      const v = cur(), f = famOf(fams, v.family), st = steps(f), i = Math.max(0, st.indexOf(String(v.shade)));
      radios.forEach((b) => { const on = b.dataset.f === f.name; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
      if (railFam !== f.name) { $$(rail, '.pal-shade').forEach((s) => s.remove()); f.shades.forEach((h) => rail.insertAdjacentHTML('beforeend', `<div class="pal-shade" style="--c:${h}" aria-hidden="true"></div>`)); railFam = f.name; }
      rail.setAttribute('aria-valuemax', String(st.length - 1)); rail.setAttribute('aria-valuenow', String(i)); rail.setAttribute('aria-valuetext', `${f.name} ${st[i]}`);
      ind.style.height = 100 / st.length + '%';
      if (!rail.classList.contains('dragging')) ind.style.top = (i * 100) / st.length + '%';
    }
    const setV = (v, live) => { store.set(o.key, Object.assign({}, v, { hex: TC.paletteHex(v, fams) }), { live, origin: el }); render(); };
    $(el, '.pal-grid').addEventListener('click', (e) => { const b = e.target.closest('.pal-fam'); if (!b) return; const v = cur(); const f = famOf(fams, b.dataset.f); setV({ family: f.name, shade: steps(f).includes(String(v.shade)) ? String(v.shade) : steps(f)[Math.floor(steps(f).length / 2)] }, false); });
    $(el, '.pal-grid').addEventListener('keydown', (e) => {
      const i = radios.indexOf(document.activeElement); if (i < 0) return;
      const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 5, ArrowUp: -5 }[e.key]; let n = d != null ? i + d : e.key === 'Home' ? 0 : e.key === 'End' ? radios.length - 1 : null;
      if (n == null) return; e.preventDefault(); n = clamp(n, 0, radios.length - 1); radios[n].focus(); radios[n].click();
    });
    const pick = (clientY, live) => {
      const r = rail.getBoundingClientRect(), f = famOf(fams, cur().family), st = steps(f), seg = r.height / st.length;
      const top = clamp(clientY - r.top - seg / 2, 0, r.height - seg), i = clamp(Math.round(top / seg), 0, st.length - 1);
      ind.style.top = (top / r.height) * 100 + '%';
      if (st[i] !== String(cur().shade)) setV({ family: f.name, shade: st[i] }, live);
    };
    rail.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return; e.preventDefault(); rail.focus({ preventScroll: true }); rail.classList.add('dragging'); pick(e.clientY, true);
      drag(e, rail, { move: (ev) => pick(ev.clientY, true), end: () => { rail.classList.remove('dragging'); store.commit(); render(); } });
    });
    rail.addEventListener('keydown', (e) => {
      const v = cur(), f = famOf(fams, v.family), st = steps(f), i = st.indexOf(String(v.shade));
      const n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: st.length - 1 }[e.key];
      if (n == null) return; e.preventDefault(); setV({ family: f.name, shade: st[clamp(n, 0, st.length - 1)] }, false);
    });
    render(); watch(store, el, o.key, render);
    return { render };
  };

})(window.TC = window.TC || {});
