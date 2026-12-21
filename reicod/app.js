(() => {
  "use strict";

  const REPO = "senzukisu/reicod";
  const FALLBACK = { tag: "v0.4.2", name: "ReiCod 0.4.2 «Wayfinder»", setup: "ReiCod-Setup-0.4.2.exe", setupSize: 91308544, zip: "ReiCod-0.4.2-portable.zip", zipSize: 14416588 };
  const CODENAMES = { "0.2": "Launchpad", "0.3": "Marginalia", "0.4": "Wayfinder", "0.5": "Almanac" };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const T = (en, ru, uk) => (window.rcLang ? window.rcLang.t(en, ru, uk) : en);
  const ru = () => document.documentElement.lang === "ru";
  const uk = () => document.documentElement.lang === "uk";
  const slav = () => ru() || uk(); // Russian and Ukrainian share the plural rules
  const mb = (b) => `${(b / 1048576).toFixed(0)} ${slav() ? "МБ" : "MB"}`;

  /* ---------- theme: saved choice, or follow the system ---------- */
  const root = document.documentElement;
  const metaTheme = $('meta[name="theme-color"]');
  const paintTheme = (t) => { root.dataset.theme = t; if (metaTheme) metaTheme.content = t === "light" ? "#f6f7f9" : "#0b0d10"; };
  paintTheme(root.dataset.theme || "dark");
  $("#themeBtn")?.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    try { localStorage.setItem("reicod-theme", next); } catch { /* private mode */ }
    if (document.startViewTransition && !reduced) {
      // the new theme spreads out in a circle from the button
      const b = $("#themeBtn").getBoundingClientRect();
      const x = b.left + b.width / 2, y = b.top + b.height / 2;
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.classList.add("theme-anim");
      const vt = document.startViewTransition(() => paintTheme(next));
      vt.ready.then(() => root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(.65, 0, .35, 1)", pseudoElement: "::view-transition-new(root)" },
      )).catch(() => {});
      vt.finished.catch(() => {}).finally(() => root.classList.remove("theme-anim"));
      vt.updateCallbackDone.catch(() => {});
      $("#themeBtn").animate([{ transform: "rotate(0) scale(1)" }, { transform: "rotate(-90deg) scale(.85)" }, { transform: "rotate(0) scale(1)" }], { duration: 600, easing: "cubic-bezier(.22, 1, .36, 1)" });
    } else paintTheme(next);
  });
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => {
    let saved = null; try { saved = localStorage.getItem("reicod-theme"); } catch { /* ignore */ }
    if (!saved) paintTheme(e.matches ? "light" : "dark");
  });

  /* ---------- language ---------- */
  $("#langBtn").addEventListener("click", (e) => {
    // click a language to pick it; the keyboard (or a click between them) steps to the next one
    const L = window.rcLang.langs, now = window.rcLang.get();
    const picked = e.target.closest("[data-l]");
    const next = picked ? picked.dataset.l : L[(L.indexOf(now) + 1) % L.length];
    if (next === now) return;
    if (reduced) { window.rcLang.set(next); return; }
    // only the words you can see move: they dip out, then the new ones settle in, top to bottom
    const seen = $$("[data-i18n], .cmini__txt, #tourCap, #tourTitle").filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight && r.width > 0;
    }).slice(0, 80);
    const move = (el) => getComputedStyle(el).display !== "inline";
    const out = seen.map((el) => el.animate(
      [{ opacity: 1, transform: "none" }, { opacity: 0, transform: move(el) ? "translateY(-4px)" : "none" }],
      { duration: 140, easing: "ease-in", fill: "forwards" }));
    Promise.all(out.map((a) => a.finished.catch(() => {}))).then(() => {
      window.rcLang.set(next);
      seen.forEach((el) => {
        const delay = Math.min(260, Math.max(0, el.getBoundingClientRect().top) / innerHeight * 260);
        el.animate(
          [{ opacity: 0, transform: move(el) ? "translateY(5px)" : "none" }, { opacity: 1, transform: "none" }],
          { duration: 360, delay, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" });
      });
      out.forEach((a) => a.cancel());
    });
  });

  /* ---------- page menu: icons, and on phones a footer with the profile and GitHub ---------- */
  (() => {
    const links = $("#navLinks"); if (!links) return;
    const ICO = { "features.html": "bolt", "notes.html": "note", "tour.html": "play", "roadmap.html": "map", "download.html": "download" };
    $$("a", links).forEach((a) => {
      const i = ICO[a.getAttribute("href")];
      if (i && !a.querySelector(".nl__ico")) a.insertAdjacentHTML("afterbegin", `<span class="nl__ico" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#i-${i}"/></svg></span>`);
      // the news icon is drawn inline, so pages don't need a sprite for it
      if (a.getAttribute("href") === "news.html" && !a.querySelector(".nl__ico")) a.insertAdjacentHTML("afterbegin", '<span class="nl__ico" aria-hidden="true"><svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 13h5M8 16h3"/></g></svg></span>');
      if (a.pathname === location.pathname || (a.getAttribute("href") === "index.html" && /\/$/.test(location.pathname))) a.classList.add("is-active");
    });
    links.insertAdjacentHTML("beforeend", `<div class="nl__foot">
      <a href="profile.html" class="nl__chip"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-user"/></svg><span data-i18n="ft_profile">${T("Your profile", "Ваш профиль", "Ваш профіль")}</span></a>
      <a href="https://github.com/${REPO}" class="nl__chip" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-github"/></svg><span>GitHub</span></a>
    </div>`);
  })();

  /* ---------- nav ---------- */
  const nav = $("#nav"), burger = $("#burger");
  let lastY = 0, travel = 0;
  addEventListener("scroll", () => {
    const y = scrollY, dy = y - lastY;
    nav.classList.toggle("is-solid", y > 20);
    travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy;
    if (y < 300 || travel < -40 || nav.classList.contains("is-open")) nav.classList.remove("is-hidden");
    else if (travel > 60) nav.classList.add("is-hidden");
    lastY = y;
  }, { passive: true });
  const setMenu = (open) => { nav.classList.toggle("is-open", open); burger.setAttribute("aria-expanded", String(open)); document.documentElement.classList.toggle("menu-open", open); };
  document.addEventListener("click", (e) => { if (nav.classList.contains("is-open") && !e.target.closest("#nav")) setMenu(false); });
  burger.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  $$(".nav__links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  let closeClip = () => {};
  addEventListener("keydown", (e) => { if (e.key === "Escape") { setMenu(false); closeClip(); } });
  nav.classList.toggle("is-solid", scrollY > 20);

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver((en) => en.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add("is-visible"); io.unobserve(el);
    // once it has slid in, drop the stagger delay so hover reacts at once
    setTimeout(() => { el.style.transitionDelay = ""; el.classList.add("is-settled"); }, 1300);
  }), { threshold: 0.12 });
  $$(".reveal").forEach((el) => {
    const sib = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
    el.style.transitionDelay = `${Math.min(sib.indexOf(el), 5) * 70}ms`;
    io.observe(el);
  });

  /* ---------- hero: dot grid that lights up around the cursor ---------- */
  function gridFx() {
    const cv = $("#gridFx"), ctx = cv.getContext("2d");
    let w, h, dpr, mx = -999, my = -999, tx = -999, ty = -999, visible = true, t = 0;
    const resize = () => { dpr = Math.min(devicePixelRatio || 1, 2); w = cv.width = cv.offsetWidth * dpr; h = cv.height = cv.offsetHeight * dpr; };
    resize(); addEventListener("resize", resize);
    cv.parentElement.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); tx = (e.clientX - r.left) * dpr; ty = (e.clientY - r.top) * dpr; });
    cv.parentElement.addEventListener("pointerleave", () => { tx = ty = -999; });
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(cv);
    const frame = () => {
      if (visible) {
        t += 0.01;
        mx += (tx - mx) * 0.12; my += (ty - my) * 0.12;
        ctx.clearRect(0, 0, w, h);
        const light = root.dataset.theme === "light";
        const gap = 28 * dpr, R = 220 * dpr;
        for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) {
          const d = Math.hypot(x - mx, y - my);
          const wave = 0.5 + 0.5 * Math.sin(x * 0.004 + y * 0.003 + t * 2);
          const near = Math.max(0, 1 - d / R);
          const a = 0.05 + wave * 0.05 + near * 0.6;
          ctx.fillStyle = near > 0.02 ? (light ? `rgba(47,116,208,${a * 1.2})` : `rgba(116,173,232,${a})`) : (light ? `rgba(60,72,90,${a * 1.3})` : `rgba(180,190,205,${a})`);
          const s = (1 + near * 1.6) * dpr;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
      requestAnimationFrame(frame);
    };
    frame();
  }
  if (!reduced && $("#gridFx")) gridFx();

  /* ---------- hero: the editor types by itself ---------- */
  const CODE = [
    [["c", "// notes.rs — a backlink index"]],
    [["k", "use"], ["", " std::collections::"], ["t", "HashMap"], ["", ";"]],
    [],
    [["k", "pub struct"], ["", " "], ["t", "Backlinks"], ["", " {"]],
    [["", "    by_note: "], ["t", "HashMap"], ["", "<"], ["t", "String"], ["", ", "], ["t", "Vec"], ["", "<"], ["t", "String"], ["", ">>,"]],
    [["", "}"]],
    [],
    [["k", "impl"], ["", " "], ["t", "Backlinks"], ["", " {"]],
    [["", "    "], ["k", "pub fn"], ["", " "], ["f target", "count"], ["", "(&"], ["k", "self"], ["", ", note: &"], ["t", "str"], ["", ") -> "], ["t", "usize"], ["", " {"]],
    [["", "        "], ["k", "self"], ["", ".by_note."], ["f", "get"], ["", "(note)."], ["f", "map_or"], ["", "("], ["n", "0"], ["", ", "], ["t", "Vec"], ["", "::"], ["f", "len"], ["", ")"]],
    [["", "    }"]],
    [["", "}"]],
  ];
  if ($("#code")) {
  const code = $("#code"), note = $("#note"), pos = $("#cursorPos");
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  function render(n, hl) {
    let left = n, out = "", curLine = 0, curCol = 0;
    CODE.forEach((line, li) => {
      if (left < 0) return;
      let html = "", col = 0;
      for (const [cls, txt] of line) {
        if (left <= 0) break;
        const part = txt.slice(0, left); left -= part.length; col += part.length;
        const c = cls.replace("target", hl ? "hl" : "").trim();
        html += c ? `<span class="${c}">${esc(part)}</span>` : esc(part);
      }
      const typing = left <= 0;
      if (typing) { curLine = li; curCol = col; }
      out += `<span class="ln${typing ? " is-cur" : ""}">${html}${typing ? '<span class="caret"></span>' : ""}</span>`;
      left -= 1; // the newline
    });
    code.innerHTML = out;
    pos.textContent = `Ln ${curLine + 1}, Col ${curCol + 1}`;
  }
  const total = CODE.reduce((s, l) => s + l.reduce((a, [, t]) => a + t.length, 0) + 1, 0);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let heroVisible = true;
  new IntersectionObserver((e) => { heroVisible = e[0].isIntersecting; }).observe($("#heroWin"));
  async function typeLoop() {
    if (reduced) { render(total, true); note.classList.add("is-on"); return; }
    await sleep(900);
    for (;;) {
      note.classList.remove("is-on");
      for (let n = 0; n <= total; n++) {
        while (!heroVisible || document.hidden) await sleep(300);
        render(n, false);
        await sleep(18 + Math.random() * 38);
      }
      await sleep(700);
      note.classList.add("is-on");
      await sleep(900);
      render(total, true);
      await sleep(5200);
    }
  }
  render(0, false);
  typeLoop();
  }

  /* ---------- hero window leans towards the cursor, smoothly ---------- */
  if ($("#heroWin") && !reduced && matchMedia("(hover: hover) and (min-width: 1081px)").matches) {
    const win = $("#heroWin"), hero = $(".hero");
    hero.addEventListener("pointermove", (e) => {
      const r = win.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      win.style.setProperty("--tx", x.toFixed(3));
      win.style.setProperty("--ty", y.toFixed(3));
    });
    hero.addEventListener("pointerleave", () => { win.style.setProperty("--tx", "0"); win.style.setProperty("--ty", "0"); });
  }

  /* ---------- languages marquee ---------- */
  const LANGS = [["Rust", "#d19a66"], ["Python", "#74ade8"], ["TypeScript", "#74ade8"], ["JavaScript", "#e5c07b"], ["Go", "#6eb4bf"], ["C", "#8b95a3"], ["C++", "#b477cf"], ["C#", "#a1c181"], ["Java", "#d19a66"], ["Kotlin", "#b477cf"], ["SQL", "#e5c07b"], ["Lua", "#74ade8"], ["Bash", "#a1c181"], ["PowerShell", "#74ade8"], ["JSON", "#e5c07b"], ["TOML", "#d19a66"], ["YAML", "#e06c75"], ["Markdown", "#e6e9ee"], ["HTML", "#e06c75"], ["CSS", "#b477cf"], ["Ruby", "#e06c75"], ["PHP", "#b477cf"], ["Swift", "#d19a66"], ["Zig", "#e5c07b"], ["Haskell", "#b477cf"], ["Elixir", "#b477cf"], ["Scala", "#e06c75"], ["Dart", "#6eb4bf"], ["Nix", "#74ade8"]];
  const chips = LANGS.map(([n, c]) => `<span style="--c:${c}">${n}</span>`).join("");
  if ($("#marquee")) $("#marquee").innerHTML = chips + chips;

  /* ---------- panels: the light follows the cursor, even a little outside ----------
     Every panel gets a soft glow inside and a lit edge near the pointer, so
     neighbouring cards light up as you move towards them. Mouse only. */
  const HOV = ".feat, .bx, .xcard, .nstep, .rcard, .repo, .rhow__c, .pic, .inst, .relnote, .badge, .key, .tcap";
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const seen = new Set();
    const io2 = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))), { rootMargin: "120px" });
    let px = -1e4, py = -1e4, raf = 0, scan = 0;
    const paint = () => {
      raf = 0;
      for (const c of seen) {
        const r = c.getBoundingClientRect();
        c.style.setProperty("--mx", `${px - r.left}px`);
        c.style.setProperty("--my", `${py - r.top}px`);
      }
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const watch = () => {
      scan = 0;
      $$(HOV).forEach((c) => { if (!c.classList.contains("hov")) { c.classList.add("hov"); io2.observe(c); } });
    };
    watch();
    new MutationObserver(() => { if (!scan) scan = requestAnimationFrame(watch); }).observe(document.body, { childList: true, subtree: true });
    addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; ask(); }, { passive: true });
    addEventListener("scroll", ask, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { px = py = -1e4; ask(); });
  }

  /* ---------- tour ---------- */
  const CAPS = {
    editor: ["The editor. JetBrains Mono built in, tree-sitter colors.", "Редактор. Встроенный JetBrains Mono, подсветка tree-sitter.", "Редактор. Вбудований JetBrains Mono, підсвічування tree-sitter."],
    palette: ["Command palette. Ctrl+Shift+P, every command with its keys.", "Палитра команд. Ctrl+Shift+P, все команды с клавишами.", "Палітра команд. Ctrl+Shift+P, усі команди з клавішами."],
    terminal: ["Terminal. Tabs, colors, your shell of choice.", "Терминал. Вкладки, цвета, любая оболочка.", "Термінал. Вкладки, кольори, будь-яка оболонка."],
    branches: ["Branches. Type a name to create one.", "Ветки. Введите имя, и создастся новая.", "Гілки. Введіть назву, і створиться нова."],
    shortcuts: ["Keymap presets. Switch, and the keys change right away.", "Пресеты клавиш. Переключили, и клавиши сменились сразу.", "Пресети клавіш. Перемкнули — і клавіші змінилися одразу."],
    update: ["Updates. A new release shows up in the title bar and downloads with a progress bar.", "Обновления. Новый релиз появляется в заголовке и скачивается с полоской прогресса.", "Оновлення. Новий реліз з’являється в заголовку й завантажується зі смужкою прогресу."],
  };
  const tabs = $$("#tourTabs button"), img = $("#tourImg"), cap = $("#tourCap"), bar = $("#tourBar");
  let cur = 0;
  if (tabs.length) {
  let start = performance.now(), auto = !reduced, tourVisible = false, hold = false;
  const DUR = 5500, pad = (n) => String(n).padStart(2, "0");
  const name = (i) => $("b", tabs[i]).textContent;
  function words() {
    const shot = tabs[cur].dataset.shot;
    cap.textContent = T(...CAPS[shot]);
    $("#tourTitle").textContent = name(cur);
    $("#tourWin").textContent = `ReiCod · ${name(cur)}`;
    $("#tourNum").textContent = `${pad(cur + 1)} / ${pad(tabs.length)}`;
  }
  function show(i, user) {
    cur = (i + tabs.length) % tabs.length;
    const shot = tabs[cur].dataset.shot;
    tabs.forEach((b, j) => { b.setAttribute("aria-selected", String(j === cur)); b.style.setProperty("--p", "0"); });
    img.classList.add("is-swap");
    const next = new Image(); next.src = `assets/${shot}.webp`;
    next.decode().catch(() => {}).then(() => { img.src = next.src; img.alt = `ReiCod: ${name(cur)}`; requestAnimationFrame(() => img.classList.remove("is-swap")); });
    const t = $("#tcap"); t.classList.remove("is-new"); void t.offsetWidth; t.classList.add("is-new");
    words();
    if (matchMedia("(max-width: 960px)").matches) tabs[cur].scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    start = performance.now();
    if (user) { auto = false; bar.style.width = "0"; }
  }
  tabs.forEach((b, i) => b.addEventListener("click", () => show(i, true)));
  $("#tourPrev").addEventListener("click", () => show(cur - 1, true));
  $("#tourNext").addEventListener("click", () => show(cur + 1, true));
  addEventListener("keydown", (e) => {
    if (!tourVisible || e.target.closest("input, textarea") || !$("#clipBox").hidden) return;
    if (e.key === "ArrowRight") show(cur + 1, true);
    if (e.key === "ArrowLeft") show(cur - 1, true);
  });
  $("#tourStage").addEventListener("pointerenter", () => { hold = true; });
  $("#tourStage").addEventListener("pointerleave", () => { hold = false; start = performance.now() - (parseFloat(tabs[cur].style.getPropertyValue("--p")) || 0) * DUR; });
  addEventListener("rc:lang", words);
  words();
  tabs.forEach((b) => { new Image().src = `assets/${b.dataset.shot}.webp`; });
  new IntersectionObserver((e) => { tourVisible = e[0].isIntersecting; start = performance.now(); }).observe($("#tourFrame"));
  setInterval(() => {
    if (!auto || !tourVisible || hold) { if (hold) start += 50; return; }
    const p = Math.min((performance.now() - start) / DUR, 1);
    bar.style.width = `${p * 100}%`;
    tabs[cur].style.setProperty("--p", p.toFixed(3));
    if (p >= 1) show(cur + 1);
  }, 50);
  }

  // clip
  const box = $("#clipBox"), clip = $("#clip");
  if (box) {
  closeClip = () => { if (box.hidden) return; box.hidden = true; clip.pause(); };
  $("#playClip").addEventListener("click", () => { box.hidden = false; clip.currentTime = 0; clip.play().catch(() => {}); $("#clipClose").focus(); });
  $("#clipClose").addEventListener("click", closeClip);
  box.addEventListener("click", (e) => { if (e.target === box) closeClip(); });
  }

  // the clip on the home page plays right where it is
  const show30 = $("#showClip");
  if (show30) $("#showPlay").addEventListener("click", () => {
    $("#showFrame").classList.add("is-playing"); show30.controls = true; show30.focus();
    show30.play().catch(() => {});
  });
  show30?.addEventListener("ended", () => { show30.controls = false; show30.load(); $("#showFrame").classList.remove("is-playing"); });

  /* ---------- note → code wire ---------- */
  const demo = $("#linkDemo");
  if (demo) {
  function wire() {
    const r = demo.getBoundingClientRect(), a = $("#ldRef").getBoundingClientRect(), b = $("#ldTarget").getBoundingClientRect();
    const x1 = ((a.left + a.width / 2 - r.left) / r.width) * 100, y1 = ((a.bottom - r.top) / r.height) * 100;
    const x2 = ((b.left + b.width / 2 - r.left) / r.width) * 100, y2 = ((b.top - r.top) / r.height) * 100;
    $("#ldPath").setAttribute("d", `M${x1} ${y1} C ${x1} ${(y1 + y2) / 2 + 10}, ${x2} ${(y1 + y2) / 2 - 10}, ${x2} ${y2}`);
  }
  new IntersectionObserver((e) => { if (e[0].isIntersecting) { wire(); setTimeout(() => demo.classList.add("is-live"), 700); } }, { threshold: 0.5 }).observe(demo);
  addEventListener("resize", wire);
  }

  /* ---------- roadmap progress line ---------- */
  const road = $("#road");
  if (road) new IntersectionObserver((e) => {
    if (!e[0].isIntersecting) return;
    const items = $$(".road__item", road), done = items.filter((i) => i.classList.contains("is-done"));
    const last = done[done.length - 1];
    road.style.setProperty("--fill", `${last.offsetTop + 20}px`);
  }, { threshold: 0.3 }).observe(road);

  /* ---------- the icon at the bottom spins when poked ---------- */
  $("#finalIcon")?.addEventListener("click", (e) => {
    e.currentTarget.animate([{ transform: "rotate(0) scale(1)" }, { transform: "rotate(360deg) scale(1.12)" }, { transform: "rotate(360deg) scale(1)" }], { duration: 900, easing: "cubic-bezier(.16,1,.3,1)" });
  });

  /* ---------- latest release from GitHub ---------- */
  let rel = FALLBACK;
  function applyRelease() {
    const base = `https://github.com/${REPO}/releases/download/${rel.tag}/`;
    const set = (sel, f) => { const el = $(sel); if (el) f(el); };
    ["#dlSetup", "#dlSetup2", "#dlFinal"].forEach((id) => set(id, (el) => { el.href = base + rel.setup; }));
    set("#dlZip", (el) => { el.href = base + rel.zip; });
    set("#setupName", (el) => { el.textContent = `${rel.setup} · ${mb(rel.setupSize)}`; });
    set("#zipName", (el) => { el.textContent = `${rel.zip} · ${mb(rel.zipSize)}`; });
    set("#dlMeta", (el) => { el.textContent = `${rel.tag} · ${T("Windows 10 & 11 · free · MIT", "Windows 10 и 11 · бесплатно · MIT", "Windows 10 і 11 · безкоштовно · MIT")}`; });
        // the pill names the release line, not the bug-fix number: v0.4 «Wayfinder»
    const v = rel.tag.replace(/^v/, ""), line = v.split(".").slice(0, 2).join("."), cn = CODENAMES[line] || ((rel.name || "").match(/«([^»]+)»/) || [])[1];
    const nm = `v${line}${cn ? ` «${cn}»` : ""}`;
    set("#relPillText", (el) => { el.textContent = T(`${nm} is out`, `Вышла ${nm}`, `Вийшла ${nm}`); });
  }
  applyRelease();
  // always ask GitHub for the newest release, so a new version is on the site the moment it's published;
  // the last answer (kept for 10 minutes) only fills the page in while that request is on its way
  const cached = (() => { try { const c = JSON.parse(localStorage.getItem("reicod-rel2")); return c && Date.now() - c.at < 15 * 60e3 ? c.rel : null; } catch { return null; } })();
  if (cached) { rel = cached; applyRelease(); }
  const pick = (j) => {
    const setup = (j.assets || []).find((a) => /setup.*\.exe$/i.test(a.name)), zip = (j.assets || []).find((a) => /portable.*\.zip$/i.test(a.name));
    return setup && zip ? { tag: j.tag_name, name: j.name, setup: setup.name, setupSize: setup.size, zip: zip.name, zipSize: zip.size } : null;
  };
  // the newest non-draft, non-prerelease release that already has both files uploaded
  // through our server first (it keeps a copy, so visitors don't hit GitHub's hourly limit), then GitHub itself
  const RAPI = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://127.0.0.1:8787" : "https://reicod-auth.takamaryyui.workers.dev";
  if (!cached) fetch(`${RAPI}/releases`).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => d.releases)
    .catch(() => fetch(`https://api.github.com/repos/${REPO}/releases?per_page=6`).then((r) => (r.ok ? r.json() : null))).then((list) => {
    const j = (list || []).filter((x) => !x.draft && !x.prerelease).map(pick).find(Boolean);
    if (!j) return;
    rel = j;
    try { localStorage.setItem("reicod-rel2", JSON.stringify({ at: Date.now(), rel })); } catch { /* ignore */ }
    applyRelease();
  }).catch(() => {});

  document.addEventListener("rc:lang", () => { applyRelease(); if (tabs.length) cap.textContent = T(...CAPS[tabs[cur].dataset.shot]); });

  /* ---------- roadmap timeline ---------- */
  const ROAD = [
    { v: "0.1", st: "out", t: ["The basics", "Основа", "Основа"], en: ["Native window", "File tree", "Editor", "IME input"], ru: ["Нативное окно", "Дерево файлов", "Редактор", "Ввод через IME"], uk: ["Нативне вікно", "Дерево файлів", "Редактор", "Введення через IME"] },
    { v: "0.2", st: "out", t: ["A real editor", "Настоящий редактор", "Справжній редактор"], en: ["Tree-sitter highlighting", "Tabs and splits", "Command palette", "Find & replace", "Terminal", "Settings"], ru: ["Подсветка tree-sitter", "Вкладки и сплиты", "Палитра команд", "Поиск и замена", "Терминал", "Настройки"], uk: ["Підсвічування tree-sitter", "Вкладки й розділення", "Палітра команд", "Пошук і заміна", "Термінал", "Налаштування"] },
    { v: "0.2.2", name: "Launchpad", st: "out", tag: "v0.2.2", t: ["Ready to install", "Готов к установке", "Готовий до встановлення"], en: ["Installer", "Auto-updates", "English UI", "GitHub sign-in", "Branch switcher", "Keymap presets"], ru: ["Установщик", "Автообновления", "Английский интерфейс", "Вход через GitHub", "Переключение веток", "Пресеты клавиш"], uk: ["Інсталятор", "Автооновлення", "Англійський інтерфейс", "Вхід через GitHub", "Перемикання гілок", "Пресети клавіш"] },
    { v: "0.3", name: "Marginalia", st: "out", tag: "v0.3.0", t: ["Notes arrive", "Пришли заметки", "Прийшли нотатки"], en: ["[[Wiki links]], backlinks, tags", "Live preview", "Debugger over DAP", "Git gutter and inline blame", "Open with ReiCod in Explorer", "Discord status"], ru: ["[[Вики-ссылки]], обратные ссылки, теги", "Живой предпросмотр", "Отладчик через DAP", "Git на полях и blame в строке", "«Открыть в ReiCod» в Проводнике", "Статус в Discord"], uk: ["[[Вікі-посилання]], зворотні посилання, теги", "Живий попередній перегляд", "Налагоджувач через DAP", "Git на полях і blame у рядку", "«Відкрити в ReiCod» у Провіднику", "Статус у Discord"] },
    { v: "0.4", name: "Wayfinder", st: "now", tag: "v0.4.0", t: ["Notes meet code", "Заметки встречают код", "Нотатки зустрічають код"], en: ["Links from notes into code that survive refactors", "One search for notes and code", "Git panel: staging, commits, history, conflicts", "Minimap and scrollbars", "Sync through GitHub: settings and notes", "Publish notes to your profile", "Ukrainian interface"], ru: ["Ссылки из заметок в код, которые переживают рефакторинг", "Один поиск по заметкам и коду", "Git-панель: индекс, коммиты, история, конфликты", "Миникарта и полосы прокрутки", "Синхронизация через GitHub: настройки и заметки", "Публикация заметок в профиль", "Украинский интерфейс"], uk: ["Посилання з нотаток у код, що переживають рефакторинг", "Один пошук по нотатках і коду", "Git-панель: індекс, коміти, історія, конфлікти", "Мінікарта і смуги прокрутки", "Синхронізація через GitHub: налаштування й нотатки", "Публікація нотаток у профіль", "Український інтерфейс"] },
    { v: "0.5", name: "Almanac", st: "next", t: ["Tasks and days", "Задачи и дни", "Завдання і дні"], en: ["TODOs as tasks", "A note per branch", "Daily notes"], ru: ["TODO как задачи", "Заметка на ветку", "Ежедневные заметки"], uk: ["TODO як завдання", "Нотатка на гілку", "Щоденні нотатки"] },
    { v: "0.6", st: "plan", t: ["Make it yours", "Под себя", "Під себе"], en: ["Templates", "/ commands", "Quick note", "Custom themes"], ru: ["Шаблоны", "/ команды", "Быстрая заметка", "Свои темы"], uk: ["Шаблони", "/ команди", "Швидка нотатка", "Власні теми"] },
    { v: "0.7", st: "plan", t: ["Smarter", "Умнее", "Розумніший"], en: ["LSP", "AI agent panel", "Run code blocks from notes"], ru: ["LSP", "Панель ИИ-агента", "Запуск блоков кода из заметок"], uk: ["LSP", "Панель ШІ-агента", "Запуск блоків коду з нотаток"] },
    { v: "0.8", st: "plan", t: ["See it all", "Всё на виду", "Усе на виду"], en: ["Note graph", "Extensions in WASM: languages, themes, commands"], ru: ["Граф заметок", "Расширения на WASM: языки, темы, команды"], uk: ["Граф нотаток", "Розширення на WASM: мови, теми, команди"] },
    { v: "0.9", name: "Commons", st: "plan", t: ["Together", "Вместе", "Разом"], en: ["Live co-editing with a link", "Pull request reviews in the editor"], ru: ["Совместное редактирование по ссылке", "Ревью пул-реквестов в редакторе"], uk: ["Спільне редагування за посиланням", "Рев’ю пул-реквестів у редакторі"] },
    { v: "1.0", name: "Keystone", st: "plan", major: true, t: ["Stable", "Стабильная", "Стабільна"], en: ["macOS and Linux", "Speed targets checked in CI", "A frozen format for settings, links and extensions", "Import from Obsidian and VS Code", "Screen reader support"], ru: ["macOS и Linux", "Цели по скорости проверяются в CI", "Неизменный формат настроек, ссылок и расширений", "Импорт из Obsidian и VS Code", "Поддержка экранных дикторов"], uk: ["macOS і Linux", "Цілі щодо швидкості перевіряються в CI", "Незмінний формат налаштувань, посилань і розширень", "Імпорт з Obsidian і VS Code", "Підтримка екранних читачів"] },
  ];
  const STATUS = { out: ["Released", "Вышла", "Вийшла"], now: ["You are here", "Вы здесь", "Ви тут"], next: ["Next", "Следующая", "Наступна"], plan: ["Planned", "В планах", "У планах"] };
  const rline = $("#rline");
  if (rline) {
    let filter = "all";
    const drawRoad = () => {
      rline.innerHTML = ROAD.map((r, i) => {
        const out = r.st === "out" || r.st === "now";
        const hide = (filter === "out" && !out) || (filter === "soon" && out);
        const items = (ru() ? r.ru : uk() ? r.uk || r.en : r.en).map((x) => `<li>${escH(x)}</li>`).join("");
        const notes = r.tag ? `<a class="rcard__rel" href="https://github.com/${REPO}/releases/tag/${r.tag}" target="_blank" rel="noopener">${T("Release notes", "Заметки к релизу", "Нотатки до релізу")} →</a>` : "";
        return `<li class="rstep rstep--${r.st}${r.major ? " rstep--major" : ""}${hide ? " is-off" : ""}" style="--i:${i}">
          <span class="rstep__dot" aria-hidden="true"></span>
          <article class="rcard">
            <header><b class="rcard__v">${r.v}</b>${r.name ? `<i class="rcard__name">«${r.name}»</i>` : ""}<em class="rcard__st">${T(...STATUS[r.st])}</em></header>
            <h3>${T(...r.t)}</h3>
            <ul>${items}</ul>${notes}
          </article>
        </li>`;
      }).join("");
      rline.classList.toggle("is-filtered", filter !== "all");
      requestAnimationFrame(() => $$(".rstep", rline).forEach((el) => el.classList.add("is-in")));
    };
    drawRoad();
    $$("#rfilter button").forEach((b) => b.addEventListener("click", () => {
      filter = b.dataset.f;
      $$("#rfilter button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      drawRoad();
    }));
    const shipped = ROAD.filter((r) => r.st === "out" || r.st === "now").length;
    const prog = () => { $("#rprogText").textContent = T(`${shipped} of ${ROAD.length} versions out · next: ${ROAD[shipped].v}`, `Вышло ${shipped} из ${ROAD.length} версий · дальше ${ROAD[shipped].v}`, `Вийшло ${shipped} з ${ROAD.length} версій · далі ${ROAD[shipped].v}`); };
    prog();
    setTimeout(() => { $("#rprogFill").style.width = `${(shipped / ROAD.length) * 100}%`; }, 400);
    document.addEventListener("rc:lang", () => { drawRoad(); prog(); });
  }

  /* ---------- 0.3 demos: they only run while on screen ---------- */
  const onScreen = (el) => { let on = false; new IntersectionObserver((e) => { on = e[0].isIntersecting; }).observe(el); return () => on && !document.hidden; };
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));

  // notes: typing "[[" brings up suggestions, the link completes, the side panel picks it up
  function notesDemo(typing, pop, fresh) {
    if (!typing) return;
    const live = onScreen(typing.closest(".mock-notes"));
    const word = "Device flow";
    const finish = () => { typing.innerHTML = `<span class="wl">[[${word}]]</span>`; pop.classList.remove("is-open"); fresh.classList.add("is-in"); };
    if (reduced) { finish(); return; }
    (async () => {
      for (;;) {
        typing.textContent = ""; fresh.classList.remove("is-in"); pop.classList.remove("is-open");
        while (!live()) await nap(400);
        await nap(900);
        for (const ch of "[[De") { typing.textContent += ch; if (typing.textContent === "[[") {
          // the popup opens right under what's being typed
          const d = pop.parentElement.getBoundingClientRect(), t = typing.getBoundingClientRect();
          pop.style.left = `${Math.max(8, Math.min(t.left - d.left, d.width - pop.offsetWidth - 8))}px`;
          // below the text if it fits inside the window, otherwise above it, like a real editor
          const box = typing.closest(".mock-notes").getBoundingClientRect(), h = pop.offsetHeight;
          const up = t.bottom + 6 + h > box.bottom - 6;
          pop.classList.toggle("is-up", up);
          pop.style.top = `${up ? t.top - d.top - h - 6 : t.bottom - d.top + 6}px`;
          pop.classList.add("is-open");
        } await nap(190); }
        await nap(1000);
        finish();
        await nap(4200);
      }
    })();
  }
  notesDemo($("#mnTyping"), $("#mnPop"), $("#mnNew"));
  notesDemo($("#mnTyping2"), $("#mnPop2"), $("#mnNew2"));

  // debugger: the current line steps through the loop and the variables follow
  const dbg = $("#mockDbg");
  if (dbg) {
    const live = onScreen(dbg), line = $("#dbgLine"), vs = $("#dbgS"), vx = $("#dbgX");
    const STEPS = [[2, "0", "-"], [3, "0", "-"], [4, "0", "12"], [3, "12", "12"], [4, "12", "30"], [3, "42", "30"], [5, "42", "-"]];
    let i = 0;
    const show = () => { const [ln, sv, xv] = STEPS[i]; line.style.setProperty("--ln", ln - 1); vs.textContent = sv; vx.textContent = xv; };
    show();
    if (!reduced) setInterval(() => { if (!live()) return; i = (i + 1) % STEPS.length; show(); }, 1300);
  }

  // discord: each line flips between its template and what it turns into
  $$(".dc-l").forEach((el, n) => {
    el.textContent = el.dataset.val;
    if (reduced) return;
    const live = onScreen(el);
    let val = true;
    setTimeout(() => setInterval(() => {
      if (!live()) return;
      val = !val;
      el.classList.add("is-swap");
      setTimeout(() => { el.textContent = val ? el.dataset.val : el.dataset.tpl; el.classList.toggle("is-tpl", !val); el.classList.remove("is-swap"); }, 220);
    }, 2600), n * 500);
  });
})();
