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

  /* ---------- admin ---------- */
  const panel = $("#adminPanel");
  let A = null, R = null, loading = false, filter = "";
  const ago = (t) => {
    const m = Math.round((Date.now() - t) / 60e3);
    if (m < 1) return T("just now", "только что", "щойно");
    if (m < 60) return T(`${m} min ago`, `${m} мин назад`, `${m} хв тому`);
    const h = Math.round(m / 60); if (h < 24) return T(`${h} h ago`, `${h} ч назад`, `${h} год тому`);
    const d = Math.round(h / 24); return T(`${d} d ago`, `${d} дн назад`, `${d} дн тому`);
  };
  const day = (t) => new Date(t).toLocaleDateString(window.rcLang.locale(), { day: "numeric", month: "short", year: "numeric" });
  const num = (n) => Number(n || 0).toLocaleString(window.rcLang.locale());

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
    const ms = Math.round(performance.now() - t0);
    if (a && a.error === 401) { auth.signOut(); return; }
    A = a; R = { rel, repo, rate, ms };
    loading = false; drawAdmin();
  }

  function drawAdmin() {
    if (loading || !A) { panel.innerHTML = `<div class="adm__load"><i class="sk"></i><i class="sk"></i><i class="sk"></i></div>`; return; }
    if (A.error) {
      panel.innerHTML = `<div class="adm__err">${A.error === 403 ? T("This account isn't the admin.", "Этот аккаунт не администратор.", "Цей акаунт не адміністратор.") : T("Couldn't reach the server.", "Сервер не ответил.", "Сервер не відповів.")}</div>`;
      return;
    }
    const users = A.users || [], week = users.filter((u) => Date.now() - u.last < 7 * 864e5).length;
    const rel = (R.rel || []).filter((r) => !r.draft);
    const dl = rel.map((r) => ({ tag: r.tag_name, n: (r.assets || []).reduce((s, x) => s + x.download_count, 0), at: r.published_at, setup: (r.assets || []).filter((x) => /\.exe$/i.test(x.name)).reduce((s, x) => s + x.download_count, 0) }));
    const total = dl.reduce((s, x) => s + x.n, 0), top = Math.max(1, ...dl.map((x) => x.n));
    const repo = R.repo || {}, core = R.rate && R.rate.resources ? R.rate.resources.core : null;
    const list = users.filter((u) => !filter || u.login.toLowerCase().includes(filter));
    const kpi = (ico, c, v, l) => `<div class="adm__kpi" style="--c:${c}"><span>${ico}</span><b>${v}</b><small>${l}</small></div>`;
    panel.innerHTML = `
      <header class="adm__head">
        <div><h2>${T("Admin", "Админ-панель", "Адмін-панель")}</h2><p>${T("Only you see this. Every request is checked by the server.", "Это видите только вы. Сервер проверяет каждый запрос.", "Це бачите лише ви. Сервер перевіряє кожен запит.")}</p></div>
        <button class="btn btn--ghost btn--sm" type="button" data-adm="reload">${T("Refresh", "Обновить", "Оновити")}</button>
      </header>
      <div class="adm__kpis">
        ${kpi("👥", "var(--blue)", num(A.total), T("people signed in", "человек входили", "людей входили"))}
        ${kpi("⚡", "var(--green)", num(week), T("active this week", "активны за неделю", "активні за тиждень"))}
        ${kpi("🎨", "var(--purple)", num((A.looks || []).length), T("customised profiles", "оформили профиль", "оформили профіль"))}
        ${kpi("⬇️", "#f0c05e", num(total), T("downloads, all releases", "скачиваний, все релизы", "завантажень, усі релізи"))}
        ${kpi("⭐", "#f39a5b", num(repo.stargazers_count), T("stars on reicod", "звёзд у reicod", "зірок у reicod"))}
        ${kpi("🐞", "var(--red)", num(repo.open_issues_count), T("open issues", "открытых issues", "відкритих issues"))}
      </div>
      <div class="adm__grid">
        <article class="adm__card adm__card--wide">
          <h3>${T("Downloads by release", "Скачивания по релизам", "Завантаження за релізами")}</h3>
          <div class="adm__bars">${dl.slice(0, 10).map((x, i) => `<div class="adm__bar" style="--w:${(x.n / top) * 100}%;--d:${i * 50}ms"><span>${escH(x.tag)}</span><i><em></em></i><b>${num(x.n)}</b><small>${day(x.at)}</small></div>`).join("") || `<p class="adm__muted">${T("No releases yet.", "Релизов пока нет.", "Релізів поки немає.")}</p>`}</div>
        </article>
        <article class="adm__card">
          <h3>${T("Health", "Состояние", "Стан")}</h3>
          <ul class="adm__health">
            <li class="is-ok"><b>${T("Auth server", "Сервер входа", "Сервер входу")}</b><span>${R.ms} ms</span></li>
            <li class="${core && core.remaining < 15 ? "is-warn" : "is-ok"}"><b>GitHub API</b><span>${core ? `${core.remaining}/${core.limit}` : "—"}</span></li>
            <li class="is-ok"><b>${T("Latest release", "Последний релиз", "Останній реліз")}</b><span>${escH(dl[0] ? dl[0].tag : "—")}</span></li>
            <li class="is-ok"><b>${T("Saved settings", "Сохранённых настроек", "Збережених налаштувань")}</b><span>${num(A.prefs)}</span></li>
          </ul>
          <div class="adm__links">
            <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener">Cloudflare</a>
            <a href="https://github.com/senzukisu/reicod/releases" target="_blank" rel="noopener">Releases</a>
            <a href="https://github.com/senzukisu/reicod/issues" target="_blank" rel="noopener">Issues</a>
            <a href="https://github.com/senzukisu/senzukisu.github.io/actions" target="_blank" rel="noopener">Pages</a>
          </div>
        </article>
        <article class="adm__card adm__card--wide">
          <div class="adm__row"><h3>${T("People", "Пользователи", "Користувачі")} <em>${num(users.length)}</em></h3>
          <input class="adm__search" type="search" placeholder="${T("Find a login", "Найти логин", "Знайти логін")}" value="${escH(filter)}" data-adm="filter"></div>
          <div class="adm__table" role="table">
            <div class="adm__tr adm__tr--h" role="row"><span>${T("User", "Пользователь", "Користувач")}</span><span>${T("First sign-in", "Первый вход", "Перший вхід")}</span><span>${T("Last seen", "Последний вход", "Останній вхід")}</span><span>${T("Sign-ins", "Входов", "Входів")}</span></div>
            ${list.slice(0, 100).map((u, i) => `<div class="adm__tr" role="row" style="--d:${Math.min(i, 20) * 30}ms">
              <a href="profile.html?u=${encodeURIComponent(u.login)}" class="adm__user"><img src="${escH(u.avatar ? `${u.avatar}${u.avatar.includes("?") ? "&" : "?"}s=48` : "")}" alt="" width="24" height="24" loading="lazy">@${escH(u.login)}</a>
              <span>${day(u.first)}</span><span>${ago(u.last)}</span><span><b>${num(u.n)}</b></span></div>`).join("") || `<p class="adm__muted">${T("Nobody yet.", "Пока никого.", "Поки нікого.")}</p>`}
          </div>
        </article>
        <article class="adm__card adm__card--wide">
          <h3>${T("Customised profiles", "Оформленные профили", "Оформлені профілі")}</h3>
          <p class="adm__muted">${T("Clear a look if a status breaks the rules. The person can set it again.", "Сбросьте оформление, если статус нарушает правила. Человек сможет настроить его снова.", "Скиньте оформлення, якщо статус порушує правила. Людина зможе налаштувати його знову.")}</p>
          <div class="adm__looks">${(A.looks || []).map((l) => `<div class="adm__look" data-accent="${escH(l.accent)}">
            <a href="profile.html?u=${encodeURIComponent(l.login)}">@${escH(l.login)}</a>
            <span class="adm__st">${escH(l.emoji || "")} ${escH(l.status || T("no status", "без статуса", "без статусу"))}</span>
            <button class="btn btn--ghost btn--sm" type="button" data-clear="${escH(l.login)}">${T("Clear", "Сбросить", "Скинути")}</button></div>`).join("") || `<p class="adm__muted">${T("Nobody has customised a profile yet.", "Профиль пока никто не оформлял.", "Профіль поки ніхто не оформлював.")}</p>`}</div>
        </article>
      </div>`;
  }
  panel.addEventListener("click", async (e) => {
    const r = e.target.closest('[data-adm="reload"]'); if (r) { admin(true); return; }
    const c = e.target.closest("[data-clear]"); if (!c) return;
    const who = c.dataset.clear;
    if (!confirm(T(`Clear @${who}'s profile look?`, `Сбросить оформление профиля @${who}?`, `Скинути оформлення профілю @${who}?`))) return;
    c.disabled = true;
    const res = await fetch(`${auth.api}/admin`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.token()}` }, body: JSON.stringify({ clearLook: who }) }).catch(() => null);
    if (res && res.ok) { A.looks = A.looks.filter((l) => l.login !== who); drawAdmin(); } else c.disabled = false;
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
