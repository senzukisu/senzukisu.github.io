(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const T = (en, ru) => window.rcLang.t(en, ru);
  const ru = () => document.documentElement.lang === "ru";
  const auth = window.rcAuth;

  /* nav bits this page shares with the home page */
  $("#langBtn").addEventListener("click", () => window.rcLang.set(ru() ? "en" : "ru"));
  const nav = $("#nav"), burger = $("#burger");
  burger.addEventListener("click", () => { const o = !nav.classList.contains("is-open"); nav.classList.toggle("is-open", o); burger.setAttribute("aria-expanded", String(o)); });

  $("#gateBtn").addEventListener("click", () => auth.signIn());
  $("#pOut").addEventListener("click", () => auth.signOut());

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
    $("#gate").hidden = !!p;
    $("#me").hidden = !p;
    document.body.classList.toggle("is-in", !!p);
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
    $("#pFine").textContent = T(
      `Signed in until ${date(p.exp, { day: "numeric", month: "long" })}. ReiCod reads only your public GitHub profile and keeps nothing on a server.`,
      `Вход действует до ${date(p.exp, { day: "numeric", month: "long" })}. ReiCod читает только ваш публичный профиль GitHub и ничего не хранит на сервере.`,
    );
  }
  auth.onChange(render);
  document.addEventListener("rc:lang", () => render(auth.profile));
  auth.check(); // make sure the session is still good
})();
