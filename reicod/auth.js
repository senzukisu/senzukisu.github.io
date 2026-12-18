/* Sign in with GitHub, through the reicod-auth worker.
   The worker sends people back with the session in the #fragment; it's kept in localStorage.
   The session only holds the public GitHub profile, never a GitHub token. */
(() => {
  "use strict";
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API = local ? "http://127.0.0.1:8787" : "https://reicod-auth.takamaryyui.workers.dev";
  const KEY = "reicod-session";
  const T = (en, ru, uk) => (window.rcLang ? window.rcLang.t(en, ru, uk) : en);
  const sized = (u, px) => `${u}${String(u).includes("?") ? "&" : "?"}s=${px}`;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const store = {
    get() { try { return localStorage.getItem(KEY); } catch { return null; } },
    set(v) { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* private mode */ } },
  };
  // the profile part of the session can be read without the worker (it's only signed, not secret)
  function peek(tok) {
    try {
      const p = JSON.parse(decodeURIComponent(escape(atob(tok.split(".")[0].replace(/-/g, "+").replace(/_/g, "/")))));
      return p.exp > Date.now() ? p : null;
    } catch { return null; }
  }

  // back from GitHub?
  let flash = null;
  const h = location.hash;
  if (h.startsWith("#rc=")) { store.set(h.slice(4)); flash = "in"; }
  else if (h.startsWith("#rc_error=")) flash = "denied";
  if (flash) history.replaceState(null, "", location.pathname + location.search);

  let session = store.get();
  let profile = session ? peek(session) : null;
  if (session && !profile) { store.set(null); session = null; }

  const listeners = new Set();
  const emit = () => listeners.forEach((f) => f(profile));

  const auth = {
    get profile() { return profile; },
    onChange(f) { listeners.add(f); f(profile); },
    signIn(ret = location.href.split("#")[0]) { location.href = `${API}/login?return=${encodeURIComponent(ret)}`; },
    signOut() { store.set(null); session = null; profile = null; emit(); },
    // ask the worker to check the session (signature + expiry); signs out if it's no good
    async check() {
      if (!session) return null;
      try {
        const r = await fetch(`${API}/me`, { headers: { Authorization: `Bearer ${session}` } });
        if (r.status === 401) { auth.signOut(); return null; }
        if (r.ok) { const j = await r.json(); profile = { ...j.profile, exp: j.expires }; emit(); }
      } catch { /* offline: keep what we have */ }
      return profile;
    },
    flash,
  };
  auth.sized = sized;
  auth.api = API;
  // a site-wide notice from the admin, closable; a new one shows again
  fetch(`${API}/notice`).then((r) => (r.ok ? r.json() : {})).then((n) => {
    if (!n || !n.text) return;
    const key = `reicod-notice-${n.at}`;
    try { if (localStorage.getItem(key)) return; } catch { /* private mode */ }
    const el = document.createElement("div");
    el.className = `notice notice--${["info", "new", "warn"].includes(n.kind) ? n.kind : "info"}`; el.setAttribute("role", "status");
    const ico = { info: "ℹ️", new: "✨", warn: "⚠️" }[n.kind] || "ℹ️";
    el.innerHTML = `<span aria-hidden="true">${ico}</span><span class="notice__t"></span>${/^https:\/\//.test(n.link || "") ? `<a href="" target="_blank" rel="noopener"></a>` : ""}<button class="notice__x" type="button" aria-label="Close">✕</button>`;
    el.querySelector(".notice__t").textContent = n.text;
    const a = el.querySelector("a"); if (a) { a.href = n.link; a.textContent = T("More", "Подробнее", "Детальніше"); }
    el.querySelector(".notice__x").addEventListener("click", () => { el.remove(); try { localStorage.setItem(key, "1"); } catch { /* ignore */ } });
    const nav = document.getElementById("nav"); (nav || document.body.firstElementChild).after(el);
  }).catch(() => {});
  auth.token = () => session;
  window.rcAuth = auth;

  /* ---------- the nav button ---------- */
  const slot = document.getElementById("authSlot");
  if (!slot) return;
  function render() {
    if (!profile) {
      slot.innerHTML = `<button class="auth-btn" type="button" id="signIn"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-github"/></svg><span>${T("Sign in", "Войти", "Увійти")}</span></button>`;
      slot.querySelector("#signIn").addEventListener("click", () => auth.signIn());
      return;
    }
    slot.innerHTML = `
      <button class="avatar-btn" type="button" id="meBtn" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(T("Account", "Аккаунт", "Акаунт"))}">
        <img src="${esc(sized(profile.avatar, 64))}" alt="" width="30" height="30">
      </button>
      <div class="me-menu" id="meMenu" role="menu" hidden>
        <div class="me-menu__head"><img src="${esc(sized(profile.avatar, 80))}" alt="" width="40" height="40"><div><b>${esc(profile.name || profile.login)}</b><span>@${esc(profile.login)}</span></div></div>
        <a role="menuitem" href="profile.html"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-user"/></svg>${T("Your profile", "Ваш профиль", "Ваш профіль")}</a>
        <a role="menuitem" href="profile.html?u=${encodeURIComponent(profile.login)}"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></g></svg>${T("How others see it", "Как его видят другие", "Як його бачать інші")}</a>
        <a role="menuitem" href="${esc(profile.url)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-github"/></svg>${T("Open on GitHub", "Открыть на GitHub", "Відкрити на GitHub")}</a>
        <button role="menuitem" type="button" id="signOut"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 12H4M8 8l-4 4 4 4"/><path d="M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"/></g></svg>${T("Sign out", "Выйти", "Вийти")}</button>
      </div>`;
    const btn = slot.querySelector("#meBtn"), menu = slot.querySelector("#meMenu");
    const set = (open) => { menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
    btn.addEventListener("click", (e) => { e.stopPropagation(); set(menu.hidden); });
    document.addEventListener("click", (e) => { if (!slot.contains(e.target)) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
    slot.querySelector("#signOut").addEventListener("click", () => auth.signOut());
  }
  listeners.add(render);
  render();
  document.addEventListener("rc:lang", render);

  // a small "signed in" / "cancelled" toast
  if (flash) {
    const t = document.createElement("div");
    t.className = "toast" + (flash === "denied" ? " toast--warn" : "");
    t.textContent = flash === "in" && profile
      ? T(`Signed in as @${profile.login}`, `Вы вошли как @${profile.login}`, `Ви увійшли як @${profile.login}`)
      : T("Sign-in was cancelled", "Вход отменён", "Вхід скасовано");
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("is-out"), 3200);
    setTimeout(() => t.remove(), 3800);
  }
})();
