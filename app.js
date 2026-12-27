(() => {
  "use strict";

  const CFG = window.SITE_CONFIG || {};
  const USER = CFG.user || "senzukisu";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const LANG_COLORS = {
    Rust: "#e2733a", JavaScript: "#f0d64a", Python: "#5ea0e0", HTML: "#e4573d", TypeScript: "#4a8fe0", Lua: "#5a6fd6",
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

  /* ---------- secrets: a tiny panel in the footer, hints get clearer each time ---------- */
  const EGGS = [
    { id: "konami", icon: "🎈", name: "airship parade", hints: ["if you played games in the 90s, you know this one", "it's a cheat code. the most famous one ever", "on the keyboard: ↑ ↑ ↓ ↓ ← → ← → B A"] },
    { id: "gta6", icon: "🌴", name: "still loading…", hints: ["there's a game we've all been waiting for. for years", "just type its name anywhere on the page", "type gta6"] },
    { id: "vice", icon: "🌆", name: "vice mode", hints: ["the moon button can do more than day and night", "it gets ideas if you click it fast", "click the moon/sun button 5 times quickly"] },
    { id: "cover", icon: "🎨", name: "cover colors", hints: ["the song cover in the music block isn't just a picture", "try clicking it", "click the cover a few times"] },
    { id: "eq", icon: "🎶", name: "drop the beat", hints: ["see the little bars dancing next to the song?", "they don't like being clicked. do it anyway", "click the bars 5 times quickly"] },
    { id: "secrets", icon: "🔒", name: "the locked folder", hints: ["the terminal has a folder I'd rather you didn't open", "type ls in the terminal and you'll see it", "type cd secrets in the terminal"] },
  ];
  const foundEggs = new Set(storage.get("szk-eggs") || []);
  const hintLv = storage.get("szk-hintlv") || {};
  const hintEl = document.getElementById("hintBtn");
  const eggBox = document.createElement("div");
  eggBox.className = "eggs";
  eggBox.id = "eggs";
  eggBox.hidden = true;
  eggBox.innerHTML = `<div class="eggs__tiles" role="listbox" aria-label="Secrets"></div><p class="eggs__line" aria-live="polite"></p>`;
  if (hintEl) hintEl.closest("p").after(eggBox);
  let pick = null; // which secret the hint line is about
  function renderEggs() {
    const all = foundEggs.size === EGGS.length;
    if (hintEl) {
      hintEl.textContent = all ? `🏆 you found all ${EGGS.length}. ok, you're good` : `🎁 found ${foundEggs.size} of ${EGGS.length} secrets`;
      hintEl.setAttribute("aria-expanded", String(!eggBox.hidden));
    }
    if (!pick || foundEggs.has(pick)) pick = (EGGS.find((e) => !foundEggs.has(e.id)) || EGGS[0]).id;
    eggBox.querySelector(".eggs__tiles").innerHTML = EGGS.map((e) => {
      const got = foundEggs.has(e.id);
      return `<button type="button" role="option" class="egg${got ? " is-found" : ""}${e.id === pick ? " is-pick" : ""}" data-pick="${e.id}" aria-selected="${e.id === pick}" title="${got ? e.name : "not found yet"}">${got ? e.icon : "?"}</button>`;
    }).join("");
    const e = EGGS.find((x) => x.id === pick);
    const line = eggBox.querySelector(".eggs__line");
    if (foundEggs.has(e.id)) { line.innerHTML = `${e.icon} <b>${e.name}</b> — got it`; return; }
    const lv = Math.min(hintLv[e.id] || 0, 3);
    const dots = `<span class="egg__lv" aria-label="hint ${lv} of 3">${"■".repeat(lv)}${"□".repeat(3 - lv)}</span>`;
    line.innerHTML = `<span class="egg__hint">${lv ? e.hints[lv - 1] : "not found yet"}</span>${dots}${lv < 3 ? `<button class="egg__more" type="button" data-more="${e.id}">${lv ? "more" : "hint"}</button>` : ""}`;
  }
  function toggleEggs(open = eggBox.hidden) {
    eggBox.hidden = !open;
    renderEggs();
    if (open) eggBox.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }
  eggBox.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-pick]");
    if (t) { pick = t.dataset.pick; return renderEggs(); }
    const m = ev.target.closest("[data-more]");
    if (!m) return;
    hintLv[m.dataset.more] = Math.min((hintLv[m.dataset.more] || 0) + 1, 3);
    storage.set("szk-hintlv", hintLv);
    renderEggs();
    eggBox.querySelector(".egg__hint")?.classList.add("is-new");
  });
  function found(id) {
    if (foundEggs.has(id)) return;
    foundEggs.add(id);
    storage.set("szk-eggs", [...foundEggs]);
    renderEggs();
    hintEl?.classList.remove("is-pop"); void hintEl?.offsetWidth; hintEl?.classList.add("is-pop");
    const e = EGGS.find((x) => x.id === id);
    setTimeout(() => toast(`${e.icon} nice, you found "${e.name}" (${foundEggs.size}/${EGGS.length})`), 2300);
  }
  if (hintEl) hintEl.addEventListener("click", () => toggleEggs());
  renderEggs();

  /* ---------- data: GitHub API + config ---------- */
  // why a repo is archived (see repos.js), or nothing for an active one. The saved copy doesn't know
  // the state, so there only the list in repos.js counts.
  const whyArchived = (r) => {
    const own = (CFG.archived || {})[r.name.toLowerCase()] || "";
    return r.archived === undefined ? own : r.archived ? own || r.why || CFG.archivedText || "This project is rarely updated now." : "";
  };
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
    release: r.release || "",
    archived: !!r.archived,
  });

  async function fetchRepos() {
    const cacheKey = `szk-repos2-${USER}`;
    const cached = storage.get(cacheKey);
    if (cached && Date.now() - cached.at < 10 * 60 * 1000) return { list: cached.list, source: "live" };

    // our server first: it isn't held by GitHub's limit for one address. Then GitHub itself,
    // then whatever this browser saw last: older, but real
    let raw = null, whole = false;
    try {
      const res = CFG.reposApi ? await fetch(CFG.reposApi, { signal: AbortSignal.timeout(8000) }) : null;
      const d = res && res.ok ? await res.json() : null;
      if (d && Array.isArray(d.list) && d.list.length) { raw = d.list; whole = true; }
    } catch { /* GitHub is next */ }
    if (!raw) {
      try {
        const res = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner&sort=pushed`, {
          headers: { Accept: "application/vnd.github+json" },
        });
        if (!res.ok) throw new Error(`GitHub API ${res.status}`);
        raw = await res.json();
      } catch (e) {
        if (cached) return { list: cached.list, source: "saved" };
        throw e;
      }
    }
    const exclude = new Set((CFG.exclude || []).map((s) => s.toLowerCase()));
    let list = raw.filter((r) => !r.private && !r.fork && !exclude.has(r.name.toLowerCase())).map(normalizeApi);

    // latest release tag for each repo (small number of repos, so this is cheap)
    if (!whole) await Promise.all(list.map(async (r) => {
      try {
        const rel = await fetch(`https://api.github.com/repos/${USER}/${r.name}/releases/latest`);
        if (rel.ok) r.release = (await rel.json()).tag_name || "";
      } catch { /* no release */ }
    }));

    // the reason written in the README of an archived repo: <!-- archived: ... -->
    await Promise.all(list.filter((r) => r.archived && !(CFG.archived || {})[r.name.toLowerCase()]).map(async (r) => {
      try {
        const md = await fetch(`https://raw.githubusercontent.com/${USER}/${r.name}/HEAD/README.md`);
        const m = md.ok && /<!--\s*archived:\s*([\s\S]*?)\s*-->/i.exec(await md.text());
        if (m) r.why = m[1].replace(/\s+/g, " ").slice(0, 400);
      } catch { /* the common text is used */ }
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
      const off = !!whyArchived(a) - !!whyArchived(b);
      if (off) return off;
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
    // with a handful of projects in one language there is nothing to filter: it shows up when there is
    $("#filters").hidden = langs.length <= 2 && repos.length < 7;
    box.innerHTML = langs.map((l) =>
      `<button type="button" class="chip" aria-pressed="${l === filterLang}" data-lang="${esc(l)}">` +
      (l !== "All" ? `<i class="dot" style="--c:${LANG_COLORS[l] || "#bfa47c"}"></i> ` : "") + `${esc(l)}</button>`
    ).join("");
  }

  /* ---------- "New in 0.4.4": what the latest version brought ----------
     A line from repos.js wins while its version is the latest. For any other version the server
     makes one from the release notes, so a new release gets its line without touching the site. */
  const LATEST_KEY = "szk-latest";
  let latest = storage.get(LATEST_KEY) || {};
  const newer = (a, b) => {
    const [x, y] = [a, b].map((v) => (String(v).match(/\d+/g) || []).map(Number));
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
  };
  function newsOf(r) {
    const k = r.name.toLowerCase(), own = (CFG.news || {})[k], l = latest[k];
    if (l && !r.extra && newer(l.version, r.release)) r.release = l.version; // the repo list may be an hour old
    if (own && own.version === r.release) return own;
    if (!l || r.extra || !l.text || l.version !== r.release) return null;
    return { version: l.version, text: l.text, title: l.first ? `First release, ${l.version.replace(/^v/, "")}` : "", url: `${r.url}/releases/latest` };
  }
  async function loadLatest() {
    if (!CFG.latestApi) return;
    try {
      const res = await fetch(CFG.latestApi);
      const d = res.ok ? await res.json() : null;
      if (!d || typeof d !== "object" || !Object.keys(d).length) return;
      const seen = () => JSON.stringify(repos.map((r) => { const n = newsOf(r); return [r.release, n && n.text]; }));
      const was = seen();
      latest = d;
      storage.set(LATEST_KEY, d);
      if (repos.length && seen() !== was) renderGrid();
    } catch { /* the cards do without it */ }
  }

  // "Mizu — a fast browser. Website: …" -> "A fast browser.": the name and the link are on the card anyway
  function shortDesc(r) {
    let d = (CFG.descriptions || {})[r.name.toLowerCase()] || r.description || "";
    const m = /^(.{1,30}?)\s+[—–-]\s+(.+)$/s.exec(d);
    if (m && m[1].toLowerCase().startsWith(r.name.toLowerCase())) d = m[2];
    d = d.replace(/\s*Website:\s*\S+\s*$/i, "").trim();
    return d.charAt(0).toUpperCase() + d.slice(1);
  }

  function card(r, i, wide) {
    const key = r.name.toLowerCase(), why = whyArchived(r), whyId = `why-${esc(key)}`;
    const name = (CFG.names || {})[key] || r.name, look = (CFG.looks || {})[key] || {};
    const fresh = !why && r.updated && Date.now() - new Date(r.updated) < 30 * 864e5;
    const topics = (r.topics || []).slice(0, 4).map((t) => `<span>#${esc(t)}</span>`).join("");
    const meta = [
      r.updated ? `<span title="Last push"><i class="lamp${fresh ? " is-on" : ""}"></i>${ago(r.updated)}</span>` : "",
      r.language ? `<span><i class="dot" style="--c:${LANG_COLORS[r.language] || "#bfa47c"}"></i>${esc(r.language)}</span>` : "",
      r.release ? `<span title="Latest release"><svg><use href="#i-tag"/></svg>${esc(r.release)}</span>` : "",
      r.stars ? `<span title="Stars"><svg><use href="#i-star"/></svg>${r.stars}</span>` : "",
      r.forks ? `<span title="Forks"><svg><use href="#i-fork"/></svg>${r.forks}</span>` : "",
    ].join("");
    const dl = r.release ? `<a class="px-btn px-btn--brass" href="${esc(r.url)}/releases/latest" target="_blank" rel="noopener">Download</a>` : "";
    const site = (CFG.websites || {})[key] || (r.homepage && !r.homepage.includes("/releases") ? r.homepage : "");
    const home = site ? `<a class="px-btn" href="${esc(site)}">Website</a>` : "";
    const n = why ? null : newsOf(r);
    const ticket = n ? `
          <a class="ticket" href="${esc(n.url)}"${/^https?:/.test(n.url) ? ' target="_blank" rel="noopener"' : ""}><span class="ticket__v">${n.title ? "FIRST" : "NEW IN"} <b>${esc(n.version.replace(/^v/, ""))}</b></span><span class="ticket__t">${esc(n.text)}</span></a>` : "";
    const pic = (CFG.shots || {})[key];
    const shot = pic ? `
        <a class="shot" href="${esc(site || r.url)}"${site ? "" : ' target="_blank" rel="noopener"'} tabindex="-1" aria-hidden="true"><img src="${esc(pic)}" alt="" width="960" height="480" loading="lazy"></a>` : "";
    const arch = why ? `<button type="button" class="badge badge--arch" aria-expanded="false" aria-controls="${whyId}">archived</button>` : "";
    const rc = (CFG.madeWithReiCod || []).some((s) => s.toLowerCase() === key)
      ? `<a class="badge badge--rc" href="reicod/" title="${key === "reicod" ? "Started in other IDEs, now updated in ReiCod itself" : "Written in ReiCod, my code editor"}"><img src="assets/logos/reicod.webp" alt="" width="14" height="14">in ReiCod</a>` : "";
    return `
      <article class="card reveal${shot && wide ? " card--wide" : ""}${why ? " card--off" : ""}${shot ? "" : " card--plain"}" style="transition-delay:${Math.min(i, 6) * 60}ms${look.color ? `;--a:${esc(look.color)}` : ""}">
        <div class="card__glare"></div>${shot}
        <div class="card__body">
          <div class="card__top">
            <span class="card__logo" aria-hidden="true">${look.logo ? `<img src="${esc(look.logo)}" alt="" width="56" height="56">` : `<b>${esc(name.charAt(0).toUpperCase())}</b>`}</span>
            <h3 class="card__name"><a href="${esc(site || r.url)}"${site ? "" : ' target="_blank" rel="noopener"'}>${esc(name)}</a></h3>
            <span class="card__badges">${arch}${rc}</span>
          </div>${why ? `
          <div class="card__why" id="${whyId}" hidden><b>Why it's archived</b><span>${esc(why)}</span></div>` : ""}
          <p class="card__desc">${esc(shortDesc(r)) || "<i>No description yet.</i>"}</p>${ticket}
          ${topics ? `<div class="card__topics">${topics}</div>` : ""}
          <div class="card__foot">
            <div class="card__meta">${meta}</div>
            <div class="card__actions">
              ${dl}${home}<a class="px-btn" href="${esc(r.url)}" target="_blank" rel="noopener"><svg><use href="#i-github"/></svg> Code</a>
            </div>
          </div>
        </div>
      </article>`;
  }

  function renderGrid() {
    const q = query.trim().toLowerCase();
    const list = repos.filter((r) =>
      (filterLang === "All" || r.language === filterLang) &&
      (!q || [r.name, shortDesc(r), ...(r.topics || [])].join(" ").toLowerCase().includes(q))
    );
    // the first card is wide, the rest go in pairs, one left without a pair is wide too
    const active = list.filter((r) => !whyArchived(r)).length;
    const isWide = (i) => i === 0 || i >= active || (i === active - 1 && active % 2 === 0);
    const grid = $("#grid");
    grid.innerHTML = list.length ? list.map((r, i) => card(r, i, isWide(i))).join("") : `<p class="empty">Nothing here. Try another search.</p>`;
    observeReveals();
    bindTilt();
  }

  function renderFacts() {
    $("#factRepos").textContent = repos.filter((r) => !r.extra).length;
    $("#factStars").textContent = repos.reduce((s, r) => s + (r.stars || 0), 0) + " ★";
  }

  async function loadProjects() {
    loadLatest();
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
    loadMix();
    $("#sourceNote").textContent =
      source === "offline" || source === "saved" ? "GitHub didn't answer, so this is a saved copy." :
      "Pulled from GitHub. New public repos show up here on their own.";
  }

  /* ---------- filters & search ---------- */
  $("#langFilters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (!b) return;
    filterLang = b.dataset.lang;
    renderFilters();
    renderGrid();
  });
  $("#grid").addEventListener("click", (e) => {
    const b = e.target.closest(".badge--arch");
    if (!b) return;
    const box = document.getElementById(b.getAttribute("aria-controls"));
    box.hidden = !box.hidden;
    b.setAttribute("aria-expanded", String(!box.hidden));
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
  }, { threshold: 0.01, rootMargin: "0px 0px 6% 0px" }) : null;
  function observeReveals() {
    $$(".reveal:not(.is-visible)").forEach((el) => (io ? io.observe(el) : el.classList.add("is-visible")));
  }

  /* ---------- nav: solid after hero, hide on scroll down, active link ---------- */
  const nav = $("#nav");
  let lastY = 0, travel = 0; // how far we've gone in one direction, so tiny scrolls don't flicker the nav
  addEventListener("scroll", () => {
    const y = scrollY, dy = y - lastY;
    nav.classList.toggle("is-solid", y > 40);
    travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy;
    if (y < 300 || travel < -40) nav.classList.remove("is-hidden");
    else if (travel > 60) nav.classList.add("is-hidden");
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

  /* ---------- theme (dusk / night, and a secret one) ---------- */
  const themeBtn = $("#themeBtn");
  const heroImg = $(".hero__bg img");
  const HERO = {
    normal: document.documentElement.classList.contains("is-winter")
      ? { src: "assets/winter-2016.webp", srcset: "assets/winter-1344.webp 1344w, assets/winter-2016.webp 2016w", alt: heroImg.alt }
      : { src: "assets/island-2016.webp", srcset: "assets/island-1344.webp 1344w, assets/island-2016.webp 2016w", alt: heroImg.alt },
    vice: { src: "assets/vice-2016.webp", srcset: "assets/vice-1344.webp 1344w, assets/vice-2016.webp 2016w", alt: "Pixel-art neon beach city at sunset with palm trees, art-deco hotels, a pier with a ferris wheel and a striped sun" },
  };
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    const h = t === "vice" ? HERO.vice : HERO.normal;
    if (heroImg.getAttribute("src") !== h.src) { heroImg.srcset = h.srcset; heroImg.src = h.src; heroImg.alt = h.alt; }
    const icon = t === "night" ? "sun" : "moon";
    themeBtn.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><use href="#i-${icon}"/></svg>`;
    themeBtn.setAttribute("aria-label", t === "night" ? "Switch to dusk" : t === "vice" ? "Leave vice mode" : "Switch to night");
    storage.set("szk-theme", t);
  }
  setTheme(storage.get("szk-theme") || "dusk");
  // the warm-up image for the secret theme, so the swap is instant
  const preloadVice = () => { const i = new Image(); i.src = innerWidth > 1400 ? HERO.vice.src : "assets/vice-1344.webp"; };

  function wipeTo(next) {
    if (reduced) return setTheme(next);
    const w = document.createElement("div");
    w.className = "wipe";
    w.innerHTML = Array.from({ length: 12 }, (_, n) => `<i style="--n:${n}"></i>`).join("");
    document.body.appendChild(w);
    setTimeout(() => setTheme(next), 350);
    setTimeout(() => w.remove(), 1100);
  }
  // 5 quick clicks on the theme button: vice mode
  let themeClicks = 0, themeTimer = 0;
  themeBtn.addEventListener("click", () => {
    themeClicks++;
    clearTimeout(themeTimer);
    themeTimer = setTimeout(() => { themeClicks = 0; }, 900);
    if (themeClicks === 3) preloadVice();
    const cur = document.documentElement.dataset.theme;
    if (themeClicks >= 5 && cur !== "vice") {
      themeClicks = 0;
      found("vice");
      toast("🌴 welcome to vice mode");
      return wipeTo("vice");
    }
    wipeTo(cur === "vice" ? "dusk" : cur === "night" ? "dusk" : "night");
  });

  /* ---------- stack: what the public projects are made of ---------- */
  let mix = [];
  async function loadMix() {
    const show = (sizes) => {
      const sum = Object.values(sizes).reduce((s, n) => s + n, 0) || 1;
      mix = Object.entries(sizes).sort((p, q) => q[1] - p[1]).map(([name, n]) => ({ name, pct: (n / sum) * 100 })).filter((m) => m.pct >= 0.5);
      const col = (n) => LANG_COLORS[n] || LANG_COLORS[n.split(" ")[0]] || "#bfa47c";
      $("#mixPipe").innerHTML = mix.map((m) => `<i style="--w:${m.pct.toFixed(2)};--c:${col(m.name)}"></i>`).join("");
      $("#mixKey").innerHTML = mix.map((m) => `<li><i class="dot" style="--c:${col(m.name)}"></i>${esc(m.name)} <b>${Math.round(m.pct)}%</b></li>`).join("");
    };
    const saved = storage.get("szk-code");
    show((saved && saved.sizes) || CFG.code || {});
    if (saved && Date.now() - saved.at < 7 * 864e5) return;
    const mine = repos.filter((r) => !r.extra && r.archived !== undefined);
    if (!mine.length) return;
    try {
      const all = await Promise.all(mine.map(async (r) => { const q = await fetch(`https://api.github.com/repos/${USER}/${r.name}/languages`); if (!q.ok) throw 0; return q.json(); }));
      const sizes = {};
      all.forEach((o) => Object.entries(o).forEach(([k, n]) => { const g = k === "HTML" || k === "CSS" ? "HTML & CSS" : k; sizes[g] = (sizes[g] || 0) + n; }));
      storage.set("szk-code", { at: Date.now(), sizes });
      show(sizes);
    } catch { /* the saved numbers stay */ }
  }

  /* ---------- fireflies / dust in the hero (snow and fireworks in winter) ---------- */
  function fireflies() {
    const cv = $("#fireflies");
    const ctx = cv.getContext("2d");
    const winter = document.documentElement.classList.contains("is-winter");
    let w, h, dots = [], sparks = [], nextBurst = 0;
    const PX = 3;
    const resize = () => {
      w = cv.width = Math.floor(cv.offsetWidth / PX);
      h = cv.height = Math.floor(cv.offsetHeight / PX);
      cv.style.imageRendering = "pixelated";
      const n = Math.min(winter ? 110 : 70, Math.floor((w * h) / (winter ? 520 : 900)));
      dots = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.15, vy: winter ? 0.08 + Math.random() * 0.25 : -0.05 - Math.random() * 0.12,
        p: Math.random() * Math.PI * 2, s: Math.random() < 0.2 ? 2 : 1,
      }));
    };
    resize();
    addEventListener("resize", resize);
    let visible = true;
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(cv);
    const BURST = ["#ff6b6b", "#ffd166", "#7ff7ee", "#a8cf5a", "#ff9ff3", "#f4f8ff"];
    const burst = () => {
      const x = w * (0.12 + Math.random() * 0.76), y = h * (0.1 + Math.random() * 0.25);
      const c = BURST[(Math.random() * BURST.length) | 0], c2 = BURST[(Math.random() * BURST.length) | 0];
      const n = 26 + ((Math.random() * 14) | 0);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, sp = 0.6 + Math.random() * 0.5;
        sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: i % 3 ? c : c2 });
      }
    };
    const tick = (t) => {
      if (visible) {
        ctx.clearRect(0, 0, w, h);
        const theme = document.documentElement.dataset.theme;
        const snow = winter && theme !== "vice";
        for (const d of dots) {
          d.x += d.vx + Math.sin(d.p) * (snow ? 0.12 : 0.05); d.y += d.vy; d.p += 0.03;
          if (d.y < -2) { d.y = h + 2; d.x = Math.random() * w; }
          if (d.y > h + 2) { d.y = -2; d.x = Math.random() * w; }
          if (d.x < -2) d.x = w; if (d.x > w + 2) d.x = 0;
          const a = 0.35 + Math.sin(d.p * 1.7) * 0.35;
          ctx.fillStyle = snow ? `rgba(240,246,255,${0.55 + a * 0.45})` : theme === "night" ? `rgba(190,240,120,${a})` : theme === "vice" ? (d.s > 1 ? `rgba(46,230,214,${a})` : `rgba(255,79,163,${a})`) : `rgba(255,214,130,${a})`;
          ctx.fillRect(Math.round(d.x), Math.round(d.y), d.s, d.s);
        }
        if (winter) {
          if (t > nextBurst) { burst(); nextBurst = t + 3500 + Math.random() * 4500; }
          for (const p of sparks) {
            p.x += p.vx; p.y += p.vy; p.vy += 0.012; p.vx *= 0.985; p.life -= 0.012;
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.c;
            ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
          }
          ctx.globalAlpha = 1;
          sparks = sparks.filter((p) => p.life > 0);
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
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
      `<span class="warn">Langs</span>   Rust, JavaScript, Python, HTML`,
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
  // a command in the output you can click
  const link = (cmd, text = cmd) => `<button type="button" class="run" data-cmd="${esc(cmd)}">${esc(text)}</button>`;

  /* the panel on the right: buttons and the steam gauge */
  const KEYS = ["neofetch", "projects", "stats", "langs", "fortune", ["np", "music"], ["airsay", "airsay"], "airship", "theme", "game", "help", "clear"];
  const GAME_KEYS = [["up", "+ coal"], ["down", "open valve"], ["quit", "quit"]];
  const setKeys = (keys) => {
    $("#termChips").classList.toggle("is-game", keys === GAME_KEYS);
    $("#termChips").innerHTML = keys.map((k) => (Array.isArray(k) ? k : [k, k])).map(([c, t]) => `<button type="button" data-cmd="${c}">${t}</button>`).join("");
  };
  setKeys(KEYS);
  const gauge = { now: 0, to: 50 };
  function steam(v, text = "steam") {
    gauge.to = v;
    $("#gaugeV").textContent = `${v}%`;
    $("#gaugeT").textContent = text;
    if (reduced) { gauge.now = v; drawGauge(); }
  }
  function drawGauge() {
    const c = $("#gauge").getContext("2d");
    c.clearRect(0, 0, 72, 42);
    const dot = (p, d, s, col) => { const t = Math.PI * (1 + p / 100); c.fillStyle = col; c.fillRect(Math.round(36 + Math.cos(t) * d - s / 2), Math.round(37 + Math.sin(t) * d - s / 2), s, s); };
    for (let p = 0; p <= 100; p += 2.5) dot(p, 31, 4, p < 30 ? "#f2c46b" : p > 80 ? "#e4573d" : "#6f9a3c");
    for (let p = 0; p <= 100; p += 10) dot(p, 25, 2, "#8a6a3c");
    for (let d = 0; d < 24; d++) dot(gauge.now, d, 2, "#f4e4c1");
    c.fillStyle = "#c8913a"; c.fillRect(32, 33, 8, 8); c.fillStyle = "#7a5320"; c.fillRect(34, 35, 4, 4);
  }
  drawGauge();
  if (!reduced) setInterval(() => {
    if (termEl.classList.contains("is-off") || document.hidden) return;
    const to = gauge.to + (game ? 0 : Math.sin(Date.now() / 900) * 4), next = gauge.now + (to - gauge.now) * 0.25;
    if (Math.abs(next - gauge.now) < 0.05) return;
    gauge.now = next; drawGauge();
  }, 80);
  function endGame() { game = null; setKeys(KEYS); setTimeout(() => { if (!game) steam(50); }, 2600); }

  function startGame() {
    let pressure = 50, turns = 0;
    const bar = () => {
      const n = Math.round(pressure / 5);
      const zone = pressure < 30 ? "warn" : pressure > 80 ? "err" : "ok";
      return `<span class="${zone}">[${"█".repeat(n)}${"░".repeat(20 - n)}] ${pressure}%</span>`;
    };
    print("STEAM PRESSURE — keep it between 30% and 80% for 8 turns.", "warn");
    print(`type ${link("up")} (add coal), ${link("down")} (open valve) or ${link("quit")}, or use the buttons`);
    setKeys(GAME_KEYS); steam(pressure, "turn 0 of 8");
    print(bar());
    game = (cmd) => {
      if (cmd === "quit") { endGame(); return print("game over. the engine sighs.", "warn"); }
      if (cmd !== "up" && cmd !== "down") return print("up, down or quit", "err");
      pressure += cmd === "up" ? 12 + Math.floor(Math.random() * 10) : -(12 + Math.floor(Math.random() * 10));
      pressure += Math.floor(Math.random() * 15) - 7; // the engine has a mind of its own
      pressure = Math.max(0, Math.min(100, pressure));
      turns++;
      steam(pressure, `turn ${turns} of 8`);
      print(bar());
      if (pressure > 80) { endGame(); print("💥 BOOM. too much pressure. type game to try again.", "err"); $("#sign").classList.add("shake"); setTimeout(() => $("#sign").classList.remove("shake"), 900); return; }
      if (pressure < 30) { endGame(); print("the engine stalled. the airship drifts away. type game to try again.", "err"); return; }
      if (turns >= 8) {
        endGame();
        print("✔ you kept her flying. honorary engineer of brass-city.", "ok");
        if (!reduced) launchAirship({ top: 25, scale: 1.3, dur: 20 });
      }
    };
  }

  const COMMANDS = {
    help: () => ({ html: `<div class="cmds">${[
      ["about", "who I am"], ["neofetch", "system info, brass edition"], ["projects", "list my repos"], ["open", "open a repo on GitHub", "open <name>"],
      ["stats", "live numbers from GitHub"], ["langs", "what my projects are made of"], ["fortune", "a bit of wisdom"], ["np", "what I'm listening to"],
      ["airsay", "an airship says something", "airsay <text>"], ["game", "keep the steam engine alive"], ["theme", "switch dusk / night"], ["airship", "call an airship"],
      ["history", "what you typed"], ["hints", "how many secrets you've found"], ["clear", "clean the screen"],
    ].map(([c, d, t]) => `${link(c, t)}<span>${d}</span>`).join("")}</div>` }),
    about: () => "Senzuki. I write Rust and JavaScript, plus Python and HTML. Mostly Windows desktop apps.\nRight now: ReiCod (code editor), Mizu (browser) and Kagero (pixel-art editor).",
    whoami: () => "senzuki",
    hints: () => [`secrets found: ${foundEggs.size}/${EGGS.length}`, ...EGGS.map((e) => (foundEggs.has(e.id) ? `  [x] ${e.name}` : `  [ ] ${e.hints[Math.max(0, Math.min(hintLv[e.id] || 1, 3) - 1)]}`)), "", "want more hints? there's a 🎁 button at the very bottom"].join("\n"),
    neofetch,
    langs: () => mix.map((m) => { const n = Math.max(1, Math.round(m.pct / 5)); return `${m.name.toLowerCase().padEnd(12)}${"█".repeat(n)}${"░".repeat(20 - n)}  ${Math.round(m.pct)}%`; }).join("\n") + "\n\nby code size in my public projects. python stays in small scripts.",
    projects: () => repos.length
      ? { html: `<div class="cmds">${repos.map((r) => `${link(`open ${r.name}`, r.name.toLowerCase())}<span>${esc([r.language, r.release, r.stars ? `★${r.stars}` : "", whyArchived(r) ? "archived" : ""].filter(Boolean).join("  "))}</span>`).join("")}</div>` }
      : "still loading, try again in a sec",
    ls: () => "about.txt  langs.txt  projects/  secrets/",
    cat: (f) => ({ "about.txt": COMMANDS.about(), "langs.txt": "rust, javascript, python, html", "secrets/": { err: "cat: secrets/: is a directory (and also no)" } }[f] || { err: `cat: ${esc(f || "")}: no such file` }),
    cd: (d) => (d === "secrets" || d === "secrets/" ? (found("secrets"), { err: "permission denied. the gears are watching." }) : d === "projects" || d === "projects/" ? COMMANDS.projects() : "you're already where you need to be"),
    open: (arg) => {
      const r = repos.find((x) => x.name.toLowerCase() === (arg || "").toLowerCase());
      if (!r) return { err: arg ? `no repo called "${esc(arg)}". try ${link("projects")}` : `open what? try ${link("projects")}` };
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

  // how many letters differ, for "did you mean"
  function distance(p, q) {
    let row = Array.from({ length: q.length + 1 }, (_, i) => i);
    for (let i = 1; i <= p.length; i++) row = row.reduce((out, up, k) => (out.push(k ? Math.min(out[k - 1] + 1, up + 1, row[k - 1] + (p[i - 1] === q[k - 1] ? 0 : 1)) : i), out), []);
    return row[q.length];
  }

  async function run(line) {
    const trimmed = line.trim();
    if (!trimmed) return;
    print(`&gt; ${esc(line)}`, "cmd");
    if (game) { game(trimmed.toLowerCase()); return; }
    const [cmd, ...rest] = trimmed.split(/\s+/);
    const fn = Object.hasOwn(COMMANDS, cmd.toLowerCase()) && COMMANDS[cmd.toLowerCase()];
    if (!fn) {
      const near = Object.keys(COMMANDS).map((k) => [k, distance(k, cmd.toLowerCase())]).sort((p, q) => p[1] - q[1])[0];
      print(`command not found: ${esc(cmd)}. ${near[1] <= 2 && cmd.length > 2 ? `did you mean ${link(near[0])}?` : `try ${link("help")}`}`, "err");
      return;
    }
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
    print("welcome to brass-city. type " + link("help") + " or press a button.");
  }
  if ("IntersectionObserver" in window && !reduced) {
    const bootIo = new IntersectionObserver((e) => { if (e[0].isIntersecting) { bootIo.disconnect(); boot(); } }, { threshold: 0.35 });
    bootIo.observe(termEl);
  } else { termEl.classList.remove("is-off"); print(`brass-city shell v1.0. type ${link("help")} to look around`); }

  const send = (v) => {
    if (v.trim()) { history.push(v); hIdx = history.length; }
    run(v);
    input.value = "";
    hint();
  };
  // the rest of the command, shown in grey after what you typed
  function complete(v) {
    if (!v || game) return "";
    const m = /^open (.*)$/i.exec(v);
    const hit = m ? repos.map((r) => `open ${r.name.toLowerCase()}`).find((n) => n.startsWith(v.toLowerCase())) : Object.keys(COMMANDS).find((c) => c.startsWith(v.toLowerCase()));
    return hit && hit.length > v.length ? hit.slice(v.length) : "";
  }
  function hint() {
    const rest = complete(input.value);
    $("#termGhost").innerHTML = rest ? `<i>${esc(input.value)}</i>${esc(rest)}` : "";
  }
  input.addEventListener("input", hint);
  $("#termForm").addEventListener("submit", (e) => { e.preventDefault(); send(input.value); });
  termEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cmd]");
    if (b) { b.dataset.cmd === "open" ? (input.value = "open ", input.focus()) : send(b.dataset.cmd); return; }
    if (e.target.closest(".term__out") && !String(getSelection())) input.focus({ preventScroll: true });
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && history.length) { hIdx = Math.max(0, hIdx - 1); input.value = history[hIdx]; e.preventDefault(); hint(); }
    if (e.key === "ArrowDown" && history.length) { hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ""; e.preventDefault(); hint(); }
    if (e.ctrlKey && e.key.toLowerCase() === "l") { e.preventDefault(); out.innerHTML = ""; }
    const rest = complete(input.value);
    if (rest && !e.shiftKey && (e.key === "Tab" || (e.key === "ArrowRight" && input.selectionStart === input.value.length))) { e.preventDefault(); input.value += rest; hint(); }
  });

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

  /* ---------- now playing: Discord presence (Lanyard) or the Spotify API worker ---------- */
  const np = { data: null };
  (function nowPlaying() {
    const id = (CFG.discordId || "").trim();
    const spotifyApi = (CFG.spotifyApi || "").trim();
    const hasSpotify = !!spotifyApi;
    const demo = new URLSearchParams(location.search).get("np-demo");
    if (!id && !hasSpotify && demo === null) return;
    const box = $("#np");
    box.hidden = false;
    const el = { status: $("#npStatus"), title: $("#npTitle"), artist: $("#npArtist"), pos: $("#npPos"), dur: $("#npDur"), cover: $("#npCover"), wave: $("#npWave"), bg: $("#npBg"), time: $(".np__time") };
    const fmt = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    let lastArt = "";
    let discordTrack = null, feedTrack = null;

    /* --- the wave: bars instead of a progress line. Spotify gives no sound data, so the shape is made
       from the song's name: every song has its own and it never changes --- */
    let progress = 0, shape = [], accent = "#1ed760", tint = null, waveTick = 0;
    const BRASS = [[43, 29, 18], [66, 42, 22], [84, 54, 26], [58, 40, 24]];
    function shapeOf(name) {
      let s = 7;
      for (const ch of name) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
      const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
      const q = rnd() * 6, w = 0.12 + rnd() * 0.14;
      shape = Array.from({ length: 160 }, (_, i) => 0.22 + 0.45 * Math.abs(Math.sin(i * w + q)) + 0.33 * rnd());
    }
    function drawWave() {
      const live = box.classList.contains("is-playing"), t = discordTrack || feedTrack, timed = !!(t && t.start && t.end);
      const cv = el.wave, W = Math.max(40, Math.floor(cv.clientWidth / 2)), H = cv.height, c = cv.getContext("2d");
      if (cv.width !== W) cv.width = W; else c.clearRect(0, 0, W, H);
      const n = Math.floor((W + 1) / 4), at = timed ? progress * n : live ? n : 0;
      for (let i = 0; i < n; i++) {
        const on = i < at, k = shape[i % shape.length] || 0.3;
        const move = on && live && !reduced ? 0.72 + 0.28 * Math.sin(waveTick * 0.55 + i * 1.3) : on ? 0.9 : 0.62;
        const b = Math.max(2, Math.round((H * (t ? k : 0.12) * move) / 2) * 2);
        c.fillStyle = timed && i === Math.floor(at) && live ? "#fff" : on ? accent : "rgba(244, 228, 193, .34)";
        c.fillRect(i * 4, (H - b) / 2, 3, b);
      }
    }
    // the background: the cover's own colours, dark enough for the text, drifting slowly
    function drawBg() {
      const c = el.bg.getContext("2d"), W = el.bg.width, H = el.bg.height, cols = tint || BRASS, k = waveTick * 0.012;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const v = 1.5 + Math.sin(x / 9 + y / 6 + k) * 0.9 + Math.sin(x / 17 - y / 8 - k * 0.7) * 0.8 + ((x + y) & 1) * 0.35;
        c.fillStyle = `rgb(${cols[Math.max(0, Math.min(3, Math.floor(v)))].join(",")})`;
        c.fillRect(x, y, 1, 1);
      }
    }
    function colours(px) {
      tint = null; accent = getComputedStyle(document.documentElement).getPropertyValue("--brass-hi").trim() || "#f2c46b";
      if (px) {
        const sum = new Map();
        let best = -1;
        for (let i = 0; i < px.length; i += 4) {
          const p = [px[i], px[i + 1], px[i + 2]], hi = Math.max(...p), lo = Math.min(...p), key = p.map((v) => v >> 6).join();
          const g = sum.get(key) || { n: 0, p: [0, 0, 0] };
          g.n++; p.forEach((v, j) => { g.p[j] += v; }); sum.set(key, g);
          if ((hi - lo) * (hi / 255) > best) { best = (hi - lo) * (hi / 255); accent = p; }
        }
        const top = [...sum.values()].sort((p, q) => q.n - p.n).slice(0, 4).map((g) => g.p.map((v) => v / g.n));
        while (top.length < 4) top.push(top[0].map((v) => v * 0.8));
        const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
        tint = top.map((p) => { const f = Math.min(1, 46 / Math.max(1, lum(p))); return p.map((v) => Math.round(v * f + 8)); }).sort((p, q) => lum(p) - lum(q));
        // the played part has to stand out: lift a dark colour towards white
        const l = lum(accent), m = l < 150 ? (150 - l) / (255 - l) : 0;
        accent = best < 40 ? "#f4e4c1" : `rgb(${accent.map((v) => Math.round(v + (255 - v) * m)).join(",")})`;
      }
      drawBg(); drawWave();
    }

    // the album cover as pixel art: 32x32, scaled up crisp by CSS.
    // no cover? a little brass note drawn pixel by pixel
    const NOTE = ["........", "....###.", "....#.##", "....#...", "..###...", ".####...", ".###....", "........"];
    function placeholder() {
      const c = el.cover.getContext("2d");
      c.fillStyle = "#221710"; c.fillRect(0, 0, 32, 32);
      c.fillStyle = "#c8913a";
      NOTE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") c.fillRect(x * 4, y * 4, 4, 4); }));
      colours(null);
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
        reveal(mid);
      };
      // some hosts (YouTube) don't allow reading pixels: then just draw it, still on the 32x32 grid
      img.onerror = () => {
        if (url !== lastArt) return;
        const plain = new Image();
        plain.onload = () => {
          if (url !== lastArt) return;
          revealRun++;
          colours(null);
          const c = el.cover.getContext("2d");
          c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
          // YouTube thumbnails are 4:3 with black bars: crop to the middle square
          const side = Math.min(plain.width, plain.height * 0.75);
          c.drawImage(plain, (plain.width - side) / 2, (plain.height - side) / 2, side, side, 0, 0, 32, 32);
        };
        plain.onerror = placeholder;
        plain.src = url;
      };
      img.src = url;
    }
    // new covers assemble themselves out of random pixels
    let revealRun = 0;
    function reveal(src) {
      const tgt = document.createElement("canvas");
      tgt.width = tgt.height = 32;
      const tc = tgt.getContext("2d"); tc.imageSmoothingQuality = "high"; tc.drawImage(src, 0, 0, 32, 32);
      const px = tc.getImageData(0, 0, 32, 32).data;
      colours(px);
      const c = el.cover.getContext("2d");
      if (reduced) { c.drawImage(tgt, 0, 0); return; }
      const order = [...Array(1024).keys()].sort(() => Math.random() - 0.5);
      const run = ++revealRun;
      let i = 0;
      (function step() {
        if (run !== revealRun) return;
        for (const end = Math.min(1024, i + 48); i < end; i++) {
          const p = order[i], o = p * 4;
          c.fillStyle = `rgb(${px[o]},${px[o + 1]},${px[o + 2]})`;
          c.fillRect(p % 32, (p / 32) | 0, 1, 1);
        }
        if (i < 1024) requestAnimationFrame(step);
      })();
    }
    placeholder();

    // long titles scroll back and forth
    function fitTitle() {
      el.title.classList.remove("is-long");
      const span = el.title.firstElementChild;
      if (!span) return;
      const over = span.scrollWidth - el.title.clientWidth;
      if (over > 4) {
        el.title.style.setProperty("--shift", `-${over + 8}px`);
        el.title.style.setProperty("--mdur", `${Math.max(5, over / 25)}s`);
        el.title.classList.add("is-long");
      }
    }
    addEventListener("resize", fitTitle);

    // t = { song, artist, album, art, url, start?, end?, live, lastPlayed? }
    function render() {
      const t = discordTrack || feedTrack;
      np.data = t && t.live ? t : null;
      const live = !!(t && t.live);
      box.classList.toggle("is-playing", live);
      box.classList.toggle("is-idle", !live);
      const hasTime = !!(t && t.start && t.end);
      el.time.hidden = !(hasTime || live);
      shapeOf(t ? t.song + t.artist : "");
      if (!hasTime) progress = 0;
      if (!t) {
        el.status.textContent = "the gramophone is quiet";
        el.title.innerHTML = "<span>nothing playing right now</span>";
        el.title.removeAttribute("href");
        el.artist.textContent = "check back later";
        drawArt("");
        drawWave();
        requestAnimationFrame(fitTitle);
        return;
      }
      el.status.textContent = live ? `now playing${t.source ? ` on ${t.source}` : ""}` : t.paused ? "paused" : `last played ${agoShort(t.lastPlayed)}`;
      el.title.innerHTML = `<span>${esc(t.song)}</span>`;
      el.title.title = t.song;
      requestAnimationFrame(fitTitle);
      if (t.url) el.title.href = t.url; else el.title.removeAttribute("href");
      el.artist.textContent = `${t.artist}${t.album ? ` · ${t.album}` : ""}`;
      drawArt(t.art || "");
      if (hasTime && t.paused) {
        const total = t.end - t.start, done = Math.min(total, Date.now() - t.start);
        progress = done / total;
        el.pos.textContent = fmt(done);
        el.dur.textContent = fmt(total);
      }
      if (!hasTime) { el.pos.textContent = "♪"; el.dur.innerHTML = live ? '<span class="np__live">LIVE</span>' : ""; }
      drawWave();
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
      const t = discordTrack || feedTrack;
      if (!t || !(t.live || t.paused) || !t.start || !t.end) return;
      if (t.paused) return; // frozen where it stopped (set once in render)
      const total = t.end - t.start;
      const done = Math.min(total, Date.now() - t.start);
      progress = done / total;
      el.pos.textContent = fmt(done);
      el.dur.textContent = fmt(total);
    }, 500);

    if (reduced) setInterval(drawWave, 1000);
    else setInterval(() => {
      if (!boxVisible || document.hidden || !box.classList.contains("is-playing")) return;
      waveTick++; drawWave();
      if (waveTick % 4 === 0) drawBg();
    }, 85);
    addEventListener("resize", drawWave);

    let boxVisible = false;
    if ("IntersectionObserver" in window) new IntersectionObserver((e) => { boxVisible = e[0].isIntersecting; }).observe(box);

    /* --- music notes float up from the cover while something plays --- */
    const NOTES = ["♪", "♫", "♩", "♬"];
    function note(burst) {
      const cb = $("#npCoverBox");
      const n = document.createElement("span");
      n.className = "np__note";
      n.textContent = NOTES[(Math.random() * NOTES.length) | 0];
      n.style.left = `${cb.offsetLeft + 20 + Math.random() * 56}px`;
      n.style.top = `${cb.offsetTop + 10}px`;
      n.style.setProperty("--dx", `${(Math.random() - 0.5) * 60}px`);
      n.style.setProperty("--rot", `${(Math.random() - 0.5) * 50}deg`);
      if (burst) n.style.color = ["#1ed760", "#f2c46b", "#e2733a", "#a8cf5a"][(Math.random() * 4) | 0];
      box.appendChild(n);
      n.addEventListener("animationend", () => n.remove());
    }
    setInterval(() => { if (!reduced && boxVisible && !document.hidden && box.classList.contains("is-playing")) note(); }, 1700);

    /* --- easter egg: click the cover to change its palette --- */
    const PALETTES = [["", "original colours"], ["pal-gb", "game boy mode"], ["pal-neon", "neon mode"], ["pal-noir", "noir mode"]];
    let pal = 0;
    $("#npCoverBox").addEventListener("click", () => {
      const cb = $("#npCoverBox");
      cb.classList.remove(...PALETTES.map((p) => p[0]).filter(Boolean));
      pal = (pal + 1) % PALETTES.length;
      if (PALETTES[pal][0]) cb.classList.add(PALETTES[pal][0]);
      toast(`🎨 ${PALETTES[pal][1]}`);
      found("cover");
      for (let i = 0; i < 3; i++) setTimeout(() => note(true), i * 120);
    });

    /* --- easter egg: five clicks on the equalizer and the notes go everywhere --- */
    let eqClicks = 0, eqTimer = 0;
    $("#npEq").addEventListener("click", () => {
      eqClicks++;
      clearTimeout(eqTimer);
      eqTimer = setTimeout(() => { eqClicks = 0; }, 1200);
      if (eqClicks < 5) return;
      eqClicks = 0;
      found("eq");
      toast("🎶 drop the beat");
      if (reduced) return;
      const r = $("#npEq").getBoundingClientRect();
      for (let i = 0; i < 28; i++) {
        const n = document.createElement("span");
        n.className = "np__burst";
        n.textContent = NOTES[(Math.random() * NOTES.length) | 0];
        n.style.left = `${r.left + r.width / 2}px`;
        n.style.top = `${r.top + r.height / 2}px`;
        n.style.color = ["#1ed760", "#f2c46b", "#e2733a", "#a8cf5a", "#ffffff"][(Math.random() * 5) | 0];
        const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
        n.style.setProperty("--bx", `${Math.cos(a) * d}px`);
        n.style.setProperty("--by", `${Math.sin(a) * d - 80}px`);
        n.style.setProperty("--rot", `${(Math.random() - 0.5) * 120}deg`);
        n.style.animationDelay = `${i * 18}ms`;
        document.body.appendChild(n);
        n.addEventListener("animationend", () => n.remove());
      }
    });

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
          song: s.song, artist: s.artist.replace(/;/g, ","), album: s.album, art: s.album_art_url, live: true, source: "spotify",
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

    /* --- Spotify API through our own little worker: works from any device, checked every 5 s --- */
    if (hasSpotify) {
      let seenKey = "";
      const get = async () => {
        if (document.hidden) return;
        try {
          const j = await fetch(spotifyApi, { cache: "no-store" }).then((r) => { if (!r.ok) throw 0; return r.json(); });
          if (!j || !j.song) { feedTrack = null; return render(); }
          const paused = !j.playing && j.progress_ms != null && !j.played_at;
          const t = {
            song: j.song, artist: j.artist, album: j.album, art: j.art, url: j.url, source: "spotify",
            live: !!j.playing, paused, lastPlayed: j.played_at ? Date.parse(j.played_at) / 1000 : 0,
          };
          if (j.duration_ms && j.progress_ms != null) {
            // where the song is right now, corrected for how old the answer is
            const elapsed = j.playing ? Date.now() - (j.at || Date.now()) : 0;
            t.start = Date.now() - j.progress_ms - elapsed;
            t.end = t.start + j.duration_ms;
          }
          const key = `${t.song}|${t.artist}`;
          if (key !== seenKey) seenKey = key;
          feedTrack = t;
          render();
        } catch { /* offline: keep what we have */ }
      };
      get();
      setInterval(get, 5000);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) get(); });
    }
  })();

  /* ---------- konami code ---------- */
  /* ---------- easter egg: type "gta6" ---------- */
  let gtaBuf = "";
  addEventListener("keydown", (e) => {
    if (e.target instanceof Element && e.target.matches("input, textarea")) return;
    if (e.key.length !== 1) return;
    gtaBuf = (gtaBuf + e.key.toLowerCase()).slice(-4);
    if (gtaBuf === "gta6") { gtaBuf = ""; gtaSix(); found("gta6"); }
  });
  function gtaSix() {
    if ($("#gta")) return;
    const LINES = [
      "loading the map…", "polishing palm trees…", "teaching NPCs to drive (badly)…",
      "waiting for a trailer…", "release date: soon™", "still soon™", "any day now…",
      "rendering one more sunset…", "they said 2025. they said 2026…", "almost there. trust.",
    ];
    const o = document.createElement("div");
    o.id = "gta";
    o.className = "gta";
    o.setAttribute("role", "dialog");
    o.setAttribute("aria-label", "A loading screen that never finishes");
    o.innerHTML = `
      <div class="gta__sun"></div>
      <div class="gta__palms"><i></i><i></i><i></i><i></i></div>
      <div class="gta__box">
        <p class="gta__big">VI</p>
        <p class="gta__line" id="gtaLine">${LINES[0]}</p>
        <div class="gta__bar"><span id="gtaBar"></span></div>
        <p class="gta__pct" id="gtaPct">0%</p>
        <p class="gta__hint">click anywhere or press Esc to give up waiting</p>
      </div>`;
    document.body.appendChild(o);
    let p = 0, li = 0;
    const tick = setInterval(() => {
      // fast to 90, slow to 99, then stuck forever
      p = p < 90 ? p + 3 + Math.random() * 6 : p < 99 ? p + Math.random() * 0.6 : 99;
      p = Math.min(p, 99);
      $("#gtaBar").style.width = `${p}%`;
      $("#gtaPct").textContent = `${Math.floor(p)}%`;
    }, reduced ? 50 : 140);
    const lines = setInterval(() => { li = (li + 1) % LINES.length; $("#gtaLine").textContent = LINES[li]; }, 1600);
    const close = () => { clearInterval(tick); clearInterval(lines); o.classList.add("is-out"); setTimeout(() => o.remove(), 400); removeEventListener("keydown", esc); };
    const esc = (e) => { if (e.key === "Escape") close(); };
    o.addEventListener("click", close);
    addEventListener("keydown", esc);
  }

  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let kPos = 0;
  addEventListener("keydown", (e) => {
    if (e.target === input || (e.target instanceof Element && e.target.matches("input"))) return;
    kPos = e.key.toLowerCase() === KONAMI[kPos].toLowerCase() ? kPos + 1 : (e.key === KONAMI[0] ? 1 : 0);
    if (kPos === KONAMI.length) {
      kPos = 0;
      found("konami");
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
