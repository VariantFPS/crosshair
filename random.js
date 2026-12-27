/* Made by Variant. Valorant Crosshair Editor By Variant. https://www.youtube.com/@VariantFPS */
/* Makes random crosshairs that follow the player's own rules. Needs core.js.
   Rules: 0 never, 1 sometimes, 2 always. size is the smallest and the biggest size in game pixels. thick, gap and colors list what is allowed.
   keep lists the parts that stay the same as in the crosshair before. kinds are the styles: this file makes the crosses and dots, invent.js the others.
   seeDot, seeInner, seeOuter, seeOutline: 0 solid, 1 solid or faint, 2 faint. faint lists how faint. A faint outline is a soft dark shadow, so it is wider.
   hollow: lines of which you only see the outline.
   rim: an outline in the crosshair's own color (rim in invent.js).
   Only used for typed descriptions: tint exact colors, long 'long' or 'short' lines, only 'h' or 'v' lines, z dot sizes. */
(function () {
  'use strict';
  const C = window.Crosshair;

  const SIZE = {small: [1, 12], medium: [13, 24], big: [25, 60]};            // names for sizes: the wider side in game pixels, outlines included
  const LEAST = 2, MOST = 60;                                                // mirrored crosshairs are always an even number wide
  // The game draws odd thicknesses half a pixel off the middle. They are only used when the player allows it (odd).
  const THICK = {thin: [1, 2], normal: [3, 4], thick: [5, 8]};
  const DOT = {thin: [1, 2], normal: [3, 4], thick: [5, 6]};
  const GAP = {closed: [0, 1], small: [2, 4], wide: [5, 12]};
  /** How solid a faint part is. Where faint parts lie on top of each other it gets brighter, in the game too. */
  const FAINT = {slight: [.6, .75], half: [.4, .55], barely: [.15, .35]}, SEE = {dot: 'seeDot', inner: 'seeInner', outer: 'seeOuter'};
  const CHANCE = {dot: .4, inner: .8, outer: .35, outline: .5, move: .4, fire: .4, uneven: .35};
  const SHAPE = ['b', 't', 'l', 'v', 'g', 'o', 'a'];

  const KINDS = {cross: 'Cross', dot: 'Dot', box: 'Box', star: 'Star', glow: 'Opacity', tee: 'T lines', shape: 'Shape', face: 'Face'};
  const NEEDS = {cross: [], dot: ['dot'], box: [], star: ['inner', 'outer'], glow: ['inner', 'outer'], tee: ['inner', 'outer'], shape: ['inner', 'outer'], face: ['inner', 'outer']};      // cross and box: inner or outer lines
  const base = {kinds: Object.keys(KINDS), dot: 1, inner: 1, outer: 1, outline: 1, move: 0, fire: 0, fade: 1, uneven: 1, seeDot: 1, seeInner: 1, seeOuter: 1, seeOutline: 1, hollow: 1, rim: 1, faint: Object.keys(FAINT), custom: 0, hex: '', ads: 0, sniper: 0, odd: 0,
    size: [LEAST, 24], thick: ['thin', 'normal'], gap: ['closed', 'small', 'wide'], colors: [0, 1, 2, 3, 4, 5, 6, 7], keep: []};
  const all = {size: [LEAST, MOST], thick: Object.keys(THICK), gap: Object.keys(GAP)};
  const PRESETS = {
    Clean: base,
    Dots: {...base, dot: 2, inner: 0, outer: 0, thick: all.thick},
    Moving: {...base, inner: 2, outer: 1, move: 2, fire: 2, size: [14, MOST]},
    Anything: {...base, ...all, outer: 1, move: 1, fire: 1, uneven: 1, seeOutline: 1, custom: 1},
  };

  /** [smallest, biggest] in even pixels, or null. Older rules had names instead: ['small', 'medium']. */
  function span(v) {
    if (!Array.isArray(v)) return null;
    if (v.some(k => typeof k === 'string')) { const l = Object.keys(SIZE).filter(k => v.includes(k)).map(k => SIZE[k]); return l.length ? [2 * Math.ceil(l[0][0] / 2), l[l.length - 1][1]] : null; }
    if (v.length !== 2 || !v.every(Number.isFinite)) return null;
    const [a, b] = v.map(x => C.clamp(2 * Math.round(x / 2), LEAST, MOST)); return a <= b ? [a, b] : null;
  }

  /** Rules from storage, with everything unknown or broken replaced by the start rules. */
  function clean(o) {
    const r = JSON.parse(JSON.stringify(base)); if (!o || typeof o !== 'object') return r;
    for (const k of ['dot', 'inner', 'outer', 'outline', 'move', 'fire', 'fade', 'uneven', 'seeDot', 'seeInner', 'seeOuter', 'seeOutline', 'hollow', 'rim']) if ([0, 1, 2].includes(o[k])) r[k] = o[k];
    for (const k of ['ads', 'sniper', 'odd']) if ([0, 1].includes(o[k])) r[k] = o[k];
    if (/^[0-9A-F]{6}$/.test(o.hex)) r.hex = o.hex; if (o.custom === 1 || (o.custom === 2 && r.hex)) r.custom = o.custom;      // 1: random colors as well, 2: hex, a color somebody chose (the number the game has for it)
    r.size = span(o.size) || r.size;
    if (!Array.isArray(o.kinds)) { r.outer = r.outer || 1; r.uneven = r.uneven || 1; }                  // rules from before there were styles: outer lines were off for everyone
    for (const [k, from] of [['kinds', base.kinds], ['thick', all.thick], ['gap', all.gap], ['faint', base.faint], ['colors', base.colors], ['keep', ['color', 'dot', 'inner', 'outer', 'outline']]])
      if (Array.isArray(o[k])) { const v = from.filter(x => o[k].includes(x)); if (v.length || k === 'keep' || (k === 'colors' && r.custom)) r[k] = v; }
    // rules from before opacity could be set: whoever had every style on gets the new one too
    if (Array.isArray(o.kinds) && !('seeInner' in o)) { if (r.kinds.length === base.kinds.length - 1) r.kinds = base.kinds.slice(); }
    return r;
  }

  function hsv(h, s, v) {
    const f = n => { const k = (n + h * 6) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); };
    return (f(5) + f(3) + f(1)).toUpperCase();
  }

  /** One faint value from the allowed ones. strong: the most solid kind of them. */
  function level(o, rnd, strong) { const l = o.faint, [a, b] = FAINT[strong ? l[0] : l[Math.floor(rnd() * l.length)]].map(v => Math.round(v * 20)); return (a + Math.floor(rnd() * (b - a + 1))) / 20; }
  /** How thick the strokes are that you see: the thickest line set, or the dot. */
  const stroke = s => Math.max(s.d ? s.z : 0, ...['0', '1'].map(n => s[n + 'b'] && s[n + 'a'] > 0 ? Math.min(s[n + 't'], Math.max(s[n + 'l'], s[n + 'g'] ? s[n + 'v'] : 0)) : 0));
  /** The black outline for a crosshair: solid and thin, or a soft shadow. A shadow only looks good around thin, solid strokes. */
  function edge(o, rnd, s) {
    const thin = stroke(s) <= 3, faint = [['d', 'a'], ['0b', '0a'], ['1b', '1a']].some(([on, a]) => s[on] && s[a] < 1); if (o.seeOutline !== 2 && (!o.seeOutline || !thin || faint || rnd() > .4)) return {o: 1, t: rnd() < .86 ? 1 : 2}; const l = o.faint.length > 1 ? o.faint.filter(f => f !== 'slight') : o.faint;      // a shadow should be soft
    return {o: level({faint: l}, rnd), t: !thin || Math.max(...C.size({...s, h: 0})) < 8 ? 1 : 2};
  }
  const FADES = [[.42, ['outer']], [.16, ['outer', 'dot']], [.14, ['inner']], [.08, ['dot']], [.2, ['inner', 'outer', 'dot']]];
  /** How solid each part is, {dot, inner, outer}, 1 is solid. on: the parts it has. Without a rule that says always, a bit less than half of them get faint parts. */
  function tones(o, rnd, on, chance = .42) {
    const l = Object.keys(SEE).filter(k => on[k]), out = {dot: 1, inner: 1, outer: 1}; let some = [], v = rnd(); if (rnd() < (l.length > 1 ? chance : chance * .3)) some = (FADES.find(([p]) => (v -= p) < 0) || FADES[0])[1];
    const faint = l.filter(k => o[SEE[k]] === 2 || (o[SEE[k]] === 1 && some.includes(k))), most = faint.length === l.length ? faint[Math.floor(rnd() * faint.length)] : ''; for (const k of faint) out[k] = level(o, rnd, k === most); return out;
  }

  function maker(o, rnd) {
    const whole = (a, b) => a + Math.floor(rnd() * (b - a + 1)), one = l => l[Math.floor(rnd() * l.length)], from = (table, names) => whole(...table[one(names)]);
    const wide = table => { const v = from(table, o.thick); return o.odd ? v : v + v % 2; };
    const yes = k => o[k] === 2 || (o[k] === 1 && rnd() < CHANCE[k]);
    const solid = (low, on) => on ? C.round3(whole(low * 20, 20) / 20) : 1;
    const color = () => { if (o.tint) { const hex = one(o.tint), k = C.COLORS.findIndex(c => c[1] === hex); return k < 0 ? [8, C.coded(hex) + 'FF'] : [k, null]; } const i = whole(0, o.colors.length - 1 + (o.custom ? Math.max(1, Math.round(o.colors.length / 2)) : 0)); return i < o.colors.length ? [o.colors[i], null] : o.custom === 2 ? [8, o.hex + 'FF'] : [8, C.coded(hsv(rnd(), .35 + rnd() * .65, .85 + rnd() * .15)) + 'FF']; };

    function style(old, paint) {
      const s = C.defaults().P, kept = k => old && o.keep.includes(k), lines = {0: 'inner', 1: 'outer'};
      Object.assign(s, {f: 0, h: 0, d: 0, '0b': 0, '1b': 0});
      const [c, u] = kept('color') ? [old.c, old.u] : paint; s.c = c; if (c === 8) s.u = u;

      // which parts
      const on = {}; for (const k of ['dot', 'inner', 'outer']) on[k] = kept(k) ? !!old[{dot: 'd', inner: '0b', outer: '1b'}[k]] : yes(k);
      const may = l => l.filter(k => !kept(k) && o[k]);
      if ((o.move === 2 || o.fire === 2 || o.uneven === 2) && !on.inner && !on.outer && may(['inner', 'outer']).length) on[one(may(['inner', 'outer']))] = true;
      if (!on.dot && !on.inner && !on.outer && may(['dot', 'inner', 'outer']).length) on[one(may(['dot', 'inner', 'outer']))] = true;

      const tone = tones(o, rnd, {dot: on.dot && !kept('dot'), inner: on.inner && !kept('inner'), outer: on.outer && !kept('outer')});
      if (on.dot) { s.d = 1; if (kept('dot')) { s.z = old.z; s.a = old.a; } else { s.z = o.z ? whole(...o.z) : wide(DOT); if (o.z && !o.odd) s.z += s.z % 2; s.a = tone.dot; } }

      const shown = ['0', '1'].filter(n => on[lines[n]]), fresh = shown.filter(n => !kept(lines[n]));
      const some = (k, list) => { const l = yes(k) ? list.filter(() => rnd() < .7) : []; return l.length || !list.length ? l : o[k] === 2 ? [one(list)] : l; };
      const uneven = some('uneven', fresh), longest = o.size[1] > 24 ? 20 : o.size[1] > 12 ? 9 : 5;
      let end = 0;
      for (const n of shown) {
        s[n + 'f'] = s[n + 'm'] = 0;                                          // comes further down
        if (kept(lines[n])) { for (const k of SHAPE) s[n + k] = old[n + k]; s[n + 'o'] = C.gap(old, n); }
        else {
          const most = n === '0' ? longest : Math.min(10, longest), long = () => o.long === 'long' ? whole(Math.min(6, most), Math.max(most, 8)) : o.long === 'short' ? whole(1, 3) : 1 + Math.floor(rnd() ** 1.4 * most);
          s[n + 'b'] = 1; s[n + 't'] = wide(THICK); s[n + 'l'] = long(); s[n + 'a'] = tone[lines[n]];
          if (uneven.includes(n)) { s[n + 'g'] = 1; for (let i = 0; i < 20; i++) { s[n + 'v'] = rnd() < .2 ? 0 : long(); if (s[n + 'v'] !== s[n + 'l']) break; } if (s[n + 'v'] === s[n + 'l']) s[n + 'v'] = s[n + 'l'] - 1;      // never waits for luck
            if (s[n + 'v'] && rnd() < .15) s[n + 'l'] = 0; }
          if (o.only) { s[n + 'g'] = 1; s[n + 'l'] = s[n + 'l'] || 3; s[n + 'v'] = o.only === 'h' ? 0 : s[n + 'l']; if (o.only === 'v') s[n + 'l'] = 0; }
          s[n + 'o'] = n === '1' && on.inner ? Math.min(40, end + whole(1, 6)) : from(GAP, o.gap);
        }
        end = s[n + 'o'] + Math.max(s[n + 'l'], s[n + 'g'] ? s[n + 'v'] : 0);
      }
      // lines that spread
      const wide_ = Math.max(...C.size(s)), step = () => C.clamp(Math.round(wide_ * (.12 + rnd() * .18)), 2, 12);               // in proportion, so that it stays the same crosshair
      for (const rule of ['fire', 'move']) {      // shooting first: moving depends on it
        const pick = some(rule, shown);
        for (const n of shown) {
          if (old && kept(lines[n]) && o[rule] === 1) { if (rule === 'fire') C.setFire(s, n, old[n + 'f'], old[n + 'e']); else if (old[n + 'm']) { if (C.firing(s, n) === C.firing(old, n)) { s[n + 'm'] = 1; s[n + 's'] = old[n + 's']; } else C.moveBy(s, n, C.goes('move', old[n + 's'], C.firing(old, n))); } }
          else if (pick.includes(n)) C[rule + 'By'](s, n, step());
        }
      }
      if (shown.some(n => s[n + 'f'])) s.f = o.fade === 2 || (o.fade !== 0 && rnd() < .4) ? 1 : 0;      // fade: the T shape, the top line goes away while shooting

      if (kept('outline')) { s.h = old.h; s.o = old.o; s.t = old.t; } else if (yes('outline')) { s.h = 1; Object.assign(s, edge(o, rnd, s)); }
      for (const n of shown) s[n + 'o'] = Math.min(s[n + 'o'], n === '0' ? 20 : 40);      // lines that stood further out only because of Firing Error, and it's off now
      // parts that are off keep the game's own values, so that codes stay short
      return s;
    }
    return {style, color, whole, solid};
  }

  /** How many pixels the crosshair is outside the allowed sizes. */
  const miss = (s, o) => { const v = Math.max(...C.size(s)); return Math.max(o.size[0] <= LEAST ? 0 : o.size[0] - v, v - o.size[1], 0); };

  /** Makes the outermost lines longer or shorter, so that the crosshair gets a size in the allowed range. For ranges that chance rarely hits. */
  function resize(s, o, kept, rnd) {
    const end = n => s[n + 'b'] ? C.gap(s, n) + Math.max(s[n + 'l'], s[n + 'g'] ? s[n + 'v'] : 0) : -1, n = end('1') > end('0') ? '1' : '0', most = n === '0' ? 20 : 10;
    if (end(n) < 0 || kept(n === '0' ? 'inner' : 'outer')) return s;
    const [a, b] = o.size, want = a + 2 * Math.floor(rnd() * ((b - a) / 2 + 1)), more = Math.round((want - Math.max(...C.size(s))) / 2), t = {...s};
    for (const k of s[n + 'g'] ? ['l', 'v'] : ['l']) if (s[n + k]) { t[n + k] = s[n + k] + more; if (t[n + k] < 1 || t[n + k] > most) return s; }
    return t;
  }

  /** True when outlines cover most of the color, so that you'd mainly see black. */
  function covered(s) {
    const map = new Map(); let all = new Set();
    for (const o of C.paint(s)) for (let x = o.x; x < o.x + o.w; x++) for (let y = o.y; y < o.y + o.h; y++) { const k = x * 1000 + y; if (o.hex === '000000') { if (o.alpha > .55) map.set(k, 0); } else { map.set(k, 1); all.add(k); } }
    let seen = 0; for (const v of map.values()) seen += v;
    return seen < all.size * .6;
  }

  /** True when the left and right or the top and bottom don't mirror each other, pixel for pixel, on screen.
      A crosshair with only odd thicknesses mirrors around the pixel left and above the middle, so that counts too. */
  function lopsided(s, move, fire) {
    const odd = [s.d && s.z, s['0b'] && s['0t'], s['1b'] && s['1t']].filter(Boolean), d = odd.length && odd.every(v => v % 2) ? 1 : 0, l = C.paint({...s, f: 0}, move, fire), R = 1 + l.reduce((m, o) => Math.max(m, -o.x, -o.y, o.x + o.w, o.y + o.h), 1), N = 2 * R, g = new Int32Array(N * N), ids = [];
    for (const o of l) { const key = o.hex + o.alpha; let id = ids.indexOf(key) + 1; if (!id) id = ids.push(key); for (let y = o.y + R; y < o.y + o.h + R; y++) for (let x = o.x + R; x < o.x + o.w + R; x++) g[y * N + x] = o.alpha >= 1 ? id : Math.imul(g[y * N + x], 31) + id + 7 | 0; }
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const X = N - 1 - d - x, Y = N - 1 - d - y, v = g[y * N + x]; if (v !== g[y * N + X] || v !== g[Y * N + x] || v !== g[Y * N + X]) return true; }
    return false;
  }

  /** The same while standing, moving and shooting: lines that spread can uncover a side that doesn't match. */
  const askew = s => { const on = k => ['0', '1'].some(n => s[n + 'b'] && s[n + k]); return lopsided(s) || (on('m') && lopsided(s, 1, 0)) || (on('f') && lopsided(s, 0, 1)); };

  /** Gives a crosshair another look for aiming down sights, in the same color. */
  function aims(st, s) { s.c = st.P.c; s.u = st.P.u; st.G.s = 1; st.G.p = 0; st.A = s; }
  /** Gives it a random sniper dot. */
  function scopes(st, o, rnd) { const m = maker(o, rnd), [c, t] = m.color(); st.G.s = 1; Object.assign(st.S, {c, s: m.whole(4, 18) / 10, o: m.solid(.5, o.seeDot)}); if (c === 8) st.S.t = t; }

  /** Returns {state, exact}, or null when the rules allow no part at all. exact is false when no crosshair fits every rule. */
  function roll(rules, before, rnd = Math.random) {
    const o = rules, m = maker(o, rnd), old = before && before.P;
    const fit = (was, paint) => {
      let best = null, off = Infinity, tilted = false; const free = !was || !['dot', 'inner', 'outer', 'outline'].some(k => o.keep.includes(k));
      for (let i = 0; i < (tilted && free ? 1500 : 300) && off; i++) {                  // strict rules: look longer before the sides don't match
        let s = m.style(was, paint || m.color()); if (i >= 40 && miss(s, o)) s = resize(s, o, k => !!was && o.keep.includes(k), rnd); if (!C.size(s)[0]) continue; let v = miss(s, o); if (v < 1 && s.h && covered(s)) v += .3; const tilt = v < off && !o.odd && askew(s); if (tilt) v += v < 1 ? .5 : 50; if (v < off) { best = s; off = v; tilted = tilt; } }
      return best && {s: best, off, tilted: tilted && free};      // parts you keep may be off the middle already
    };
    const p = fit(old); if (!p) return null;
    const st = C.defaults(); st.P = p.s; let exact = p.off < 1 && !p.tilted;
    if (o.ads || o.sniper) st.G.s = 1;
    if (o.ads) { const a = fit(before && C.adsStyle(before), [p.s.c, p.s.u]); if (a) { aims(st, a.s); exact = exact && a.off < 1 && !a.tilted; } }
    if (o.sniper) scopes(st, o, rnd);
    return {state: st, exact};
  }

  window.Randomizer = {FAINT, SEE, tones, level, edge, KINDS, NEEDS, aims, scopes, color: (o, rnd) => maker(o, rnd).color(), askew, hsv, DOT, roll, clean, miss, covered, lopsided, base, PRESETS, SIZE, LEAST, MOST, THICK, GAP};
})();
