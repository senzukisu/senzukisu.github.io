/* Drawn header backgrounds for the profile (original art, made here in SVG):
   flow   — currents of fine lines flowing around a chrome sphere, a melted wake and a red trail
   synth  — a striped sun sinking behind a glowing grid
   ocean  — a moon path on a night sea
   night  — a quiet city under a big moon
   peaks  — layered mountains at dusk */
(() => {
  "use strict";
  const H = 360;
  const grain = (id, a) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${a} 0"/></filter>`;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  /* ---------- Currents ---------- */
  function flow() {
    const W = 1000, bx = 810, by = 165, R = 50, ang = 0.34, ca = Math.cos(ang), sa = Math.sin(ang);
    const lines = [];
    for (let k = -76; k <= 76; k++) {
      const v0 = k * 6.4; const segs = [[]];
      for (let u = -900; u <= 900; u += 6) {
        // a stream line of flow around a cylinder: v(1 - R²/r²) = v0
        let v = v0 || (u < 0 ? 0.01 : -0.01);
        for (let it = 0; it < 8; it++) { const r2 = u * u + v * v; v = r2 > R * R * 1.03 ? v0 / (1 - (R * R) / r2) : Math.sign(v || 1) * R * 1.03; }
        // behind the ball the lines melt into a soft wake that fades downstream
        const behind = u > 0 ? Math.min(1, u / 90) * Math.exp(-u / 600) : 0, near = Math.exp(-(v0 * v0) / 12000);
        v += behind * near * (Math.sin(u / 16 + v0 / 7) * 11 + Math.sin(u / 7 + v0 / 4) * 3);
        const x = bx + u * ca - v * sa, y = by + u * sa + v * ca;
        if (x > -40 && x < W + 40 && y > -40 && y < H + 40) segs[segs.length - 1].push([x, y]); else if (segs[segs.length - 1].length) segs.push([]);
      }
      let d = "";
      // smooth each visible piece into quadratic curves
      for (const pts of segs) {
        if (pts.length < 3) continue;
        d += `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
        for (let i = 1; i < pts.length - 1; i++) d += `Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1)} ${((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1)}`;
      }
      if (!d) continue;
      lines.push(`<path d="${d}" stroke="url(#flLine)" stroke-width="${(k & 1 ? 2.2 : 1.1).toFixed(1)}" opacity="${k & 1 ? 0.95 : 0.55}"/>`);
    }
    const tx0 = bx - 560 * ca, ty0 = by - 560 * sa - 4;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
        <defs>${grain("flGrain", 0.14)}
          <linearGradient id="flBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d1650"/><stop offset=".5" stop-color="#1f0f3a"/><stop offset="1" stop-color="#120822"/></linearGradient>
          <linearGradient id="flLine" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="${H}"><stop offset="0" stop-color="#8f6ad8"/><stop offset=".45" stop-color="#c9a8ff"/><stop offset=".7" stop-color="#f0a6d8"/><stop offset="1" stop-color="#7d5cc4"/></linearGradient>
          <linearGradient id="flTrail" gradientUnits="userSpaceOnUse" x1="${tx0}" y1="${ty0}" x2="${bx + 120}" y2="${by + 200}"><stop offset="0" stop-color="#ff2d55" stop-opacity="0"/><stop offset=".5" stop-color="#ff2d55"/><stop offset=".85" stop-color="#ff7a3d"/><stop offset="1" stop-color="#ffc247"/></linearGradient>
          <radialGradient id="flChrome" cx=".38" cy=".3" r=".82"><stop offset="0" stop-color="#fff"/><stop offset=".1" stop-color="#f6f2ff"/><stop offset=".3" stop-color="#b3a9cf"/><stop offset=".5" stop-color="#433a63"/><stop offset=".62" stop-color="#150f24"/><stop offset=".78" stop-color="#5a4f80"/><stop offset=".93" stop-color="#d4c6f2"/><stop offset="1" stop-color="#f3ecff"/></radialGradient>
          <linearGradient id="flRefl" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#c9a8ff" stop-opacity="0"/><stop offset=".56" stop-color="#c9a8ff" stop-opacity=".5"/><stop offset="1" stop-color="#ff5a7a" stop-opacity=".35"/></linearGradient>
          <radialGradient id="flGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c9a8ff" stop-opacity=".35"/><stop offset="1" stop-color="#c9a8ff" stop-opacity="0"/></radialGradient>
          <radialGradient id="flVig" cx=".5" cy=".5" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
          <clipPath id="flClip"><circle cx="${bx}" cy="${by}" r="${R}"/></clipPath>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#flBg)"/>
        <g class="fl__lines" fill="none">${lines.join("")}</g>
        <circle cx="${bx}" cy="${by}" r="${R * 2.6}" fill="url(#flGlow)"/>
        <path class="fl__trail" d="M${tx0.toFixed(0)} ${ty0.toFixed(0)} L${bx - 34} ${by - 14}" stroke="url(#flTrail)"/>
        <path class="fl__melt" d="M${bx + 10} ${by + R - 6} C ${bx + 34} ${by + 84}, ${bx} ${by + 110}, ${bx + 38} ${by + 140} S ${bx + 76} ${by + 180}, ${bx + 100} ${by + 220}" stroke="url(#flTrail)"/>
        <ellipse cx="${bx + 16}" cy="${by + R - 2}" rx="${R + 24}" ry="11" fill="#08030f" opacity=".55"/>
        <g class="fl__ball"><circle cx="${bx}" cy="${by}" r="${R}" fill="url(#flChrome)"/>
          <g clip-path="url(#flClip)"><rect x="${bx - R}" y="${by - R}" width="${2 * R}" height="${2 * R}" fill="url(#flRefl)"/>
            <path d="M${bx - R} ${by + 8} Q ${bx} ${by + 22} ${bx + R} ${by + 6}" stroke="#ff4d6d" stroke-width="3" fill="none" opacity=".75"/>
            <path d="M${bx - R} ${by + 16} Q ${bx} ${by + 30} ${bx + R} ${by + 14} M${bx - R} ${by + 24} Q ${bx} ${by + 38} ${bx + R} ${by + 22}" stroke="#c9a8ff" stroke-width="1.4" fill="none" opacity=".5"/></g>
          <ellipse cx="${bx - 17}" cy="${by - 21}" rx="15" ry="8" fill="#fff" opacity=".92" transform="rotate(-32 ${bx - 17} ${by - 21})"/><circle cx="${bx + 22}" cy="${by - 27}" r="3" fill="#fff" opacity=".75"/></g>
        <rect width="${W}" height="${H}" fill="url(#flVig)"/><rect width="${W}" height="${H}" filter="url(#flGrain)" opacity=".45"/></svg>`;
  }

  /* ---------- Synth sunset: a striped sun over a glowing grid ---------- */
  function synth() {
    const W = 1000, grid = [];
    for (let i = 0; i < 14; i++) { const y = 230 + Math.pow(i / 13, 1.8) * 140; grid.push(`<path d="M0 ${y.toFixed(1)}H${W}"/>`); }
    for (let i = -30; i <= 20; i++) grid.push(`<path d="M${760 + i * 14} 230 L${760 + i * 120} ${H + 10}"/>`);
    const cut = [...Array(7)].map((_, i) => `<rect x="640" y="${(150 + i * 12 + i * i * 0.8).toFixed(0)}" width="240" height="${(2 + i * 1.3).toFixed(1)}" fill="#1a0b2e"/>`).join("");
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
        <defs>${grain("syGrain", 0.12)}
          <linearGradient id="sySky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0420"/><stop offset=".55" stop-color="#3a0d52"/><stop offset="1" stop-color="#b3246d"/></linearGradient>
          <linearGradient id="sySun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe86b"/><stop offset=".5" stop-color="#ff8a3d"/><stop offset="1" stop-color="#ff2d7a"/></linearGradient>
          <linearGradient id="syFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0b2e"/><stop offset="1" stop-color="#05020c"/></linearGradient>
          <clipPath id="sySunClip"><rect width="${W}" height="230"/></clipPath>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#sySky)"/>
        <g fill="#fff" opacity=".7" class="nt__stars">${[...Array(50)].map(() => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 150).toFixed(0)}" r="${(rnd() * 1.1 + 0.3).toFixed(1)}" style="--d:${(rnd() * 4).toFixed(1)}s"/>`).join("")}</g>
        <g clip-path="url(#sySunClip)" class="sy__sun"><circle cx="760" cy="200" r="120" fill="url(#sySun)"/>${cut}</g>
        <path d="M0 230 L120 170 L200 205 L300 150 L420 196 L560 160 L640 230Z M880 230 L940 180 L1000 200 V230Z" fill="#250c3f"/>
        <rect y="230" width="${W}" height="${H - 230}" fill="url(#syFloor)"/>
        <g class="sy__grid" stroke="#ff3fa4" stroke-width="1.3" opacity=".75">${grid.join("")}</g>
        <rect y="228" width="${W}" height="3" fill="#ff7ad1" opacity=".8"/>
        <rect width="${W}" height="${H}" filter="url(#syGrain)" opacity=".5"/></svg>`;
  }

  /* ---------- Moonlit sea ---------- */
  function ocean() {
    const W = 1000, waves = [];
    for (let i = 0; i < 22; i++) {
      const y = 210 + Math.pow(i / 21, 1.4) * 150, amp = 2 + i * 0.45, len = 40 + i * 6;
      let d = `M-20 ${y.toFixed(1)}`; for (let x = -20; x < W + 40; x += len) d += ` q ${len / 4} ${-amp} ${len / 2} 0 t ${len / 2} 0`;
      waves.push(`<path d="${d}" style="--d:${(i * 0.3).toFixed(1)}s" opacity="${(0.25 + i / 40).toFixed(2)}"/>`);
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
        <defs>${grain("ocGrain", 0.12)}
          <linearGradient id="ocSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06142b"/><stop offset=".7" stop-color="#16365e"/><stop offset="1" stop-color="#3d6a8f"/></linearGradient>
          <linearGradient id="ocSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b4a72"/><stop offset="1" stop-color="#040d1c"/></linearGradient>
          <linearGradient id="ocPath" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6dc" stop-opacity=".85"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></linearGradient>
          <radialGradient id="ocHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3cf" stop-opacity=".45"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#ocSky)"/>
        <g fill="#fff" class="nt__stars">${[...Array(70)].map(() => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 180).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" style="--d:${(rnd() * 4).toFixed(1)}s"/>`).join("")}</g>
        <circle cx="830" cy="100" r="130" fill="url(#ocHalo)"/><circle cx="830" cy="100" r="40" fill="#fff6dc"/>
        <rect y="210" width="${W}" height="${H - 210}" fill="url(#ocSea)"/>
        <path class="oc__path" d="M800 212 H860 L940 ${H} H730Z" fill="url(#ocPath)" opacity=".5"/>
        <g class="oc__waves" fill="none" stroke="#9cc8ee" stroke-width="1.2">${waves.join("")}</g>
        <rect width="${W}" height="${H}" filter="url(#ocGrain)" opacity=".5"/></svg>`;
  }

  /* ---------- Night city ---------- */
  function night() {
    const W = 1000; seed = 11;
    const stars = [...Array(90)].map(() => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 210).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" style="--d:${(rnd() * 4).toFixed(1)}s"/>`).join("");
    const city = (base, hmin, hmax, col, win) => { let x = -10, s = "", w = ""; while (x < W) { const bw = 26 + rnd() * 50, bh = hmin + rnd() * (hmax - hmin); s += `<rect x="${x.toFixed(0)}" y="${(base - bh).toFixed(0)}" width="${bw.toFixed(0)}" height="${(bh + 10).toFixed(0)}"/>`;
      if (win) for (let wy = base - bh + 10; wy < base - 8; wy += 12) for (let wx = x + 6; wx < x + bw - 6; wx += 10) if (rnd() < 0.22) w += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="4" height="5"/>`;
      x += bw + 2; } return `<g fill="${col}">${s}</g>${w ? `<g class="nt__win" fill="#ffd38a">${w}</g>` : ""}`; };
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
        <defs>${grain("ntGrain", 0.12)}
          <linearGradient id="ntSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070b1f"/><stop offset=".6" stop-color="#1b2150"/><stop offset="1" stop-color="#5a3a6e"/></linearGradient>
          <radialGradient id="ntMoon" cx=".4" cy=".4" r=".6"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e9dcc4"/></radialGradient>
          <radialGradient id="ntHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfd8ff" stop-opacity=".35"/><stop offset="1" stop-color="#cfd8ff" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#ntSky)"/><g class="nt__stars" fill="#fff">${stars}</g>
        <circle cx="830" cy="110" r="140" fill="url(#ntHalo)"/><circle cx="830" cy="110" r="48" fill="url(#ntMoon)"/>
        <g fill="#d9ccb2" opacity=".5"><circle cx="816" cy="98" r="8"/><circle cx="843" cy="126" r="5"/><circle cx="850" cy="92" r="4"/></g>
        ${city(300, 40, 120, "#232548", false)}${city(330, 30, 150, "#121330", true)}
        <rect y="330" width="${W}" height="40" fill="#0a0b1e"/>
        <rect width="${W}" height="${H}" filter="url(#ntGrain)" opacity=".5"/></svg>`;
  }

  /* ---------- Peaks at dusk ---------- */
  function peaks() {
    const W = 1000; seed = 5;
    const ridge = (base, amp, step, col, cls = "") => { let d = `M-20 ${H}V${base}`; for (let x = -20; x <= W + 40; x += step) d += `L${x} ${(base - rnd() * amp).toFixed(0)}`; return `<path class="${cls}" d="${d}V${H}Z" fill="${col}"/>`; };
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
        <defs>${grain("pkGrain", 0.14)}
          <linearGradient id="pkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2a6b"/><stop offset=".45" stop-color="#c0577a"/><stop offset=".75" stop-color="#ff9a6b"/><stop offset="1" stop-color="#ffd59a"/></linearGradient>
          <radialGradient id="pkSun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3d1"/><stop offset=".5" stop-color="#ffd08a" stop-opacity=".7"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#pkSky)"/><circle class="pk__sun" cx="800" cy="230" r="120" fill="url(#pkSun)"/><circle cx="800" cy="230" r="38" fill="#fff1cc"/>
        <g class="pk__birds" stroke="#3a2a4a" stroke-width="1.6" fill="none"><path d="M300 90 q6 -6 12 0 q6 -6 12 0"/><path d="M335 110 q5 -5 10 0 q5 -5 10 0"/><path d="M280 120 q4 -4 8 0 q4 -4 8 0"/></g>
        ${ridge(220, 90, 60, "#9a5b8c")}${ridge(260, 90, 48, "#6b3f74")}${ridge(300, 70, 40, "#432a5a")}${ridge(340, 50, 30, "#231833")}
        <rect width="${W}" height="${H}" filter="url(#pkGrain)" opacity=".5"/></svg>`;
  }

  const make = { flow, synth, ocean, night, peaks };
  window.rcScenes = Object.fromEntries(Object.entries(make).map(([k, f]) => [k, () => `<div class="scene scene--${k}" aria-hidden="true">${f()}</div>`]));
})();
