/* Drawn avatar frames. Every frame is an SVG around a circle of radius 66 in a
   200x200 box centred on the avatar; some have a part that goes behind the photo.
   rcFrames.html(kind) returns { back, front }. */
(() => {
  "use strict";
  const rad = (a) => (a - 90) * Math.PI / 180;                       // 0 is up, clockwise
  const n1 = (x) => Math.round(x * 10) / 10;
  const at = (a, r) => [n1(Math.cos(rad(a)) * r), n1(Math.sin(rad(a)) * r)];
  const put = (a, r, rot, s, inner) => { const [x, y] = at(a, r); return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${inner}</g>`; };
  const arc = (a1, a2, r) => { const [x1, y1] = at(a1, r), [x2, y2] = at(a2, r); return `M${x1} ${y1}A${r} ${r} 0 ${Math.abs(a2 - a1) > 180 ? 1 : 0} ${a2 > a1 ? 1 : 0} ${x2} ${y2}`; };
  const rim = (c, w = 2.5) => `<circle r="67" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const wait = (s) => `style="animation-delay:-${s}s"`;
  const ACC = "var(--acc, #7cb7ff)";
  const mix = (p, c) => `color-mix(in srgb, ${ACC} ${p}%, ${c})`;
  let seq = 0;

  function gear(r, teeth, depth, hole) {
    let d = "";
    for (let i = 0; i < teeth; i++) {
      const s = 360 / teeth, a = i * s;
      [[a, r], [a + s * .12, r + depth], [a + s * .42, r + depth], [a + s * .54, r]].forEach(([x, y], k) => { const p = at(x, y); d += `${i || k ? "L" : "M"}${p[0]} ${p[1]}`; });
    }
    return `${d}ZM${hole} 0A${hole} ${hole} 0 1 0 ${-hole} 0A${hole} ${hole} 0 1 0 ${hole} 0Z`;
  }
  const star = (r) => `M0 ${-r}Q${r * .12} ${-r * .12} ${r} 0Q${r * .12} ${r * .12} 0 ${r}Q${-r * .12} ${r * .12} ${-r} 0Q${-r * .12} ${-r * .12} 0 ${-r}Z`;

  const F = {
    /* a cherry branch bends around the photo, petals fall */
    sakura(id) {
      const flower = (a, r, s, rot) => put(a, r, rot, s, `${range(5, (i) => `<path transform="rotate(${i * 72})" d="M0 0C-7-4-7.5-11-2.6-14L0-11.4L2.6-14C7.5-11 7-4 0 0Z" fill="url(#${id}p)"/>`)}<circle r="2.4" fill="#d6446f"/>${range(5, (i) => `<path transform="rotate(${i * 72 + 36})" d="M0-2V-6" stroke="#d6446f" stroke-width=".9"/><circle transform="rotate(${i * 72 + 36})" cy="-6.6" r="1" fill="#ffd977"/>`)}`);
      const bud = (a, r, s) => put(a, r, a, s, `<path d="M0 3C-5 0-4-7 0-9C4-7 5 0 0 3Z" fill="#f48fb1"/><path d="M-3 1L0 5L3 1Z" fill="#7b4a3a"/>`);
      const petal = (x, y, d) => `<g transform="translate(${x} ${y})"><path class="fr-fall" ${wait(d)} d="M0 0C-4-2-4-7 0-9C4-7 4-2 0 0Z" fill="#ffc4d8"/></g>`;
      return {
        back: `<path d="${arc(196, 292, 73)}" fill="none" stroke="#5d3a30" stroke-width="7" stroke-linecap="round"/>`,
        front: `<defs><radialGradient id="${id}p" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="14"><stop offset="0" stop-color="#f27aa3"/><stop offset=".55" stop-color="#ffc0d6"/><stop offset="1" stop-color="#fff0f6"/></radialGradient></defs>
          <path d="${arc(288, 392, 71)}" fill="none" stroke="#5d3a30" stroke-width="4" stroke-linecap="round"/><path d="${arc(200, 292, 73)}" fill="none" stroke="#8a5a48" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M${at(236, 73)}L${at(228, 92)}M${at(312, 72)}L${at(318, 92)}M${at(12, 71)}L${at(20, 86)}" stroke="#5d3a30" stroke-width="2.6" stroke-linecap="round"/>
          ${bud(228, 94, .9)}${bud(319, 94, 1)}${bud(21, 88, .9)}${bud(36, 72, .8)}
          ${flower(206, 75, .85, 10)}${flower(222, 73, 1.2, 40)}${flower(246, 78, 1.35, 5)}${flower(262, 67, .85, 60)}${flower(282, 76, 1.1, 22)}${flower(303, 71, 1.4, 50)}${flower(327, 77, 1.15, 0)}${flower(345, 70, .85, 30)}${flower(2, 75, 1, 12)}
          ${petal(58, 8, 0)}${petal(74, -22, 1.8)}${petal(40, 40, 3.1)}${petal(-30, 58, 4.4)}`,
      };
    },
    /* tongues of fire, taller at the top */
    flame(id) {
      const T = "M-10 5C-13-5-5-9-6-21C0-17 3-13 4-9C7-12 7-16 6-20C12-11 13-2 9 5Z";
      const ring = (count, r, k, c, sh) => range(count, (i) => { const a = i * (360 / count) + sh, up = (Math.cos(a * Math.PI / 180) + 1) / 2, s = k * (.62 + up * .75); return put(a, r, a * .82 + (a > 180 ? 64.8 : 0), n1(s * 10) / 10, `<path class="fr-lick" ${wait((i * 7 % 11) / 7)} d="${T}" fill="${c}"/>`); });
      return {
        back: `<defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3d2e"/><stop offset="1" stop-color="#b3132b"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a1f"/><stop offset="1" stop-color="#ffb02e"/></linearGradient><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#fff6c9"/></linearGradient></defs>
          <circle r="70" fill="#ff6a1f" opacity=".5"/>${ring(20, 66, 1.35, `url(#${id}a)`, 0)}${ring(20, 65, 1.05, `url(#${id}b)`, 9)}${ring(22, 64, .68, `url(#${id}c)`, 4)}`,
        front: `${rim("#ffdf7e", 2)}${[[-52, -58, 0], [40, -72, .9], [70, -38, 1.7], [-74, -20, 2.3], [8, -84, 1.3]].map(([x, y, d]) => `<g transform="translate(${x} ${y})"><circle class="fr-spark" ${wait(d)} r="1.8" fill="#ffd23f"/></g>`).join("")}`,
      };
    },
    /* ears behind the head, paws on the rim, a tail that sways */
    neko() {
      const fur = mix(62, "#fff"), dark = mix(70, "#1a1420");
      const ear = (k) => `<g transform="translate(${k * 40} -50) scale(${k} 1) rotate(27)"><g class="fr-ear" ${wait(k > 0 ? 0 : 1.4)}><path d="M-22 14C-20-12-10-36 0-43C10-36 20-12 22 14Z" fill="${fur}"/><path d="M-12 10C-11-8-6-24 0-30C6-24 11-8 12 10Z" fill="#ff9fbd"/><path d="M-12 10C-9 0-5-4-2-12L0-4L4-10C5-2 9 2 12 10Z" fill="${fur}"/></g></g>`;
      const paw = (x) => `<g transform="translate(${x} 63)"><path d="M-14 8C-15-8-9-13 0-13C9-13 15-8 14 8C12 15-12 15-14 8Z" fill="${fur}"/><path d="M-5 12V5M5 12V5" stroke="${dark}" stroke-width="2" stroke-linecap="round"/></g>`;
      return {
        back: `<g transform="translate(46 52)"><g class="fr-tail"><path d="M0 0C30 8 46-8 40-30C37-42 46-50 44-58" fill="none" stroke="${fur}" stroke-width="13" stroke-linecap="round"/><path d="M42-46C44-51 45-54 44-58" fill="none" stroke="${dark}" stroke-width="13" stroke-linecap="round"/></g></g>${ear(-1)}${ear(1)}`,
        front: `${rim(fur, 4)}${paw(-24)}${paw(24)}`,
      };
    },
    /* the photo rests in a crescent, clouds pass in front */
    moon(id) {
      const cloud = (x, y, s, d) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="fr-drift" ${wait(d)} d="M-26 9C-36 9-36-4-26-4C-25-14-11-17-6-9C0-17 14-14 14-4C26-6 30 9 18 9Z" fill="#e9edff" opacity=".94"/></g>`;
      const tw = (x, y, r, d) => `<g transform="translate(${x} ${y})"><path class="fr-twinkle" ${wait(d)} d="${star(r)}" fill="#fff3c4"/></g>`;
      return {
        back: `<defs><linearGradient id="${id}m" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f3c96b"/><stop offset=".5" stop-color="#fff0bd"/><stop offset="1" stop-color="#fffbe8"/></linearGradient></defs>
          <circle cx="-13" cy="11" r="80" fill="#ffe9a8" opacity=".16"/><circle cx="-13" cy="11" r="75" fill="url(#${id}m)"/>
          <g fill="#dcae55" opacity=".55"><circle cx="-79" cy="16" r="4.5"/><circle cx="-71" cy="42" r="6"/><circle cx="-46" cy="68" r="4"/><circle cx="-77" cy="-6" r="2.6"/><circle cx="-60" cy="60" r="2.4"/></g>`,
        front: `<path d="M30-62V-84M52-46V-70" stroke="#fff3c4" stroke-width=".8" opacity="0"/>${tw(56, -62, 11, 0)}${tw(78, -34, 6, 1.1)}${tw(30, -82, 6, 2)}${tw(80, 4, 4, .6)}${cloud(-44, 62, 1, 0)}${cloud(34, 74, .72, 2.5)}`,
      };
    },
    /* crystals grow from behind the photo */
    crystal() {
      const shard = (a, r, h, w) => put(a, r, a, 1, `<path d="M${-w * .7} 0L${-w} ${-h * .74}L${-w * .1} ${-h}L${w} ${-h * .66}L${w * .7} 0Z" fill="${mix(62, "#14122a")}" stroke="${mix(35, "#14122a")}" stroke-width="1" stroke-linejoin="round"/><path d="M${-w * .7} 0L${-w} ${-h * .74}L${-w * .1} ${-h}L${w * .15} ${-h * .62}L${w * .1} 0Z" fill="${mix(80, "#fff")}"/><path d="M${-w * .7} 0L${-w} ${-h * .74}L${-w * .1} ${-h}L${-w * .35} ${-h * .6}L${-w * .3} 0Z" fill="${mix(30, "#fff")}"/>`);
      const cl = (a, k) => [[-34, 24, 5], [32, 26, 5], [-22, 37, 6.5], [20, 40, 7], [-10, 33, 6], [2, 55, 9]].map(([d, h, w]) => shard(a + d * (.55 + k * .45), 54, 8 + h * k * .8, w * (.4 + k * .6))).join("");
      const glint = (a, r, s, d) => { const [x, y] = at(a, r); return `<g transform="translate(${x} ${y})"><path class="fr-twinkle" ${wait(d)} d="${star(s)}" fill="#fff"/></g>`; };
      return { back: `${cl(226, 1.08)}${cl(46, 1)}${cl(134, .5)}${cl(312, .55)}`, front: `${rim(mix(55, "#fff"), 3)}${glint(222, 88, 8, 0)}${glint(52, 90, 7, 1.2)}${glint(140, 78, 5, 2.1)}` };
    },
    /* a brass movement: the big wheel turns, small ones drive it */
    clockwork(id) {
      const small = (x, y, r, t, rev) => `<g transform="translate(${x} ${y})"><g class="fr-spin${rev ? " fr-rev" : ""}" style="animation-duration:${r}s"><path d="${gear(r, t, 4, r * .3)}" fill="url(#${id}g)" fill-rule="evenodd" stroke="#5b3a14" stroke-width=".8"/>${range(5, (i) => `<circle transform="rotate(${i * 72})" cy="${-r * .64}" r="${n1(r * .15)}" fill="#3a2410"/>`)}</g><circle r="${n1(r * .2)}" fill="#f8dc94"/></g>`;
      return {
        back: `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe6a3"/><stop offset=".45" stop-color="#c98f3c"/><stop offset="1" stop-color="#7d4f1c"/></linearGradient></defs>
          <g class="fr-spin" style="animation-duration:60s"><path d="${gear(77, 28, 7, 60)}" fill="url(#${id}g)" fill-rule="evenodd" stroke="#5b3a14"/></g>`,
        front: `<circle r="69" fill="none" stroke="#5b3a14" stroke-width="7"/><circle r="69" fill="none" stroke="url(#${id}g)" stroke-width="5"/>${range(12, (i) => `<circle transform="rotate(${i * 30 + 15})" cy="-69" r="1.7" fill="#4a2d10"/>`)}
          ${small(62, -56, 19, 12, 1)}${small(80, -24, 10, 8)}${small(-64, 54, 21, 13, 1)}${small(-34, 80, 11, 8)}`,
      };
    },
    /* a tilted orbit that passes behind and in front of the photo */
    orbit(id, still) {
      const P = "M-94 0A94 27 0 0 0 94 0A94 27 0 0 0-94 0", tilt = 'transform="rotate(-24)"';
      const planet = (front) => still ? (front ? `<g transform="translate(52 22.5)"><circle r="8" fill="url(#${id}s)"/></g>` : "")
        : `<g><circle r="8" fill="url(#${front ? `${id}s` : `${id}t`})"/><animateMotion dur="9s" repeatCount="indefinite" path="${P}"/><animate attributeName="opacity" dur="9s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;.5" values="${front ? "1;0" : "0;1"}"/></g>`;
      const grad = (k) => `<radialGradient id="${k}" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#ffd08a"/><stop offset="1" stop-color="#c2573f"/></radialGradient>`;
      const dot = (x, y, r, d) => `<circle class="fr-twinkle" ${wait(d)} cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
      return {
        back: `<defs>${grad(`${id}t`)}</defs><circle r="72" fill="${ACC}" opacity=".22"/><g ${tilt} fill="none" stroke="${ACC}"><path d="M-94 0A94 27 0 0 1 94 0" stroke-width="5" opacity=".45"/><path d="M-84 0A84 19 0 0 1 84 0" stroke-width="1.6" opacity=".6"/></g><g ${tilt}>${planet(false)}</g>
          ${dot(-60, -66, 1.6, 0)}${dot(-84, -40, 1, 1)}${dot(66, 62, 1.5, 2)}${dot(88, 34, 1, .5)}${dot(-20, -88, 1.2, 1.5)}`,
        front: `<defs>${grad(`${id}s`)}</defs>${rim(mix(60, "#fff"), 2.5)}<g ${tilt} fill="none"><path d="M-94 0A94 27 0 0 0 94 0" stroke="${mix(80, "#fff")}" stroke-width="5" opacity=".85"/><path d="M-94 0A94 27 0 0 0 94 0" stroke="#fff" stroke-width="1" opacity=".7"/></g><g ${tilt}>${planet(true)}</g>`,
      };
    },
    /* targeting rings */
    hud() {
      return {
        back: `<circle r="76" fill="${ACC}" opacity=".1"/>`,
        front: `<g fill="none" stroke="${ACC}">${`<circle r="68" stroke-width="2"/>`}
          <g class="fr-spin" style="animation-duration:50s">${range(60, (i) => `<path transform="rotate(${i * 6})" d="M0-73V${i % 5 ? -76 : -80}" stroke-width="${i % 5 ? 1 : 2}" opacity="${i % 5 ? .6 : 1}"/>`)}</g>
          <g class="fr-spin fr-rev" style="animation-duration:18s" stroke-width="5"><path d="${arc(10, 82, 86)}"/><path d="${arc(130, 172, 86)}"/><path d="${arc(200, 292, 86)}"/><path d="${arc(302, 312, 86)}"/></g>
          <g class="fr-spin" style="animation-duration:11s"><path d="${arc(30, 110, 93)}" stroke-width="1.5"/><path d="${arc(210, 290, 93)}" stroke-width="1.5"/></g></g>
          <g fill="${mix(50, "#fff")}">${range(4, (i) => `<path class="fr-lock" transform="rotate(${i * 90 + 45})" d="M0-60L-6-71H6Z"/>`)}</g>`,
      };
    },
    /* white wings and a halo */
    wings(id) {
      const feather = (a, L, c, w = 5.4) => `<path transform="rotate(${a})" d="M0 4C${-w} ${-L * .25} ${-w * 1.15} ${-L * .8} 0 ${-L}C${w * 1.15} ${-L * .8} ${w} ${-L * .25} 0 4Z" fill="${c}" stroke="#aebbe0" stroke-width=".7"/>`;
      const wing = `${[[-12, 92], [-23, 86], [-34, 76], [-46, 67], [-59, 58], [-73, 51], [-88, 45], [-104, 38]].map(([a, L]) => feather(a, L, `url(#${id}f)`, 7)).join("")}${[[-16, 62], [-30, 56], [-45, 48], [-62, 42], [-80, 37], [-98, 31]].map(([a, L]) => feather(a, L, "#fff", 7)).join("")}`;
      const side = (k) => `<g transform="translate(${k * 50} 20) scale(${-k} 1)"><g class="fr-flap">${wing}</g></g>`;
      return {
        back: `<defs><linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-90"><stop offset="0" stop-color="#c6d2f5"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>${side(-1)}${side(1)}`,
        front: `${rim("#f3f6ff", 3)}<g class="fr-bob"><ellipse cy="-80" rx="27" ry="7" fill="none" stroke="#ffb938" stroke-width="5" opacity=".45"/><ellipse cy="-80" rx="27" ry="7" fill="none" stroke="#ffe28a" stroke-width="2.6"/></g>`,
      };
    },
    /* golden laurel */
    laurel(id) {
      const leaf = (a, r, rot, s) => put(a, r, rot, s, `<path d="M0 2C-8-4-7-15 0-22C7-15 8-4 0 2Z" fill="url(#${id}l)" stroke="#8a5a12" stroke-width=".7"/><path d="M0 0V-17" stroke="#8a5a12" stroke-width=".7" opacity=".7"/>`);
      const half = range(9, (i) => { const a = 196 + i * 16.5, s = n1((1.12 - i * .045) * 10) / 10; return leaf(a, 74, a + 38, s) + leaf(a + 5, 74, a + 118, s * .86); }) + leaf(344, 73, 60, .75);
      return {
        back: "",
        front: `<defs><linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3bf"/><stop offset=".5" stop-color="#e3b049"/><stop offset="1" stop-color="#a86f1c"/></linearGradient></defs>
          ${rim("#e3b049", 3)}<path d="${arc(186, 342, 74)}M0 0" fill="none" stroke="#a86f1c" stroke-width="2"/><path d="${arc(174, 18, 74)}" fill="none" stroke="#a86f1c" stroke-width="2"/>
          <g>${half}</g><g transform="scale(-1 1)">${half}</g>
          <g transform="translate(0 76)"><path d="M0 0L-15 17L-9 17L-7 22L2 4ZM0 0L15 17L9 17L7 22L-2 4Z" fill="#b3273d"/><circle r="8.5" fill="url(#${id}l)" stroke="#8a5a12"/><path transform="scale(.9)" d="M0-5.5L1.6-1.8L5.5-1.6L2.5 1L3.5 5L0 2.8L-3.5 5L-2.5 1L-5.5-1.6L-1.6-1.8Z" fill="#8a5a12"/></g>
          <g transform="translate(0 -80)"><path class="fr-twinkle" d="${star(9)}" fill="#fff3bf"/></g>`,
      };
    },
  };

  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const svg = (cls, s) => (s ? `<svg class="fr ${cls}" viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">${s}</svg>` : "");
  window.rcFrames = {
    has: (k) => Object.prototype.hasOwnProperty.call(F, k),
    html(k) { const f = F[k](`fr${++seq}`, still()); return { back: svg("fr--back", f.back), front: svg("fr--front", f.front) }; },
  };
})();
