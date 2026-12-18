(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const T = (en, ru, uk) => window.rcLang.t(en, ru, uk);
  const ru = () => document.documentElement.lang === "ru";
  const uk = () => document.documentElement.lang === "uk";
  const slav = () => ru() || uk(); // Russian and Ukrainian share the plural rules
  const { full, isNote, titleOf, esc, remember } = window.ReiNotes;
  const id = (new URLSearchParams(location.search).get("g") || "").replace(/[^\w]/g, "");
  let gist = null, files = [], cur = null;

  function fail(h, p) {
    $("#note").hidden = true;
    const g = $("#nGate"); g.hidden = false;
    $("#nGateH").textContent = h; $("#nGateP").textContent = p;
  }
  const key = (f) => f.replace(/\.(md|markdown)$/i, "").toLowerCase();

  function show(name) {
    cur = files.find((f) => f.filename === name) || files[0];
    const resolve = (n) => { const f = files.find((x) => key(x.filename) === n.toLowerCase()); return f ? `?g=${id}&f=${encodeURIComponent(f.filename)}` : null; };
    const el = full(cur.content || "", { resolve });
    el.querySelectorAll(".copy").forEach((b) => { b.textContent = T("Copy", "Копировать", "Копіювати"); });
    el.querySelectorAll(".callout__t").forEach((t) => { if (ru()) t.textContent = { note: "Заметка", tip: "Совет", important: "Важно", warning: "Внимание", caution: "Осторожно" }[t.dataset.kind];
      if (uk()) t.textContent = { note: "Примітка", tip: "Порада", important: "Важливо", warning: "Увага", caution: "Обережно" }[t.dataset.kind]; });
    $("#nBody").replaceChildren(...el.childNodes);
    toc();
    $("#nFiles").querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.f === cur.filename)));
    const h1 = files.length > 1 ? `${titleOf(gist)} · ${key(cur.filename)}` : titleOf(gist);
    document.title = `${h1} · ReiCod`;
  }

  let spy = null;
  function toc() {
    const hs = [...$("#nBody").querySelectorAll("h1[id],h2[id],h3[id]")];
    const box = $("#nToc"); box.hidden = hs.length < 3;
    $("#nTocList").innerHTML = hs.map((h) => `<a class="l${h.tagName === "H3" ? 3 : 2}" href="#${h.id}">${esc(h.textContent.replace(/^#/, ""))}</a>`).join("");
    if (spy) spy.disconnect();
    if (box.hidden) return;
    spy = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) $("#nTocList").querySelectorAll("a").forEach((a) => a.classList.toggle("is-on", a.getAttribute("href") === `#${e.target.id}`)); });
    }, { rootMargin: "-90px 0px -70% 0px" });
    hs.forEach((h) => spy.observe(h));
  }

  function meta() {
    const d = new Date(gist.updated_at).toLocaleDateString(window.rcLang.locale(), { day: "numeric", month: "long", year: "numeric" });
    const words = files.reduce((a, f) => a + ((f.content || "").match(/\S+/g) || []).length, 0);
    $("#nMeta").textContent = `${T("Updated", "Обновлено", "Оновлено")} ${d} · ${words} ${slav() ? (words % 10 === 1 && words % 100 !== 11 ? (uk() ? "слово" : "слово") : [2, 3, 4].includes(words % 10) && ![12, 13, 14].includes(words % 100) ? (uk() ? "слова" : "слова") : (uk() ? "слів" : "слов")) : "words"}`;
  }

  async function load() {
    if (!id) return fail(T("Which note?", "Какая заметка?", "Яка нотатка?"), T("This link is missing the note. Ask for the full link.", "В ссылке нет заметки. Попросите полную ссылку.", "У посиланні немає нотатки. Попросіть повне посилання."));
    let r;
    try { r = await fetch(`https://api.github.com/gists/${id}`, { headers: { Accept: "application/vnd.github+json" } }); }
    catch { return fail(T("Couldn't reach GitHub", "Не удалось связаться с GitHub", "Не вдалося зв’язатися з GitHub"), T("Check your connection and reload.", "Проверьте соединение и обновите страницу.", "Перевірте з’єднання й оновіть сторінку.")); }
    if (r.status === 403 || r.status === 429) return fail(T("GitHub asked us to slow down", "GitHub попросил притормозить", "GitHub попросив пригальмувати"), T("Try again in a few minutes.", "Попробуйте через несколько минут.", "Спробуйте за кілька хвилин."));
    if (!r.ok) return fail(T("This note isn't here", "Этой заметки нет", "Цієї нотатки немає"), T("It may have been unpublished, or the link is wrong.", "Возможно, её сняли с публикации или ссылка неверная.", "Можливо, її зняли з публікації або посилання неправильне."));
    gist = await r.json();
    if (!isNote(gist)) return fail(T("This gist isn't a ReiCod note", "Этот gist не заметка ReiCod", "Цей gist не нотатка ReiCod"), T("Only notes published from ReiCod open here.", "Здесь открываются только заметки, опубликованные из ReiCod.", "Тут відкриваються лише нотатки, опубліковані з ReiCod."));
    files = Object.values(gist.files).filter((f) => /\.(md|markdown)$/i.test(f.filename));
    // big files come truncated: fetch the raw text
    await Promise.all(files.filter((f) => f.truncated && f.raw_url).map(async (f) => { try { f.content = await (await fetch(f.raw_url)).text(); } catch { /* keep the part we have */ } }));

    const o = gist.owner || {};
    $("#nAvatar").src = o.avatar_url ? `${o.avatar_url}&s=56` : "assets/icon-256.png";
    $("#nAuthor").textContent = o.login ? `@${o.login}` : T("anonymous", "аноним", "анонім");
    $("#nBy").href = o.login ? `profile.html?u=${encodeURIComponent(o.login)}` : "#";
    $("#nTitle").textContent = titleOf(gist);
    $("#nGist").href = gist.html_url;
    const fb = $("#nFiles");
    fb.hidden = files.length < 2;
    fb.innerHTML = files.map((f) => `<button type="button" role="tab" data-f="${esc(f.filename)}">${esc(key(f.filename))}</button>`).join("");
    meta();
    remember(gist);
    $("#nGate").hidden = true;
    $("#note").hidden = false;
    show(new URLSearchParams(location.search).get("f") || files[0].filename);
    if (location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(() => t.scrollIntoView(), 50); }
  }

  $("#nFiles").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    history.replaceState(null, "", `?g=${id}&f=${encodeURIComponent(b.dataset.f)}`);
    show(b.dataset.f);
  });
  $("#nBody").addEventListener("click", (e) => {
    const a = e.target.closest("a.wl"); if (!a) return;
    e.preventDefault();
    const f = new URLSearchParams(a.getAttribute("href")).get("f");
    history.pushState(null, "", a.getAttribute("href")); show(f); scrollTo({ top: 0, behavior: "smooth" });
  });
  $("#nBody").addEventListener("click", async (e) => {
    const b = e.target.closest(".copy"); if (!b) return;
    if (!(await copyText(b.parentElement.querySelector("code").textContent))) return;
    clearTimeout(b._t); b.classList.add("is-copied"); b.textContent = T("Copied", "Скопировано", "Скопійовано");
    b._t = setTimeout(() => { b.classList.remove("is-copied"); b.textContent = T("Copy", "Копировать", "Копіювати"); }, 1400);
  });
    addEventListener("popstate", () => { if (files.length) show(new URLSearchParams(location.search).get("f")); });
  // sharing: the system sheet on phones, a small menu everywhere else
  const shareUrl = () => location.origin + location.pathname + location.search;
  const shareTitle = () => document.title.replace(/ · ReiCod$/, "");
  const menu = $("#nShareMenu"), btn = $("#nShare");
  const toggle = (open) => { menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
  // the system share sheet only on phones; on a computer our own menu, which always works
  const phone = () => !!navigator.share && matchMedia("(pointer: coarse)").matches && innerWidth <= 820;
  async function openShare() {
    if (phone()) {
      try { await navigator.share({ title: shareTitle(), text: T("A note from ReiCod", "Заметка из ReiCod", "Нотатка з ReiCod"), url: shareUrl() }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    toggle(menu.hidden);
    if (!menu.hidden) menu.querySelector("button").focus();
  }
  // clipboard with a fallback for browsers that block the async API
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* try the old way */ }
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove(); return ok;
  }
  // "Copied" with a check mark, then it fades back to what the button said
  const CHECK = '<svg class="ns__ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function flash(el, text) {
    const s = el.querySelector("span") || el;
    if (!el.dataset.label) el.dataset.label = s.textContent;
    clearTimeout(el._t); clearTimeout(el._t2);
    if (!el.querySelector(".ns__ok")) el.insertAdjacentHTML("afterbegin", CHECK);
    el.classList.remove("is-back"); el.classList.add("is-copied");
    s.textContent = text;
    el._t = setTimeout(() => {
      el.classList.add("is-back");
      el._t2 = setTimeout(() => {
        s.textContent = el.dataset.label; delete el.dataset.label;
        el.classList.remove("is-copied", "is-back");
        const ok = el.querySelector(".ns__ok"); if (ok) ok.remove();
        if (s.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          s.animate([{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" });
          const ic = el.querySelector("svg"); if (ic && ic.animate) ic.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" });
        }
      }, 220);
    }, 1600);
  }
  btn.addEventListener("click", openShare);
  $("#nShareTop").addEventListener("click", () => { $("#nShareBox").scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(openShare, 350); });
  menu.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-share]"); if (!b) return;
    const url = shareUrl(), title = shareTitle(), u = encodeURIComponent(url), t = encodeURIComponent(title);
    const open = (href) => { window.open(href, "_blank", "noopener"); toggle(false); };
    switch (b.dataset.share) {
      case "copy": flash(b, (await copyText(url)) ? T("Link copied", "Ссылка скопирована", "Посилання скопійовано") : T("Couldn't copy", "Не удалось скопировать", "Не вдалося скопіювати")); return;
      case "md": flash(b, (await copyText(`[${title}](${url})`)) ? T("Markdown link copied", "Markdown-ссылка скопирована", "Markdown-посилання скопійовано") : T("Couldn't copy", "Не удалось скопировать", "Не вдалося скопіювати")); return;
      case "tg": return open(`https://t.me/share/url?url=${u}&text=${t}`);
      case "x": return open(`https://twitter.com/intent/tweet?url=${u}&text=${t}`);
      case "reddit": return open(`https://www.reddit.com/submit?url=${u}&title=${t}`);
      case "mail": location.href = `mailto:?subject=${t}&body=${u}`; toggle(false);
    }
  });
  document.addEventListener("click", (e) => { if (!menu.hidden && !e.target.closest("#nShareBox") && !e.target.closest("#nShareTop")) toggle(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { toggle(false); btn.focus(); } });
  // the "#" next to a heading copies a link straight to that section
  $("#nBody").addEventListener("click", async (e) => {
    const a = e.target.closest("a.anchor"); if (!a) return;
    e.preventDefault();
    const url = `${shareUrl()}${a.getAttribute("href")}`;
    history.replaceState(null, "", a.getAttribute("href"));
    if (!(await copyText(url))) return;
    const h = a.parentElement; h.dataset.copied = T("link copied", "ссылка скопирована", "посилання скопійовано");
    setTimeout(() => { delete h.dataset.copied; }, 1400);
  });
  document.addEventListener("rc:lang", () => { if (gist) { meta(); show(cur.filename); } });
  load();
})();
