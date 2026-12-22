/* Drawn header backgrounds for the profile (original art, made here in SVG):
   flow   — currents of fine lines flowing around a chrome sphere, a melted wake and a red trail
   synth  — a striped sun sinking behind a glowing grid
   ocean  — a moon path on a night sea
   night  — a quiet city under a big moon
   peaks  — layered mountains at dusk
   forest — pines in the mist with fireflies
   sakura — a cherry branch over a far mountain
   winter — a lit cabin in the snow
   space  — a ringed planet
   aurora, waves, stars, grid — drawn in the accent colour of the profile */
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
    // straight bands that drift in long slow waves; each point is pushed out from the ball
    // with r' = sqrt(r² + R²·1.4): lines bend smoothly around it and never cross each other
    const step = 7.2;
    for (let k = -64; k < 64; k++) {
      const pts = [];
      for (let u = -900; u <= 900; u += 8) {
        const v0 = (k + 0.5) * step + Math.sin(u / 170 + k * 0.05) * 9 + Math.sin(u / 61 + k * 0.11) * 2.5;
        const r = Math.hypot(u, v0), f = Math.sqrt(r * r + R * R * 1.4) / r;
        const uu = u * f, vv = v0 * f;
        const x = bx + uu * ca - vv * sa, y = by + uu * sa + vv * ca;
        pts.push([x, y]);
      }
      const vis = pts.filter(([x, y]) => x > -60 && x < W + 60 && y > -60 && y < H + 60);
      if (vis.length < 3) continue;
      let d = `M${vis[0][0].toFixed(1)} ${vis[0][1].toFixed(1)}`;
      for (let i = 1; i < vis.length - 1; i++) d += `Q${vis[i][0].toFixed(1)} ${vis[i][1].toFixed(1)} ${((vis[i][0] + vis[i + 1][0]) / 2).toFixed(1)} ${((vis[i][1] + vis[i + 1][1]) / 2).toFixed(1)}`;
      lines.push(`<path d="${d}" stroke="url(#flLine)" stroke-width="${k & 1 ? 2.4 : 1.2}" opacity="${k & 1 ? 0.9 : 0.5}"/>`);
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
        <path class="fl__melt" d="M${bx + 22} ${by + 44} C ${bx + 60} ${by + 90}, ${bx + 70} ${by + 130}, ${bx + 120} ${by + 210}" stroke="url(#flTrail)" opacity=".85"/>
        <ellipse cx="${bx + 16}" cy="${by + R - 2}" rx="${R + 24}" ry="11" fill="#08030f" opacity=".55"/>
        <g class="fl__ball"><circle cx="${bx}" cy="${by}" r="${R}" fill="url(#flChrome)"/>
          <g clip-path="url(#flClip)"><rect x="${bx - R}" y="${by - R}" width="${2 * R}" height="${2 * R}" fill="url(#flRefl)"/>
            <path d="M${bx - R} ${by + 14} Q ${bx} ${by + 26} ${bx + R} ${by + 12}" stroke="#ff6b88" stroke-width="1.5" fill="none" opacity=".45"/></g>
          <ellipse cx="${bx - 17}" cy="${by - 21}" rx="15" ry="8" fill="#fff" opacity=".92" transform="rotate(-32 ${bx - 17} ${by - 21})"/><circle cx="${bx + 22}" cy="${by - 27}" r="3" fill="#fff" opacity=".75"/></g>
        <rect width="${W}" height="${H}" fill="url(#flVig)"/><rect width="${W}" height="${H}" filter="url(#flGrain)" opacity=".45"/></svg>`;
  }

  /* ---------- Synth sunset: a striped sun over a glowing grid ---------- */
  function synth() {
    seed = 23; const W = 1000, grid = [];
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
    seed = 31; const W = 1000, waves = [];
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
        <circle cx="830" cy="146" r="130" fill="url(#ocHalo)"/><circle cx="830" cy="146" r="34" fill="#fff6dc"/>
        <rect y="210" width="${W}" height="${H - 210}" fill="url(#ocSea)"/>
        <g class="oc__path" fill="#fff6dc">${[...Array(26)].map((_, i) => { const y = 214 + Math.pow(i / 25, 1.3) * 140, w = (14 + i * 3.4) * (0.55 + rnd() * 0.9), x = 830 + (rnd() - 0.5) * (8 + i * 2.2); return `<rect x="${(x - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(1.6 + i * 0.11).toFixed(1)}" rx="1.5" opacity="${(0.85 - i * 0.026).toFixed(2)}"/>`; }).join("")}</g>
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
        <circle cx="830" cy="150" r="140" fill="url(#ntHalo)"/><circle cx="830" cy="150" r="40" fill="url(#ntMoon)"/>
        <g fill="#d9ccb2" opacity=".5"><circle cx="818" cy="140" r="7"/><circle cx="841" cy="164" r="4.500"/><circle cx="846" cy="136" r="3.500"/></g>
        ${city(300, 20, 90, "#232548", false)}${city(330, 30, 128, "#121330", true)}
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

  /* ---------- shared bits for the newer scenes ---------- */
  const W = 1000;
  const svg = (defs, body) => `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;
  const vert = (id, ...st) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${st.map(([o, c, a]) => `<stop offset="${o}" style="stop-color:${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
  const glow = (id, c, a) => `<radialGradient id="${id}"><stop offset="0" style="stop-color:${c}" stop-opacity="${a}"/><stop offset="1" style="stop-color:${c}" stop-opacity="0"/></radialGradient>`;
  const sky = (n, h, max = 1.3) => `<g class="nt__stars" fill="#fff">${[...Array(n)].map(() => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * h).toFixed(0)}" r="${(rnd() * max + 0.3).toFixed(1)}" opacity="${(0.35 + rnd() * 0.65).toFixed(2)}" style="--d:${(rnd() * 4).toFixed(1)}s"/>`).join("")}</g>`;
  // smooth hills: points joined with soft curves, closed at the bottom
  const hill = (base, amp, len, ph, fill, extra = "") => { let d = `M-20 ${H}`; for (let x = -20; x <= W + 20; x += 20) d += `L${x} ${(base + Math.sin(x / len + ph) * amp + Math.sin(x / (len * 0.43) + ph * 2.3) * amp * 0.35).toFixed(1)}`; return `<path d="${d}V${H}Z" style="fill:${fill}" ${extra}/>`; };
  const pine = (x, y, h) => { let d = ""; for (let i = 0; i < 4; i++) { const t = y - h + (h * 0.21) * i, w = h * (0.1 + i * 0.058), b = t + h * 0.36; d += `M${x.toFixed(1)} ${t.toFixed(1)}L${(x + w).toFixed(1)} ${b.toFixed(1)}L${(x - w).toFixed(1)} ${b.toFixed(1)}Z`; } return `${d}M${(x - h * 0.02).toFixed(1)} ${(y - h * 0.08).toFixed(1)}h${(h * 0.04).toFixed(1)}v${(h * 0.12).toFixed(1)}h${(-h * 0.04).toFixed(1)}Z`; };
  const wood = (y, wob, hmin, hmax, gap, fill) => { let d = ""; for (let x = -10; x < W + 20; x += gap * (0.55 + rnd() * 0.9)) d += pine(x, y + Math.sin(x / 130) * wob + rnd() * 6, hmin + rnd() * (hmax - hmin)); return `<path d="${d}" fill="${fill}"/>`; };

  /* ---------- Aurora: curtains of light in the accent colour ---------- */
  function aurora() {
    seed = 41;
    const curtain = (base, amp, len, ph, h, grad, o) => { let s = ""; for (let x = -10; x < W + 10; x += 7) { const y = base + Math.sin(x / len + ph) * amp + Math.sin(x / (len * 0.31) + ph) * amp * 0.22, hh = h * (0.62 + 0.38 * Math.sin(x / 47 + ph * 3) * Math.sin(x / 19 + ph)), a = o * (0.55 + 0.45 * Math.sin(x / 83 + ph * 2)) * (0.8 + rnd() * 0.2); s += `<rect x="${x}" y="${(y - hh).toFixed(1)}" width="7.600" height="${hh.toFixed(1)}" fill="url(#${grad})" opacity="${Math.max(0.05, a).toFixed(2)}"/>`; } return `<g>${s}</g>`; };
    return svg(vert("auSky", [0, "#050912"], [0.7, "#0c1626"], [1, "#14263a"]) + vert("auA", [0, "var(--acc)", 0], [0.7, "var(--acc)", 0.55], [0.95, "color-mix(in srgb, var(--acc) 55%, #fff)", 0.95], [1, "var(--acc)", 0]) + vert("auB", [0, "#a06bff", 0], [0.75, "color-mix(in srgb, var(--acc) 45%, #a06bff)", 0.5], [1, "var(--acc)", 0]),
      `<rect width="${W}" height="${H}" fill="url(#auSky)"/>${sky(110, 240)}${curtain(176, 26, 150, 0.6, 170, "auB", 0.8)}${curtain(214, 30, 190, 2.1, 150, "auA", 0.9)}${curtain(240, 18, 120, 4.2, 90, "auA", 0.5)}${hill(268, 10, 120, 1, "#0a1320")}${wood(284, 8, 26, 52, 17, "#060b13")}<rect y="282" width="${W}" height="80" fill="#060b13"/>`);
  }

  /* ---------- Waves: soft layers of the accent colour ---------- */
  function waves() {
    const l = [...Array(7)].map((_, i) => hill(104 + i * 31, 25 - i * 1.5, 140 - i * 7, i * 1.25 + 0.4, `color-mix(in srgb, var(--acc) ${64 - i * 8}%, #0b1020)`, `class="wv__l" data-i="${i}"`)).join("");
    return svg(vert("wvSky", [0, "color-mix(in srgb, var(--acc) 85%, #fff)"], [1, "color-mix(in srgb, var(--acc) 60%, #0b1020)"]) + glow("wvSun", "#fff", 0.8),
      `<rect width="${W}" height="${H}" fill="url(#wvSky)"/><circle cx="770" cy="112" r="120" fill="url(#wvSun)"/><circle cx="770" cy="112" r="24" fill="#fff" opacity=".9"/>${l}`);
  }

  /* ---------- Stars: the Milky Way ---------- */
  function stars() {
    seed = 77; const g = () => (rnd() + rnd() + rnd() - 1.5) / 1.5, band = [];
    for (let i = 0; i < 420; i++) { const x = rnd() * W, y = 250 - x * 0.16 + g() * 72; band.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.3 + rnd() * rnd() * 1.5).toFixed(1)}" opacity="${(0.3 + rnd() * 0.7).toFixed(2)}"/>`); }
    const big = [[180, 128], [420, 250], [610, 108], [735, 205], [905, 122]].map(([x, y], i) => `<path d="M${x} ${y - 9}Q${x} ${y} ${x + 9} ${y}Q${x} ${y} ${x} ${y + 9}Q${x} ${y} ${x - 9} ${y}Q${x} ${y} ${x} ${y - 9}Z" style="--d:${i * 0.7}s"/>`).join("");
    return svg(vert("stSky", [0, "#04060e"], [1, "color-mix(in srgb, var(--acc) 16%, #070a16)"]) + glow("stHaze", "var(--acc)", 0.42) + glow("stCore", "color-mix(in srgb, var(--acc) 40%, #fff)", 0.3),
      `<rect width="${W}" height="${H}" fill="url(#stSky)"/><g transform="rotate(-9 500 170)"><ellipse cx="520" cy="175" rx="640" ry="95" fill="url(#stHaze)"/><ellipse cx="640" cy="172" rx="330" ry="44" fill="url(#stCore)"/><ellipse cx="560" cy="186" rx="380" ry="13" fill="#04060e" opacity=".32"/></g>${sky(120, H)}<g fill="#fff">${band.join("")}</g><g class="nt__stars" fill="#fff">${big}</g><path class="st__fall" d="M300 96l-96 34" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".7"/>`);
  }

  /* ---------- Grid: a field of dots with a wave running through ---------- */
  function grid() {
    const d = [];
    for (let y = 9; y < H; y += 18) for (let x = 9; x < W; x += 18) { const r = 1.1 + 5.6 * Math.pow(0.5 + 0.5 * Math.sin(x / 95 + Math.sin(y / 62) * 1.5 - y / 120), 2.2) * (0.35 + 0.65 * x / W); d.push(`<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" opacity="${(0.3 + r / 9).toFixed(2)}"/>`); }
    return svg(`<linearGradient id="gdBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b0f18"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--acc) 26%, #0b0f18)"/></linearGradient>`, `<rect width="${W}" height="${H}" fill="url(#gdBg)"/><g style="fill:var(--acc)">${d.join("")}</g>`);
  }

  /* ---------- Forest in the mist ---------- */
  function forest() {
    seed = 19;
    const mist = (y, o) => `<rect y="${y}" width="${W}" height="90" fill="url(#frMist)" opacity="${o}"/>`;
    const fly = [...Array(26)].map(() => { const x = rnd() * W, y = 170 + rnd() * 120; return `<g style="--d:${(rnd() * 5).toFixed(1)}s"><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="8" fill="url(#frFly)"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="1.700" fill="#fff6c0"/></g>`; }).join("");
    return svg(vert("frSky", [0, "#0d2b33"], [0.5, "#2c6a66"], [1, "#8fc4a4"]) + vert("frMist", [0, "#bfe3cc", 0], [0.6, "#bfe3cc", 0.6], [1, "#bfe3cc", 0]) + glow("frMoon", "#f4ffe8", 0.75) + glow("frFly", "#ffe98a", 0.8),
      `<rect width="${W}" height="${H}" fill="url(#frSky)"/><circle cx="780" cy="128" r="120" fill="url(#frMoon)"/><circle cx="780" cy="128" r="28" fill="#f7ffee"/>${wood(214, 16, 50, 92, 21, "#4f8c80")}${mist(160, 0.75)}${wood(254, 14, 70, 124, 27, "#24605a")}${mist(205, 0.6)}${wood(304, 12, 90, 158, 40, "#123c3d")}${mist(262, 0.28)}${wood(352, 8, 84, 150, 58, "#071f24")}<g class="nt__stars">${fly}</g>`);
  }

  /* ---------- Cherry blossom ---------- */
  function sakura() {
    seed = 61;
    const bloom = (x, y, r, c) => `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${(rnd() * 72).toFixed(0)}) scale(${(r / 10).toFixed(2)})">${[0, 72, 144, 216, 288].map((a) => `<path d="M0 0C-6-4-5-11-1.500-11.500L0-10L1.500-11.500C5-11 6-4 0 0Z" transform="rotate(${a})" fill="${c}"/>`).join("")}<circle r="2" fill="#c93f6d"/></g>`;
    const pts = [[985, 118], [930, 110], [872, 128], [816, 124], [762, 142], [706, 144], [655, 162], [905, 158], [850, 176], [792, 186], [890, 92], [842, 88], [745, 112], [690, 118]], fl = [];
    pts.forEach(([x, y]) => { for (let i = 0; i < 6; i++) fl.push(bloom(x + (rnd() - 0.5) * 52, y + (rnd() - 0.5) * 36, 8 + rnd() * 6, ["#ffd9e5", "#ffb9d0", "#ff9dbd"][Math.floor(rnd() * 3)])); });
    const petals = [...Array(26)].map(() => `<ellipse cx="${(rnd() * W).toFixed(0)}" cy="${(80 + rnd() * 230).toFixed(0)}" rx="5" ry="2.600" transform="rotate(${(rnd() * 180).toFixed(0)} ${0} ${0}) translate(0 0)" fill="#ffc4d6" opacity="${(0.5 + rnd() * 0.5).toFixed(2)}"/>`.replace(/cx="(\d+)" cy="(\d+)"(.*?)rotate\((\d+) 0 0\) translate\(0 0\)/, 'cx="$1" cy="$2"$3rotate($4 $1 $2)')).join("");
    return svg(vert("skSky", [0, "#5a4a8c"], [0.45, "#d987ad"], [0.8, "#ffd0c2"], [1, "#ffe6d2"]) + glow("skSun", "#fff2dc", 0.85) + vert("skMt", [0, "#7d6aa8"], [1, "#c99cc0"]),
      `<rect width="${W}" height="${H}" fill="url(#skSky)"/><circle cx="350" cy="176" r="130" fill="url(#skSun)"/><circle cx="350" cy="176" r="36" fill="#fff4e2"/><path d="M190 286Q330 246 408 172Q428 152 446 152H484Q502 152 522 172Q600 246 740 286V360H190Z" fill="url(#skMt)"/><path d="M408 172Q428 152 446 152H484Q502 152 522 172L540 190L516 183L500 198L482 184L464 202L446 185L428 196L414 182L392 188Z" fill="#fff" opacity=".9"/>${hill(276, 9, 130, 0.5, "#a56f9c")}${hill(304, 9, 90, 2, "#6b4474")}<g fill="none" stroke="#3b2438" stroke-linecap="round" stroke-linejoin="round"><path d="M1010 84Q930 104 880 122T760 142T640 166" stroke-width="9"/><path d="M930 106Q880 92 830 86" stroke-width="5"/><path d="M880 124Q850 168 780 190" stroke-width="5"/><path d="M790 138Q742 112 684 116" stroke-width="4"/></g>${fl.join("")}<g class="sk__petals">${petals}</g>`);
  }

  /* ---------- A cabin in the snow ---------- */
  function winter() {
    seed = 87;
    const snow = [...Array(110)].map(() => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H).toFixed(0)}" r="${(0.8 + rnd() * 2).toFixed(1)}" opacity="${(0.35 + rnd() * 0.6).toFixed(2)}"/>`).join("");
    const cabin = `<g transform="translate(735 178)"><ellipse cx="40" cy="62" rx="130" ry="46" fill="url(#wnWarm)"/><rect x="60" y="-12" width="13" height="26" fill="#3b2a3a"/><rect x="58" y="-15" width="17" height="6" rx="2" fill="#f3f8ff"/><path class="wn__smoke" d="M67-20c-8-9 8-15 0-25s6-14 0-24" fill="none" stroke="#dfe8f5" stroke-width="5" stroke-linecap="round" opacity=".35"/><path d="M6 32H84V74H6Z" fill="#5a3a35"/><path d="M6 42H84M6 52H84M6 62H84" stroke="#452b2a" stroke-width="1.500"/><path d="M-6 36L45 0L96 36L90 42L45 11L0 42Z" fill="#f3f8ff"/><path d="M6 38L45 11L84 38Z" fill="#6d463d"/><rect x="16" y="44" width="19" height="17" fill="#ffd77a"/><path d="M25.500 44V61M16 52.500H35" stroke="#5a3a35" stroke-width="2"/><rect x="55" y="44" width="16" height="30" rx="1" fill="#3f2726"/><circle cx="67" cy="60" r="1.300" fill="#ffd77a"/></g>`;
    return svg(vert("wnSky", [0, "#101a3c"], [0.6, "#35508a"], [1, "#9db6dc"]) + glow("wnWarm", "#ffc866", 0.5) + glow("wnMoon", "#eaf2ff", 0.6),
      `<rect width="${W}" height="${H}" fill="url(#wnSky)"/>${sky(80, 180)}<circle cx="420" cy="122" r="90" fill="url(#wnMoon)"/><circle cx="420" cy="122" r="22" fill="#f5f9ff"/><path d="M-10 262L90 176L150 214L250 146L330 206L420 168L520 226L640 158L740 214L850 150L1010 246V360H-10Z" fill="#6f8bbd"/><path d="M250 146L278 167L262 172L248 164L232 172L224 165ZM640 158L668 175L650 181L636 173L620 180L610 175ZM850 150L882 169L864 175L848 166L832 174L822 168Z" fill="#eef4ff"/>${wood(244, 6, 26, 50, 22, "#3f5c8f")}${hill(246, 8, 170, 2.4, "#c9d8ef")}${cabin}${`<path d="${pine(690, 262, 92)}${pine(862, 262, 104)}${pine(905, 270, 76)}${pine(560, 268, 70)}" fill="#1f3558"/>`}${hill(274, 10, 210, 0.4, "#e6eefa")}${hill(314, 10, 150, 3, "#fbfdff")}<g class="wn__snow" fill="#fff">${snow}</g>`);
  }

  /* ---------- A ringed planet ---------- */
  function space() {
    seed = 53; const px = 760, py = 178, r = 66, ring = (k) => `<path d="M${px - 128} ${py}A128 30 0 0 ${k} ${px + 128} ${py}" fill="none" stroke="url(#spRing)" stroke-width="13"/><path d="M${px - 104} ${py}A104 22 0 0 ${k} ${px + 104} ${py}" fill="none" stroke="#ffe3c0" stroke-width="3" opacity=".55"/>`;
    return svg(`<linearGradient id="spBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a0a1f"/><stop offset=".55" stop-color="#1c1240"/><stop offset="1" stop-color="#3a1748"/></linearGradient><linearGradient id="spBall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".45" stop-color="#f08a5d"/><stop offset="1" stop-color="#7a2f63"/></linearGradient><linearGradient id="spRing" x1="0" x2="1"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".5" stop-color="#e79ac0"/><stop offset="1" stop-color="#9a7be0"/></linearGradient><linearGradient id="spShade" x1=".2" y1=".1" x2=".9" y2=".9"><stop offset=".45" stop-color="#12061f" stop-opacity="0"/><stop offset="1" stop-color="#12061f" stop-opacity=".75"/></linearGradient><clipPath id="spClip"><circle cx="${px}" cy="${py}" r="${r}"/></clipPath>` + glow("spNebA", "#7a4be0", 0.5) + glow("spNebB", "#e0559a", 0.38) + glow("spHalo", "#ffb98a", 0.35),
      `<rect width="${W}" height="${H}" fill="url(#spBg)"/><ellipse cx="300" cy="120" rx="360" ry="130" fill="url(#spNebA)"/><ellipse cx="560" cy="270" rx="380" ry="120" fill="url(#spNebB)"/>${sky(190, H, 1.4)}<circle cx="${px}" cy="${py}" r="150" fill="url(#spHalo)"/><g transform="rotate(-16 ${px} ${py})">${ring(1)}<circle cx="${px}" cy="${py}" r="${r}" fill="url(#spBall)"/><g clip-path="url(#spClip)"><path d="M${px - 80} ${py - 34}q80 18 160 0v12q-80 18-160 0ZM${px - 80} ${py + 4}q80 20 160 0v18q-80 20-160 0ZM${px - 80} ${py + 40}q80 16 160 0v8q-80 16-160 0Z" fill="#fff0d6" opacity=".22"/><rect x="${px - r}" y="${py - r}" width="${2 * r}" height="${2 * r}" fill="url(#spShade)"/></g>${ring(0)}</g><circle cx="560" cy="120" r="13" fill="#d8cdf0"/><path d="M560 107a13 13 0 0 1 0 26a17 17 0 0 0 0-26Z" fill="#3a2a5c" opacity=".6"/><g fill="#b9add6" opacity=".7"><circle cx="555" cy="116" r="2.500"/><circle cx="559" cy="126" r="1.800"/></g>`);
  }

  const make = { aurora, flow, synth, ocean, night, peaks, forest, sakura, winter, space, waves, stars, grid };
  // every copy gets its own ids, so two scenes on a page never share a gradient
  let copy = 0;
  const own = (s) => { const n = ++copy; return s.replace(/id="([a-zA-Z]+)"/g, `id="$1-${n}"`).replace(/url\(#([a-zA-Z]+)\)/g, `url(#$1-${n})`); };
  window.rcScenes = Object.fromEntries(Object.entries(make).map(([k, f]) => [k, () => `<div class="scene scene--${k}" aria-hidden="true">${own(f())}</div>`]));
  // small still pictures for lists: plain images, so a page full of them costs nothing
  const thumbs = new Map();
  window.rcSceneThumb = (k, acc = "#7cb7ff") => {
    if (!make[k]) return "";
    const id = `${k}|${make[k]().includes("var(--acc)") ? acc : ""}`;
    if (!thumbs.has(id)) thumbs.set(id, `data:image/svg+xml,${encodeURIComponent(make[k]().replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="180" ').replace(/<rect[^>]*filter="url[^>]*\/>/g, "").replaceAll("var(--acc)", acc))}`);
    return thumbs.get(id);
  };
})();
