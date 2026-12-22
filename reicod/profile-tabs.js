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
  document.addEventListener("rc:lang", () => requestAnimationFrame(() => { moveInk(); if (tab === "admin") drawAdmin(); }));

  $("#psCopy").addEventListener("click", async (e) => {
    const b = e.currentTarget, s = b.querySelector("span");
    try { await navigator.clipboard.writeText($("#psLink").textContent); } catch { return; }
    clearTimeout(b._t); b.classList.add("is-copied"); s.textContent = T("Copied", "Скопировано", "Скопійовано");
    b._t = setTimeout(() => { b.classList.remove("is-copied"); s.textContent = T("Copy", "Копировать", "Копіювати"); }, 1600);
  });

  /* ---------- admin: sub-tabs ---------- */
  const panel = $("#adminPanel");
  let A = null, R = null, loading = false, filter = "", lookFilter = "", sub = "home", busy = false, relAll = false, edit = null, preview = false;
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
    panel.hidden = false;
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

  function viewUsers(users) {
    const banned = new Set((A.bans || []).map((b) => b.login.toLowerCase()));
    const list = users.filter((u) => !filter || u.login.toLowerCase().includes(filter) || (u.name || "").toLowerCase().includes(filter));
    return `<article class="adm__card">
      <div class="adm__row"><h3>${T("People", "Люди", "Люди")} <em>${num(users.length)}</em></h3>
        <div class="adm__tools"><input class="adm__search" type="search" placeholder="${T("Find a login", "Найти логин", "Знайти логін")}" value="${escH(filter)}" data-adm="filter">
        <button class="btn btn--ghost btn--sm" type="button" data-adm="csv">CSV</button></div></div>
      <div class="adm__table" role="table">
        <div class="adm__tr adm__tr--h adm__tr--u" role="row"><span>${T("User", "Пользователь", "Користувач")}</span><span>${T("First sign-in", "Первый вход", "Перший вхід")}</span><span>${T("Last seen", "Был", "Був")}</span><span>${T("Sign-ins", "Входов", "Входів")}</span><span></span></div>
        ${list.slice(0, 200).map((u, i) => { const me = u.login.toLowerCase() === String(A.me || "").toLowerCase(), b = banned.has(u.login.toLowerCase());
          return `<div class="adm__tr adm__tr--u${b ? " is-banned" : ""}" role="row" style="--d:${Math.min(i, 20) * 25}ms">
          <span>${userCell(u.login, u.avatar)}${me ? `<i class="adm__tag">${T("you", "вы", "ви")}</i>` : ""}${b ? `<i class="adm__tag adm__tag--ban">${T("banned", "бан", "бан")}</i>` : ""}</span>
          <span>${day(u.first)}</span><span>${ago(u.last)}</span><span><b>${num(u.n)}</b><small> · ${num(u.visits || 0)} ${T("visits", "визитов", "візитів")}</small></span>
          <span class="adm__acts">${me ? "" : b ? `<button type="button" class="adm__act" data-unban="${escH(u.login)}">${T("Unban", "Разбанить", "Розбанити")}</button>` : `<button type="button" class="adm__act adm__act--red" data-ban="${escH(u.login)}">${T("Ban", "Бан", "Бан")}</button>`}
            ${me ? "" : `<button type="button" class="adm__act" data-forget="${escH(u.login)}" title="${T("Remove from this list", "Убрать из списка", "Прибрати зі списку")}">✕</button>`}</span></div>`; }).join("") || empty(T("Nobody yet.", "Пока никого.", "Поки нікого."))}
      </div></article>`;
  }

  const acc = (k) => (window.rcLook && window.rcLook.accents[k]) || "#7cb7ff";
  function viewLooks() {
    const looks = (A.looks || []).filter((l) => !lookFilter || [l.login, l.status, l.about, l.banner, l.accent].join(" ").toLowerCase().includes(lookFilter));
    return `<article class="adm__card">
      <div class="adm__row"><h3>${T("Customised profiles", "Оформленные профили", "Оформлені профілі")} <em>${num((A.looks || []).length)}</em></h3>
        <input class="adm__search" type="search" placeholder="${T("Login, status, about…", "Логин, статус, о себе…", "Логін, статус, про себе…")}" value="${escH(lookFilter)}" data-adm="lookfilter"></div>
      <p class="adm__muted">${T("Clear a look if a status or about text breaks the rules. The person can set it again; ban them to stop that.", "Сбросьте оформление, если статус или «о себе» нарушает правила. Человек сможет настроить его снова, чтобы запретить, дайте бан.", "Скиньте оформлення, якщо статус або «про себе» порушує правила. Людина зможе налаштувати його знову, щоб заборонити, дайте бан.")}</p>
      <div class="adm__looks">${looks.map((l) => `<div class="adm__look" style="--c:${acc(l.accent)};--acc:${acc(l.accent)}">
        <span class="adm__cover bn__pv" data-banner="${escH(l.banner || "aurora")}"></span>
        <div class="adm__lookhead">${userCell(l.login, "")}${l.at ? `<small>${ago(l.at)}</small>` : ""}</div>
        <p class="adm__st">${escH(l.emoji || "")} ${escH(l.status || T("no status", "без статуса", "без статусу"))}</p>
        ${l.about ? `<p class="adm__about">${escH(l.about)}</p>` : ""}
        ${(l.links || []).length ? `<p class="adm__muted">${l.links.map((x) => escH(x)).join(" · ")}</p>` : ""}
        <div class="adm__lookbtns"><button class="btn btn--ghost btn--sm" type="button" data-clear="${escH(l.login)}">${T("Clear look", "Сбросить оформление", "Скинути оформлення")}</button>
        ${l.login.toLowerCase() === String(A.me || "").toLowerCase() ? "" : `<button class="btn btn--ghost btn--sm adm__red" type="button" data-ban="${escH(l.login)}">${T("Ban", "Бан", "Бан")}</button>`}</div>
      </div>`).join("") || empty(lookFilter ? T("Nothing found.", "Ничего не найдено.", "Нічого не знайдено.") : T("Nobody has customised a profile yet.", "Профиль пока никто не оформлял.", "Профіль поки ніхто не оформлював."))}</div></article>`;
  }

  function viewBans() {
    return `<article class="adm__card">
      <h3>${T("Bans", "Баны", "Бани")} <em>${num((A.bans || []).length)}</em></h3>
      <p class="adm__muted">${T("A banned person can still sign in, but their profile shows no look and they can't save settings.", "Забаненный может войти, но его профиль показывается без оформления, а сохранить настройки он не может.", "Забанений може увійти, але його профіль показується без оформлення, а зберегти налаштування він не може.")}</p>
      <form class="adm__banform" data-adm="banform"><input class="adm__search" name="login" placeholder="${T("login", "логин", "логін")}" required pattern="[A-Za-z0-9-]{1,39}"><input class="adm__search adm__search--wide" name="reason" placeholder="${T("reason (only you see it)", "причина (видите только вы)", "причина (бачите лише ви)")}" maxlength="120"><button class="btn btn--ghost btn--sm adm__red" type="submit">${T("Ban", "Забанить", "Забанити")}</button></form>
      <div class="adm__table">${(A.bans || []).map((b) => `<div class="adm__tr adm__tr--b"><span>${userCell(b.login, "")}</span><span class="adm__muted">${escH(b.reason || "—")}</span><span>${b.at ? day(b.at) : ""}</span><span class="adm__acts"><button type="button" class="adm__act" data-unban="${escH(b.login)}">${T("Unban", "Разбанить", "Розбанити")}</button></span></div>`).join("") || empty(T("No bans.", "Банов нет.", "Банів немає."))}</div>
    </article>`;
  }

  function viewNotice() {
    const n = A.notice || {};
    return `<article class="adm__card">
      <h3>${T("Site notice", "Объявление на сайте", "Оголошення на сайті")}</h3>
      <p class="adm__muted">${T("A strip under the menu on every page. Visitors can close it; a new notice shows again.", "Полоска под меню на всех страницах. Посетитель может закрыть её, новое объявление покажется снова.", "Смужка під меню на всіх сторінках. Відвідувач може закрити її, нове оголошення з’явиться знову.")}</p>
      <form class="adm__notice" data-adm="notice">
        <textarea name="text" maxlength="200" rows="2" placeholder="${T("ReiCod 0.5 is out: try the new…", "Вышла ReiCod 0.5: попробуйте…", "Вийшла ReiCod 0.5: спробуйте…")}">${escH(n.text || "")}</textarea>
        <div class="adm__nrow">
          <select name="kind">${[["info", T("Info", "Инфо", "Інфо")], ["new", T("New", "Новое", "Нове")], ["warn", T("Warning", "Внимание", "Увага")]].map(([k, l]) => `<option value="${k}"${n.kind === k ? " selected" : ""}>${l}</option>`).join("")}</select>
          <input name="link" type="url" placeholder="https://… ${T("(optional)", "(необязательно)", "(необов’язково)")}" value="${escH(n.link || "")}">
          <select name="days">${[[0, T("Until removed", "Пока не уберу", "Доки не приберу")], [1, T("1 day", "1 день", "1 день")], [3, T("3 days", "3 дня", "3 дні")], [7, T("A week", "Неделя", "Тиждень")], [30, T("A month", "Месяц", "Місяць")]].map(([d, l]) => `<option value="${d}">${l}</option>`).join("")}</select>
        </div>
        <div class="adm__nrow adm__nrow--end">
          ${A.notice ? `<span class="adm__muted">${T("Live since", "Висит с", "Висить з")} ${day(n.at)}${n.until ? ` · ${T("until", "до", "до")} ${day(n.until)}` : ""}</span><button class="btn btn--ghost btn--sm adm__red" type="button" data-adm="noticeoff">${T("Remove", "Убрать", "Прибрати")}</button>` : ""}
          <button class="btn btn--primary btn--sm" type="submit">${A.notice ? T("Update", "Обновить", "Оновити") : T("Publish", "Опубликовать", "Опублікувати")}</button>
        </div>
      </form></article>`;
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
  function viewNews() {
    const posts = A.posts || [];
    if (edit) {
      const p = edit, cv = p.v[p.cur] || { title: "", body: "" };
      const LN = { en: "EN", ru: "RU", uk: "UK" };
      return `<article class="adm__card nwe">
        <div class="adm__row"><h3>${p.id ? T("Edit post", "Редактирование", "Редагування") : T("New post", "Новая запись", "Новий запис")}</h3>
          <button class="btn btn--ghost btn--sm" type="button" data-adm="newsback">← ${T("All posts", "Все записи", "Усі записи")}</button></div>
        <form class="nwe__form" data-adm="post">
          <div class="nwe__langs">
            <div class="nwe__ltabs" role="tablist" aria-label="${T("Language", "Язык", "Мова")}">${NL.map((l) => `<button type="button" role="tab" data-nlang="${l}" aria-selected="${p.cur === l}" class="${hasText(p.v[l]) ? "has-text" : ""}">${LN[l]}${l === p.lang ? ` <small>${T("original", "оригинал", "оригінал")}</small>` : ""}</button>`).join("")}</div>
            <button type="button" class="btn btn--ghost btn--sm nwe__tr" data-adm="translate">🌐 ${T(`Translate from ${LN[p.lang]}`, `Перевести с ${LN[p.lang]}`, `Перекласти з ${LN[p.lang]}`)}</button>
          </div>
          ${p.cur !== p.lang ? `<p class="nwe__lnote">${hasText(p.v[p.cur]) ? T("Check the translation before publishing: it was made by a machine or by you.", "Проверьте перевод перед публикацией.", "Перевірте переклад перед публікацією.") : T(`No ${LN[p.cur]} version yet. Press “Translate” or write it yourself; without it visitors see the original.`, `Версии на ${LN[p.cur]} пока нет. Нажмите «Перевести» или напишите сами; без неё гости увидят оригинал.`, `Версії ${LN[p.cur]} поки немає. Натисніть «Перекласти» або напишіть самі; без неї гості побачать оригінал.`)}</p>` : ""}
          <input class="nwe__title" name="title" maxlength="140"${p.cur === p.lang ? " required" : ""} placeholder="${T("Title", "Заголовок", "Заголовок")}" value="${escH(cv.title || "")}">
          <div class="nwe__row">
            <label>${T("Kind", "Тип", "Тип")}<select name="tag">${NTAGS.map(([k, n]) => `<option value="${k}"${p.tag === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>
            <label class="nwe__chk"><input type="checkbox" name="pinned"${p.pinned ? " checked" : ""}> 📌 ${T("Pinned", "Закрепить", "Закріпити")}</label>
            <label class="nwe__chk"><input type="checkbox" name="draft"${p.draft ? " checked" : ""}> ${T("Draft (only you see it)", "Черновик (видите только вы)", "Чернетка (бачите лише ви)")}</label>
          </div>
          <div class="nwe__cover">
            <span class="nwe__lbl">${T("Cover picture", "Обложка", "Обкладинка")}</span>
            <div class="nwe__coverrow"><input name="cover" type="url" placeholder="https://…" value="${escH(p.cover || "")}">
              <button class="btn btn--ghost btn--sm" type="button" data-adm="upcover">${T("Upload", "Загрузить", "Завантажити")}</button>
              ${p.cover ? `<button class="btn btn--ghost btn--sm" type="button" data-adm="nocover">✕</button>` : ""}</div>
            ${p.cover ? `<img class="nwe__coverpv" src="${escH(p.cover)}" alt="">` : ""}
          </div>
          <div class="nwe__tools" role="toolbar">
            ${[["b", "B", T("Bold", "Жирный", "Жирний")], ["i", "<i>I</i>", T("Italic", "Курсив", "Курсив")], ["h", "H", T("Heading", "Заголовок", "Заголовок")], ["q", "❝", T("Quote", "Цитата", "Цитата")], ["ul", "•", T("List", "Список", "Список")], ["code", "&lt;/&gt;", T("Code", "Код", "Код")], ["link", "🔗", T("Link", "Ссылка", "Посилання")], ["img", "🖼️", T("Picture by link", "Картинка по ссылке", "Картинка за посиланням")], ["up", "⬆️", T("Upload a picture", "Загрузить картинку", "Завантажити картинку")], ["note", "💡", T("Callout", "Выноска", "Виноска")], ["hr", "—", T("Divider", "Разделитель", "Роздільник")]]
              .map(([k, l, t]) => `<button type="button" data-md="${k}" title="${t}" aria-label="${t}">${l}</button>`).join("")}
            <span class="nwe__sp"></span>
            <button type="button" class="nwe__pv${preview ? " is-on" : ""}" data-adm="preview">${preview ? T("Write", "Писать", "Писати") : T("Preview", "Предпросмотр", "Попередній перегляд")}</button>
          </div>
          <textarea class="nwe__body" name="body" rows="16" maxlength="30000" placeholder="${T("Write in Markdown. Drop or paste a picture to upload it.", "Пишите в Markdown. Перетащите или вставьте картинку, чтобы загрузить её.", "Пишіть у Markdown. Перетягніть або вставте картинку, щоб завантажити її.")}"${preview ? " hidden" : ""}>${escH(cv.body || "")}</textarea>
          <div class="nwe__preview prose"${preview ? "" : " hidden"}></div>
          <div class="nwe__foot"><span class="adm__muted nwe__msg" role="status"></span>
            ${p.id ? `<a class="btn btn--ghost btn--sm" href="news.html?p=${encodeURIComponent(p.id)}" target="_blank" rel="noopener">${T("Open", "Открыть", "Відкрити")} ↗</a>` : ""}
            <button class="btn btn--primary btn--sm" type="submit">${p.id ? T("Save", "Сохранить", "Зберегти") : T("Publish", "Опубликовать", "Опублікувати")}</button></div>
        </form>
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden data-adm="file">
      </article>`;
    }
    return `<article class="adm__card">
      <div class="adm__row"><h3>${T("News", "Новости", "Новини")} <em>${num(posts.length)}</em></h3>
        <div class="adm__tools"><a class="btn btn--ghost btn--sm" href="news.html" target="_blank" rel="noopener">${T("Open page", "Страница", "Сторінка")} ↗</a>
        <button class="btn btn--primary btn--sm" type="button" data-adm="newpost">+ ${T("New post", "Новая запись", "Новий запис")}</button></div></div>
      <div class="nwl">${posts.map((p) => `<div class="nwl__i${p.draft ? " is-draft" : ""}">
        ${p.cover ? `<img src="${escH(p.cover)}" alt="" loading="lazy">` : `<span class="nwl__ph">📰</span>`}
        <div class="nwl__t"><b>${p.pinned ? "📌 " : ""}${escH(p.title)}</b><small>${escH((NTAGS.find((x) => x[0] === p.tag) || NTAGS[0])[1])} · ${day(p.at)}${p.edited ? ` · ${T("edited", "изменено", "змінено")}` : ""}${p.draft ? ` · <i class="adm__tag">${T("draft", "черновик", "чернетка")}</i>` : ""} · ${[p.lang || "en", ...Object.keys(p.tr || {})].map((l) => l.toUpperCase()).join(" ")}</small></div>
        <span class="adm__acts">
          <button type="button" class="adm__act" data-pin="${escH(p.id)}" data-on="${p.pinned ? 1 : 0}" title="${p.pinned ? T("Unpin", "Открепить", "Відкріпити") : T("Pin", "Закрепить", "Закріпити")}">${p.pinned ? T("Unpin", "Открепить", "Відкріпити") : T("Pin", "Закрепить", "Закріпити")}</button>
          <button type="button" class="adm__act" data-edit="${escH(p.id)}">${T("Edit", "Изменить", "Змінити")}</button>
          <button type="button" class="adm__act adm__act--red" data-del="${escH(p.id)}" aria-label="${T("Delete", "Удалить", "Видалити")}">✕</button></span>
      </div>`).join("") || empty(T("No posts yet. Write the first one.", "Записей пока нет. Напишите первую.", "Записів поки немає. Напишіть перший."))}</div>
    </article>`;
  }

  function drawAdmin() {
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
    if (sub === "news" && edit && preview) drawPreview();
  }
  // a post in up to three languages: the original plus reviewed translations
  const NL = ["en", "ru", "uk"];
  const toEdit = (p) => {
    const lang = p.lang || "en", v = { [lang]: { title: p.title || "", body: p.body || "" } };
    NL.forEach((l) => { if (l !== lang && p.tr && p.tr[l]) v[l] = { title: p.tr[l].title || "", body: p.tr[l].body || "" }; });
    return { ...p, lang, cur: lang, v };
  };
  const fromEdit = (e) => {
    const o = e.v[e.lang] || { title: "", body: "" }, tr = {};
    NL.forEach((l) => { const x = e.v[l]; if (l !== e.lang && x && (x.title.trim() || x.body.trim())) tr[l] = x; });
    const { v, cur, ...rest } = e;
    return { ...rest, title: o.title, body: o.body, tr };
  };
  const hasText = (x) => !!x && !!(String(x.title || "").trim() || String(x.body || "").trim());
  // keep what's typed in the editor when the panel redraws
  function grab() {
    const f = $('[data-adm="post"]', panel); if (!f || !edit) return;
    const fd = new FormData(f);
    const cur = edit.v[edit.cur] || { title: "", body: "" };
    edit = { ...edit, tag: fd.get("tag"), cover: fd.get("cover"), pinned: !!fd.get("pinned"), draft: !!fd.get("draft"),
      v: { ...edit.v, [edit.cur]: { title: String(fd.get("title") || ""), body: preview ? cur.body : String(fd.get("body") || "") } } };
  }
  function drawPreview() {
    const el = $(".nwe__preview", panel); if (!el) return;
    el.innerHTML = "";
    const b = (edit.v[edit.cur] || {}).body || "";
    if (window.ReiNotes) el.append(window.ReiNotes.full(b)); else el.textContent = b;
  }
  async function upload(file) {
    if (!file || !/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error(T("PNG, JPG, WebP or GIF only", "Только PNG, JPG, WebP или GIF", "Лише PNG, JPG, WebP або GIF"));
    if (file.size > 3 * 1024 * 1024) throw new Error(T("Up to 3 MB", "До 3 МБ", "До 3 МБ"));
    const r = await fetch(`${auth.api}/upload`, { method: "POST", headers: { "Content-Type": file.type, Authorization: `Bearer ${auth.token()}` }, body: file });
    if (!r.ok) throw new Error(T("Upload failed", "Не загрузилось", "Не завантажилося"));
    return (await r.json()).url;
  }
  const say = (t) => { const m = $(".nwe__msg", panel); if (m) m.textContent = t; };
  function insert(before, after = "", ph = "") {
    const ta = $(".nwe__body", panel); if (!ta) return;
    const a = ta.selectionStart, b = ta.selectionEnd, sel = ta.value.slice(a, b) || ph;
    ta.setRangeText(before + sel + after, a, b, "end");
    ta.focus(); ta.setSelectionRange(a + before.length, a + before.length + sel.length);
  }
  let fileFor = "body";
  async function uploadInto(file) {
    say(T("Uploading…", "Загружаю…", "Завантажую…"));
    try {
      const url = await upload(file);
      if (fileFor === "cover") { grab(); edit.cover = url; drawAdmin(); say(T("Cover uploaded", "Обложка загружена", "Обкладинку завантажено")); }
      else { insert(`![${(file.name || "picture").replace(/\.[a-z]+$/i, "").replace(/[[\]]/g, "")}](${url})`, "", ""); say(T("Picture added", "Картинка добавлена", "Картинку додано")); }
    } catch (err) { say(err.message); }
  }

  async function act(fn, ok) { if (busy) return; busy = true; try { await fn(); ok && ok(); await admin(true); } catch { alert(T("That didn't work. Try again.", "Не получилось. Попробуйте ещё раз.", "Не вийшло. Спробуйте ще раз.")); } finally { busy = false; } }
  panel.addEventListener("click", (e) => {
    const s = e.target.closest("[data-sub]"); if (s) { sub = s.dataset.sub; drawAdmin(); return; }
    if (e.target.closest('[data-adm="reload"]')) { admin(true); return; }
    if (e.target.closest('[data-adm="relall"]')) { relAll = !relAll; drawAdmin(); return; }
    if (e.target.closest('[data-adm="newpost"]')) { const l = window.rcLang ? window.rcLang.get() : "en"; edit = toEdit({ tag: "news", body: "", lang: NL.includes(l) ? l : "en" }); preview = false; drawAdmin(); $(".nwe__title", panel).focus(); return; }
    if (e.target.closest('[data-adm="newsback"]')) { if (!confirm(T("Leave the editor? Unsaved changes will be lost.", "Выйти из редактора? Несохранённое пропадёт.", "Вийти з редактора? Незбережене зникне."))) return; edit = null; drawAdmin(); return; }
    const lt = e.target.closest("[data-nlang]");
    if (lt && edit) { grab(); edit.cur = lt.dataset.nlang; drawAdmin(); return; }
    if (e.target.closest('[data-adm="translate"]') && edit) {
      grab();
      const from = edit.lang, src = edit.v[from] || {};
      if (!hasText(src)) { say(T("Write the original first.", "Сначала напишите оригинал.", "Спершу напишіть оригінал.")); return; }
      const targets = edit.cur !== from ? [edit.cur] : NL.filter((l) => l !== from);
      const filled = targets.filter((l) => hasText(edit.v[l]));
      if (filled.length && !confirm(T(`Replace the ${filled.join(", ").toUpperCase()} text with a new translation?`, `Заменить текст ${filled.join(", ").toUpperCase()} новым переводом?`, `Замінити текст ${filled.join(", ").toUpperCase()} новим перекладом?`))) return;
      const btn = e.target.closest("button"); btn.disabled = true;
      (async () => {
        for (const to of targets) {
          say(T(`Translating to ${to.toUpperCase()}…`, `Перевожу на ${to.toUpperCase()}…`, `Перекладаю ${to.toUpperCase()}…`));
          const r = await post({ translate: { from, to, title: src.title, body: src.body } }).catch(() => null);
          if (!r || !("body" in r)) { btn.disabled = false; say(T("Translation didn't work. Try again later.", "Перевод не удался. Попробуйте позже.", "Переклад не вдався. Спробуйте пізніше.")); return; }
          edit.v = { ...edit.v, [to]: { title: r.title, body: r.body } };
        }
        edit.cur = targets[0]; drawAdmin();
        say(T("Done. Read it through and fix anything odd, then publish.", "Готово. Прочитайте и поправьте неудачные места, затем опубликуйте.", "Готово. Перечитайте й виправте невдалі місця, потім опублікуйте."));
      })();
      return;
    }
    if (e.target.closest('[data-adm="preview"]')) { grab(); preview = !preview; drawAdmin(); return; }
    if (e.target.closest('[data-adm="nocover"]')) { grab(); edit.cover = ""; drawAdmin(); return; }
    if (e.target.closest('[data-adm="upcover"]')) { fileFor = "cover"; $('[data-adm="file"]', panel).click(); return; }
    const mdb = e.target.closest("[data-md]");
    if (mdb) {
      if (preview) { grab(); preview = false; drawAdmin(); }
      const k = mdb.dataset.md;
      if (k === "up") { fileFor = "body"; $('[data-adm="file"]', panel).click(); return; }
      if (k === "img") { const u = prompt(T("Picture link (https://…)", "Ссылка на картинку (https://…)", "Посилання на картинку (https://…)"), "https://"); if (u && /^https:\/\/\S+$/.test(u)) insert("![", `](${u})`, T("picture", "картинка", "картинка")); return; }
      if (k === "link") { const u = prompt(T("Link (https://…)", "Ссылка (https://…)", "Посилання (https://…)"), "https://"); if (u && /^https?:\/\/\S+$/.test(u)) insert("[", `](${u})`, T("text", "текст", "текст")); return; }
      ({ b: () => insert("**", "**", T("bold", "жирный", "жирний")), i: () => insert("*", "*", T("italic", "курсив", "курсив")), h: () => insert("\n## ", "\n", T("Heading", "Заголовок", "Заголовок")),
        q: () => insert("\n> ", "\n", T("quote", "цитата", "цитата")), ul: () => insert("\n- ", "\n- ", T("item", "пункт", "пункт")), code: () => insert("\n```\n", "\n```\n", "code"),
        note: () => insert("\n> [!NOTE]\n> ", "\n", T("Something worth noticing", "Что-то важное", "Щось важливе")), hr: () => insert("\n\n---\n\n") })[k]();
      return;
    }
    const pin = e.target.closest("[data-pin]"); if (pin) { act(() => post({ pinPost: pin.dataset.pin, pinned: pin.dataset.on !== "1" })); return; }
    const ed = e.target.closest("[data-edit]"); if (ed) { edit = toEdit((A.posts || []).find((p) => p.id === ed.dataset.edit) || {}); preview = false; drawAdmin(); return; }
    const del = e.target.closest("[data-del]");
    if (del) { const p = (A.posts || []).find((x) => x.id === del.dataset.del); if (p && confirm(T(`Delete "${p.title}"? This can't be undone.`, `Удалить «${p.title}»? Это нельзя отменить.`, `Видалити «${p.title}»? Це не можна скасувати.`))) act(() => post({ deletePost: p.id })); return; }
    if (e.target.closest('[data-adm="csv"]')) {
      const rows = [["login", "name", "first", "last", "signins", "visits"], ...(A.users || []).map((u) => [u.login, u.name || "", new Date(u.first).toISOString(), new Date(u.last).toISOString(), u.n, u.visits || 0])];
      const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "reicod-users.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    if (e.target.closest('[data-adm="noticeoff"]')) { act(() => post({ notice: null })); return; }
    const c = e.target.closest("[data-clear]");
    if (c && confirm(T(`Clear @${c.dataset.clear}'s profile look?`, `Сбросить оформление профиля @${c.dataset.clear}?`, `Скинути оформлення профілю @${c.dataset.clear}?`))) { act(() => post({ clearLook: c.dataset.clear })); return; }
    const b = e.target.closest("[data-ban]");
    if (b) { const reason = prompt(T(`Ban @${b.dataset.ban}? Reason (optional):`, `Забанить @${b.dataset.ban}? Причина (необязательно):`, `Забанити @${b.dataset.ban}? Причина (необов’язково):`), ""); if (reason !== null) act(() => post({ ban: b.dataset.ban, reason })); return; }
    const u = e.target.closest("[data-unban]"); if (u) { act(() => post({ unban: u.dataset.unban })); return; }
    const f = e.target.closest("[data-forget]");
    if (f && confirm(T(`Remove @${f.dataset.forget} from the list? It comes back on their next visit.`, `Убрать @${f.dataset.forget} из списка? Он вернётся при следующем визите.`, `Прибрати @${f.dataset.forget} зі списку? Він повернеться під час наступного візиту.`))) act(() => post({ forget: f.dataset.forget }));
  });
  panel.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (e.target.dataset.adm === "banform") act(() => post({ ban: String(fd.get("login")).trim(), reason: String(fd.get("reason") || "") }));
    if (e.target.dataset.adm === "post") {
      grab();
      if (busy) return; busy = true; say(T("Saving…", "Сохраняю…", "Зберігаю…"));
      if (!String((edit.v[edit.lang] || {}).title || "").trim()) { edit.cur = edit.lang; drawAdmin(); say(T("The original needs a title.", "У оригинала должен быть заголовок.", "Оригінал має мати заголовок.")); return; }
      post({ post: fromEdit(edit) }).then(async (j) => { busy = false; edit = null; await admin(true); toastAdm(j.post && j.post.draft ? T("Draft saved", "Черновик сохранён", "Чернетку збережено") : T("Published", "Опубликовано", "Опубліковано")); })
        .catch(() => { busy = false; say(T("Couldn't save. Try again.", "Не сохранилось. Попробуйте ещё раз.", "Не збереглося. Спробуйте ще раз.")); });
      return;
    }
    if (e.target.dataset.adm === "notice") act(() => post({ notice: { text: fd.get("text"), kind: fd.get("kind"), link: fd.get("link"), days: Number(fd.get("days")) } }));
  });
  panel.addEventListener("input", (e) => {
    const k = e.target.dataset.adm;
    if (k !== "filter" && k !== "lookfilter") return;
    if (k === "filter") filter = e.target.value.trim().toLowerCase(); else lookFilter = e.target.value.trim().toLowerCase();
    const pos = e.target.selectionStart; drawAdmin();
    const s = $(`[data-adm="${k}"]`, panel); s.focus(); s.setSelectionRange(pos, pos);
  });
  panel.addEventListener("change", (e) => { if (e.target.dataset.adm === "file") { const f = e.target.files[0]; e.target.value = ""; if (f) uploadInto(f); } });
  // drop or paste a picture into the post body
  panel.addEventListener("paste", (e) => { if (!e.target.classList.contains("nwe__body")) return; const f = [...(e.clipboardData.files || [])].find((x) => x.type.startsWith("image/")); if (f) { e.preventDefault(); fileFor = "body"; uploadInto(f); } });
  panel.addEventListener("dragover", (e) => { if (e.target.classList.contains("nwe__body")) e.preventDefault(); });
  panel.addEventListener("drop", (e) => { if (!e.target.classList.contains("nwe__body")) return; const f = [...e.dataTransfer.files].find((x) => x.type.startsWith("image/")); if (f) { e.preventDefault(); fileFor = "body"; uploadInto(f); } });
  // Ctrl+B / Ctrl+I / Ctrl+S in the editor
  panel.addEventListener("keydown", (e) => {
    if (!e.target.closest(".nwe__form") || !(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === "b" || k === "i") { e.preventDefault(); $(`[data-md="${k}"]`, panel).click(); }
    if (k === "s") { e.preventDefault(); $(".nwe__form", panel).requestSubmit(); }
  });
  function toastAdm(t) { const el = document.createElement("div"); el.className = "toast is-on"; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.classList.remove("is-on"), 2000); setTimeout(() => el.remove(), 2400); }
  // open the editor straight from a post page: profile.html#admin/news/<id>
  const deep = location.hash.match(/^#admin\/news\/(.+)$/);
  if (deep) { sub = "news"; document.addEventListener("rc:admin-loaded", () => { const p = (A.posts || []).find((x) => x.id === decodeURIComponent(deep[1])); if (p) { edit = toEdit(p); drawAdmin(); } }, { once: true }); }
  // the profile may have been drawn before this file loaded
  if (window.rcProfile.current()) requestAnimationFrame(setup);
})();
