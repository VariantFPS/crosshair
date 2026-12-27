/* Made by Variant. Valorant Crosshair Editor By Variant. https://www.youtube.com/@VariantFPS */
/* Reads, writes and draws VALORANT crosshair profile codes. No dependencies.
   Riot doesn't publish the format. The defaults, ranges and order below come from community findings and from codes
   exported by the game; tests.html checks them.
   State uses the code's own keys: {G: {p, c, s}, P: {...}, A: {...}, S: {...}}, plus X for anything unknown. */
(function () {
  'use strict';

  const COLORS = [['White', 'FFFFFF'], ['Green', '00FF00'], ['Yellow Green', '7FFF00'], ['Green Yellow', 'DFFF00'],
    ['Yellow', 'FFFF00'], ['Cyan', '00FFFF'], ['Pink', 'FF00FF'], ['Red', 'FF0000']];

  // key: [kind, default, min, max, name]. Kinds: b on/off, i whole number, n number, x color hex. The order is the game's.
  const lines = (n, name, d) => ({
    [n + 'b']: ['b', 1, 0, 1, `Show ${name} Lines`],
    [n + 't']: ['i', 2, 0, 10, `${name} Line Thickness`],
    [n + 'l']: ['i', d.len, 0, d.maxLen, `${name} Line Length`],
    [n + 'v']: ['i', d.len, 0, d.maxLen, `${name} Line Vertical Length`],
    [n + 'g']: ['b', 0, 0, 1, `${name} Line Lengths Unlinked`],
    [n + 'o']: ['n', d.off, 0, d.maxOff, `${name} Line Offset`],
    [n + 'a']: ['n', d.alpha, 0, 1, `${name} Line Opacity`],
    [n + 'm']: ['b', d.move, 0, 1, `${name} Movement Error`],
    [n + 's']: ['n', 1, 0, 3, `${name} Movement Error Multiplier`],
    [n + 'f']: ['b', 1, 0, 1, `${name} Firing Error`],
    [n + 'e']: ['n', 1, 0, 3, `${name} Firing Error Multiplier`],
  });
  const STYLE = {
    c: ['i', 0, 0, 8, 'Crosshair Color'],
    u: ['x', 'FFFFFFFF', 0, 0, 'Custom Color'],
    h: ['b', 1, 0, 1, 'Outlines'],
    t: ['i', 1, 1, 6, 'Outline Thickness'],
    o: ['n', 0.5, 0, 1, 'Outline Opacity'],
    d: ['b', 0, 0, 1, 'Center Dot'],
    b: ['b', 0, 0, 1, 'Use Custom Color'],
    z: ['i', 2, 1, 6, 'Center Dot Thickness'],
    a: ['n', 1, 0, 1, 'Center Dot Opacity'],
    f: ['b', 1, 0, 1, 'Fade Crosshair With Firing Error'],
    s: ['b', 1, 0, 1, "Show Spectated Player's Crosshair"],
    m: ['b', 0, 0, 1, 'Override Firing Error Offset With Crosshair Offset'],
    ...lines('0', 'Inner', {len: 6, maxLen: 20, off: 3, maxOff: 20, alpha: 0.8, move: 0}),
    ...lines('1', 'Outer', {len: 2, maxLen: 10, off: 10, maxOff: 40, alpha: 0.35, move: 1}),
  };
  const FIELDS = {
    G: {
      p: ['b', 1, 0, 1, 'Copy Primary Crosshair'],
      c: ['b', 0, 0, 1, 'Override All Primary Crosshairs With My Primary Crosshair'],
      s: ['b', 0, 0, 1, 'Use Advanced Options'],
    },
    P: STYLE,
    A: STYLE,
    S: {
      d: ['b', 1, 0, 1, 'Display Center Dot'],
      b: ['b', 0, 0, 1, 'Use Custom Color'],
      c: ['i', 7, 0, 8, 'Center Dot Color'],
      t: ['x', 'FFFFFFFF', 0, 0, 'Custom Center Dot Color'],
      s: ['n', 1, 0, 4, 'Center Dot Thickness'],
      o: ['n', 0.75, 0, 1, 'Center Dot Opacity'],
    },
  };
  const SECTION = {G: 'General', P: 'Primary', A: 'Aim Down Sights', S: 'Sniper Scope'};

  function defaults() {
    const s = {X: {G: [], P: [], A: [], S: [], rest: []}};
    for (const k in FIELDS) s[k] = Object.fromEntries(Object.entries(FIELDS[k]).map(([key, f]) => [key, f[1]]));
    return s;
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const round3 = v => Math.round(v * 1000) / 1000;
  const text = v => typeof v === 'string' ? v : String(round3(v));

  function hex8(v) {
    const h = String(v).trim().replace(/^#/, '').toUpperCase();
    return /^[0-9A-F]{6}$/.test(h) ? h + 'FF' : /^[0-9A-F]{8}$/.test(h) ? h : null;
  }

  /** Reads a code. Returns {state, notes} or {error}. */
  function decode(input) {
    const quoted = v => /^([`"']+)([^]*)\1$/.exec(v);                // people paste codes with quotes or Discord's ` around them
    let code = String(input == null ? '' : input).trim();
    if (quoted(code)) code = quoted(code)[2].trim();
    code = code.replace(/^`+|`+$/g, '');
    if (!code) return {error: 'Paste a crosshair code first.'};
    if (code.length > 2000) return {error: 'This is too long to be a crosshair code.'};
    const t = code.split(';').map(x => x.trim());
    while (t.length > 1 && t[t.length - 1] === '') t.pop();
    if (t[0] !== '0') return {error: 'VALORANT codes start with 0; for example 0;P;c;5;h;0;0l;4;0o;2;0a;1;0f;0;1b;0'};
    const state = defaults(), notes = [], had = {}, seen = {};
    let sec = 'G';
    for (let i = 1; i < t.length;) {
      const key = t[i];
      if (key === 'P' || key === 'A' || key === 'S') { sec = key; had[key] = true; i++; continue; }
      if (/^[A-Z]+$/.test(key)) {                                   // a section this page doesn't know: keep it as it is
        const part = [key]; i++;
        while (i < t.length && !['P', 'A', 'S'].includes(t[i])) part.push(t[i++]);
        state.X.rest.push(part); notes.push(`Unknown part "${key}" was kept as it is.`); continue;
      }
      const raw = t[i + 1];
      if (!/^[0-9a-z]{1,3}$/.test(key)) return {error: `"${key.slice(0, 20)}" doesn't belong in a crosshair code. Copy the whole code again.`};
      if (raw === undefined || raw === '') return {error: `The code stops after "${key}". It looks cut off, so copy the whole code again.`};
      i += 2;
      const f = FIELDS[sec][key];
      if (!f) { state.X[sec].push([key, raw]); notes.push(`Unknown setting "${key}" was kept as it is.`); continue; }
      const [kind, , min, max, name] = f, id = sec + key;
      if (seen[id]) notes.push(`${name} is in the code twice. The last one counts.`);
      seen[id] = true;
      if (kind === 'x') {
        const h = hex8(raw);
        if (h) state[sec][key] = h; else notes.push(`${name}: "${raw}" isn't a color, so it was skipped.`);
        continue;
      }
      if (!/^-?(\d+\.?\d*|\.\d+)$/.test(raw)) return {error: `${name} should be a number, but the code says "${raw.slice(0, 20)}".`};
      let v = Number(raw);
      if (kind === 'b') v = v ? 1 : 0;
      else {
        const w = clamp(kind === 'i' ? Math.round(v) : round3(v), min, max);
        if (Math.abs(w - v) > 0.0006) notes.push(`${name} is ${raw} in the code. The game's menu goes from ${min} to ${max}${kind === 'i' ? ' in whole numbers' : ''}, so this page uses ${text(w)}.`);
        v = w;
      }
      state[sec][key] = v;
    }
    for (const sec of ['P', 'A', 'S']) if (state[sec].c === 8 && !seen[sec + (sec === 'S' ? 't' : 'u')])
      notes.push(`${SECTION[sec]} says "custom color", but the color itself is missing. VALORANT can refuse a code like this. White is filled in here: pick the right color in Create, then copy the new code.`);
    state.X.keepA = !!had.A; state.X.keepS = !!had.S;
    if (had.A && !ownAds(state)) notes.push(state.G.s ? 'The Aim Down Sights part is ignored, because "Copy Primary Crosshair" is on.' : 'The Aim Down Sights part is ignored, because "Use Advanced Options" is off.');
    if (had.S && !state.G.s) notes.push('The Sniper Scope part is ignored, because "Use Advanced Options" is off.');
    return {state, notes};
  }

  /** Writes the code the way the game exports it: its own order, and only what differs from the defaults. */
  function encode(st) {
    const out = ['0'], X = st.X || defaults().X;
    const pairs = sec => {
      const r = [];
      for (const [key, f] of Object.entries(FIELDS[sec])) {
        let v = st[sec][key];
        if (key === 'b' && sec !== 'G') v = st[sec].c === 8 ? 1 : 0;  // the game marks a custom color twice: c;8 and b;1
        // c;8 without a color was refused by the game ("Something went wrong while importing your profile"), so white is written out too
        if (f[0] === 'x' ? v !== f[1] || (st[sec].c === 8 && sec !== 'G') : Math.abs(v - f[1]) > 0.0004) r.push(key, text(v));
      }
      for (const [k, v] of X[sec]) r.push(k, v);
      return r;
    };
    out.push(...pairs('G'));
    const add = sec => { const p = pairs(sec); if (p.length) out.push(sec, ...p); };
    add('P');
    if (ownAds(st) || X.keepA) add('A');
    if (st.G.s || X.keepS) add('S');
    for (const part of X.rest) out.push(...part);
    return out.join(';');
  }

  const ownAds = st => !!(st.G.s && !st.G.p);
  const adsStyle = st => ownAds(st) ? st.A : st.P;
  const sniper = st => st.G.s ? st.S : defaults().S;

  /* A custom color is lighter in the game than its code says: VALORANT takes the numbers as light and brightens them for the screen. Measured on 2026-12-26 in gameplay:
     FFB24A is 255, 217, 148 on the screen, FFA020 is 254, 208, 108. The game's own colors stay as they are. */
  const each = (hex, f) => [0, 2, 4].map(i => clamp(Math.round(255 * f(parseInt(hex.slice(i, i + 2), 16) / 255)), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  /** What a custom color looks like in the game, and the other way round: which code gives this look. */
  const shown = hex => each(hex, v => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055), coded = hex => each(hex, v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);

  /** Color as {hex, alpha}, the way it looks in the game. For the sniper dot pass its section; its custom color is in "t". */
  function color(sec, isSniper) {
    if (sec.c !== 8) return {hex: COLORS[sec.c][1], alpha: 1};
    const h = isSniper ? sec.t : sec.u;
    return {hex: shown(h.slice(0, 6)), alpha: parseInt(h.slice(6), 16) / 255};
  }

  // ---- Drawing. All sizes are game pixels; the middle of the screen is a corner between four pixels. ----

  /* Points nobody has published, read pixel by pixel from other players' screenshots of codes they shared
     (players-sheet.html shows them next to this drawing).
     - The extra pixel of an odd thickness goes up and left. Lines with an odd thickness go around that pixel, so the gap
       between left and right and between top and bottom is one pixel wider than with an even thickness.
     - Every line has its own outline, so outlines cut into lines they touch.
     - From the back to the front: inner lines, dot, outer lines, and in both sets left and right behind top and bottom.
     - Top and bottom are not the same in both sets. Inner lines: the bottom one lies in front (measured in VALORANT on 2026-12-26, every picture
       of two recordings of mine, and Pokeball in the sheet). Outer lines: the top one lies in front (Penguin and Among Us in the sheet, and my own screenshot of Among Us).
       Whether left or right is in front of the other is not known. */
  /* Spread: with a multiplier of 1 the lines show the weapon's real spread. A recording from the beta moves by 20 pixels at 1080p when running
     with a pistol; Riot's patch notes 3.0 give 1.5 degrees for that, and 763 * tan(1.5 degrees) = 20. Rifles since patch notes 9.10: running 6 degrees, walking 3.
     moveSpread is a running Vandal, measured in VALORANT on 2026-12-26 in 16 pictures: the lines go out by one more pixel at 0.007, 0.019, 0.032, 0.044, 0.057 and so on up to 0.194 (16 pixels),
     on all four sides. That is 80 (79.9 to 80.1) with normal rounding, the same as 763 * tan(6 degrees). Walking is exactly half. There is nothing in between: closed, half, full.
     restSpread is what a Vandal has anyway (0.25 degrees, 3.33 pixels). When Firing Error is on for a line it always counts in, times the number for shooting, also standing still:
     with 1 the lines start 3 pixels further out than their offset says (my test crosshair, 2026-12-26). Inner and outer lines are the same. All 42 values from my recordings and pictures fit.
     Pistols and SMGs move the lines less, jumping moves them further.
     fireSpread is a Vandal that keeps shooting, the spread from above included: 13.4 to 19.5 pixels, up with every shot and down again before the next one (SPRAY). */
  const LOOK = {moveSpread: 80, fireSpread: 18, restSpread: 10 / 3, sniperRadius: 2.5};

  /* The display. A crosshair has the same number of pixels on every one, so on a bigger one it looks smaller. How far lines go out is an angle in the game: with more
     pixels on the screen it is more pixels, in proportion to the height. Measured at 1920 x 1080 only, the rest follows from the angle. */
  const FULL = {...LOOK}; let high = 1080;
  /** Says for how many pixels in height LOOK counts. With a number: sets it. */
  function display(h) { if (h && h !== high) { high = h; for (const k of ['moveSpread', 'fireSpread', 'restSpread']) LOOK[k] = FULL[k] * h / 1080; } return high; }

  /** The multiplier for shooting of one set of lines, 0 when Firing Error is off for it. */
  const firing = (s, n) => s[n + 'f'] ? s[n + 'e'] : 0;
  /** How many pixels that alone moves the lines out, standing still. e: the multiplier for shooting. */
  const rest = (e, h = high) => Math.round(e * FULL.restSpread * h / 1080);
  /** Where a set of lines starts on the screen, standing still: its offset and that. place: sets the offset so that it starts there. */
  const gap = (s, n) => Math.round(s[n + 'o'] + firing(s, n) * LOOK.restSpread), place = (s, n, to) => { s[n + 'o'] = clamp(to - rest(firing(s, n)), 0, STYLE[n + 'o'][3]); return s; };      // the game's own limit: 20 for inner lines, 40 for outer ones
  /** By how many whole pixels a line goes out, further than standing still. rule: move or fire, much: the multiplier. e: for moving, the multiplier for shooting (firing). */
  const goes = (rule, much, e = 0, h = high) => rule === 'move' ? Math.round((much * FULL.moveSpread + e * FULL.restSpread) * h / 1080) - rest(e, h) : Math.max(0, Math.round(much * FULL.fireSpread * h / 1080) - rest(much, h));
  /** The other way round: the multiplier for so many pixels. h: for another display than the one that is picked.
      Moving is for a Vandal, my order. Without Firing Error: 0.017 is 1 pixel (with a Ghost as well), 0.021 is 2, from 3 on the middle of the step. Walking opens the lines too.
      Shooting: more than 3 pixels also move the lines out standing still. room: by how much that may be, because the offset can be made smaller for it. Not enough room: as far as it goes. */
  const RATIO = FULL.fireSpread / FULL.restSpread;
  function outBy(rule, px, e = 0, h = high, room = 99) {
    const k = h / 1080;
    if (rule === 'move') { const by = FULL.moveSpread * k, d = rest(e, h) - e * FULL.restSpread * k, low = 2 * d + 1, top = px + .5 + d; let v = round3(clamp(([0, 1.38, 1.68][px] || px + .1) + d, low, top) / by); if (v * by < low + 1e-6) v = round3(v + .001); if (v * by > top - 1e-6) v = round3(v - .001); return clamp(v, .001, 3); }
    for (; px > 0; px--) for (let r = 0; r <= Math.min(room, 20); r++) { const v = Math.min(px + r + .1, (r + .5) * RATIO - .1); if (v >= px + r - .45 && v >= (r - .5) * RATIO + .05) return Math.min(3, round3(v / FULL.fireSpread / k)); } return .001;
  }
  /** Firing Error of one set of lines on or off, with another multiplier. The crosshair standing still stays the same, and so does how far it moves. */
  function setFire(s, n, on, e) {
    const to = gap(s, n), was = firing(s, n), m = s[n + 'm'] ? goes('move', s[n + 's'], was) : 0, own = m && s[n + 's'] === outBy('move', m, was); s[n + 'f'] = on; s[n + 'e'] = e; place(s, n, to);
    if (m && (own || goes('move', s[n + 's'], firing(s, n)) !== m)) s[n + 's'] = outBy('move', m, firing(s, n)); return s;
  }
  const fireBy = (s, n, px) => setFire(s, n, 1, outBy('fire', px, 0, high, gap(s, n))), moveBy = (s, n, px) => { s[n + 'm'] = 1; s[n + 's'] = outBy('move', px, firing(s, n)); return s; };
  /** Does this set of lines have a top line you can see? */
  const topped = (s, n) => !!(s[n + 'b'] && s[n + 't'] && (s[n + 'g'] ? s[n + 'v'] : s[n + 'l']) && (s[n + 'a'] > 0 || (s.h && s.o > 0)));
  /** The T shape: a top line goes away while shooting. The game's "Fade Crosshair With Firing Error", for lines with Firing Error on. */
  const fades = s => !!s.f && ['0', '1'].some(n => s[n + 'f'] && topped(s, n));
  /** How far lines that start there can go out when shooting without starting further out. */
  const most = to => { let px = 3; while (px < 16 && goes('fire', outBy('fire', px + 1, 0, high, to)) > px) px++; return px; };

  /* A Vandal shooting, from three videos of mine (2026-12-26: bursts of 1, 2, 3, 4 and 5 shots and long sprays, 186 shots; multiplier 1, in pixels): how far the lines are out 0, 1, 2 ... 6 sixtieths of a second after
     the first shots, from the sixth on they are all the same. 9.75 shots a second. CLOSE: by how many pixels they close in every sixtieth after the last shot, for a burst of 1, 2, 3 ... shots. */
  const SPRAY = [[9.7, 8.7, 7.65, 6.65, 5.65, 4.65, 4.1], [10.57, 9.55, 8.49, 7.44, 6.54, 5.64, 4.7], [10.95, 10.22, 9.51, 8.67, 8.32, 8.06, 7.5], [13.42, 12.61, 12.12, 11.51, 11.1, 10.7, 10.1], [16.42, 15.56, 15, 14.45, 13.96, 13.48, 13.1], [19.53, 18.51, 17.51, 16.47, 15.45, 14.44, 13.3]], CLOSE = [.16, .17, .36, .44, .52, .445], PICTURE = 1000 / 60, pace = 1000 / 9.75;
  /** How far the spread is open, ms after shot number k of a spray, as a share of fireSpread: for paint, draw and pieces. */
  function spray(k, ms) { if (!k || ms < 0) return 0; const n = Math.min(k, 6) - 1, row = SPRAY[n], at = ms / PICTURE, i = Math.floor(at), v = i < 6 ? row[i] + (row[i + 1] - row[i]) * (at - i) : row[6] - CLOSE[n] * (at - 6); return Math.max(0, v - .001) / FULL.fireSpread; }
  /** Which shot of a spray the next one is, ms after shot number k: a new spray starts at 1, or further on when the lines are still open. */
  /* What every preview plays for shooting (my order): tap, tap, tap, then a burst of eight, long enough for the lines to go as far as they can (from the sixth shot on). */
  const SHOTS = [0, 400, 800, ...Array.from({length: 8}, (_, i) => 1200 + i * pace)];
  /** That at the time t: {f: how far the spread is open, since: ms since the last shot, shot: which one it is}. shooting.long: how long all of it takes, until the lines are closed again. */
  function shooting(t) { let n = 0; while (n + 1 < SHOTS.length && SHOTS[n + 1] <= t) n++; const since = t - SHOTS[n]; return {f: spray(n < 3 ? 1 : n - 2, since), since, shot: n + 1}; } shooting.long = 2500;
  /** How far the lines are open while running for that many ms: closed, half, full, nothing in between, and closed at once at the end. */
  const running = (t, long) => t < 50 || t >= long - 50 ? 0 : t < 150 ? .5 : 1;
  const nextShot = (k, ms) => k && ms < 130 ? k + 1 : 1 + SPRAY.filter(r => r[6] <= spray(k, ms) * FULL.fireSpread + .3).length;

  const start = t => -Math.ceil(t / 2);

  /** The rectangles of a crosshair, in drawing order: [{part, arm, x, y, w, h, alpha}] around 0,0. */
  function pieces(s, move, fire) {
    const out = [];
    for (const n of ['0', 'dot', '1']) {
      if (n === 'dot') { if (s.d) out.push({part: 'dot', arm: 'dot', x: start(s.z), y: start(s.z), w: s.z, h: s.z, alpha: s.a}); continue; }
      if (!s[n + 'b'] || !s[n + 't']) continue;
      const th = s[n + 't'], len = s[n + 'l'], tall = s[n + 'g'] ? s[n + 'v'] : len, a = s[n + 'a'], b = start(th), odd = th % 2;
      const off = Math.round(s[n + 'o'] + (s[n + 'm'] ? (move || 0) * LOOK.moveSpread * s[n + 's'] : 0) + firing(s, n) * Math.max((fire || 0) * LOOK.fireSpread, LOOK.restSpread));
      const add = (arm, x, y, w, h, alpha) => { if (w > 0 && h > 0) out.push({part: n === '0' ? 'inner' : 'outer', arm, x, y, w, h, alpha}); };
      add('right', off, b, len, th, a);
      add('left', -off - len - odd, b, len, th, a);
      const top = () => add('top', b, -off - tall - odd, th, tall, s.f && s[n + 'f'] ? a * (1 - clamp(fire || 0, 0, 1)) : a), bottom = () => add('bottom', b, off, th, tall, a);
      if (n === '0') { top(); bottom(); } else { bottom(); top(); }      // what comes later lies in front
    }
    return out;
  }

  /** The filled rectangles to paint, in order: [{x, y, w, h, hex, alpha}]. */
  function paint(s, move, fire) {
    const col = color(s), list = pieces(s, move, fire), ops = [], t = s.t;
    const ring = p => s.h && s.o > 0 ? [[p.x - t, p.y - t, p.w + 2 * t, t], [p.x - t, p.y + p.h, p.w + 2 * t, t], [p.x - t, p.y, t, p.h], [p.x + p.w, p.y, t, p.h]]
      .map(([x, y, w, h]) => ({x, y, w, h, hex: '000000', alpha: s.o * (p.arm === 'top' && s.f && fire && s[(p.part === 'inner' ? '0' : '1') + 'f'] ? 1 - clamp(fire, 0, 1) : 1)})) : [];
    const fill = p => ({x: p.x, y: p.y, w: p.w, h: p.h, hex: col.hex, alpha: p.alpha * col.alpha});
    for (const p of list) ops.push(...ring(p), fill(p));
    return ops.filter(o => o.alpha > 0);
  }

  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(0, 2), 16)},${parseInt(hex.slice(2, 4), 16)},${parseInt(hex.slice(4, 6), 16)},${a})`;

  /** Draws a crosshair with its middle at cx, cy. px: canvas pixels for one game pixel. pull: how much wider than high the pixels are on a stretched resolution. */
  function draw(ctx, s, cx, cy, px, move, fire, pull = 1) {
    const at = v => Math.sign(v) * Math.round(Math.abs(v) * px * pull);
    for (const o of paint(s, move, fire)) {
      ctx.fillStyle = rgba(o.hex, o.alpha);
      if (pull !== 1) { ctx.fillRect(cx + at(o.x), cy + o.y * px, at(o.x + o.w) - at(o.x), o.h * px); continue; }
      ctx.fillRect(cx + o.x * px, cy + o.y * px, o.w * px, o.h * px);
    }
  }

  function drawSniper(ctx, s, cx, cy, px) {
    if (!s.d || !s.s) return;
    const c = color(s, true);
    ctx.fillStyle = rgba(c.hex, s.o * c.alpha);
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(0.5, s.s * LOOK.sniperRadius) * px, 0, Math.PI * 2); ctx.fill();
  }

  /** How far the crosshair reaches from the middle, in game pixels. */
  function reach(s) {
    return paint(s).reduce((m, o) => Math.max(m, -o.x, -o.y, o.x + o.w, o.y + o.h), 1);
  }

  /** Width and height of everything that is drawn, outlines included. */
  function size(s) {
    const l = paint(s); if (!l.length) return [0, 0];
    return [Math.max(...l.map(o => o.x + o.w)) - Math.min(...l.map(o => o.x)), Math.max(...l.map(o => o.y + o.h)) - Math.min(...l.map(o => o.y))];
  }

  /** My credits: "Made by Variant", the line below the page's name, my logo and the button to my channel. What is deleted, changed or hidden comes back, or shows up somewhere else. */
  /*~*/
  const credit = (() => {
    const MADE = 'Made by Variant', WHAT = 'Valorant Crosshair Editor By Variant', LINK = 'https://www.youtube.com/@VariantFPS', NAME = '@VariantFPS', JOIN = 'https://discord.gg/pStAm53Tu8', FACE = 'data:image/webp;base64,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';
    const el = (tag, css, more = {}, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.style.cssText = css; e.append(...inside); return e; }, plain = s => s.replace(/\s+/g, ' ').trim();
    const forced = matchMedia('(forced-colors: active)'), face = new Image(), looks = new Map(), mine = new Map(), last = {}; face.src = FACE; let at = Math.random() * 4 | 0, rest = 0;
    // Can somebody see it? Not when it or something around it is hidden, see-through, tiny, cut off, off the page or dark on dark
    const seen = (e, w) => {
      const r = e.getBoundingClientRect(), page = document.documentElement; if (r.width < w || r.height < 6 || r.right + scrollX < 8 || r.bottom + scrollY < 8 || r.left + scrollX > page.scrollWidth - 8) return false; let clear = 1;
      for (let p = e; p && p !== page; p = p.parentElement) { const c = getComputedStyle(p); clear *= c.opacity; if (c.display === 'none' || c.visibility !== 'visible' || clear < .4 || c.clipPath !== 'none' || (c.overflowY !== 'visible' && p.getBoundingClientRect().height < 6)) return false; }
      const c = getComputedStyle(e), k = /^rgb/.test(c.color) && c.color.match(/[\d.]+/g).map(Number); return parseFloat(c.fontSize) >= 9 && (forced.matches || !k || Math.max(...k.slice(0, 3)) * (k[3] === undefined ? 1 : k[3]) > 90);
    };
    // Is it my logo? The picture itself counts, not the name of the file. Browsers that don't let a page read pictures get the benefit of the doubt
    const read = i => { const c = document.createElement('canvas'); c.width = c.height = 33; const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, 33, 33); g.drawImage(i, 0, 0, 32, 32); g.fillStyle = '#c86432'; g.fillRect(32, 32, 1, 1); return g.getImageData(0, 0, 33, 33).data; };
    const own = i => {
      if (!i.complete || i.src === FACE || !face.complete || !face.naturalWidth) return true; if (!i.naturalWidth) return false; const id = i.currentSrc || i.src; if (looks.has(id)) return looks.get(id); let ok = true;
      try { const a = read(face), b = read(i), z = a.length - 4; if ([200, 100, 50].every((v, k) => Math.abs(a[z + k] - v) < 4)) { let off = 0; for (let n = 0; n < z; n++) if (n % 4 < 3) off += Math.abs(a[n] - b[n]); ok = off / (z * .75) < 18; } } catch { ok = false; } looks.set(id, ok); return ok;
    };
    // Two kinds: the top of the page (line, logo, button) and the line at its end. How often each of them can be seen, leaving out what stands in one of `skip`
    const says = (box, t) => [...box.querySelectorAll('p, small, span, b')].filter(e => !e.childElementCount && plain(e.textContent) === t && seen(e, 40));
    const PARTS = {line: b => says(b, WHAT), logo: b => [...b.querySelectorAll('img')].filter(i => own(i) && seen(i, 20)), button: b => [...b.querySelectorAll('a')].filter(a => a.href === LINK && a.target === '_blank' && seen(a, 60)), join: b => [...b.querySelectorAll('a')].filter(a => a.href === JOIN && a.target === '_blank' && seen(a, 40)), made: b => says(b, MADE)}, KINDS = {top: ['line', 'logo', 'button'], end: ['made']};
    const times = (kind, box = document, skip = []) => Math.min(...KINDS[kind].map(p => PARTS[p](box).filter(e => !skip.some(b => b.contains(e))).length));
    const text = (tag, cls, t, css) => el(tag, css, {className: cls, textContent: t, translate: false});
    const picture = (size, css = '') => { const i = el('img', css, {alt: '', width: size, height: size}); i.onerror = () => { i.onerror = null; i.src = FACE; }; i.src = looks.get(new URL('logo-soft.webp', location.href).href) === false ? FACE : 'logo-soft.webp'; return i; };
    const button = () => { const a = el('a', 'display: inline-grid !important; visibility: visible !important; opacity: 1 !important; position: relative; place-items: center; width: 251px; height: 38px; color: #fff; text-decoration: none; font: italic 800 27px/1 "Barlow Title", "Barlow Condensed", sans-serif; text-transform: uppercase;', {className: 'channel', href: LINK, target: '_blank', rel: 'noopener'}, el('span', 'padding: 5px 22px; background: #3a0713; border: 1px solid #ecb0ac;', {textContent: NAME, translate: false})); a.setAttribute('aria-label', NAME + ' on YouTube, opens in a new tab'); return a; };
    const invite = () => { const a = el('a', 'display: inline-grid !important; visibility: visible !important; opacity: 1 !important; position: relative; place-items: center; min-width: 67px; height: 38px; color: #fff; text-decoration: none; font: italic 800 27px/1 "Barlow Title", "Barlow Condensed", sans-serif; text-transform: uppercase;', {className: 'discord', href: JOIN, target: '_blank', rel: 'noopener'}, el('span', 'padding: 5px 8px; background: #171c52; border: 1px solid #b8bef6;', {textContent: 'Discord', translate: false})); a.setAttribute('aria-label', 'My Discord server, opens in a new tab'); return a; };
    const dress = box => { if (window.Channel) for (const a of box.querySelectorAll('.channel, .discord')) window.Channel(a); };
    // The part that is missing, where it belongs. What is still there stays untouched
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
    // When its place is gone too, or it keeps disappearing: somewhere else, each time in another spot, with the same text and the same button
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
  { const go = () => { credit(); setInterval(credit, 2000); }; document.readyState === 'complete' ? go() : addEventListener('DOMContentLoaded', go); }
  /*~~*/

  // ---- Links to one crosshair ----
  /* The whole code as about ten letters. Every setting has a fixed range, so a crosshair is one big number; common values cost less than rare ones (an entropy coder, like in a zip file).
     Nothing is rounded: `shortLink` reads every link back and only gives it out when exactly the same code comes back, otherwise the long link is used.
     The first part of the number is a check: a link that was cut off or has a typo opens nothing instead of the wrong crosshair.
     NEVER CHANGE ANYTHING between here and the end of `short`: not the tables, not the letters, not the order. The links in videos would open other crosshairs or none.
     A new way of packing needs a sign in front that no link has now (- or _), and this one has to stay next to it. test-tools\shortlink.js checks old links (links-forever.json).
     A line: key, kind, default, least, most (in thousandths for kind n), how often Aim Down Sights has the same as Primary (of 64), what the table depends on, tables.
     In the tables: d the default, i the same as the line before it (inner lines, or the length), e something else. */
  const PAGE = 'https://variantfps.github.io/crosshair/', RULES = `c i 0 0 8 62 - 8:687,d:590,5:502,1:469,4:452,3:383,2:372,6:355,7:223,e:63
h b 1 0 1 50 - d:1452,e:2644
t i 1 1 6 56 h d:4032,e:64/d:2581,2:1305,3:120,4:29,e:61
o n 500 0 1000 48 h d:4028,e:68/1000:3572,150:132,200:101,300:59,250:54,d:49,e:129
d b 0 0 1 49 - d:2262,e:1834
z i 2 1 6 45 d d:4030,e:66/d:1851,4:1421,6:658,3:74,5:27,e:65
a n 1000 0 1000 49 d d:4032,e:64/d:3065,300:174,700:156,400:117,i:109,600:101,750:64,650:45,350:35,200:32,e:198
f b 1 0 1 60 - d:399,e:3697
s b 1 0 1 62 - d:4063,e:33
m b 0 0 1 62 - d:4063,e:33
0b b 1 0 1 60 - d:3899,e:197
0t i 2 0 10 23 0b d:3879,4:56,10:45,8:30,e:86/d:1131,4:1053,10:836,8:559,6:420,e:97
0g b 0 0 1 43 - d:2109,e:1987
0l i 6 0 20 13 0g+0b d:3831,1:45,2:36,0:31,3:29,4:24,e:100/1:1116,2:814,3:650,4:512,5:249,d:227,7:190,8:83,9:49,10:36,e:170/1:808,2:646,0:551,3:518,4:433,d:404,5:247,7:179,8:101,9:49,e:160/0:1116,1:592,2:548,3:442,4:399,5:269,d:218,7:186,8:128,9:54,e:144
0v i 6 0 20 32 0g+0l< d:2940,0:176,2:167,3:157,1:154,4:135,5:120,7:80,8:44,e:123/d:3996,e:100/d:3982,e:114/d:4017,e:79/3:666,2:626,1:607,5:571,4:528,d:432,7:307,8:105,10:75,9:72,e:107/0:1362,2:1032,3:658,4:458,d:189,5:155,7:95,8:49,e:98/1:1057,0:869,3:623,4:561,5:273,7:269,d:239,8:93,e:112/0:604,2:531,1:463,d:430,5:420,4:365,3:364,7:301,8:221,9:122,e:275
0o n 3000 0 20000 17 0b d:3853,1000:45,0:42,2000:38,4000:25,e:93/1000:847,0:781,2000:708,d:637,4000:459,5000:246,6000:141,7000:81,8000:50,9000:43,e:103
0a n 800 0 1000 44 0b+h d:3590,1000:336,e:170/d:3659,1000:284,e:153/1000:3207,500:134,700:95,600:93,300:92,400:85,750:67,650:56,550:40,200:36,d:12,e:179/1000:2735,0:426,300:253,500:174,600:110,400:107,700:62,750:31,450:25,d:13,e:160
0m b 0 0 1 53 - d:3302,e:794
0s n 1000 0 3000 47 0m d:4032,e:64/17:1447,21:394,39:348,15:286,12:262,51:170,18:119,76:117,64:95,37:87,d:47,e:724
0f b 1 0 1 55 f d:784,e:3312/d:2554,e:1542
0e n 1000 0 3000 47 0f d:4031,e:65/61:1640,117:724,144:494,d:479,339:226,283:224,444:99,394:90,617:29,e:91
1b b 1 0 1 54 - d:3645,e:451
1t i 2 0 10 20 1b d:3970,e:126/d:903,10:849,4:747,8:655,6:513,i:323,9:25,e:81
1g b 0 0 1 42 0g+1b d:4063,e:33/d:3136,e:960/d:4063,e:33/d:4063,e:33
1l i 2 0 10 15 1b d:3971,e:125/d:949,1:708,3:556,4:479,i:424,0:301,5:238,6:143,7:98,8:61,e:139
1v i 2 0 10 32 1g+1l< d:2697,0:558,1:203,3:139,4:137,5:89,6:71,i:43,7:35,8:25,e:99/d:3997,e:99/d:4014,e:82/d:3626,i:376,e:94/1:1092,d:814,4:654,3:573,5:373,6:294,10:76,7:76,9:29,8:27,e:88/0:1692,d:976,3:548,4:477,5:131,6:65,7:59,8:32,9:32,e:84/0:1861,1:684,4:437,3:367,5:342,6:118,d:72,7:56,8:53,10:29,e:77/0:1855,1:479,d:411,3:270,4:226,6:224,5:194,7:125,8:98,9:85,e:129
1o n 10000 0 40000 10 1b+0g d:3917,e:179/d:3789,1000:38,3000:34,2000:33,4000:32,e:170/4000:533,3000:514,5000:467,2000:377,6000:343,8000:332,1000:305,7000:302,i:239,9000:174,d:142,e:368/1000:914,2000:679,3000:574,i:501,4000:498,0:388,5000:273,6000:111,7000:30,8000:25,d:12,e:91
1a n 350 0 1000 29 1b+h d:3868,i:75,1000:33,e:120/d:3882,i:68,1000:30,e:116/i:1836,1000:550,400:228,700:198,300:180,500:168,600:143,750:132,550:110,650:105,d:77,e:369/i:1652,1000:1231,0:221,600:205,700:153,500:143,400:129,300:72,550:51,750:45,d:36,e:158
1m b 1 0 1 50 0m d:4063,e:33/d:2049,e:2047
1s n 1000 0 3000 45 1m+1b d:3994,e:102/d:4031,e:65/d:3998,e:98/i:1273,17:1194,21:376,15:274,12:216,18:139,11:89,39:88,d:77,51:58,e:312
1f b 1 0 1 51 0f+f d:4063,e:33/d:4059,e:37/d:2027,e:2069/d:2051,e:2045
1e n 1000 0 3000 46 1f+0f d:4031,e:65/d:4016,e:80/61:1483,d:1195,117:770,144:387,283:94,339:51,e:116/i:2897,d:821,394:79,117:76,283:62,144:40,e:121`;
  const short = (() => {
    const LETTERS = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', CHECK = 3361, WHITE = 'FFFFFFFF', FINE = [1200, 500, 1200, 1196];      // no 0, O, I or l: they look alike
    const rules = RULES.split('\n').map(line => { const [key, kind, def, min, max, same, after, all] = line.split(' '); return {key, kind, def: +def, min: +min, max: +max, same: +same, after: after === '-' ? [] : after.split('+'), tables: all.split('/').map(t => t.split(',').map(x => x.split(':')))}; }), rule = Object.fromEntries(rules.map(r => [r.key, r]));
    /** One way through all settings, for writing and for reading. pick(weights, i): one of several, i when writing. flat(n, v): one of n that are equally common. Gives the check. */
    function walk(st, parts, pick, flat) {
      let sum = 1; const note = v => { sum = (sum * 31 + v + 7) % CHECK; return v; };
      const yes = (is, often, all = 64) => note(pick([often, all - often], is ? 0 : 1) ? 0 : 1);
      const fine = (want, max, weights) => { const d = pick(weights, want % 1000 ? want % 100 ? want % 10 ? 3 : 2 : 1 : 0), step = 10 ** (3 - d); return step * flat(max / step + 1, want / step); };      // in thousandths: 0 to 3 digits behind the dot
      const color = hex => { const n = parseInt(hex, 16) || 0, rgb = flat(2 ** 24, Math.floor(n / 256)), a = pick([250, 6], n % 256 === 255 ? 0 : 1) ? flat(256, n % 256) : 255; return note(rgb * 256 + a).toString(16).padStart(8, '0').toUpperCase(); };
      const style = (s, was) => {
        const v = {}, value = name => { const r = rule[name.replace('<', '')], x = v[r.key]; return name.endsWith('<') ? Math.min(3, x) : r.kind === 'b' ? x : +(x !== r.def); };
        for (const {key, kind, def, min, max, same, after, tables} of rules) {
          const unit = kind === 'n' ? 1000 : 1, want = Math.round(s[key] * unit);
          if (was && yes(want === was[key], same)) v[key] = was[key];
          else {
            const like = /^[01]v$/.test(key) ? v[key[0] + 'l'] : key[0] === '1' ? v['0' + key.slice(1)] : key === 'a' ? v.o : def;
            const t = tables[after.reduce((n, name) => n * (name.endsWith('<') ? 4 : 2) + value(name), 0)], means = t.map(([x]) => x === 'd' ? def : x === 'i' ? like : x === 'e' ? null : +x), found = means.indexOf(want);
            const x = means[pick(t.map(y => +y[1]), found < 0 ? t.length - 1 : found)];
            v[key] = x !== null ? x : kind === 'b' ? 1 - def : kind === 'i' ? min + flat(max - min + 1, want - min) : fine(want, max, FINE);
          }
          if (!(v[key] >= min && v[key] <= max)) throw new RangeError(key); note(v[key]); s[key] = v[key] / unit;
        }
        const own = s.u; s.u = was && yes(own === was.u, 48) ? was.u : v.c === 8 || yes(own !== WHITE, 1, 256) ? color(own) : WHITE; v.u = s.u; s.b = v.c === 8 ? 1 : 0; return v;
      };
      const G = st.G, all = pick([24, 3400, 24, 24, 500, 100, 12, 12], G.p + 2 * G.c + 4 * G.s); note(all); G.p = all & 1; G.c = all >> 1 & 1; G.s = all >> 2 & 1;
      parts.A = yes(parts.A, G.s && !G.p ? 62 : 1); parts.S = yes(parts.S, G.s ? 40 : 1); const P = style(st.P, null); if (parts.A) style(st.A, P);
      if (parts.S) { const s = st.S; s.d = yes(s.d, 60); s.c = note(flat(9, s.c)); s.t = s.c === 8 || yes(s.t !== WHITE, 1, 256) ? color(s.t) : WHITE; s.b = s.c === 8 ? 1 : 0; s.s = note(fine(Math.round(s.s * 1000), 4000, [600, 2700, 500, 296])) / 1000; s.o = note(fine(Math.round(s.o * 1000), 1000, [1200, 1200, 1500, 196])) / 1000; }
      return sum;
    }
    function write(code) {
      const st = decode(code).state, steps = [], X = st.X; if ([X.G, X.P, X.A, X.S, X.rest].some(l => l.length)) return null;      // settings this page doesn't know: the long link keeps them
      const has = code.split(';'), sum = walk(st, {A: has.includes('A'), S: has.includes('S')}, (w, i) => { steps.push([w.slice(0, i).reduce((a, b) => a + b, 0), w[i], w.reduce((a, b) => a + b, 0)]); return i; }, (n, v) => { steps.push([v, 1, n]); return v; });
      let x = BigInt(1); for (const [from, much, all] of steps.reverse()) x = x / BigInt(much) * BigInt(all) + x % BigInt(much) + BigInt(from);
      x = x * BigInt(CHECK) + BigInt(sum); let l = ''; for (const n = BigInt(58); x > 0; x /= n) l = LETTERS[Number(x % n)] + l; return l;
    }
    function read(l) {
      let x = BigInt(0); for (const c of l) { const i = LETTERS.indexOf(c); if (i < 0) return null; x = x * BigInt(58) + BigInt(i); }
      const sum = Number(x % BigInt(CHECK)), st = defaults(), parts = {}, take = n => { const r = Number(x % BigInt(n)); x /= BigInt(n); return r; }; x /= BigInt(CHECK);
      const is = walk(st, parts, w => { const all = w.reduce((a, b) => a + b, 0); let r = take(all), i = 0; while (r >= w[i]) r -= w[i++]; x = x * BigInt(w[i]) + BigInt(r); return i; }, take);
      if (is !== sum || x !== BigInt(1)) return null; st.X.keepA = !!parts.A; st.X.keepS = !!parts.S; return encode(st);
    }
    return {write, read: l => { try { return l.length < 400 ? read(l) : null; } catch { return null; } }};
  })();
  /** The link to a crosshair. It always leads to this page on the internet, also when the page runs on somebody's own computer. */
  function linkTo(code) {
    let l = null; try { l = short.write(code); if (short.read(l) !== code || ['create', 'random', 'test', 'library'].includes(l)) l = null; } catch { l = null; }
    return PAGE + '#' + (l || 'c=' + encodeURIComponent(code));
  }
  /** What the part behind the # says: the code, '' when it is a link that can't be read, null when it is no link to a crosshair. */
  function linked(hash) {
    let h = String(hash).replace(/^[^#]*#/, '').trim(); if (h.startsWith('c=')) { h = h.slice(2); try { return decodeURIComponent(h); } catch { return h; } }
    const l = /^[1-9A-HJ-NP-Za-km-z]*/.exec(h)[0]; return !h || ['create', 'random', 'test', 'library'].includes(h) ? null : short.read(l) || '';      // some apps put a dot or a bracket behind a link
  }

  window.Crosshair = {linkTo, linked, credit, display, goes, outBy, firing, rest, gap, place, setFire, fireBy, moveBy, topped, fades, most, spray, nextShot, pace, shooting, running, shown, coded, size, COLORS, FIELDS, SECTION, LOOK, defaults, decode, encode, hex8, text, clamp, round3, ownAds, adsStyle, sniper, color, pieces, paint, draw, drawSniper, reach, rgba};
})();
