// The palette page. Palettes live in assets/palettes.json; "sprite" and "map" are optional:
// map = which colour each of the 13 sprite shades takes. Without it the nearest colours are used.
(function () {
  "use strict";
  var SPRITES = {"potion": "......####............#lk#............#ii#...........######...........#hg#............#gg#...........#ggff#.........#ffffee#.......#fddddcce#......#ddcccccb#.....#dcccccbbbb#....#cccbbbbbaa#....#bbbbbbaaaa#.....#aaaaaaaa#.......########....................", "mushroom": ".....................######........##ddddcc##.....#ddllcccccc#...#dcclkcccjjbb#..#cccccbbbjjbb#.#cckkbbbbbbbaaa##bbkjbbbiiaaaaa##aaaaaaaiiaaaaa#.##############.....#hhhggg#........#ggggff#........#gffffe#.......#eeeeeeee#......##########...................", "tree": ".....#####.........##dddcc##......#dddcccccc#....#ddccclcccbb#...#cclccccbbbb#..#ccccccbbbjbbb#.#ccccbbbbbbbaa#.#ccbbjbbbaaaaa#..#aabbbaaiaaa#....##aaaaaaa##.......##hhg##..........#ggf#...........#fff#..........#eeeee#........#########....................", "house": "...........##.........##..#gg#.......#dd#.#gg#......#cccc##gf#.....#ccccbb#ee#....#ccbbbbbb##....#bbbbbbaaaa#...#aaaaaaaaaaaa#...############....#gggfffffee#....#gllfeefkke#....#fjjf##eiie#....#ffff##eeee#....#eeee##eeee#....############...................", "chest": "..................................############...#dddddddccccc#.#ddhdddcccccgcb##ddhdcccccccgbb##ddhccccccbaeaa##################gggggglkeeeeee########kj########ccgbb#ii#baeaa##cbfbbb##aaaeaa##bbfbbbaaaaaeaa##aaeaaaaaaaaeaa#################................", "cupcake": ".......##.............#lk#...........#iiii#..........######.........#ddddcc#.......#ddcccccc#......#cccccbbb#.....#cccbbbbbba#....#bbbbbbaaaa#...#aaaaaaaaaaaa#..##############...#hh#hh#gg#g#....#gg#gf#ff#e#.....#e#ee#ee##......##########...................", "face": "....########......##hhhhhggg##...#hhhhhggggggg#..#hhhhgggggggf#.#hhhgddddggffff##hggdddccccffff##ggddcccccbabff##ggd##cccb##bfe##ggc##cbbb##bee##ggcccbbbbbaaee#.#fcbbbaaaaaae#..#efabb##aaaee#...#e#aaaaaa#e#.....#.######.#.......#lllkkk#.......#jjjiiiii#...", "gem": "...................................##########.....#hhddccgggg#...#hhddccccgggg#.#hhddccccaagfee##################llccccbbbbfffe#.#lkccbbbbfffe#...#kjbbbbfffe#.....#ijbbfffe#.......#iiafee#.........#iaee#...........#ee#.............##.......................", "fish": ".......................................###......##....#ggg##....#h#.##ddddcc##..#hh#ddddcccccc#.#hggddgccccabbb#.#ggccffcbb#bbb#.#ggccffbbbbaaa##ggebbfbbbkkkk#.#ge#aabbakjii#..#e#.##ijjii##...##....#ee##............##.......................................", "flower": ".....................##..##.........#dd##cc#.......#dddccccb#......#dcclkbba#.......#ckkjjb#.......#ccbiibaa#......#abbaaaaa#.......#aa##aa#.........##hh##........##..#g#........#gg#.#f#.##.....#gef##f##ee#.....##ee#eeeee#.......########...................", "cat": "..##........##...#dd#......#cc#..#dhd######cgc#..#ddddcccccccb#.#dddcccccccbbbb##ddc##cccc##bbb##ccc#lcccb#kbbb##cccccbeeabbbbb##ccccc#aa#bbbaa#.#ccbbb##bbbaa#...#bbbbbbbaaa#....#bbabbbaaaa#....#bb#baaa#aa#....#aa#aaaa#aa#.....##.####.##...................", "heart": "..................####....####...#dddd#..#cccc#.#dddddd##cccccc##dlkddcccccccbb##djicccccccbbbb##dccccccccbbbbb##cccccccbbbbbba#.#ccccbbbbbbba#...#ccbbbbbbba#.....#abbbbbba#.......#abbbaa#.........#aaaa#...........#aa#.............##.......................", "slime": "......................................................####..........##dddc##.......#dddccccc#.....#dlkccccccb#....#cjiccccbbb#...#ccccccbbaabb#..#cc##bbbb##bb#..#cc##bbbb##aa#.#cbbbbbaabaaaaa##bbbbbb##aaaaaa##aaaaaaaaaaaaaa#.##############.................", "ghost": ".....................######........##ddddcc##.....#ddddcccccc#....#dddccccccb#...#ddd##cc##bbb#..#dcc##cc##bbb#..#cccccbabbbbb#..#chhcc##bbgga#..#cccbb##bbbaa#..#ccbbbbbbaaaa#..#cbbbbbbaaaaa#..#bbabbaaaaaaa#..#aa#aaaaaa#aa#...##.######.##..................", "rocket": ".......##.............#hh#...........#hggg#..........#ddcc#.........#ddcccb#........#dd##ab#........#d#lk#b#........#c#li#b#........#cc##ba#.......##cbbbaa##.....#f#bbbaaa#e#...#ff#aaaaaa#ee#..#ee########ee#..###..#ji#..###.......#ii#.............##.......", "crown": ".......................................##.............#hh#.......##...#gg#...##.#gg#..#dd#..#ee##ee#.#dccc#.#ee#.##d##cccc##b##..#ccccccbbbbbb#..#ccccbbbbbbba#..#ccllbbbbkkaa#..#bbjjbbaaiiaa#..#aaaaaaaaaaaa#..##############.................................", "planet": "......................####..........##ddcc##.......#dddccccc#.....#ddlllcccbb#....#dcclkccbbb###.#dcccccbbbbbgg#.#cccccbbbggee#.##ccccbffffa##..#ggeefffbbaa#...#ee##bbbaiia#....####aaaaaa#.........##aa##............##.......................................", "skull": "....................########......##dddddccc##...#dddddccccccb#..#ddddcccccbab#..#d####cc####b#..#d#hh#cc#gg#b#..#c####aa####b#..#cccc####bbaa#...##bbb##bba##.....#babaaaaa#......#b#b##a#a#......#a#a##a#a#.......########....................................", "snowman": ".....######..........#hhgg#........##########.......#ddddcc#........#d#cc#c#........#dclkcc#........#cccccb#.......##gfffee##.....#ccccfebbbb#...#ccccaeebbbaa#..#ccbb#bbbbaaa#..#cbbbabbaaaaa#..#bbbb#baaaaaa#..#aaaaaaaaaaaa#...############..................", "sword": "............####...........#ccc#..........#ccc#..........#ccb#..........#cca#..........#cba#..........#cba#......##..#bba#.......#h##bba#.........#hgba#...........#ff#...........#k#ee#.........#j#.#ee#.......#ii#..###.......####............................"};
  // what the sprites look like by themselves: outline, then three materials from dark to light
  var OWN = ["17191f", "6e2c1f", "a53a26", "f06b35", "ff9d42", "4a4f5c", "767b88", "a5a9b5", "f0eee8", "c88b5a", "ffc56e", "ffe7a8", "f0eee8"];
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var ru = function () { return window.kgLang && kgLang() === "ru"; }, tr = function (en, r) { return ru() ? r : en; };
  var box = $("#palCards"), list = [], HEX = /^[0-9a-f]{6}([0-9a-f]{2})?$/i;
  // phones can't run Kagero, so there the file comes first
  var phone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform || "") && navigator.maxTouchPoints > 1);
  $("#palPhone").hidden = !phone;
  var GROUPS = {}; $$("#palGroups [data-g]").forEach(function (b) { GROUPS[b.dataset.g] = b; });
  var BIG = 32; // above this the colours are one picture, and separate buttons appear on request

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
    function copy(h) {
      var say = function (s) { clearTimeout(t1); num.textContent = s; t1 = setTimeout(count, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText("#" + h).then(function () { say(tr("Copied #", "Скопировано #") + h); }, function () { say("#" + h); }); else say("#" + h);
    }
    function label() { $$("button", sw).forEach(function (b, i) { b.setAttribute("aria-label", tr("Copy #", "Скопировать #") + p.colors[i]); }); }
    function fill() {
      p.colors.forEach(function (h, i) {
        var b = el("button"); b.type = "button"; b.style.background = "#" + h; b.title = "#" + h; b.tabIndex = i ? -1 : 0;
        b.addEventListener("click", function () { copy(h); }); sw.append(b);
      });
      label(); mark();
    }
    // the colour nearest to the one being searched for gets a frame
    var hit = -1; function mark() { $$("button", sw).forEach(function (b, i) { b.classList.toggle("is-hit", i === hit); }); }
    var big = p.colors.length > BIG, map = null, more = null;
    if (big) {
      var rows = Math.ceil(p.colors.length / 16), at = function (e) { var r = map.getBoundingClientRect(); return p.colors[Math.min(rows - 1, Math.floor((e.clientY - r.top) / r.height * rows)) * 16 + Math.min(15, Math.floor((e.clientX - r.left) / r.width * 16))]; };
      map = el("canvas", "pcard__map"); map.width = 16; map.height = rows; map.style.setProperty("--rows", rows); map.setAttribute("aria-hidden", "true");
      var mx = map.getContext("2d"); p.colors.forEach(function (h, i) { mx.fillStyle = "#" + h; mx.fillRect(i % 16, i >> 4, 1, 1); });
      more = el("button", "pcard__more"); more.type = "button"; more.setAttribute("aria-expanded", "false"); sw.hidden = true;
      var toggle = function () { var on = sw.hidden; if (on && !sw.firstChild) fill(); sw.hidden = !on; map.hidden = on; more.setAttribute("aria-expanded", on); more.textContent = moreText(); more.setAttribute("aria-label", moreText() + ": " + title(p)); };
      more.addEventListener("click", toggle);
      // squares are too small for a finger, so a tap opens the full list
      map.addEventListener("pointermove", function (e) { map.title = "#" + (at(e) || ""); });
      map.addEventListener("click", function (e) { if (e.pointerType === "touch" || matchMedia("(pointer:coarse)").matches) toggle(); else if (at(e)) copy(at(e)); });
    } else fill();
    function moreText() { return sw.hidden ? tr("Show every colour", "Показать все цвета") : tr("Show less", "Свернуть"); }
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
      label(); if (more) { more.textContent = moreText(); more.setAttribute("aria-label", moreText() + ": " + title(p)); }
      if (open) { open.href = link(p); open.textContent = tr("Open in Kagero", "Открыть в Kagero"); }
      gpl.textContent = phone ? tr("Download .gpl", "Скачать .gpl") : ".gpl"; hex.textContent = ".hex";
      gpl.setAttribute("aria-label", tr("Download .gpl: ", "Скачать .gpl: ") + title(p)); hex.setAttribute("aria-label", tr("Download .hex: ", "Скачать .hex: ") + title(p));
      hint.textContent = ""; var a = el("a", "", tr("Install version 0.5 or newer", "Установите версию 0.5 или новее")); a.href = "download.html";
      hint.append(tr("Kagero didn't open? ", "Kagero не открылся? "), a, tr(", or download the .gpl and choose Import Palette… in the program. With the portable zip, turn on Settings → General → Install palettes from the website once.", ", либо скачайте .gpl и выберите в программе Import Palette… Для переносной версии (zip) включите один раз Settings → General → Install palettes from the website."));
    }
    text(); document.addEventListener("kg-lang", text);
    if (big) { sw.classList.add("is-big"); c.append(bar, stage, map, sw, more, acts, hint); } else c.append(bar, stage, sw, acts, hint);
    return { p: p, n: c, i: 0, lab: p.colors.map(lab), hues: hues(p), hit: function (i) { if (i !== hit) { hit = i; mark(); } } };
  }

  // OKLab: distances in it are close to what the eye sees
  function lab(h) {
    var v = rgb(h).map(function (x) { x /= 255; return x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }), c = Math.cbrt;
    var l = c(.4122 * v[0] + .5363 * v[1] + .0514 * v[2]), m = c(.2119 * v[0] + .6807 * v[1] + .1074 * v[2]), s = c(.0883 * v[0] + .2817 * v[1] + .63 * v[2]);
    return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .026 * l + .7828 * m - .8087 * s];
  }
  function hueOf(q) {
    var L = q[0], C = Math.hypot(q[1], q[2]), h = (Math.atan2(q[2], q[1]) * 180 / Math.PI + 360) % 360;
    if (L < .24) return ""; if (C < .032) return L > .93 ? "" : "grey";
    if (h > 25 && h < 95 && L < .62 && C < .135) return "brown";
    if (h >= 335 || h < 12) return "pink"; if (h < 36) return L > .72 ? "pink" : "red";
    return h < 74 ? "orange" : h < 112 ? "yellow" : h < 164 ? "green" : h < 218 ? "cyan" : h < 285 ? "blue" : h < 322 ? "purple" : "pink";
  }
  // which colours a palette is known for: { green: 0.4, … }, a stray shade doesn't count
  function hues(p) {
    var n = {}, all = p.colors.length, out = {};
    p.colors.forEach(function (h) { var k = hueOf(lab(h)); if (k) n[k] = (n[k] || 0) + 1; });
    Object.keys(n).forEach(function (k) { if (n[k] >= Math.min(4, Math.max(1, all * .12))) out[k] = n[k] / all; });
    return out;
  }

  // ---- search ----
  var HUE = { red: /^(red|scarlet|crimson|красн|алы[йе]|алая)/, orange: /^(orange|оранж|рыж)/, yellow: /^(yellow|gold(en)?$|ж[е]лт|золотист)/, green: /^(green|зелен|салат)/, cyan: /^(cyan|teal|turquoise|aqua|бирюз|мятн)/, blue: /^(blue|син(ий|яя|ие|ее|его|юю)|голуб)/, purple: /^(purple|violet|lilac|фиолет|сирен|лилов|пурпур)/, pink: /^(pink|magenta|розов|малинов)/, brown: /^(brown|коричн|бур(ый|ая|ое))/, grey: /^(gr[ea]y|сер(ый|ая|ое|ые|ого|ую))/ };
  var SKIP = /^(palettes?|colou?rs?|with|and|for|the|a|палитр[аыуе]?|цвет(а|ов|ами)?|и|с|со|для|на|из)$/, EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`", RU = "йцукенгшщзхъфывапролджэячсмитьбюё";
  var norm = function (s) { return s.toLowerCase().replace(/ё/g, "е"); };
  var other = function (s) { return Array.from(s).map(function (c) { var i = EN.indexOf(c), j = RU.indexOf(c); return i >= 0 ? RU[i] : j >= 0 ? EN[j] : c; }).join(""); };
  function words(o) {
    return o.w || (o.w = norm([o.p.name, o.p.name_ru || "", o.p.words || ""].concat((o.p.tags || []).map(function (g) { return g + " " + (GROUPS[g] ? texts(GROUPS[g]) : ""); })).join(" ")).split(/[^a-zа-я0-9-]+/).filter(Boolean));
  }
  // both languages work whatever the page is set to
  var ALSO = { universal: "everything basic", night: "city", candy: "food sweets", skin: "hair face", holiday: "holidays", dungeon: "dungeons", cool: "cold" };
  function texts(b) { return (ALSO[b.dataset.g] || "") + " " + ((window.KG_RU || {})[b.firstElementChild.dataset.i18n] || ""); }
  function same(a, b) { var i = 0; while (i < a.length && a[i] === b[i]) i++; return i; }
  function off(a, b) { // number of typing mistakes between two words
    var d = [], i, j; for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = !i ? j : Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? d[i - 2][j - 2] + 1 : 99); }
    return d[a.length][b.length];
  }
  // 0 = no; the name counts more than a keyword, a whole word more than its beginning
  function word(o, q, loose) {
    var best = 0, name = norm(o.p.name + " " + (o.p.name_ru || "")).split(/\s+/), n = o.p.colors.length;
    if (/^\d+$/.test(q) && +q === n) best = 5;
    words(o).forEach(function (w) {
      var v = w === q ? 3 : w.indexOf(q) === 0 ? 2 : q.length > 3 && same(w, q) >= Math.max(4, q.length - 2) && w.length - q.length < 4 || w.length > 2 && q.indexOf(w) === 0 && q.length - w.length < 4 ? 1.5 : 0;
      if (!v && loose && q.length > 3) { var t = Math.min(off(q, w), off(q, w.slice(0, q.length))); if (t <= (q.length > 6 ? 2 : 1)) v = 1 - t / 4; }
      if (v && name.indexOf(w) >= 0) v += 2; if (v > best) best = v;
    });
    Object.keys(HUE).forEach(function (k) { if (o.hues[k] && HUE[k].test(q)) best = Math.max(best, 1 + o.hues[k]); });
    return best;
  }
  var look = { q: null };
  function search(raw) {
    raw = norm(raw.trim()); if (look.q === raw && look.n === list.length) return look;
    var m = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/) || raw.match(/^([0-9a-f]{6})$/), res = new Map(), how = "";
    list.forEach(function (o) { o.hit(-1); });
    if (m) {
      var h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1], a = lab(h); how = "hex";
      list.forEach(function (o) { var b = 0, d = 9; o.lab.forEach(function (c, i) { var x = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]); if (x < d) { d = x; b = i; } }); if (d < .055) { res.set(o, 1 - d); o.hit(b); } });
    } else {
      var run = function (s, loose) {
        var ws = s.split(/[\s,]+/).filter(function (w) { return w && !SKIP.test(w); });
        list.forEach(function (o) { var t = 0; if (ws.every(function (w) { var v = word(o, w, loose); t += v; return v > 0; })) res.set(o, t); });
      };
      run(raw); if (!res.size) run(other(raw)); if (!res.size) { run(raw, true); if (!res.size) run(other(raw), true); how = res.size ? "near" : ""; }
    }
    return look = { q: raw, n: list.length, res: res, how: how };
  }

  // ---- filters ----
  var st = { q: "", g: [], c: [], n: "", s: "" };
  function sized(k, n) { return !k || (k === "8" ? n <= 8 : k === "16" ? n > 8 && n <= 16 : k === "32" ? n > 16 && n <= 32 : n > 32); }
  function fits(o, g, c, n) { return g.every(function (x) { return (o.p.tags || []).indexOf(x) >= 0; }) && c.every(function (x) { return o.hues[x]; }) && sized(n, o.p.colors.length); }
  function filter() {
    st.q = $("#palFind").value; var f = search(st.q), pool = list.filter(function (o) { return f.res.has(o); }), show = pool.filter(function (o) { return fits(o, st.g, st.c, st.n); });
    var q = st.q.trim() !== "", col = function (o) { return st.c.reduce(function (s, x) { return s + o.hues[x]; }, 0); };
    var by = { less: function (a, b) { return a.p.colors.length - b.p.colors.length; }, more: function (a, b) { return b.p.colors.length - a.p.colors.length; }, name: function (a, b) { return title(a.p).localeCompare(title(b.p), ru() ? "ru" : "en"); } }[st.s]
      || function (a, b) { return (q ? f.res.get(b) - f.res.get(a) : 0) || col(b) - col(a); };
    show.sort(function (a, b) { return by(a, b) || a.i - b.i; });
    // a phone gets twelve at a time, otherwise the page is forty screens long
    var key = [st.q, st.g, st.c, st.n, st.s].join("|"); if (key !== lastKey) { lastKey = key; limit = 12; }
    var cut = narrow.matches ? limit : Infinity, rest = Math.max(0, show.length - cut), next = $("#palNext");
    list.forEach(function (o) { var i = show.indexOf(o); o.n.hidden = i < 0 || i >= cut; }); shown = show;
    next.hidden = !rest; next.textContent = tr("Show more, ", "Показать ещё, ") + tr(rest + " left", "осталось " + rest);
    show.forEach(function (o, i) { if (box.children[i] !== o.n) box.insertBefore(o.n, box.children[i] || null); });
    // every button says how many palettes it would leave
    var chip = function (b, on, g, c, n) {
      var k = pool.filter(function (o) { return fits(o, g, c, n); }).length, m = $("small", b); b.setAttribute("aria-pressed", on); b.disabled = !on && !k && list.length > 0;
      if (b.dataset.c == null) { if (!m) b.append(m = el("small")); m.textContent = k; }
    };
    $$("#palGroups button").forEach(function (b) { var v = b.dataset.g, on = v ? st.g.indexOf(v) >= 0 : !st.g.length; chip(b, on, !v ? [] : on ? st.g : st.g.concat(v), st.c, st.n); });
    $$("#palHues button").forEach(function (b) { var v = b.dataset.c, on = st.c.indexOf(v) >= 0; chip(b, on, st.g, on ? st.c : st.c.concat(v), st.n); });
    $$("#palSizes button").forEach(function (b) { chip(b, st.n === b.dataset.n, st.g, st.c, b.dataset.n); });
    var act = st.g.length + st.c.length + (st.n ? 1 : 0), more = $("#palMore"), m = $("small", more); if (!m) more.append(m = el("small")); m.textContent = act || ""; 
    $("#palClear").hidden = !act && !q; $("#palNone").hidden = show.length > 0 || !list.length;
    $("#palCount").textContent = !list.length ? "" : (f.how === "near" && show.length ? tr("No exact match, these are close. ", "Точного совпадения нет, вот похожие. ") : f.how === "hex" && show.length ? tr("Palettes with a colour like this, the closest first. ", "Палитры с похожим цветом, сначала самые близкие. ") : "")
      + (show.length === list.length ? tr("All palettes: ", "Всего палитр: ") + show.length : tr("Found: ", "Нашлось: ") + show.length + tr(" of ", " из ") + list.length);
    if (list.length) {
      var u = new URLSearchParams(); if (q) u.set("q", st.q.trim()); if (st.g.length) u.set("topic", st.g.join(".")); if (st.c.length) u.set("has", st.c.join(".")); if (st.n) u.set("size", st.n); if (st.s) u.set("order", st.s);
      var s = u.toString(); try { history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash); } catch (e) { /* opened as a file */ }
    }
  }
  var limit = 12, lastKey = null, shown = [], narrow = matchMedia("(max-width:620px)");
  $("#palNext").addEventListener("click", function () { var o = shown[limit]; limit += 12; filter(); if (o) { o.n.tabIndex = -1; o.n.focus({ preventScroll: true }); } });
  if (narrow.addEventListener) narrow.addEventListener("change", filter);
  function flip(a, v) { var i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); }
  function onPick(id, fn) { $(id).addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { fn(b.dataset); filter(); } }); }
  onPick("#palGroups", function (d) { if (d.g) flip(st.g, d.g); else st.g = []; });
  onPick("#palHues", function (d) { flip(st.c, d.c); });
  onPick("#palSizes", function (d) { st.n = st.n === d.n ? "" : d.n; });
  $("#palSort").addEventListener("change", function () { st.s = this.value; filter(); });
  $("#palMore").addEventListener("click", function () { this.setAttribute("aria-expanded", $("#palBar").classList.toggle("is-open")); });
  var wait; $("#palFind").addEventListener("input", function () { clearTimeout(wait); wait = setTimeout(filter, 90); }); document.addEventListener("kg-lang", filter);
  function clear() { st.g = []; st.c = []; st.n = ""; $("#palFind").value = ""; filter(); $("#palFind").focus(); }
  $("#palReset").addEventListener("click", clear); $("#palClear").addEventListener("click", clear);
  document.addEventListener("keydown", function (e) { if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); $("#palFind").focus(); } });
  // a link remembers the search: palettes.html?topic=nature&has=blue
  (function () {
    var u = new URLSearchParams(location.search), many = function (k, a) { return (u.get(k) || "").split(".").filter(function (v, i, l) { return v && l.indexOf(v) === i && $("#" + a + " [data-" + (k === "has" ? "c" : "g") + '="' + v.replace(/[^a-z]/g, "") + '"]'); }); };
    $("#palFind").value = (u.get("q") || "").slice(0, 60); st.g = many("topic", "palGroups"); st.c = many("has", "palHues"); if (/^(8|16|32|99)$/.test(u.get("size"))) st.n = u.get("size"); if (/^(less|more|name)$/.test(u.get("order"))) $("#palSort").value = st.s = u.get("order");
  })();

  fetch("assets/palettes.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    var ids = {}; list = d.filter(function (p) { if (!good(p) || ids[p.id]) return false; return ids[p.id] = true; }).map(card);
    var f = document.createDocumentFragment(); list.forEach(function (o, i) { o.i = i; f.append(o.n); }); box.textContent = ""; box.append(f); filter();
    var at = location.hash.slice(1); if (ids[at]) { var i = shown.map(function (o) { return o.p.id; }).indexOf(at); if (i >= limit) { limit = i + 1; filter(); } document.getElementById(at).scrollIntoView({ behavior: "instant" }); }
  }).catch(function () { box.textContent = tr("The palettes didn't load. Refresh the page.", "Палитры не загрузились. Обновите страницу."); });
})();
