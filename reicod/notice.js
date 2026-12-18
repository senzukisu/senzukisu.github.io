/* A site-wide notice from the admin: a strip under the menu, closable; a newer one shows again. */
(() => {
  "use strict";
  const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://127.0.0.1:8787" : "https://reicod-auth.takamaryyui.workers.dev";
  const T = (en, ru, uk) => (window.rcLang ? window.rcLang.t(en, ru, uk) : en);
  fetch(`${API}/notice`).then((r) => (r.ok ? r.json() : {})).then((n) => {
    if (!n || !n.text) return;
    const key = `reicod-notice-${n.at}`;
    try { if (localStorage.getItem(key)) return; } catch { /* private mode */ }
    const el = document.createElement("div");
    el.className = `notice notice--${["info", "new", "warn"].includes(n.kind) ? n.kind : "info"}`; el.setAttribute("role", "status");
    el.innerHTML = `<span aria-hidden="true">${{ info: "ℹ️", new: "✨", warn: "⚠️" }[n.kind] || "ℹ️"}</span><span class="notice__t"></span>${/^https:\/\//.test(n.link || "") ? '<a target="_blank" rel="noopener"></a>' : ""}<button class="notice__x" type="button">✕</button>`;
    el.querySelector(".notice__t").textContent = n.text;
    const a = el.querySelector("a"); if (a) { a.href = n.link; a.textContent = T("More", "Подробнее", "Детальніше"); }
    el.querySelector(".notice__x").setAttribute("aria-label", T("Close", "Закрыть", "Закрити"));
    el.querySelector(".notice__x").addEventListener("click", () => { el.classList.add("is-out"); setTimeout(() => { el.remove(); document.body.classList.remove("has-notice"); document.documentElement.style.setProperty("--notice-h", "0px"); }, 250); try { localStorage.setItem(key, "1"); } catch { /* ignore */ } });
    (document.getElementById("nav") || document.body.firstElementChild).after(el);
    // push the page down by the strip's height so it never covers anything
    const fit = () => {
      const nav = document.getElementById("nav"), r = document.documentElement.style;
      r.setProperty("--notice-top", `${nav ? nav.offsetHeight : 64}px`);
      r.setProperty("--notice-h", el.isConnected ? `${el.offsetHeight}px` : "0px");
    };
    fit(); addEventListener("resize", fit); document.body.classList.add("has-notice");
  }).catch(() => {});
})();
