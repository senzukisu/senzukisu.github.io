// The palette page. Palettes live in assets/palettes.json; "sprite" and "map" are optional:
// map = which colour each of the 13 sprite shades takes. Without it the nearest colours are used.
(function () {
  "use strict";
  var SPRITES = {"potion": "......####............#lk#............#ii#...........######...........#hg#............#gg#...........#ggff#.........#ffffee#.......#fddddcce#......#ddcccccb#.....#dcccccbbbb#....#cccbbbbbaa#....#bbbbbbaaaa#.....#aaaaaaaa#.......########....................", "mushroom": ".....................######........##ddddcc##.....#ddllcccccc#...#dcclkcccjjbb#..#cccccbbbjjbb#.#cckkbbbbbbbaaa##bbkjbbbiiaaaaa##aaaaaaaiiaaaaa#.##############.....#hhhggg#........#ggggff#........#gffffe#.......#eeeeeeee#......##########...................", "tree": ".....#####.........##dddcc##......#dddcccccc#....#ddccclcccbb#...#cclccccbbbb#..#ccccccbbbjbbb#.#ccccbbbbbbbaa#.#ccbbjbbbaaaaa#..#aabbbaaiaaa#....##aaaaaaa##.......##hhg##..........#ggf#...........#fff#..........#eeeee#........#########....................", "house": "...........##.........##..#gg#.......#dd#.#gg#......#cccc##gf#.....#ccccbb#ee#....#ccbbbbbb##....#bbbbbbaaaa#...#aaaaaaaaaaaa#...############....#gggfffffee#....#gllfeefkke#....#fjjf##eiie#....#ffff##eeee#....#eeee##eeee#....############...................", "chest": "..................................############...#dddddddccccc#.#ddhdddcccccgcb##ddhdcccccccgbb##ddhccccccbaeaa##################gggggglkeeeeee########kj########ccgbb#ii#baeaa##cbfbbb##aaaeaa##bbfbbbaaaaaeaa##aaeaaaaaaaaeaa#################................", "cupcake": ".......##.............#lk#...........#iiii#..........######.........#ddddcc#.......#ddcccccc#......#cccccbbb#.....#cccbbbbbba#....#bbbbbbaaaa#...#aaaaaaaaaaaa#..##############...#hh#hh#gg#g#....#gg#gf#ff#e#.....#e#ee#ee##......##########...................", "face": "....########......##hhhhhggg##...#hhhhhggggggg#..#hhhhgggggggf#.#hhhgddddggffff##hggdddccccffff##ggddcccccbabff##ggd##cccb##bfe##ggc##cbbb##bee##ggcccbbbbbaaee#.#fcbbbaaaaaae#..#efabb##aaaee#...#e#aaaaaa#e#.....#.######.#.......#lllkkk#.......#jjjiiiii#...", "gem": "...................................##########.....#hhddccgggg#...#hhddccccgggg#.#hhddccccaagfee##################llccccbbbbfffe#.#lkccbbbbfffe#...#kjbbbbfffe#.....#ijbbfffe#.......#iiafee#.........#iaee#...........#ee#.............##.......................", "fish": ".......................................###......##....#ggg##....#h#.##ddddcc##..#hh#ddddcccccc#.#hggddgccccabbb#.#ggccffcbb#bbb#.#ggccffbbbbaaa##ggebbfbbbkkkk#.#ge#aabbakjii#..#e#.##ijjii##...##....#ee##............##.......................................", "flower": ".....................##..##.........#dd##cc#.......#dddccccb#......#dcclkbba#.......#ckkjjb#.......#ccbiibaa#......#abbaaaaa#.......#aa##aa#.........##hh##........##..#g#........#gg#.#f#.##.....#gef##f##ee#.....##ee#eeeee#.......########...................", "cat": "..##........##...#dd#......#cc#..#dhd######cgc#..#ddddcccccccb#.#dddcccccccbbbb##ddc##cccc##bbb##ccc#lcccb#kbbb##cccccbeeabbbbb##ccccc#aa#bbbaa#.#ccbbb##bbbaa#...#bbbbbbbaaa#....#bbabbbaaaa#....#bb#baaa#aa#....#aa#aaaa#aa#.....##.####.##..................."};
  // what the sprites look like by themselves: outline, then three materials from dark to light
  var OWN = ["17191f", "6e2c1f", "a53a26", "f06b35", "ff9d42", "4a4f5c", "767b88", "a5a9b5", "f0eee8", "c88b5a", "ffc56e", "ffe7a8", "f0eee8"];
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var ru = function () { return window.kgLang && kgLang() === "ru"; }, tr = function (en, r) { return ru() ? r : en; };
  var box = $("#palCards"), list = [], group = "", size = "", HEX = /^[0-9a-f]{6}([0-9a-f]{2})?$/i;
  // phones can't run Kagero, so there the file comes first
  var phone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform || "") && navigator.maxTouchPoints > 1);
  $("#palPhone").hidden = !phone;
  var GROUPS = {}; $$("#palGroups [data-g]").forEach(function (b) { GROUPS[b.dataset.g] = b; });

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function many(n) { if (!ru()) return n + (n === 1 ? " colour" : " colours"); var a = n % 10, b = n % 100; return n + (a === 1 && b !== 11 ? " цвет" : a > 1 && a < 5 && (b < 12 || b > 14) ? " цвета" : " цветов"); }
  var title = function (p) { return ru() && p.name_ru || p.name; };
  var short = function (s) { return Array.from(s).slice(0, 48).join(""); };
  var link = function (p) { return "kagero://palette?name=" + encodeURIComponent(short(title(p))) + "&colors=" + p.colors.join("-"); };
  var rgb = function (h) { return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); };

  function good(p) {
    return p && typeof p.id === "string" && /^[a-z0-9-]+$/.test(p.id) && typeof p.name === "string" && Array.isArray(p.colors) && p.colors.length > 0 && p.colors.length <= 256 && p.colors.every(function (c) { return HEX.test(c); });
  }
  function near(p, h) {
    var a = rgb(h), best = 0, d = 1e9;
    p.colors.forEach(function (c, i) { var b = rgb(c), m = (a[0] + b[0]) / 2, r = a[0] - b[0], g = a[1] - b[1], l = a[2] - b[2], q = (2 + m / 256) * r * r + 4 * g * g + (2 + (255 - m) / 256) * l * l; if (q < d) { d = q; best = i; } });
    return best;
  }
  function paint(cv, p) {
    var s = SPRITES[p.sprite] || SPRITES.potion, map = Array.isArray(p.map) && p.map.length === 13 && p.map.every(function (i) { return p.colors[i]; }) ? p.map : OWN.map(function (h) { return near(p, h); });
    var x = cv.getContext("2d"), im = x.createImageData(16, 16), c = map.map(function (i) { return rgb(p.colors[i]); });
    for (var i = 0; i < 256; i++) if (s[i] !== ".") { var q = c["#abcdefghijkl".indexOf(s[i])]; im.data.set([q[0], q[1], q[2], 255], i * 4); }
    x.putImageData(im, 0, 0);
  }
  var seen = window.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { seen.unobserve(e.target); paint(e.target, e.target.pal); } }); }, { rootMargin: "200px" }) : null;

  function save(p, kind) {
    var text;
    if (kind === "gpl") text = "GIMP Palette\nName: " + title(p) + "\n#\n" + p.colors.map(function (c) { return rgb(c).map(function (v) { return (v < 10 ? "  " : v < 100 ? " " : "") + v; }).join(" "); }).join("\n") + "\n";
    // Kagero writes a see-through colour as AARRGGBB in this format
    else text = p.colors.map(function (c) { return (c.length === 8 ? c.slice(6) + c.slice(0, 6) : c).toLowerCase(); }).join("\n") + "\n";
    var a = el("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = p.id + "." + kind; document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }

  function card(p) {
    var c = el("article", "win pcard"), bar = el("div", "win__bar"), name = el("h2", "pcard__name"), num = el("small"), stage = el("div", "pcard__stage"), cv = el("canvas"), sw = el("div", "pcard__sw"), acts = el("div", "pcard__acts"), hint = el("p", "pcard__hint"), t1, t2;
    c.id = p.id; name.id = "n-" + p.id; c.setAttribute("aria-labelledby", name.id); num.setAttribute("aria-live", "polite"); bar.append(name, num);
    cv.width = cv.height = 16; cv.pal = p; cv.setAttribute("aria-hidden", "true"); stage.append(cv); if (seen) seen.observe(cv); else paint(cv, p);
    sw.setAttribute("role", "group"); sw.style.setProperty("--n", Math.min(8, p.colors.length));
    if (p.colors.length < 8) sw.classList.add("is-few");
    function count() { clearTimeout(t1); num.textContent = many(p.colors.length); }
    p.colors.forEach(function (h, i) {
      var b = el("button"); b.type = "button"; b.style.background = "#" + h; b.title = "#" + h; b.tabIndex = i ? -1 : 0;
      b.addEventListener("click", function () {
        var say = function (s) { clearTimeout(t1); num.textContent = s; t1 = setTimeout(count, 1800); };
        if (navigator.clipboard) navigator.clipboard.writeText("#" + h).then(function () { say(tr("Copied #", "Скопировано #") + h); }, function () { say("#" + h); }); else say("#" + h);
      });
      sw.append(b);
    });
    // one Tab stop for the whole palette, arrows walk over the colours
    sw.addEventListener("keydown", function (e) {
      var l = $$("button", sw), i = l.indexOf(document.activeElement), w = l.filter(function (b) { return b.offsetTop === l[0].offsetTop; }).length, k = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + w, ArrowUp: i - w, Home: 0, End: l.length - 1 }[e.key];
      if (k == null || i < 0) return; e.preventDefault(); if (!l[k]) return; l[i].tabIndex = -1; l[k].tabIndex = 0; l[k].focus();
    });
    var open = null, gpl = el("button", "btn"), hex = el("button", "btn");
    if (!phone) {
      open = el("a", "btn btn--main pcard__open");
      open.addEventListener("click", function () {
        var left = false, gone = function () { left = true; }, look = function () { if (document.hidden) left = true; };
        clearTimeout(t2); hint.hidden = true; addEventListener("blur", gone); document.addEventListener("visibilitychange", look);
        t2 = setTimeout(function () { removeEventListener("blur", gone); document.removeEventListener("visibilitychange", look); if (!left) hint.hidden = false; }, 2000);
      });
      acts.append(open);
    } else { gpl.classList.add("btn--main"); acts.classList.add("is-phone"); }
    gpl.type = hex.type = "button"; gpl.addEventListener("click", function () { save(p, "gpl"); }); hex.addEventListener("click", function () { save(p, "hex"); });
    acts.append(gpl, hex); hint.hidden = true; hint.setAttribute("role", "status");
    function text() {
      name.textContent = title(p); count(); sw.setAttribute("aria-label", tr("Colours, arrow keys move between them", "Цвета, переход стрелками"));
      $$("button", sw).forEach(function (b, i) { b.setAttribute("aria-label", tr("Copy #", "Скопировать #") + p.colors[i]); });
      if (open) { open.href = link(p); open.textContent = tr("Open in Kagero", "Открыть в Kagero"); }
      gpl.textContent = phone ? tr("Download .gpl", "Скачать .gpl") : ".gpl"; hex.textContent = ".hex";
      gpl.setAttribute("aria-label", tr("Download .gpl: ", "Скачать .gpl: ") + title(p)); hex.setAttribute("aria-label", tr("Download .hex: ", "Скачать .hex: ") + title(p));
      hint.textContent = ""; var a = el("a", "", tr("Install version 0.5 or newer", "Установите версию 0.5 или новее")); a.href = "download.html";
      hint.append(tr("Kagero didn't open? ", "Kagero не открылся? "), a, tr(", or download the .gpl and choose Import Palette… in the program. With the portable zip, turn on Settings → General → Install palettes from the website once.", ", либо скачайте .gpl и выберите в программе Import Palette… Для переносной версии (zip) включите один раз Settings → General → Install palettes from the website."));
    }
    text(); document.addEventListener("kg-lang", text);
    c.append(bar, stage, sw, acts, hint); return { p: p, n: c };
  }

  function filter() {
    var q = $("#palFind").value.trim().toLowerCase().replace(/ё/g, "е"), shown = 0;
    list.forEach(function (o) {
      var p = o.p, n = p.colors.length, t = p.tags || [];
      var words = [p.name, p.name_ru || ""].concat(t.map(function (g) { return GROUPS[g] ? GROUPS[g].textContent : g; }), t).join(" ").toLowerCase().replace(/ё/g, "е");
      var ok = (!group || t.indexOf(group) >= 0) && (!size || (size === "8" ? n <= 8 : size === "16" ? n > 8 && n <= 16 : n > 16)) && (!q || q.split(/\s+/).every(function (w) { return words.indexOf(w) >= 0; }));
      o.n.hidden = !ok; if (ok) shown++;
    });
    $("#palNone").hidden = shown > 0 || !list.length;
    $("#palCount").textContent = !list.length ? "" : shown === list.length ? tr("All palettes: ", "Всего палитр: ") + shown : tr("Found: ", "Нашлось: ") + shown + tr(" of ", " из ") + list.length;
  }
  function press(root, b) { $$("button", root).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); }
  $("#palGroups").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; group = b.dataset.g; press(this, b); filter(); });
  $("#palSizes").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; size = b.dataset.n; press(this, b); filter(); });
  $("#palFind").addEventListener("input", filter); document.addEventListener("kg-lang", filter);
  $("#palReset").addEventListener("click", function () { group = size = ""; $("#palFind").value = ""; press($("#palGroups"), GROUPS[""]); press($("#palSizes"), $("#palSizes button")); filter(); $("#palFind").focus(); });

  fetch("assets/palettes.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    var ids = {}; list = d.filter(function (p) { if (!good(p) || ids[p.id]) return false; return ids[p.id] = true; }).map(card);
    var f = document.createDocumentFragment(); list.forEach(function (o) { f.append(o.n); }); box.textContent = ""; box.append(f); filter();
    var at = location.hash.slice(1); if (ids[at]) document.getElementById(at).scrollIntoView();
  }).catch(function () { box.textContent = tr("The palettes didn't load. Refresh the page.", "Палитры не загрузились. Обновите страницу."); });
})();
