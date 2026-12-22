/* A site-wide notice from the admin: a card under the menu, closable; a newer one shows again.
   The admin panel draws its preview with the same code (window.rcNotice). */
(() => {
  "use strict";
  const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://127.0.0.1:8787" : "https://reicod-auth.takamaryyui.workers.dev";
  const T = (en, ru, uk) => (window.rcLang ? window.rcLang.t(en, ru, uk) : en);
  const ICO = {
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500h.01"/>',
    new: '<path d="M12 3.500l2.100 6.400 6.400 2.100-6.400 2.100L12 20.500l-2.100-6.400L3.500 12l6.400-2.100z"/>',
    warn: '<path d="M12 4 2.800 19.500h18.400zM12 10v4.500M12 17h.01"/>',
  };
  const kind = (k) => (ICO[k] ? k : "info");
  const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</g></svg>`;
  // the text in the site's language, or the original
  const text = (n, l) => ((l || (window.rcLang ? window.rcLang.get() : "en")) !== n.lang && n.tr && n.tr[l || window.rcLang.get()]) || n.text || "";
  function fill(el, n, l) {
    el.className = `notice notice--${kind(n.kind)}`;
    el.innerHTML = `<span class="notice__i">${svg(ICO[kind(n.kind)])}</span><span class="notice__b"><span class="notice__t"></span>${/^https:\/\//.test(n.link || "") ? "<a></a>" : ""}</span><button class="notice__x" type="button">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button>`;
    el.querySelector(".notice__t").textContent = text(n, l);
    const a = el.querySelector("a");
    if (a) {
      a.href = n.link; a.textContent = { en: "Read more", ru: "Подробнее", uk: "Детальніше" }[l] || T("Read more", "Подробнее", "Детальніше");
      // our own pages open here, other sites in a new tab
      if (!n.link.startsWith(`${location.origin}/`)) { a.target = "_blank"; a.rel = "noopener"; }
    }
    el.querySelector(".notice__x").setAttribute("aria-label", T("Close", "Закрыть", "Закрити"));
    return el;
  }
  window.rcNotice = { fill, icon: (k) => svg(ICO[kind(k)]) };

  fetch(`${API}/notice`).then((r) => (r.ok ? r.json() : {})).then((n) => {
    if (!n || !n.text) return;
    const key = `reicod-notice-${n.at}`;
    try { if (localStorage.getItem(key)) return; } catch { /* private mode */ }
    const el = fill(document.createElement("div"), n), root = document.documentElement;
    el.setAttribute("role", "status");
    (document.getElementById("nav") || document.body.firstElementChild).after(el);
    // push the page down by the card's height so it never covers anything
    const fit = () => {
      const nav = document.getElementById("nav");
      root.style.setProperty("--notice-top", `${nav ? nav.offsetHeight : 64}px`);
      root.style.setProperty("--notice-h", el.isConnected ? `${el.offsetHeight}px` : "0px");
    };
    el.addEventListener("click", (e) => {
      if (!e.target.closest(".notice__x")) return;
      el.classList.add("is-out"); try { localStorage.setItem(key, "1"); } catch { /* private mode */ }
      setTimeout(() => { el.remove(); document.body.classList.remove("has-notice"); fit(); }, 250);
    });
    document.addEventListener("rc:lang", () => { if (el.isConnected) { fill(el, n); fit(); } });
    fit(); addEventListener("resize", fit); document.body.classList.add("has-notice");
  }).catch(() => {});
})();
