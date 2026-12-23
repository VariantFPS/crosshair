// The background: the crystal wall of the server's cards, with the same beam of light crossing it now and then.
// The wall is a picture, the shine is drawn live from the wall's facets (facets.js), so both stay sharp on any screen.
(() => {
  const D = window.WALL, cv = document.getElementById('wall'), g = cv.getContext('2d', {alpha: false}), pic = new Image();
  const CROSS = 1700, FIRST = 900, REST = 7000, WHITE = [255, 255, 255], RAINBOW = .6;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = (c, a) => `rgba(${c.map(Math.round)},${Math.min(1, a).toFixed(3)})`;
  const spectrum = p => {                                            // the part of the rainbow the glass shows
    const back = 1 - Math.abs(2 * ((p % 1 + 1) % 1) - 1), h = (D.hues[0] + D.hues[1] * back) % 1 * 6;
    return [5, 3, 1].map(n => { const k = (n + h) % 6; return 255 * (1 - .74 * Math.max(0, Math.min(k, 4 - k, 1))); });
  };
  const facets = D.facets.map(f => {
    const path = new Path2D(); path.moveTo(f[0], f[1]); path.lineTo(f[2], f[3]); path.lineTo(f[4], f[5]); path.closePath();
    return {path, a: [f[6], f[7]], b: [f[8], f[9]], across: f[10], tilt: f[11], tone: f[12], calm: 1 - .5 * Math.max(0, Math.min(1, (f[1] + f[3] + f[5]) / 3 / D.h))};
  });
  const fade = (from, to, c1, a1, c2, a2, reach = 1) => { const p = g.createLinearGradient(...from, ...to); p.addColorStop(0, css(c1, a1)); p.addColorStop(reach, css(c2, a2)); return p; };
  const erf = x => { const t = 1 / (1 + .47047 * Math.abs(x)), y = 1 - (.3480242 * t - .0958798 * t * t + .7478556 * t ** 3) * Math.exp(-x * x); return x < 0 ? -y : y; };
  const BEAMS = [[120, 34, D.second, .34], [44, 14, D.accent, .46], [9, 3, mix(D.accent, WHITE, .45), .6]].map(([wide, blur, color, alpha]) => {
    const half = wide / 2 + 3 * blur, stops = [];
    for (let i = 0; i <= 24; i++) { const x = (i / 12 - 1) * half, q = blur * Math.SQRT2; stops.push([i / 24, css(color, alpha * .5 * (erf((x + wide / 2) / q) - erf((x - wide / 2) / q)))]); }
    return {half, stops};
  });
  let s = 1, left = 0, ready = false, raf = 0, begun = 0, timer = 0;

  const rest = () => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
    if (!ready) { g.fillStyle = '#0c0d10'; g.fillRect(0, 0, cv.width, cv.height); return; }
    g.imageSmoothingQuality = 'high'; g.drawImage(pic, left, 0, D.w * s, D.h * s);
  };
  const shine = t => {
    const centre = -290 + (D.w + 580) * t;
    g.setTransform(s, 0, 0, s, left, 0); g.globalCompositeOperation = 'screen'; g.lineJoin = 'round';
    for (const f of facets) {
      const behind = (f.across - centre + 75 * f.tilt) / 92, hit = Math.exp(-behind * behind);
      if (hit < .02) continue;
      const power = hit * (.38 + .62 * f.tone) * f.calm, near = mix(mix(D.second, D.accent, hit), WHITE, .22 * hit * f.tone ** 2);
      g.fillStyle = fade(f.a, f.b, near, power, D.second, power * .42); g.fill(f.path);
      const tint = spectrum(.25 + .22 * behind);                     // the rainbow shows at the beam's edges
      g.fillStyle = fade(f.b, f.a, tint, power * RAINBOW * Math.min(1, Math.abs(behind) * 1.3) * 1.3, tint, 0, .8); g.fill(f.path);
      const edge = .5 * hit * f.tone * f.calm, hue = .25 + .22 * behind;
      g.lineWidth = .7;
      for (const [shift, position] of [[-.6, hue], [.6, hue + .45]]) { g.translate(shift, 0); g.strokeStyle = css(spectrum(position), edge * RAINBOW * 2); g.stroke(f.path); g.translate(-shift, 0); }
      g.lineWidth = .5; g.strokeStyle = css(mix(D.accent, WHITE, .25), edge); g.stroke(f.path);
    }
    g.transform(1, 0, -D.lean / D.h, 1, D.lean, 0);                  // the beam itself leans like everything on the cards
    for (const {half, stops} of BEAMS) {
      const p = g.createLinearGradient(centre - half, 0, centre + half, 0); stops.forEach(x => p.addColorStop(...x));
      g.fillStyle = p; g.globalAlpha = .75; g.fillRect(centre - half, 0, 2 * half, D.h); g.globalAlpha = 1;
    }
  };
  const quiet = () => document.hidden || document.documentElement.dataset.paused === '1' || !document.getElementById('big').hidden;
  const later = ms => { clearTimeout(timer); timer = setTimeout(() => { if (quiet() || !ready) later(1500); else { begun = 0; raf = requestAnimationFrame(cross); } }, ms); };
  const cross = now => {
    begun = begun || now; const t = (now - begun) / CROSS; rest();
    if (t < 1 && !quiet()) { shine(t); raf = requestAnimationFrame(cross); } else { raf = 0; later(REST); }
  };
  const size = () => {
    const d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d);
    if (!w || !h || (w === cv.width && h === cv.height && s !== 1)) return;
    cv.width = w; cv.height = h; s = Math.max(w / D.w, h / D.h); left = (w - D.w * s) / 2; rest();
  };
  pic.onload = () => { ready = true; size(); if (!raf) rest(); later(FIRST); };
  pic.src = 'wall.webp'; addEventListener('resize', size); size();
  window.wall = {at: t => { cancelAnimationFrame(raf); clearTimeout(timer); rest(); shine(t); }, go: () => later(0)};   // for looking at one moment of it
})();
