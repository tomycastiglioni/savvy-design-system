/* ==========================================================================
   brand-tool kit · export.js — saving files from a claude.ai artifact.

   TC.save({filename, data, type})  data: string | Blob | ArrayBuffer
     1. window.claude.use('downloads') (needs capabilities:{downloads:true})
     2. no downloads: clipboard (text, PNG)
     3. clipboard blocked too: a fallback dialog (image preview / text) with Copy + Download
   TC.canvasToBlob, TC.svgToPng, TC.copyPNG, TC.copyText, TC.fileName,
   TC.EXPORT_SCALES, TC.EXPORT_SIZES, TC.encodeGif (median-cut palette), TC.recordVideo.
   ========================================================================== */
(function (TC) {
  'use strict';
  const { esc } = TC;
  const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));

  /* ---- downloads capability: resolved once, pre-warmed at load (it can take a moment) */
  let dlP = null;
  TC.downloads = function () {
    if (!dlP) {
      const c = window.claude;
      dlP = c && typeof c.use === 'function'
        ? Promise.race([Promise.resolve().then(() => c.use('downloads')).catch(() => null), wait(10000, null)])
        : Promise.resolve(null);
    }
    return dlP;
  };
  TC.downloads();

  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', json: 'application/json', txt: 'text/plain', csv: 'text/csv', md: 'text/markdown', html: 'text/html', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf', zip: 'application/zip' };
  const extOf = (n) => (String(n).split('.').pop() || '').toLowerCase();
  const toBlob = (data, type) => (data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' }));

  /** fileName(base, ext) -> "base-20261205-1432.ext" */
  TC.fileName = function (base, ext) {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    return `${TC.slug(base || 'export')}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.${ext}`;
  };

  /** save({filename, data, type}) -> Promise<'downloads'|'clipboard'|'dialog'|'cancelled'|'failed'> */
  TC.save = async function ({ filename, data, type } = {}) {
    const ext = extOf(filename);
    type = type || (data instanceof Blob && data.type) || MIME[ext] || 'application/octet-stream';
    const dl = await TC.downloads();
    if (dl && typeof dl.save === 'function') {
      try { await dl.save({ filename, data }); TC.notify(`${TC.strings.saved} ${filename}`); return 'downloads'; }
      catch (e) {
        const code = e && e.code;
        if (code === 'declined') { TC.notify(TC.strings.cancelled); return 'cancelled'; }   // never auto-retry
        if (code === 'rate_limited') { TC.notify('Too many downloads at once. Try again in a moment.', { error: true }); return 'failed'; }
        if (code === 'too_large') { TC.notify('That file is too large to download. Try a smaller size.', { error: true }); return 'failed'; }
        /* unavailable / host_unavailable / rejected_extension / other: fall back below */
      }
    }
    const isText = typeof data === 'string' || /^(text\/|application\/json|image\/svg)/.test(type);
    if (isText) {
      const text = typeof data === 'string' ? data : await toBlob(data, type).text();
      if (await TC.copyText(text)) { TC.notify(`Downloads aren't available here. Copied ${ext.toUpperCase()} to the clipboard.`); return 'clipboard'; }
      fallbackDialog({ filename, text, type }); return 'dialog';
    }
    const blob = toBlob(data, type);
    if (type === 'image/png' && await TC.copyPNG(blob)) { TC.notify("Downloads aren't available here. Copied the PNG to the clipboard."); return 'clipboard'; }
    fallbackDialog({ filename, blob, type }); return 'dialog';
  };

  /* dedicated fallback dialog (never the settings-import textarea) */
  function fallbackDialog({ filename, blob, text, type }) {
    const isImg = blob && /^image\//.test(type);
    const url = blob ? URL.createObjectURL(blob) : null;
    const body = isImg
      ? `<p class="dl-note">Downloads aren't available here. Right-click (or long-press) the image to save or copy it.</p><img class="dl-preview" src="${url}" alt="${esc(filename)}">`
      : text != null
        ? `<p class="dl-note">Downloads aren't available here. Copy the text below and save it as <b>${esc(filename)}</b>.</p><textarea class="field-box code dl-text" readonly spellcheck="false" aria-label="${esc(filename)}">${esc(text)}</textarea>`
        : `<p class="dl-note">Downloads aren't available here, so ${esc(filename)} can't be saved from this page.</p>`;
    const buttons = [];
    if (text != null || isImg) buttons.push({ label: 'Copy', value: 'copy', icon: 'copy' });
    buttons.push({ label: 'Download', value: 'download', icon: 'download', primary: true });
    TC.status('Showing export in a dialog');
    TC.dialog({
      title: filename, body, buttons,
      onButton: async (v, d) => {
        if (v === 'copy') {
          const ok = text != null ? await TC.copyText(text) : await TC.copyPNG(blob);
          TC.notify(ok ? TC.strings.copied : 'Clipboard blocked. Select and copy it yourself.', { error: !ok });
          if (!ok && text != null) { const t = d.querySelector('textarea'); if (t) { t.focus(); t.select(); } }
          return false;
        }
        if (v === 'download') {   // works outside sandboxed frames (e.g. the file opened locally)
          const a = document.createElement('a'); a.href = url || URL.createObjectURL(new Blob([text], { type })); a.download = filename;
          document.body.appendChild(a); a.click(); a.remove();
          return false;
        }
      },
      onClose: () => { if (url) setTimeout(() => URL.revokeObjectURL(url), 0); }
    });
  }
  TC.fallbackDialog = fallbackDialog;

  /** copyText(text) -> Promise<boolean> */
  TC.copyText = async function (text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall through */ }
    try {
      const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;opacity:0';
      document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return !!ok;
    } catch (e) { return false; }
  };
  /** copyPNG(blob | canvas) -> Promise<boolean> */
  TC.copyPNG = async function (src) {
    try {
      if (!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) return false;
      const blob = src instanceof Blob ? src : await TC.canvasToBlob(src);
      await Promise.race([navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]), wait(3000).then(() => { throw new Error('timeout'); })]);
      return true;
    } catch (e) { return false; }
  };
  /** canvasToBlob(canvas, type='image/png', quality) -> Promise<Blob> */
  TC.canvasToBlob = (canvas, type = 'image/png', quality) => new Promise((res, rej) => {
    if (canvas.convertToBlob) { canvas.convertToBlob({ type, quality }).then(res, rej); return; }
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not encode the image.'))), type, quality);
  });
  /** svgToPng(svgString, w, h, {background}) -> Promise<Blob> — rasterises at w×h px */
  TC.svgToPng = async function (svg, w, h, o = {}) {
    if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not render the SVG.')); i.src = url; });
      const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h);
      const g = c.getContext('2d');
      if (o.background) { g.fillStyle = o.background; g.fillRect(0, 0, c.width, c.height); }
      g.drawImage(img, 0, 0, c.width, c.height);
      return await TC.canvasToBlob(c);
    } finally { URL.revokeObjectURL(url); }
  };
  /** svgIds(svg, prefix) — prefix every id and its url(#…)/href="#…" references (avoid clashes when combining SVGs) */
  TC.svgIds = (svg, prefix) => svg.replace(/\bid="([^"]+)"/g, `id="${prefix}-$1"`).replace(/url\(#([^)]+)\)/g, `url(#${prefix}-$1)`).replace(/href="#([^"]+)"/g, `href="#${prefix}-$1"`);

  /* ---- size presets */
  TC.EXPORT_SCALES = [{ value: 1, label: '1×' }, { value: 2, label: '2×' }, { value: 3, label: '3×' }, { value: 4, label: '4×' }];
  TC.EXPORT_SIZES = [
    { value: '1080x1080', label: 'Square · 1080 × 1080', w: 1080, h: 1080 },
    { value: '1080x1350', label: 'Portrait · 1080 × 1350', w: 1080, h: 1350 },
    { value: '1080x1920', label: 'Story · 1080 × 1920', w: 1080, h: 1920 },
    { value: '1920x1080', label: 'Landscape · 1920 × 1080', w: 1920, h: 1080 },
    { value: '1200x628', label: 'Link preview · 1200 × 628', w: 1200, h: 628 },
    { value: '2400x2400', label: 'Print · 2400 × 2400', w: 2400, h: 2400 }
  ];
  TC.exportSize = (value) => TC.EXPORT_SIZES.find((s) => s.value === value) || TC.EXPORT_SIZES[0];

  /* ================================================================ GIF encoder
     encodeGif(frames, {delay=80 ms, loop=0, colors=256}) -> Blob
     frames: ImageData | canvas. One global palette by median cut over a 15-bit histogram. */
  function histogram(frames, w, h) {
    const hist = new Uint32Array(32768), total = w * h * frames.length, step = Math.max(1, Math.floor(total / 400000));
    frames.forEach((d) => { for (let i = 0; i < w * h; i += step) { const p = i * 4; hist[((d[p] >> 3) << 10) | ((d[p + 1] >> 3) << 5) | (d[p + 2] >> 3)]++; } });
    return hist;
  }
  function medianCut(hist, n) {
    const cols = [];
    for (let k = 0; k < 32768; k++) if (hist[k]) cols.push([k >> 10, (k >> 5) & 31, k & 31, hist[k]]);
    const box = (c) => { const lo = [31, 31, 31], hi = [0, 0, 0]; let count = 0; c.forEach((x) => { for (let j = 0; j < 3; j++) { if (x[j] < lo[j]) lo[j] = x[j]; if (x[j] > hi[j]) hi[j] = x[j]; } count += x[3]; }); const r = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]; const ch = r.indexOf(Math.max(...r)); return { c, ch, range: r[ch], count }; };
    const boxes = cols.length ? [box(cols)] : [];
    while (boxes.length < n) {
      let bi = -1, best = 0;
      boxes.forEach((b, i) => { if (b.c.length > 1) { const s = b.range * Math.sqrt(b.count); if (s > best) { best = s; bi = i; } } });
      if (bi < 0) break;
      const b = boxes[bi]; b.c.sort((x, y) => x[b.ch] - y[b.ch]);
      let acc = 0, cut = 0; const half = b.count / 2;
      for (; cut < b.c.length - 1; cut++) { acc += b.c[cut][3]; if (acc >= half) break; }
      boxes.splice(bi, 1, box(b.c.slice(0, cut + 1)), box(b.c.slice(cut + 1)));
    }
    return boxes.map((b) => { let r = 0, g = 0, bl = 0, t = 0; b.c.forEach((x) => { r += x[0] * x[3]; g += x[1] * x[3]; bl += x[2] * x[3]; t += x[3]; }); return [Math.round((r / t) * 8.226), Math.round((g / t) * 8.226), Math.round((bl / t) * 8.226)]; });
  }
  function lzw(ix, minCode, out) {
    const clear = 1 << minCode, eoi = clear + 1, table = new Int16Array(1 << 20), used = [];
    let size = minCode + 1, next = eoi + 1, cur = 0, bits = 0, block = [];
    const byte = (b) => { block.push(b); if (block.length === 255) { out.push(255, ...block); block = []; } };
    const emit = (code) => { cur |= code << bits; bits += size; while (bits >= 8) { byte(cur & 255); cur >>>= 8; bits -= 8; } };
    out.push(minCode);
    emit(clear);
    let prefix = ix[0];
    for (let i = 1; i < ix.length; i++) {
      const k = ix[i], key = (prefix << 8) | k, c = table[key];
      if (c) { prefix = c - 1; continue; }
      emit(prefix);
      if (next === 4096) { emit(clear); used.forEach((u) => { table[u] = 0; }); used.length = 0; next = eoi + 1; size = minCode + 1; }
      else { if (next >= (1 << size)) size++; table[key] = next + 1; used.push(key); next++; }
      prefix = k;
    }
    emit(prefix); emit(eoi);
    if (bits > 0) byte(cur & 255);
    if (block.length) out.push(block.length, ...block);
    out.push(0);
  }
  TC.encodeGif = function (frames, o = {}) {
    if (!frames.length) throw new Error('No frames to encode.');
    const datas = frames.map((f) => (f.data ? f : f.getContext('2d').getImageData(0, 0, f.width, f.height)));
    const w = datas[0].width, h = datas[0].height;
    const pal = medianCut(histogram(datas.map((d) => d.data), w, h), Math.min(256, o.colors || 256));
    let bitsN = 1; while ((1 << bitsN) < pal.length) bitsN++;
    const palSize = 1 << bitsN; while (pal.length < palSize) pal.push([0, 0, 0]);
    const cache = new Int16Array(32768).fill(-1);
    const nearest = (r, g, b) => { let bi = 0, bd = Infinity; for (let i = 0; i < pal.length; i++) { const p = pal[i], d = (p[0] - r) ** 2 * 2 + (p[1] - g) ** 2 * 4 + (p[2] - b) ** 2 * 3; if (d < bd) { bd = d; bi = i; } } return bi; };
    const out = [];
    const u16 = (v) => out.push(v & 255, (v >> 8) & 255);
    out.push(...[...'GIF89a'].map((c) => c.charCodeAt(0)));
    u16(w); u16(h); out.push(0xF0 | (bitsN - 1), 0, 0);
    pal.forEach((p) => out.push(p[0], p[1], p[2]));
    out.push(0x21, 0xFF, 11, ...[...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)), 3, 1); u16(o.loop || 0); out.push(0);
    const delay = Math.round((o.delay || 80) / 10);
    datas.forEach((d) => {
      out.push(0x21, 0xF9, 4, 0x04); u16(delay); out.push(0, 0);
      out.push(0x2C); u16(0); u16(0); u16(w); u16(h); out.push(0);
      const px = d.data, ix = new Uint8Array(w * h);
      for (let i = 0, p = 0; i < ix.length; i++, p += 4) {
        const key = ((px[p] >> 3) << 10) | ((px[p + 1] >> 3) << 5) | (px[p + 2] >> 3);
        let c = cache[key]; if (c < 0) c = cache[key] = nearest(px[p], px[p + 1], px[p + 2]);
        ix[i] = c;
      }
      lzw(ix, Math.max(2, bitsN), out);
    });
    out.push(0x3B);
    return new Blob([new Uint8Array(out)], { type: 'image/gif' });
  };

  /* ================================================================ video
     recordVideo(canvas, {fps=30, seconds=4, drawFrame(t, i), bitrate}) -> Promise<{blob, ext, type}>
     MP4 where MediaRecorder supports it, else WebM. Records in real time. */
  TC.videoType = function () {
    if (!window.MediaRecorder) return null;
    return ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || null;
  };
  TC.recordVideo = async function (canvas, { fps = 30, seconds = 4, drawFrame, bitrate = 8e6 } = {}) {
    const type = TC.videoType();
    if (!type || !canvas.captureStream) throw new Error('Video recording is not supported in this browser.');
    const stream = canvas.captureStream(0), track = stream.getVideoTracks()[0];
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrate });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const done = new Promise((r) => { rec.onstop = r; });
    rec.start();
    const n = Math.max(1, Math.round(fps * seconds)), t0 = performance.now();
    for (let i = 0; i < n; i++) {
      if (drawFrame) await drawFrame(i / fps, i);
      if (track.requestFrame) track.requestFrame();
      const due = t0 + ((i + 1) * 1000) / fps - performance.now();
      await wait(Math.max(0, due));
    }
    rec.stop(); await done; track.stop();
    const base = type.split(';')[0];
    return { blob: new Blob(chunks, { type: base }), ext: base === 'video/mp4' ? 'mp4' : 'webm', type: base };
  };
})(window.TC = window.TC || {});
