/* The workshop in the About section: a small pixel scene drawn by code.
   The monitor shows what I'm building. It follows the theme, and the robot nods along when music plays. */
(() => {
  "use strict";
  const cv = document.getElementById("desk");
  if (!cv) return;
  const x = cv.getContext("2d"), W = cv.width, H = cv.height, root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, winter = root.classList.contains("is-winter");
  const SHOWS = ["reicod", "mizu", "kagero"], tabs = [...document.querySelectorAll("[data-show]")], label = document.getElementById("deskLabel");
  let show = 0, since = 0, picked = false, wave = 0, frame = 0, visible = true, theme = "", back = null;

  const SKY = {
    dusk: { sky: ["#3b1f3f", "#7a3350", "#c85f45", "#f0a04e"], city: "#2a1622", wall: "#3a2416", seam: "#2d1b10", shade: "" },
    night: { sky: ["#0a0f24", "#121a3a", "#1e2b57", "#34457a"], city: "#080b18", wall: "#2a2030", seam: "#201826", shade: "rgba(8,10,34,.28)" },
    vice: { sky: ["#2b0f3a", "#7a1f5c", "#ff5f7e", "#ffb067"], city: "#1a0826", wall: "#331444", seam: "#280e36", shade: "" },
  };
  let c = x;
  const r = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(a | 0, b | 0, w, h); };
  const art = (rows, a, b, pal) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) r(a + i, b + j, 1, 1, pal[ch]); }));
  const WX = 40, WY = 40, WR = 25;
  const inWin = (a, b) => (a - WX + .5) ** 2 + (b - WY + .5) ** 2 < WR * WR;
  const dot = (a, b, col) => { a |= 0; b |= 0; if (inWin(a, b)) r(a, b, 1, 1, col); };

  /* everything that never moves, drawn once per theme */
  function paintBack(t) {
    const s = document.createElement("canvas"); s.width = W; s.height = H; c = s.getContext("2d");
    r(0, 0, W, H, t.wall);
    for (let i = 0; i < W; i += 22) { r(i, 0, 1, 88, t.seam); r(i + 1, 0, 1, 88, "rgba(255,220,160,.05)"); }
    r(0, 70, W, 1, t.seam); r(0, 71, W, 17, "rgba(0,0,0,.16)");
    // copper pipe
    r(0, 4, W, 4, "#8a4a22"); r(0, 4, W, 1, "#d88a4e"); r(0, 7, W, 1, "#5a2c12");
    for (const a of [18, 76, 134]) { r(a, 3, 4, 6, "#a55c2c"); r(a, 3, 1, 6, "#e2a062"); }
    r(167, 4, 4, 84, "#8a4a22"); r(167, 8, 1, 80, "#d88a4e"); r(166, 48, 6, 4, "#a55c2c");
    // round window
    for (let b = -WR - 4; b <= WR + 4; b++) for (let a = -WR - 4; a <= WR + 4; a++) {
      const d = Math.hypot(a + .5, b + .5);
      if (d < WR) { const k = (b + WR) / (WR * 2) * 3.4, n = Math.min(3, Math.floor(k + ((a + b) & 1 ? .25 : 0))); r(WX + a, WY + b, 1, 1, t.sky[n]); }
      else if (d < WR + 4) r(WX + a, WY + b, 1, 1, d < WR + 1 ? "#4a2f12" : a + b < 0 ? "#f2c46b" : d > WR + 3 ? "#7a5320" : "#c8913a");
    }
    for (const [a, w, h] of [[14, 7, 12], [21, 5, 18], [26, 8, 9], [34, 4, 21], [38, 7, 13], [45, 6, 17], [51, 5, 10], [56, 9, 15]])
      for (let i = 0; i < w; i++) for (let j = 0; j < h + 6; j++) dot(a + i, 66 - h + j - 4, (i + 1) % 3 === 0 && j % 4 === 2 && (a * 7 + i + j) % 5 < 3 ? "#ffd27a" : t.city);
    r(WX, WY - WR, 1, WR * 2, "#7a5320"); r(WX - WR, WY + 2, WR * 2, 1, "#7a5320");
    // shelf
    r(114, 33, 50, 3, "#8a5a2a"); r(114, 33, 50, 1, "#c08a48"); r(118, 36, 2, 4, "#5a3616"); r(158, 36, 2, 4, "#5a3616");
    [["#b5452e", 4, 13], ["#5ea0e0", 3, 11], ["#f0d64a", 3, 12], ["#6f9a3c", 5, 10], ["#7b5cd6", 3, 13], ["#c8913a", 4, 9]].reduce((a, [col, w, h]) => { r(a, 33 - h, w, h, col); r(a, 33 - h, 1, h, "rgba(255,255,255,.22)"); r(a, 33 - h + 2, w, 1, "rgba(0,0,0,.3)"); return a + w + 1; }, 117);
    r(150, 26, 9, 7, "#a5562c"); r(149, 25, 11, 2, "#c8703a");
    for (const [a, b] of [[151, 22], [154, 20], [157, 22], [153, 23], [156, 24], [160, 26], [161, 29], [162, 33], [161, 37], [163, 40], [148, 24]]) { r(a, b, 3, 3, "#4f7a2c"); r(a, b, 2, 1, "#a8cf5a"); }
    // desk
    r(0, 88, W, 9, "#7a4a22"); r(0, 88, W, 1, "#c08a48"); for (let i = 0; i < W; i += 13) r(i, 91 + i % 4, 8, 1, "#6a3f1b");
    r(0, 97, W, 23, "#4a2b13"); r(0, 97, W, 2, "#2f1a0a");
    for (const a of [8, 126]) { r(a, 102, 42, 14, "#5a3618"); r(a, 102, 42, 1, "#8a5a2a"); r(a, 115, 42, 1, "#2f1a0a"); r(a + 18, 107, 6, 3, "#f2c46b"); r(a + 18, 109, 6, 1, "#7a5320"); }
    // gramophone
    r(9, 81, 22, 7, "#8a4a22"); r(9, 81, 22, 1, "#d88a4e"); r(11, 84, 18, 1, "#5a2c12"); r(11, 79, 18, 2, "#17110d"); r(18, 78, 4, 1, "#c8913a");
    art(["bb..........", "bBbb........", "bBBBbb......", "bBBBBBbbb...", "bBBBBBBBBbb.", "bBBBBBbbbbBb", "bBBBbb....Bb", "bBbb......Bb", "bb........Bb", "..........Bb", "..........Bb"], 18, 66, { b: "#7a5320", B: "#e2a94e" });
    // lamp
    r(97, 8, 1, 8, "#2f1a0a"); r(92, 16, 11, 2, "#7a5320"); r(89, 18, 17, 3, "#c8913a"); r(89, 18, 17, 1, "#f2c46b"); r(94, 21, 7, 2, "#fff3c4");
    // monitor, keyboard, books
    r(70, 38, 62, 44, "#5a3616"); r(71, 39, 60, 42, "#c8913a"); r(71, 39, 60, 1, "#f2c46b"); r(71, 80, 60, 1, "#7a5320"); r(74, 42, 54, 33, "#0b0d10");
    r(98, 82, 8, 4, "#8a5a2a"); r(90, 85, 24, 3, "#c8913a"); r(90, 85, 24, 1, "#f2c46b"); r(76, 77, 3, 2, "#7a5320"); r(81, 77, 3, 2, "#7a5320");
    r(86, 90, 32, 5, "#2a1c12"); for (let j = 0; j < 2; j++) for (let i = 0; i < 10; i++) r(87 + i * 3, 91 + j * 2, 2, 1, "#bfa47c");
    r(139, 84, 22, 4, "#5ea0e0"); r(139, 84, 2, 4, "#f4e4c1"); r(141, 80, 18, 4, "#b5452e"); r(141, 80, 2, 4, "#f4e4c1"); r(138, 77, 19, 3, "#6f9a3c"); r(138, 77, 2, 3, "#f4e4c1");
    if (t.shade) { r(0, 0, W, H, t.shade); r(94, 21, 7, 2, "#fff3c4"); }
    for (let j = 0; j < 65; j++) { const w = 13 + j * 1.5; c.fillStyle = `rgba(255,226,150,${.1 * (1 - j / 90)})`; c.fillRect(Math.round(97.5 - w / 2), 23 + j, Math.round(w), 1); }
    c = x; return s;
  }

  /* what is on the monitor: 54x33 pixels at 74,42 */
  const CODE = [[0, "p6 w9 g3"], [1, "b4 w7 g2 y5"], [1, "p3 w4 g6"], [2, "b7 o9"], [2, "w5 g2 y8 g1"], [1, "g1"], [1, "p5 b8 w4"], [2, "o12 g2"], [0, "g1"], [0, "c18"], [0, "p6 w5 g4"], [1, "b9 y4"], [1, "p3 w8 g3"], [0, "g1"]];
  const INK = { p: "#c792ea", w: "#d7dce5", g: "#7d8799", b: "#74ade8", y: "#dec184", o: "#a1c181", c: "#5d636f" };
  const FLAME = [["....y.....", "...oo.....", "...ooo....", "..oooo.o..", "..ooyoooo.", ".ooyyyooo.", ".oyyyyyoor", "royywwyyor", "royykwkyor", ".oyywwyyo.", "..rooooor.", "...rrrr..."], [".....y....", "....oo....", "....ooo...", ".o.oooo...", ".oooyooo..", ".oooyyyoo.", "rooyyyyyo.", "royywwyyor", "royykwkyor", ".oyywwyyo.", "..rooooor.", "...rrrr..."]];
  const FP = { y: "#ffd76a", o: "#ff9d42", r: "#c8452a", w: "#fff6d8", k: "#2a1a0c" };
  const SCREEN = {
    reicod(n) {
      r(74, 42, 54, 33, "#1d2027"); r(74, 42, 54, 3, "#2b303a"); r(76, 43, 8, 1, "#74ade8"); r(74, 45, 10, 30, "#23272f");
      for (let i = 0; i < 8; i++) r(75 + (i % 3 ? 2 : 0), 47 + i * 3, i % 3 ? 5 : 7, 1, i === 2 ? "#74ade8" : "#596070");
      let left = (n * 2) % 330;
      CODE.forEach(([ind, l], j) => { let a = 86 + ind * 3; for (const w of l.split(" ")) { const k = Math.min(+w.slice(1), left); if (k <= 0) break; r(a, 47 + j * 2, k, 1, INK[w[0]]); a += k + 1; left -= k; if (left <= 0) { if (n % 6 < 4) r(a, 46 + j * 2, 1, 2, "#74ade8"); left = -1; } } });
    },
    mizu(n) {
      r(74, 42, 54, 33, "#111722"); r(74, 42, 54, 4, "#1c2635"); r(76, 43, 11, 3, "#2f4260"); r(88, 43, 9, 2, "#253248");
      art(["...b...", "..bbb..", "..bbb..", ".bbbbb.", "bbwbbbb", "bbwbbbb", ".bbbbb."], 98, 49 + (n % 24 < 12 ? 0 : 1), { b: "#4fa8ff", w: "#d6ecff" });
      r(84, 59, 34, 4, "#25324a"); r(86, 60, 2, 2, "#4fa8ff"); const k = Math.min(22, Math.max(0, (n % 90) - 14)); for (let i = 0; i < k; i++) if (i % 5 !== 4) r(90 + i, 61, 1, 1, "#d6ecff"); if (n % 6 < 3) r(91 + k, 60, 1, 2, "#4fa8ff");
      ["#ff9d42", "#74ade8", "#6f9a3c", "#c792ea", "#e4573d"].forEach((q, i) => { r(85 + i * 7, 66, 5, 5, "#1f2a3d"); r(86 + i * 7, 67, 3, 3, q); });
    },
    kagero(n) {
      r(74, 42, 54, 33, "#22252e"); r(74, 42, 54, 3, "#2c303a"); for (let i = 0; i < 6; i++) r(76, 47 + i * 3, 3, 2, i === 1 ? "#ff9d42" : "#565c6b");
      for (let j = 0; j < 9; j++) for (let i = 0; i < 14; i++) r(82 + i * 2, 46 + j * 2, 2, 2, (i + j) & 1 ? "#373c49" : "#2e323d");
      art(FLAME[(n >> 2) & 1], 91, 49, FP);
      ["#fff6d8", "#ffd76a", "#ff9d42", "#c8452a", "#6b2a1e", "#4f7a2c", "#5ea0e0", "#c792ea"].forEach((q, i) => r(113 + (i % 2) * 6, 47 + (i >> 1) * 4, 5, 3, q));
      r(74, 65, 54, 10, "#1a1c23"); for (let i = 0; i < 6; i++) { const on = ((n >> 2) % 6) === i; r(77 + i * 8, 67, 6, 6, on ? "#ff9d42" : "#3a3f4c"); r(79 + i * 8, 69, 2, 3, on ? "#fff6d8" : "#ff9d42"); }
    },
  };

  const puffs = [];
  function paint() {
    const now = root.dataset.theme; if (now !== theme || !back) { theme = now; back = paintBack(SKY[now] || SKY.dusk); }
    const n = frame, live = !!document.querySelector("#np.is-playing"), night = now === "night";
    x.drawImage(back, 0, 0);
    // window: stars, an airship, snow
    if (night) for (let i = 0; i < 9; i++) if ((n + i * 7) % 40 > 6) dot(20 + (i * 17) % 42, 18 + (i * 11) % 20, "#dfe6ff");
    const ax = (n / 6) % 90 - 8;
    art([".hhhhhhh.", "hHHHHHHHh", "hhhhhhhhh", ".ddddddd.", "...kkk..."].map((q, j) => [...q].map((ch, i) => (inWin(ax + i | 0, 28 + j) ? ch : ".")).join("")), ax, 28, { h: "#c8913a", H: "#f2c46b", d: "#7a5320", k: "#2a1a0c" });
    if (winter) for (let i = 0; i < 26; i++) dot(16 + (i * 29 + Math.sin(n / 9 + i) * 2 + 50) % 50, 14 + (i * 13 + n * (.3 + i % 3 * .12)) % 52, "#f2f7ff");
    r(WX, WY - WR, 1, WR * 2, "#7a5320"); r(WX - WR, WY + 2, WR * 2, 1, "#7a5320");
    // gear clock
    const turn = Math.floor(n / 4) * Math.PI / 32;
    for (let b = -10; b <= 10; b++) for (let a = -10; a <= 10; a++) { const d = Math.hypot(a, b), k = Math.cos((Math.atan2(b, a) + turn) * 8) > .1; if (d < 7.6 || (d < 10 && k)) if (d > 2.2) r(149 + a, 58 + b, 1, 1, d > 5.4 ? (a + b < 0 ? "#e2a94e" : "#a5702a") : "#7a5320"); }
    // screen: a bright line for a moment when it changes
    const age = n - since;
    if (age < 5 && !calm) { r(74, 42, 54, 33, "#0b0d10"); const h = [1, 1, 3, 13, 29][age]; r(74 + (age ? 0 : 18), 58 - (h >> 1), age ? 54 : 18, h, age < 3 ? "#eaf6ff" : "#8fa6b8"); }
    else SCREEN[SHOWS[show]](n);
    for (let j = 0; j < 33; j += 2) r(74, 42 + j, 54, 1, "rgba(0,0,0,.14)");
    r(125, 77, 3, 2, n % 20 < 16 ? "#a8cf5a" : "#4f7a2c");
    // the spinning record and the robot
    r(12 + (n % 8) * 2, 79, 2, 1, live ? "#6b5a48" : "#17110d");
    const nod = live ? (n % 8 < 4 ? 1 : 0) : n % 46 < 23 ? 0 : 1, y = 57 + nod, up = wave > 0;
    r(57, y - 5, 1, 4, "#7a5320"); r(56, y - 7, 3, 3, n % 14 < 7 || up ? "#ff6b4a" : "#8a3a26");
    r(49, y, 17, 12, "#7a5320"); r(50, y, 15, 11, "#d8a24a"); r(50, y, 15, 1, "#f7d48a"); r(52, y + 3, 12, 5, "#1c130c");
    const shut = n % 52 < 2 && !up; [54, 60].forEach((a) => (up ? (r(a, y + 4, 1, 1, "#9be36b"), r(a + 2, y + 4, 1, 1, "#9be36b"), r(a + 1, y + 3, 1, 1, "#9be36b")) : r(a, y + (shut ? 5 : 4), 2, shut ? 1 : 3, "#9be36b")));
    r(47, y + 4, 2, 4, "#a5702a"); r(66, y + 4, 2, 4, "#a5702a"); r(55, y + 12, 5, 70 - y - 12, "#5a3616");
    r(47, 70, 20, 18, "#7a5320"); r(48, 70, 18, 17, "#b5652b"); r(48, 70, 18, 1, "#e2995c"); r(51, 74, 6, 5, "#1c130c"); r(52, 75 + (n >> 2) % 3, 4, 1, "#f2c46b"); r(60, 74, 2, 2, "#f2c46b"); r(60, 78, 2, 2, "#a8cf5a");
    if (up) { r(66, 62, 3, 13, "#a5702a"); r(65, 58 + (n % 4 < 2 ? 0 : 1), 5, 5, "#d8a24a"); } else { r(66, 75, 4, 4, "#a5702a"); r(69, 78, 4, 9, "#a5702a"); }
    const tap = !up && n % 4 < 2; r(72, 87, 15, 3, "#a5702a"); r(72, 87, 15, 1, "#e2995c"); r(86, 88 + (tap ? 1 : 0), 5, 3, "#d8a24a");
    r(47, 87, 24, 1, "#c08a48"); r(48, 88, 38, 3, "#a5702a"); r(48, 88, 38, 1, "#d8a24a"); r(86, 88 + (tap ? 0 : 1), 5, 3, "#f7d48a");
    // coffee
    r(121, 86, 8, 8, "#e4573d"); r(121, 86, 8, 1, "#3a2012"); r(121, 87, 1, 7, "#ff8a65"); r(129, 88, 2, 1, "#e4573d"); r(130, 88, 1, 4, "#e4573d"); r(129, 91, 2, 1, "#e4573d");
    for (let i = 0; i < 3; i++) { const k = (n + i * 9) % 27; r(123 + i * 2 + Math.sin(k / 3 + i) * 1.4, 84 - k / 2, 1, 2, `rgba(244,228,193,${.5 - k / 58})`); }
    // notes from the gramophone
    if (live && n % 14 === 0) puffs.push({ a: 20, b: 66, k: 0, c: ["#f2c46b", "#a8cf5a", "#ff8a65"][n / 14 % 3 | 0] });
    for (const p of puffs) { p.k++; p.b -= .7; p.a += Math.sin(p.k / 4) * .8; art(["..nn", "..n.", "nnn.", "nn.."], p.a, p.b, { n: p.c }); }
    while (puffs.length && puffs[0].k > 60) puffs.shift();
    if (wave > 0) wave--;
  }

  function set(i, byHand) {
    show = (i + SHOWS.length) % SHOWS.length; since = frame; if (byHand) { picked = true; wave = 16; }
    tabs.forEach((b, k) => b.setAttribute("aria-pressed", String(k === show)));
    const b = tabs[show]; label.textContent = b.dataset.name; label.href = b.dataset.href; label.nextElementSibling.textContent = b.dataset.what;
    if (calm) paint();
  }
  tabs.forEach((b, i) => b.addEventListener("click", () => set(i, true)));
  cv.addEventListener("click", () => set(show + 1, true));
  new MutationObserver(() => { if (calm) paint(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  set(0); since = -9; paint();
  if (calm) return;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(cv);
  setInterval(() => { if (!visible || document.hidden) return; frame++; if (!picked && frame - since > 110) set(show + 1); paint(); }, 90);
})();
