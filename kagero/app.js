(function () {
  "use strict";
  var K = window.KG, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tr = function (en, ru) { return window.kgLang && kgLang() === "ru" ? ru : en; };
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del: function (k) { try { localStorage.removeItem(k); } catch (e) {} } };
  var N = 32, B32 = "0123456789abcdefghijklmnopqrstuv";
  var RGB = K.PAL.map(function (h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; });
  var parse = function (s) { var a = new Uint8Array(N * N); for (var i = 0; i < a.length; i++) a[i] = s[i] === "." ? 255 : B32.indexOf(s[i]); return a; };
  var pack = function (a) { var s = ""; for (var i = 0; i < a.length; i++) s += a[i] === 255 ? "." : B32[a[i]]; return s; };
  var SPIRIT = K.SPIRIT.map(parse);
  // Your own drawing from the home page, if there is one
  function saved() {
    try { var f = JSON.parse(store.get("kagero-draw")); if (Array.isArray(f) && f.length && f.length <= 16 && f.every(function (s) { return /^[0-9a-v.]{1024}$/.test(s); })) return f.map(parse); } catch (e) {}
    return null;
  }
  var css = function (n) { return getComputedStyle(root).getPropertyValue(n).trim(); };
  var hex = function (h) { if (h.length === 4) h = "#" + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
  var chk = [];
  function readChk() { chk = [hex(css("--c1")), hex(css("--c2"))]; }
  readChk();
  // paints one frame; under = [{f, c, a}] are onion skin layers on top
  function paint(ctx, f, o) {
    o = o || {}; var im = ctx.createImageData(N, N), d = im.data;
    for (var i = 0; i < N * N; i++) {
      var x = i % N, y = i / N | 0, p = i * 4, c = f[i] !== 255 ? RGB[f[i]] : null, r, g, b, a = 255;
      if (c) { r = c[0]; g = c[1]; b = c[2]; } else if (o.clear) { r = g = b = a = 0; } else { c = chk[(x + y) & 1]; r = c[0]; g = c[1]; b = c[2]; }
      if (o.onion) o.onion.forEach(function (n) { if (n.f[i] !== 255 && n.f[i] !== f[i]) { var q = RGB[n.f[i]]; r += ((q[0] + n.c[0]) / 2 - r) * n.a; g += ((q[1] + n.c[1]) / 2 - g) * n.a; b += ((q[2] + n.c[2]) / 2 - b) * n.a; } });
      d[p] = r; d[p + 1] = g; d[p + 2] = b; d[p + 3] = a;
    }
    ctx.putImageData(im, 0, 0);
  }
  var WARM = [240, 107, 53], COOL = [117, 199, 181];
  var typing = function (e) { return /^(input|textarea|select)$/i.test(e.target.tagName) && !/^(range|checkbox)$/.test(e.target.type); };

  /* menu, themes */
  var burger = $("#burger"), menu = $("#menu"), pick = $("#themeMenu"), tb = $("#themeBtn");
  function openMenu(v) { menu.classList.toggle("is-open", v); burger.setAttribute("aria-expanded", v); }
  function openPick(v) { pick.hidden = !v; tb.setAttribute("aria-expanded", v); }
  burger.addEventListener("click", function () { openPick(false); openMenu(!menu.classList.contains("is-open")); });
  tb.addEventListener("click", function () { openMenu(false); openPick(pick.hidden); });
  document.addEventListener("click", function (e) { if (!e.target.closest(".bar")) { openMenu(false); openPick(false); } else if (!e.target.closest(".pick")) openPick(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (!pick.hidden) { openPick(false); tb.focus(); } if (menu.classList.contains("is-open")) { openMenu(false); burger.focus(); } } });
  var onTheme = [];
  function mark() { var t = root.dataset.theme; $$("[data-set-theme]").forEach(function (b) { var on = b.dataset.setTheme === t; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); }); $('meta[name="theme-color"]').content = css("--panel"); }
  $$("[data-set-theme]").forEach(function (b) { b.addEventListener("click", function () { root.dataset.theme = b.dataset.setTheme; store.set("kagero-theme", b.dataset.setTheme); readChk(); mark(); onTheme.forEach(function (f) { f(); }); if (b.closest(".pick")) { openPick(false); tb.focus(); } }); });
  mark();

  /* screenshots are wide, so a tap opens them large and they can be moved around */
  var zoom = $("#zoom");
  if (zoom && zoom.showModal) (function () {
    var img = $("img", zoom), room = $(".zoom__in", zoom), from = null;
    function open(n) {
      from = n; img.src = n.currentSrc || n.src; img.alt = n.alt; var w = n.naturalWidth || +n.getAttribute("width"), h = n.naturalHeight || +n.getAttribute("height");
      img.style.width = Math.min(w, Math.max(innerWidth, Math.min(innerHeight * .8 * w / h, 1100))) + "px"; zoom.showModal(); room.scrollLeft = (room.scrollWidth - room.clientWidth) / 2; room.scrollTop = 0;
    }
    $$("img.shot").forEach(function (n) {
      if (n.closest("a,button")) return; n.tabIndex = 0; n.setAttribute("role", "button"); n.classList.add("is-zoom");
      n.addEventListener("click", function () { open(n); }); n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); open(n); } });
    });
    $(".zoom__x", zoom).addEventListener("click", function () { zoom.close(); });
    zoom.addEventListener("click", function (e) { if (e.target === zoom || e.target === room) zoom.close(); });
    zoom.addEventListener("close", function () { if (from) from.focus({ preventScroll: true }); });
  })();

  /* Kagero is a Windows program: a phone gets a way to send the page to a computer */
  var phone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform || "") && navigator.maxTouchPoints > 1), toPc = $("#toPc");
  if (phone && toPc) {
    toPc.hidden = false;
    $("button", toPc).addEventListener("click", function () {
      var url = "https://senzukisu.github.io/kagero/download.html", say = function (s) { $("[role=status]", toPc).textContent = s; };
      if (navigator.share) navigator.share({ title: "Kagero", url: url }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { say(tr("Copied", "Скопировано")); }, function () { say(url); }); else say(url);
    });
  }

  /* promo */
  $$(".promo").forEach(function (p) {
    var v = $("video", p), ch = $$("[data-t]", p);
    function start(t) { p.classList.add("is-on"); v.controls = true; if (t != null) { if (v.readyState > 0) v.currentTime = t; else v.addEventListener("loadedmetadata", function () { v.currentTime = t; }, { once: true }); } var r = v.play(); if (r) r.catch(function () {}); }
    $(".promo__play", p).addEventListener("click", function () { start(null); v.focus({ preventScroll: true }); });
    ch.forEach(function (b) { b.addEventListener("click", function () { start(+b.dataset.t); }); });
    v.addEventListener("timeupdate", function () { var on = null; ch.forEach(function (b) { if (v.currentTime >= +b.dataset.t - .2) on = b; }); ch.forEach(function (b) { b.classList.toggle("is-on", b === on); }); });
    v.addEventListener("ended", function () { p.classList.remove("is-on"); v.controls = false; v.load(); ch.forEach(function (b) { b.classList.remove("is-on"); }); });
  });

  /* hero: the word 陽炎, "heat haze", shimmering in whole pixels, and embers */
  var haze = $("#haze");
  if (haze) (function () {
    var x = haze.getContext("2d"), W, H, C = 5, em = [], vis = true, last = 0;
    function size() { var r = haze.parentNode.getBoundingClientRect(); W = haze.width = Math.ceil(r.width / C); H = haze.height = Math.ceil(r.height / C); draw(last); }
    function spawn(any) { return { x: Math.random() * W, y: any ? Math.random() * H : H + 1, v: .25 + Math.random() * .7, p: Math.random() * 6.3, c: Math.random() < .5 ? "--press" : "--accent", a: .3 + Math.random() * .6 }; }
    function draw(t) {
      x.clearRect(0, 0, W, H);
      var k = K.KANJI, s = Math.max(2, Math.min(4, Math.floor(W * .5 / k[0].length))), ox = Math.round(W * .04), oy = Math.round(H * .08);
      x.fillStyle = css("--panel");
      for (var r = 0; r < k.length * s; r++) {
        var row = k[r / s | 0], dx = Math.round(Math.sin(r * .22 - t / 420) * 1.6 + Math.sin(r * .09 - t / 900) * 1.4);
        for (var c = 0; c < row.length; c++) if (row[c] === "1") { var e = c; while (row[e] === "1") e++; x.fillRect(ox + c * s + dx, oy + r, (e - c) * s, 1); c = e; }
      }
      var col = { "--press": css("--press"), "--accent": css("--accent") };
      em.forEach(function (m) { x.globalAlpha = m.a * Math.min(1, m.y / H * 1.6); x.fillStyle = col[m.c]; x.fillRect(Math.round(m.x + Math.sin(m.y * .08 + m.p) * 3), Math.round(m.y), 1, 1); });
      x.globalAlpha = 1;
    }
    size(); for (var i = 0; i < 46; i++) em.push(spawn(true)); draw(0);
    addEventListener("resize", size); onTheme.push(function () { draw(last); });
    if (calm) return;
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(haze);
    (function loop(t) { requestAnimationFrame(loop); if (!vis || !t || t - last < 66) return; last = t; em.forEach(function (m, i) { m.y -= m.v; if (m.y < -1) em[i] = spawn(); }); draw(t); })();
  })();

  /* the working editor */
  if ($("#ed")) (function () {
    var ed = $("#ed"), cv = $("#edCanvas"), ctx = cv.getContext("2d"), box = $("#edFrames"), MS = 90;
    var frames = saved() || SPIRIT.map(function (f) { return f.slice(); }), cur = 0, tool = "b", pri = 12, sec = 1, mirror = false, onion = false, playing = !calm, undo = [], stroke = null, thumbs = [], touched = false;
    function state() { $("#edState").textContent = playing ? tr("playing", "просмотр") + " " + (cur + 1) + " / " + frames.length : tr("frame", "кадр") + " " + (cur + 1) + " / " + frames.length; }
    function draw() {
      var o = []; if (onion && !playing) { if (cur) o.push({ f: frames[cur - 1], c: WARM, a: .4 }); if (cur < frames.length - 1) o.push({ f: frames[cur + 1], c: COOL, a: .4 }); }
      paint(ctx, frames[cur], { onion: o }); state();
      thumbs.forEach(function (t, i) { t.b.classList.toggle("is-on", i === cur); });
    }
    function thumb(i) { if (thumbs[i]) paint(thumbs[i].x, frames[i]); }
    function build() {
      box.textContent = ""; thumbs = frames.map(function (f, i) {
        var b = document.createElement("button"), c = document.createElement("canvas"); b.type = "button"; c.width = c.height = N; b.append(c, String(i + 1)); b.setAttribute("aria-label", tr("Frame ", "Кадр ") + (i + 1));
        b.addEventListener("click", function () { play(false); cur = i; draw(); }); box.append(b); return { b: b, x: c.getContext("2d") };
      }); frames.forEach(function (_, i) { thumb(i); });
      $("#edDel").disabled = frames.length < 2; $("#edDup").disabled = frames.length >= 16; draw();
    }
    function play(v) { playing = v; $("#edPlay").textContent = v ? "■" : "▶"; $("#edPlay").setAttribute("aria-pressed", v); draw(); }
    function snap() { undo.push({ f: frames.map(function (f) { return f.slice(); }), c: cur }); if (undo.length > 60) undo.shift(); }
    function save() { store.set("kagero-draw", JSON.stringify(frames.map(pack))); }
    function back() { var u = undo.pop(); if (!u) return; play(false); frames = u.f; cur = u.c; build(); save(); }
    function setTool(t) { tool = t; $$("[data-tool]", ed).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.tool === t); }); }
    function colours() { $("#edPri").style.background = K.PAL[pri]; $("#edSec").style.background = K.PAL[sec]; $$("#edPal button").forEach(function (b, i) { b.classList.toggle("is-on", i === pri); }); }
    function put(x, y, c) { if (x < 0 || y < 0 || x >= N || y >= N) return; frames[cur][y * N + x] = c; if (mirror) frames[cur][y * N + N - 1 - x] = c; }
    function line(a, b, c) { var dx = Math.abs(b[0] - a[0]), dy = -Math.abs(b[1] - a[1]), sx = a[0] < b[0] ? 1 : -1, sy = a[1] < b[1] ? 1 : -1, e = dx + dy, x = a[0], y = a[1]; for (;;) { put(x, y, c); if (x === b[0] && y === b[1]) break; var e2 = 2 * e; if (e2 >= dy) { e += dy; x += sx; } if (e2 <= dx) { e += dx; y += sy; } } }
    function fill(x, y, c) { var f = frames[cur], from = f[y * N + x]; if (from === c) return; var q = [[x, y]]; while (q.length) { var p = q.pop(), i = p[1] * N + p[0]; if (p[0] < 0 || p[1] < 0 || p[0] >= N || p[1] >= N || f[i] !== from) continue; f[i] = c; q.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]); } }
    function at(e) { var r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * N), Math.floor((e.clientY - r.top) / r.height * N)]; }
    cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    cv.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 && e.button !== 2) return; e.preventDefault(); ed.focus({ preventScroll: true });
      if (!touched) { touched = true; $("#edHint").hidden = true; }
      if (playing) play(false);
      var p = at(e), right = e.button === 2;
      if (p[0] < 0 || p[1] < 0 || p[0] >= N || p[1] >= N) return;
      if (tool === "i") { var v = frames[cur][p[1] * N + p[0]]; if (v !== 255) { if (right) sec = v; else pri = v; colours(); } return; }
      snap(); var c = tool === "e" ? 255 : right ? sec : pri;
      if (tool === "g") { fill(p[0], p[1], c); draw(); thumb(cur); save(); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (err) {} stroke = { p: p, c: c }; put(p[0], p[1], c); draw();
    });
    cv.addEventListener("pointermove", function (e) { if (!stroke) return; (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { var p = at(q); line(stroke.p, p, stroke.c); stroke.p = p; }); draw(); });
    function end() { if (!stroke) return; stroke = null; thumb(cur); save(); }
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    K.PAL.forEach(function (h, i) { var b = document.createElement("button"); b.type = "button"; b.style.background = h; b.title = h; b.setAttribute("aria-label", h); b.addEventListener("click", function () { pri = i; if (tool === "e" || tool === "i") setTool("b"); colours(); }); b.addEventListener("contextmenu", function (e) { e.preventDefault(); sec = i; colours(); }); $("#edPal").append(b); });
    $$("[data-tool]", ed).forEach(function (b) { b.addEventListener("click", function () { setTool(b.dataset.tool); }); });
    var act = {
      mirror: function () { mirror = !mirror; $("#edMirror").setAttribute("aria-pressed", mirror); },
      onion: function () { onion = !onion; $("#edOnion").setAttribute("aria-pressed", onion); if (onion && playing) play(false); else draw(); },
      swap: function () { var t = pri; pri = sec; sec = t; colours(); },
      dup: function () { if (frames.length >= 16) return; play(false); snap(); frames.splice(cur + 1, 0, frames[cur].slice()); cur++; build(); save(); thumbs[cur].b.scrollIntoView({ block: "nearest", inline: "nearest" }); },
      del: function () { if (frames.length < 2) return; play(false); snap(); frames.splice(cur, 1); cur = Math.min(cur, frames.length - 1); build(); save(); },
      reset: function () { snap(); frames = SPIRIT.map(function (f) { return f.slice(); }); cur = 0; build(); store.del("kagero-draw"); play(!calm); },
      save: function () {
        var c = document.createElement("canvas"); c.width = N * frames.length; c.height = N; var x = c.getContext("2d"), t = document.createElement("canvas"); t.width = t.height = N;
        frames.forEach(function (f, i) { paint(t.getContext("2d"), f, { clear: true }); x.drawImage(t, i * N, 0); });
        c.toBlob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "sprite-sheet-" + frames.length + "x32.png"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); });
      }
    };
    $("#edMirror").onclick = act.mirror; $("#edOnion").onclick = act.onion; $("#edUndo").onclick = back; $("#edSwap").onclick = act.swap; $("#edDup").onclick = act.dup; $("#edDel").onclick = act.del; $("#edReset").onclick = act.reset; $("#edSave").onclick = act.save; $("#edPlay").onclick = function () { play(!playing); };
    ed.addEventListener("keydown", function (e) {
      var k = e.code;
      if ((e.ctrlKey || e.metaKey) && k === "KeyZ" && !e.shiftKey) { e.preventDefault(); back(); return; }
      if (e.altKey && k === "KeyD") { e.preventDefault(); act.dup(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === "KeyB" || k === "KeyE" || k === "KeyG" || k === "KeyI") setTool(k[3].toLowerCase());
      else if (k === "KeyX") act.swap(); else if (k === "KeyO") act.onion();
      else if (k === "Enter" && e.target.tagName !== "BUTTON") play(!playing);
      else if (k === "Comma" || k === "Period") { play(false); cur = (cur + (k === "Comma" ? frames.length - 1 : 1)) % frames.length; draw(); }
    });
    var t0 = 0, seen = true; new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(cv);
    (function loop(t) { requestAnimationFrame(loop); if (!playing || !seen || !t || t - t0 < MS) return; t0 = t; cur = (cur + 1) % frames.length; draw(); })();
    onTheme.push(function () { frames.forEach(function (_, i) { thumb(i); }); draw(); }); document.addEventListener("kg-lang", state);
    setTool("b"); colours(); build(); play(playing);
  })();

  /* tool strip */
  $$(".strip__row .ti").forEach(function (b) { b.addEventListener("click", function () { $$(".strip__row .ti").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); $$(".strip__info p").forEach(function (p) { p.hidden = p.dataset.k !== b.dataset.k; }); }); });

  /* palette */
  if ($("#pal")) K.PAL.forEach(function (h) { var b = document.createElement("button"); b.type = "button"; b.style.background = h; b.setAttribute("aria-label", h); b.title = h; b.addEventListener("click", function () { var ok = function () { $("#palMsg").textContent = tr("Copied ", "Скопировано: ") + h; }; if (navigator.clipboard) navigator.clipboard.writeText(h).then(ok, function () { $("#palMsg").textContent = h; }); else $("#palMsg").textContent = h; }); $("#pal").append(b); });

  /* copy buttons */
  $$(".copy").forEach(function (b) { b.addEventListener("click", function () { var t = $("pre", b.closest(".win")).textContent, say = function (s) { var o = b.innerHTML; b.textContent = s; b.disabled = true; setTimeout(function () { b.disabled = false; b.textContent = tr("Copy", "Копировать"); }, 1500); }; navigator.clipboard ? navigator.clipboard.writeText(t).then(function () { say(tr("Copied", "Готово")); }, function () { say(tr("Couldn't copy", "Не вышло")); }) : say(tr("Couldn't copy", "Не вышло")); }); });

  /* section links */
  var side = $$(".side a");
  if (side.length) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) side.forEach(function (a) { var on = a.hash === "#" + e.target.id; a.classList.toggle("is-on", on); if (on) { var p = a.parentNode; if (p.scrollWidth > p.clientWidth) p.scrollLeft = a.offsetLeft - 40; } }); }); }, { rootMargin: "-20% 0px -70% 0px" }); side.forEach(function (a) { io.observe($(a.hash)); }); }

  /* bouncing ball */
  if ($("#ball")) (function () {
    var x = $("#ball").getContext("2d"), r = $("#ballMs"), on = $("#ballOnion"), i = 0, H = [5, 12, 20, 12];
    var F = H.map(function (top, n) { var f = new Uint8Array(N * N).fill(255), sq = n === 2; for (var q = 0; q < N; q++) for (var y = 28; y < N; y++) f[y * N + q] = y === 28 ? 18 : 17; var a = sq ? 5.2 : 4.6, b = sq ? 3.7 : 4.6, cy = sq ? 24 : top + 4.5; for (var y2 = 0; y2 < 28; y2++) for (var q2 = 0; q2 < N; q2++) { var u = (q2 - 15.5) / a, v = (y2 - cy) / b, d = u * u + v * v; if (d <= 1) f[y2 * N + q2] = d > .68 ? 10 : (u + .3) * (u + .3) + (v + .35) * (v + .35) < .12 ? 14 : 12; } return f; });
    function draw() { paint(x, F[i], { onion: on.checked ? [{ f: F[(i + 3) % 4], c: WARM, a: .4 }, { f: F[(i + 1) % 4], c: COOL, a: .4 }] : null }); }
    function step() { i = (i + 1) % 4; draw(); setTimeout(step, i === 2 ? +r.value : 130); }
    r.addEventListener("input", function () { $("#ballOut").textContent = r.value + " ms"; }); on.addEventListener("change", draw); onTheme.push(draw);
    draw(); if (!calm) setTimeout(step, 130);
  })();

  /* shortcuts */
  if ($("#keys")) (function () {
    var rows = $$(".key"), inp = $("#keyFind");
    // on a phone the groups are closed at first, the list is long
    var slim = matchMedia("(max-width:620px)"), heads = $$(".keys__h");
    function fold(b, shut) { b.closest("section").classList.toggle("is-shut", shut); b.setAttribute("aria-expanded", !shut); }
    function folds() { heads.forEach(function (b, i) { b.disabled = !slim.matches; fold(b, slim.matches && i > 0); }); }
    heads.forEach(function (b) { b.addEventListener("click", function () { fold(b, !b.closest("section").classList.contains("is-shut")); }); });
    folds(); if (slim.addEventListener) slim.addEventListener("change", folds);
    inp.addEventListener("input", function () { if (slim.matches && inp.value.trim()) heads.forEach(function (b) { fold(b, false); }); });
    inp.addEventListener("input", function () { var q = inp.value.trim().toLowerCase().replace(/\s*\+\s*/g, "+"), any = false; rows.forEach(function (r) { r.hidden = q && r.dataset.find.indexOf(q) < 0; if (!r.hidden) any = true; }); $$("#keys section").forEach(function (s) { s.hidden = !$(".key:not([hidden])", s); }); $("#keyNone").hidden = any; });
    var map = { Escape: "Esc", Comma: ",", Period: ".", BracketLeft: "[", BracketRight: "]", Equal: "+", Minus: "-", NumpadAdd: "+", NumpadSubtract: "-", NumpadEnter: "Enter" };
    document.addEventListener("keydown", function (e) {
      if (typing(e) || e.repeat || (e.target.closest && e.target.closest("button,a,summary") && e.key === "Enter")) return;
      var k = map[e.code] || e.code.replace(/^(Key|Digit|Numpad)/, ""), c = (e.ctrlKey ? "Ctrl+" : "") + (e.altKey ? "Alt+" : "") + (e.shiftKey && k !== "+" ? "Shift+" : "") + k, alt = (e.ctrlKey ? "Ctrl+" : "") + (e.shiftKey ? "Shift+" : "") + (e.altKey ? "Alt+" : "") + k;
      var hit = rows.filter(function (r) { var l = r.dataset.combo.split("|"); return !r.hidden && (l.indexOf(c) >= 0 || l.indexOf(alt) >= 0); })[0]; if (!hit) return;
      hit.classList.add("is-hit"); var b = hit.getBoundingClientRect(); if (b.top < 70 || b.bottom > innerHeight) hit.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); clearTimeout(hit._t); hit._t = setTimeout(function () { hit.classList.remove("is-hit"); }, 1400);
    });
  })();

  /* plugin commands, same rules as the Lua sources in the repository */
  if ($("#lab")) (function () {
    var x = $("#lab").getContext("2d"), P = RGB[12], S = RGB[1], px, msg = $("#labMsg");
    function reset() { var f = SPIRIT[3]; px = []; for (var i = 0; i < N * N; i++) px.push(f[i] === 255 || i >= K.GROUND * N ? null : RGB[f[i]].slice()); }
    var at = function (a, b) { return a < 0 || b < 0 || a >= N || b >= N ? null : px[b * N + a]; }, SIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = SIDE.concat([[1, 1], [-1, -1], [1, -1], [-1, 1]]);
    function show() { var im = x.createImageData(N, N); px.forEach(function (c, i) { c = c || chk[(i % N + (i / N | 0)) & 1]; im.data.set([c[0], c[1], c[2], 255], i * 4); }); x.putImageData(im, 0, 0); }
    function where(t) { var o = []; for (var y = 0; y < N; y++) for (var a = 0; a < N; a++) if (t(a, y, px[y * N + a])) o.push(y * N + a); return o; }
    function set(l, c) { l.forEach(function (i) { px[i] = c ? c.slice() : null; }); return l.length; }
    function each(f) { var n = 0; px = px.map(function (c) { if (!c) return c; n++; return f(c); }); return n; }
    function hue(c) { var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, M = Math.max(r, g, b), d = M - Math.min(r, g, b); if (!d) return c; var h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h + .5) % 6; var q = d * (1 - Math.abs(h % 2 - 1)), m = M - d, t = [[d, q, 0], [q, d, 0], [0, d, q], [0, q, d], [q, 0, d], [d, 0, q]][h | 0]; return t.map(function (v) { return Math.round((v + m) * 255); }); }
    var toward = function (t) { return function (c) { return c.map(function (v) { return Math.round(v + (t - v) * .25); }); }; };
    var CMD = {
      invert: function () { return each(function (c) { return c.map(function (v) { return 255 - v; }); }); },
      gray: function () { return each(function (c) { var v = Math.floor(.299 * c[0] + .587 * c[1] + .114 * c[2] + .5); return [v, v, v]; }); },
      outline: function () { return set(where(function (a, y, c) { return !c && SIDE.some(function (d) { return at(a + d[0], y + d[1]); }); }), P); },
      stray: function () { return set(where(function (a, y, c) { return c && !ALL.some(function (d) { return at(a + d[0], y + d[1]); }); }), null); },
      shadow: function () { return set(where(function (a, y, c) { return !c && at(a - 1, y - 1); }), S); },
      inner: function () { return set(where(function (a, y, c) { return c && SIDE.some(function (d) { return !at(a + d[0], y + d[1]); }); }), P); },
      hue: function () { return each(hue); }, light: function () { return each(toward(255)); }, dark: function () { return each(toward(0)); }
    };
    $$("[data-cmd]").forEach(function (b) { b.addEventListener("click", function () { if (b.dataset.cmd === "reset") { reset(); msg.textContent = ""; } else { var n = CMD[b.dataset.cmd](); msg.textContent = b.textContent + tr(": pixels changed, ", ": изменено пикселей, ") + n; } show(); }); });
    onTheme.push(show); reset(); show();
  })();

  /* footer: ground, and the spirit (or your drawing) walking on it */
  (function () {
    var c = document.createElement("canvas"); c.width = N; c.height = 5; var g = c.getContext("2d"), f = SPIRIT[0], G = K.GROUND;
    for (var y = 0; y < 5; y++) for (var a = 0; a < N; a++) { g.fillStyle = K.PAL[y === 0 ? 18 : f[(G + y) * N + a]]; g.fillRect(a, y, 1, 1); }
    root.style.setProperty("--ground", "url(" + c.toDataURL() + ")");
    var w = $("#walker"), x = w.getContext("2d"), i = 0, dir = 1, pos = 0, last = 0, seen = false;
    var FR = (saved() || SPIRIT).map(function (f) { var o = f.slice(); for (var k = G * N; k < N * N; k++) o[k] = 255; return o; });
    // a hat for the winter weeks: it sits on the first wide row, whatever the flame does
    if (root.classList.contains("winter") && !saved()) FR.forEach(function (o) {
      for (var y = 0, n = 0, l = 0; y < N; y++) { n = 0; l = -1; for (var a = 0; a < N; a++) if (o[y * N + a] !== 255) { if (l < 0) l = a; n = a - l + 1; } if (n >= 11) break; }
      if (y >= N || y < 9) return; for (var k = 0; k < y * N; k++) o[k] = 255;
      var m = l + (n >> 1); [[2, 1, 10], [4, 0, 10], [6, 0, 10], [8, 0, 10], [10, 0, 10], [n, 0, 7], [n + 2, 0, 7]].forEach(function (r, i) { for (var a = 0; a < r[0]; a++) { var c = r[2] === 10 && a < r[0] / 4 ? 9 : r[2] === 7 && a < 2 ? 6 : r[2]; o[(y - 6 + i) * N + m - (r[0] >> 1) + a + r[1]] = c; } });
      [[1, -8], [2, -8], [1, -7], [2, -7]].forEach(function (d) { o[(y + d[1]) * N + m + d[0]] = 7; });
    });
    function put() { w.style.setProperty("--x", Math.round(pos / 4) * 4 + "px"); }
    pos = Math.min(innerWidth * .08, 120); paint(x, FR[0], { clear: true }); put(); if (calm) return;
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(w.parentNode);
    (function loop(t) { requestAnimationFrame(loop); if (!seen || !t || t - last < 90) return; last = t; i = (i + 1) % FR.length; pos += dir * 4; if (pos > innerWidth - 136) dir = -1; if (pos < 0) dir = 1; paint(x, FR[i], { clear: true }); put(); })();
  })();

  /* latest release, kept for 30 minutes so GitHub isn't asked on every page */
  if ($("[data-rel]")) (function () {
    var KEY = "kagero-release", c = null; try { c = JSON.parse(store.get(KEY)); } catch (e) {}
    function size(n) { return (n / 1048576).toFixed(1) + " MB"; }
    function show(r) {
      if (!r || !r.v) return;
      $$("[data-rel]").forEach(function (n) { var k = n.dataset.rel; if (k === "version") n.textContent = r.v; else if (k === "date") n.textContent = new Date(r.d).toLocaleDateString(tr("en-GB", "ru-RU"), { day: "numeric", month: "long", year: "numeric" }); else if ((k === "setup" || k === "zip") && r[k]) n.href = r[k][0]; else if (k === "setupsize" && r.setup) n.textContent = size(r.setup[1]); else if (k === "zipsize" && r.zip) n.textContent = size(r.zip[1]); });
    }
    var LATEST = "https://github.com/senzukisu/kagero/releases/latest", cur = c && c.v ? c : null;
    // a stage of the road is done when the latest version has reached it
    function road(v) { var li = $$(".road [data-v]").filter(function (n) { return +n.dataset.v <= parseFloat(v); }).pop(); $$(".road [data-v]").forEach(function (n) { n.classList.toggle("is-now", n === li); }); }
    var fill = show; show = function (r) { fill(r); if (phone && !toPc) $$("[data-rel=setup]").forEach(function (n) { n.href = "download.html"; }); if (r && r.v) road(r.v); };
    show(cur); document.addEventListener("kg-lang", function () { show(cur); });
    if (c && Date.now() - c.t < 18e5) return;
    fetch("https://api.github.com/repos/senzukisu/kagero/releases/latest").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var find = function (re) { var a = (j.assets || []).filter(function (a) { return re.test(a.name); })[0]; return a && /^https:\/\/github\.com\/senzukisu\/kagero\//.test(a.browser_download_url) ? [a.browser_download_url, a.size] : null; };
      cur = { t: Date.now(), v: String(j.tag_name).replace(/^v/, ""), d: j.published_at, setup: find(/setup\.exe$/), zip: find(/windows-x64\.zip$/) }; store.set(KEY, JSON.stringify(cur)); show(cur);
    }).catch(function () { $$("[data-rel=setup],[data-rel=zip]").forEach(function (n) { if (!phone || toPc) n.href = LATEST; }); });
  })();
  // a link to one question opens it
  function openAt() { var n = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (n && n.tagName === "DETAILS") n.open = true; }
  addEventListener("hashchange", openAt); openAt();
})();
