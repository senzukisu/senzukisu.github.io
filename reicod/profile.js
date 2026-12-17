(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // numbers count up from zero, keeping whatever words follow them ("3 days", "1 год")
  function countUp(sel) {
    if (still) return;
    document.querySelectorAll(sel).forEach((b) => {
      const m = b.textContent.match(/^([\d\s\u00a0,.]*\d)(.*)$/s);
      if (!m) return;
      const to = parseFloat(m[1].replace(/[\s\u00a0,]/g, ""));
      if (!isFinite(to) || to === 0) return;
      const tail = m[2], fmt = (n) => Math.round(n).toLocaleString(document.documentElement.lang || "en");
      const t0 = performance.now(), dur = Math.min(1400, 500 + to * 40);
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        b.textContent = fmt(to * e) + tail;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  // number the children so CSS can stagger them
  const stagger = (sel) => document.querySelectorAll(sel).forEach((e, k) => e.style.setProperty("--k", k));
  // cards fade in one by one as they scroll into view; their insides animate only then
  const seenCards = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target, sibs = [...el.parentElement.children].filter((c) => c.classList.contains("pic") && !c.classList.contains("is-in"));
    setTimeout(() => el.classList.add("is-in"), Math.max(0, sibs.indexOf(el)) * 90);
    seenCards.unobserve(el);
    if (el.classList.contains("pic--act")) countUp("#piStreak b");
  }), { threshold: 0.15 });
  document.querySelectorAll(".pic").forEach((c) => seenCards.observe(c));
  const T = (en, ru) => window.rcLang.t(en, ru);
  const ru = () => document.documentElement.lang === "ru";
  const auth = window.rcAuth;
  // ?u=login opens anyone's profile, read from public GitHub data only. Your own login means your own page.
  const asked = (new URLSearchParams(location.search).get("u") || "").trim();
  const wanted = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(asked) ? asked : "";
  const isPublic = () => !!wanted && (!auth.profile || auth.profile.login.toLowerCase() !== wanted.toLowerCase());
  let pub = null;
  const shareUrl = (login) => `${location.origin}${location.pathname}?u=${encodeURIComponent(login)}`;


  $("#gateBtn").addEventListener("click", () => auth.signIn());
  $("#pOut").addEventListener("click", () => auth.signOut());
  $("#pShare").addEventListener("click", async () => {
    const p = isPublic() ? pub : auth.profile;
    if (!p) return;
    const url = shareUrl(p.login), title = `${p.name || p.login} · ReiCod`;
    // phones get the system share sheet; computers get the link copied
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title, url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); } catch { return; }
    const btn = $("#pShare"), label = btn.querySelector("span");
    btn.classList.add("is-copied"); label.textContent = T("Link copied", "Ссылка скопирована");
    setTimeout(() => { btn.classList.remove("is-copied"); label.textContent = T("Share", "Поделиться"); }, 1600);
  });

  const num = (n) => Number(n || 0).toLocaleString(ru() ? "ru-RU" : "en-US");
  const date = (iso, opts) => new Date(iso).toLocaleDateString(ru() ? "ru-RU" : "en-US", opts);
  function plural(n, one, few, many) { // Russian plurals
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? few : many;
  }
  function years(iso) {
    const y = Math.floor((Date.now() - new Date(iso)) / (365.25 * 864e5));
    if (y < 1) return T("less than a year", "меньше года");
    return ru() ? `${y} ${plural(y, "год", "года", "лет")}` : `${y} year${y === 1 ? "" : "s"}`;
  }

  function render(p) {
    const open = isPublic();
    if (open) p = pub;
    document.body.classList.toggle("is-public", open);
    $("#gate").hidden = !!p || (open && !pub);
    $("#me").hidden = !p;
    document.body.classList.toggle("is-in", !!p);
    $("#pOut").hidden = open;
    $("#pubBar").hidden = !open;
    if (open && p) {
      $("#pubText").innerHTML = T(`You're looking at <b>@${escH(p.login)}</b>'s ReiCod profile.`, `Это профиль ReiCod пользователя <b>@${escH(p.login)}</b>.`);
      $("#pubCta").textContent = auth.profile ? T("Back to my profile", "К моему профилю") : T("Make your own", "Сделать свой");
      $("#pubCta").onclick = auth.profile ? null : (e) => { e.preventDefault(); auth.signIn(); };
      document.title = `${p.name || p.login} · ReiCod`;
    }
    if (!p) return;
    $("#pAvatar").src = auth.sized(p.avatar, 264);
    $("#pName").textContent = p.name || p.login;
    $("#pLogin").textContent = `@${p.login}`;
    $("#pLogin").href = p.url;
    $("#pGh").href = p.url;
    $("#pBio").textContent = p.bio || "";
    $("#pBio").hidden = !p.bio;
    const facts = [p.location, p.company, p.blog && p.blog.replace(/^https?:\/\//, "")].filter(Boolean);
    $("#pFacts").textContent = facts.join(" · ");
    $("#pFacts").hidden = !facts.length;
    const stats = [
      [num(p.repos), T("public repos", "публичных репозиториев")],
      [num(p.followers), T("followers", "подписчиков")],
      [num(p.following), T("following", "подписок")],
      [years(p.since), T(`on GitHub, since ${date(p.since, { year: "numeric", month: "long" })}`, `на GitHub, с ${new Date(p.since).getFullYear()} года`)],
    ];
    $("#pStats").innerHTML = stats.map(([v, l], i) => `<div class="stat" style="--i:${i}"><b>${v}</b><span>${l}</span></div>`).join("");
    countUp("#pStats b");
    if (open) {
      $("#pFine").textContent = T("Everything here comes from public GitHub data and is read right in your browser.", "Всё здесь — публичные данные GitHub, они читаются прямо в вашем браузере.");
      return;
    }
    $("#pFine").textContent = T(
      `Signed in until ${date(p.exp, { day: "numeric", month: "long" })}. ReiCod reads only your public GitHub profile and keeps nothing on a server.`,
      `Вход действует до ${date(p.exp, { day: "numeric", month: "long" })}. ReiCod читает только ваш публичный профиль GitHub и ничего не хранит на сервере.`,
    );
  }
  /* ---------- insights from public GitHub data (read in this browser, cached for an hour) ---------- */
  const escH = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const REICOD = new Set(["Rust", "Python", "TypeScript", "JavaScript", "Go", "C", "C++", "C#", "Java", "Kotlin", "SQL", "Lua", "Shell", "PowerShell", "JSON", "TOML", "YAML", "Markdown", "HTML", "CSS", "Ruby", "PHP", "Swift", "Zig", "Haskell", "Elixir", "Scala", "Dart", "Nix"]);
  const LCOL = { Rust: "#dea584", Python: "#3572A5", TypeScript: "#3178c6", JavaScript: "#f1e05a", Go: "#00ADD8", C: "#555555", "C++": "#f34b7d", "C#": "#178600", Java: "#b07219", Kotlin: "#A97BFF", Lua: "#000080", Shell: "#89e051", PowerShell: "#012456", HTML: "#e34c26", CSS: "#563d7c", Ruby: "#701516", PHP: "#4F5D95", Swift: "#F05138", Zig: "#ec915c", Haskell: "#5e5086", Elixir: "#6e4a7e", Scala: "#c22d40", Dart: "#00B4AB", Nix: "#7e7eff", Vue: "#41b883", "Jupyter Notebook": "#DA5B0B", GDScript: "#355570", Svelte: "#ff3e00" };
  const hue = (s) => `hsl(${[...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)} 55% 55%)`;
  const ago = (iso) => {
    const d = Math.round((Date.now() - new Date(iso)) / 864e5);
    if (d < 1) return T("today", "сегодня");
    if (d < 31) return ru() ? `${d} ${plural(d, "день", "дня", "дней")} назад` : `${d} day${d === 1 ? "" : "s"} ago`;
    const m = Math.round(d / 30);
    if (m < 12) return ru() ? `${m} ${plural(m, "месяц", "месяца", "месяцев")} назад` : `${m} month${m === 1 ? "" : "s"} ago`;
    const y = Math.round(d / 365); return ru() ? `${y} ${plural(y, "год", "года", "лет")} назад` : `${y} year${y === 1 ? "" : "s"} ago`;
  };
  let data = null, loadedFor = null;

  async function gh(url) {
    const r = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
    if (r.status === 403 || r.status === 429) throw new Error("limit");
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }
  async function load(login) {
    const key = `reicod-insights-${login}`;
    try { const c = JSON.parse(localStorage.getItem(key)); if (c && Date.now() - c.at < 3600e3) return c.d; } catch { /* ignore */ }
    const repos = (await gh(`https://api.github.com/users/${login}/repos?per_page=100&sort=pushed`)).filter((r) => !r.fork);
    let events = [];
    for (let page = 1; page <= 3; page++) {
      const ev = await gh(`https://api.github.com/users/${login}/events/public?per_page=100&page=${page}`).catch(() => []);
      events = events.concat(ev);
      if (ev.length < 100) break;
    }
    const gists = await gh(`https://api.github.com/users/${login}/gists?per_page=100`).catch(() => []);
    const d = {
      notes: gists.filter(ReiNotes.isNote).map((g) => ({ id: g.id, title: ReiNotes.titleOf(g), files: Object.keys(g.files).filter((f) => /\.(md|markdown)$/i.test(f)).length, at: g.updated_at })),
      repos: repos.map((r) => ({ name: r.name, full: r.full_name, desc: r.description || "", lang: r.language, stars: r.stargazers_count, pushed: r.pushed_at, url: r.html_url, clone: r.clone_url })),
      events: events.map((e) => ({ type: e.type, at: e.created_at, n: e.type === "PushEvent" ? Math.max(1, e.payload?.size || e.payload?.commits?.length || 1) : 1 })),
    };
    try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), d })); } catch { /* full */ }
    return d;
  }

  function drawInsights(p) {
    if (!data) return;
    drawNotes(p);
    const { repos, events } = data;

    // languages: by number of your own repos
    const counts = {};
    repos.forEach((r) => { if (r.lang) counts[r.lang] = (counts[r.lang] || 0) + 1; });
    const langs = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const total = langs.reduce((a, [, n]) => a + n, 0) || 1;
    const top = langs.slice(0, 6), rest = langs.slice(6).reduce((a, [, n]) => a + n, 0);
    const parts = rest ? [...top, [T("Other", "Другие"), rest]] : top;
    $("#piLangBar").innerHTML = parts.length ? parts.map(([l, n], i) => `<i style="--w:${(n / total) * 100}%;--lc:${LCOL[l] || hue(l)};--d:${i * 80}ms" title="${escH(l)}"></i>`).join("") : `<i class="sk"></i>`;
    $("#piLangList").innerHTML = parts.map(([l, n]) => `<li><span class="dot" style="--lc:${LCOL[l] || hue(l)}"></span>${escH(l)}<em>${Math.round((n / total) * 100)}%</em>${REICOD.has(l) ? `<span class="ok" title="${T("ReiCod highlights it", "ReiCod его подсвечивает")}">✓</span>` : ""}</li>`).join("") || `<li class="muted">${T("No public code yet", "Публичного кода пока нет")}</li>`;
    const known = langs.filter(([l]) => REICOD.has(l)).length;
    $("#piLangFoot").textContent = langs.length ? T(`ReiCod highlights ${known} of your ${langs.length} languages.`, `ReiCod подсвечивает ${known} из ${langs.length} ваших языков.`) : "";

    // activity: 13 weeks, Monday first, ending this week
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const end = new Date(today); end.setDate(end.getDate() + (6 - ((end.getDay() + 6) % 7)));
    const start = new Date(end); start.setDate(start.getDate() - 7 * 13 + 1);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    // events carry UTC dates: count them under local days
    const local = {};
    events.forEach((e) => { const k = iso(new Date(e.at)); local[k] = (local[k] || 0) + e.n; });
    const max = Math.max(1, ...Object.values(local));
    let cells = "", active = 0, sum = 0;
    for (let d = new Date(start), i = 0; d <= end; d.setDate(d.getDate() + 1), i++) {
      const k = iso(d), n = local[k] || 0, future = d > today;
      if (n && !future) { active++; sum += n; }
      const lvl = future ? -1 : n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4));
      cells += `<i class="l${lvl}" style="--d:${i * 6}ms" title="${k}: ${n}"></i>`;
    }
    $("#piHeat").innerHTML = cells;
    // month names over the week where a month starts
    const MON = ru() ? ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let months = "", last = -1;
    for (let w = 0; w < 13; w++) {
      const d = new Date(start); d.setDate(d.getDate() + w * 7);
      const m = d.getMonth();
      months += `<span>${m !== last && (w > 0 || d.getDate() <= 7) ? MON[m] : ""}</span>`;
      last = m;
    }
    $("#piMonths").innerHTML = months;
    // which weekday is the busiest
    const wd = [0, 0, 0, 0, 0, 0, 0];
    Object.entries(local).forEach(([k, n]) => { const d = new Date(`${k}T12:00:00`); if (d >= start && d <= today) wd[(d.getDay() + 6) % 7] += n; });
    const busy = wd.indexOf(Math.max(...wd));
    const WD = ru() ? ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"] : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    // streaks
    let cur = 0, best = 0, run = 0;
    for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) { if (local[iso(d)]) { run++; best = Math.max(best, run); } else run = 0; }
    for (let d = new Date(today); ; d.setDate(d.getDate() - 1)) { if (local[iso(d)]) cur++; else if (+d === +today) continue; else break; if (cur > 400) break; }
    const days = (n) => ru() ? `${n} ${plural(n, "день", "дня", "дней")}` : `${n} day${n === 1 ? "" : "s"}`;
    $("#piStreak").innerHTML = `<span><b>${days(cur)}</b>${T("current streak", "текущая серия")}</span><span><b>${days(best)}</b>${T("best streak", "лучшая серия")}</span><span><b>${days(active)}</b>${T("with activity", "с активностью")}</span><span><b>${sum ? WD[busy] : "—"}</b>${T("busiest day", "самый активный день")}</span>`;

    // time of day
    const buckets = [0, 0, 0, 0]; // morning 5–12, day 12–17, evening 17–23, night 23–5
    events.forEach((e) => { const h = new Date(e.at).getHours(); buckets[h >= 5 && h < 12 ? 0 : h >= 12 && h < 17 ? 1 : h >= 17 && h < 23 ? 2 : 3] += e.n; });
    const bmax = Math.max(1, ...buckets), win = buckets.indexOf(Math.max(...buckets));
    const NAMES = [["Morning", "Утро"], ["Day", "День"], ["Evening", "Вечер"], ["Night", "Ночь"]];
    const WHO = [["Early bird 🐦", "Жаворонок 🐦"], ["Daytime coder ☀️", "Дневной кодер ☀️"], ["Evening coder 🌆", "Вечерний кодер 🌆"], ["Night owl 🦉", "Ночная сова 🦉"]];
    $("#piWho").textContent = events.length ? T(...WHO[win]) : T("Not enough activity yet", "Пока мало активности");
    $("#piClock").innerHTML = buckets.map((n, i) => `<div class="${i === win && events.length ? "is-top" : ""}"><i style="--h:${(n / bmax) * 100}%;--d:${i * 90}ms"></i><span>${T(...NAMES[i])}</span></div>`).join("");

    // badges
    const stars = repos.reduce((a, r) => a + r.stars, 0);
    const yearsOn = (Date.now() - new Date(p.since)) / (365.25 * 864e5);
    const B = [
      ["🌱", ["Early adopter", "Ранний пользователь"], ["Signed in while ReiCod was 0.3", "Вошли, когда ReiCod был версии 0.3"], true],
      ["🦀", ["Rustacean", "Растовик"], ["Has a Rust repository", "Есть репозиторий на Rust"], !!counts.Rust],
      ["🧩", ["Polyglot", "Полиглот"], ["Five or more languages", "Пять языков или больше"], langs.length >= 5],
      ["⭐", ["Starry", "Звёздный"], ["10+ stars across your repos", "10+ звёзд на ваших репозиториях"], stars >= 10],
      ["🔥", ["On a roll", "В ударе"], ["A 7-day streak in the last 90 days", "Серия в 7 дней за последние 90 дней"], best >= 7],
      ["🚀", ["Shipper", "Релизер"], ["Published a release recently", "Недавно выпустили релиз"], events.some((e) => e.type === "ReleaseEvent")],
      ["🏛", ["Veteran", "Ветеран"], ["On GitHub for 5+ years", "На GitHub 5+ лет"], yearsOn >= 5],
      ["🧭", ["Explorer", "Исследователь"], ["20+ public repositories", "20+ публичных репозиториев"], repos.length >= 20],
    ];
    $("#piBadges").innerHTML = B.map(([ico, name, why, got], i) => `<div class="badge${got ? " is-got" : ""}" style="--d:${i * 60}ms" title="${escH(T(...why))}"><span>${ico}</span><b>${T(...name)}</b><small>${T(...why)}</small></div>`).join("");

    // top repositories: stars first, then most recently pushed
    const best6 = [...repos].sort((a, b) => b.stars - a.stars || new Date(b.pushed) - new Date(a.pushed)).slice(0, 6);
    $("#piRepos").innerHTML = best6.map((r) => `
      <div class="repo">
        <a class="repo__name" href="${escH(r.url)}" target="_blank" rel="noopener">${escH(r.name)}</a>
        <p>${escH(r.desc) || `<span class="muted">${T("No description", "Без описания")}</span>`}</p>
        <div class="repo__meta">${r.lang ? `<span><span class="dot" style="--lc:${LCOL[r.lang] || hue(r.lang)}"></span>${escH(r.lang)}</span>` : ""}<span>★ ${num(r.stars)}</span><span>${ago(r.pushed)}</span>
        <button class="repo__clone" type="button" data-clone="${escH(r.clone)}" title="git clone ${escH(r.clone)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M8 8h11v13H8zM5 16H4V3h11v1"/></svg><span>git clone</span></button></div>
      </div>`).join("") || `<p class="muted">${T("No public repositories yet.", "Публичных репозиториев пока нет.")}</p>`;
    stagger("#piLangList li"); stagger("#piStreak span"); stagger("#piRepos .repo");
    if (document.querySelector(".pic--act.is-in")) countUp("#piStreak b");
  }

  function drawNotes(p) {
    const list = data.notes || [], mine = !isPublic();
    $("#piNotes").innerHTML = list.length
      ? list.slice(0, 8).map((n, i) => `<div class="pnote" style="--d:${i * 60}ms">
          <a class="pnote__link" href="note.html?g=${encodeURIComponent(n.id)}">
            <span class="pnote__ico"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-note"/></svg></span>
            <span class="pnote__t">${escH(n.title)}</span>
            <span class="pnote__m">${n.files > 1 ? `${n.files} ${ru() ? plural(n.files, "заметка", "заметки", "заметок") : "notes"} · ` : ""}${ago(n.at)}</span></a>
          <button class="pnote__share" type="button" data-note="${escH(n.id)}" data-title="${escH(n.title)}" title="${T("Share this note", "Поделиться заметкой")}" aria-label="${T("Share this note", "Поделиться заметкой")}"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></g></svg></button>
        </div>`).join("")
      : `<p class="pnotes__empty">${mine
          ? T("Nothing published yet. In ReiCod, open a note and choose <b>Publish</b>: it becomes a public gist and shows up here.", "Пока ничего не опубликовано. В ReiCod откройте заметку и выберите <b>Опубликовать</b>: она станет публичным gist и появится здесь.")
          : T(`@${escH(p.login)} hasn't published any notes yet.`, `@${escH(p.login)} пока не публиковал заметок.`)}</p>`;
  }
  $("#piNotes").addEventListener("click", async (e) => {
    const b = e.target.closest(".pnote__share"); if (!b) return;
    const url = new URL(`note.html?g=${b.dataset.note}`, location.href).href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: b.dataset.title, url }); return; } catch (er) { if (er && er.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); } catch { return; }
    b.classList.add("is-copied"); b.dataset.tip = T("Link copied", "Ссылка скопирована");
    setTimeout(() => { b.classList.remove("is-copied"); delete b.dataset.tip; }, 1400);
  });
  async function insights(p) {
    if (!p || loadedFor === p.login) { drawInsights(p); return; }
    loadedFor = p.login;
    $("#piErr").hidden = true;
    try { data = await load(p.login); drawInsights(p); }
    catch (e) {
      loadedFor = null;
      $("#piErr").hidden = false;
      $("#piErr").textContent = e.message === "limit"
        ? T("GitHub asked us to slow down. Your stats will be back within the hour.", "GitHub попросил притормозить. Статистика вернётся в течение часа.")
        : T("Couldn't load your GitHub stats right now.", "Не получилось загрузить статистику GitHub.");
    }
  }

  // copy buttons: the README badge and "git clone"
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    btn.classList.add("is-copied");
    const label = btn.querySelector("span") || btn, was = label.textContent;
    label.textContent = T("Copied", "Скопировано");
    setTimeout(() => { btn.classList.remove("is-copied"); label.textContent = was; }, 1400);
  }
  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-clone]"); if (c) copy(`git clone ${c.dataset.clone}`, c);
    const m = e.target.closest("[data-copy]"); if (m) copy($(m.dataset.copy).textContent, m);
  });

  async function loadPublic() {
    $("#gate").hidden = true;
    try {
      const u = await gh(`https://api.github.com/users/${encodeURIComponent(wanted)}`);
      pub = { login: u.login, name: u.name, avatar: u.avatar_url, url: u.html_url, bio: u.bio, location: u.location, blog: u.blog, company: u.company,
        repos: u.public_repos, followers: u.followers, following: u.following, since: u.created_at };
      render(pub); insights(pub);
    } catch (e) {
      pub = null;
      $("#me").hidden = true;
      const g = $("#gate"); g.hidden = false;
      g.querySelector("h1").textContent = e.message === "404" ? T(`No GitHub user called @${wanted}`, `На GitHub нет пользователя @${wanted}`) : T("Couldn't open this profile", "Не получилось открыть этот профиль");
      g.querySelector("p").textContent = e.message === "limit" ? T("GitHub asked us to slow down. Try again in a bit.", "GitHub попросил притормозить. Попробуйте чуть позже.") : T("Check the link, or sign in to see your own profile.", "Проверьте ссылку или войдите, чтобы увидеть свой профиль.");
    }
  }
  auth.onChange((p) => { if (!isPublic() && p) insights(p); });
  auth.onChange(() => { if (!isPublic()) render(auth.profile); else if (pub) render(pub); });
  if (wanted) loadPublic();
  document.addEventListener("rc:lang", () => {
    const p = isPublic() ? pub : auth.profile;
    render(p); if (p) drawInsights(p);
  });
  auth.check(); // make sure the session is still good
})();
