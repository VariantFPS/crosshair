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

  const shown = () => view === 'test' ? tested || C.defaults() : mine;
  const which = () => view === 'test' ? aim : tab === 'G' ? 'P' : tab;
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
    if (still.matches) return sim === 'move' ? [1, 0] : [0, .8];
    if (sim === 'move') return [C.clamp(1.6 * Math.sin(t / 700), 0, 1), 0];
    const p = t % 2600; return [0, p < 1500 ? p / 1500 : Math.max(0, 1 - (p - 1500) / 500)];
  }
  const target = (g, k, cx, cy, px, m, w, h, r) => {
    const s = shown();
    if (k === 'S') {
      g.fillStyle = '#050506'; g.beginPath(); g.rect(0, 0, w, h); g.arc(cx, cy, r, 0, Math.PI * 2, true); g.fill();
      g.fillRect(cx - r, cy - px / 2, r * .82, px); g.fillRect(cx + r * .18, cy - px / 2, r * .82, px); g.fillRect(cx - px / 2, cy + r * .18, px, r * .82);
      C.drawSniper(g, C.sniper(s), cx, cy, px);
    } else C.draw(g, k === 'A' ? C.adsStyle(s) : s.P, cx, cy, px, m[0], m[1]);
  };
  function frame(t) {
    if (view === 'library') return;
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

  // ---- Real size, full screen ----
  // One game pixel is one screen pixel when the game runs at the screen's own resolution. A lower one is stretched to fill the screen,
  // which stretches the crosshair but not the enemies. Enemy size: 70.5 degrees of vertical view, a person of about 1.8 m.
  const RES = [['Same as my screen'], ['2560 × 1440', 2560, 1440], ['1920 × 1080', 1920, 1080], ['1440 × 1080 stretched', 1440, 1080], ['1280 × 1024 stretched', 1280, 1024], ['1280 × 960 stretched', 1280, 960], ['1024 × 768 stretched', 1024, 768]];
  const FAR = [10, 20, 30, 50], big = $('#big'); let far = 20, res = C.clamp((saved && saved.res) | 0, 0, RES.length - 1), back = null;
  function drawBig() {
    if (big.hidden) return;
    const cv = $('#bigview'); fit(cv);
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, d = devicePixelRatio || 1, whole = !!document.fullscreenElement;
    const SW = whole ? W : screen.width * d, SH = whole ? H : screen.height * d, [, gw, gh] = RES[res], sx = gw ? SW / gw : 1, sy = gh ? SH / gh : 1;
    const k = which(), s = shown(), cx = Math.round(W / 2), cy = Math.round(H / 2), m = .7071 * SH / far * (k === 'S' ? 2.5 : 1), c = SCENES[scene][1];
    room(g, W, H, {...c, y: .52, plain: true, line: '#0000'});
    g.fillStyle = c.body; g.beginPath(); g.arc(cx, cy, .12 * m, 0, 7); g.fill();
    for (const [x, y, w, h] of [[-.23, .15, .46, .65], [-.2, .8, .17, .85], [.03, .8, .17, .85]]) g.fillRect(cx + x * m, cy + y * m, w * m, h * m);
    const R = 220, o = document.createElement('canvas'); o.width = o.height = 2 * R; const og = o.getContext('2d');
    if (k === 'S') C.drawSniper(og, C.sniper(s), R, R, 1); else C.draw(og, k === 'A' ? C.adsStyle(s) : s.P, R, R, 1);
    g.imageSmoothingEnabled = sx !== 1 || sy !== 1; g.drawImage(o, cx - R * sx, cy - R * sy, 2 * R * sx, 2 * R * sy);
    $$('#far button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.far === far)); $$('#bigscenes button').forEach((b, i) => b.setAttribute('aria-pressed', i === scene));
    $('#bignote').textContent = `The crosshair is the size you see in the game, if this is the screen you play on. The enemy's size is close, not exact${k === 'S' ? ' (Operator, 2.5× zoom)' : ''}.`;
  }
  async function openBig() {
    back = document.activeElement; big.hidden = false; $$('body > header, body > main, body > footer').forEach(x => x.inert = true); $('#bigclose').focus(); drawBig();
    try { await big.requestFullscreen(); } catch { /* not allowed here: it fills the window instead */ }
    drawBig();
  }
  function closeBig() {
    if (big.hidden) return; big.hidden = true; $$('body > header, body > main, body > footer').forEach(x => x.inert = false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (back) back.focus(); bg = []; update();
  }
  $('#far').append(...FAR.map(f => { const b = el('button', {type: 'button', textContent: f + ' m', onclick() { far = f; drawBig(); }}); b.dataset.far = f; return b; }));
  $('#bigscenes').append(...SCENES.map(([name], i) => el('button', {type: 'button', textContent: name, onclick() { scene = i; drawBig(); }})));
  $('#gameres').append(...RES.map(([name], i) => el('option', {value: i, textContent: name}))); $('#gameres').value = res;
  $('#gameres').onchange = e => { res = +e.target.value; store.set({res}); drawBig(); };
  $('#bigopen').onclick = openBig; $('#bigclose').onclick = closeBig;
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) drawBig(); else closeBig(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeBig(); }); addEventListener('resize', drawBig);

  let raf = 0;
  const loop = t => { frame(t); raf = sim !== 'stand' && !still.matches && view !== 'library' ? requestAnimationFrame(loop) : 0; };
  const redraw = () => { if (!raf) loop(performance.now()); };

  function update() {
    if (view === 'create') save();
    const s = shown(), k = which();
    $('#code').textContent = C.encode(s);
    $$('#sim button').forEach(b => b.setAttribute('aria-pressed', b.dataset.sim === sim));
    $$('#scenes button').forEach((b, i) => b.setAttribute('aria-pressed', i === scene));
    $$('#aim button').forEach(b => b.setAttribute('aria-pressed', b.dataset.aim === aim));
    $('#aim').hidden = view !== 'test';
    if (k === 'S') { const q = C.sniper(s), w = q.d ? C.round3(q.s * C.LOOK.sniperRadius * 2) : 0; $('#dims').replaceChildren('Dot: ', el('b', {textContent: `${w} pixels`}), ' wide'); }
    else { const [w, h] = C.size(k === 'A' ? C.adsStyle(s) : s.P), z = C.size(C.defaults().P); $('#dims').replaceChildren('Size: ', el('b', {textContent: w ? `${w} × ${h} pixels` : 'nothing to see'}), el('span', {textContent: ` (the game's default is ${z[0]} × ${z[1]})`})); }
    $('#stagehint').textContent = sim !== 'stand' ? 'Shows which lines move. How far they move is close, not exact.'
      : k === 'A' && !C.ownAds(s) ? 'Aim Down Sights uses the Primary crosshair.' : 'Real size on the left, zoomed in on the right.';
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

  // ---- Library ----
  let kind = 'All';
  function library() {
    const kinds = ['All', ...new Set(LIBRARY.map(x => x[0]))];
    $('#filter').replaceChildren(...kinds.map(k => { const b = el('button', {type: 'button', textContent: k, onclick() { kind = k; library(); }}); b.setAttribute('aria-pressed', k === kind); return b; }));
    $('#cards').replaceChildren(...LIBRARY.filter(x => kind === 'All' || x[0] === kind).map(([, name, code]) => {
      const cv = el('canvas', {width: 288, height: 192}), g = cv.getContext('2d'), s = C.decode(code).state.P, px = [6, 5, 4, 3, 2].find(v => v * C.reach(s) < 86) || 1;
      room(g, 288, 192, {...SCENES[0][1], line: '#0000', plain: true}); C.draw(g, s, 144, 96, px); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', name);
      return el('article', {className: 'card'}, cv, el('h3', {textContent: name}), el('div', {}, el('button', {type: 'button', textContent: 'Copy code', onclick: () => copy(code, name)}), el('button', {type: 'button', textContent: 'Open', onclick() { history.replaceState(null, '', '#create'); tab = 'P'; show('create'); add(name, code); scrollTo(0, 0); }})));
    }));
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
    view = v; document.body.dataset.view = v; $$('.view').forEach(x => x.hidden = x.id !== 'page-' + v); $('#stage').hidden = v === 'library';
    $$('nav button').forEach(b => b.dataset.view === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (v === 'library') library(); else if (v === 'test') { bg = []; readTest(); } else { bg = []; build(); }
  }
  function fromLink() {
    const h = location.hash.slice(1);
    if (h.startsWith('c=')) { let c = h.slice(2); try { c = decodeURIComponent(c); } catch { /* use it as it is */ } $('#incode').value = c; show('test'); scrollTo(0, 0); }
    else show(['create', 'test', 'library'].includes(h) ? h : 'create');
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
  $('#scenes').append(...SCENES.map(([name], i) => el('button', {type: 'button', textContent: name, onclick() { scene = i; bg = []; update(); }})));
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
  new ResizeObserver(() => { bg = []; redraw(); }).observe($('#stage'));
  fromLink();
})();
