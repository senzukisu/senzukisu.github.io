/* Published ReiCod notes: GitHub gists marked with #reicod.
 *
 * How the app publishes a note (this is the whole contract):
 *   - a secret gist: link-only, not listed anywhere (public ones from older
 *     ReiCod versions still work). Settings sync uses a secret gist described
 *     exactly "ReiCod settings", with no #reicod, so it never counts as a note
 *   - its description contains "#reicod"; the rest of it is the title,
 *     e.g. "Borrow checker cheatsheet #reicod"
 *   - one or more .md files; [[Other note]] links point at other files
 *     of the same gist (by file name without .md)
 * Then it opens at  note.html?g=<gist id>. Notes are link-only: a profile shows visitors
 * nothing unless the owner turns a note on there. The owner's own list is built from notes
 * they opened or added by link, and is kept privately by the reicod-auth worker (/mynotes).
 *
 * A small, safe Markdown renderer: everything is escaped first, then only
 * a known set of tags is put back.
 */
(() => {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const MARK = /#reicod\b/i;
  const isNote = (g) => g && MARK.test(g.description || "") && Object.keys(g.files || {}).some((f) => /\.(md|markdown)$/i.test(f));
  const titleOf = (g) => {
    const t = (g.description || "").replace(MARK, "").trim();
    if (t) return t;
    const f = Object.keys(g.files || {}).find((n) => /\.md$/i.test(n));
    return f ? f.replace(/\.md$/i, "") : "Untitled";
  };
  const safeUrl = (u) => (/^(https?:\/\/|#|\.?\/|[\w-]+\.html)/i.test(u) ? u : "#");

  function inline(s, ctx) {
    const codes = [];
    s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
    s = esc(s);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a, u) => /^https:\/\//i.test(u) ? `<img src="${u}" alt="${a}" loading="lazy">` : a);
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${safeUrl(u)}" target="_blank" rel="noopener nofollow">${t}</a>`);
    s = s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, name, alias) => {
      const target = ctx && ctx.resolve ? ctx.resolve(name.trim()) : null;
      const label = alias || name;
      return target ? `<a class="wl" href="${target}">${label}</a>` : `<span class="wl wl--none" title="Not published">${label}</span>`;
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>").replace(/~~([^~]+)~~/g, "<s>$1</s>");
    s = s.replace(/(^|\s)#([A-Za-zА-Яа-я][\w\-/А-Яа-я]*)/g, '$1<span class="tag">#$2</span>');
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
  }

  function render(src, ctx) {
    const lines = src.replace(/\r\n?/g, "\n").replace(/^---\n[\s\S]*?\n---\n/, "").split("\n");
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      let m;
      if ((m = l.match(/^```\s*([\w+-]*)/))) {
        const body = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) body.push(lines[i++]);
        i++;
        out.push(`<pre><code${m[1] ? ` data-lang="${esc(m[1])}"` : ""}>${esc(body.join("\n"))}</code></pre>`);
        continue;
      }
      if (!l.trim()) { i++; continue; }
      if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { const n = Math.min(m[1].length + 1, 6); out.push(`<h${n}>${inline(m[2], ctx)}</h${n}>`); i++; continue; }
      if (/^(\*\s*){3,}$|^(-\s*){3,}$/.test(l.trim())) { out.push("<hr>"); i++; continue; }
      if (/^>\s?/.test(l)) {
        const q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
        out.push(`<blockquote>${render(q.join("\n"), ctx)}</blockquote>`); continue;
      }
      if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
        const ordered = /^\s*\d/.test(l), items = [];
        while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, ""));
        const lis = items.map((t) => {
          const task = t.match(/^\[([ xX])\]\s+(.*)$/);
          return task ? `<li class="task${task[1] !== " " ? " is-done" : ""}"><span class="box" aria-hidden="true"></span>${inline(task[2], ctx)}</li>` : `<li>${inline(t, ctx)}</li>`;
        }).join("");
        out.push(ordered ? `<ol>${lis}</ol>` : `<ul>${lis}</ul>`); continue;
      }
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s)/.test(lines[i])) para.push(lines[i++]);
      out.push(`<p>${inline(para.join(" "), ctx)}</p>`);
    }
    return out.join("\n");
  }

  // Full Markdown (GFM: tables, task lists, footnote-free) through marked +
  // DOMPurify, with highlight.js for code. Falls back to render() above
  // if the libraries didn't load.
  const slug = (s, used) => {
    let b = s.toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s+/g, "-") || "section", k = b, n = 1;
    while (used.has(k)) k = `${b}-${++n}`;
    used.add(k); return k;
  };
  function full(src, ctx) {
    src = src.replace(/\r\n?/g, "\n").replace(/^---\n[\s\S]*?\n---\n/, "");
    if (!window.marked || !window.DOMPurify) { const el = document.createElement("div"); el.innerHTML = render(src, ctx); return el; }
    // wiki links and #tags, but never inside code
    const parts = src.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
    src = parts.map((p, i) => i % 2 ? p : p
      .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, name, alias) => {
        const t = ctx && ctx.resolve ? ctx.resolve(name.trim()) : null, label = esc(alias || name);
        return t ? `<a class="wl" href="${t}">${label}</a>` : `<span class="wl--none" title="Not published">${label}</span>`;
      })
      .replace(/(^|[ \t(])#([A-Za-zА-Яа-яЁё][\wА-Яа-яЁё/-]*)/gm, '$1<span class="tag">#$2</span>')
      .replace(/==([^=\n]+)==/g, "<mark>$1</mark>")).join("");
    const html = DOMPurify.sanitize(marked.parse(src, { gfm: true }), { ADD_ATTR: ["target"] });
    const el = document.createElement("div");
    el.innerHTML = html;
    const used = new Set();
    el.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach((h) => {
      h.id = slug(h.textContent, used);
      const a = document.createElement("a"); a.className = "anchor"; a.href = `#${h.id}`; a.textContent = "#"; a.setAttribute("aria-hidden", "true");
      h.prepend(a);
    });
    el.querySelectorAll("table").forEach((t) => { const w = document.createElement("div"); w.className = "tbl"; t.replaceWith(w); w.append(t); });
    el.querySelectorAll("a[href]").forEach((a) => { if (/^https?:/i.test(a.getAttribute("href"))) { a.target = "_blank"; a.rel = "noopener nofollow"; } });
    el.querySelectorAll("blockquote").forEach((q) => {
      const p = q.firstElementChild, m = p && p.tagName === "P" && p.innerHTML.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i);
      if (!m) return;
      const kind = m[1].toLowerCase();
      p.innerHTML = p.innerHTML.slice(m[0].length);
      if (!p.textContent.trim()) p.remove();
      q.className = `callout callout--${kind}`;
      const t = document.createElement("span"); t.className = "callout__t"; t.dataset.kind = kind; t.textContent = kind[0].toUpperCase() + kind.slice(1);
      q.prepend(t);
    });
    el.querySelectorAll("pre > code").forEach((c) => {
      const lang = ((c.className.match(/language-([\w+#-]+)/) || [])[1] || "");
      if (lang) c.parentElement.dataset.lang = lang;
      if (window.hljs) { try { if (!lang || hljs.getLanguage(lang)) hljs.highlightElement(c); } catch { /* plain is fine */ } }
      const b = document.createElement("button"); b.type = "button"; b.className = "copy"; b.textContent = "Copy";
      c.parentElement.append(b);
    });
    return el;
  }

  const SEEN = "reicod-notes-seen";
  const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN)) || []; } catch { return []; } };
  function remember(g) {
    if (!g || !g.owner) return;
    const list = seen().filter((n) => n.id !== g.id);
    list.unshift({ id: g.id, title: titleOf(g), owner: String(g.owner.login || "").toLowerCase(), at: g.updated_at, files: Object.keys(g.files || {}).filter((f) => /\.(md|markdown)$/i.test(f)).length, seen: Date.now() });
    try { localStorage.setItem(SEEN, JSON.stringify(list.slice(0, 60))); } catch { /* full */ }
  }
  function forget(id) { try { localStorage.setItem(SEEN, JSON.stringify(seen().filter((n) => n.id !== id))); } catch { /* ignore */ } }
  const mine = (login) => seen().filter((n) => n.owner === String(login || "").toLowerCase());

  window.ReiNotes = { render, full, isNote, titleOf, esc, remember, forget, mine };
})();
