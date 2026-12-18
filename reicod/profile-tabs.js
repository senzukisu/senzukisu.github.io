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
    go((location.hash || "").slice(1) || tab, false);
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
  let A = null, R = null, loading = false, filter = "", sub = "home", busy = false;
  const ago = (t) => {
    const m = Math.round((Date.now() - t) / 60e3);
    if (m < 1) return T("just now", "только что", "щойно");
    if (m < 60) return T(`${m} min ago`, `${m} мин назад`, `${m} хв тому`);
    const h = Math.round(m / 60); if (h < 24) return T(`${h} h ago`, `${h} ч назад`, `${h} год тому`);
    const d = Math.round(h / 24); return T(`${d} d ago`, `${d} дн назад`, `${d} дн тому`);
  };
  const day = (t) => new Date(t).toLocaleDateString(window.rcLang.locale(), { day: "numeric", month: "short", year: "numeric" });
  const num = (n) => Number(n || 0).toLocaleString(window.rcLang.locale());
  const post = (body) => fetch(`${auth.api}/admin`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.token()}` }, body: JSON.stringify(body) })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  const SUBS = [
    ["home", ["Overview", "Обзор", "Огляд"], "📊"],
    ["users", ["People", "Люди", "Люди"], "👥"],
    ["looks", ["Profiles", "Профили", "Профілі"], "🎨"],
    ["bans", ["Bans", "Баны", "Бани"], "⛔"],
    ["notice", ["Notice", "Объявление", "Оголошення"], "📣"],
    ["releases", ["Releases", "Релизы", "Релізи"], "📦"],
  ];

  async function admin(force) {
    if (!isAdmin()) { panel.hidden = true; return; }
    panel.hidden = false;
    if ((A && !force) || loading) { drawAdmin(); return; }
    loading = true; drawAdmin();
    const t0 = performance.now();
    const [a, rel, repo, rate] = await Promise.all([
      fetch(`${auth.api}/admin`, { headers: { Authorization: `Bearer ${auth.token()}` } }).then(async (r) => (r.ok ? r.json() : { error: r.status })).catch(() => ({ error: "net" })),
      fetch("https://api.github.com/repos/senzukisu/reicod/releases?per_page=30").then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch("https://api.github.com/repos/senzukisu/reicod").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("https://api.github.com/rate_limit").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (a && a.error === 401) { auth.signOut(); return; }
    A = a; R = { rel, repo, rate, ms: Math.round(performance.now() - t0) };
    loading = false; drawAdmin();
  }

  const kpi = (ico, c, v, l) => `<div class="adm__kpi" style="--c:${c}"><span>${ico}</span><b>${v}</b><small>${l}</small></div>`;
  const userCell = (login, avatar) => `<a href="profile.html?u=${encodeURIComponent(login)}" class="adm__user"><img src="${escH(avatar ? `${avatar}${avatar.includes("?") ? "&" : "?"}s=48` : `https://github.com/${encodeURIComponent(login)}.png?size=48`)}" alt="" width="24" height="24" loading="lazy">@${escH(login)}</a>`;
  const empty = (t) => `<p class="adm__muted adm__empty">${t}</p>`;

  function viewHome(users, dl, total) {
    const week = users.filter((u) => Date.now() - u.last < 7 * 864e5).length, today = users.filter((u) => Date.now() - u.last < 864e5).length;
    const repo = R.repo || {}, core = R.rate && R.rate.resources ? R.rate.resources.core : null;
    // sign-ins over the last 14 days, by last visit
    const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 13 + i); return d.getTime(); });
    const per = days.map((d) => users.filter((u) => u.last >= d && u.last < d + 864e5).length), top = Math.max(1, ...per);
    return `
      <div class="adm__kpis">
        ${kpi("👥", "var(--blue)", num(A.total), T("people signed in", "человек входили", "людей входили"))}
        ${kpi("⚡", "var(--green)", num(week), T("active this week", "активны за неделю", "активні за тиждень"))}
        ${kpi("☀️", "#f0c05e", num(today), T("seen today", "заходили сегодня", "заходили сьогодні"))}
        ${kpi("🎨", "var(--purple)", num((A.looks || []).length), T("customised profiles", "оформили профиль", "оформили профіль"))}
        ${kpi("⬇️", "#f39a5b", num(total), T("downloads", "скачиваний", "завантажень"))}
        ${kpi("⭐", "#f2716b", num(repo.stargazers_count), T("stars on reicod", "звёзд у reicod", "зірок у reicod"))}
      </div>
      <div class="adm__grid">
        <article class="adm__card">
          <h3>${T("Last visits, 14 days", "Последние визиты, 14 дней", "Останні візити, 14 днів")}</h3>
          <div class="adm__spark">${per.map((n, i) => `<i style="--h:${(n / top) * 100}%;--d:${i * 30}ms" title="${new Date(days[i]).toLocaleDateString(window.rcLang.locale(), { day: "numeric", month: "short" })}: ${n}"><b>${n || ""}</b></i>`).join("")}</div>
        </article>
        <article class="adm__card">
          <h3>${T("Health", "Состояние", "Стан")}</h3>
          <ul class="adm__health">
            <li class="is-ok"><b>${T("Auth server", "Сервер входа", "Сервер входу")}</b><span>${R.ms} ms</span></li>
            <li class="${core && core.remaining < 15 ? "is-warn" : "is-ok"}"><b>GitHub API</b><span>${core ? `${core.remaining}/${core.limit}` : "—"}</span></li>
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

  function viewLooks() {
    return `<article class="adm__card">
      <h3>${T("Customised profiles", "Оформленные профили", "Оформлені профілі")} <em>${num((A.looks || []).length)}</em></h3>
      <p class="adm__muted">${T("Clear a look if a status or about text breaks the rules. The person can set it again; ban them to stop that.", "Сбросьте оформление, если статус или «о себе» нарушает правила. Человек сможет настроить его снова, чтобы запретить, дайте бан.", "Скиньте оформлення, якщо статус або «про себе» порушує правила. Людина зможе налаштувати його знову, щоб заборонити, дайте бан.")}</p>
      <div class="adm__looks">${(A.looks || []).map((l) => `<div class="adm__look" style="--c:${{ blue: "#7cb7ff", purple: "#b18cff", green: "#5fd38d", teal: "#4fd1c5", gold: "#f0c05e", orange: "#f39a5b", pink: "#f27ab8", red: "#f2716b" }[l.accent] || "#7cb7ff"}">
        <div class="adm__lookhead">${userCell(l.login, "")}<span class="adm__chip">${escH(l.banner || "aurora")}</span>${l.at ? `<small>${ago(l.at)}</small>` : ""}</div>
        <p class="adm__st">${escH(l.emoji || "")} ${escH(l.status || T("no status", "без статуса", "без статусу"))}</p>
        ${l.about ? `<p class="adm__about">${escH(l.about)}</p>` : ""}
        ${(l.links || []).length ? `<p class="adm__muted">${l.links.map((x) => escH(x)).join(" · ")}</p>` : ""}
        <div class="adm__lookbtns"><button class="btn btn--ghost btn--sm" type="button" data-clear="${escH(l.login)}">${T("Clear look", "Сбросить оформление", "Скинути оформлення")}</button>
        ${l.login.toLowerCase() === String(A.me || "").toLowerCase() ? "" : `<button class="btn btn--ghost btn--sm adm__red" type="button" data-ban="${escH(l.login)}">${T("Ban", "Бан", "Бан")}</button>`}</div>
      </div>`).join("") || empty(T("Nobody has customised a profile yet.", "Профиль пока никто не оформлял.", "Профіль поки ніхто не оформлював."))}</div></article>`;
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
    const top = Math.max(1, ...dl.map((x) => x.n));
    return `<article class="adm__card">
      <h3>${T("Downloads by release", "Скачивания по релизам", "Завантаження за релізами")} <em>${num(total)}</em></h3>
      <div class="adm__bars">${dl.map((x, i) => `<div class="adm__bar" style="--w:${(x.n / top) * 100}%;--d:${i * 40}ms"><span>${escH(x.tag)}</span><i><em></em></i><b>${num(x.n)}</b><small>${T("setup", "устан.", "інстал.")} ${num(x.setup)} · zip ${num(x.n - x.setup)} · ${day(x.at)}</small></div>`).join("") || empty(T("No releases yet.", "Релизов пока нет.", "Релізів поки немає."))}</div>
    </article>`;
  }

  function drawAdmin() {
    if (loading || !A) { panel.innerHTML = `<div class="adm__load"><i class="sk"></i><i class="sk"></i><i class="sk"></i></div>`; return; }
    if (A.error) {
      panel.innerHTML = `<div class="adm__err">${A.error === 403 ? T("This account isn't the admin.", "Этот аккаунт не администратор.", "Цей акаунт не адміністратор.") : T("Couldn't reach the server.", "Сервер не ответил.", "Сервер не відповів.")}</div>`;
      return;
    }
    const users = A.users || [];
    const dl = (R.rel || []).filter((r) => !r.draft).map((r) => ({ tag: r.tag_name, at: r.published_at, n: (r.assets || []).reduce((s, x) => s + x.download_count, 0), setup: (r.assets || []).filter((x) => /\.exe$/i.test(x.name)).reduce((s, x) => s + x.download_count, 0) }));
    const total = dl.reduce((s, x) => s + x.n, 0);
    const count = { users: users.length, looks: (A.looks || []).length, bans: (A.bans || []).length };
    const body = { home: () => viewHome(users, dl, total), users: () => viewUsers(users), looks: viewLooks, bans: viewBans, notice: viewNotice, releases: () => viewReleases(dl, total) }[sub]();
    panel.innerHTML = `
      <header class="adm__head">
        <div><h2>${T("Admin", "Админ-панель", "Адмін-панель")}</h2><p>${T("Only you see this. The server checks every request.", "Это видите только вы. Сервер проверяет каждый запрос.", "Це бачите лише ви. Сервер перевіряє кожен запит.")}</p></div>
        <button class="btn btn--ghost btn--sm" type="button" data-adm="reload">${T("Refresh", "Обновить", "Оновити")}</button>
      </header>
      <nav class="adm__subs" role="tablist">${SUBS.map(([k, n, ico]) => `<button type="button" role="tab" data-sub="${k}" aria-selected="${sub === k}"><span aria-hidden="true">${ico}</span>${T(...n)}${count[k] ? `<em>${count[k]}</em>` : ""}</button>`).join("")}</nav>
      <div class="adm__body tab-in">${body}</div>`;
  }

  async function act(fn, ok) { if (busy) return; busy = true; try { await fn(); ok && ok(); await admin(true); } catch { alert(T("That didn't work. Try again.", "Не получилось. Попробуйте ещё раз.", "Не вийшло. Спробуйте ще раз.")); } finally { busy = false; } }
  panel.addEventListener("click", (e) => {
    const s = e.target.closest("[data-sub]"); if (s) { sub = s.dataset.sub; drawAdmin(); return; }
    if (e.target.closest('[data-adm="reload"]')) { admin(true); return; }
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
    if (e.target.dataset.adm === "notice") act(() => post({ notice: { text: fd.get("text"), kind: fd.get("kind"), link: fd.get("link"), days: Number(fd.get("days")) } }));
  });
  panel.addEventListener("input", (e) => {
    if (e.target.dataset.adm !== "filter") return;
    filter = e.target.value.trim().toLowerCase();
    const pos = e.target.selectionStart; drawAdmin();
    const s = $(".adm__search", panel); s.focus(); s.setSelectionRange(pos, pos);
  });
  // the profile may have been drawn before this file loaded
  if (window.rcProfile.current()) requestAnimationFrame(setup);
})();
