(() => {
  "use strict";

  const CFG = window.SITE_CONFIG || {};
  const USER = CFG.user || "senzukisu";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const LANG_COLORS = {
    Rust: "#e2733a", JavaScript: "#f0d64a", TypeScript: "#4a8fe0", Lua: "#5a6fd6",
    Python: "#5ea3d8", HTML: "#e8603c", CSS: "#7b5cd6", "C++": "#e0507a", C: "#9a9a9a", Go: "#4fc3d0",
  };

  let repos = [];
  let filterLang = "All";
  let query = "";

  /* ---------- small helpers ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ago = (iso) => {
    if (!iso) return "";
    const d = (Date.now() - new Date(iso).getTime()) / 864e5;
    if (d < 1) return "today";
    if (d < 2) return "yesterday";
    if (d < 30) return `${Math.floor(d)} days ago`;
    if (d < 365) return `${Math.floor(d / 30)} mo ago`;
    return `${Math.floor(d / 365)} y ago`;
  };
  const toast = (msg) => {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("is-on"), 2200);
  };
  const storage = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  };

  /* ---------- data: GitHub API + config ---------- */
  const normalizeApi = (r) => ({
    name: r.name,
    url: r.html_url,
    description: r.description || "",
    language: r.language || "",
    stars: r.stargazers_count || 0,
    forks: r.forks_count || 0,
    updated: r.pushed_at || r.updated_at,
    topics: r.topics || [],
    homepage: r.homepage || "",
    release: "",
  });

  async function fetchRepos() {
    const cacheKey = `szk-repos-${USER}`;
    const cached = storage.get(cacheKey);
    if (cached && Date.now() - cached.at < 60 * 60 * 1000) return { list: cached.list, source: "cache" };

    const res = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner&sort=pushed`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const raw = await res.json();
    const exclude = new Set((CFG.exclude || []).map((s) => s.toLowerCase()));
    let list = raw.filter((r) => !r.private && !r.fork && !r.archived && !exclude.has(r.name.toLowerCase())).map(normalizeApi);

    // latest release tag for each repo (small number of repos, so this is cheap)
    await Promise.all(list.map(async (r) => {
      try {
        const rel = await fetch(`https://api.github.com/repos/${USER}/${r.name}/releases/latest`);
        if (rel.ok) r.release = (await rel.json()).tag_name || "";
      } catch { /* no release */ }
    }));

    storage.set(cacheKey, { at: Date.now(), list });
    return { list, source: "live" };
  }

  function withFallback() {
    return (CFG.fallback || []).map((r) => ({ ...r, url: `https://github.com/${USER}/${r.name}` }));
  }

  function finalize(list) {
    const pinned = (CFG.pinned || []).map((s) => s.toLowerCase());
    const extra = (CFG.extra || []).map((e) => ({
      name: e.name, url: e.url, description: e.description || "", language: e.language || "",
      topics: e.topics || [], homepage: e.homepage || "", stars: e.stars ?? null, forks: e.forks ?? null,
      updated: e.updated || "", release: e.release || "", extra: true,
    }));
    const all = [...list, ...extra].map((r) => ({ ...r, featured: pinned.includes(r.name.toLowerCase()) }));
    all.sort((a, b) => {
      const pa = pinned.indexOf(a.name.toLowerCase()), pb = pinned.indexOf(b.name.toLowerCase());
      if (pa !== -1 || pb !== -1) return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
      return new Date(b.updated || 0) - new Date(a.updated || 0);
    });
    return all;
  }

  /* ---------- render ---------- */
  function renderFilters() {
    const langs = ["All", ...new Set(repos.map((r) => r.language).filter(Boolean))];
    const box = $("#langFilters");
    box.innerHTML = langs.map((l) =>
      `<button type="button" class="chip" aria-pressed="${l === filterLang}" data-lang="${esc(l)}">` +
      (l !== "All" ? `<i class="dot" style="--c:${LANG_COLORS[l] || "#bfa47c"}"></i> ` : "") + `${esc(l)}</button>`
    ).join("");
  }

  function card(r, i) {
    const color = LANG_COLORS[r.language] || "#bfa47c";
    const topics = (r.topics || []).slice(0, 5).map((t) => `<span>#${esc(t)}</span>`).join("");
    const meta = [
      r.language ? `<span><i class="dot" style="--c:${color}"></i>${esc(r.language)}</span>` : "",
      r.stars != null ? `<span title="Stars"><svg><use href="#i-star"/></svg>${r.stars}</span>` : "",
      r.forks != null ? `<span title="Forks"><svg><use href="#i-fork"/></svg>${r.forks}</span>` : "",
      r.release ? `<span title="Latest release"><svg><use href="#i-tag"/></svg>${esc(r.release)}</span>` : "",
      r.updated ? `<span title="Last push">${ago(r.updated)}</span>` : "",
    ].join("");
    const dl = r.release ? `<a class="px-btn px-btn--brass" href="${esc(r.url)}/releases/latest" target="_blank" rel="noopener">Download</a>` : "";
    const site = (CFG.websites || {})[r.name.toLowerCase()] || (r.homepage && !r.homepage.includes("/releases") ? r.homepage : "");
    const home = site ? `<a class="px-btn" href="${esc(site)}">Website</a>` : "";
    return `
      <article class="card reveal" style="transition-delay:${Math.min(i, 6) * 60}ms">
        <div class="card__glare"></div>
        <div class="card__top">
          <h3 class="card__name"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.name)}</a></h3>
          ${r.featured ? '<span class="badge">featured</span>' : ""}
        </div>
        <p class="card__desc">${esc(r.description) || "<i>No description yet.</i>"}</p>
        ${topics ? `<div class="card__topics">${topics}</div>` : ""}
        <div class="card__meta">${meta}</div>
        <div class="card__actions">
          <a class="px-btn" href="${esc(r.url)}" target="_blank" rel="noopener"><svg><use href="#i-github"/></svg> Code</a>
          ${dl}${home}
        </div>
      </article>`;
  }

  function renderGrid() {
    const q = query.trim().toLowerCase();
    const list = repos.filter((r) =>
      (filterLang === "All" || r.language === filterLang) &&
      (!q || [r.name, r.description, ...(r.topics || [])].join(" ").toLowerCase().includes(q))
    );
    const grid = $("#grid");
    grid.innerHTML = list.length ? list.map(card).join("") : `<p class="empty">Nothing here. Try another search.</p>`;
    observeReveals();
    bindTilt();
  }

  function renderFacts() {
    $("#factRepos").textContent = repos.filter((r) => !r.extra).length;
    $("#factStars").textContent = repos.reduce((s, r) => s + (r.stars || 0), 0) + " ★";
  }

  async function loadProjects() {
    let source = "live";
    try {
      const { list, source: s } = await fetchRepos();
      source = s;
      repos = finalize(list);
    } catch (e) {
      source = "offline";
      repos = finalize(withFallback());
    }
    renderFilters();
    renderGrid();
    renderFacts();
    $("#sourceNote").textContent =
      source === "offline" ? "GitHub didn't answer, so this is a saved copy." :
      `Pulled from GitHub${source === "cache" ? " (cached for an hour)" : ""}. New public repos show up here on their own.`;
  }

  /* ---------- filters & search ---------- */
  $("#langFilters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (!b) return;
    filterLang = b.dataset.lang;
    renderFilters();
    renderGrid();
  });
  $("#search").addEventListener("input", (e) => { query = e.target.value; renderGrid(); });

  /* ---------- card tilt + glare ---------- */
  function bindTilt() {
    if (reduced || matchMedia("(hover: none)").matches) return;
    $$(".card").forEach((c) => {
      c.onmousemove = (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--mx", `${x * 100}%`);
        c.style.setProperty("--my", `${y * 100}%`);
        c.style.transform = `perspective(700px) rotateX(${(0.5 - y) * 6}deg) rotateY(${(x - 0.5) * 6}deg) translateY(-4px)`;
      };
      c.onmouseleave = () => { c.style.transform = ""; };
    });
  }

  /* ---------- reveal on scroll ---------- */
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); } });
  }, { threshold: 0.15 }) : null;
  function observeReveals() {
    $$(".reveal:not(.is-visible)").forEach((el) => (io ? io.observe(el) : el.classList.add("is-visible")));
  }

  /* ---------- nav: solid after hero, hide on scroll down, active link ---------- */
  const nav = $("#nav");
  let lastY = 0;
  addEventListener("scroll", () => {
    const y = scrollY;
    nav.classList.toggle("is-solid", y > 40);
    nav.classList.toggle("is-hidden", y > 300 && y > lastY + 4);
    if (y < lastY) nav.classList.remove("is-hidden");
    lastY = y;
    $("#toTop").classList.toggle("is-on", y > innerHeight);
    // parallax on hero image
    if (!reduced && y < innerHeight) $("#heroBg").style.transform = `translateY(${y * 0.25}px)`;
  }, { passive: true });

  const sections = $$("main section[id]");
  const navIo = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) $$(".nav__links a").forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${en.target.id}`));
    });
  }, { rootMargin: "-45% 0px -50% 0px" }) : null;
  sections.forEach((s) => navIo && navIo.observe(s));

  const burger = $("#burger");
  const setMenu = (open) => { nav.classList.toggle("is-open", open); burger.setAttribute("aria-expanded", String(open)); burger.textContent = open ? "✕" : "☰"; };
  burger.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  $$(".nav__links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  $("#toTop").addEventListener("click", () => scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }));

  /* ---------- theme (dusk / night) ---------- */
  const themeBtn = $("#themeBtn");
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    themeBtn.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><use href="#i-${t === "night" ? "sun" : "moon"}"/></svg>`;
    themeBtn.setAttribute("aria-label", t === "night" ? "Switch to dusk" : "Switch to night");
    storage.set("szk-theme", t);
  }
  setTheme(storage.get("szk-theme") || "dusk");
  themeBtn.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "night" ? "dusk" : "night"));

  /* ---------- CRT typewriter ---------- */
  const crtLines = [
    "> whoami",
    "senzuki",
    "> cat langs.txt",
    "rust, javascript",
    "> ls ~/projects",
    "mizu/  kagero/",
    "> echo $STATUS",
    "building stuff, as usual",
  ];
  async function typeCrt() {
    const el = $("#crtText");
    if (reduced) { el.textContent = crtLines.join("\n"); return; }
    for (const line of crtLines) {
      const isCmd = line.startsWith(">");
      for (const ch of line) {
        el.textContent += ch;
        await new Promise((r) => setTimeout(r, isCmd ? 55 + Math.random() * 60 : 14));
      }
      el.textContent += "\n";
      await new Promise((r) => setTimeout(r, isCmd ? 260 : 420));
    }
  }
  const crt = $(".crt");
  if (io) {
    const crtIo = new IntersectionObserver((en) => { if (en[0].isIntersecting) { crtIo.disconnect(); typeCrt(); } }, { threshold: 0.4 });
    crtIo.observe(crt);
  } else typeCrt();

  /* ---------- fireflies / dust in the hero ---------- */
  function fireflies() {
    const cv = $("#fireflies");
    const ctx = cv.getContext("2d");
    let w, h, dots = [];
    const PX = 3;
    const resize = () => {
      w = cv.width = Math.floor(cv.offsetWidth / PX);
      h = cv.height = Math.floor(cv.offsetHeight / PX);
      cv.style.imageRendering = "pixelated";
      const n = Math.min(70, Math.floor((w * h) / 900));
      dots = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.15, vy: -0.05 - Math.random() * 0.12,
        p: Math.random() * Math.PI * 2, s: Math.random() < 0.2 ? 2 : 1,
      }));
    };
    resize();
    addEventListener("resize", resize);
    let visible = true;
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(cv);
    const tick = () => {
      if (visible) {
        ctx.clearRect(0, 0, w, h);
        const night = document.documentElement.dataset.theme === "night";
        for (const d of dots) {
          d.x += d.vx + Math.sin(d.p) * 0.05; d.y += d.vy; d.p += 0.03;
          if (d.y < -2) { d.y = h + 2; d.x = Math.random() * w; }
          if (d.x < -2) d.x = w; if (d.x > w + 2) d.x = 0;
          const a = 0.35 + Math.sin(d.p * 1.7) * 0.35;
          ctx.fillStyle = night ? `rgba(190,240,120,${a})` : `rgba(255,214,130,${a})`;
          ctx.fillRect(Math.round(d.x), Math.round(d.y), d.s, d.s);
        }
      }
      requestAnimationFrame(tick);
    };
    tick();
  }
  if (!reduced) fireflies();

  /* ---------- airships ---------- */
  function launchAirship(opts = {}) {
    const box = $("#airships");
    const el = document.createElement("div");
    el.className = "airship";
    const scale = opts.scale || 0.6 + Math.random() * 0.8;
    const top = opts.top ?? 8 + Math.random() * 40;
    const dur = opts.dur || 38 + Math.random() * 30;
    el.style.top = `${top}%`;
    el.style.width = `${96 * scale}px`;
    el.style.height = `${48 * scale}px`;
    el.style.opacity = 0.55 + scale * 0.35;
    el.style.animationDuration = `${dur}s`;
    el.innerHTML = `<svg viewBox="0 0 48 24"><use href="#i-airship"/></svg>`;
    el.addEventListener("animationend", () => el.remove());
    box.appendChild(el);
  }
  if (!reduced) {
    launchAirship({ top: 18, scale: 1.1, dur: 45 });
    setTimeout(() => launchAirship({ top: 34, scale: 0.7, dur: 60 }), 6000);
    setInterval(() => { if (scrollY < innerHeight && $$(".airship").length < 4) launchAirship(); }, 14000);
  }

  /* ---------- terminal ---------- */
  const out = $("#termOut");
  const input = $("#termInput");
  const history = [];
  let hIdx = 0;
  const print = (html, cls = "") => {
    const div = document.createElement("div");
    if (cls) div.className = cls;
    div.innerHTML = html;
    out.appendChild(div);
    out.scrollTop = out.scrollHeight;
  };

  const COMMANDS = {
    help: () => [
      "commands:",
      "  about        who I am",
      "  langs        what I write in",
      "  projects     list my repos",
      "  open <name>  open a repo on GitHub",
      "  github       my GitHub profile",
      "  theme        switch dusk / night",
      "  airship      call an airship",
      "  date         what time is it",
      "  clear        clean the screen",
    ].join("\n"),
    about: () => "Senzuki. I write Rust and JavaScript, mostly Windows desktop apps.\nRight now: Mizu (browser) and Kagero (pixel-art editor).",
    whoami: () => "senzuki",
    langs: () => "rust        ████████████████████  main\njavascript  ████████████████░░░░  a lot",
    projects: () => repos.length
      ? repos.map((r) => `${r.name.padEnd(12)} ${r.language ? `[${r.language}]` : ""} ${r.stars != null ? `★${r.stars}` : ""}`).join("\n") + "\n\ntype: open <name>"
      : "still loading, try again in a sec",
    ls: () => COMMANDS.projects(),
    open: (arg) => {
      const r = repos.find((x) => x.name.toLowerCase() === (arg || "").toLowerCase());
      if (!r) return { err: `no repo called "${esc(arg || "")}". try: projects` };
      window.open(r.url, "_blank", "noopener");
      return `opening ${esc(r.name)}…`;
    },
    github: () => { window.open(`https://github.com/${USER}`, "_blank", "noopener"); return "opening github.com/" + USER; },
    theme: () => { themeBtn.click(); return `theme: ${document.documentElement.dataset.theme}`; },
    airship: () => { if (reduced) return "airships are grounded (reduced motion is on)"; launchAirship({ top: 20 + Math.random() * 30, scale: 1.2, dur: 22 }); scrollTo({ top: 0, behavior: "smooth" }); return "🎈 airship dispatched. look up!"; },
    date: () => new Date().toString(),
    sudo: () => ({ err: "nice try." }),
    rm: () => ({ err: "no." }),
    hello: () => "hey :)",
    hi: () => "hey :)",
    clear: () => { out.innerHTML = ""; return null; },
    exit: () => "you can't leave, the airship already left",
  };

  function run(line) {
    const [cmd, ...rest] = line.trim().split(/\s+/);
    if (!cmd) return;
    print(`&gt; ${esc(line)}`, "cmd");
    const fn = COMMANDS[cmd.toLowerCase()];
    if (!fn) { print(`command not found: ${esc(cmd)}. type help`, "err"); return; }
    const res = fn(rest.join(" "));
    if (res == null) return;
    if (typeof res === "object" && res.err) print(res.err, "err");
    else print(esc(res).replace(/(github\.com\/\S+)/, '<a href="https://$1" target="_blank" rel="noopener">$1</a>'));
  }

  print("brass-city shell v1.0 — type <span class='cmd'>help</span> to look around");
  $("#termForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value;
    if (v.trim()) { history.push(v); hIdx = history.length; }
    run(v);
    input.value = "";
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && history.length) { hIdx = Math.max(0, hIdx - 1); input.value = history[hIdx]; e.preventDefault(); }
    if (e.key === "ArrowDown" && history.length) { hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ""; e.preventDefault(); }
    if (e.key === "Tab") {
      e.preventDefault();
      const v = input.value.toLowerCase();
      const parts = v.split(" ");
      if (parts.length === 1) {
        const m = Object.keys(COMMANDS).filter((c) => c.startsWith(v));
        if (m.length === 1) input.value = m[0] + " ";
      } else if (parts[0] === "open") {
        const m = repos.map((r) => r.name).filter((n) => n.toLowerCase().startsWith(parts[1]));
        if (m.length === 1) input.value = "open " + m[0];
      }
    }
  });
  $(".term").addEventListener("click", () => input.focus());

  /* ---------- konami code ---------- */
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let kPos = 0;
  addEventListener("keydown", (e) => {
    if (e.target === input || e.target.matches("input")) return;
    kPos = e.key.toLowerCase() === KONAMI[kPos].toLowerCase() ? kPos + 1 : (e.key === KONAMI[0] ? 1 : 0);
    if (kPos === KONAMI.length) {
      kPos = 0;
      toast("airship parade! 🎈");
      $("#sign").classList.add("shake");
      setTimeout(() => $("#sign").classList.remove("shake"), 900);
      scrollTo({ top: 0, behavior: "smooth" });
      if (!reduced) for (let i = 0; i < 7; i++) setTimeout(() => launchAirship({ top: 6 + i * 7, scale: 0.6 + Math.random() * 0.9, dur: 14 + Math.random() * 8 }), i * 350);
    }
  });

  /* ---------- misc ---------- */
  $("#year").textContent = new Date().getFullYear();
  observeReveals();
  loadProjects();
})();
