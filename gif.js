/* Made by Variant. Valorant Crosshair Editor By Variant. https://www.youtube.com/@VariantFPS */
// Makes a GIF in the browser, nothing is uploaded. Gif(draw, count, {w, h, delay, keep}) gives a Blob.
// draw(i): the pixels of picture i (ImageData). delay: hundredths of a second. keep: colors that have to stay exact, like [0, 255, 0].
// step(part): called now and then with how much is done, 0 to 1.
// Only what changes from one picture to the next is stored, so a flat picture at 50 pictures a second stays small.
window.Gif = (() => {
  'use strict';
  const rest = () => new Promise(r => setTimeout(r)), after = new Uint16Array(4096 * 256);          // after[code * 256 + color]: the code for the row of colors that is one longer

  /** The way GIF packs a row of color numbers (LZW), in blocks of up to 255 bytes. */
  function pack(row, out) {
    const CLEAR = 256, END = 257; let bits = 9, free = 258, hold = 0, have = 0, block = [];
    const byte = b => { block.push(b); if (block.length === 255) { out.push(255, ...block); block = []; } };
    const put = code => { hold |= code << have; have += bits; while (have >= 8) { byte(hold & 255); hold >>>= 8; have -= 8; } };
    after.fill(0); put(CLEAR); let now = row[0];
    for (let i = 1; i < row.length; i++) {
      const key = now * 256 + row[i], longer = after[key]; if (longer) { now = longer; continue; }
      put(now); now = row[i];
      if (free < 4096) { if (free === 1 << bits) bits++; after[key] = free++; } else { put(CLEAR); after.fill(0); bits = 9; free = 258; }
    }
    put(now); if (free === 1 << bits && bits < 12) bits++; put(END); if (have) byte(hold & 255); if (block.length) out.push(block.length, ...block); out.push(0);
  }

  /** 255 colors out of all that were counted: the ones to keep, the most frequent, then those that are furthest from everything chosen. */
  function choose(counts, keep) {
    const all = [...counts].sort((a, b) => b[1] - a[1]).map(([c, n]) => [c & 255, c >> 8 & 255, c >> 16 & 255, n]), list = keep.slice(), has = new Set(list.map(String)); const add = c => { const k = String(c.slice(0, 3)); if (!has.has(k) && list.length < 255) { has.add(k); list.push(c.slice(0, 3)); } };
    if (all.length + list.length <= 255) { all.forEach(add); return list; } all.slice(0, 150).forEach(add);
    const others = all.slice(150, 9000), far = others.map(c => Math.min(...list.map(p => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2)));
    while (list.length < 255) { let best = -1, top = 0; for (let i = 0; i < others.length; i++) { const v = far[i] * Math.log2(2 + others[i][3]); if (v > top) { top = v; best = i; } } if (best < 0) break; const p = others[best]; add(p); for (let i = 0; i < others.length; i++) { const c = others[i], d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < far[i]) far[i] = d; } }
    return list;
  }

  return async function (draw, count, {w, h, delay = 2, keep = [], step = () => {}}) {
    const N = w * h, view = i => new Uint32Array(draw(i).data.buffer.slice(0)); let t = performance.now(); const breathe = async () => { if (performance.now() - t > 14) { await rest(); t = performance.now(); } };
    // first time through: which colors there are
    const counts = new Map(); let old = null; for (let i = 0; i < count; i += i % 5 < 3 ? 1 : 2) { const v = view(i); for (let k = 0; k < N; k++) if (!old || v[k] !== old[k]) { const c = v[k] & 0xffffff; counts.set(c, (counts.get(c) || 0) + 1); } old = v; step(i / count * .4); await breathe(); }
    const colors = choose(counts, keep), GONE = 255, number = new Map(), nearest = c => { let n = number.get(c); if (n === undefined) { const r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255; let top = Infinity; for (let i = 0; i < colors.length; i++) { const p = colors[i], d = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2; if (d < top) { top = d; n = i; } } number.set(c, n); } return n; };
    const out = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, w & 255, w >> 8, h & 255, h >> 8, 0xf7, 0, 0]; for (let i = 0; i < 256; i++) out.push(...(colors[i] || [0, 0, 0]));
    out.push(0x21, 0xff, 11, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0);                  // plays again and again
    const parts = []; let shown = null, raw = null, wait = 0, time = -1;                                       // time: where the length of the last picture is written, for when nothing changes after it
    for (let i = 0; i < count; i++) {
      const v = view(i), now = new Uint8Array(N); let x0 = w, x1 = -1, y0 = h, y1 = -1;
      for (let k = 0; k < N; k++) { if (raw && v[k] === raw[k]) { now[k] = GONE; continue; } const n = nearest(v[k] & 0xffffff); if (shown && shown[k] === n) { now[k] = GONE; continue; } now[k] = n; const x = k % w, y = (k - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      raw = v; if (x1 < 0) { wait += delay; out[time] = wait & 255; out[time + 1] = wait >> 8; continue; }
      if (!shown) shown = new Uint8Array(N); const W = x1 - x0 + 1, H = y1 - y0 + 1, box = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y + y0) * w + x + x0, n = now[k]; box[y * W + x] = n; if (n !== GONE) shown[k] = n; }
      wait = delay; out.push(0x21, 0xf9, 4, 5); time = out.length; out.push(delay & 255, delay >> 8, GONE, 0, 0x2c, x0 & 255, x0 >> 8, y0 & 255, y0 >> 8, W & 255, W >> 8, H & 255, H >> 8, 0, 8); pack(box, out); step(.4 + i / count * .6); await breathe();
    }
    out.push(0x3b); return new Blob([new Uint8Array(out)], {type: 'image/gif'});
  };
})();
