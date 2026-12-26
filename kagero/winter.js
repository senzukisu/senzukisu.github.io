// Winter look. The small script in <head> turns it on until January 10, 2027 (the class "winter").
// After that date nothing here runs and the site looks as before. winter.js and winter.css can be deleted then.
(function () {
  "use strict";
  var root = document.documentElement; if (!root.classList.contains("winter")) return;
  var KEY = "kagero-snow", calm = matchMedia("(prefers-reduced-motion: reduce)").matches, on = true;
  try { on = localStorage.getItem(KEY) !== "off"; } catch (e) {}
  var tr = function (en, ru) { return window.kgLang && kgLang() === "ru" ? ru : en; };

  /* snow: one page pixel is four screen pixels, everything moves in whole steps */
  var cv = document.createElement("canvas"), x = cv.getContext("2d"), C = 4, W, H, fl = [], last = 0, col = "", run = false;
  cv.className = "snow"; cv.setAttribute("aria-hidden", "true"); document.body.append(cv);
  function flake(any) { var big = Math.random() < .22; return { x: Math.random() * W, y: any ? Math.random() * H : -2, v: big ? .5 + Math.random() * .3 : .2 + Math.random() * .3, p: Math.random() * 6.3, big: big, a: big ? .6 : .3 + Math.random() * .35 }; }
  function size() {
    var w = Math.ceil(innerWidth / C), h = Math.ceil(innerHeight / C); if (w === W && h === H) return;
    W = cv.width = w; H = cv.height = h; var n = Math.min(70, Math.round(W * H / 620)); while (fl.length < n) fl.push(flake(true)); fl.length = n; draw();
  }
  function colour() { col = getComputedStyle(root).getPropertyValue("--snow").trim() || "#fff"; }
  function draw() {
    x.clearRect(0, 0, W, H); x.fillStyle = col;
    fl.forEach(function (f) {
      var a = Math.round(f.x + Math.sin(f.y * .06 + f.p) * 3), b = Math.round(f.y); x.globalAlpha = f.a;
      if (f.big) { x.fillRect(a - 1, b, 3, 1); x.fillRect(a, b - 1, 1, 3); } else x.fillRect(a, b, 1, 1);
    });
    x.globalAlpha = 1;
  }
  function loop(t) {
    if (!on) { run = false; return; } requestAnimationFrame(loop); if (t - last < 66) return; last = t;
    fl.forEach(function (f, i) { f.y += f.v; if (f.y > H + 2) fl[i] = flake(); }); draw();
  }
  function start() { cv.hidden = !on; if (on && !calm && !run) { run = true; requestAnimationFrame(loop); } }
  colour(); size(); addEventListener("resize", size); start();
  new MutationObserver(function () { colour(); draw(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  /* the switch lives in the theme menu */
  var menu = document.getElementById("themeMenu"), sw = document.createElement("button"), box = document.createElement("i"), word = document.createElement("span");
  sw.type = "button"; sw.className = "snowbtn"; sw.append(box, word); menu.append(sw);
  function text() { word.textContent = on ? tr("Snow is on", "Снег идёт") : tr("Snow is off", "Снег выключен"); sw.setAttribute("aria-pressed", on); sw.classList.toggle("is-on", on); if (note) note.firstChild.textContent = tr("Holiday palettes: gingerbread, garlands, a winter fair", "Праздничные палитры: пряники, гирлянды, зимняя ярмарка"); }
  sw.addEventListener("click", function () { on = !on; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {} text(); start(); });

  /* a way to the holiday palettes from the home page */
  var fine = document.querySelector(".hero__text .fine"), note = null;
  if (fine) { note = document.createElement("p"); note.className = "wnote"; var a = document.createElement("a"); a.href = "palettes.html?topic=holiday"; note.append(a); fine.after(note); }
  text(); document.addEventListener("kg-lang", text);
})();
