/* Made by Variant. Valorant Crosshair Editor By Variant. https://www.youtube.com/@VariantFPS */
/* The randomizer's head. Needs core.js, random.js, words.js, icons.js, likeness.js and library.js.
   deck: twelve new crosshairs that follow the rules, as different from each other as possible, none shown before.
   like: variations of one crosshair. blend: two things in one ("cat + crown"). read: understands a description ("small green dot").
   Taste: crosshairs you copied, tested or asked variations of. They stay in this browser and only tip the choice; most results stay surprises. */
(function () {
  'use strict';
  const C = window.Crosshair, R = window.Randomizer, L = window.Likeness;
  const dice = rnd => { const whole = (a, b) => a + Math.floor(rnd() * (b - a + 1)); return {rnd, whole, even: (a, b) => 2 * whole(Math.ceil(a / 2), Math.floor(b / 2)), one: l => l[Math.floor(rnd() * l.length)], chance: p => rnd() < p}; };
  const shuffle = (l, rnd) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  // ---- Reading a crosshair ----
  const drawn = (s, n) => !!(s[n + 'b'] && s[n + 't'] && (s[n + 'a'] > 0 || s.h) && (s[n + 'l'] || (s[n + 'g'] && s[n + 'v']))), sets = s => ['0', '1'].filter(n => drawn(s, n));
  const long = (s, n) => Math.max(s[n + 'l'], s[n + 'g'] ? s[n + 'v'] : 0), end = (s, n) => C.gap(s, n) + long(s, n), wide = s => Math.max(...C.size(s));
  const numbers = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)), light = hex => { const [r, g, b] = numbers(hex); return (r * .3 + g * .59 + b * .11) / 255; };
  const hexOf = ([c, u]) => c === 8 ? C.shown(u.slice(0, 6)) : C.COLORS[c][1], paintOf = s => [s.c, s.u], colored = (s, [c, u]) => { s.c = c; s.u = c === 8 ? u : C.defaults().P.u; return s; };
  const SIDE = 40;
  /** A small picture of it, always with the middle in the middle. g: 0 empty, 1 color, 2 black, 3 see-through. t and k: how much color and how much black
      you see there, 0 to 1, with everything that lies on top of each other added up. Big ones are drawn at half size. */
  function look(s, move, fire) {
    const N = SIDE * SIDE, g = new Uint8Array(N), t = new Float32Array(N), k = new Float32Array(N), z = C.reach(s) > SIDE / 2 ? 2 : 1, H = SIDE / 2; let area = 0;
    for (const o of C.paint(s, move, fire)) { const a = o.alpha, b = 1 - a, black = o.hex === '000000', x0 = Math.max(0, Math.floor(o.x / z) + H), x1 = Math.min(SIDE, Math.ceil((o.x + o.w) / z) + H), y0 = Math.max(0, Math.floor(o.y / z) + H), y1 = Math.min(SIDE, Math.ceil((o.y + o.h) / z) + H); for (let y = y0; y < y1; y++) for (let i = y * SIDE + x0, e = y * SIDE + x1; i < e; i++) { t[i] *= b; k[i] *= b; if (black) k[i] += a; else t[i] += a; } }
    for (let i = 0; i < N; i++) { const v = t[i] + k[i]; if (v > .01) { area++; g[i] = v < .75 ? 3 : k[i] > t[i] ? 2 : 1; } } return {g, t, k, area, size: wide(s), rgb: numbers(C.color(s).hex)};
  }
  /** How different two crosshairs look: 0 the same, 1 nothing in common. The color counts a little. */
  function apart(a, b) {
    let off = 0, all = 0; for (let i = 0; i < a.g.length; i++) { const u = a.g[i], v = b.g[i]; if (u || v) { all++; const d = Math.abs(a.t[i] - b.t[i]) + Math.abs(a.k[i] - b.k[i]); off += u && v ? Math.min(.6, d * .75) : .6 + .4 * Math.min(1, d); } }
    const hue = Math.min(1, Math.hypot(a.rgb[0] - b.rgb[0], a.rgb[1] - b.rgb[1], a.rgb[2] - b.rgb[2]) / 255); return .82 * (all ? off / all : 0) + .18 * hue;
  }
  const print = l => { let h = 7; for (let i = 0; i < l.g.length; i++) h = Math.imul(h, 31) + (l.g[i] ? 1 + Math.round(l.t[i] * 6) * 7 + Math.round(l.k[i] * 6) : 0) | 0; for (const v of l.rgb) h = Math.imul(h, 31) + (v >> 4) | 0; return Math.imul(h, 31) + l.size | 0; };

  /** The same without its color, and without how faint its faint parts are: two with the same form are the same crosshair to the eye. Only for tiny ones, mostly dots, the shade counts too.
      mark: remembers a crosshair and its form as shown. */
  const form = l => { let h = 11, top = 0; const tiny = l.area <= 64; for (const v of l.t) if (v > top) top = v; for (let i = 0; i < l.g.length; i++) h = Math.imul(h, 31) + (!l.g[i] ? 0 : tiny ? 9 + Math.round(l.t[i] * 6) * 7 + Math.round(l.k[i] * 6) : l.k[i] > .5 ? 1 : l.t[i] < .05 ? 2 : l.t[i] >= top * .82 ? 3 : 4) | 0; return 'f' + (h >>> 0).toString(36); }, mark = (seen, s) => { const l = look(s); seen.add(print(l)); seen.add(form(l)); };

  /** Which family a picture belongs to. where: what its brightest part does (a closed ring, corners, a cross, ticks, a bar, a core, sides, blocks). cut: how much of the corners is empty (square, round,
      plus, thin). way: s square, w wide, t tall. heart: the middle (o empty, b bright, f faint, k black). t and k: color and black of every pixel, N: pixels in a row, the middle in the middle. */
  function kin(t, k, N) {
    const H = N / 2; let a = N, b = -1, c = N, d = -1, top = 0, n = 0; for (let i = 0; i < N * N; i++) if (t[i] + k[i] > .05) { const x = i % N, y = (i - x) / N; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; n++; if (t[i] > top) top = t[i]; } if (!n) return null;
    const z = a + b === N - 2 ? 1 : 0, W = b - a + 1, Y = d - c + 1, lit = i => t[i] > .2 && t[i] >= top * .82, tones = new Set(); let m = 0, axis = 0, corner = 0, r = 0, flat = 0, up = 0, black = 0;
    for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) { const i = y * N + x; if (t[i] + k[i] <= .05) continue; if (k[i] > .5) { black++; continue; } tones.add(Math.round(t[i] * 10)); if (!lit(i)) continue; const p = Math.abs(x + .5 + z / 2 - H), q = Math.abs(y + .5 + z / 2 - H), u = p / (W / 2), v = q / (Y / 2); m++; if (p < 1.1 || q < 1.1) axis++; if (u > .5 && v > .5) corner++; r += Math.max(u, v); if (p > q) flat++; else if (q > p) up++; }
    const mid = z ? [H * N - N + H - 1] : [H * N + H, H * N + H - 1, H * N - N + H, H * N - N + H - 1], heart = mid.some(i => k[i] > .5) ? 'k' : mid.every(lit) ? 'b' : mid.some(i => t[i] > .05) ? 'f' : 'o'; let closed = heart !== 'b' && m > 7;
    if (closed) { const seen = new Uint8Array(N * N), todo = [mid[0]]; seen[mid[0]] = 1; while (todo.length && closed) { const i = todo.pop(), x = i % N, y = (i - x) / N; if (x <= a || x >= b || y <= c || y >= d) { if (!lit(i)) closed = false; continue; } for (const j of [i - 1, i + 1, i - N, i + N]) if (!seen[j] && !lit(j)) { seen[j] = 1; todo.push(j); } } }
    let gap = 0; const most = Math.min(W, Y) / 2 - 1; for (; gap < most; gap++) { let free = true; for (let i = 0; i <= gap && free; i++) free = t[(c + gap) * N + a + i] + k[(c + gap) * N + a + i] <= .05 && t[(c + i) * N + a + gap] + k[(c + i) * N + a + gap] <= .05; if (!free) break; } const cut_ = 2 * gap / Math.min(W, Y);
    const where = !m ? 'none' : closed ? 'ring' : flat < m * .1 || up < m * .1 ? 'bar' : axis > m * .85 ? heart === 'b' ? 'cross' : 'ticks' : corner > m * .4 ? 'corners' : r / m < .5 ? 'core' : flat < m * .28 || up < m * .28 ? 'sides' : 'blocks', cut = cut_ > .6 ? 'thin' : cut_ > .3 ? 'plus' : cut_ > .08 ? 'round' : 'square', way = W > Y * 1.25 ? 'w' : Y > W * 1.25 ? 't' : 's';
    return {id: `${where} ${cut} ${way} ${heart}`, where, cut, way, heart, W, Y, n, m, black, tones: tones.size};
  }
  /** True when it glows: something bright with faint color around it that touches it. */
  function glows(l) {
    let top = 0, faint = 0, bright = 0, n = 0, near = 0; for (const v of l.t) top = Math.max(top, v); if (top < .55) return false; const b = i => l.t[i] >= top * .86, f = i => l.t[i] > .08 && l.t[i] <= top * .72;
    const part = new Int32Array(SIDE * SIDE), todo = []; let parts = 0, lit = 0; for (let i = 0; i < part.length; i++) { if (!l.g[i]) continue; n++; if (b(i)) bright++; else if (f(i)) { faint++; if (b(i - 1) || b(i + 1) || b(i - SIDE) || b(i + SIDE)) near++; } if (part[i]) continue; parts++; let has = 0; todo.push(i); part[i] = parts; while (todo.length) { const j = todo.pop(), x = j % SIDE; if (b(j)) has = 1; for (const q of [x ? j - 1 : -1, x < SIDE - 1 ? j + 1 : -1, j - SIDE, j + SIDE]) if (q >= 0 && q < part.length && !part[q] && l.g[q]) { part[q] = parts; todo.push(q); } } lit += has; }
    return parts === lit && bright >= Math.max(2, n * .06) && faint >= Math.max(4, n * .2) && near >= Math.min(6, faint * .25);
  }
  /** The same for a crosshair. Big ones are drawn at half size above, so those are also checked pixel by pixel: something faint has to touch something bright. */
  function glowing(s, l = look(s)) {
    if (!glows(l)) return false; if (C.reach(s) <= SIDE / 2) return true; const g = new Map(); for (const o of C.paint(s)) for (let x = o.x; x < o.x + o.w; x++) for (let y = o.y; y < o.y + o.h; y++) { const k = x * 1000 + y, v = (g.get(k) || 0) * (1 - o.alpha); g.set(k, o.hex === '000000' ? v : v + o.alpha); }
    let top = 0, n = 0; for (const v of g.values()) top = Math.max(top, v); for (const [k, v] of g) if (v > .08 && v <= top * .72 && [1000, -1000, 1, -1].some(d => (g.get(k + d) || 0) >= top * .86)) n++; return top >= .55 && n >= 4;
  }
  /** The eyes of a face: spots left and right that are clearly darker (empty) or clearly brighter than the head around them.
      Returns {pairs, middle, other, mouth, nose, eye}: how many pairs, how many spots in the middle and without a partner, how many of the middle ones
      are below the eyes or in their row, how many pixels one eye has, whether it shines (lit), and how solid the head is between the eyes. */
  function gaze(l) {
    const N = SIDE, M = N * N, out = new Uint8Array(M), todo = [], next = i => { const x = i % N; return [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N < M ? i + N : -1]; }; for (let i = 0; i < N; i++) for (const j of [i, M - 1 - i, i * N, i * N + N - 1]) if (!l.g[j] && !out[j]) { out[j] = 1; todo.push(j); } while (todo.length) { const i = todo.pop(), x = i % N; for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < M && !out[j] && !l.g[j]) { out[j] = 1; todo.push(j); } }
    let a = N, b = -1, c = N, d = -1, area = 0; for (let i = 0; i < M; i++) if (!out[i]) { const x = i % N, y = i / N | 0; area++; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; }
    const value = i => l.g[i] ? l.t[i] - l.k[i] * .35 : 0, seen = new Uint8Array(M), spots = [], most = Math.max(9, area * .07); if (!area) return {pairs: 0, middle: 0, other: 0};
    for (let s = 0; s < M; s++) if (!out[s] && !seen[s]) { const list = [s], v = value(s); let edge = false, x0 = N, x1 = -1, y0 = N, y1 = -1; seen[s] = 1; for (const i of list) { const x = i % N, y = i / N | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const j of next(i)) { if (j < 0 || out[j]) edge = true; else if (!seen[j] && Math.abs(value(j) - v) < .1) { seen[j] = 1; list.push(j); } } }
      if (edge || list.length < 2 || list.length > most) continue; const own = new Set(list); let sum = 0, n = 0; for (const i of list) for (const j of next(i)) if (j >= 0 && !own.has(j)) { sum += value(j); n++; } const by = v - sum / n; if (Math.abs(by) >= .27) spots.push({x0, x1, y0, y1, n: list.length, by, mid: x0 + x1 === a + b}); }
    const side = spots.filter(s => !s.mid), wide_ = b - a + 1, tall = d - c + 1; let pairs = 0, other = 0; for (const s of side) { const t = side.find(t => t !== s && t.y0 === s.y0 && t.y1 === s.y1 && t.n === s.n && t.x0 + s.x1 === a + b && t.by * s.by > 0); if (!t) other++; else if (s.x0 < t.x0) { if (t.x0 - s.x1 >= 2 && s.x1 - s.x0 < wide_ * .4 && s.y1 - s.y0 < tall * .45 && (s.y0 + s.y1 + 1) / 2 - c <= tall * .62) pairs++; else other++; } }
    const mid = spots.filter(s => s.mid), e = side.filter(s => s.x1 * 2 < a + b).sort((x, y) => y.n - x.n)[0]; let sum = 0, cells = 0; if (e) for (let y = e.y0; y <= e.y1; y++) for (let x = e.x1 + 1; x < a + b - e.x1; x++) { sum += value(y * N + x); cells++; } return {between: cells ? sum / cells : 0, pairs, middle: mid.length, other, mouth: e ? mid.filter(s => s.y0 > e.y1).length : 0, nose: e ? mid.filter(s => s.y0 <= e.y1 && s.y1 >= e.y0).length : 0, eye: e ? e.n : 0, lit: !!e && e.by > 0, high: e ? (e.y0 + e.y1 + 1 - 2 * c) / 2 / tall : 0};
  }

  // ---- Does it follow the rules? ----
  const group = (table, v, last) => Object.keys(table).find(k => v >= table[k][0] && v <= (k === last ? 99 : table[k][1]));
  const LINES = new Set(['cross', 'box', 'star', 'glow', 'tee']);
  const PART = {0: 'inner', 1: 'outer'}, FADE = [['dot', 'a'], ['inner', '0a'], ['outer', '1a']];
  /** True when every part is as solid or as faint as the rules want it. */
  const toned = (s, o, on, has) => { const fits = (v, rule) => v >= 1 ? rule !== 2 : rule !== 0 && o.faint.some(f => v >= R.FAINT[f][0] - .001 && v <= R.FAINT[f][1] + .001), empty = FADE.filter(([k, a]) => k !== 'dot' && on[k] && !has(k) && s[a] === 0);
    if (empty.length ? !o.hollow || !s.h || s.o < 1 || empty.some(([k]) => o[R.SEE[k]] !== 1) : o.hollow === 2 && (on.inner || on.outer) && !has('inner') && !has('outer')) return false; if (on.outline && !has('outline') && !fits(s.o, o.seeOutline)) return false;
    return FADE.every(([k, a]) => has(k) || !on[k] || empty.some(x => x[0] === k) || fits(s[a], o[R.SEE[k]])); };
  /** True when the whole drawing sits exactly around the middle of the screen. */
  const middle = s => { const b = C.paint(s).reduce((r, o) => [Math.min(r[0], o.x), Math.min(r[1], o.y), Math.max(r[2], o.x + o.w), Math.max(r[3], o.y + o.h)], [99, 99, -99, -99]); return b[0] === -b[2] && b[1] === -b[3]; };
  /** True when you can see the lines spread. They can also move unseen behind others. */
  const shows = (s, k) => { const a = look(s), b = look(s, k === 'move' ? 1 : 0, k === 'fire' ? 1 : 0); let n = 0; for (let i = 0; i < a.g.length; i++) if (Math.abs(a.t[i] - b.t[i]) + Math.abs(a.k[i] - b.k[i]) > .12) n++; return n >= 2; };
  /** kept: parts taken from the crosshair before; the other rules don't count for them. tilted: that one was off the middle already. */
  /** Can you see that it becomes a T while shooting: its top line goes away. */
  const tee = s => { if (!C.fades(s)) return false; const a = look(s, 0, 1), b = look({...s, f: 0}, 0, 1); let n = 0; for (let i = 0; i < a.g.length; i++) if (Math.abs(a.t[i] - b.t[i]) + Math.abs(a.k[i] - b.k[i]) > .12) n++; return n >= 2; };
  /** The setting "T shape" (fade): never, or always. Lines lose every top line, a face or a figure only when it is still a good one then. Changes s. */
  function crown(s, kind, o) {
    if (!s || !o.fire || o.fade === 1 || o.fade === undefined) return s; if (!o.fade) { s.f = 0; return s; } if (tee(s)) return s;
    const px = Math.max(0, ...sets(s).filter(n => s[n + 'f']).map(n => C.goes('fire', s[n + 'e']))), p = {...s, f: 1}; if (!px) return s;
    if (MERIT[kind]) { if (!tee(p) || !(posed(kind, p) >= .8) || (kind === 'face' && !watches(p))) return s; }
    else for (const n of ['0', '1']) if (C.topped(p, n) && !p[n + 'f']) C.fireBy(p, n, px);
    return Object.assign(s, p);
  }
  function follows(s, o, kind, kept = [], tilted = false, made = false) {      // made: a face designed by hand, or 'wild'
    const has = k => kept.includes(k), on = {dot: !!(s.d && s.z && (s.a > 0 || s.h)), inner: drawn(s, '0'), outer: drawn(s, '1'), outline: !!(s.h && s.o > 0)}, l = sets(s), free = l.filter(n => !has(PART[n])); if (!on.dot && !l.length) return false; if (C.color(s).hex !== '000000' && !C.paint(s).some(p => p.hex !== '000000' && p.w > 0 && p.h > 0 && p.alpha > .1)) return false; if (l.some(n => s[n + 'a'] === 0) && !vivid(s)) return false;
    for (const k of ['dot', 'inner', 'outer', 'outline']) if (!has(k) && ((o[k] === 0 && on[k]) || (o[k] === 2 && !on[k]))) return false;
    for (const [k, f, e] of [['move', 'm', 's'], ['fire', 'f', 'e']]) { const does = l.some(n => s[n + f] && s[n + e] > 0); if ((o[k] === 0 && does) || (o[k] === 2 && !does) || (does && !shows(s, k))) return false; }
    if (o.fire && !kept.length && (o.fade === 0 ? C.fades(s) : o.fade === 2 && !tee(s))) return false;
    if (R.miss(s, o) >= 1) return false;
    if (free.length && LINES.has(kind)) {                                      // thickness, gap and uneven are about lines: shapes and faces bring their own
      const right = n => [s[n + 't'], ...(kind === 'cross' ? [] : [Math.min(s[n + 't'], s[n + 'l'] || 99, (s[n + 'g'] && s[n + 'v']) || 99)])].some(v => o.thick.includes(group(R.THICK, v, 'thick'))); if (kind === 'glow' ? !free.some(right) : rimmed(s) ? !right('0') : !free.every(right)) return false;      // a glow is wider than its line
      if (free[0] === l[0] && !o.gap.includes(group(R.GAP, C.gap(s, l[0]), 'wide'))) return false;
      const uneven = free.some(n => s[n + 'g'] && s[n + 'v'] !== s[n + 'l']); if ((!o.uneven && uneven) || (o.uneven === 2 && !uneven)) return false;
    }
    if (!toned(s, o, on, has)) return false; if (!kept.length && kind !== 'glow' && (rimmed(s) ? !o.rim : o.rim === 2 && RIMS.has(kind))) return false;
    if (kind === 'glow' && (s.h || !glowing(s))) return false; if (kind === 'face' && !(made === 'wild' || (made ? stays(s) : sound(s)))) return false;
    if (!o.odd && !tilted && (LINES.has(kind) ? R.askew(s) : !middle(s))) return false; if (!LINES.has(kind) && !tilted && !straight(s)) return false; return !(LINES.has(kind) && s.h && R.covered(s));
  }
  /** The biggest square of plain color in it, in game pixels: a big one is a lump. */
  function lump(l, z) { const N = SIDE, a = new Uint8Array(N * N); let top = 0; for (let i = N + 1; i < N * N; i++) if (i % N && l.t[i] > .5 && l.k[i] < .3) { a[i] = 1 + Math.min(a[i - 1], a[i - N], a[i - N - 1]); if (a[i] > top) top = a[i]; } return top * z; }
  /** How much it looks the same after a quarter turn: 1 all of it, 0 only left and right or only top and bottom. */
  function round(l) { const N = SIDE; let both = 0, all = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = l.g[y * N + x] > 0, q = l.g[x * N + y] > 0; both += p && q; all += p || q; } return all ? both / all : 1; }
  /** How good it is in a game, 0 to 1: easy to see on light and dark walls, sound proportions, doesn't hide the enemy. */
  function rate(s, kind, seen = look(s)) {
    let top = 0; for (const v of seen.t) top = Math.max(top, v);
    const l = sets(s), y = light(C.color(s).hex), edge = s.h && (s.o >= .5 || s.t > 1); let q = 1; if (effects(s) > 1) q -= .5; if (top < .75) q -= (.75 - top) * 1.4; if (!edge && y < .5) q -= (.5 - y) * .9; const v = wide(s); if (v > 36) q -= (v - 36) * .006;
    let area = 0; for (const o of C.paint(s)) if (o.hex !== '000000') area += o.w * o.h * o.alpha; if (area < 9) q -= .4; const none = n => s[n + 'g'] && (!s[n + 'v'] || !s[n + 'l']);
    if (LINES.has(kind)) { for (const n of l) { const t = s[n + 't'], g = C.gap(s, n); if (kind === 'cross' && long(s, n) * 2 < t) q -= .2; if (n === l[0] && g > 2 + 1.5 * long(s, n) && kind === 'cross') q -= .4; if (kind === 'box' && t > 3 && g - t / 2 > t * .6) q -= .4; if (none(n) && (g > 5 || kind === 'box')) q -= .35; } if (s.d && l.length) { const t = s[l[0] + 't']; if (s.z > t + 2) q -= .15; if (s.z / 2 > C.gap(s, l[0]) && kind !== 'star') q -= .15; } if (l.length === 2 && kind === 'cross' && C.gap(s, '1') - end(s, '0') > 9) q -= .2; }
    // clean and useful: no lumps, not mostly black, not only two bars, not a few lost pixels, not a jumble
    if (kind !== 'dot' && kind !== 'face') { const z = C.reach(s) > SIDE / 2 ? 2 : 1, c = calm(seen), block = lump(seen, z), turn = round(seen), hard = s.h && s.o > .55; if (block > 5) q -= (block - 5) * .1; if (block > v * .5) q -= .25; if (turn < .55) q -= (.55 - turn) * .7; const most = l.some(n => s[n + 'a'] === 0) ? .76 : .58; if (hard && c.dark > most) q -= (c.dark - most) * 2; if (s.h && !hard) { let deep = 0; for (let i = 0; i < seen.g.length; i++) if (seen.g[i] && seen.k[i] > .55) deep++; if (deep > c.n * .1) q -= .35; } if (c.n * z * z < 24 && v > 10) q -= .3; if (v < 6) q -= .25; if (c.busy > 5) q -= (c.busy - 5) * .12; if (c.busy < 1.6 && c.n > 60) q -= .2; }
    // a glow should show: long enough lines, a good share of faint color, and more than one shade of it
    if (kind === 'glow') { let faint = 0, all = 0; const tones = new Set(); for (let i = 0; i < seen.g.length; i++) if (seen.g[i]) { all++; if (seen.t[i] < top * .75) { faint++; tones.add(Math.round(seen.t[i] * 10)); } } const part = faint / all, far = Math.max(end(s, '0'), end(s, '1')), g = Math.min(C.gap(s, '0'), C.gap(s, '1')); if (all < 24) q -= .35; if (part < .3) q -= .25; if (g > far * .4) q -= .35; if (tones.size > 1) q += .1; if (top - Math.min(...[...tones].map(v => v / 10)) < .4) q -= .2; }
    return C.clamp(q, 0, 1);
  }

  // ---- The styles ----
  const start = (o, d, paint) => { const s = C.defaults().P; Object.assign(s, {f: 0, h: 0, d: 0, '0b': 0, '1b': 0, '0m': 0, '0f': 0, '1m': 0, '1f': 0}); return colored(s, paint || R.color(o, d.rnd)); };
  const lines = (s, n, t, l, off, v = l, a = 1) => Object.assign(s, {[n + 'b']: 1, [n + 't']: t, [n + 'l']: l, [n + 'o']: off, [n + 'a']: a}, v === l ? {[n + 'g']: 0} : {[n + 'g']: 1, [n + 'v']: v});
  const yes = (o, k, d, p) => o[k] === 2 || (o[k] === 1 && d.chance(p)), tone = (s, o, d, chance) => { const t = R.tones(o, d.rnd, {dot: s.d, inner: s['0b'], outer: s['1b']}, chance); if (s.d) s.a = t.dot; if (s['0b']) s['0a'] = t.inner; if (s['1b']) s['1a'] = t.outer; return s; };
  const thick = (o, d, most) => { const l = o.thick.flatMap(k => { const [a, b] = R.THICK[k]; return Array.from({length: b - a + 1}, (_, i) => a + i); }).filter(v => v <= most); return l.length ? d.one(l) : 1; }, evenThick = (o, d) => { const v = thick(o, d, 9); return v + v % 2; };
  const gap = (o, d) => { const [a, b] = R.GAP[d.one(o.gap)]; return d.whole(a, b); };
  const outline = (s, o, d, p = .5) => { if (yes(o, 'outline', d, p)) Object.assign(s, {h: 1}, R.edge(o, d.rnd, s)); return hollow(s, o, d); };
  /** True when enough color can still be seen between hollow lines: their outlines can cover the rest. */
  const vivid = s => C.color(s).hex === '000000' || look(s).t.filter(v => v > .1).length >= 4;
  /** Makes one set of lines hollow: only its outline is left. Something colored has to stay, else nothing is changed. */
  function hollow(s, o, d, chance = .24) {
    if (!o.hollow || !s.h || s.o < 1 || (o.hollow < 2 && (effects(s) || !d.chance(chance)))) return s; const l = sets(s), may = l.filter(n => o[R.SEE[PART[n]]] === 1); if (!may.length) return s; const was = {...s}; if (l.length < 2 && !s.d) { if (!o.dot) return s; s.d = 1; s.z = 2; s.a = o.seeDot === 2 ? R.level(o, d.rnd, true) : 1; }
    for (const n of shuffle(may, d.rnd)) { const a = s[n + 'a']; s[n + 'a'] = 0; if (vivid(s)) return s; s[n + 'a'] = a; } return Object.assign(s, was);
  }
  /** How many of these it has: faint parts, a soft shadow, hollow lines. More than one is too much for something so small. */
  const effects = s => { const l = [...(s.d ? [s.a] : []), ...sets(s).map(n => s[n + 'a'])]; return (l.some(v => v > 0 && v < 1) ? 1 : 0) + (l.some(v => v === 0) ? 1 : 0) + (s.h && s.o < 1 ? 1 : 0); };
  // ---- An outline in the crosshair's own color ----
  /* The game's own outline is always black, and a code has no place for another color. Lines in the crosshair's color can do it: the outer lines, faint, one pixel
     wider than the inner ones on every side. Around a dot it is a faint square behind it, in two halves: they only meet when the dot is 2, 4 or 6 wide. */
  /** What it would go around: 'lines', 'dot' or ''. */
  const around = s => s['0b'] && s['0t'] && s['0a'] > 0 && (s['0l'] || (s['0g'] && s['0v'])) ? 'lines' : s.d && s.a > 0 ? 'dot' : '';
  /** s with such an outline, a: how solid it is. null: nothing to put it around, longer than the game's outer lines can be, or an odd dot. */
  function rim(s0, a) {
    const s = {...s0, h: 0, '1b': 1, '1a': a}, what = around(s0);
    if (what === 'lines') { const off = C.gap(s0, '0'), by = off ? 2 : 1, more = v => v ? v + by : 0; Object.assign(s, {'1t': s0['0t'] + 2, '1l': more(s0['0l']), '1g': s0['0g'], '1v': more(s0['0g'] ? s0['0v'] : s0['0l']), '1o': off ? off - 1 - C.rest(C.firing(s0, '0')) : 0, '1m': s0['0m'], '1s': s0['0s'], '1f': s0['0f'], '1e': s0['0e']}); }
    else if (what && s0.z % 2 === 0) Object.assign(s, {'1t': s0.z + 2, '1l': (s0.z + 2) >> 1, '1g': 1, '1v': 0, '1o': 0, '1m': 0, '1f': 0}); else return null;
    return s['1o'] < 0 || s['1t'] > 10 || s['1l'] > 10 || (s['1g'] && s['1v'] > 10) ? null : s;
  }
  /** True when a crosshair has one. */
  function rimmed(s) { if ((s.h && s.o > 0) || !drawn(s, '1')) return false; const q = rim(s, s['1a']), a = drawn(s, '0') ? s['0a'] : s.a; return !!q && s['1a'] > 0 && s['1a'] < a && ['t', 'l', 'g', 'm', 'f'].every(k => !!q['1' + k] === !!s['1' + k] && (k === 'm' || k === 'f' || q['1' + k] === s['1' + k])) && (!s['1g'] || q['1v'] === s['1v']) && q['1o'] === Math.round(s['1o']); }
  const RIMS = new Set(['cross', 'box', 'dot']), rimLevel = (o, d) => R.level({faint: o.faint.length > 1 ? o.faint.filter(f => f !== 'barely') : o.faint}, d.rnd);
  /** Lines that spread, in proportion to the size. together: both sets go out the same way, so a T stays a T. */
  function spreads(s, o, d, together) {
    const l = sets(s), v = wide(s), step = () => C.clamp(Math.round(v * (.12 + d.rnd() * .18)), 2, 12);
    for (const k of ['fire', 'move']) if (l.length && yes(o, k, d, .4)) { const far = step(), who = together || d.chance(.4) ? l : [d.one(l)], by = k === 'fire' ? Math.min(far, ...who.map(n => C.most(C.gap(s, n)))) : far; for (const n of who) C[k + 'By'](s, n, by); }
    return s;
  }
  /** Moves the lines in or out until the size fits the rules. */
  function fit(s, o, d) {
    const v = wide(s), [a, b] = o.size; if (v >= a && v <= b) return s; const more = Math.round((d.even(a, b) - v) / 2), l = sets(s); if (l.some(n => s[n + 'o'] + more < 0 || s[n + 'o'] + more > (n === '0' ? 20 : 40))) return null; for (const n of l) s[n + 'o'] += more; return s;
  }
  const PLACE = Math.sqrt(L.spread([0, 2, 2, 2, 2, 0, 0, 2, 0, 0, 0, 0, 2]).length);
  // Heads for faces: dot size, then thickness, side, top and distance of the inner and of the outer lines. New faces are these with a few numbers changed,
  // as long as two eyes stay (likeness.js, eyes) and it still has the shape of a head. Without outlines: those always cut through the eyes.
  const HEADS = '2 6 2 3 3 10 0 2 1, 2 6 1 1 3 10 0 2 1, 2 6 4 1 3 10 0 4 1, 4 10 0 5 1 6 2 2 4, 4 10 1 3 1 2 1 2 4, 4 10 0 7 1 6 2 2 4, 4 10 2 6 1 10 3 4 5, 4 10 0 6 1 6 4 2 5, 2 6 1 0 3 8 0 2 1, 4 10 2 5 1 10 3 1 5, 2 7 0 3 0 8 1 0 3, 2 6 1 0 3 8 0 4 1, 4 8 0 2 1 8 2 0 4, 2 6 1 0 3 8 0 1 1, 2 8 1 0 5 10 1 3 1, 4 8 0 3 1 4 2 0 4, 2 9 0 3 0 10 2 0 3, 2 10 0 7 1 10 6 4 5, 2 6 1 0 4 8 1 2 1, 2 10 0 3 1 10 2 0 5, 5 10 2 2 1 8 2 0 5, 2 8 3 0 3 8 0 1 1, 2 6 4 0 3 8 0 6 1, 2 10 0 2 1 10 4 0 3, 2 4 1 1 3 6 0 2 1, 2 9 0 3 0 10 3 3 4, 2 10 3 2 3 7 0 2 0, 4 9 0 2 1 8 1 0 4, 1 9 0 3 0 5 1 3 2, 5 9 0 3 1 7 4 1 4, 1 9 0 2 0 5 1 2 2, 1 7 0 4 0 5 4 2 2, 4 9 2 1 0 9 2 0 4, 3 7 0 3 1 7 1 1 3, 5 9 0 3 1 9 6 3 4, 3 7 0 1 1 7 1 0 3, 4 9 1 3 1 5 2 0 4, 3 9 0 4 1 5 2 3 3, 3 9 1 6 1 7 3 0 4, 3 7 0 2 1 9 1 0 3, 1 5 0 3 0 9 4 0 2, 1 9 0 2 0 3 1 1 2, 3 9 1 2 1 7 1 0 4, 1 7 0 2 0 9 2 0 2, 3 7 0 5 1 9 4 0 3, 4 9 1 1 1 9 2 0 4, 1 7 1 0 4 9 2 2 0, 3 9 0 2 1 9 2 0 3, 1 9 1 1 2 7 0 4 0, 1 7 0 8 0 9 4 2 2, 1 7 0 6 0 9 6 1 3, 2 9 1 2 0 9 2 0 3, 1 7 4 0 2 5 0 5 0, 1 3 1 2 3 7 0 4 0, 1 7 0 5 0 9 1 3 2'.split(', ').map(h => { const [z, ...n] = h.split(' ').map(Number); return [0, z, 2, ...n.slice(0, 4), 2, ...n.slice(4), 2]; });
  // Two more kinds of heads, found with lab.html: bright eyes on a faint head, and dark masks, where the outlines are the head and the color is the eyes and the
  // mouth. All 13 numbers: outline, dot, its opacity, then thickness, length, height, distance and opacity of the inner and of the outer lines (see icons.js).
  const read13 = l => l.split(', ').map(h => h.split(' ').map(Number));
  const LIT = read13('0 0 2 2 2 3 2 2 10 0 6 0 3, 0 2 1 8 0 5 0 3 2 2 0 1 2, 0 6 3 10 4 0 3 3 4 1 0 1 2, 0 0 2 4 1 0 2 2 10 6 0 1 3, 0 2 1 2 2 0 1 2 10 5 5 3 1, 0 6 3 6 3 4 3 3 2 2 0 1 2, 0 0 2 4 1 0 2 2 10 5 0 1 1, 0 4 3 10 4 0 2 3 2 2 0 2 2, 0 6 3 2 2 0 2 2 6 2 2 3 3, 0 6 3 4 2 0 3 2 6 3 2 3 3, 0 2 3 6 4 3 2 1 2 3 0 1 2, 0 4 1 2 2 0 1 2 10 4 0 2 1, 0 4 3 10 5 0 2 3 2 3 0 3 2, 0 2 1 8 0 2 1 2 8 1 1 3 2, 0 2 1 8 4 1 3 2 8 0 6 1 2, 0 2 3 2 1 1 3 2 10 0 4 1 1, 0 2 3 10 0 5 1 3 4 2 1 4 2, 0 6 2 10 0 3 2 2 4 1 0 4 3, 0 2 3 6 2 1 3 2 6 0 2 1 2, 0 2 3 6 2 3 3 2 10 0 3 1 2, 0 4 1 6 4 0 4 2 10 0 6 1 2, 0 4 2 8 0 5 1 2 2 1 0 4 1, 0 6 3 8 1 0 0 2 6 4 4 2 2, 0 6 2 10 1 4 3 2 8 1 2 5 3, 0 4 2 8 3 1 4 3 8 0 2 1 3, 0 4 2 4 2 1 4 3 8 0 4 1 2, 0 2 3 4 2 1 3 2 10 0 4 1 3, 0 6 2 10 2 4 1 2 10 2 0 5 3, 0 2 1 10 3 0 3 2 6 0 3 1 2');
  const DARK = read13('3 5 2 6 6 5 1 2 2 2 0 3 1, 3 5 3 8 1 4 2 2 4 2 0 3 2, 2 5 2 8 3 4 1 3 2 3 0 1 2, 3 0 2 8 5 0 2 2 2 5 2 1 3, 2 0 2 10 0 3 1 3 4 5 3 0 2, 3 0 2 2 1 0 4 2 4 6 4 0 2, 3 2 3 2 4 1 3 2 4 0 4 0 1, 2 6 1 10 0 2 1 3 2 3 1 2 2, 2 4 2 8 1 2 4 2 4 1 4 0 2, 3 0 2 8 1 0 6 1 4 5 6 1 2, 2 2 3 8 2 3 4 3 6 2 5 0 2, 2 0 2 10 6 3 0 3 4 5 6 0 2, 3 2 2 4 3 0 2 2 2 0 1 2 2, 2 0 2 8 3 3 0 2 4 5 5 0 2, 2 0 2 6 1 2 2 3 2 3 1 2 2, 2 2 2 8 4 2 0 1 2 0 2 2 2, 2 4 2 4 0 6 1 3 4 5 5 0 2, 2 6 2 10 1 0 4 2 2 3 1 2 2, 1 6 1 8 2 4 0 2 2 2 0 2 2, 3 2 2 4 0 2 3 3 2 2 0 2 2, 2 6 1 6 4 2 0 2 2 2 0 1 2, 2 5 3 8 2 0 1 3 4 1 0 1 2');
  // the same for the Shape style: color set into black
  const INLAY = read13('3 6 2 6 6 3 0 2 2 4 3 2 2, 2 4 2 10 3 2 0 2 2 5 2 1 2, 2 0 2 2 3 4 2 2 4 0 2 4 0, 1 2 2 4 5 4 1 2 2 6 5 0 2, 1 0 2 4 3 2 2 2 2 3 2 1 0, 2 0 2 6 0 6 2 0 2 4 4 2 2, 2 4 2 2 3 5 1 2 2 3 0 1 2, 2 0 2 6 0 5 1 2 2 6 3 1 2, 1 4 0 6 4 3 0 1 2 3 2 1 2');
  /** Few shades and few borders inside, so that it reads as one clean figure. */
  function calm(l) {
    const N = SIDE, v = i => l.t[i] - l.k[i], shade = new Map(); let a = N, b = -1, c = N, d = -1, n = 0, black = 0, borders = 0; for (let i = 0; i < N * N; i++) if (l.g[i]) { const x = i % N, y = i / N | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); n++; if (l.k[i] > .5) black++; const s = Math.round(v(i) * 12); shade.set(s, (shade.get(s) || 0) + 1); } if (!n) return null;
    for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) { const i = y * N + x; if (x < b && Math.abs(v(i) - v(i + 1)) > .1) borders++; if (y < d && Math.abs(v(i) - v(i + N)) > .1) borders++; }
    return {w: b - a + 1, h: d - c + 1, n, dark: black / n, shades: shade.size, main: Math.max(...shade.values()) / n, tone: [...shade].sort((p, q) => q[1] - p[1])[0][0] / 12, busy: borders / (b - a + d - c + 2)};
  }
  /** Bright spots in a head: how clearly they stand out, and how much they look the same after a quarter turn (then it is a target and no face), 0 to 1. */
  function spots(l, c) { const N = SIDE, v = i => l.t[i] - l.k[i], b = new Uint8Array(N * N); let top = -1, both = 0, all = 0; for (let i = 0; i < N * N; i++) if (l.g[i]) { top = Math.max(top, v(i)); b[i] = v(i) > c.tone + .3 ? 1 : 0; } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = b[y * N + x], q = b[x * N + y]; both += p & q; all += p | q; } return {clear: top - c.tone, turned: all ? both / all : 0}; }
  /** True when a face stays a face while it moves and shoots. Eyes may get wide, a mouth may open below them, and both may become a grin. But the wall must never show
      through anywhere else in the head, nothing faint may turn up in its middle, and the eyes must not run into each other across the top. */
  function intact(s) {
    const N = SIDE, M = N * N, v = l => l.t.map((t, i) => t + l.k[i]), rest = v(look(s)), all = rest.filter(x => x > .05).sort(), lim = Math.min(.35, (all[all.length >> 1] || 0) * .6), wide_ = rest.reduce((b, v, i) => v > .05 ? [Math.min(b[0], i % N), Math.max(b[1], i % N)] : b, [N, -1]), X = wide_[0] + wide_[1] === N - 2 ? N - 2 : N - 1;      // X: left plus right of what lies in the middle; one less with an odd thickness
    const gaps = g => { const mark = new Uint8Array(M), list = [], fill = from => { const l = [from]; mark[from] = 1; for (const i of l) for (const j of [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < M && !mark[j] && g[j] < lim) { mark[j] = 1; l.push(j); } return l; }; fill(0); for (let i = 0; i < M; i++) if (g[i] < lim && !mark[i]) list.push(fill(i)); return list; };
    const had = gaps(rest), low = Math.max(-1, ...had.filter(l => { const x = l.map(i => i % N); return Math.min(...x) + Math.max(...x) !== X; }).map(l => Math.max(...l) / N | 0)), heart = X === N - 2 ? [M / 2 - N / 2 - 1] : [M / 2 + N / 2, M / 2 + N / 2 - 1, M / 2 - N / 2, M / 2 - N / 2 - 1];      // low: where the eyes end. heart: the four pixels in the middle
    for (const [k, m, f] of [['m', 1, 0], ['f', 0, 1]]) if (['0', '1'].some(n => s[n + 'b'] && s[n + k])) {
      const now = v(look(s, m, f)); if (heart.some(i => rest[i] >= .75 && now[i] < rest[i] - .1 && (s.h || now[i] >= lim))) return false;
      for (const l of gaps(now)) {
      const own = had.filter(h => h.some(i => l.includes(i))).length, x = l.map(i => i % N), top = Math.min(...l) / N | 0; if (own === 1) continue; if (s.h) return false;
      if (own ? l.some(i => (i / N | 0) === top && (i % N === N / 2 || i % N === N / 2 - 1)) : low < 0 || top <= low || Math.min(...x) + Math.max(...x) !== X) return false;
    } }
    return true;
  }
  const whole_ = new Map(), stays = ({c, u, ...s}) => { const k = JSON.stringify(s); if (!whole_.has(k)) whole_.set(k, intact({...s, c: 0, u: 'FFFFFFFF'})); return whole_.get(k); };      // the color doesn't matter
  /** True when it is a clean face: eyes you can see where eyes belong, nothing between them, and a head around them. The eyes stay while it moves or shoots. */
  function sound(s) {
    const l = look(s), c = calm(l); if (!c || c.w < 6 || c.h < 6 || c.w > c.h * 1.5 || c.h > c.w * 1.45 || c.n < c.w * c.h * .64) return false; const g = gaze(l); if (g.pairs < 1 || g.other || g.nose || g.eye < 2 || g.high < .2 || (g.eye < 3 && c.n > 170)) return false; if (g.lit) { const b = spots(l, c); if (b.clear < .38 || b.turned > .355) return false; } else if (Math.abs(g.between - c.tone) > .28) return false;      // something bright between dark spots is a target too
    for (const [k, m, f] of [['m', 1, 0], ['f', 0, 1]]) if (s['0' + k] || s['1' + k]) { const h = gaze(look(s, m, f)); if (!h.pairs || h.lit !== g.lit) return false; }
    return (s.h ? g.lit && c.dark >= .45 && c.shades <= 6 && c.busy <= 6.5 && L.steady(s) : c.shades <= 5 && c.main >= .34 && c.busy <= 3.6) && stays(s);
  }
  /** True when a design with eyes is about as wide as high, without arms, and its eyes sit where eyes sit. */
  function head(p) {
    const N = PLACE, g = L.spread(p), f = L.figure(g), seen = new Uint8Array(N * N), box = l => l.reduce((b, i) => [Math.min(b[0], i % N), Math.max(b[1], i % N), Math.min(b[2], i / N | 0), Math.max(b[3], i / N | 0)], [N, -1, N, -1]), body = []; for (let i = 0; i < g.length; i++) if (f.body[i]) body.push(i);
    const [a, b, c, d] = box(body), W = b - a + 1, H = d - c + 1, side = []; let mouth = null; if (W < 8 || f.area < W * H * .74 || W > H * 1.55 || H > W * 1.35) return false;
    for (const s of body) if (!g[s] && !seen[s]) { const spot = [s]; seen[s] = 1; for (const i of spot) for (const j of [i - 1, i + 1, i - N, i + N]) if (f.body[j] && !g[j] && !seen[j]) { seen[j] = 1; spot.push(j); } const e = box(spot); if (e[0] + e[1] === a + b) mouth = e; else side.push(e); }
    if (side.length !== 2) return false; const [l, r] = side.sort((x, y) => x[0] - y[0]), w = l[1] - l[0] + 1, h = l[3] - l[2] + 1, between = r[0] - l[1] - 1; return w >= 2 && w <= 4 && h <= Math.min(4, w + 1) && l[2] > c && (l[2] + l[3]) / 2 - c <= (H - 1) * .55 && between >= 1 && between <= W * .5 && (!mouth || mouth[2] > l[3]);
  }
  const PARTS = ICONS.flatMap(i => i.designs.filter(p => p.length === 13 && !['among us', 'cursor', 'heart', 'circle', 'square'].includes(i.name)).map(p => ({p, name: i.name}))), INNER = PARTS.filter(x => x.p[3] && x.p[7]), OUTER = PARTS.filter(x => x.p[8] && x.p[12]), HALF = {INNER: INNER.filter(({p}) => p[3] <= 5 && p[3] % 2 === 0 && p[4] <= 10 && p[5] <= 10 && p[6] <= 10), OUTER: OUTER.filter(({p}) => p[8] <= 5 && p[8] % 2 === 0 && p[9] <= 5 && p[10] <= 5)}, KNOWN = new Set(ICONS.flatMap(i => i.designs.map(String)));
  /** How many pixels the left side differs from the right side. */
  const uneven = g => { let a = PLACE, b = -1, n = 0; for (let i = 0; i < g.length; i++) if (g[i]) { const x = i % PLACE; if (x < a) a = x; if (x > b) b = x; } for (let y = 0; y < PLACE; y++) for (let x = a; x < (a + b) / 2; x++) n += g[y * PLACE + x] !== g[y * PLACE + a + b - x]; return n; };
  /** A design that is one clean figure: in one piece, left like right, not just a block, and it doesn't matter which side is in front. */
  function clean(p) {
    const g = L.spread(p), f = L.figure(g); if (f.loose !== 1 || uneven(g) || f.area < 30) return false; let top = PLACE, low = -1, left = PLACE, right = -1, color = 0, corners = 0; for (let i = 0; i < g.length; i++) { if (g[i] === 1) color++; if (f.body[i]) { const x = i % PLACE, y = i / PLACE | 0; top = Math.min(top, y); low = Math.max(low, y); left = Math.min(left, x); right = Math.max(right, x); } const q = f.body[i] + (f.body[i + 1] || 0) + (f.body[i + PLACE] || 0) + (f.body[i + PLACE + 1] || 0); corners += q === 1 || q === 3; }
    const w = right - left + 1, h = low - top + 1; return color > f.area * .4 && w < h * 1.9 && h < w * 1.9 && (corners >= 12 || color < f.area * .9) && corners <= 36 && L.steady(L.build(p, 'FF0000'));
  }
  /** A figure as a crosshair: colored, and with a small reaction when the rules want lines that spread. */
  function figure(p, o, d, paint) {
    const c = paint || R.color(o, d.rnd), how = {move: null, fire: null}; if (o.move || o.fire) { const r = L.reaction(p); for (const k of ['move', 'fire']) if (yes(o, k, d, .5)) { if (!r) { if (o[k] === 2) return null; } else how[k] = k === 'fire' && !o.move ? r.move : r[k]; } }      // with only one of them, it gets the better reaction
    const s = L.build(p, hexOf(c), how); return c[0] === 8 ? colored(s, c) : s;
  }
  /** Reactions of designs that come up again and again: finding one takes longer than drawing a hundred. */
  const known = new Map(), reacts = p => { const k = String(p); if (!known.has(k)) known.set(k, L.reaction(p)); return known.get(k); };
  /** Figures that are built on purpose, not by chance. r: how far they reach. Each gives the 13 numbers of a design (see icons.js), always the same on all four sides. */
  const FIGURE = {
    star4(d, r) { const a = d.one([2, 2, 4]), b = a + d.one([2, 4]), l = Math.max(1, r - d.whole(1, 4)); return [d.one([0, 0, 1]), d.one([0, 0, 6]), 2, a, r, r, 0, 2, b, l, l, 0, 2]; },
    ring(d, r) { const l = d.whole(1, 2), t = d.even(4, Math.min(8, 2 * r - 2)); return [d.one([0, 1]), d.one([0, 2, 2, 4]), 2, t, 1, 1, r - 1, 2, t + 2, l, l, r - 1 - l, 2]; },
    gear(d, r) { const l = d.whole(1, 2), k = d.whole(1, 3), q = r - l - k; return [d.one([0, 1]), d.one([0, 2, 4]), 2, 2, k, k, q + l, 2, Math.min(10, 2 * q + 2), l, l, q, 2]; },
    hash(d, r) { const l = d.whole(1, 2), q = Math.min(r, 5) - l, k = d.one([1, 2, q]); return [d.one([0, 0, 1]), d.one([0, 2]), 2, 2, k, k, 0, 2, Math.min(10, 2 * (q + l) + 2), l, l, q, 2]; },
    pane(d, r) { const q = Math.min(r, 6) - 1; return [d.one([0, 1]), 0, 2, 2, q, q, 0, 2, Math.min(10, 2 * q + 2), 1, 1, q, 2]; },
    flake(d, r) { return [d.one([0, 0, 1]), 0, 2, 2, r, r, 0, 2, d.one([6, 8]), 1, 1, d.whole(3, r - 2), 2]; },
    scope(d, r) { const k = d.whole(2, 5), q = r - d.whole(1, k); return [d.one([0, 0, 1]), d.one([0, 2, 2]), 2, 2, k, k, r - k, 2, Math.min(10, 2 * q), 1, 1, q, 2]; },
    inward(d, r) { const a = d.whole(1, 2), b = d.whole(1, 3), g = r - a - b; return [d.one([0, 1]), d.one([0, 2]), 2, 2, a, a, g, 2, d.one([4, 6, 8]), b, b, g + a, 2]; },
    lamp(d, r) { const g = d.whole(1, 4), a = r - g - d.whole(1, 2); return [1, d.one([0, 2]), 2, d.one([4, 6]), a, a, g, 2, 2, r - g, r - g, g, 2]; },
    spikes(d, r) { const g = d.whole(1, 4), a = d.whole(1, 3), b = r - g - a; return [d.one([0, 1]), d.one([0, 0, 2]), 2, d.one([4, 6, 8]), a, a, g, 2, d.one([2, 2, 4]), b, b, g + a, 2]; },
    gem(d, r) { const l = d.whole(1, 2), q = Math.min(r, 7) - l; return [1, d.one([2, 4]), 2, d.one([4, 6]), q + 1, q + 1, 0, 2, d.one([8, 10]), l, l, q, 2]; },
    bloom(d, r) { const g = d.whole(1, 3), l = Math.max(1, r - g - 2); return [d.one([0, 0, 1]), d.one([0, 2]), 2, 4, r - g, r - g, g, 2, 6, l, l, g + 1, 2]; },
  }, FIGURES = Object.keys(FIGURE);
  /** One of them that fits the rules, or null. */
  function built(o, d, paint) {
    const lo = Math.max(3, Math.ceil(o.size[0] / 2)), hi = Math.min(12, Math.floor(o.size[1] / 2)), big = lo > hi || (o.size[1] >= 28 && d.chance(.3)), from = big ? Math.max(3, Math.ceil(lo / 2)) : lo, to = big ? Math.floor(o.size[1] / 4) : hi; if (from > to) return null;
    for (let i = 0; i < 12; i++) {
      const name = d.one(FIGURES); if (o.outline === 0 && (name === 'lamp' || name === 'gem')) continue; const black = o.outline === 2 || (o.outline === 1 && d.chance(.5)), r = d.whole(from, to) - (black ? 1 : 0); if (r < 3) continue; let p = FIGURE[name](d, r);
      p[0] = black || name === 'lamp' || name === 'gem' ? 1 : 0; if (!o.dot) p[1] = 0; else if (o.dot === 2 && !p[1]) p[1] = 2; if (p.some(v => v < 0) || p[4] < 1 || p[9] < 1 || p[4] > 20 || p[9] > 10 || p[3] > 10) continue; if (big) { p = L.twice(p); if (!p) continue; }
      const s = figure(p, o, d, paint); if (!s) continue; tone(s, o, d, .4); if (s.h) Object.assign(s, R.edge(o, d.rnd, s)); hollow(s, o, d, .3); if (L.steady(s) && straight(s) && calm(look(s)).busy <= 7) return s;
    } return null;
  }
  const learnt = [];                                               // bright heads that turned out to react well: they come again in other colors
  const make = {
    cross(o, d, paint, before) { const r = R.roll({...o, ads: 0, sniper: 0}, before, d.rnd); if (!r || !r.exact || !sets(r.state.P).length) return null; if (paint && !o.keep.includes('color')) colored(r.state.P, paint); return before && o.keep.some(k => k !== 'color') ? r.state.P : hollow(r.state.P, o, d); },
    dot(o, d, paint) { const r = R.roll({...o, inner: 0, outer: 0, dot: 2, move: 0, fire: 0, ads: 0, sniper: 0, keep: []}, null, d.rnd); if (!r || !r.exact) return null; if (paint) colored(r.state.P, paint); return r.state.P; },
    box(o, d, paint) {
      const s = start(o, d, paint), n = !o.inner || (o.outer && d.chance(.5)) ? '1' : '0', t = d.even(4, 10), l = thick(o, d, 4), off = d.one([t / 2, t / 2, t / 2 - l, t / 2 + d.whole(1, 6), d.whole(t / 2, 16)]); if (off < 1) return null;
      lines(s, n, t, l, off, l); if (n === '1' && yes(o, 'inner', d, .5)) { const w = evenThick(o, d), len = Math.min(d.whole(1, 4), off - 2); if (len > 0 && w <= 4) lines(s, '0', w, len, d.whole(0, off - 1 - len)); }
      if (yes(o, 'uneven', d, .2)) { s[n + 'g'] = 1; s[n + 'v'] = d.chance(.5) ? 0 : l + d.whole(1, 3); }
      if (yes(o, 'dot', d, .4)) { s.d = 1; s.z = d.even(2, Math.max(2, Math.min(4, 2 * C.gap(s, sets(s)[0]) - 2))); } tone(s, o, d); outline(s, o, d, .4); return fit(spreads(s, o, d), o, d);
    },
    star(o, d, paint) {
      const s = start(o, d, paint), a = evenThick(o, d), b = d.even(2, Math.max(2, a - 2)), g = gap(o, d), l1 = d.whole(1, Math.max(2, a)), l2 = d.whole(2, 7), out = d.chance(.75); if (a < 4 && !o.dot) return null; const v = yes(o, 'uneven', d, .35) ? l2 + d.whole(2, 4) : l2;
      if (a < 4) { lines(s, '0', a, l2, 0, v); s.d = 1; s.z = d.even(4, 6); if (o.outer === 2) return null; } else { lines(s, '0', out ? a : b, out ? l1 : l2, g); lines(s, '1', out ? b : a, out ? l2 : l1, g + (out ? l1 : l2), out ? Math.min(10, v) : l1); if (yes(o, 'dot', d, .3)) { s.d = 1; s.z = Math.min(6, g < 2 ? a + 2 : 2 * Math.max(1, g - 1)); s.z -= s.z % 2; } }
      tone(s, o, d); outline(s, o, d, .4); const v0 = wide(s), [lo, hi] = o.size; if (v0 < lo || v0 > hi) { const n = drawn(s, '1') ? '1' : '0', more = Math.round((d.even(lo, hi) - v0) / 2); s[n + 'l'] += more; if (s[n + 'g']) s[n + 'v'] += more; if (s[n + 'l'] < 1 || long(s, n) > (n === '0' ? 20 : 10)) return null; } return spreads(s, o, d, true);
    },
    /** Sharp lines with faint ones around them, behind them or at their ends. Seven ways to build it; rules decide which part may be the faint one. */
    glow(o, d, paint) {
      if (!o.inner || !o.outer || o.outline === 2) return null; const s = start(o, d, paint), most = Math.min(o.size[1], o.size[1] > 40 ? 40 + d.even(0, 20) : 40), half = d.even(Math.min(most, Math.max(o.size[0], 8)), most) / 2, w = Math.min(d.chance(.6) && o.thick.includes('thin') ? 2 : evenThick(o, d), 2 * Math.ceil(half / 2)), g = d.chance(.6) && o.gap.includes('closed') ? d.whole(0, 1) : gap(o, d), way = d.whole(0, 6), wider = by => Math.min(10, w + d.even(2, by));
      if (g > Math.max(half * .5, half - 3) && !(o.gap.length === 1 && g <= half - 2) || g > half - 1 || w > 10) return null; const bright = {}; let long_;
      const line = (n, t, off, to) => { const len = to - off; if (len < 1 || len > (n === '0' ? 20 : 10) || off < 0 || off > (n === '0' ? 20 : 40)) return false; lines(s, n, t, len, off); return true; }, part = low => Math.max(g + 1, g + Math.round((half - g) * (low + d.rnd() * (1 - low))));
      if (way === 0) { if (!line('0', w, g, half) || !line('1', wider(6), g + d.whole(0, 2), part(.45))) return null; bright.inner = 1; long_ = ['0', '1']; }                                       // a faint band along each sharp line
      else if (way === 1) { if (!line('1', w, g, half) || !line('0', wider(8), Math.max(0, g + (g ? d.whole(-1, 1) : 0)), part(.4))) return null; bright.outer = 1; long_ = ['1', '0']; }               // the same with the sets swapped
      else if (way === 2) { const to = part(.3); if (to >= half || !line('0', w, g, to) || !line('1', Math.max(2, w - d.one([0, 0, 2])), Math.max(0, to - d.one([0, 0, 1])), half)) return null; bright.inner = 1; long_ = ['1', '0']; }        // the ends fade out
      else if (way === 3 || way === 4) {                                                                                                                                     // short wide lines on long thin ones: the middle adds up to something bright
        if (g > 1 || o.gap.length === 1 && !o.gap.includes('closed')) return null; const a = d.chance(.5), fat = Math.min(10, d.even(Math.max(4, w + 2), Math.max(6, Math.min(10, half)))), near = Math.max(1, Math.round(half * (.25 + d.rnd() * .4)));
        if (!(a ? line('0', fat, g, near) && line('1', w, g, half) : line('0', w, g, half) && line('1', fat, g, near))) return null; long_ = a ? ['1'] : ['0']; if (o.dot && (way === 4 || o.dot === 2 || d.chance(.35))) { s.d = 1; s.z = way === 4 ? d.even(2, 4) : d.even(2, 6); if (way === 4 || d.chance(.5)) bright.dot = 1; } if (way === 3 && d.chance(.35)) bright[a ? 'outer' : 'inner'] = 1; }
      else if (way === 5) { const t = d.even(4, 10), l = d.whole(1, 3); if (!line('0', w, g, half) || !line('1', t, Math.max(g, half - l - d.whole(0, Math.max(0, Math.round(half * .5)))), half)) return null; s['1l'] = Math.min(s['1l'], l); bright.inner = 1; long_ = ['0']; }        // a faint frame that the lines run through
      else { if (!o.dot || !line('0', w, g, half) || !line('1', wider(4), Math.max(g, half - d.whole(2, 4)), half)) return null; s.d = 1; s.z = Math.min(6, Math.max(2, 2 * g + 2)); bright.inner = 1; long_ = ['0']; }                                 // a faint dot between the lines
      if (o.dot && !s.d && yes(o, 'dot', d, .3)) { s.d = 1; s.z = d.even(2, Math.max(2, Math.min(6, 2 * g + 2))); if (d.chance(.5)) bright.dot = 1; }
      if (yes(o, 'uneven', d, .35)) { const by = d.whole(1, Math.max(1, Math.round(half * .5))), up = d.chance(.7); for (const n of long_) { const l = s[n + 'l'], short = Math.max(1, l - by); if (short === l) continue; s[n + 'g'] = 1; s[n + 'v'] = up ? l : short; s[n + 'l'] = up ? short : l; } }
      for (const [k, a] of FADE) if (k === 'dot' ? s.d : 1) { const rule = o[R.SEE[k]]; s[a] = rule === 2 || (rule === 1 && !bright[k]) ? R.level(o.faint.length > 1 && d.chance(.7) ? {...o, faint: o.faint.filter(f => f !== 'slight')} : o, d.rnd) : 1; }
      return spreads(s, o, d, true);
    },
    tee(o, d, paint) {
      if (!o.inner || !o.outer) return null; const s = start(o, d, paint), t = Math.min(4, evenThick(o, d)), g = gap(o, d), l = d.whole(1, 7), cap = d.whole(1, 2), w = d.even(t + 2, 10);
      if (d.chance(.7)) { lines(s, '0', t, l, g); lines(s, '1', w, cap, g + l); } else { lines(s, '1', w, cap, g); lines(s, '0', t, l, g + cap); }
      if (yes(o, 'uneven', d, .2)) { const m = d.chance(.5) ? 'l' : 'v'; for (const n of ['0', '1']) { s[n + 'g'] = 1; s[n + 'v'] = s[n + 'l']; s[n + m] = 0; } }
      if (yes(o, 'dot', d, .35)) { s.d = 1; s.z = 2; } tone(s, o, d); outline(s, o, d, .35); return fit(spreads(s, o, d, true), o, d);
    },
    shape(o, d, paint) {
      if (!o.inner || !o.outer) return null; if (d.chance(.85)) { const s = built(o, d, paint); if (s) return s; } const big = o.size[0] > 20 || (o.size[1] > 24 && d.chance(.2));                // big ones: small ones drawn at twice the size
      if (o.outline && !big && d.chance(.16)) for (let i = 0; i < 6; i++) { const p = d.one(INLAY).slice(); if ((o.dot === 0 && p[1]) || (o.dot === 2 && !p[1])) continue; for (let k = d.whole(1, 4); k--;) { const j = d.one([3, 4, 5, 6, 8, 9, 10, 11]), step = j === 3 || j === 8 ? 2 : d.whole(1, 2); if (p[j] || j === 6 || j === 11) p[j] = C.clamp(p[j] + (d.chance(.5) ? step : -step), j === 6 || j === 11 ? 0 : 1, [0, 0, 0, 10, 8, 8, 8, 0, 10, 8, 8, 10][j]); }
        for (const k of [2, 7, 12]) p[k] = 2; const s = figure(p, o, d, paint); if (!s) continue; tone(s, o, d, .4); if (o.seeOutline === 2 || o.hollow === 2) break; const c = calm(look(s)); if (c && c.dark < .84 && c.busy <= 6 && c.shades <= 6 && L.figure(L.spread(p)).loose === 1 && L.steady(s) && straight(s)) return s; }
      for (let i = 0; i < 14; i++) {
        const a = d.one(big ? HALF.INNER : INNER), b = d.one(big ? HALF.OUTER : OUTER); let p = [...a.p.slice(0, 8), ...b.p.slice(8)], from = d.chance(.5) ? a.p : b.p; p[0] = o.outline === 0 ? 0 : o.outline === 2 ? 1 : Math.min(from[0], 2); p[1] = o.dot ? from[1] : 0; p[2] = from[2] || 2; if (o.dot === 2 && !p[1]) p[1] = d.one([2, 4]);
        if (d.chance(.6)) p[11] = C.clamp(p[11] + d.whole(-2, 2), 0, 40); if (d.chance(.3)) p[4 + (p[4] ? 0 : 1)] = Math.max(1, p[4 + (p[4] ? 0 : 1)] + d.whole(-1, 2)); for (const k of [2, 7, 12]) p[k] = 2;
        if (big) { p = L.twice(p); if (!p) continue; } if (KNOWN.has(String(p)) || !clean(p)) continue; const s = figure(p, o, d, paint); if (!s) continue; const t = tone({...s}, o, d, .5); const v = look(t), c = calm(v); if (lump(v, big ? 2 : 1) > (big ? 12 : 6) || round(v) < .74) continue; if (c.shades <= 6 && c.busy <= (s.h ? 6 : 3.6) && (!s.h || (L.steady(t) && straight(t)))) return t; if ([o.seeDot, o.seeInner, o.seeOuter, s.h ? o.seeOutline : 0].every(v => v < 2) && o.hollow < 2) return s;
      } return null;
    },
    /** Three kinds: solid heads with empty eyes, faint heads with bright eyes, and dark masks with glowing eyes. A few numbers are changed every time. */
    face(o, d, paint) {
      if (!o.inner || !o.outer) return null; const see = o.seeInner || o.seeOuter || (o.dot && o.seeDot), all_ = [...(o.outline < 2 && o.dot ? [HEADS, HEADS] : []), ...(o.outline < 2 && see ? [LIT] : []), ...(o.outline && o.seeOutline < 2 ? [DARK, DARK] : [])]; if (!all_.length || o.hollow === 2) return null; const bright = all_.filter(k => k !== DARK), kinds = (o.move === 2 || o.fire === 2) && bright.length && bright.length < all_.length && d.chance(.6) ? bright : all_;      // bright heads that react are rarer
      const fits = p => o.odd || !(p[1] % 2 || p[3] % 2 || p[8] % 2) || p[0], part = [['seeDot', 2], ['seeInner', 7], ['seeOuter', 12]], must = o.move === 2 || o.fire === 2, calm_ = {...o, move: 0, fire: 0};
      if (kinds === bright && learnt.length > 8 && d.chance(.5)) { const s = figure(d.one(learnt), o, d, paint), t = s && tone({...s}, o, d, .3); if (t && sound(t)) return t; }
      for (let i = 0; i < 40; i++) {
        const from = d.one(kinds), base = d.one(from); if (!fits(base) || (o.dot === 0 && base[1]) || (o.dot === 2 && !base[1])) continue; const p = base.slice(), old = from === HEADS; if (must && !reacts(base.map((v, j) => part.some(x => x[1] === j) ? 2 : v))) continue;      // one that can't react hardly ever learns it
        for (let k = d.whole(0, old ? 4 : 3); k--;) { const j = d.one(old ? [1, 3, 4, 5, 6, 8, 9, 10, 11] : [1, 3, 4, 5, 6, 6, 8, 9, 10, 11, 11]), step = [1, 3, 8].includes(j) && !o.odd ? 2 : d.whole(1, 2); if (!p[j] && j !== 6 && j !== 11) continue; p[j] = C.clamp(p[j] + (d.chance(.5) ? step : -step), [1, 3, 8].includes(j) ? 1 : 0, [0, 6, 0, 10, 12, 12, 6, 0, 10, 10, 10, 9][j]); }
        if (!(p[4] || p[5]) || !(p[9] || p[10]) || !p[3] || !p[8]) continue; if (old && (!L.eyes(p) || !head(p) || !sound(figure([...p.slice(0, 2), 2, ...p.slice(3)], calm_, d, paint)))) continue;
        const faint = part.map(([k, j]) => o[k] === 2 || (o[k] === 1 && p[j] !== 2)); for (const [, j] of part) p[j] = 2; const s = figure(p, o, d, paint); if (!s) continue;
        if (old) { const t = tone({...s}, o, d, .3); if (sound(t)) { if (kinds === bright && learnt.length < 500 && !learnt.some(x => String(x) === String(p))) learnt.push(p); return t; } if ((s.d && o.seeDot === 2) || o.seeInner === 2 || o.seeOuter === 2) continue; } else for (const [n, [k, a]] of FADE.entries()) if (k !== 'dot' || s.d) s[a] = faint[n] ? R.level(o, d.rnd) : 1; if (sound(s)) return s;
      } return null;
    },
  };

  // ---- Ideas of its own ----
  /* dreams.js is the idea book: thousands of designs that were bred among everything the game can draw (test-tools/evolve.js) and judged by MERIT above: faces, figures, and for the style
     Opacity rings, panes and cut gems. 16 signs each: the 13 numbers of a design (see icons.js), what it does when you move and when you shoot, and a number,
     added up: 1 close to a plain plus, 2 only good at twice the size, 4 bred together with what it does (those come more often when it has to react),
     8 the top line goes away while shooting (the game's "Fade Crosshair With Firing Error"), 16 one of the "impossible" ones (test-tools/hunt.js). The randomizer takes one or breeds a child of it on the spot (bred), and judges the result again before it shows it. */
  const SIGN = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', WAYS = ['i', 'o', 'b'].flatMap(s => [1, 2, 3].map(n => [s, n])), BOOK = {}, opened = new Map();
  for (const k of ['face', 'shape', 'glow']) { let l = null; Object.defineProperty(BOOK, k, {get: () => l || (l = (t => Array.from({length: t.length >> 4}, (_, i) => { const e = t.substr(i * 16, 16), way = c => c === '-' ? null : WAYS[+c], n = parseInt(e[15], 36); return {p: [...e].slice(0, 13).map(c => SIGN.indexOf(c)), r: e[13] === '-' && e[14] === '-' ? null : {move: way(e[13]), fire: way(e[14]), fade: (n & 8) > 0}, wild: (n & 16) > 0, plus: (n & 1) > 0, big: (n & 2) > 0, posed: (n & 4) > 0}; }))((window.DREAMS || {})[k] || ''))}); }      // read when it is needed
  const PARTS_ = [[1, 2, 'dot', 'seeDot'], [3, 7, 'inner', 'seeInner'], [8, 12, 'outer', 'seeOuter']], span = p => 2 * (Math.max(p[6] + Math.max(p[4], p[5]), p[11] + Math.max(p[9], p[10]), p[1] / 2, p[3] / 2, p[8] / 2) + p[0]);
  /** The ideas of a style that the rules allow: [[idea, twice as big], ...]. */
  const vast = o => o.size[0] >= 24;      // so big that every figure is a bit like a plus: lines are at most 10 pixels thick, the corners stay empty
  /** Can a design of the book, k times as big, keep the rules about lines (Line thickness, Gap in the middle, Uneven lines)? The same rules as in follows, before anything is built. */
  function lines_(p, k, o) {
    const l = [[3, 4, 5, 6], [8, 9, 10, 11]].filter(([t, a, b]) => p[t] && (p[a] || p[b])).map(q => q.map(i => p[i] * k)); if (!l.length) return true;
    if (!l.some(([t, a, b]) => [t, Math.min(t, a || 99, b || 99)].some(v => o.thick.includes(group(R.THICK, v, 'thick')))) || !o.gap.includes(group(R.GAP, l[0][3], 'wide'))) return false;
    const uneven = l.some(([, a, b]) => a !== b); return !((!o.uneven && uneven) || (o.uneven === 2 && !uneven));
  }
  function pages(kind, o) {
    const must = o.move === 2 || o.fire === 2, key = kind + [o.dot, o.inner, o.outer, o.outline, o.seeDot, o.seeInner, o.seeOuter, o.seeOutline, o.hollow, o.rim, must, o.move, o.fire, o.fade, o.odd, o.neat, o.size, kind === 'glow' && [o.uneven, 't', o.thick, 'g', o.gap]]; if (opened.has(key)) return opened.get(key); if (opened.size > 40) opened.clear();
    const l = []; if (o.rim < 2 && o.hollow < 2) for (const x of BOOK[kind]) {
      const p = x.p; if ((!o.odd && p[3] % 2) || (x.wild && !o.fire) || (o.fire && (o.fade === 0 ? x.r && x.r.fade : o.fade === 2 && !(x.r && x.r.fade && x.r.fire))) || (must && !x.r) || (o.move === 2 && !x.r.move) || (o.fire === 2 && !x.r.fire) || (o.neat && x.plus && !vast(o)) || o.outline === (p[0] ? 0 : 2) || (p[0] && o.seeOutline === 2)) continue;
      if (PARTS_.some(([on, a, k, see]) => p[on] ? !o[k] || (p[a] === 0 ? !o.hollow || o[see] !== 1 : p[a] === 2 ? o[see] === 2 && kind !== 'shape' : !o[see]) : o[k] === 2)) continue;
      const v = span(p), fit = k => kind !== 'glow' || lines_(p, k, o); if (!x.big && v >= o.size[0] && v <= o.size[1] && fit(1)) { l.push([x, 1]); if (must && x.posed) l.push([x, 1], [x, 1]); if (must && x.wild) for (let i = 0; i < 5; i++) l.push([x, 1]); } if (2 * v >= o.size[0] && 2 * v <= o.size[1] && (v < o.size[0] || v > 13) && L.twice(p) && fit(2)) l.push([x, 2]);
    } opened.set(key, l); return l;
  }
  /** How much it is just a plus: how big the empty corners are, 0 to 1. */
  const plus = l => { const N = SIDE; let a = N, b = -1, c = N, d = -1; for (let i = 0; i < N * N; i++) if (l.g[i]) { const x = i % N, y = i / N | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } const m = Math.min(b - a, d - c) + 1; let n = 0; for (; n < m / 2 - 1; n++) { let free = true; for (let i = 0; i <= n && free; i++) free = !l.g[(c + n) * N + a + i] && !l.g[(c + i) * N + a + n]; if (!free) break; } return m > 0 ? 2 * n / m : 0; };
  /** A plus or a star, also one with something at its ends or one that lies bright in a faint box: thin arms in both directions. With Expressions on these never come as a figure (my order, 2026-12-27: "it adds normal star shaped crosshair to the pool"). */
  const starry = (l, face) => { const N = SIDE, far = face ? .7 : .8;      // face: only its outline counts, what is inside are its eyes
    let all = l.g.length, sum = new Float32Array(all), top = 0, ink = 0; for (let i = 0; i < all; i++) { sum[i] = l.t[i] + l.k[i]; top = Math.max(top, sum[i]); ink = Math.max(ink, l.t[i]); }
    const arms = on => { let a = N, b = -1, c = N, d = -1; for (let i = 0; i < all; i++) if (on(i)) { const x = i % N, y = i / N | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } const w = b - a + 1, h = d - c + 1; if (w < 6 || h < 6) return false;
      // how high it is at a third to four fifths of the way out: all of it, and only what hangs together with the middle line (a bar with something across its ends)
      const thin = (n, m, at) => { let all_ = 1, arm = 1; for (let i = 0; i < n; i++) { const off = Math.abs(2 * i + 1 - n) / n; if (off < .3 || off > far) continue; let lo = m, hi = -1; for (let j = 0; j < m; j++) if (on(at(i, j))) { lo = Math.min(lo, j); hi = j; } if (hi < 0) continue; all_ = Math.min(all_, (hi - lo + 1) / m); const mid = m >> 1; if (!on(at(i, mid))) continue; let p = mid, q = mid; while (p > 0 && on(at(i, p - 1))) p--; while (q < m - 1 && on(at(i, q + 1))) q++; arm = Math.min(arm, (q - p + 1) / m); } return [all_, arm]; };
      const u = thin(w, h, (i, j) => (c + j) * N + a + i), v = thin(h, w, (i, j) => (c + i) * N + a + j); return (u[1] <= .4 && v[1] <= .4) || (face ? u[0] <= .7 && v[0] <= .7 && u[0] + v[0] <= 1.15 : u[0] <= .5 && v[0] <= .5); };
    return arms(i => l.g[i]) || (!face && [.45, .6, .75].some(k => arms(i => sum[i] >= top * k) || (ink > 0 && arms(i => l.t[i] >= ink * k)))); };
  /** One figure that stays one: no loose thin lines, and it doesn't fly apart when you move or shoot. */
  const compact = (s, l) => { const c = calm(l); if (!c || c.n < c.w * c.h * .36) return false; return [['m', 1, 0], ['f', 0, 1]].every(([k, m, f]) => { if (!s['0' + k] && !s['1' + k]) return true; const q = calm(look(s, m, f)); return !!q && Math.max(q.w, q.h) <= Math.max(c.w, c.h) * 1.3 + 2 && q.n >= q.w * q.h * .28; }); };
  // ---- The judge ----
  /** Looks closely at a small picture (t and k: color and black of every pixel, N in a row): its patches, how busy it is, how clear its middle is. null: not one clean, even figure. */
  const desk = new Map();
  function study(t, k, N, most = 5) {
    const H = N / 2, M = N * N; if (!desk.has(N)) desk.set(N, {v: new Uint8Array(M), lab: new Int16Array(M), todo: new Int32Array(M), sq: new Uint8Array(M)}); const {v, lab, todo, sq} = desk.get(N);
    let a = N, b = -1, c = N, d = -1, n = 0, black = 0; for (let i = 0; i < M; i++) { v[i] = k[i] > .5 ? 99 : t[i] < .02 ? 0 : Math.round(t[i] * 10 + .001); if (v[i]) { const x = i % N, y = (i - x) / N; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; n++; if (v[i] === 99) black++; } } const W = b - a + 1, Y = d - c + 1; if (W < 6 || Y < 6 || a < 1 || c < 1 || (a + b !== N - 1 && a + b !== N - 2) || d > N - 2 || n - black < 12) return null; const X = a + b, z = N - 1 - X;      // z: 1 when it lies around a pixel (odd thickness), 0 when it lies around the line between two
    for (let y = c; y <= d; y++) for (let x = a; x < X / 2; x++) if (v[y * N + x] !== v[y * N + X - x]) return null;
    lab.fill(0); const l = []; for (let y0 = c; y0 <= d; y0++) for (let x0 = a; x0 <= b; x0++) { const s = y0 * N + x0; if (lab[s]) continue; const w = v[s], id = l.length + 1; let m = 0, xa = N, xb = -1, ya = N, yb = -1, top = 0, edge = false; todo[top++] = s; lab[s] = id; while (top) { const i = todo[--top], x = i % N, y = (i - x) / N; m++; if (x < xa) xa = x; if (x > xb) xb = x; if (y < ya) ya = y; if (y > yb) yb = y; for (const j of [i - 1, i + 1, i - N, i + N]) { const u = j % N; if (u < a || u > b || j < c * N || j >= (d + 1) * N) { edge = true; continue; } if (v[j] === w && !lab[j]) { lab[j] = id; todo[top++] = j; } } } l.push({tone: w, n: m, xa, xb, ya, yb, edge}); }
    if (l.some(q => q.tone && q.tone !== 99 && q.n < 2 && !(z && q.xa + q.xb === X))) return null; let parts = 0; sq.fill(0); for (let y0 = c; y0 <= d; y0++) for (let x0 = a; x0 <= b; x0++) { const s = y0 * N + x0; if (!v[s] || sq[s]) continue; parts++; let top = 0, m = 0; todo[top++] = s; sq[s] = 1; while (top) { const i = todo[--top]; m++; for (const j of [i - 1, i + 1, i - N, i + N]) if (v[j] && !sq[j]) { sq[j] = 1; todo[top++] = j; } } if (m < 3) return null; }
    const heart = z ? H * N - N + H - 1 : H * N + H; if (parts > most || (parts === 2 && !(v[heart] || v[heart - N] || v[heart - 1]))) return null;                                     // two loose halves are no figure
    let borders = 0, mud = 0, corners = 0, turned = 0, either = 0; for (let y = c - 1; y <= d; y++) for (let x = a - 1; x <= b; x++) { const i = y * N + x; for (const j of [i + 1, i + N]) if (v[i] !== v[j]) { borders++; if (v[i] && v[j] && v[i] !== 99 && v[j] !== 99 && Math.abs(v[i] - v[j]) < 1.5) mud++; } const q = (v[i] > 0) + (v[i + 1] > 0) + (v[i + N] > 0) + (v[i + N + 1] > 0); if (q === 1 || q === 3) corners++; } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = v[y * N + x], q = v[x * N + y]; if (p || q) { either++; if (p === q) turned++; } }
    const square = ok => { sq.fill(0); let top = 0; for (let i = N + 1; i < M; i++) if (i % N && ok(v[i])) { sq[i] = 1 + Math.min(sq[i - 1], sq[i - N], sq[i - N - 1]); if (sq[i] > top) top = sq[i]; } return top; };
    let ring = 0, rn = 0; for (let y = -4; y < 4 + z; y++) for (let x = -4; x < 4 + z; x++) { const r = Math.max(Math.abs(x + .5 - z / 2), Math.abs(y + .5 - z / 2)); if (r > 2 && r < 4) { const q = v[(y + H - z) * N + x + H - z]; ring += q === 99 ? -3 : q; rn++; } } const f = kin(t, k, N); f.tones = new Set(l.map(q => q.tone).filter(x => x && x !== 99)).size;
    return {f, v, N, X, z, W, Y, c, d, n, black, inner: l.filter(q => !q.edge), parts, holes: l.filter(q => !q.edge && !q.tone).length, fill: n / (W * Y), busy: borders / (W + Y), mud: mud / Math.max(1, borders), corners, turn: turned / either, aim: Math.abs((v[heart] === 99 ? -3 : v[heart]) - ring / rn), square};
  }
  const out_ = (x, a, b) => x < a ? a - x : x > b ? x - b : 0, CUT = {square: .12, round: .2, plus: 0, thin: -.45}, WHERE = {ring: .3, corners: .38, sides: .22, blocks: .26, ticks: .12, bar: .02, cross: -.05, core: -.22, none: -1};
  /** How good a figure is as one of its style, about 0.5 to 2.3, or 0 when it isn't one. j: from study, black: how thick its outline is. test-tools/evolve.js breeds the idea book with it. */
  const MERIT = {
    /** Opacity: a clear bright figure, real steps of light around it, a middle to aim with, no blobs. */
    glow(j) { const {f} = j, share = f.m / j.n; if (f.tones < 2 || f.tones > 6 || j.fill < .3 || f.m < 6 || share > .72 || j.mud > .3) return 0; const big = j.square(v => v >= 9 && v < 99), dim = j.square(v => v && v < 9); if (big > 6) return 0;
      return 1 + WHERE[f.where] + CUT[f.cut] * (f.where === 'ring' || f.where === 'corners' ? .4 : 1) + (f.tones >= 3 ? .22 : 0) + (f.tones >= 4 ? .1 : 0) - out_(share, .14, .5) * 1.2 - out_(j.busy, 2.3, 4.4) * .28 - j.mud * 1.2 - Math.max(0, dim - 4) * .13 - Math.max(0, big - 4) * .2 + (j.aim >= 2.5 ? .3 : j.aim >= 1.5 ? .1 : -.25) + Math.min(.25, j.corners / 80) - Math.max(0, j.parts - 1) * .06 - (Math.max(j.W, j.Y) < 10 ? .2 : 0) - (big ? 0 : .45) + (j.turn > .97 ? .14 : 0); },
    /** Shapes: a figure of its own with something inside, not a plus, not a lump, not mostly black. */
    shape(j, black) { const {f} = j; if (j.black > j.n * .56 || f.cut === 'thin' || j.fill < .34 || Math.max(j.W / j.Y, j.Y / j.W) > 1.9 || j.corners < 8 || j.corners > 36) return 0; const lump_ = j.square(v => v && v !== 99), rooms = j.inner.length; if (lump_ > 6 || (!rooms && j.corners < 16)) return 0;
      return 1 + CUT[f.cut] + (j.holes ? .22 : 0) + (rooms > 1 ? .15 : 0) - out_(j.busy, 2.1, 4.2) * .3 - Math.max(0, lump_ - 4) * .15 - Math.max(0, j.black / j.n - .42) * 2 + (j.aim >= 2.5 ? .3 : -.2) + Math.max(0, Math.min(j.corners, 28) - 8) / 60 - Math.max(0, rooms - 9) * .06 - Math.max(0, j.parts - 1) * .12 - (j.turn < .55 ? .15 : 0) - (black > 1 ? .12 : 0); },
    /** Faces: a compact head, two clear eyes in its upper half, best with a mouth. */
    face(j, black) { const {f, v, N, X} = j, H = N / 2 - j.z; if (j.parts > 1 || j.fill < .64 || j.W > j.Y * 1.45 || j.Y > j.W * 1.4 || f.cut === 'thin' || j.black > j.n * .72 || j.corners > 28) return 0; const e = j.inner.find(q => q.xb < H && q.n >= 2 && q.n <= Math.max(6, j.n * .07) && q.xb - q.xa < 5 && q.yb - q.ya < 5 && j.inner.some(r => r.tone === q.tone && r.n === q.n && r.ya === q.ya && r.xa === X - q.xb)); if (!e) return 0;
      const w = e.xb - e.xa + 1, h = e.yb - e.ya + 1, gap_ = X - 2 * e.xb, high = ((e.ya + e.yb + 1) / 2 - j.c) / j.Y, see = x => x === 99 ? -3 : x, clear = Math.min(...[e.ya * N + e.xb + 1, e.ya * N + e.xa - 1, (e.ya - 1) * N + e.xa, (e.yb + 1) * N + e.xa].map(i => Math.abs(see(v[i]) - see(e.tone)))); if (gap_ > j.W * .55 || gap_ < 2 || high > .58 || e.n !== w * h || clear < 3.5 || (!black && f.cut === 'plus' && j.turn > .8)) return 0; let mid = 0; for (let y = j.c; y <= j.d; y++) if (v[y * N + H]) mid++; if (mid < j.Y * .66) return 0;
      const mouth = j.inner.some(q => q.xa + q.xb === X && q.ya > e.yb), more = j.inner.length - 2 - (mouth ? 1 : 0); return 1 + (mouth ? .28 : 0) + (f.cut === 'round' ? .3 : f.cut === 'square' ? .22 : black ? -.05 : -.35) + Math.min(.25, (clear - 3.5) * .05) - Math.max(0, more) * .13 - out_(j.busy, 1.6, 3.6) * .25 + Math.min(.25, e.n / 24) - Math.max(0, Math.max(w, h) - 4) * .2 + (high < .5 ? .12 : 0) - (black > 2 ? .1 : 0) - j.mud; },
  };
  const merit = (kind, l, black) => { const j = study(l.t, l.k, SIDE, kind === 'face' ? 1 : 5); return j ? Math.max(0, MERIT[kind](j, black)) : 0; };
  /** The same for the 13 numbers of a design. */
  const known_ = new Map(), worthy = (kind, p) => { const key = kind + p; if (!known_.has(key)) { if (known_.size > 4000) known_.clear(); known_.set(key, merit(kind, look(L.build(p, 'FFFFFF')), p[0])); } return known_.get(key); };
  /** And for what it does: how good it looks while moving and while shooting, the weaker of the two. 0 when one of them isn't a good one of its style any more. */
  const posed = (kind, s) => { let low = 9; for (const [k, m, f] of [['m', 1, 0], ['f', 0, 1]]) if (sets(s).some(n => s[n + k])) low = Math.min(low, merit(kind, look(s, m, f), s.h ? s.t : 0)); return low === 9 ? null : low; };
  const alive = (kind, p, r) => { const key = kind + p + r.move + r.fire + r.fade; if (!known_.has(key)) known_.set(key, posed(kind, L.build(p, 'FFFFFF', r)) || 0); return known_.get(key); };

  /** A child of the ideas in l: one with a few numbers changed, or two of them crossed. Of several tries the best one, and only when it is about as good as its parents. Else one straight from the book. */
  function bred(kind, l, d, moves) {
    const [x, k] = d.one(l), was = worthy(kind, x.p); let best = null, top = Math.max(was - .15, .95); if (x.wild || d.chance(.35)) return [x.p, x.r, k, false, x.wild];
    for (let i = 0; i < 4; i++) {
      const p = x.p.slice(); if (d.chance(.3)) { const y = d.one(l)[0].p; if (y[0] !== p[0] || y[3] % 2 !== p[3] % 2) continue; if (d.chance(.6)) for (let j = 8; j < 13; j++) p[j] = y[j]; else for (let j = 3; j < 8; j++) p[j] = y[j]; }
      else for (let n = d.whole(1, 3); n--;) { const j = d.one([1, 3, 4, 5, 6, 8, 9, 10, 11]), step = j === 1 || j === 3 || j === 8 ? 2 : 1; if (p[j] || j === 6 || j === 11) { const odd = step === 2 && p[j] % 2; p[j] = C.clamp(p[j] + (d.chance(.5) ? step : -step), j === 6 || j === 11 ? 0 : step - odd, [0, 6, 0, 10, 12, 12, 11, 0, 10, 10, 10, 11][j] - odd); } }
      if (span(p) > 26 || String(p) === String(x.p)) continue; const v = worthy(kind, p); if (v > top && (!moves || !x.r || alive(kind, p, x.r) >= .85)) { top = v; best = p; }
    } return [best || x.p, x.r, k, !!best];
  }
  const WILD = new WeakSet();      // crosshairs that are "impossible" ones: the hunt judged them already, more strictly than the rules here (eyes that close are allowed)
  let wild_ = null;
  /** What it is built of, without color and how solid it is. */
  const bones = s => [s.h ? s.t : 0, s.d ? s.z : 0, ...['0', '1'].map(n => drawn(s, n) || (s[n + 'b'] && s.h) ? [s[n + 't'], s[n + 'l'], s[n + 'g'] ? s[n + 'v'] : s[n + 'l'], C.gap(s, n)] : 0)].join();
  const watches = s => [[0, 0], [1, 0], [0, 1]].every(([m, f]) => gaze(look(s, m, f)).pairs > 0);      // you see its eyes standing, moving and shooting
  /** Is this one of the "impossible" ones of the book, standing still? */
  const impossible = s => { if (!wild_) { wild_ = new Set(); for (const k of ['face', 'shape', 'glow']) for (const x of BOOK[k]) if (x.wild) for (const p of [x.p, L.twice(x.p)]) if (p) wild_.add(bones(L.build(p, 'FFFFFF'))); } return wild_.has(bones(s)); };
  function dreamt(kind, o, d, paint, only = null) {      // only: exactly this one of the book
    const l = pages(kind, o); if (!l.length) return null;
    for (let i = 0; i < 7; i++) {
      const [p0, r, k, new_, wild] = only ? [only[0].p, only[0].r, only[1], false, only[0].wild] : bred(kind, l, d, o.move || o.fire); if (new_ && (k * span(p0) > o.size[1] || k * span(p0) < o.size[0])) continue; const p = k === 2 ? L.twice(p0) : p0; if (!p) continue;
      let c = paint || R.color(o, d.rnd); if (!paint && PARTS_.some(([on, a]) => p[on] && p[a] !== 2)) { const c2 = R.color(o, d.rnd); if (light(hexOf(c2)) > light(hexOf(c)) + .1 && d.chance(.7)) c = c2; }                 // faint parts need a light color to be seen
      const how = {move: null, fire: null, fade: !!r && r.fade && o.fade !== 0}, far = w => w && [w[0], w[1] * k]; for (const q of ['move', 'fire']) if (r && yes(o, q, d, .5)) how[q] = far(q === 'fire' && !o.move && !r.fade ? r.move || r.fire : r[q]);
      const s = colored(L.build(p, hexOf(c), how), c), soft = PARTS_.some(([on, a]) => p[on] && p[a] !== 2);
      if (!soft && kind === 'shape') tone(s, o, d, .2); else for (const [on, a, , see] of PARTS_) if (p[on] && p[a] !== 2 && p[a] && s[{2: 'a', 7: '0a', 12: '1a'}[a]] > 0) { const f = {2: 'a', 7: '0a', 12: '1a'}[a]; if (!o.faint.some(q => s[f] >= R.FAINT[q][0] - .001 && s[f] <= R.FAINT[q][1] + .001)) s[f] = R.level(o, d.rnd); }
      if (new_ && !holds(kind, s, p)) continue; if (wild && kind === 'face' && !watches(s)) continue; if (wild && sets(s).some(n => s[n + 'f'])) WILD.add(s); return s;
    } return null;
  }
  /** Does a new one also keep the older rules: is it still a face, does it glow, is it the same whichever side lies in front? */
  function holds(kind, s, p) {
    if (kind === 'face') return sound(s); const v = look(s), c = calm(v); if (!c || !straight(s) || c.busy > 5) return false; return kind === 'glow' ? glowing(s, v) : L.steady(s);
  }
  for (const [k, often] of [['face', .8], ['shape', .8], ['glow', .85]]) { const other = make[k]; make[k] = (o, d, paint, before) => (d.chance(often * Math.min(1, pages(k, o).length / 30)) && dreamt(k, o, d, paint)) || other(o, d, paint, before); }      // few ideas for these rules: mostly the other ways

  // ---- More ways to build lines ----
  /* Crosses, boxes, stars and T lines built on purpose instead of from loose numbers. s: the new crosshair, t: how thick, g: how far from the middle the lines start, h: how far they
     reach. Each returns false when its idea doesn't fit into that; whether it follows all the rules is checked later, like for every other one. */
  const WAY = {
    cross: {
      dashes(s, o, d, t, g, h) { const a = h - g, c = d.whole(1, Math.max(1, Math.min(3, a - 2))), l = d.whole(1, a - c - 1); if (a < 4) return false; lines(s, '0', t, l, g); lines(s, '1', t, a - c - l, g + l + c); },
      tail(s, o, d, t, g, h) { const a = h - g, l = d.whole(Math.ceil(a * .35), a - 1); if (a < 3 || !o.seeOuter || o.seeInner === 2) return false; lines(s, '0', t, l, g); lines(s, '1', t, a - l, g + l, a - l, R.level(o, d.rnd)); return 'toned'; },
      knot(s, o, d, t, g, h) { const a = h - g, l = d.whole(1, Math.max(1, Math.floor(a / 2))), w = t + d.one([2, 2, 4]); if (a < 4 || w > 10) return false; lines(s, '1', t, a, g); lines(s, '0', w, l, g + d.one([0, a - l, d.whole(0, a - l)])); },
      axes(s, o, d, t, g, h) { if (!o.uneven || h - g < 3) return false; const w = evenThick(o, d), l = d.whole(Math.max(2, Math.round((h - g) * .4)), h - g), g2 = d.chance(.6) ? g : gap(o, d), flat = d.chance(.5); lines(s, '0', t, flat ? h - g : 0, g, flat ? 0 : h - g); lines(s, '1', w, flat ? 0 : l, g2, flat ? l : 0); },
      sides(s, o, d, t, g, h) { const a = h - g, l = d.whole(Math.max(1, Math.ceil(a * .3)), a - 1), up = d.chance(.5); if (!o.uneven || a < 3 || o.outer === 2) return false; lines(s, '0', t, up ? l : a, g, up ? a : l); },
    },
    box: {
      ticks(s, o, d) { const t = d.even(4, 10), l = d.whole(1, 2), q = t / 2 - (d.chance(.4) ? l : 0), k = d.whole(1, 3), out = d.chance(.55); if (q < 1 || (!out && q - k < 1)) return false; lines(s, '1', t, l, q); lines(s, '0', 2, k, out ? q + l : q - k); },
      target(s, o, d) { const t = d.even(6, 10), l = d.whole(1, 2), q = t / 2 + d.whole(0, 4), g = d.whole(0, 1); if (q - g < 3) return false; lines(s, '1', t, l, q); lines(s, '0', 2, d.whole(1, q - g - 1), g); },
      twice(s, o, d) { const a = d.even(4, 6), b = d.even(6, 10), q = a / 2 + 1 + d.whole(1, 4); lines(s, '0', a, 1, a / 2); lines(s, '1', b, d.whole(1, 2), Math.max(q, b / 2 - 1)); },
    },
    star: {
      compass(s, o, d, t, g, h) { if (!o.dot || h < 6) return false; const a = d.whole(1, 3), b = d.whole(2, Math.min(10, Math.max(2, h - a - 2))), z = d.one([4, 6]); s.d = 1; s.z = z; lines(s, '0', z - 2, a, z / 2); lines(s, '1', Math.max(2, z - 4), b, z / 2 + a); },
      long(s, o, d, t, g, h) { if (!o.uneven || h < 7) return false; const b = Math.min(10, h - 3), l = d.whole(2, Math.max(2, Math.floor(b / 2))), up = d.chance(.5); lines(s, '0', d.one([4, 6]), 3, 0); lines(s, '1', 2, up ? l : b, 3, up ? b : l); },
      buds(s, o, d, t, g, h) { const q = d.whole(1, 3), k = d.whole(1, 2), l = Math.min(10, h - q - k); if (l < 2) return false; lines(s, '0', d.one([4, 4, 6]), k, q); lines(s, '1', 2, l, q + k); },
    },
    tee: {
      dagger(s, o, d, t, g, h) { const a = h - g, w = t + d.one([2, 4, 4, 6]); if (a < 5 || t > 4 || w > 10) return false; lines(s, '0', t, a, g); lines(s, '1', w, 1, g + d.whole(1, a - 2)); },
      half(s, o, d, t, g, h) { const a = h - g, c = d.whole(1, 2), w = t + d.one([4, 6]), up = d.chance(.5); if (!o.uneven || a - c < 2 || t > 4 || w > 10) return false; lines(s, '0', t, a - c, g); lines(s, '1', w, up ? 0 : c, g + a - c, up ? c : 0); },
      apart(s, o, d, t, g, h) { const a = h - g, c = d.whole(1, 2), w = t + d.one([2, 4, 6]); if (a < 5 || t > 4 || w > 10) return false; lines(s, '0', t, a - 2 * c, g); lines(s, '1', w, c, h - c); },
    },
  };
  function composed(kind, o, d, paint) {
    if (!o.inner || !o.outer) return null; const s = start(o, d, paint), lo = Math.max(o.size[0], 8), hi = Math.min(o.size[1], o.size[0] > 24 ? o.size[1] : 28); if (lo > hi) return null; const g = gap(o, d), how = WAY[kind][d.one(Object.keys(WAY[kind]))](s, o, d, evenThick(o, d), g, d.even(lo, hi) / 2); if (how === false) return null;
    if (sets(s).some(n => s[n + 't'] > 10 || s[n + 't'] < 1 || long(s, n) < 1 || long(s, n) > (n === '0' ? 20 : 10) || s[n + 'o'] < 0 || s[n + 'o'] > (n === '0' ? 20 : 40))) return null;
    if (!s.d && kind !== 'star' && yes(o, 'dot', d, .3)) { s.d = 1; s.z = C.gap(s, sets(s).sort((a, b) => s[a + 'o'] - s[b + 'o'])[0]) > 2 ? d.even(2, 4) : 2; } if (how !== 'toned') { tone(s, o, d); outline(s, o, d, .4); } else if (o.outline === 2) return null; return spreads(s, o, d, kind !== 'box');
  }
  for (const k of Object.keys(WAY)) { const other = make[k]; make[k] = (o, d, paint, before) => (!o.only && !(before && o.keep.some(x => x !== 'color')) && d.chance(.6) && composed(k, o, d, paint)) || other(o, d, paint, before); }

  for (const k of RIMS) {
    const plain = make[k]; make[k] = (o, d, paint, before) => {
      if (o.rim && !(before && o.keep.some(x => x !== 'color')) && (o.rim === 2 || (d.chance(.25) && (k === 'dot' || o.dot < 2))) && possible(k, {...o, rim: 2})) {
        const s = plain({...o, size: [Math.max(R.LEAST, o.size[0] - 2), Math.max(R.LEAST, o.size[1] - 2)], outer: 0, outline: 0, hollow: 0, dot: k === 'dot' || o.dot === 2 ? 2 : 0, seeInner: 0, seeDot: o.dot === 2 && k !== 'dot' ? o.seeDot : 0, uneven: o.uneven}, d, paint, before), q = s && (k === 'dot' || C.gap(s, '0') !== 1) && rim(s, rimLevel(o, d)); if (q || o.rim === 2) return q || null;
      } return plain(o, d, paint, before);
    };
  }

  /** The game only draws square dots. With very short lines around it one gets round, pointed or soft, so there are hundreds instead of a few dozen. They never react. */
  function roundDot(o, d, paint) {
    if (!o.inner || !o.dot || o.move === 2 || o.fire === 2) return null; const s = start(o, d, paint), z = d.one([2, 4, 4, 6, 6]), soft = o.seeInner === 2 || (o.seeInner === 1 && d.chance(.35)), side = z === 2 ? 2 : d.one([z - 2, z - 2, z, 2]), l = side === z ? d.whole(1, 2) : 1; s.d = 1; s.z = z; s.a = o.seeDot === 2 ? R.level(o, d.rnd, true) : 1;
    lines(s, '0', side, l, z / 2, l, soft ? R.level(o, d.rnd) : 1); if (o.outer && (o.outer === 2 || (side > 2 && d.chance(.45)))) lines(s, '1', d.one([Math.max(2, side - 2), 2]), d.whole(1, 2), z / 2 + l, undefined, o.seeOuter === 2 || (soft && o.seeOuter) ? R.level(o, d.rnd) : 1);
    if (!soft && s.a === 1 && yes(o, 'outline', d, .4)) Object.assign(s, {h: 1}, R.edge(o, d.rnd, s)); else if (o.outline === 2) return null; return s;
  }
  { const square_ = make.dot; make.dot = (o, d, paint, before) => (o.rim < 2 && d.chance(.6) && roundDot(o, d, paint)) || square_(o, d, paint, before); }

  // ---- Taste ----
  /** What a crosshair is like, in numbers from about 0 to 1. */
  function traits(s) {
    const l = sets(s), n = l[0], [r, g, b] = numbers(C.color(s).hex).map(v => v / 255), hi = Math.max(r, g, b), low = Math.min(r, g, b), t = n ? s[n + 't'] : s.z, len = n ? long(s, n) : 0;
    return [Math.min(1, wide(s) / 40), Math.min(1, t / 10), n ? Math.min(1, C.gap(s, n) / 10) : 0, s.d ? .6 : 0, s.h ? .5 : 0, l.length / 2 * .8, n && t > 2 * len ? .8 : 0, (r - low) * .9, (g - low) * .9, (b - low) * .9, (1 - (hi - low)) * .5, l.some(k => s[k + 'm']) ? .5 : 0, l.some(k => s[k + 'f']) ? .5 : 0, l.some(k => s[k + 'a'] < 1) || (s.d && s.a < 1) ? .6 : 0];
  }
  /** 0 to 1: how much it is like the ones the player liked. New ones count more than old ones. */
  const taste = likes => { const l = likes.map(({s}, i) => [traits(s), .96 ** i]); return s => { const a = traits(s); return l.reduce((m, [b, w]) => Math.max(m, w * Math.exp(-a.reduce((x, v, i) => x + (v - b[i]) ** 2, 0) * 2.2)), 0); }; };

  // ---- Variations ----
  const LIMIT = {0: {t: 10, l: 20, o: 20}, 1: {t: 10, l: 10, o: 40}};
  /** The same crosshair with a few things changed. plain: only changes that keep a figure what it is. */
  function change(s0, o, d, times, plain) {
    const s = {...s0}, l = sets(s), odd = o.odd || l.some(n => s[n + 't'] % 2) || (s.d && s.z % 2) ? 1 : 2, spots = {
      color: () => { colored(s, R.color(o, d.rnd)); }, near: () => { if (s.c !== 8) return spots.color(); const [r, g, b] = numbers(C.color(s).hex), hi = Math.max(r, g, b), lo = Math.min(r, g, b), h = hi === lo ? d.rnd() : (hi === r ? ((g - b) / (hi - lo) + 6) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4) / 6; if (!o.tint && o.custom !== 2) s.u = C.coded(R.hsv((h + (d.rnd() - .5) * .16 + 1) % 1, C.clamp(hi ? (hi - lo) / hi + (d.rnd() - .5) * .3 : 0, 0, 1), C.clamp(hi / 255 + (d.rnd() - .4) * .2, .8, 1))) + 'FF'; },
      longer: () => { const n = d.one(l), by = d.one([-2, -1, 1, 2]); for (const k of s[n + 'g'] ? ['l', 'v'] : ['l']) if (s[n + k]) s[n + k] = C.clamp(s[n + k] + by, 1, LIMIT[n].l); if (n === '0' && l.length === 2 && !plain && C.gap(s, '1') >= end(s0, '0')) s['1o'] = C.clamp(s['1o'] + by, 0, 40); },
      thicker: () => { const n = d.one(l), by = plain ? 2 : odd; s[n + 't'] = C.clamp(s[n + 't'] + d.one([-by, by]), Math.min(by, s[n + 't']), LIMIT[n].t); }, gap: () => { const by = d.one([-2, -1, 1, 2]); for (const n of plain ? [d.one(l)] : l) s[n + 'o'] = C.clamp(s[n + 'o'] + by, 0, LIMIT[n].o); },
      outline: () => { if (o.outline === 1) { s.h = s.h ? 0 : 1; if (s.h) Object.assign(s, R.edge(o, d.rnd, s)); else for (const n of l) if (s[n + 'a'] === 0) s[n + 'a'] = 1; } }, dot: () => { if (o.dot === 1 && (!s.d || !plain)) { s.d = s.d ? 0 : 1; s.z = d.even(2, 4); s.a = 1; } else if (s.d) s.z = C.clamp(s.z + d.one([-odd, odd]), odd, 6); },
      other: () => { if (l.length === 2 && o.outer !== 2) { s['1b'] = 0; } else if (l.length === 1 && l[0] === '0' && o.outer) lines(s, '1', d.one([2, 2, 4, 6, 8]), d.whole(1, 4), Math.min(40, end(s, '0') + d.one([0, 0, 1, 2, 3])), undefined, s['0a'] || 1), Object.assign(s, {'1m': s['0m'], '1s': s['0s'], '1f': s['0f'], '1e': s['0e']}); },
      uneven: () => { if (!o.uneven || !l.length) return; const n = d.one(l); if (s[n + 'g']) s[n + 'g'] = 0; else { s[n + 'g'] = 1; s[n + 'v'] = C.clamp(s[n + 'l'] + d.one([-2, 2, 3]), 0, LIMIT[n].l); } }, solid: () => { const on = FADE.filter(([k, a]) => o[R.SEE[k]] && s[a] > 0 && (k === 'dot' ? s.d : l.includes(k === 'inner' ? '0' : '1'))); if (!on.length) return; const [k, a] = d.one(on); s[a] = s[a] < 1 && o[R.SEE[k]] === 1 && d.chance(.35) ? 1 : R.level(o, d.rnd); },
    }, may = ['near', 'color', 'solid', ...(plain ? [] : ['outline']), 'dot', ...(l.length ? ['longer', 'longer', 'thicker', 'gap', ...(plain ? [] : ['gap', 'other', 'uneven'])] : ['dot'])];
    for (const k of shuffle(may, d.rnd).slice(0, times)) spots[k](); return s;
  }
  const same = (a, b) => { const f = l => l.g.map(v => v > 0 ? 1 : 0), x = f(a), y = f(b); let both = 0, all = 0; for (let i = 0; i < x.length; i++) { both += x[i] & y[i]; all += x[i] | y[i]; } return all ? both / all : 0; };
  /** Holes in the figure, like eyes: how many pixels, and in how many spots. */
  const holes = l => { const N = SIDE, out = new Uint8Array(N * N), todo = [0], flood = (s, ok, mark) => { todo.push(s); mark[s] = 1; while (todo.length) { const i = todo.pop(), x = i % N; for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < N * N && !mark[j] && ok(j)) { mark[j] = 1; todo.push(j); } } }; flood(0, j => !l.g[j], out); let n = 0, spots = 0; const had = out.slice(); for (let i = 0; i < N * N; i++) if (!l.g[i] && !out[i]) { n++; if (!had[i]) { spots++; flood(i, j => !l.g[j], had); } } return [n, spots]; };
  /** Corners of the outer edge: ears, points and steps. The same number means the same kind of figure. */
  const corners = l => { const N = SIDE, out = new Uint8Array(N * N), todo = [0]; out[0] = 1; while (todo.length) { const i = todo.pop(), x = i % N; for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < N * N && !out[j] && !l.g[j]) { out[j] = 1; todo.push(j); } } let n = 0; for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const i = y * N + x, q = 4 - out[i] - out[i + 1] - out[i + N] - out[i + N + 1]; n += q === 1 || q === 3; } return n; };
  /** The same figure with a black outline, or null when the outline would cut it into pieces. */
  function edged(s0) { const s = {...s0, h: 1, t: 1, o: 1}, a = look(s0), b = look(s), color = l => l.g.reduce((n, v) => n + (v === 1 || v === 3 ? 1 : 0), 0); return color(b) >= color(a) * .88 && L.steady(s) && straight(s) ? s : null; }
  /** True when left matches right on the screen, also while the lines are out, with everything faint that lies on top of each other added up. */
  const sides = (s, m = 0, f = 0) => { const N = 2 * Math.ceil(C.paint(s, m, f).reduce((r, o) => Math.max(r, -o.x, -o.y, o.x + o.w, o.y + o.h), 1)) + 2, t = new Float32Array(N * N), k = new Float32Array(N * N); let a = N, b = -1; for (const o of C.paint(s, m, f)) for (let y = o.y + N / 2; y < o.y + o.h + N / 2; y++) for (let x = o.x + N / 2; x < o.x + o.w + N / 2; x++) { const i = y * N + x, black = o.hex === '000000'; t[i] = t[i] * (1 - o.alpha) + (black ? 0 : o.alpha); k[i] = k[i] * (1 - o.alpha) + (black ? o.alpha : 0); a = Math.min(a, x); b = Math.max(b, x); } for (let y = 0; y < N; y++) for (let x = a; x < (a + b) / 2; x++) { const i = y * N + x, j = y * N + a + b - x; if (Math.abs(t[i] - t[j]) + Math.abs(k[i] - k[j]) > .02) return false; } return true; }, straight = s => sides(s) && sides(s, 1, 0) && sides(s, 0, 1);
  /** Twelve crosshairs like this one: itself first, then small changes, then bolder ones. plain: it shows a thing, so it must stay that thing.
      only(s): false for the ones that don't belong. */
  function like(state, rules, {rnd = Math.random, plain = false, seen = new Set(), n = 12, first = true, only = () => true} = {}) {
    const s0 = state.P, d = dice(rnd), size = wide(s0), o = {...rules, size: [Math.min(rules.size[0], size), Math.max(rules.size[1], size)]}, base = look(s0), even = !R.askew(s0), mirror = straight(s0), edge = rimmed(s0), black = !!s0.h && R.covered(s0), eyes = holes(base), edges = corners(base), lit = !s0.h && glowing(s0, base), face = gaze(base).pairs, still = (s, l) => [[1, 0], [0, 1]].every(([m, f]) => same(l, look(s, m, f)) >= .58), calm = still(s0, base) ? still : () => true, out = first ? [state] : [], looks = [base], used = new Set([print(base)]);
    for (const [k, on] of [['dot', s0.d], ['inner', s0['0b']], ['outer', s0['1b']], ['outline', s0.h]]) if (!o[k] && on) o[k] = 1;
    for (const [k, a] of FADE) if (o[k] && (k === 'dot' ? s0.d : s0[(k === 'inner' ? '0' : '1') + 'b'])) { if (s0[a] < 1 && !o[R.SEE[k]]) o[R.SEE[k]] = 1; if ((s0[a] >= 1 || s0[a] === 0) && o[R.SEE[k]] === 2) o[R.SEE[k]] = 1; } if (lit) o.outline = 0; if (s0.h && s0.o < 1 && !o.seeOutline) o.seeOutline = 1; if (s0.h && s0.o >= 1 && o.seeOutline === 2) o.seeOutline = 1; if (sets(s0).some(n => s0[n + 'a'] === 0)) o.hollow = 1; if (edge) { o.outer = o.outline = 0; if (!s0.d) o.dot = 0; }
    for (let i = 0; i < 1400 && out.length < n; i++) {
      const part = out.length / n, times = part < .4 ? 1 + (i % 2) : part < .75 ? 2 + (i % 2) : 3 + (i % 3), s_ = change(edge ? {...s0, '1b': 0} : s0, o, d, times, plain), s = edge ? rim({...s_, ...(drawn(s_, '0') ? {'0a': 1} : {a: 1})}, d.chance(.6) ? s0['1a'] : rimLevel(o, d)) : s_; if (!s || !C.size(s)[0] || R.miss(s, o) >= 1 || !only(s)) continue; const l = look(s), id = print(l), like_ = same(base, l); if (used.has(id) || (i < 900 && seen.has(id))) continue; if (effects(s) > Math.max(1, effects(s0)) || (C.color(s).hex !== '000000' && !l.t.some(v => v > .1))) continue;
      if (like_ < (plain ? .74 : part < .4 ? .55 : part < .75 ? .35 : .2) || Math.min(...looks.map(x => apart(x, l))) < (i < 700 ? .09 : .03)) continue; if (!o.odd && even && R.askew(s)) continue; if (mirror && !straight(s)) continue; if ((lit && !glowing(s, l)) || (plain && face && gaze(l).pairs !== face)) continue; if (plain) { const [k, spots] = holes(l); if (spots !== eyes[1] || k > eyes[0] * 2.2 || corners(l) !== edges || !calm(s, l)) continue; } if (plain ? !L.steady(s) : s.h && !black && R.covered(s)) continue; if (!sets(s).length && sets(s0).length) continue;
      used.add(id); looks.push(l); seen.add(id); const st = JSON.parse(JSON.stringify(state)); st.P = s; if (C.ownAds(st)) colored(st.A, paintOf(s)); out.push(st);
    }
    // a figure that hardly allows any change: the same one in the other colors
    if (out.length < 9 && n === 12) for (const c of shuffle(o.colors.filter(c => c !== s0.c), rnd)) { const s = colored({...s0}, [c, '']), id = print(look(s)); if (out.length >= n || used.has(id)) continue; used.add(id); const st = JSON.parse(JSON.stringify(state)); st.P = s; if (C.ownAds(st)) colored(st.A, paintOf(s)); out.push(st); }
    return out;
  }
  /** The same figure with faint parts, at most n of them. It stays the same thing: most of it stays solid, only what lies further out fades, and a face
      keeps its eyes. Some figures have no such version: then the list is empty. */
  function faded(state, rules, {rnd = Math.random, n = 3} = {}) {
    const s0 = state.P, d = dice(rnd), base = look(s0), c0 = calm(base), face = gaze(base).pairs, mirror = straight(s0), out = [], looks = [base], all = FADE.filter(([k, a]) => s0[a] > 0 && (k === 'dot' ? s0.d : drawn(s0, k === 'inner' ? '0' : '1'))), l = all.length > 1 ? all.filter(([k]) => rules[R.SEE[k]]) : [];
    for (let i = 0; i < 70 && out.length < n && l.length; i++) { const s = {...s0}, some = l.filter(() => d.chance(.5)); if (!some.length) continue; for (const [, a] of l) s[a] = 1; for (const [k, a] of some) s[a] = R.level(some.length === all.length && k === some[0][0] ? {...rules, faint: rules.faint.slice(0, 1)} : rules, d.rnd);
      const v = look(s), c = calm(v); let top = 0; for (const x of v.t) top = Math.max(top, x); if (top < .6 || c.busy > c0.busy + 2.2 || c.shades > c0.shades + 4 || gaze(v).pairs !== face || looks.some(x => apart(x, v) < .07) || !L.steady(s) || (mirror && !straight(s))) continue;
      { const N = SIDE, eyes = gaze(v); let solid = 0, soft = 0, near = 0, far = 0; for (let i = 0; i < N * N; i++) if (v.g[i] && v.t[i] > .05) { const r = Math.hypot(i % N + .5 - N / 2, (i / N | 0) + .5 - N / 2); if (v.t[i] >= top * .85) { solid++; near += r; } else { soft++; far += r; } } if (soft < 4 || solid < soft || far / soft <= near / solid * 1.1) continue; if (face && !eyes.lit && Math.abs(eyes.between - c.tone) > .28) continue; } looks.push(v); const st = JSON.parse(JSON.stringify(state)); st.P = s; out.push(st); }
    return out;
  }
  /** Lines from one, the rest from the other. */
  function cross(a, b, d) { const s = {...a}, take = keys => { for (const k of keys) s[k] = b[k]; }, set = n => ['b', 't', 'l', 'v', 'g', 'o', 'a', 'm', 's', 'f', 'e'].map(k => n + k); if (d.chance(.5)) take(['c', 'u']); if (d.chance(.5)) take(['d', 'z', 'a']); if (d.chance(.5)) take(['h', 't', 'o']); take(set(d.one(['0', '1']))); if (drawn(s, '0') && drawn(s, '1') && C.gap(s, '1') < end(s, '0')) C.place(s, '1', Math.min(40, end(s, '0') + d.whole(0, 3))); return s; }

  // ---- Another size ----
  /** The picture without its proportions: rows and columns that repeat are left out, so the same figure gives the same text at every size. */
  function pattern(s, m = 0, f = 0) {
    const l = C.paint(s, m, f).filter(o => o.w > 0 && o.h > 0); if (!l.length) return ''; const cut = (a, b) => [...new Set(l.flatMap(o => [o[a], o[a] + o[b]]))].sort((p, q) => p - q), X = cut('x', 'w'), Y = cut('y', 'h'), W = X.length - 1, H = Y.length - 1, ix = new Map(X.map((v, i) => [v, i])), iy = new Map(Y.map((v, i) => [v, i])), t = new Float32Array(W * H), k = new Float32Array(W * H);
    for (const o of l) { const black = o.hex === '000000', b = 1 - o.alpha; for (let y = iy.get(o.y); y < iy.get(o.y + o.h); y++) for (let x = ix.get(o.x); x < ix.get(o.x + o.w); x++) { const i = y * W + x; t[i] = t[i] * b + (black ? 0 : o.alpha); k[i] = k[i] * b + (black ? o.alpha : 0); } }
    const cell = (x, y) => Math.round(t[y * W + x] * 50) + '.' + Math.round(k[y * W + x] * 50), all = n => Array.from({length: n}, (_, i) => i), cols = all(W).map(x => all(H).map(y => cell(x, y)).join()), keepX = all(W).filter(x => !x || cols[x] !== cols[x - 1]), rows = all(H).map(y => keepX.map(x => cell(x, y)).join()); return rows.filter((r, y) => !y || r !== rows[y - 1]).join('/');
  }
  const bases = new WeakMap(), poses = s => { const b = bases.get(s); if (b && b.high === C.display()) return b; const now = [pattern(s), pattern(s, 1, 0), pattern(s, 0, 1)]; now.high = C.display(); bases.set(s, now); return now; };
  /** The same crosshair upside down, or null: what was black above the eyes is black below them. For figures whose outer edge is the same at the top and at the bottom, so not for a cat with ears.
      The game has no such setting, but two things in it are not the same at the top and at the bottom: an odd thickness has its extra pixel at the top (and left), and of two lines that overlap one always lies in front.
      So this tries every thickness one pixel more or less (odd becomes even and the other way round), and the inner lines as outer ones. It counts when the picture is the same upside down. fit: standing, moving and shooting (3), or only some of it. */
  const over = p => p.split('/').reverse().join('/'), level = s => { const p = pattern(s); return p === over(p); };      // level: the same upside down
  function flipped(s0, time = 140) {
    const p0 = poses(s0), want = p0.map(over); if (want[0] === p0[0]) return null;
    const edge = p0[0].split('/').map(r => r.split(',').map(v => v === '0.0' ? 0 : 1).join('')).filter((r, i, l) => !i || r !== l[i - 1]); if (edge.join() !== edge.slice().reverse().join()) return null;
    const other = {...s0}; for (const k of ['b', 't', 'l', 'v', 'g', 'o', 'a', 'm', 's', 'f', 'e']) { other['0' + k] = s0['1' + k]; other['1' + k] = s0['0' + k]; }
    const t0 = performance.now(), mirror = straight(s0); let best = null;
    for (const [b, odd] of [[s0, true], [other, false], [other, true]]) {
      const spots = b.d && b.z ? [['z', odd ? [1, -1] : [0], 6, 1]] : [], lay = [0, -1, 1];
      for (const n of sets(b)) { spots.push([n + 't', odd ? [1, -1] : [0], LIMIT[n].t, 1], [n + 'o', lay, LIMIT[n].o, 0]); if (b[n + 'l']) spots.push([n + 'l', lay, LIMIT[n].l, 1]); if (b[n + 'g'] && b[n + 'v']) spots.push([n + 'v', lay, LIMIT[n].l, 1]); }
      let all = [[b, 0]]; for (const [k, l, most, least] of spots) all = all.flatMap(([s, c]) => l.filter(v => s[k] + v >= least && s[k] + v <= most).map(v => [v ? {...s, [k]: s[k] + v} : s, c + (k[1] === 'o' ? Math.abs(v) * .1 : Math.abs(v) / Math.min(s[k], s[k] + v))]));
      for (const [s, c] of all.sort((x, y) => x[1] - y[1])) {      // the smallest changes first
        if (performance.now() - t0 > time) return best; if (pattern(s) !== want[0]) continue;
        const fit = 1 + (pattern(s, 1, 0) === want[1] ? 1 : 0) + (pattern(s, 0, 1) === want[2] ? 1 : 0); if ((best && fit <= best.fit) || (mirror && !straight(s))) continue; best = {s: {...s}, fit}; if (fit === 3) return best;
      }
    }
    return best;
  }

  /** Glasses: two eyes in a colored head with black right above and right below them. {above, below}: how many rows of black. null for everything else, also when it is the same on both sides: a burger has nothing to swap. */
  function bars(s) {
    if (!s.h) return null; const r = C.reach(s), N = 2 * r, g = new Uint8Array(N * N); for (const o of C.paint(s)) if (o.alpha >= .5) for (let y = o.y + r; y < o.y + o.h + r; y++) for (let x = o.x + r; x < o.x + o.w + r; x++) g[y * N + x] = o.hex === '000000' ? 1 : 2;
    const eyes = []; for (let x = 0; x < N; x++) { const runs = []; for (let y = 0; y < N; y++) { const v = g[y * N + x]; if (!v) continue; const q = runs[runs.length - 1]; if (q && q.v === v) q.n++; else runs.push({v, n: 1, y}); } if (runs.length === 7 && runs[0].v === 1 && runs[3].n <= 4) eyes.push({x, y: runs[3].y, n: runs[3].n, above: runs[2].n, below: runs[4].n}); }
    const a = eyes[0], b = eyes[eyes.length - 1]; if (eyes.length < 2 || eyes.some(e => e.y !== a.y || e.n !== a.n) || Math.abs(a.x + b.x - N + 1) > 1) return null; let split = false; for (let x = a.x; x <= b.x; x++) split = split || g[a.y * N + x] === 1; const above = Math.max(...eyes.map(e => e.above)), below = Math.max(...eyes.map(e => e.below)); return split && above !== below ? {above, below} : null;
  }
  /** The same kind of glasses with the thick black bar on the other side of the eyes (my order: below them while standing), in the same color, and they react to the same things. The closest size first.
      The first one is my picture as close as the game can draw it (test-tools/search-picture.html, 7 of 144 pixels off): one row of black above the eyes, two below, and the glasses spread when the lines open. Its middle is half a pixel off, the game can't do better.
      The next two are even on both sides: the eyes drop when the lines open, the second one has a small mouth. Then the first one with a taller head, and one whose eyes close. The last one is for the other way round, black above. */
  const GLASSES = [[10, 3, 3, 2, 1, 1, 1, 1, 3, 0, 1, 1, 1], [8, 4, 4, 1, 1, 2, 0, 9, 0, 1, 0, 0, 1], [8, 4, 4, 1, 1, 2, 1, 9, 0, 1, 0, 0, 1], [10, 3, 4, 2, 1, 1, 1, 1, 3, 0, 1, 1, 1], [10, 5, 5, 1, 2, 2, 1, 3, 5, 0, 0, 0, 0], [10, 0, 5, 0, 1, 0, 0, 2, 3, 0, 2, 0, 0]].map(([t, l, v, o, edge, z, a, t1, l1, v1, o1, a1, n]) => ({n: String(n), s: {h: 1, o: 1, t: edge, d: z ? 1 : 0, z: z || 2, a: z ? a : 1, f: 0, m: 0, '0b': 1, '0t': t, '0l': l, '0v': v, '0g': 1, '0o': o, '0a': 1, '1b': 1, '1t': t1, '1l': l1, '1v': v1, '1g': 1, '1o': o1, '1a': a1}}));
  function glasses(s0) {
    const b = bars(s0), dark = !b && s0.h && gaze(look(s0)).pairs > 0 && !!flipped(s0); if (!b && !dark) return [];
    const reacts = (m, f) => print(look(s0, m, f)) !== print(look(s0)), moves = reacts(1, 0), fires = reacts(0, 1), from = b && b.below > b.above ? GLASSES.slice(-1) : GLASSES.slice(0, -1), w = wide(s0), even = straight(s0);
    return from.map(({n, s}) => { const x = {...s0, ...s, '0m': 0, '0s': 1, '0f': 0, '0e': 1, '1m': 0, '1s': 1, '1f': 0, '1e': 1}; if (moves) C.moveBy(x, n, 1); if (fires) C.fireBy(x, n, 1); return x; }).filter(x => b || straight(x)).sort((x, y) => Math.abs(wide(x) - w) - Math.abs(wide(y) - w)).filter((x, i) => !i || !even || straight(x));      // an even one gets no other that is half a pixel off, only my picture itself when it is the closest
  }

  /** The same crosshair W pixels wide, or null when the game can't draw it at that size. Color, opacity and what is hollow stay, everything else grows or shrinks together:
      what touched still touches, what was apart stays apart, also while it moves and shoots.
      last: the size before this one in the row. Nothing gets thinner while the whole grows, or thicker while it shrinks. loose: allows bigger rounding. */
  function sized(s0, W, last = null, loose = false) {
    const k = W / wide(s0), l = sets(s0), black = s0.h && s0.o > 0 ? s0.t : 0, spots = new Map(), mark = (v, top) => spots.set(v, Math.min(spots.has(v) ? spots.get(v) : 99, top)), place = n => C.gap(s0, n); if (s0.d && s0.z) mark(s0.z / 2, 3);
    for (const n of l) { mark(s0[n + 't'] / 2, 5); mark(place(n), LIMIT[n].o); for (const e of [s0[n + 'l'], s0[n + 'g'] ? s0[n + 'v'] : 0]) if (e) mark(place(n) + e, 99); }
    // every distance from the middle goes to the pixel below or above, in the same order as before
    const dist = [...spots].sort((a, b) => a[0] - b[0]), up = W > wide(s0), was = last && last.vals, near = ([v, top], i) => { if (!v) return [0]; const half = v % 1 ? .5 : 0, a = Math.floor(k * v - half + 1e-9) + half, cap = half ? top - .5 : top, all = loose ? [a - 1, a, a + 1, a + 2, ...(half ? [a - .5, a + .5, a + 1.5] : [])] : [a, a + 1]; let r = all.filter(x => x > 0 && x <= (x % 1 ? top - .5 : top) && Math.abs(x - k * v) < (loose ? 1.6 : 1 - 1e-9)); if (!r.length && cap >= k * v * .8) r = [cap]; const from = was ? was[i] : v; return r.filter(x => up ? x >= from : x <= from); }, rims = black ? [...new Set([Math.floor(k * black + 1e-9), Math.ceil(k * black - 1e-9)].map(v => C.clamp(v, 1, 6)))].filter(v => { const from = last ? last.rim : black; return up ? v >= from : v <= from; }) : [0], found = [], off = (v, to) => ((v - to) / (to + 1)) ** 2;
    const go = (i, vals, score) => { if (i === dist.length) { const far = vals.length ? vals[vals.length - 1] : 0; for (const rim of rims) if (Math.abs(2 * (far + rim) - W) <= 1) found.push([score + off(rim, k * black), vals, rim]); return; } for (const v of near(dist[i], i)) if (!i || v > vals[i - 1]) go(i + 1, [...vals, v], score + off(v, k * dist[i][0])); }; go(0, [], 0);
    let even; const [rest] = poses(s0), to = (vals, v) => vals[dist.findIndex(d => d[0] === v)];
    for (const [, vals, rim] of found.sort((a, b) => a[0] - b[0]).slice(0, 40)) {
      const s = {...s0}; if (black) s.t = rim; if (s0.d && s0.z) s.z = 2 * to(vals, s0.z / 2); let ok = true;
      for (const n of l) { const o = to(vals, place(n)); s[n + 't'] = 2 * to(vals, s0[n + 't'] / 2); s[n + 'f'] = 0; s[n + 'o'] = o; for (const e of s0[n + 'g'] ? ['l', 'v'] : ['l']) if (s0[n + e]) { s[n + e] = to(vals, place(n) + s0[n + e]) - o; if (s[n + e] > LIMIT[n].l) ok = false; } }
      if (!ok || wide(s) !== W || pattern(s) !== rest) continue; if (even === undefined) even = straight(s0); if (even && !sides(s)) continue;
      // how far the lines go out grows with it
      for (const [rule, flag, much, m, f, nth] of [['fire', 'f', 'e', 0, 1, 2], ['move', 'm', 's', 1, 0, 1]]) { const by = (q, n) => rule === 'move' ? C.firing(q, n) : 0;
        const who = l.filter(n => s0[n + flag] && s0[n + much] > 0), far = [...new Set(who.map(n => C.goes(rule, s0[n + much], by(s0, n))))]; if (!ok || !who.length) continue; const ways = far.reduce((all, v) => all.flatMap(w => [...new Set([Math.round(k * v), Math.floor(k * v), Math.ceil(k * v)])].filter(x => x >= (v ? 1 : 0)).map(x => [...w, x])), [[]]);
        ok = ways.some(w => { for (const n of who) { const v = w[far.indexOf(C.goes(rule, s0[n + much], by(s0, n)))]; if (v) C[rule + 'By'](s, n, v); else if (rule === 'fire') C.setFire(s, n, 1, 0); else s[n + 's'] = 0; } return pattern(s, m, f) === poses(s0)[nth]; });
      }
      if (ok && (!even || straight(s))) return {s, vals, rim};
    } return null;
  }
  /** True when something can be seen moving: lines can also spread unseen behind others. */
  const stirs = (s, m, f) => { const N = 160, sum = (m, f) => { const t = new Float32Array(N * N), k = new Float32Array(N * N); for (const o of C.paint(s, m, f)) { const black = o.hex === '000000', b = 1 - o.alpha; for (let y = Math.max(0, o.y + N / 2); y < Math.min(N, o.y + o.h + N / 2); y++) for (let x = Math.max(0, o.x + N / 2); x < Math.min(N, o.x + o.w + N / 2); x++) { const i = y * N + x; t[i] = t[i] * b + (black ? 0 : o.alpha); k[i] = k[i] * b + (black ? o.alpha : 0); } } return [t, k]; }, [a, b] = sum(0, 0), [c, d] = sum(m, f); return a.some((v, i) => Math.abs(v - c[i]) + Math.abs(b[i] - d[i]) > .05); };
  /** Every size this crosshair can have, smallest first, itself among them: [style, ...]. What the game can't draw in the same shape is left out. */
  function sizes(s0) {
    // an outline in its own color stays one pixel wide: the crosshair without it in every size, then the outline around each
    if (rimmed(s0)) { const rest = poses(s0), plain = {...s0, '1b': 0}, most = Math.max(R.MOST, wide(s0)); return sizes(plain).map(v => v === plain ? s0 : rim(v, s0['1a'])).filter(v => v === s0 || (v && wide(v) <= most && pattern(v) === rest[0] && pattern(v, 1, 0) === rest[1] && pattern(v, 0, 1) === rest[2])); }
    const W0 = wide(s0), row = dir => { for (const loose of [false, true]) { const out = []; let last = null; for (let W = W0 + dir; W >= R.LEAST && W <= Math.max(R.MOST, W0) && (!loose || (W < W0 * 2.1 && W > W0 * .45)); W += dir) { const x = sized(s0, W, last, loose); if (x) { last = x; out.push(x.s); } } if (out.length) return out; } return []; };
    if (!W0) return [s0]; let all = [...row(-1).reverse(), s0, ...row(1)]; for (const [flag, m, f] of [['m', 1, 0], ['f', 0, 1]]) if (sets(s0).some(n => s0[n + flag]) && stirs(s0, m, f)) all = all.filter(v => v === s0 || stirs(v, m, f)); return gaze(look(s0)).pairs ? all.filter(v => v === s0 || wide(v) > 38 || gaze(look(v)).pairs) : all;      // a face keeps its eyes (bigger ones don't fit into the small picture)
  }

  /** Is the color of this crosshair switched off? */
  const barred = (s, o) => s.c === 8 ? !(o.custom === 1 || (o.custom === 2 && s.u.slice(0, 6) === o.hex)) : !o.colors.includes(s.c);

  // ---- Twelve new ones ----
  /** Can this style exist with these parts? */
  const possible = (k, o) => { const lined = o.inner || o.outer; if (o.rim === 2 && (!RIMS.has(k) || !o.outer || !o.seeOuter || o.outline === 2 || (k === 'dot' ? o.seeDot === 2 : !o.inner || o.seeInner === 2 || o.hollow === 2))) return false; if (o.hollow === 2 && k !== 'dot' && (!o.outline || o.seeOutline === 2 || k === 'glow' || k === 'face' || !((o.inner && o.seeInner === 1) || (o.outer && o.seeOuter === 1)))) return false; return k === 'dot' ? o.dot && o.inner < 2 && o.outer < 2 && o.move < 2 && o.fire < 2 : k === 'cross' || k === 'box' ? lined : k === 'star' ? o.inner && (o.outer || o.dot) : k === 'glow' ? o.inner && o.outer && o.outline < 2 && (o.seeInner || o.seeOuter || (o.dot && o.seeDot)) : o.inner && o.outer && (k !== 'face' || (o.outline < 2 && (o.dot || o.seeInner || o.seeOuter)) || (o.outline && o.seeOutline < 2)); };
  const LOOSE = [['dot', 1], ['inner', 1], ['outer', 1], ['outline', 1], ['size', [R.LEAST, R.MOST]], ['move', 1], ['fire', 1], ['uneven', 1], ['fade', 1], ['thick', Object.keys(R.THICK)], ['gap', Object.keys(R.GAP)], ['odd', 1], ['seeOuter', 1], ['seeInner', 1], ['seeDot', 1], ['faint', Object.keys(R.FAINT)], ['seeOutline', 1], ['hollow', 1], ['rim', 1]], reasons = new Map();
  for (const k of Object.keys(make)) { const all = make[k]; make[k] = (o, ...x) => crown(all(o, ...x), k, o); }      // the setting "T shape"
  /** The setting that rules out a style: the first one that brings it back when it is loosened. 'react' for moving and shooting together,
      '' when it takes other combinations, null when nothing rules it out: then give gets one of this style, because the roll didn't find any. */
  function why(kind, o, give) {
    const key = kind + JSON.stringify(LOOSE.map(([k]) => o[k])); if (reasons.has(key)) return reasons.get(key); const d = dice(Math.random);
    const can = x => { if (!possible(kind, x)) return false; const t0 = performance.now(); for (let i = 0; i < 60 && performance.now() - t0 < 25; i++) { const s = make[kind](x, d, null, null); if (s && C.size(s)[0] && follows(s, x, kind)) return s; } return null; }, one = can({...o, ads: 0, sniper: 0, keep: []}); if (one) { if (give) give(one); return null; } const hit = LOOSE.find(([k, v]) => JSON.stringify(o[k]) !== JSON.stringify(v) && can({...o, ads: 0, sniper: 0, keep: [], [k]: v})), id = hit ? hit[0] : o.move === 2 && o.fire === 2 && can({...o, ads: 0, sniper: 0, keep: [], move: 1, fire: 1}) ? 'react' : ''; reasons.set(key, id); return id;
  }
  const CAME = new Map();                                                        // what an idea of the book looked like the last time: [its key, its form]
  /** before: the picked crosshair (for "Keep from the one I picked"). likes: crosshairs the player liked, [{s, kind}], newest first. seen: everything shown so far. extra: finished faces to choose from as well, half of them in another color. taken: forms that are on this page already. patience: how long it looks when little fits. anew: rather fewer than one that was there before (only when everything was there, one of them).
      Returns {list, kinds, own: which ones follow the taste, exact, found: how many of each style there were to choose from, none: the styles can't follow the other rules, left: [[style, the setting that rules it out], ...]}. */
  function deck(rules, {before = null, rnd = Math.random, likes = [], seen = new Set(), extra = [], n = 12, time = 170, quick = false, recent = [], taken = [], anew = false, patience = 1} = {}) {
    const d = dice(rnd), kept = before ? rules.keep : [], was = before && before.P, fixed = kept.some(k => k !== 'color'), held = kept.includes('inner') || kept.includes('outer'), tilted = fixed && R.askew(was), paint = kept.includes('color') ? paintOf(was) : null, o = {...rules}, pool = [], old = [], ids = new Set(taken), here = new Set(taken), t0 = performance.now();      // here: the forms this page can show, the same one never comes twice, not in another color either
    for (const [k, on] of fixed ? [['dot', was.d], ['inner', was['0b']], ['outer', was['1b']], ['outline', was.h]] : []) if (kept.includes(k)) o[k] = on ? 2 : 0;
    if (!fixed && !o.dot && !o.inner && !o.outer) return {list: [], exact: true, none: false, left: [], own: [], kinds: []};
    const lined = o.inner || o.outer, kinds = o.kinds.filter(k => held ? LINES.has(k) && (k !== 'tee' || (o.inner && o.outer)) : possible(k, o)), of = kinds.length ? kinds : held || lined ? ['cross'] : ['dot'], fails = {}, wins = {};
    /** Puts the kept parts of the picked crosshair into a new one. */
    const graft = s => {
      if (!s || !fixed) return s; const take = (n, keys) => { for (const k of keys) s[n + k] = was[n + k]; }; if (kept.includes('dot')) take('', ['d', 'z', 'a']); if (kept.includes('outline')) take('', ['h', 'o', 't']);
      for (const n of ['0', '1']) if (kept.includes(PART[n])) { const to = C.gap(was, n), own = s[n + 'm'] ? C.goes('move', s[n + 's'], C.firing(s, n)) : 0; take(n, ['b', 't', 'l', 'v', 'g', 'a']); if (o.fire === 1) take(n, ['f', 'e']); if (C.rest(C.firing(s, n)) > to) { const px = C.goes('fire', s[n + 'e']); C.setFire(s, n, 0, s[n + 'e']); C.place(s, n, to); C.fireBy(s, n, px); } else C.place(s, n, to);      // the same place on the screen: Firing Error moves lines out while standing too
        const px = o.move !== 1 ? own : was[n + 'm'] ? C.goes('move', was[n + 's'], C.firing(was, n)) : 0; if (o.move === 1) take(n, ['m', 's']); if (px && C.goes('move', s[n + 's'], C.firing(s, n)) !== px) C.moveBy(s, n, px); }
      if (held && drawn(s, '0') && drawn(s, '1') && C.gap(s, '1') < end(s, '0')) { if (!kept.includes('outer')) C.place(s, '1', Math.min(40, end(s, '0') + d.whole(0, 3))); else if (!kept.includes('inner')) { const to = Math.min(C.gap(s, '0'), C.gap(s, '1') - long(s, '0')); if (to < C.rest(C.firing(s, '0'))) return null; C.place(s, '0', to); } } return s;
    };
    const mark_ = v => C.clamp((v - .6) / 1.2, 0, 1), marks = (s, kind, l, made) => { const q = rate(s, kind, l); if (made === 'wild') return .5 + q * .45; if (!MERIT[kind] || made) return q; const a = posed(kind, s), b = mark_(merit(kind, l, s.h ? s.t : 0)); return q * .5 + (a === null ? b : (b + mark_(a)) / 2) * .5; };
    const add = (s, kind, own, made, again) => { crown(s, kind, o); if (s && WILD.has(s)) made = 'wild'; if (!s || !C.size(s)[0] || (kind === 'cross' && fixed ? !held && ['move', 'fire'].some(k => o[k] === 2 && !shows(s, k)) : !follows(s, o, kind, kept, tilted, made))) return false; const l = look(s), id = print(l), f = form(l); if (ids.has(id) || (again ? MERIT[kind] && here.has(f) : ids.has(f)) || (o.neat && kind === 'face' && starry(l, true)) || (o.neat && kind !== 'face' && (starry(l) || (made !== 'wild' && ((plus(l) > .5 && !vast(o)) || !compact(s, l))))) || (C.color(s).hex !== '000000' && !l.t.some(v => v > .1))) return false; ids.add(id); ids.add(f); const had_ = seen.has(id) || (!again && seen.has(f)); if (!had_) here.add(f); (had_ ? old : pool).push({s, l, id, f, kind, own, made, q: marks(s, kind, l, made), look: sets(s).some(n => s[n + 'a'] === 0) ? 'hollow' : s.h && s.o < 1 ? 'soft' : RIMS.has(kind) && rimmed(s) ? 'rim' : ''}); return !had_; };
    let won = t0; const late = () => { const t = performance.now(), all = t - t0; return pool.length >= n ? all > time : all > time * 4 * patience && (t - won > time * 3 * patience || all > time * 12 * patience); }, least = of.length * (quick ? 12 : 30);      // a slow phone gets the same first tries as a fast PC, and more time while it still finds new ones
    if (!fixed) for (const k of of) { const key = x => k + x[0].p + '/' + x[1], many = MERIT[k] ? pages(k, o) : [], l = many.length > 3000 ? [] : [...new Map(many.map(x => [key(x), x])).values()], one = new Set(), was = x => CAME.has(key(x)) && seen.has(CAME.get(key(x))); if (l.length > 700 && l.filter(was).length < l.length * .6) continue; const had = pool.length, all = shuffle(o.neat ? l.filter(x => CAME.get(key(x)) !== 'star') : l, rnd); for (const x of [...all.filter(x => !was(x)), ...all.filter(was)]) { const id = key(x); if (one.has(id)) continue; one.add(id); if (pool.length - had >= n * 2 || (one.size > 60 && pool.length - had >= n) || (one.size > 12 && performance.now() - t0 > time * 2)) break; const s = dreamt(k, o, d, paint, x); add(s, k, false); if (s) { const q = look(s); CAME.set(id, starry(q, k === 'face') ? 'star' : form(q)); } } }      // the ideas that were shown already come last. Little of the book fits: straight through all of it instead of drawing by chance
    for (let i = 0; i < (pool.length < n ? 4000 : 900) && pool.length < n * (o.neat ? 5 : 8) && (!late() || (i < least && pool.length < n)); i++) { const k = of[i % of.length]; if ((fails[k] || 0) > 60 && !(wins[k] || 0) && of.length > 1) continue; const ok = add(k === 'cross' ? make.cross(o, d, paint, before) : graft(make[k](o, d, paint)), k, false); (ok ? wins : fails)[k] = ((ok ? wins : fails)[k] || 0) + 1; if (ok) won = performance.now(); }
    let hand = 0; if (of.includes('face') && !fixed) for (const x of shuffle(extra, rnd).slice(0, 40)) { if (hand >= (pool.length > n * 2 ? Math.ceil(n * .4) : n)) break; const s = {...x}; if (paint) colored(s, paint); else if (d.chance(.6) || barred(s, o)) colored(s, R.color(o, rnd)); if (straight(s) && add(s, 'face', false, true)) hand++; }      // faces made by hand: some, not all of them
    // a style that didn't come up yet: look longer for it before calling it left out
    const t1 = performance.now(), rare = fixed ? [] : of.filter(k => !pool.some(x => x.kind === k) && (k !== 'dot' || !old.some(x => x.kind === k)));      // a new one, not one from before; only dots run out
    for (const k of rare) { const t2 = performance.now(); for (let i = 0; i < 400 && performance.now() - t2 < time * 2 * patience / rare.length && performance.now() - t1 < time * 2 * patience; i++) if (add(make[k](o, d, paint, before), k, false) && pool.filter(x => x.kind === k).length > 2) break; }
    // still nothing new of a style, or too few: ones from before in another color are new again
    /** One from before in another color, so that it is a new one. Goes through all of them and, for faces, through the finished ones too. null: every one was shown in every color, or it takes too long. */
    const tried = new Set(), all_ = of.includes('face') ? extra.filter(s => straight(s)).map((s, i) => ({s, kind: 'face', made: true, id: 'extra' + i})) : []; let t4 = 0;
    const fresh = l => {
      if (paint || fixed || !l.length) return null; if (!t4) t4 = performance.now(); const more = l.some(x => x.kind === 'face') ? all_ : [], hues = [...(o.tint ? [] : o.colors.map(c => [c, ''])), ...(o.custom || o.tint ? Array.from({length: 6}, () => R.color(o, rnd)) : [])];
      for (const x of shuffle([...l, ...more], rnd)) for (const c of shuffle(hues, rnd)) { const key = x.id + '/' + c; if (tried.has(key)) continue; if (tried.size > 60 && performance.now() - t4 > time * 2 * patience) return null; tried.add(key); if (add(colored({...x.s}, c), x.kind, false, x.made, true)) return pool[pool.length - 1]; }
      return null;
    };
    { const none = k => !pool.some(x => x.kind === k), lost = x => x.kind !== 'dot' && none(x.kind) ? 0 : 1; if (!anew && !paint && !fixed && old.length && (pool.length < n || of.some(k => k !== 'dot' && none(k)))) { let tries = 60; for (const x of shuffle(old, rnd).sort((a, b) => lost(a) - lost(b))) { if (tries <= 0) break; if (pool.length >= n * 1.5 && !none(x.kind)) continue; for (let i = 0; i < 4 && tries-- > 0; i++) if (add(colored({...x.s}, R.color(o, rnd)), x.kind, false, x.made, true)) break; } } }
    if (of.length === 1 && of[0] === 'face' && !quick && (o.move === 2 || o.fire === 2)) { const t2 = performance.now(), light_ = () => pool.filter(x => !x.s.h).length; while (light_() < n * .7 && performance.now() - t2 < time * patience) add(graft(make.face(o, d, paint)), 'face', false); }      // bright faces that react are rarer: look a little longer
    // what the player liked: changed a little, or two of them crossed
    const liked = likes.slice(0, 24), like_ = liked.length ? taste(liked) : null, lines_ = liked.filter(x => x.kind === 'dot' || LINES.has(x.kind));
    if (liked.length > 1 && lines_.length && !fixed) for (let i = 0; i < 90 && !late(); i++) { const a = d.one(lines_), b = d.one(lines_), s = a !== b && d.chance(.5) ? cross(a.s, b.s, d) : change(a.s, o, d, d.whole(2, 4), false), kind = !sets(s).length ? 'dot' : a.kind === 'dot' ? 'cross' : a.kind; if (paint) colored(s, paint); else if (o.tint ? !o.tint.some(h => C.shown(C.coded(h)) === C.color(s).hex || h === C.color(s).hex) : barred(s, o)) colored(s, R.color(o, rnd)); if (of.includes(kind) && straight(s)) add(s, kind, true); }      // a color that is off stays off
    // choose: good ones that are far from everything chosen before
    if (recent.length) { const l = recent.map(look); for (const x of pool) x.near = Math.min(1, l.reduce((m, v) => Math.min(m, apart(x.l, v)), 1) * 1.5); }                 // and from the pages before
    const kins = {}, kin_ = l => { const q = kin(l.t, l.k, SIDE); return q ? [q.id, q.where + q.cut] : ['', '']; }; if (of.some(k => k !== 'dot') && !quick) { for (const x of pool) { x.kin = kin_(x.l); if (LINES.has(x.kind) && x.kind !== 'glow' && x.kin[1].startsWith('bar')) x.q -= .45; } for (const v of recent.slice(-24)) for (const [i, k] of kin_(look(v)).entries()) kins[k] = (kins[k] || 0) + [.3, .12][i]; }      // how often a family was there already
    const had = {}, picks = [], left = pool.slice(), share = liked.length > 1 && !fixed ? Math.min(Math.ceil(n / 3), liked.length) : 0, count = {}, most = Math.ceil(n / of.length) + 1;
    if (pool.filter(x => x.q >= .7).length >= n * 1.5) for (const x of left) if (x.q < .7) x.taken = true;       // weak ones only when the rules leave nothing better
    const faces = of.length === 1 && of[0] === 'face', side = {bright: 0, dark: 0}, tone_ = x => x.s.h ? 'dark' : 'bright';      // only faces: bright heads and dark masks take turns
    const choose = (l, worth) => { let best = null, top = -1; for (const x of l) { if (x.taken) continue; const v = worth(x); if (v > top) { top = v; best = x; } } if (best) { best.taken = true; here.add(best.f); picks.push(best); if (best.kin) for (const k of best.kin) kins[k] = (kins[k] || 0) + 1; side[tone_(best)]++; count[best.kind] = (count[best.kind] || 0) + 1; if (best.look) had[best.look] = 1; for (const x of [...left, ...old]) if (!x.taken) x.near = Math.min(x.near === undefined ? 1 : x.near, apart(x.l, best.l)); } return best; }, worth = x => 1 + (x.near === undefined ? 1 : x.near) * 1.3 + x.q * 1.6 + d.rnd() * .15 + (count[x.kind] ? 0 : .7) - (x.made === 'wild' && picks.filter(y => y.made === 'wild').length >= Math.ceil(n * .3) ? 2.5 : 0) - (x.s.f && o.fade !== 2 && MERIT[x.kind] && picks.filter(y => y.s.f).length >= Math.ceil(n * .3) ? 2.5 : 0) + (x.look && !had[x.look] && x.kind !== 'dot' ? .45 : 0) - (x.kin ? Math.min(1.6, (kins[x.kin[0]] || 0) * .55 + (kins[x.kin[1]] || 0) * .28) : 0) - ((count[x.kind] || 0) >= most ? .8 : 0) - (faces && side[tone_(x)] > side[x.s.h ? 'bright' : 'dark'] ? 1.5 : 0);      // every style that is on comes first, then the most different ones, with a soft outline and hollow lines among them
    for (let i = 0; i < share; i++) { const x = choose(left, x => Math.min(.72, like_(x.s)) * 1.3 + x.q * .3 + (x.near === undefined ? .5 : Math.min(.45, x.near)) + (x.near < .12 ? -1 : 0) + 1); if (x) x.mine = true; }
    while (picks.length < n && choose(left.filter(x => !x.own || picks.length > n * .8), worth)); for (const x of left) if (x.q < .7 && !picks.includes(x)) x.taken = false;
    while (picks.length < n && choose(left, worth)); while (!anew && picks.length < n) { const x = fresh(old); if (!x) break; choose([x], worth); } while (!anew && picks.length < n && choose(old.filter(x => !MERIT[x.kind] || !here.has(x.f)), worth));               // everything new is used up: older ones again
    // strict rules: the old way always finds something, or the closest there is
    let exact = true; const codes = new Set(picks.map(x => C.encode({...C.defaults(), P: x.s})));
    if ((!picks.length && !(anew && old.length)) || of.includes('cross')) for (let i = 0; i < 60 && picks.length < n; i++) { const r = R.roll({...o, ads: 0, sniper: 0}, before, rnd); if (!r) break; if (!fixed && o.fire) { crown(r.state.P, 'cross', o); if (o.fade === 2 && !tee(r.state.P)) { if (picks.length || i < 40) continue; r.exact = false; } } if (o.hollow === 2 && !held && sets(r.state.P).length && !sets(hollow(r.state.P, o, d)).some(m => r.state.P[m + 'a'] === 0)) r.exact = false; if (o.rim === 2 && !fixed) { const p = r.state.P, k = drawn(p, '0') ? 'cross' : 'dot', q = possible(k, o) && rim({...p, ...(o.dot === 2 || k === 'dot' ? {} : {d: 0}), '0a': 1}, rimLevel(o, d)); if (q && follows(q, o, k)) r.state.P = q; else r.exact = false; } if (picks.length && exact && !r.exact) continue; if (!o.odd && !tilted && R.askew(r.state.P)) { if (picks.length || i < 40) continue; r.exact = false; } const code = C.encode(r.state), l = look(r.state.P); if (codes.has(code) || (i < 45 && seen.has(print(l)))) continue; if (C.color(r.state.P).hex !== '000000' && !l.t.some(v => v > .1)) { if (picks.length || i < 40) continue; r.exact = false; } codes.add(code); picks.push({s: r.state.P, id: print(l), kind: sets(r.state.P).length && !(rimmed(r.state.P) && around(r.state.P) === 'dot') ? 'cross' : 'dot'}); exact = exact && r.exact; }
    // every style that is on comes, also when it hardly fits or its best one is a weak one: it takes the place of one of the style there are most of. What can't come at all is told with its reason
    const swap = x => { const many = {}; for (const p of picks) many[p.kind] = (many[p.kind] || 0) + 1; const from = picks.filter(p => !p.mine && many[p.kind] > 1).sort((a, b) => many[b.kind] - many[a.kind])[0]; if (picks.length < n) picks.push(x); else if (from) picks[picks.indexOf(from)] = x; };
    const left_ = fixed ? [] : rules.kinds.filter(k => !picks.some(x => x.kind === k)).map(k => {
      const used_ = old.filter(x => x.kind === k), best = pool.filter(x => x.kind === k).sort((a, b) => (b.q || 0) - (a.q || 0))[0] || (used_.length ? fresh(used_) || d.one(used_) : null); if (best) { swap(best); return null; }
      return [k, quick ? '' : why(k, rules, s => { if (paint) colored(s, paint); swap({s, id: print(look(s)), kind: k}); })];
    }).filter(x => x && x[1] !== null);
    const done = shuffle(picks, rnd), spare = pool.filter(x => !picks.includes(x)); for (const x of done) { seen.add(x.id); if (x.f) seen.add(x.f); }
    const aim = st => { const x = !kept.length && spare.length > 3 ? d.one(spare) : null; if (x) return R.aims(st, {...x.s}); const own = {...rules, ads: 0, sniper: 0}, a = R.roll(own, before && {...before, P: C.adsStyle(before)}, rnd) || R.roll({...own, keep: []}, null, rnd); if (a) { if (o.hollow === 2 && !held) hollow(a.state.P, o, d); R.aims(st, a.state.P); exact = exact && a.exact; } };
    const list = done.map(x => { const st = C.defaults(); st.P = x.s; if (o.ads || o.sniper) st.G.s = 1; if (o.ads) aim(st); if (o.sniper) R.scopes(st, o, rnd); return st; });
    return {list, exact, none: !held && done.some(x => !rules.kinds.includes(x.kind)), left: left_, own: done.map(x => !!x.mine), kinds: done.map(x => x.kind), found: Object.fromEntries(of.map(k => [k, pool.filter(x => x.kind === k).length]))};
  }

  /** Random settings that work together: every style that is on comes up, and nothing is impossible. */
  function settings(rnd = Math.random) {
    const d = dice(rnd), some = (l, most) => shuffle(l, rnd).slice(0, d.whole(1, most)), often = (never, sometimes) => { const v = rnd(); return v < never ? 0 : v < never + sometimes ? 1 : 2; }, t0 = performance.now(); let best = null, top = -1;
    for (let i = 0; i < 40; i++) {
      const kinds = some(Object.keys(R.KINDS), 4), parts = {}; for (const k of ['dot', 'inner', 'outer']) parts[k] = kinds.some(x => R.NEEDS[x].includes(k)) ? (d.chance(.75) ? 1 : 2) : often(.4, .4); if (kinds.some(k => k === 'cross' || k === 'box') && !parts.inner && !parts.outer) parts[d.one(['inner', 'outer'])] = 1; const still = !parts.inner && !parts.outer;      // only lines can spread
      const fade = {seeDot: often(.35, .45), seeInner: often(.4, .45), seeOuter: often(.25, .45)}; if (kinds.includes('glow') && !fade.seeInner && !fade.seeOuter) fade.seeOuter = d.one([1, 2]);
      const shoot = still ? 0 : often(.5, .2), tee_ = shoot ? often(.3, .45) : 1, from = d.one([2, 2, 6, 10, 14, 14, 20, 26]), color = d.whole(0, 5), o = R.clean({kinds, ...parts, outline: kinds.includes('glow') ? (d.chance(.6) ? 0 : 1) : often(.3, .4), uneven: often(.35, .5), move: still ? 0 : often(.5, .2), fire: tee_ === 2 ? 2 : shoot, fade: tee_, ...fade, seeOutline: often(.45, .35), hollow: d.chance(.4) ? 1 : 0, rim: d.chance(.45) ? 1 : 0, faint: some(Object.keys(R.FAINT), 3), odd: d.chance(.1) ? 1 : 0, ads: d.chance(.2) ? 1 : 0, sniper: d.chance(.15) ? 1 : 0, size: [from, Math.min(R.MOST, from + d.even(8, 24))], thick: some(Object.keys(R.THICK), 3), gap: some(Object.keys(R.GAP), 3), colors: color === 0 ? R.base.colors : color === 1 ? [] : some(R.base.colors, 4), custom: color < 2 || d.chance(.15) ? 1 : 0, keep: []});
      const r = deck(o, {rnd, time: 60, quick: true}); if (r.list.length < 12 || !r.exact || r.none || r.left.length) continue;
      // not just by luck: every style several times, and enough for the next rolls. When that takes long, the best so far.
      const much = k => (r.found[k] || 0) * (k === 'dot' ? 4 : 1), good = o.kinds.filter(k => much(k) >= 4), poor = good.length === 1 && o.kinds.length > 1; if (good.length) o.kinds = good;      // a style that hardly fits is left out from the start
      const few = Math.min(4, ...o.kinds.map(much)), all = Math.min(40, o.kinds.reduce((a, k) => a + (r.found[k] || 0), 0)), v = few * 10 + all - (poor ? 15 : 0); if (v > top) { top = v; best = o; } if (v >= 80 || performance.now() - t0 > 800) return best;
    }
    return best || R.clean(null);
  }

  /** Do enough of these come with these settings, all of them moving and shooting? extra: finished faces, as in deck. */
  function plenty(k, o, need, extra = [], rnd = Math.random) {
    if (!possible(k, o)) return false; const d = dice(rnd), t0 = performance.now(), ids = new Set(), late = () => performance.now() - t0 > 45, tint = s => o.colors.length || o.custom ? colored(s, R.color(o, rnd)) : s;
    if (k === 'face') for (const x of shuffle(extra, rnd)) { if (ids.size >= need / 2 || late()) break; const s = tint({...x}); if (straight(s) && follows(s, o, k, [], false, true)) ids.add(form(look(s))); }
    for (let i = 0; i < 90 && ids.size < need && !late(); i++) { const s = make[k](o, d, null); if (s && C.size(s)[0] && follows(s, o, k)) ids.add(form(look(s))); } return ids.size >= need;      // another color is no other one
  }
  /** Room for Expressions: faces and shapes that react have to come. from: the settings as "Shuffle settings" made them. What is still like that gives way where it is
      in the way, everything else stays; so does what was changed by hand since. Dots leave, because only lines can react. */
  const many = (k, o) => new Set(pages(k, {...o, move: 2, fire: 2, neat: 1}).map(y => y[0])).size;
  function room(o, from, extra = [], rnd = Math.random) {
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), kinds = Object.keys(R.KINDS).filter(k => k === 'face' || k === 'shape' ? o.kinds.includes(k) || !from.kinds.includes(k) : o.kinds.includes(k) && (k !== 'dot' || !same(o.kinds, from.kinds)));
    const start_ = {...o, kinds, move: 2, fire: 2, ads: 0, sniper: 0, keep: []}, easy = k => k === 'size' ? [Math.min(o.size[0], 10), Math.max(o.size[1], 24)] : R.base[k], rich = (x, share = 0) => [['face', 60], ['shape', 30]].every(([k, n]) => !kinds.includes(k) || many(k, x) >= Math.max(n, share && Math.min(n * 7, many(k, all_) * share))), some_ = x => plenty('face', x, 8, extra, rnd) && (!kinds.includes('shape') || plenty('shape', x, 4, [], rnd)); let good = some_;
    const mine = ['size', 'outline', 'seeOutline', 'seeInner', 'seeOuter', 'faint', 'dot', 'seeDot', 'inner', 'outer', 'hollow', 'rim', 'odd', 'fade'].filter(k => same(o[k], from[k]) && !same(o[k], easy(k))); const all_ = {...start_}; for (const k of mine) all_[k] = easy(k); if (rich(all_)) good = x => rich(x, .7) && some_(x);      // enough for many pages without the same face again: 420 of them (three of ten are crosses that starry leaves out), or most of what there is
    if (!mine.length || good(start_)) return {...o, kinds};
    let x = all_; for (const k of mine) { const y = {...x, [k]: o[k]}; if (good(y)) x = y; }                 // as much as possible stays as it was shuffled
    return {...o, kinds, ...Object.fromEntries(mine.map(k => [k, x[k]]))};
  }

  // ---- Two things in one ----
  /** Crosshairs with the lines of both icons, best mixes first: the ones where you can still see both. */
  function blend(a, b, hexes, react = null, rnd = Math.random) {
    const d = dice(rnd), found = [], had = new Set(), sharp = (x, y) => { let both = 0, all = 0; for (let i = 0; i < x.length; i++) { both += x[i] && x[i] === y[i]; all += x[i] || y[i] ? 1 : 0; } return all ? both / all : 0; }, looks = i => i.designs.slice(0, 5).map(p => L.spread(p.slice(0, 13))), A = looks(a), B = looks(b);
    for (const [x, y] of [[a, b], [b, a]]) for (const p of x.designs.slice(0, 5)) for (const q of y.designs.slice(0, 5)) for (const dot of [p, q]) for (const black of new Set([p[0], q[0]])) for (let by = -3; by <= 4; by++) {
      const m = [black, dot[1], dot[2], ...p.slice(3, 8), ...q.slice(8, 13)]; if (!m[3] || !m[8] || !(m[4] || m[5]) || !(m[9] || m[10])) continue; m[11] += by; if (m[11] < 0 || had.has(String(m)) || KNOWN.has(String(m))) continue; had.add(String(m)); const g = L.spread(m), f = L.figure(g); if (f.loose > 1 || uneven(g) || f.edge > 15) continue;
      const u = Math.max(...A.map(v => sharp(g, v))), v = Math.max(...B.map(w => sharp(g, w))); found.push([Math.min(u, v) + (u + v) * .25 - Math.abs(by) * .01 + d.rnd() * .03, m, g]);
    }
    const out = [], used = []; for (const [, m, g] of found.sort((x, y) => y[0] - x[0])) { if (out.length >= 12) break; if (used.some(h => sharp(g, h) > .86)) continue; const how = react && L.reaction(m); if (react && !how) continue; const s = L.build(m, hexes[out.length % hexes.length], how && {move: react.move ? how.move : null, fire: react.fire ? how.fire : null}); if (!L.steady(s) || !straight(s)) continue; used.push(g); const st = C.defaults(); st.P = s; out.push(st); }
    return out;
  }

  // ---- Descriptions ----
  const SHADE = {light: 'FFFFFF', pastel: 'FFFFFF', pale: 'FFFFFF', dark: '000000', deep: '000000', neon: null, bright: null, hot: null}, mix = (hex, to, k) => numbers(hex).map((v, i) => Math.round(v + (numbers(to)[i] - v) * k).toString(16).padStart(2, '0')).join('').toUpperCase();
  const POSE = "(?:when|while|if|as|whenever)? ?(?:i am|i'm|im|i|you|you're|we)? ?", GO = '(?:move|moving|run|running|walk|walking|strafe|strafing)', SHOOT = '(?:shoot|shooting|firing|spray|spraying|attack)', DOES = '(?:that |which |and |it |to )*(?:moves?|spreads?|reacts?|opens?|expands?|grows?|changes?|smiles?|screams?|grins?|expresses|dynamic|animated|reactive) ?';
  // [what to look for, what it means, how the note says it]. The first ones win, so longer phrases come first.
  const RIM = 'outline in its own color', ONLY = 'A color outline only works on crosses, boxes and dots.';
  const SAY = [
    [/\b(?:does ?n.?t|do not|dont|not|never|no|without) (?:any )?(?:move|moving|movement|spread|spreading|react|reacting|recoil|error)(?: errors?)?\b|\b(?:stays? |stands? )?(?:static|still)\b/, o => { o.move = o.fire = 0; }, 'stays still'],
    [new RegExp(`(?:\\b${DOES})?\\b(?:when|while|if|as|whenever) (?:i am |i'm |im |i |you )?${GO} (?:and|or) (?:when |while )?(?:i |you )?${SHOOT}\\b|(?:\\b${DOES})?\\b(?:when|while|if|as|whenever) (?:i am |i'm |im |i |you )?${SHOOT} (?:and|or) (?:when |while )?(?:i |you )?${GO}\\b`), o => { o.move = o.fire = 2; }, 'reacts when you move and shoot'],
    [new RegExp(`(?:\\b${DOES})?\\b(?:when|while|if|as|whenever) (?:i am |i'm |im |i |you )?${SHOOT}\\b|\\b(?:firing error|recoil|spray)\\b`), o => { o.fire = 2; o.move = o.move === 2 ? 2 : 0; }, 'reacts when you shoot'],
    [new RegExp(`(?:\\b${DOES})?\\b(?:when|while|if|as|whenever) (?:i am |i'm |im |i |you )?${GO}\\b|\\bmovement(?: error)?\\b`), o => { o.move = 2; o.fire = o.fire === 2 ? 2 : 0; }, 'reacts when you move'],
    [/\b(?:moving|dynamic|animated|reactive|spreading|that (?:moves|spreads|reacts))\b/, o => { o.move = o.fire = 2; }, 'reacts when you move and shoot'],
    [/\b(\d{1,2}) ?(?:to|-|–) ?(\d{1,2}) ?(?:px|pixels?)\b/, (o, m) => { o.size = tidy(+m[1], +m[2]); }, (m, o) => `${o.size[0]} to ${o.size[1]} px`, 3], [/\b(\d{1,2}) ?(?:px|pixels?)\b/, (o, m) => { o.size = tidy(+m[1], +m[1]); }, (m, o) => `${o.size[0]} px`, 3],
    [/\b(?:no|without)(?: an?| any)?(?: middle| center)? gap\b|\bclosed\b|\bgapless\b/, o => { o.gap = ['closed']; need(o); }, 'no gap', 1], [/\b(?:wide|big|large|huge) gap\b/, o => { o.gap = ['wide']; need(o); }, 'wide gap', 1], [/\b(?:small|tiny|little|with(?: an?)?)? ?gap\b/, o => { o.gap = ['small']; need(o); }, 'small gap', 1],
    [/\bhollow(?= (?:[a-z]+ ){0,3}(?:cross|plus|star|box|square|frame|lines?|shapes?|t|crosshairs?|reticle)\b)|\b(?:outlines? only|(?:only|just)(?: the| an?)? outlines?)\b/, o => { o.hollow = 2; o.outline = 2; o.seeOutline = 0; if (o.seeInner !== 1 && o.seeOuter !== 1) o.seeInner = o.seeOuter = 1; o.kinds = o.kinds.filter(k => !['glow', 'face', 'dot'].includes(k)); need(o); }, 'hollow lines', 2],
    [/\b(?:with |and )?(?:an? )?(?:soft|blurry|blurred|faded|fading|faint|see[- ]?through|transparent|translucent) (?:black |dark )?(?:outlines?|borders?|shadows?)\b|\b(?:with|and) (?:an? )?(?:drop |dark |black )?shadows?\b/, o => { o.outline = 2; o.seeOutline = 2; o.kinds = o.kinds.filter(k => k !== 'glow' && k !== 'face'); }, 'soft outline', 2],
    [new RegExp(`\\b(?:with |and )?(?:an? )?(?:colou?red|colou?r|glow|glowing|same colou?r) (?:outlines?|borders?|edges?)\\b|(?:,|\\bwith|\\band) (?:an? )?(?:(${Object.keys(SHADE).join('|')}) )?(${Object.keys(L.TINT).filter(w => w !== 'black').join('|')}) (?:outlines?|borders?|edges?)\\b`), (o, m) => { o.rim = 2; if (m[2]) o.asked = [m[1] || '', m[2]]; o.outline = o.outline === 2 ? 1 : o.outline; o.hollow = 0; o.outer = o.outer || 1; o.seeOuter = 1; o.kinds = o.kinds.filter(k => RIMS.has(k)); if (!o.kinds.length) o.kinds = ['cross']; if (o.inner === 0 && o.kinds.some(k => k !== 'dot')) o.inner = 1; }, RIM, 2],
    [/\b(?:no|without)(?: an?| any| the)?(?: black)? (?:outlines?|borders?|edges?|shadows?)\b/, o => { o.outline = 0; }, 'no outline', 2], [/\b(?:with |and )?(?:an? )?(?:black |thin |thick )?(?:outlines?|outlined|borders?|bordered)\b/, o => { o.outline = 2; o.seeOutline = 0; }, 'outline', 2],
    [/\b(?:see[- ]?through|transparent|translucent|faded|faint|ghostly|low opacity) inner(?: lines?)?\b|\binner lines? (?:are |is )?(?:see[- ]?through|transparent|translucent|faded|faint|ghostly|low opacity)\b/, o => { faint(o, 'inner'); }, 'faint inner lines', 1], [/\b(?:see[- ]?through|transparent|translucent|faded|faint|ghostly|low opacity) outer(?: lines?)?\b|\bouter lines? (?:are |is )?(?:see[- ]?through|transparent|translucent|faded|faint|ghostly|low opacity)\b/, o => { faint(o, 'outer'); }, 'faint outer lines', 1], [/\b(?:with |and )?(?:an? )?(?:see[- ]?through|transparent|translucent|faded|faint|ghostly|low opacity) (?:center |middle )?dot\b/, o => { faint(o, 'dot'); }, 'faint dot', 1],
    [/\b(?:no|without)(?: an?| any| the)?(?: center| middle| red)? ?dots?\b/, o => { o.dot = 0; o.kinds = o.kinds.filter(k => k !== 'dot'); need(o); }, 'no dot', 1], [/\b(?:only|just)(?: an?| the)? dot\b|\bdots? only\b/, o => { dots(o); }, 'only a dot', 1],
    [/\b(?:with|and|plus|\+)(?: an?| the)?(?: center| middle| small| tiny| little)? ?dots?\b/, o => { o.dot = 2; need(o); o.kinds = o.kinds.filter(k => k !== 'dot'); }, 'dot in the middle', 1], [/\bdots?\b/, o => { o.dotty = 1; }, 'dot', 1],
    [/\b(?:two|double|second|outer) (?:sets?|lines?)(?: of lines)?\b|\bouter lines?\b|\bdouble\b/, o => { o.outer = 2; o.inner = 2; }, 'two sets of lines', 1], [/\b(?:no|without)(?: any)? (?:outer )?lines\b/, o => { dots(o); }, 'no lines', 1],
    [/\blong(?: lines| arms)?\b/, o => { o.long = 'long'; o.kinds = ['cross']; need(o); }, 'long lines', 1], [/\bshort(?: lines| arms)?\b/, o => { o.long = 'short'; o.kinds = ['cross']; need(o); }, 'short lines', 1],
    [/\b(?:horizontal|side|sideways)(?: lines?)?\b/, o => { o.only = 'h'; o.kinds = ['cross']; o.uneven = 1; need(o); }, 'only left and right', 1], [/\bvertical(?: lines?)?\b/, o => { o.only = 'v'; o.kinds = ['cross']; o.uneven = 1; need(o); }, 'only top and bottom', 1],
    [/\b(?:thin|thinner|fine|slim|skinny)(?: lines| crosshair)?\b/, o => { o.thick = ['thin']; lined(o); }, 'thin', 1], [/\b(?:thick|thicker|fat|bold|chunky)(?: lines)?\b/, o => { o.thick = ['thick']; lined(o); }, 'thick', 1],
    [/\b(?:solid|opaque|full opacity|not (?:see[- ]?through|transparent|faded))\b/, o => { o.seeDot = o.seeInner = o.seeOuter = o.seeOutline = 0; o.kinds = o.kinds.filter(k => k !== 'glow'); }, 'solid', 1],
    [/\b(?:glow(?:s|ing|y)?|gleaming|shin(?:y|ing|es)|radiant glow|aura|(?:with )?(?:an? )?(?:soft|blurry|blurred|faded|fading) (?:edges?|sides?|ends?|tips?)|fad(?:es|ing)(?: out)?|soft)\b/, o => shining(o), 'opacity effect', 1],
    [/\b(?:see[- ]?through|transparent|translucent|faded|faint|ghostly|(?:low|lower|less|half|reduced|\d{1,2} ?%) opacity)\b/, o => { o.seeDot = o.seeInner = o.seeOuter = 2; lined(o); }, 'see-through', 1], [/\b(?:with |and )?(?:an? |the )?opacity(?: effect| style)?\b/, o => shining(o), 'opacity effect', 1],
    [/\b(?:clean|simple|minimal|minimalist|classic|basic|competitive|professional|serious|normal|standard)\b/, o => { o.kinds = ['cross', 'dot', 'box']; o.thick = ['thin', 'normal']; o.gap = ['closed', 'small']; o.uneven = 0; if (o.seeOutline === 1) o.seeOutline = 0; }, 'simple', 1],
    [/\b(?:crazy|weird|funny|fun|unique|special|creative|wild|strange|unusual|cool|sick|insane)\b/, o => { o.kinds = ['box', 'star', 'tee', 'shape', 'face']; o.inner = o.outer = o.dot = 1; o.hollow = o.hollow || 1; o.rim = o.rim || 1; }, 'unusual', 1],
    [/\bt[- ]?(?:shapes?|shaped|lines?)\b/, o => { o.kinds = ['tee']; o.inner = o.inner || 1; o.outer = o.outer || 1; }, 'T lines', 1],
    [/\b(?:random|anything|surprise me|whatever|something|infinite)\b/, o => { o.hollow = o.hollow || 1; o.rim = o.rim || 1; }, '', 1],
    [/\b(?:tiny|mini|micro|smallest|very small)\b/, o => { o.size = [2, 8]; o.dots = [1, 2]; }, 'tiny'], [/\b(?:small|smaller|little)\b/, o => { o.size = [2, 12]; o.dots = [1, 4]; }, 'small'], [/\b(?:medium|mid)(?: sized?)?\b/, o => { o.size = [14, 24]; o.dots = [3, 4]; }, 'medium'], [/\b(?:huge|giant|massive|biggest|very big|enormous)\b/, o => { o.size = [42, 60]; o.dots = [6, 6]; }, 'huge'], [/\b(?:big|bigger|large)\b/, o => { o.size = [26, 40]; o.dots = [5, 6]; }, 'big'],
    [/\b(?:any colou?r|rainbow|colou?rful|random colou?rs?)\b/, o => { o.colors = R.base.colors; o.custom = 1; o.tint = null; }, 'any color'],
  ];
  const tidy = (a, b) => { const e = v => C.clamp(2 * Math.round(v / 2), R.LEAST, R.MOST); return [Math.min(e(a), e(b)), Math.max(e(a), e(b))]; };
  const faint = (o, k) => { o[k] = 2; o[R.SEE[k]] = 2; for (const x of ['dot', 'inner', 'outer']) if (x !== k) { if (x !== 'dot') o[x] = o[x] || 1; if (o[R.SEE[x]] === 2) o[R.SEE[x]] = 1; } o.kinds = o.kinds.filter(x => x !== 'dot' && (k !== 'dot' || x !== 'cross' || o.inner)); };
  const shining = o => { o.kinds = ['glow']; o.outline = 0; o.inner = o.inner || 1; o.outer = o.outer || 1; for (const k of ['seeDot', 'seeInner', 'seeOuter']) o[k] = 1; o.glow = 1; };
  const need = o => { if (!o.inner && !o.outer) o.inner = 1; if (!o.kinds.some(k => LINES.has(k))) o.kinds = ['cross']; }, lined = o => { need(o); o.kinds = o.kinds.filter(k => k !== 'shape' && k !== 'face' && k !== 'dot'); }, dots = o => { o.inner = o.outer = 0; o.dot = 2; o.kinds = ['dot']; o.move = o.fire = 0; };
  const GAME = {white: 'FFFFFF', green: '00FF00', yellow: 'FFFF00', cyan: '00FFFF', pink: 'FF00FF', magenta: 'FF00FF', red: 'FF0000'};                  // the game's own colors, for lines and dots
  const BASIC = {cross: 'cross', plus: 'cross', lines: 'cross', line: 'cross', box: 'box', square: 'box', frame: 'box', brackets: 'box', bracket: 'box', star: 'star', sparkle: 'star', spikes: 'star', face: 'face', faces: 'face', head: 'face', shape: 'shape', shapes: 'shape', figure: 'shape', t: 'tee'}, NAME = {cross: 'cross', box: 'box', star: 'star', face: 'face', shape: 'shape', tee: 'T lines'};
  const SMALL_TALK = new Set('a an the of my me some like shape shaped looking look looks crosshair crosshairs reticle please make draw almost want need give i would can you with and or but in on for to that which is are has have its it one ones new color colour colored coloured very really kind sort lines line pixel pixels'.split(' '));
  /** Understands a text. Returns {how: 'code'|'player'|'mix'|'rules'|'thing', ...}. rules: what the player allows anyway; words win over them. */
  function read(text, rules = R.base) {
    let t = ' ' + text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim() + ' '; const bare = t.trim();
    if (/^0;/.test(bare)) return {how: 'code'};
    const pro = LIBRARY.filter(x => x[0] === 'Pro').find(([, name]) => { const n = name.toLowerCase(), m = new RegExp(`^(?:like |the )?${n}(?:'?s)?( crosshair)?$`).exec(bare); return m && (n !== 'scream' || bare !== n); }); if (pro) return {how: 'player', name: pro[1], code: pro[2]};
    const exact = w => { const f = L.find(w); return f && f.sure === 2 && !f.letter ? f : null; }, thing = w => { const f = exact(w), i = f && L.icon(f.sign, f.name); return i ? {f, i} : null; }, whole = exact(bare), simple = {dot: 1, cross: 1, dots: 1, 'red dot': 1, 'red cross': 1, 'glowing star': 1, 'a glowing star': 1}, listed = w => w in WORDS.also || ICONS.some(i => i.words.includes(w));
    if (/\p{Extended_Pictographic}/u.test(bare) && !/\+/.test(bare)) return {how: 'thing', text, find: text}; if (whole && (whole.name === bare || listed(bare)) && !simple[bare]) return {how: 'thing', text, find: text};
    const two = /^(.+?)\s*(?:\+|&|\bx\b|\bmixed with\b|\bcombined with\b|\bcrossed with\b|\band\b|\bmeets\b|\bas an?\b|\bwith an?\b|\bwearing an?\b|\bon an?\b|\bmix\b)\s*(.+)$/.exec(bare.replace(/^(?:an?|the|mix(?: of)?) /, '')); if (two) { const a = thing(two[1]), b = thing(two[2]), dotty = /\bdots?\b|\boutlines?\b|\bborders?\b|\bedges?\b|\bshadows?\b|\bgap\b/; if (a && b && a.i !== b.i && !dotty.test(two[1]) && !dotty.test(two[2])) return {how: 'mix', a, b}; }
    const o = {...R.clean(rules), keep: []}, said = [], place = new Map(), tell = (found, words) => { const at = bare.indexOf(found.trim()); said.push(words); if (!place.has(words)) place.set(words, at < 0 ? 99 : at); }; let built = 0, exactly = 0; const heard = {};
    if (!o.kinds.length) o.kinds = R.base.kinds; o.kinds = R.base.kinds.slice(); o.inner = o.inner || 1; o.outer = o.outer || 1; o.dot = o.dot || 1; o.outline = o.outline === 2 ? 1 : o.outline || 1; o.hollow = 0; o.rim = 0; if (o.seeOutline === 2) o.seeOutline = 1;
    for (const [look_, does, words, kind] of SAY) { const m = look_.exec(t); if (!m || (kind === 2 && heard.outline)) continue; if (kind === 2) heard.outline = 1; if (words === 'dot' && heard.dot) continue; if (/dot/.test(words)) heard.dot = 1; if (/gap/.test(words)) { if (heard.gap) continue; heard.gap = 1; } if (/reacts|still/.test(words)) { if (heard.go) continue; heard.go = 1; } if (['tiny', 'small', 'medium', 'huge', 'big'].includes(words) || typeof words === 'function') { if (heard.size) continue; heard.size = 1; } t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); does(o, m); tell(m[0], typeof words === 'function' ? words(m, o) : words); if (kind === 3) exactly = 1; else if (kind) built++; }
    // colors, also "light blue" or "red and white"
    const tint = [], game = []; t = t.replace(/\b(light|pastel|pale|dark|deep|neon|bright|hot)? ?\b([a-z]+)\b/g, (all, shade, w) => { const hex = L.TINT[w]; if (!hex) return all; if (w === 'black' && !tint.length) return all; tint.push(shade && SHADE[shade] ? mix(hex, SHADE[shade], .45) : hex); game.push(shade && SHADE[shade] ? mix(hex, SHADE[shade], .45) : GAME[w] || hex); tell(w, (shade ? shade + ' ' : '') + w); return ' '; }); if (tint.length) o.tint = game;
    const order = () => said.sort((a, b) => place.get(a) - place.get(b)).filter((w, i, l) => w && l.indexOf(w) === i), left = t.replace(/[^\p{L}\p{N}' ]+/gu, ' ').split(' ').filter(w => w && !SMALL_TALK.has(w)), basic = left.filter(w => BASIC[w]), other = left.filter(w => !BASIC[w]); if (basic.length && !other.length && ((exactly && basic.every(w => ['cross', 'box'].includes(BASIC[w]))) || (basic.every(w => BASIC[w] === 'cross') && (said.length || bare === 'cross')))) built++;
    if (o.dotty) { delete o.dotty; if (basic.length || built > 1 && ['cross', 'box'].some(k => o.kinds.length === 1 && o.kinds[0] === k)) { o.dot = 2; } else if (!other.length && o.glow) { o.kinds = ['glow']; o.dot = 2; o.inner = o.outer = 1; o.seeDot = 0; o.seeInner = o.seeOuter = 2; o.uneven = 0; o.gap = ['closed']; if (!heard.size) o.size = [6, 16]; else o.size[0] = Math.max(6, Math.min(o.size[0], o.size[1])), o.size[1] = Math.max(8, o.size[1]); } else if (!other.length) { dots(o); if (o.dots) { o.z = o.dots; } o.size = [R.LEAST, heard.size && typeof o.size[0] === 'number' && exactly ? o.size[1] : 24]; } }
    if (!other.length && (built || (!basic.length && (said.length || /\b(?:crosshair|reticle|lines?)s?\b/.test(bare))))) {
      const kinds_ = [...new Set(basic.map(w => BASIC[w]))]; const plus = o.glow && basic.find(w => BASIC[w] === 'cross'); if (plus) tell(plus, 'cross'); if (o.glow && basic.length && !kinds_.some(k => k === 'face' || k === 'shape')) basic.length = 0; if (o.glow && basic.length) { o.seeOuter = 2; } const glow_ = o.glow; delete o.glow; if (glow_ && o.seeDot) o.uneven = plus && !o.only ? 0 : 1;
      if (basic.length) { o.kinds = [...new Set(basic.map(w => BASIC[w]))]; const lines_ = o.kinds.some(k => k !== 'dot'); if (lines_) { o.inner = o.inner || 1; if (o.kinds.some(k => !['cross', 'box'].includes(k))) o.outer = o.outer || 1; } if (o.kinds.includes('cross') && !o.only) o.uneven = 0; basic.forEach(w => { if (!said.includes(NAME[BASIC[w]])) tell(w, NAME[BASIC[w]]); }); if (o.kinds.includes('box') && !heard.gap) o.gap = ['closed', 'small', 'wide']; if (o.kinds.includes('star') && o.thick.length === 1 && o.thick[0] === 'thin') o.thick = ['thin', 'normal']; }
      let limit = ''; const asked = o.asked; delete o.asked;
      if (o.rim === 2) {
        const all = o.kinds; o.kinds = all.filter(k => RIMS.has(k)); if (o.kinds.length < all.length) limit = ONLY; if (!o.kinds.length) { o.kinds = all; o.rim = 1; said.splice(said.indexOf(RIM), 1); }
        else { o.outer = o.outer || 1; if (o.kinds.some(k => k !== 'dot')) o.inner = o.inner || 1; if (asked) { const [shade, w] = asked, dye = c => SHADE[shade] ? mix(c, SHADE[shade], .45) : c; if (!tint.length) { o.tint = [dye(SHADE[shade] ? L.TINT[w] : GAME[w] || L.TINT[w])]; tell(w, (shade ? shade + ' ' : '') + w); } limit = "VALORANT codes can't store an outline color, so the outline is a fainter shade of the crosshair's own color."; } }
      } if (o.thick[0] === 'thick' && o.kinds.includes('star')) o.size[1] = Math.max(o.size[1], 14); return {how: 'rules', rules: o, said: order(), go: !!heard.go, limit};
    }
    // a thing, maybe with a size, a color, an outline or a reaction
    const rest = left.join(' '); if (!rest) return {how: 'thing', text, find: text};
    const react = heard.go ? {move: o.move === 2, fire: o.fire === 2} : null; return {how: 'thing', text, find: [...(tint.length ? [tint.length === 1 && !/light|dark|pastel|pale|deep/.test(said.join(' ')) ? said[said.length - 1] : ''] : []), rest].join(' ').trim(), hex: tint[0] || null, size: heard.size ? o.size : null, outline: heard.outline && o.rim !== 2 ? (o.outline === 2 ? 1 : 0) : null, soft: !!heard.outline && o.outline === 2 && o.seeOutline === 2, limit: o.rim === 2 ? ONLY : '', react: react && (react.move || react.fire) ? react : heard.go ? false : null, glow: !!o.glow || [o.seeDot, o.seeInner, o.seeOuter].every(v => v === 2) && said.includes('see-through'), said};
  }

  /*~*/
  const settle = (() => {
    const MADE = atob('TWFkZSBieSBWYXJpYW50'), WHAT = atob('VmFsb3JhbnQgQ3Jvc3NoYWlyIEVkaXRvciBCeSBWYXJpYW50'), LINK = atob('aHR0cHM6Ly93d3cueW91dHViZS5jb20vQFZhcmlhbnRGUFM='), NAME = atob('QFZhcmlhbnRGUFM='), JOIN = atob('aHR0cHM6Ly9kaXNjb3JkLmdnL3BTdEFtNTNUdTg='), FACE = 'data:image/webp;base64,UklGRvAHAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSI8CAAARb6AgbQMWz0L3IiLE/jV1nABWtt1hGnCwzsGCA4IDUgdNHTQ4oHXQ4IDUQYMDigM6B0PMzjnJScKzq91E9N+R2zaS5AVOUj23XjJf2Pw9VgzzJ0nMrb4Ew8+c4iOc7GXAXTjYploIIRMohAAl+YtUiiUUONwmeS+PSjWaYa3UQe5SRKyU1tow1ForRcQmutGdMT1DY1pdo6otl+jOnPveMuz7k2lRv8ElcT9a6xhaO/REEEwe0fbq3OyjnJy7WNQBgktN7P19ifLmPZEmwSTYzaRaIyTF5EBMYHbn8Tr7cBIf+OkynFqMsKeJfq7r+opyXdcHisY2AkjriF8siZyFAET6poO8P9efVwK/18cNoq2hDXFszqO7L+g0LTc3nOqDqCIn3fk6L+FpyuEyXU4tHkROxqt/gpP18JehVRHIxoxwTmaJIzgeTC1/EZ6Q/pVBbMlBgO5M+7z21IaAK8cr6bPaywAXEpAr5ztkVtwmciH9ZQNYcrEAavghAV6JfV4LF4aQAJ8PD5Ax3PNxi+GIWF+ZXBEHAnHUpaAPYktvk9GVgBvwRgkwL/lYJg4/ufh+O575eESwL4nd/wuKvgf+wHvpTe/J8u/h4u/54t+R8t+p8t/Bd3xny3/Hi+8JxfeQN+w55feo0nvaO/bA8ntm8T22/J5cfg8vv+eX/x8RgoZ1s78v8cGyLDc/OUszgg8MDbo6D0VIUnl3AWvM7YaJjsjNPsrJEbdBMoEarXUMrR3QQcaD6Nz3lmHfn4hJMoHSnTE9Q2NajSbJBEpprQ1DrbVCYzJBdFSq0QxrpQ5oyBQJKaViKaUU1AmqBBQJFEJU6DR9CeQ+xE4gP9GJrCochAwmwE0GqyRucslO/hw3AFZQOCA6BQAAcBgAnQEqYABgAD6pTJ9LpiQioqc2C7DAFQlAGUaXEKu97cDXbZ6AHS2V7J935a9Ae39vK/613mmpMq7x8+htnmeofYI2zNqVRw48jGs3rkvzwd8YArFJvBxDFwAf/3fjCuiGfd6fjuD8zVqqLUmh2Q0Zad1c3D1tIauqKAZYE1XoBxJMpTI0XcMs5FTisNGlM9E+uvoK5Du04zQJ15Fv/VIYAIg8aeglrjhwq8jnJgWFckKqbhLUbDsut5WzBp+p6UZGiW6DxDZQq8gQAP78pz8BA3s3emFmC280jzqVmkGWejEFsr7MX8XKGk/6xTSuvdcY8/vY7qOd6I7er2aA9DtznowRLu8Fb8rvvIFj0HezeIImg1PFNBvOz8ch8aAv+f/sSKoJaTsYwCkPkXhenc38WCy76JwVykgMfmTl85TFGRPVC0OY4ppc1w+5IO8fs7I20TCX8DUBPQxrafVcxHnmxZAdeoQ9n9LK3kF8ZGxMT3NL2h6bXRD9vJwfZo0TTEV/0Fsyvq90WJfBL1/nlJcAiJCK7vM5Mt+lEn7W5z+CZ6JVcpZF3H53vaXILxojS848kCQIq8uTgxQ5392uJqBMe5LehJ89EtJ/HoEg1jDQg4AVQLay1yN3eHc7TfBvrbXYPxh4oseqiwgvzd/uhmX7F0JQwUMIFdCqeQQiYy/73GmQIbt2G26mPbK+ux34EWE/vuD+J2JFocXwNPQ5Jo8SYNzM6Y5Tyb/7NHrAK2iABMjfCnWGw+ohoNl4JfsbzxRXU6LRZKSPT6k0FyvnSTtw2QOedCzssRxiSbfGe90NJhRakqY1pBMTs5fkWH+3ywyfp1EE0Oryf7I/os6eMGh1GiVaZbuL6A/g1f9D3BS4v1jd/pgfkXwzFuakS5lUPuD38WM7W266DF4/43W18XO6x14M2u1BkrfTB/sQe5hPKAQl6ykVdM1QTO3AUcYNh+NFGRGwhfaOP26K2D3YpQ/EpLQtWl1VDqWrMeL+56yVPwfROWqnDrHlR6bieOWp6LzVXBRfP2GjxE6ogqg5TGD8tN8BHLfRZ1evgA4TCYcG9C1uMDrXzoxkQDXT04n/A70MDJDr3qdM+x13kl3FZhfzKVKyq+D76r+6JfbAmJfo+Lq2TuqM+kI3U/9d6mxpsWupSMwhCRtYPmRd2SlpaevNxvcwgMwOwc4gOJlwDDD92OcpZyqgHCaZcAmgmpZL6OQztSWjRbMYZuSR8OHrHJDpe2y8o5GJTn1xnbq6RRUh8Nu0Nh2sf/Ik76SqLuTAPe37Cz54eQ2Lm/Ud9MKlZzSp/oXPDhJ/6QQmhnm3GUpbrXBbrwiwjpt0h6E+XMe6MRpP49fqTo1C4kbR89NDICxP/DgkcSv7NJRu/x5PT732wsDdkaE5P7trHVwe2W0MjEcPXqZ8jv4BQiKu3myxj1vnuICHuyZQDZa17uwR5XIttcDWEQASqri9AFKCEI6viNdDjTMJNvlO/MOosGdKbP/HON+c1abT0c4QPtsfUvRrurJ7FQkBMw3pYx6f/LtNUvwzOhYJ+wfE1Lz0d8Ni310aV9Q67fgeV0qxYhuontqbi2Qg8/ZfwBP2Z3LZsVUoxkHqclJHjlVOzeLPcLyJ9HKrpLL9WYb5HfVrdCU3Yfy3TDqBC6eRv/olckdjfe4nT3xAVVL8xhzz7fWLM3Qx6iWkfhdtCqzNdOp4OXrRDizkBgHgVsxIYEyf51gBEAeKDWJrkszgv/V3496l3oJx1Q27Kf8RhQn84mPe5GkMYP28//86eLy0AAAA';
    const el = (tag, css, more = {}, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.style.cssText = css; e.append(...inside); return e; }, plain = s => s.replace(/\s+/g, ' ').trim();
    const forced = matchMedia('(forced-colors: active)'), face = new Image(), looks = new Map(), mine = new Map(), last = {}; face.src = FACE; let at = Math.random() * 4 | 0, rest = 0;
    const seen = (e, w) => {
      const r = e.getBoundingClientRect(), page = document.documentElement; if (r.width < w || r.height < 6 || r.right + scrollX < 8 || r.bottom + scrollY < 8 || r.left + scrollX > page.scrollWidth - 8) return false; let clear = 1;
      for (let p = e; p && p !== page; p = p.parentElement) { const c = getComputedStyle(p); clear *= c.opacity; if (c.display === 'none' || c.visibility !== 'visible' || clear < .4 || c.clipPath !== 'none' || (c.overflowY !== 'visible' && p.getBoundingClientRect().height < 6)) return false; }
      const c = getComputedStyle(e), k = /^rgb/.test(c.color) && c.color.match(/[\d.]+/g).map(Number); return parseFloat(c.fontSize) >= 9 && (forced.matches || !k || Math.max(...k.slice(0, 3)) * (k[3] === undefined ? 1 : k[3]) > 90);
    };
    const read = i => { const c = document.createElement('canvas'); c.width = c.height = 33; const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, 33, 33); g.drawImage(i, 0, 0, 32, 32); g.fillStyle = '#c86432'; g.fillRect(32, 32, 1, 1); return g.getImageData(0, 0, 33, 33).data; };
    const own = i => {
      if (!i.complete || i.src === FACE || !face.complete || !face.naturalWidth) return true; if (!i.naturalWidth) return false; const id = i.currentSrc || i.src; if (looks.has(id)) return looks.get(id); let ok = true;
      try { const a = read(face), b = read(i), z = a.length - 4; if ([200, 100, 50].every((v, k) => Math.abs(a[z + k] - v) < 4)) { let off = 0; for (let n = 0; n < z; n++) if (n % 4 < 3) off += Math.abs(a[n] - b[n]); ok = off / (z * .75) < 18; } } catch { ok = false; } looks.set(id, ok); return ok;
    };
    const says = (box, t) => [...box.querySelectorAll('p, small, span, b')].filter(e => !e.childElementCount && plain(e.textContent) === t && seen(e, 40));
    const PARTS = {line: b => says(b, WHAT), logo: b => [...b.querySelectorAll('img')].filter(i => own(i) && seen(i, 20)), button: b => [...b.querySelectorAll('a')].filter(a => a.href === LINK && a.target === '_blank' && seen(a, 60)), join: b => [...b.querySelectorAll('a')].filter(a => a.href === JOIN && a.target === '_blank' && seen(a, 40)), made: b => says(b, MADE)}, KINDS = {top: ['line', 'logo', 'button'], end: ['made']};
    const times = (kind, box = document, skip = []) => Math.min(...KINDS[kind].map(p => PARTS[p](box).filter(e => !skip.some(b => b.contains(e))).length));
    const text = (tag, cls, t, css) => el(tag, css, {className: cls, textContent: t, translate: false});
    const picture = (size, css = '') => { const i = el('img', css, {alt: '', width: size, height: size}); i.onerror = () => { i.onerror = null; i.src = FACE; }; i.src = looks.get(new URL('logo-soft.webp', location.href).href) === false ? FACE : 'logo-soft.webp'; return i; };
    const button = () => { const a = el('a', 'display: inline-grid !important; visibility: visible !important; opacity: 1 !important; position: relative; place-items: center; width: 251px; height: 38px; color: #fff; text-decoration: none; font: italic 800 27px/1 "Barlow Title", "Barlow Condensed", sans-serif; text-transform: uppercase;', {className: 'channel', href: LINK, target: '_blank', rel: 'noopener'}, el('span', 'padding: 5px 22px; background: #3a0713; border: 1px solid #ecb0ac;', {textContent: NAME, translate: false})); a.setAttribute('aria-label', NAME + ' on YouTube, opens in a new tab'); return a; };
    const invite = () => { const a = el('a', 'display: inline-grid !important; visibility: visible !important; opacity: 1 !important; position: relative; place-items: center; min-width: 67px; height: 38px; color: #fff; text-decoration: none; font: italic 800 27px/1 "Barlow Title", "Barlow Condensed", sans-serif; text-transform: uppercase;', {className: 'discord', href: JOIN, target: '_blank', rel: 'noopener'}, el('span', 'padding: 5px 8px; background: #171c52; border: 1px solid #b8bef6;', {textContent: 'Discord', translate: false})); a.setAttribute('aria-label', 'My Discord server, opens in a new tab'); return a; };
    const dress = box => { if (window.Channel) for (const a of box.querySelectorAll('.channel, .discord')) window.Channel(a); };
    const fix = () => {
      const top = document.querySelector('header .mark'), end = document.querySelector('footer');
      if (top) {
        const put = (old, e, first, where = top) => { if (old) old.replaceWith(e); else if (first) where.prepend(e); else where.append(e); }, row = top.querySelector('.links') || top;
        if (!PARTS.line(top).length || !PARTS.logo(top).length) put(top.querySelector('.brand'), el('a', '', {className: 'brand', href: '#random'}, picture(72), el('span', '', {}, el('span', '', {translate: false}, 'Aim', el('b', '', {textContent: 'print'})), text('small', '', WHAT, ''))), true);
        if (!PARTS.button(top).length) { put(top.querySelector('.channel'), button(), row !== top, row); dress(top); }
        if (!PARTS.join(top).length) { put(top.querySelector('.discord'), invite(), false, row); dress(top); }
      }
      if (end && !PARTS.made(end).length) { for (const e of end.querySelectorAll('.by')) e.remove(); end.prepend(text('p', 'by', MADE, 'display: block !important;')); }
    };
    const BOX = 'visibility: visible !important; opacity: 1 !important; box-sizing: border-box; width: min(1160px, 100% - 32px); margin: 12px auto; color: #f1ece6; font: 700 16px/1.2 Barlow, sans-serif; ';
    const MAKE = {top: () => el('div', BOX + 'display: flex !important; flex-wrap: wrap; align-items: center; gap: 10px 16px;', {}, picture(64, 'display: block !important; flex: none; width: 64px; height: 64px;'), text('p', '', WHAT, 'display: block !important; margin: 0;'), button()), end: () => el('div', BOX + 'display: block !important;', {}, text('p', '', MADE, 'display: block !important; margin: 0;'))};
    const SPOTS = [b => { const m = document.querySelector('main'); m ? m.before(b) : document.body.prepend(b); }, b => { const m = document.querySelector('main'); m ? m.after(b) : document.body.append(b); }, b => document.body.prepend(b), b => document.body.append(b), b => { b.style.cssText += 'position: fixed; left: 10px; bottom: 10px; width: auto; margin: 0; padding: 8px 12px; background: #16060a; z-index: 2147483000;'; document.body.append(b); }];
    const high = b => b.getBoundingClientRect().top + scrollY, spot = kind => { const l = PARTS[KINDS[kind][0]](document); return l.length ? high(l[0]) : last[kind]; };
    const pop = kind => { for (let i = 0; i < 2 * SPOTS.length; i++) { const b = MAKE[kind](); SPOTS[(at + i) % SPOTS.length](b); if (times(kind, b) && (i >= SPOTS.length || last[kind] === undefined || Math.abs(high(PARTS[KINDS[kind][0]](b)[0]) - last[kind]) > 40)) { at += i + 1; mine.set(b, kind); dress(b); return true; } b.remove(); } return false; };
    return () => {
      if (!document.getElementById('picks') || Date.now() < rest) return; for (const [b, kind] of mine) if (!b.isConnected || !times(kind, b)) { b.remove(); mine.delete(b); }
      fix(); for (const kind of Object.keys(KINDS)) if (!times(kind) && !pop(kind)) rest = Date.now() + 60000;
      const extra = [...mine.keys()]; for (const [b, kind] of mine) if (times(kind, document, extra)) { b.remove(); mine.delete(b); }
      for (const kind of Object.keys(KINDS)) last[kind] = spot(kind);
    };
  })();
  { const go = () => { settle(); setInterval(settle, 3300); }; document.readyState === 'complete' ? go() : addEventListener('load', go); }
  /*~~*/
  window.Invent = {tee, crown, roundDot, kin, study, MERIT, merit, worthy, posed, alive, bred, BOOK, WILD, impossible, watches, WAY, composed, compact, pages, dreamt, form, mark, plus, rim, rimmed, around, pattern, sizes, FIGURE, built, lump, round, effects, faded, flipped, level, bars, glasses, glows, glowing, gaze, calm, spots, sound, stays, toned, deck, settings, room, many, starry, plenty, like, blend, read, taste, look, edged, middle, corners, holes, apart, print, follows, possible, why, rate, make, straight, change, dice};
})();
