// Notflix site: language switch, the code board, the lit row, the programme, the FAQ drawer, entrances.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  // Language: the inline head script already chose one; the buttons change it.
  const setLang = lang => {
    root.dataset.lang = lang;
    root.lang = lang;
    try { localStorage.setItem("lang", lang); } catch (_) {}
    $$(".lang button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    const title = document.querySelector(`meta[name="title-${lang}"]`);
    if (title) document.title = title.content;
    $$("[data-ph-en]").forEach(i => i.placeholder = i.dataset[lang === "es" ? "phEs" : "phEn"]);
  };
  $$(".lang button").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
  setLang(root.dataset.lang || "en");

  // Copy buttons: data-copy holds the text.
  $$("[data-copy]").forEach(btn => btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      $$(".copied", btn).forEach(s => s.hidden = false);
      $$(".to-copy", btn).forEach(s => s.hidden = true);
      setTimeout(() => { $$(".copied", btn).forEach(s => s.hidden = true); $$(".to-copy", btn).forEach(s => s.hidden = false); }, 1600);
    } catch (_) {}
  }));

  // The code board: pick a device, the marquee letters change.
  const board = $("#board");
  if (board) {
    const tiles = $$(".tile", board);
    const apk = $("#board-apk");
    const copy = $("#board-copy");
    const show = input => {
      const code = input.value;
      tiles.forEach((t, i) => { t.textContent = code[i]; t.classList.remove("flip"); void t.offsetWidth; t.style.animationDelay = `${i * 45}ms`; t.classList.add("flip"); });
      apk.href = input.dataset.apk;
      copy.dataset.copy = code;
      $("#board-label").textContent = code.replace(/(\d{3})(\d{4})/, "$1 $2");
    };
    $$("input[name=device]", board).forEach(i => i.addEventListener("change", () => show(i)));
  }

  // Latest version from GitHub, so the page never shows an old number.
  const versions = $$("[data-version]");
  if (versions.length) {
    fetch("https://api.github.com/repos/DaoeZ/notflix/releases/latest")
      .then(r => r.ok ? r.json() : null)
      .then(j => { if (j && /^v?\d+(\.\d+)+$/.test(j.tag_name)) versions.forEach(v => v.textContent = j.tag_name.replace(/^v/, "")); })
      .catch(() => {});
  }

  // The lit row: the panel in the centre is lit; arrows move it.
  const shots = $(".shots");
  if (shots) {
    const items = $$(".shot", shots);
    const light = () => {
      const mid = shots.getBoundingClientRect().left + shots.clientWidth / 2;
      let best = items[0], d = Infinity;
      items.forEach(it => { const r = it.getBoundingClientRect(); const dd = Math.abs(r.left + r.width / 2 - mid); if (dd < d) { d = dd; best = it; } });
      items.forEach(it => it.classList.toggle("is-lit", it === best));
    };
    shots.addEventListener("scroll", () => requestAnimationFrame(light), { passive: true });
    window.addEventListener("resize", light);
    light();
    $$(".row-nav button").forEach(b => b.addEventListener("click", () => {
      const lit = items.findIndex(i => i.classList.contains("is-lit"));
      const next = items[Math.max(0, Math.min(items.length - 1, lit + Number(b.dataset.dir)))];
      next.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }));
  }

  // The programme: type to filter, choose a row to read it.
  const prog = $(".programme");
  if (prog) {
    const rows = $$(".prog-list li", prog);
    const select = li => rows.forEach(r => { r.classList.toggle("is-on", r === li); $("button", r).setAttribute("aria-expanded", String(r === li)); });
    rows.forEach(li => {
      const b = $("button", li);
      b.addEventListener("click", () => select(li));
      b.addEventListener("mouseenter", () => { if (matchMedia("(hover: hover)").matches) select(li); });
    });
    const empty = $(".prog-empty", prog);
    $("input", prog).addEventListener("input", e => {
      const q = e.target.value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      let first = null;
      rows.forEach(li => { const hit = !q || li.textContent.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q); li.hidden = !hit; if (hit && !first) first = li; });
      empty.hidden = !!first;
      if (first) select(first);
    });
  }

  // FAQ drawer: one card open at a time.
  const cards = $$(".card");
  cards.forEach(card => $("button", card).addEventListener("click", () => cards.forEach(c => {
    const open = c === card;
    c.classList.toggle("is-open", open);
    $("button", c).setAttribute("aria-expanded", String(open));
  })));

  // Entrances: each section's parts rise once, in order.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    const groups = $$("[data-rise]");
    groups.forEach(g => $$(":scope > *", g).forEach((el, i) => { el.classList.add("will-rise"); el.style.setProperty("--d", `${i * 75}ms`); }));
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      $$(":scope > .will-rise", e.target).forEach(el => el.classList.add("rise"));
      e.target.classList.add("rise-in");
      io.unobserve(e.target);
    }), { threshold: .12, rootMargin: "0px 0px -8% 0px" });
    groups.forEach(g => io.observe(g));
    $$(".together").forEach(t => io.observe(t));
  }
})();
