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
      };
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
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "night" ? "dusk" : "night";
    if (reduced) return setTheme(next);
    const w = document.createElement("div");
    w.className = "wipe";
    w.innerHTML = Array.from({ length: 12 }, (_, n) => `<i style="--n:${n}"></i>`).join("");
    document.body.appendChild(w);
    setTimeout(() => setTheme(next), 350);
    setTimeout(() => w.remove(), 1100);
  });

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
  const termEl = $("#term");
  const history = [];
  let hIdx = 0;
  let game = null; // active mini-game, gets every line typed while it runs
  const pageStart = Date.now();
  const sleep = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
  const print = (html, cls = "") => {
    const div = document.createElement("div");
    if (cls) div.className = cls;
    div.innerHTML = html;
    out.appendChild(div);
    out.scrollTop = out.scrollHeight;
    return div;
  };
  // prints line by line, like an old machine
  async function slowPrint(lines, cls = "", gap = 70) {
    for (const l of lines) { print(l, cls); await sleep(gap); }
  }

  const FORTUNES = [
    "the borrow checker is not angry with you. it is disappointed.",
    "it works on my machine. ship the machine.",
    "there are 2 hard things: cache invalidation, naming things and off-by-one errors.",
    "a gear that doesn't turn is just jewelry.",
    "unsafe {} is a promise you make to your future self. keep it.",
    "every airship starts as a balloon someone refused to give up on.",
    "the fastest code is the code you didn't write.",
    "rewrite it in rust? it already is.",
    "steam pressure nominal. coffee pressure: low.",
    "git commit -m \"final\" && git commit -m \"final final\"",
  ];

  const GEAR = [
    "   ▄█▄ ▄█▄   ",
    " ▄███████▄█  ",
    " ▀██▀   ▀██▀ ",
    " ███     ███ ",
    " ▄██▄   ▄██▄ ",
    "  █▀███████▀ ",
    "   ▀█▀ ▀█▀   ",
  ];

  function neofetch() {
    const up = Math.floor((Date.now() - pageStart) / 1000);
    const info = [
      `<span class="warn">senzuki</span>@<span class="warn">brass-city</span>`,
      "─────────────────────",
      `<span class="warn">OS</span>      BrassOS 1.0 (steam edition)`,
      `<span class="warn">Shell</span>   brass-sh`,
      `<span class="warn">Langs</span>   Rust, JavaScript`,
      `<span class="warn">Builds</span>  ${repos.filter((r) => !r.extra).map((r) => r.name).join(", ") || "loading…"}`,
      `<span class="warn">Stars</span>   ${repos.reduce((s, r) => s + (r.stars || 0), 0)}`,
      `<span class="warn">Theme</span>   ${document.documentElement.dataset.theme}`,
      `<span class="warn">Uptime</span>  ${up}s on this page`,
    ];
    return { html: `<div class="neo"><div class="art">${esc(GEAR.join("\n"))}</div><div>${info.join("\n")}</div></div>` };
  }

  function airsay(text) {
    const t = (text || "hello from the sky").slice(0, 40);
    const line = "─".repeat(t.length + 2);
    return [
      ` ┌${line}┐`, ` │ ${t} │`, ` └${line}┘`, "      \\",
      "        ___________________", "   ____/                   \\____",
      "  <____  ~~~~~~~~~~~~~~~~~~  ____>", "       \\___________________/", "             |_|_|_|",
    ].join("\n");
  }

  // a tiny game: keep the airship's steam pressure in the green
  function startGame() {
    let pressure = 50, turns = 0;
    const bar = () => {
      const n = Math.round(pressure / 5);
      const zone = pressure < 30 ? "warn" : pressure > 80 ? "err" : "ok";
      return `<span class="${zone}">[${"█".repeat(n)}${"░".repeat(20 - n)}] ${pressure}%</span>`;
    };
    print("STEAM PRESSURE — keep it between 30% and 80% for 8 turns.", "warn");
    print("type <span class='cmd'>up</span> (add coal), <span class='cmd'>down</span> (open valve) or <span class='cmd'>quit</span>");
    print(bar());
    game = (cmd) => {
      if (cmd === "quit") { game = null; return print("game over. the engine sighs.", "warn"); }
      if (cmd !== "up" && cmd !== "down") return print("up, down or quit", "err");
      pressure += cmd === "up" ? 12 + Math.floor(Math.random() * 10) : -(12 + Math.floor(Math.random() * 10));
      pressure += Math.floor(Math.random() * 15) - 7; // the engine has a mind of its own
      pressure = Math.max(0, Math.min(100, pressure));
      turns++;
      print(bar());
      if (pressure > 80) { game = null; print("💥 BOOM. too much pressure. type game to try again.", "err"); $("#sign").classList.add("shake"); setTimeout(() => $("#sign").classList.remove("shake"), 900); return; }
      if (pressure < 30) { game = null; print("the engine stalled. the airship drifts away. type game to try again.", "err"); return; }
      if (turns >= 8) {
        game = null;
        print("✔ you kept her flying. honorary engineer of brass-city.", "ok");
        if (!reduced) launchAirship({ top: 25, scale: 1.3, dur: 20 });
      }
    };
  }

  const COMMANDS = {
    help: () => [
      "commands:",
      "  about           who I am",
      "  neofetch        system info, brass edition",
      "  projects        list my repos",
      "  open <name>     open a repo on GitHub",
      "  stats           live numbers from GitHub",
      "  fortune         a bit of wisdom",
      "  np              what I'm listening to",
      "  airsay <text>   an airship says something",
      "  game            keep the steam engine alive",
      "  theme           switch dusk / night",
      "  airship         call an airship",
      "  history         what you typed",
      "  clear           clean the screen",
    ].join("\n"),
    about: () => "Senzuki. I write Rust and JavaScript, mostly Windows desktop apps.\nRight now: Mizu (browser) and Kagero (pixel-art editor).",
    whoami: () => "senzuki",
    neofetch,
    langs: () => "rust        ████████████████████  main\njavascript  ████████████████░░░░  a lot",
    projects: () => repos.length
      ? repos.map((r) => `${r.name.padEnd(12)} ${r.language ? `[${r.language}]` : ""} ${r.stars != null ? `★${r.stars}` : ""}`).join("\n") + "\n\ntype: open <name>"
      : "still loading, try again in a sec",
    ls: () => "about.txt  langs.txt  projects/  secrets/",
    cat: (f) => ({ "about.txt": COMMANDS.about(), "langs.txt": "rust, javascript", "secrets/": { err: "cat: secrets/: is a directory (and also no)" } }[f] || { err: `cat: ${esc(f || "")}: no such file` }),
    cd: (d) => (d === "secrets" || d === "secrets/" ? { err: "permission denied. the gears are watching." } : d === "projects" || d === "projects/" ? COMMANDS.projects() : "you're already where you need to be"),
    open: (arg) => {
      const r = repos.find((x) => x.name.toLowerCase() === (arg || "").toLowerCase());
      if (!r) return { err: `no repo called "${esc(arg || "")}". try: projects` };
      window.open(r.url, "_blank", "noopener");
      return `opening ${esc(r.name)}…`;
    },
    stats: async () => {
      const line = print("fetching from github…", "warn");
      try {
        const u = await fetch(`https://api.github.com/users/${USER}`).then((r) => { if (!r.ok) throw 0; return r.json(); });
        line.remove();
        return [
          `public repos  ${u.public_repos}`,
          `followers     ${u.followers}`,
          `stars         ${repos.reduce((s, r) => s + (r.stars || 0), 0)}`,
          `on github     since ${new Date(u.created_at).getFullYear()}`,
          ...repos.filter((r) => r.release).map((r) => `${(r.name + " latest").padEnd(14)}${r.release}`),
        ].join("\n");
      } catch { line.remove(); return { err: "github didn't answer. rate limit, probably. try later." }; }
    },
    fortune: () => FORTUNES[Math.floor(Math.random() * FORTUNES.length)],
    np: () => np.data ? `♪ ${np.data.song}
  ${np.data.artist.replace(/;/g, ",")}` : "nothing playing right now. the gramophone is quiet.",
    airsay: (t) => airsay(t),
    game: () => { startGame(); return null; },
    github: () => { window.open(`https://github.com/${USER}`, "_blank", "noopener"); return "opening github.com/" + USER; },
    theme: () => { themeBtn.click(); return `theme: ${document.documentElement.dataset.theme === "night" ? "dusk" : "night"}`; },
    airship: () => { if (reduced) return "airships are grounded (reduced motion is on)"; launchAirship({ top: 20 + Math.random() * 30, scale: 1.2, dur: 22 }); scrollTo({ top: 0, behavior: "smooth" }); return "🎈 airship dispatched. look up!"; },
    history: () => history.length ? history.map((h, i) => `${String(i + 1).padStart(3)}  ${h}`).join("\n") : "nothing yet",
    uptime: () => `up ${Math.floor((Date.now() - pageStart) / 1000)}s. the gears never stop.`,
    date: () => new Date().toString(),
    sudo: () => ({ err: "nice try." }),
    rm: () => ({ err: "no." }),
    hello: () => "hey :)",
    hi: () => "hey :)",
    clear: () => { out.innerHTML = ""; return null; },
    exit: () => "you can't leave, the airship already left",
  };

  async function run(line) {
    const trimmed = line.trim();
    if (!trimmed) return;
    print(`&gt; ${esc(line)}`, "cmd");
    if (game) { game(trimmed.toLowerCase()); return; }
    const [cmd, ...rest] = trimmed.split(/\s+/);
    const fn = COMMANDS[cmd.toLowerCase()];
    if (!fn) { print(`command not found: ${esc(cmd)}. type help`, "err"); return; }
    const res = await fn(rest.join(" "));
    if (res == null) return;
    if (typeof res === "object" && res.err) print(res.err, "err");
    else if (typeof res === "object" && res.html) print(res.html);
    else print(esc(res).replace(/(github\.com\/\S+)/, '<a href="https://$1" target="_blank" rel="noopener">$1</a>'));
  }

  // boot sequence, the first time the terminal scrolls into view
  async function boot() {
    termEl.classList.add("is-booting");
    await sleep(500);
    termEl.classList.remove("is-off");
    await slowPrint([
      "BRASS-OS v1.0 · steam edition",
      "checking gears ........... <span class='ok'>[ ok ]</span>",
      "warming the boiler ....... <span class='ok'>[ ok ]</span>",
      `loading projects ......... <span class='ok'>[ ${repos.length || "…"} found ]</span>`,
      "inflating airships ....... <span class='ok'>[ ok ]</span>",
      "",
    ], "", 160);
    print("welcome to brass-city. type <span class='cmd'>help</span> or tap a command below.");
  }
  if ("IntersectionObserver" in window && !reduced) {
    const bootIo = new IntersectionObserver((e) => { if (e[0].isIntersecting) { bootIo.disconnect(); boot(); } }, { threshold: 0.35 });
    bootIo.observe(termEl);
  } else { termEl.classList.remove("is-off"); print("brass-city shell v1.0 — type <span class='cmd'>help</span> to look around"); }

  $("#termForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value;
    if (v.trim()) { history.push(v); hIdx = history.length; }
    run(v);
    input.value = "";
  });
  $("#termChips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cmd]");
    if (!b) return;
    history.push(b.dataset.cmd); hIdx = history.length;
    run(b.dataset.cmd);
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
  $(".term__out").addEventListener("click", () => input.focus());

  /* ---------- night sky ---------- */
  (function stars() {
    const box = $("#stars");
    let html = "";
    for (let i = 0; i < 46; i++) {
      html += `<i class="${Math.random() < 0.15 ? "big" : ""}" style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;--d:${(2 + Math.random() * 3).toFixed(1)}s;--dl:${(Math.random() * 3).toFixed(1)}s"></i>`;
    }
    box.innerHTML = html;
  })();

  /* ---------- brass sparks on click ---------- */
  if (!reduced) {
    addEventListener("pointerdown", (e) => {
      if (e.target.closest("input, .term")) return;
      for (let i = 0; i < 8; i++) {
        const s = document.createElement("span");
        s.className = "spark";
        const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
        const d = 18 + Math.random() * 22;
        s.style.left = `${e.clientX}px`;
        s.style.top = `${e.clientY}px`;
        s.style.setProperty("--sx", `${Math.cos(a) * d}px`);
        s.style.setProperty("--sy", `${Math.sin(a) * d}px`);
        document.body.appendChild(s);
        s.addEventListener("animationend", () => s.remove());
      }
    });
  }

  /* ---------- nav gear turns as you scroll ---------- */
  const navGear = $(".nav__brand .gear");
  if (navGear && !reduced) {
    navGear.style.animation = "none";
    addEventListener("scroll", () => { navGear.style.transform = `rotate(${Math.round(scrollY / 6 / 22.5) * 22.5}deg)`; }, { passive: true });
  }

  /* ---------- now playing: Discord presence (Lanyard) first, ListenBrainz as the fallback ---------- */
  const np = { data: null };
  (function nowPlaying() {
    const id = (CFG.discordId || "").trim();
    const lbz = CFG.listenbrainz || {};
    const hasLbz = !!(lbz.user || "").trim();
    const demo = new URLSearchParams(location.search).get("np-demo");
    if (!id && !hasLbz && demo === null) return;
    const box = $("#np");
    box.hidden = false;
    const el = { status: $("#npStatus"), title: $("#npTitle"), artist: $("#npArtist"), bar: $("#npBar"), pos: $("#npPos"), dur: $("#npDur"), art: $("#npArt"), cover: $("#npCover"), barBox: $(".np__bar"), time: $(".np__time") };
    const fmt = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    let lastArt = "";
    let discordTrack = null, feedTrack = null;

    // the album cover as pixel art: 32x32 on the cover tile, 24x24 on the record label.
    // no cover? a little brass note drawn pixel by pixel
    const NOTE = ["........", "....###.", "....#.##", "....#...", "..###...", ".####...", ".###....", "........"];
    function placeholder() {
      const c = el.cover.getContext("2d");
      c.fillStyle = "#221710"; c.fillRect(0, 0, 32, 32);
      c.fillStyle = "#c8913a";
      NOTE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") c.fillRect(x * 4, y * 4, 4, 4); }));
      el.art.getContext("2d").clearRect(0, 0, 24, 24);
    }
    function drawArt(url) {
      if (url === lastArt) return;
      lastArt = url;
      if (!url) return placeholder();
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (url !== lastArt) return;
        // step down first so the 32x32 average looks clean, then let the canvas be scaled up crisp
        const mid = document.createElement("canvas");
        mid.width = mid.height = 128;
        const m = mid.getContext("2d"); m.imageSmoothingQuality = "high"; m.drawImage(img, 0, 0, 128, 128);
        const c = el.cover.getContext("2d"); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(mid, 0, 0, 32, 32);
        el.art.getContext("2d").drawImage(mid, 0, 0, 24, 24);
      };
      img.onerror = placeholder;
      img.src = url;
    }
    placeholder();

    // t = { song, artist, album, art, url, start?, end?, live, lastPlayed? }
    function render() {
      const t = discordTrack || feedTrack;
      np.data = t && t.live ? t : null;
      const live = !!(t && t.live);
      box.classList.toggle("is-playing", live);
      box.classList.toggle("is-idle", !live);
      const hasTime = !!(t && t.start && t.end);
      el.barBox.style.visibility = el.time.style.visibility = hasTime || live ? "visible" : "hidden";
      el.barBox.classList.toggle("is-endless", live && !hasTime);
      if (!t) {
        el.status.textContent = "the gramophone is quiet";
        el.title.textContent = "nothing playing right now";
        el.title.removeAttribute("href");
        el.artist.textContent = "check back later";
        drawArt("");
        return;
      }
      el.status.textContent = live ? "now playing on spotify" : `last played ${agoShort(t.lastPlayed)}`;
      el.title.textContent = t.song;
      el.title.title = t.song;
      if (t.url) el.title.href = t.url; else el.title.removeAttribute("href");
      el.artist.textContent = `${t.artist}${t.album ? ` · ${t.album}` : ""}`;
      drawArt(t.art || "");
      if (!hasTime) { el.pos.textContent = "♪"; el.dur.textContent = live ? "live" : ""; el.bar.style.width = live ? "100%" : "0"; }
    }
    const agoShort = (uts) => {
      if (!uts) return "a while ago";
      const m = Math.floor((Date.now() / 1000 - uts) / 60);
      if (m < 1) return "just now";
      if (m < 60) return `${m} min ago`;
      if (m < 1440) return `${Math.floor(m / 60)} h ago`;
      return `${Math.floor(m / 1440)} d ago`;
    };

    // progress ticks locally between updates (Discord gives exact start/end)
    setInterval(() => {
      const t = discordTrack;
      if (!t || !t.start || !t.end) return;
      const total = t.end - t.start;
      const done = Math.min(total, Date.now() - t.start);
      el.bar.style.width = `${(done / total) * 100}%`;
      el.pos.textContent = fmt(done);
      el.dur.textContent = fmt(total);
    }, 500);

    if (demo !== null) {
      const now = Date.now();
      if (demo === "listening") feedTrack = { song: "To Ashes and Blood", artist: "Arcane, Woodkid", album: "Arcane League of Legends", live: true };
      else if (demo === "idle") feedTrack = { song: "Last Resort", artist: "Papa Roach", album: "Infest", live: false, lastPlayed: now / 1000 - 1800 };
      else discordTrack = { song: "Clair de Lune", artist: "Claude Debussy", album: "Suite bergamasque", live: true, start: now - 61000, end: now + 240000 };
      render();
      return;
    }

    /* --- Discord presence via Lanyard: instant, with exact progress --- */
    if (id) {
      const fromLanyard = (p) => {
        const s = p && p.listening_to_spotify && p.spotify;
        discordTrack = s ? {
          song: s.song, artist: s.artist.replace(/;/g, ","), album: s.album, art: s.album_art_url, live: true,
          url: s.track_id ? `https://open.spotify.com/track/${s.track_id}` : "", start: s.timestamps && s.timestamps.start, end: s.timestamps && s.timestamps.end,
        } : null;
        render();
      };
      let ws, hb, retry = 1000;
      const connect = () => {
        try { ws = new WebSocket("wss://api.lanyard.rest/socket"); } catch { return; }
        ws.onmessage = (e) => {
          const m = JSON.parse(e.data);
          if (m.op === 1) {
            clearInterval(hb);
            hb = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ op: 3 })), m.d.heartbeat_interval);
            ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: id } }));
          } else if (m.op === 0 && (m.t === "INIT_STATE" || m.t === "PRESENCE_UPDATE")) { retry = 1000; fromLanyard(m.d); }
        };
        ws.onclose = () => { clearInterval(hb); setTimeout(connect, retry); retry = Math.min(retry * 2, 60000); };
      };
      connect();
    }

    /* --- ListenBrainz: free, no keys. Web Scrobbler sends "playing now" from the Spotify tab --- */
    if (hasLbz) {
      const base = `https://api.listenbrainz.org/1/user/${encodeURIComponent(lbz.user)}`;
      const cover = (m) => {
        const mm = m.mbid_mapping || {};
        const rel = mm.caa_release_mbid || mm.release_mbid || (m.additional_info || {}).release_mbid;
        return rel ? `https://coverartarchive.org/release/${rel}/front-250` : "";
      };
      const link = (m) => {
        const a = m.additional_info || {};
        return a.origin_url || (a.spotify_id ? a.spotify_id : "");
      };
      const toTrack = (l, live) => {
        const m = l.track_metadata || {};
        return { song: m.track_name, artist: m.artist_name, album: m.release_name, art: cover(m), url: link(m), live, lastPlayed: l.listened_at };
      };
      // no cover from ListenBrainz (usual for "playing now")? ask Spotify for it by the track link
      const spotifyArt = new Map();
      const fillArt = async (t) => {
        if (!t || t.art || !/open\.spotify\.com\/track\//.test(t.url || "")) return;
        if (!spotifyArt.has(t.url)) {
          spotifyArt.set(t.url, fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(t.url)}`).then((r) => r.json()).then((j) => j.thumbnail_url || "").catch(() => ""));
        }
        const art = await spotifyArt.get(t.url);
        if (art && feedTrack === t) { t.art = art; render(); }
      };
      const get = async () => {
        if (document.hidden) return;
        try {
          const now = await fetch(`${base}/playing-now`).then((r) => r.json());
          const pn = now.payload && now.payload.listens && now.payload.listens[0];
          if (pn) { feedTrack = toTrack(pn, true); render(); return fillArt(feedTrack); }
          const last = await fetch(`${base}/listens?count=1`).then((r) => r.json());
          const l = last.payload && last.payload.listens && last.payload.listens[0];
          feedTrack = l ? toTrack(l, false) : null;
          render();
          fillArt(feedTrack);
        } catch { /* offline or rate limited: keep what we have */ }
      };
      get();
      setInterval(get, 12000);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) get(); });
    }
  })();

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
