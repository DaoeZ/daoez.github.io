// Notflix site: language switch, community links, copy buttons, the current version, entrances.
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

  // Community addresses. Empty means the link stays hidden everywhere on the site.
  const LINKS = { discord: "https://discord.gg/dewjycRdGS", donate: "", web: "https://daoez-stream.vercel.app/" };
  $$("[data-link]").forEach(a => {
    const url = LINKS[a.dataset.link];
    if (!url) return;
    a.href = url; a.hidden = false;
    if (a.parentElement.matches("li")) a.parentElement.hidden = false;
  });

  // Notflix Server downloads: the folder that holds the files, ending in "/". Empty means the page says it isn't out yet.
  const SERVER = "https://github.com/DaoeZ/notflix-server/releases/latest/download/";
  if (SERVER) {
    $$("[data-server]").forEach(a => a.href = SERVER + a.dataset.server);
    $$("[data-server-out]").forEach(e => e.hidden = false);
    $$("[data-server-soon]").forEach(e => e.hidden = true);
  }

  // Copy buttons: data-copy holds the text.
  $$("[data-copy]").forEach(btn => btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      $$(".copied", btn).forEach(s => s.hidden = false);
      $$(".to-copy", btn).forEach(s => s.hidden = true);
      setTimeout(() => { $$(".copied", btn).forEach(s => s.hidden = true); $$(".to-copy", btn).forEach(s => s.hidden = false); }, 1600);
    } catch (_) {}
  }));

  // Latest version from GitHub, so the page never shows an old number.
  const versions = $$("[data-version]");
  if (versions.length) {
    fetch("https://api.github.com/repos/DaoeZ/notflix/releases/latest")
      .then(r => r.ok ? r.json() : null)
      .then(j => { if (j && /^v?\d+(\.\d+)+$/.test(j.tag_name)) versions.forEach(v => v.textContent = j.tag_name.replace(/^v/, "")); })
      .catch(() => {});
  }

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
  }
})();
