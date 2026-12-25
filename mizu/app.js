(() => {
  "use strict";

  const REPO = "senzukisu/mizu";
  const FALLBACK = { tag: "v0.4.4", date: "2026-12-25T00:45:13Z", setup: "MizuSetup-0.4.4.exe", setupSize: 12821504, zip: "Mizu-0.4.4-portable-x64.zip" };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // translation helper: T("english", "русский"); the Russian strings for the page itself live in i18n.js
  const T = (en, ru) => (window.mizuLang ? window.mizuLang.t(en, ru) : en);
  const ruOn = () => document.documentElement.lang === "ru";
  const mb = (b) => (ruOn() ? `${(b / 1048576).toFixed(1).replace(".", ",")} МБ` : `${(b / 1048576).toFixed(1)} MB`);

  /* ---------- theme ---------- */
  const themeBtn = $("#themeBtn");
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    themeBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${t === "dark" ? "sun" : "moon"}"/></svg>`;
    themeBtn.setAttribute("aria-label", t === "dark" ? T("Switch to light theme", "Включить светлую тему") : T("Switch to dark theme", "Включить тёмную тему"));
    document.querySelector('meta[name="theme-color"]').content = t === "dark" ? "#0d1420" : "#f4f8ff";
    store.set("mizu-theme", t);
  }
  setTheme(store.get("mizu-theme") || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
  themeBtn.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

  /* ---------- nav ---------- */
  const nav = $("#nav");
  const burger = $("#burger");
  let lastY = 0, travel = 0; // distance scrolled in one direction, so small scrolls don't make the nav flicker
  addEventListener("scroll", () => {
    const y = scrollY, dy = y - lastY;
    nav.classList.toggle("is-solid", y > 30);
    travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy;
    if (y < 400 || travel < -40 || nav.classList.contains("is-open")) nav.classList.remove("is-hidden");
    else if (travel > 60) nav.classList.add("is-hidden");
    lastY = y;
    $("#toTop").classList.toggle("is-on", y > innerHeight);
  }, { passive: true });
  const setMenu = (open) => { nav.classList.toggle("is-open", open); burger.setAttribute("aria-expanded", String(open)); };
  burger.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  $$(".nav__links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") { setMenu(false); closeLightbox(); } });
  $("#toTop").addEventListener("click", () => scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }));

  // the site has several pages now: mark the one we're on (the nav pill slides between pages)
  const page = document.body.dataset.page || "home";
  $$("[data-page-link]").forEach((a) => {
    const on = a.dataset.pageLink === page && !(page === "download" && a.closest(".nav__links") && !a.getAttribute("href").includes("#"));
    a.classList.toggle("is-current", on);
    if (on) a.setAttribute("aria-current", "page");
  });

  /* ---------- reveal ---------- */
  const io = "IntersectionObserver" in window ? new IntersectionObserver((en) => en.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
  }), { threshold: 0.01, rootMargin: "0px 0px 8% 0px" }) : null;
  $$(".reveal").forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 45}ms`; io ? io.observe(el) : el.classList.add("is-visible"); });

  /* ---------- water: layered waves + bubbles ---------- */
  function water() {
    const cv = $("#water");
    const ctx = cv.getContext("2d");
    let w, h, dpr, bubbles = [], t = 0, visible = true, mouseX = 0.5;
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.width = cv.offsetWidth * dpr;
      h = cv.height = cv.offsetHeight * dpr;
      bubbles = Array.from({ length: Math.min(40, Math.floor(w / 40)) }, () => newBubble(true));
    };
    const newBubble = (anywhere) => ({
      x: Math.random() * w, y: anywhere ? Math.random() * h : h + 20,
      r: (1.5 + Math.random() * 4) * dpr, s: (0.2 + Math.random() * 0.6) * dpr, p: Math.random() * 6.28,
    });
    resize();
    addEventListener("resize", resize);
    addEventListener("pointermove", (e) => { mouseX = e.clientX / innerWidth; }, { passive: true });
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(cv);
    const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
    const frame = () => {
      if (visible) {
        t += 0.012;
        ctx.clearRect(0, 0, w, h);
        const colors = [css("--water-b"), css("--water-a")];
        for (let layer = 0; layer < 2; layer++) {
          const base = h * (0.86 + layer * 0.05);
          const amp = (12 + layer * 8) * dpr;
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += 8 * dpr) {
            const k = x / w;
            const y = base + Math.sin(k * 6 + t * (1.4 - layer * 0.4) + layer) * amp + Math.sin(k * 13 - t * 1.1) * amp * 0.3 + (mouseX - 0.5) * 18 * dpr * Math.sin(k * 3.14);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          // fade each wave into the page background towards the bottom
          const g = ctx.createLinearGradient(0, base - amp, 0, h);
          g.addColorStop(0, colors[layer]);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fill();
        }
        ctx.fillStyle = css("--water-b");
        ctx.strokeStyle = css("--water-a");
        for (const b of bubbles) {
          b.y -= b.s; b.p += 0.03; b.x += Math.sin(b.p) * 0.3 * dpr;
          if (b.y < -10) Object.assign(b, newBubble(false));
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.28); ctx.fill(); ctx.stroke();
        }
      }
      requestAnimationFrame(frame);
    };
    frame();
  }
  if (!reduced && $("#water")) water();

  /* ---------- click ripples ---------- */
  if (!reduced) {
    addEventListener("pointerdown", (e) => {
      if (e.target.closest("a, button, input, summary, .frame")) return;
      const r = document.createElement("span");
      r.className = "ripple";
      r.style.left = `${e.clientX}px`;
      r.style.top = `${e.clientY}px`;
      document.body.appendChild(r);
      r.addEventListener("animationend", () => r.remove());
    });
  }
  // the drop does a little splash
  $("#drop img")?.addEventListener("click", () => {
    const d = $("#drop");
    d.animate([{ transform: "scale(1)" }, { transform: "scale(.86, 1.12)" }, { transform: "scale(1.08, .92)" }, { transform: "scale(1)" }], { duration: 600, easing: "ease-out" });
  });

  /* ---------- tour (screenshots) ---------- */
  const tabs = $$(".tour__tabs button");
  const shot = $("#shot");
  const cap = $("#shotCap");
  const bar = $("#shotProgress");
  let cur = 0, timer = null, start = 0;
  // some screenshots exist in Russian too
  const shotOf = (b) => (ruOn() && b.dataset.ru) || b.dataset.shot;
  function localShots() {
    $$("img[data-ru]").forEach((im) => {
      im.dataset.en ||= im.getAttribute("src").match(/assets\/(.+)-\d+\.webp/)[1];
      const n = ruOn() ? im.dataset.ru : im.dataset.en;
      if (im.src.includes(`/${n}-1600.`)) return;
      im.srcset = `assets/${n}-800.webp 800w, assets/${n}-1600.webp 1600w`; im.src = `assets/${n}-1600.webp`;
    });
    if (shot && tabs.length && !shot.src.includes(`/${shotOf(tabs[cur])}-1600.`)) { const n = shotOf(tabs[cur]); shot.srcset = `assets/${n}-800.webp 800w, assets/${n}-1600.webp 1600w`; shot.src = `assets/${n}-1600.webp`; }
  }
  const DUR = 6000;
  function show(i, user) {
    cur = (i + tabs.length) % tabs.length;
    tabs.forEach((b, k) => b.setAttribute("aria-selected", String(k === cur)));
    const name = shotOf(tabs[cur]);
    shot.classList.add("is-fading");
    setTimeout(() => {
      shot.srcset = `assets/${name}-800.webp 800w, assets/${name}-1600.webp 1600w`;
      shot.src = `assets/${name}-1600.webp`;
      shot.alt = `Mizu: ${tabs[cur].textContent}`;
      cap.textContent = tabs[cur].dataset.cap;
      shot.onload = () => shot.classList.remove("is-fading");
      if (shot.complete) shot.classList.remove("is-fading");
    }, reduced ? 0 : 250);
    start = performance.now();
    if (user) clearInterval(timer), timer = null, bar.style.width = "0";
  }
  tabs.forEach((b, i) => b.addEventListener("click", () => show(i, true)));
  localShots();
  // preload the other shots
  tabs.forEach((b) => { const im = new Image(); im.src = `assets/${shotOf(b)}-${innerWidth > 900 ? 1600 : 800}.webp`; });
  if (!reduced && $("#frame")) {
    let tourVisible = false;
    new IntersectionObserver((e) => { tourVisible = e[0].isIntersecting; start = performance.now(); }).observe($("#frame"));
    timer = setInterval(() => {
      if (!tourVisible) return;
      const p = (performance.now() - start) / DUR;
      bar.style.width = `${Math.min(p, 1) * 100}%`;
      if (p >= 1) show(cur + 1);
    }, 50);
  }
  // tilt
  const frame = $("#frame");
  if (frame && !reduced && matchMedia("(hover: hover)").matches) {
    frame.addEventListener("mousemove", (e) => {
      const r = frame.getBoundingClientRect();
      frame.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 4}deg`);
      frame.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 4}deg`);
    });
    frame.addEventListener("mouseleave", () => { frame.style.setProperty("--rx", "0deg"); frame.style.setProperty("--ry", "0deg"); });
  }
  // lightbox
  const lb = $("#lightbox");
  function closeLightbox() { lb.hidden = true; }
  frame?.addEventListener("click", () => { $("#lightboxImg").src = shot.src.replace("-800", "-1600"); $("#lightboxImg").alt = shot.alt; lb.hidden = false; $("#lightboxClose").focus(); });
  lb.addEventListener("click", (e) => { if (e.target !== $("#lightboxImg")) closeLightbox(); });

  /* ---------- cards: light follows the cursor ---------- */
  $$(".card, .explore__card").forEach((c) => c.addEventListener("mousemove", (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
    c.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
  }));

  /* ---------- home: promo video ---------- */
  const promo = $("#promoVid");
  if (promo) {
    const box = $("#promoBox");
    const play = () => { box.classList.add("is-on"); promo.controls = true; promo.play().catch(() => {}); promo.focus({ preventScroll: true }); };
    $("#promoPlay").addEventListener("click", play);
    $("#promoLink").addEventListener("click", (e) => {
      e.preventDefault();
      box.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      play();
    });
    // back to the poster when it's over
    promo.addEventListener("ended", () => { if (document.fullscreenElement) document.exitFullscreen(); promo.controls = false; promo.load(); box.classList.remove("is-on"); });
  }

  /* ---------- home: try a layout and an accent on the little window ---------- */
  const win = $("#win");
  if (win) {
    const pick = (box, fn) => box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      box.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      fn(b);
    });
    pick($("#try"), (b) => { win.dataset.lay = b.dataset.lay; });
    pick($("#tryCol"), (b) => { win.style.setProperty("--ac", b.style.getPropertyValue("--c")); });
  }

  /* ---------- "trackers" counter (a playful estimate) ---------- */
  let blocked = 0;
  const blockedEl = $("#blocked");
  const tick = () => {
    if (!blockedEl) return;
    blocked += 1 + Math.floor(Math.random() * 3);
    blockedEl.textContent = blocked.toLocaleString(ruOn() ? "ru-RU" : "en-US");
    setTimeout(tick, 900 + Math.random() * 1600);
  };
  if ("IntersectionObserver" in window) {
    const sIo = new IntersectionObserver((e) => { if (e[0].isIntersecting) { sIo.disconnect(); blocked = Math.floor(performance.now() / 1500); tick(); } });
    if ($(".shield")) sIo.observe($(".shield"));
  } else tick();

  /* ---------- latest release ---------- */
  function md(src) {
    const inline = (s) => esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a class="link" href="$2" target="_blank" rel="noopener">$1</a>');
    let out = "", inList = false;
    for (const raw of src.split(/\r?\n/)) {
      const line = raw.trimEnd();
      const li = line.match(/^\s*[-*]\s+(.*)/);
      if (/^ {2,}\S/.test(raw) && !li && inList) { out = out.replace(/<\/li>$/, ` ${inline(line.trim())}</li>`); continue; }
      if (li) { if (!inList) { out += "<ul>"; inList = true; } out += `<li>${inline(li[1])}</li>`; continue; }
      if (inList) { out += "</ul>"; inList = false; }
      const h = line.match(/^(#{1,4})\s+(.*)/);
      if (h) { out += `<h${h[1].length > 2 ? 4 : 3}>${inline(h[2])}</h${h[1].length > 2 ? 4 : 3}>`; continue; }
      if (line.trim()) out += `<p>${inline(line)}</p>`;
    }
    if (inList) out += "</ul>";
    return out;
  }

  let lastRel = null, relOk = true, ruNotes = "";
  // the changelog has a Russian copy in the repository; without it the English notes stay
  let ruAsked = false;
  async function loadRuNotes() {
    if (ruAsked || !ruOn() || !lastRel || !$("#release")) return;
    ruAsked = true;
    try {
      const res = await fetch(`https://raw.githubusercontent.com/${REPO}/main/docs/ru/CHANGELOG.md`);
      if (!res.ok) return;
      const part = (await res.text()).split(/^## /m).find((x) => x.startsWith(`[${lastRel.tag.replace(/^v/, "")}]`));
      if (part) { ruNotes = part.slice(part.indexOf("\n") + 1).trim(); if (ruOn()) renderRelease(lastRel, lastRel.body || ""); }
    } catch { ruAsked = false; }
  }
  function applyDownloads(r) {
    lastRel = r;
    const base = `https://github.com/${REPO}/releases/download/${r.tag}/`;
    if (r.setup) ["#dlMain", "#dlFinal"].forEach((id) => { if ($(id)) $(id).href = base + r.setup; });
    if (r.zip && $("#dlPortable")) $("#dlPortable").href = base + r.zip;
    if ($("#setupName")) $("#setupName").textContent = r.setup || "MizuSetup.exe";
    if ($("#dlMeta")) $("#dlMeta").textContent = `${r.tag}${r.setupSize ? ` · ${mb(r.setupSize)}` : ""} · ${T("Windows 10 & 11 · free · open source", "Windows 10 и 11 · бесплатно · открытый код")}`;
  }

  function renderRelease(r, body) {
    if (!$("#release")) return;
    if (ruOn() && ruNotes) body = ruNotes; else loadRuNotes();
    const date = new Date(r.date).toLocaleDateString(ruOn() ? "ru-RU" : "en-US", { year: "numeric", month: "long", day: "numeric" });
    $("#relHead").textContent = relOk
      ? T("Latest release notes, straight from GitHub.", ruNotes ? "Что изменилось в последней версии, прямо с GitHub." : "Свежие заметки к релизу прямо с GitHub. Они на английском.")
      : T("GitHub didn't answer, so here's the short version.", "GitHub не ответил, так что вот короткая версия.");
    $("#release").innerHTML = `
      <div class="release__top"><span class="release__tag">${esc(r.tag)}</span><span class="release__date">${esc(date)}</span></div>
      <div class="release__body" id="relBody">${body ? md(body) : `<p>${T("No notes for this one.", "Для этого релиза заметок нет.")}</p>`}</div>
      <button class="release__more" id="relMore" type="button">${T("Show everything", "Показать всё")}</button>
      <p><a class="link" href="https://github.com/${REPO}/releases" target="_blank" rel="noopener">${T("All releases →", "Все релизы →")}</a></p>`;
    const b = $("#relBody"), more = $("#relMore");
    requestAnimationFrame(() => { if (b.scrollHeight <= b.clientHeight + 4) { b.classList.add("is-open"); more.remove(); } });
    more.addEventListener("click", () => { const o = b.classList.toggle("is-open"); more.textContent = o ? T("Show less", "Свернуть") : T("Show everything", "Показать всё"); });
  }

  async function loadRelease() {
    const cached = store.get("mizu-release");
    let data = cached && Date.now() - cached.at < 30 * 60 * 1000 ? cached.data : null;
    try {
      if (!data) {
        const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
        if (!res.ok) throw new Error(res.status);
        const j = await res.json();
        const setup = j.assets.find((a) => /setup.*\.exe$/i.test(a.name));
        const zip = j.assets.find((a) => /portable.*\.zip$/i.test(a.name));
        data = { tag: j.tag_name, date: j.published_at, body: j.body || "", setup: setup?.name, setupSize: setup?.size, zip: zip?.name };
        store.set("mizu-release", { at: Date.now(), data });
      }
      applyDownloads(data);
      renderRelease(data, data.body);
    } catch {
      relOk = false;
      applyDownloads(FALLBACK);
      renderRelease(FALLBACK, "");
    }
  }
  loadRelease();

  /* ---------- quick commands: a small working copy ---------- */
  const demo = $("#demo"), cmdIn = $("#cmdIn"), cmdList = $("#cmdList"), cmdSay = $("#cmdSay");
  let cmdAt = 0, cmdSaid = null;
  const flip = (c) => demo.classList.toggle(c);
  const CMDS = [
    { n: "darksite", t: ["Dark version of this site", "Тёмная версия этого сайта"], w: "night page ночь затемнить темный", run: () => (flip("is-dark") ? ["The shop has no dark theme. Now it does.", "У магазина нет тёмной темы. Теперь есть."] : ["Back to blinding white.", "Снова ослепительно белый."]) },
    { n: "block", t: ["Hide an element on this page", "Скрыть элемент на этой странице"], w: "ad banner hide реклама баннер убрать", run: () => (flip("is-noad") ? ["The banner is gone, and it won't be back.", "Баннера больше нет, и он не вернётся."] : ["Fine, here's the banner again. Just for the demo.", "Ладно, вот баннер снова. Только для примера."]) },
    { n: "mute", t: ["Mute all tabs", "Выключить звук во всех вкладках"], w: "sound silence звук тихо заглушить", run: () => (flip("is-mute") ? ["Quiet in every tab.", "Во всех вкладках тихо."] : ["The radio is back on.", "Радио снова играет."]) },
    { n: "copy", t: ["Copy a clean link to this page", "Скопировать чистую ссылку на страницу"], w: "url share ссылка адрес", run: () => (demo.classList.add("is-clean"), ["The tracking tail is cut off. Nothing was really copied here.", "Хвост слежки отрезан. На этой странице ничего не копируется по-настоящему."]) },
    { n: "split", t: ["Split the screen with a new tab", "Разделить экран с новой вкладкой"], w: "side рядом две", run: () => (flip("is-split") ? ["Two pages side by side.", "Две страницы рядом."] : ["One page again.", "Снова одна страница."]) },
    { n: "zoom 150", t: ["Zoom to 150%", "Масштаб 150%"], w: "size bigger крупнее увеличить", run: () => (flip("is-zoom") ? ["Bigger. In Mizu you can type any number.", "Крупнее. В Mizu можно набрать любое число."] : ["Normal size.", "Обычный размер."]) },
    { n: "shot", t: ["Save a picture of this page", "Сохранить снимок страницы"], w: "screenshot capture скриншот картинка", run: () => { demo.classList.remove("is-shot"); void demo.offsetWidth; demo.classList.add("is-shot"); return ["Click! Mizu saves a real PNG.", "Щёлк! Mizu сохраняет настоящий PNG."]; } },
    { n: "light", t: ["Light theme", "Светлая тема"], w: "day день", run: () => (setTheme("light"), ["This one changed the real page.", "А эта сменила тему настоящей страницы."]) },
    { n: "dark", t: ["Dark theme", "Тёмная тема"], w: "night ночь темная", run: () => (setTheme("dark"), ["This one changed the real page.", "А эта сменила тему настоящей страницы."]) },
  ];
  const cmdFound = () => {
    const q = cmdIn.value.trim().replace(/^[/>]\s*/, "").toLowerCase();
    if (!q) return CMDS;
    const rank = (c) => (c.n.startsWith(q) ? 0 : `${c.t.join(" ")} ${c.w}`.toLowerCase().split(/\s+/).some((x) => x.startsWith(q)) || c.t.some((x) => x.toLowerCase().includes(q)) ? 1 : 9);
    return CMDS.filter((c) => rank(c) < 9).sort((a, b) => rank(a) - rank(b));
  };
  function drawCmds() {
    const list = cmdFound(); cmdAt = Math.min(cmdAt, Math.max(0, list.length - 1));
    cmdList.innerHTML = list.map((c, i) => `<li role="option" id="cmd${i}" data-cmd="${c.n}" aria-selected="${i === cmdAt}"><span>${tx2(c.t)}</span><code>/${c.n}</code></li>`).join("")
      || `<li class="cmd__none">${T("Not in this small copy. The real Mizu knows more.", "В этой маленькой копии такого нет. Настоящий Mizu знает больше.")}</li>`;
    if (list.length) cmdIn.setAttribute("aria-activedescendant", `cmd${cmdAt}`); else cmdIn.removeAttribute("aria-activedescendant");
    cmdSay.textContent = cmdSaid ? tx2(cmdSaid) : T("Pick a command, or type and press Enter.", "Выберите команду или наберите её и нажмите Enter.");
  }
  const tx2 = (p) => T(p[0], p[1]);
  function runCmd(name) { const c = CMDS.find((x) => x.n === name); if (!c) return; cmdSaid = c.run(); drawCmds(); }
  if (cmdIn) {
    cmdIn.addEventListener("input", () => { cmdAt = 0; drawCmds(); });
    cmdIn.addEventListener("keydown", (e) => {
      e.stopPropagation(); // typing here doesn't wake the page's secrets
      const list = cmdFound();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!list.length) return; e.preventDefault(); cmdAt = (cmdAt + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length; drawCmds(); }
      else if (e.key === "Enter" && list[cmdAt]) { e.preventDefault(); const n = list[cmdAt].n; cmdIn.value = ""; cmdAt = CMDS.findIndex((c) => c.n === n); runCmd(n); }
      else if (e.key === "Escape") { cmdIn.value = ""; cmdAt = 0; drawCmds(); }
    });
    cmdList.addEventListener("click", (e) => { const li = e.target.closest("[data-cmd]"); if (!li) return; cmdAt = cmdFound().findIndex((c) => c.n === li.dataset.cmd); runCmd(li.dataset.cmd); });
    drawCmds();
    document.addEventListener("mizu:lang", drawCmds);
  }

  /* ---------- easter eggs ---------- */
  const toastEl = $("#toast");
  const toast = (m) => { toastEl.textContent = m; toastEl.classList.add("is-on"); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove("is-on"), 2600); };

  // secrets: a tiny panel in the footer, hints get clearer each time you ask
  const tx = (pair) => T(pair[0], pair[1]);
  const EGGS = [
    { id: "rain", icon: "🌧️", name: ["rain", "дождь"], hints: [["mizu means water. so where's the water here?", "«мидзу» значит «вода». так где тут вода?"], ["the drop on the home page likes attention", "капля на главной странице любит внимание"], ["click the drop 5 times quickly", "кликните по капле 5 раз подряд"]] },
    { id: "koi", icon: "🐟", name: ["a koi", "карп кои"], hints: [["something lives in this water", "в этой воде кто-то живёт"], ["type the browser's name anywhere on the page", "наберите название браузера латиницей где угодно на странице"], ["type mizu", "наберите mizu"]] },
    { id: "ads", icon: "🛡️", name: ["ad attack", "атака рекламы"], hints: [["Mizu is really good at blocking one thing. let's see it fight", "Mizu очень хорошо блокирует одну вещь. посмотрим, как он с ней дерётся"], ["type what it blocks. three letters", "наберите то, что он блокирует. три латинские буквы"], ["type ads", "наберите ads"]] },
  ];
  const foundEggs = new Set(store.get("mizu-eggs") || []);
  const hintLv = store.get("mizu-hintlv") || {};
  const hintEl = $("#hintBtn");
  const eggBox = document.createElement("div");
  eggBox.className = "eggs";
  eggBox.id = "eggs";
  eggBox.hidden = true;
  eggBox.innerHTML = `<div class="eggs__tiles" role="listbox" aria-label="Secrets"></div><p class="eggs__line" aria-live="polite"></p>`;
  if (hintEl) hintEl.closest("p").after(eggBox);
  let pick = null;
  function renderEggs() {
    const all = foundEggs.size === EGGS.length;
    if (hintEl) {
      hintEl.textContent = all ? T(`🏆 you found all ${EGGS.length}. nice`, `🏆 вы нашли все ${EGGS.length}. круто`) : T(`🎁 found ${foundEggs.size} of ${EGGS.length} secrets`, `🎁 найдено секретов: ${foundEggs.size} из ${EGGS.length}`);
      hintEl.setAttribute("aria-expanded", String(!eggBox.hidden));
    }
    if (!pick || foundEggs.has(pick)) pick = (EGGS.find((e) => !foundEggs.has(e.id)) || EGGS[0]).id;
    eggBox.querySelector(".eggs__tiles").innerHTML = EGGS.map((e) => {
      const got = foundEggs.has(e.id);
      return `<button type="button" role="option" class="egg${got ? " is-found" : ""}${e.id === pick ? " is-pick" : ""}" data-pick="${e.id}" aria-selected="${e.id === pick}" title="${got ? tx(e.name) : T("not found yet", "ещё не найдено")}">${got ? e.icon : "?"}</button>`;
    }).join("");
    const e = EGGS.find((x) => x.id === pick);
    const line = eggBox.querySelector(".eggs__line");
    if (foundEggs.has(e.id)) { line.innerHTML = `${e.icon} <b>${tx(e.name)}</b> — ${T("got it", "найдено")}`; return; }
    const lv = Math.min(hintLv[e.id] || 0, 3);
    const dots = `<span class="egg__lv" aria-label="${T(`hint ${lv} of 3`, `подсказка ${lv} из 3`)}">${"●".repeat(lv)}${"○".repeat(3 - lv)}</span>`;
    line.innerHTML = `<span class="egg__hint">${lv ? tx(e.hints[lv - 1]) : T("not found yet", "ещё не найдено")}</span>${dots}${lv < 3 ? `<button class="egg__more" type="button" data-more="${e.id}">${lv ? T("more", "ещё") : T("hint", "подсказка")}</button>` : ""}`;
  }
  eggBox.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-pick]");
    if (t) { pick = t.dataset.pick; return renderEggs(); }
    const m = ev.target.closest("[data-more]");
    if (!m) return;
    hintLv[m.dataset.more] = Math.min((hintLv[m.dataset.more] || 0) + 1, 3);
    store.set("mizu-hintlv", hintLv);
    renderEggs();
    eggBox.querySelector(".egg__hint")?.classList.add("is-new");
  });
  function found(id) {
    if (foundEggs.has(id)) return;
    foundEggs.add(id);
    store.set("mizu-eggs", [...foundEggs]);
    renderEggs();
    const e = EGGS.find((x) => x.id === id);
    setTimeout(() => toast(T(`${e.icon} nice, you found "${tx(e.name)}" (${foundEggs.size}/${EGGS.length})`, `${e.icon} отлично, вы нашли «${tx(e.name)}» (${foundEggs.size}/${EGGS.length})`)), 2700);
  }
  document.addEventListener("mizu:lang", () => {
    setTheme(document.documentElement.dataset.theme);
    if (lastRel) { applyDownloads(lastRel); renderRelease(lastRel, lastRel.body || ""); }
    localShots();
    if (tabs.length) { cap.textContent = tabs[cur].dataset.cap; shot.alt = `Mizu: ${tabs[cur].textContent}`; }
    renderEggs();
  });
  if (hintEl) hintEl.addEventListener("click", () => { eggBox.hidden = !eggBox.hidden; renderEggs(); if (!eggBox.hidden) eggBox.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
  renderEggs();

  // 1) click the drop five times: it starts to rain, softly, until the page is reloaded
  let clicks = 0, clickTimer = null, raining = false, rainStop = null;
  $("#drop img")?.addEventListener("click", () => {
    clicks++;
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => { clicks = 0; }, 1200);
    if (clicks >= 5) {
      clicks = 0;
      if (!raining) { rain(); found("rain"); toast(T("水 it's raining now. reload the page to stop it.", "水 пошёл дождь. перезагрузите страницу, чтобы он закончился.")); }
    }
  });
  function rain() {
    if (reduced || raining) return;
    raining = true;
    const cv = $("#rain"), ctx = cv.getContext("2d");
    let dpr, drops;
    const setup = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
      const n = Math.round(Math.min(60, innerWidth / 28));
      drops = Array.from({ length: n }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, v: (6 + Math.random() * 4) * dpr, l: (7 + Math.random() * 8) * dpr }));
    };
    setup();
    addEventListener("resize", setup);
    cv.classList.add("is-on");
    const col = getComputedStyle(document.documentElement).getPropertyValue("--cyan").trim() || "#6fd4ff";
    let fade = 0, stopping = false, raf = 0;
    rainStop = () => { stopping = true; };
    (function frame() {
      fade = stopping ? fade - 0.03 : Math.min(1, fade + 0.02);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (fade <= 0) { cv.classList.remove("is-on"); removeEventListener("resize", setup); raining = false; return; }
      if (!document.hidden) {
        ctx.strokeStyle = col; ctx.lineWidth = dpr; ctx.globalAlpha = 0.18 * fade;
        ctx.beginPath();
        for (const d of drops) {
          d.y += d.v;
          if (d.y > cv.height) { d.y = -d.l; d.x = Math.random() * cv.width; }
          ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - dpr, d.y + d.l);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(frame);
    })();
  }

  // 2) type "mizu" anywhere: a koi swims by
  let typed = "";
  addEventListener("keydown", (e) => {
    if (e.target instanceof Element && e.target.matches("input, textarea")) return;
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === "mizu") {
      typed = "";
      found("koi");
      toast(T("🐟 a koi says hi", "🐟 карп кои передаёт привет"));
      if (reduced) return;
      const k = document.createElement("div");
      k.className = "koi";
      k.textContent = "🐟";
      k.style.top = `${20 + Math.random() * 55}vh`;
      document.body.appendChild(k);
      k.addEventListener("animationend", () => k.remove());
    } else if (typed.endsWith("ads")) {
      typed = "";
      found("ads");
      adAttack();
    }
  });

  // 3) type "ads": the web tries its best, Mizu Shield says no
  let attacking = false;
  function adAttack() {
    if (attacking) return;
    attacking = true;
    const ADS = ruOn()
      ? ["ВЫ ВЫИГРАЛИ IPHONE!!!", "СКАЧАТЬ ЕЩЁ ОПЕРАТИВКИ", "1 ТРЮК, КОТОРЫЙ НЕНАВИДЯТ ПРОГРАММИСТЫ", "ЖМИ СЮДА ➜➜➜", "🎰 КРУТИ И ВЫИГРЫВАЙ", "VPN СО СКИДКОЙ 99% ТОЛЬКО СЕГОДНЯ", "НА ВАШЕМ ПК 37 ВИРУСОВ", "ГОРЯЧИЕ СКИДКИ РЯДОМ 🔥"]
      : ["YOU WON A FREE IPHONE!!!", "DOWNLOAD MORE RAM", "1 WEIRD TRICK DEVS HATE", "CLICK HERE ➜➜➜", "🎰 SPIN TO WIN", "VPN 99% OFF TODAY ONLY", "YOUR PC HAS 37 VIRUSES", "HOT DEALS NEAR YOU 🔥"];
    const picks = ADS.sort(() => Math.random() - 0.5).slice(0, 6);
    const nodes = picks.map((txt, i) => {
      const a = document.createElement("div");
      a.className = "fake-ad";
      a.innerHTML = `<span class="fake-ad__x">✕</span><b>${esc(txt)}</b><small>${T("sponsored", "реклама")}</small>`;
      a.style.left = `${6 + Math.random() * 62}vw`;
      a.style.top = `${12 + Math.random() * 62}vh`;
      a.style.setProperty("--r", `${(Math.random() * 10 - 5).toFixed(1)}deg`);
      a.style.animationDelay = `${i * 140}ms`;
      document.body.appendChild(a);
      return a;
    });
    nodes.forEach((a, i) => setTimeout(() => {
      a.classList.add("is-zapped");
      a.insertAdjacentHTML("beforeend", '<span class="fake-ad__shield"><svg viewBox="0 0 24 24"><use href="#i-shield"/></svg></span>');
      setTimeout(() => a.remove(), 650);
    }, (reduced ? 300 : 1500) + i * 260));
    setTimeout(() => { toast(T(`🛡 Mizu Shield blocked ${nodes.length} ads. you're welcome.`, `🛡 Mizu Shield заблокировал рекламу: ${nodes.length} шт. обращайтесь.`)); attacking = false; }, (reduced ? 300 : 1500) + nodes.length * 260 + 400);
  }
})();
