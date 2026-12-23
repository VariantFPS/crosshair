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
      notes.push(`${SECTION[sec]} says "custom color", but the color itself is missing. VALORANT can refuse a code like this. The code at the top has white filled in: open it in Create to pick the right color.`);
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

  /** Color as {hex, alpha}. For the sniper dot pass its section; its custom color is in "t". */
  function color(sec, isSniper) {
    if (sec.c !== 8) return {hex: COLORS[sec.c][1], alpha: 1};
    const h = isSniper ? sec.t : sec.u;
    return {hex: h.slice(0, 6), alpha: parseInt(h.slice(6), 16) / 255};
  }

  // ---- Drawing. All sizes are game pixels; the middle of the screen is a corner between four pixels. ----

  /* Points nobody has published. The owner compared the codes in TEST-IN-GAME.md with VALORANT on 2026-12-23 and they
     matched, so don't change these without a new check. The two spreads were not part of that check and are estimates.
     oddDown: the extra pixel of an odd thickness goes down and right (true) or up and left (false)
     perPiece: every line has its own outline, so outlines cut into lines they touch */
  const LOOK = {oddDown: true, perPiece: true, moveSpread: 14, fireSpread: 12, sniperRadius: 2.5};

  const start = t => LOOK.oddDown ? -Math.floor(t / 2) : -Math.ceil(t / 2);

  /** The rectangles of a crosshair, in drawing order: [{part, arm, x, y, w, h, alpha}] around 0,0. */
  function pieces(s, move, fire) {
    const out = [];
    for (const n of ['1', '0']) {
      if (!s[n + 'b'] || !s[n + 't']) continue;
      const th = s[n + 't'], len = s[n + 'l'], tall = s[n + 'g'] ? s[n + 'v'] : len, a = s[n + 'a'], b = start(th);
      const off = Math.round(s[n + 'o'] + (s[n + 'm'] ? (move || 0) * LOOK.moveSpread * s[n + 's'] : 0) + (s[n + 'f'] ? (fire || 0) * LOOK.fireSpread * s[n + 'e'] : 0));
      const add = (arm, x, y, w, h, alpha) => { if (w > 0 && h > 0) out.push({part: n === '0' ? 'inner' : 'outer', arm, x, y, w, h, alpha}); };
      add('right', off, b, len, th, a);
      add('left', -off - len, b, len, th, a);
      add('top', b, -off - tall, th, tall, s.f && s[n + 'f'] ? a * (1 - clamp(fire || 0, 0, 1)) : a);
      add('bottom', b, off, th, tall, a);
    }
    if (s.d) out.push({part: 'dot', arm: 'dot', x: start(s.z), y: start(s.z), w: s.z, h: s.z, alpha: s.a});
    return out;
  }

  /** The filled rectangles to paint, in order: [{x, y, w, h, hex, alpha}]. */
  function paint(s, move, fire) {
    const col = color(s), list = pieces(s, move, fire), ops = [], t = s.t;
    const ring = p => s.h && s.o > 0 ? [[p.x - t, p.y - t, p.w + 2 * t, t], [p.x - t, p.y + p.h, p.w + 2 * t, t], [p.x - t, p.y, t, p.h], [p.x + p.w, p.y, t, p.h]]
      .map(([x, y, w, h]) => ({x, y, w, h, hex: '000000', alpha: s.o * (p.arm === 'top' && s.f && fire ? 1 - clamp(fire, 0, 1) : 1)})) : [];
    const fill = p => ({x: p.x, y: p.y, w: p.w, h: p.h, hex: col.hex, alpha: p.alpha * col.alpha});
    if (LOOK.perPiece) for (const p of list) ops.push(...ring(p), fill(p));
    else ops.push(...list.flatMap(ring), ...list.map(fill));
    return ops.filter(o => o.alpha > 0);
  }

  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(0, 2), 16)},${parseInt(hex.slice(2, 4), 16)},${parseInt(hex.slice(4, 6), 16)},${a})`;

  /** Draws a crosshair with its middle at cx, cy. px: canvas pixels for one game pixel. */
  function draw(ctx, s, cx, cy, px, move, fire) {
    for (const o of paint(s, move, fire)) {
      ctx.fillStyle = rgba(o.hex, o.alpha);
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

  window.Crosshair = {size, COLORS, FIELDS, SECTION, LOOK, defaults, decode, encode, hex8, text, clamp, round3, ownAds, adsStyle, sniper, color, pieces, paint, draw, drawSniper, reach, rgba};
})();
