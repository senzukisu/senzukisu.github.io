// 404: says which address failed, like a compiler error, and guesses the page you meant
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const L = window.rcLang || { t: (en) => en };
  const q = new URLSearchParams(location.search).get("p");
  let path = q && q.startsWith("/") ? q : location.pathname;
  if (/\/404(\.html)?$/.test(path) && !q) path = "/reicod/…";
  path = path.slice(0, 80);
  const name = decodeURIComponent(path.replace(/^\/reicod\/?/, "").replace(/\/$/, "")) || "/";
  $("#nfName").textContent = name;
  $("#nfPath").textContent = path;
  $("#nfFull").textContent = path;
  // caret under the part that failed
  const before = "senzukisu.github.io".length + path.length - path.replace(/^\/reicod\/?/, "").length;
  $("#nfPad").textContent = " ".repeat(Math.max(0, before));
  $("#nfCaret").textContent = "^".repeat(Math.max(1, Math.min(30, path.length - (path.length - path.replace(/^\/reicod\/?/, "").length)))) ;

  // closest page by edit distance, so /reicod/dowload sends you to Download
  const PAGES = { "": "index.html", features: "features.html", feature: "features.html", notes: "notes.html", note: "notes.html", tour: "tour.html",
    roadmap: "roadmap.html", road: "roadmap.html", download: "download.html", dl: "download.html", profile: "profile.html", me: "profile.html" };
  const lev = (a, b) => {
    const m = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  };
  const key = name.toLowerCase().replace(/\.html?$/, "").split("/").pop();
  let best = null, bd = 99;
  if (key && key !== "/") for (const k of Object.keys(PAGES)) { if (!k) continue; const d = lev(key, k); if (d < bd) { bd = d; best = k; } }
  const draw = () => {
    const t = L.t.bind(L);
    if (best && bd <= Math.max(2, Math.floor(key.length / 3))) {
      const file = PAGES[best];
      $("#nfHelp").innerHTML = `${t("did you mean", "возможно, вы имели в виду", "можливо, ви мали на увазі")} <a href="${file}">\`${file}\`</a>?`;
      const b = $("#nfBest"); b.href = file;
      b.querySelector("span").textContent = t(`Open ${file}`, `Открыть ${file}`, `Відкрити ${file}`);
    }
  };
  draw();
  document.addEventListener("rc:lang", draw);
  $("#langBtn") && $("#langBtn").addEventListener("click", () => setTimeout(draw, 0));
  $("#nfBack").addEventListener("click", () => (history.length > 1 && document.referrer ? history.back() : (location.href = "./")));
})();
