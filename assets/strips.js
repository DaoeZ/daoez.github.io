// 120 strips of red light (the app's own intro) that become everything on the site.
// Each section names the shape it wants in data-strips; the strips fly there when it reaches the screen.
// A page with shapes of its own adds them to Strips.shapes (see home.js).
const Strips = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const canvas = $("#strips");
  const g = canvas.getContext("2d");
  document.documentElement.classList.add(calm ? "calm" : "moves");

  const shapes = {};
  // pinned: belongs to the screen, not to the page. alive: moves by itself. touch: answers the pointer.
  const S = { $, $$, calm, clamp, shapes, found: false, before: null, pinned: new Set(["curtain"]), alive: new Set(["letter", "cut", "roll", "lost"]), touch: new Set(["letter", "cut"]) };

  /* ---------- the strips ---------- */
  // One strip: two ends in 3D, a width, a light level and how white it is.
  const N = 120, F = 9, AX = 0, AY = 1, AZ = 2, BX = 3, BY = 4, BZ = 5, WI = 6, LI = 7, HOT = 8;
  const cur = new Float32Array(N * F), vel = new Float32Array(N * F), tgt = new Float32Array(N * F);
  const rnd = Array.from({ length: N }, (_, i) => ((Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1 + 1) % 1);
  let W = innerWidth, H = innerHeight, page = null, shape = "", woke = 0, clock = 0;
  const mouse = { x: -9999, y: -9999 };

  const put = (i, ax, ay, bx, by, w, l = 1, z = 0, hot = 0) => {
    const o = i * F;
    tgt[o] = ax; tgt[o + 1] = ay; tgt[o + 2] = z; tgt[o + 3] = bx; tgt[o + 4] = by; tgt[o + 5] = z;
    tgt[o + 6] = w; tgt[o + 7] = l; tgt[o + 8] = hot;
  };
  const pleat = i => .5 + .5 * Math.abs(Math.sin(i * .95 + rnd[i] * .5));

  // The curtain: closed it fills the screen, open it gathers at both sides.
  const curtain = (open, from = 0, count = N) => {
    const side = W < 700 ? .022 : .05;
    for (let k = 0; k < count; k++) {
      const u = (k + .5) / count, left = u < .5, d = left ? u * 2 : (1 - u) * 2;
      const x = d * W / 2 * (1 - open) + d * W * side * open;
      const fold = Math.sin(k * 1.7) * (W < 700 ? 5 : 14) * open;
      const X = left ? x : W - x;
      put(from + k, X, -30, X + (left ? fold : -fold), H + 30, W / count * 1.5 * (1 - open) + (W * side * 2 / count * 2.4 + 1) * open, .55 + .45 * pleat(k));
    }
  };

  // The reversed N of the logo (112 × 200), as in the app's intro.
  const letter = r => {
    // Every five seconds a gleam runs through it, left to right.
    const gleam = clock / 5000 % 1 * 220 - 60;
    const s = Math.min(r.height / 200, r.width / 112), x0 = r.left + (r.width - 112 * s) / 2, y0 = r.top, w = 34 / 38 * s * 1.35;
    for (let i = 0; i < N; i++) {
      const bar = i < 38 ? 0 : i < 76 ? 1 : 2;
      const u = bar === 2 ? (i - 76 + .5) / 44 : (i % 38 + .5) / 38;
      let a, b;
      if (bar === 2) { a = 78 + 34 * u; b = 34 * u; } else a = b = (bar ? 78 : 0) + 34 * u;
      let ax = x0 + a * s, bx = x0 + b * s, z = 0;
      const dx = (ax + bx) / 2 + (ax - bx) * (r.top + r.height / 2 - mouse.y) / r.height - mouse.x;
      if (mouse.y > r.top - 40 && mouse.y < r.top + r.height + 40) {
        const f = Math.exp(-dx * dx / 9000);
        ax += Math.sign(dx) * f * 34; bx += Math.sign(dx) * f * 34; z = f * (60 + 160 * rnd[i]);
      }
      const lit = calm ? 0 : Math.exp(-(((a + b) / 2 - gleam) ** 2) / 160);
      put(i, ax, y0, bx, y0 + 200 * s, w, (bar === 2 ? .5 + .5 * u : .86 + .14 * rnd[i]) + lit * .3, z, lit * .35);
    }
  };

  // Strips laid end to end around a rectangle: nx along the top, ny down the side.
  const frame = (r, nx, ny, from, w, gap) => {
    const l = r.left - gap, t = r.top - gap, R = r.right + gap, B = r.bottom + gap;
    for (let k = 0; k < nx; k++) {
      const a = l + (R - l) * k / nx, b = l + (R - l) * (k + 1) / nx;
      put(from + k, a - w / 2, t, b + w / 2, t, w, .8 + .2 * rnd[k]); put(from + nx + k, a - w / 2, B, b + w / 2, B, w, .8 + .2 * rnd[k]);
    }
    for (let k = 0; k < ny; k++) {
      const a = t + (B - t) * k / ny, b = t + (B - t) * (k + 1) / ny;
      put(from + 2 * nx + k, l, a - w / 2, l, b + w / 2, w, .8 + .2 * rnd[k]); put(from + 2 * nx + ny + k, R, a - w / 2, R, b + w / 2, w, .8 + .2 * rnd[k]);
    }
  };

  // The Downloader code in seven-segment digits: 7 × 7 strips. The rest hold the curtain.
  const SEG = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];
  const digits = (r, code) => {
    const cell = r.width / 7, w = cell * .7, h = r.height, t = clamp(cell * .13, 5, 26), x0 = r.left + (cell - w) / 2;
    for (let d = 0; d < 7; d++) {
      const on = SEG[+code[d]], x = x0 + d * cell, X = x + w, y = r.top, m = y + h / 2, Y = y + h, e = t * .62;
      [[x + e, y, X - e, y], [x, y + e, x, m - e], [X, y + e, X, m - e], [x + e, m, X - e, m], [x, m + e, x, Y - e], [X, m + e, X, Y - e], [x + e, Y, X - e, Y]]
        .forEach((s, k) => put(d * 7 + k, ...s, t, on[k] === "1" ? 1 : .14));
    }
    curtain(1, 49, N - 49);
  };

  // A drawing in a 200 × 200 box, cut into upright strips like the N of the logo.
  const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const sign = ch => c => {
    c.font = '200px "Bebas Neue"';
    const m = c.measureText(ch), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent, k = 200 / (up + down);
    c.scale(k, k); c.fillText(ch, 100 / k - m.width / 2, up);
  };
  const hole = c => { c.globalCompositeOperation = "destination-out"; };
  const art = {
    arrow: c => c.fill(new Path2D("M66 0h68v78h46l-80 78-80-78h46zM10 174h180v26H10z")),
    piece: c => { c.fillRect(8, 52, 148, 148); disc(c, 82, 34, 30); disc(c, 168, 126, 30); hole(c); disc(c, 12, 126, 28); disc(c, 82, 192, 28); },
    bubble: c => { c.beginPath(); c.roundRect(0, 14, 200, 132, 26); c.fill(); c.fill(new Path2D("M36 140h64l-64 60z")); hole(c); [52, 100, 148].forEach(x => disc(c, x, 80, 13)); },
    lock: c => { c.beginPath(); c.roundRect(20, 84, 160, 116, 12); c.fill(); c.lineWidth = 28; c.stroke(new Path2D("M54 96V66a46 46 0 0 1 92 0v30")); hole(c); disc(c, 100, 130, 17); c.fillRect(91, 134, 18, 40); },
    ask: sign("?"),
    law: sign("§"),
  };
  let cuts = {};
  const slice = name => {
    const c = Object.assign(document.createElement("canvas"), { width: 200, height: 200 }).getContext("2d", { willReadFrequently: true });
    art[name](c);
    const px = c.getImageData(0, 0, 200, 200).data, solid = (x, y) => y < 200 && px[(y * 200 + x) * 4 + 3] > 127;
    // As many columns as the strips can fill: a column with a hole in it needs two.
    for (let cols = N; ; cols--) {
      const step = 200 / cols, runs = [];
      for (let k = 0; k < cols; k++) {
        const u = (k + .5) * step;
        for (let y = 0, from = -1; y <= 200; y++) {
          const on = solid(Math.floor(u), y);
          if (on && from < 0) from = y;
          if (!on && from >= 0) { if (y - from > 2) runs.push([u, from, y]); from = -1; }
        }
      }
      if (runs.length <= N) return { runs, step };
    }
  };
  const cut = (r, name) => {
    const { runs, step } = cuts[name] ??= slice(name), s = Math.min(r.width, r.height) / 200;
    const x0 = r.left + (r.width - 200 * s) / 2, y0 = r.top + (r.height - 200 * s) / 2, gleam = clock / 5000 % 1 * 300 - 60;
    for (let i = 0; i < N; i++) {
      const [u, a, b] = runs[i] || [100, 100, 100];
      let x = x0 + u * s, z = 0;
      const dx = x - mouse.x;
      if (mouse.y > r.top - 40 && mouse.y < r.bottom + 40) { const f = Math.exp(-dx * dx / 9000); x += Math.sign(dx) * f * 34; z = f * (60 + 160 * rnd[i]); }
      const lit = calm ? 0 : Math.exp(-((u - gleam) ** 2) / 200);
      put(i, x, y0 + a * s, x, y0 + b * s, step * s * 1.12, runs[i] ? .62 + .38 * pleat(i) + lit * .3 : 0, z, lit * .35);
    }
  };

  // End credits: thirty lines of light, a job on the left and a name on the right, going up for ever.
  const roll = r => {
    const lines = N / 4, gap = r.height / 15, all = lines * gap, mid = r.left + r.width * .42, w = gap * .34, word = r.width * .13;
    for (let k = 0; k < lines; k++) {
      const y = r.top + ((k * gap - (calm ? 0 : clock / 34)) % all + all) % all;
      const l = clamp(Math.min(y - r.top, r.bottom - y) / gap / 2, 0, 1);
      // Back to the bottom in one jump, unseen, not flying over the page.
      if (y > tgt[k * 4 * F + AY] + all / 2) for (let j = k * 4; j < k * 4 + 4; j++) { cur[j * F + AY] = cur[j * F + BY] = y; vel[j * F + AY] = vel[j * F + BY] = 0; }
      put(k * 4, mid - 14 - word * (.5 + rnd[k]), y, mid - 14, y, w * .6, l * .45);
      for (let j = 1, x = mid + 14; j < 4; j++) {
        const len = word * (.5 + 1.1 * rnd[(k * 5 + j * 11) % N]);
        put(k * 4 + j, x, y, x + len, y, w, j < 3 || rnd[k] > .55 ? l : 0);
        x += len + w * 1.6;
      }
    }
  };

  // The lost scene: the strips lie where they fell, and find the N again every few seconds.
  const lost = r => {
    letter(r);
    if (calm || S.found || clock / 1000 % 9 > 4.5) return;
    for (let i = 0; i < N; i++) {
      const x = W * (.02 + .96 * rnd[i]), lean = (rnd[(i * 7) % N] - .5) * 260, y = H * (.9 + .09 * rnd[(i * 3) % N]);
      put(i, x - lean, y - 8 - 40 * rnd[(i * 5) % N], x + lean, y, 7, .35 + .5 * rnd[(i * 11) % N], 120 * rnd[i]);
    }
  };

  const box = (el, s) => $(s, el).getBoundingClientRect();
  Object.assign(shapes, {
    letter: el => letter(box(el, ".slot")),
    cut: el => cut(box(el, ".slot"), el.dataset.cut),
    roll: el => roll(box(el, ".slot")),
    lost: el => lost(box(el, ".slot")),
    curtain: () => curtain(1),
    code: el => digits(box(el, ".digits"), $("input[name=device]:checked").value),
  });

  /* ---------- the loop: runs only while something moves ---------- */
  const scenes = $$("[data-strips]");
  let lastY = scrollY, last = 0, running = false;
  const pickScene = () => {
    const mid = H * .52;
    return scenes.find(s => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }) || page || scenes[0];
  };
  const project = (x, y, z) => { const k = 900 / (900 - Math.min(z, 640)); return [W / 2 + (x - W / 2) * k, H / 2 + (y - H / 2) * k, k]; };

  const draw = () => {
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < N; i++) {
      const o = i * F, l = cur[o + LI], w0 = cur[o + WI];
      if (l < .02 || w0 < .3) continue;
      const [ax, ay, k] = project(cur[o], cur[o + 1], cur[o + 2]), [bx, by] = project(cur[o + 3], cur[o + 4], cur[o + 5]);
      const w = w0 * k, hot = clamp(cur[o + HOT], 0, 1), c = Math.min(1, l);
      const line = (width, style) => { g.lineWidth = width; g.strokeStyle = style; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); };
      if (w < 30) line(w + Math.min(16, 4 * w), `rgba(229,9,20,${(.09 * c).toFixed(3)})`);
      line(w, `rgb(${Math.round(24 + 205 * c + 20 * hot)},${Math.round(4 + 5 * c + 230 * hot)},${Math.round(6 + 14 * c + 220 * hot)})`);
      if (shape !== "house" && c > .7) line(Math.max(.5, w * .22), `rgba(255,86,92,${((c - .7) * 1.5).toFixed(3)})`);
    }
  };

  const tick = now => {
    const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
    const moved = scrollY - lastY, dy = Math.abs(moved) > H ? 0 : moved; lastY = scrollY; clock = now;
    S.before?.();
    const scene = pickScene();
    if (scene !== page) {
      page = scene; shape = scene.dataset.strips;
      // Off they go: every strip gets its own kick towards you.
      for (let i = 0; i < N; i++) { const z = (rnd[i] - .25) * 2600; vel[i * F + AZ] += z; vel[i * F + BZ] += z * (.6 + rnd[(i * 7) % N] * .8); }
      woke = now;
    }
    shapes[shape](page);
    const pinned = S.pinned.has(shape);
    let energy = 0;
    for (let i = 0; i < N; i++) {
      const stiff = 70 + 90 * rnd[i], damp = 2 * Math.sqrt(stiff) * .86;
      // A strip that belongs to the page scrolls with it; the curtain belongs to the screen.
      const stuck = pinned || (shape === "code" && i >= 49) ? 0 : dy;
      for (let f = 0; f < F; f++) {
        const o = i * F + f;
        if (f === AY || f === BY) cur[o] -= stuck;
        if (calm) { cur[o] = tgt[o]; continue; }
        const k = f > 5 ? 120 : stiff, dmp = f > 5 ? 22 : damp;
        vel[o] += ((tgt[o] - cur[o]) * k - vel[o] * dmp) * dt;
        cur[o] += vel[o] * dt;
        energy += f < 6 ? Math.abs(vel[o]) : 0;
      }
    }
    draw();
    if (energy > 60 || moved || (!calm && S.alive.has(shape)) || now - woke < 400) requestAnimationFrame(tick); else running = false;
  };
  const wake = () => { woke = performance.now(); if (!running) { running = true; last = woke; requestAnimationFrame(tick); } };

  const size = () => {
    W = innerWidth; H = innerHeight;
    // Thin strips need every pixel of a phone's screen; a big screen is fine with two per point.
    const dpr = Math.min(devicePixelRatio || 1, W < 700 ? 3 : 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    wake();
  };
  addEventListener("resize", size);
  addEventListener("scroll", wake, { passive: true });
  // A finger scrolls the page and then is gone: only a real pointer opens the strips.
  addEventListener("pointermove", e => { if (e.pointerType === "touch") return; mouse.x = e.clientX; mouse.y = e.clientY; if (S.touch.has(shape)) wake(); }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; wake(); });
  // They start scattered in the dark, far away, and fly in.
  for (let i = 0; i < N; i++) {
    const x = (rnd[i] * 1.6 - .3) * W, o = i * F;
    cur.set([x, -H * rnd[(i * 3) % N], -900 * rnd[i], x, H * (1 + rnd[(i * 5) % N]), -900 * rnd[i], 4, 0, 0], o);
  }
  // By now the page's own script has added its shapes.
  addEventListener("DOMContentLoaded", size);
  addEventListener("load", wake);
  // The signs are drawn with the site's typeface: cut them again once it is here.
  document.fonts?.load('100px "Bebas Neue"').then(() => { cuts = {}; wake(); });

  /* ---------- the code on the TV ---------- */
  $$("input[name=device]").forEach(i => i.addEventListener("change", () => {
    $("#code-copy").dataset.copy = i.value; $("#code-apk").href = i.dataset.apk; $("#code-label").textContent = i.value;
    for (let k = 0; k < 49; k++) { vel[k * F + AZ] += 1500 * rnd[k]; vel[k * F + BZ] += 1500 * rnd[(k * 7) % N]; }
    wake();
  }));

  Object.defineProperties(S, { W: { get: () => W }, H: { get: () => H } });
  return Object.assign(S, { N, rnd, put, curtain, frame, wake });
})();
