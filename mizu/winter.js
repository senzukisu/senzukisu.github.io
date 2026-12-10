/* Holiday decorations. Switched on by the little script in <head> until Jan 10, 2027,
   then the site goes back to normal by itself. This file can be deleted after that. */
(() => {
  "use strict";
  if (!document.documentElement.classList.contains("is-winter")) return;
  const $ = (s) => document.querySelector(s);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // lights under the nav
  const lights = document.createElement("div");
  lights.className = "lights";
  lights.setAttribute("aria-hidden", "true");
  $("#nav").appendChild(lights);
  const fill = () => {
    const n = Math.ceil(innerWidth / 44) + 1;
    if (lights.childElementCount !== n) lights.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--i:${i}"></i>`).join("");
  };
  fill();
  addEventListener("resize", fill);

  // a santa hat for the drop
  const drop = $("#drop");
  if (drop) {
    const hat = document.createElement("div");
    hat.className = "drop__hat";
    hat.innerHTML = `<svg viewBox="0 0 64 56"><path d="M8 44 C14 22 26 6 44 6 C52 6 56 12 54 20 C50 16 44 16 42 22 C40 30 46 38 52 44 Z" fill="#e5484d"/><path d="M26 14 C32 9 38 7 44 6 C40 9 36 16 34 26 C32 34 36 40 40 44 L28 44 C24 34 23 22 26 14 Z" fill="#c13438" opacity=".55"/><rect x="2" y="40" width="58" height="13" rx="6.5" fill="#f4f8ff"/><circle cx="54" cy="21" r="7" fill="#f4f8ff"/></svg>`;
    drop.appendChild(hat);
  }

  // a small greeting above the title
  const title = $(".hero__title");
  if (title) {
    const p = document.createElement("p");
    p.className = "holiday";
    const say = () => { p.innerHTML = `<span aria-hidden="true">❄</span> ${document.documentElement.lang === "ru" ? "Mizu поздравляет с праздниками" : "happy holidays from Mizu"}`; };
    say();
    document.addEventListener("mizu:lang", say);
    title.before(p);
  }

  if (reduced) return;

  // soft snow over the page
  const cv = document.createElement("canvas");
  cv.className = "snow";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let dpr, flakes;
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    const n = Math.round(Math.min(55, innerWidth / 26));
    flakes = Array.from({ length: n }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: (0.8 + Math.random() * 1.8) * dpr, v: (0.3 + Math.random() * 0.6) * dpr, p: Math.random() * 6.3 }));
  };
  size();
  addEventListener("resize", size);
  (function frame() {
    if (!document.hidden) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = "#ffffff";
      for (const f of flakes) {
        f.y += f.v; f.p += 0.015; f.x += Math.sin(f.p) * 0.35 * dpr;
        if (f.y > cv.height + 4) { f.y = -4; f.x = Math.random() * cv.width; }
        ctx.globalAlpha = 0.35 + (f.r / dpr) * 0.15;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  })();
})();
