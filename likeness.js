/* Made by Variant. Valorant Crosshair Editor By Variant. https://www.youtube.com/@VariantFPS */
/* Makes crosshairs that look like a word or a picture. Needs core.js, words.js and icons.js.
   Words become pictures through the device's own emoji. Nothing is sent anywhere. The crosshairs come from the collection in icons.js. */
(function () {
  'use strict';
  const C = window.Crosshair, FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif', SIDE = 128;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ---- From a word to a picture ----
  const TINT = {red: 'FF2020', orange: 'FF8A00', yellow: 'FFE600', gold: 'FFC400', green: '20E030', lime: '9CFF00', blue: '2F7BFF', cyan: '00F0FF', teal: '00C8B0', purple: 'A040FF', violet: 'A040FF', pink: 'FF6AC8', magenta: 'FF00FF', white: 'FFFFFF', black: '101010', brown: 'A0642C', gray: 'A8A8A8', grey: 'A8A8A8', silver: 'D0D0D8'};
  const FILLER = new Set('a an the of my me some like shape shaped looking look looks crosshair crosshairs please make draw almost small big tiny'.split(' '));
  const single = w => w.length > 3 && /[^s]s$/.test(w) ? w.replace(/(ch|sh|x|ss|o)es$/, '$1').replace(/ies$/, 'y').replace(/s$/, '') : w;
  function apart(a, b, most) {                                                // how many letters differ, for typing mistakes
    if (Math.abs(a.length - b.length) > most) return 9;
    let row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
    return row[b.length];
  }
  const own = new Map(ICONS.flatMap(i => i.words.map(w => [w, i])));
  const ALSO = {...Object.fromEntries(Object.entries(WORDS.also).map(([k, v]) => [k.split(' ').map(single).join(' '), v])), ...WORDS.also};
  /** The best picture for a text: {sign, tint, name, sure}. sure: 2 found, 1 close, 0 only a letter. */
  function find(text) {
    const typed = /\p{Extended_Pictographic}\uFE0F?/u.exec(text); if (typed) return {sign: typed[0], tint: null, name: typed[0], sure: 2};
    const mark = own.get(text.trim()); if (mark && /^[^\p{L}\p{N}]+$/u.test(text.trim())) return {sign: mark.signs[0] || '', tint: null, name: text.trim(), sure: 2};
    const all = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N} ]+/gu, ' ').split(' ').filter(Boolean), some = all.filter(w => !FILLER.has(w)), raw = some.length ? some : all, use = raw.map(single);
    const tint = use.filter(w => TINT[w]).pop(), rest = use.filter(w => !TINT[w]), hex = tint ? TINT[tint] : null, tries = [all.join(' '), raw.join(' '), use.join(' '), raw.filter(w => !TINT[w]).join(' '), rest.join(' ')];
    if (!use.length) return null;
    if (!rest.length && !tries.some(t => ALSO[t])) return {sign: '\u26AA', tint: hex, name: 'circle', sure: 2};
    // the picture next to it: the word's own emoji when it belongs to the same icon (a train, not the bike that shares its icon)
    for (const p of tries) if (own.has(p)) { const i = own.get(p), s = ALSO[p]; return {sign: s && icon(s) === i && drawable(s) ? s : i.signs[0] || '', tint: hex, name: p, sure: 2}; }
    for (const p of tries) if (ALSO[p] && drawable(ALSO[p])) return {sign: ALSO[p], tint: hex, name: p, sure: 2};
    for (const w of [...rest].reverse()) if (ALSO[w] && rest.length > 1 && drawable(ALSO[w])) return {sign: ALSO[w], tint: hex, name: w, sure: 2};
    const near = w => w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0;
    const rate = name => {
      const have = name.split(' '); let hits = 0;
      for (const w of use) hits += have.includes(w) ? 1 : w.length > 3 && have.some(h => h.startsWith(w)) ? .8 : near(w) && have.some(h => h.length > 3 && apart(w, h, near(w)) <= near(w)) ? .7 : w.length > 3 && have.some(h => h.length > 3 && w.startsWith(h)) ? .5 : 0;
      return hits && hits * 10 - have.length * .3;
    };
    const list = [...Object.entries(ALSO).map(([n, s]) => [s, n]), ...WORDS.names].map(([s, n]) => [rate(n), s, n]).filter(x => x[0] > 0 && rest.some(w => x[2].split(' ').some(h => h === w || h.startsWith(w.slice(0, 3)) || apart(w, h, near(w)) <= near(w)))).sort((a, b) => b[0] - a[0]);
    for (const [score, sign, name] of list.slice(0, 5)) if (drawable(sign)) return {sign, tint: hex, name, sure: score > 9 * rest.length - 3 ? 2 : 1};
    return {sign: [...rest[0]][0].toUpperCase(), tint: hex, name: [...rest[0]][0].toUpperCase(), sure: 0, letter: true};
  }

  function glyph(sign, letter) {
    const cv = canvas(SIDE * 1.5, SIDE * 1.5), g = cv.getContext('2d', {willReadFrequently: true}); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = letter ? '#fff' : '#000';
    g.font = letter ? `800 ${SIDE}px "Barlow Condensed", sans-serif` : `${SIDE * .9}px ${FONT}`; g.fillText(letter ? sign : sign.replace(/\uFE0F?$/, '\uFE0F'), SIDE * .75, SIDE * .78); return cv;
  }
  const print = cv => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let a = 0, b = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { a++; b = (b * 31 + i) | 0; } return a ? a + ':' + b : ''; };
  let missing = null;
  /** False when this device has no picture for the sign (it draws nothing or an empty box). */
  function drawable(sign) { if (missing === null) missing = print(glyph('\u{1FAFF}')); const p = print(glyph(sign)); return !!p && p !== missing; }

  // ---- From a picture to a shape: {w, h, rgb, a}, cut to its edges ----
  function cut(cv) {
    const {width: W, height: H} = cv, d = cv.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[4 * (y * W + x) + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) return null;
    const c = canvas(x1 - x0 + 1, y1 - y0 + 1); c.getContext('2d').drawImage(cv, -x0, -y0); return c;
  }
  const FLOOR = 28;
  /** Takes the background away: everything that is connected to the edge and has nearly the same color.
      The result's .whole is the same picture with its holes filled: white in the middle can be a hole (donut) or a part (football). */
  function lift(img) {
    const k = Math.min(1, 160 / Math.max(img.width, img.height)), W = Math.max(1, Math.round(img.width * k)), H = Math.max(1, Math.round(img.height * k)), cv = canvas(W, H), g = cv.getContext('2d', {willReadFrequently: true});
    g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, W, H); const im = g.getImageData(0, 0, W, H), d = im.data, N = W * H; let clear = 0; for (let i = 0; i < N; i++) if (d[4 * i + 3] < 60) clear++;
    if (clear > N * .03) return cut(cv);
    const far = (i, r, gr, b) => Math.hypot(d[4 * i] - r, d[4 * i + 1] - gr, d[4 * i + 2] - b), out = new Uint8Array(N), todo = [], edge = [];
    for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) edge.push(y * W, y * W + W - 1);
    const mid = c => edge.map(i => d[4 * i + c]).sort((a, b) => a - b)[edge.length >> 1], [r, gr, b] = [mid(0), mid(1), mid(2)];
    // how much the edge itself varies tells how different a background pixel may be
    const off = edge.map(i => far(i, r, gr, b)).sort((x, y) => x - y), near = Math.min(90, Math.max(FLOOR, off[Math.floor(edge.length * .8)] * 1.6 + 16));
    for (const i of edge) if (!out[i] && far(i, r, gr, b) < near) { out[i] = 1; todo.push(i); }
    while (todo.length) { const i = todo.pop(), x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !out[j] && far(j, r, gr, b) < near && far(j, d[4 * i], d[4 * i + 1], d[4 * i + 2]) < 24) { out[j] = 1; todo.push(j); } }
    const solid = out.slice(); let left = 0, holes = 0, busy = false; for (let i = 0; i < N; i++) if (!out[i]) { left++; if (far(i, r, gr, b) < near * .7) holes++; }
    if (holes < left * .7) for (let i = 0; i < N; i++) if (!out[i] && far(i, r, gr, b) < near * .7) { out[i] = 1; left--; }
    if (left > N * .8 || left < N * .01) { busy = true;                                     // a busy background: keep the colors that the middle has and the edge doesn't
      const bin = i => (d[4 * i] >> 5) * 64 + (d[4 * i + 1] >> 5) * 8 + (d[4 * i + 2] >> 5), rim = new Float32Array(512), core = new Float32Array(512); let a = 0, c = 0;
      for (let i = 0; i < N; i++) { const x = (i % W + .5) / W - .5, y = (Math.floor(i / W) + .5) / H - .5; if (Math.max(Math.abs(x), Math.abs(y)) > .4) { rim[bin(i)]++; a++; } else if (Math.hypot(x, y) < .28) { core[bin(i)]++; c++; } }
      left = 0; for (let i = 0; i < N; i++) { const x = (i % W + .5) / W - .5, y = (Math.floor(i / W) + .5) / H - .5; out[i] = core[bin(i)] / c > 1.3 * rim[bin(i)] / a && Math.hypot(x, y) < .5 ? 0 : 1; left += !out[i]; }
      if (left < N * .02) for (let i = 0; i < N; i++) out[i] = Math.hypot((i % W + .5) / W - .5, (Math.floor(i / W) + .5) / H - .5) < .45 ? 0 : 1;
    }
    // only the biggest pieces
    const id = new Int32Array(N), size = [0]; for (let s = 0; s < N; s++) if (!out[s] && !id[s]) { const n = size.push(0) - 1; id[s] = n; todo.push(s); while (todo.length) { const i = todo.pop(), x = i % W; size[n]++; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !out[j] && !id[j]) { id[j] = n; todo.push(j); } } }
    const most = Math.max(...size); for (let i = 0; i < N; i++) if (out[i] || size[id[i]] < most * .015) d[4 * i + 3] = 0;
    g.putImageData(im, 0, 0); const done = cut(cv);
    if (done && !busy) { let more = 0; for (let i = 0; i < N; i++) if (!solid[i] && !d[4 * i + 3]) { d[4 * i + 3] = 255; more++; } if (more > N * .004) { g.putImageData(im, 0, 0); done.whole = cut(cv); } }
    return done;
  }
  function turn(cv, degrees) { if (!degrees) return cv; const s = Math.ceil(Math.hypot(cv.width, cv.height)), c = canvas(s, s), g = c.getContext('2d'); g.translate(s / 2, s / 2); g.rotate(degrees * Math.PI / 180); g.drawImage(cv, -cv.width / 2, -cv.height / 2); return cut(c); }

  /** The colors a shape has most of, the best one first: ['DD2E44', ...]. */
  function colors(cv) {
    const d = cv.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, cv.width, cv.height).data, bins = Array.from({length: 14}, () => [0, 0, 0, 0, 0]);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue; const [r, g, b] = [d[i], d[i + 1], d[i + 2]], hi = Math.max(r, g, b), lo = Math.min(r, g, b), s = hi ? (hi - lo) / hi : 0;
      const h = hi === lo ? 0 : hi === r ? ((g - b) / (hi - lo) + 6) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4, q = bins[hi < 60 ? 13 : s < .22 ? 12 : Math.round(h * 2) % 12], w = hi < 60 ? .35 : .5 + s;
      q[0] += w; q[1] += r * w; q[2] += g * w; q[3] += b * w; q[4]++;
    }
    const all = bins.reduce((a, q) => a + q[0], 0);
    if (!(all > 0)) return ['FFFFFF']; const least = Math.min(all * .12, Math.max(...bins.map(q => q[0])) * .999);       // many colors and none of them big: the biggest one
    const top = bins.filter(q => q[0] > least).sort((a, b) => b[0] - a[0]).slice(0, 2).filter((q, i) => !i || q[1] + q[2] + q[3] > q[0] * 300);       // a dark second color would hardly be seen
    return top.map(q => {
      let c = [q[1], q[2], q[3]].map(v => v / q[0]); const hi = Math.max(...c), k = hi < 60 ? 1 : Math.min(1.35, 245 / hi); c = c.map(v => C.clamp(Math.round(v * k), 0, 255)); return c.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
    });
  }

  // the color people expect, where the emoji's biggest color is something else
  const PAINT = {'🍳': 'FFF1C4', '🐝': 'FFC81E', '🥚': 'FFF1E0', '🐼': 'F4F4F4', '🐧': 'DDE6F2', shuriken: 'D8DCE4', 'throwing star': 'D8DCE4', 'ninja star': 'D8DCE4', pikachu: 'FFD21E', reticle: 'FF3040', scope: 'FF3040', 'sniper scope': 'FF3040', arrow: 'FF4655'};
  const paint = (sign, name) => PAINT[name] || PAINT[(sign || '').replace(/\uFE0F/g, '')] || null;
  // ---- From a picture to designs of the collection (icons.js) ----
  // Copying a picture pixel by pixel gives lumps: the game only has two sets of straight bars and a dot. So every result is one of the
  // designs in the collection: the ones made for this thing, or else the ones that come closest to its shape and colors.
  const SOLID = [0, .5, 1, .3, .4, .5, .6, .7, .8, .9];
  // What a pixel can be: 0 empty, 1 color, 2 black, 3 faint color, 4 faint color on black. Faint on faint adds up.
  /** Draws a design into g, size x size pixels, stacked the way the game does it. Returns how far it sticks out. */
  function raster(p, size, g) {
    const H = size / 2, o = p[0], all = [p[1] && p[2], p[3] && p[7], p[8] && p[12]].every(a => !a || a === 2), t = all ? null : new Float32Array(g.length), k = all ? null : new Float32Array(g.length); let over = -H; g.fill(0);
    const box = (x, y, w, h, c, a = 1) => { const x0 = Math.max(0, x + H), y0 = Math.max(0, y + H), x1 = Math.min(size, x + w + H), y1 = Math.min(size, y + h + H); for (let j = y0; j < y1; j++) for (let i = j * size + x0, e = j * size + x1; i < e; i++) if (all) g[i] = c; else { t[i] *= 1 - a; k[i] *= 1 - a; if (c === 2) k[i] += a; else t[i] += a; } };
    const bar = (x, y, w, h, a) => { if (!w || !h || (!a && !o)) return; over = Math.max(over, -x - H + o, -y - H + o, x + w - H + o, y + h - H + o); if (o) { box(x - o, y - o, w + 2 * o, o, 2); box(x - o, y + h, w + 2 * o, o, 2); box(x - o, y, o, h, 2); box(x + w, y, o, h, 2); } if (a) box(x, y, w, h, 1, SOLID[a]); };
    const set = n => { const t = p[n], l = p[n + 1], v = p[n + 2], f = p[n + 3], a = p[n + 4], b = -Math.ceil(t / 2), d = t % 2; if (!t) return; bar(f, b, l, t, a); bar(-f - l - d, b, l, t, a); const down = () => bar(b, f, t, v, a), up = () => bar(b, -f - v - d, t, v, a); if (n === 3) { up(); down(); } else { down(); up(); } };      // like core.js: the bottom inner and the top outer line lie in front
    set(3); if (p[1]) bar(-Math.ceil(p[1] / 2), -Math.ceil(p[1] / 2), p[1], p[1], p[2]); set(8); if (!all) for (let i = 0; i < g.length; i++) { const a = t[i], b = k[i]; g[i] = a + b < .1 ? 0 : a >= .1 && b >= .1 ? 4 : b >= .1 ? 2 : a >= .75 ? 1 : 3; } return over;
  }
  const BACK = [123, 136, 148], numbers = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)), light = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
  const unlike = (a, b) => { const y = light(a) - light(b), u = a[0] - b[0] - y, v = a[2] - b[2] - y; return Math.min(1, Math.sqrt(1.6 * y * y + .7 * u * u + .7 * v * v) / 170); };

  /** The picture as size x size game pixels, with a price for everything a pixel can be. ring: with a black line around it, like a sticker. */
  function sample(cv, size, hex, ring) {
    const N = size * size, fit = size - (ring ? 2 : 0), k = fit / Math.max(cv.width, cv.height), d = cv.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, cv.width, cv.height).data, sum = [0, 1, 2, 3].map(() => new Float32Array(N));
    const x0 = (size - cv.width * k) / 2, y0 = (size - cv.height * k) / 2, steps = Math.max(1, Math.ceil(k * 2)), part = k * k / steps / steps;
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const i = 4 * (y * cv.width + x), a = d[i + 3] / 255; if (a < .1) continue; for (let u = 0; u < steps; u++) for (let v = 0; v < steps; v++) { const X = Math.floor(x0 + (x + (v + .5) / steps) * k), Y = Math.floor(y0 + (y + (u + .5) / steps) * k); if (X < 0 || Y < 0 || X >= size || Y >= size) continue; const j = Y * size + X, w = a * part; sum[0][j] += d[i] * w; sum[1][j] += d[i + 1] * w; sum[2][j] += d[i + 2] * w; sum[3][j] += w; } }
    const main = numbers(hex), mix = (a, b) => a.map((v, i) => (v + b[i]) / 2), look = [BACK, main, [0, 0, 0], mix(main, BACK), mix(main, [0, 0, 0])];
    const thick = sum[3].filter(v => v > .05).sort(), most = thick.length ? thick[Math.floor(thick.length * .8)] : 1, more = most < .8 ? Math.min(5, 1.5 / most) : 1;              // thin lines count as whole pixels
    const full = sum[3].map(a => Math.min(1, a * more)), price = [0, 1, 2, 3, 4].map(() => new Float32Array(N)); let nothing = 0;
    const tone = full.map((v, i) => { const a = sum[3][i]; return a > .02 ? light([sum[0][i] / a, sum[1][i] / a, sum[2][i] / a]) : 0; });
    for (let i = 0; i < N; i++) {
      const x = i % size, y = (i - x) / size, f = full[i], a = sum[3][i], c = a > .02 ? [sum[0][i] / a, sum[1][i] / a, sum[2][i] / a] : BACK; let near = 0;
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < size && Y < size && full[Y * size + X] > .5) near = 1; }
      let around = 0, n = 0; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < size && Y < size && full[Y * size + X] > .5) { around += tone[Y * size + X]; n++; } }
      const w = 1 + (f > .5 && n ? 2 * Math.min(1, Math.abs(tone[i] - around / n) / 80) : 0), dark = light(c) < 62 && light(main) > 90, edge = ring && near && f < .5, out = [edge ? .45 : 0, 1, edge ? 0 : near ? .4 : .95, .7, 1], into = look.map((l, s) => s ? unlike(c, l) : dark ? .4 : .85);
      for (let s = 0; s < 5; s++) price[s][i] = (f * into[s] + (1 - f) * out[s]) * w; nothing += price[0][i];
    }
    return {price, nothing: nothing || 1};
  }
  const across = p => Math.max(...C.size(build(p, 'FFFFFF')));
  /** All designs, the ones that come closest to the picture first: [[distance, design, icon], ...]. */
  function rank(cv, hex) {
    const maps = {}, out = [];
    for (const icon of ICONS) for (const [n, p] of icon.designs.entries()) {
      const size = across(p), key = size + '-' + !!p[0], t = maps[key] || (maps[key] = sample(cv, size, hex, !!p[0])), g = new Uint8Array(size * size); let bad = 0;
      raster(p, size, g); for (let i = 0; i < g.length; i++) bad += t.price[g[i]][i]; out.push([bad / t.nothing + n * .01 + (icon.hint ? .05 : 0), p, icon]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  }

  // ---- What is in the picture? The emoji of the collection that looks most like it. ----
  const SMALL = 24, CELL = 6, HALF_SIDE = SMALL / 2;
  /** What a picture looks like, in numbers: where it is, its colors, its lines, how wide it is. Null when nothing is visible. */
  function traits(d, W, H) {
    let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null; const w = x1 - x0 + 1, h = y1 - y0 + 1, k = SMALL / Math.max(w, h), X0 = (SMALL - w * k) / 2, Y0 = (SMALL - h * k) / 2, N = SMALL * SMALL, px = new Float32Array(N * 4), n = new Float32Array(N), steps = Math.max(1, Math.ceil(k * 1.5));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = 4 * ((y + y0) * W + x + x0), a = d[i + 3] / 255; for (let u = 0; u < steps; u++) for (let v = 0; v < steps; v++) { const j = Math.min(SMALL - 1, Math.floor(Y0 + (y + (u + .5) / steps) * k)) * SMALL + Math.min(SMALL - 1, Math.floor(X0 + (x + (v + .5) / steps) * k)); n[j]++; px[4 * j] += d[i] * a; px[4 * j + 1] += d[i + 1] * a; px[4 * j + 2] += d[i + 2] * a; px[4 * j + 3] += a; } }
    for (let j = 0; j < N; j++) { const a = px[4 * j + 3]; if (a) for (let c = 0; c < 3; c++) px[4 * j + c] /= a; if (n[j]) px[4 * j + 3] = a / n[j]; }
    // coarse map: 12 x 12
    const M = HALF_SIDE * HALF_SIDE, mask = new Float32Array(M), rgb = new Float32Array(M * 3); for (let y = 0; y < SMALL; y++) for (let x = 0; x < SMALL; x++) { const j = y * SMALL + x, m = (y >> 1) * HALF_SIDE + (x >> 1), a = px[4 * j + 3]; mask[m] += a / 4; for (let c = 0; c < 3; c++) rgb[3 * m + c] += px[4 * j + c] * a / 4; }
    for (let m = 0; m < M; m++) if (mask[m]) for (let c = 0; c < 3; c++) rgb[3 * m + c] /= mask[m];
    // lines: which way the edges run in 4 x 4 fields, once for the outline and once for light and dark inside
    const lines = (f, inside) => { const out = new Float32Array(128); for (let y = 1; y < SMALL - 1; y++) for (let x = 1; x < SMALL - 1; x++) { const j = y * SMALL + x; if (inside && Math.min(px[4 * (j - 1) + 3], px[4 * (j + 1) + 3], px[4 * (j - SMALL) + 3], px[4 * (j + SMALL) + 3]) < .5) continue; const gx = f(j + 1) - f(j - 1), gy = f(j + SMALL) - f(j - SMALL), g = Math.hypot(gx, gy); if (g < .02) continue; const o = (Math.atan2(gy, gx) / Math.PI + 1) * 4 % 8, p = Math.floor(o), at = Math.floor(y / CELL) * 32 + Math.floor(x / CELL) * 8, q = Math.sqrt(g); out[at + p] += q * (1 - o + p); out[at + (p + 1) % 8] += q * (o - p); } const len = Math.hypot(...out); if (len) for (let i = 0; i < 128; i++) out[i] /= len; out.len = len; return out; };
    const tone = j => light([px[4 * j], px[4 * j + 1], px[4 * j + 2]]) / 255, hist = new Float32Array(10); let all = 0;
    for (let j = 0; j < N; j++) { const a = px[4 * j + 3]; if (a < .5) continue; all++; const r = px[4 * j], g = px[4 * j + 1], b = px[4 * j + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b), s = hi ? (hi - lo) / hi : 0; if (hi < 70) { hist[9]++; continue; } if (s < .2) { hist[hi > 190 ? 8 : 7]++; continue; } const t = (hi === r ? ((g - b) / (hi - lo) + 6) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4) * 7 / 6, p = Math.floor(t); hist[p % 7] += 1 - t + p; hist[(p + 1) % 7] += t - p; }
    for (let i = 0; i < 10; i++) hist[i] /= all || 1; return {mask, rgb, edge: lines(j => px[4 * j + 3], false), inner: lines(tone, true), hist, wide: Math.log(w / h)};
  }
  const cosine = (a, b) => { if (!a.len && !b.len) return 0; if (!a.len || !b.len) return .8; let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return 1 - s; };
  /** How different two pictures are, in six ways: place, color by place, outline, lines inside, colors, width. */
  function parts(a, b) {
    let gap = 0, all = 0, both = 0, off = 0; for (let m = 0; m < a.mask.length; m++) { const u = a.mask[m], v = b.mask[m], lo = Math.min(u, v); all += Math.max(u, v); gap += Math.abs(u - v); if (lo > .1) { both += lo; off += lo * unlike([a.rgb[3 * m], a.rgb[3 * m + 1], a.rgb[3 * m + 2]], [b.rgb[3 * m], b.rgb[3 * m + 1], b.rgb[3 * m + 2]]); } }
    let hist = 0; for (let i = 0; i < 10; i++) hist += Math.abs(a.hist[i] - b.hist[i]) / 2; return [gap / (all || 1), both ? off / both : 1, cosine(a.edge, b.edge), cosine(a.inner, b.inner), hist, Math.min(1, Math.abs(a.wide - b.wide))];
  }
  const WEIGHT = [1, .5, 1.5, .35, .3, 0], PLAIN = new Set(['circle', 'square', 'disc', 'coin']);                                       // tuned with recognize.html
  /** The picture as it is, mirrored and turned, with what a turn costs: a key may lie the other way. */
  function views(cv, turned = .035) {
    const of = c => traits(c.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, c.width, c.height).data, c.width, c.height), mirror = c => { const f = canvas(c.width, c.height), g = f.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return f; }, flip = mirror(cv);
    return [[of(cv), 0], [of(flip), .003], ...[45, -45, 90].flatMap(d => [[of(turn(cv, d)), turned], [of(turn(flip, d)), turned]]), ...(cv.whole ? [[of(cv.whole), .03], [of(mirror(cv.whole)), .033]] : [])].filter(v => v[0]);
  }
  // things that have no emoji or an unusual one (Windows has a blue football), drawn simply
  const five = (g, x, y, r, t) => { g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(x + r * Math.cos(t + i * 1.2566), y + r * Math.sin(t + i * 1.2566)); g.fill(); };
  const EXTRA = {
    'soccer ball': g => { g.fillStyle = '#f6f6f6'; g.beginPath(); g.arc(20, 20, 17, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = g.strokeStyle = '#161616'; g.lineWidth = 1.2; five(g, 20, 20, 6, -1.5708); for (let i = 0; i < 5; i++) { const a = -1.5708 + i * 1.2566, c = Math.cos(a), s = Math.sin(a); five(g, 20 + 17 * c, 20 + 17 * s, 5.5, a + 3.1416); g.beginPath(); g.moveTo(20 + 6 * c, 20 + 6 * s); g.lineTo(20 + 12 * c, 20 + 12 * s); g.stroke(); } g.restore(); },
    gift: g => { g.fillStyle = '#d8303a'; g.fillRect(6, 12, 28, 25); g.fillStyle = '#ffd34a'; g.fillRect(18, 12, 4, 25); g.fillRect(6, 20, 28, 4); g.beginPath(); g.ellipse(14, 8, 6, 3.5, .4, 0, 7); g.ellipse(26, 8, 6, 3.5, -.4, 0, 7); g.fill(); },
    glasses: g => { g.strokeStyle = '#1b1b20'; g.lineWidth = 3; g.strokeRect(4, 13, 13, 12); g.strokeRect(23, 13, 13, 12); g.beginPath(); g.moveTo(17, 17); g.lineTo(23, 17); g.stroke(); },
    fish: g => { g.fillStyle = '#f59b2e'; g.beginPath(); g.moveTo(3, 21); g.quadraticCurveTo(14, 6, 28, 20); g.lineTo(37, 12); g.lineTo(35, 21); g.lineTo(37, 30); g.lineTo(28, 22); g.quadraticCurveTo(14, 35, 3, 21); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(10, 19, 1.6, 0, 7); g.fill(); },
    sword: g => { g.fillStyle = '#cfd8e2'; g.beginPath(); g.moveTo(20, 2); g.lineTo(23, 6); g.lineTo(23, 27); g.lineTo(17, 27); g.lineTo(17, 6); g.fill(); g.fillStyle = '#b8862e'; g.fillRect(12, 27, 16, 3); g.fillStyle = '#5a3a1e'; g.fillRect(18, 30, 4, 8); },
    pokeball: g => { const half = (c, a) => { g.fillStyle = c; g.beginPath(); g.arc(20, 20, 17, a, a + Math.PI); g.fill(); }; half('#e02525', Math.PI); half('#f4f4f4', 0); g.fillStyle = '#111'; g.fillRect(3, 18, 34, 4); g.beginPath(); g.arc(20, 20, 6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(20, 20, 3.5, 0, 7); g.fill(); },
    'among us': g => { g.fillStyle = '#c51111'; g.beginPath(); g.arc(22, 14, 11, Math.PI, 0); g.fill(); g.fillRect(11, 13, 22, 18); g.fillRect(5, 15, 7, 13); g.fillRect(11, 30, 8, 7); g.fillRect(25, 30, 8, 7); g.fillStyle = '#9ad8ee'; g.fillRect(19, 10, 17, 8); },
  };
  let known = null, job = null;
  /** The traits of all emoji the collection has icons for: [[icon, sign, traits], ...]. */
  const gallery = rest => known ? Promise.resolve(known) : job || (job = learn(rest));
  async function learn(rest) {
    const list = [], S = 40, c = canvas(S, S), g = c.getContext('2d', {willReadFrequently: true}); let since = performance.now(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `28px ${FONT}`;
    for (const icon of ICONS) for (const sign of [...(EXTRA[icon.name] ? [EXTRA[icon.name]] : []), ...icon.signs.slice(0, 8)]) {
      g.clearRect(0, 0, S, S); g.fillStyle = '#000'; if (typeof sign === 'function') sign(g); else g.fillText(sign.replace(/\uFE0F?$/, '\uFE0F'), S / 2, S / 2 + 1); const t = traits(g.getImageData(0, 0, S, S).data, S, S); if (t) list.push([icon, sign, t]);
      if (performance.now() - since > 14) { await rest(); since = performance.now(); }
    }
    return known = list;
  }
  /** What a picture may show, the best guess first: [[distance, icon], ...]. */
  async function guess(cv, rest) {
    const all = views(cv), best = new Map(), sum = WEIGHT.reduce((s, v) => s + v, 0);
    for (const [icon, , b] of await gallery(rest)) { const v = Math.min(...all.map(([a, more]) => parts(a, b).reduce((s, x, i) => s + x * WEIGHT[i], 0) / sum + more)); if (!best.has(icon) || best.get(icon) > v) best.set(icon, v); }
    return [...best].map(([icon, v]) => [v + (PLAIN.has(icon.name) ? .04 : 0), icon]).sort((x, y) => x[0] - y[0]);
  }

  /** A design as crosshair settings. Settings that draw nothing are left out, so that the code stays short. */
  function build(p, hex, how) {
    const s = still(p, hex); if (!how) return s;
    for (const rule of ['fire', 'move']) if (how[rule]) for (const [n, k] of [['0', 'i'], ['1', 'o']]) if (s[n + 'b'] && [k, 'b'].includes(how[rule][0])) C[rule + 'By'](s, n, how[rule][1]);      // shooting first: moving depends on it
    if (how.fade && how.fire) s.f = 1;                 // the game's "Fade Crosshair With Firing Error": the top line goes away while shooting
    return s;
  }
  // ---- Crosshairs that react: the lines the game pushes out when you move or shoot open eyes and mouths ----
  /** The design with the lines pushed out by some pixels. set: i inner, o outer, b both. */
  const pushed = (p, set, by) => p.map((v, i) => (i === 6 && set !== 'o') || (i === 11 && set !== 'i') ? v + by : v);
  const PLACE = 64, spread = p => { const g = new Uint8Array(PLACE * PLACE); raster(p, PLACE, g); return g; };
  const matches = g => { let a = PLACE, b = -1; for (let i = 0; i < g.length; i++) if (g[i]) { const x = i % PLACE; if (x < a) a = x; if (x > b) b = x; } for (let y = 0; y < PLACE; y++) for (let x = a; x < (a + b) / 2; x++) if (g[y * PLACE + x] !== g[y * PLACE + a + b - x]) return false; return true; };
  /** What a crosshair looks like from far away: its body with the holes filled, how big that is and in how many loose parts it comes. */
  function figure(g) {
    const n = PLACE * PLACE, seen = new Uint8Array(n), todo = [], fill = (s, ok) => { todo.push(s); seen[s] = 1; while (todo.length) { const i = todo.pop(), x = i % PLACE; for (const j of [x ? i - 1 : -1, x < PLACE - 1 ? i + 1 : -1, i - PLACE, i + PLACE]) if (j >= 0 && j < n && !seen[j] && ok(j)) { seen[j] = 1; todo.push(j); } } };
    fill(0, j => !g[j]); const body = seen.map(v => 1 - v); let area = 0, loose = 0, edge = 0; for (let i = 0; i < n; i++) if (body[i]) { area++; edge = Math.max(edge, Math.abs(i % PLACE + .5 - PLACE / 2), Math.abs((i / PLACE | 0) + .5 - PLACE / 2)); } seen.fill(0); for (let i = 0; i < n; i++) if (g[i] && !seen[i]) { loose++; fill(i, j => g[j]); } return {body, area, loose, edge};
  }
  /** How well a reaction keeps the crosshair what it is, or 0 when it turns into another one: the body stays, nothing comes off, left and right
      keep matching, and it doesn't matter which of the two is in front. simple: for signs like a plus or a letter, whose lines may come apart a little. */
  function keeps(p, [set, by], simple) {
    const rest = spread(p), a = figure(rest), even = matches(rest), end = spread(pushed(p, set, by)), b = figure(end); let both = 0, new_ = 0;
    for (let i = 0; i < rest.length; i++) { both += a.body[i] && b.body[i]; new_ += rest[i] !== end[i]; } const same = both / (a.area + b.area - both), change = new_ / a.area;
    if (new_ < 4 || b.loose > a.loose + (simple ? 4 : 0) || same < (simple ? .4 : a.loose > 1 ? .55 : .74) || b.edge - a.edge > (simple ? 2 : Math.max(1, a.edge * .25))) return 0;
    for (let d = 0; d <= by * 1.5; d++) { const q = pushed(p, set, d); if ((even && d <= by && !matches(spread(q))) || !steady(still(q, 'FF0000'))) return 0; } return same + Math.min(change, .3) - Math.max(0, change - .35);
  }
  /** The best small reaction of a design: {move, fire}, or null when it would turn into another crosshair. Moving gets the best one. Shooting gets the
      best other one, with other lines if there is one, or else the same lines a bit further. */
  function reaction(p, simple, only = () => true) {
    const all = []; for (const by of [1, 2, 3]) for (const set of ['o', 'i', 'b']) { const v = keeps(p, [set, by], simple); if (v && only([set, by])) all.push([v - by * .04 - (set === 'b' ? .05 : 0), set, by, spread(pushed(p, set, by))]); }
    all.sort((a, b) => b[0] - a[0]); const move = all[0]; if (!move) return null; const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i] !== b[i]; return n; }, others = all.filter(x => differ(x[3], move[3]) >= 4 && (x[1] !== move[1] || x[2] > move[2])), fire = others.find(x => x[1] !== move[1]) || others[0];
    return fire ? {move: move.slice(1, 3), fire: fire.slice(1, 3)} : null;
  }
  /** True when the design is a head with two eyes: two equal holes next to each other, and maybe a mouth. */
  function eyes(p) {
    const g = spread(p), f = figure(g), n = PLACE; if (f.loose !== 1 || !matches(g)) return false; const seen = new Uint8Array(n * n), spots = []; let a = n, b = -1, c = n, d = -1; for (let i = 0; i < g.length; i++) if (f.body[i]) { const x = i % n, y = i / n | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
    for (let s = 0; s < g.length; s++) if (f.body[s] && !g[s] && !seen[s]) { const todo = [s]; let k = 0, x0 = n, x1 = -1, y0 = n, y1 = -1; seen[s] = 1; while (todo.length) { const i = todo.pop(), x = i % n, y = i / n | 0; k++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const j of [i - 1, i + 1, i - n, i + n]) if (f.body[j] && !g[j] && !seen[j]) { seen[j] = 1; todo.push(j); } } spots.push([x0, x1, y0, y1, k]); }
    const side = spots.filter(s => s[0] + s[1] !== a + b); return side.length === 2 && spots.length <= 3 && side.every(s => s[4] >= 2 && s[4] <= 8 && s[1] - s[0] < 4) && side[0][2] === side[1][2] && (side[0][2] + side[0][3]) / 2 - c <= (d - c) * .62;
  }
  const reacting = new Map();
  /** All designs of an icon that react: [{design, move, fire}, ...]. Its own ones first, then its still ones with a small reaction. */
  function alive(icon) {
    if (reacting.has(icon)) return reacting.get(icon);
    const face = FACES.has(icon.name), good = (p, move, fire) => !face || window.Invent.stays(build(p, 'FFFFFF', {move, fire})), list = icon.alive.map(a => ({...a, best: a.fire})).filter(a => good(a.design, a.move, a.fire) && good(a.design, a.best)), has = new Set(list.map(a => String(a.design))); for (const simple of [false, true]) if (!simple || !list.length) for (const p of icon.designs) {
      if (list.length >= 6 || p.length > 13 || has.has(String(p))) continue; const r = reaction(p, simple, how => good(p, how)); if (r) list.push({design: p, ...r, best: r.move});
    }
    reacting.set(icon, list); return list;
  }
  /** Which reaction belongs to moving and which to shooting. With only one of them wanted, it gets the better one: a cat that only reacts to moving should grin too. */
  const trigger = (a, react) => { const both = react.move && react.fire; return {move: react.move ? both ? a.move : a.best : null, fire: react.fire ? both ? a.fire : a.best : null}; };
  function still(p, hex) {
    const s = C.defaults().P, line = (n, i) => { const on = p[i] && (p[i + 1] || p[i + 2]) && (p[i + 4] || p[0]); s[n + 'b'] = on ? 1 : 0; if (on) { Object.assign(s, {[n + 'm']: 0, [n + 'f']: 0, [n + 't']: p[i], [n + 'l']: p[i + 1], [n + 'o']: p[i + 3], [n + 'a']: SOLID[p[i + 4]]}); if (p[i + 1] !== p[i + 2]) Object.assign(s, {[n + 'g']: 1, [n + 'v']: p[i + 2]}); } };
    const known = C.COLORS.findIndex(c => c[1] === hex), dot = p[1] && (p[2] || p[0]); Object.assign(s, known < 0 ? {c: 8, u: C.coded(hex) + 'FF'} : {c: known}, {f: 0, h: p[0] ? 1 : 0, d: dot ? 1 : 0}); if (p[0]) Object.assign(s, {t: p[0], o: p[13] ? p[13] / 10 : 1}); if (dot) Object.assign(s, {z: p[1], a: SOLID[p[2]]}); line('0', 3); line('1', 8); return s;
  }
  /** True when the crosshair looks the same whether the game draws the left or the right lines in front. Nobody knows which it is. */
  function steady(s) {
    if (!s.h) return true; const R = Math.ceil(C.reach(s)) + 1, N = 2 * R, draw = swap => { const g = new Array(N * N).fill(''), l = C.pieces(s).slice(); if (swap) for (let i = 0; i + 1 < l.length; i++) if (l[i].arm === 'right' && l[i + 1].arm === 'left' && l[i].part === l[i + 1].part) { [l[i], l[i + 1]] = [l[i + 1], l[i]]; i++; }
      for (const p of l) for (let y = p.y - s.t; y < p.y + p.h + s.t; y++) for (let x = p.x - s.t; x < p.x + p.w + s.t; x++) { const j = (y + R) * N + x + R; if (x >= p.x && y >= p.y && x < p.x + p.w && y < p.y + p.h) g[j] = p.alpha >= 1 ? 'c' : p.alpha > 0 ? g[j] + p.alpha : g[j]; else g[j] = 'k'; } return g.join(); };
    return draw(false) === draw(true);
  }
  /** An icon as a picture, for things that have no emoji. */
  function plate(icon) { const s = build(icon.designs[0], icon.hex || 'FF4655'), n = 8 * across(icon.designs[0]) + 16, cv = canvas(n, n); C.draw(cv.getContext('2d'), s, n / 2, n / 2, 8); return cut(cv); }
  // the same design twice as big, when the game allows it (null when it doesn't)
  const TOP = [6, 6, 9, 10, 20, 20, 20, 9, 10, 10, 10, 40, 9], twice = p => { const q = p.map((v, i) => [2, 7, 12, 13].includes(i) ? v : v * 2); return p[1] % 2 || p[3] % 2 || p[8] % 2 || q.some((v, i) => v > TOP[i]) ? null : q; };

  const bySign = new Map(), byWord = new Map(); for (const i of ICONS) { for (const s of i.signs) if (!bySign.has(s)) bySign.set(s, i); for (const w of i.words) byWord.set(w, i); }
  // icons that stand for many different things: the page says so instead of calling an animal face a giraffe
  const LOOSE = new Set(['animal face', 'person', 'bottle', 'fruit', 'chest', 'coin', 'arrows', 'square', 'door', 'ring', 'circle', 'orb', 'burger', 'TV', 'house', 'car', 'bird', 'flower', 'candy']);
  const loose = (i, sign, name) => LOOSE.has(i.name) && i.name !== name && !i.words.includes(name) && i.signs[0] !== (sign || '').replace(/\uFE0F/g, '');
  const icon = (sign, name) => byWord.get(name) || bySign.get((sign || '').replace(/\uFE0F/g, '')) || null;

  const FACES = new Set('smiley,clown,devil,face,robot,ninja,skull,ghost,alien,pumpkin,cat,animal face,bunny,frog,bird,bat,surprised,sleepy,omen,knight,mandalorian,batman,owl,astronaut,terminator'.split(','));
  /** Every design of a face that has a reaction of its own, as crosshairs. */
  const crowd = react => ICONS.filter(i => i.alive.length && FACES.has(i.name)).flatMap(i => alive(i).slice(0, i.alive.length).map(a => build(a.design, i.hex || 'FFE040', trigger(a, react))));
  /** Twelve different faces that react. */
  function faces(react, range, rnd = Math.random) {
    const l = ICONS.filter(i => i.alive.length && FACES.has(i.name)).map(i => [rnd(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), out = [], codes = new Set();
    for (const fit of [true, false]) for (const i of l) { if (out.length >= 12) break; const a = alive(i).slice(0, i.alive.length).filter(a => { const v = across(a.design); return !fit || (v >= range[0] && v <= range[1]); })[0]; if (!a) continue; const st = C.defaults(); st.P = build(a.design, i.hex || ['FFE040', '40E0FF', 'FF9040', 'A0FF60'][Math.floor(rnd() * 4)], trigger(a, react)); const c = C.encode(st); if (codes.has(c)) continue; codes.add(c); out.push(st); }
    return out;
  }

  /** The best crosshairs for a shape, best first. range: [smallest, biggest] in pixels. rest() lets the page breathe. own: the icon of a word, if there is one. react: {move, fire} for crosshairs that react to moving and shooting.
      Returns {list, how, icon, seen, fits}. how: 'icon' made for it, 'hint' only hints at it, 'near' only shape and color, 'seen' guessed from a picture; seen: the six best guesses. */
  async function make(shape, tint, range, rest, own = null, photo = false, react = null) {
    let hexes = tint ? [tint] : own && own.hex ? [own.hex] : colors(shape), how = own ? own.hint ? 'hint' : 'icon' : 'near', icon = own, seen = []; const [lo, hi] = range, picks = [], black = light(numbers(hexes[0])) < 62;
    const want = (p, hex, soft) => { if (!p || (black && p[0])) return; picks.push([soft ? [...p.slice(0, 13), soft] : p, hex]); };
    const how2 = a => trigger(a, react), lively = (i, hex, most = 9) => alive(i).slice(0, most).forEach(a => { if (!(black && a.design[0])) picks.push([a.design, hex, how2(a)]); });
    if (react) {
      let l = own ? [own] : []; if (photo) { const all = await guess(shape, rest); how = 'seen'; seen = all.slice(0, 6).map(x => x[1]); icon = seen[0] || null; l = seen.slice(0, 4); }
      l.forEach((i, n) => lively(i, hexes[0], own ? 9 : n ? 1 : 4)); if (picks.length < (own ? 1 : 4)) { const names = new Set(l); for (const [, , i] of rank(shape, hexes[0])) { if (picks.length >= 8) break; if (names.has(i)) continue; names.add(i); lively(i, hexes[0], 1); } }
    } else if (own) { own.designs.forEach(p => want(p, hexes[0])); const p = own.designs[0]; if (!tint && !own.hex && hexes[1]) want(p, hexes[1]); if (p[0] === 1) want(p, hexes[0], 4); }
    else {
      if (photo) { const all = await guess(shape, rest); if (all.length) { how = 'seen'; seen = all.slice(0, 6).map(x => x[1]); icon = seen[0]; seen[0].designs.slice(0, 3).forEach(p => want(p, hexes[0])); seen.slice(1, 4).forEach(i => want(i.designs[0], hexes[0])); } }
      const used = {}; for (const [, p, i] of rank(shape, hexes[0])) { if (picks.length >= (photo ? 9 : 11)) break; if (icon === i || (used[i.name] = (used[i.name] || 0) + 1) > 1) continue; want(p, hexes[0]); }
      if (hexes[1] && picks.length) want(picks[0][0], hexes[1]);
    }
    if (black && !picks.length) { hexes = ['8A90A0']; for (const i of own ? [own] : rank(shape, hexes[0]).slice(0, 8).map(x => x[2])) { if (react) alive(i).slice(0, own ? 9 : 1).forEach(a => picks.push([a.design, hexes[0], how2(a)])); else picks.push(...(own ? i.designs : [i.designs[0]]).map(p => [p, hexes[0]])); } }
    const list = [], codes = new Set(), add = (p, hex, h) => { const st = C.defaults(); st.P = build(p, hex, h); const code = C.encode(st); if (codes.has(code) || !steady(st.P)) return; codes.add(code); list.push(st); };
    const inside = p => { const v = across(p); return v >= lo && v <= hi; }, big = picks.map(([p, hex, h]) => [twice(p), hex, h && {move: h.move && [h.move[0], h.move[1] * 2], fire: h.fire && [h.fire[0], h.fire[1] * 2]}]).filter(x => x[0]);
    for (const [p, hex, h] of [...picks, ...big]) if (inside(p)) add(p, hex, h);
    const fits = list.length > 0; if (!fits) for (const [p, hex, h] of lo > 24 && big.length ? big : picks) add(p, hex, h);
    // few designs: the best ones again in colors that are easy to see, unless a color was asked for
    if (!tint && !photo && !black && list.length) for (const hex of [hexes[1], 'FFFFFF', '00FFFF', 'FFFF00', '00FF00']) for (const [p, , h] of picks.filter(x => !fits || inside(x[0])).slice(0, 2)) if (hex && list.length < 8) add(p, hex, h);
    return {list: list.slice(0, 12), how, icon, seen, fits};
  }

  window.Likeness = {TINT, twice, reaction, eyes, alive, faces, crowd, pushed, keeps, figure, spread, loose, plate, paint, icon, steady, build, find, glyph, cut, lift, colors, sample, raster, rank, guess, gallery, traits, parts, views, make, drawable};
})();
