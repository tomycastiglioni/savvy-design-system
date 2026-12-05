/* ==========================================================================
   brand-tool kit · layers.js — layersPanel: list with select, rename, hide, reorder (drag + keys), add, delete.
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, round, clone, same, isEditable, normHex, hexToRgb, rgbToHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, rgba, drag, icon } = TC;
  const Pop = TC.popover, WIRE = TC.portWirers, watch = TC.watchOther, labelHTML = TC.labelHTML, segHTML = TC.segHTML, bindSeg = TC.bindSeg;
  /* ========================================================================
     LAYERS: 240px panel. value {items:[{id,name,visible,kind}], selected}
     Click select, double-click/F2 rename, eye toggle, delete, drag or
     Alt+Arrow to reorder, Up/Down to move focus. Top of list = front.
     ======================================================================== */
  /** layersPanel({key, title='Layers', inline}) — value {items:[{id, name, visible, kind}]}.
      Selection is view state: TC.layerSelection(store, key); changes fire 'tc:select' {key, id}.
      inline: no floating shell (put it in TC.panel({side:'left'}) or a section). */
  TC.layerSelection = (store, key) => store.uiGet('sel:' + key, null);
  TC.layersPanel = function ({ key, title = 'Layers', inline = false }) {
    const id = TC.reg('layers', { key, title, inline });
    if (inline) return `<div class="tc-layers inline" data-tc="${id}" role="group" aria-label="${esc(title)}"><ul class="ly-list" role="list"></ul><button type="button" class="btn sm ly-addbtn" data-add>${icon('plus', 12)}<span>Add layer</span></button></div>`;
    return `<section class="tc-layers" data-tc="${id}" aria-label="${esc(title)}">
      <div class="ly-head"><h2>${esc(title)}</h2><div><button type="button" class="ibtn ghost sm" data-add aria-label="Add layer">${icon('plus', 12)}</button><button type="button" class="ibtn ghost sm" data-collapse aria-expanded="true" aria-label="Collapse ${esc(title)}">${icon('chevronUp', 12)}</button></div></div>
      <ul class="ly-list" role="list"></ul></section>`;
  };
  WIRE.layers = (el, o, store) => {
    const list = $(el, '.ly-list');
    if (!o.inline) document.documentElement.classList.add('has-left-panel');
    const getSel = () => store.uiGet('sel:' + o.key, null);
    const val = () => ({ items: ((store.get(o.key) || {}).items || []), selected: getSel() });
    const put = (v) => {
      if (v.selected !== getSel()) { store.uiSet('sel:' + o.key, v.selected); el.dispatchEvent(new CustomEvent('tc:select', { bubbles: true, detail: { key: o.key, id: v.selected } })); }
      const cur = store.get(o.key) || {};
      if (!same(cur.items, v.items)) store.set(o.key, Object.assign({}, cur, { items: v.items }), { origin: el });
      render();
    };
    let editing = null;
    function render() {
      const v = val(), focusId = document.activeElement && list.contains(document.activeElement) ? (document.activeElement.closest('.ly-row') || {}).dataset : null;
      list.innerHTML = v.items.length ? v.items.map((it) => `<li class="ly-row${it.id === v.selected ? ' sel' : ''}${it.visible === false ? ' hidden' : ''}" data-id="${esc(it.id)}">
        ${editing === it.id ? `<span class="ly-sel">${icon(it.kind === 'group' ? 'folder' : 'stack', 12)}<input class="ly-name" value="${esc(it.name)}" aria-label="Layer name for ${esc(it.name)}"></span>` : `<button type="button" class="ly-sel" aria-current="${it.id === v.selected}" title="Double-click or F2 to rename; Alt+Arrow to reorder">${icon(it.kind === 'group' ? 'folder' : 'stack', 12)}<span>${esc(it.name)}</span></button>`}
        <span class="ly-acts"><button type="button" class="ibtn ghost sm" data-eye aria-pressed="${it.visible === false}" aria-label="${it.visible === false ? 'Show' : 'Hide'} ${esc(it.name)}">${icon(it.visible === false ? 'eyeOff' : 'eye', 12)}</button><button type="button" class="ibtn ghost sm" data-del aria-label="Delete ${esc(it.name)}">${icon('trash', 12)}</button></span></li>`).join('') : '<li class="ly-empty">No layers</li>';
      if (editing) { const inp = $(list, '.ly-name'); if (inp) { inp.focus(); inp.select(); } }
      else if (focusId && focusId.id) { const b = $(list, `.ly-row[data-id="${CSS.escape(focusId.id)}"] .ly-sel`); if (b) b.focus(); }
    }
    const idx = (id) => val().items.findIndex((it) => it.id === id);
    function moveItem(id, to) { const v = clone(val()), i = idx(id); if (i < 0) return; to = clamp(to, 0, v.items.length - 1); if (i === to) return; const [m] = v.items.splice(i, 1); v.items.splice(to, 0, m); put(v); const b = $(list, `.ly-row[data-id="${CSS.escape(id)}"] .ly-sel`); if (b) b.focus(); }
    function finishEdit(commit) {
      const inp = $(list, '.ly-name'); if (!inp || !editing) return;
      const id = editing, name = inp.value.trim().replace(/\s+/g, ' '); editing = null;
      const v = clone(val()); const it = v.items.find((x) => x.id === id);
      if (commit && name && it && name !== it.name) { it.name = name; put(v); } else render();
      const b = $(list, `.ly-row[data-id="${CSS.escape(id)}"] .ly-sel`); if (b) b.focus();
    }
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-add]')) { const v = clone(val()), n = v.items.length + 1, id = nid('layer'); v.items.unshift({ id, name: `Layer ${n}`, visible: true }); v.selected = id; put(v); return; }
      const col = e.target.closest('[data-collapse]');
      if (col) { const open = col.getAttribute('aria-expanded') === 'true'; col.setAttribute('aria-expanded', String(!open)); col.innerHTML = icon(open ? 'chevronDown' : 'chevronUp', 12); list.hidden = open; return; }
      const row = e.target.closest('.ly-row'); if (!row) return; const id = row.dataset.id;
      if (e.target.closest('[data-eye]')) { const v = clone(val()); const it = v.items.find((x) => x.id === id); it.visible = it.visible === false; put(v); const b = $(list, `.ly-row[data-id="${CSS.escape(id)}"] [data-eye]`); if (b) b.focus(); return; }
      if (e.target.closest('[data-del]')) { const v = clone(val()), i = idx(id); v.items.splice(i, 1); if (v.selected === id) v.selected = (v.items[Math.min(i, v.items.length - 1)] || {}).id || null; put(v); const nb = $(list, '.ly-row.sel .ly-sel') || $(list, '.ly-sel'); if (nb) nb.focus(); return; }
      if (e.target.closest('button.ly-sel') && !row.__dragged) { const v = clone(val()); v.selected = id; put(v); }
    });
    list.addEventListener('dblclick', (e) => { const b = e.target.closest('button.ly-sel'); if (b) { editing = b.closest('.ly-row').dataset.id; render(); } });
    list.addEventListener('keydown', (e) => {
      if (e.target.matches('.ly-name')) { if (e.key === 'Enter') { e.preventDefault(); finishEdit(true); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finishEdit(false); } return; }
      const row = e.target.closest('.ly-row'); if (!row || !e.target.matches('.ly-sel')) return; const id = row.dataset.id;
      if (e.key === 'F2') { e.preventDefault(); editing = id; render(); }
      else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); moveItem(id, idx(id) + (e.key === 'ArrowUp' ? -1 : 1)); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const rows = $$(list, '.ly-sel'), i = rows.indexOf(e.target); const n = rows[clamp(i + (e.key === 'ArrowUp' ? -1 : 1), 0, rows.length - 1)]; if (n) n.focus(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); $(row, '[data-del]').click(); }
    });
    list.addEventListener('focusout', (e) => { if (e.target.matches('.ly-name')) setTimeout(() => finishEdit(true), 0); });
    // drag reorder (4px threshold)
    list.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button.ly-sel'); if (!b || e.button > 0) return;
      const row = b.closest('.ly-row'), id = row.dataset.id, sy = e.clientY; let started = false, target = null;
      row.__dragged = false;
      drag(e, b, {
        move: (ev) => {
          if (!started && Math.abs(ev.clientY - sy) < 4) return;
          started = true; row.__dragged = true; row.classList.add('dragging');
          $$(list, '.ly-row').forEach((r) => r.classList.remove('drop-before', 'drop-after'));
          const rows = $$(list, '.ly-row').filter((r) => r !== row);
          let to = rows.length;
          for (let i = 0; i < rows.length; i++) { const r = rows[i].getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) { to = i; break; } }
          target = to;
          if (rows[to]) rows[to].classList.add('drop-before'); else if (rows.length) rows[rows.length - 1].classList.add('drop-after');
        },
        end: () => { if (started && target != null) moveItem(id, target); setTimeout(() => { row.__dragged = false; }, 0); row.classList.remove('dragging'); $$(list, '.ly-row').forEach((r) => r.classList.remove('drop-before', 'drop-after')); }
      });
    });
    render(); watch(store, el, o.key, render);
    return { render };
  };

})(window.TC = window.TC || {});
