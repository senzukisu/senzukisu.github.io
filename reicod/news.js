/* News: posts the admin writes in the admin panel, kept by the reicod-auth worker.
   news.html lists them (pinned first); news.html?p=<id> opens one. Bodies are Markdown. */
(() => {
  "use strict";
  const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://127.0.0.1:8787" : "https://reicod-auth.takamaryyui.workers.dev";
  const T = (en, ru, uk) => (window.rcLang ? window.rcLang.t(en, ru, uk) : en);
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const TAGS = { news: ["News", "Новости", "Новини", "📰"], release: ["Release", "Релиз", "Реліз", "📦"], update: ["Update", "Обновление", "Оновлення", "🛠️"], guide: ["Guide", "Гайд", "Гайд", "📘"], event: ["Event", "Событие", "Подія", "🎉"] };
  const tagName = (t) => { const x = TAGS[t] || TAGS.news; return T(x[0], x[1], x[2]); };
  const date = (t) => new Date(t).toLocaleDateString(window.rcLang ? window.rcLang.locale() : "en", { day: "numeric", month: "long", year: "numeric" });
  const plain = (md) => md.replace(/```[\s\S]*?```/g, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[#>*_`~|-]+/g, " ").replace(/\s+/g, " ").trim();
  const mins = (md) => Math.max(1, Math.round(plain(md).split(" ").length / 200));
  const isAdmin = () => { try { const s = window.rcAuth && window.rcAuth.profile; return !!s && String(s.id) === "204467243"; } catch { return false; } };
  let posts = null, tag = "all";
  // the post in the site's language when there is a translation, otherwise the original
  const site = () => (window.rcLang ? window.rcLang.get() : "en");
  const view = (p) => {
    const l = site(), x = l !== (p.lang || "en") && p.tr && p.tr[l];
    return x ? { ...p, title: x.title || p.title, body: x.body || p.body, shownLang: l } : { ...p, shownLang: p.lang || "en" };
  };
  const LNAME = { en: ["English", "английском", "англійською"], ru: ["Russian", "русском", "російською"], uk: ["Ukrainian", "украинском", "українською"] };
  const origTag = (p) => (p.shownLang !== site() ? `<b class="ntag ntag--orig" title="${esc(T("Not translated yet", "Перевода пока нет", "Перекладу поки немає"))}">${esc(T(`In ${LNAME[p.shownLang][0]}`, `На ${LNAME[p.shownLang][1]}`, `${LNAME[p.shownLang][2][0].toUpperCase()}${LNAME[p.shownLang][2].slice(1)}`))}</b>` : "");

  const card = (p0, i) => { const p = view(p0); return `<a class="ncard${p.pinned ? " is-pinned" : ""}${p.cover ? "" : " no-cover"}" href="news.html?p=${encodeURIComponent(p.id)}" style="--d:${Math.min(i, 8) * 60}ms">
      ${p.cover ? `<span class="ncard__img"><img src="${esc(p.cover)}" alt="" loading="lazy"></span>` : `<span class="ncard__img ncard__img--none" data-tag="${esc(p.tag)}"><i>${(TAGS[p.tag] || TAGS.news)[3]}</i></span>`}
      <span class="ncard__body">
        <span class="ncard__meta"><b class="ntag" data-tag="${esc(p.tag)}">${esc(tagName(p.tag))}</b>${p.pinned ? `<b class="ntag ntag--pin">📌 ${T("Pinned", "Закреплено", "Закріплено")}</b>` : ""}${origTag(p)}<span>${date(p.at)}</span></span>
        <b class="ncard__t">${esc(p.title)}</b>
        <span class="ncard__x">${esc(plain(p.body).slice(0, 180))}${plain(p.body).length > 180 ? "…" : ""}</span>
        <span class="ncard__more">${T("Read", "Читать", "Читати")} · ${mins(p.body)} ${T("min", "мин", "хв")} →</span>
      </span></a>`; };

  function drawList() {
    const grid = $("#newsGrid");
    if (!posts) return;
    const used = [...new Set(posts.map((p) => p.tag))];
    $("#newsTags").innerHTML = used.length > 1 ? [["all", T("All", "Все", "Усі")], ...used.map((t) => [t, tagName(t)])].map(([k, n]) => `<button type="button" role="tab" data-tag="${k}" aria-selected="${tag === k}">${esc(n)}</button>`).join("") : "";
    const list = posts.filter((p) => tag === "all" || p.tag === tag);
    grid.innerHTML = list.length ? list.map(card).join("") : `<p class="news__empty">${T("No news yet. Check back soon.", "Новостей пока нет. Загляните позже.", "Новин поки немає. Зазирніть пізніше.")}</p>`;
    grid.classList.toggle("has-lead", tag === "all" && list.length > 2);
  }

  async function md(el, src) {
    // marked/DOMPurify load with defer; wait a moment for them
    for (let i = 0; i < 20 && !(window.marked && window.DOMPurify && window.ReiNotes); i++) await new Promise((r) => setTimeout(r, 100));
    el.innerHTML = "";
    el.append(window.ReiNotes ? window.ReiNotes.full(src) : Object.assign(document.createElement("p"), { textContent: src }));
    if (window.hljs) el.querySelectorAll("pre code").forEach((c) => window.hljs.highlightElement(c));
  }

  const metaHtml = (p) => `<b class="ntag" data-tag="${esc(p.tag)}">${esc(tagName(p.tag))}</b>${p.pinned ? `<b class="ntag ntag--pin">📌</b>` : ""}${origTag(p)}<span>${date(p.at)}</span><span>${mins(p.body)} ${T("min read", "мин чтения", "хв читання")}</span>${p.edited ? `<span title="${date(p.edited)}">${T("edited", "изменено", "змінено")}</span>` : ""}`;
  // title, meta and text in the site's language (or the original); runs again on a language switch
  async function drawPost(p0) {
    const p = view(p0);
    document.title = `${p.title} · ReiCod`;
    $("#postTitle").textContent = p.title;
    $("#post").lang = p.shownLang;
    drawMeta(p);
    await md($("#postBody"), p.body || "");
  }
  async function openPost(id) {
    $("#newsList").hidden = true; $("#post").hidden = false;
    let p = posts && posts.find((x) => x.id === id);
    if (!p) { const r = await fetch(`${API}/posts?id=${encodeURIComponent(id)}`).catch(() => null); p = r && r.ok ? await r.json() : null; }
    if (!p) { $("#postTitle").textContent = T("This post is gone", "Этой новости больше нет", "Цієї новини більше немає"); $("#postBody").textContent = ""; return; }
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
    if (!r || !r.ok) $("#newsGrid").innerHTML = `<p class="news__empty">${T("Couldn't load the news. Try again later.", "Не удалось загрузить новости. Попробуйте позже.", "Не вдалося завантажити новини. Спробуйте пізніше.")}</p>`;
  }
  $("#newsTags").addEventListener("click", (e) => { const b = e.target.closest("[data-tag]"); if (b) { tag = b.dataset.tag; drawList(); } });
  // switching the language redraws whatever is open: the list, or the tag, date and reading time of a post
  let current = null;
  const drawMeta = (p) => { $("#postMeta").innerHTML = metaHtml(p); };
  document.addEventListener("rc:lang", () => { if (!$("#newsList").hidden) drawList(); else if (current) drawPost(current); });
  start();
})();
