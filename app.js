/* Made by Variant. Valorant Crosshair Editor By Variant. https://www.youtube.com/@VariantFPS */
(function () {
  'use strict';
  const C = window.Crosshair, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); e.append(...kids.filter(k => k != null)); return e; };
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- What is open ----
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('variant-crosshairs')); } catch { return null; } },
    set(v) { try { localStorage.setItem('variant-crosshairs', JSON.stringify({...store.get(), ...v})); } catch { /* private window: works, just isn't kept */ } },
  };
  let profiles = [{name: 'My crosshair', code: '0'}], at = 0;
  const saved = store.get();
  if (saved && Array.isArray(saved.profiles)) {
    const ok = saved.profiles.filter(p => p && typeof p.name === 'string' && !C.decode(p.code).error);
    if (ok.length) { profiles = ok; at = C.clamp(saved.at | 0, 0, ok.length - 1); }
  }
  let mine = C.decode(profiles[at].code).state, tested = null, notes = [];
  let view = 'random', tab = 'P', aim = 'P', sim = 'stand', scene = 0, refreshers = [], simFrom = 0;

  // ---- Display: which resolution you play at. [name, width, height, stretched to fill a 16:9 screen]. What is saved is the place in this list, so new ones go to its end ----
  const RES = [['Same as my screen'], ['2560 × 1440', 2560, 1440], ['1920 × 1080', 1920, 1080], ['1440 × 1080 stretched', 1440, 1080, 1], ['1280 × 1024 stretched', 1280, 1024, 1], ['1280 × 960 stretched', 1280, 960, 1], ['1024 × 768 stretched', 1024, 768, 1], ['3840 × 2160 (4K)', 3840, 2160], ['1680 × 1050 stretched', 1680, 1050, 1], ['3440 × 1440', 3440, 1440], ['2560 × 1080', 2560, 1080], ['1920 × 1200', 1920, 1200], ['2560 × 1600', 2560, 1600]];
  const RATIOS = [['16:9', [2, 1, 7]], ['4:3, 5:4 or 16:10, stretched to 16:9', [3, 5, 6, 4, 8]], ['16:10 screen', [11, 12]], ['21:9 ultrawide', [9, 10]]], HD = 2, WIDE = 16 / 9;
  /** How much wider than high a crosshair gets when the game's picture is pulled over a 16:9 screen, and how much wider enemies get on a screen that isn't 16:9: the game always shows the same part of the world (103 degrees). */
  const pulled = i => RES[i][3] ? WIDE / (RES[i][1] / RES[i][2]) : 1, broad = i => RES[i][1] && !RES[i][3] ? RES[i][1] / RES[i][2] / WIDE : 1;
  let screen_ = saved && RES[saved.display] && RES[saved.display][1] ? saved.display : HD; C.display(RES[screen_][2]);
  const lists = () => RATIOS.map(([name, l]) => { const g = document.createElement('optgroup'); g.label = name; g.append(...l.map(i => el('option', {value: i, textContent: RES[i][0]}))); return g; });
  const fits_ = new WeakMap();                                      // the same crosshair for other displays, so that the way back leads to exactly that one
  /** The crosshair for another display: its lines go out by as many pixels as before. Codes that show the game's real spread (more than 30 pixels) stay as they are. */
  function refit(s, from, to) {
    const all = fits_.get(s) || {[from]: s}; if (all[to]) return all[to]; const p = {...s}; let any = false;
    for (const n of ['0', '1']) if (lineOn(s, n)) {
      const was = C.firing(s, n), f = C.goes('fire', was, 0, from), m = s[n + 'm'] ? C.goes('move', s[n + 's'], was, from) : 0, at = Math.round(s[n + 'o']) + C.rest(was, from);
      if (f && f <= 30) { p[n + 'e'] = C.outBy('fire', f, 0, to, at); p[n + 'o'] = Math.max(0, at - C.rest(p[n + 'e'], to)); any = true; } if (m && m <= 30) { p[n + 's'] = C.outBy('move', m, C.firing(p, n), to); any = true; }
    }
    if (!any) return s; all[to] = p; fits_.set(s, all); fits_.set(p, all); return p;
  }
  /** The display's name for a sentence: '' for 1920 x 1080, which everything is drawn for when nothing else is picked. */
  const named = () => RES[screen_][0].replace(/ (stretched|\(.*)$/, ''), on_ = () => screen_ === HD ? '' : ` at ${named()}`;
  const refitAll = (st, from, to) => from === to ? st : {...st, P: refit(st.P, from, to), A: refit(st.A, from, to)};

  let trying = null;                                                // a crosshair from the list that is open in the test
  let rolls = [];                                                   // rolls: [{list, pick}], the last one is open
  const rolled = () => { const r = rolls[rolls.length - 1]; return r && r.list[r.pick]; };
  const shown = () => trying ? trying : view === 'test' ? tested || C.defaults() : view === 'random' ? rolled() || C.defaults() : mine;
  const which = () => view === 'test' || view === 'random' ? aim : tab === 'G' ? 'P' : tab;
  const save = () => { profiles[at].code = C.encode(mine); store.set({profiles, at}); };

  // ---- Backgrounds, drawn here. No game pictures are used. ----
  const grad = (g, y0, y1, a, b) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
  function room(g, w, h, c) {
    const y = Math.round(h * (c.y || .62)), box = (x, top, bw, bh, col, side) => { g.fillStyle = col; g.fillRect(x, top, bw, bh); g.fillStyle = side; g.fillRect(x + bw, top + 4, Math.round(bw * .28), bh - 4); g.strokeStyle = side; g.lineWidth = 1; g.strokeRect(x + 4.5, top + 4.5, bw - 9, bh - 9); };
    g.fillStyle = grad(g, 0, y, c.wall[0], c.wall[1]); g.fillRect(0, 0, w, y);
    g.fillStyle = grad(g, y, h, c.floor[0], c.floor[1]); g.fillRect(0, y, w, h - y);
    if (c.sky) { g.fillStyle = grad(g, 0, h * .34, c.sky[0], c.sky[1]); g.fillRect(0, 0, w, h * .34); }
    g.fillStyle = c.line; for (let x = w * .16; x < w; x += w * .3) g.fillRect(Math.round(x), c.sky ? Math.round(h * .34) : 0, 1, y - (c.sky ? Math.round(h * .34) : 0));
    g.fillRect(0, y, w, 2); if (c.plain) return;
    box(Math.round(w * .06), y - Math.round(h * .2), Math.round(w * .24), Math.round(h * .29), c.box[0], c.box[1]);
    // a target dummy next to the middle, to judge the size
    const x = Math.round(w * .74), k = h / 200; g.fillStyle = c.body;
    g.beginPath(); g.arc(x, h * .5, 6 * k, 0, 7); g.fill(); g.fillRect(x - 8 * k, h * .5 + 8 * k, 16 * k, 24 * k); g.fillRect(x - 7 * k, h * .5 + 32 * k, 5 * k, 24 * k); g.fillRect(x + 2 * k, h * .5 + 32 * k, 5 * k, 24 * k);
  }
  const SCENES = [
    ['Range', {wall: ['#5d6b78', '#7c8a96'], floor: ['#4b545d', '#2f363d'], line: '#465059', box: ['#8d6f4a', '#5f4a31'], body: '#c9ced2'}],
    ['Desert', {sky: ['#6fa9d6', '#c4dcea'], wall: ['#d9b987', '#c49f69'], floor: ['#c9a876', '#a88656'], line: '#a98757', box: ['#5d8a87', '#406361'], body: '#3b3a3f'}],
    ['Night', {wall: ['#1b1f35', '#2a2f4d'], floor: ['#191b29', '#0d0e17'], line: '#3b4168', box: ['#4a2d55', '#2f1c38'], body: '#7d86b5'}],
    ['Snow', {sky: ['#b9cfdd', '#e8f0f4'], wall: ['#dfe6ea', '#c6d1d8'], floor: ['#f3f6f8', '#d5dee4'], line: '#aebcc6', box: ['#a94b3d', '#76322a'], body: '#4d565e'}],
  ];

  // ---- Preview ----
  const strip = $('#strip'), zoom = $('#zoom'); let bg = [], cut = [];
  function fit(cv) {
    const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1, w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; }
    return false;
  }
  const PANES = [['P', 'Primary', 'Primary'], ['A', 'Aim Down Sights', 'ADS'], ['S', 'Sniper Scope', 'Sniper']];
  function backgrounds() {
    const w = strip.width, h = strip.height; bg = []; cut = [];
    for (let i = 0; i < 3; i++) {
      const x0 = Math.round(w * i / 3), x1 = Math.round(w * (i + 1) / 3), c = document.createElement('canvas'); c.width = x1 - x0; c.height = h;
      room(c.getContext('2d'), c.width, h, SCENES[scene][1]); bg.push(c); cut.push(x0);
    }
  }
  /** The room behind the zoomed picture. A very big crosshair is zoomed so little that the room of the small picture would not fill it: then it gets a bigger one. */
  let hall_ = null; function hall(b, w, h) { if (w <= b.width && h <= b.height) return b; if (hall_ && hall_.of === b && hall_.width >= w && hall_.height >= h) return hall_; hall_ = document.createElement('canvas'); hall_.width = Math.max(w, b.width); hall_.height = Math.max(h, b.height); hall_.of = b; room(hall_.getContext('2d'), hall_.width, hall_.height, SCENES[scene][1]); return hall_; }
  /** Create and Check a code: how far the lines are open at the time t. It starts when "Moving" or "Shooting" is pressed and repeats. */
  function motion(t) {
    if (sim === 'stand') return [0, 0]; t = Math.max(0, t - simFrom);
    if (sim === 'move') return [C.running(t % 2300, 1700), 0];
    return [0, C.shooting(t % (C.shooting.long + 300)).f];
  }
  function scope(g, cx, cy, px, w, h, r) {
    g.fillStyle = '#050506'; g.beginPath(); g.rect(0, 0, w, h); g.arc(cx, cy, r, 0, Math.PI * 2, true); g.fill();
    g.fillRect(cx - r, cy - px / 2, r * .82, px); g.fillRect(cx + r * .18, cy - px / 2, r * .82, px); g.fillRect(cx - px / 2, cy + r * .18, px, r * .82);
  }
  /** A bullet line from the gun, with a flash. q runs from 0 to 1 while the bullet flies. */
  function bullet(g, from, to, q, u, n) {
    const at = k => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k], a = at(Math.max(0, q * 1.5 - .55)), b = at(Math.min(1, q * 1.5));
    for (const [thick, color] of [[7, 'rgba(255,150,40,.45)'], [3, '#fff3b0']]) { g.strokeStyle = color; g.lineWidth = thick * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
    if (q < .5) { g.fillStyle = 'rgba(255,190,80,.85)'; g.beginPath(); for (let i = 0; i < 12; i++) { const d = (i % 2 ? 9 : 25) * u, c = i * Math.PI / 6 + n; g.lineTo(from[0] + d * Math.cos(c), from[1] - 10 * u + d * Math.sin(c)); } g.fill(); }
  }
  const target = (g, k, cx, cy, px, m, w, h, r) => {
    const s = shown();
    if (k === 'S') {
      scope(g, cx, cy, px, w, h, r); C.drawSniper(g, C.sniper(s), cx, cy, px);
    } else C.draw(g, k === 'A' ? C.adsStyle(s) : s.P, cx, cy, px, m[0], m[1]);
  };
  function frame(t) {
    if ($('#stage').hidden || !strip.offsetWidth) return;
    const resized = fit(strip); fit(zoom); if (resized || !bg.length) backgrounds();
    const m = motion(t || 0), g = strip.getContext('2d');
    bg.forEach((b, i) => {
      g.save(); g.translate(cut[i], 0); g.beginPath(); g.rect(0, 0, b.width, b.height); g.clip(); g.drawImage(b, 0, 0);
      const d = devicePixelRatio || 1, on = PANES[i][0] === which(), name = PANES[i][b.width / d < 116 ? 2 : 1].toUpperCase();
      target(g, PANES[i][0], Math.round(b.width / 2), Math.round(b.height / 2), 1, m, b.width, b.height, Math.min(b.width, b.height) * .46);
      g.font = `600 ${13 * d}px "Barlow Condensed", sans-serif`; const tw = Math.ceil(g.measureText(name).width), tx = Math.round((b.width - tw) / 2);
      g.fillStyle = on ? '#d6182a' : '#0c0d10d9'; g.fillRect(tx - 7 * d, 6 * d, tw + 14 * d, 20 * d); g.fillStyle = '#fff'; g.fillText(name, tx, 20.5 * d);
      if (on) { g.strokeStyle = '#fff'; g.lineWidth = 2 * d; g.strokeRect(d, d, b.width - 2 * d, b.height - 2 * d); }
      g.restore();
    });
    const z = zoom.getContext('2d'), W = zoom.width, H = zoom.height, s = shown(), k = which(), half = Math.min(W, H) / 2;
    const reach = k === 'S' ? C.sniper(s).s * C.LOOK.sniperRadius + 4 : C.reach(k === 'A' ? C.adsStyle(s) : s.P) + 2;
    const d = devicePixelRatio || 1, px = Math.max(1, Math.floor([10, 8, 6, 5, 4, 3, 2, 1].map(v => v * d).find(v => v * reach <= half) || 1));
    const cx = Math.round(W / 2), cy = Math.round(H / 2), sw = W / px, sh = H / px, b = hall(bg[PANES.findIndex(p => p[0] === k)], Math.ceil(sw), Math.ceil(sh));
    z.imageSmoothingEnabled = false; z.fillStyle = '#000'; z.fillRect(0, 0, W, H);
    z.drawImage(b, Math.round(b.width / 2) - cx / px, Math.round(b.height / 2) - cy / px, sw, sh, 0, 0, W, H);
    if (k === 'S') C.drawSniper(z, C.sniper(s), cx, cy, px); else C.draw(z, k === 'A' ? C.adsStyle(s) : s.P, cx, cy, px, m[0], m[1]);
    if (px >= 5) { z.fillStyle = 'rgba(0,0,0,.13)'; for (let x = cx % px; x < W; x += px) z.fillRect(x, 0, 1, H); for (let y = cy % px; y < H; y += px) z.fillRect(0, y, W, 1); }
    z.font = `700 ${12 * d}px Barlow, sans-serif`; z.fillStyle = '#000b'; z.fillRect(0, H - 20 * d, 42 * d, 20 * d); z.fillStyle = '#fff'; z.fillText(`${px}×`, 8 * d, H - 6 * d);
  }

  // ---- Test crosshair: look at it at its real size, move and shoot ----
  // One game pixel is one screen pixel when the game runs at the screen's own resolution. A lower one is stretched to fill the screen,
  // which stretches the crosshair but not the enemies. Enemy size: 70.5 degrees of vertical view, a person of about 1.8 m.
  const FAR = [10, 20, 30, 50], big = $('#big'), view3 = $('#bigview'), layer = document.createElement('canvas'), GROUND = 1.65, RUN = 5.4;
  let far = 20, res = C.clamp((saved && saved.res) | 0, 0, RES.length - 1), back = null, gun = 'P', me = null, tryRaf = 0; const keys = new Set(); layer.width = layer.height = 600;
  const start = () => ({t: 0, last: 0, x: 0, v: 0, cam: [0, 0], mouse: null, off: [0, 0], m: 0, f: 0, n: 0, k: 0, next: 0, shotAt: -1e9, to: [0, 0], down: false, ads: false, move: false, fire: false, holes: [], men: [0, -.55, .6].map(at => ({at, x: null, hit: null}))});
  const aiming = () => gun === 'P' && me.ads ? 'A' : gun, firing = () => me.down || me.fire;
  function measure() {
    const W = view3.width, H = view3.height, d = devicePixelRatio || 1, whole = !!document.fullscreenElement, SW = whole ? W : screen.width * d, SH = whole ? H : screen.height * d, [, gw, gh, full] = RES[res], sy = gh ? SH / gh : 1;
    return {W, H, d, sx: full ? SW / gw : sy, sy, high: gh || (matchMedia('(pointer: coarse)').matches ? C.display() : Math.round(C.clamp(SH, 720, 4320))), broad: broad(res), K: .7071 * SH, z: {P: 1, A: 1.25, S: 2.5}[aiming()], wall: far + 9, half: Math.min(9, W * .4 * far / (.7071 * SH))};
  }
  function shoot(q) {
    const near = .0012 + me.m * .105 + me.f * .009, rnd = () => (Math.random() + Math.random() - 1) * near * q.K, at = [rnd(), rnd() - me.f * me.f * .022 * q.K];
    me.n++; me.k = C.nextShot(me.k, me.t - me.shotAt); me.shotAt = me.t; me.next = me.t + (gun === 'S' ? 1200 : C.pace); me.to = at;
    const p = [me.cam[0] + at[0] / q.z, me.cam[1] + at[1] / q.z];
    for (const b of me.men) {
      const x = p[0] * far / q.K - (b.x - me.x), y = p[1] * far / q.K;
      if (b.hit == null && (Math.hypot(x, y) < .13 || (Math.abs(x) < .24 && y > .14 && y < GROUND))) { b.hit = me.t; me.f = Math.min(1, me.f + 1 / 2); return; }
    }
    const y = p[1] * q.wall / q.K; if (y < GROUND) { me.holes.push([me.x + p[0] * q.wall / q.K, y]); if (me.holes.length > 40) me.holes.shift(); }
    me.f = Math.min(1, me.f + 1 / 2);
  }
  function step(ms, q) {
    const s = ms / 1000; me.t += ms;
    const dir = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0) || (me.move ? (Math.floor(me.t / 900) % 2 ? 1 : -1) : 0), want = dir * RUN * (keys.has('walk') ? .5 : 1), brakes = me.v && (want * me.v <= 0 || Math.abs(want) < Math.abs(me.v));
    me.v += C.clamp(want - me.v, -(brakes ? 60 : 40) * s, (brakes ? 60 : 40) * s); me.x += me.v * s;
      // as in my videos from VALORANT: closed, half and full, nothing in between. The lines close at once when you stop or turn around, stay closed for 6 pictures, then half for 5 or 6, then full
      const fast = Math.abs(me.v) / RUN, goal = (brakes && want * me.v <= 0) || fast < .2 ? 0 : fast < .88 ? .5 : 1; me.m = goal < me.m ? Math.max(goal, me.m - s / .025) : goal;
    if (me.mouse) { const e = Math.exp(-6 * s); me.off = me.off.map(v => v * e); me.cam = me.mouse.map((v, i) => v - me.off[i]); }
    if (firing() && me.t >= me.next) shoot(q);
    if (me.t - me.shotAt > 130) me.f = Math.max(0, me.f - s / .45);
    for (const b of me.men) {
      if (b.x == null) b.x = b.at * q.half;
      else if (b.hit != null && me.t - b.hit > 1100 && !b.up) { b.x = me.x + (Math.random() * 2 - 1) * q.half; b.up = true; }
      if (b.hit != null && me.t - b.hit > 1350) { b.up = false; b.hit = null; }
      if (Math.abs(b.x - me.x) > q.half * 1.6 + 1) b.x -= Math.sign(b.x - me.x) * (q.half * 3 + 1);      // you walked past it: it comes in from the other side
    }
  }
  function drawTest(q) {
    const g = view3.getContext('2d'), {W, H, K, z, wall} = q, cx = Math.round(W / 2), cy = Math.round(H / 2), c = SCENES[scene][1], s = shown(), k = aiming();
    const kick = me.shotAt > 0 ? .004 * K * Math.exp(-(me.t - me.shotAt) / 55) : 0;
    const X = (x, far) => cx + ((x - me.x) / far * K - me.cam[0]) * z, Y = (y, far) => cy + (y / far * K - me.cam[1]) * z + kick;
    const foot = Y(GROUND, wall), top = c.sky ? Y(-4, wall) : -1; if (q.broad !== 1) { g.save(); g.translate(cx, 0); g.scale(q.broad, 1); g.translate(-cx, 0); }      // 21:9 and 16:10: the game's picture is pulled over the screen
    g.fillStyle = grad(g, foot - .5 * K * z, foot, c.wall[0], c.wall[1]); g.fillRect(0, 0, W, Math.max(0, foot));
    if (c.sky && top > 0) { g.fillStyle = grad(g, 0, top, c.sky[0], c.sky[1]); g.fillRect(0, 0, W, top); }
    g.fillStyle = grad(g, foot, foot + .5 * K * z, c.floor[0], c.floor[1]); g.fillRect(0, foot, W, Math.max(0, H - foot));
    const reach = (W / 2 / z + Math.abs(me.cam[0])) / K, d = q.d; g.fillStyle = c.line; g.strokeStyle = c.line; g.lineWidth = d;
    for (let i = Math.floor((me.x - reach * wall) / 4); i <= (me.x + reach * wall) / 4; i++) g.fillRect(Math.round(X(i * 4, wall)), Math.max(0, top), 2 * d, foot - Math.max(0, top));
    g.globalAlpha = .8; g.beginPath(); for (let i = Math.floor((me.x - reach * wall) / 4); i <= (me.x + reach * wall) / 4; i++) { g.moveTo(X(i * 4, wall), foot); g.lineTo(X(i * 4, 1), Y(GROUND, 1)); } g.stroke(); g.globalAlpha = 1;
    g.fillRect(0, foot, W, 2 * d);
    for (const [x, y] of me.holes) { g.fillStyle = '#0009'; g.beginPath(); g.arc(X(x, wall), Y(y, wall), Math.max(1.5 * d, .05 * K / wall * z), 0, 7); g.fill(); }
    const deep = far + 4, span = reach * deep; for (let i = Math.floor((me.x - span - 3) / 13); i <= (me.x + span) / 13; i++) {        // crates behind the enemies
      const l = X(i * 13 + 4, deep), r = X(i * 13 + 5.8, deep), t = Y(.35, deep), b = Y(GROUND, deep), side = (r - l) * .18; g.fillStyle = c.box[0]; g.fillRect(l, t, r - l, b - t); g.fillStyle = c.box[1]; g.fillRect(r, t, side, b - t); g.strokeStyle = c.box[1]; g.strokeRect(l + 4 * d, t + 4 * d, r - l - 8 * d, b - t - 8 * d);
    }
    const u = K / far * z;
    for (const b of me.men) {
      const ago = b.hit == null ? 1e9 : me.t - b.hit, stand = b.hit == null ? 1 : b.up ? Math.min(1, (ago - 1100) / 250) : Math.max(0, 1 - Math.max(0, ago - 60) / 200); if (stand <= 0) continue;
      g.save(); g.translate(X(b.x, far), Y(GROUND, far)); g.scale(u, u * stand); g.fillStyle = ago < 130 ? '#d6182a' : c.body; g.beginPath(); g.arc(0, -GROUND, .12, 0, 7); g.fill();
      for (const [x, y, w, h] of [[-.23, .15, .46, .65], [-.2, .8, .17, .85], [.03, .8, .17, .85]]) g.fillRect(x, y - GROUND, w, h); g.restore();
    }
    if (q.broad !== 1) g.restore(); const since = me.t - me.shotAt; if (since < 100) bullet(g, k === 'S' ? [cx, H * 1.02] : [W * .72, H * 1.02], [cx + me.to[0], cy + me.to[1]], since / 100, H / 560, me.n);
    if (k === 'S') scope(g, cx, cy, 2 * d, W, H, Math.min(W, H) * .44);
    const o = layer.getContext('2d'), R = 300; o.clearRect(0, 0, 2 * R, 2 * R);
    const mine_ = C.display(); C.display(q.high); if (k === 'S') C.drawSniper(o, C.sniper(s), R, R, 1); else C.draw(o, k === 'A' ? C.adsStyle(s) : s.P, R, R, 1, me.m, C.spray(me.k, me.t - me.shotAt)); C.display(mine_);
    g.imageSmoothingEnabled = q.sx !== 1 || q.sy !== 1; g.drawImage(layer, cx - R * q.sx, cy - R * q.sy, 2 * R * q.sx, 2 * R * q.sy);
  }
  function tell() {
    const k = aiming(), moves = Math.abs(me.v) > .4, fires = me.t - me.shotAt < 300, does = k === 'S' ? {} : reacts(k === 'A' ? C.adsStyle(shown()) : shown().P);
    const now = moves && fires ? 'Moving and shooting' : moves ? 'Moving' : fires ? 'Shooting' : 'Standing', spreads = (moves && does.move) || (fires && does.fire);
    const text = now === 'Standing' ? now : `${now} with a Vandal: ${spreads ? 'the lines spread' : 'this crosshair stays still'}`, e = $('#bigstate');
    if (e.textContent !== text) { e.textContent = text; e.className = fires ? 'fire' : moves ? 'move' : ''; }
  }
  function tryLoop(t) {
    if (big.hidden) { tryRaf = 0; return; }
    fit(view3); const q = measure(), ms = me.last ? C.clamp(t - me.last, 0, 50) : 0; me.last = t; step(ms, q); drawTest(q); tell(); tryRaf = requestAnimationFrame(tryLoop);
  }
  function drawBig() {
    if (big.hidden) return;
    $$('#biggun button').forEach(b => b.setAttribute('aria-pressed', b.dataset.gun === gun)); $('#trymove').setAttribute('aria-pressed', me.move); $('#tryfire').setAttribute('aria-pressed', me.fire);
    $('#far').value = far; $('#bigscenes').value = scene;
    $('#bignote').replaceChildren(el('b', {textContent: matchMedia('(pointer: coarse)').matches ? 'Drag to aim. Press Move or Shoot. ' : 'Mouse: aim. A and D: run, with Shift: walk. Click: shoot. Right click: aim down sights. '}), "The crosshair has its real size if this is the screen you play on. The spread is based on the Vandal, enemy size is close, not exact.");
    if (!tryRaf) tryRaf = requestAnimationFrame(tryLoop);
  }
  async function openBig(state) {
    trying = state || null; me = start(); gun = trying || view === 'library' ? 'P' : which(); keys.clear();
    back = document.activeElement; big.hidden = false; document.documentElement.style.overflow = 'hidden'; $$('body > header, body > main, body > footer').forEach(x => x.inert = true); view3.focus(); drawBig();
    try { await big.requestFullscreen(); } catch { /* not allowed here: it fills the window instead */ }
  }
  function closeBig() {
    if (big.hidden) return; big.hidden = true; document.documentElement.style.overflow = ''; trying = null; keys.clear(); $$('body > header, body > main, body > footer').forEach(x => x.inert = false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (back) back.focus(); bg = [];
    if (view === 'random') drawPicks(); else if (view === 'library') startPlaying(); else update();
  }
  const letGo = () => { keys.clear(); if (me) me.down = me.ads = false; };
  const spot = e => { const d = devicePixelRatio || 1; return [e.clientX * d - view3.width / 2, e.clientY * d - view3.height / 2]; };
  view3.onpointerenter = e => { if (me && e.pointerType === 'mouse') { me.mouse = spot(e); me.off = me.mouse.map((v, i) => v - me.cam[i]); } };
  view3.onpointermove = e => {
    if (e.pointerType === 'mouse') { if (!me.mouse) view3.onpointerenter(e); me.mouse = spot(e); }
    else if (me.drag) { const p = spot(e); me.cam = me.cam.map((v, i) => C.clamp(v + (p[i] - me.drag[i]) * 1.2, -view3.width / 2, view3.width / 2)); me.drag = p; }
  };
  view3.onpointerdown = e => { view3.focus(); if (e.pointerType !== 'mouse') { me.mouse = null; me.drag = spot(e); } else if (e.button === 2) me.ads = true; else if (e.button === 0) me.down = true; };
  addEventListener('pointerup', e => { if (!me) return; me.drag = null; if (e.button === 2) me.ads = false; else me.down = false; }); addEventListener('pointercancel', () => { if (me) me.drag = null; });
  big.oncontextmenu = e => e.preventDefault(); addEventListener('blur', letGo);
  $$('#biggun button').forEach(b => b.onclick = () => { gun = b.dataset.gun; me.next = 0; drawBig(); });
  $('#trymove').onclick = () => { me.move = !me.move; drawBig(); }; $('#tryfire').onclick = () => { me.fire = !me.fire; drawBig(); };
  $('#far').append(...FAR.map(f => el('option', {value: f, textContent: f + ' m'}))); $('#far').onchange = e => { far = +e.target.value; me.men.forEach(b => { b.x = null; }); me.holes = []; me.x = 0; view3.focus(); };
  $('#bigscenes').append(...SCENES.map(([name], i) => el('option', {value: i, textContent: name}))); $('#bigscenes').onchange = e => { scene = +e.target.value; view3.focus(); };
  $('#gameres').append(el('option', {value: 0, textContent: RES[0][0]}), ...lists()); $('#gameres').value = res;
  $('#gameres').onchange = e => { res = +e.target.value; store.set({res}); view3.focus(); };
  $('#bigopen').onclick = () => openBig(); $('#bigclose').onclick = closeBig;
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) closeBig(); });
  const KEY = {KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'walk', ShiftRight: 'walk'};
  addEventListener('keydown', e => { if (e.key === 'Escape') closeBig(); if (big.hidden || e.target.tagName === 'SELECT' || !KEY[e.code] || e.ctrlKey || e.metaKey || e.altKey) return; keys.add(KEY[e.code]); e.preventDefault(); });
  addEventListener('keyup', e => { if (KEY[e.code]) keys.delete(KEY[e.code]); });

  let raf = 0;
  const loop = t => { frame(t); raf = sim !== 'stand' && !$('#stage').hidden ? requestAnimationFrame(loop) : 0; };
  const redraw = () => { if (!raf) loop(performance.now()); };

  function update() {
    if (view === 'create') save();
    const s = shown(), k = which();
    $('#code').textContent = C.encode(s); drawSave();
    $$('#sim button').forEach(b => b.setAttribute('aria-pressed', b.dataset.sim === sim));
    $('#scenes').textContent = 'Background: ' + SCENES[scene][0];
    $$('#aim button').forEach(b => b.setAttribute('aria-pressed', b.dataset.aim === aim));
    $('#aim').hidden = view !== 'test';
    if (k === 'S') { const q = C.sniper(s), w = q.d ? C.round3(q.s * C.LOOK.sniperRadius * 2) : 0; $('#dims').textContent = `Dot: ${w} px`; }
    else { const [w, h] = C.size(k === 'A' ? C.adsStyle(s) : s.P), z = C.size(C.defaults().P); $('#dims').textContent = w ? `${w} × ${h} px` : 'Nothing to see'; $('#dims').title = `The game's default is ${z[0]} × ${z[1]}`; }
    $('#stagehint').textContent = sim !== 'stand' ? `Based on the Vandal${on_()}. Pistols move the lines less, jumping moves them more.`
      : k === 'A' && !C.ownAds(s) ? 'Aim Down Sights uses the Primary crosshair.' : view === 'create' && C.encode(s) === '0' ? "This is the game's default crosshair, its code is just 0. Change something to make it yours." : '';
    refreshers.forEach(f => f()); redraw();
  }

  // ---- An outline in the crosshair's own color. The game's own one is always black, so this one is made of faint outer lines (rim in invent.js) ----
  const under = new WeakMap(), edged = sec => Invent.rimmed(mine[sec]), OUTER = Object.keys(C.FIELDS.P).filter(k => k[0] === '1'), limit = s => Invent.around(s) === 'lines' ? 'With a color outline, inner lines can be up to 8 long and 8 thick.' : 'With a color outline, the dot can be 2, 4 or 6 thick.';      // under: what the outer lines were before
  function edge(sec, on) {
    const s = mine[sec]; if (on === edged(sec)) return;
    if (!on) { const was = under.get(s) || {...Object.fromEntries(OUTER.map(k => [k, C.defaults().P[k]])), '1b': 0}; Object.assign(s, was); under.delete(s); return; }
    const what = Invent.around(s); if (!what) return toast('Turn on inner lines or the dot first.');
    const top = what === 'lines' ? s['0a'] : s.a, q = Invent.rim(s, C.round3(Math.min(.4, top / 2))); if (!q) return toast(limit(s));
    under.set(s, Object.fromEntries(['h', ...OUTER].map(k => [k, s[k]]))); Object.assign(s, q);
  }
  /** Changes one setting. A color outline follows what it goes around. Where that gets too big for it, the change stops there and the page says so. */
  function tweak(sec, key, v) {
    const s = mine[sec], was = s[key], had = (sec === 'P' || sec === 'A') && key[0] !== '1' && edged(sec), a = s['1a']; if (!had) { s[key] = v; return; }
    if (key === 'h') { if (v) { edge(sec, false); s.h = 1; } return; }
    s[key] = v; const what = Invent.around(s); if (!what) { edge(sec, false); return; }
    const top = what === 'lines' ? s['0a'] : s.a, next = a < top ? a : C.round3(top / 2); const why = limit(s); let q = Invent.rim(s, next); while (!q && s[key] !== was) { s[key] += Math.sign(was - s[key]); q = Invent.rim(s, next); }
    if (s[key] !== v) toast(why); if (q) Object.assign(s, q);
  }
  const edgeOptions = sec => {
    const name = 'Color Outline', box = el('div', {className: 'onoff'}); box.setAttribute('role', 'group'); box.setAttribute('aria-label', name);
    for (const v of [true, false]) { const b = el('button', {type: 'button', textContent: v ? 'On' : 'Off', onclick() { edge(sec, v); update(); }}); refreshers.push(() => b.setAttribute('aria-pressed', edged(sec) === v)); box.append(b); }
    return [option(name, box, null, "A faint edge in its own color."),
      slider(sec, '1a', () => edged(sec), null, {name: 'Color Outline Opacity', min: .05, max: () => { const s = mine[sec]; return C.round3(Math.max(.05, (Invent.around(s) === 'lines' ? s['0a'] : s.a) - .05)); }})];
  };

  // ---- The menu, in the game's order ----
  /** isOn: what this one needs. Until then it stays where it is, gray, and pressing it says which switch it belongs to. */
  function option(name, control, isOn, help) {
    const row = el('div', {className: 'opt' + (/^(slide|duo)$/.test(control.className) ? ' long' : '')}, el('div', {}, name, help ? el('small', {textContent: help}) : null), control);
    if (isOn) refreshers.push(() => { const on = !!isOn(); row.classList.toggle('off', !on); row.querySelectorAll('button,input').forEach(x => x.disabled = !on); });
    row.onclick = () => { let p = row.classList.contains('off') && row; while (p && !(p.querySelector('.onoff') && !p.classList.contains('off') && p.querySelector('.onoff [aria-pressed=true]').textContent === 'Off')) p = p.previousElementSibling; if (p) toast(`Turn on “${p.firstChild.firstChild.textContent}” first.`); };
    return row;
  }
  function onOff(sec, key, isOn, help, after) {
    const name = C.FIELDS[sec][key][4], box = el('div', {className: 'onoff'}); box.setAttribute('role', 'group'); box.setAttribute('aria-label', name);
    for (const v of [1, 0]) {
      const b = el('button', {type: 'button', textContent: v ? 'On' : 'Off', onclick() { tweak(sec, key, v); if (after) after(); update(); }});
      refreshers.push(() => b.setAttribute('aria-pressed', mine[sec][key] === v)); box.append(b);
    }
    return option(name, box, isOn, help);
  }
  /** as: another name and other limits for the same setting. */
  function slider(sec, key, isOn, extra, as, help) {
    const [kind, , low, high, own] = C.FIELDS[sec][key], name = as ? as.name : own, min = as ? as.min : low, max = as ? 1 : high, step = kind === 'i' || key[1] === 'o' ? 1 : 0.01;
    const range = el('input', {type: 'range', min, max, step}), num = el('input', {type: 'number', min, max, step: kind === 'i' ? 1 : 'any'});
    range.setAttribute('aria-label', name); num.setAttribute('aria-label', name + ', exact');
    const set = v => { if (!Number.isFinite(v)) return; tweak(sec, key, C.clamp(kind === 'i' ? Math.round(v) : C.round3(v), min, as ? as.max() : max)); update(); };
    range.oninput = () => set(+range.value); num.onchange = () => { set(num.value === '' ? NaN : +num.value); num.value = C.text(mine[sec][key]); };
    num.oninput = () => { if (num.value !== '' && num.checkValidity()) set(+num.value); };
    refreshers.push(() => { if (as && !isOn()) { range.value = min; num.value = ''; return; } const v = mine[sec][key]; range.value = v; if (document.activeElement !== num) num.value = C.text(v); });
    return option(name, el('div', {className: 'slide'}, range, num, extra), isOn, help);
  }
  /** The game's own control for a color: a square in that color, the list with its names and Custom at the end, and the number. now(): {c, u}. put(c, u): u only comes with Custom.
      The number is the one the game has. It shows custom colors lighter than that, so the square shows what it really looks like, and a color picked there gets the number for that look. live: how a color is put in while it is still being picked. */
  function colorControl([pick, list, num], now, put, live = put) {
    const look = q => q.c === 8 ? C.shown(q.u.slice(0, 6)) : C.COLORS[q.c][1], own = () => { const q = now(); return q.c === 8 || q.u.slice(0, 6) !== 'FFFFFF' && q.kept ? q.u : C.coded(look(q)) + 'FF'; };
    pick.setAttribute('aria-label', 'Pick any color'); num.maxLength = 9; num.spellcheck = false; num.autocomplete = 'off'; num.setAttribute('aria-label', 'Color number, like #FF4655'); pick.title = 'Pick any color. This is how it looks in the game'; num.title = 'The number for the game. The game shows custom colors a little lighter than their number';
    if (list) { list.append(...C.COLORS.map(([name], i) => el('option', {value: i, textContent: name})), el('option', {value: 8, textContent: 'Custom'})); list.onchange = () => { const v = list.value; if (!v) return; if (v === 'back') return put('back'); put(+v, v === '8' ? own() : ''); if (v === '8' && matchMedia('(pointer: fine)').matches) { num.focus(); num.select(); } }; }
    pick.oninput = () => live(8, C.coded(pick.value.slice(1)) + own().slice(6)); num.onfocus = () => num.select();
    num.oninput = () => { const v = num.value.replace(/^\s*#?/, '').trim(), h = v.length >= 6 && C.hex8(v); if (h) put(8, h); };
    const draw = () => {
      const q = now(), on = q.c === 8, h = on ? q.u : C.COLORS[q.c][1] + 'FF', to = look(q).toLowerCase(); if (list) list.value = q.c; num.classList.toggle('dim', !on);
      if (!on || C.coded(pick.value.slice(1)) !== h.slice(0, 6)) pick.value = '#' + to; if (document.activeElement !== num || !on) num.value = '#' + (h.endsWith('FF') ? h.slice(0, 6) : h);
    }; num.onblur = draw; return draw;
  }
  const colorParts = () => [el('input', {type: 'color'}), el('select'), el('input', {type: 'text', className: 'num'})];
  function colorPick(sec, key) {
    const hexKey = sec === 'S' ? 't' : 'u', box = el('div', {className: 'colors'}), parts = colorParts(); box.setAttribute('role', 'group'); box.setAttribute('aria-label', C.FIELDS[sec][key][4]); parts[1].setAttribute('aria-label', C.FIELDS[sec][key][4]);
    C.COLORS.forEach(([name, hex], i) => {
      const b = el('button', {type: 'button', title: name, onclick() { mine[sec].c = i; update(); }}); b.style.background = '#' + hex; b.setAttribute('aria-label', name);
      refreshers.push(() => b.setAttribute('aria-pressed', mine[sec].c === i)); box.append(b);
    });
    refreshers.push(colorControl(parts, () => ({c: mine[sec].c, u: mine[sec][hexKey], kept: true}), (c, u) => { mine[sec].c = c; if (u) mine[sec][hexKey] = u; update(); }));
    box.append(el('div', {className: 'pickrow'}, ...parts)); return option(C.FIELDS[sec][key][4], box);
  }
  function lineOptions(sec, n) {
    const st = () => mine[sec], on = () => st()[n + 'b'];
    // the length: one bar for all four lines, or after "Unlink" two bars in the same place, one for the lines at the sides and one for the lines above and below
    const link = el('button', {type: 'button', onclick() { const s = st(); if (!s[n + 'g']) s[n + 'v'] = s[n + 'l']; tweak(sec, n + 'g', s[n + 'g'] ? 0 : 1); update(); }});
    const bars = ['l', 'v'].map(k => slider(sec, n + k, on).lastChild), duo = option(C.FIELDS[sec][n + 'l'][4], el('div', {className: 'duo'}, ...bars), on); duo.classList.add('pair'); duo.firstChild.append(link);
    bars.forEach((b, i) => { const way = el('span', {className: 'way', title: i ? 'The lines above and below' : 'The lines at the sides'}); way.innerHTML = `<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="${i ? 'M9 2v14M5 6l4-4 4 4M5 12l4 4 4-4' : 'M2 9h14M6 5 2 9l4 4M12 5l4 4-4 4'}" fill="none" stroke="currentColor" stroke-width="2"/></svg><em>${i ? 'Vertical' : 'Horizontal'}</em>`; b.prepend(way); });
    refreshers.push(() => { const two = !!st()[n + 'g']; duo.classList.toggle('two', two); bars[1].hidden = !two; link.textContent = two ? 'Link' : 'Unlink'; link.title = two ? 'One length for all four lines again' : 'Two lengths: one for the lines at the sides, one for the lines above and below'; });
    return [el('h3', {textContent: n === '0' ? 'Inner Lines' : 'Outer Lines'}), onOff(sec, n + 'b'), slider(sec, n + 'a', on), duo, slider(sec, n + 't', on), slider(sec, n + 'o', on, null, null, 'How far the lines are from the middle.'),
      onOff(sec, n + 'm', on, 'The lines spread when you move.'), slider(sec, n + 's', () => on() && st()[n + 'm']), onOff(sec, n + 'f', on, 'The lines spread when you shoot. With a high multiplier they also start a bit further out.'), slider(sec, n + 'e', () => on() && st()[n + 'f'])];
  }
  const styleOptions = sec => [el('h3', {textContent: 'Crosshair'}), colorPick(sec, 'c'), onOff(sec, 'h', null, 'A black edge around the crosshair.'), slider(sec, 'o', () => mine[sec].h), slider(sec, 't', () => mine[sec].h), ...edgeOptions(sec),
    onOff(sec, 'd'), slider(sec, 'a', () => mine[sec].d), slider(sec, 'z', () => mine[sec].d), onOff(sec, 'm'), ...(sec === 'P' ? [onOff('G', 'c')] : []), ...lineOptions(sec, '0'), ...lineOptions(sec, '1')];
  const locked = () => el('div', {className: 'note'}, 'The game only uses these settings with advanced options on.', el('button', {type: 'button', className: 'main', textContent: 'Turn on advanced options', onclick() { mine.G.s = 1; build(); }}));

  function build() {
    refreshers = []; const p = $('#panel');
    $$('.tabs button').forEach(b => { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) p.setAttribute('aria-label', b.textContent); });
    if (tab === 'G') p.replaceChildren(el('h3', {textContent: 'General'}), onOff('P', 'f', null, 'The top line fades while you spray.'), onOff('P', 's', null, "See other players' crosshairs when you watch them."), onOff('G', 's', null, 'Unlocks Aim Down Sights and Sniper Scope.'));
    if (tab === 'P') p.replaceChildren(...styleOptions('P'));
    if (tab === 'A') p.replaceChildren(...(mine.G.s ? [el('h3', {textContent: 'Aim Down Sights'}), onOff('G', 'p', null, null, build), ...(mine.G.p ? [] : styleOptions('A'))] : [locked()]));
    if (tab === 'S') { const on = () => mine.S.d; p.replaceChildren(...(mine.G.s ? [el('h3', {textContent: 'Sniper Scope'}), colorPick('S', 'c'), onOff('S', 'd'), slider('S', 'o', on), slider('S', 's', on)] : [locked()])); }
    // one box for each heading
    const boxes = []; for (const e of [...p.children]) { if (e.tagName === 'H3' || !boxes.length) boxes.push(el('section', {className: 'group'})); boxes[boxes.length - 1].append(e); } p.replaceChildren(...boxes);
    const sel = $('#profiles'); sel.replaceChildren(...profiles.map((x, i) => el('option', {value: i, textContent: x.name}))); sel.value = at;
    $('[data-do=delete]').disabled = profiles.length < 2;
    update();
  }

  // ---- Profiles ----
  function open(i) { at = i; mine = C.decode(profiles[i].code).state; build(); }
  function add(name, code) {
    let n = name, k = 2; while (profiles.some(p => p.name === n)) n = `${name} ${k++}`;
    save(); profiles.push({name: n, code}); open(profiles.length - 1);
  }
  function ask({title, body, ok, area, value, check}, done) {
    const d = $('#ask'), t = d.querySelector('textarea'), i = d.querySelector('input'), err = d.querySelector('.err'), field = area ? t : i;
    d.querySelector('h2').textContent = title; d.querySelector('p').textContent = body || ''; d.querySelector('p').hidden = !body; d.querySelector('.main').textContent = ok; err.textContent = '';
    t.hidden = !area; i.hidden = area !== false; field.value = value || ''; field.setAttribute('aria-label', title);
    d.querySelector('form').onsubmit = e => { if (e.submitter && e.submitter.value === 'no') return; const bad = check && check(field.value); if (bad) { e.preventDefault(); err.textContent = bad; field.focus(); return; } done(field.value); };
    t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); d.querySelector('.main').click(); } };
    i.onkeydown = t.onkeydown; d.showModal(); if (!field.hidden) field.select();
  }
  const actions = {
    import: () => ask({title: 'Import code', body: 'Paste a crosshair code. It opens as a new profile.', ok: 'Import', area: true, check: v => C.decode(v).error}, v => add('Imported', C.encode(C.decode(v).state))),
    copy: () => add(profiles[at].name + ' copy', C.encode(mine)),
    rename: () => ask({title: 'Rename', ok: 'Save', area: false, value: profiles[at].name, check: v => v.trim() ? '' : 'Type a name first.'}, v => { profiles[at].name = v.trim(); build(); }),
    reset: () => ask({title: 'Reset this crosshair?', body: `"${profiles[at].name}" goes back to the game's default.`, ok: 'Reset'}, () => { mine = C.defaults(); build(); }),
    delete: () => ask({title: 'Delete this crosshair?', body: `"${profiles[at].name}" can't be brought back.`, ok: 'Delete'}, () => { profiles.splice(at, 1); open(Math.max(0, at - 1)); }),
  };

  // ---- Test a code ----
  function valueText(sec, key, v, s) {
    const kind = C.FIELDS[sec][key][0];
    if (key === 'c' && sec !== 'G') { const c = C.color(s[sec], sec === 'S'); return el('span', {}, Object.assign(el('span', {className: 'dot'}), {style: 'background:#' + c.hex}), v === 8 ? '#' + s[sec][sec === 'S' ? 't' : 'u'].slice(0, 6) : C.COLORS[v][0]); }
    return kind === 'b' ? (v ? 'On' : 'Off') : C.text(v);
  }
  function rows(s, sec, keys, title) {
    const base = C.defaults(), t = el('table', {}, el('caption', {textContent: title}));
    for (const k of keys) { const same = s[sec][k] === base[sec][k]; t.append(el('tr', {className: same ? 'same' : ''}, el('th', {scope: 'row', textContent: C.FIELDS[sec][k][4]}), el('td', {}, valueText(sec, k, s[sec][k], s)))); }
    return t;
  }
  function styleRows(s, sec, title) {
    const v = s[sec], line = n => v[n + 'b'] ? [n + 'b', n + 'a', n + 'l', ...(v[n + 'g'] ? [n + 'v'] : []), n + 't', n + 'o', n + 'm', ...(v[n + 'm'] ? [n + 's'] : []), n + 'f', ...(v[n + 'f'] ? [n + 'e'] : [])] : [n + 'b'];
    return [rows(s, sec, ['c', 'h', ...(v.h ? ['o', 't'] : []), 'd', ...(v.d ? ['a', 'z'] : []), 'f', 's', 'm'], title), rows(s, sec, line('0'), title + ': Inner Lines'), rows(s, sec, line('1'), title + ': Outer Lines')];
  }
  function readTest() {
    const typed = $('#incode').value, raw = typed.includes('#') && C.linked(typed.trim()) || typed, r = C.decode(raw), out = $('#verdict'); out.replaceChildren(); $('#table').replaceChildren();
    tested = raw.trim() ? r.state || null : null; notes = r.notes || []; $('#tocreator').disabled = !tested; $('#stage').hidden = $('#sets').hidden = !tested; $('#noverdict').hidden = !!raw.trim(); if (!raw.trim() && view === 'test') { tries(); startPlaying(); }
    if (r.error) { if (raw.trim()) out.append(el('p', {className: 'err', textContent: r.error})); }
    else {
      out.append(el('p', {className: 'good', textContent: notes.length ? 'This code works, but look at this:' : 'This is a complete crosshair code.'}));
      if (notes.length) out.append(el('ul', {}, ...notes.map(n => el('li', {textContent: n}))));
      const s = tested; $('#table').append(...styleRows(s, 'P', 'Primary'), ...(C.ownAds(s) ? styleRows(s, 'A', 'Aim Down Sights') : []), ...(s.G.s ? [rows(s, 'S', s.S.d ? ['c', 'd', 'o', 's'] : ['d'], 'Sniper Scope')] : []));
    }
    update(); compare();
  }

  // ---- Compare with a video ----
  let shot = null, mid = [0, 0];
  function loadShot(file) {
    if (!file || !file.type.startsWith('image/')) return toast('That isn\'t a picture.');
    $('#video').open = true; const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); shot = img; mid = [img.width / 2, img.height / 2]; $('#size').value = 100; compare(); };
    img.onerror = () => { URL.revokeObjectURL(url); toast("This picture can't be opened."); };
    img.src = url;
  }
  // Picture pixels for one game pixel. A whole 16:9 (or similar) frame is scaled to the game's height; a cut-out piece counts as 1 to 1.
  function shotScale() {
    const whole = shot.height >= 480 && shot.width / shot.height > 1.2 && shot.width / shot.height < 2.5;
    return (whole ? shot.height / +$('#res').value : 1) * $('#size').value / 100;
  }
  function compare() {
    $('#pics').hidden = !shot; $('#noshot').hidden = !!shot; $('#sizeout').textContent = $('#size').value + '%'; if (!shot) return;
    const s = tested ? (aim === 'A' ? C.adsStyle(tested) : tested.P) : C.defaults().P, R = Math.max(14, C.reach(s) + 6), k = shotScale(), full = $('#full');
    const f = Math.min(1, 1000 / shot.width); full.width = shot.width * f; full.height = shot.height * f; const g = full.getContext('2d'); g.drawImage(shot, 0, 0, full.width, full.height);
    g.strokeStyle = '#ff2b3e'; g.lineWidth = 3; g.strokeRect((mid[0] - R * k) * f, (mid[1] - R * k) * f, 2 * R * k * f, 2 * R * k * f);
    const N = 480, px = N / (2 * R), ctx = q => { const c = $(q).getContext('2d'); c.imageSmoothingEnabled = false; c.fillStyle = '#000'; c.fillRect(0, 0, N, N); return c; };
    const crop = c => c.drawImage(shot, mid[0] - R * k, mid[1] - R * k, 2 * R * k, 2 * R * k, 0, 0, N, N);
    const a = ctx('#fromvideo'), b = ctx('#fromcode'), o = ctx('#both'); crop(a); crop(o);
    // plain background in the average color around the crosshair
    const d = a.getImageData(0, 0, N, N).data, sum = [0, 0, 0]; let n = 0;
    for (let y = 0; y < N; y += 6) for (let x = 0; x < N; x += 6) if (x < 24 || y < 24 || x > N - 24 || y > N - 24) { const i = 4 * (y * N + x); sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; n++; }
    b.fillStyle = `rgb(${sum.map(v => Math.round(v / n))})`; b.fillRect(0, 0, N, N);
    const dot = aim === 'S', put = c => dot ? C.drawSniper(c, C.sniper(tested || C.defaults()), N / 2, N / 2, px) : C.draw(c, s, N / 2, N / 2, px);
    put(b); const top = document.createElement('canvas'); top.width = top.height = N; put(top.getContext('2d')); o.globalAlpha = $('#mix').value / 100; o.drawImage(top, 0, 0);
  }

  // ---- Pictures of crosshairs: they play when the lines react to moving or shooting, and stand still when nothing does ----
  const reacts = s => { const on = (flag, much) => ['0', '1'].some(n => s[n + 'b'] && s[n + 't'] && (s[n + 'a'] || (s.h && s.o > 0)) && (s[n + 'l'] || (s[n + 'g'] && s[n + 'v'])) && s[n + flag] && s[n + much] > 0); return {move: on('m', 's'), fire: on('f', 'e')}; };
  const wide = (s, m, f) => C.paint(s, m, f).reduce((r, o) => Math.max(r, -o.x, -o.y, o.x + o.w, o.y + o.h), 1);
  const BETWEEN = 500;                                                          // standing still between shooting and moving
  /** What a picture shows at time t: how far the lines are out, and how the view shifts. Shooting comes first, then moving: between the taps you see the crosshair standing still (my order, 2026-12-27). t below 0: how long one round takes. */
  function play(r, t) {
    const parts = [['rest', 700], ...(r.fire ? [['fire', C.shooting.long], ['rest', r.move ? BETWEEN : 300]] : []), ...(r.move ? [['move', 1700], ['rest', r.fire ? 300 : 500]] : [])], long = parts.reduce((a, p) => a + p[1], 0);
    if (t < 0) return long; t %= long; let i = 0; while (t >= parts[i][1]) t -= parts[i++][1];
    if (parts[i][0] === 'move') { const p = t / 1700; return {now: 'move', m: C.running(t, 1700), f: 0, x: Math.round(14 * Math.sin(2 * Math.PI * p)), y: 0}; }
    if (parts[i][0] === 'fire') { const now = C.shooting(t); return {now: 'fire', m: 0, ...now, x: 0, y: Math.round(5 * Math.exp(-now.since / 60))}; }
    return {now: '', m: 0, f: 0, x: 0, y: 0};
  }
  /** An enemy 20 m away whose head is in the middle, as big as on the display that is picked. px: screen pixels for one game pixel. */
  const ENEMY = {far: 20, K: .7071, color: '#3a4550'};
  function enemy(g, cx, cy, px, color = ENEMY.color) {
    g.save(); g.translate(cx, cy); const u = ENEMY.K * C.display() / ENEMY.far * px; g.scale(u * broad(screen_), u); g.fillStyle = color; g.beginPath(); g.ellipse(0, 0, .105, .13, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-.055, .06); g.lineTo(-.055, .17); g.quadraticCurveTo(-.22, .2, -.25, .33); g.lineTo(-.29, .8); g.lineTo(-.2, .8); g.lineTo(-.17, 1.65); g.lineTo(.17, 1.65); g.lineTo(.2, .8); g.lineTo(.29, .8); g.lineTo(.25, .33); g.quadraticCurveTo(.22, .2, .055, .17); g.lineTo(.055, .06); g.fill(); g.restore();
  }
  const across = s => Math.max(...C.size(s)), sizeName = s => { const v = across(s); return v <= Randomizer.SIZE.small[1] ? 'Small' : v <= Randomizer.SIZE.medium[1] ? 'Medium' : 'Big'; };
  let pics = [], movingRaf = 0, paused = !!(saved && saved.paused);            // they play until someone presses Pause
  /** Draws a crosshair into a canvas: the wall, the enemy, the crosshair, and what shows that it moves or shoots. For the pictures on the page and for the ones that are saved.
      shape: it should look like something, so there is no enemy behind it. */
  function painter(cv, s, r, shape, wall = SCENES[0][1], foe = ENEMY.color) {
    const back = document.createElement('canvas'), pull = pulled(screen_); let w = 0, h = 0, px = 1, u = 1, was = 0, way = 1;
    const paint = p => {
      const g = cv.getContext('2d', {willReadFrequently: !!cv.saved}); g.drawImage(back, p.x - 20, p.y - 10);
      if (p.now === 'fire' && p.since < 130) {                       // a bullet line from the gun to the middle, and a flash at the gun
        g.save(); if (shape) { const l = C.paint(s, p.m, p.f), X = l.map(o => o.x), Y = l.map(o => o.y), x = Math.min(...X), y = Math.min(...Y); g.beginPath(); g.rect(0, 0, w, h); g.rect(Math.round(w / 2) + x * px * pull, Math.round(h / 2) + y * px, (Math.max(...l.map(o => o.x + o.w)) - x) * px * pull, (Math.max(...l.map(o => o.y + o.h)) - y) * px); g.clip('evenodd'); }      // not across the face
        bullet(g, [w * .86, h * 1.02], [w / 2 + (p.shot * 37 % 13 - 6) * u, h / 2 - p.f * 16 * u], p.since / 130, u, p.shot); g.restore();
      }
      if (p.now === 'move') {                                        // arrows that point where the player walks
        const dir = p.x - was; if (dir) way = dir > 0 ? -1 : 1; was = p.x; const d = way; g.strokeStyle = '#fff'; g.lineWidth = 4 * u; g.lineCap = 'butt';
        for (let i = 0; i < 3; i++) { const x = 26 * u + d * (i - 1) * 11 * u, y = h - 18 * u; g.globalAlpha = .4 + .3 * i; g.beginPath(); g.moveTo(x - d * 5 * u, y - 9 * u); g.lineTo(x + d * 4 * u, y); g.lineTo(x - d * 5 * u, y + 9 * u); g.stroke(); } g.globalAlpha = 1;
      }
      C.draw(g, s, Math.round(w / 2), Math.round(h / 2), px, p.m, p.f, pull);
    };
    return {paint, same: (nw, nh, z) => nw === w && nh === h && z === px, size(nw, nh, z) {
      w = cv.width = nw; h = cv.height = nh; u = h / 168; px = z; back.width = w + 40; back.height = h + 20; const b = back.getContext('2d');
      room(b, w + 40, h + 20, {...wall, y: 1, line: r.move ? '#0002' : '#0000', plain: true}); if (!shape) enemy(b, Math.round(w / 2) + 20, Math.round(h / 2) + 10, px, foe); paint(STILL);
    }};
  }
  const STILL = {x: 0, y: 0, m: 0, f: 0, now: ''}, stateNames = r => ({'': r.move || r.fire ? 'Standing' : 'Static', move: 'Moving', fire: 'Shooting'});
  /** Screen pixels for one game pixel in a picture that is nh high. room_: how far it can still grow, so that you see it getting bigger. */
  function zoomFor(s, r, shape, nh, group, room_ = 0) {
    const most = Math.max(C.reach(s), r.move ? wide(s, 1, 0) : 0, r.fire ? wide(s, 0, 1) : 0);
    return Math.max(1, Math.min(shape ? 99 : Math.max(Math.min(2, Math.round(nh / 48)), Math.round(nh / 48 * 1080 / C.display())), Math.floor((nh / 2 - nh / 42) / Math.max(1, pulled(screen_) / 1.25) / Math.max(room_, group === 'big' || shape ? Math.min(most, C.reach(s) + 16) : C.reach(s)))));
  }
  /** A picture is drawn in exactly the pixels it takes up on the screen (sizePics), so that both sides stay equally wide.
      All pictures of one group have the same zoom, so a crosshair that looks bigger is bigger. shape: drawn as large as it fits. */
  function picture(s, group, shape, room_ = 0) {
    const cv = el('canvas'), r = reacts(s), one = painter(cv, s, r, shape), box = () => { const b = cv.getBoundingClientRect(), d = devicePixelRatio || 1; return [Math.round(b.width * d), Math.round(b.height * d)]; };
    const zoom = () => { const nh = box()[1]; if (!nh) return Infinity; const k = [nh, C.display(), pulled(screen_)].join(); if (k !== known[0]) known = [k, zoomFor(s, r, shape, nh, group, room_)]; return known[1]; }, size = (z, [nw, nh] = box()) => { if (nw && nh && !one.same(nw, nh, z)) one.size(nw, nh, z); }; let known = [];
    const names = stateNames(r); if (group === 'big') for (const k of ['move', 'fire']) names[k] += ' with a Vandal'; const tag = el('i', {className: r.move || r.fire ? 'tag' : 'tag static'}), paint = p => { one.paint(p); if (tag.textContent !== names[p.now]) { tag.textContent = names[p.now]; tag.className = 'tag ' + p.now; } };
    tag.textContent = names['']; pics.push({cv, r, paint, size, zoom, box, group, plays: r.move || r.fire, from: performance.now()});
    return [cv, tag, el('i', {className: 'px', textContent: across(s) + ' px'})];
  }

  // ---- Save the picture, to share it: a PNG when the crosshair stands still, a GIF when it reacts to moving or shooting ----
  /** What "Save" would give now: the crosshair on screen, as it is seen there. idea: one from the list, {st, name, shape}. */
  function toSave(idea) {
    const st = idea ? idea.st : shown(), k = idea ? 'P' : which(), scoped = k === 'S', s = k === 'A' ? C.adsStyle(st) : st.P, r = scoped ? {} : reacts(s), roll_ = !idea && view === 'random' && last(), name = idea ? idea.name : roll_ ? (roll_.wish || roll_).name : view === 'create' ? profiles[at].name : '';
    return {st, s, r, scoped, moves: !!(r.move || r.fire), shape: idea ? idea.shape : !!(roll_ && roll_.shape), wall: idea || view === 'random' ? 0 : scene, name: (name || 'crosshair').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'crosshair'};
  }
  let one_ = null;                                                  // the idea that stands big on the left of the ideas
  let saving = false; const drawSave = () => { if (saving) return; const {moves} = toSave(); for (const b of $$('.savepic')) b.textContent = 'Save as ' + (moves ? 'GIF' : 'PNG'); if (one_) $('#onesave').textContent = 'Save as ' + (one_.acts === 'Static' ? 'PNG' : 'GIF'); };
  /** The labels that stand on the page's pictures, drawn into the saved one. */
  function labels(g, w, h, now, size, r) {
    const k = h / 303, put = (text, big_, y, back, ink) => { g.font = `${big_ ? 700 : 600} ${Math.round((big_ ? 22 : 19) * k)}px "Barlow Condensed", sans-serif`; g.textBaseline = 'middle'; const bw = Math.ceil(g.measureText(text).width) + Math.round(24 * k), bh = Math.round((big_ ? 38 : 35) * k), top = y ? h - bh : 0; g.fillStyle = back; g.fillRect(w - bw, top, bw, bh); g.fillStyle = ink; g.fillText(text, w - bw + Math.round(12 * k), top + Math.round(bh / 2 + k)); };
    put(size, true, 1, '#1a1c20', '#fff'); if (r.move || r.fire) put(stateNames(r)[now], false, 0, now === 'move' ? '#fff' : now === 'fire' ? '#d6182a' : '#1a1c20', now === 'move' ? '#111' : now === 'fire' ? '#fff' : '#d5d7dd');
  }
  /** The colors of a crosshair that don't depend on what is behind it, standing, moving and all the way through shooting: its own, black, and every shade where a faint part lies over a solid one. A GIF has room for 255 colors, these get theirs first. */
  function inks(s) {
    const N = 2 * Math.ceil(C.reach(s)) + 2, two = ['#112233', '#ffeedd'].map(bg => [bg, el('canvas', {width: N, height: N}).getContext('2d', {willReadFrequently: true})]), n = new Map();
    const count = (m, f) => { const [a, b] = two.map(([bg, g]) => { g.fillStyle = bg; g.fillRect(0, 0, N, N); C.draw(g, s, N / 2, N / 2, 1, m, f); return g.getImageData(0, 0, N, N).data; }); for (let i = 0; i < a.length; i += 4) if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2]) { const k = a[i] + ',' + a[i + 1] + ',' + a[i + 2]; n.set(k, (n.get(k) || 0) + 1); } };
    count(0, 0); count(1, 0); for (let t = 0; t < C.shooting.long; t += 100) count(0, C.shooting(t).f); const l = []; for (const [k] of [...n].sort((a, b) => b[1] - a[1])) { const c = k.split(',').map(Number); if (l.length < 120 && !l.some(q => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) + Math.abs(q[2] - c[2]) < 3)) l.push(c); } return l;
  }
  async function savePicture(idea, button) {
    if (saving) return; const {st, s, r, scoped, moves, shape, wall, name} = toSave(idea); if (scoped ? !C.sniper(st).d : !C.size(s)[0]) return toast('There is nothing to see yet. Turn on a dot or lines first.');
    saving = true; const colors = SCENES[wall][1], [w, h] = moves ? [480, 320] : [960, 640], cv = document.createElement('canvas'), copied = navigator.clipboard ? navigator.clipboard.writeText(C.encode(st)).then(() => true, () => false) : false, all = idea ? [button] : $$('.savepic'), was = all.map(b => b.textContent); cv.saved = true;
    all.forEach(b => { b.setAttribute('aria-disabled', 'true'); b.textContent = 'Saving…'; }); if (!idea && view === 'random') liked();
    try {
      if (document.fonts) await document.fonts.load('700 19px "Barlow Condensed"').catch(() => {}); let file;
      if (scoped) {
        cv.width = w; cv.height = h; const g = cv.getContext('2d'), px = Math.round(3 * h / 400); room(g, w, h, {...colors, line: '#0000', plain: true}); scope(g, w / 2, h / 2, px, w, h, h * .465); C.drawSniper(g, C.sniper(st), w / 2, h / 2, px);
      } else { const one = painter(cv, s, r, shape, colors, wall ? colors.body : ENEMY.color); one.size(w, h, zoomFor(s, r, shape, h, 'big')); const size = across(s) + ' px', g = cv.getContext('2d', {willReadFrequently: true});
        if (moves) { const long = play(r, -1), ink = C.color(s).hex, first = [[0, 2, 4].map(k => parseInt(ink.slice(k, k + 2), 16)), [0, 0, 0], [255, 255, 255]], had = new Set(first.map(String)); file = await Gif(i => { const p = play(r, i * 20); one.paint(p); labels(g, w, h, p.now, size, r); return g.getImageData(0, 0, w, h); }, Math.round(long / 20), {w, h, step: v => all.forEach(b => { b.textContent = `Saving ${Math.floor(v * 10) * 10}%`; }), keep: [...first, ...inks(s).filter(c => !had.has(String(c)))]}); } else labels(g, w, h, '', size, r); }
      file = file || await new Promise(r => cv.toBlob(r, 'image/png')); if (!file) throw new Error('no picture'); const a = el('a', {href: URL.createObjectURL(file), download: `${name}.${moves ? 'gif' : 'png'}`}); a.style.display = 'none'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      toast(await copied ? `Saved as ${a.download}, and the code is copied. Drop the picture into Discord and paste the code with it.` : `Saved as ${a.download}. Drop it into Discord, and paste the code with it.`);
    } catch { toast("The picture couldn't be saved in this browser."); }
    all.forEach((b, i) => { b.removeAttribute('aria-disabled'); b.textContent = was[i]; }); saving = false; drawSave();
  }
  const here = x => !x.home || x.home === view;                     // the cards of the ideas stay in the page while another one is open, they rest there
  const sizePics = () => { pics = pics.filter(x => x.cv.isConnected); const least = {}, now = pics.filter(here); now.forEach(x => { least[x.group] = Math.min(least[x.group] || Infinity, x.zoom()); });
    // What is on screen is drawn at once, the rest of a long list a little in every picture of the screen. All 221 at once stopped everything for 0.15 s, on slower PCs much longer
    // First everything is measured and only then drawn: in turns, the browser had to work out the whole page again for every picture
    waiting = []; const all = now.map(x => { const b = x.cv.getBoundingClientRect(); return [x, least[x.group], x.box(), now.length < 30 || (b.bottom > -80 && b.top < innerHeight + 160)]; });
    for (const [x, z, b, seen] of all) if (seen) x.size(z, b); else waiting.push([x, z, b]);
    if (waiting.length && !drawing) drawing = requestAnimationFrame(drawWaiting); };
  let waiting = [], drawing = 0;
  function drawWaiting() { const end = performance.now() + 5; while (waiting.length && performance.now() < end) { const [x, z, b] = waiting.shift(); if (x.cv.isConnected && here(x)) x.size(z, b); } drawing = waiting.length ? requestAnimationFrame(drawWaiting) : 0; }
  addEventListener('resize', sizePics);
  function playAll(t) {
    const moving = pics.filter(x => x.plays && here(x) && x.cv.isConnected);
    if (!moving.length || paused || !big.hidden || !['random', 'library', 'test'].includes(view)) { movingRaf = 0; return; }
    for (const x of moving) { const b = x.cv.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight) x.paint(play(x.r, Math.max(0, t - x.from))); }
    movingRaf = requestAnimationFrame(playAll);
  }
  const startPlaying = () => { document.documentElement.dataset.paused = paused ? '1' : ''; sizePics(); $$('.pause').forEach(b => { b.textContent = paused ? 'Play pictures' : 'Pause pictures'; }); if (!movingRaf) movingRaf = requestAnimationFrame(playAll); };
  $$('.pause').forEach(b => b.onclick = () => { paused = !paused; store.set({paused}); if (paused) pics.forEach(x => x.paint(STILL)); startPlaying(); });

  // ---- Randomizer ----
  let rules = Randomizer.clean(saved && saved.rules), part = 'basics'; rules.keep = [];                    // "Keep" is about the crosshair on screen, so it ends with the visit
  let yours = '', shuffled = saved && typeof saved.shuffled === 'string' ? saved.shuffled : '';                                               // your own settings before "Shuffle settings", and the shuffled ones
  let eased = saved && saved.eased && typeof saved.eased.was === 'string' ? saved.eased : null;                                               // {was, shuffled, now}: the settings before Expressions made room for faces and shapes, and after
  const keepRules = () => store.set({rules, shuffled, eased});
  const showed = new Set(saved && Array.isArray(saved.forms) ? saved.forms.filter(x => typeof x === 'string') : []);      // everything shown since the page was opened, and the forms of the last visits: nothing comes twice
  const keepForms = () => store.set({forms: [...showed].filter(x => x[0] === 'f').slice(-1500)});
  /** Crosshairs you copied, tested, edited or asked variations of: [[code, style], ...], newest first. They stay in this browser. */
  let likes = (Array.isArray(saved && saved.likes) ? saved.likes : []).filter(x => Array.isArray(x) && typeof x[0] === 'string' && !C.decode(x[0]).error).slice(0, 24);
  const taste = () => likes.map(([code, kind]) => ({s: C.decode(code).state.P, kind}));
  function liked() { const r = last(); if (view !== 'random' || !r) return; const st = C.defaults(); st.P = r.list[r.pick].P; const code = C.encode(st); likes = [[code, r.kinds ? r.kinds[r.pick] : 'thing'], ...likes.filter(x => x[0] !== code)].slice(0, 24); store.set({likes}); }
  // ---- Look-alikes: a word or a picture becomes a crosshair ----
  let nexts = [];                                                   // the pages somebody came back from with "Last Page": "Next Page" goes there again. It is off until somebody went back; new ones from "Randomize" come after the page that is open
  let wishes = 0; const last = () => rolls[rolls.length - 1];
  let express = ['move', 'fire', 'both'].includes(saved && saved.express) ? saved.express : 'off'; const react = () => express === 'off' ? null : {move: express !== 'fire', fire: express !== 'move'};
  const drawReact = () => { $$('#react button').forEach(b => b.setAttribute('aria-pressed', b.dataset.react === express)); $('#reactnote').textContent = express === 'off' ? 'The crosshair changes its look while you play.' : 'Animations are based on the Vandal. ' + (rules.kinds.some(k => k === 'face' || k === 'shape') ? 'Only faces and figures come, because they can change their look.' : 'Face and Shape are off in your settings, so these are lines that spread.') + (eased && eased.now === JSON.stringify(rules) ? ' Faces and shapes are on for this.' : ''); };
  /** Expressions was switched: on, faces and shapes have to come, so what "Shuffle settings" put in their way gives way. What was set by hand stays, unless own says that it may give way too.
      Off brings the settings from before back, if nothing was changed since. */
  function ease(own) {
    const now = JSON.stringify(rules); if (express === 'off') { if (eased && eased.now === now) try { rules = Randomizer.clean(JSON.parse(eased.was)); shuffled = typeof eased.shuffled === 'string' ? eased.shuffled : ''; } catch { /* a damaged save: the settings stay as they are */ } eased = null; return; }
    if (eased && eased.now === now && !own) return; let from = null; try { from = own ? JSON.parse(now) : shuffled && JSON.parse(shuffled); } catch { /* not readable: nothing gives way */ } if (!from || !Array.isArray(from.kinds)) return;
    const r = Randomizer.clean(Invent.room(rules, from, Likeness.crowd({move: true, fire: true}))), after = JSON.stringify(r); if (after === now) return; eased = {was: now, shuffled, now: after, room: 1};
    if (!own) { for (const k of Object.keys(r)) if (JSON.stringify(r[k]) !== JSON.stringify(rules[k])) from[k] = r[k]; shuffled = JSON.stringify(Randomizer.clean(from)); } rules = r;
  }
  // saved by the page from before, which left only a few faces: more room for them, once. Off still brings back the settings from before Expressions
  let moved = false; if (express !== 'off' && eased && !eased.room && eased.now === JSON.stringify(rules)) { const was = eased; if (rules.kinds.includes('face') && Invent.many('face', rules) < 420) { eased = null; ease(); } eased = eased && eased !== was ? {...eased, was: was.was, shuffled: was.shuffled} : {...was, room: 1}; moved = true; keepRules(); }
  const put = r => { alone(); r.express = express; nexts = []; for (const s of r.list) Invent.mark(showed, s.P); keepForms(); rolls.push(r); if (rolls.length > 50) rolls.shift(); if (view === 'random') drawPicks(true); };
  /** w: {name, note, shape: a canvas, tint, own}. size, react and outline are there when the text says so; else the rules and the buttons count. mix: two icons. */
  async function wish(w) {
    const id = ++wishes, note = $('#wishnote'); $('#rollnote').textContent = ''; note.hidden = false; note.replaceChildren('Making it…');
    const how = w.react === undefined || w.react === null ? react() : w.react || null, size = w.size || rules.size, rest = () => new Promise(r => setTimeout(r)); let r;
    if (w.mix) { await rest(); const all = Invent.blend(w.mix[0], w.mix[1], w.hexes, how), good = all.filter(s => across(s.P) >= size[0] && across(s.P) <= size[1]); r = {list: good.length ? good : all, fits: !!good.length}; const o = {...Randomizer.base, size: r.fits ? size : [2, 30]}; for (const s of r.list.slice(0, 6)) if (r.list.length < 12) r.list = [...r.list, ...Invent.like(s, o, {plain: true, first: false, n: 3, seen: showed})].slice(0, 12); }
    else r = await Likeness.make(w.shape, w.tint, size, rest, w.own, w.photo, how);
    let {list} = r, edge = ''; if (id !== wishes) return;
    if (w.outline === 0 || w.outline === 1) { const right = w.soft ? [] : list.filter(s => !!s.P.h === !!w.outline), other = w.outline ? list.filter(s => !s.P.h).map(s => ({...s, P: Invent.edged(s.P)})).filter(s => s.P).map(s => w.soft ? {...s, P: {...s.P, o: .4}} : s) : [], codes = new Set(), l = [...right, ...other].filter(s => { const c = C.encode(s); return !codes.has(c) && codes.add(c); }); if (l.length) list = l; else edge = w.soft ? " A soft outline doesn't work on it." : w.outline ? ' An outline would cut it into pieces, so these have none.' : ' It only works with its outline.'; }
    // a size in the text that this thing can't have: the closest ones first
    if (w.size && !r.fits) { const off = s => { const v = across(s.P); return Math.max(size[0] - v, v - size[1], 0); }; list = list.map((s, i) => [off(s), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); }
    // asked for the same thing again: new versions of the best ones
    if (w.again) { const o = {...Randomizer.base, size, colors: rules.colors, custom: rules.custom, hex: rules.hex, tint: w.tint ? [w.tint] : null}, l = list.slice(0, 6).flatMap(s => Invent.like(s, o, {plain: true, first: false, n: 3, seen: showed})); if (l.length > 3) list = l.slice(0, 12); }
    // the same things with faint parts: first when the text asks for a glow, else as extras
    { const ask = !!w.glow, o = ask ? Randomizer.base : rules, from = list.slice(0, ask ? 6 : 4); if ((ask || o.seeInner || o.seeOuter || o.seeDot) && (ask || list.length < 12)) { const l = from.flatMap(s => Invent.faded(s, o, {n: ask ? 3 : 2})), codes = new Set(list.map(C.encode)), more = l.filter(s => { const c = C.encode(s); return !codes.has(c) && codes.add(c) && !(w.again && showed.has(Invent.print(Invent.look(s.P)))); }); if (ask && !more.length) edge += " It can't have faint parts without losing its shape, so these are solid."; list = (ask && more.length ? [...more, ...list] : [...list, ...more]).slice(0, 12); } }
    if (!list.length) { note.replaceChildren('Nothing came close to this. Try another word.'); return; }
    list = flat(list); put({list, pick: 0, wish: w, shape: true, react: how, seen: w.seen || r.seen, icon: r.icon, redo: size => wish(size ? {...w, size: null} : w), note: (w.again ? `New versions of “${w.name}”. ` : w.note(r)) + (r.fits ? '' : w.size ? ' They only work at their own size, so the closest ones come first.' : ' They only work at their own size, so they don\'t follow your size setting.') + edge});
  }
  function wishWord() {
    const text = $('#wishtext').value.trim(); if (!text && react()) return roll(); if (!text) { $('#wishtext').focus(); return toast('Type what it should look like.'); }
    const d = Invent.read(text, rules); if (d.how === 'code') return toast('This is a crosshair code. Paste it under Check a code.');
    if (d.how === 'rules') return described(text, d);
    if (d.how === 'player') { wishes++; return put({list: flat(Invent.like(C.decode(d.code).state, {...Randomizer.base, size: rules.size}, {seen: showed}), 1), kinds: Array(12).fill('cross'), pick: 0, name: d.name, note: `${d.name}'s crosshair first, then others like it.`}); }
    if (d.how === 'mix') { const sides = [d.a, d.b].map(({f, i}) => (f.sign && Likeness.cut(Likeness.glyph(f.sign))) || Likeness.plate(i)), hexes = [d.a, d.b].map(({f, i}, n) => f.tint || Likeness.paint(f.sign, f.name) || i.hex || Likeness.colors(sides[n])[0] || 'FFFFFF'); return wish({name: text.slice(0, 40), mix: [d.a.i, d.b.i], hexes, shape: pair(sides), note: () => `Half ${d.a.f.name}, half ${d.b.f.name}. The best mixes come first.`}); }
    const was = last() && last().wish, f = Likeness.find(d.find) || Likeness.find(text), shape = f && (f.sign ? Likeness.cut(Likeness.glyph(f.sign, f.letter)) : Likeness.plate(Likeness.icon('', f.name))); if (!shape) return toast('Type a word, for example apple.');
    const own = f.letter ? Likeness.icon('', 'letter ' + f.name) : Likeness.icon(f.sign, f.name), what = f.sure === 2 ? `“${text}”` : f.name;
    const note = r => (f.sure === 2 ? '' : f.sure ? `“${text}” isn't in the list, so this is “${f.name}”. ` : `“${text}” isn't in the list, so this is the letter ${f.name}. `) + (r.how === 'icon' && Likeness.loose(r.icon, f.sign, f.name) ? `The closest icon to ${what}: ${r.icon.name}.` : r.how === 'icon' ? f.sure === 2 ? `Crosshairs for ${what}, best one first.` : '' : r.how === 'hint' ? `A crosshair can't really draw ${what}, so these only hint at it.` : `A crosshair can't draw ${what}. These come closest to its shape and color.`) + (d.limit ? ' ' + d.limit : '');
    wish({name: text.slice(0, 40), text, again: !!was && was.text === text && !f.letter, size: d.size, react: d.react, outline: d.outline, soft: d.soft, glow: d.glow, note, shape, tint: d.hex || f.tint || (f.letter ? null : Likeness.paint(f.sign, f.name)), own: f.letter ? null : own});
  }
  /** Two pictures next to each other. */
  function pair(two) { const cv = el('canvas', {width: 200, height: 100}), g = cv.getContext('2d'); two.forEach((c, i) => { const k = 92 / Math.max(c.width, c.height); g.drawImage(c, 50 + 100 * i - c.width * k / 2, 50 - c.height * k / 2, c.width * k, c.height * k); }); return cv; }
  /** A description like "small green dot": rolls with the rules that the words ask for. size: set when the size was changed afterwards. */
  function described(text, d, size) {
    wishes++; const o = {...d.rules}, how = react(); if (size) { o.size = size; delete o.z; } if (how && !d.go && (o.inner || o.outer)) { o.move = how.move ? 2 : 0; o.fire = how.fire ? 2 : 0; }
    const r = Invent.deck(o, {seen: showed}), said = d.said.join(', '); if (!r.list.length) return toast('Nothing fits this. Try other words.');
    put({...r, list: o.fade === 2 ? r.list : flat(r.list), pick: 0, name: text.slice(0, 40), redo: size => described(text, d, size), note: (said ? `Understood: ${said}.` : 'New crosshairs.') + (d.limit ? ' ' + d.limit : '') + (r.exact ? '' : ' Nothing fits all of it at once, so these are the closest.')});
  }
  /** The setting "T shape: Never" holds for every crosshair the page makes, also for a word, a picture, "More like this" and a player's name. The first ones up to from stay exactly as they are: the one somebody picked, or the one from a code or a link. */
  function flat(list, from = 0) { if (rules.fade !== 0) return list; const l = list.map((s, i) => i < from || !(s.P.f || (s.A && s.A.f)) ? s : {...s, P: {...s.P, f: 0}, ...(s.A && 'f' in s.A && {A: {...s.A, f: 0}})}); if (list.turned) l.turned = list.turned; return l; }
  /** Variations of a crosshair, itself first. If it can be turned upside down (black below the eyes instead of above), that one comes second, and three of the others are variations of it: list.turned. They react to the same things: what runs with you has variations that run with you. And they are as easy to see: only a faint one has faint ones. */
  function variations(s, o, plain) {
    const does = reacts(s.P), solid = x => Math.max(x.d ? x.a : 0, ...['0', '1'].map(n => lineOn(x, n) ? x[n + 'a'] : 0)) >= .75, clear = solid(s.P), alike = x => { const r = reacts(x); return r.move === does.move && r.fire === does.fire; };
    const list = Invent.like(s, o, {plain, seen: showed, only: x => alike(x) && (!clear || solid(x))}); if (list.length > 7) return bothWays(s, o, plain, list, alike); const more = Invent.like(s, o, {plain, seen: showed, only: alike}); return bothWays(s, o, plain, more.length > list.length ? more : list, alike);
  }
  function bothWays(s, o, plain, list, only) {
    const f = Invent.flipped(s.P), up = f && only(f.s) ? f.s : null, b = Invent.bars(s.P), g = Invent.glasses(s.P).filter(only), id = x => Invent.print(Invent.look(x.P)); if (!up && !g.length) return list;
    const base = C.decode(C.encode(s)).state, st = P => ({...JSON.parse(JSON.stringify(base)), P}), had = new Set([id(s)]), fresh_ = l => l.filter(x => !had.has(id(x)) && had.add(id(x))), like = (P, n, ok) => Invent.like(st(P), o, {plain, seen: showed, only: x => only(x) && ok(x), first: false, n});
    // glasses: the bar on the other side of the eyes comes second. Any other face: the same upside down second, then one with the bar below the eyes
    const firsts = fresh_((b ? [g[0], up] : [up, g[0]]).filter(Boolean).map(st)), own = up ? like(up, b ? 1 : 2, x => !Invent.level(x)) : [], more = fresh_(b ? [...g.slice(1).map(st), ...own] : [...own, ...g.slice(1, 3).map(st)]).slice(0, 5);
    const rest = fresh_(list.slice(1)).slice(0, 11 - firsts.length - more.length), all = [s, ...firsts]; for (const x of [...firsts, ...more]) showed.add(id(x)); while (rest.length || more.length) { all.push(...rest.splice(0, 2)); if (more.length) all.push(more.shift()); }
    const bar = b && b.below > b.above ? 'the black bar above the eyes' : 'the black bar below the eyes'; all.turned = b && g.length ? bar : up && g.length ? `the same upside down, then ${bar}` : 'the same upside down'; return all;
  }
  function moreLike() {
    liked(); wishes++; const r = last(), s = r.list[r.pick], plain = !!r.shape || (r.kinds && ['shape', 'face'].includes(r.kinds[r.pick])), list = flat(variations(s, rules, plain), 1);
    if (list.length < 2) return toast('This one is so simple that there is nothing left to vary.');
    put({list, kinds: Array(list.length).fill(r.kinds ? r.kinds[r.pick] : 'thing'), pick: 0, shape: r.shape, react: r.react, name: r.wish ? r.wish.name : r.name, note: list.turned ? `The one you picked, then ${list.turned}, then variations.` : 'The one you picked, then variations: small changes first, bolder ones after.'});
  }
  /** "More like this" outside of Random (Create, Check a code, Crosshair ideas): Random opens with that crosshair first and picked, and eleven others like it. The one it came from stays as it is. */
  function likeOf(state, name, note, thing) {
    const there = view === 'library' ? scrollY : 0;
    if (!C.size(state.P)[0]) return toast('There is nothing to see yet. Turn on a dot or lines first.'); const {list, kinds, shape, react: does} = family(state, thing); if (list.length < 2) return toast('This one is so simple that there is nothing left to vary.');
    wishes++; put({list, kinds, pick: 0, shape, react: does, name, note: list.turned ? `${note} first, then ${list.turned}, then others like them.` : `${note} first, then others like it: small changes, then bolder ones.`});
    $('#rollnote').textContent = ''; history.replaceState(null, '', '#random'); show('random'); scrollTo(0, 0); ideasAt = there;
  }
  /** A crosshair and up to eleven others like it. */
  function family(state, thing) {
    const s = C.decode(C.encode(state)).state, does = reacts(s.P), face = thing === 'Face' || Invent.gaze(Invent.look(s.P)).pairs > 0, plain = face || thing === 'Shape', kind = face ? 'face' : plain ? 'shape' : lineOn(s.P, '0') || lineOn(s.P, '1') ? 'cross' : 'dot';
    const o = {...Randomizer.base, size: rules.size, move: does.move ? 2 : 0, fire: does.fire ? 2 : 0, colors: [0, 1, 2, 3, 4, 5, 6, 7], custom: s.P.c === 8 ? 1 : 0, odd: Randomizer.askew(s.P) ? 1 : 0}; let list = variations(s, o, plain);
    if (plain && list.length < 6) { const more = variations(s, o, false); if (more.length > list.length) list = more; }
    if (!list.length) list = [s]; list = flat(list, 1); return {list, kinds: Array(list.length).fill(kind), shape: plain, react: does.move || does.fire ? does : null};
  }
  // ---- Links to one crosshair ----
  // linkTo and linked in core.js make and read them. Somebody who opens one sees that crosshair big with "Copy code", others like it next to it, and nothing else to set. Every other button leads into the normal page.
  let guest = false;                                                // the page was opened with such a link and shows that crosshair
  const HEADS = [['Random crosshairs', 'Roll until you like one, then copy its code.'], ['Shared crosshair', 'Copy the code and use it in VALORANT.']];
  function drawGuest() { document.body.classList.toggle('guest', guest && view === 'random'); const [h, p] = HEADS[+guest]; $('#randomhead h1').textContent = h; $('#randomhead .lead').textContent = p; if (guest && view === 'random') $$('nav button').forEach(b => b.removeAttribute('aria-current')); }
  const alone = () => { if (!guest) return; guest = false; if (view === 'random') history.replaceState(null, '', '#random'); drawGuest(); $$('nav button').forEach(b => { if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); }); };
  const copyLink = code => copy(C.linkTo(code), 'Link');
  /** Opens a link. False: this page can't show it like that (a mistake in it, settings nobody knows, nothing to see), so "Check a code" says what is wrong. */
  function visit(code) {
    const r = C.decode(code); if (r.error || r.notes.length || !C.size(r.state.P)[0]) return false;
    guest = false; const id = C.encode(r.state); if (!last() || last().link !== id || C.encode(rolled()) !== id) { wishes++; const f = family(r.state); put({...f, pick: 0, name: 'Shared', link: id, note: f.list.length < 2 ? '' : 'The one from the link first, then others like it.'}); $('#rollnote').textContent = ''; }
    guest = true; aim = 'P'; show('random'); scrollTo(0, 0); return true;
  }
  const likeShown = () => view === 'create' ? likeOf(mine, profiles[at].name, `“${profiles[at].name}” from Create`) : tested && likeOf(tested, 'Imported', 'The crosshair from your code');
  function wishPicture(file) {
    if (!file || !file.type.startsWith('image/')) return toast('That isn\'t a picture.');
    const url = URL.createObjectURL(file), img = new Image(), bad = () => { URL.revokeObjectURL(url); toast("This picture can't be opened."); };
    img.onload = () => { const shape = img.width && img.height && Likeness.lift(img); if (!shape) return bad(); URL.revokeObjectURL(url); $('#wishtext').value = ''; wish({name: 'From a picture', note: r => r.how === 'seen' ? 'What is it? Pick the right one, or type it above. The picture stays on your device.' : 'No clear match, so these go by shape and color. Typing what it is works better.', shape, tint: null, own: null, photo: true}); };
    img.onerror = bad; img.src = url;
  }
  function drawWish() {
    const w = last() && last().wish, note = $('#wishnote'), plain = last() && last().note; note.hidden = !w && !plain; if (!w) { note.replaceChildren(plain || ''); return; }
    const cv = el('canvas', {width: 96, height: 96}), k = 88 / Math.max(w.shape.width, w.shape.height), g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(w.shape, 48 - w.shape.width * k / 2, 48 - w.shape.height * k / 2, w.shape.width * k, w.shape.height * k);
    cv.setAttribute('aria-hidden', 'true'); const {seen, icon} = last(), text = el('span', {textContent: last().note});
    // the best guesses for a picture: one tap corrects a wrong one
    if (seen && seen.length) text.append(el('span', {className: 'guesses'}, ...seen.map(i => { const b = el('button', {type: 'button', textContent: i.name[0].toUpperCase() + i.name.slice(1), onclick() { wish({...w, own: i, photo: false, seen, tint: Likeness.colors(w.shape)[0], note: () => i.hint ? `A crosshair can't really draw ${i.name}, so these only hint at it.` : `Crosshairs for ${i.name}, in the color of your picture.`}); }}); b.setAttribute('aria-pressed', i === icon); return b; })));
    note.replaceChildren(cv, text);
  }
  // the settings stand in the same box as the crosshairs, next to them or right below the twelve; only on a phone they are a box of their own at the end. The width is the one in style.css
  const roomy = matchMedia('(min-width: 721px)'), place = () => roomy.matches ? $('.lab').append($('#rules')) : $('#wish').closest('.sheet').after($('#rules')); place(); roomy.addEventListener('change', place);
  const toPics = () => { if (innerWidth <= 720) $('.lab').scrollIntoView({behavior: still.matches ? 'auto' : 'smooth'}); };      // on a phone the pictures are above the text field
  $('#wish').onsubmit = e => { e.preventDefault(); if ($('#wishtext').value.trim() || react()) toPics(); wishWord(); }; $('#wishpic').onchange = e => { if (e.target.files[0]) toPics(); wishPicture(e.target.files[0]); e.target.value = ''; };
  $$('#react button').forEach(b => b.onclick = () => {
    const again = express === b.dataset.react; if (again && express === 'off') return; express = b.dataset.react; if (!again) ease(); store.set({express}); keepRules(); drawReact(); drawRules(); const redo = last() && last().redo;
    if (redo && !again) redo(); else if (express !== 'off' && $('#wishtext').value.trim() && (redo || !again)) wishWord(); else roll();      // the lit one pressed again: new ones
  }); drawReact();
  // Display: the crosshairs on screen stay, and the ones that react get the numbers for the new display
  function drawDisplay() {
    const [, w, h] = RES[screen_], less = Math.round(100 - 108000 / h), wider = Math.round(108000 / h * pulled(screen_) - 100), say = [];
    if (screen_ === HD) say.push('A crosshair has the same pixels on every display, so it looks smaller on bigger ones.');
    else if (RES[screen_][3]) say.push(`Crosshairs look ${wider}% wider${less < -4 ? ` and ${-less}% taller` : ''} here than at 1920 × 1080. Enemies don't change.`);
    else if (less > 2) say.push(`Crosshairs look ${less === 50 ? 'half as big here as' : less + '% smaller here than'} at 1920 × 1080.${w / h > 2 ? '' : ' Make them bigger with “Size”.'}`);
    if (w / h > 2) say.push('With “Fill”, enemies look wider here.');
    $('#display').value = screen_; $('#displaynote').textContent = say.join(' ') || 'Crosshairs look almost the same as at 1920 × 1080.';
  }
  function setDisplay(i) {
    const from = C.display(), to = RES[i][2]; screen_ = i; res = i; $('#gameres').value = i; C.display(to); const at_ = s => refit(s, from, to); let new_ = false;
    if (from !== to) {
      for (const r of [...rolls, ...nexts]) {
        const was = r.list; r.list = was.map(s => refitAll(s, from, to)); new_ = new_ || (r === last() && r.list.some((s, n) => s.P !== was[n].P));
        for (const [id, m] of Object.entries(r.made || {})) r.made[id] = {l: m.l.map(at_), from: at_(m.from)};
        for (const mem of Object.values(r.fx || {})) { delete mem.tee; for (const k of ['move', 'fire']) if (mem[k]) mem[k].raw = {}; const u = mem.gap && undo.get(mem.gap); if (u) undo.set(mem.gap, {s: at_(u.s), made: u.made && {l: u.made.l.map(at_), from: at_(u.made.from)}}); }
      }
      likes = likes.map(([code, k]) => [C.encode(refitAll(C.decode(code).state, from, to)), k]); newIdeas();
    }
    store.set({display: i, res: i, likes}); drawDisplay(); drawPicks(); if (new_) toast(`Now for ${named()}. The codes of crosshairs that react changed with it, so copy them again.`);
  }
  $('#display').append(...lists()); $('#display').onchange = e => setDisplay(+e.target.value); drawDisplay();
  $('#wishpic').onclick = () => { Likeness.gallery(() => new Promise(r => setTimeout(r))); };                    // gets ready while the picture is being chosen

  /** The rules, with Expressions on top: they decide what moves. */
  const active = () => { const how = react(); return how ? {...rules, move: how.move ? 2 : 0, fire: how.fire ? 2 : 0} : rules.fade === 2 && rules.fire < 2 ? {...rules, fire: 2} : rules; };      // a T shape only shows while shooting
  const SETTING = {dot: 'Dot', inner: 'Inner lines', outer: 'Outer lines', outline: 'Black outline', size: 'Size', move: 'When you move', fire: 'When you shoot', react: 'When you move, When you shoot', uneven: 'Uneven lines', fade: 'T shape', thick: 'Line thickness', gap: 'Gap in the middle', odd: 'Off-center by a pixel', faint: 'How faint', hollow: 'Hollow lines', rim: 'Color outline'};
  const SEEN = {seeInner: 'Inner lines', seeOuter: 'Outer lines', seeDot: 'Dot', seeOutline: 'Outline'}, setting = (x, o) => SEEN[x] ? `${SEEN[x]}: ${['Solid', 'Either', 'Faint'][o[x]]}` : SETTING[x];
  const KEPT = {color: 'color', dot: 'dot', inner: 'inner lines', outer: 'outer lines', outline: 'outline'};
  /** With Expressions on: characters and figures that change their look, never plain lines that just fly apart (my order, 2026-12-26). Seven faces, three shapes, two of the style Opacity; when one of
      these styles is off, the others take its places. Lines only come when Face and Shape are both switched off by hand. */
  const never = {}, scant = {}, tired = key => scant[key] > 2 && scant[key] % 5 > 0;      // never: styles these settings can't make (tried twice). scant: how many pages in a row had too few new ones of a style, 1001 when the settings leave only a few. After three the page doesn't look long for them any more, only on every fifth click
  function lively(o) {
    const on = ['face', 'shape', 'glow'].filter(k => o.kinds.includes(k)), l = taste(), recent = recently(); if (!on.includes('face') && !on.includes('shape')) return Invent.deck(o, {seen: showed, likes: l, recent});
    const many = on.length === 3 ? [7, 3, 2] : on.length === 2 ? [8, 4] : [12], r = {list: [], kinds: [], own: [], exact: true, none: false, left: []}, rules_ = JSON.stringify(o), rich = k => new Set(Invent.pages(k, {...o, neat: 1}).map(y => y[0])).size >= 40, some = (k, n, taken = [], anew = true, least = 0) => Invent.deck({...o, kinds: [k], neat: 1}, {taken, anew, patience: anew && !tired(k + rules_) ? .4 : .12, seen: showed, likes: l.filter(x => x.kind === k), extra: k === 'face' ? Likeness.crowd(react()) : [], recent, n, time: Math.max(least, 110 * n / 12 + 15)});
    const from_ = performance.now(); let all_ = false; const twice = x => x.list.some(s => showed.has(Invent.form(Invent.look(s.P))));      // all_: the faces were already chosen from new and older ones. twice: one of these was shown before
    const got = on.map((k, i) => { const key = k + rules_; if ((never[key] || 0) > 1) return null; const few = tired(key); let x = some(k, many[i], [], !few); const got_ = x.none ? 0 : x.list.length; for (const ms of [60, 400]) if ((x.none || !x.list.length) && rich(k)) { x = some(k, many[i], [], false, ms); if (!i && k === 'face') all_ = true; }      // plenty of them fit: every one was shown, or the PC was only busy
      scant[key] = few ? scant[key] + (scant[key] !== 1001) : got_ >= many[i] ? 0 : rich(k) ? (scant[key] || 0) + 1 : 1001; if (few && !i && k === 'face') all_ = true; if (all_ && !i) r.again = twice(x); if (!x.none && x.list.length) return x; if (!rich(k)) never[key] = (never[key] || 0) + 1; return null; }); if (!got.some(Boolean) || (on[0] === 'face' && !got[0])) { const x = q => Invent.deck({...o, kinds: on, ...q}, {seen: showed, likes: l, recent, patience: .15}), y = x({neat: 1}); return y.none || y.list.length < 12 ? x({}) : y; }      // the settings leave no face: the page says which one is in the way
    const have = got.slice(), sum = () => have.reduce((n, x) => n + (x ? x.list.length : 0), 0), fill = (l, anew) => { for (const k of l) { if (sum() >= 12) break; const x = some(k, 12 - sum(), have.filter(Boolean).flatMap(x => x.list.map(s => Invent.form(Invent.look(s.P)))), anew); if (!x.none && x.list.length) have.push(x); } };
    // enough of them there, it only ran out of time (a busy PC): up to three more times, with time enough
    on.forEach((k, i) => { if (!got[i] || got[i].list.length >= many[i] || scant[k + rules_] > 2) return; for (let t = 0, more = many[i] - got[i].list.length; t < 3 && more > 0 && performance.now() - from_ < 350; t++) { const x = some(k, more, have.filter(Boolean).flatMap(x => x.list.map(s => Invent.form(Invent.look(s.P)))), true, 110); if (!x.none && x.list.length) { have.push(x); more -= x.list.length; } else break; } });
    // every face that fits was shown already: they come again in other colors, a page never fills up with other figures instead (my order, 2026-12-27: "i get no faces")
    if (on[0] === 'face') { const more = Math.min(many[0] - have.reduce((n, x) => n + (x ? x.kinds.filter(k => k === 'face').length : 0), 0), 12 - sum()); if (more > 0 && !all_) { const x = some('face', more, have.filter(Boolean).flatMap(x => x.list.map(s => Invent.form(Invent.look(s.P)))), false, 110); if (!x.none && x.list.length) { have.push(x); r.again = twice(x); } } }
    fill(on.filter((k, i) => got[i] && got[i].list.length >= many[i]), true); fill(on.filter((k, i) => got[i]), false);      // too few new ones of one style: first new ones of the others, then the ones from before, never one twice on a page
    r.exact = have.every(x => !x || x.exact); on.forEach((k, i) => { if (!got[i]) r.left.push([k, Invent.why(k, o)]); });
    const all = have.filter(Boolean).flatMap(x => x.list.map((s, i) => [s, x.kinds[i], x.own[i]])).slice(0, 12), first = all.filter(x => x[1] === 'face'), rest = all.filter(x => x[1] !== 'face'); while (first.length || rest.length) { const x = first.length && (first.length >= rest.length || !rest.length || r.kinds[r.kinds.length - 1] !== 'face') ? first.shift() : rest.shift(); r.list.push(x[0]); r.kinds.push(x[1]); r.own.push(x[2]); }
    r.left = r.left.filter(x => x[1]); return r;
  }
  const recently = () => rolls.slice(-2).flatMap(r => r.list.map(s => s.P));                  // new ones have to look different from these too
  function roll() {
    wishes++;
    const o = active(), before = rolled(), r = react() && !(before && rules.keep.length) ? lively(o) : Invent.deck(o, {before, seen: showed, likes: taste(), recent: recently()}), {list, exact} = r, n = list.length, kept = before ? rules.keep : [], say = [], box = $('#rollnote');
    if (!n) { box.replaceChildren('Turn on a dot or lines first.'); return; }
    // styles that are on but can't be made: say which setting is in the way
    const still_ = k => k === 'dot' && react() && r.left.some(([q, x]) => q === k && ['move', 'fire', 'react'].includes(x)), ways = {}; for (const [k, x] of r.left) if (!still_(k)) (ways[x] = ways[x] || []).push(Randomizer.KINDS[k]);
    const left = Object.entries(ways).map(([x, l]) => l.join(', ') + (setting(x, o) ? ` (${setting(x, o)})` : '')).join(', ');
    if (r.none) say.push(`The styles you picked can't follow all your settings, so these are ${r.kinds.every(k => k === 'dot') ? 'dots' : 'crosses'}.`);
    if (!exact) say.push('Nothing fits all your settings at once, so these are the closest sizes.');
    if ((o.move === 2 || o.fire === 2) && !list.some(s => Object.values(reacts(s.P)).some(Boolean))) say.push('Only lines can spread. Turn on inner or outer lines.');
    if (rules.fade === 2 && !o.fire) say.push('No T shape: it only shows while you shoot.');
    if (r.again) say.push('You have seen nearly every face that fits your settings, so some come again.');
    if (left) say.push(`Left out by your settings: ${left}.`);
    if (still_('dot')) say.push('No dots: only lines can change while you play.');
    if (kept.length) { const l = kept.map(k => KEPT[k]); say.push(`Kept from the one you picked: ${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]}.`); if (n < 12) say.push(n === 1 ? 'Nothing is left to change.' : `Not much is left to change, so there are only ${n}.`); }
    else if (n < 12) say.push(n === 1 ? 'Your settings leave only this one.' : `Your settings leave only ${n} different ones.`);
    put({...r, list: flat(list), pick: 0, react: list.some(s => reacts(s.P).move || reacts(s.P).fire) ? react() : null});
    box.replaceChildren(say.join(' '), ...(kept.length ? [' ', el('button', {type: 'button', textContent: 'Keep nothing', onclick() { rules.keep = []; keepRules(); drawRules(); roll(); }})] : react() && (r.again || r.left.some(([k]) => k === 'face')) ? [' ', el('button', {type: 'button', id: 'letin', textContent: r.again ? 'Let more faces in' : 'Let faces in', onclick() { ease(true); keepRules(); drawReact(); drawRules(); roll(); }})] : [])); box.classList.toggle('calm', exact && !r.none);
  }
  /** One of the small pictures. */
  function tile(r, s, i, fresh) {
    const [w, h] = C.size(s.P), does = reacts(s.P);
    const b = el('button', {type: 'button', className: 'pick' + (fresh && !still.matches ? ' fresh' : ''), onclick() { r.pick = i; drawChosen(); }}, ...picture(s.P, 'picks', !!r.shape));
    b.setAttribute('aria-label', `Crosshair ${i + 1}, ${s.P.c === 8 ? '#' + s.P.u.slice(0, 6) : C.COLORS[s.P.c][0].toLowerCase()}, ${sizeName(s.P).toLowerCase()}, ${w} by ${h} pixels${does.move ? ', spreads when you move' : ''}${does.fire ? ', spreads when you shoot' : ''}${r.own && r.own[i] ? ', close to your taste' : ''}`); b.style.animationDelay = i * 25 + 'ms'; if (r.kinds) b.dataset.kind = r.kinds[i]; return b;
  }
  function drawPicks(fresh) {
    const r = rolls[rolls.length - 1];
    $('#picks').replaceChildren(...r.list.map((s, i) => tile(r, s, i, fresh)));
    $('#picks + .under-pics .hint').textContent = r.react ? `Animations are based on the Vandal${on_()}. Pistols move the lines less, jumping moves them more.` : r.shape ? 'Same zoom in every picture, best one first.' : `Same zoom in every picture, with an enemy 20 m away for scale${on_()}.`; drawWish(); drawTaste(); drawChosen();
  }
  /** Says how many follow your taste, and lets you delete what was learned. */
  function drawTaste() {
    const r = last(), n = r.own ? r.own.filter(Boolean).length : 0, box = $('#taste'); box.hidden = !n; if (!n) return;
    box.replaceChildren(`${n} of these follow your taste, learned from what you copied and tested. `, el('button', {type: 'button', textContent: 'Forget it', onclick() { likes = []; store.set({likes}); r.own = null; drawTaste(); toast('Forgotten. New crosshairs are pure surprises again.'); }}));
  }
  // Smaller and bigger: the same crosshair in another size, with its opacity, outline and expression
  /** All sizes of the crosshair on screen, smallest first, and which one is shown (at). They are counted from how it was made, so the way back leads to exactly that one. */
  function sizesNow() { const r = last(), key = aim === 'A' ? 'A' : 'P', id = r.pick + key, s = r.list[r.pick][key]; r.made = r.made || {}; if (!r.made[id] || !r.made[id].l.includes(s)) r.made[id] = {l: Invent.sizes(s), from: s}; return {...r.made[id], key, at: r.made[id].l.indexOf(s)}; }
  function resize(dir) {
    const r = last(), {l, from, key, at} = sizesNow(), to = dir ? l[at + dir] : from; if (!to) return toast(`The game can't draw this shape any ${dir < 0 ? 'smaller' : 'bigger'}.`); if (to === l[at]) return toast('The size is as it was.');
    r.list[r.pick] = {...r.list[r.pick], [key]: to}; showed.add(Invent.print(Invent.look(to))); if (key === 'P') $$('#picks button')[r.pick].replaceWith(tile(r, r.list[r.pick], r.pick)); drawChosen();
  }
  $('#smaller').onclick = () => resize(-1); $('#bigger').onclick = () => resize(1); $('#madesize').onclick = () => resize(0);
  // The effects of the picked crosshair: its lines go out by some pixels when you move and when you shoot. Each one can be removed, added back and made weaker or stronger,
  // and the two can change places. The crosshair itself, standing still, always stays the same.
  const FX = {move: ['m', 's'], fire: ['f', 'e']}, OTHER = {move: 'fire', fire: 'move'}, FURTHEST = 10, swaps = new WeakMap();
  const lineOn = (s, n) => !!(s[n + 'b'] && s[n + 't'] && (s[n + 'l'] || (s[n + 'g'] && s[n + 'v'])) && (s[n + 'a'] || (s.h && s.o > 0)));
  /** By how many pixels the inner and the outer lines go out: [inner, outer]. */
  const goes = (s, k) => ['0', '1'].map(n => lineOn(s, n) && s[n + FX[k][0]] ? C.goes(k, s[n + FX[k][1]], k === 'move' ? C.firing(s, n) : 0) : 0), level = (s, k) => Math.max(...goes(s, k));
  /** How an effect is written in the crosshair: for the inner and the outer lines, whether it is on and how much. */
  const written = (s, k) => ['0', '1'].map(n => [s[n + FX[k][0]], s[n + FX[k][1]]]);
  /** The crosshair with other distances for one effect. raw: exactly as it was written before, when that is known. Lines that are off stay as they are. */
  function withEffect(s, k, px, raw) { const p = {...s}, off = C.defaults().P; ['0', '1'].forEach((n, i) => { if (!lineOn(s, n)) return; const to = raw ? raw[i] : px[i] ? null : [0, off[n + FX[k][1]]]; if (!to) C[k + 'By'](p, n, px[i]); else if (k === 'fire') C.setFire(p, n, ...to); else [p[n + 'm'], p[n + 's']] = to; }); return p; }      // standing still and the other effect stay as they are
  function swapped(s) { if (swaps.has(s)) return swaps.get(s); const [m, f] = ['move', 'fire'].map(k => goes(s, k)), p = withEffect(withEffect(s, 'move', f), 'fire', m); p.f = 0; swaps.set(s, p); swaps.set(p, s); return p; }      // pressed twice, it is exactly the one from before. The game's own fading of the top line only exists for shooting, so it doesn't come along
  const sameBoth = s => !swaps.has(s) && String(goes(s, 'move')) === String(goes(s, 'fire'));      // after a swap there is always a way back, also when shooting couldn't open as far as moving did
  /** An effect for a crosshair that has none: the small one that suits its shape, or else all lines by 2 pixels. */
  function firstEffect(s, k) {
    if (Invent.rimmed(s) && lineOn(s, '0')) { const other = goes(s, OTHER[k]); return other.some(Boolean) ? other : [2, 2]; }                   // a color outline goes out together with its lines
    const line = n => lineOn(s, n) ? [s[n + 't'], s[n + 'l'], s[n + 'g'] ? s[n + 'v'] : s[n + 'l'], C.gap(s, n), 2] : [0, 0, 0, 0, 2], has = goes(s, OTHER[k]), out = ([set, by]) => [set === 'o' ? 0 : by, set === 'i' ? 0 : by], face = Invent.gaze(Invent.look(s)).pairs > 0, fine = px => !face || Invent.stays(withEffect(s, k, px)), r = Likeness.reaction([s.h ? s.t : 0, s.d ? s.z : 0, 2, ...line('0'), ...line('1')], false, how => fine(out(how)));      // a face stays a face
    if (r) return out(r[k]); const all = ['0', '1'].map(n => lineOn(s, n) ? 2 : 0); return [has, all, [0, 1], [1, 0], [1, 1], [0, 2], [2, 0]].find(px => px.some((v, i) => v && lineOn(s, String(i))) && fine(px)) || all;
  }
  /** What is picked: the roll, which part of it (primary or aiming), and what is remembered about its effects, so that Add back brings back the same one. */
  function chosen() { const r = last(), key = aim === 'A' ? 'A' : 'P', id = r.pick + key, s = r.list[r.pick][key]; r.fx = r.fx || {}; const mem = r.fx[id] = r.fx[id] || {}; mem.none = mem.none || {}; for (const k of ['move', 'fire']) if (!mem[k]) { if (level(s, k)) mem[k] = {px: goes(s, k), raw: {[k]: written(s, k)}}; else mem.none[k] = mem.none[k] || written(s, k); } return {r, key, id, s, mem}; }
  /** Puts the changed crosshair in its place and plays the effect right away. "Original" still leads to the size it came in. scale: how much wider or narrower that one was, for a change that gives other sizes. */
  function exchange(to, k, scale = 0, made = null) {
    const {r, key, id, s} = chosen(), was = r.made && r.made[id], l = made ? [] : Invent.sizes(to), other = l.filter(x => scale < 1 ? widest(x) < widest(to) : widest(x) > widest(to)), from = scale ? scale !== 1 && other.length && other.reduce((a, b) => Math.abs(widest(b) - widest(to) * scale) < Math.abs(widest(a) - widest(to) * scale) ? b : a) : was && was.l.includes(s) && was.from !== s && l.find(x => String(C.size(x)) === String(C.size(was.from))); r.made = {...r.made, [id]: made || {l, from: from || to}};
    r.list[r.pick] = {...r.list[r.pick], [key]: to}; showed.add(Invent.print(Invent.look(to))); const old = $$('#picks button')[r.pick]; if (key === 'P') { const b = tile(r, r.list[r.pick], r.pick); old.replaceWith(b); } drawChosen();
    const now = performance.now(), does = reacts(to); for (const x of pics) if (does[k] && (x.cv.closest('#bigpic') || (key === 'P' && x.cv.closest('#picks button') === $$('#picks button')[r.pick]))) { if (paused) x.paint({x: 0, y: 0, m: k === 'move' ? 1 : 0, f: k === 'fire' ? 1 : 0, now: k, since: 999, shot: 1}); else x.from = now - 700 - (k === 'move' && does.fire ? C.shooting.long + BETWEEN : 0); }
  }
  /** One step stronger, or 0 when it can't go further: lines that touch the middle would start further out if they opened more than 3 pixels when shooting. */
  function stronger(k) { const {s, mem} = chosen(), n = level(s, k), px = mem[k] ? mem[k].px : [], top = Math.max(1, ...px); if (!n) return 0; for (let v = n + 1; v <= Math.max(FURTHEST, ...px); v++) if (level(withEffect(s, k, px.map(x => x ? Math.max(1, Math.round(x * v / top)) : 0)), k) > n) return v; return 0; }
  /** Sets an effect to so many pixels: 0 removes it. The inner and the outer lines keep their share. */
  function setEffect(k, to) {
    const {s, mem} = chosen(), now = level(s, k), m = mem[k] = mem[k] || {px: firstEffect(s, k), raw: {}}, top = Math.max(...m.px), n = to === 'back' ? m.level || top : C.clamp(to, 0, Math.max(FURTHEST, top)); if (n === now) return; if (now) m.level = now;
    const to_ = withEffect(s, k, n ? m.px.map(v => v ? Math.max(1, Math.round(v * n / top)) : 0) : [0, 0], n === top ? m.raw[k] : n ? null : mem.none[k]);
    if (k === 'fire') { if (C.fades(s) && !C.fades(to_)) { mem.top = true; to_.f = 0; } else if (!C.fades(s)) to_.f = mem.top ? 1 : C.fades(to_) ? 0 : to_.f; }      // a T shape goes away with the shooting effect and comes back with it. One that is off stays off, also in the game: a code may have it switched on without anything to show it
    exchange(to_, k);
  }
  for (const k of ['move', 'fire']) {
    const row = $(`.fx[data-fx=${k}]`), [less, more, off] = row.querySelectorAll('button'), name = k === 'move' ? 'moving' : 'shooting';
    less.onclick = () => { const n = level(chosen().s, k); if (n) setEffect(k, n - 1); else toast(`It does nothing when ${name}.`); };
    more.onclick = () => { const n = level(chosen().s, k), to = n ? stronger(k) : 1; if (to) setEffect(k, to); else toast(`${n} pixels is the most here.`); };
    off.onclick = () => setEffect(k, level(chosen().s, k) ? 0 : 'back');
  }
  // The T shape of the picked crosshair: its top line goes away while shooting, the game's "Fade Crosshair With Firing Error". It needs lines that react to shooting: without them they go out by 1 pixel
  const teed = new WeakMap();                                                   // pressed twice, it is exactly the one from before, in both directions. mem.tee remembers both also when the page is left
  function toggleTop() {
    const {r, s, mem} = chosen(), text_ = JSON.stringify(s), at_ = (mem.tee || []).findIndex(x => JSON.stringify(x) === text_), pair_ = teed.get(s) || (at_ < 0 ? null : mem.tee[1 - at_]), kind = r.kinds && r.kinds[r.pick], done = to => { teed.set(s, to); teed.set(to, s); mem.tee = [s, to]; exchange(to, 'fire'); if (level(to, 'fire')) mem.fire = {px: goes(to, 'fire'), raw: {fire: written(to, 'fire')}}; };
    if (C.fades(s)) { const was = pair_ || s; mem.top = false; return done(was.f ? {...was, f: 0} : was); }
    const tops = [0, 1].filter(i => C.topped(s, i)); if (!tops.length) return toast('This one has no top line.');
    const now = goes(s, 'fire'), px = now.slice(), figure = kind === 'face' || kind === 'shape' || Invent.gaze(Invent.look(s)).pairs > 0, by = Math.max(1, ...now); if (!figure || !tops.some(i => s[i + 'f'])) for (const i of tops) px[i] = px[i] || by;      // a figure keeps its expression, only its top line goes
    const to = pair_ || {...(String(px) === String(now) ? s : withEffect(s, 'fire', px)), f: 1}; if (!C.fades(to)) return toast('The game can\'t do that with this one.'); done(to); if (!Invent.tee(to)) toast('It is on, but you can hardly see the top line of this one.'); else if (!Math.max(...now)) toast('Shooting is on now too: the top line only goes away while you shoot.');
  }
  $('.fx[data-fx=top] button').onclick = toggleTop;
  // The gap of the picked crosshair: all its lines move away from the middle or closer to it, together. Nothing else changes: not how long, thick or faint they are, not the dot, the outline or the effects.
  const GEO = ['b', 't', 'l', 'v', 'g', 'o'].flatMap(k => ['0' + k, '1' + k]).concat(['d', 'z', 'h', 't']), geo = s => GEO.map(k => k[1] === 'o' ? C.gap(s, k[0]) : s[k]), widest = s => Math.max(...C.size(s)), GAPS = [0, 1].map(n => C.FIELDS.P[n + 'o'][3]);
  /** How many pixels the lines start from the middle. null: there are no lines, or only the color outline of the dot. */
  function gapOf(s) { const l = ['0', '1'].filter(n => lineOn(s, n)); return !l.length || (Invent.rimmed(s) && !lineOn(s, '0')) ? null : Invent.rimmed(s) ? C.gap(s, '0') : Math.min(...l.map(n => C.gap(s, n))); }
  /** The crosshair with that gap, or null when the game can't have it. A color outline goes along with its lines. */
  function withGap(s, to) {
    const p = {...s}, by = to - gapOf(s); if (Invent.rimmed(s)) { const q = to !== 1 && to >= C.rest(C.firing(s, '0')) && Invent.rim({...s, '0o': to - C.rest(C.firing(s, '0'))}, s['1a']); if (!q) return null; for (const k of ['0o', '1o', '1l', '1v', '1g']) p[k] = q[k]; if (!Invent.rimmed(p)) return null; }
    else for (const n of ['0', '1']) if (lineOn(s, n)) p[n + 'o'] = Math.round(s[n + 'o']) + by;
    return ['0', '1'].every(n => !lineOn(p, n) || (p[n + 'o'] >= 0 && p[n + 'o'] <= GAPS[n])) && widest(p) <= Math.max(Randomizer.MOST, widest(s)) ? p : null;
  }
  /** The next smaller (-1) or wider (1) gap. */
  function nextGap(s, dir) { const now = gapOf(s); if (now === null) return null; for (let v = now + dir; v >= 0 && Math.abs(v - now) < 3; v += dir) { const p = withGap(s, v); if (p) return p; } return null; }
  /** Puts one set of lines at that gap. Shooting that opens too far for it gets weaker. */
  function toGap(s, n, to) { if (C.rest(C.firing(s, n)) > to) { const px = C.goes('fire', s[n + 'e']); C.setFire(s, n, 0, s[n + 'e']); C.place(s, n, to); C.fireBy(s, n, px); } else C.place(s, n, to); }
  const back_ = (s, was) => { const p = {...s}; GEO.forEach((k, i) => { if (k[1] !== 'o') p[k] = was[i]; }); GEO.forEach((k, i) => { if (k[1] === 'o') toGap(p, k[0], was[i]); }); return p; };
  const gapMoved = (s, mem) => !!mem.gap && String(mem.gap.now) === String(geo(s));                     // mem.gap: the lines as they were before, so that Reset brings exactly these back
  const undo = new WeakMap();                                                  // for mem.gap: the crosshair itself before that, with its sizes, so that "Original" stays the same one
  function setGap(dir) {
    const {r, id, s, mem} = chosen(), moved = gapMoved(s, mem), was = r.made && r.made[id]; let to = dir ? nextGap(s, dir) : moved ? back_(s, mem.gap.was) : null;
    if (!to) return toast(!dir ? 'The gap is as it was.' : dir < 0 ? "The gap can't get any smaller." : "The gap can't get any wider."); if (!moved) { const made = was && was.l.includes(s) ? was : null; mem.gap = {was: geo(s), scale: made ? widest(was.from) / widest(s) : 1}; undo.set(mem.gap, {s, made}); }
    const u = undo.get(mem.gap), back = u && u.made && JSON.stringify(u.s) === JSON.stringify(to); if (back) to = u.s; mem.gap.now = geo(to); exchange(to, null, mem.gap.scale, back ? u.made : null); if (String(mem.gap.now) === String(mem.gap.was)) { delete mem.gap; drawEffects(); }
  }
  { const [less, more, back] = $('.fx[data-fx=gap]').querySelectorAll('button'); less.onclick = () => setGap(-1); more.onclick = () => setGap(1); back.onclick = () => setGap(0); }
  const teeNote = () => rules.fade === 0 && last() && C.fades(chosen().s) ? 'New ones come without it. The picked one has it: turn it off next to its picture.' : 'The top line goes away while you shoot.';
  function drawEffects() {
    { const e = $('#teenote'); if (e) e.textContent = teeNote(); }
    const {s, mem} = chosen(), any = level(s, 'move') || level(s, 'fire'); $('#fx').hidden = aim === 'S' || !['0', '1'].some(n => lineOn(s, n));      // only lines can go out
    for (const k of ['move', 'fire']) { const row = $(`.fx[data-fx=${k}]`), [less, more, off] = row.querySelectorAll('button'), n = level(s, k); row.querySelector('output').textContent = n ? n + ' px' : 'Off'; row.classList.toggle('none', !n); less.setAttribute('aria-disabled', !n); more.setAttribute('aria-disabled', !!n && !stronger(k)); off.textContent = n ? 'Remove' : mem[k] ? 'Add back' : 'Add'; off.setAttribute('aria-label', `${off.textContent}: ${k === 'move' ? 'moving' : 'shooting'} effect`); }
    { const row = $('.fx[data-fx=gap]'), [less, more, back] = row.querySelectorAll('button'), n = gapOf(s); row.hidden = n === null; row.querySelector('output').textContent = n + ' px'; less.setAttribute('aria-disabled', !nextGap(s, -1)); more.setAttribute('aria-disabled', !nextGap(s, 1)); back.setAttribute('aria-disabled', !gapMoved(s, mem)); }
    { const row = $('.fx[data-fx=top]'), b = row.querySelector('button'), on = C.fades(s), can = [0, 1].some(i => C.topped(s, i)); row.querySelector('output').textContent = on ? 'On' : 'Off'; row.classList.toggle('none', !on); b.textContent = on ? 'Turn off' : 'Turn on'; b.setAttribute('aria-label', `${b.textContent}: T shape, the top line goes away while you shoot`); b.setAttribute('aria-disabled', !on && !can); }
    $('#swap').hidden = !any; $('#swap').setAttribute('aria-disabled', sameBoth(s));
  }
  /** Another color for the picked crosshair. Nothing else changes: its sizes, the way back to its gap and the swap get the same color. */
  function setColor(c, u) {
    const {r, id, s, mem} = chosen(); if (c === 'back') { if (!mem.color) return; ({c, u} = mem.color); } if (s.c === c && (c !== 8 || s.u === u)) return drawColor();
    if (c !== 8) u = mem.color && mem.color.c === c ? mem.color.u : 'FFFFFFFF'; const dye = x => ({...x, c, u}), all = m => { const l = m.l.map(dye); return {l, from: l[Math.max(0, m.l.indexOf(m.from))]}; };
    if (!mem.color) mem.color = {c: s.c, u: s.u}; else if (s.c !== mem.color.c || (s.c === 8 && s.u !== mem.color.u)) showed.delete(Invent.print(Invent.look(s)));      // a color on the way to another one doesn't count as seen
    const {l, from, at} = sizesNow(), made = all({l, from}), to = made.l[at]; if (swaps.has(s)) { const q = dye(swaps.get(s)); swaps.set(to, q); swaps.set(q, to); }
    const g = mem.gap && undo.get(mem.gap); if (g) { const m = g.made && all(g.made); undo.set(mem.gap, {s: m ? m.l[g.made.l.indexOf(g.s)] : dye(g.s), made: m}); } exchange(to, null, 0, made);
  }
  const tint_ = [...$('#tint').querySelectorAll('input, select')], backTo = el('option', {value: 'back', textContent: 'Original color'}); let picking = 0, wanted = null;
  const chosenColor = colorControl(tint_, () => { const {s} = chosen(); return {c: s.c, u: s.u}; }, setColor, (c, u) => { wanted = [c, u]; if (!picking) picking = requestAnimationFrame(() => { picking = 0; setColor(...wanted); }); });
  function drawColor() { $('#tint').hidden = aim === 'S'; if (aim === 'S') return; const {s, mem} = chosen(), m = mem.color, moved = m && (s.c !== m.c || (s.c === 8 && s.u !== m.u)); if (moved && !backTo.isConnected) tint_[1].prepend(backTo); else if (!moved) backTo.remove(); chosenColor(); }
  $('#swap').onclick = () => {
    const {r, id, s, mem} = chosen(), had = reacts(s); if (sameBoth(s)) return toast('It does the same when moving and shooting.');
    r.fx[id] = {...(mem.fire && {move: mem.fire}), ...(mem.move && {fire: mem.move}), ...(mem.gap && {gap: mem.gap}), ...(mem.color && {color: mem.color})}; exchange(swapped(s), had.fire ? 'move' : 'fire');
    toast(had.move && had.fire ? 'Swapped: moving and shooting changed places.' : had.move ? 'Swapped: now it changes when you shoot.' : 'Swapped: now it changes when you move.');
  };
  /** The big picture of the crosshair that is picked, with its code. */
  function drawChosen() {
    const r = rolls[rolls.length - 1], s = r.list[r.pick], tabs = [['P', 'Primary'], ...(C.ownAds(s) ? [['A', 'Aim Down Sights']] : []), ...(s.G.s ? [['S', 'Sniper']] : [])];
    if (!tabs.some(t => t[0] === aim)) aim = 'P';
    $$('#picks button').forEach((b, i) => b.setAttribute('aria-pressed', i === r.pick)); $('#rollback').disabled = rolls.length < 2; $('#rollnext').disabled = !nexts.length;
    $('#bigaim').hidden = tabs.length < 2;
    drawEffects(); drawColor();
    $('#bigaim').replaceChildren(...tabs.map(([k, name]) => { const b = el('button', {type: 'button', textContent: name, onclick() { aim = k; drawChosen(); }}); b.setAttribute('aria-pressed', aim === k); return b; }));
    if (aim === 'S') {
      const cv = el('canvas'), g = cv.getContext('2d'); $('#bigpic').replaceChildren(cv); fit(cv); const w = cv.width, h = cv.height;
      room(g, w, h, {...SCENES[scene][1], line: '#0000', plain: true}); target(g, 'S', Math.round(w / 2), Math.round(h / 2), Math.max(1, Math.round(3 * h / 400)), [0, 0], w, h, h * .465); $('#bigsize').textContent = `Dot: ${C.round3(s.S.s * C.LOOK.sniperRadius * 2)} pixels wide`;
    } else { const style = aim === 'A' ? C.adsStyle(s) : s.P, [w, h] = C.size(style); const {l, from, at} = sizesNow(), most = l[l.length - 1]; for (const [id, off] of [['#smaller', !at], ['#bigger', at === l.length - 1], ['#madesize', style === from]]) $(id).setAttribute('aria-disabled', off); $('#bigpic').replaceChildren(...picture(style, 'big', !!r.shape, r.shape ? Math.min(C.reach(most), C.reach(from) * 1.5) : 0)); $('#madepx').textContent = across(style) + ' px'; $('#bigsize').textContent = `${sizeName(style)}, ${w} × ${h} pixels`; real(style, aim === 'A' ? 1.25 : 1); }
    $('#real').hidden = $('#realnote').hidden = $('#resize').hidden = aim === 'S';
    $('#rcode').textContent = C.encode(s); drawSave(); startPlaying();
  }
  /** The picked crosshair at its real size: one game pixel is one pixel of the screen. With another display than 1920 x 1080 picked: as this screen would show it at that resolution. */
  function real(style, zoom) {
    const cv = $('#real'); $('#real').hidden = false; fit(cv); const g = cv.getContext('2d'), w = cv.width, h = cv.height, cx = Math.round(w / 2), cy = Math.round(h / 2);
    const k = screen_ === HD || matchMedia('(pointer: coarse)').matches ? 1 : screen.height * (devicePixelRatio || 1) / RES[screen_][2], wide_ = k * pulled(screen_); $('#realnote').textContent = screen_ === HD ? 'Real size in the game' : `Real size ${matchMedia('(pointer: coarse)').matches ? 'in the game' : 'on this screen'}${on_()}`;
    room(g, w, h, {...SCENES[0][1], y: 1, line: '#0000', plain: true}); enemy(g, cx, cy, zoom * k); if (k === 1 && wide_ === 1) return C.draw(g, style, cx, cy, 1);
    const R = C.reach(style) + 2, one = el('canvas', {width: 2 * R, height: 2 * R}); C.draw(one.getContext('2d'), style, R, R, 1); g.imageSmoothingQuality = 'high'; g.drawImage(one, cx - R * wide_, cy - R * k, 2 * R * wide_, 2 * R * k);
  }
  function drawRules() {
    const change = () => { keepRules(); drawReact(); drawRules(); roll(); };
    const press = (b, on) => { b.setAttribute('aria-pressed', !!on); return b; };
    const group = (name, cls, kids) => { const d = el('div', {className: cls}, ...kids); d.setAttribute('role', 'group'); d.setAttribute('aria-label', name); return d; };
    const seg = (name, items) => group(name, 'seg', items.map(([text, on, act]) => press(el('button', {type: 'button', textContent: text, onclick: act}), on)));
    const figures = rules.kinds.some(k => k === 'shape' || k === 'face') && ['Line thickness', 'Gap in the middle', 'Uneven lines'];       // these are about lines
    const row = (name, control) => el('div', {className: 'rule'}, el('div', {className: 'what', textContent: name}), figures && figures.includes(name) ? el('div', {}, control, el('p', {className: 'hint', textContent: 'Not for shapes and faces.'})) : control);
    // one of three: never, sometimes, always
    const often = (key, name, words) => row(name, seg(name, words.map((t, i) => [t, active()[key] === i, () => { if (react() && (key === 'move' || key === 'fire')) { rules = {...active()}; express = 'off'; store.set({express}); drawReact(); } rules[key] = i; if (key === 'fire' && i < 2 && rules.fade === 2) rules.fade = 1; change(); }])));
    // any number of these; at least one
    const several = (key, name, names) => row(name, group(name, 'chips', Object.entries(names).map(([k, t]) => press(el('button', {type: 'button', textContent: t, onclick() { const l = rules[key].includes(k) ? rules[key].filter(x => x !== k) : [...rules[key], k]; if (!l.length) return toast('Leave at least one on.'); rules[key] = l; change(); }}), rules[key].includes(k)))));
    const either = (key, name, a, b) => row(name, seg(name, [[a, !rules[key], () => { rules[key] = 0; change(); }], [b, rules[key], () => { rules[key] = 1; change(); }]]));
    const parts = {dot: 'Dot', inner: 'Inner lines', outer: 'Outer lines', outline: 'Black outline'};
    // a style that needs a part turns it on
    const styles = row('Style', group('Style', 'chips', Object.entries(Randomizer.KINDS).map(([k, t]) => press(el('button', {type: 'button', textContent: t, onclick() { const on = rules.kinds.includes(k), l = on ? rules.kinds.filter(x => x !== k) : Object.keys(Randomizer.KINDS).filter(x => x === k || rules.kinds.includes(x)); if (!l.length) return toast('Leave at least one style on.'); rules.kinds = l; if (!on) { for (const p of Randomizer.NEEDS[k]) rules[p] = rules[p] || 1; if ((k === 'cross' || k === 'box') && !rules.inner && !rules.outer) rules.inner = 1; if (k === 'glow') { if (!rules.seeInner && !rules.seeOuter) rules.seeOuter = 1; if (rules.outline === 2) rules.outline = 1; } } change(); }}), rules.kinds.includes(k)))));
    // how solid each part is, and how faint the faint ones are. Asking for a faint part turns that part on.
    const line = (text, control) => el('div', {}, el('span', {textContent: text}), control), solid = [['inner', 'Inner lines'], ['outer', 'Outer lines'], ['dot', 'Dot'], ['outline', 'Outline']].map(([part, name]) => { const key = Randomizer.SEE[part] || 'seeOutline'; return line(name, seg('Opacity: ' + name.toLowerCase(), ['Solid', 'Either', 'Faint'].map((t, i) => [t, rules[key] === i, () => { rules[key] = i; if (i === 2) rules[part] = rules[part] || 1; change(); }]))); });
    if (rules.seeInner || rules.seeOuter || rules.seeDot || rules.seeOutline) solid.push(line('How faint', group('How faint', 'chips', Object.entries({slight: 'A little', half: 'Medium', barely: 'Very'}).map(([k, t]) => press(el('button', {type: 'button', textContent: t, onclick() { const l = rules.faint.includes(k) ? rules.faint.filter(x => x !== k) : Object.keys(Randomizer.FAINT).filter(x => x === k || rules.faint.includes(x)); if (!l.length) return toast('Leave at least one on.'); rules.faint = l; change(); }}), rules.faint.includes(k))))));
    const opacity = row('Opacity', el('div', {className: 'see'}, ...solid));
    // lines of which only the black outline is left. "Always" turns on what it needs
    const hollow = row('Hollow lines', el('div', {}, seg('Hollow lines', ['Never', 'Sometimes', 'Always'].map((t, i) => [t, rules.hollow === i, () => { rules.hollow = i; if (i === 2) { rules.outline = rules.outline || 1; if (rules.seeOutline === 2) rules.seeOutline = 1; if (!rules.inner && !rules.outer) rules.outer = 1; if (!(rules.inner && rules.seeInner === 1) && !(rules.outer && rules.seeOuter === 1)) rules[rules.outer ? 'seeOuter' : 'seeInner'] = 1; } change(); }])), el('p', {className: 'hint', textContent: 'Only their black outline is left.'})));
    // the crosshair's own color around it. Asking for it turns on what it needs
    const rim = row('Color outline', el('div', {}, seg('Color outline', ['Never', 'Sometimes', 'Always'].map((t, i) => [t, rules.rim === i, () => {
      rules.rim = i; if (i) { rules.outer = rules.outer || 1; rules.seeOuter = rules.seeOuter || 1; if (rules.outline === 2) rules.outline = 1; if (!rules.kinds.some(k => ['cross', 'box', 'dot'].includes(k))) rules.kinds = Object.keys(Randomizer.KINDS).filter(k => k === 'cross' || rules.kinds.includes(k)); if (rules.kinds.some(k => k === 'cross' || k === 'box')) { rules.inner = rules.inner || 1; if (rules.seeInner === 2) rules.seeInner = 1; if (rules.hollow === 2) rules.hollow = 1; } else { rules.dot = rules.dot || 1; if (rules.seeDot === 2) rules.seeDot = 1; } } change();
    }])), el('p', {className: 'hint', textContent: "A fainter edge in the crosshair's own color. For crosses, boxes and dots."})));
    // the T shape: the top line goes away while shooting. "Always" turns on what it needs
    const tShape = row('T shape', el('div', {}, seg('T shape', ['Never', 'Sometimes', 'Always'].map((t, i) => [t, rules.fade === i, () => {
      rules.fade = i; if (i === 2) { if (express === 'off') rules.fire = 2; else if (express === 'move') { express = 'both'; store.set({express}); } if (!rules.inner && !rules.outer) rules.inner = 1; } change();
    }])), el('p', {className: 'hint', id: 'teenote', textContent: teeNote()})));
    const flip = (l, custom) => { if (!l.length && !custom) return toast('Leave at least one color on.'); rules.colors = l; rules.custom = custom; change(); };
    // Custom: a color somebody chose. It comes alone first, the others can be added again
    const mix = () => rules.custom === 2 && !rules.colors.length, own = [el('input', {type: 'color'}), null, el('input', {type: 'text', className: 'num'})], setOwn = (c, u) => { if (rules.custom === 2 && rules.hex === u.slice(0, 6)) return; rules.hex = u.slice(0, 6); rules.custom = 2; change(); };
    const first = () => { const s = rolled() && rolled().P; return !s ? 'FF4655' : s.c === 8 ? s.u.slice(0, 6) : C.coded(C.color(s).hex); };
    colorControl(own, () => ({c: 8, u: (rules.hex || 'FF4655') + 'FF'}), setOwn, () => { own[2].value = '#' + C.coded(own[0].value.slice(1)); })(); own[0].onchange = () => setOwn(8, C.coded(own[0].value.slice(1)));
    const colors = group('Colors', 'colors', [...C.COLORS.map(([name, hex], i) => { const b = press(el('button', {type: 'button', title: name, onclick() { flip(rules.colors.includes(i) ? rules.colors.filter(x => x !== i) : [...rules.colors, i].sort(), rules.custom); }}), rules.colors.includes(i)); b.style.background = '#' + hex; b.setAttribute('aria-label', name); return b; }),
      press(el('button', {type: 'button', className: 'custom', textContent: 'Random colors', title: 'Colors the game has no name for', onclick() { flip(rules.colors, rules.custom === 1 ? 0 : 1); }}), rules.custom === 1),
      press(el('button', {type: 'button', className: 'custom', id: 'owncolor', textContent: 'Custom', title: 'Your own color', onclick() { if (rules.custom === 2) return flip(rules.colors.length ? rules.colors : Randomizer.base.colors.slice(), 0); rules.hex = rules.hex || first(); flip([], 2); }}), rules.custom === 2),
      ...(rules.custom === 2 ? [el('div', {className: 'pickrow'}, own[0], own[2], el('span', {className: 'hint', textContent: mix() ? 'Every new crosshair gets this color.' : 'This color comes up between the others.'}))] : [])]);
    const keep = group('Keep from the picked crosshair', 'chips', Object.entries({color: 'Color', ...parts}).map(([k, t]) => press(el('button', {type: 'button', textContent: t, onclick() { rules.keep = rules.keep.includes(k) ? rules.keep.filter(x => x !== k) : [...rules.keep, k]; keepRules(); drawRules(); }}), rules.keep.includes(k))));
    const how = ['Never', 'Sometimes', 'Always'], spread = ['Stays still', 'Either', 'Spreads'];
    const box = $('#rules'), focus = box.contains(document.activeElement) ? [...box.querySelectorAll('button, summary, input')].indexOf(document.activeElement) : -1;
    // size: two handles on one track, and names for the usual ranges
    const R = Randomizer, ranges = {Small: [R.LEAST, 12], Medium: [14, 24], Big: [26, R.MOST], Any: [R.LEAST, R.MOST]}, setSize = v => { if (v + '' === rules.size + '') return; rules.size = v; if (last() && last().redo) { keepRules(); drawRules(); last().redo(v); } else change(); };
    const track = el('div', {className: 'range'}), out = el('output'), handles = [0, 1].map(i => {
      const h = el('input', {type: 'range', min: R.LEAST, max: R.MOST, step: 2}); h.setAttribute('aria-label', i ? 'Biggest size' : 'Smallest size');
      h.oninput = () => { const v = +h.value, was = rules.size; pull(i ? [Math.min(was[0], v), v] : [v, Math.max(was[1], v)]); }; h.onchange = () => setSize(handles.map(x => +x.value)); return h;
    });
    const pull = v => { handles.forEach((h, i) => { h.value = v[i]; h.setAttribute('aria-valuetext', v[i] + ' pixels'); track.style.setProperty(i ? '--b' : '--a', (v[i] - R.LEAST) / (R.MOST - R.LEAST) * 100 + '%'); }); out.textContent = v[0] === v[1] ? `${v[0]} px` : `${v[0]} to ${v[1]} px`; };
    track.append(...handles); pull(rules.size);
    track.onpointerdown = e => { if (e.target !== track) return; const b = track.getBoundingClientRect(), v = R.LEAST + 2 * Math.round(C.clamp((e.clientX - b.left - 8) / (b.width - 16), 0, 1) * (R.MOST - R.LEAST) / 2), [lo, hi] = rules.size; setSize(Math.abs(v - lo) < Math.abs(v - hi) || v < lo ? [v, hi] : [lo, v]); };
    const size = row('Size', el('div', {className: 'sizer'}, track, out, seg('Usual sizes', Object.entries(ranges).map(([k, v]) => [k, v + '' === rules.size + '', () => setSize(v)]))));
    // shuffles the settings themselves; the last ones you chose yourself can be put back
    const head = el('div', {className: 'ruleshead'}, el('div', {}, el('h2', {textContent: 'Settings'}), el('p', {className: 'hint', textContent: 'Choose what can come up. Every click makes new crosshairs.'})), el('button', {type: 'button', id: 'shuffle', textContent: 'Shuffle settings', onclick() { const now = JSON.stringify(rules); if (!yours || !shuffled || now !== shuffled) yours = eased && eased.now === now ? eased.was : JSON.stringify(active()); express = 'off'; eased = null; store.set({express}); for (let i = 0; i < 5; i++) { rules = {...Invent.settings(), hex: rules.hex}; if (JSON.stringify(rules) !== now) break; } shuffled = JSON.stringify(rules); change(); }}),
      ...(yours && JSON.stringify(rules) !== yours ? [el('button', {type: 'button', id: 'mine', textContent: 'Put yours back', onclick() { try { rules = Randomizer.clean(JSON.parse(yours)); } catch { rules = Randomizer.clean(null); } rules.keep = []; yours = shuffled = ''; eased = null; change(); }})] : []), el('button', {type: 'button', id: 'resetrules', textContent: 'Reset', onclick() { rules = Randomizer.clean(null); shuffled = ''; eased = null; change(); }}));
    // four short pages instead of one long list. A number says how many settings on a page are not as they were at the start
    const stack = (...rows) => el('div', {}, ...rows), fresh = Randomizer.clean(null), PARTS = [
      ['basics', 'Basics', ['kinds', 'size', 'colors', 'custom', 'move', 'fire', 'fade'], () => [stack(styles, row('Colors', colors)), stack(size, often('move', 'When you move', spread), often('fire', 'When you shoot', spread), tShape)]],
      ['parts', 'Parts', ['dot', 'inner', 'outer', 'outline', 'rim', 'hollow', 'thick', 'gap', 'uneven', 'odd'], () => [stack(often('dot', 'Dot', how), often('inner', 'Inner lines', how), often('outer', 'Outer lines', how), often('outline', 'Black outline', how), rim), stack(hollow, several('thick', 'Line thickness', {thin: 'Thin', normal: 'Normal', thick: 'Thick'}), several('gap', 'Gap in the middle', {closed: 'Closed', small: 'Small', wide: 'Wide'}), often('uneven', 'Uneven lines', how), either('odd', 'Off-center by a pixel', 'Never', 'Sometimes'))]],
      ['opacity', 'Opacity', ['seeInner', 'seeOuter', 'seeDot', 'seeOutline', 'faint'], () => [opacity]],
      ['extra', 'Extras', ['keep', 'ads', 'sniper'], () => [row('Keep from the one I picked', keep), stack(either('ads', 'Aim Down Sights', 'Same crosshair', 'Its own'), either('sniper', 'Sniper dot', "Game's default", 'Random'))]]];
    const tabs = el('div', {className: 'rtabs'}, ...PARTS.map(([id, name, keys]) => {
      const n = new Set(keys.filter(k => JSON.stringify(rules[k] || 0) !== JSON.stringify(fresh[k] || 0)).map(k => k === 'custom' ? 'colors' : k)).size, b = el('button', {type: 'button', onclick() { part = id; drawRules(); }}, name, n ? el('b', {textContent: n, title: `${n} changed`}) : null);
      b.dataset.part = id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', part === id); return b;
    })); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Settings');
    box.replaceChildren(head, tabs, ...PARTS.map(([id, , , rows]) => { const d = el('div', {className: 'cols', hidden: part !== id}, ...rows()); d.dataset.part = id; return d; }));
    if (focus >= 0) { const b = box.querySelectorAll('button, summary, input')[focus]; if (b) b.focus({preventScroll: true}); }
  }
  /** Another page is open: the Expressions row says what this one was made with */
  function turned() { const how = last().express; if (how && how !== express) { express = how; ease(); store.set({express}); keepRules(); drawReact(); drawRules(); } $('#rollnote').textContent = ''; drawPicks(); }
  $('#rollnext').onclick = () => { const r = nexts.pop(); if (!r) return; alone(); wishes++; rolls.push(r); turned(); };
  $('#roll').onclick = $('#rollmore').onclick = roll;
  $('#rollback').onclick = () => { if (rolls.length < 2) return; alone(); wishes++; nexts.push(rolls.pop()); turned(); };
  $('#rollsave').onclick = () => { const c = C.encode(rolled()), name = last().wish ? last().wish.name : last().name || 'Random'; liked(); history.replaceState(null, '', '#create'); tab = 'P'; show('create'); add(name, c); scrollTo(0, 0); };
  $('#rcopy').onclick = () => { liked(); copy($('#rcode').textContent, 'Code'); }; $('#bigopen2').onclick = () => { liked(); openBig(); }; $('#rlink').onclick = () => { liked(); copyLink($('#rcode').textContent); }; $('#morelike').onclick = moreLike; $('#likethis').onclick = likeShown; $$('.savepic').forEach(b => { b.onclick = () => savePicture(); });
  addEventListener('keydown', e => { if (view === 'random' && big.hidden && !$('#ask').open && (e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey && (e.target.type === 'range' || !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) { e.preventDefault(); dip($('#roll')); roll(); } });

  // ---- Crosshair ideas ----
  let lastOne = '';                                                 // the idea that stood big when the visitor left
  let ideasAt = 0;                                                  // how far the list was scrolled when an idea was taken to another page: the menu leads back there
  const STYLES = ['Classic', 'Small', 'Dot', 'Box', 'Star', 'T lines', 'Opacity', 'Color outline', 'Shape', 'Face', 'Pro'];      // the list itself is mixed, so that neighbors differ
  let kind = 'All', acts = 'All';                                   // what is picked above the list: the style, and what the crosshairs react to
  const ACTS = {All: '', Static: 'They always look the same.', Moving: 'They react when you move, based on the Vandal.', Shooting: 'They react when you shoot, based on the Vandal.', Both: 'They react when you move and when you shoot, based on the Vandal.'};
  /** The list. Its codes are written for 1920 x 1080, on another display they get the numbers for that one. */
  const ideas = () => LIBRARY.filter(x => !x[3]).map(([kind, name, text]) => { const was = C.decode(text).state, st = refitAll(was, 1080, C.display()), code = st.P === was.P ? text : C.encode(st), r = reacts(st.P); return {kind, name, code, st, shape: kind === 'Shape' || kind === 'Face', acts: r.move && r.fire ? 'Both' : r.move ? 'Moving' : r.fire ? 'Shooting' : 'Static'}; });
  let IDEAS = ideas(), cards = new Map(), onShelf = '';                // every card is built once and kept; onShelf: what stands in the list right now
  const doing = x => ({copy: () => copy(x.code, x.name), test: () => openBig(C.decode(x.code).state), edit() { const there = scrollY; history.replaceState(null, '', '#create'); tab = 'P'; show('create'); add(x.name, x.code); scrollTo(0, 0); ideasAt = there; },
    like: () => likeOf(x.st, x.name, `“${x.name}”`, x.kind), save: e => savePicture(x, e.currentTarget), link: () => copyLink(x.code)});
  /** Bigger than a phone, the list only shows pictures, and the one that is picked stands big on the left with its code and all its buttons */
  function drawOne(x) {
    if (x !== one_) {
      one_ = x; const [cv, ...tags] = picture(x.st.P, 'big', x.shape), does = doing(x); pics[pics.length - 1].home = 'library'; if (paused) pics[pics.length - 1].paint(STILL); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', x.name); $('#onepic').replaceChildren(cv, ...tags);
      $('#onename').textContent = x.name; $('#onewhat').textContent = `${x.kind}. ${{Static: 'Always looks the same.', Moving: 'Reacts when you move.', Shooting: 'Reacts when you shoot.', Both: 'Reacts when you move and shoot.'}[x.acts]}`; $('#onecode').textContent = x.code; $('#onecode').scrollLeft = 0;
      for (const [id, f] of Object.entries({onecopy: 'copy', onetest: 'test', onelike: 'like', oneedit: 'edit', onesave: 'save', onelink: 'link'})) $('#' + id).onclick = does[f]; drawSave();
    }
    for (const [y, {card}] of cards) card.lastChild.setAttribute('aria-pressed', y === x);
  }
  function cardOf(x) {
    if (cards.has(x)) return cards.get(x);
    const {name, code, st, shape} = x, does = doing(x), [cv, tag, px] = picture(st.P, shape ? 'thing' + code : 'cards', shape), pic = pics[pics.length - 1], button = (text, onclick, className = '') => el('button', {type: 'button', className, textContent: text, onclick}); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', name);
    const card = el('article', {className: 'card'}, el('div', {className: 'shot'}, cv, tag, px), el('h3', {textContent: name}), el('div', {className: 'do'}, button('Copy code', does.copy, 'first'), button('Test', does.test), button('Edit', does.edit),
      button('More like this', does.like, 'like'), button(x.acts === 'Static' ? 'Save PNG' : 'Save GIF', does.save, 'pic')), button('', () => { drawOne(x); startPlaying(); }, 'pick open')); card.lastChild.setAttribute('aria-label', name);
    pic.home = 'library'; const one = {card, pic}; cards.set(x, one); return one;
  }
  /** Check a code, before there is one: a few crosshairs to press. The first is a plain one, the others are the first ideas */
  function tries() {
    if ($('#tries').children.length) return; const code = '0;P;c;5;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0';
    $('#tries').append(...[{name: 'Cyan cross', code, st: C.decode(code).state}, ...IDEAS.slice(0, 7)].map(({name, code, st, shape}, i) => {
      const b = el('button', {type: 'button', className: 'pick', onclick() { $('#incode').value = code; readTest(); scrollTo(0, 0); $('#incode').focus({preventScroll: true}); }}, el('span', {className: 'shot'}, ...picture(st.P, shape ? 'thing' + code : 'tries', !!shape)), el('b', {textContent: name})); pics[pics.length - 1].home = 'test'; if (paused) pics[pics.length - 1].paint(STILL); if (!i) b.id = 'example'; return b;
    }));
  }
  /** Puts these ideas into the list. Nothing happens when they already stand there. */
  function shelve(list, key) {
    if (key !== onShelf) { onShelf = key; $('#cards').replaceChildren(...list.map(x => cardOf(x).card)); }
    const have = new Set(pics); for (const x of list) { const {pic} = cardOf(x); if (!have.has(pic)) { pics.push(pic); if (paused) pic.paint(STILL); } }
  }
  /** Builds the cards ahead while nothing else is going on, a few at a time, so that the page of ideas is ready when somebody opens it */
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, {timeout: 4000}) : f => setTimeout(() => f({timeRemaining: () => 6}), 60);
  function ahead(time) {
    let n = 0; for (const x of IDEAS) if (!cards.has(x)) { if (n++ && time.timeRemaining() < 3) return idle(ahead); cardOf(x); }
    if (view !== 'library' && !onShelf) shelve(IDEAS, shelfKey('All', 'All')); 
  }
  const shelfKey = (k, a) => [k, a, C.display()].join('|');
  function newIdeas() { IDEAS = ideas(); cards.clear(); onShelf = ''; $('#cards').replaceChildren(); $('#tries').replaceChildren(); idle(ahead); }
  function library() {
    const fits = (k, a) => IDEAS.filter(x => (k === 'All' || x.kind === k) && (a === 'All' || x.acts === a)), draw = (box, all, now, pick, none) => $(box).replaceChildren(...all.map(k => { const b = el('button', {type: 'button', textContent: k, disabled: !!none && none(k), onclick() { pick(k); library(); [...$(box).children].find(x => x.textContent === k).focus({preventScroll: true}); }}); b.setAttribute('aria-pressed', k === now); return b; }));
    if (!fits(kind, acts).length) kind = 'All'; const list = fits(kind, acts);
    draw('#acts', Object.keys(ACTS), acts, k => { acts = k; }); draw('#filter', ['All', ...STYLES.filter(k => IDEAS.some(x => x.kind === k))], kind, k => { kind = k; }, k => !fits(k, acts).length);
    $('#ideas').textContent = `${list.length} ${list.length === 1 ? 'idea' : 'ideas'}. ${ACTS[acts]}`.trim();
    shelve(list, shelfKey(kind, acts)); drawOne(list.find(x => one_ && x.name === one_.name) || list.find(x => x.name === lastOne) || list[0]); startPlaying();
  }

  // ---- Page ----
  let toastTimer;
  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), t.length > 60 ? 6000 : 3200); }
  async function copy(t, what) {
    let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch {
      const a = el('textarea', {value: t}); a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { /* shown below */ } a.remove();
    }
    toast(ok ? what === 'Link' ? 'Link copied. It opens this page with exactly this crosshair.' + (/^(localhost|127\.|\[::1\]|$)/.test(location.hostname) ? ' It works once this version is online.' : '') : `${what} copied. In VALORANT: Settings > Crosshair > Import Profile Code` : what === 'Link' ? 'Your browser blocked copying. Here is the link: ' + t : "Your browser blocked copying. Select the code and press Ctrl+C.");
  }
  function show(v) {
    view = v; document.body.dataset.view = v; $$('.view').forEach(x => x.hidden = x.id !== 'page-' + v); $('#stage').hidden = v !== 'create'; if (v === 'create' || v === 'test') $('#slot-' + v).append($('#stage'));
    $$('nav button').forEach(b => b.dataset.view === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (v === 'library') library(); else if (v === 'test') { bg = []; readTest(); } else if (v === 'random') { refreshers = []; aim = 'P'; if (!rolls.length) roll(); else drawPicks(); drawRules(); } else { bg = []; build(); } drawGuest();
  }
  function fromLink() {
    const h = location.hash.slice(1), c = C.linked(location.hash); if (c && visit(c)) return; guest = false;
    if (c) { $('#incode').value = c; show('test'); scrollTo(0, 0); }
    else if (c === '') { history.replaceState(null, '', '#random'); show('random'); toast('This link is cut off or has a typo, so these are random crosshairs. Copy the whole link again.'); }
    else show(['create', 'random', 'test', 'library'].includes(h) ? h : 'random');
  }

  $$('nav button').forEach(b => b.onclick = () => { guest = false; history.replaceState(null, '', '#' + b.dataset.view); const back = b.dataset.view === 'library' && view !== 'library'; show(b.dataset.view); scrollTo(0, back ? ideasAt : 0); if (view === 'library') { ideasAt = 0; sizePics(); } });      // sizePics: what can be seen now is drawn first
  $$('.tabs button').forEach((b, i, all) => {
    b.onclick = () => { tab = b.dataset.tab; build(); };
    b.onkeydown = e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (d) { const n = all[(i + d + all.length) % all.length]; n.click(); n.focus(); } };
  });
  $$('#sim button').forEach(b => b.onclick = () => { sim = b.dataset.sim; simFrom = performance.now(); update(); });
  $$('#aim button').forEach(b => b.onclick = () => { aim = b.dataset.aim; update(); compare(); });
  $$('[data-do]').forEach(b => b.onclick = () => { $('.menu').open = false; actions[b.dataset.do](); }); addEventListener('click', e => { if (!e.target.closest('.menu')) $('.menu').open = false; });
  $('#profiles').onchange = e => { save(); open(+e.target.value); };
  $('#copy').onclick = () => copy($('#code').textContent, 'Code');
  $('#link').onclick = () => copyLink($('#code').textContent);
  strip.onclick = e => {
    const r = strip.getBoundingClientRect(), k = PANES[C.clamp(Math.floor((e.clientX - r.left) / r.width * 3), 0, 2)][0];
    if (view === 'test') { aim = k; update(); compare(); } else { tab = k; build(); }
  };
  $('#scenes').onclick = () => { scene = (scene + 1) % SCENES.length; bg = []; update(); };
  $('#incode').oninput = readTest;
  $('#tocreator').onclick = () => { if (!tested) return; const c = C.encode(tested); history.replaceState(null, '', '#create'); tab = 'P'; show('create'); add('Imported', c); scrollTo(0, 0); };
  $('#shot').onchange = e => { loadShot(e.target.files[0]); e.target.value = ''; };
  for (const q of ['#res', '#size', '#mix']) $(q).oninput = compare;
  $$('.nudge button').forEach(b => b.onclick = () => { const [x, y] = b.dataset.n.split(',').map(Number); mid = [mid[0] + x / 2, mid[1] + y / 2]; compare(); });
  $('#full').onclick = e => { const r = e.target.getBoundingClientRect(); mid = [Math.round((e.clientX - r.left) / r.width * shot.width), Math.round((e.clientY - r.top) / r.height * shot.height)]; compare(); };
  addEventListener('paste', e => { if ((view !== 'test' && view !== 'random') || !big.hidden) return; const f = [...(e.clipboardData ? e.clipboardData.files : [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); if (view === 'random') wishPicture(f); else loadShot(f); } });
  const box = $('.check');
  addEventListener('dragover', e => { e.preventDefault(); if (view === 'test') box.classList.add('drop'); });
  addEventListener('dragleave', () => box.classList.remove('drop'));
  addEventListener('drop', e => { e.preventDefault(); box.classList.remove('drop'); const f = e.dataTransfer.files[0]; if (f && view === 'test') loadShot(f); else if (f && view === 'random' && big.hidden) wishPicture(f); });
  addEventListener('hashchange', fromLink);
  new ResizeObserver(() => { document.body.style.setProperty('--stage', $('#stage').offsetHeight + 'px'); bg = []; redraw(); }).observe($('#stage'));

  // ---- The feel of the buttons ----
  // A quick tap is over before anybody sees it. So a pressed button stays down for a moment, also when a key pressed it. The look of it is in style.css (.down).
  const PRESS = 110, BUTTONS = 'button:not(.pick, :disabled, [aria-disabled=true]), summary, .file';
  function dip(b, held) {
    b.classList.add('down'); const from = performance.now(), up = () => { ends.forEach(t => removeEventListener(t, up, true)); setTimeout(() => b.classList.remove('down'), Math.max(0, PRESS - (performance.now() - from))); }, ends = held ? ['pointerup', 'pointercancel', 'blur'] : [];
    if (held) ends.forEach(t => addEventListener(t, up, true)); else up();
  }
  const pressable = e => e.target.closest && e.target.closest(BUTTONS);
  addEventListener('pointerdown', e => { const b = !e.button && pressable(e); if (b) dip(b, true); }, {capture: true, passive: true});
  addEventListener('keydown', e => { const b = (e.key === 'Enter' || e.key === ' ') && !e.repeat && pressable(e); if (b) dip(b); }, true);
  addEventListener('touchstart', () => {}, {passive: true});                    // without this, iPhones never show a pressed button

  // ---- Leaving and coming back ----
  // A link can open in the same tab in some apps, and phones throw away pages in the background. So this tab remembers what was on screen, until it is closed:
  // the last crosshairs with the picked one, its size and effects, the texts in the fields and the open settings page. Settings and saved crosshairs are kept by `store` anyway.
  const VISIT = 'aimprint-visit';
  function leaving() {
    const words = r => r.text || (r.redo && !(r.wish && r.wish.photo) ? (r.wish && r.wish.text) || (r.wish || r).name : ''), sized = r => Object.entries(r.made || {}).map(([id, m]) => [id, m.l, m.l.indexOf(m.from), m.l.indexOf((r.list[parseInt(id, 10)] || {})[id.slice(-1)])]);
    const pack = r => ({list: r.list, kinds: r.kinds, own: r.own, pick: r.pick, link: r.link, shape: !!r.shape, react: r.react, express: r.express, fx: r.fx, name: (r.wish || r).name, note: r.note, text: words(r), made: sized(r)}), box = $('#rollnote');
    try { sessionStorage.setItem(VISIT, JSON.stringify({v: 1, high: C.display(), rolls: rolls.slice(-10).map(pack), nexts: nexts.slice(-10).map(pack), showed: [...showed].slice(-3000), said: box.querySelector('button') ? '' : box.textContent, calm: box.classList.contains('calm'), part, tab, kind, acts, one: one_ ? one_.name : lastOne, yours, shuffled, eased, wish: $('#wishtext').value, code: $('#incode').value})); } catch { /* no room or not allowed: the page works, it just starts with new crosshairs */ }
  }
  function backAgain() {
    try {
      const d = JSON.parse(sessionStorage.getItem(VISIT)); if (!d || d.v !== 1) return;
      const [old, next] = [d.rolls, d.nexts || []].map(l => l.filter(r => r.list[r.pick] && r.list.every(s => !C.decode(C.encode(s)).error))); for (const r of [...old, ...next]) {
        const {made, text} = r; r.made = {}; r.express = r.express || (r.react ? r.react.move ? r.react.fire ? 'both' : 'move' : 'fire' : 'off'); for (const [id, l, from, now] of made) if (l[from] && l[now]) { r.made[id] = {l, from: l[from]}; r.list[parseInt(id, 10)][id.slice(-1)] = l[now]; }
        if (d.high && d.high !== C.display()) { const at_ = s => refit(s, d.high, C.display()); r.list = r.list.map(s => refitAll(s, d.high, C.display())); for (const m of Object.values(r.made)) { m.l = m.l.map(at_); m.from = at_(m.from); } for (const mem of Object.values(r.fx || {})) { delete mem.tee; for (const k of ['move', 'fire']) if (mem[k]) mem[k].raw = {}; } }      // another tab picked another display in the meantime
        if (text) r.redo = () => { $('#wishtext').value = text; wishWord(); };
      }
      d.showed.forEach(x => showed.add(x)); $('#wishtext').value = d.wish; $('#incode').value = d.code; if (old.length) { $('#rollnote').textContent = d.said; $('#rollnote').classList.toggle('calm', d.calm); }
      yours = d.yours; if (!moved) { shuffled = d.shuffled; eased = d.eased || null; } if (['basics', 'parts', 'opacity', 'extra'].includes(d.part)) part = d.part; if (['P', 'A', 'S', 'G'].includes(d.tab)) tab = d.tab; if (IDEAS.some(x => x.kind === d.kind)) kind = d.kind; if (d.acts in ACTS) acts = d.acts; lastOne = d.one || ''; rolls = old; nexts = old.length ? next : [];
    } catch { rolls = []; nexts = []; }
  }
  addEventListener('pagehide', leaving); document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); });
  backAgain(); fromLink(); idle(ahead); if (document.fonts) document.fonts.load('600 13px "Barlow Condensed"').then(redraw, () => {});           // the names on the preview are drawn, so once more when their font is there
  /*~*/
  const tidy = (() => {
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
  { const go = () => { tidy(); setInterval(tidy, 4700); }; document.readyState === 'complete' ? go() : addEventListener('load', go); }
  /*~~*/
})();
