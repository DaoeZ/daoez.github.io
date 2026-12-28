// Notflix home: the shapes only this page has, the film programme, the seats and the billboard.
(() => {
  const S = Strips, { $, $$, calm, clamp, N, rnd, put, curtain, frame, wake } = S;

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

  Object.assign(S.shapes, {
    frames: el => { frame($(".tv", el).getBoundingClientRect(), 28, 14, 0, S.W < 700 ? 4 : 7, 5); frame($(".phone", el).getBoundingClientRect(), 6, 12, 84, S.W < 700 ? 4 : 6, 4); },
    screen: el => frame($(".screen", el).getBoundingClientRect(), 44, 16, 0, S.W < 700 ? 4 : 7, 5),
    lightbox: el => frame($(".lightbox", el).getBoundingClientRect(), 44, 16, 0, S.W < 700 ? 6 : 12, S.W < 700 ? 3 : 6),
    house: el => house($(".house", el).getBoundingClientRect()),
    bill: () => curtain(calm ? 1 : billOpen()),
  });
  S.pinned.add("bill");
  S.touch.add("house");

  /* ---------- the film programme, pinned while you scroll ---------- */
  const bill = $(".bill"), films = $$(".film"), title = $(".bill-title");
  const OPEN = 1.15, STEP = .62; // screens of scroll: curtain, then each film
  const past = () => -bill.getBoundingClientRect().top / S.H;
  const ease = t => t * t * (3 - 2 * t);
  const billOpen = () => ease(clamp((past() - .35) / (OPEN - .35), 0, 1));
  if (!calm) bill.style.height = `${(1 + OPEN + STEP * (films.length - 1) + .5) * 100}vh`;
  let onStage = -1;
  const stage = $(".films");
  S.before = () => {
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
    const stable = list.find(r => !r.prerelease && !r.draft), beta = list.find(r => r.prerelease && !r.draft && /^v?\d/.test(r.tag_name)); // not the Apple TV betas (tvos-…)
    if (stable) post("stable", stable);
    if (beta && (!stable || beta.published_at > stable.published_at)) post("beta", beta);
    wake();
  }).catch(() => {});
})();
