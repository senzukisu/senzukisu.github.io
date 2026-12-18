/* Two drawn header backgrounds for the profile (original art, made here in SVG):
   "flow"  — purple currents of thin lines bending around a chrome sphere, with a red trail
   "dunes" — a red room half full of sand, an arched window onto the sky and an open door */
(() => {
  "use strict";
  const W = 1200, H = 320;

  function flow() {
    const bx = 690, by = 175, r = 44;
    const paths = [];
    for (let i = -30; i < 62; i++) {
      let d = "";
      for (let x = -40; x <= W + 40; x += 16) {
        const y0 = i * 9 + x * 0.16 - 40;
        const dx = x - bx, dy = y0 - by, dist = Math.hypot(dx, dy);
        // lines part around the ball and ripple after it, like a wake
        let y = y0;
        if (dist < r + 60) y += (dy >= 0 ? 1 : -1) * Math.max(0, r + 60 - dist) * 0.55;
        const wake = Math.exp(-((dy) ** 2) / 4200) * Math.max(0, Math.min(1, (x - bx + 20) / 200));
        y += Math.sin(x / 15 + i * 0.9) * 9 * wake + Math.sin(x / 7 + i) * 3 * wake;
        d += `${x === -40 ? "M" : "L"}${x} ${y.toFixed(1)}`;
      }
      paths.push(`<path class="fl__l${i & 1 ? " fl__l--b" : ""}" d="${d}"/>`);
    }
    return `<div class="scene scene--flow" aria-hidden="true">
      <svg class="fl" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="flTrail" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3b3b"/><stop offset=".6" stop-color="#ff4f7a"/><stop offset="1" stop-color="#ffb340"/></linearGradient>
          <radialGradient id="flBall" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="#e9e6f2"/><stop offset=".45" stop-color="#8d89a0"/><stop offset=".7" stop-color="#2b2838"/><stop offset=".86" stop-color="#6d6882"/><stop offset="1" stop-color="#c9c3dc"/></radialGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="#2a1840"/>
        <g class="fl__lines">${paths.join("")}</g>
        <path class="fl__trail" d="M180 -20 L${bx - 30} ${by - 26}" stroke="url(#flTrail)"/>
        <path class="fl__trail fl__trail--after" d="M${bx + 18} ${by + 40} C ${bx + 40} ${by + 90}, ${bx + 10} ${by + 120}, ${bx + 50} ${by + 170}" stroke="url(#flTrail)"/>
        <ellipse cx="${bx + 8}" cy="${by + r - 2}" rx="${r + 12}" ry="10" fill="#120a1c" opacity=".55"/>
        <g class="fl__ball"><circle cx="${bx}" cy="${by}" r="${r}" fill="url(#flBall)"/>
          <ellipse cx="${bx - 14}" cy="${by - 16}" rx="12" ry="7" fill="#fff" opacity=".8" transform="rotate(-30 ${bx - 14} ${by - 16})"/>
          <path d="M${bx - r + 6} ${by + 8} Q ${bx} ${by + 22} ${bx + r - 6} ${by + 8}" stroke="#ff6b8a" stroke-width="2" fill="none" opacity=".55"/></g>
      </svg></div>`;
  }

  function dunes() {
    const w = 900;
    const ripples = [];
    for (let i = 0; i < 18; i++) {
      const y = 214 + i * 6.5, x0 = 40 + i * 22;
      ripples.push(`<path d="M${x0} ${y} q 30 -5 60 0 t 60 0 t 60 0 t 60 0 t 60 0" />`);
    }
    return `<div class="scene scene--dunes" aria-hidden="true">
      <svg class="dn" viewBox="0 0 ${w} ${H}" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="dnWall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8231a"/><stop offset=".6" stop-color="#e2402a"/><stop offset=".66" stop-color="#c22e20"/><stop offset="1" stop-color="#9e1f17"/></linearGradient>
          <linearGradient id="dnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f9fd0"/><stop offset=".6" stop-color="#8cc8e4"/><stop offset="1" stop-color="#fbe9dc"/></linearGradient>
          <radialGradient id="dnGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe2cf" stop-opacity=".8"/><stop offset="1" stop-color="#ffe2cf" stop-opacity="0"/></radialGradient>
          <linearGradient id="dnSand1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4a882"/><stop offset="1" stop-color="#7d4130"/></linearGradient>
          <linearGradient id="dnSand2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b06a4b"/><stop offset="1" stop-color="#572a1f"/></linearGradient>
        </defs>
        <rect width="${w}" height="${H}" fill="url(#dnWall)"/>
        <g class="dn__win">
          <path d="M235 232 V120 a80 80 0 0 1 160 0 V232Z" fill="url(#dnSky)"/>
          <g class="dn__clouds" fill="#fff" opacity=".92"><ellipse cx="262" cy="196" rx="34" ry="14"/><ellipse cx="290" cy="186" rx="24" ry="12"/><ellipse cx="352" cy="208" rx="40" ry="13"/></g>
          <g stroke="#e2523a" stroke-width="5" fill="none"><path d="M235 232 V120 a80 80 0 0 1 160 0 V232"/><path d="M275 48 V232 M315 40 V232 M355 48 V232 M235 120 H395 M235 176 H395"/></g>
          <ellipse cx="315" cy="234" rx="150" ry="34" fill="url(#dnGlow)"/>
        </g>
        <g class="dn__door"><rect x="540" y="128" width="78" height="128" fill="#f1d6bf"/><rect x="548" y="138" width="62" height="50" fill="none" stroke="#d9b79c" stroke-width="3"/>
          <rect x="622" y="120" width="80" height="140" fill="#a51f17"/><rect x="618" y="116" width="88" height="7" fill="#f1d6bf"/><rect x="618" y="116" width="7" height="144" fill="#f1d6bf"/><rect x="699" y="116" width="7" height="144" fill="#f1d6bf"/>
          <path d="M646 178 a18 18 0 0 1 36 0 V212 H646Z" fill="url(#dnSky)" opacity=".85"/></g>
        <path class="dn__s2" d="M560 330 L700 210 L760 236 L940 330Z" fill="url(#dnSand2)"/>
        <path class="dn__s1" d="M-40 330 L-40 226 C 90 214 190 224 250 232 C 380 248 520 282 660 292 C 760 300 860 296 940 302 V330Z" fill="url(#dnSand1)"/>
        <g class="dn__rip" stroke="#f6cfb0" stroke-width="1.4" fill="none" opacity=".35">${ripples.join("")}</g>
      </svg></div>`;
  }

  window.rcScenes = { flow, dunes };
})();
