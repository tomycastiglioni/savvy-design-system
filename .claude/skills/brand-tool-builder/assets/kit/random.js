/* ==========================================================================
   brand-tool kit · random.js — seeded randomness and a brand-safe palette
   randomizer with per-colour locks and brand rules.

   const r = TC.rng(seed)  r.next() r.int(a, b) r.range(a, b) r.pick(arr) r.shuffle(arr) r.chance(p)
   TC.randomPalette({slots, groups, current, locks, rules, rnd, tries}) -> {key: '#HEX'}
   TC.maxFromGroup(groups, 'Secondary', 2)  TC.minContrast('ink', 'ground', 3)  TC.distinct()
   ========================================================================== */
(function (TC) {
  'use strict';
  /** mulberry32(seed) -> () => float in [0, 1) */
  TC.mulberry32 = function (seed) {
    let a = seed >>> 0;
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  /** seed() -> a fresh 32-bit seed */
  TC.seed = () => (Math.random() * 4294967296) >>> 0;
  /** rng(seed = TC.seed()) */
  TC.rng = function (seed = TC.seed()) {
    const next = TC.mulberry32(seed);
    const r = {
      seed, next,
      range: (a, b) => a + next() * (b - a),
      int: (a, b) => Math.floor(a + next() * (b - a + 1)),
      pick: (arr) => arr[Math.floor(next() * arr.length)],
      chance: (p = 0.5) => next() < p,
      shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    };
    return r;
  };
  /** pick(arr, rnd = Math.random) */
  TC.pick = (arr, rnd = Math.random) => arr[Math.floor((typeof rnd === 'function' ? rnd() : rnd.next()) * arr.length)];

  /* ---- rules: (palette {key: hex}) -> true when allowed */
  /** maxFromGroup(groups, name, n): at most n colours of the palette come from group `name` */
  TC.maxFromGroup = (groups, name, n) => { const set = new Set(TC.swatchHexes(groups, name)); return (p) => Object.values(p).filter((h) => set.has(TC.normHex(h))).length <= n; };
  /** minContrast(a, b, ratio): WCAG contrast between two slots */
  TC.minContrast = (a, b, ratio) => (p) => !p[a] || !p[b] || TC.contrast(p[a], p[b]) >= ratio;
  /** distinct(): no colour used twice */
  TC.distinct = () => (p) => { const v = Object.values(p).map(TC.normHex); return new Set(v).size === v.length; };

  /** randomPalette({slots, groups, current, locks, rules, rnd, tries})
      slots: ['ink', 'ground'] or [{key:'ground', from:['Primary', 'Web']}] (group names this slot may use)
      locks: {key: true} or (key) => bool (e.g. (k) => TC.isLocked(store, k)); locked slots keep current[key]
      rules: [(palette) => bool] — retried up to `tries` times; the best attempt is returned. */
  TC.randomPalette = function ({ slots = [], groups, current = {}, locks = {}, rules = [], rnd, tries = 300 } = {}) {
    const gs = TC.swatchGroups(groups || TC.brand || []);
    const all = [].concat(...gs.map((g) => g.colors.map((c) => c.hex)));
    if (!all.length) throw new Error('randomPalette needs brand swatch groups');
    const next = typeof rnd === 'function' ? rnd : rnd && rnd.next ? rnd.next : Math.random;
    const isLocked = typeof locks === 'function' ? locks : (k) => !!locks[k];
    const spec = slots.map((s) => (typeof s === 'string' ? { key: s } : s));
    const pools = spec.map((s) => (s.from ? [].concat(...gs.filter((g) => s.from.includes(g.name)).map((g) => g.colors.map((c) => c.hex))) : all));
    let best = null, bestScore = -1;
    for (let t = 0; t < tries; t++) {
      const p = {};
      spec.forEach((s, i) => { p[s.key] = isLocked(s.key) && current[s.key] ? TC.normHex(typeof current[s.key] === 'string' ? current[s.key] : current[s.key].hex) : pools[i][Math.floor(next() * pools[i].length)]; });
      const score = rules.filter((r) => r(p)).length;
      if (score === rules.length) return p;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return best;
  };
})(window.TC = window.TC || {});
