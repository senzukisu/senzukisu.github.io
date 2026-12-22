/* New Year decorations. Switched on by the little script in <head> until Jan 10, 2027,
   after that the site goes back to normal by itself. This whole file can be deleted then. */
(() => {
  "use strict";
  const root = document.documentElement;
  if (!root.classList.contains("is-winter")) return;
  const $ = (s) => document.querySelector(s);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- garland under the nav ---------- */
  const garland = document.createElement("div");
  garland.className = "garland";
  garland.setAttribute("aria-hidden", "true");
  $("#nav").appendChild(garland);
  const fillGarland = () => {
    const n = Math.ceil(innerWidth / 38) + 1;
    if (garland.childElementCount === n) return;
    garland.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--i:${i}"></i>`).join("");
  };
  fillGarland();
  addEventListener("resize", fillGarland);

  /* ---------- santa hat on the sign ---------- */
  const board = $(".sign__title"); // the S wears it
  if (board) {
    const hat = document.createElement("span");
    hat.className = "sign__hat";
    hat.setAttribute("aria-hidden", "true");
    hat.innerHTML = `<svg viewBox="0 0 16 14" shape-rendering="crispEdges"><path fill="#d63031" d="M5 2h4v1h2v2h1v2h1v3H3V6h1V4h1z"/><path fill="#a82424" d="M9 3h2v2h1v2h1v3h-2V7h-1V5H9z"/><path fill="#d63031" d="M9 1h3v2H9z"/><path fill="#f4f8ff" d="M1 10h14v3H1zM12 0h3v3h-3z"/><path fill="#c9dcf2" d="M1 12h14v1H1z"/></svg>`;
    board.appendChild(hat);
  }

  /* ---------- countdown under the tagline ---------- */
  const tag = $(".hero__tag");
  if (tag) {
    const cd = document.createElement("p");
    cd.className = "countdown";
    cd.innerHTML = `<span class="countdown__flake" aria-hidden="true">❄</span><span id="cdText"></span>`;
    tag.after(cd);
    const pad = (n) => String(n).padStart(2, "0");
    const tick = () => {
      const now = new Date();
      const target = new Date(now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1, 0, 1);
      const ms = target - now;
      if (now.getMonth() === 0 || ms <= 0) { $("#cdText").textContent = `happy ${now.getFullYear()}!`; cd.classList.add("is-done"); return; }
      const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
      $("#cdText").textContent = `${target.getFullYear()} in ${d}d ${pad(h)}:${pad(m)}:${pad(s)}`;
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- snowman in the footer ---------- */
  const foot = $(".foot");
  if (foot) {
    const sm = document.createElement("div");
    sm.className = "snowman";
    sm.setAttribute("aria-hidden", "true");
    sm.innerHTML = `<svg viewBox="0 0 16 24" shape-rendering="crispEdges">
      <path fill="#f4f8ff" d="M5 3h6v1h1v4h-1v1H5V8H4V4h1zM4 10h8v1h1v4h-1v1H4v-1H3v-4h1zM3 16h10v1h1v6h-1v1H3v-1H2v-6h1z"/>
      <path fill="#c9dcf2" d="M5 8h6v1H5zM4 15h8v1H4zM3 23h10v1H3z"/>
      <path fill="#2a190a" d="M5 0h6v2H5zM3 2h10v1H3zM8 11h1v1H8zM8 13h1v1H8zM8 18h1v1H8z"/>
      <path class="snowman__eyes" fill="#2a190a" d="M6 5h1v1H6zM9 5h1v1H9z"/>
      <path fill="#e2733a" d="M8 6h2v1H8z"/>
      <path fill="#c0392b" d="M4 9h8v1H4zM10 10h1v3h-1z"/>
      <path fill="#6b4423" d="M0 10h1v1h1v1h1v1H2v-1H1v-1H0z"/>
      <path class="snowman__arm" fill="#6b4423" d="M13 13h1v-1h1v-1h1v1h-1v1h-1v1h-1z"/>
    </svg>`;
    foot.appendChild(sm);
  }

  if (reduced) return;

  /* ---------- a sleigh crosses the sky now and then ---------- */
  const hero = $("#hero");
  let heroVisible = true;
  new IntersectionObserver((e) => { heroVisible = e[0].isIntersecting; }).observe(hero);
  const SLEIGH = `<svg viewBox="0 0 60 18" shape-rendering="crispEdges">
    <g id="deer"><path fill="#8a5a2b" d="M2 8h9v4H2zM10 5h3v3h-3zM2 12h1v3H2zM4 12h1v2H4zM8 12h1v3H8zM10 12h1v2h-1z"/><path fill="#6b4423" d="M10 2h1v3h-1zM12 2h1v3h-1zM9 3h1v1H9zM13 3h1v1h-1z"/></g>
    <path fill="#ff3b3b" d="M13 6h1v1h-1z"/>
    <use href="#deer" x="15"/>
    <path fill="#f2c46b" d="M13 9h23v1H13z"/>
    <path fill="#8d6e63" d="M48 2h5v6h-5z"/>
    <path fill="#d63031" d="M42 3h6v6h-6zM43 0h4v1h-4z"/>
    <path fill="#f5cba7" d="M43 1h4v2h-4z"/>
    <path fill="#f4f8ff" d="M43 3h4v2h-4zM47 0h1v1h-1z"/>
    <path fill="#c0392b" d="M36 8h18v6H36zM50 4h5v10h-5zM34 6h3v3h-3z"/>
    <path fill="#f2c46b" d="M36 8h14v1H36zM34 15h22v1H34zM38 14h1v1h-1zM52 14h1v1h-1z"/>
  </svg>`;
  function flySleigh() {
    if (!heroVisible || document.hidden) return;
    const s = document.createElement("div");
    s.className = "sleigh";
    s.style.top = `${8 + Math.random() * 18}%`;
    s.innerHTML = SLEIGH;
    hero.appendChild(s);
    s.addEventListener("animationend", (e) => { if (e.target === s) s.remove(); });
  }
  setTimeout(flySleigh, 3500);
  setInterval(flySleigh, 26000);

  /* ---------- snow trail behind the cursor in the hero ---------- */
  if (matchMedia("(pointer: fine)").matches) {
    let last = 0;
    hero.addEventListener("pointermove", (e) => {
      const now = performance.now();
      if (now - last < 45) return;
      last = now;
      const f = document.createElement("span");
      f.className = "trail-flake";
      f.style.left = `${e.clientX}px`;
      f.style.top = `${e.clientY}px`;
      f.style.setProperty("--dx", `${(Math.random() - 0.5) * 40}px`);
      document.body.appendChild(f);
      f.addEventListener("animationend", () => f.remove());
    });
  }

  /* ---------- light snow over the rest of the page ---------- */
  const cv = document.createElement("canvas");
  cv.className = "page-snow";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let flakes = [];
  const PX = 2;
  const size = () => {
    cv.width = Math.ceil(innerWidth / PX);
    cv.height = Math.ceil(innerHeight / PX);
    const n = Math.min(45, Math.floor(innerWidth / 30));
    flakes = Array.from({ length: n }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, v: 0.15 + Math.random() * 0.35, p: Math.random() * 6.3, s: Math.random() < 0.25 ? 2 : 1 }));
  };
  size();
  addEventListener("resize", size);
  (function frame() {
    cv.classList.toggle("is-on", !heroVisible);
    if (!heroVisible && !document.hidden) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = "#eef6ff";
      for (const f of flakes) {
        f.y += f.v; f.p += 0.02; f.x += Math.sin(f.p) * 0.2;
        if (f.y > cv.height) { f.y = -2; f.x = Math.random() * cv.width; }
        ctx.globalAlpha = 0.5;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  })();
})();
