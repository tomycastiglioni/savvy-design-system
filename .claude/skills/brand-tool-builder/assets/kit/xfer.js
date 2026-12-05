/* ==========================================================================
   brand-tool kit · xfer.js — settingsTransfer: Export / Import (file) and
   Copy / Paste JSON. Imports are validated: right tool, known keys, values
   sanitized against DEF types (hex regex, ranges, options). Transient keys
   (uploads, DEF null) are never exported or imported.
   Payload {source:'brand-tool-settings', appId, version, exportedAt, values}
   Ported from Toolcraft (MIT, see core.js).
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc, $ } = TC;
  /** settingsTransfer({appId, fileName, version=1, exclude:[keys]}) */
  TC.settingsTransfer = function ({ appId = 'brand-tool', fileName, version = 1, exclude = [] } = {}) {
    const id = TC.reg('xfer', { appId, fileName: fileName || `${appId}-settings.json`, version, exclude });
    const b = (x, ic, l) => `<button type="button" class="btn sm" data-x="${x}">${TC.icon(ic, 12)}<span>${l}</span></button>`;
    return `<div class="tc-xfer" data-tc="${id}">
      <div class="xf-btns">${b('export', 'download', 'Export settings')}${b('import', 'upload', 'Import settings')}${b('copy', 'copy', 'Copy JSON')}${b('paste', 'paste', 'Paste JSON')}</div>
      <div class="xf-paste" hidden><textarea class="field-box code" aria-label="Settings JSON" spellcheck="false" placeholder="Paste settings JSON here"></textarea>
        <div class="xf-btns"><button type="button" class="btn sm solid" data-x="apply">Apply</button><button type="button" class="btn sm" data-x="cancel">Cancel</button></div></div>
      <input type="file" hidden accept="application/json,.json" aria-label="Import settings file"></div>`;
  };
  TC.settingsPayload = (store, o) => {
    const values = {};
    Object.entries(store.all()).forEach(([k, v]) => { if (!store.isTransient(k) && !(o.exclude || []).includes(k)) values[k] = v; });
    return { source: 'brand-tool-settings', appId: o.appId, version: o.version || 1, exportedAt: new Date().toISOString(), values };
  };
  /** parseSettings(text|object, store, o) -> sanitized values (throws Error with a user-facing message) */
  TC.parseSettings = function (text, store, o) {
    let j;
    try { j = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { throw new Error('That is not valid JSON.'); }
    if (!j || typeof j !== 'object' || Array.isArray(j) || j.source !== 'brand-tool-settings') throw new Error('Not a settings file for this tool.');
    if (j.appId !== o.appId) throw new Error(`These settings belong to "${String(j.appId).slice(0, 40)}", not this tool.`);
    if (typeof j.version !== 'number' || j.version > (o.version || 1)) throw new Error('These settings come from a newer version of this tool.');
    if (!j.values || typeof j.values !== 'object' || Array.isArray(j.values)) throw new Error('These settings have no values.');
    const raw = Object.assign({}, j.values);
    (o.exclude || []).forEach((k) => delete raw[k]);
    const clean = store.sanitize(raw);
    if (!Object.keys(clean).length) throw new Error('No settings in that file match this tool.');
    return clean;
  };
  TC.wirers.xfer = (el, o, store) => {
    const file = $(el, 'input[type=file]'), box = $(el, '.xf-paste'), ta = $(el, 'textarea');
    const json = () => JSON.stringify(TC.settingsPayload(store, o), null, 2);
    const apply = (text) => {
      try { const v = TC.parseSettings(text, store, o); store.replace(v, 'import'); TC.notify(`Imported ${Object.keys(v).length} settings`); return true; }
      catch (e) { TC.notify(e.message, { error: true }); return false; }
    };
    const showBox = (text) => { box.hidden = false; ta.value = text || ''; ta.focus(); if (text) ta.select(); };
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
      if (x === 'export') {
        if (TC.save) await TC.save({ filename: o.fileName, data: json(), type: 'application/json' });
        else if (await TC.copyText(json())) TC.notify(TC.strings.copied); else showBox(json());
      } else if (x === 'import') file.click();
      else if (x === 'copy') { if (await TC.copyText(json())) TC.notify('Settings copied'); else { showBox(json()); TC.notify('Clipboard blocked: copy the JSON below'); } }
      else if (x === 'paste') {
        let t = null;
        try { t = await navigator.clipboard.readText(); } catch (err) { /* blocked in sandboxed frames */ }
        if (t == null || !apply(t)) { showBox(t || ''); if (t == null) TC.notify('Paste the JSON below, then Apply'); }
      } else if (x === 'apply') { if (apply(ta.value)) box.hidden = true; }
      else if (x === 'cancel') { box.hidden = true; TC.status(''); }
    });
    file.addEventListener('change', async () => { const f = file.files && file.files[0]; file.value = ''; if (f) apply(await f.text()); });
    return { keys: [], noWatch: true };
  };
  /** copyText(text) -> Promise<boolean> (clipboard API, then execCommand) */
  TC.copyText = TC.copyText || async function (text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall through */ }
    try { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (e) { return false; }
  };
})(window.TC = window.TC || {});
