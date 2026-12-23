// Notflix home: 120 strips of red light (the app's own intro) that become everything on the page.
// Each section names the shape it wants in data-strips; the strips fly there when it reaches the screen.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const canvas = $("#strips");
  const g = canvas.getContext("2d");
  document.documentElement.classList.add(calm ? "calm" : "moves");

  /* ---------- the strips ---------- */
  // One strip: two ends in 3D, a width, a light level, a shade and how white it is.
  const N = 120, F = 9, AX = 0, AY = 1, AZ = 2, BX = 3, BY = 4, BZ = 5, WI = 6, LI = 7, HOT = 8;
  const cur = new Float32Array(N * F), vel = new Float32Array(N * F), tgt = new Float32Array(N * F);
  const rnd = Array.from({ length: N }, (_, i) => ((Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1 + 1) % 1);
  const shade = new Float32Array(N).fill(1);
  let W = 0, H = 0, page = null, shape = "", woke = 0, clock = 0;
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
      const fold = Math.sin(k * 1.7) * 14 * open;
      const X = left ? x : W - x;
      put(from + k, X, -30, X + (left ? fold : -fold), H + 30, W / count * 1.5 * (1 - open) + (W * side * 2 / count * 2.4 + 1) * open, .55 + .45 * pleat(k));
    }
  };

  // The reversed N of the logo (112 × 200), as in the app's intro.
  const letter = r => {
    // Every five seconds a gleam runs through it, left to right.
    const gleam = clock / 5000 % 1 * 220 - 60;
    const s = r.height / 200, x0 = r.left + (r.width - 112 * s) / 2, y0 = r.top, w = 34 / 38 * s * 1.35;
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
      put(i, ax, y0, bx, y0 + 200 * s, w, (bar === 2 ? .5 + .5 * u : .86 + .14 * rnd[i]) + lit * .3, z + lit * 26, lit * .35);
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

  // The house: eight rows of fifteen seats, wider towards you.
  const ROWS = 8, COLS = 15;
  const seat = { pick: 5 * COLS + 7, over: -1 };
  const seatAt = (r, i) => {
    const row = Math.floor(i / COLS), c = i % COLS - (COLS - 1) / 2, k = .56 + .44 * row / (ROWS - 1);
    return { x: r.left + r.width / 2 + c * r.width / COLS * k, y: r.top + r.height * (.05 + .95 * Math.pow((row + .5) / ROWS, 1.12)) - c * c * .5 * k, w: r.width / COLS * k * .74, h: r.height / ROWS * k * .6 };
  };
  const taken = i => rnd[i] < .3 && i !== seat.pick;
  const house = r => {
    for (let i = 0; i < N; i++) {
      const s = seatAt(r, i), on = i === seat.pick, near = i === seat.over && !taken(i);
      put(i, s.x, s.y - s.h / 2, s.x, s.y + s.h / 2, s.w, taken(i) ? .2 : near || on ? 1 : .72, on || near ? 40 : 0, on ? 1 : 0);
    }
  };

  const shapes = {
    letter: el => letter($(".slot", el).getBoundingClientRect()),
    curtain: () => curtain(1),
    frames: el => { frame($(".tv", el).getBoundingClientRect(), 28, 14, 0, W < 700 ? 4 : 7, 5); frame($(".phone", el).getBoundingClientRect(), 6, 12, 84, W < 700 ? 4 : 6, 4); },
    code: el => digits($(".digits", el).getBoundingClientRect(), $("input[name=device]:checked").value),
    lightbox: el => frame($(".lightbox", el).getBoundingClientRect(), 44, 16, 0, W < 700 ? 6 : 12, W < 700 ? 3 : 6),
    house: el => house($(".house", el).getBoundingClientRect()),
    bill: () => curtain(calm ? 1 : billOpen()),
  };

  /* ---------- the film programme, pinned while you scroll ---------- */
  const bill = $(".bill"), films = $$(".film"), title = $(".bill-title");
  const OPEN = 1.15, STEP = .62; // screens of scroll: curtain, then each film
  const past = () => -bill.getBoundingClientRect().top / H;
  const ease = t => t * t * (3 - 2 * t);
  const billOpen = () => ease(clamp((past() - .35) / (OPEN - .35), 0, 1));
  if (!calm) bill.style.height = `${(1 + OPEN + STEP * (films.length - 1) + .5) * 100}vh`;
  let onStage = -1;
  const stage = $(".films");
  const direct = () => {
    if (calm) return;
    const p = past();
    stage.style.visibility = p < .3 ? "hidden" : ""; // nothing shows until the curtain has closed over it
    if (p < -1.2 || p > OPEN + STEP * films.length + 1) return;
    const open = billOpen();
    title.style.opacity = clamp(1 - open * 2.6, 0, 1);
    title.style.visibility = open > .4 ? "hidden" : "";
    // Each film holds the stage for a while, then the next one takes it.
    const f = clamp((p - OPEN) / STEP, 0, films.length - 1), i = Math.floor(f), t = f - i;
    const at = i + ease(clamp((t - .3) / .55, 0, 1));
    films.forEach((el, k) => {
      const d = k - at;
      el.style.setProperty("--d", d.toFixed(4));
      el.style.visibility = p < .3 || Math.abs(d) > 2.2 ? "hidden" : "";
    });
    const now = Math.round(at);
    if (now !== onStage) { onStage = now; films.forEach((el, k) => { el.classList.toggle("is-on", k === now); el.inert = k !== now; }); }
  };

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
      if (w < 30) line(w + 16, `rgba(229,9,20,${(.09 * c).toFixed(3)})`);
      line(w, `rgb(${Math.round(24 + 205 * c + 20 * hot)},${Math.round(4 + 5 * c + 230 * hot)},${Math.round(6 + 14 * c + 220 * hot)})`);
      if (shape !== "house" && c > .7) line(Math.max(1, w * .22), `rgba(255,86,92,${((c - .7) * 1.5).toFixed(3)})`);
    }
  };

  const tick = now => {
    const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
    const moved = scrollY - lastY, dy = Math.abs(moved) > H ? 0 : moved; lastY = scrollY; clock = now;
    direct();
    const scene = pickScene();
    if (scene !== page) {
      page = scene; shape = scene.dataset.strips;
      // Off they go: every strip gets its own kick towards you.
      for (let i = 0; i < N; i++) { const z = (rnd[i] - .25) * 2600; vel[i * F + AZ] += z; vel[i * F + BZ] += z * (.6 + rnd[(i * 7) % N] * .8); }
      woke = now;
    }
    shapes[shape](page);
    const pinned = shape === "bill" || shape === "curtain";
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
    if (energy > 60 || moved || (shape === "letter" && !calm) || now - woke < 400) requestAnimationFrame(tick); else running = false;
  };
  const wake = () => { woke = performance.now(); if (!running) { running = true; last = woke; requestAnimationFrame(tick); } };

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    wake();
  };
  addEventListener("resize", size);
  addEventListener("scroll", wake, { passive: true });
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; if (shape === "letter" || shape === "house") wake(); }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; wake(); });
  // They start scattered in the dark, far away, and fly in.
  W = innerWidth; H = innerHeight;
  for (let i = 0; i < N; i++) {
    const x = (rnd[i] * 1.6 - .3) * W, o = i * F;
    cur.set([x, -H * rnd[(i * 3) % N], -900 * rnd[i], x, H * (1 + rnd[(i * 5) % N]), -900 * rnd[i], 4, 0, 0], o);
  }
  size();
  addEventListener("load", wake);
  document.fonts?.ready.then(wake);

  /* ---------- the code on the TV ---------- */
  const copy = $("#code-copy"), apk = $("#code-apk"), label = $("#code-label");
  $$("input[name=device]").forEach(i => i.addEventListener("change", () => {
    copy.dataset.copy = i.value; apk.href = i.dataset.apk; label.textContent = i.value;
    for (let k = 0; k < 49; k++) { vel[k * F + AZ] += 1500 * rnd[k]; vel[k * F + BZ] += 1500 * rnd[(k * 7) % N]; }
    wake();
  }));

  /* ---------- the video plays only while it is on screen ---------- */
  const video = $(".tv video");
  if (!calm) new IntersectionObserver(([e]) => { e.isIntersecting ? video.play().catch(() => {}) : video.pause(); }, { threshold: .3 }).observe(video);
  else video.controls = true;

  /* ---------- your seat, your ticket ---------- */
  const room = $(".house"), name = $("#ticket-name"), ticket = $(".ticket");
  const spot = i => ({ row: "ABCDEFGH"[Math.floor(i / COLS)], n: i % COLS + 1 });
  const es = () => document.documentElement.dataset.lang === "es";
  const sit = i => {
    seat.pick = i;
    const s = spot(i), film = films[(i * 3) % films.length];
    ticket.dataset.film = films.indexOf(film);
    $(".ticket-art").src = $("img", film).src;
    $(".ticket-film").replaceChildren(...$("h3", film).cloneNode(true).childNodes);
    $$(".t-row").forEach(e => e.textContent = s.row); $$(".t-seat").forEach(e => e.textContent = s.n);
    wake();
  };
  const nearest = e => {
    const r = room.getBoundingClientRect(); let best = -1, d = 1e9;
    for (let i = 0; i < N; i++) { if (taken(i)) continue; const s = seatAt(r, i), q = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (q < d) { d = q; best = i; } }
    return best;
  };
  room.addEventListener("pointermove", e => { seat.over = nearest(e); });
  room.addEventListener("pointerleave", () => { seat.over = -1; wake(); });
  room.addEventListener("click", e => sit(nearest(e)));
  $("#seat-any").addEventListener("click", () => { let i; do i = Math.floor(Math.random() * N); while (taken(i) || i === seat.pick); sit(i); });
  name.addEventListener("input", () => $(".t-name").textContent = name.value.trim() || "—");
  sit(seat.pick);

  $("#ticket-save").addEventListener("click", async () => {
    await document.fonts.load('100px "Bebas Neue"');
    const c = Object.assign(document.createElement("canvas"), { width: 1080, height: 1920 }), x = c.getContext("2d");
    const art = $(".ticket-art"), s = spot(seat.pick), film = films[ticket.dataset.film];
    await art.decode().catch(() => {});
    x.fillStyle = "#e50914"; x.fillRect(0, 0, 1080, 1920);
    const k = 1080 / art.naturalWidth; x.drawImage(art, 0, art.naturalHeight * .12, art.naturalWidth, 1300 / k, 0, 0, 1080, 1300);
    x.fillStyle = "#fff"; x.textBaseline = "alphabetic";
    const say = (t, px, X, Y, max = 960, face = '"Bebas Neue"') => { x.font = `${px}px ${face}`; x.fillText(t, X, Y, max); };
    say($(`h3 [lang=${es() ? "es" : "en"}]`, film).textContent.toUpperCase(), 150, 60, 1470);
    say(name.value.trim() || (es() ? "Tu nombre" : "Your name"), 64, 60, 1570, 960, "Inter");
    say(`${es() ? "FILA" : "ROW"} ${s.row}   ${es() ? "BUTACA" : "SEAT"} ${s.n}`, 130, 60, 1750);
    say("daoez.github.io", 40, 60, 1850, 960, "Inter");
    x.save(); x.translate(918, 1670); x.scale(.95, .95); x.fill(new Path2D("M0 0h34v200H0zM78 0h34v200H78zM0 179.6 78 0h34v20.4L34 200H0z")); x.restore();
    const blob = await new Promise(r => c.toBlob(r, "image/png")), file = new File([blob], "notflix-ticket.png", { type: "image/png" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return; }
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });

  /* ---------- the billboard: versions straight from GitHub ---------- */
  // The bold start of each bullet is its headline. Spanish begins at the first "Español" or "Novedades" heading.
  const highlights = body => {
    const out = { en: [], es: [] }; let lang = "en";
    for (const line of body.split("\n")) {
      if (/^#+ .*(Español|Novedades)/.test(line)) lang = "es";
      const m = line.match(/^- \*\*(.+?)\*\*/);
      if (m && out[lang].length < 4) out[lang].push(m[1].replace(/`/g, "").replace(/[:.,]$/, ""));
    }
    return out;
  };
  const post = (box, rel) => {
    const put = (k, v) => $$(`[data-r=${k}]`).filter(e => e.closest("[data-release]").dataset.release === box).forEach(v);
    const h = highlights(rel.body || "");
    put("name", e => e.textContent = rel.tag_name.replace(/^v/, "").replace(/\.0-beta\./, " beta "));
    put("date", e => { e.dateTime = rel.published_at; e.textContent = new Date(rel.published_at).toLocaleDateString(e.closest("[lang]").lang, { day: "numeric", month: "long" }); });
    if (h.en.length && h.es.length) put("list", ul => ul.replaceChildren(...["en", "es"].flatMap(lang => h[lang].map(t => Object.assign(document.createElement("li"), { lang, textContent: t })))));
    put("notes", a => a.href = rel.html_url);
    $$(`[data-release=${box}] [data-asset]`).forEach(a => { const f = rel.assets.find(x => x.name === a.dataset.asset); a.hidden = !f; if (f) a.href = f.browser_download_url; });
    $$(`[data-release=${box}]`).forEach(e => e.hidden = false);
  };
  fetch("https://api.github.com/repos/DaoeZ/notflix/releases?per_page=12").then(r => r.ok ? r.json() : []).then(list => {
    const stable = list.find(r => !r.prerelease && !r.draft), beta = list.find(r => r.prerelease && !r.draft);
    if (stable) post("stable", stable);
    if (beta && (!stable || beta.published_at > stable.published_at)) post("beta", beta);
    wake();
  }).catch(() => {});
})();
