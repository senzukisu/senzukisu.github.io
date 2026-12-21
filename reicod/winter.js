/* Snow on every page through January 15, 2027; after that this file does nothing and can be deleted.
   Anyone can turn it off with the ❄ button in the footer. ?snow=1 shows it after the season, for a look. */
(() => {
  "use strict";
  const END = new Date(2027, 0, 16); // local midnight right after January 15
  if (new Date() >= END && !/[?&]snow=1\b/.test(location.search)) return;
  const root = document.documentElement, KEY = "reicod-snow";
  const T = (en, ru, uk) => (window.rcLang ? window.rcLang.t(en, ru, uk) : en);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let on = !calm;
  try { if (localStorage.getItem(KEY)) on = localStorage.getItem(KEY) === "on"; } catch { /* private mode */ }

  const cv = document.createElement("canvas");
  cv.className = "snow"; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0, flakes = [], raf = 0, last = 0, wind = 0, lastY = scrollY;
  // pages people read get a lighter snowfall
  const quiet = /\/(note|news)\.html$/.test(location.pathname) ? 0.5 : 1;
  const flake = (y) => { const z = Math.random(); return { x: Math.random() * w, y, z, r: 0.8 + z * z * 2.4, v: 16 + z * 38, p: Math.random() * 6.3, s: 0.4 + Math.random() * 0.8 }; };
  function size() {
    if (cv.width && innerWidth === w && Math.abs(innerHeight - h) < 120) return; // a phone's address bar sliding away
    const d = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight; cv.width = w * d; cv.height = h * d; cv.style.height = `${h}px`;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    flakes = Array.from({ length: Math.round(Math.min(95, Math.max(26, w / 15)) * quiet) }, () => flake(Math.random() * h));
  }
  function frame(now) {
    raf = 0;
    if (!on || document.hidden) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const dy = Math.max(-50, Math.min(50, scrollY - lastY)); lastY = scrollY;
    wind += (Math.sin(now / 9000) * 14 - wind) * 0.01;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = root.dataset.theme === "light" ? "#8fb0d6" : "#eaf3ff";
    for (const f of flakes) {
      f.p += dt * f.s;
      f.x += (Math.sin(f.p) * 12 + wind * (0.4 + f.z)) * dt;
      f.y += f.v * dt - dy * f.z * 0.25; // near flakes drift with the page
      if (f.y > h + 6) { f.y -= h + 12; f.x = Math.random() * w; } else if (f.y < -8) f.y += h + 12;
      if (f.x > w + 6) f.x = -6; else if (f.x < -6) f.x = w + 6;
      ctx.globalAlpha = 0.18 + f.z * 0.5;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  const run = () => { if (on && !raf && !document.hidden) { last = performance.now(); lastY = scrollY; raf = requestAnimationFrame(frame); } };
  size(); addEventListener("resize", size);
  document.addEventListener("visibilitychange", run);

  // a snowdrift along the top of the footer, with the switch in the footer's last line
  const foot = document.querySelector(".foot"), small = document.querySelector(".foot__small");
  if (foot) foot.insertAdjacentHTML("afterbegin", '<svg class="drift" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100V26C90 8 170 20 260 24s150-20 270-14 150 18 250 12 130-20 230-12 130 16 190 8v82z"/></svg>');
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "snow-btn";
  const paint = () => {
    root.classList.toggle("is-snowy", on); btn.setAttribute("aria-pressed", String(on));
    btn.textContent = on ? T("❄ Snow: on", "❄ Снег: включён", "❄ Сніг: увімкнено") : T("❄ Snow: off", "❄ Снег: выключен", "❄ Сніг: вимкнено");
  };
  btn.addEventListener("click", () => { on = !on; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* ignore */ } if (!on) ctx.clearRect(0, 0, w, h); paint(); run(); });
  if (small) small.after(btn);
  addEventListener("rc:lang", paint);
  paint(); run();
})();
