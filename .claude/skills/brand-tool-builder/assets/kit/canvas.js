/* ==========================================================================
   brand-tool kit · canvas.js — infinite dotted canvas with artboards,
   pan/zoom, fit, file drop + paste, and the toolbar.

   canvas = TC.createCanvas(el, {world, onFiles, min, max, keys, fitPad})
     wheel pans · ⌘/Ctrl+wheel and pinch zoom at the cursor · Space-drag and
     middle-drag pan · two-finger pinch on touch · ⌘0 fit · ⌘1 100% · ⌘+/−
   Fit runs on first load, on Fit/⌘0 and when an artboard's size changes,
   never on window resize (the user's view is kept).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { $, $$, clamp, isEditable, esc } = TC;
  const LADDER = [10, 15, 20, 25, 33, 50, 67, 75, 100, 125, 150, 200, 300, 400, 600, 800];
  const isMobile = () => window.matchMedia && matchMedia('(max-width: 760px)').matches;
  const cssPx = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;

  TC.createCanvas = function (el, o = {}) {
    el = el || $('.tc-canvas');
    el.classList.add('tc-canvas');
    const world = o.world || $(el, '.tc-world') || el.appendChild(Object.assign(document.createElement('div'), { className: 'tc-world' }));
    const min = o.min || 10, max = o.max || 800, subs = new Set();
    const boards = new Map();
    let zoom = 100, off = { x: 0, y: 0 }, spaceDown = false, kbNav = false, fitted = false, fitRaf = 0;
    const cz = (z) => clamp(Math.round(z * 10) / 10, min, max);

    const apply = () => {
      el.style.setProperty('--z', String(zoom / 100));
      el.style.setProperty('--ox', off.x + 'px'); el.style.setProperty('--oy', off.y + 'px');
      subs.forEach((f) => f(zoom, off));
    };
    /** centre of the visible area (canvas minus panels and toolbar), relative to the canvas centre */
    const viewCentre = () => {
      if (isMobile()) return { x: 0, y: -12 };
      const pw = cssPx('--panel-w'), plw = cssPx('--panel-lw');
      return { x: ((plw ? plw + 10 : 0) - (pw ? pw + 10 : 0)) / 2, y: -20 };
    };
    const anchorFrom = (cx, cy) => { const r = el.getBoundingClientRect(); return { x: cx - r.left - r.width / 2, y: cy - r.top - r.height / 2 }; };
    function setZoom(next, anchor = viewCentre(), baseZoom = zoom, baseOff = off) {
      next = cz(next); const k = next / baseZoom;
      off = { x: anchor.x - (anchor.x - baseOff.x) * k, y: anchor.y - (anchor.y - baseOff.y) * k };
      zoom = next; apply();
    }
    function bbox() {
      if (!boards.size) return null;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      boards.forEach((b) => { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    function layout() {
      const list = [...boards.values()];
      const gap = o.gap || 80;
      const total = list.reduce((s, b) => s + b.w, 0) + gap * Math.max(0, list.length - 1);
      let x = -total / 2;
      list.forEach((b) => {
        b.x = b.fixed ? b.x : x; b.y = b.fixed ? b.y : -b.h / 2; x += b.w + gap;
        Object.assign(b.el.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
        if (b.labelEl) Object.assign(b.labelEl.style, { left: b.x + 'px', top: b.y + 'px', transform: `translateY(-100%) scale(calc(1 / var(--z))) translateY(-6px)` });
      });
    }
    const scheduleFit = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(() => api.fit()); };

    const api = {
      el, world,
      get zoom() { return zoom; }, get offset() { return Object.assign({}, off); },
      viewCentre,
      zoomIn: () => setZoom(LADDER.find((z) => z > zoom + 0.01) || max),
      zoomOut: () => setZoom([...LADDER].reverse().find((z) => z < zoom - 0.01) || min),
      reset: () => setZoom(100),
      setZoom,
      center() { const c = viewCentre(), b = bbox(); off = b ? { x: c.x - (b.x + b.w / 2) * zoom / 100, y: c.y - (b.y + b.h / 2) * zoom / 100 } : c; apply(); },
      /** fit(pad) — scale the artboards into the free area (canvas minus --panel-w / --panel-lw and the toolbar) */
      fit(pad = o.fitPad ?? 48) {
        const b = bbox(); if (!b) return api.center();
        const r = el.getBoundingClientRect();
        const mob = isMobile();
        if (mob) pad = Math.min(pad, 16);
        const pw = mob ? 0 : cssPx('--panel-w'), plw = mob ? 0 : cssPx('--panel-lw');
        const aw = r.width - (pw ? pw + 20 : 0) - (plw ? plw + 20 : 0) - pad * 2;
        const ah = r.height - pad * 2 - (mob ? 40 : 48);
        zoom = cz(Math.max(min, Math.floor(Math.min(aw / b.w, ah / b.h) * 100)));
        fitted = true;
        api.center();
      },
      /** artboard(id, {w, h, label, x, y, className}) — create or update; returns the element.
          A size change refits (unless o.autoFit === false); the first artboard fits on load. */
      artboard(id, spec) {
        let b = boards.get(id);
        if (!b) {
          const a = document.createElement('div');
          a.className = 'tc-artboard' + (spec.className ? ' ' + spec.className : '');
          a.dataset.artboard = id;
          let labelEl = null;
          if (spec.label !== false) { labelEl = document.createElement('div'); labelEl.className = 'tc-ab-label'; world.appendChild(labelEl); }
          world.appendChild(a);
          b = { id, el: a, labelEl, w: 0, h: 0, x: spec.x || 0, y: spec.y || 0, fixed: spec.x != null };
          boards.set(id, b);
        }
        const changed = b.w !== spec.w || b.h !== spec.h;
        b.w = spec.w; b.h = spec.h;
        if (b.labelEl) b.labelEl.textContent = spec.label || `${spec.w} × ${spec.h}`;
        if (changed) { layout(); if (o.autoFit !== false || !fitted) scheduleFit(); }
        return b.el;
      },
      removeArtboard(id) { const b = boards.get(id); if (!b) return; b.el.remove(); if (b.labelEl) b.labelEl.remove(); boards.delete(id); layout(); },
      artboards: () => [...boards.values()].map((b) => ({ id: b.id, el: b.el, w: b.w, h: b.h })),
      /** client point -> world coordinates */
      toWorld(cx, cy) { const a = anchorFrom(cx, cy); return { x: (a.x - off.x) / (zoom / 100), y: (a.y - off.y) / (zoom / 100) }; },
      onChange(fn) { subs.add(fn); return () => subs.delete(fn); }
    };

    /* wheel: pan; ⌘/Ctrl (and trackpad pinch) zoom at the cursor. Mobile: page scroll wins off the artboard. */
    el.addEventListener('wheel', (e) => {
      const zoomGesture = e.ctrlKey || e.metaKey;
      if (isMobile() && !zoomGesture && !(e.target.closest && e.target.closest('.tc-artboard'))) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
      if (zoomGesture) { const d = -e.deltaY * unit * 0.5; setZoom(zoom * Math.pow(2, d / 100), anchorFrom(e.clientX, e.clientY)); }
      else { off = { x: off.x - (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit, y: off.y - (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * unit }; apply(); }
    }, { passive: false });
    /* Safari trackpad gestures */
    let g = null;
    el.addEventListener('gesturestart', (e) => { e.preventDefault(); g = { z: zoom, off: Object.assign({}, off), a: anchorFrom(e.clientX, e.clientY) }; });
    el.addEventListener('gesturechange', (e) => { e.preventDefault(); if (g && e.scale > 0) setZoom(g.z * e.scale, g.a, g.z, g.off); });
    el.addEventListener('gestureend', (e) => { e.preventDefault(); g = null; });

    /* pointer pan / pinch */
    const touches = new Map(); let pan = null, pinch = null;
    const startPan = (e) => { e.preventDefault(); pan = { id: e.pointerId, x: e.clientX, y: e.clientY, off: Object.assign({}, off) }; el.classList.add('panning'); try { el.setPointerCapture(e.pointerId); } catch (err) { /* noop */ } };
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        const onBoard = !!e.target.closest('.tc-artboard');
        if (isMobile() && !onBoard && !touches.size) return;          // let the page scroll
        if (e.target.closest('[data-no-pan]')) return;
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (touches.size === 2) {
          e.preventDefault(); e.stopPropagation(); pan = null; el.classList.remove('panning');
          const [p1, p2] = [...touches.values()];
          pinch = { d: Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1, c: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }, z: zoom, off: Object.assign({}, off) };
          for (const id of touches.keys()) { try { el.setPointerCapture(id); } catch (err) { /* noop */ } }
        } else if (touches.size === 1) startPan(e);
        return;
      }
      if ((spaceDown && e.button === 0) || e.button === 1) { e.stopPropagation(); startPan(e); }
    }, true);
    el.addEventListener('pointermove', (e) => {
      if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && touches.size >= 2) {
        const [p1, p2] = [...touches.values()], d = Math.hypot(p2.x - p1.x, p2.y - p1.y), c = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        setZoom(pinch.z * (d / pinch.d), anchorFrom(pinch.c.x, pinch.c.y), pinch.z, pinch.off);
        off = { x: off.x + c.x - pinch.c.x, y: off.y + c.y - pinch.c.y }; apply(); return;
      }
      if (pan && pan.id === e.pointerId) { off = { x: pan.off.x + e.clientX - pan.x, y: pan.off.y + e.clientY - pan.y }; apply(); }
    }, true);
    const endPtr = (e) => {
      touches.delete(e.pointerId);
      if (touches.size < 2) pinch = null;
      if (pan && pan.id === e.pointerId) { pan = null; el.classList.remove('panning'); }
    };
    el.addEventListener('pointerup', endPtr, true);
    el.addEventListener('pointercancel', endPtr, true);
    el.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });

    /* Space-to-pan (not while typing; not when keyboard focus is on a control and the pointer is off the canvas) */
    const controlSel = 'button,a[href],[role=button],[role=slider],[role=combobox],[role=listbox],[role=switch],[role=checkbox],[role=radio]';
    const canClaim = (t) => { if (isEditable(t)) return false; const ctl = t instanceof Element && t.closest(controlSel); if (ctl && kbNav && !el.matches(':hover')) return false; return el.matches(':hover') || !ctl; };
    const cancelSpace = () => { spaceDown = false; el.classList.remove('pan-ready'); };
    document.addEventListener('pointerdown', () => { kbNav = false; }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' || e.key.startsWith('Arrow')) kbNav = true;
      if (o.keys !== false && (e.metaKey || e.ctrlKey) && !e.altKey && !isEditable(e.target)) {
        const k = e.key;
        if (k === '=' || k === '+') { e.preventDefault(); api.zoomIn(); return; }
        if (k === '-' || k === '_') { e.preventDefault(); api.zoomOut(); return; }
        if (k === '0') { e.preventDefault(); api.fit(); return; }
        if (k === '1') { e.preventDefault(); api.reset(); return; }
      }
      if ((e.code === 'Space' || e.key === ' ') && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && canClaim(e.target)) { e.preventDefault(); spaceDown = true; el.classList.add('pan-ready'); }
      else if ((e.code === 'Space' || e.key === ' ') && spaceDown) e.preventDefault();
    }, true);
    document.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.key === ' ') { if (spaceDown) e.preventDefault(); cancelSpace(); } }, true);
    addEventListener('blur', cancelSpace);
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancelSpace(); });
    /* browser ctrl-wheel zoom is blocked over the whole app (panels included) */
    document.addEventListener('wheel', (e) => { if ((e.ctrlKey || e.metaKey) && !el.contains(e.target)) e.preventDefault(); }, { passive: false, capture: true });

    /* files: drop onto the canvas, or paste images (ignored while typing in a field) */
    const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    el.addEventListener('dragenter', (e) => { if (hasFiles(e)) { e.preventDefault(); el.classList.add('drag-over'); } });
    el.addEventListener('dragover', (e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; el.classList.add('drag-over'); } });
    el.addEventListener('dragleave', (e) => { if (!el.contains(e.relatedTarget)) el.classList.remove('drag-over'); });
    el.addEventListener('drop', (e) => { if (!hasFiles(e)) return; e.preventDefault(); el.classList.remove('drag-over'); if (o.onFiles && e.dataTransfer.files.length) o.onFiles([...e.dataTransfer.files], 'drop'); });
    document.addEventListener('paste', (e) => {
      if (!o.onFiles || isEditable(e.target) || isEditable(document.activeElement)) return;
      const files = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => f.type.startsWith('image/'));
      if (files.length) { e.preventDefault(); o.onFiles(files, 'paste'); }
    });

    apply();
    return api;
  };

  /* ================================================================ toolbar */
  /** toolbar({history, zoom, theme, fit}) — undo, redo | zoom out, %, zoom in | theme, fit */
  TC.toolbar = function ({ history = true, zoom = true, theme = true, fit = true } = {}) {
    const b = (act, ic, lbl, tip, cls = '') => `<button type="button" class="ibtn ${cls}" data-tb="${act}" aria-label="${esc(lbl)}" data-tip="${esc(tip || lbl)}">${TC.icon(ic)}</button>`;
    const mod = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl+';
    const parts = [];
    if (history) parts.push(b('undo', 'undo', 'Undo', `Undo (${mod}Z)`, 'tight') + b('redo', 'redo', 'Redo', `Redo (${mod === '⌘' ? '⇧⌘Z' : 'Ctrl+Y'})`));
    if (zoom) parts.push(b('zoomOut', 'zoomOut', 'Zoom out', `Zoom out (${mod}−)`) + `<button type="button" class="tb-zoom" data-tb="reset" aria-label="Zoom 100%" data-tip="Zoom to 100% (${mod}1)">100%</button>` + b('zoomIn', 'zoomIn', 'Zoom in', `Zoom in (${mod}+)`));
    const tail = [];
    if (theme) tail.push(b('theme', 'sun', 'Light theme'));
    if (fit) tail.push(b('fit', 'fit', 'Fit to screen', `Fit to screen (${mod}0)`));
    if (tail.length) parts.push(tail.join(''));
    return `<div class="tc-toolbar" role="toolbar" aria-label="Canvas">${parts.join('<span class="tb-div" aria-hidden="true"></span>')}</div>`;
  };
  /** wireToolbar(el, {store, canvas}) — undo/redo states follow the store; % follows the canvas */
  TC.wireToolbar = function (bar, { store, canvas } = {}) {
    const zoomEl = $(bar, '.tb-zoom');
    const sync = () => {
      const u = $(bar, '[data-tb=undo]'), r = $(bar, '[data-tb=redo]');
      if (u && store) u.disabled = !store.canUndo();
      if (r && store) r.disabled = !store.canRedo();
      if (zoomEl && canvas) { const z = Math.round(canvas.zoom); zoomEl.textContent = z + '%'; zoomEl.setAttribute('aria-label', `Zoom ${z}%, set to 100%`); }
      const t = $(bar, '[data-tb=theme]');
      if (t) { const dark = TC.theme.resolved() === 'dark'; const l = dark ? 'Light theme' : 'Dark theme'; t.innerHTML = TC.icon(dark ? 'sun' : 'moon'); t.setAttribute('aria-label', l); t.dataset.tip = l; TC.refreshTip(t); }
    };
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tb]'); if (!b) return; const a = b.dataset.tb;
      if (a === 'undo') store.undo(); else if (a === 'redo') store.redo();
      else if (a === 'theme') TC.theme.toggle();
      else if (canvas && canvas[a]) canvas[a]();
      sync();
    });
    bar.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const bs = $$(bar, 'button:not(:disabled)'), i = bs.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault(); bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length].focus();
    });
    if (store) store.subscribe(sync);
    if (canvas) canvas.onChange(sync);
    TC.theme.onChange(sync);
    sync();
    return { sync };
  };
})(window.TC = window.TC || {});
