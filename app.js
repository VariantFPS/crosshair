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
  let view = 'create', tab = 'P', aim = 'P', sim = 'stand', scene = 0, refreshers = [];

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
  function motion(t) {
    if (sim === 'stand') return [0, 0];
    if (sim === 'move') return [C.clamp(1.6 * Math.sin(t / 700), 0, 1), 0];
    const p = t % 2600; return [0, p < 1500 ? p / 1500 : Math.max(0, 1 - (p - 1500) / 500)];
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
    if ($('#stage').hidden) return;
    const resized = fit(strip); fit(zoom); if (resized || !bg.length) backgrounds();
    const m = motion(t || 0), g = strip.getContext('2d');
    bg.forEach((b, i) => {
      g.save(); g.translate(cut[i], 0); g.beginPath(); g.rect(0, 0, b.width, b.height); g.clip(); g.drawImage(b, 0, 0);
      const d = devicePixelRatio || 1, on = PANES[i][0] === which(), name = PANES[i][b.width / d < 150 ? 2 : 1].toUpperCase();
      target(g, PANES[i][0], Math.round(b.width / 2), Math.round(b.height / 2), 1, m, b.width, b.height, Math.min(b.width, b.height) * .46);
      g.font = `600 ${13 * d}px "Barlow Condensed", sans-serif`; const tw = Math.ceil(g.measureText(name).width), tx = Math.round((b.width - tw) / 2);
      g.fillStyle = on ? '#d6182a' : '#0c0d10d9'; g.fillRect(tx - 7 * d, 6 * d, tw + 14 * d, 20 * d); g.fillStyle = '#fff'; g.fillText(name, tx, 20.5 * d);
      if (on) { g.strokeStyle = '#fff'; g.lineWidth = 2 * d; g.strokeRect(d, d, b.width - 2 * d, b.height - 2 * d); }
      g.restore();
    });
    const z = zoom.getContext('2d'), W = zoom.width, H = zoom.height, s = shown(), k = which(), half = Math.min(W, H) / 2;
    const reach = k === 'S' ? C.sniper(s).s * C.LOOK.sniperRadius + 4 : C.reach(k === 'A' ? C.adsStyle(s) : s.P) + 2;
    const d = devicePixelRatio || 1, px = Math.max(1, Math.floor([10, 8, 6, 5, 4, 3, 2, 1].map(v => v * d).find(v => v * reach <= half) || 1));
    const cx = Math.round(W / 2), cy = Math.round(H / 2), b = bg[PANES.findIndex(p => p[0] === k)], sw = W / px, sh = H / px;
    z.imageSmoothingEnabled = false; z.fillStyle = '#000'; z.fillRect(0, 0, W, H);
    z.drawImage(b, Math.round(b.width / 2) - cx / px, Math.round(b.height / 2) - cy / px, sw, sh, 0, 0, W, H);
    if (k === 'S') C.drawSniper(z, C.sniper(s), cx, cy, px); else C.draw(z, k === 'A' ? C.adsStyle(s) : s.P, cx, cy, px, m[0], m[1]);
    if (px >= 5) { z.fillStyle = 'rgba(0,0,0,.13)'; for (let x = cx % px; x < W; x += px) z.fillRect(x, 0, 1, H); for (let y = cy % px; y < H; y += px) z.fillRect(0, y, W, 1); }
    z.font = `700 ${12 * d}px Barlow, sans-serif`; z.fillStyle = '#000b'; z.fillRect(0, H - 20 * d, 42 * d, 20 * d); z.fillStyle = '#fff'; z.fillText(`${px}×`, 8 * d, H - 6 * d);
  }

  // ---- Test crosshair: look at it at its real size, move and shoot ----
  // One game pixel is one screen pixel when the game runs at the screen's own resolution. A lower one is stretched to fill the screen,
  // which stretches the crosshair but not the enemies. Enemy size: 70.5 degrees of vertical view, a person of about 1.8 m.
  const RES = [['Same as my screen'], ['2560 × 1440', 2560, 1440], ['1920 × 1080', 1920, 1080], ['1440 × 1080 stretched', 1440, 1080], ['1280 × 1024 stretched', 1280, 1024], ['1280 × 960 stretched', 1280, 960], ['1024 × 768 stretched', 1024, 768]];
  const FAR = [10, 20, 30, 50], big = $('#big'), view3 = $('#bigview'), layer = document.createElement('canvas'), GROUND = 1.65, RUN = 5.4;
  let far = 20, res = C.clamp((saved && saved.res) | 0, 0, RES.length - 1), back = null, gun = 'P', me = null, tryRaf = 0; const keys = new Set(); layer.width = layer.height = 600;
  const start = () => ({t: 0, last: 0, x: 0, v: 0, cam: [0, 0], mouse: null, off: [0, 0], m: 0, f: 0, n: 0, next: 0, shotAt: -1e9, to: [0, 0], down: false, ads: false, move: false, fire: false, holes: [], men: [0, -.55, .6].map(at => ({at, x: null, hit: null}))});
  const aiming = () => gun === 'P' && me.ads ? 'A' : gun, firing = () => me.down || me.fire;
  function measure() {
    const W = view3.width, H = view3.height, d = devicePixelRatio || 1, whole = !!document.fullscreenElement, SW = whole ? W : screen.width * d, SH = whole ? H : screen.height * d, [, gw, gh] = RES[res];
    return {W, H, d, sx: gw ? SW / gw : 1, sy: gh ? SH / gh : 1, K: .7071 * SH, z: {P: 1, A: 1.25, S: 2.5}[aiming()], wall: far + 9, half: Math.min(9, W * .4 * far / (.7071 * SH))};
  }
  function shoot(q) {
    const near = .0012 + me.m * .035 + me.f * .009, rnd = () => (Math.random() + Math.random() - 1) * near * q.K, at = [rnd(), rnd() - me.f * me.f * .022 * q.K];
    me.n++; me.shotAt = me.t; me.next = me.t + (gun === 'S' ? 1200 : 103); me.to = at;
    const p = [me.cam[0] + at[0] / q.z, me.cam[1] + at[1] / q.z];
    for (const b of me.men) {
      const x = p[0] * far / q.K - (b.x - me.x), y = p[1] * far / q.K;
      if (b.hit == null && (Math.hypot(x, y) < .13 || (Math.abs(x) < .24 && y > .14 && y < GROUND))) { b.hit = me.t; me.f = Math.min(1, me.f + 1 / 7); return; }
    }
    const y = p[1] * q.wall / q.K; if (y < GROUND) { me.holes.push([me.x + p[0] * q.wall / q.K, y]); if (me.holes.length > 40) me.holes.shift(); }
    me.f = Math.min(1, me.f + 1 / 7);
  }
  function step(ms, q) {
    const s = ms / 1000; me.t += ms;
    const dir = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0) || (me.move ? (Math.floor(me.t / 900) % 2 ? 1 : -1) : 0);
    me.v += C.clamp(dir * RUN - me.v, -40 * s, 40 * s); me.x += me.v * s; me.m = Math.min(1, Math.abs(me.v) / RUN);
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
    const foot = Y(GROUND, wall), top = c.sky ? Y(-4, wall) : -1;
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
    const since = me.t - me.shotAt; if (since < 100) bullet(g, k === 'S' ? [cx, H * 1.02] : [W * .72, H * 1.02], [cx + me.to[0], cy + me.to[1]], since / 100, H / 560, me.n);
    if (k === 'S') scope(g, cx, cy, 2 * d, W, H, Math.min(W, H) * .44);
    const o = layer.getContext('2d'), R = 300; o.clearRect(0, 0, 2 * R, 2 * R);
    if (k === 'S') C.drawSniper(o, C.sniper(s), R, R, 1); else C.draw(o, k === 'A' ? C.adsStyle(s) : s.P, R, R, 1, me.m, me.f);
    g.imageSmoothingEnabled = q.sx !== 1 || q.sy !== 1; g.drawImage(layer, cx - R * q.sx, cy - R * q.sy, 2 * R * q.sx, 2 * R * q.sy);
  }
  function tell() {
    const k = aiming(), moves = Math.abs(me.v) > .4, fires = me.t - me.shotAt < 300, does = k === 'S' ? {} : reacts(k === 'A' ? C.adsStyle(shown()) : shown().P);
    const now = moves && fires ? 'Moving and shooting' : moves ? 'Moving' : fires ? 'Shooting' : 'Standing', spreads = (moves && does.move) || (fires && does.fire);
    const text = now === 'Standing' ? now : `${now}: ${spreads ? 'the lines spread' : 'this crosshair stays still'}`, e = $('#bigstate');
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
    $('#bignote').replaceChildren(el('b', {textContent: matchMedia('(pointer: coarse)').matches ? 'Drag to aim. Press Move or Shoot. ' : 'Mouse: aim. A and D: move. Click: shoot. Right click: aim down sights. '}), "The crosshair has its real size if this is the screen you play on. Enemy size and spread are close, not exact.");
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
  $('#gameres').append(...RES.map(([name], i) => el('option', {value: i, textContent: name}))); $('#gameres').value = res;
  $('#gameres').onchange = e => { res = +e.target.value; store.set({res}); view3.focus(); };
  $('#bigopen').onclick = () => openBig(); $('#bigclose').onclick = closeBig;
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) closeBig(); });
  const KEY = {KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right'};
  addEventListener('keydown', e => { if (e.key === 'Escape') closeBig(); if (big.hidden || e.target.tagName === 'SELECT' || !KEY[e.code] || e.ctrlKey || e.metaKey || e.altKey) return; keys.add(KEY[e.code]); e.preventDefault(); });
  addEventListener('keyup', e => { if (KEY[e.code]) keys.delete(KEY[e.code]); });

  let raf = 0;
  const loop = t => { frame(t); raf = sim !== 'stand' && !$('#stage').hidden ? requestAnimationFrame(loop) : 0; };
  const redraw = () => { if (!raf) loop(performance.now()); };

  function update() {
    if (view === 'create') save();
    const s = shown(), k = which();
    $('#code').textContent = C.encode(s);
    $$('#sim button').forEach(b => b.setAttribute('aria-pressed', b.dataset.sim === sim));
    $('#scenes').textContent = 'Background: ' + SCENES[scene][0];
    $$('#aim button').forEach(b => b.setAttribute('aria-pressed', b.dataset.aim === aim));
    $('#aim').hidden = view !== 'test';
    if (k === 'S') { const q = C.sniper(s), w = q.d ? C.round3(q.s * C.LOOK.sniperRadius * 2) : 0; $('#dims').textContent = `Dot: ${w} pixels wide`; }
    else { const [w, h] = C.size(k === 'A' ? C.adsStyle(s) : s.P), z = C.size(C.defaults().P); $('#dims').textContent = w ? `${w} × ${h} pixels` : 'Nothing to see'; $('#dims').title = `The game's default is ${z[0]} × ${z[1]}`; }
    $('#stagehint').textContent = sim !== 'stand' ? 'Shows which lines move. How far they move is close, not exact.'
      : k === 'A' && !C.ownAds(s) ? 'Aim Down Sights uses the Primary crosshair.' : '';
    refreshers.forEach(f => f()); redraw();
  }

  // ---- The menu, in the game's order ----
  function option(name, control, isOn, help) {
    const row = el('div', {className: 'opt'}, el('div', {}, name, help ? el('small', {textContent: help}) : null), control);
    if (isOn) refreshers.push(() => { const on = !!isOn(); row.classList.toggle('off', !on); row.querySelectorAll('button,input').forEach(x => x.disabled = !on); });
    return row;
  }
  function onOff(sec, key, isOn, help, after) {
    const name = C.FIELDS[sec][key][4], box = el('div', {className: 'onoff'}); box.setAttribute('role', 'group'); box.setAttribute('aria-label', name);
    for (const v of [1, 0]) {
      const b = el('button', {type: 'button', textContent: v ? 'On' : 'Off', onclick() { mine[sec][key] = v; if (after) after(); update(); }});
      refreshers.push(() => b.setAttribute('aria-pressed', mine[sec][key] === v)); box.append(b);
    }
    return option(name, box, isOn, help);
  }
  function slider(sec, key, isOn, extra) {
    const [kind, , min, max, name] = C.FIELDS[sec][key], step = kind === 'i' || key[1] === 'o' ? 1 : 0.01;
    const range = el('input', {type: 'range', min, max, step}), num = el('input', {type: 'number', min, max, step: kind === 'i' ? 1 : 'any'});
    range.setAttribute('aria-label', name); num.setAttribute('aria-label', name + ', exact');
    const set = v => { if (!Number.isFinite(v)) return; mine[sec][key] = C.clamp(kind === 'i' ? Math.round(v) : C.round3(v), min, max); update(); };
    range.oninput = () => set(+range.value); num.onchange = () => { set(num.value === '' ? NaN : +num.value); num.value = C.text(mine[sec][key]); };
    num.oninput = () => { if (num.value !== '' && num.checkValidity()) set(+num.value); };
    refreshers.push(() => { const v = mine[sec][key]; range.value = v; if (document.activeElement !== num) num.value = C.text(v); });
    return option(name, el('div', {className: 'slide'}, range, num, extra), isOn);
  }
  function colorPick(sec, key) {
    const isSniper = sec === 'S', hexKey = isSniper ? 't' : 'u', box = el('div', {className: 'colors'}); box.setAttribute('role', 'group'); box.setAttribute('aria-label', C.FIELDS[sec][key][4]);
    C.COLORS.forEach(([name, hex], i) => {
      const b = el('button', {type: 'button', title: name, onclick() { mine[sec].c = i; update(); }}); b.style.background = '#' + hex; b.setAttribute('aria-label', name);
      refreshers.push(() => b.setAttribute('aria-pressed', mine[sec].c === i)); box.append(b);
    });
    const custom = el('button', {type: 'button', className: 'custom', textContent: 'Custom', onclick() { mine[sec].c = 8; update(); }});
    const pick = el('input', {type: 'color'}), hex = el('input', {type: 'text', maxLength: 9, spellcheck: false});
    pick.setAttribute('aria-label', 'Pick a custom color'); hex.setAttribute('aria-label', 'Custom color code, like FF4655');
    pick.oninput = () => { mine[sec][hexKey] = pick.value.slice(1).toUpperCase() + mine[sec][hexKey].slice(6); mine[sec].c = 8; update(); };
    hex.oninput = () => { const h = C.hex8(hex.value); if (h) { mine[sec][hexKey] = h; mine[sec].c = 8; update(); } };
    hex.onblur = () => update();
    refreshers.push(() => {
      const on = mine[sec].c === 8, h = mine[sec][hexKey]; custom.setAttribute('aria-pressed', on); pick.hidden = hex.hidden = !on;
      pick.value = '#' + h.slice(0, 6).toLowerCase(); if (document.activeElement !== hex) hex.value = '#' + (h.endsWith('FF') ? h.slice(0, 6) : h);
    });
    box.append(custom, pick, hex);
    return option(C.FIELDS[sec][key][4], box);
  }
  function lineOptions(sec, n) {
    const st = () => mine[sec], on = () => st()[n + 'b'];
    const link = el('button', {type: 'button', title: 'Set the vertical lines on their own', onclick() { const s = st(); s[n + 'g'] = s[n + 'g'] ? 0 : 1; if (s[n + 'g']) s[n + 'v'] = s[n + 'l']; update(); }});
    refreshers.push(() => { link.textContent = st()[n + 'g'] ? 'Link' : 'Unlink'; link.setAttribute('aria-pressed', !!st()[n + 'g']); });
    const tall = slider(sec, n + 'v', on); refreshers.push(() => tall.hidden = !st()[n + 'g']);
    return [el('h3', {textContent: n === '0' ? 'Inner Lines' : 'Outer Lines'}), onOff(sec, n + 'b'), slider(sec, n + 'a', on), slider(sec, n + 'l', on, link), tall, slider(sec, n + 't', on), slider(sec, n + 'o', on),
      onOff(sec, n + 'm', on), slider(sec, n + 's', () => on() && st()[n + 'm']), onOff(sec, n + 'f', on), slider(sec, n + 'e', () => on() && st()[n + 'f'])];
  }
  const styleOptions = sec => [el('h3', {textContent: 'Crosshair'}), colorPick(sec, 'c'), onOff(sec, 'h'), slider(sec, 'o', () => mine[sec].h), slider(sec, 't', () => mine[sec].h),
    onOff(sec, 'd'), slider(sec, 'a', () => mine[sec].d), slider(sec, 'z', () => mine[sec].d), onOff(sec, 'm'), ...(sec === 'P' ? [onOff('G', 'c')] : []), ...lineOptions(sec, '0'), ...lineOptions(sec, '1')];
  const locked = () => el('div', {className: 'note'}, 'The game only uses these settings with advanced options on.', el('button', {type: 'button', className: 'main', textContent: 'Turn on advanced options', onclick() { mine.G.s = 1; build(); }}));

  function build() {
    refreshers = []; const p = $('#panel');
    $$('.tabs button').forEach(b => { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) p.setAttribute('aria-label', b.textContent); });
    if (tab === 'G') p.replaceChildren(el('h3', {textContent: 'General'}), onOff('P', 'f', null, 'The top line fades while you spray.'), onOff('P', 's', null, "See other players' crosshairs when you watch them."), onOff('G', 's', null, 'Unlocks Aim Down Sights and Sniper Scope.'));
    if (tab === 'P') p.replaceChildren(...styleOptions('P'));
    if (tab === 'A') p.replaceChildren(...(mine.G.s ? [el('h3', {textContent: 'Aim Down Sights'}), onOff('G', 'p', null, null, build), ...(mine.G.p ? [] : styleOptions('A'))] : [locked()]));
    if (tab === 'S') { const on = () => mine.S.d; p.replaceChildren(...(mine.G.s ? [el('h3', {textContent: 'Sniper Scope'}), colorPick('S', 'c'), onOff('S', 'd'), slider('S', 'o', on), slider('S', 's', on)] : [locked()])); }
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
    if (key === 'c' && sec !== 'G') { const c = C.color(s[sec], sec === 'S'); return el('span', {}, Object.assign(el('span', {className: 'dot'}), {style: 'background:#' + c.hex}), v === 8 ? '#' + c.hex : C.COLORS[v][0]); }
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
    const raw = $('#incode').value, r = C.decode(raw), out = $('#verdict'); out.replaceChildren(); $('#table').replaceChildren();
    tested = r.state || null; notes = r.notes || []; $('#tocreator').disabled = !tested;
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
    const url = URL.createObjectURL(file), img = new Image();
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
  const reacts = s => { const on = (flag, much) => ['0', '1'].some(n => s[n + 'b'] && s[n + 't'] && s[n + 'a'] && (s[n + 'l'] || (s[n + 'g'] && s[n + 'v'])) && s[n + flag] && s[n + much] > 0); return {move: on('m', 's'), fire: on('f', 'e')}; };
  const wide = (s, m, f) => C.paint(s, m, f).reduce((r, o) => Math.max(r, -o.x, -o.y, o.x + o.w, o.y + o.h), 1);
  /** What a picture shows at time t: how far the lines are out, and how the view shifts. */
  function play(r, t) {
    const parts = [['rest', 700], ...(r.move ? [['move', 1700], ['rest', 500]] : []), ...(r.fire ? [['fire', 1900], ['rest', 300]] : [])], long = parts.reduce((a, p) => a + p[1], 0);
    t %= long; let i = 0; while (t >= parts[i][1]) t -= parts[i++][1];
    if (parts[i][0] === 'move') { const p = t / 1700; return {now: 'move', m: C.clamp(1.8 * Math.sin(Math.PI * p), 0, 1), f: 0, x: Math.round(14 * Math.sin(2 * Math.PI * p)), y: 0}; }
    if (parts[i][0] === 'fire') { const shots = Math.min(7, Math.floor(t / 190) + 1), up = shots / 7, over = t > 1330 ? 1 - (t - 1330) / 570 : 1, since = t - (shots - 1) * 190; return {now: 'fire', m: 0, f: up * over, x: 0, y: t < 1330 ? Math.round(5 * Math.exp(-since / 60)) : 0, since: t < 1330 ? since : 999, shot: shots}; }
    return {now: '', m: 0, f: 0, x: 0, y: 0};
  }
  let pics = [], movingRaf = 0, paused = !!(saved && saved.paused);            // they play until someone presses Pause
  /** A picture is drawn in exactly the pixels it takes up on the screen (sizePics), so that both sides stay equally wide. */
  function picture(s) {
    const cv = el('canvas'), r = reacts(s), most = Math.max(C.reach(s), r.move ? wide(s, 1, 0) : 0, r.fire ? wide(s, 0, 1) : 0), back = document.createElement('canvas'); let w = 0, h = 0, px = 1, u = 1;
    const size = () => {
      const b = cv.getBoundingClientRect(), d = devicePixelRatio || 1, nw = Math.round(b.width * d), nh = Math.round(b.height * d); if (!nw || !nh || (nw === w && nh === h)) return;
      w = cv.width = nw; h = cv.height = nh; u = h / 168; px = Math.max(1, Math.min(Math.round(5 * u), Math.floor((h / 2 - 4 * u) / most))); back.width = w + 40; back.height = h + 20;
      room(back.getContext('2d'), w + 40, h + 20, {...SCENES[view === 'library' ? 0 : scene][1], line: r.move ? '#0002' : '#0000', plain: true}); paint({x: 0, y: 0, m: 0, f: 0, now: ''});
    };
    const tag = el('i', {className: 'tag'}), names = {'': r.move || r.fire ? 'Standing' : 'Static', move: 'Moving', fire: 'Shooting'};
    const paint = p => {
      const g = cv.getContext('2d'); g.drawImage(back, p.x - 20, p.y - 10);
      if (p.now === 'fire' && p.since < 130) {                       // a bullet line from the gun to the middle, and a flash at the gun
        bullet(g, [w * .86, h * 1.02], [w / 2 + (p.shot * 37 % 13 - 6) * u, h / 2 - p.f * 16 * u], p.since / 130, u, p.shot);
      }
      if (p.now === 'move') {                                        // arrows that point where the player walks
        const dir = p.x - (cv.last || 0); if (dir) cv.dir = dir > 0 ? -1 : 1; cv.last = p.x; const d = cv.dir || 1; g.strokeStyle = '#fff'; g.lineWidth = 4 * u; g.lineCap = 'butt';
        for (let i = 0; i < 3; i++) { const x = 26 * u + d * (i - 1) * 11 * u, y = h - 18 * u; g.globalAlpha = .4 + .3 * i; g.beginPath(); g.moveTo(x - d * 5 * u, y - 9 * u); g.lineTo(x + d * 4 * u, y); g.lineTo(x - d * 5 * u, y + 9 * u); g.stroke(); } g.globalAlpha = 1;
      }
      C.draw(g, s, Math.round(w / 2), Math.round(h / 2), px, p.m, p.f);
      if (tag.textContent !== names[p.now]) { tag.textContent = names[p.now]; tag.className = 'tag ' + p.now; }
    };
    tag.textContent = names['']; pics.push({cv, r, paint, size, plays: r.move || r.fire, from: performance.now()});
    return [cv, tag];
  }
  const sizePics = () => { pics = pics.filter(x => x.cv.isConnected); pics.forEach(x => x.size()); };
  addEventListener('resize', sizePics);
  function playAll(t) {
    const moving = pics.filter(x => x.plays && x.cv.isConnected);
    if (!moving.length || paused || !big.hidden || (view !== 'random' && view !== 'library')) { movingRaf = 0; return; }
    for (const x of moving) { const b = x.cv.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight) x.paint(play(x.r, Math.max(0, t - x.from))); }
    movingRaf = requestAnimationFrame(playAll);
  }
  const startPlaying = () => { document.documentElement.dataset.paused = paused ? '1' : ''; sizePics(); $$('.pause').forEach(b => { b.textContent = paused ? 'Play pictures' : 'Pause pictures'; }); if (!movingRaf) movingRaf = requestAnimationFrame(playAll); };
  $$('.pause').forEach(b => b.onclick = () => { paused = !paused; store.set({paused}); if (paused) pics.forEach(x => x.paint({x: 0, y: 0, m: 0, f: 0, now: ''})); startPlaying(); });

  // ---- Randomizer ----
  let rules = Randomizer.clean(saved && saved.rules), more = false;
  function roll() {
    const before = rolled(), list = [], seen = new Set(); let exact = true;
    for (let i = 0; i < 60 && list.length < 12; i++) {
      const r = Randomizer.roll(rules, before); if (!r) break;
      const code = C.encode(r.state); if (seen.has(code) && i < 40) continue;
      seen.add(code); list.push(r.state); exact = exact && r.exact;
    }
    const dotOnly = !rules.inner && !rules.outer, spreads = rules.move === 2 || rules.fire === 2;
    $('#rollnote').textContent = !list.length ? 'Turn on a dot or lines first.'
      : !exact ? 'Nothing fits all your rules at once, so these are the closest sizes.'
      : dotOnly && spreads ? 'Only lines can spread. Turn on inner or outer lines.' : '';
    if (!list.length) return;
    rolls.push({list, pick: 0}); if (rolls.length > 50) rolls.shift();
    drawPicks(true);
  }
  function drawPicks(fresh) {
    const r = rolls[rolls.length - 1];
    $('#picks').replaceChildren(...r.list.map((s, i) => {
      const [w, h] = C.size(s.P), does = reacts(s.P);
      const b = el('button', {type: 'button', className: 'pick' + (fresh && !still.matches ? ' fresh' : ''), onclick() { r.pick = i; drawChosen(); }}, ...picture(s.P));
      b.setAttribute('aria-label', `Crosshair ${i + 1}, ${s.P.c === 8 ? '#' + C.color(s.P).hex : C.COLORS[s.P.c][0].toLowerCase()}, ${w} by ${h} pixels${does.move ? ', spreads when you move' : ''}${does.fire ? ', spreads when you shoot' : ''}`); b.style.animationDelay = i * 25 + 'ms'; return b;
    }));
    drawChosen();
  }
  /** The big picture of the crosshair that is picked, with its code. */
  function drawChosen() {
    const r = rolls[rolls.length - 1], s = r.list[r.pick], tabs = [['P', 'Primary'], ...(C.ownAds(s) ? [['A', 'Aim Down Sights']] : []), ...(s.G.s ? [['S', 'Sniper']] : [])];
    if (!tabs.some(t => t[0] === aim)) aim = 'P';
    $$('#picks button').forEach((b, i) => b.setAttribute('aria-pressed', i === r.pick)); $('#rollback').disabled = rolls.length < 2;
    $('#bigaim').hidden = tabs.length < 2;
    $('#bigaim').replaceChildren(...tabs.map(([k, name]) => { const b = el('button', {type: 'button', textContent: name, onclick() { aim = k; drawChosen(); }}); b.setAttribute('aria-pressed', aim === k); return b; }));
    if (aim === 'S') {
      const cv = el('canvas'), g = cv.getContext('2d'); $('#bigpic').replaceChildren(cv); fit(cv); const w = cv.width, h = cv.height;
      room(g, w, h, {...SCENES[scene][1], line: '#0000', plain: true}); target(g, 'S', Math.round(w / 2), Math.round(h / 2), Math.max(1, Math.round(3 * h / 400)), [0, 0], w, h, h * .465); $('#bigsize').textContent = `Dot: ${C.round3(s.S.s * C.LOOK.sniperRadius * 2)} pixels wide`;
    } else { const style = aim === 'A' ? C.adsStyle(s) : s.P, [w, h] = C.size(style); $('#bigpic').replaceChildren(...picture(style)); $('#bigsize').textContent = `${w} × ${h} pixels`; }
    $('#rcode').textContent = C.encode(s); startPlaying();
  }
  function drawRules() {
    const change = () => { store.set({rules}); drawRules(); roll(); };
    const press = (b, on) => { b.setAttribute('aria-pressed', !!on); return b; };
    const group = (name, cls, kids) => { const d = el('div', {className: cls}, ...kids); d.setAttribute('role', 'group'); d.setAttribute('aria-label', name); return d; };
    const seg = (name, items) => group(name, 'seg', items.map(([text, on, act]) => press(el('button', {type: 'button', textContent: text, onclick: act}), on)));
    const row = (name, control) => el('div', {className: 'rule'}, el('div', {className: 'what', textContent: name}), control);
    // one of three: never, sometimes, always
    const often = (key, name, words) => row(name, seg(name, words.map((t, i) => [t, rules[key] === i, () => { rules[key] = i; change(); }])));
    // any number of these; at least one
    const several = (key, name, names) => row(name, group(name, 'chips', Object.entries(names).map(([k, t]) => press(el('button', {type: 'button', textContent: t, onclick() { const l = rules[key].includes(k) ? rules[key].filter(x => x !== k) : [...rules[key], k]; if (!l.length) return toast('Leave at least one on.'); rules[key] = l; change(); }}), rules[key].includes(k)))));
    const either = (key, name, a, b) => row(name, seg(name, [[a, !rules[key], () => { rules[key] = 0; change(); }], [b, rules[key], () => { rules[key] = 1; change(); }]]));
    const parts = {dot: 'Dot', inner: 'Inner lines', outer: 'Outer lines', outline: 'Black outline'};
    const usePart = group('Parts', 'chips', Object.entries(parts).map(([k, t]) => press(el('button', {type: 'button', textContent: t, onclick() { rules[k] = rules[k] ? 0 : 1; change(); }}), rules[k])));
    const flip = (l, custom) => { if (!l.length && !custom) return toast('Leave at least one color on.'); rules.colors = l; rules.custom = custom; change(); };
    const colors = group('Colors', 'colors', [...C.COLORS.map(([name, hex], i) => { const b = press(el('button', {type: 'button', title: name, onclick() { flip(rules.colors.includes(i) ? rules.colors.filter(x => x !== i) : [...rules.colors, i].sort(), rules.custom); }}), rules.colors.includes(i)); b.style.background = '#' + hex; b.setAttribute('aria-label', name); return b; }),
      press(el('button', {type: 'button', className: 'custom', textContent: 'Any other', onclick() { flip(rules.colors, rules.custom ? 0 : 1); }}), rules.custom)]);
    const keep = group('Keep from the picked crosshair', 'chips', Object.entries({color: 'Color', ...parts}).map(([k, t]) => press(el('button', {type: 'button', textContent: t, onclick() { rules.keep = rules.keep.includes(k) ? rules.keep.filter(x => x !== k) : [...rules.keep, k]; store.set({rules}); drawRules(); }}), rules.keep.includes(k))));
    const how = ['Never', 'Sometimes', 'Always'], spread = ['Stays still', 'Either', 'Spreads'];
    const box = $('#rules'), focus = box.contains(document.activeElement) ? [...box.querySelectorAll('button, summary')].indexOf(document.activeElement) : -1;
    const extra = el('details', {open: more, ontoggle() { more = extra.open; }}, el('summary', {textContent: 'More options'}),
      el('div', {className: 'cols'}, row('Keep from the one I picked', keep), several('thick', 'Thickness', {thin: 'Thin', normal: 'Normal', thick: 'Thick'}), several('gap', 'Gap in the middle', {closed: 'Closed', small: 'Small', wide: 'Wide'}),
        often('dot', 'Dot', how), often('inner', 'Inner lines', how), often('outer', 'Outer lines', how), often('outline', 'Black outline', how), often('uneven', 'Uneven lines', how),
        either('odd', 'Off-center by a pixel', 'Never', 'Sometimes'), either('see', 'See-through', 'Never', 'Sometimes'), either('ads', 'Aim Down Sights', 'Same crosshair', 'Its own'), either('sniper', 'Sniper dot', "Game's default", 'Random')),
      el('button', {type: 'button', textContent: 'Reset my rules', onclick() { rules = Randomizer.clean(null); change(); }}));
    box.replaceChildren(el('h2', {textContent: 'Your rules'}), el('div', {className: 'cols'}, row('Parts', usePart), several('size', 'Size', {small: 'Small', medium: 'Medium', big: 'Big'}), often('move', 'When you move', spread), often('fire', 'When you shoot', spread), row('Colors', colors)), extra);
    if (focus >= 0) { const b = box.querySelectorAll('button, summary')[focus]; if (b) b.focus({preventScroll: true}); }
  }
  $('#roll').onclick = roll;
  $('#rollback').onclick = () => { if (rolls.length < 2) return; rolls.pop(); $('#rollnote').textContent = ''; drawPicks(); };
  $('#rollsave').onclick = () => { const c = C.encode(rolled()); history.replaceState(null, '', '#create'); tab = 'P'; show('create'); add('Random', c); scrollTo(0, 0); };
  $('#rcopy').onclick = () => copy($('#rcode').textContent, 'Code'); $('#bigopen2').onclick = () => openBig();
  addEventListener('keydown', e => { if (view === 'random' && big.hidden && !$('#ask').open && (e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); roll(); } });

  // ---- Library ----
  let kind = 'All';
  function library() {
    const kinds = ['All', ...new Set(LIBRARY.map(x => x[0]))];
    $('#filter').replaceChildren(...kinds.map(k => { const b = el('button', {type: 'button', textContent: k, onclick() { kind = k; library(); }}); b.setAttribute('aria-pressed', k === kind); return b; }));
    $('#cards').replaceChildren(...LIBRARY.filter(x => kind === 'All' || x[0] === kind).map(([, name, code]) => {
      const [cv, tag] = picture(C.decode(code).state.P); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', name);
      return el('article', {className: 'card'}, el('div', {className: 'shot'}, cv, tag), el('h3', {textContent: name}), el('div', {}, el('button', {type: 'button', textContent: 'Copy', onclick: () => copy(code, name)}), el('button', {type: 'button', textContent: 'Test', onclick: () => openBig(C.decode(code).state)}), el('button', {type: 'button', textContent: 'Open', onclick() { history.replaceState(null, '', '#create'); tab = 'P'; show('create'); add(name, code); scrollTo(0, 0); }})));
    })); startPlaying();
  }

  // ---- Page ----
  let toastTimer;
  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 3200); }
  async function copy(t, what) {
    let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch {
      const a = el('textarea', {value: t}); a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { /* shown below */ } a.remove();
    }
    toast(ok ? `${what} copied` : "Your browser blocked copying. Select the code and press Ctrl+C.");
  }
  function show(v) {
    view = v; document.body.dataset.view = v; $$('.view').forEach(x => x.hidden = x.id !== 'page-' + v); $('#stage').hidden = v === 'library' || v === 'random';
    $$('nav button').forEach(b => b.dataset.view === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (v === 'library') library(); else if (v === 'test') { bg = []; readTest(); } else if (v === 'random') { refreshers = []; aim = 'P'; if (!rolls.length) roll(); else drawPicks(); drawRules(); } else { bg = []; build(); }
  }
  function fromLink() {
    const h = location.hash.slice(1);
    if (h.startsWith('c=')) { let c = h.slice(2); try { c = decodeURIComponent(c); } catch { /* use it as it is */ } $('#incode').value = c; show('test'); scrollTo(0, 0); }
    else show(['create', 'random', 'test', 'library'].includes(h) ? h : 'create');
  }

  $$('nav button').forEach(b => b.onclick = () => { history.replaceState(null, '', '#' + b.dataset.view); show(b.dataset.view); scrollTo(0, 0); });
  $$('.tabs button').forEach((b, i, all) => {
    b.onclick = () => { tab = b.dataset.tab; build(); };
    b.onkeydown = e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (d) { const n = all[(i + d + all.length) % all.length]; n.click(); n.focus(); } };
  });
  $$('#sim button').forEach(b => b.onclick = () => { sim = b.dataset.sim; update(); });
  $$('#aim button').forEach(b => b.onclick = () => { aim = b.dataset.aim; update(); compare(); });
  $$('[data-do]').forEach(b => b.onclick = actions[b.dataset.do]);
  $('#profiles').onchange = e => { save(); open(+e.target.value); };
  $('#copy').onclick = () => copy($('#code').textContent, 'Code');
  $('#link').onclick = () => copy(location.href.split('#')[0] + '#c=' + encodeURIComponent($('#code').textContent), 'Link');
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
  addEventListener('paste', e => { if (view !== 'test') return; const f = [...(e.clipboardData ? e.clipboardData.files : [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); loadShot(f); } });
  const box = $('.check');
  addEventListener('dragover', e => { e.preventDefault(); if (view === 'test') box.classList.add('drop'); });
  addEventListener('dragleave', () => box.classList.remove('drop'));
  addEventListener('drop', e => { e.preventDefault(); box.classList.remove('drop'); if (view === 'test' && e.dataTransfer.files[0]) loadShot(e.dataTransfer.files[0]); });
  addEventListener('hashchange', fromLink);
  new ResizeObserver(() => { document.body.style.setProperty('--stage', $('#stage').offsetHeight + 'px'); bg = []; redraw(); }).observe($('#stage'));
  fromLink();
})();
