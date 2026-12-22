/* News: posts the admin writes in the admin panel, kept by the reicod-auth worker.
   news.html lists them (pinned first); news.html?p=<id> opens one. Bodies are Markdown. */
(() => {
  "use strict";
  const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://127.0.0.1:8787" : "https://reicod-auth.takamaryyui.workers.dev";
  const T = (en, ru, uk) => (window.rcLang ? window.rcLang.t(en, ru, uk) : en);
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const TAGS = { news: ["News", "Новости", "Новини", '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2h-1M8 9h5M8 13h5M8 16h3"/>'], release: ["Release", "Релиз", "Реліз", '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>'], update: ["Update", "Обновление", "Оновлення", '<path d="M20 11a8 8 0 0 0-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.5l2-2.5M20 20v-5h-5"/>'], guide: ["Guide", "Гайд", "Гайд", '<path d="M12 6c-2-1.5-5-2-8-1.500v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-13c-3-.5-6 0-8 1.500zM12 6v13"/>'], event: ["Event", "Событие", "Подія", '<path d="M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M12 12.500l.9 1.800 2 .3-1.400 1.400.3 2-1.800-.9-1.800.9.3-2-1.400-1.400 2-.3z"/>'] };
  const tagName = (t) => { const x = TAGS[t] || TAGS.news; return T(x[0], x[1], x[2]); };
  const date = (t) => new Date(t).toLocaleDateString(window.rcLang ? window.rcLang.locale() : "en", { day: "numeric", month: "long", year: "numeric" });
  const plain = (md) => md.replace(/```[\s\S]*?```/g, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[![A-Z]+\]/g, " ").replace(/[#>*_`~|]+/g, " ").replace(/(^|\s)-+(?=\s)/g, " ").replace(/\s+/g, " ").trim();
  const mins = (md) => Math.max(1, Math.round(plain(md).split(" ").length / 200));
  // the first real paragraph; headings and lists make a poor summary
  const intro = (md, n) => {
    const x = plain(md.replace(/```[\s\S]*?```/g, "").split(/\n\s*\n/).find((q) => /^[^#>|`!\-*\s]/.test(q) && plain(q).length > 30) || md);
    return x.length <= n ? x : `${x.slice(0, n).replace(/\s+\S*$/, "")}…`;
  };
  const isAdmin = () => { try { const s = window.rcAuth && window.rcAuth.profile; return !!s && String(s.id) === "204467243"; } catch { return false; } };
  let posts = null, tag = "all", find = "", orig = false, rels = null;
  // the post in the site's language when there is a translation, otherwise the original
  const site = () => (window.rcLang ? window.rcLang.get() : "en");
  const view = (p) => {
    const l = site(), x = !orig && l !== (p.lang || "en") && p.tr && p.tr[l];
    return x ? { ...p, title: x.title || p.title, body: x.body || p.body, shownLang: l } : { ...p, shownLang: p.lang || "en" };
  };
  const LNAME = { en: ["English", "английском", "англійською"], ru: ["Russian", "русском", "російською"], uk: ["Ukrainian", "украинском", "українською"] };
  const origTag = (p) => (p.shownLang !== site() ? `<b class="ntag ntag--orig" title="${esc(T("Not translated yet", "Перевода пока нет", "Перекладу поки немає"))}">${esc(T(`In ${LNAME[p.shownLang][0]}`, `На ${LNAME[p.shownLang][1]}`, `${LNAME[p.shownLang][2][0].toUpperCase()}${LNAME[p.shownLang][2].slice(1)}`))}</b>` : "");

  const pic = (p) => (p.cover ? `<span class="ncard__img"><img src="${esc(p.cover)}" alt="" loading="lazy"></span>` : `<span class="ncard__img ncard__img--none" data-tag="${esc(p.tag)}"><svg viewBox="0 0 24 24" aria-hidden="true">${(TAGS[p.tag] || TAGS.news)[3]}</svg></span>`);
  const card = (p0, lead) => { const p = view(p0); return `<a class="ncard${lead ? " ncard--lead" : ""}" href="news.html?p=${encodeURIComponent(p.id)}">
      ${pic(p)}
      <span class="ncard__body">
        <span class="ncard__meta"><b class="ntag" data-tag="${esc(p.tag)}">${esc(tagName(p.tag))}</b>${p.pinned ? `<b class="ntag ntag--pin">${T("Pinned", "Закреплено", "Закріплено")}</b>` : ""}${origTag(p)}</span>
        <b class="ncard__t">${esc(p.title)}</b>
        <span class="ncard__x">${esc(intro(p.body, lead ? 260 : 150))}</span>
        <span class="ncard__foot"><span>${date(p.at)}</span><span>${mins(p.body)} ${T("min read", "мин чтения", "хв читання")}</span></span>
      </span></a>`; };

  function drawList() {
    if (!posts) return;
    const used = [...new Set(posts.map((p) => p.tag))], many = posts.length > 6;
    $("#newsTags").innerHTML = used.length > 1 ? [["all", T("All", "Все", "Усі")], ...used.map((t) => [t, tagName(t)])].map(([k, n]) => `<button type="button" role="tab" data-tag="${k}" aria-selected="${tag === k}">${esc(n)}</button>`).join("") : "";
    const f = $("#newsFind"); f.hidden = !many; f.placeholder = T("Search the news", "Поиск по новостям", "Пошук у новинах"); f.setAttribute("aria-label", f.placeholder);
    $("#newsBar").hidden = used.length < 2 && !many;
    const q = find.trim().toLowerCase(), all = tag === "all" && !q;
    const list = posts.filter((p) => { const v = view(p); return (tag === "all" || p.tag === tag) && (!q || `${v.title} ${plain(v.body)}`.toLowerCase().includes(q)); });
    // the first post is shown large, the rest under it
    $("#newsLead").innerHTML = all && list.length ? card(list[0], true) : "";
    const rest = all ? list.slice(1) : list;
    $("#newsGrid").innerHTML = rest.map((p) => card(p)).join("") || (list.length ? "" : `<p class="news__empty">${posts.length ? T("Nothing found.", "Ничего не нашлось.", "Нічого не знайдено.") : T("No news yet. Check back soon.", "Новостей пока нет. Загляните позже.", "Новин поки немає. Зазирніть пізніше.")}</p>`);
    $("#newsRss").href = `https://reicod-auth.takamaryyui.workers.dev/feed.xml${site() === "en" ? "" : `?lang=${site()}`}`;
    drawRels();
  }
  // the latest versions, from the copy of GitHub releases our server keeps
  function drawRels() {
    const l = (rels || []).filter((r) => !r.draft).slice(0, 5);
    $("#newsRel").hidden = !l.length; if (!l.length) return;
    $("#newsRelH").textContent = T("Latest versions", "Последние версии", "Останні версії");
    $("#newsRelAll").textContent = T("All versions on GitHub", "Все версии на GitHub", "Усі версії на GitHub");
    $("#newsRelList").innerHTML = l.map((r, i) => {
      const name = String(r.name || "").replace(/^\s*reicod\s*/i, "").replace(r.tag_name, "").replace(r.tag_name.replace(/^v/, ""), "").replace(/^[\s:–—-]+/, "").trim();
      return `<li><a href="${esc(r.html_url)}" target="_blank" rel="noopener"><b>${esc(r.tag_name.replace(/^v/, ""))}</b><span class="nrel__n">${esc(name)}${i === 0 ? `<i>${T("current", "текущая", "поточна")}</i>` : ""}</span><time>${date(r.published_at)}</time></a></li>`;
    }).join("");
  }

  async function md(el, src) {
    // marked/DOMPurify load with defer; wait a moment for them
    for (let i = 0; i < 20 && !(window.marked && window.DOMPurify && window.ReiNotes); i++) await new Promise((r) => setTimeout(r, 100));
    el.innerHTML = "";
    el.append(window.ReiNotes ? window.ReiNotes.full(src) : Object.assign(document.createElement("p"), { textContent: src }));
    if (window.hljs) el.querySelectorAll("pre code").forEach((c) => window.hljs.highlightElement(c));
  }

  const metaHtml = (p) => `<b class="ntag" data-tag="${esc(p.tag)}">${esc(tagName(p.tag))}</b>${p.pinned ? `<b class="ntag ntag--pin">${T("Pinned", "Закреплено", "Закріплено")}</b>` : ""}${origTag(p)}<span>${date(p.at)}</span><span>${mins(p.body)} ${T("min read", "мин чтения", "хв читання")}</span>${p.edited ? `<span title="${date(p.edited)}">${T("edited", "изменено", "змінено")}</span>` : ""}`;
  // contents of a long post, on the right
  let spy = null;
  function drawToc() {
    const hs = [...$("#postBody").querySelectorAll("h2")], toc = $("#postToc");
    spy = null;
    toc.hidden = hs.length < 3; $("#post").classList.toggle("has-toc", !toc.hidden); if (toc.hidden) return;
    const label = (h) => { const c = h.cloneNode(true); c.querySelectorAll(".anchor").forEach((a) => a.remove()); return c.textContent.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").trim(); };
    hs.forEach((h, i) => { if (!h.id) h.id = `s${i + 1}`; });
    toc.setAttribute("aria-label", T("In this post", "В этой новости", "У цій новині"));
    toc.innerHTML = `<b>${T("In this post", "В этой новости", "У цій новині")}</b>${hs.map((h) => `<a href="#${encodeURIComponent(h.id)}">${esc(label(h))}</a>`).join("")}`;
    const links = [...toc.querySelectorAll("a")];
    links.forEach((a, i) => { a.onclick = (e) => { e.preventDefault(); hs[i].scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }; });
    const on = (i) => links.forEach((a, k) => { if (k === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    spy = () => { let i = 0; hs.forEach((h, k) => { if (h.getBoundingClientRect().top < innerHeight * .35) i = k; }); on(i); };
    spy();
  }
  // title, meta and text in the site's language (or the original); runs again on a language switch
  let run = 0;
  async function drawPost(p0) {
    const p = view(p0), me = ++run;
    document.title = `${p.title} · ReiCod`;
    $("#postTitle").textContent = p.title;
    $("#post").lang = p.shownLang;
    drawMeta(p);
    // a translated post says so and lets you read the original
    const l = site(), from = p0.lang || "en", has = l !== from && p0.tr && p0.tr[l], tr = $("#postTr");
    tr.hidden = !has;
    if (has) tr.innerHTML = `<span>${orig ? T("This is the original.", "Это оригинал.", "Це оригінал.") : T(`Translated from ${LNAME[from][0]}.`, { en: "Переведено с английского.", ru: "Переведено с русского.", uk: "Переведено с украинского." }[from], { en: "Перекладено з англійської.", ru: "Перекладено з російської.", uk: "Перекладено з української." }[from])}</span><button type="button" id="postOrig">${orig ? T("Show the translation", "Показать перевод", "Показати переклад") : T("Show the original", "Показать оригинал", "Показати оригінал")}</button>`;
    const box = document.createElement("div"); await md(box, p.body || "");
    if (me !== run) return;
    $("#postBody").replaceChildren(...box.childNodes);
    drawToc(); drawMore(p0); progress();
  }
  function drawMore(p0) {
    const l = (posts || []).filter((x) => x.id !== p0.id).sort((a, b) => (b.tag === p0.tag) - (a.tag === p0.tag) || b.at - a.at).slice(0, 3), was = orig;
    orig = false;
    $("#postMore").hidden = !l.length;
    $("#postMore").innerHTML = l.length ? `<h2>${T("More news", "Ещё новости", "Ще новини")}</h2><div class="news__grid">${l.map((x) => card(x)).join("")}</div>` : "";
    orig = was;
  }
  const progress = () => {
    if ($("#post").hidden) return;
    if (spy) spy();
    const r = $("#postBody").getBoundingClientRect(), way = r.height - innerHeight * .6;
    $("#postBar").style.setProperty("--p", way > 0 ? Math.min(1, Math.max(0, (innerHeight * .4 - r.top) / way)) : 1);
  };
  addEventListener("scroll", progress, { passive: true }); addEventListener("resize", progress);
  async function openPost(id) {
    $("#newsList").hidden = true; $("#post").hidden = false;
    let p = posts && posts.find((x) => x.id === id);
    if (!p) { const r = await fetch(`${API}/posts?id=${encodeURIComponent(id)}`).catch(() => null); p = r && r.ok ? await r.json() : null; }
    if (!p) { $("#postTitle").textContent = T("This post is gone", "Этой новости больше нет", "Цієї новини більше немає"); $("#postBody").textContent = ""; $("#postShare").hidden = true; return; }
    current = p; await drawPost(p);
    const c = $("#postCover"); if (p.cover) { c.src = p.cover; c.hidden = false; } else c.hidden = true;
    const e = $("#postEdit"); if (isAdmin()) { e.hidden = false; e.href = `profile.html#admin/news/${encodeURIComponent(p.id)}`; }
    $("#postShare").onclick = async () => {
      const url = location.href;
      if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: view(p).title, url }); return; } catch { return; } }
      try { await navigator.clipboard.writeText(url); } catch { /* old browser */ }
      const b = $("#postShare span"), was = b.textContent; b.textContent = T("Link copied", "Ссылка скопирована", "Посилання скопійовано");
      setTimeout(() => { b.textContent = was; }, 1600);
    };
  }

  async function start() {
    const r = await fetch(`${API}/posts`).catch(() => null);
    posts = r && r.ok ? await r.json() : [];
    const id = new URLSearchParams(location.search).get("p");
    if (id) openPost(id); else drawList();
    if (!r || !r.ok) $("#newsLead").innerHTML = `<p class="news__empty">${T("Couldn't load the news. Try again later.", "Не удалось загрузить новости. Попробуйте позже.", "Не вдалося завантажити новини. Спробуйте пізніше.")}</p>`;
  }
  if (!new URLSearchParams(location.search).get("p")) fetch(`${API}/releases`).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && d.releases) { rels = d.releases; drawRels(); } }).catch(() => {});
  $("#newsFind").addEventListener("input", (e) => { find = e.target.value; drawList(); });
  $("#postTr").addEventListener("click", (e) => { if (e.target.closest("#postOrig") && current) { orig = !orig; drawPost(current).then(() => { const b = $("#postOrig"); if (b) b.focus({ preventScroll: true }); }); } });
  $("#newsTags").addEventListener("click", (e) => { const b = e.target.closest("[data-tag]"); if (b) { tag = b.dataset.tag; drawList(); } });
  // switching the language redraws whatever is open: the list, or the tag, date and reading time of a post
  let current = null;
  const drawMeta = (p) => { $("#postMeta").innerHTML = metaHtml(p); };
  document.addEventListener("rc:lang", () => { orig = false; if (!$("#newsList").hidden) drawList(); else if (current) drawPost(current); });
  start();
})();
