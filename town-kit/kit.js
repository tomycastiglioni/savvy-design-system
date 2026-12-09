/* ==========================================================================
   Savvy Town Kit · motion engine
   One global clock that only advances in whole frames (default 10 fps), so
   every tween, line draw and stamp moves like stop motion. Plus a subtle
   "boil" (rough-edge displacement re-seeded every other frame) for ink
   elements only.
   ========================================================================== */
(() => {
  const K = (window.TownKit = {
    fps: 10,
    boil: true,
    reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  });

  /* ---------- easing ---------- */
  const E = {
    lin: t => t,
    out: t => 1 - Math.pow(1 - t, 3),
    inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    back: t => { const c = 1.25; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, // subtle overshoot
  };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;

  /* ---------- timeline ---------- */
  const running = new Set();
  class Timeline {
    constructor() { this.items = []; this.dur = 0; this.frame = -1; }
    add(at, dur, fn, ease = "out") {
      this.items.push({ at, dur: Math.max(dur, 0.0001), fn, ease: E[ease] || ease, last: -1 });
      this.dur = Math.max(this.dur, at + dur);
      return this;
    }
    /* call once at a moment */
    at(t, fn) { return this.add(t, 0.0001, p => { if (p >= 1) fn(); }, "lin"); }
    reset() {
      for (let i = this.items.length - 1; i >= 0; i--) { const it = this.items[i]; it.last = -1; it.fn(0, 0); }
    }
    play() {
      this.reset(); this.frame = -1; this.start = performance.now();
      running.add(this); tick();
      if (K.reduced) { this.render(this.dur + 1); running.delete(this); }
      return this;
    }
    render(tq) {
      const f = Math.round(tq * K.fps);
      for (const it of this.items) {
        const p = clamp((tq - it.at) / it.dur);
        if (p === it.last) continue;
        it.last = p; it.fn(it.ease(p), f);
      }
    }
  }
  K.timeline = () => new Timeline();

  /* ---------- global frame clock ---------- */
  let raf = 0, lastFrame = -1, boilSeed = 1;
  const turb = () => document.querySelector("#boil feTurbulence");
  function tick() {
    if (raf) return;
    const loop = now => {
      const frame = Math.floor(now / (1000 / K.fps));
      if (frame !== lastFrame) {
        lastFrame = frame;
        // boil: re-seed every other frame
        if (K.boil && frame % 2 === 0) { boilSeed = (boilSeed % 3) + 1; const t = turb(); t && t.setAttribute("seed", boilSeed); }
        for (const tl of running) {
          const f = Math.floor(((now - tl.start) / 1000) * K.fps);
          if (f === tl.frame) continue;
          tl.frame = f;
          const tq = f / K.fps;               // quantised time: whole frames only
          tl.render(tq);
          if (tq > tl.dur) running.delete(tl);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }
  tick(); // keeps the boil alive

  /* ---------- tween helpers (return fn(p, frame)) ---------- */
  const H = (K.fx = {
    /* card / element enters: up 6px + fade, 3–4 frames */
    rise(el, dy = 6) { return p => { el.style.opacity = p; el.style.transform = `translateY(${lerp(dy, 0, p)}px)`; }; },
    /* text: ink settles (blur → sharp), line by line */
    ink(el) { return p => { el.style.opacity = clamp(p * 1.6); el.style.filter = p >= 1 ? "" : `blur(${lerp(2.4, 0, p)}px)`; }; },
    /* typewriter: character by character, for single lines only */
    type(el, text) {
      text = text ?? el.dataset.text ?? el.textContent; el.dataset.text = text;
      if (!el.firstChild) el.appendChild(document.createTextNode(""));
      return p => { el.firstChild.nodeValue = text.slice(0, Math.round(p * text.length)); };
    },
    /* line draw for svg paths */
    draw(path) {
      const len = path.getTotalLength(); path.style.strokeDasharray = `${len} ${len}`;
      return p => { path.style.strokeDashoffset = len * (1 - p); };
    },
    /* stamp press: big & faint → seated, 3 frames */
    stamp(el, rot = -5) {
      return p => {
        el.style.opacity = p === 0 ? 0 : clamp(0.35 + p);
        el.style.transform = `rotate(${rot}deg) scale(${lerp(1.7, 1, p)})`;
      };
    },
    /* stop-motion walk: horizontal travel with a 2-frame bob */
    walk(el, fromX, toX, bob = 3) {
      return (p, f) => { el.style.opacity = 1; const y = p < 1 && f % 2 ? -bob : 0; el.style.transform = `translate(${lerp(fromX, toX, p)}px, ${y}px)`; };
    },
    /* swap a status mark when p reaches 1 */
    mark(el, to) { const from = el.dataset.mark || "pending"; el.dataset.mark = from; return p => { el.innerHTML = markSVG(p >= 1 ? to : from); }; },
    text(el, to) { const from = el.textContent; return p => { el.textContent = p >= 1 ? to : from; }; },
    cls(el, c) { return p => el.classList.toggle(c, p >= 1); },
  });

  /* ---------- drawn assets ---------- */
  function markSVG(type) {
    if (type === "done") return `<svg class="mark mark--done boil" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><path d="M6.2 10.4 L8.8 13 L14 7.4"/></svg>`;
    if (type === "person") return `<svg class="mark mark--person" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><path d="M10 6.5 V10.5 M10 13.2 V13.4" stroke="#1C1B18" stroke-width="1.6"/></svg>`;
    return `<svg class="mark mark--pending" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/></svg>`;
  }
  K.markSVG = markSVG;

  K.sealSVG = (label = "S") => {
    const petals = Array.from({ length: 8 }, (_, i) => `<ellipse cx="32" cy="17" rx="4.2" ry="8" transform="rotate(${i * 45} 32 32)"/>`).join("");
    return `<svg class="seal boil" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="none" stroke="var(--forest)" stroke-width="1.5"/>
      <circle cx="32" cy="32" r="26.5" fill="none" stroke="var(--forest)" stroke-width=".8" stroke-dasharray="1 2.2"/>
      <g fill="var(--gold-soft)" stroke="var(--forest)" stroke-width="1">${petals}</g>
      <circle cx="32" cy="32" r="10.5" fill="var(--forest)"/>
      <text x="32" y="37.2" text-anchor="middle" font-family="Family, Georgia, serif" font-size="15" font-style="italic" fill="var(--paper-0)">${label}</text>
    </svg>`;
  };

  K.litwin = (on = 1) => `<span class="litwin" aria-hidden="true">${[0, 1, 2, 3].map(i => `<i class="${i === on ? "on" : ""}"></i>`).join("")}</span>`;

  /* orthogonal connector between two points (elbow at mid x or mid y) */
  K.elbow = (x1, y1, x2, y2, axis = "x") => {
    if (axis === "x") { const mx = Math.round((x1 + x2) / 2); return `M${x1} ${y1} H${mx} V${y2} H${x2}`; }
    const my = Math.round((y1 + y2) / 2); return `M${x1} ${y1} V${my} H${x2} V${y2}`;
  };
  /* drawn open arrowhead */
  K.arrowDefs = `<defs><marker id="arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M1.5 1.5 L8.5 5 L1.5 8.5" fill="none" stroke="#1C1B18" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>`;

  /* ---------- stage scaling (scenes are authored at 960×540) ---------- */
  function fit() {
    document.querySelectorAll(".stage-wrap").forEach(w => {
      const s = w.querySelector(".stage"); if (!s) return;
      const W = +s.dataset.w || 960, Hh = +s.dataset.h || 540;
      const k = w.clientWidth / W; s.style.transform = `scale(${k})`; w.style.height = `${Hh * k}px`;
    });
  }
  window.addEventListener("resize", fit);
  K.fit = fit;

  /* ---------- scenes registry: auto-play when visible, replay on click ---------- */
  const scenes = new Map();
  K.scene = (id, build) => scenes.set(id, { build, tl: null });
  K.play = id => { const s = scenes.get(id); if (!s) return; s.tl = s.build(); s.tl.play(); };
  K.playAll = () => scenes.forEach((_, id) => K.play(id));

  document.addEventListener("DOMContentLoaded", () => {
    fit();
    document.querySelectorAll("[data-mark]").forEach(el => (el.innerHTML = markSVG(el.dataset.mark)));
    document.querySelectorAll("[data-seal]").forEach(el => (el.innerHTML = K.sealSVG(el.dataset.seal || "S")));
    document.querySelectorAll("[data-litwin]").forEach(el => (el.outerHTML = K.litwin(+el.dataset.litwin || 1)));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !e.target.dataset.played) { e.target.dataset.played = 1; K.play(e.target.dataset.scene); }
    }), { threshold: 0.35 });
    document.querySelectorAll("[data-scene]").forEach(el => io.observe(el));
    document.querySelectorAll("[data-replay]").forEach(b => b.addEventListener("click", () => K.play(b.dataset.replay)));
  });
})();
