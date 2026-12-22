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
    mint: "#7ee0c3", sky: "#6fd3ff", lime: "#b5e06b", lavender: "#c9b3ff", coral: "#ff8f7a", rose: "#ff9ec4", silver: "#c3ccd8", crimson: "#e5484d",
  };
  const BANNERS = [
    ["aurora", ["Aurora", "Сияние", "Сяйво"]],
    ["flow", ["Currents", "Течение", "Течія"]],
    ["synth", ["Synth sunset", "Синт-закат", "Синт-захід"]],
    ["ocean", ["Moonlit sea", "Лунное море", "Місячне море"]],
    ["night", ["Night city", "Ночной город", "Нічне місто"]],
    ["peaks", ["Dusk peaks", "Закат в горах", "Захід у горах"]],
    ["forest", ["Misty forest", "Туманный лес", "Туманний ліс"]],
    ["sakura", ["Cherry blossom", "Сакура", "Сакура"]],
    ["winter", ["Winter cabin", "Зимний домик", "Зимова хатинка"]],
    ["space", ["Ringed planet", "Планета", "Планета"]],
    ["waves", ["Waves", "Волны", "Хвилі"]],
    ["stars", ["Stars", "Звёзды", "Зорі"]],
    ["grid", ["Dots", "Точки", "Крапки"]],
    ["plain", ["Plain", "Без фона", "Без тла"]],
  ];
  const FONTS = [
    ["sans", ["Clean", "Обычный", "Звичайний"]],
    ["wide", ["Wide", "Широкий", "Широкий"]],
    ["techno", ["Techno", "Техно", "Техно"]],
    ["poster", ["Poster", "Плакат", "Плакат"]],
    ["elegant", ["Elegant", "Изящный", "Вишуканий"]],
    ["script", ["Handwritten", "Рукописный", "Рукописний"]],
    ["pixel", ["Pixel", "Пиксельный", "Піксельний"]],
    ["glitch", ["Glitch", "Глитч", "Глітч"]],
  ];
  // looks saved with the first set of fonts and frames get the closest new one
  const OLD_FONT = { round: "wide", serif: "elegant", mono: "techno" };
  const OLD_FRAME = { double: "moon", dashed: "orbit", neon: "hud", gold: "laurel", pixel: "crystal", petals: "sakura", gear: "clockwork" };
  const modern = (L) => ({ ...L, font: OLD_FONT[L.font] || L.font, frame: OLD_FRAME[L.frame] || L.frame });
  const CARDS = [["solid", ["Solid", "Плотные", "Щільні"], ["Calm, easy to read", "Спокойные, легко читать", "Спокійні, легко читати"]], ["glass", ["Glass", "Стекло", "Скло"], ["The background shows through", "Просвечивает фон", "Просвічує фон"]], ["outline", ["Outline", "Контур", "Контур"], ["Only a thin line", "Только тонкая линия", "Лише тонка лінія"]]];
  const CORNERS = [["round", ["Round", "Круглые", "Круглі"]], ["soft", ["Soft", "Мягкие", "М’які"]], ["sharp", ["Sharp", "Острые", "Гострі"]]];
  const RINGS = [
    ["spin", ["Spinning", "Вращается", "Обертається"]],
    ["glow", ["Glow", "Свечение", "Сяйво"]],
    ["plain", ["Simple", "Простая", "Проста"]],
  ];
  const FRAMES = [
    ["none", ["Just the ring", "Только обводка", "Лише обводка"]],
    ["sakura", ["Sakura", "Сакура", "Сакура"]],
    ["neko", ["Cat", "Кошка", "Кішка"]],
    ["wings", ["Wings", "Крылья", "Крила"]],
    ["moon", ["Moon", "Луна", "Місяць"]],
    ["flame", ["Fire", "Пламя", "Полум’я"]],
    ["crystal", ["Crystals", "Кристаллы", "Кристали"]],
    ["clockwork", ["Clockwork", "Механизм", "Механізм"]],
    ["orbit", ["Orbit", "Орбита", "Орбіта"]],
    ["hud", ["Target", "Прицел", "Приціл"]],
    ["laurel", ["Laurel", "Лавр", "Лавр"]],
  ];
  const EMOJI = ["🦀", "☕", "🌙", "🔥", "🎧", "🚀", "🧠", "🌱", "🎮", "📚", "✨", "💤"];
  const DEF = { accent: "blue", banner: "aurora", ring: "spin", frame: "none", font: "sans", cards: "solid", corners: "round", emoji: "", status: "", pins: ["all"], hide: [], about: "", links: [] };
  const PARTS = [
    ["about", "#pAbout", ["About", "О себе", "Про себе"], ["Your text and links", "Ваш текст и ссылки", "Ваш текст і посилання"]],
    ["stats", "#pStats", ["Numbers", "Цифры", "Цифри"], ["Repos, followers, years on GitHub", "Репозитории, подписчики, годы на GitHub", "Репозиторії, підписники, роки на GitHub"]],
    ["activity", ".pic--act", ["Activity", "Активность", "Активність"], ["The 90-day grid and streaks", "Сетка за 90 дней и серии", "Сітка за 90 днів і серії"]],
    ["langs", ".pic--langs", ["Languages", "Языки", "Мови"], ["What you write in", "На чём вы пишете", "Якими мовами ви пишете"]],
    ["time", ".pic--time", ["Coding hours", "Время работы", "Час роботи"], ["When you usually code", "Когда вы обычно пишете код", "Коли ви зазвичай пишете код"]],
    ["repos", ".pic--repos", ["Repositories", "Репозитории", "Репозиторії"], ["Your top repositories tab", "Вкладка с лучшими репозиториями", "Вкладка з найкращими репозиторіями"]],
    ["site", ".fact--site", ["Website link", "Ссылка на сайт", "Посилання на сайт"], ["The website from your GitHub profile, under your name", "Сайт из вашего профиля GitHub, под ником", "Сайт із вашого профілю GitHub, під ніком"]],
    ["badges", ".pic--badges", ["Badges", "Значки", "Значки"], ["Badges and the one next to your name", "Значки и значок рядом с именем", "Значки й значок поруч з ім’ям"]],
  ];

  // Settings are split into short groups, listed on the left
  const GROUPS = [
    ["look", ["Look", "Внешний вид", "Вигляд"], ["Colours, avatar and cards. Everyone who opens your profile sees it like this.", "Цвета, аватар и карточки. Так ваш профиль увидят все, кто его откроет.", "Кольори, аватар і картки. Так ваш профіль побачать усі, хто його відкриє."], '<circle cx="12" cy="12" r="9"/><path d="M12 3a4.5 4.5 0 0 0 0 9 4.5 4.5 0 0 1 0 9"/>'],
    ["head", ["Header", "Шапка", "Шапка"], ["The picture behind your name, your status and badges.", "Картинка над именем, статус и значки.", "Картинка над іменем, статус і значки."], '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 13l5-4 4 3 3-2 6 4"/>'],
    ["about", ["About you", "О себе", "Про себе"], ["Shown first on the Overview tab.", "Показывается первым во вкладке «Обзор».", "Показується першим у вкладці «Огляд»."], '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'],
    ["guests", ["Visitors", "Для гостей", "Для гостей"], ["Choose what other people see. Hidden parts stay visible to you, marked as private.", "Выберите, что видят другие. Скрытое вы по-прежнему видите сами, с пометкой.", "Виберіть, що бачать інші. Приховане ви й далі бачите самі, з позначкою."], '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'],
    ["account", ["Account", "Аккаунт", "Акаунт"], ["", "", ""], '<path d="M15 12H4M8 8l-4 4 4 4"/><path d="M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"/>'],
  ];
  const hashGroup = () => { const [t, g] = location.hash.slice(1).split("/"); return t === "settings" && GROUPS.some(([k]) => k === g) ? g : ""; };
  let group = hashGroup() || "look";

  const me = $("#me"), card = $(".me__card"), panel = $("#lookPanel");
  let login = "", saved = { ...DEF }, draft = null;
  const cache = {};

  /* ---------- show a look ---------- */
  function drawFrame(kind) {
    const k = window.rcFrames && window.rcFrames.has(kind) ? kind : "none", box = $(".me__avatar", card);
    if (card.dataset.frame === k) return;
    card.dataset.frame = k;
    box.querySelectorAll(".fr").forEach((x) => x.remove());
    if (k === "none") return;
    const f = window.rcFrames.html(k);
    box.insertAdjacentHTML("afterbegin", f.back); box.insertAdjacentHTML("beforeend", f.front);
  }
  function apply(look) {
    const L = modern({ ...DEF, ...(look || {}) });
    me.style.setProperty("--acc", ACCENTS[L.accent] || ACCENTS.blue);
    me.dataset.accent = L.accent;
    card.dataset.banner = L.banner;
    card.dataset.ring = L.ring; drawFrame(L.frame);
    me.dataset.font = L.font; me.dataset.cards = L.cards; me.dataset.corners = L.corners;
    // the drawn background
    const sc = $(".scene", card), want = window.rcScenes && window.rcScenes[L.banner] ? L.banner : "";
    if (sc && sc.dataset.kind !== want) sc.remove();
    if (want && !$(".scene", card)) { card.insertAdjacentHTML("afterbegin", window.rcScenes[want]()); $(".scene", card).dataset.kind = want; }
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
      if (k === "site") { el.classList.toggle("is-pubhidden", off && !mine); el.classList.toggle("is-guestoff", off && mine); el.title = off && mine ? T("Hidden from visitors", "Скрыто от гостей", "Приховано від гостей") : ""; return; }
      el.classList.toggle("is-pubhidden", off && !mine);
      el.classList.toggle("is-private", off && mine);
      el.dataset.private = T("🔒 hidden from visitors", "🔒 скрыто от гостей", "🔒 приховано від гостей");
    });
    const rb = $('[data-go="repos"]');
    if (rb) { rb.hidden = hide.includes("repos") && !mine; if (rb.hidden && window.rcTabs) window.rcTabs.refresh(); }
    // badges as small icons next to the name; hover or tap shows what each one is
    const got = (window.rcProfile.badges || []).filter((x) => x.got);
    const pins = Array.isArray(L.pins) ? L.pins : ["all"];
    const shown = hide.includes("badges") && !mine ? [] : pins.includes("all") ? got : got.filter((x) => pins.includes(x.id));
    let row = $("#pBadgeRow");
    if (!row) { row = document.createElement("span"); row.id = "pBadgeRow"; row.className = "me__badges"; $("#pName").after(row); }
    row.innerHTML = shown.map((x, i) => `<button type="button" class="mb" style="--i:${i}" aria-label="${escH(T(...x.name))}"><span aria-hidden="true">${x.ico}</span><span class="mb__tip" role="tooltip"><b>${escH(T(...x.name))}</b>${escH(T(...x.why))}</span></button>`).join("");
    row.hidden = !shown.length;
  }

  async function lookOf(who) {
    const k = who.toLowerCase();
    if (cache[k]) return cache[k];
    try {
      const r = await fetch(`${auth.api}/prefs?u=${encodeURIComponent(k)}`);
      const j = r.ok ? await r.json() : {};
      return (cache[k] = modern({ ...DEF, ...(j.look || {}) }));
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
    const clean = draft && same(draft, saved);
    saved = look;
    if (clean) draft = { ...saved };
    apply(draft || saved);
    if (draft && !panel.hidden) draw();
    window.rcProfile.redraw();
  }
  document.addEventListener("rc:profile", (e) => onProfile(e.detail));
  // the badge list arrives after the stats, so redraw the pin then
  document.addEventListener("rc:badges", () => { apply(draft || saved); if (draft) draw(); });

  /* ---------- the editor ---------- */
  function draw() {
    const d = draft;
    const got = (window.rcProfile.badges || []).filter((b) => b.got);
    const name = ($("#pName").textContent || login).trim(), ava = $("#pAvatar").currentSrc || $("#pAvatar").src;
    const pv = (k) => { const f = k === "none" ? { back: "", front: "" } : window.rcFrames.html(k); return `${f.back}<img src="${escH(ava)}" alt="">${f.front}`; };
    panel.innerHTML = `
      <div class="look__head"><h2 id="lkH"></h2><p id="lkP"></p></div>
      <div class="look__grid">
        <fieldset class="look__f" data-g="look">
          <legend>${T("Accent", "Акцент", "Акцент")}</legend>
          <div class="look__sw">${Object.entries(ACCENTS).map(([k, c]) => `<button type="button" class="sw${d.accent === k ? " is-on" : ""}" data-accent="${k}" style="--c:${c}" aria-label="${k}" aria-pressed="${d.accent === k}"></button>`).join("")}</div>
        </fieldset>
        <fieldset class="look__f" data-g="look">
          <legend>${T("Avatar frame", "Рамка аватара", "Рамка аватара")}</legend>
          <div class="look__frames">${FRAMES.map(([k, n]) => `<button type="button" class="frm${d.frame === k ? " is-on" : ""}" data-frame="${k}" aria-pressed="${d.frame === k}"><i class="frm__pv" data-frame="${k}">${pv(k)}</i><span>${T(...n)}</span></button>`).join("")}</div>
        </fieldset>
        <fieldset class="look__f look__f--ring" data-g="look">
          <legend>${T("Avatar ring", "Обводка аватара", "Обводка аватара")}</legend>
          <div class="look__chips">${RINGS.map(([k, n]) => `<button type="button" class="chip${d.ring === k ? " is-on" : ""}" data-ring="${k}" aria-pressed="${d.ring === k}"><i class="ring-pv ring-pv--${k}"></i>${T(...n)}</button>`).join("")}</div>
        </fieldset>
        <fieldset class="look__f" data-g="look">
          <legend>${T("Name font", "Шрифт имени", "Шрифт імені")}</legend>
          <div class="look__fonts">${FONTS.map(([k, n]) => `<button type="button" class="fnt${d.font === k ? " is-on" : ""}" data-font="${k}" aria-pressed="${d.font === k}"><b>${escH(name)}</b><small>${T(...n)}</small></button>`).join("")}</div>
        </fieldset>
        <fieldset class="look__f" data-g="look">
          <legend>${T("Cards and corners", "Карточки и углы", "Картки й кути")}</legend>
          <div class="lkt lkt--cards" role="group" aria-label="${T("Cards", "Карточки", "Картки")}">${CARDS.map(([k, n, x]) => `<button type="button" class="lkt__b" data-cards="${k}" aria-pressed="${d.cards === k}"><span class="lkt__pic"><i class="lkt__card lkt__card--${k}"><u></u><s></s><s></s></i></span><b>${T(...n)}</b><small>${T(...x)}</small></button>`).join("")}</div>
          <div class="lkt lkt--corners" role="group" aria-label="${T("Corners", "Углы", "Кути")}">${CORNERS.map(([k, n]) => `<button type="button" class="lkt__b" data-corners="${k}" aria-pressed="${d.corners === k}"><i class="lkt__cn lkt__cn--${k}"></i><b>${T(...n)}</b></button>`).join("")}</div>
        </fieldset>
        <fieldset class="look__f look__f--wide" data-g="head">
          <legend>${T("Header background", "Фон шапки", "Тло шапки")}</legend>
          <div class="look__banners">${BANNERS.map(([k, n]) => `<button type="button" class="bn${d.banner === k ? " is-on" : ""}" data-banner="${k}" aria-pressed="${d.banner === k}">${k !== "plain" && window.rcSceneThumb ? `<img class="bn__pv" data-thumb="${k}" src="${window.rcSceneThumb(k, ACCENTS[d.accent] || ACCENTS.blue)}" alt="">` : `<span class="bn__pv" data-banner="${k}"></span>`}<b>${T(...n)}</b></button>`).join("")}</div>
        </fieldset>
        <fieldset class="look__f look__f--wide" data-g="head">
          <legend>${T("Status", "Статус", "Статус")}</legend>
          <div class="look__status">
            <input class="look__emo" id="lkEmo" maxlength="8" value="${escH(d.emoji)}" placeholder="🙂" aria-label="${T("Emoji", "Эмодзи", "Емодзі")}">
            <input class="look__txt" id="lkTxt" maxlength="80" value="${escH(d.status)}" placeholder="${T("Working on ReiCod 0.5", "Делаю ReiCod 0.5", "Роблю ReiCod 0.5")}" aria-label="${T("Status", "Статус", "Статус")}">
            <span class="look__cnt" id="lkCnt">${d.status.length}/80</span>
          </div>
          <div class="look__emoji">${EMOJI.map((e) => `<button type="button" data-emo="${e}">${e}</button>`).join("")}<button type="button" data-emo="" class="look__clr">${T("none", "без", "без")}</button></div>
        </fieldset>
        <fieldset class="look__f look__f--wide" data-g="about">
          <legend>${T("About you", "О себе", "Про себе")}</legend>
          <textarea class="look__about" id="lkAbout" maxlength="500" rows="4" placeholder="${T("A few lines: what you build, what you like, where to find you.", "Пара строк: что вы делаете, что любите, где вас найти.", "Кілька рядків: що ви робите, що любите, де вас знайти.")}">${escH(d.about || "")}</textarea>
          <div class="look__aboutfoot"><span></span><span class="look__cnt" id="lkAboutCnt">${(d.about || "").length}/500</span></div>
          <div class="look__links">${[0, 1, 2].map((i) => `<input type="url" inputmode="url" data-link="${i}" maxlength="200" value="${escH((d.links || [])[i] || "")}" placeholder="${["https://your.site", "https://t.me/you", "https://…"][i]}" aria-label="${T(`Link ${i + 1}`, `Ссылка ${i + 1}`, `Посилання ${i + 1}`)}">`).join("")}</div>
        </fieldset>
        <fieldset class="look__f look__f--wide" data-g="guests">
          <legend>${T("What visitors see", "Что видят гости", "Що бачать гості")}</legend>
          <div class="look__vis">${PARTS.map(([k, , n, why]) => `<label class="tg"><input type="checkbox" data-vis="${k}" ${(d.hide || []).includes(k) ? "" : "checked"}><span class="tg__sw" aria-hidden="true"></span><span class="tg__t"><b>${T(...n)}</b><small>${T(...why)}</small></span></label>`).join("")}</div>
        </fieldset>
        <fieldset class="look__f look__f--wide" data-g="head">
          <legend>${T("Badges next to your name", "Значки возле ника", "Значки біля ніка")}</legend>
          <div class="look__chips">
            <button type="button" class="chip${(d.pins || []).includes("all") ? " is-on" : ""}" data-pins="all" aria-pressed="${(d.pins || []).includes("all")}">${T("All I have", "Все полученные", "Усі отримані")}</button>
            ${got.map((b) => { const on = !(d.pins || []).includes("all") && (d.pins || []).includes(b.id); return `<button type="button" class="chip${on ? " is-on" : ""}" data-pins="${b.id}" aria-pressed="${on}" title="${escH(T(...b.why))}"><span>${b.ico}</span>${escH(T(...b.name))}</button>`; }).join("")}
            <button type="button" class="chip${!(d.pins || []).length ? " is-on" : ""}" data-pins="" aria-pressed="${!(d.pins || []).length}">${T("None", "Без значков", "Без значків")}</button>
            ${got.length ? "" : `<span class="look__hint">${T("No badges yet: see the Overview tab for how to get them.", "Значков пока нет: как их получить, видно во вкладке «Обзор».", "Значків поки немає: як їх отримати, видно у вкладці «Огляд».")}</span>`}
          </div>
        </fieldset>
      </div>
      <button class="look__reset" type="button" data-act="reset" data-g="look">${T("Back to the default look", "Вернуть оформление по умолчанию", "Повернути типове оформлення")}</button>
      <div class="look__foot" id="lkFoot">
        <span class="look__msg" id="lkMsg" role="status"></span>
        <button class="btn btn--ghost btn--sm" type="button" data-act="cancel">${T("Undo changes", "Отменить изменения", "Скасувати зміни")}</button>
        <button class="btn btn--primary btn--sm" type="button" data-act="save"><span>${T("Save", "Сохранить", "Зберегти")}</span></button>
      </div>`;
    showGroup(group);
  }

  function showGroup(g) {
    group = g;
    const G = GROUPS.find(([k]) => k === g);
    $("#setNav").innerHTML = GROUPS.map(([k, n, , ico]) => `<button type="button" data-group="${k}"${k === g ? ' aria-current="true"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ico}</g></svg><span>${T(...n)}</span></button>`).join("");
    $("#lkH").textContent = T(...G[1]); $("#lkP").textContent = T(...G[2]);
    panel.classList.toggle("is-bare", g === "account");
    panel.querySelectorAll("[data-g]").forEach((el) => { el.hidden = el.dataset.g !== g; });
    $("#setAcc").hidden = g !== "account";
    bar();
  }
  $("#setNav").addEventListener("click", (e) => {
    const b = e.target.closest("[data-group]"); if (!b || !draft) return;
    showGroup(b.dataset.group);
    const on = $("#setNav [aria-current]"); on.focus({ preventScroll: true });
    if (on.parentElement.scrollWidth > on.parentElement.clientWidth) on.parentElement.scrollLeft = on.offsetLeft - 20;
    history.replaceState(null, "", `${location.pathname}${location.search}#settings${group === "look" ? "" : `/${group}`}`);
  });

  // the Save bar shows up only when something has changed
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function bar(keep) {
    const f = $("#lkFoot"); if (!f) return;
    const on = !!draft && !same(draft, saved);
    f.classList.toggle("is-on", on || !!keep);
    f.querySelectorAll("button").forEach((b) => { b.hidden = !on; });
    if (on && !$("#lkMsg").className.includes("is-err")) { $("#lkMsg").className = "look__msg"; $("#lkMsg").textContent = T("You have unsaved changes", "Есть несохранённые изменения", "Є незбережені зміни"); }
  }

  let closeT = 0;
  function open() {
    clearTimeout(closeT);
    if (!draft) draft = { ...saved };
    draw();
    panel.hidden = false;
    panel.classList.remove("is-closing");

  }
  function close(revert = true) {
    if (panel.hidden) return;
    if (revert) { draft = null; apply(saved); }
    panel.classList.add("is-closing");
    closeT = setTimeout(() => { panel.hidden = true; panel.classList.remove("is-closing"); }, 260);
  }
  // the Settings tab opens and closes it (profile-tabs.js)
  // save a few fields straight away (pinned repos, shown notes), keeping the rest as saved
  async function patch(fields) {
    const before = saved;
    saved = { ...saved, ...fields }; if (draft) draft = { ...draft, ...fields };
    apply(draft || saved); window.rcProfile.redraw();
    try {
      const r = await fetch(`${auth.api}/prefs`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.token()}` }, body: JSON.stringify({ look: saved }) });
      if (r.status === 401) { auth.signOut(); return; }
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json(); saved = cache[login.toLowerCase()] = modern({ ...DEF, ...(j.look || saved) });
    } catch {
      saved = before; if (draft) draft = { ...draft, ...Object.fromEntries(Object.keys(fields).map((k) => [k, before[k]])) };
      apply(draft || saved); window.rcProfile.redraw();
      toast(T("Couldn't save. Try again.", "Не сохранилось. Попробуйте ещё раз.", "Не збереглося. Спробуйте ще раз."));
    }
  }
  function toast(text) {
    let t = $("#rcToast");
    if (!t) { t = document.createElement("div"); t.id = "rcToast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = text; t.classList.add("is-on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("is-on"), 2600);
  }
  window.rcLook = { accents: ACCENTS, open, close, patch, get: () => draft || saved, dirty: () => !!draft && !same(draft, saved) };

  const set = (k, v) => { draft[k] = v; apply(draft); $("#lkMsg").className = "look__msg"; bar(); };
  panel.addEventListener("click", async (e) => {
    const t = e.target.closest("button"); if (!t || !draft) return;
    const pick = (attr, key) => {
      if (!(attr in t.dataset)) return false;
      set(key, t.dataset[attr]);
      t.parentElement.querySelectorAll(`[data-${attr}]`).forEach((b) => { b.classList.toggle("is-on", b === t); b.setAttribute("aria-pressed", String(b === t)); });
      return true;
    };
    if (pick("accent", "accent")) { $$("[data-thumb]", t.closest(".look") || document).forEach((x) => { x.src = window.rcSceneThumb(x.dataset.thumb, ACCENTS[draft.accent]); }); return; }
    if ( pick("banner", "banner") || pick("ring", "ring") || pick("frame", "frame") || pick("font", "font") || pick("cards", "cards") || pick("corners", "corners")) return;
    if ("pins" in t.dataset) {
      const v = t.dataset.pins;
      let pins = (draft.pins || []).filter((x) => x !== "all");
      if (v === "all") pins = ["all"];
      else if (v === "") pins = [];
      else pins = pins.includes(v) ? pins.filter((x) => x !== v) : [...pins, v];
      set("pins", pins); draw(); return;
    }
    if ("emo" in t.dataset) { set("emoji", t.dataset.emo); $("#lkEmo").value = t.dataset.emo; return; }
    const act = t.dataset.act;
    if (act === "cancel") { draft = { ...saved }; apply(draft); draw(); }
    // only the look: the status, texts and hidden parts stay
    if (act === "reset") { ["accent", "ring", "frame", "font", "cards", "corners"].forEach((k) => { draft[k] = DEF[k]; }); apply(draft); draw(); }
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
      saved = cache[login.toLowerCase()] = modern({ ...DEF, ...(j.look || draft) });
      msg.classList.add("is-ok"); msg.textContent = T("Saved", "Сохранено", "Збережено");
      draft = { ...saved }; apply(saved); window.rcProfile.redraw();
      bar(true);
      clearTimeout(save._t); save._t = setTimeout(() => bar(), 2200);
    } catch {
      msg.classList.add("is-err"); msg.textContent = T("Couldn't save. Try again.", "Не сохранилось. Попробуйте ещё раз.", "Не збереглося. Спробуйте ще раз.");
    } finally { b.disabled = false; }
  }
  document.addEventListener("rc:lang", () => { if (draft && !panel.hidden) draw(); });
  // the profile may have been drawn before this file loaded
  if (window.rcProfile.current()) onProfile(window.rcProfile.current());
})();
