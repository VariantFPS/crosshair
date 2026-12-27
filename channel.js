/* Made by Variant. Valorant Crosshair Editor By Variant. https://www.youtube.com/@VariantFPS */
// The two buttons below the name: my YouTube channel, and my Discord server in the same style and Discord's color. It is the SUBSCRIBE button of my end screen: cut dark glass whose faces move slowly, a thin light edge,
// and a light that runs through it. There the light follows the music, here it comes by every LOOP pictures, and when somebody points at the button.
// The links themselves stand in index.html, so they work without this file too. On Discord the light comes when it has left YouTube, as if it ran through both.
// Where there is no room for the word (style.css), the Discord button only shows the mark. It opens a new tab on purpose: nobody loses their crosshair or settings.
window.Channel = a => {
  if (a.dataset.drawn) return; a.dataset.drawn = 1;
  const discord = a.classList.contains('discord'), L = discord
    ? {text: 'DISCORD', wide: 300, small: 100, late: 85, glass: ['#171c52', '#0b0e30', '#070920'], low: [58, 68, 190], main: [88, 101, 242], high: [128, 140, 255], heat: [176, 186, 255], edge: [184, 190, 246], drop: 'rgba(2,3,14,.6)', dark: 'rgba(4,6,30,.95)', sign: '#dfe2fb'}
    : {text: '@VARIANTFPS', wide: 420, small: 0, late: 0, glass: ['#3a0713', '#1d030a', '#120206'], low: [140, 8, 26], main: [232, 22, 44], high: [250, 78, 74], heat: [255, 138, 126], edge: [236, 176, 172], drop: 'rgba(10,0,4,.6)', dark: 'rgba(30,0,6,.95)', sign: '#f1dcd9'};
  const TEXT = L.text, HIGH = 38, H = 66, SIDE = 26, ROOM = 22, GAP = 70, MARK = 58, K = HIGH / H, LEAN = Math.tan(14 * Math.PI / 180), FONT = 'italic 800 47px "Barlow Title", "Barlow Condensed", sans-serif';      // drawn in the size of the end screen, shown at HIGH pixels
  let W = L.wide, tight = false;
  const SECOND = L.main, WHITE = [255, 255, 255], LOOP = 252, SPEED = 5.2, HITS = [[0, 1], [40, .5]];        // in pictures, 60 a second: every 4.2 s a strong light and a soft one behind it
  const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * Math.min(1, Math.max(0, t))), css = (c, o) => `rgba(${c.map(Math.round)},${Math.max(0, Math.min(1, o)).toFixed(3)})`;
  const chance = (p, q) => { const x = Math.sin(p * 127.1 + q * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };      // always the same number for the same corner
  const CLYDE = discord && new Path2D('M107.7 8.07A105.15 105.15 0 0 0 81.47 0a72.06 72.06 0 0 0-3.36 6.83A97.68 97.68 0 0 0 49 6.83 72.37 72.37 0 0 0 45.64 0 105.89 105.89 0 0 0 19.39 8.09C2.79 32.65-1.71 56.6.54 80.21A105.73 105.73 0 0 0 32.71 96.36 77.7 77.7 0 0 0 39.6 85.25a68.42 68.42 0 0 1-10.85-5.18c.91-.66 1.8-1.34 2.66-2a75.57 75.57 0 0 0 64.32 0c.87.71 1.76 1.39 2.66 2a68.68 68.68 0 0 1-10.87 5.19 77 77 0 0 0 6.89 11.1A105.25 105.25 0 0 0 126.6 80.22C129.24 52.84 122.09 29.11 107.7 8.07ZM42.45 65.69C36.18 65.69 31 60 31 53s5-12.74 11.43-12.74S54 46 53.89 53 48.84 65.69 42.45 65.69Zm42.24 0C78.41 65.69 73.25 60 73.25 53s5-12.74 11.44-12.74S96.23 46 96.12 53 91.08 65.69 84.69 65.69Z');
  const flash = q => q < 0 ? 0 : 1.6 * (1 - Math.exp(-q / 3)) * Math.exp(-q / 17);
  const cv = document.createElement('canvas'), g = cv.getContext('2d', {willReadFrequently: true}); if (!g) return;      // that keeps it on the processor: so small a picture takes it under a millisecond, and the graphics card would stutter at its first pictures
  cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = `position:absolute;left:50%;top:50%;translate:-50% -50%;pointer-events:none;height:${(H + 2 * ROOM) * K}px`; a.append(cv); a.classList.add('drawn');

  const fit = () => { tight = L.small > 0 && a.clientWidth > 0 && a.clientWidth < 100; W = tight ? L.small : L.wide; cv.style.width = (W + 2 * SIDE) * K + 'px'; }; fit();
  let t = -L.late, slide = 0, extra = -999, over = 0, near = false, drawn = 0, held = false, d = 0;       // t: the time in pictures, extra: when somebody pointed at it, over: how much it is lit for that
  const loud = at => { if (at < 0) return 0; let v = flash(at - extra) * .8; for (const [from, much] of HITS) v += much * flash(at % LOOP - from); return Math.min(1.1, v); };
  const at = (x, late = 0) => loud(t - (x + W / 2) / SPEED - late), wide = (x, late = 0) => .12 * at(x, late - 5) + .2 * at(x, late - 2.5) + .26 * at(x, late) + .2 * at(x, late + 4) + .14 * at(x, late + 9) + .08 * at(x, late + 15);
  const across = f => { const p = g.createLinearGradient(-W / 2, 0, W / 2, 0); for (let i = 0; i <= 16; i++) p.addColorStop(i / 16, f((i / 16 - .5) * W)); return p; };
  const shade = (color, blur, y) => { g.shadowColor = color; g.shadowBlur = blur * K * d; g.shadowOffsetY = y * K * d; }, box = () => { g.beginPath(); g.rect(-W / 2, -H / 2, W, H); };

  const draw = () => {
    fit(); d = Math.min(window.devicePixelRatio || 1, 3); const w = Math.round((W + 2 * SIDE) * K * d), h = Math.round((H + 2 * ROOM) * K * d), z = K * d; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(z, 0, -LEAN * z, z, w / 2, h / 2); g.save();
    const front = t < 80 ? 7.5 * t - W / 2 : W; if (front < W) { g.beginPath(); g.rect(-W, -H, W + front, 2 * H); g.clip(); }                    // the light draws the button when the page opens
    // the glass with its shadow, and a little color on the wall while the light is inside
    shade(css(SECOND, .55 * wide(0)), 15, 0); g.fillStyle = L.glass[1]; box(); g.fill(); shade(L.drop, 11, 7);
    const glass = g.createLinearGradient(0, -H / 2, 0, H / 2); L.glass.forEach((c, i) => glass.addColorStop(i / 2, c)); g.fillStyle = glass; g.fill(); shade('transparent', 0, 0);
    // its faces
    g.save(); box(); g.clip(); const faces = [], first = Math.floor((-W / 2 - slide) / GAP) - 2;
    const corner = (i, low) => [(i + .5 * low) * GAP + 26 * (chance(i, low) - .5) + 9 * Math.sin(t * .045 + 6.283 * chance(i, low + 5)) + slide, (low - .5) * H];
    for (let i = first; i < first + Math.ceil(W / GAP) + 4; i++) [[corner(i, 0), corner(i, 1), corner(i + 1, 0)], [corner(i + 1, 0), corner(i, 1), corner(i + 1, 1)]].forEach((p, n) => faces.push({p, late: 9 * (chance(i, n + 10) - .5), gain: .62 + .55 * chance(i, n + 20), tone: chance(i, n + 30)}));
    for (const f of faces) {
      g.fillStyle = across(x => { const v = f.gain * 1.45 * wide(x, f.late), c = v < .6 ? mix(L.low, SECOND, v / .6) : mix(SECOND, L.high, (v - .6) / .5); return css(c, .08 + .42 * f.tone + .03 * Math.sin(t * .04 + 6 * f.tone) + 1.1 * v + .12 * over); });
      g.beginPath(); f.p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.fill();
    }
    g.fillStyle = across(x => css(L.heat, .7 * Math.max(0, (at(x) - .5) / .5) ** 1.3)); g.fillRect(-W / 2, -H / 2, W, H);
    const line = across(x => { const v = Math.min(1, 1.5 * wide(x) + .7 * over); return css(mix(L.edge, WHITE, v), .6 + .4 * v); }); g.strokeStyle = line; g.lineWidth = 1;
    for (const f of faces) { g.globalAlpha = .38 + .5 * Math.min(1, 1.5 * wide((f.p[0][0] + f.p[1][0]) / 2)); g.beginPath(); g.moveTo(...f.p[0]); g.lineTo(...f.p[1]); g.stroke(); }
    g.globalAlpha = 1; g.restore(); g.lineWidth = 2.5 + .8 * over; g.strokeStyle = line; box(); g.stroke();
    // the mark and the name: they light up while the light passes
    g.setTransform(z, 0, 0, z, w / 2, h / 2); g.font = FONT; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const spaced = 'letterSpacing' in g; if (spaced) g.letterSpacing = '3.6px';
    const x0 = tight ? MARK - 21.8 : (MARK - g.measureText(TEXT).width + (spaced ? 3.6 : 0)) / 2, x = x0 - MARK, y = -15.5, r = 8;
    const sign = paint => { g.fillStyle = paint; if (!tight) g.fillText(TEXT, x0, 16.5); if (discord) { const m = new Path2D(), k = 43.5 / 127.14; m.addPath(CLYDE, {a: k, b: 0, c: 0, d: k, e: x, f: -48.18 * k}); g.fill(m, 'evenodd'); return; } g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + 43, y, x + 43, y + 31, r); g.arcTo(x + 43, y + 31, x, y + 31, r); g.arcTo(x, y + 31, x, y, r); g.arcTo(x, y, x + 43, y, r); g.closePath(); g.moveTo(x + 16.5, y + 8); g.lineTo(x + 16.5, y + 23); g.lineTo(x + 30, y + 15.5); g.closePath(); g.fill('evenodd'); };
    shade(L.dark, 3, 1); sign(L.sign); shade('transparent', 0, 0); sign(across(v => css(WHITE, Math.min(1, 1.7 * wide(v) + over)))); g.restore();
  };

  // "Pause pictures" and the practice view stop it, like the wall. Out of sight it rests.
  const quiet = () => t > 80 && (document.documentElement.dataset.paused === '1' || !document.getElementById('big').hidden);
  const step = now => {
    if (!a.isConnected) return; requestAnimationFrame(step); if (now - drawn < 12) return; const b = a.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) { drawn = now; return; }
    const goal = near ? 1 : 0, still = quiet(), same = d === Math.min(window.devicePixelRatio || 1, 3); if (still && held && over === goal && same) { drawn = now; return; }
    const f = Math.min(6, (now - drawn) * .06); drawn = now; over += Math.max(-.12, Math.min(.12, goal - over)); if (Math.abs(goal - over) < .01) over = goal;
    if (!still) { t += f; slide += f * (.3 + 1.1 * loud(t)); } draw(); held = still;
  };
  const point = on => { if (on && !near && t > 80 && t - extra > 60) extra = t; near = on; };
  a.addEventListener('pointerenter', () => point(true)); a.addEventListener('pointerleave', () => point(false)); a.addEventListener('focus', () => point(a.matches(':focus-visible'))); a.addEventListener('blur', () => point(false));
  (document.fonts ? document.fonts.load(FONT, TEXT) : Promise.resolve()).catch(() => {}).then(() => requestAnimationFrame(now => { drawn = now; requestAnimationFrame(step); }));
};
document.querySelectorAll('.channel, .discord').forEach(window.Channel);
