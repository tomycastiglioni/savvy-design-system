/* ==========================================================================
   brand-tool kit · panel.js — TC.panel, TC.section, TC.note, TC.hr,
   TC.scrub (drag-to-scrub helper), TC.valueLabel wiring helper.
   Section/panel open state is view state (store.uiGet/uiSet), never undo.
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, nid, $, $$, clamp, snap } = TC;

  /** panel({title, body, footer, id, reset=true, collapse=true, side:'right'|'left'})
      footer: HTML for the export button area (two columns; add class "full" to span) */
  TC.panel = function (o) {
    const id = o.id || TC.slug(o.title || 'panel');
    const tid = nid('pt'), bid = nid('pb');
    const rid = TC.reg('panel', { id, title: o.title });
    const resetBtn = o.reset === false ? '' : `<button type="button" class="ibtn" data-act="panel-reset" aria-label="${esc(TC.strings.resetAll)}" data-tip="${esc(TC.strings.resetAll)}"><span class="spin">${TC.icon('reset')}</span></button>`;
    const collapseBtn = o.collapse === false ? '' : `<button type="button" class="ibtn" data-act="panel-toggle" aria-expanded="true" aria-controls="${bid}" aria-label="Collapse panel" data-tip="Collapse panel">${TC.icon('chevronUp', 14, 'class="caret"')}</button>`;
    return `<aside class="tc-panel${o.side === 'left' ? ' left' : ''}" data-tc="${rid}" data-collapsed="false" aria-labelledby="${tid}">
  <header class="phead"><h1 class="ptitle" id="${tid}"><span>${esc(o.title)}</span></h1><div class="pacts">${resetBtn}${collapseBtn}</div></header>
  <div class="pbody" id="${bid}">${o.body || ''}</div>
  ${o.footer !== false ? `<footer class="pfoot"><div class="pexport">${o.footer || ''}</div><p class="pstatus"></p></footer>` : ''}
</aside>`;
  };

  /** section({title, body, id, collapsible=true, collapsed=false, reset=true, help, keys:[extra keys a macro drives], plain})
      plain: no header (e.g. a row of actions at the top of a panel). */
  TC.section = function (o) {
    if (o.plain || !o.title) return `<section class="sec plain"><div class="sbody" style="padding:0">${o.body || ''}</div></section>`;
    const id = o.id || TC.slug(o.title);
    const t = esc(o.title), cid = nid('sc');
    const collapsible = o.collapsible !== false;
    const rid = TC.reg('section', { id, title: o.title, keys: o.keys || [], collapsed: !!o.collapsed, collapsible, reset: o.reset !== false });
    const titleEl = collapsible
      ? `<button type="button" class="stitle" aria-expanded="true" aria-controls="${cid}"><span>${t}</span></button>`
      : `<p class="stitle"><span>${t}</span></p>`;
    const help = o.help ? `<button type="button" class="ibtn xxs shelp" aria-label="About ${t}" data-tip="${esc(o.help)}">${TC.icon('help', 12)}</button>` : '';
    const resetBtn = o.reset === false ? '' : `<button type="button" class="ibtn sm" data-act="section-reset" aria-label="Reset ${t}" data-tip="Reset ${t}" hidden>${TC.icon('reset')}</button>`;
    const collapseBtn = collapsible ? `<button type="button" class="ibtn sm" data-act="section-toggle" aria-expanded="true" aria-controls="${cid}" aria-label="Collapse ${t}" data-tip="Collapse ${t}">${TC.icon('chevronUp', 14, 'class="caret"')}</button>` : '';
    const body = `<div class="sbody">${o.body || ''}</div>`;
    return `<section class="sec" data-tc="${rid}" data-collapsed="false" aria-label="${t}">
  <div class="shead"><div class="stitle-wrap">${titleEl}${help}</div><div class="sacts">${resetBtn}${collapseBtn}</div></div>
  ${collapsible ? `<div class="scoll" id="${cid}"><div class="sclip">${body}</div></div>` : body}
</section>`;
  };
  TC.note = (text) => `<p class="note">${esc(text)}</p>`;
  TC.hr = () => '<hr class="hr">';
  TC.row = (...items) => `<div class="grid2">${items.join('')}</div>`;

  /* ------------------------------------------------------------- scrub
     scrub(handle, {get, set(v, live), commit, min, max, step, perPx, onClick})
     Horizontal drag changes the value: Shift = fine (×0.1), Alt = coarse (×10).
     A press without movement calls onClick (e.g. focus the value field to type). */
  TC.scrub = function (handle, o) {
    handle.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || (o.enabled && !o.enabled())) return;
      if (document.activeElement === handle) return;          // already typing in it
      e.preventDefault();
      const sx = e.clientX;
      let started = false, last = sx, acc = Number(o.get());
      const span = o.max - o.min;
      const per = o.perPx || Math.max(o.step || 1, span / 200);
      TC.drag(e, handle, {
        move(ev) {
          if (!started) {
            if (Math.abs(ev.clientX - sx) < 3) return;
            started = true; last = ev.clientX; document.documentElement.classList.add('tc-scrubbing'); return;
          }
          const dx = ev.clientX - last; last = ev.clientX;
          const mod = ev.shiftKey ? 0.1 : ev.altKey ? 10 : 1;
          acc = clamp(acc + dx * per * mod, o.min, o.max);
          o.set(snap(acc, o.min, o.max, o.step || 1e-6), true);
        },
        end() {
          document.documentElement.classList.remove('tc-scrubbing');
          if (started) o.commit(); else if (o.onClick) o.onClick(e);
        }
      });
    });
  };

  /* ------------------------------------------------------------- scroll fade (terminal mode) */
  function wireScrollFade(view) {
    if (view._fade) return; view._fade = true;
    const size = 44, solid = size * 0.16, fade = size * 0.82;
    const update = () => {
      const over = view.scrollHeight > view.clientHeight + 1;
      const atStart = view.scrollTop <= 1, atEnd = view.scrollTop + view.clientHeight >= view.scrollHeight - 1;
      const bottom = over && atStart, top = over && atEnd;
      view.style.setProperty('--sf-ls', top ? `${solid}px` : '0px'); view.style.setProperty('--sf-lf', top ? `${fade}px` : '0px');
      view.style.setProperty('--sf-ts', bottom ? `${solid}px` : '0px'); view.style.setProperty('--sf-tf', bottom ? `${fade}px` : '0px');
    };
    view.addEventListener('scroll', update, { passive: true });
    if (window.ResizeObserver) { const ro = new ResizeObserver(update); ro.observe(view); [...view.children].forEach((c) => ro.observe(c)); }
    update();
  }

  function spin(btn) {
    const icon = btn.querySelector('.spin');
    if (!icon || TC.prefersReduced() || !icon.animate) return;
    icon.getAnimations().forEach((a) => a.cancel());
    icon.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-360deg)' }], { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }

  /* keys a section resets: every control inside + declared macro-driven keys */
  function keysOf(sec) {
    const o = TC.REG.get(sec.dataset.tc) || {};
    const ks = new Set(o.keys || []);
    $$(sec, '[data-tc]').forEach((c) => { if (c._tc && c._tc.keys && !c._tc.noReset) c._tc.keys.forEach((k) => ks.add(k)); });
    return [...ks];
  }
  TC.sectionKeys = keysOf;

  function setCollapsed(sec, collapsed, store) {
    const o = TC.REG.get(sec.dataset.tc) || {};
    sec.dataset.collapsed = String(collapsed);
    const body = $(sec, '.scoll');
    if (body) body.inert = collapsed;
    $$(sec, '.shead [aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', String(!collapsed)));
    const btn = $(sec, '[data-act=section-toggle]');
    if (btn) { const l = `${collapsed ? TC.strings.expand : TC.strings.collapse} ${o.title}`; btn.setAttribute('aria-label', l); btn.dataset.tip = l; TC.refreshTip(btn); }
    if (store) store.uiSet('sec:' + o.id, !collapsed);
  }

  TC.wirers.section = (el, o, store) => {
    const open = store.uiGet('sec:' + o.id, !o.collapsed);
    if (o.collapsible) {
      if (!open) { const sc = $(el, '.scoll'); if (sc) { sc.style.transition = 'none'; requestAnimationFrame(() => { sc.style.transition = ''; }); } }
      setCollapsed(el, !open, null);
    }
    $(el, '.shead').addEventListener('click', (e) => {
      const b = e.target.closest('.stitle[aria-expanded], [data-act=section-toggle]');
      if (b) { setCollapsed(el, el.dataset.collapsed !== 'true', store); return; }
      const r = e.target.closest('[data-act=section-reset]');
      if (r) store.reset(keysOf(el), { origin: el });
    });
    return { noWatch: true, keys: [] };
  };

  TC.wirers.panel = (el, o, store) => {
    if (el.classList.contains('left')) document.documentElement.classList.add('has-left-panel');
    const collapsed = store.uiGet('panel:' + o.id, false);
    const tog = $(el, '[data-act=panel-toggle]');
    const setP = (c) => {
      el.dataset.collapsed = String(c);
      if (tog) { const l = c ? 'Expand panel' : 'Collapse panel'; tog.setAttribute('aria-expanded', String(!c)); tog.setAttribute('aria-label', l); tog.dataset.tip = l; TC.refreshTip(tog); }
    };
    setP(collapsed);
    $(el, '.phead').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'panel-reset') { spin(b); store.reset(undefined, { origin: el }); TC.notify('Reset to defaults'); }
      if (b.dataset.act === 'panel-toggle') { const c = el.dataset.collapsed !== 'true'; setP(c); store.uiSet('panel:' + o.id, c); }
    });
    return { noWatch: true, keys: [] };
  };

  /* after all controls are wired: hide resets of sections with no resettable keys; scroll fades; overflow fades */
  TC.rootWirers.push((root) => {
    const secs = root.matches && root.matches('.sec') ? [root] : $$(root, '.sec[data-tc]');
    secs.forEach((sec) => { const r = $(sec, '[data-act=section-reset]'); if (r) r.hidden = keysOf(sec).length === 0; });
    $$(root, '.pbody').forEach(wireScrollFade);
    requestAnimationFrame(() => $$(root, '.lbl').forEach((n) => {
      const over = n.scrollWidth > n.clientWidth + 1;
      n.classList.toggle('ovf', over);
      if (over && !n.title) n.title = n.textContent;
    }));
  });
})(window.TC = window.TC || {});
