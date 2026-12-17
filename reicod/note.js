(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const T = (en, ru) => window.rcLang.t(en, ru);
  const ru = () => document.documentElement.lang === "ru";
  const { full, isNote, titleOf, esc } = window.ReiNotes;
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
    el.querySelectorAll(".copy").forEach((b) => { b.textContent = T("Copy", "Копировать"); });
    el.querySelectorAll(".callout__t").forEach((t) => { if (ru()) t.textContent = { note: "Заметка", tip: "Совет", important: "Важно", warning: "Внимание", caution: "Осторожно" }[t.dataset.kind]; });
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
    const d = new Date(gist.updated_at).toLocaleDateString(ru() ? "ru-RU" : "en-US", { day: "numeric", month: "long", year: "numeric" });
    const words = files.reduce((a, f) => a + ((f.content || "").match(/\S+/g) || []).length, 0);
    $("#nMeta").textContent = `${T("Updated", "Обновлено")} ${d} · ${words} ${T("words", ru() ? (words % 10 === 1 && words % 100 !== 11 ? "слово" : [2, 3, 4].includes(words % 10) && ![12, 13, 14].includes(words % 100) ? "слова" : "слов") : "words")}`;
  }

  async function load() {
    if (!id) return fail(T("Which note?", "Какая заметка?"), T("This link is missing the note. Ask for the full link.", "В ссылке нет заметки. Попросите полную ссылку."));
    let r;
    try { r = await fetch(`https://api.github.com/gists/${id}`, { headers: { Accept: "application/vnd.github+json" } }); }
    catch { return fail(T("Couldn't reach GitHub", "Не удалось связаться с GitHub"), T("Check your connection and reload.", "Проверьте соединение и обновите страницу.")); }
    if (r.status === 403 || r.status === 429) return fail(T("GitHub asked us to slow down", "GitHub попросил притормозить"), T("Try again in a few minutes.", "Попробуйте через несколько минут."));
    if (!r.ok) return fail(T("This note isn't here", "Этой заметки нет"), T("It may have been unpublished, or the link is wrong.", "Возможно, её сняли с публикации или ссылка неверная."));
    gist = await r.json();
    if (!isNote(gist)) return fail(T("This gist isn't a ReiCod note", "Этот gist не заметка ReiCod"), T("Only notes published from ReiCod open here.", "Здесь открываются только заметки, опубликованные из ReiCod."));
    files = Object.values(gist.files).filter((f) => /\.(md|markdown)$/i.test(f.filename));
    // big files come truncated: fetch the raw text
    await Promise.all(files.filter((f) => f.truncated && f.raw_url).map(async (f) => { try { f.content = await (await fetch(f.raw_url)).text(); } catch { /* keep the part we have */ } }));

    const o = gist.owner || {};
    $("#nAvatar").src = o.avatar_url ? `${o.avatar_url}&s=56` : "assets/icon-256.png";
    $("#nAuthor").textContent = o.login ? `@${o.login}` : T("anonymous", "аноним");
    $("#nBy").href = o.login ? `profile.html?u=${encodeURIComponent(o.login)}` : "#";
    $("#nTitle").textContent = titleOf(gist);
    $("#nGist").href = gist.html_url;
    const fb = $("#nFiles");
    fb.hidden = files.length < 2;
    fb.innerHTML = files.map((f) => `<button type="button" role="tab" data-f="${esc(f.filename)}">${esc(key(f.filename))}</button>`).join("");
    meta();
    $("#nGate").hidden = true;
    $("#note").hidden = false;
    show(new URLSearchParams(location.search).get("f") || files[0].filename);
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
    try { await navigator.clipboard.writeText(b.parentElement.querySelector("code").textContent); } catch { return; }
    b.textContent = T("Copied", "Скопировано");
    setTimeout(() => { b.textContent = T("Copy", "Копировать"); }, 1400);
  });
    addEventListener("popstate", () => { if (files.length) show(new URLSearchParams(location.search).get("f")); });
  $("#nShare").addEventListener("click", async () => {
    const url = location.href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); } catch { return; }
    const s = $("#nShare span"); s.textContent = T("Link copied", "Ссылка скопирована");
    setTimeout(() => { s.textContent = T("Share", "Поделиться"); }, 1600);
  });
  document.addEventListener("rc:lang", () => { if (gist) { meta(); show(cur.filename); } });
  load();
})();
