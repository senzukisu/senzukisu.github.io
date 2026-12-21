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
  const T = (en, ru, uk) => window.rcLang.t(en, ru, uk);
  const ru = () => document.documentElement.lang === "ru";
  const uk = () => document.documentElement.lang === "uk";
  const slav = () => ru() || uk(); // Russian and Ukrainian share the plural rules
  const auth = window.rcAuth;
  // ?u=login opens anyone's profile, read from public GitHub data only. Your own login means your own page.
  const asked = (new URLSearchParams(location.search).get("u") || "").trim();
  const wanted = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(asked) ? asked : "";
  // &view=guest shows your own page exactly as visitors see it
  const asGuest = new URLSearchParams(location.search).get("view") === "guest";
  const isPublic = () => !!wanted && (asGuest || !auth.profile || auth.profile.login.toLowerCase() !== wanted.toLowerCase());
  if (asGuest && wanted) {
    const bar = document.createElement("div");
    bar.className = "guestbar"; bar.setAttribute("role", "status");
    const own = () => auth.profile && auth.profile.login.toLowerCase() === wanted.toLowerCase();
    const draw = () => {
      bar.hidden = !own();
      bar.innerHTML = `<span>👁️ ${T("This is how visitors see your profile.", "Так ваш профиль видят другие.", "Так ваш профіль бачать інші.")}</span><a class="btn btn--primary btn--sm" href="profile.html">${T("Back to editing", "Вернуться к настройке", "Повернутися до налаштування")}</a>`;
    };
    draw(); document.addEventListener("rc:lang", draw); auth.onChange(draw);
    document.body.appendChild(bar);
  }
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
    btn.classList.add("is-copied"); label.textContent = T("Link copied", "Ссылка скопирована", "Посилання скопійовано");
    setTimeout(() => { btn.classList.remove("is-copied"); label.textContent = T("Share", "Поделиться", "Поділитися"); }, 1600);
  });

  const num = (n) => Number(n || 0).toLocaleString(window.rcLang.locale());
  const date = (iso, opts) => new Date(iso).toLocaleDateString(window.rcLang.locale(), opts);
  function plural(n, one, few, many) { // Russian plurals
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? few : many;
  }
  function years(iso) {
    const y = Math.floor((Date.now() - new Date(iso)) / (365.25 * 864e5));
    if (y < 1) return T("less than a year", "меньше года", "менше року");
    return ru() ? `${y} ${plural(y, "год", "года", "лет")}` : uk() ? `${y} ${plural(y, "рік", "роки", "років")}` : `${y} year${y === 1 ? "" : "s"}`;
  }

  // for profile-look.js: whose profile is on screen, and is it yours
  window.rcProfile = { badges: [], current: () => (isPublic() ? pub : auth.profile), mine: () => !isPublic() && !!auth.profile,
    redraw: () => { const p = isPublic() ? pub : auth.profile; if (allRepos.length) drawRepos(); drawNotes(p); } };
  function render(p) {
    const open = isPublic();
    if (open) p = pub;
    document.body.classList.toggle("is-public", open);
    $("#gate").hidden = !!p || (open && !pub);
    $("#me").hidden = !p;
    document.body.classList.toggle("is-in", !!p);
    $("#pOut").hidden = open;
    // in visitor view of your own page the bottom strip says it all
    $("#pubBar").hidden = !open || (asGuest && !!auth.profile && auth.profile.login.toLowerCase() === wanted.toLowerCase());
    if (open && p) {
      $("#pubText").innerHTML = T(`You're looking at <b>@${escH(p.login)}</b>'s ReiCod profile.`, `Это профиль ReiCod пользователя <b>@${escH(p.login)}</b>.`, `Це профіль ReiCod користувача <b>@${escH(p.login)}</b>.`);
      $("#pubCta").textContent = auth.profile ? T("Back to my profile", "К моему профилю", "До мого профілю") : T("Make your own", "Сделать свой", "Створити свій");
      $("#pubCta").onclick = auth.profile ? null : (e) => { e.preventDefault(); auth.signIn(); };
      document.title = `${p.name || p.login} · ReiCod`;
    }
    if (!p) return;
    document.dispatchEvent(new CustomEvent("rc:profile", { detail: p }));
    $("#pAvatar").src = auth.sized(p.avatar, 264);
    $("#pName").textContent = p.name || p.login;
    $("#pLogin").textContent = `@${p.login}`;
    $("#pLogin").href = p.url;
    $("#pGh").href = p.url;
    $("#pBio").textContent = p.bio || "";
    $("#pBio").hidden = !p.bio;
    const facts = [p.location, p.company].filter(Boolean);
    const site = p.blog && p.blog.replace(/^https?:\/\//, "").replace(/\/$/, "");
    // the website can be hidden from visitors in Settings; the owner still sees it, struck through
    const siteOff = ((window.rcLook && window.rcLook.get()) || {}).hide?.includes("site");
    // a row of small facts under the login, so the header never looks empty
    const chip = (t, cls = "") => `<span class="fact${cls}">${t}</span>`;
    $("#pFacts").innerHTML = [
      ...facts.map((f) => chip(escH(f))),
      ...(site && !(siteOff && isPublic()) ? [`<span class="fact fact--site${siteOff ? " is-guestoff" : ""}" title="${siteOff ? escH(T("Hidden from visitors", "Скрыто от гостей", "Приховано від гостей")) : ""}">${escH(site)}</span>`] : []),
      chip(escH(T(`since ${new Date(p.since).getFullYear()}`, `с ${new Date(p.since).getFullYear()}`, `з ${new Date(p.since).getFullYear()}`))),
      chip(escH(ru() ? `${p.repos} ${plural(p.repos, "репозиторий", "репозитория", "репозиториев")}` : uk() ? `${p.repos} ${plural(p.repos, "репозиторій", "репозиторії", "репозиторіїв")}` : `${p.repos} repo${p.repos === 1 ? "" : "s"}`)),
      `<span class="fact fact--lang" id="pTopLang" hidden></span>`,
    ].join("");
    $("#pFacts").hidden = false;
    const stats = [
      [num(p.repos), T("public repos", "публичных репозиториев", "публічних репозиторіїв")],
      [num(p.followers), T("followers", "подписчиков", "підписників")],
      [num(p.following), T("following", "подписок", "підписок")],
      [years(p.since), T(`on GitHub, since ${date(p.since, { year: "numeric", month: "long" })}`, `на GitHub, с ${new Date(p.since).getFullYear()} года`, `на GitHub, з ${new Date(p.since).getFullYear()} року`)],
    ];
    const SI = [
      ["var(--blue)", '<path d="M4 4h16v16H4z"/><path d="M4 9h16M9 4v16"/>'],
      ["var(--purple)", '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M19 20a6 6 0 0 0-3-5.2"/>'],
      ["var(--green)", '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'],
      ["var(--orange, #f0a35e)", '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
    ];
    $("#pStats").innerHTML = stats.map(([v, l], i) => `<div class="stat" style="--i:${i};--c:${SI[i][0]}"><span class="stat__ico" aria-hidden="true"><svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SI[i][1]}</g></svg></span><b>${v}</b><span>${l}</span></div>`).join("");
    countUp("#pStats b");
    if (open) {
      $("#pFine").textContent = T("Everything here comes from public GitHub data and is read right in your browser.", "Всё здесь — публичные данные GitHub, они читаются прямо в вашем браузере.", "Усе тут — публічні дані GitHub, вони читаються просто у вашому браузері.");
      return;
    }
    $("#pFine").textContent = T(
      `Signed in until ${date(p.exp, { day: "numeric", month: "long" })}. ReiCod reads only your public GitHub profile. The server keeps just your profile look and when you last signed in.`,
      `Вход действует до ${date(p.exp, { day: "numeric", month: "long" })}. ReiCod читает только ваш публичный профиль GitHub. На сервере хранится лишь оформление профиля и время последнего входа.`,
      `Вхід діє до ${date(p.exp, { day: "numeric", month: "long" })}. ReiCod читає лише ваш публічний профіль GitHub. На сервері зберігається тільки оформлення профілю й час останнього входу.`,
    );
  }
  /* ---------- insights from public GitHub data (read in this browser, cached for an hour) ---------- */
  const escH = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const REICOD = new Set(["Rust", "Python", "TypeScript", "JavaScript", "Go", "C", "C++", "C#", "Java", "Kotlin", "SQL", "Lua", "Shell", "PowerShell", "JSON", "TOML", "YAML", "Markdown", "HTML", "CSS", "Ruby", "PHP", "Swift", "Zig", "Haskell", "Elixir", "Scala", "Dart", "Nix"]);
  const LCOL = { Rust: "#dea584", Python: "#3572A5", TypeScript: "#3178c6", JavaScript: "#f1e05a", Go: "#00ADD8", C: "#555555", "C++": "#f34b7d", "C#": "#178600", Java: "#b07219", Kotlin: "#A97BFF", Lua: "#000080", Shell: "#89e051", PowerShell: "#012456", HTML: "#e34c26", CSS: "#563d7c", Ruby: "#701516", PHP: "#4F5D95", Swift: "#F05138", Zig: "#ec915c", Haskell: "#5e5086", Elixir: "#6e4a7e", Scala: "#c22d40", Dart: "#00B4AB", Nix: "#7e7eff", Vue: "#41b883", "Jupyter Notebook": "#DA5B0B", GDScript: "#355570", Svelte: "#ff3e00" };
  const hue = (s) => `hsl(${[...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)} 55% 55%)`;
  const ago = (iso) => {
    const d = Math.round((Date.now() - new Date(iso)) / 864e5);
    if (d < 1) return T("today", "сегодня", "сьогодні");
    if (d < 31) return ru() ? `${d} ${plural(d, "день", "дня", "дней")} назад` : uk() ? `${d} ${plural(d, "день", "дні", "днів")} тому` : `${d} day${d === 1 ? "" : "s"} ago`;
    const m = Math.round(d / 30);
    if (m < 12) return ru() ? `${m} ${plural(m, "месяц", "месяца", "месяцев")} назад` : uk() ? `${m} ${plural(m, "місяць", "місяці", "місяців")} тому` : `${m} month${m === 1 ? "" : "s"} ago`;
    const y = Math.round(d / 365); return ru() ? `${y} ${plural(y, "год", "года", "лет")} назад` : uk() ? `${y} ${plural(y, "рік", "роки", "років")} тому` : `${y} year${y === 1 ? "" : "s"} ago`;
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
    let d = null, old = null;
    try { const c = JSON.parse(localStorage.getItem(key)); if (c) { old = c.d; if (Date.now() - c.at < 3600e3) d = c.d; } } catch { /* ignore */ }
    // if GitHub says "slow down", show the last copy we had instead of nothing
    if (!d) { try { d = await fresh(login, key); } catch (e) { if (old) return old; throw e; } }
    return d;
  }
  async function fresh(login, key) {
    const repos = (await gh(`https://api.github.com/users/${login}/repos?per_page=100&sort=pushed`)).filter((r) => !r.fork);
    let events = [];
    for (let page = 1; page <= 3; page++) {
      const ev = await gh(`https://api.github.com/users/${login}/events/public?per_page=100&page=${page}`).catch(() => []);
      events = events.concat(ev);
      if (ev.length < 100) break;
    }
    const d = {
      repos: repos.map((r) => ({ name: r.name, full: r.full_name, desc: r.description || "", lang: r.language, stars: r.stargazers_count, pushed: r.pushed_at, url: r.html_url, clone: r.clone_url })),
      events: events.map((e) => ({ type: e.type, at: e.created_at, n: e.type === "PushEvent" ? Math.max(1, e.payload?.size || e.payload?.commits?.length || 1) : 1 })),
    };
    try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), d })); } catch { /* full */ }
    return d;
  }

  function drawInsights(p) {
    if (!data) return;
    const { repos, events } = data;

    // languages: by number of your own repos
    const counts = {};
    repos.forEach((r) => { if (r.lang) counts[r.lang] = (counts[r.lang] || 0) + 1; });
    const langs = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    { const tl = $("#pTopLang"); if (tl && langs[0]) { tl.hidden = false; tl.innerHTML = `<i style="background:${LCOL[langs[0][0]] || "var(--acc, var(--blue))"}"></i>${escH(langs[0][0])}`; } }
    const total = langs.reduce((a, [, n]) => a + n, 0) || 1;
    const top = langs.slice(0, 6), rest = langs.slice(6).reduce((a, [, n]) => a + n, 0);
    const parts = rest ? [...top, [T("Other", "Другие", "Інші"), rest]] : top;
    $("#piLangBar").innerHTML = parts.length ? parts.map(([l, n], i) => `<i style="--w:${(n / total) * 100}%;--lc:${LCOL[l] || hue(l)};--d:${i * 80}ms" title="${escH(l)}"></i>`).join("") : `<i class="sk"></i>`;
    $("#piLangList").innerHTML = parts.map(([l, n]) => `<li><span class="dot" style="--lc:${LCOL[l] || hue(l)}"></span>${escH(l)}<em>${Math.round((n / total) * 100)}%</em>${REICOD.has(l) ? `<span class="ok" title="${T("ReiCod highlights it", "ReiCod его подсвечивает", "ReiCod її підсвічує")}">✓</span>` : ""}</li>`).join("") || `<li class="muted">${T("No public code yet", "Публичного кода пока нет", "Публічного коду поки немає")}</li>`;
    const known = langs.filter(([l]) => REICOD.has(l)).length;
    $("#piLangFoot").textContent = langs.length ? T(`ReiCod highlights ${known} of your ${langs.length} languages.`, `ReiCod подсвечивает ${known} из ${langs.length} ваших языков.`, `ReiCod підсвічує ${known} з ${langs.length} ваших мов.`) : "";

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
    const MON = ru() ? ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"] : uk() ? ["січ", "лют", "бер", "кві", "тра", "чер", "лип", "сер", "вер", "жов", "лис", "гру"] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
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
    const WD = ru() ? ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"] : uk() ? ["понеділок", "вівторок", "середа", "четвер", "п’ятниця", "субота", "неділя"] : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    // streaks
    let cur = 0, best = 0, run = 0;
    for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) { if (local[iso(d)]) { run++; best = Math.max(best, run); } else run = 0; }
    for (let d = new Date(today); ; d.setDate(d.getDate() - 1)) { if (local[iso(d)]) cur++; else if (+d === +today) continue; else break; if (cur > 400) break; }
    const days = (n) => ru() ? `${n} ${plural(n, "день", "дня", "дней")}` : uk() ? `${n} ${plural(n, "день", "дні", "днів")}` : `${n} day${n === 1 ? "" : "s"}`;
    $("#piStreak").innerHTML = `<span><b>${days(cur)}</b>${T("current streak", "текущая серия", "поточна серія")}</span><span><b>${days(best)}</b>${T("best streak", "лучшая серия", "найкраща серія")}</span><span><b>${days(active)}</b>${T("with activity", "с активностью", "з активністю")}</span><span><b>${sum ? WD[busy] : "—"}</b>${T("busiest day", "самый активный день", "найактивніший день")}</span>`;

    // time of day
    const buckets = [0, 0, 0, 0]; // morning 5–12, day 12–17, evening 17–23, night 23–5
    events.forEach((e) => { const h = new Date(e.at).getHours(); buckets[h >= 5 && h < 12 ? 0 : h >= 12 && h < 17 ? 1 : h >= 17 && h < 23 ? 2 : 3] += e.n; });
    const bmax = Math.max(1, ...buckets), win = buckets.indexOf(Math.max(...buckets));
    const NAMES = [["Morning", "Утро", "Ранок"], ["Day", "День", "День"], ["Evening", "Вечер", "Вечір"], ["Night", "Ночь", "Ніч"]];
    const WHO = [["Early bird 🐦", "Жаворонок 🐦", "Жайворонок 🐦"], ["Daytime coder ☀️", "Дневной кодер ☀️", "Денний кодер ☀️"], ["Evening coder 🌆", "Вечерний кодер 🌆", "Вечірній кодер 🌆"], ["Night owl 🦉", "Ночная сова 🦉", "Нічна сова 🦉"]];
    $("#piWho").textContent = events.length ? T(...WHO[win]) : T("Not enough activity yet", "Пока мало активности", "Поки мало активності");
    $("#piClock").innerHTML = buckets.map((n, i) => `<div class="${i === win && events.length ? "is-top" : ""}"><i style="--h:${(n / bmax) * 100}%;--d:${i * 90}ms"></i><span>${T(...NAMES[i])}</span></div>`).join("");

    // badges
    const stars = repos.reduce((a, r) => a + r.stars, 0);
    const yearsOn = (Date.now() - new Date(p.since)) / (365.25 * 864e5);
    const B = [
      ["🌱", ["Early adopter", "Ранний пользователь", "Ранній користувач"], ["Signed in while ReiCod was 0.3", "Вошли, когда ReiCod был версии 0.3", "Увійшли, коли ReiCod був версії 0.3"], true],
      ["🦀", ["Rustacean", "Растовик", "Растовик"], ["Has a Rust repository", "Есть репозиторий на Rust", "Є репозиторій на Rust"], !!counts.Rust],
      ["🧩", ["Polyglot", "Полиглот", "Поліглот"], ["Five or more languages", "Пять языков или больше", "П’ять мов або більше"], langs.length >= 5],
      ["⭐", ["Starry", "Звёздный", "Зірковий"], ["10+ stars across your repos", "10+ звёзд на ваших репозиториях", "10+ зірок на ваших репозиторіях"], stars >= 10],
      ["🔥", ["On a roll", "В ударе", "У ударі"], ["A 7-day streak in the last 90 days", "Серия в 7 дней за последние 90 дней", "Серія в 7 днів за останні 90 днів"], best >= 7],
      ["🚀", ["Shipper", "Релизер", "Релізер"], ["Published a release recently", "Недавно выпустили релиз", "Нещодавно випустили реліз"], events.some((e) => e.type === "ReleaseEvent")],
      ["🏛", ["Veteran", "Ветеран", "Ветеран"], ["On GitHub for 5+ years", "На GitHub 5+ лет", "На GitHub 5+ років"], yearsOn >= 5],
      ["🧭", ["Explorer", "Исследователь", "Дослідник"], ["20+ public repositories", "20+ публичных репозиториев", "20+ публічних репозиторіїв"], repos.length >= 20],
    ];
    const BID = ["early","rust","poly","star","roll","ship","vet","expl"];
    if (isAdminLogin(p)) { B.unshift(ADMIN_B); BID.unshift("admin"); }
    window.rcProfile.badges = B.map((b, i) => ({ id: BID[i], ico: b[0], name: b[1], why: b[2], got: !!b[3] }));
    document.dispatchEvent(new CustomEvent("rc:badges"));
    $("#piBadges").innerHTML = B.map(([ico, name, why, got], i) => `<div class="badge${got ? " is-got" : ""}" style="--d:${i * 60}ms" title="${escH(T(...why))}"><span>${ico}</span><b>${T(...name)}</b><small>${T(...why)}</small></div>`).join("");

    allRepos = repos; drawRepos();
    stagger("#piLangList li"); stagger("#piStreak span");
    if (document.querySelector(".pic--act.is-in")) countUp("#piStreak b");
  }

const ADMIN_B = ["🛡️", ["Admin", "Админ", "Адмін"], ["Runs ReiCod and this site", "Создатель ReiCod и администратор сайта", "Творець ReiCod і адміністратор сайту"], true];
  const isAdminLogin = (p) => p && (p.id === 204467243 || String(p.login || "").toLowerCase() === "senzukisu");
  /* ---------- repositories: pinned ones first; the owner sees them all and can pin up to 6 ---------- */
  let allRepos = [];
  const lookNow = () => (window.rcLook && window.rcLook.get()) || {};
  const I_PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M8 3h8l-1 6 3 4H6l3-4z"/></g></svg>';
  function drawRepos() {
    const mine = !isPublic(), pins = (lookNow().repos || []).filter((n) => allRepos.some((r) => r.name === n));
    const byRank = [...allRepos].sort((a, b) => b.stars - a.stars || new Date(b.pushed) - new Date(a.pushed));
    const pinned = pins.map((n) => allRepos.find((r) => r.name === n));
    const rest = byRank.filter((r) => !pins.includes(r.name));
    const list = mine ? [...pinned, ...rest].slice(0, 30) : [...pinned, ...rest].slice(0, Math.max(6, pinned.length));
    $("#piRepoHint").textContent = mine
      ? T(`Pin up to 6: pinned ones come first for visitors (${pins.length}/6)`, `Закрепите до 6: гости увидят их первыми (${pins.length}/6)`, `Закріпіть до 6: гості побачать їх першими (${pins.length}/6)`)
      : T("copy a git clone and open it in ReiCod", "скопируйте git clone и откройте в ReiCod", "скопіюйте git clone і відкрийте в ReiCod");
    $("#piRepos").innerHTML = list.map((r) => {
      const on = pins.includes(r.name);
      return `
      <div class="repo${on ? " is-pinned" : ""}">
        <div class="repo__top"><a class="repo__name" href="${escH(r.url)}" target="_blank" rel="noopener">${escH(r.name)}</a>
        ${mine ? `<button class="repo__pin${on ? " is-on" : ""}" type="button" data-pin="${escH(r.name)}" aria-pressed="${on}" title="${on ? T("Unpin", "Открепить", "Відкріпити") : T("Pin", "Закрепить", "Закріпити")}">${I_PIN}</button>` : on ? `<span class="repo__pinned" title="${T("Pinned", "Закреплён", "Закріплено")}">${I_PIN}</span>` : ""}</div>
        <p>${escH(r.desc) || `<span class="muted">${T("No description", "Без описания", "Без опису")}</span>`}</p>
        <div class="repo__meta">${r.lang ? `<span><span class="dot" style="--lc:${LCOL[r.lang] || hue(r.lang)}"></span>${escH(r.lang)}</span>` : ""}<span>★ ${num(r.stars)}</span><span>${ago(r.pushed)}</span>
        <button class="repo__clone" type="button" data-clone="${escH(r.clone)}" title="git clone ${escH(r.clone)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M8 8h11v13H8zM5 16H4V3h11v1"/></svg><span>git clone</span></button></div>
      </div>`;
    }).join("") || `<p class="muted">${T("No public repositories yet.", "Публичных репозиториев пока нет.", "Публічних репозиторіїв поки немає.")}</p>`;
    stagger("#piRepos .repo");
    const n = $("#tabRepoN"); if (n) n.textContent = allRepos.length || "";
  }
  $("#piRepos").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pin]"); if (!b || !window.rcLook) return;
    const name = b.dataset.pin, pins = (lookNow().repos || []).filter((x) => allRepos.some((r) => r.name === x));
    const next = pins.includes(name) ? pins.filter((x) => x !== name) : [...pins, name];
    if (next.length > 6) { b.classList.add("is-full"); setTimeout(() => b.classList.remove("is-full"), 600); return; }
    window.rcLook.patch({ repos: next });
  });

  const ICON = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
  const I_LINK = ICON('<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>');
  const I_TRASH = ICON('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>');
  const I_SHARE = ICON('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>');
  const I_X = ICON('<path d="M18 6 6 18M6 6l12 12"/>');
  const noteUrl = (id) => new URL(`note.html?g=${id}`, location.href).href;

  // notes are secret gists now: nobody can list them, so the owner sees the ones
  // they opened in this browser, and visitors see nothing at all
  // notes are secret gists: the owner picks which ones the profile lists; nothing else is shown
  const I_EYE = ICON('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
  const I_EYE_OFF = ICON('<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>');
  // the owner's notes list lives on the server too, so it's the same on the phone and the PC
  let synced = [], syncedFor = "", pushing = false, syncing = false;
  const mergeNotes = (a, b) => { const out = [...a]; b.forEach((n) => { if (!out.some((x) => x.id === n.id)) out.push(n); }); return out; };
  async function syncNotes(p, force) {
    if (!auth.token() || syncing || (!force && syncedFor === p.login)) return;
    syncing = true;
    try {
      const r = await fetch(`${auth.api}/mynotes`, { headers: { Authorization: `Bearer ${auth.token()}` } });
      if (!r.ok) return;
      synced = await r.json(); syncedFor = p.login;
      const local = ReiNotes.mine(p.login), missing = local.filter((n) => !synced.some((x) => x.id === n.id));
      if (missing.length) await pushNotes(mergeNotes(local, synced));
      drawNotes(p);
    } catch { /* offline: the local list still works, and we try again on the next redraw */ } finally { syncing = false; }
  }
  async function pushNotes(list) {
    if (pushing) return; pushing = true;
    try {
      const r = await fetch(`${auth.api}/mynotes`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.token()}` },
        body: JSON.stringify({ notes: list.map((n) => ({ id: n.id, title: n.title, files: n.files || 1, at: n.at || "" })) }) });
      if (r.ok) synced = await r.json();
    } catch { /* try again next time */ } finally { pushing = false; }
  }
  function say(text) {
    let t = document.getElementById("rcToast");
    if (!t) { t = document.createElement("div"); t.id = "rcToast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = text; t.classList.remove("is-out"); clearTimeout(say.t); say.t = setTimeout(() => t.classList.add("is-out"), 4200);
  }
  // back from GitHub after deleting a note
  {
    const m = location.hash.match(/rc_del=([a-z-]+)(?:\.([0-9a-f]+))?/i);
    if (m) {
      const [, code, id] = m;
      history.replaceState(null, "", location.pathname + location.search + "#notes");
      if (id) {
        ReiNotes.forget(id);
        try { const l = window.rcLook && window.rcLook.get(); if (l && l.notes) l.notes = l.notes.filter((n) => n.id !== id); } catch { /* fine */ }
        syncedFor = ""; synced = synced.filter((n) => n.id !== id);
      }
      setTimeout(() => say({
        ok: T("Note deleted from GitHub for good.", "Заметка удалена с GitHub навсегда.", "Нотатку видалено з GitHub назавжди."),
        gone: T("That note was already gone, removed it from the list.", "Этой заметки уже не было, убрал её из списка.", "Цієї нотатки вже не було, прибрав її зі списку."),
        "other-account": T("You approved with a different GitHub account. Nothing was deleted.", "Вы подтвердили другим аккаунтом GitHub. Ничего не удалено.", "Ви підтвердили іншим акаунтом GitHub. Нічого не видалено."),
        "not-yours": T("That note isn't yours. Nothing was deleted.", "Это не ваша заметка. Ничего не удалено.", "Це не ваша нотатка. Нічого не видалено."),
        "not-a-note": T("That gist isn't a ReiCod note, so it was left alone.", "Этот gist не заметка ReiCod, его не тронули.", "Цей gist не нотатка ReiCod, його не чіпали."),
      }[code] || T("GitHub didn't delete it. Try again.", "GitHub не удалил её. Попробуйте ещё раз.", "GitHub не видалив її. Спробуйте ще раз.")), 600);
    }
  }
  // one button per note: the phone's share sheet where there is one, otherwise copy the link
  const canShare = () => !!navigator.share && matchMedia("(pointer: coarse)").matches;
  function drawNotes(p) {
    const card = $("#piNotesCard");
    if (!p) { card.hidden = true; return; }
    const mine = !isPublic(), shared = (lookNow().notes || []);
    const local = mine ? mergeNotes(ReiNotes.mine(p.login), synced) : [];
    if (mine) syncNotes(p);
    const list = mine ? [...local, ...shared.filter((s) => !local.some((n) => n.id === s.id))] : shared;
    card.hidden = !mine && !list.length;
    card.classList.toggle("is-guest", !mine);
    $("#pnH").textContent = mine ? T("Your published notes", "Ваши опубликованные заметки", "Ваші опубліковані нотатки") : T("Notes", "Заметки", "Нотатки");
    $("#pnP").textContent = mine && !list.length
      ? T("Notes you publish from ReiCod are secret links, so the site can't find them by itself. Open one in this browser or paste its link below.", "Заметки из ReiCod публикуются секретными ссылками, поэтому сайт не может найти их сам. Откройте заметку в этом браузере или вставьте её ссылку ниже.", "Нотатки з ReiCod публікуються секретними посиланнями, тож сайт не може знайти їх сам. Відкрийте нотатку в цьому браузері або вставте її посилання нижче.")
      : mine
      ? T(`Tap the eye to list a note on your profile. Visitors see ${shared.length} of ${list.length}; the rest stay private links.`, `Нажмите на глаз, чтобы показать заметку в профиле. Гости видят ${shared.length} из ${list.length}, остальные остаются приватными ссылками.`, `Натисніть на око, щоб показати нотатку в профілі. Гості бачать ${shared.length} з ${list.length}, решта лишаються приватними посиланнями.`)
      : T(`Notes @${p.login} chose to share, written in ReiCod.`, `Заметки, которыми @${p.login} поделился. Написаны в ReiCod.`, `Нотатки, якими @${p.login} поділився. Написані в ReiCod.`);
    const nf = (k) => (ru() ? plural(k, "заметка", "заметки", "заметок") : uk() ? plural(k, "нотатка", "нотатки", "нотаток") : "notes");
    $("#piNotes").innerHTML = list.length
      ? list.slice(0, 40).map((n, i) => {
        const on = shared.some((s) => s.id === n.id);
        return `<div class="pnote${on ? " is-shared" : ""}" style="--d:${i * 50}ms">
          <a class="pnote__link" href="note.html?g=${encodeURIComponent(n.id)}">
            <span class="pnote__ico"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-note"/></svg></span>
            <span class="pnote__t">${escH(n.title)}</span>
            <span class="pnote__m">${mine ? `<span class="pnote__vis">${on ? T("on your profile", "в профиле", "у профілі") : T("only by link", "только по ссылке", "лише за посиланням")}</span> · ` : ""}${n.files > 1 ? `${n.files} ${nf(n.files)} · ` : ""}${n.at ? `${T("updated", "обновлена", "оновлено")} ${ago(n.at)}` : ""}</span>
          </a>
          <div class="pnote__btns">
            ${mine ? `<button class="pnote__btn pnote__eye${on ? " is-on" : ""}" type="button" data-act="eye" data-note="${escH(n.id)}" aria-pressed="${on}" title="${on ? T("Hide from the profile", "Убрать из профиля", "Прибрати з профілю") : T("Show on the profile", "Показать в профиле", "Показати в профілі")}">${on ? I_EYE : I_EYE_OFF}</button>` : ""}
            ${canShare() ? `<button class="pnote__btn" type="button" data-act="share" data-note="${escH(n.id)}" data-title="${escH(n.title)}" title="${T("Share", "Поделиться", "Поділитися")}" aria-label="${T("Share", "Поделиться", "Поділитися")}">${I_SHARE}</button>`
              : `<button class="pnote__btn" type="button" data-act="copy" data-note="${escH(n.id)}" title="${T("Copy the link", "Скопировать ссылку", "Скопіювати посилання")}" aria-label="${T("Copy the link", "Скопировать ссылку", "Скопіювати посилання")}">${I_LINK}</button>`}
            ${mine ? `<button class="pnote__btn pnote__btn--x" type="button" data-act="del" data-note="${escH(n.id)}" data-title="${escH(n.title)}" title="${T("Delete for good", "Удалить навсегда", "Видалити назавжди")}" aria-label="${T("Delete for good", "Удалить навсегда", "Видалити назавжди")}">${I_TRASH}</button>` : ""}
          </div>
        </div>`;
      }).join("")
      : `<div class="pnotes__empty"><b>${T("Nothing here yet", "Пока пусто", "Поки порожньо")}</b><span>${T("In ReiCod: File → Publish the note on the website. It copies a private link; paste it below.", "В ReiCod: Файл → «Опубликовать заметку на сайте». Он скопирует приватную ссылку, вставьте её ниже.", "У ReiCod: Файл → «Опублікувати нотатку на сайті». Він скопіює приватне посилання, вставте його нижче.")}</span></div>`;
    // owner: add a published note by its link (they're secret gists, so we can't list them)
    let add = $("#pnAdd");
    if (mine && !add) {
      add = document.createElement("form"); add.id = "pnAdd"; add.className = "pnadd";
      $("#piNotes").after(add);
    }
    if (add) {
      add.hidden = !mine;
      if (mine) add.innerHTML = `<input name="l" type="text" inputmode="url" autocomplete="off" placeholder="${T("Paste a note link or gist ID", "Вставьте ссылку на заметку или ID gist", "Вставте посилання на нотатку або ID gist")}" aria-label="${T("Note link", "Ссылка на заметку", "Посилання на нотатку")}">
        <button class="btn btn--ghost btn--sm" type="submit">${T("Add", "Добавить", "Додати")}</button><span class="pnadd__msg" role="status"></span>`;
    }
    const k = $("#tabNoteN"); if (k) k.textContent = (mine ? list.length : shared.length) || "";
    const tb = $('[data-go="notes"]'); if (tb) { tb.hidden = !mine && !shared.length; if (window.rcTabs) window.rcTabs.refresh(); }
  }
  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "pnAdd") return;
    e.preventDefault();
    const f = e.target, msg = $(".pnadd__msg", f), raw = String(new FormData(f).get("l") || "").trim();
    const m = raw.match(/[0-9a-f]{20,40}/i);
    if (!m) { msg.textContent = T("That doesn't look like a note link.", "Это не похоже на ссылку на заметку.", "Це не схоже на посилання на нотатку."); return; }
    msg.textContent = T("Checking…", "Проверяю…", "Перевіряю…");
    try {
      const r = await fetch(`https://api.github.com/gists/${m[0]}`);
      if (r.status === 404) throw new Error(T("No note with that link.", "Заметки с такой ссылкой нет.", "Нотатки з таким посиланням немає."));
      if (!r.ok) throw new Error(T("GitHub isn't answering right now. Try again later.", "GitHub сейчас не отвечает. Попробуйте позже.", "GitHub зараз не відповідає. Спробуйте пізніше."));
      const g = await r.json();
      if (!ReiNotes.isNote(g)) throw new Error(T("This gist isn't a ReiCod note.", "Этот gist не заметка ReiCod.", "Цей gist не нотатка ReiCod."));
      if (!g.owner || g.owner.login.toLowerCase() !== auth.profile.login.toLowerCase()) throw new Error(T("This note belongs to someone else.", "Эта заметка чужая.", "Ця нотатка чужа."));
      ReiNotes.remember(g);
      await pushNotes(mergeNotes(ReiNotes.mine(auth.profile.login), synced));
      drawNotes(auth.profile);
      const m2 = $("#pnAdd .pnadd__msg"); if (m2) m2.textContent = T("Added. Tap the eye to show it on your profile.", "Добавлена. Нажмите на глаз, чтобы показать её в профиле.", "Додано. Натисніть на око, щоб показати її в профілі.");
    } catch (err) { msg.textContent = err.message; }
  });
  function tip(b, text) {
    b.classList.add("is-copied"); b.dataset.tip = text;
    setTimeout(() => { b.classList.remove("is-copied"); delete b.dataset.tip; }, 1400);
  }
  $("#piNotes").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const id = b.dataset.note, url = noteUrl(id);
    if (b.dataset.act === "del") {
      const ok = confirm(T(
        `Delete “${b.dataset.title}” for good?\n\nThe gist and its whole history are removed from GitHub, the link stops working, and it can't be undone. GitHub will ask once to let ReiCod manage your gists; the permission is used only for this delete.`,
        `Удалить «${b.dataset.title}» навсегда?\n\nGist и вся его история удалятся с GitHub, ссылка перестанет работать, вернуть будет нельзя. GitHub один раз попросит разрешить ReiCod управлять вашими gist; оно используется только для этого удаления.`,
        `Видалити «${b.dataset.title}» назавжди?\n\nGist і вся його історія видаляться з GitHub, посилання перестане працювати, повернути буде не можна. GitHub один раз попросить дозволити ReiCod керувати вашими gist; дозвіл використовується лише для цього видалення.`));
      if (!ok) return;
      b.disabled = true;
      try {
        const r = await fetch(`${auth.api}/delnote`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.token()}` },
          body: JSON.stringify({ id, return: location.href.split("#")[0] + "#notes" }) });
        const d = await r.json();
        if (!r.ok || !d.go) throw 0;
        location.href = d.go;
      } catch { b.disabled = false; say(T("Couldn't start the delete. Try again.", "Не удалось начать удаление. Попробуйте ещё раз.", "Не вдалося почати видалення. Спробуйте ще раз.")); }
      return;
    }
    if (b.dataset.act === "eye") {
      const shared = lookNow().notes || [];
      const n = ReiNotes.mine(auth.profile.login).find((x) => x.id === id) || synced.find((x) => x.id === id) || shared.find((x) => x.id === id);
      const next = shared.some((s) => s.id === id) ? shared.filter((s) => s.id !== id) : [...shared, { id, title: n.title, files: n.files || 1, at: n.at || "" }].slice(0, 30);
      window.rcLook.patch({ notes: next });
      return;
    }
    if (b.dataset.act === "share" && navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: b.dataset.title, url }); return; } catch (er) { if (er && er.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); } catch { return; }
    tip(b, T("Link copied", "Ссылка скопирована", "Посилання скопійовано"));
  });
  async function insights(p) {
    drawNotes(p);
    if (!p || loadedFor === p.login) { drawInsights(p); return; }
    loadedFor = p.login;
    $("#piErr").hidden = true;
    try { data = await load(p.login); drawInsights(p); }
    catch (e) {
      loadedFor = null;
      // badges that don't need GitHub data still show up
      if (!(window.rcProfile.badges || []).length) {
        window.rcProfile.badges = [...(isAdminLogin(p) ? [{ id: "admin", ico: ADMIN_B[0], name: ADMIN_B[1], why: ADMIN_B[2], got: true }] : []), { id: "early", ico: "🌱", name: ["Early adopter", "Ранний пользователь", "Ранній користувач"], why: ["Signed in while ReiCod was 0.3", "Вошли, когда ReiCod был версии 0.3", "Увійшли, коли ReiCod був версії 0.3"], got: true }];
        document.dispatchEvent(new CustomEvent("rc:badges"));
      }
      $("#piErr").hidden = false;
      $("#piErr").textContent = e.message === "limit"
        ? T("GitHub asked us to slow down. Your stats will be back within the hour.", "GitHub попросил притормозить. Статистика вернётся в течение часа.", "GitHub попросив пригальмувати. Статистика повернеться протягом години.")
        : T("Couldn't load your GitHub stats right now.", "Не получилось загрузить статистику GitHub.", "Не вдалося завантажити статистику GitHub.");
    }
  }

  // copy buttons: the README badge and "git clone"
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    btn.classList.add("is-copied");
    const label = btn.querySelector("span") || btn, was = label.textContent;
    label.textContent = T("Copied", "Скопировано", "Скопійовано");
    setTimeout(() => { btn.classList.remove("is-copied"); label.textContent = was; }, 1400);
  }
  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-clone]"); if (c) copy(`git clone ${c.dataset.clone}`, c);
    const m = e.target.closest("[data-copy]"); if (m) copy($(m.dataset.copy).textContent, m);
  });

  async function loadPublic() {
    $("#gate").hidden = true;
    try {
      // your own page in visitor view: the session already has your public profile, no need to ask GitHub
      const me = auth.profile;
      if (asGuest && me && me.login.toLowerCase() === wanted.toLowerCase()) {
        pub = { login: me.login, name: me.name, avatar: me.avatar, url: me.url, bio: me.bio, location: me.location, blog: me.blog, company: me.company,
          repos: me.repos, followers: me.followers, following: me.following, since: me.since };
        render(pub); insights(pub); return;
      }
      const u = await gh(`https://api.github.com/users/${encodeURIComponent(wanted)}`);
      pub = { login: u.login, name: u.name, avatar: u.avatar_url, url: u.html_url, bio: u.bio, location: u.location, blog: u.blog, company: u.company,
        repos: u.public_repos, followers: u.followers, following: u.following, since: u.created_at };
      render(pub); insights(pub);
    } catch (e) {
      pub = null;
      $("#me").hidden = true;
      const g = $("#gate"); g.hidden = false;
      g.querySelector("h1").textContent = e.message === "404" ? T(`No GitHub user called @${wanted}`, `На GitHub нет пользователя @${wanted}`, `На GitHub немає користувача @${wanted}`) : T("Couldn't open this profile", "Не получилось открыть этот профиль", "Не вдалося відкрити цей профіль");
      g.querySelector("p").textContent = e.message === "limit" ? T("GitHub asked us to slow down. Try again in a bit.", "GitHub попросил притормозить. Попробуйте чуть позже.", "GitHub попросив пригальмувати. Спробуйте трохи згодом.") : T("Check the link, or sign in to see your own profile.", "Проверьте ссылку или войдите, чтобы увидеть свой профиль.", "Перевірте посилання або увійдіть, щоб побачити свій профіль.");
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
