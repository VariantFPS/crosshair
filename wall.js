/* Made by Variant. Valorant Crosshair Editor By Variant. https://www.youtube.com/@VariantFPS */
// The background: the crystal wall of the server's cards. A calm ripple runs through it all the time, like breathing, and the same beam of light crosses it now and then.
// Wall and shine are worked out live from the wall's facets (facets.js), so both stay sharp on any screen and nothing is squeezed into a file: the picture that was here before looked blurry
// and blocky. wall.webp is only for devices whose graphics card can't do it.
(() => {
  const D = window.WALL, cv = document.getElementById('wall'), main = cv.getContext('2d', {alpha: false}), pic = new Image();
  const g = main;
  const BEAM = .75 * 1300 / 1700, FIRST = 900, REST = 7000, AGAIN = 24000, WHITE = [255, 255, 255], RAINBOW = .6;      // BEAM: how fast the light crosses, in units of the wall per ms; since 2026-12-26 25% slower (it was too fast)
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
  // The wall drifts slowly to the right, all the time, DRIFT pixels a second. After D.period it starts again without a seam, so it never has to turn back. The lights that stand behind the glass
  // drift along; how light it is from top to bottom belongs to the window. ROAM: how big the crystals are.
  const ROAM = 1.22, DRIFT = 9, EDGE = 8;
  let s = 1, left = 0, up = 0, cross = 2500, way = 0, ready = false, raf = 0, begun = 0, timer = 0;

  const live = () => !!water && water.fits(), gone = () => !water || water.gone();                        // the graphics card works the wall out. It can also drop out later on: then the picture takes over
  const rest = () => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
    if (live()) { water.light(null); water.draw(time, 0); main.drawImage(rp, 0, 0); return; }      // the very wall that moves, at rest: so nothing changes when it stops
    if (!ready) { g.fillStyle = '#0c0d10'; g.fillRect(0, 0, cv.width, cv.height); if (gone()) need(); return; }
    g.imageSmoothingQuality = 'high'; g.drawImage(pic, left, up, D.w * s, D.h * s);
  };
  const shine = t => {
    const centre = -left / s - 290 + (cv.width / s + 580) * t;
    g.setTransform(s, 0, 0, s, left, up); g.globalCompositeOperation = 'screen'; g.lineJoin = 'round';
    for (const o of copies()) { g.setTransform(s, 0, 0, s, left + o * s, up); for (const f of facets) {
      const behind = (f.across + o - centre + 75 * f.tilt) / 92, hit = Math.exp(-behind * behind);
      if (hit < .02) continue;
      const power = hit * (.38 + .62 * f.tone) * f.calm, near = mix(mix(D.second, D.accent, hit), WHITE, .22 * hit * f.tone ** 2);
      g.fillStyle = fade(f.a, f.b, near, power, D.second, power * .42); g.fill(f.path);
      const tint = spectrum(.25 + .22 * behind);                     // the rainbow shows at the beam's edges
      g.fillStyle = fade(f.b, f.a, tint, power * RAINBOW * Math.min(1, Math.abs(behind) * 1.3) * 1.3, tint, 0, .8); g.fill(f.path);
      const edge = .5 * hit * f.tone * f.calm, hue = .25 + .22 * behind;
      g.lineWidth = .7;
      for (const [shift, position] of [[-.6, hue], [.6, hue + .45]]) { g.translate(shift, 0); g.strokeStyle = css(spectrum(position), edge * RAINBOW * 2); g.stroke(f.path); g.translate(-shift, 0); }
      g.lineWidth = .5; g.strokeStyle = css(mix(D.accent, WHITE, .25), edge); g.stroke(f.path);
    } }
    g.setTransform(s, 0, 0, s, left, up);
    g.transform(1, 0, -D.lean / D.h, 1, D.lean, 0);                  // the beam itself leans like everything on the cards
    for (const {half, stops} of BEAMS) {
      const p = g.createLinearGradient(centre - half, 0, centre + half, 0); stops.forEach(x => p.addColorStop(...x));
      g.fillStyle = p; g.globalAlpha = .75; g.fillRect(centre - half, 0, 2 * half, D.h); g.globalAlpha = 1;
    }
  };
  /** Where the wall is after `way` seconds of drifting */
  const place = () => {
    const d = cv.width / (cv.clientWidth || cv.width); if (!live()) { left = (cv.width - D.w * s) / 2; up = 0; return; }
    left = way * DRIFT * d % (D.period * s); up = -Math.min(Math.max(0, D.h * s - cv.height - EDGE * d), 55 * d);
  };
  /** Which repeats of the wall can be seen right now: one or two */
  const copies = () => { const l = []; if (!live()) return [0]; for (let n = Math.floor((-left / s - 240) / D.period); n * D.period - 240 < (cv.width - left) / s; n++) l.push(n * D.period); return l; };
  const quiet = () => document.hidden || document.documentElement.dataset.paused === '1' || !document.getElementById('big').hidden;
  const later = (ms, what) => { clearTimeout(timer); timer = setTimeout(() => { if (quiet() || !(live() || ready)) later(1500, what); else what(); }, ms); };
  const light = () => { begun = 0; raf = requestAnimationFrame(beam); };
  const beam = now => {
    begun = begun || now; const t = (now - begun) / cross; rest();
    if (t < 1 && !quiet()) { shine(t); raf = requestAnimationFrame(beam); } else { raf = 0; later(REST, begin); }
  };

  // The ripple: it never stops, like breathing. One soft wave after the other runs through the wall, and slowly, over all of it, the light and the waves swell and
  // sink again while the crystals open a little from the middle and close. The corners sway and each crystal catches more or less light, so the edges stay straight.
  // It is drawn by the graphics card from the very picture on screen, so nothing jumps.
  // Sizes in pixels of the page. SWING: how far a corner moves, LONG: one wave, SPEED: a second, GLOSS: how much a crystal's light changes with a wave, BREATH: seconds from
  // one breath to the next, SWELL: how far one breath reaches (long, so that the whole wall breathes together), AIR: how much lighter and darker a breath makes the wall,
  // OPEN: how far the crystals open from the middle, as a part of SWING. The movement has to stay calm: 3.2, 440, 210 and .3 was too much for me, and single waves with a
  // pause between them too little. The breath is mostly light: with 7% I couldn't see it at all, 26% should be a little stronger, and 34% was still "very weak, its no visible". So now a breath makes
  // the wall 1.6 times as light and then 0.6 times as light (AIR, as a power of e; .62 swallowed the red button), its edges light up with it (GLINT) and the crystals open three times as far. Slow it stays: 6.5 seconds.
  const SWING = 2.4, LONG = 620, SPEED = 135, GLOSS = .22, BREATH = 6.5, SWELL = 7000, AIR = .5, OPEN = 2.2, GLINT = .9;
  const rp = document.createElement('canvas'); rp.id = 'ripple'; rp.setAttribute('aria-hidden', 'true'); rp.hidden = true; cv.after(rp);
  const water = (() => {
    const gl = rp.getContext('webgl', {alpha: false, antialias: true, powerPreference: 'low-power'}); if (!gl) return null;
    // The glass, in units of the wall (720 x 450): soft slanting lights stand behind it, and every facet shows them from another angle, lighter or darker, with a little of the rainbow in one corner.
    // It is the recipe of the server's cards (branding\page_back.py), with clear borders instead of blurred ones. h: how far it is to the three edges.
    const three = c => `vec3(${c.map(v => (v / 255).toFixed(4)).join()})`, LIGHTS = [[70, 65, 'SEC', .34], [280, 26, 'ACC', .66], [461, 75, 'SEC', .5], [659, 26, 'ACC', .62], [790, 58, 'SEC', .4], [928, 26, 'ACC', .42]];
    const VERTEX = `attribute vec4 a; attribute vec4 b; attribute vec4 c; attribute vec4 e; uniform vec3 map; uniform vec2 area; uniform vec2 from; uniform vec3 mid; uniform vec4 wave; uniform vec2 k; uniform float off; uniform vec2 beam;
      varying vec4 at_; varying vec4 h; varying vec4 tint; varying vec4 more; varying vec2 ray;
      float breath(float d) { return sin(wave.z * d - wave.w); }
      vec2 sway(vec2 v) { float d = distance(v, from), w = wave.x * d - wave.y, b = breath(d); return (.55 + .25 * b) * vec2(.45 * cos(w), sin(w)) + ${OPEN.toFixed(2)} * b * (v - mid.xy) / mid.z; }
      float lit(vec2 v) { float d = distance(v, from); return (.45 + .2 * breath(d)) * cos(wave.x * d - wave.y); }
      void main() { vec2 p = a.xy + vec2(off, 0.), m = a.zw + vec2(off, 0.), q = p + k.x * k.y * sway(p), at = (q * map.x + map.yz) / area; float tone = b.w; vec2 way = c.zw - c.xy;
        at_ = vec4(p + map.yz / map.x, (p * map.x + map.yz) / area); h = vec4(b.xyz, dot(a.xy - c.xy, way) / dot(way, way)); tint = vec4(e.xyz, tone);
        more = vec4(k.y * lit(m) * (.5 + .5 * tone), k.y * breath(distance(m, from)) * (.75 + .25 * tone), e.w, a.x); ray = vec2((m.x - ${D.lean.toFixed(3)} * (1. - m.y / ${D.h}.) + map.y / map.x - beam.x + 75. * e.w) / 92., 1. - .5 * clamp(m.y / ${D.h}., 0., 1.)); gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0., 1.); }`;
    const COLOR = `precision highp float; varying vec4 at_; varying vec4 h; varying vec4 tint; varying vec4 more; varying vec2 ray; uniform vec2 beam; uniform vec2 fine;
      const vec3 DARK = ${three([24, 8, 12])}, LIGHT = ${three([92, 18, 30])}, ACC = ${three(D.accent)}, SEC = ${three(D.second)}; const vec2 S = vec2(${D.w}., ${D.h}.);
      float band(float u, float x, float w) { return smoothstep(x - .8, x + .8, u) * (1. - smoothstep(x + w - .8, x + w + .8, u)); }
      vec3 over(vec3 c, vec3 l) { return c + l * (1. - c); }
      vec3 behind(vec2 q, float x) { vec3 c = mix(DARK, mix(DARK, LIGHT, .3), clamp(dot(q, S) / dot(S, S), 0., 1.)); c = mix(c, SEC, .72 * max(0., 1. - distance(q, vec2(430., 330.)) / 400.)); c = mix(c, ACC, .26 * max(0., 1. - distance(q, vec2(120., -40.)) / 320.));
        float u = mod(x - ${D.lean.toFixed(3)} * (1. - q.y / S.y), ${D.period}.); ${LIGHTS.map(([x, w, c, a]) => `c = mix(c, ${c}, ${a.toFixed(2)} * band(u, ${x}., ${w}.));`).join(' ')} return c; }
      vec3 rainbow(float p) { vec3 k = mod(vec3(5., 3., 1.) + fract(${D.hues[0].toFixed(3)} + ${D.hues[1].toFixed(3)} * (1. - abs(2. * fract(p) - 1.))) * 6., 6.); return 1. - .74 * clamp(min(k, 4. - k), 0., 1.); }
      float erf(float x) { float a = x * x; return sign(x) * sqrt(1. - exp(-a * (1.2732 + .14 * a) / (1. + .14 * a))); }
      float ribbon(float x, float wide, float blur) { return .5 * (erf((x + wide / 2.) / (blur * 1.4142)) - erf((x - wide / 2.) / (blur * 1.4142))); }
      // The light that crosses: the same as shine() above, each facet catches it earlier or later, with the rainbow at its edges
      vec3 crossing(vec3 c, float tone, float t, float d) { float b = ray.x, hit = exp(-b * b), power = hit * (.38 + .62 * tone) * ray.y, edge = .5 * hit * tone * ray.y; vec3 W = vec3(1.);
        if (hit > .004) { c = over(c, mix(mix(mix(SEC, ACC, hit), W, .22 * hit * tone * tone), SEC, t) * mix(power, power * .42, t)); vec3 r = rainbow(.25 + .22 * b); c = over(c, r * min(1., power * ${(RAINBOW * 1.3).toFixed(3)} * min(1., abs(b) * 1.3)) * max(0., 1. - (1. - t) / .8));
          float w = clamp(.6 - abs(d - .6) * 1.7, 0., .6) / .6; c = over(c, mix(r, rainbow(.7 + .22 * b), .5) * min(1., edge * ${(RAINBOW * 2).toFixed(2)}) * w); c = over(c, mix(ACC, W, .25) * edge * clamp((.4 - d) * fine.x + .5, 0., 1.)); }
        float x = at_.x - ${D.lean.toFixed(3)} * (1. - at_.y / S.y) - beam.x; ${[['SEC', 120, 34, .34], ['ACC', 44, 14, .46], ['mix(ACC, W, .45)', 9, 3, .6]].map(([color, wide, blur, a]) => `c = over(c, ${color} * ${(a * .75).toFixed(4)} * ribbon(x, ${wide}., ${blur}.));`).join(' ')} return c; }
      void main() { vec2 p = at_.xy; float tone = tint.w, light = more.x, air = more.y, bright = tone * tone, t = clamp(h.w, 0., 1.);
        vec3 c = behind((p - vec2(46. * more.z, 60. * (tone - .5)) + vec2(60., 40.)) * S / (S + vec2(120., 80.)), more.w - 46. * more.z);
        c = mix(c, DARK, min(.88, .1 + .66 * (1. - tone))); c = over(c, mix(ACC, SEC, t) * (.05 + .46 * bright) * (1. - t)); c = over(c, tint.rgb * .26 * (.1 + .7 * tone) * max(0., 1. - (1. - t) / .55));
        float d = min(h.x, min(h.y, h.z)), glint = 1. + ${GLINT.toFixed(2)} * air;
        c = over(c, ACC * exp(-d / 2.2) * (.03 + .16 * bright) * glint); c = over(c, mix(ACC, vec3(1.), .4) * clamp(fine.y - d * fine.x + .5, 0., 1.) * min(1., (.2 + .5 * bright) * glint));
        float v = clamp(dot(p - vec2(30., 0.), vec2(-30., S.y)) / dot(vec2(-30., S.y), vec2(-30., S.y)), 0., 1.); c *= v < .5 ? mix(vec3(.60, .45, .475), vec3(.49, .28, .31), v * 2.) : mix(vec3(.49, .28, .31), vec3(.35, .17, .20), v * 2. - 1.);
        c = mix(c, ${three([12, 13, 16])}, mix(.05, .42, clamp((p.y - 40.) / (S.y - 40.), 0., 1.)));
        c = c * (1. + ${GLOSS.toFixed(2)} * light) * exp(${AIR.toFixed(2)} * air) + (max(light, 0.) * ${(GLOSS / 6).toFixed(4)} + max(air, 0.) * ${(AIR / 14).toFixed(4)}) * vec3(1., .24, .28);
        if (beam.y > 0.) c = crossing(min(c, 1.), tone, t, d); float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(c + grain / 255., 1.); }`;
    const run = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, COLOR]]) { const x = gl.createShader(kind); gl.shaderSource(x, text); gl.compileShader(x); gl.attachShader(run, x); }
    gl.linkProgram(run); const side = gl.getExtension('KHR_parallel_shader_compile'); let set = false, dead = false;
    const list = []; for (const f of D.facets) {
      const x = [f[0], f[2], f[4]], y = [f[1], f[3], f[5]], twice = Math.abs((x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])), hue = spectrum(f[10] / 520 + .25 * f[11]).map(v => v / 255);
      for (let i = 0; i < 3; i++) { const high = [0, 0, 0]; high[i] = twice / Math.hypot(x[(i + 1) % 3] - x[(i + 2) % 3], y[(i + 1) % 3] - y[(i + 2) % 3]); list.push(x[i], y[i], (x[0] + x[1] + x[2]) / 3, (y[0] + y[1] + y[2]) / 3, ...high, f[12], f[6], f[7], f[8], f[9], ...hue, f[11]); }
    }
    const most = gl.getParameter(gl.MAX_TEXTURE_SIZE); let map, area, from, mid, wave, k, light, fine, off, shines = null;
    const setUp = () => {
    gl.useProgram(run);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
    ['a', 'b', 'c', 'e'].forEach((name, i) => { const x = gl.getAttribLocation(run, name); gl.enableVertexAttribArray(x); gl.vertexAttribPointer(x, 4, gl.FLOAT, false, 64, 16 * i); });
    [map, area, from, mid, wave, k, light, fine, off] = ['map', 'area', 'from', 'mid', 'wave', 'k', 'beam', 'fine', 'off'].map(x => gl.getUniformLocation(run, x));
    };
    return {
      fits: () => set && cv.width <= most && cv.height <= most && !gl.isContextLost(),
      gone: () => dead || gl.isContextLost() || cv.width > most || cv.height > most,
      /** The graphics driver translates the recipe on the side, the page doesn't wait for it: then() comes when it is ready, or when it can't be done */
      whenReady(then) { const look = () => { if (side && !gl.isContextLost() && !gl.getProgramParameter(run, side.COMPLETION_STATUS_KHR)) return setTimeout(look, 25); if (gl.getProgramParameter(run, gl.LINK_STATUS)) { setUp(); set = true; } else dead = true; then(); }; setTimeout(look, 0); },
      /** As big as the window */
      take() { if (rp.width !== cv.width || rp.height !== cv.height) { rp.width = cv.width; rp.height = cv.height; gl.viewport(0, 0, cv.width, cv.height); } },
      /** The light at t (0 to 1), or none */
      light(t) { shines = t; },
      /** The wall at one moment, in seconds. much: from still (0) to moving (1) */
      draw(time, much) {
        this.take(); const w = cv.clientWidth || cv.width, h = cv.clientHeight || cv.height, u = s * w / cv.width, at = left * w / cv.width, high = up * w / cv.width, round = x => x % 1 * 2 * Math.PI;
        gl.uniform3f(map, s, left, up); gl.uniform2f(area, cv.width, cv.height); gl.uniform2f(light, -290 + (cv.width / s + 580) * (shines || 0), shines === null ? 0 : 1); gl.uniform2f(fine, s, .5 * Math.max(1, cv.width / w)); gl.uniform2f(k, SWING / u, much); gl.uniform3f(mid, (w / 2 - at) / u, (h / 2 - high) / u, Math.hypot(w, h) / 2 / u);
        gl.uniform2f(from, (-.12 * w - at) / u, (h * (.5 + .4 * Math.sin(round(time / 90))) - high) / u);                                       // the waves come from the left, from a place that wanders slowly up and down
        gl.uniform4f(wave, 2 * Math.PI * u / LONG, round(time * SPEED / LONG), 2 * Math.PI * u / SWELL, round(time / BREATH)); for (const o of copies()) { gl.uniform1f(off, o); gl.drawArrays(gl.TRIANGLES, 0, list.length / 16); }
      },
    };
  })();
  /** The picture of the wall, only when it can't be worked out live */
  let asked = false; const need = () => { if (!asked) { asked = true; pic.src = 'wall.webp'; } };
  // Many players switch Windows' animations off for more pictures a second, and browsers report that as "wants less motion". Like the light, the ripple runs anyway:
  // it is barely moving, and "Pause pictures" stops both.
  let time = 0, slow = false, tries = 0, again = 0;                   // time: how long the wall has been breathing, in seconds
  const canRipple = () => { if (slow && performance.now() > again) slow = false; return water && !slow && water.fits(); };
  /** The wall breathes until someone pauses the page or it gets too much for the device: then it rests and tries again after 10 seconds, later after half a minute, a minute
      and a half and then every 5 minutes. Often the device was only busy for a moment, with a game that loads. first: when the light crosses, in ms. */
  const ripple = (first = AGAIN) => {
    place(); rest(); water.light(.5); water.draw(time, 0); water.light(null);      // the light once, unseen, before anything moves: its very first picture takes a moment
    let last = performance.now(), drawn = 0, much = 0, late = 0, bad = 0, n = 0, beamAt = -1, wait = first;
    const step = now => {
      const gap = now - last, ms = Math.max(0, Math.min(gap, 100)); last = now;
      if (gap > 45 && gap < 1000) late++; if (++n % 60 === 0) { bad = late > 20 ? bad + 1 : 0; late = 0; if (bad > 1 && !slow) { slow = true; again = now + [1e4, 3e4, 9e4][tries++] || now + 3e5; } if (n > 3600 && !late) tries = 0; }       // too much right now: it fades out and tries again later
      const stop = quiet() || slow; much = stop ? Math.max(0, much - ms / 700) : Math.min(1, much + ms / 1500);
      if ((stop && much === 0) || !water.fits()) { rp.hidden = true; raf = 0; rest(); return later(slow ? REST : 600, begin); }
      time += ms / 1000; way += ms / 1000 * much; if (beamAt < 0 && (wait -= ms) <= 0) beamAt = 0;                                  // it starts to drift and stops softly
      if (rp.width !== cv.width || rp.height !== cv.height) water.take(); else if (beamAt < 0 && now - drawn < 12) { raf = requestAnimationFrame(step); return; }      // so slow a movement needs no more than 60 pictures a second
      place(); if (beamAt >= 0) { if (beamAt < 1) { water.light(beamAt); beamAt += ms / cross; } else { water.light(null); beamAt = -1; wait = AGAIN; } }                  // the light crosses the moving wall
      water.draw(time, much); drawn = now; rp.hidden = false; raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const begin = (first = 0) => { if (canRipple()) ripple(first); else light(); };
  const size = () => {
    const d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d);
    if (!w || !h || (w === cv.width && h === cv.height && s !== 1)) return;
    cv.width = w; cv.height = h; const old = Math.max(w / D.w, h / D.h); s = Math.max(w / D.w * ROAM, h / D.h * 1.08); cross = (w / s + 580) * s / (BEAM * old); place(); rest();
  };
  pic.onload = () => { ready = true; size(); place(); if (!raf) rest(); show(); if (gone() && !raf) later(FIRST, begin); };
  cv.style.opacity = '0'; cv.style.transition = 'opacity .4s'; const show = () => { cv.style.opacity = '1'; };
  addEventListener('resize', size); size(); if (water) water.whenReady(() => { place(); rest(); if (live()) { show(); later(FIRST, begin); } }); else need();
  const hold = () => { cancelAnimationFrame(raf); clearTimeout(timer); raf = 0; rp.hidden = true; rest(); };
  // for looking at one moment of it
  window.wall = {at: t => { hold(); shine(t); }, drift: (seconds = way) => { way = seconds; place(); const d = cv.width / cv.clientWidth; return [left / d, up / d]; }, crossing: () => cross, go: () => { hold(); later(0, begin); }, ripple: () => { hold(); later(0, () => begin(AGAIN)); }, can: () => !!canRipple(), slow: () => slow, time: () => time,
    moment: (seconds, much = 1, beam = null) => { hold(); water.light(beam); water.draw(seconds, much); rp.hidden = false; }};
})();
