/* Makes random crosshairs that follow the player's own rules. Needs core.js.
   Rules: 0 never, 1 sometimes, 2 always. size, thick, gap and colors list what is allowed.
   keep lists the parts that stay the same as in the crosshair before. */
(function () {
  'use strict';
  const C = window.Crosshair;

  const SIZE = {small: [1, 12], medium: [13, 24], big: [25, 60]};            // the wider side in game pixels, outlines included
  // The game draws odd thicknesses half a pixel off the middle. They are only used when the player allows it (odd).
  const THICK = {thin: [1, 2], normal: [3, 4], thick: [5, 8]};
  const DOT = {thin: [1, 2], normal: [3, 4], thick: [5, 6]};
  const GAP = {closed: [0, 1], small: [2, 4], wide: [5, 12]};
  const CHANCE = {dot: .4, inner: .8, outer: .35, outline: .5, move: .4, fire: .4, uneven: .35};
  const SHAPE = ['b', 't', 'l', 'v', 'g', 'o', 'a'];

  const base = {dot: 1, inner: 1, outer: 0, outline: 1, move: 0, fire: 0, uneven: 0, see: 0, custom: 0, ads: 0, sniper: 0, odd: 0,
    size: ['small', 'medium'], thick: ['thin', 'normal'], gap: ['closed', 'small', 'wide'], colors: [0, 1, 2, 3, 4, 5, 6, 7], keep: []};
  const all = {size: Object.keys(SIZE), thick: Object.keys(THICK), gap: Object.keys(GAP)};
  const PRESETS = {
    Clean: base,
    Dots: {...base, dot: 2, inner: 0, thick: all.thick},
    Moving: {...base, inner: 2, outer: 1, move: 2, fire: 2, size: ['medium', 'big']},
    Anything: {...base, ...all, outer: 1, move: 1, fire: 1, uneven: 1, see: 1, custom: 1},
  };

  /** Rules from storage, with everything unknown or broken replaced by the start rules. */
  function clean(o) {
    const r = JSON.parse(JSON.stringify(base)); if (!o || typeof o !== 'object') return r;
    for (const k of ['dot', 'inner', 'outer', 'outline', 'move', 'fire', 'uneven']) if ([0, 1, 2].includes(o[k])) r[k] = o[k];
    for (const k of ['see', 'custom', 'ads', 'sniper', 'odd']) if ([0, 1].includes(o[k])) r[k] = o[k];
    for (const [k, from] of [['size', all.size], ['thick', all.thick], ['gap', all.gap], ['colors', base.colors], ['keep', ['color', 'dot', 'inner', 'outer', 'outline']]])
      if (Array.isArray(o[k])) { const v = from.filter(x => o[k].includes(x)); if (v.length || k === 'keep' || (k === 'colors' && r.custom)) r[k] = v; }
    return r;
  }

  function hsv(h, s, v) {
    const f = n => { const k = (n + h * 6) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); };
    return (f(5) + f(3) + f(1)).toUpperCase();
  }

  function maker(o, rnd) {
    const whole = (a, b) => a + Math.floor(rnd() * (b - a + 1)), one = l => l[Math.floor(rnd() * l.length)], from = (table, names) => whole(...table[one(names)]);
    const wide = table => { const v = from(table, o.thick); return o.odd ? v : v + v % 2; };
    const yes = k => o[k] === 2 || (o[k] === 1 && rnd() < CHANCE[k]);
    const solid = low => o.see ? C.round3(whole(low * 20, 20) / 20) : 1;
    const color = () => { const i = whole(0, o.colors.length - 1 + (o.custom ? Math.max(1, Math.round(o.colors.length / 2)) : 0)); return i < o.colors.length ? [o.colors[i], null] : [8, hsv(rnd(), .35 + rnd() * .65, .85 + rnd() * .15) + 'FF']; };

    function style(old, paint) {
      const s = C.defaults().P, kept = k => old && o.keep.includes(k), lines = {0: 'inner', 1: 'outer'};
      Object.assign(s, {f: 0, h: 0, d: 0, '0b': 0, '1b': 0});
      const [c, u] = kept('color') ? [old.c, old.u] : paint; s.c = c; if (c === 8) s.u = u;

      // which parts
      const on = {}; for (const k of ['dot', 'inner', 'outer']) on[k] = kept(k) ? !!old[{dot: 'd', inner: '0b', outer: '1b'}[k]] : yes(k);
      const may = l => l.filter(k => !kept(k) && o[k]);
      if ((o.move === 2 || o.fire === 2 || o.uneven === 2) && !on.inner && !on.outer && may(['inner', 'outer']).length) on[one(may(['inner', 'outer']))] = true;
      if (!on.dot && !on.inner && !on.outer && may(['dot', 'inner', 'outer']).length) on[one(may(['dot', 'inner', 'outer']))] = true;

      if (on.dot) { s.d = 1; if (kept('dot')) { s.z = old.z; s.a = old.a; } else { s.z = wide(DOT); s.a = solid(.4); } }

      const shown = ['0', '1'].filter(n => on[lines[n]]), fresh = shown.filter(n => !kept(lines[n]));
      const some = (k, list) => { const l = yes(k) ? list.filter(() => rnd() < .7) : []; return l.length || !list.length ? l : o[k] === 2 ? [one(list)] : l; };
      const uneven = some('uneven', fresh), longest = o.size.includes('big') ? 20 : o.size.includes('medium') ? 9 : 5;
      let end = 0;
      for (const n of shown) {
        if (kept(lines[n])) for (const k of SHAPE) s[n + k] = old[n + k];
        else {
          const most = n === '0' ? longest : Math.min(10, longest), long = () => 1 + Math.floor(rnd() ** 1.4 * most);
          s[n + 'b'] = 1; s[n + 't'] = wide(THICK); s[n + 'l'] = long(); s[n + 'a'] = solid(.35);
          if (uneven.includes(n)) { s[n + 'g'] = 1; do s[n + 'v'] = rnd() < .2 ? 0 : long(); while (s[n + 'v'] === s[n + 'l']); if (s[n + 'v'] && rnd() < .15) s[n + 'l'] = 0; }
          s[n + 'o'] = n === '1' && on.inner ? Math.min(40, end + whole(1, 6)) : from(GAP, o.gap);
        }
        end = s[n + 'o'] + Math.max(s[n + 'l'], s[n + 'g'] ? s[n + 'v'] : 0);
      }
      // lines that spread
      for (const [rule, flag, much] of [['move', 'm', 's'], ['fire', 'f', 'e']]) {
        const pick = some(rule, shown);
        for (const n of shown) {
          const was = old && kept(lines[n]) && o[rule] === 1;
          s[n + flag] = was ? old[n + flag] : pick.includes(n) ? 1 : 0;
          if (s[n + flag]) s[n + much] = was ? old[n + much] : whole(3, 20) / 10;
        }
      }
      if (shown.some(n => s[n + 'f'])) s.f = rnd() < .4 ? 1 : 0;

      if (kept('outline')) { s.h = old.h; s.o = old.o; s.t = old.t; } else if (yes('outline')) { s.h = 1; s.o = solid(.4); s.t = rnd() < .85 ? 1 : 2; }
      // parts that are off keep the game's own values, so that codes stay short
      return s;
    }
    return {style, color, whole, solid};
  }

  /** How many pixels the crosshair is outside the allowed sizes. */
  const miss = (s, o) => { const v = Math.max(...C.size(s)); return Math.min(...o.size.map(k => Math.max(SIZE[k][0] - v, v - SIZE[k][1], 0))); };

  /** True when outlines cover most of the color, so that you'd mainly see black. */
  function covered(s) {
    const map = new Map(); let all = new Set();
    for (const o of C.paint(s)) for (let x = o.x; x < o.x + o.w; x++) for (let y = o.y; y < o.y + o.h; y++) { const k = x * 1000 + y; if (o.hex === '000000') map.set(k, 0); else { map.set(k, 1); all.add(k); } }
    let seen = 0; for (const v of map.values()) seen += v;
    return seen < all.size * .6;
  }

  /** True when the left and right or the top and bottom don't mirror each other, pixel for pixel, on screen. */
  function lopsided(s, move, fire) {
    const l = C.paint({...s, f: 0}, move, fire), R = l.reduce((m, o) => Math.max(m, -o.x, -o.y, o.x + o.w, o.y + o.h), 1), N = 2 * R, g = new Int32Array(N * N), ids = [];
    for (const o of l) { const key = o.hex + o.alpha; let id = ids.indexOf(key) + 1; if (!id) id = ids.push(key); for (let y = o.y + R; y < o.y + o.h + R; y++) for (let x = o.x + R; x < o.x + o.w + R; x++) g[y * N + x] = o.alpha >= 1 ? id : Math.imul(g[y * N + x], 31) + id + 7 | 0; }
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const v = g[y * N + x]; if (v !== g[y * N + N - 1 - x] || v !== g[(N - 1 - y) * N + x] || v !== g[(N - 1 - y) * N + N - 1 - x]) return true; }
    return false;
  }

  /** Returns {state, exact}, or null when the rules allow no part at all. exact is false when no crosshair fits every rule. */
  function roll(rules, before, rnd = Math.random) {
    const o = rules, m = maker(o, rnd), old = before && before.P;
    const fit = (was, paint) => {
      let best = null, off = Infinity;
      for (let i = 0; i < 300 && off; i++) { const s = m.style(was, paint || m.color()); if (!C.size(s)[0]) continue; let v = miss(s, o); if (v < 1 && s.h && covered(s)) v += .3; if (v < 1 && !o.odd && lopsided(s)) v += .5; if (v < off) { best = s; off = v; } }
      return best && {s: best, off};
    };
    const p = fit(old); if (!p) return null;
    const st = C.defaults(); st.P = p.s; let exact = p.off < 1;
    if (o.ads || o.sniper) st.G.s = 1;
    if (o.ads) { const a = fit(before && C.adsStyle(before), [p.s.c, p.s.u]); if (a) { a.s.c = p.s.c; a.s.u = p.s.u; st.G.p = 0; st.A = a.s; exact = exact && a.off < 1; } }
    if (o.sniper) { const [c, t] = m.color(); Object.assign(st.S, {c, s: m.whole(4, 18) / 10, o: m.solid(.5)}); if (c === 8) st.S.t = t; }
    return {state: st, exact};
  }

  window.Randomizer = {roll, clean, miss, covered, lopsided, base, PRESETS, SIZE, THICK, GAP};
})();
