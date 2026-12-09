/* ==========================================================================
   Savvy Town Kit · motion engine v0.2
   - One global clock that only advances in whole frames (default 10 fps).
   - Boil: three independent displacement filters re-seeded every other frame,
     so neighboring elements never wobble in sync.
   - Animated paper grain (offset jumps every frame).
   - Sprite sequences (replacement animation: robot walk, box opening…).
   - Auto connectors measured from layout, with a fixed gap so every arrow
     has the same length.
   - Pencil marks: underline, circle, tick, arrow — drawn with a pencil
     that follows the tip.
   ========================================================================== */
(() => {
  const K = (window.TownKit = {
    fps: 10,
    boil: true,
    grain: true,
    reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  });

  /* ---------- filters injected once ---------- */
  const FILTERS = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <filter id="boil" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="1" seed="1"/><feDisplacementMap in="SourceGraphic" scale="1.8" data-s="1.8" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="boilw" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1200" height="800" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="1" seed="1"/><feDisplacementMap in="SourceGraphic" scale="1.8" data-s="1.8" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="boil2" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.026" numOctaves="1" seed="2"/><feDisplacementMap in="SourceGraphic" scale="1.8" data-s="1.8" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="boil3" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="1" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.4" data-s="2.4" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="boilx" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.024" numOctaves="1" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="pencil" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1400" height="1000"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" result="d"/><feComposite in="d" in2="n" operator="arithmetic" k1="0" k2="1" k3="-.35" k4="0"/></filter>
    <filter id="litmin" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="1" seed="3" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale=".6" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="litfill" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".3" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="1.3" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="9" result="s"/><feComponentTransfer in="s" result="m"><feFuncA type="discrete" tableValues="1 1 1 1 1 1 1 1 1 1 1 0"/></feComponentTransfer><feComposite in="d" in2="m" operator="in"/></filter>
    <filter id="tex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.25" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in" result="t"/><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="1"/><feDisplacementMap in="t" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>
  </svg>`;

  /* ---------- easing ---------- */
  const E = {
    lin: t => t,
    out: t => 1 - Math.pow(1 - t, 3),
    in: t => t * t * t,
    inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  K.F = n => n / K.fps;              // frames → seconds (timings read in frames)

  /* ---------- timeline ---------- */
  const running = new Set();
  class Timeline {
    constructor() { this.items = []; this.dur = 0; this.frame = -1; }
    add(at, dur, fn, ease = "out") {
      this.items.push({ at, dur: Math.max(dur, 0.0001), fn, ease: E[ease] || ease, last: -1 });
      this.dur = Math.max(this.dur, at + dur);
      return this;
    }
    at(t, fn) { return this.add(t, 0.0001, p => { if (p >= 1) fn(); }, "lin"); }
    /* run fn on every frame for a span (sprites, idle loops) */
    each(at, dur, fn) { this.add(at, dur, fn, "lin"); this.items[this.items.length - 1].every = true; return this; }
    reset() { for (let i = this.items.length - 1; i >= 0; i--) { const it = this.items[i]; it.fn(0, 0); it.last = 0; } }  // earliest item sets the start state; frames never re-apply p = 0
    play() {
      this.reset(); this.frame = -1; this.start = performance.now();
      running.add(this);
      if (K.reduced) { this.render(this.dur + 1); running.delete(this); }
      return this;
    }
    render(tq) {
      const f = Math.round(tq * K.fps);
      for (const it of this.items) {
        const p = clamp((tq - it.at) / it.dur);
        if (p === it.last && !(it.every && p > 0 && p < 1)) continue;
        it.last = p; it.fn(it.ease(p), f);
      }
    }
  }
  K.timeline = () => new Timeline();

  /* ---------- global frame clock ---------- */
  const seeds = [1, 2, 3, 4];
  let lastFrame = -1;
  function loop(now) {
    const frame = Math.floor(now / (1000 / K.fps));
    if (frame !== lastFrame) {
      lastFrame = frame;
      const hold = K.amp === "subtle" ? 3 : 2;
      if (frame % (K.amp === "subtle" ? 4 : 2) === 0) motionVars(frame);   // cheap; demos of every style run side by side
      if (K.boil && K.mode === "boil" && frame % hold === 0) {
        ["boil", "boil2", "boil3", "boilw"].forEach((id, i) => {
          const t = document.querySelector(`#${id} feTurbulence`); if (!t) return;
          seeds[i] = ((seeds[i] + i + 1) % 7) + 1; t.setAttribute("seed", seeds[i]);
        });
      }
      if (frame % 3 === 0) { const t = document.querySelector("#boilx feTurbulence"); if (t) t.setAttribute("seed", (frame / 3) % 7 + 1); }
      if (K.grain) {
        document.documentElement.style.setProperty("--gx", `${(frame * 37) % 160}px`);
        document.documentElement.style.setProperty("--gy", `${(frame * 71) % 160}px`);
      }
      for (const tl of running) {
        const f = Math.floor(((now - tl.start) / 1000) * K.fps);
        if (f === tl.frame) continue;
        tl.frame = f;
        const tq = f / K.fps;
        tl.render(tq);
        if (tq > tl.dur) running.delete(tl);
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- motion styles: boil | jitter | redraw | misregister | still ----------
     Global CSS vars, three independent sets so neighbors never move together. */
  K.mode = "boil"; K.amp = "subtle";
  const AMP = { subtle: 0.4, medium: 0.75, strong: 1.25 };
  function rnd(f, i) { const x = Math.sin(f * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); }
  const sv = (k, v) => document.documentElement.style.setProperty(k, v);
  function motionVars(frame) {
    const f = Math.floor(frame / 2), A = AMP[K.amp] || 1;
    for (let i = 1; i <= 3; i++) {
      const r = j => (rnd(f, i * 10 + j) * 2 - 1) * A;
      sv(`--j${i}x`, `${(r(1) * 0.9).toFixed(2)}px`); sv(`--j${i}y`, `${(r(2) * 0.9).toFixed(2)}px`); sv(`--j${i}r`, `${(r(3) * 0.35).toFixed(2)}deg`);
      const a = j => `${(3 + r(20 + j) * 2.5).toFixed(1)}px`;
      sv(`--r${i}`, `${a(1)} ${a(2)} ${a(3)} ${a(4)} / ${a(5)} ${a(6)} ${a(7)} ${a(8)}`);
      sv(`--i${i}`, `${(r(5) * 1.1).toFixed(1)}px ${(r(6) * 1.1).toFixed(1)}px ${(r(7) * 1.1).toFixed(1)}px ${(r(8) * 1.1).toFixed(1)}px`);
      sv(`--m${i}x`, `${(1.6 + r(9) * 1.2).toFixed(1)}px`); sv(`--m${i}y`, `${(1.2 + r(10) * 1.2).toFixed(1)}px`);
    }
  }
  K.setMode = m => {
    document.body.classList.remove("m-" + K.mode); K.mode = m; document.body.classList.add("m-" + m);
    K.setAmp && K.setAmp(K.amp);
  };
  /* intensity: how far boil displaces and jitter shuffles */
  K.setAmp = a => {
    K.amp = a; const A = K.mode === "boil" ? AMP[a] || 1 : 0;
    document.querySelectorAll("feDisplacementMap[data-s]").forEach(d => d.setAttribute("scale", (+d.dataset.s * A).toFixed(2)));
  };
  /* icon style: illustrated (webp) | minimal | filled (code-drawn svg) */
  K.icons = "illus";
  K.applyIcons = () => {
    document.querySelectorAll('img[src*="/icons"]').forEach(img => {
      const src = img.getAttribute("src"), m = src.match(/^(.*\/)icons(?:-[a-z]+)?\/([a-z]+)\.(webp|svg)$/); if (!m) return;
      const ext = { minimal: "svg", filled: "svg" }[K.icons] || "webp";
      const want = K.icons === "illus" ? `${m[1]}icons/${m[2]}.webp` : `${m[1]}icons-${K.icons}/${m[2]}.${ext}`;
      if (src !== want) img.setAttribute("src", want);
    });
  };

  /* ---------- tween helpers: return fn(p, frame) ---------- */
  const tf = (el, s) => { el.style.transform = s; };
  const H = (K.fx = {
    show(el) { return p => { el.style.opacity = p > 0 ? 1 : 0; }; },
    fade(el, from = 0, to = 1) { return p => { el.style.opacity = lerp(from, to, p); }; },
    hide(el) { return p => { el.style.opacity = 1 - p; }; },
    rise(el, dy = 6) { return p => { el.style.opacity = p; tf(el, `translateY(${lerp(dy, 0, p)}px)`); }; },
    move(el, x0, y0, x1, y1) { return p => tf(el, `translate(${lerp(x0, x1, p)}px, ${lerp(y0, y1, p)}px)`); },
    scale(el, s0, s1) { return p => tf(el, `scale(${lerp(s0, s1, p)})`); },
    /* ink settle: blur → sharp */
    ink(el) { return p => { el.style.opacity = clamp(p * 1.6); el.style.filter = p >= 1 ? "" : `blur(${lerp(2.4, 0, p)}px)`; }; },
    /* write-on: a line is revealed left → right in stepped frames, boiling while it writes */
    write(el) {
      return p => {
        el.style.opacity = p > 0 ? 1 : 0;
        el.style.clipPath = p >= 1 ? "" : `inset(-20% ${100 - p * 100}% -20% 0)`;
        el.style.filter = p > 0 && p < 1 ? "url(#boil3)" : "";
      };
    },
    /* jitter-in: a line drops 4px and shuffles 1.5px on alternate frames */
    jitter(el) {
      return (p, f) => {
        el.style.opacity = p > 0 ? 1 : 0;
        const j = p > 0 && p < 1 ? (f % 2 ? 1.5 : -1.5) : 0;
        tf(el, `translate(${j}px, ${lerp(4, 0, p)}px)`);
        el.style.letterSpacing = p > 0 && p < 1 ? `${lerp(0.06, 0, p)}em` : "";
      };
    },
    /* Mac 01 · letter by letter: one letter per frame (or `per` per frame); each new letter lands loose and
       pulls in to its neighbors, so the tracking tightens as the word grows. Optional light scribble underline
       draws in and erases itself. Use with ease "lin" and duration F(fn.frames). */
    letters(el, o = {}) {
      const ls = splitLetters(el), N = ls.length, per = o.per || 1, fs = parseFloat(getComputedStyle(el).fontSize);
      const loose = (o.loose ?? 0.09) * fs, steps = Math.ceil(N / per), sc = o.scribble ? scribble(el, ls) : null;
      const frames = steps + (o.settle ?? (sc ? 11 : 6));
      const fn = p => {
        el.style.visibility = "visible";
        const k = Math.round(p * frames); let acc = 0;
        ls.forEach((sp, j) => {
          const age = k - Math.floor(j / per), on = p > 0 && age >= 0;
          sp.style.visibility = on ? "visible" : "hidden";
          if (on && j > 0) acc += loose * Math.pow(0.42, age);
          sp.style.left = on && p < 1 ? `${acc.toFixed(1)}px` : "0px";
        });
        if (sc) sc(p, k, steps);
      };
      fn.frames = frames; return fn;
    },
    /* Mac 02 · lines push up: each line appears whole, `gap` frames apart; the block re-centers and drifts up
       in stepped ease-out until it settles. Lines are .ln children, or measured from the wrapped text. */
    lines(el, o = {}) {
      const gs = splitLines(el), n = gs.length, gap = o.gap || 4;
      const lh = n > 1 ? gs[1][0].offsetTop - gs[0][0].offsetTop : el.offsetHeight;
      const frames = (n - 1) * gap + (o.settle ?? 8), off = []; let cur = null;
      for (let k = 0; k <= frames; k++) { const vis = Math.min(n, Math.floor(k / gap) + 1), target = (n - vis) * lh / 2; cur = cur === null ? target : target + (cur - target) * 0.48; off.push(cur); }
      const fn = p => {
        el.style.visibility = "visible";
        const k = Math.round(p * frames), vis = p > 0 ? Math.min(n, Math.floor(k / gap) + 1) : 0;
        gs.forEach((g, i) => g.forEach(w => (w.style.visibility = i < vis ? "visible" : "hidden")));
        tf(el, p > 0 && p < 1 ? `translateY(${off[k].toFixed(1)}px)` : "");
      };
      fn.frames = frames; return fn;
    },
    /* card text: every text block in a card comes in with Mac 01 (single line) or Mac 02 (wrapped, one line at a
       time), staggered top to bottom. Skips logos, marks, counters and values another tween writes. */
    textIn(card, o = {}) {
      if (!card._leaves) {
        const skip = ".logo,.stamp,.avatar,.cnt,.val,[data-v],[data-noanim],svg,.caret,.litwin";
        const all = [...card.querySelectorAll("*")].filter(e => !e.closest(skip) && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()));
        card._leaves = all.filter(e => !all.some(a => a !== e && a.contains(e))).map(e => {
          const r = document.createRange(); r.selectNodeContents(e);
          const tops = new Set([...r.getClientRects()].filter(x => x.width > 1).map(x => Math.round(x.top / 4)));
          return { el: e, multi: tops.size > 1 && getComputedStyle(e).display !== "inline" };
        });
      }
      const stag = o.stagger ?? 2, subs = card._leaves.map(({ el, multi }, i) => {
        const len = el.textContent.trim().length;
        const fn = multi ? H.lines(el, { gap: 4, settle: 6 }) : H.letters(el, { per: Math.max(1, Math.ceil(len / 7)), settle: 4 });
        return { fn, at: i * stag };
      });
      // logos ride with the line they sit on: they appear when that line starts, not before
      const logos = [...card.querySelectorAll(".logo")].map(lg => {
        const i = card._leaves.findIndex(({ el }) => lg.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { lg, at: i < 0 ? 0 : i * stag };
      });
      const frames = subs.reduce((m, s) => Math.max(m, s.at + s.fn.frames), 1);
      const fn = p => { const k = p * frames; subs.forEach(s => s.fn(p >= 1 ? 1 : clamp((k - s.at) / s.fn.frames))); logos.forEach(o => (o.lg.style.visibility = p >= 1 || (p > 0 && k >= o.at) ? "" : "hidden")); };
      fn.frames = frames; return fn;
    },
    /* typewriter (typed prompts only): characters strike one after another at ~2 per frame, a pause after each word
       and longer after punctuation. A text caret rides the last letter and keeps blinking there once typing ends. */
    typewrite(el, o = {}) {
      const ls = splitLetters(el), per = o.per || 2, at = []; let acc = 0;
      ls.forEach((sp, j) => {
        at.push(Math.floor(acc)); acc += 1 / per;
        const ch = sp.textContent, endWord = !sp.nextElementSibling;
        if (endWord) acc += 0.35; if (endWord && /[.,!?;:]/.test(ch)) acc += 2;
      });
      const caret = el._caret || (el._caret = Object.assign(document.createElement("span"), { className: "tw-caret" }));
      const steps = Math.ceil(acc), frames = steps + (o.settle ?? 4);
      const fn = p => {
        el.style.visibility = "visible";
        const k = Math.round(p * frames); let last = null;
        ls.forEach((sp, j) => { const on = p > 0 && k >= at[j]; sp.style.visibility = on ? "visible" : "hidden"; if (on) last = sp; });
        const sc = el.parentElement && el.parentElement.querySelector(":scope > .caret"); if (sc) sc.style.display = "none";
        if (p > 0) { (last || ls[0]).after(caret); caret.style.visibility = last ? "visible" : "hidden"; caret.classList.toggle("blink", p >= 1); } else caret.remove();
      };
      fn.frames = frames; return fn;
    },
    type(el, text) {
      text = text ?? el.dataset.text ?? el.textContent; el.dataset.text = text;
      if (!el.firstChild) el.appendChild(document.createTextNode(""));
      return p => { el.firstChild.nodeValue = text.slice(0, Math.round(p * text.length)); };
    },
    draw(path) {
      const len = path.getTotalLength(); path.style.strokeDasharray = `${len} ${len}`;
      const attr = path.hasAttribute("marker-end") ? "marker-end" : null, m = attr && path.getAttribute(attr);
      return p => {
        path.style.strokeDashoffset = len * (1 - p);
        path.style.opacity = p > 0 ? 1 : 0;
        if (m) p >= 1 ? path.setAttribute(attr, m) : path.removeAttribute(attr);
      };
    },
    /* draw a path with a pencil image riding the tip (pencil's tip = its bottom-left corner) */
    pencilDraw(path, pencil) {
      const d = H.draw(path), len = path.getTotalLength();
      return p => {
        d(p);
        if (!pencil) return;
        const pt = path.getPointAtLength(len * p);
        pencil.style.opacity = p > 0 && p < 1 ? 1 : 0;
        tf(pencil, `translate(${pt.x}px, ${pt.y - pencil.offsetHeight}px)`);
      };
    },
    stamp(el, rot = -5) {
      return p => {
        el.style.opacity = p === 0 ? 0 : clamp(0.35 + p);
        tf(el, `rotate(${rot}deg) scale(${lerp(1.7, 1, p)})`);
      };
    },
    /* sprite: swap the image every `hold` frames while active */
    sprite(img, srcs, hold = 1) { return (p, f) => { if (p > 0) img.src = srcs[Math.floor(f / hold) % srcs.length]; }; },
    /* play a sequence once over the span (box opening, paper rising…) */
    seq(img, srcs) { return p => { img.src = srcs[Math.min(srcs.length - 1, Math.floor(p * srcs.length))]; }; },
    /* replacement-animation walk: position steps + walk cycle (use with tl.each) */
    walk(el, img, srcs, x0, x1, y = 0) {
      return (p, f) => {
        if (p > 0) el.style.opacity = 1;
        tf(el, `translate(${lerp(x0, x1, p)}px, ${y}px)`);
        img.src = srcs[p > 0 && p < 1 ? f % srcs.length : 0];
      };
    },
    count(el, n, fmt = v => v) { return p => { el.textContent = fmt(Math.round(p * n)); }; },
    mark(el, to) { const from = el.dataset.mark || "pending"; el.dataset.mark = from; return p => { el.innerHTML = markSVG(p >= 1 ? to : from); }; },
    text(el, to) { const from = el.dataset.from ?? (el.dataset.from = el.textContent); return p => { el.textContent = p >= 1 ? to : from; }; },
    cls(el, c, on = true) { return p => el.classList.toggle(c, on ? p >= 1 : p < 1); },
  });

  /* ---------- drawn assets ---------- */
  function markSVG(type) {
    if (type === "done") return `<svg class="mark mark--done" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><path d="M6.2 10.4 L8.8 13 L14 7.4"/></svg>`;
    if (type === "person") return `<svg class="mark mark--person" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><path d="M10 6.5 V10.5 M10 13.2 V13.4" stroke="#1C1B18" stroke-width="1.6"/></svg>`;
    return `<svg class="mark mark--pending" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/></svg>`;
  }

  /* ---------- text splitting (once per element, nesting kept) ---------- */
  const walkText = (el, wrapWord) => {
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    while (tw.nextNode()) if (tw.currentNode.nodeValue.trim()) nodes.push(tw.currentNode);
    nodes.forEach(t => {
      const frag = document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(part => { if (!part) return; if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part)); else frag.appendChild(wrapWord(part)); });
      t.replaceWith(frag);
    });
  };
  const splitLetters = el => {
    if (el._letters) return el._letters;
    const out = [];
    walkText(el, word => { const w = document.createElement("span"); w.className = "nw";
      [...word].forEach(ch => { const c = document.createElement("span"); c.className = "lt"; c.textContent = ch; w.appendChild(c); out.push(c); }); return w; });
    return (el._letters = out);
  };
  const splitLines = el => {
    if (el._lines) return el._lines;
    const lns = [...el.querySelectorAll(":scope > .ln")];
    if (lns.length) return (el._lines = lns.map(l => [l]));
    const words = [];
    walkText(el, word => { const w = document.createElement("span"); w.className = "wd"; w.textContent = word; words.push(w); return w; });
    const groups = []; let top = null;
    words.forEach(w => { if (top === null || Math.abs(w.offsetTop - top) > 4) { groups.push([]); top = w.offsetTop; } groups[groups.length - 1].push(w); });
    return (el._lines = groups);
  };
  // light scribble under a title: two loose paper-white strokes that draw with the letters, then erase
  const scribble = (el, ls) => {
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    const last = ls[ls.length - 1], x0 = ls[0].offsetLeft, x1 = last.offsetLeft + last.offsetWidth, w = x1 - x0;
    const y = ls[0].offsetTop + ls[0].offsetHeight * 0.98, sw = Math.max(1.4, parseFloat(getComputedStyle(el).fontSize) * 0.028);
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "scribble"); el.appendChild(svg);
    const mk = d => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("stroke-width", sw); svg.appendChild(p); return p; };
    const a = mk(`M${x0 + w * 0.08} ${y} C ${x0 + w * 0.35} ${y - sw}, ${x0 + w * 0.7} ${y + sw * 0.6}, ${x1 + w * 0.02} ${y - sw * 0.4}`);
    const b = mk(`M${x0 + w * 0.15} ${y + sw * 3.2} C ${x0 + w * 0.4} ${y + sw * 2}, ${x0 + w * 0.62} ${y + sw * 4}, ${x0 + w * 0.86} ${y + sw * 2.6}`);
    const La = a.getTotalLength(), Lb = b.getTotalLength();
    return (p, k, steps) => {
      const da = clamp(k / steps), db = clamp((k - steps * 0.5) / (steps * 0.6)), er = clamp((k - steps - 4) / 5);
      [[a, La, da], [b, Lb, db]].forEach(([q, L, d]) => { q.style.strokeDasharray = `${L} ${L}`; q.style.strokeDashoffset = er > 0 ? -L * er : L * (1 - d); q.style.opacity = p > 0 && p < 1 ? 1 : 0; });
    };
  };
  K.tw = (tl, at, el, o) => { const fn = H.typewrite(el, o); tl.add(at, K.F(fn.frames), fn, "lin"); return fn.frames; };
  K.txt = (tl, at, el, o) => { const fn = H.textIn(el, o); tl.add(at, K.F(fn.frames), fn, "lin"); return fn.frames; };
  K.markSVG = markSVG;
  K.litwin = (on = 1) => `<span class="litwin" aria-hidden="true">${[0, 1, 2, 3].map(i => `<i class="${i === on ? "on" : ""}"></i>`).join("")}</span>`;

  /* logos: monochrome forest, textured + boiling */
  K.logo = (name, cls = "") => {
    const L = window.TownLogos || {};
    const words = { schwab: "Schwab", fidelity: "Fidelity", docusign: "DocuSign", custodian: "Custodian" };
    if (words[name]) return `<span class="logo logo--word ${cls}">${words[name]}</span>`;
    if (!L[name]) return "";
    const vb = name === "salesforce" ? "-1 2 31 23" : "0 0 24 24";
    return `<svg class="logo ${cls}" viewBox="${vb}" role="img" aria-label="${name}"><path d="${L[name]}"/></svg>`;
  };

  /* ---------- connectors ---------- */
  K.defs = `<defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M1.5 1.5 L8.5 5 L1.5 8.5" fill="none" stroke="#1C1B18" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></marker>
    <marker id="arrow-gold" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M1.5 1.5 L8.5 5 L1.5 8.5" fill="none" stroke="#C4952F" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>
    <marker id="finial" viewBox="0 0 14 12" refX="12" refY="6" markerWidth="14" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M1 6 L5 2.6 L13 6 L5 9.4 Z" fill="#1F4A37"/><circle cx="3.2" cy="6" r="1.4" fill="#C4952F"/></marker>
    <marker id="arrow-pencil" viewBox="0 0 12 12" refX="9.6" refY="6" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M2 2.2 Q6 4.6 9.6 6.1 M2.4 10 Q6 7.4 9.6 5.9" fill="none" stroke="#5B574E" stroke-width="1.3" stroke-linecap="round"/></marker>
    <marker id="rivet" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse"><circle cx="5" cy="5" r="3.6" fill="#C4952F" stroke="#1F4A37" stroke-width="1.2"/></marker>
  </defs>`;
  /* position of an element inside its .stage, from layout (ignores animation transforms) */
  K.box = el => {
    let x = 0, y = 0, n = el;
    while (n && !n.classList.contains("stage")) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight, cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2, r: x + el.offsetWidth, b: y + el.offsetHeight };
  };
  K.anchor = (el, side, t = 0.5) => {
    const b = K.box(el);
    return { l: [b.x, b.y + b.h * t], r: [b.r, b.y + b.h * t], t: [b.x + b.w * t, b.y], b: [b.x + b.w * t, b.b] }[side];
  };
  K.svgPath = (svg, d, cls = "wire", marker = "arrow", start = false) => {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", d); p.setAttribute("class", cls);
    if (marker) p.setAttribute(start ? "marker-start" : "marker-end", `url(#${marker})`);
    svg.appendChild(p); return p;
  };
  /* link two elements; gap = space before the target so every arrowhead sits the same */
  K.link = (svg, a, sa, b, sb, o = {}) => {
    const g = o.gap ?? 6, [x1, y1] = K.anchor(a, sa, o.ta ?? 0.5), [x2r, y2r] = K.anchor(b, sb, o.tb ?? 0.5);
    const dir = { l: [-1, 0], r: [1, 0], t: [0, -1], b: [0, 1] };
    const x2 = x2r + dir[sb][0] * g, y2 = (o.y2 ?? y2r) + dir[sb][1] * g;
    const sx = x1 + dir[sa][0] * (o.gapA ?? 0), sy = (o.y1 ?? y1) + dir[sa][1] * (o.gapA ?? 0);
    let d;
    if (Math.abs(sy - y2) < 1 || Math.abs(sx - x2) < 1) d = `M${sx} ${sy} L${x2} ${y2}`;
    else if (sa === "l" || sa === "r") { const mx = o.mid ?? Math.round((sx + x2) / 2); d = `M${sx} ${sy} H${mx} V${y2} H${x2}`; }
    else { const my = o.mid ?? Math.round((sy + y2) / 2); d = `M${sx} ${sy} V${my} H${x2} V${y2}`; }
    return K.svgPath(svg, d, o.cls || "wire", o.marker === undefined ? "arrow" : o.marker);
  };
  K.wires = stage => { const s = stage.querySelector("svg.wires"); s.innerHTML = K.defs; return s; };

  /* pencil marks around an element: underline | circle | tick | strike */
  K.pencilMark = (svg, el, kind = "underline", pad = 4) => {
    const b = K.box(el); let d;
    if (kind === "underline") { const y = b.b + pad; d = `M${b.x - 2} ${y + 1} C ${b.x + b.w * 0.3} ${y - 1.5}, ${b.x + b.w * 0.7} ${y + 2.5}, ${b.r + 4} ${y - 1}`; }
    else if (kind === "circle") {
      const cx = b.cx, cy = b.cy, rx = b.w / 2 + pad + 6, ry = b.h / 2 + pad + 2;
      d = `M${cx - rx * 0.2} ${cy - ry} C ${cx + rx * 0.9} ${cy - ry * 1.1}, ${cx + rx * 1.08} ${cy + ry * 0.9}, ${cx} ${cy + ry} C ${cx - rx * 1.1} ${cy + ry * 1.05}, ${cx - rx * 1.05} ${cy - ry * 0.9}, ${cx + rx * 0.25} ${cy - ry * 1.08}`;
    } else if (kind === "tick") { d = `M${b.r + 8} ${b.cy} l5 6 l11 -14`; }
    else if (kind === "strike") { d = `M${b.x - 3} ${b.cy + 1} L${b.r + 3} ${b.cy - 1}`; }
    return K.svgPath(svg, d, "pencil-line", null);
  };

  /* ---------- stage scaling (scenes authored at 960×540 unless data-w/h) ---------- */
  function fit() {
    document.querySelectorAll(".stage-wrap").forEach(w => {
      const s = w.querySelector(".stage"); if (!s) return;
      const W = +s.dataset.w || 960, Hh = +s.dataset.h || 540;
      const k = w.clientWidth / W; s.style.transform = `scale(${k})`; w.style.height = `${Hh * k}px`;
    });
  }
  window.addEventListener("resize", fit);
  K.fit = fit;

  /* preload image sequences so sprite swaps never flash */
  K.preload = srcs => srcs.forEach(s => { const i = new Image(); i.src = s; });

  /* ---------- scenes: auto-play when visible, replay on click ---------- */
  const scenes = new Map();
  K.scene = (id, build) => scenes.set(id, { build });
  K.play = id => { const s = scenes.get(id); if (!s) return; if (s.tl) running.delete(s.tl); s.tl = s.build(); K.applyIcons(); s.tl.play(); };
  K.playAll = () => scenes.forEach((_, id) => K.play(id));
  K.ready = null;

  document.addEventListener("DOMContentLoaded", () => {
    document.body.insertAdjacentHTML("afterbegin", FILTERS);
    fit();
    document.querySelectorAll("[data-mark]").forEach(el => (el.innerHTML = markSVG(el.dataset.mark)));
    document.querySelectorAll("[data-litwin]").forEach(el => (el.outerHTML = K.litwin(+el.dataset.litwin || 1)));
    document.querySelectorAll("[data-logo]").forEach(el => (el.outerHTML = K.logo(el.dataset.logo, el.className)));
    // wait for fonts + images so connectors are measured on final layout
    K.ready = Promise.all([document.fonts.ready, new Promise(r => (document.readyState === "complete" ? r() : addEventListener("load", r)))]);
    K.ready.then(() => {
      fit();
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting && !e.target.dataset.played) { e.target.dataset.played = 1; K.play(e.target.dataset.scene); }
      }), { threshold: 0.35 });
      document.querySelectorAll("[data-scene]").forEach(el => io.observe(el));
      const playText = el => { const fn = K.fx[el.dataset.anim](el, { scribble: "scribble" in el.dataset, per: +el.dataset.per || 1 }); K.timeline().add(K.F(+el.dataset.delay || 0), K.F(fn.frames), fn, "lin").play(); };
      K.text = playText;
      const tio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !e.target.dataset.played) { e.target.dataset.played = 1; playText(e.target); } }), { threshold: 0.5 });
      document.querySelectorAll("[data-anim]").forEach(el => tio.observe(el));
    });
    document.querySelectorAll("[data-replay]").forEach(b => b.addEventListener("click", () => K.play(b.dataset.replay)));

    // shared controls live in a fixed side menu; choices persist across options
    buildSide();
  });

  /* ---------- side menu: page info + live parameters (max 3 choices each, motion keeps its 5 styles) ---------- */
  const PARAMS = [
    ["motion", "Motion", [["boil", "Boil"], ["jitter", "Jitter"], ["redraw", "Redraw"], ["misreg", "Misregister"], ["still", "Still"]], "boil"],
    ["amp", "Intensity", [["subtle", "Subtle"], ["medium", "Medium"], ["strong", "Strong"]], "subtle"],
    ["fps", "Frame rate", [["8", "8 fps"], ["10", "10 fps"], ["12", "12 fps"]], "10"],
    ["line", "Card border", [["ink", "Ink"], ["light", "Light"], ["none", "Fill only"]], "ink"],
    ["shadow", "Card shadow", [["print", "Print"], ["soft", "Soft"], ["none", "None"]], "print"],
    ["grain", "Grain", [["fine", "Fine"], ["coarse", "Coarse"], ["off", "Off"]], "fine"],
    ["icons", "Icons", [["illus", "Illustrated"], ["minimal", "Minimal"], ["filled", "Filled"], ["halftone", "Halftone"], ["picto", "Pictogram"]], "illus"],
  ];
  const STORE = "townkit-params";
  let P = {}; try { P = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { P = {}; }
  function setParam(key, val, init) {
    const b = document.body; P[key] = val;
    try { localStorage.setItem(STORE, JSON.stringify(P)); } catch (e) {}
    [...b.classList].filter(c => c.startsWith(`p-${key}-`)).forEach(c => b.classList.remove(c)); b.classList.add(`p-${key}-${val}`);
    document.querySelectorAll(`[data-p="${key}"]`).forEach(x => x.setAttribute("aria-pressed", x.dataset.v === val));
    if (key === "motion") K.setMode(val);
    if (key === "amp") K.setAmp(val);
    if (key === "fps") { K.fps = +val; if (!init) K.playAll(); }
    if (key === "grain") { K.grain = val !== "off"; b.classList.toggle("no-grain", !K.grain); }
    if (key === "icons") { K.icons = val; K.applyIcons(); }
  }
  function buildSide() {
    const bar = document.querySelector(".page > .bar"), head = document.querySelector(".page > header.top");
    if (bar && head) {
      const side = document.createElement("aside"); side.className = "side";
      bar.innerHTML = PARAMS.map(([k, label, opts]) => `<div class="group"><span class="label">${label}</span><div class="opts">${opts.map(([v, t]) => `<button class="btn" data-p="${k}" data-v="${v}">${t}</button>`).join("")}</div></div>`).join("")
        + `<div class="group"><button class="btn btn--wide" onclick="TownKit.playAll()">Replay all</button><button class="btn btn--wide btn--ghost" data-reset>Reset parameters</button></div>`;
      side.append(head, bar); document.body.prepend(side); document.body.classList.add("has-side");
      bar.addEventListener("click", e => {
        const t = e.target.closest("button"); if (!t) return;
        if (t.dataset.p) setParam(t.dataset.p, t.dataset.v);
        if ("reset" in t.dataset) { PARAMS.forEach(([k, , , d]) => setParam(k, d, true)); K.playAll(); }
      });
    }
    PARAMS.forEach(([k, , opts, d]) => setParam(k, opts.some(o => o[0] === P[k]) ? P[k] : d, true));
    fit();
  }
})();
