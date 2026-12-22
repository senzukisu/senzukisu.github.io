/* Profile sections: Overview, Repositories, Notes, Settings and, for the site's
   owner only, Admin. The Admin tab is a convenience: the Worker checks the GitHub
   account id on every admin request, so nobody else gets any data from it. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const auth = window.rcAuth;
  const T = (en, ru, uk) => (window.rcLang ? window.rcLang.t(en, ru, uk) : en);
  const escH = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ADMIN_ID = "204467243"; // senzukisu; the Worker enforces the same id
  const bar = $("#pTabs"), ink = $(".ptabs__ink"), me = $("#me");
  const isAdmin = () => window.rcProfile.mine() && auth.profile && String(auth.profile.id) === ADMIN_ID;
  let tab = "overview";

  /* ---------- switching ---------- */
  const allowed = () => $$("[data-go]", bar).filter((b) => !b.hidden).map((b) => b.dataset.go);
  function moveInk() {
    const b = $(`[data-go="${tab}"]`, bar); if (!b || !b.offsetWidth) return;
    ink.style.width = `${b.offsetWidth}px`;
    ink.style.transform = `translateX(${b.offsetLeft}px)`;
    if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: b.offsetLeft - bar.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" });
  }
  function go(name, push = true) {
    if (!allowed().includes(name)) name = "overview";
    const prev = tab; tab = name;
    $$("[data-go]", bar).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.go === name)));
    $$("[data-tab]", me).forEach((el) => {
      const on = el.dataset.tab.split(" ").includes(name);
      el.classList.toggle("is-off", !on);
      if (on && prev !== name) { el.classList.remove("tab-in"); void el.offsetWidth; el.classList.add("tab-in"); }
    });
    me.dataset.view = name;
    moveInk();
    if (window.rcLook) { if (name === "settings") window.rcLook.open(); else window.rcLook.close(); }
    if (name === "admin") admin();
    if (push) history.replaceState(null, "", `${location.pathname}${location.search}${name === "overview" ? "" : `#${name}`}`);
  }
  bar.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) go(b.dataset.go); });
  bar.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const list = allowed(), i = list.indexOf(tab), n = list[(i + (e.key === "ArrowRight" ? 1 : -1) + list.length) % list.length];
    go(n); $(`[data-go="${n}"]`, bar).focus();
  });
  addEventListener("resize", moveInk);
  window.rcTabs = { refresh: () => { if (!allowed().includes(tab)) go("overview"); else moveInk(); } };

  // which tabs this visitor gets
  function setup() {
    const mine = window.rcProfile.mine();
    $$("[data-own]", bar).forEach((b) => { b.hidden = !mine; });
    $("[data-admin]", bar).hidden = !isAdmin();
    const p = window.rcProfile.current();
    if (p && mine) {
      $("#psLink").textContent = `${location.origin}${location.pathname}?u=${p.login}`;
      $("#psGh").href = "https://github.com/settings/profile";
      $("#psUntil").textContent = p.exp ? T(`Signed in until ${new Date(p.exp).toLocaleDateString(window.rcLang.locale(), { day: "numeric", month: "long" })}`, `Вход действует до ${new Date(p.exp).toLocaleDateString(window.rcLang.locale(), { day: "numeric", month: "long" })}`, `Вхід діє до ${new Date(p.exp).toLocaleDateString(window.rcLang.locale(), { day: "numeric", month: "long" })}`) : "";
    }
    const n = $$("#piRepos .repo").length; $("#tabRepoN").textContent = n || "";
    const k = $$("#piNotes .pnote").length; $("#tabNoteN").textContent = k || "";
    go((location.hash || "").slice(1).split("/")[0] || tab, false);
  }
  document.addEventListener("rc:profile", () => requestAnimationFrame(setup));
  document.addEventListener("rc:badges", () => requestAnimationFrame(() => { $("#tabRepoN").textContent = $$("#piRepos .repo").length || ""; $("#tabNoteN").textContent = $$("#piNotes .pnote").length || ""; }));
  document.addEventListener("rc:lang", () => requestAnimationFrame(() => { moveInk(); if (tab === "admin") { grab(); drawAdmin(); } }));

  $("#psCopy").addEventListener("click", async (e) => {
    const b = e.currentTarget, s = b.querySelector("span");
    try { await navigator.clipboard.writeText($("#psLink").textContent); } catch { return; }
    clearTimeout(b._t); b.classList.add("is-copied"); s.textContent = T("Copied", "Скопировано", "Скопійовано");
    b._t = setTimeout(() => { b.classList.remove("is-copied"); s.textContent = T("Copy", "Копировать", "Копіювати"); }, 1600);
  });

  /* ---------- admin: sub-tabs ---------- */
  const panel = $("#adminPanel");
  let A = null, R = null, loading = false, filter = "", lookFilter = "", sub = "home", busy = false, relAll = false, edit = null, trBusy = false, pane = "orig", mode = "write", editKey = 0;
  try { mode = ["write", "split", "view"].find((m) => m === localStorage.getItem("reicod-nwe-mode")) || "write"; } catch { /* private mode */ }
  const ago = (t) => {
    const m = Math.round((Date.now() - t) / 60e3);
    if (m < 1) return T("just now", "только что", "щойно");
    if (m < 60) return T(`${m} min ago`, `${m} мин назад`, `${m} хв тому`);
    const h = Math.round(m / 60); if (h < 24) return T(`${h} h ago`, `${h} ч назад`, `${h} год тому`);
    const d = Math.round(h / 24); return T(`${d} d ago`, `${d} дн назад`, `${d} дн тому`);
  };
  const day = (t) => { const d = new Date(t); return d.toLocaleDateString(window.rcLang.locale(), d.getFullYear() === new Date().getFullYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }); };
  const num = (n) => Number(n || 0).toLocaleString(window.rcLang.locale());
  const post = (body) => fetch(`${auth.api}/admin`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.token()}` }, body: JSON.stringify(body) })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  const SUBS = [
    ["home", ["Overview", "Обзор", "Огляд"], '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'],
    ["users", ["People", "Люди", "Люди"], '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>'],
    ["looks", ["Profiles", "Профили", "Профілі"], '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="11" r="2.4"/><path d="M5.5 17a3.6 3.6 0 0 1 7 0M15 10h3M15 14h3"/>'],
    ["bans", ["Bans", "Баны", "Бани"], '<circle cx="12" cy="12" r="9"/><path d="M5.8 5.8l12.4 12.4"/>'],
    ["news", ["News", "Новости", "Новини"], '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.5 9h6M7.5 13h6"/>'],
    ["notice", ["Notice", "Объявление", "Оголошення"], '<path d="M4 10v4h3l8 4.5v-13L7 10zM18.5 9.5a4 4 0 0 1 0 5"/>'],
    ["releases", ["Releases", "Релизы", "Релізи"], '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>'],
  ];

  async function admin(force) {
    if (!isAdmin()) { panel.hidden = true; return; }
    panel.hidden = false; grab();
    if ((A && !force) || loading) { drawAdmin(); return; }
    loading = true; drawAdmin();
    const t0 = performance.now();
    // releases and stars come through our server, which keeps a copy for 15 minutes (GitHub allows 60 requests an hour)
    const [a, gh, rate] = await Promise.all([
      fetch(`${auth.api}/admin`, { headers: { Authorization: `Bearer ${auth.token()}` } }).then(async (r) => (r.ok ? r.json() : { error: r.status })).catch(() => ({ error: "net" })),
      // kept on this device for 15 minutes too; "Refresh" asks again
      (async () => {
        try { const c = JSON.parse(localStorage.getItem("reicod-adm-rel")); if (!force && c && Date.now() - c.at < 15 * 60e3) return c.d; } catch { /* ignore */ }
        const d = await fetch(`${auth.api}/releases`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        if (d && !d.stale) try { localStorage.setItem("reicod-adm-rel", JSON.stringify({ at: Date.now(), d })); } catch { /* full */ }
        return d;
      })(),
      fetch("https://api.github.com/rate_limit").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    const rel = gh ? gh.releases : null, repo = gh ? gh.repo : null;
    if (a && a.error === 401) { auth.signOut(); return; }
    A = a; R = { rel: rel || [], relErr: !rel, relStale: !!(gh && gh.stale), relAt: gh && gh.at, repo, rate, ms: Math.round(performance.now() - t0) };
    loading = false; drawAdmin();
    document.dispatchEvent(new Event("rc:admin-loaded"));
  }

  const icon = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</g></svg>`;
  const kpi = (ico, c, v, l) => `<div class="adm__kpi" style="--c:${c}"><span>${icon(ico)}</span><b>${v}</b><small>${l}</small></div>`;
  const userCell = (login, avatar) => `<a href="profile.html?u=${encodeURIComponent(login)}" class="adm__user"><img src="${escH(avatar ? `${avatar}${avatar.includes("?") ? "&" : "?"}s=80` : `https://github.com/${encodeURIComponent(login)}.png?size=80`)}" alt="" width="36" height="36" loading="lazy">@${escH(login)}</a>`;
  const empty = (t) => `<p class="adm__muted adm__empty">${t}</p>`;

  function viewHome(users, dl, total) {
    const week = users.filter((u) => Date.now() - u.last < 7 * 864e5).length, today = users.filter((u) => Date.now() - u.last < 864e5).length;
    const repo = R.repo || {}, core = R.rate && R.rate.resources ? R.rate.resources.core : null;
    // sign-ins over the last 14 days, by last visit
    const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 13 + i); return d.getTime(); });
    const per = days.map((d) => users.filter((u) => u.last >= d && u.last < d + 864e5).length), top = Math.max(1, ...per);
    return `
      <div class="adm__kpis">
        ${kpi('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>', "var(--blue)", num(A.total), T("people signed in", "человек входили", "людей входили"))}
        ${kpi('<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', "var(--green)", num(week), T("active this week", "активны за неделю", "активні за тиждень"))}
        ${kpi('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>', "#f0c05e", num(today), T("seen today", "заходили сегодня", "заходили сьогодні"))}
        ${kpi('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="11" r="2.4"/><path d="M5.5 17a3.6 3.6 0 0 1 7 0M15 10h3M15 14h3"/>', "var(--purple)", num((A.looks || []).length), T("customised profiles", "оформили профиль", "оформили профіль"))}
        ${kpi('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', "#f39a5b", num(total), T("downloads", "скачиваний", "завантажень"))}
        ${kpi('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.500 9.700l5.900-.8z"/>', "#f2716b", num(repo.stargazers_count), T("stars on reicod", "звёзд у reicod", "зірок у reicod"))}
      </div>
      <div class="adm__grid">
        <article class="adm__card">
          <h3>${T("Last visits, 14 days", "Последние визиты, 14 дней", "Останні візити, 14 днів")}</h3>
          <div class="adm__spark">${per.map((n, i) => `<i style="--h:${(n / top) * 100}%;--d:${i * 30}ms" title="${new Date(days[i]).toLocaleDateString(window.rcLang.locale(), { day: "numeric", month: "short" })}: ${n}"><b>${n || ""}</b><small>${new Date(days[i]).getDate()}</small></i>`).join("")}</div>
        </article>
        <article class="adm__card">
          <h3>${T("Health", "Состояние", "Стан")}</h3>
          <ul class="adm__health">
            <li class="is-ok"><b>${T("Auth server", "Сервер входа", "Сервер входу")}</b><span>${R.ms} ms</span></li>
            <li class="${core && core.remaining < 15 ? "is-warn" : "is-ok"}" title="${T("GitHub lets a browser without a token make 60 requests an hour. Profile stats use them; when they run out, the last saved stats are shown.", "GitHub разрешает браузеру без токена 60 запросов в час. На них грузится статистика профиля; когда они кончаются, показывается последняя сохранённая.", "GitHub дозволяє браузеру без токена 60 запитів на годину. На них вантажиться статистика профілю; коли вони закінчуються, показується остання збережена.")}"><b>${T("GitHub requests left", "Запросов к GitHub осталось", "Запитів до GitHub залишилось")}</b><span>${core ? `${core.remaining} ${T("of", "из", "з")} ${core.limit}${core.remaining < core.limit ? ` · ${T("refills at", "обновятся в", "оновляться о")} ${new Date(core.reset * 1000).toLocaleTimeString(window.rcLang.locale(), { hour: "2-digit", minute: "2-digit" })}` : ""}` : "—"}</span></li>
            <li class="is-ok"><b>${T("Latest release", "Последний релиз", "Останній реліз")}</b><span>${escH(dl[0] ? dl[0].tag : "—")}</span></li>
            <li class="${A.notice ? "is-ok" : "is-off"}"><b>${T("Site notice", "Объявление", "Оголошення")}</b><span>${A.notice ? T("on", "включено", "увімкнено") : T("off", "нет", "немає")}</span></li>
            <li class="${(A.bans || []).length ? "is-warn" : "is-ok"}"><b>${T("Bans", "Баны", "Бани")}</b><span>${num((A.bans || []).length)}</span></li>
          </ul>
          <div class="adm__links">
            <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener">Cloudflare</a>
            <a href="https://github.com/senzukisu/reicod/releases" target="_blank" rel="noopener">Releases</a>
            <a href="https://github.com/senzukisu/reicod/issues" target="_blank" rel="noopener">Issues</a>
            <a href="https://github.com/senzukisu/senzukisu.github.io/actions" target="_blank" rel="noopener">Pages</a>
          </div>
        </article>
      </div>`;
  }

  // who and when: filters, order and the opened rows survive a redraw
  let who = "all", order = "last", lookWho = "all"; const opened = new Set();
  const low = (x) => String(x || "").toLowerCase();
  const banOf = (login) => (A.bans || []).find((b) => low(b.login) === low(login));
  const isMe = (login) => low(login) === low(A.me);
  const face = (login, avatar) => `<img src="${escH(avatar ? `${avatar}${avatar.includes("?") ? "&" : "?"}s=96` : `https://github.com/${encodeURIComponent(login)}.png?size=96`)}" alt="" width="44" height="44" loading="lazy">`;
  const chips = (attr, cur, list) => `<div class="adm__filter" role="group" aria-label="${T("Filter", "Фильтр", "Фільтр")}">${list.map(([k, n, c]) => `<button type="button" data-${attr}="${k}" aria-pressed="${cur === k}">${n}<em>${num(c)}</em></button>`).join("")}</div>`;
  const banTag = (b) => (b ? `<i class="adm__tag adm__tag--ban">${b.until ? `${T("banned until", "бан до", "бан до")} ${day(b.until)}` : T("banned", "бан", "бан")}</i>` : "");
  const whole = (t) => new Date(t).toLocaleString(window.rcLang.locale(), { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  function viewUsers(users) {
    const wk = Date.now() - 7 * 864e5, is = { all: () => true, week: (u) => u.last > wk, fresh: (u) => u.first > wk, banned: (u) => !!banOf(u.login) };
    const list = users.filter((u) => is[who](u) && (!filter || low(u.login).includes(filter) || low(u.name).includes(filter)))
      .sort((a, b) => (order === "n" ? (b.n || 0) + (b.visits || 0) - (a.n || 0) - (a.visits || 0) : b[order] - a[order]));
    const look = new Map((A.looks || []).map((l) => [low(l.login), l]));
    return `<article class="adm__card">
      <div class="adm__row"><h3>${T("People", "Люди", "Люди")} <em>${num(users.length)}</em></h3>
        <button class="btn btn--ghost" type="button" data-adm="csv">${T("Download CSV", "Скачать CSV", "Завантажити CSV")}</button></div>
      ${chips("who", who, [["all", T("Everyone", "Все", "Усі"), users.length], ["week", T("Active this week", "Были за неделю", "Були за тиждень"), users.filter(is.week).length], ["fresh", T("New this week", "Новые за неделю", "Нові за тиждень"), users.filter(is.fresh).length], ["banned", T("Banned", "Забанены", "Забанені"), users.filter(is.banned).length]])}
      <div class="adm__find"><input class="adm__search" type="search" aria-label="${T("Find by name or login", "Найти по имени или логину", "Знайти за іменем або логіном")}" placeholder="${T("Find by name or login", "Найти по имени или логину", "Знайти за іменем або логіном")}" value="${escH(filter)}" data-adm="filter">
        <select class="adm__search" data-adm="order" aria-label="${T("Order", "Порядок", "Порядок")}">${[["last", T("Recently seen first", "Сначала недавние", "Спершу нещодавні")], ["first", T("Newest first", "Сначала новые", "Спершу нові")], ["n", T("Most visits first", "Сначала частые гости", "Спершу часті гості")]].map(([k, n]) => `<option value="${k}"${order === k ? " selected" : ""}>${n}</option>`).join("")}</select></div>
      <div class="ppl">${list.slice(0, 200).map((u) => { const b = banOf(u.login), me = isMe(u.login), l = look.get(low(u.login));
        return `<details class="ppl__i${b ? " is-banned" : ""}" data-who-row="${escH(low(u.login))}"${opened.has(low(u.login)) ? " open" : ""}>
          <summary>${face(u.login, u.avatar)}<span class="ppl__n"><b>${escH(u.name || u.login)}${me ? `<i class="adm__tag">${T("you", "вы", "ви")}</i>` : ""}${banTag(b)}</b><small>@${escH(u.login)}</small></span><span class="ppl__when">${ago(u.last)}</span>${icon('<path d="m6 9 6 6 6-6"/>')}</summary>
          <div class="ppl__more">
            <dl><div><dt>${T("First sign-in", "Первый вход", "Перший вхід")}</dt><dd>${whole(u.first)}</dd></div><div><dt>${T("Last seen", "Последний визит", "Останній візит")}</dt><dd>${whole(u.last)}</dd></div><div><dt>${T("Sign-ins", "Входов", "Входів")}</dt><dd>${num(u.n)}</dd></div><div><dt>${T("Visits", "Визитов", "Візитів")}</dt><dd>${num(u.visits || 0)}</dd></div>
            ${l && (l.status || l.emoji) ? `<div class="is-wide"><dt>${T("Status", "Статус", "Статус")}</dt><dd>${escH(l.emoji || "")} ${escH(l.status || "")}</dd></div>` : ""}${b && b.reason ? `<div class="is-wide"><dt>${T("Reason for the ban", "Причина бана", "Причина бану")}</dt><dd>${escH(b.reason)}</dd></div>` : ""}</dl>
            <div class="ppl__acts"><a class="btn btn--ghost" href="profile.html?u=${encodeURIComponent(u.login)}">${T("Profile", "Профиль", "Профіль")}</a><a class="btn btn--ghost" href="https://github.com/${encodeURIComponent(u.login)}" target="_blank" rel="noopener">GitHub</a>
              ${me ? "" : `${b ? `<button type="button" class="btn btn--ghost" data-unban="${escH(u.login)}">${T("Unban", "Разбанить", "Розбанити")}</button>` : `<button type="button" class="btn btn--ghost adm__red" data-ban="${escH(u.login)}">${T("Ban", "Забанить", "Забанити")}</button>`}<button type="button" class="btn btn--ghost" data-forget="${escH(u.login)}">${T("Remove from the list", "Убрать из списка", "Прибрати зі списку")}</button>`}</div>
          </div></details>`; }).join("") || empty(users.length ? T("Nobody matches.", "Никого не нашлось.", "Нікого не знайдено.") : T("Nobody yet.", "Пока никого.", "Поки нікого."))}</div>
      ${list.length > 200 ? `<p class="adm__muted">${T("The first 200 are shown. Use the search to find the rest.", "Показаны первые 200. Остальных можно найти поиском.", "Показано перші 200. Решту можна знайти пошуком.")}</p>` : ""}</article>`;
  }

  const acc = (k) => (window.rcLook && window.rcLook.accents[k]) || "#7cb7ff";
  function viewLooks() {
    const every = A.looks || [], is = { all: () => true, text: (l) => !!(l.status || l.about || (l.links || []).length), banned: (l) => !!banOf(l.login) };
    const list = every.filter((l) => is[lookWho](l) && (!lookFilter || [l.login, l.status, l.about, ...(l.links || [])].join(" ").toLowerCase().includes(lookFilter))).sort((a, b) => (b.at || 0) - (a.at || 0));
    const names = new Map((A.users || []).map((u) => [low(u.login), u]));
    return `<article class="adm__card">
      <div class="adm__row"><h3>${T("Customised profiles", "Оформленные профили", "Оформлені профілі")} <em>${num(every.length)}</em></h3></div>
      <p class="adm__muted">${T("If a status or about text breaks the rules, reset the profile. A ban stops the person from setting it again.", "Если статус или «О себе» нарушает правила, сбросьте оформление. Бан не даст настроить его снова.", "Якщо статус або «Про себе» порушує правила, скиньте оформлення. Бан не дасть налаштувати його знову.")}</p>
      ${chips("lookwho", lookWho, [["all", T("All", "Все", "Усі"), every.length], ["text", T("With text", "С текстом", "З текстом"), every.filter(is.text).length], ["banned", T("Banned", "Забанены", "Забанені"), every.filter(is.banned).length]])}
      <div class="adm__find"><input class="adm__search" type="search" aria-label="${T("Search in logins and texts", "Поиск по логинам и текстам", "Пошук за логінами й текстами")}" placeholder="${T("Search in logins and texts", "Поиск по логинам и текстам", "Пошук за логінами й текстами")}" value="${escH(lookFilter)}" data-adm="lookfilter"></div>
      <div class="lks">${list.map((l) => { const u = names.get(low(l.login)) || {}, b = banOf(l.login), th = window.rcSceneThumb ? window.rcSceneThumb(l.banner || "aurora", acc(l.accent)) : "";
        return `<div class="lks__i${b ? " is-banned" : ""}" style="--c:${acc(l.accent)}">
        <a class="lks__top" href="profile.html?u=${encodeURIComponent(l.login)}" aria-label="@${escH(l.login)}">${th ? `<img class="lks__cover" src="${th}" alt="" loading="lazy">` : `<span class="lks__cover"></span>`}<span class="lks__face">${face(l.login, u.avatar)}</span></a>
        <div class="lks__b"><b>${escH(u.name || l.login)}${banTag(b)}</b><small>@${escH(l.login)}${l.at ? ` · ${ago(l.at)}` : ""}</small>
          ${l.status || l.emoji ? `<p class="lks__st">${escH(l.emoji || "")} ${escH(l.status || "")}</p>` : ""}${l.about ? `<p class="lks__ab">${escH(l.about)}</p>` : ""}${(l.links || []).length ? `<p class="lks__ln">${l.links.map((x) => escH(x)).join("<br>")}</p>` : ""}
          <div class="ppl__acts"><button class="btn btn--ghost" type="button" data-clear="${escH(l.login)}">${T("Reset", "Сбросить", "Скинути")}</button>
            ${isMe(l.login) ? "" : b ? `<button class="btn btn--ghost" type="button" data-unban="${escH(l.login)}">${T("Unban", "Разбанить", "Розбанити")}</button>` : `<button class="btn btn--ghost adm__red" type="button" data-ban="${escH(l.login)}">${T("Ban", "Забанить", "Забанити")}</button>`}</div></div>
      </div>`; }).join("") || empty(every.length ? T("Nothing found.", "Ничего не нашлось.", "Нічого не знайдено.") : T("Nobody has customised a profile yet.", "Профиль пока никто не оформлял.", "Профіль поки ніхто не оформлював."))}</div></article>`;
  }

  function viewBans() {
    const list = [...(A.bans || [])].sort((a, b) => (b.at || 0) - (a.at || 0)), names = new Map((A.users || []).map((u) => [low(u.login), u]));
    return `<article class="adm__card">
      <div class="adm__row"><h3>${T("Bans", "Баны", "Бани")} <em>${num(list.length)}</em></h3><button class="btn btn--primary" type="button" data-adm="newban">${T("Ban someone", "Забанить", "Забанити")}</button></div>
      <p class="adm__muted">${T("A banned person can sign in, but their profile is shown without its look and they can't save settings.", "Забаненный может войти, но его профиль виден без оформления, а сохранить настройки нельзя.", "Забанений може увійти, але його профіль видно без оформлення, а зберегти налаштування не можна.")}</p>
      <div class="bnl">${list.map((b) => { const u = names.get(low(b.login)) || {}; return `<div class="bnl__i">${face(b.login, u.avatar)}
        <div class="bnl__t"><b>${escH(u.name || b.login)} <small>@${escH(b.login)}</small></b><p>${escH(b.reason || T("No reason given", "Причина не указана", "Причину не вказано"))}</p>
          <small>${b.at ? `${T("Since", "С", "З")} ${whole(b.at)}` : ""}${b.at ? " · " : ""}${b.until ? `${T("until", "до", "до")} ${whole(b.until)}` : T("no end date", "бессрочно", "безстроково")}</small></div>
        <div class="ppl__acts"><button type="button" class="btn btn--ghost" data-ban="${escH(b.login)}">${T("Edit", "Изменить", "Змінити")}</button><button type="button" class="btn btn--ghost" data-unban="${escH(b.login)}">${T("Unban", "Разбанить", "Розбанити")}</button></div></div>`; }).join("") || empty(T("Nobody is banned.", "Никто не забанен.", "Ніхто не забанений."))}</div>
    </article>`;
  }

  // a small window with a question; gives the form's fields, or null when closed
  function ask({ title, body, ok, red }) {
    return new Promise((done) => {
      const d = document.createElement("dialog"); d.className = "adlg"; d.setAttribute("aria-label", title);
      d.innerHTML = `<form method="dialog"><h3>${escH(title)}</h3>${body}<div class="adlg__acts"><button class="btn btn--ghost" type="submit" value="no" formnovalidate>${T("Cancel", "Отмена", "Скасувати")}</button><button class="btn ${red ? "adlg__red" : "btn--primary"}" type="submit" value="yes">${escH(ok)}</button></div></form>`;
      // Enter in a field means "yes", not the first button
      d.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); d.querySelector('[value="yes"]').click(); } });
      d.addEventListener("click", (e) => { if (e.target === d) d.close("no"); const r = e.target.closest("[data-reason]"); if (r) d.querySelector('[name="reason"]').value = r.textContent; });
      d.addEventListener("close", () => { const f = d.returnValue === "yes" ? new FormData(d.firstElementChild) : null; d.remove(); done(f); });
      document.body.append(d); d.showModal(); const first = d.querySelector("input"); if (first) first.focus(); else d.querySelector('[value="no"]').focus();
    });
  }
  const sure = (title, text, ok, red) => ask({ title, ok, red, body: text ? `<p>${escH(text)}</p>` : "" }).then(Boolean);
  async function banSomeone(login) {
    const b = login && banOf(login), f = await ask({
      title: b ? T(`Ban of @${login}`, `Бан @${login}`, `Бан @${login}`) : login ? T(`Ban @${login}?`, `Забанить @${login}?`, `Забанити @${login}?`) : T("Ban someone", "Забанить", "Забанити"), red: !b, ok: b ? T("Save", "Сохранить", "Зберегти") : T("Ban", "Забанить", "Забанити"),
      body: `${login ? "" : `<label><span class="nwe__lbl">${T("GitHub login", "Логин на GitHub", "Логін на GitHub")}</span><input name="login" required pattern="@?[A-Za-z0-9\\-]{1,39}" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`}
        <label><span class="nwe__lbl">${T("Reason, only you see it", "Причина, видна только вам", "Причина, видна лише вам")}</span><input name="reason" maxlength="120" autocomplete="off" value="${escH((b && b.reason) || "")}"></label>
        <div class="adlg__quick">${[T("Spam or ads", "Спам или реклама", "Спам або реклама"), T("Insults", "Оскорбления", "Образи"), T("Pretends to be someone else", "Выдаёт себя за другого", "Видає себе за іншого")].map((x) => `<button type="button" data-reason>${x}</button>`).join("")}</div>
        <label><span class="nwe__lbl">${T("For how long", "На сколько", "На скільки")}</span><select name="days">${[...(b ? [["keep", b.until ? `${T("As now, until", "Как сейчас, до", "Як зараз, до")} ${day(b.until)}` : T("As now, no end date", "Как сейчас, бессрочно", "Як зараз, безстроково")]] : []), ["0", T("No end date", "Бессрочно", "Безстроково")], ["1", T("1 day", "1 день", "1 день")], ["7", T("A week", "Неделя", "Тиждень")], ["30", T("A month", "Месяц", "Місяць")], ["180", T("Six months", "Полгода", "Пів року")]].map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label>` });
    if (!f) return;
    const w = (login || String(f.get("login") || "")).trim().replace(/^@/, "");
    if (!w) return;
    if (isMe(w)) { toastAdm(T("You can't ban yourself", "Себя забанить нельзя", "Себе забанити не можна")); return; }
    act(() => post({ ban: w, reason: String(f.get("reason") || "").trim(), days: f.get("days") === "keep" ? "keep" : Number(f.get("days")) }), () => toastAdm(b ? T("Saved", "Сохранено", "Збережено") : T(`@${w} is banned`, `@${w} в бане`, `@${w} у бані`)));
  }

  // the notice being written: one line in up to three languages
  let ntc = null, ntcBusy = false, ntcMsg = "";
  function noticeState() {
    if (ntc) return ntc;
    const n = A.notice, l = n ? n.lang || "en" : "en";
    ntc = { live: n || null, lang: l, cur: n && n.tr && n.tr.en ? "en" : l, v: { ...((n && n.tr) || {}), [l]: n ? n.text : "" }, kind: (n && n.kind) || "info", link: (n && n.link) || "", days: n ? "keep" : "7", again: false };
    return ntc;
  }
  const noticeOut = (x) => ({ text: (x.v[x.lang] || "").trim(), lang: x.lang, tr: Object.fromEntries(["en", "ru", "uk"].filter((l) => l !== x.lang && (x.v[l] || "").trim()).map((l) => [l, x.v[l].trim()])), kind: x.kind, link: x.link.trim(), days: x.days === "keep" ? "keep" : Number(x.days), again: !x.live || x.again });
  const NKINDS = [["info", ["Info", "Информация", "Інформація"]], ["new", ["Something new", "Новое", "Нове"]], ["warn", ["Warning", "Внимание", "Увага"]]];
  function viewNotice() {
    const x = noticeState(), n = x.live, L = ["en", "ru", "uk"], when = (t) => new Date(t).toLocaleDateString(window.rcLang.locale(), { day: "numeric", month: "long" });
    return `<article class="adm__card ntce">
      <div class="ntce__head"><div><h3>${T("Site notice", "Объявление на сайте", "Оголошення на сайті")}</h3>
        <p class="adm__muted">${T("A card under the menu on every page. Visitors can close it.", "Карточка под меню на всех страницах. Посетитель может её закрыть.", "Картка під меню на всіх сторінках. Відвідувач може її закрити.")}</p></div>
        <span class="nwe__state${n ? " is-live" : ""}">${n ? (n.until ? `${T("Live until", "Висит до", "Висить до")} ${when(n.until)}` : T("Live until you remove it", "Висит, пока не уберёте", "Висить, доки не приберете")) : T("Nothing is shown now", "Сейчас ничего не показано", "Зараз нічого не показано")}</span></div>
      <div class="ntce__stage"><div class="notice"></div></div>
      <form class="ntce__form" data-adm="notice">
        <div class="nwe__langs">
          <div class="nwe__ltabs" role="tablist" aria-label="${T("Language", "Язык", "Мова")}">${L.map((l) => `<button type="button" role="tab" data-ntl="${l}" aria-selected="${x.cur === l}" class="${(x.v[l] || "").trim() ? "has-text" : ""}">${LNAMES[l]}${l === x.lang ? `<small>${T("original", "оригинал", "оригінал")}</small>` : ""}</button>`).join("")}</div>
          <button type="button" class="btn btn--ghost nwe__tr" data-adm="ntctr"${ntcBusy ? " disabled" : ""}>${ntcBusy ? T("Translating…", "Перевожу…", "Перекладаю…") : T("Translate to the other languages", "Перевести на другие языки", "Перекласти іншими мовами")}</button>
        </div>
        <div class="ntce__text"><textarea name="text" maxlength="200" rows="3" lang="${x.cur}" aria-label="${T("Text", "Текст", "Текст")}" placeholder="${x.cur === x.lang ? T("ReiCod 0.5 is out: try the new…", "Вышла ReiCod 0.5: попробуйте…", "Вийшла ReiCod 0.5: спробуйте…") : T("Empty: visitors see the original", "Пусто: гости увидят оригинал", "Порожньо: гості побачать оригінал")}">${escH(x.v[x.cur] || "")}</textarea><span class="ntce__cnt">${(x.v[x.cur] || "").length}/200</span></div>
        <fieldset class="ntce__kinds"><legend class="nwe__lbl">${T("Kind", "Тип", "Тип")}</legend>${NKINDS.map(([k, t]) => `<label class="ntce__kind ntce__kind--${k}"><input type="radio" name="kind" value="${k}"${x.kind === k ? " checked" : ""}>${window.rcNotice ? window.rcNotice.icon(k) : ""}<span>${T(...t)}</span></label>`).join("")}</fieldset>
        <div class="ntce__row">
          <label><span class="nwe__lbl">${T("Link", "Ссылка", "Посилання")}</span><input name="link" type="url" pattern="https://.*" placeholder="https://… ${T("(optional)", "(необязательно)", "(необов’язково)")}" value="${escH(x.link)}"></label>
          <label><span class="nwe__lbl">${T("How long to show", "Сколько показывать", "Скільки показувати")}</span><select name="days">${[...(n ? [["keep", n.until ? `${T("As now, until", "Как сейчас, до", "Як зараз, до")} ${when(n.until)}` : T("As now, until removed", "Как сейчас, пока не уберу", "Як зараз, доки не приберу")]] : []), ["1", T("1 day", "1 день", "1 день")], ["3", T("3 days", "3 дня", "3 дні")], ["7", T("A week", "Неделю", "Тиждень")], ["14", T("Two weeks", "Две недели", "Два тижні")], ["30", T("A month", "Месяц", "Місяць")], ["0", T("Until I remove it", "Пока не уберу", "Доки не приберу")]].map(([d, l]) => `<option value="${d}"${x.days === d ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        </div>
        ${n ? `<label class="nwe__chk ntce__again"><input type="checkbox" name="again"${x.again ? " checked" : ""}><span>${T("Show it again to people who closed it", "Показать снова тем, кто уже закрыл", "Показати знову тим, хто вже закрив")}</span></label>` : ""}
        <div class="ntce__foot"><span class="nwe__msg ntce__msg" role="status">${escH(ntcMsg)}</span><div class="nwe__acts">
          ${n ? `<button class="btn btn--ghost" type="button" data-adm="noticeoff">${T("Remove from the site", "Убрать с сайта", "Прибрати з сайту")}</button>` : ""}
          <button class="btn btn--primary" type="submit">${n ? T("Save changes", "Сохранить изменения", "Зберегти зміни") : T("Publish", "Опубликовать", "Опублікувати")}</button></div></div>
      </form></article>`;
  }
  function drawNotice() {
    const el = $(".ntce__stage .notice", panel); if (!el || !window.rcNotice) return;
    const x = noticeState(), o = noticeOut(x);
    window.rcNotice.fill(el, { ...o, text: o.text || T("Your text will be here", "Здесь будет ваш текст", "Тут буде ваш текст") }, x.cur);
    el.querySelector(".notice__x").tabIndex = -1; const a = $("a", el); if (a) a.tabIndex = -1;
  }
  const saySt = (t) => { ntcMsg = t; const m = $(".ntce__msg", panel); if (m) m.textContent = t; };
  async function translateNotice() {
    const x = noticeState(), src = (x.v[x.lang] || "").trim();
    if (!src) { saySt(T("Write the original first.", "Сначала напишите оригинал.", "Спершу напишіть оригінал.")); return; }
    const to = NL.filter((l) => l !== x.lang), had = to.filter((l) => (x.v[l] || "").trim());
    if (had.length && !(await sure(T("Replace the existing translations?", "Заменить готовые переводы?", "Замінити готові переклади?"), "", T("Replace", "Заменить", "Замінити")))) return;
    ntcBusy = true; saySt(""); drawAdmin();
    const got = await Promise.all(to.map((l) => post({ translate: { from: x.lang, to: l, title: "", body: src } }).then((r) => (r.body && !r.missed ? r.body.replace(/\s*\n\s*/g, " ").trim().slice(0, 200) : "")).catch(() => "")));
    ntcBusy = false; to.forEach((l, i) => { if (got[i]) x.v[l] = got[i]; });
    const bad = to.filter((l, i) => !got[i]).map((l) => LNAMES[l]).join(", ");
    ntcMsg = bad ? T(`${bad}: the translation didn't work. Try again later.`, `${bad}: перевод не удался. Попробуйте позже.`, `${bad}: переклад не вдався. Спробуйте пізніше.`) : T("Translated. Check the other tabs.", "Переведено. Проверьте другие вкладки.", "Перекладено. Перевірте інші вкладки.");
    if (sub === "notice") drawAdmin();
  }

  function viewReleases(dl, total) {
    const top = Math.max(1, ...dl.map((x) => x.n)), show = relAll ? dl : dl.slice(0, 5);
    return `<article class="adm__card">
      <div class="adm__row"><h3>${T("Downloads by release", "Скачивания по релизам", "Завантаження за релізами")} <em>${num(total)}</em></h3>
        ${dl[0] ? `<span class="adm__muted">${T("Latest", "Последний", "Останній")}: <b>${escH(dl[0].tag)}</b> · ${num(dl[0].n)}</span>` : ""}</div>
      <div class="adm__rels">${show.map((x, i) => `<details class="adm__rel" style="--w:${(x.n / top) * 100}%;--d:${i * 40}ms"${i === 0 ? " open" : ""}>
        <summary><span class="adm__reltag">${escH(x.tag)}</span><i><em></em></i><b>${num(x.n)}</b></summary>
        <div class="adm__relmore"><span>${T("Installer", "Установщик", "Інсталятор")} <b>${num(x.setup)}</b></span><span>${T("Portable zip", "Портативный zip", "Портативний zip")} <b>${num(x.n - x.setup)}</b></span><span>${day(x.at)}</span>
          <a href="https://github.com/senzukisu/reicod/releases/tag/${encodeURIComponent(x.tag)}" target="_blank" rel="noopener">GitHub ↗</a></div>
      </details>`).join("") || empty(R.relErr ? T("GitHub isn't answering right now (hourly limit). Try again in a few minutes.", "GitHub сейчас не отвечает (лимит запросов в час). Попробуйте через несколько минут.", "GitHub зараз не відповідає (ліміт запитів на годину). Спробуйте за кілька хвилин.") : T("No releases yet.", "Релизов пока нет.", "Релізів поки немає."))}</div>
      ${R.relStale ? `<p class="adm__muted">${T("GitHub is busy, showing the copy from", "GitHub занят, показана копия от", "GitHub зайнятий, показано копію від")} ${new Date(R.relAt).toLocaleTimeString(window.rcLang.locale(), { hour: "2-digit", minute: "2-digit" })}.</p>` : ""}
      ${dl.length > 5 ? `<button class="adm__showall" type="button" data-adm="relall">${relAll ? T("Show less", "Свернуть", "Згорнути") : T(`Show all ${dl.length}`, `Показать все ${dl.length}`, `Показати всі ${dl.length}`)}</button>` : ""}
    </article>`;
  }

  /* news: a list of posts and an editor with Markdown, pictures, pin and draft */
  const NTAGS = [["news", T("News", "Новости", "Новини")], ["release", T("Release", "Релиз", "Реліз")], ["update", T("Update", "Обновление", "Оновлення")], ["guide", T("Guide", "Гайд", "Гайд")], ["event", T("Event", "Событие", "Подія")]];
  const LNAMES = { en: "English", ru: "Русский", uk: "Українська" };
  const MD = [
    ["h2", "H2", ["Heading", "Заголовок", "Заголовок"]], ["h3", "H3", ["Subheading", "Подзаголовок", "Підзаголовок"]], 0,
    ["b", '<path d="M7 5h6a3.500 3.500 0 0 1 0 7H7zM7 12h7a3.500 3.500 0 0 1 0 7H7z"/>', ["Bold (Ctrl+B)", "Жирный (Ctrl+B)", "Жирний (Ctrl+B)"]],
    ["i", '<path d="M10 5h7M7 19h7M14 5l-4 14"/>', ["Italic (Ctrl+I)", "Курсив (Ctrl+I)", "Курсив (Ctrl+I)"]],
    ["s", '<path d="M4 12h16M16 7.500C15.500 6 14 5 12 5c-2.500 0-4 1.300-4 3 0 1 .5 1.800 1.500 2.400M8 16c.4 1.800 2 3 4.200 3 2.400 0 4-1.300 4-3 0-.8-.2-1.400-.7-2"/>', ["Strikethrough", "Зачёркнутый", "Закреслений"]],
    ["link", '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>', ["Link (Ctrl+K)", "Ссылка (Ctrl+K)", "Посилання (Ctrl+K)"]], 0,
    ["ul", '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>', ["List", "Список", "Список"]],
    ["ol", '<path d="M10 6h10M10 12h10M10 18h10M4 5l1.500-1v5M4 14.500c.3-1.700 3-1.500 2.500.2L4 18h3"/>', ["Numbered list", "Нумерованный список", "Нумерований список"]],
    ["task", '<path d="M3.500 6.500 5 8l3-3.500M3.500 16.500 5 18l3-3.500M12 6.500h8M12 16.500h8"/>', ["Checklist", "Список задач", "Список завдань"]],
    ["q", '<path d="M5 5v14M9 8h11M9 12h11M9 16h7"/>', ["Quote", "Цитата", "Цитата"]],
    ["note", '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', ["Callout", "Выноска", "Виноска"]], 0,
    ["code", '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>', ["Code", "Код", "Код"]],
    ["table", '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M3.500 10h17M3.500 14.500h17M10 5v14"/>', ["Table", "Таблица", "Таблиця"]],
    ["up", '<rect x="3.500" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.500"/><path d="m5 18 5-5 3 3 3-3 4 4"/>', ["Upload a picture", "Загрузить картинку", "Завантажити картинку"]],
    ["hr", '<path d="M4 12h16"/>', ["Divider", "Разделитель", "Роздільник"]],
  ];
  const stale = (l) => !!edit && l !== edit.lang && hasText(edit.v[l]) && edit.made[l] !== undefined && edit.made[l] !== srcOf(edit);
  const stateHtml = () => `<b class="nwe__state${edit.id && !edit.draft ? " is-live" : ""}">${edit.id && !edit.draft ? T("Published", "Опубликовано", "Опубліковано") : edit.id ? T("Draft", "Черновик", "Чернетка") : T("Not saved yet", "Ещё не сохранено", "Ще не збережено")}</b>${dirty() && edit.id ? `<span>${T("Unsaved changes", "Есть несохранённые изменения", "Є незбережені зміни")}</span>` : ""}`;
  const countHtml = () => { const n = ((edit.v[edit.cur] || {}).body || "").trim().split(/\s+/).filter(Boolean).length; return `${num(n)} ${window.rcLang.get() === "en" ? (n === 1 ? "word" : "words") : T("", "сл.", "сл.")} · ${Math.max(1, Math.round(n / 200))} ${T("min read", "мин чтения", "хв читання")}`; };
  const actsHtml = () => {
    const live = edit.id && !edit.draft;
    return `${live ? `<a class="btn btn--ghost" href="news.html?p=${encodeURIComponent(edit.id)}" target="_blank" rel="noopener">${T("Open", "Открыть", "Відкрити")}</a>` : ""}
      <button class="btn btn--ghost" type="button" data-save="draft">${live ? T("Unpublish", "Снять с публикации", "Зняти з публікації") : T("Save draft", "Сохранить черновик", "Зберегти чернетку")}</button>
      <button class="btn btn--primary" type="button" data-save="live">${live ? T("Save changes", "Сохранить изменения", "Зберегти зміни") : T("Publish", "Опубликовать", "Опублікувати")}</button>`;
  };
  const tabsHtml = () => NL.map((l) => `<button type="button" role="tab" data-nlang="${l}" aria-selected="${edit.cur === l}" class="${stale(l) ? "is-stale" : hasText(edit.v[l]) ? "has-text" : ""}">${LNAMES[l]}${l === edit.lang ? `<small>${T("original", "оригинал", "оригінал")}</small>` : ""}</button>`).join("");
  const noteHtml = () => {
    const l = edit.cur; if (l === edit.lang) return "";
    return !hasText(edit.v[l]) ? T("There is no version in this language yet. Translate the original or write it yourself; until then visitors see the original.", "Версии на этом языке пока нет. Переведите оригинал или напишите сами; до этого гости видят оригинал.", "Версії цією мовою поки немає. Перекладіть оригінал або напишіть самі; доти гості бачать оригінал.")
      : stale(l) ? T("The original has changed since this translation was made.", "Оригинал изменился после этого перевода.", "Оригінал змінився після цього перекладу.") : "";
  };
  const trLabel = () => trBusy ? T("Translating…", "Перевожу…", "Перекладаю…") : edit.cur === edit.lang ? T("Translate to the other languages", "Перевести на другие языки", "Перекласти іншими мовами") : hasText(edit.v[edit.cur]) ? T("Translate again", "Перевести заново", "Перекласти заново") : T("Translate the original", "Перевести оригинал", "Перекласти оригінал");
  function viewEditor() {
    const p = edit, cv = p.v[p.cur] || { title: "", body: "" }, tr = p.cur !== p.lang;
    const modes = [["write", T("Text", "Текст", "Текст")], ["split", T("Side by side", "Рядом", "Поруч")], ["view", T("Preview", "Просмотр", "Перегляд")]];
    return `<article class="nwe">
      <div class="nwe__top">
        <button class="nwe__back" type="button" data-adm="newsback">${icon('<path d="M19 12H5M11 6l-6 6 6 6"/>')}${T("All posts", "Все записи", "Усі записи")}</button>
        <div class="nwe__status">${stateHtml()}</div>
      </div>
      ${p.back ? `<div class="nwe__restore"><span>${T("There are unsaved changes on this device from", "На этом устройстве есть несохранённые изменения от", "На цьому пристрої є незбережені зміни від")} ${new Date(p.back.at).toLocaleString(window.rcLang.locale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.</span><span><button type="button" class="btn btn--primary btn--sm" data-adm="restore">${T("Restore", "Восстановить", "Відновити")}</button><button type="button" class="btn btn--ghost btn--sm" data-adm="unback">${T("Discard", "Удалить", "Видалити")}</button></span></div>` : ""}
      <form class="nwe__form" data-adm="post" data-mode="${mode}">
        <div class="nwe__main">
          <div class="nwe__langs">
            <div class="nwe__ltabs" role="tablist" aria-label="${T("Language", "Язык", "Мова")}">${tabsHtml()}</div>
            <button type="button" class="btn btn--ghost nwe__tr" data-adm="translate"${trBusy ? " disabled" : ""}>${trLabel()}</button>
          </div>
          <p class="nwe__lnote"${noteHtml() ? "" : " hidden"}>${noteHtml()}</p>
          <textarea class="nwe__title" name="title" rows="1" maxlength="140" lang="${p.cur}" aria-label="${T("Title", "Заголовок", "Заголовок")}" placeholder="${T("Title", "Заголовок", "Заголовок")}">${escH(cv.title || "")}</textarea>
          <div class="nwe__bar">
            <div class="nwe__tools" role="toolbar" aria-label="${T("Formatting", "Форматирование", "Форматування")}">${MD.map((x) => (x ? `<button type="button" data-md="${x[0]}" title="${T(...x[2])}" aria-label="${T(...x[2])}">${x[1][0] === "<" ? icon(x[1]) : x[1]}</button>` : "<i></i>")).join("")}</div>
            <div class="nwe__modes" role="group" aria-label="${T("View", "Вид", "Вигляд")}">${modes.map(([k, n]) => `<button type="button" data-mode="${k}" aria-pressed="${mode === k}">${n}</button>`).join("")}</div>
          </div>
          <div class="nwe__panes">
            <textarea class="nwe__body" name="body" maxlength="30000" lang="${p.cur}" aria-label="${T("Text", "Текст", "Текст")}" placeholder="${T("Write in Markdown. Drop or paste a picture to upload it.", "Пишите в Markdown. Перетащите или вставьте картинку, чтобы загрузить её.", "Пишіть у Markdown. Перетягніть або вставте картинку, щоб завантажити її.")}">${escH(cv.body || "")}</textarea>
            <div class="nwe__pane">
              ${tr ? `<div class="nwe__modes nwe__pick" role="group"><button type="button" data-pane="orig" aria-pressed="${pane === "orig"}">${T("Original", "Оригинал", "Оригінал")}</button><button type="button" data-pane="view" aria-pressed="${pane !== "orig"}">${T("Preview", "Просмотр", "Перегляд")}</button></div>` : ""}
              <div class="nwe__preview" tabindex="0" aria-label="${T("Preview", "Просмотр", "Перегляд")}"></div>
            </div>
          </div>
          <p class="nwe__count">${countHtml()}</p>
        </div>
        <aside class="nwe__side">
          <div class="nwe__cover" data-drop="cover">
            <span class="nwe__lbl">${T("Cover", "Обложка", "Обкладинка")}</span>
            ${p.cover ? `<img class="nwe__coverpv" src="${escH(p.cover)}" alt="">` : `<button class="nwe__drop" type="button" data-adm="upcover">${icon('<path d="M12 16V5M7.500 9.500 12 5l4.500 4.500M5 19h14"/>')}<span>${T("Choose or drop a picture", "Выберите или перетащите картинку", "Виберіть або перетягніть картинку")}</span><small>${T("16:9, up to 3 MB", "16:9, до 3 МБ", "16:9, до 3 МБ")}</small></button>`}
            ${p.cover ? `<div class="nwe__coverrow"><button class="btn btn--ghost btn--sm" type="button" data-adm="upcover">${T("Replace", "Заменить", "Замінити")}</button><button class="btn btn--ghost btn--sm" type="button" data-adm="nocover">${T("Remove", "Убрать", "Прибрати")}</button></div>` : ""}
            <input name="cover" type="url" aria-label="${T("Picture link", "Ссылка на картинку", "Посилання на картинку")}" placeholder="${T("or a link: https://…", "или ссылка: https://…", "або посилання: https://…")}" value="${escH(p.cover || "")}">
          </div>
          <div class="nwe__opts">
            <label><span class="nwe__lbl">${T("Kind", "Тип", "Тип")}</span><select name="tag">${NTAGS.map(([k, n]) => `<option value="${k}"${p.tag === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>
            ${p.id ? "" : `<label><span class="nwe__lbl">${T("Original language", "Язык оригинала", "Мова оригіналу")}</span><select name="lang">${NL.map((l) => `<option value="${l}"${p.lang === l ? " selected" : ""}>${LNAMES[l]}</option>`).join("")}</select></label>`}
            <label class="nwe__chk"><input type="checkbox" name="pinned"${p.pinned ? " checked" : ""}><span>${T("Pin to the top", "Закрепить наверху", "Закріпити вгорі")}</span></label>
          </div>
        </aside>
        <div class="nwe__foot"><span class="nwe__msg" role="status"></span><div class="nwe__acts">${actsHtml()}</div></div>
      </form>
      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden data-adm="file">
    </article>`;
  }
  function viewNews() {
    const posts = A.posts || [];
    if (edit) return viewEditor();
    return `<article class="adm__card">
      <div class="adm__row"><h3>${T("News", "Новости", "Новини")} <em>${num(posts.length)}</em></h3>
        <div class="adm__tools"><a class="btn btn--ghost btn--sm" href="news.html" target="_blank" rel="noopener">${T("Open page", "Страница", "Сторінка")} ↗</a>
        <button class="btn btn--primary btn--sm" type="button" data-adm="newpost">+ ${T("New post", "Новая запись", "Новий запис")}</button></div></div>
      <div class="nwl">${posts.map((p) => `<div class="nwl__i${p.draft ? " is-draft" : ""}">
        ${p.cover ? `<img src="${escH(p.cover)}" alt="" loading="lazy">` : `<span class="nwl__ph">${icon('<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.5 9h6M7.5 13h6"/>')}</span>`}
        <div class="nwl__t"><b>${escH(p.title)}</b><small>${escH((NTAGS.find((x) => x[0] === p.tag) || NTAGS[0])[1])} · ${day(p.at)}${p.edited ? ` · ${T("edited", "изменено", "змінено")}` : ""}${p.pinned ? ` · ${T("pinned", "закреплено", "закріплено")}` : ""}${p.draft ? ` · <i class="adm__tag">${T("draft", "черновик", "чернетка")}</i>` : ""}${backup(p.id) ? ` · <i class="adm__tag">${T("unsaved changes", "есть несохранённые изменения", "є незбережені зміни")}</i>` : ""} · ${[p.lang || "en", ...Object.keys(p.tr || {})].map((l) => l.toUpperCase()).join(" ")}</small></div>
        <span class="adm__acts">
          <button type="button" class="adm__act" data-pin="${escH(p.id)}" data-on="${p.pinned ? 1 : 0}" title="${p.pinned ? T("Unpin", "Открепить", "Відкріпити") : T("Pin", "Закрепить", "Закріпити")}">${p.pinned ? T("Unpin", "Открепить", "Відкріпити") : T("Pin", "Закрепить", "Закріпити")}</button>
          <button type="button" class="adm__act" data-edit="${escH(p.id)}">${T("Edit", "Изменить", "Змінити")}</button>
          <button type="button" class="adm__act adm__act--red" data-del="${escH(p.id)}" aria-label="${T("Delete", "Удалить", "Видалити")}">✕</button></span>
      </div>`).join("") || empty(T("No posts yet. Write the first one.", "Записей пока нет. Напишите первую.", "Записів поки немає. Напишіть перший."))}</div>
    </article>`;
  }

  function drawAdmin() {
    panel.classList.toggle("is-editing", sub === "news" && !!edit && !loading && !!A && !A.error);
    if (loading || !A) { panel.innerHTML = `<div class="adm__load"><i class="sk"></i><i class="sk"></i><i class="sk"></i></div>`; return; }
    if (A.error) {
      panel.innerHTML = `<div class="adm__err">${A.error === 403 ? T("This account isn't the admin.", "Этот аккаунт не администратор.", "Цей акаунт не адміністратор.") : T("Couldn't reach the server.", "Сервер не ответил.", "Сервер не відповів.")}<button class="btn btn--ghost btn--sm" type="button" data-adm="reload">${T("Try again", "Повторить", "Повторити")}</button></div>`;
      return;
    }
    const users = A.users || [];
    const dl = (R.rel || []).filter((r) => !r.draft).map((r) => ({ tag: r.tag_name, at: r.published_at, n: (r.assets || []).reduce((s, x) => s + x.download_count, 0), setup: (r.assets || []).filter((x) => /\.exe$/i.test(x.name)).reduce((s, x) => s + x.download_count, 0) }));
    const total = dl.reduce((s, x) => s + x.n, 0);
    const count = { users: users.length, looks: (A.looks || []).length, bans: (A.bans || []).length, news: (A.posts || []).length };
    const body = { home: () => viewHome(users, dl, total), users: () => viewUsers(users), looks: viewLooks, bans: viewBans, news: viewNews, notice: viewNotice, releases: () => viewReleases(dl, total) }[sub]();
    panel.innerHTML = `
      <header class="adm__head">
        <div><h2>${T("Admin", "Админ-панель", "Адмін-панель")}</h2><p>${T("Only you see this. The server checks every request.", "Это видите только вы. Сервер проверяет каждый запрос.", "Це бачите лише ви. Сервер перевіряє кожен запит.")}</p></div>
        <button class="btn btn--ghost btn--sm" type="button" data-adm="reload">${T("Refresh", "Обновить", "Оновити")}</button>
      </header>
      <div class="sett adm__sett">
      <nav class="sett__nav" role="tablist" aria-label="${T("Admin", "Админ-панель", "Адмін-панель")}">${SUBS.map(([k, n, ico]) => `<button type="button" role="tab" data-sub="${k}" aria-selected="${sub === k}">${icon(ico)}<span>${T(...n)}</span>${count[k] ? `<em>${count[k]}</em>` : ""}</button>`).join("")}</nav>
      <div class="adm__body sett__body tab-in">${body}</div></div>`;
    const cur = $('[data-sub][aria-selected="true"]', panel), bar = cur.parentElement;
    if (bar.scrollWidth > bar.clientWidth) bar.scrollLeft = cur.offsetLeft - 20;
    if (sub === "news" && edit) drawPane();
    if (sub === "notice") drawNotice();
  }
  // a post in up to three languages: the original plus reviewed translations
  const NL = ["en", "ru", "uk"];
  const srcOf = (e) => { const o = e.v[e.lang] || {}; return `${o.title || ""}\n${o.body || ""}`; };
  const snapOf = (e) => { const x = fromEdit(e); return JSON.stringify([x.tag, x.cover, !!x.pinned, x.lang, x.title, x.body, NL.map((l) => (x.tr[l] ? [x.tr[l].title, x.tr[l].body] : 0))]); };
  const dirty = () => !!edit && snapOf(edit) !== edit.snap;
  const bkey = (id) => `reicod-nwe:${id || "new"}`;
  function backup(id) { try { const b = JSON.parse(localStorage.getItem(bkey(id))); return b && b.e && b.e.v ? b : null; } catch { return null; } }
  function dropBackup(id) { try { localStorage.removeItem(bkey(id)); } catch { /* private mode */ } }
  let saveT = 0, paneT = 0;
  function keep() {
    clearTimeout(saveT); saveT = 0; grab(); if (!edit) return;
    if (!dirty()) { if (!edit.back) dropBackup(edit.id); return; }
    const { back, snap, key, ...e } = edit;
    try { localStorage.setItem(bkey(edit.id), JSON.stringify({ at: Date.now(), e })); } catch { return; }
    if (!busy && !trBusy) say(T("Kept on this device", "Сохранено на этом устройстве", "Збережено на цьому пристрої"));
  }
  addEventListener("pagehide", () => { if (edit && saveT) keep(); });
  const toEdit = (p) => {
    const lang = p.lang || "en", v = { [lang]: { title: p.title || "", body: p.body || "" } };
    NL.forEach((l) => { if (l !== lang && p.tr && p.tr[l]) v[l] = { title: p.tr[l].title || "", body: p.tr[l].body || "" }; });
    const e = { ...p, tag: p.tag || "news", cover: p.cover || "", pinned: !!p.pinned, draft: !!p.draft, lang, cur: hasText(v.en) ? "en" : lang, v, key: ++editKey, made: {} };
    NL.forEach((l) => { if (l !== lang && v[l]) e.made[l] = srcOf(e); });
    e.snap = snapOf(e);
    // changes typed earlier on this device and never saved
    const b = backup(p.id); if (b && snapOf(b.e) !== e.snap) e.back = b; else if (b) dropBackup(p.id);
    return e;
  };
  const fromEdit = (e) => {
    const o = e.v[e.lang] || { title: "", body: "" }, tr = {};
    NL.forEach((l) => { const x = e.v[l]; if (l !== e.lang && x && (x.title.trim() || x.body.trim())) tr[l] = x; });
    const { v, cur, key, made, snap, back, ...rest } = e;
    return { ...rest, title: o.title, body: o.body, tr };
  };
  const hasText = (x) => !!x && !!(String(x.title || "").trim() || String(x.body || "").trim());
  // keep what's typed in the editor when the panel redraws
  function grab() {
    const f = $('[data-adm="post"]', panel); if (!f || !edit) return;
    const g = (n) => f.elements[n];
    edit = { ...edit, tag: g("tag").value, cover: g("cover").value.trim(), pinned: g("pinned").checked, v: { ...edit.v, [edit.cur]: { title: g("title").value.replace(/\s*\n\s*/g, " "), body: g("body").value } } };
  }
  // the parts around the text; the text box itself stays, so undo keeps working
  function refresh() {
    if (!edit || !$(".nwe", panel)) return;
    const set = (q, h) => { const el = $(q, panel); if (el && el._h !== h) { el.innerHTML = h; el._h = h; } };
    set(".nwe__status", stateHtml()); set(".nwe__acts", actsHtml()); set(".nwe__count", countHtml());
    const f = document.activeElement, fl = f && f.dataset.nlang; set(".nwe__ltabs", tabsHtml()); if (fl) $(`[data-nlang="${fl}"]`, panel).focus();
    const n = noteHtml(); set(".nwe__lnote", n); $(".nwe__lnote", panel).hidden = !n;
    const b = $(".nwe__tr", panel); b.textContent = trLabel(); b.disabled = trBusy;
  }
  function drawPane() {
    const el = $(".nwe__preview", panel); if (!el || !edit || mode === "write") return;
    const raw = mode === "split" && edit.cur !== edit.lang && pane === "orig", v = edit.v[raw ? edit.lang : edit.cur] || {}, top = el.scrollTop;
    el.className = `nwe__preview${raw ? " is-raw" : " prose"}`; el.innerHTML = "";
    const h = document.createElement(raw ? "b" : "h1"); h.textContent = v.title || ""; if (v.title) el.append(h);
    if (raw || !window.ReiNotes) { const d = document.createElement("div"); d.textContent = v.body || ""; el.append(d); } else el.append(window.ReiNotes.full(v.body || ""));
    el.scrollTop = top;
  }
  function setMode(m) {
    mode = m; try { localStorage.setItem("reicod-nwe-mode", m); } catch { /* private mode */ }
    grab(); $(".nwe__form", panel).dataset.mode = m;
    $$(".nwe__bar [data-mode]", panel).forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === m)); drawPane();
  }
  async function upload(file) {
    if (!file || !/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error(T("PNG, JPG, WebP or GIF only", "Только PNG, JPG, WebP или GIF", "Лише PNG, JPG, WebP або GIF"));
    if (file.size > 3 * 1024 * 1024) throw new Error(T("Up to 3 MB", "До 3 МБ", "До 3 МБ"));
    const r = await fetch(`${auth.api}/upload`, { method: "POST", headers: { "Content-Type": file.type, Authorization: `Bearer ${auth.token()}` }, body: file });
    if (!r.ok) throw new Error(T("Upload failed", "Не загрузилось", "Не завантажилося"));
    return (await r.json()).url;
  }
  const say = (t) => { const m = $(".nwe__msg", panel); if (m) m.textContent = t; };
  // edits go through the browser's own typing, so Ctrl+Z undoes them
  function put(a, b, text, from = text.length, len = 0) {
    const ta = $(".nwe__body", panel); if (!ta) return;
    ta.focus({ preventScroll: true }); ta.setSelectionRange(a, b);
    if (!document.execCommand("insertText", false, text)) { ta.setRangeText(text, a, b, "end"); ta.dispatchEvent(new Event("input", { bubbles: true })); }
    ta.setSelectionRange(a + from, a + from + len);
  }
  const insert = (before) => { const ta = $(".nwe__body", panel); if (ta) put(ta.selectionStart, ta.selectionEnd, before); };
  function format(k) {
    const ta = $(".nwe__body", panel); if (!ta) return;
    const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value, sel = v.slice(a, b);
    const wrap = (m, ph) => {
      if (sel && v.slice(a - m.length, a) === m && v.slice(b, b + m.length) === m) return put(a - m.length, b + m.length, sel, 0, sel.length);
      const t = sel || ph; put(a, b, m + t + m, m.length, t.length);
    };
    const lines = (mark, is) => {
      const s = v.lastIndexOf("\n", a - 1) + 1; let e = v.indexOf("\n", Math.max(a, b - (sel.endsWith("\n") ? 1 : 0))); if (e < 0) e = v.length;
      const l = v.slice(s, e).split("\n"), on = l.every((x) => is.test(x)), bare = (x) => x.replace(/^(#{1,6} |> ?|[-*] \[[ x]\] |[-*] |\d+\. )/, "");
      const out = l.map((x, i) => (on ? x.replace(is, "") : mark(i) + bare(x))).join("\n");
      put(s, e, out, l.length > 1 ? 0 : out.length, l.length > 1 ? out.length : 0);
    };
    const block = (t, from, len) => {
      const pre = !a || /\n\n$/.test(v.slice(0, a)) ? "" : v[a - 1] === "\n" ? "\n" : "\n\n", post = /^\n\n/.test(v.slice(b)) ? "" : v[b] === "\n" ? "\n" : "\n\n";
      put(a, b, pre + t + post, pre.length + from, len);
    };
    ({
      b: () => wrap("**", T("bold", "жирный", "жирний")), i: () => wrap("*", T("italic", "курсив", "курсив")), s: () => wrap("~~", T("text", "текст", "текст")),
      h2: () => lines(() => "## ", /^## /), h3: () => lines(() => "### ", /^### /), q: () => lines(() => "> ", /^> ?/),
      ul: () => lines(() => "- ", /^[-*] (?!\[[ x]\])/), ol: () => lines((i) => `${i + 1}. `, /^\d+\. /), task: () => lines(() => "- [ ] ", /^[-*] \[[ x]\] /),
      link: () => { const t = sel || T("text", "текст", "текст"); put(a, b, `[${t}](https://)`, t.length + 3, 8); },
      code: () => { if (sel.includes("\n")) block(`\`\`\`\n${sel.replace(/\n$/, "")}\n\`\`\``, 3, 0); else wrap("`", T("code", "код", "код")); },
      note: () => { const t = sel || T("Something worth noticing", "Что-то важное", "Щось важливе"), x = t.split("\n").join("\n> "); block(`> [!NOTE]\n> ${x}`, 12, x.length); },
      table: () => { const c = T("Column", "Столбец", "Стовпець"); block(`| ${c} 1 | ${c} 2 |\n| --- | --- |\n|  |  |`, 2, c.length + 2); },
      hr: () => block("---", 3, 0),
    })[k]();
  }
  let fileFor = "body";
  async function uploadInto(file) {
    say(T("Uploading…", "Загружаю…", "Завантажую…"));
    try {
      const url = await upload(file);
      if (fileFor === "cover") { grab(); edit.cover = url; drawAdmin(); keep(); say(T("Cover uploaded", "Обложка загружена", "Обкладинку завантажено")); }
      else { insert(`![${(file.name || "picture").replace(/\.[a-z]+$/i, "").replace(/[[\]]/g, "")}](${url})`); say(T("Picture added", "Картинка добавлена", "Картинку додано")); }
    } catch (err) { say(err.message); }
  }

  async function act(fn, ok) { if (busy) return; busy = true; try { await fn(); ok && ok(); await admin(true); } catch { alert(T("That didn't work. Try again.", "Не получилось. Попробуйте ещё раз.", "Не вийшло. Спробуйте ще раз.")); } finally { busy = false; } }
  panel.addEventListener("click", (e) => {
    const s = e.target.closest("[data-sub]"); if (s) { sub = s.dataset.sub; if (!ntcBusy) ntcMsg = ""; drawAdmin(); return; }
    if (e.target.closest('[data-adm="reload"]')) { admin(true); return; }
    if (e.target.closest('[data-adm="relall"]')) { relAll = !relAll; drawAdmin(); return; }
    if (e.target.closest('[data-adm="newpost"]')) { edit = toEdit({ tag: "news", body: "", lang: "en" }); drawAdmin(); $(".nwe__title", panel).focus(); return; }
    if (e.target.closest('[data-adm="newsback"]')) {
      keep(); const was = dirty(); edit = null; drawAdmin();
      if (was) toastAdm(T("Unsaved changes are kept on this device", "Несохранённые изменения остались на этом устройстве", "Незбережені зміни лишилися на цьому пристрої"));
      return;
    }
    if (e.target.closest('[data-adm="restore"]')) { const b = edit.back; edit = { ...edit, ...b.e, id: edit.id, draft: edit.draft, back: null, snap: edit.snap, key: edit.key }; drawAdmin(); keep(); return; }
    if (e.target.closest('[data-adm="unback"]')) { grab(); dropBackup(edit.id); edit.back = null; drawAdmin(); keep(); return; }
    const mb = e.target.closest("button[data-mode]"); if (mb && edit) { setMode(mb.dataset.mode); return; }
    const pb = e.target.closest("[data-pane]");
    if (pb && edit) { pane = pb.dataset.pane; $$("[data-pane]", panel).forEach((x) => x.setAttribute("aria-pressed", x === pb)); grab(); drawPane(); return; }
    const sv = e.target.closest("[data-save]"); if (sv && edit) { save(sv.dataset.save === "draft"); return; }
    const lt = e.target.closest("[data-nlang]");
    if (lt && edit) { grab(); edit.cur = lt.dataset.nlang; drawAdmin(); $(`[data-nlang="${edit.cur}"]`, panel).focus({ preventScroll: true }); return; }
    if (e.target.closest('[data-adm="translate"]') && edit) {
      grab();
      const from = edit.lang, src = edit.v[from] || {};
      if (!hasText(src)) { say(T("Write the original first.", "Сначала напишите оригинал.", "Спершу напишіть оригінал.")); return; }
      const targets = edit.cur !== from ? [edit.cur] : NL.filter((l) => l !== from);
      const filled = targets.filter((l) => hasText(edit.v[l]));
      (async () => {
        if (filled.length && !(await sure(T(`Replace the ${filled.join(", ").toUpperCase()} text with a new translation?`, `Заменить текст ${filled.join(", ").toUpperCase()} новым переводом?`, `Замінити текст ${filled.join(", ").toUpperCase()} новим перекладом?`), "", T("Replace", "Заменить", "Замінити")))) return;
        if (!edit) return; trBusy = true; refresh();
        const key = edit.key, orig = srcOf(edit), names = targets.map((l) => LNAMES[l]).join(", "), t0 = Date.now();
        const tick = () => say(T(`Translating: ${names}… ${Math.round((Date.now() - t0) / 1000)} s`, `Перевожу: ${names}… ${Math.round((Date.now() - t0) / 1000)} с`, `Перекладаю: ${names}… ${Math.round((Date.now() - t0) / 1000)} с`));
        tick(); const timer = setInterval(tick, 1000);
        const got = await Promise.all(targets.map((to) => post({ translate: { from, to, title: src.title, body: src.body } }).then((r) => ("body" in r ? r : null)).catch(() => null)));
        clearInterval(timer); trBusy = false;
        if (!edit || edit.key !== key) { refresh(); return; } // the editor was closed meanwhile
        grab(); // whatever was typed while waiting stays
        const bad = targets.filter((l, k) => !got[k]).map((l) => LNAMES[l]).join(", ");
        targets.forEach((to, k) => { if (got[k]) { edit.v = { ...edit.v, [to]: { title: got[k].title, body: got[k].body } }; edit.made = { ...edit.made, [to]: orig }; } });
        // the open language changed: draw it again; otherwise leave the text box alone
        if (targets.includes(edit.cur)) drawAdmin(); else refresh();
        keep();
        const missed = got.reduce((n, r) => n + ((r && r.missed) || 0), 0), look = got.reduce((n, r) => n + ((r && r.check) || 0), 0);
        say(bad ? T(`${bad}: the translation didn't work. Try again later.`, `${bad}: перевод не удался. Попробуйте позже.`, `${bad}: переклад не вдався. Спробуйте пізніше.`)
          : missed ? T("Done, but some parts are still in the original language. Translate them by hand.", "Готово, но часть текста осталась на языке оригинала. Переведите её вручную.", "Готово, але частина тексту лишилася мовою оригіналу. Перекладіть її вручну.")
          : look ? T("Done. Check the numbers and bold text: something there may differ.", "Готово. Проверьте числа и жирный текст: там могли быть расхождения.", "Готово. Перевірте числа й жирний текст: там могли бути розбіжності.")
          : T("Translated. Read it through before saving.", "Переведено. Прочитайте перед сохранением.", "Перекладено. Прочитайте перед збереженням."));
      })();
      return;
    }
    if (e.target.closest('[data-adm="nocover"]')) { grab(); edit.cover = ""; drawAdmin(); keep(); return; }
    if (e.target.closest('[data-adm="upcover"]')) { fileFor = "cover"; $('[data-adm="file"]', panel).click(); return; }
    const mdb = e.target.closest("[data-md]");
    if (mdb) {
      if (mode === "view") setMode("write");
      if (mdb.dataset.md === "up") { fileFor = "body"; $('[data-adm="file"]', panel).click(); return; }
      format(mdb.dataset.md);
      return;
    }
    const pin = e.target.closest("[data-pin]"); if (pin) { act(() => post({ pinPost: pin.dataset.pin, pinned: pin.dataset.on !== "1" })); return; }
    const ed = e.target.closest("[data-edit]"); if (ed) { edit = toEdit((A.posts || []).find((p) => p.id === ed.dataset.edit) || {}); drawAdmin(); return; }
    const del = e.target.closest("[data-del]");
    if (del) { const p = (A.posts || []).find((x) => x.id === del.dataset.del); if (p) sure(T(`Delete "${p.title}"?`, `Удалить «${p.title}»?`, `Видалити «${p.title}»?`), T("This can't be undone.", "Это нельзя отменить.", "Це не можна скасувати."), T("Delete", "Удалить", "Видалити"), true).then((y) => y && act(() => post({ deletePost: p.id }))); return; }
    if (e.target.closest('[data-adm="csv"]')) {
      const rows = [["login", "name", "first", "last", "signins", "visits"], ...(A.users || []).map((u) => [u.login, u.name || "", new Date(u.first).toISOString(), new Date(u.last).toISOString(), u.n, u.visits || 0])];
      const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "reicod-users.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    if (e.target.closest('[data-adm="noticeoff"]')) { sure(T("Remove the notice from the site?", "Убрать объявление с сайта?", "Прибрати оголошення з сайту?"), "", T("Remove", "Убрать", "Прибрати"), true).then((y) => y && act(() => post({ notice: null }), () => { ntc = null; ntcMsg = T("Removed", "Убрано", "Прибрано"); })); return; }
    if (e.target.closest('[data-adm="ntctr"]')) { translateNotice(); return; }
    const nl = e.target.closest("[data-ntl]"); if (nl) { noticeState().cur = nl.dataset.ntl; drawAdmin(); $(`[data-ntl="${nl.dataset.ntl}"]`, panel).focus({ preventScroll: true }); return; }
    if (e.target.closest(".ntce__stage")) { e.preventDefault(); return; }
    const wf = e.target.closest("[data-who]"); if (wf) { who = wf.dataset.who; drawAdmin(); $(`[data-who="${who}"]`, panel).focus({ preventScroll: true }); return; }
    const lf = e.target.closest("[data-lookwho]"); if (lf) { lookWho = lf.dataset.lookwho; drawAdmin(); $(`[data-lookwho="${lookWho}"]`, panel).focus({ preventScroll: true }); return; }
    if (e.target.closest('[data-adm="newban"]')) { banSomeone(); return; }
    const c = e.target.closest("[data-clear]");
    if (c) {
      const l = c.dataset.clear;
      ask({ title: T(`Reset @${l}'s profile?`, `Сбросить оформление @${l}?`, `Скинути оформлення @${l}?`), red: true, ok: T("Reset", "Сбросить", "Скинути"), body: `<p>${T("The background, colours, status, about text and links are deleted. The person can set them again.", "Фон, цвета, статус, «О себе» и ссылки удалятся. Человек сможет настроить их снова.", "Тло, кольори, статус, «Про себе» і посилання видаляться. Людина зможе налаштувати їх знову.")}</p>` })
        .then((f) => f && act(() => post({ clearLook: l }), () => toastAdm(T("Profile reset", "Оформление сброшено", "Оформлення скинуто"))));
      return;
    }
    const b = e.target.closest("[data-ban]"); if (b) { banSomeone(b.dataset.ban); return; }
    const u = e.target.closest("[data-unban]"); if (u) { act(() => post({ unban: u.dataset.unban }), () => toastAdm(T(`@${u.dataset.unban} is unbanned`, `@${u.dataset.unban} больше не в бане`, `@${u.dataset.unban} більше не в бані`))); return; }
    const f = e.target.closest("[data-forget]");
    if (f) {
      const l = f.dataset.forget;
      ask({ title: T(`Remove @${l} from the list?`, `Убрать @${l} из списка?`, `Прибрати @${l} зі списку?`), ok: T("Remove", "Убрать", "Прибрати"), body: `<p>${T("The visit history is deleted. The person appears here again on their next visit.", "История визитов удалится. Человек снова появится здесь при следующем визите.", "Історія візитів видалиться. Людина знову з’явиться тут під час наступного візиту.")}</p>` })
        .then((x) => x && act(() => post({ forget: l })));
    }
  });
  // draft: true keeps it to the admin, false shows it to everyone
  async function save(draft) {
    grab(); if (busy || !edit) return;
    if (!String((edit.v[edit.lang] || {}).title || "").trim()) {
      if (edit.cur !== edit.lang) { edit.cur = edit.lang; drawAdmin(); }
      say(T("The original needs a title.", "У оригинала должен быть заголовок.", "Оригінал має мати заголовок.")); $(".nwe__title", panel).focus(); return;
    }
    if (draft && edit.id && !edit.draft && !(await sure(T("Hide this post from visitors?", "Скрыть запись от гостей?", "Сховати запис від гостей?"), T("It becomes a draft.", "Она станет черновиком.", "Він стане чернеткою."), T("Hide", "Скрыть", "Сховати")))) return;
    busy = true; say(T("Saving…", "Сохраняю…", "Зберігаю…"));
    const key = edit.key, was = edit.id, wasDraft = edit.draft, sent = { ...edit, draft };
    try {
      const j = await post({ post: fromEdit(sent) }); if (!j.post) throw new Error("no post");
      const old = (A.posts || []).some((x) => x.id === j.post.id);
      A.posts = old ? A.posts.map((x) => (x.id === j.post.id ? j.post : x)) : [j.post, ...(A.posts || [])];
      dropBackup(was); busy = false;
      if (!edit || edit.key !== key) { drawAdmin(); return; }
      grab(); Object.assign(edit, { id: j.post.id, at: j.post.at, edited: j.post.edited, draft: j.post.draft, snap: snapOf(sent), back: null });
      const r = $(".nwe__restore", panel); if (r) r.remove();
      const ls = $('.nwe__opts [name="lang"]', panel); if (ls) ls.closest("label").remove();
      if (dirty()) keep(); // typed while it was saving
      refresh(); say(j.post.draft ? T("Draft saved", "Черновик сохранён", "Чернетку збережено") : was && !wasDraft ? T("Saved", "Сохранено", "Збережено") : T("Published", "Опубликовано", "Опубліковано"));
    } catch { busy = false; say(T("Couldn't save. The text is kept on this device, try again.", "Не сохранилось. Текст остался на этом устройстве, попробуйте ещё раз.", "Не збереглося. Текст лишився на цьому пристрої, спробуйте ще раз.")); }
  }
  panel.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (e.target.dataset.adm === "post") return; // saved by its own buttons
    if (e.target.dataset.adm === "notice") {
      const x = noticeState();
      if (!(x.v[x.lang] || "").trim()) { x.cur = x.lang; drawAdmin(); saySt(T("Write the text first.", "Сначала напишите текст.", "Спершу напишіть текст.")); $(".ntce textarea", panel).focus(); return; }
      act(() => post({ notice: noticeOut(x) }), () => { const was = x.live; ntc = null; ntcMsg = was ? T("Saved", "Сохранено", "Збережено") : T("Published", "Опубликовано", "Опубліковано"); });
    }
  });
  panel.addEventListener("input", (e) => {
    if (e.target.closest(".ntce__form")) {
      const x = noticeState(), t = e.target;
      if (t.name === "text") { x.v[x.cur] = t.value; $(".ntce__cnt", panel).textContent = `${t.value.length}/200`; $(`[data-ntl="${x.cur}"]`, panel).classList.toggle("has-text", !!t.value.trim()); }
      else if (t.name === "again") x.again = t.checked; else x[t.name] = t.value;
      ntcMsg = ""; saySt(""); drawNotice(); return;
    }
    if (e.target.closest(".nwe__form") && edit) {
      if (e.target.name === "lang") { // a new post: its text moves to the chosen language
        const to = e.target.value, from = edit.lang; grab(); const v = { ...edit.v }, t = v[from]; if (v[to]) v[from] = v[to]; else delete v[from]; v[to] = t;
        edit = { ...edit, v, lang: to, cur: to, made: {} }; drawAdmin(); keep(); return;
      }
      grab(); refresh();
      clearTimeout(saveT); saveT = setTimeout(keep, 900);
      if (mode !== "write") { clearTimeout(paneT); paneT = setTimeout(drawPane, 200); }
      return;
    }
    const k = e.target.dataset.adm;
    if (k !== "filter" && k !== "lookfilter") return;
    if (k === "filter") filter = e.target.value.trim().toLowerCase(); else lookFilter = e.target.value.trim().toLowerCase();
    const pos = e.target.selectionStart; drawAdmin();
    const s = $(`[data-adm="${k}"]`, panel); s.focus(); s.setSelectionRange(pos, pos);
  });
  panel.addEventListener("toggle", (e) => { const k = e.target.dataset && e.target.dataset.whoRow; if (k) { if (e.target.open) opened.add(k); else opened.delete(k); } }, true);
  panel.addEventListener("change", (e) => { if (e.target.dataset.adm === "order") { order = e.target.value; drawAdmin(); $('[data-adm="order"]', panel).focus({ preventScroll: true }); return; } if (e.target.name === "cover" && edit) { grab(); drawAdmin(); keep(); return; } if (e.target.dataset.adm === "file") { const f = e.target.files[0]; e.target.value = ""; if (f) uploadInto(f); } });
  // drop or paste a picture into the post body
  panel.addEventListener("paste", (e) => {
    if (!e.target.classList.contains("nwe__body")) return;
    const f = [...(e.clipboardData.files || [])].find((x) => x.type.startsWith("image/")); if (f) { e.preventDefault(); fileFor = "body"; uploadInto(f); return; }
    // a link pasted over selected text turns it into a link
    const u = e.clipboardData.getData("text").trim(), ta = e.target, a = ta.selectionStart, b = ta.selectionEnd, sel = ta.value.slice(a, b);
    if (sel && !/[\n\]]/.test(sel) && /^https?:\/\/\S+$/.test(u) && !/^https?:/.test(sel)) { e.preventDefault(); put(a, b, `[${sel}](${u})`); }
  });
  const dropAt = (e) => (edit ? e.target.closest('.nwe__body, [data-drop="cover"]') : null);
  panel.addEventListener("dragover", (e) => { const d = dropAt(e); if (d && [...e.dataTransfer.types].includes("Files")) { e.preventDefault(); d.classList.add("is-over"); } });
  panel.addEventListener("dragleave", (e) => { const d = dropAt(e); if (d && !d.contains(e.relatedTarget)) d.classList.remove("is-over"); });
  panel.addEventListener("drop", (e) => { const d = dropAt(e); if (!d) return; d.classList.remove("is-over"); if (!e.dataTransfer.files.length) return; e.preventDefault(); const f = [...e.dataTransfer.files].find((x) => x.type.startsWith("image/")); if (f) { fileFor = d.dataset.drop ? "cover" : "body"; uploadInto(f); } });
  // both panes move together
  panel.addEventListener("scroll", (e) => {
    const ta = e.target; if (mode !== "split" || !ta.classList || !ta.classList.contains("nwe__body")) return;
    const pv = $(".nwe__preview", panel); pv.scrollTop = (ta.scrollTop / Math.max(1, ta.scrollHeight - ta.clientHeight)) * (pv.scrollHeight - pv.clientHeight);
  }, true);
  panel.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("nwe__title") && !e.isComposing) { e.preventDefault(); $(".nwe__body", panel).focus(); } });
  // Enter carries a list on; on an empty item it ends the list
  panel.addEventListener("keydown", (e) => {
    const ta = e.target; if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey || e.isComposing || !ta.classList.contains("nwe__body") || ta.selectionStart !== ta.selectionEnd) return;
    const at = ta.selectionStart, s = ta.value.lastIndexOf("\n", at - 1) + 1, m = ta.value.slice(s, at).match(/^(\s*)(?:([-*]) (\[[ x]\] )?|(\d+)\. |(> ))(.*)$/); if (!m) return;
    e.preventDefault();
    if (!m[6].trim()) { put(s, at, ""); return; }
    put(at, at, `\n${m[1]}${m[2] ? `${m[2]} ${m[3] ? "[ ] " : ""}` : m[4] ? `${Number(m[4]) + 1}. ` : m[5]}`);
  });
  // Ctrl+B / Ctrl+I / Ctrl+S in the editor
  panel.addEventListener("keydown", (e) => {
    if (!e.target.closest(".nwe__form") || !(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if ((k === "b" || k === "i" || k === "k") && e.target.classList.contains("nwe__body")) { e.preventDefault(); e.stopPropagation(); format(k === "k" ? "link" : k); }
    // a post nobody sees yet is saved as a draft, never published by a shortcut
    if (k === "s") { e.preventDefault(); save(!edit.id || edit.draft); }
  });
  function toastAdm(t) { const el = document.createElement("div"); el.className = "toast is-on"; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.classList.remove("is-on"), 2000); setTimeout(() => el.remove(), 2400); }
  // open the editor straight from a post page: profile.html#admin/news/<id>
  const deep = location.hash.match(/^#admin\/news\/(.+)$/);
  if (deep) { sub = "news"; document.addEventListener("rc:admin-loaded", () => { const p = (A.posts || []).find((x) => x.id === decodeURIComponent(deep[1])); if (p) { edit = toEdit(p); drawAdmin(); } }, { once: true }); }
  // the profile may have been drawn before this file loaded
  if (window.rcProfile.current()) requestAnimationFrame(setup);
})();
