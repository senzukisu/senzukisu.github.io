/* Profile look: the owner picks an accent, a header background, an avatar ring,
   a status line and a badge next to their name. Saved with the auth Worker
   (/prefs), so everyone who opens the profile sees it the same way. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const auth = window.rcAuth;
  const T = (en, ru, uk) => (window.rcLang ? window.rcLang.t(en, ru, uk) : en);
  const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const ACCENTS = {
    blue: "#7cb7ff", purple: "#b18cff", green: "#5fd38d", teal: "#4fd1c5",
    gold: "#f0c05e", orange: "#f39a5b", pink: "#f27ab8", red: "#f2716b",
  };
  const BANNERS = [
    ["aurora", ["Aurora", "Сияние", "Сяйво"]],
    ["waves", ["Waves", "Волны", "Хвилі"]],
    ["stars", ["Stars", "Звёзды", "Зорі"]],
    ["grid", ["Grid", "Сетка", "Сітка"]],
    ["plain", ["Plain", "Без фона", "Без тла"]],
  ];
  const RINGS = [
    ["spin", ["Spinning", "Вращается", "Обертається"]],
    ["glow", ["Glow", "Свечение", "Сяйво"]],
    ["plain", ["Simple", "Простая", "Проста"]],
  ];
  const EMOJI = ["🦀", "☕", "🌙", "🔥", "🎧", "🚀", "🧠", "🌱", "🎮", "📚", "✨", "💤"];
  const DEF = { accent: "blue", banner: "aurora", ring: "spin", emoji: "", status: "", pin: "", hide: [], about: "", links: [] };
  const PARTS = [
    ["about", "#pAbout", ["About", "О себе", "Про себе"], ["Your text and links", "Ваш текст и ссылки", "Ваш текст і посилання"]],
    ["stats", "#pStats", ["Numbers", "Цифры", "Цифри"], ["Repos, followers, years on GitHub", "Репозитории, подписчики, годы на GitHub", "Репозиторії, підписники, роки на GitHub"]],
    ["activity", ".pic--act", ["Activity", "Активность", "Активність"], ["The 90-day grid and streaks", "Сетка за 90 дней и серии", "Сітка за 90 днів і серії"]],
    ["langs", ".pic--langs", ["Languages", "Языки", "Мови"], ["What you write in", "На чём вы пишете", "Якими мовами ви пишете"]],
    ["time", ".pic--time", ["Coding hours", "Время работы", "Час роботи"], ["When you usually code", "Когда вы обычно пишете код", "Коли ви зазвичай пишете код"]],
    ["repos", ".pic--repos", ["Repositories", "Репозитории", "Репозиторії"], ["Your top repositories tab", "Вкладка с лучшими репозиториями", "Вкладка з найкращими репозиторіями"]],
    ["badges", ".pic--badges", ["Badges", "Значки", "Значки"], ["Badges and the one next to your name", "Значки и значок рядом с именем", "Значки й значок поруч з ім’ям"]],
  ];

  const me = $("#me"), card = $(".me__card"), panel = $("#lookPanel");
  let login = "", saved = { ...DEF }, draft = null;
  const cache = {};

  /* ---------- show a look ---------- */
  function apply(look) {
    const L = { ...DEF, ...(look || {}) };
    me.style.setProperty("--acc", ACCENTS[L.accent] || ACCENTS.blue);
    me.dataset.accent = L.accent;
    card.dataset.banner = L.banner;
    card.dataset.ring = L.ring;
    // status line under the login
    let st = $("#pStatus");
    if (!st) { st = document.createElement("p"); st.id = "pStatus"; st.className = "me__status"; $("#pLogin").after(st); }
    const text = (L.status || "").trim();
    st.hidden = !text && !L.emoji;
    st.innerHTML = `${L.emoji ? `<span class="me__emo">${escH(L.emoji)}</span>` : ""}<span>${escH(text)}</span>`;
    // about: text and up to three links
    const about = (L.about || "").trim(), links = (L.links || []).filter((x) => /^https:\/\//.test(x));
    $("#pAbout").hidden = !about && !links.length;
    $("#pAboutT").textContent = about;
    $("#pAboutT").hidden = !about;
    $("#pAboutL").innerHTML = links.map((u) => {
      let host = u; try { host = new URL(u).hostname.replace(/^www\./, ""); } catch { /* keep */ }
      return `<a href="${escH(u)}" target="_blank" rel="noopener nofollow ugc"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></g></svg>${escH(host)}</a>`;
    }).join("");
    // parts hidden from visitors: gone for them, marked for the owner
    const hide = Array.isArray(L.hide) ? L.hide : [], mine = window.rcProfile.mine();
    PARTS.forEach(([k, sel]) => {
      const el = $(sel); if (!el) return;
      const off = hide.includes(k);
      el.classList.toggle("is-pubhidden", off && !mine);
      el.classList.toggle("is-private", off && mine);
      el.dataset.private = T("🔒 hidden from visitors", "🔒 скрыто от гостей", "🔒 приховано від гостей");
    });
    const rb = $('[data-go="repos"]');
    if (rb) { rb.hidden = hide.includes("repos") && !mine; if (rb.hidden && window.rcTabs) window.rcTabs.refresh(); }
    if (hide.includes("badges") && !mine) L.pin = "";
    // pinned badge next to the name
    let pin = $("#pPin");
    const b = (window.rcProfile.badges || []).find((x) => x.id === L.pin && x.got);
    if (!pin) { pin = document.createElement("span"); pin.id = "pPin"; pin.className = "me__pin"; $("#pName").after(pin); }
    pin.hidden = !b;
    if (b) pin.innerHTML = `<span>${b.ico}</span>${escH(T(...b.name))}`;
  }

  async function lookOf(who) {
    const k = who.toLowerCase();
    if (cache[k]) return cache[k];
    try {
      const r = await fetch(`${auth.api}/prefs?u=${encodeURIComponent(k)}`);
      const j = r.ok ? await r.json() : {};
      return (cache[k] = { ...DEF, ...(j.look || {}) });
    } catch { return { ...DEF }; }
  }

  async function onProfile(p) {
    if (!p) return;
    if (!window.rcProfile.mine()) close(false);
    if (p.login === login) { apply(draft || saved); return; }
    login = p.login; draft = null;
    apply(saved = { ...DEF }); // neutral until the real look arrives
    const look = await lookOf(p.login);
    if (p.login !== login) return;
    saved = look; apply(draft || saved);
  }
  document.addEventListener("rc:profile", (e) => onProfile(e.detail));
  // the badge list arrives after the stats, so redraw the pin then
  document.addEventListener("rc:badges", () => { apply(draft || saved); if (draft) draw(); });

  /* ---------- the editor ---------- */
  function draw() {
    const d = draft;
    const got = (window.rcProfile.badges || []).filter((b) => b.got);
    panel.innerHTML = `
      <div class="look__head">
        <div><h2>${T("Make it yours", "Оформите под себя", "Оформіть під себе")}</h2>
        <p>${T("Everyone who opens your profile sees it like this.", "Так ваш профиль увидят все, кто его откроет.", "Так ваш профіль побачать усі, хто його відкриє.")}</p></div>
      </div>
      <div class="look__grid">
        <fieldset class="look__f">
          <legend>${T("Accent", "Акцент", "Акцент")}</legend>
          <div class="look__sw">${Object.entries(ACCENTS).map(([k, c]) => `<button type="button" class="sw${d.accent === k ? " is-on" : ""}" data-accent="${k}" style="--c:${c}" aria-label="${k}" aria-pressed="${d.accent === k}"></button>`).join("")}</div>
        </fieldset>
        <fieldset class="look__f">
          <legend>${T("Avatar ring", "Рамка аватара", "Рамка аватара")}</legend>
          <div class="look__chips">${RINGS.map(([k, n]) => `<button type="button" class="chip${d.ring === k ? " is-on" : ""}" data-ring="${k}" aria-pressed="${d.ring === k}"><i class="ring-pv ring-pv--${k}"></i>${T(...n)}</button>`).join("")}</div>
        </fieldset>
        <fieldset class="look__f look__f--wide">
          <legend>${T("Header background", "Фон шапки", "Тло шапки")}</legend>
          <div class="look__banners">${BANNERS.map(([k, n]) => `<button type="button" class="bn${d.banner === k ? " is-on" : ""}" data-banner="${k}" aria-pressed="${d.banner === k}"><span class="bn__pv" data-banner="${k}"></span><b>${T(...n)}</b></button>`).join("")}</div>
        </fieldset>
        <fieldset class="look__f look__f--wide">
          <legend>${T("Status", "Статус", "Статус")}</legend>
          <div class="look__status">
            <input class="look__emo" id="lkEmo" maxlength="8" value="${escH(d.emoji)}" placeholder="🙂" aria-label="${T("Emoji", "Эмодзи", "Емодзі")}">
            <input class="look__txt" id="lkTxt" maxlength="80" value="${escH(d.status)}" placeholder="${T("Working on ReiCod 0.5", "Делаю ReiCod 0.5", "Роблю ReiCod 0.5")}" aria-label="${T("Status", "Статус", "Статус")}">
            <span class="look__cnt" id="lkCnt">${d.status.length}/80</span>
          </div>
          <div class="look__emoji">${EMOJI.map((e) => `<button type="button" data-emo="${e}">${e}</button>`).join("")}<button type="button" data-emo="" class="look__clr">${T("none", "без", "без")}</button></div>
        </fieldset>
        <fieldset class="look__f look__f--wide">
          <legend>${T("About you", "О себе", "Про себе")}</legend>
          <textarea class="look__about" id="lkAbout" maxlength="500" rows="4" placeholder="${T("A few lines: what you build, what you like, where to find you.", "Пара строк: что вы делаете, что любите, где вас найти.", "Кілька рядків: що ви робите, що любите, де вас знайти.")}">${escH(d.about || "")}</textarea>
          <div class="look__aboutfoot"><span>${T("Shown first on the Overview tab", "Показывается первым во вкладке «Обзор»", "Показується першим у вкладці «Огляд»")}</span><span class="look__cnt" id="lkAboutCnt">${(d.about || "").length}/500</span></div>
          <div class="look__links">${[0, 1, 2].map((i) => `<input type="url" inputmode="url" data-link="${i}" maxlength="200" value="${escH((d.links || [])[i] || "")}" placeholder="${["https://your.site", "https://t.me/you", "https://…"][i]}" aria-label="${T(`Link ${i + 1}`, `Ссылка ${i + 1}`, `Посилання ${i + 1}`)}">`).join("")}</div>
        </fieldset>
        <fieldset class="look__f look__f--wide">
          <legend>${T("What visitors see", "Что видят гости", "Що бачать гості")}</legend>
          <div class="look__vis">${PARTS.map(([k, , n, why]) => `<label class="tg"><input type="checkbox" data-vis="${k}" ${(d.hide || []).includes(k) ? "" : "checked"}><span class="tg__sw" aria-hidden="true"></span><span class="tg__t"><b>${T(...n)}</b><small>${T(...why)}</small></span></label>`).join("")}</div>
          <p class="look__note">${T("Hidden parts stay visible to you, marked as private.", "Скрытое вы по-прежнему видите сами, с пометкой.", "Приховане ви й далі бачите самі, з позначкою.")}</p>
        </fieldset>
        <fieldset class="look__f look__f--wide">
          <legend>${T("Badge next to your name", "Значок рядом с именем", "Значок поруч з ім’ям")}</legend>
          <div class="look__chips">
            <button type="button" class="chip${!d.pin ? " is-on" : ""}" data-pin="" aria-pressed="${!d.pin}">${T("None", "Без значка", "Без значка")}</button>
            ${got.map((b) => `<button type="button" class="chip${d.pin === b.id ? " is-on" : ""}" data-pin="${b.id}" aria-pressed="${d.pin === b.id}"><span>${b.ico}</span>${escH(T(...b.name))}</button>`).join("")}
            ${got.length ? "" : `<span class="look__hint">${T("Earn a badge first: they're further down the page.", "Сначала получите значок: они ниже на странице.", "Спершу отримайте значок: вони нижче на сторінці.")}</span>`}
          </div>
        </fieldset>
      </div>
      <div class="look__foot">
        <button class="btn btn--ghost btn--sm" type="button" data-act="reset">${T("Reset", "Сбросить", "Скинути")}</button>
        <span class="look__msg" id="lkMsg" role="status"></span>
        <button class="btn btn--ghost btn--sm" type="button" data-act="cancel">${T("Undo changes", "Отменить изменения", "Скасувати зміни")}</button>
        <button class="btn btn--primary btn--sm" type="button" data-act="save"><span>${T("Save", "Сохранить", "Зберегти")}</span></button>
      </div>`;
  }

  function open() {
    draft = { ...saved };
    draw();
    panel.hidden = false;
    panel.classList.remove("is-closing");

  }
  function close(revert = true) {
    if (panel.hidden) return;
    if (revert) { draft = null; apply(saved); }
    panel.classList.add("is-closing");
    setTimeout(() => { panel.hidden = true; panel.classList.remove("is-closing"); }, 260);
  }
  // the Settings tab opens and closes it (profile-tabs.js)
  window.rcLook = { open, close, dirty: () => !!draft && JSON.stringify(draft) !== JSON.stringify(saved) };

  const set = (k, v) => { draft[k] = v; apply(draft); };
  panel.addEventListener("click", async (e) => {
    const t = e.target.closest("button"); if (!t || !draft) return;
    const pick = (attr, key) => {
      if (!(attr in t.dataset)) return false;
      set(key, t.dataset[attr]);
      t.parentElement.querySelectorAll(`[data-${attr}]`).forEach((b) => { b.classList.toggle("is-on", b === t); b.setAttribute("aria-pressed", String(b === t)); });
      return true;
    };
    if (pick("accent", "accent") || pick("banner", "banner") || pick("ring", "ring") || pick("pin", "pin")) return;
    if ("emo" in t.dataset) { set("emoji", t.dataset.emo); $("#lkEmo").value = t.dataset.emo; return; }
    const act = t.dataset.act;
    if (act === "cancel") { draft = { ...saved }; apply(draft); draw(); }
    if (act === "reset") { draft = { ...DEF }; apply(draft); draw(); }
    if (act === "save") save(t);
  });
  panel.addEventListener("input", (e) => {
    if (!draft) return;
    if (e.target.dataset.vis) {
      const k = e.target.dataset.vis, h = new Set(draft.hide || []);
      if (e.target.checked) h.delete(k); else h.add(k);
      set("hide", [...h]); return;
    }
    if (e.target.id === "lkAbout") { set("about", e.target.value); $("#lkAboutCnt").textContent = `${e.target.value.length}/500`; return; }
    if (e.target.dataset.link) {
      const links = [0, 1, 2].map((i) => ($(`[data-link="${i}"]`, panel).value || "").trim());
      $$links(links); return;
    }
    if (e.target.id === "lkEmo") set("emoji", e.target.value.trim());
    if (e.target.id === "lkTxt") { set("status", e.target.value); $("#lkCnt").textContent = `${e.target.value.length}/80`; }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) close(); });

  // only https links count; a bad one is marked and left out
  function $$links(raw) {
    raw.forEach((v, i) => { const el = $(`[data-link="${i}"]`, panel); el.classList.toggle("is-bad", !!v && !/^https:\/\/[^\s]+\.[^\s]+/.test(v)); });
    set("links", raw.filter((v) => /^https:\/\/[^\s]+\.[^\s]+/.test(v)));
  }
  async function save(b) {
    const msg = $("#lkMsg");
    b.disabled = true; msg.className = "look__msg"; msg.textContent = T("Saving…", "Сохраняю…", "Зберігаю…");
    try {
      const r = await fetch(`${auth.api}/prefs`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.token()}` },
        body: JSON.stringify({ look: draft }),
      });
      if (r.status === 401) { auth.signOut(); return; }
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      saved = cache[login.toLowerCase()] = { ...DEF, ...(j.look || draft) };
      msg.classList.add("is-ok"); msg.textContent = T("Saved", "Сохранено", "Збережено");
      draft = { ...saved }; apply(saved);
      setTimeout(() => { msg.classList.add("is-fade"); setTimeout(() => { msg.textContent = ""; msg.className = "look__msg"; }, 400); }, 2200);
    } catch {
      msg.classList.add("is-err"); msg.textContent = T("Couldn't save. Try again.", "Не сохранилось. Попробуйте ещё раз.", "Не збереглося. Спробуйте ще раз.");
    } finally { b.disabled = false; }
  }
  document.addEventListener("rc:lang", () => { if (draft && !panel.hidden) draw(); });
  // the profile may have been drawn before this file loaded
  if (window.rcProfile.current()) onProfile(window.rcProfile.current());
})();
