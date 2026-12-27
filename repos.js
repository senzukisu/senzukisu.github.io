/*
 * ============================================================
 *  SITE CONFIG — edit this file to change what the site shows
 * ============================================================
 *
 *  How projects get on the site:
 *
 *  1. autoPublic: true
 *     Every PUBLIC, non-fork repo of `user` is pulled from GitHub
 *     automatically. Make a repo public -> it appears here. Nothing to edit.
 *
 *  2. exclude: [...]
 *     Repo names that should never be shown (e.g. the profile repo).
 *
 *  3. pinned: [...]
 *     Repo names shown first, in this order. The very first one gets a wide card.
 *
 *  4. extra: [...]
 *     Add ANY project by hand (another account, a site, a tool…).
 *     Copy one block below, fill it in, save. Done.
 *
 *  `fallback` is only used when the GitHub API can't be reached
 *  (rate limit / offline). Keep it roughly up to date or leave it.
 */
window.SITE_CONFIG = {
  user: "senzukisu",
  displayName: "Senzuki",
  languages: ["Rust", "JavaScript", "Python", "HTML"],

  autoPublic: true,
  exclude: ["senzukisu", "senzukisu.github.io", "mizu-site", "reicod-site", "kagero-site"],
  pinned: ["reicod", "mizu", "kagero", "kiseki"],
  // these get a small "✎ ReiCod" mark: written in ReiCod
  madeWithReiCod: ["reicod", "mizu", "kagero", "kiseki"],

  // Now playing on Spotify, live. Works through Lanyard (Discord presence):
  //   1. join https://discord.gg/lanyard with your Discord account
  //   2. connect Spotify in Discord (Settings → Connections) and keep
  //      "Display Spotify as your status" on
  //   3. put your Discord user ID here (Discord → Settings → Advanced →
  //      Developer Mode, then right-click yourself → Copy User ID)
  // Empty = not used.
  discordId: "509712218879819776",

  // Now playing straight from the Spotify API, through the spotify-now worker
  // (see the spotify-now folder). Paste the worker's address here.
  spotifyApi: "https://spotify-now.takamaryyui.workers.dev",

  // Project websites: adds a "Website" button to that repo's card
  websites: {
    mizu: "mizu/",
    reicod: "reicod/",
    kagero: "kagero/",
  },

  // Screenshot at the top of a repo's card (960x480). No entry = no picture.
  shots: {
    reicod: "assets/shots/reicod.webp",
    mizu: "assets/shots/mizu.webp?v=3",
    kagero: "assets/shots/kagero.webp?v=2",
    kiseki: "assets/shots/kiseki.webp",
  },

  // The emblem and the colour of a card. No entry = the first letter and brass.
  looks: {
    reicod: { logo: "assets/logos/reicod.webp", color: "#c3c8d0" },
    mizu: { logo: "assets/logos/mizu.webp", color: "#4fa8ff" },
    kagero: { logo: "assets/logos/kagero.webp", color: "#ff9d42" },
    kiseki: { logo: "assets/logos/kiseki.webp", color: "#ff5c6c" },
  },

  // Code size by language over the public projects (not this site), shown under Stack. Refreshed from
  // GitHub once a week in the browser; these numbers are used until then.
  code: { Rust: 3406971, JavaScript: 496029, "HTML & CSS": 178031 },

  // One line about the latest version. Nothing to do here for a new release: the server writes the
  // line from the release notes. To write it yourself, put a hidden line into the release on GitHub:
  //   <!-- short: Type / to run commands, darken any site. -->
  // or add it below; it shows only while that version is the latest one.
  latestApi: "https://reicod-auth.takamaryyui.workers.dev/latest",

  // The project list with stars and versions. GitHub answers a visitor only 60 times an hour,
  // so our server asks for everyone (at most every 10 minutes). Without it the page asks GitHub itself.
  reposApi: "https://reicod-auth.takamaryyui.workers.dev/repos",
  news: {
    reicod: {
      version: "v0.4.3",
      text: "Search in settings and fonts, one page with everything you changed, a clearer git panel, a smaller installer.",
      url: "reicod/download.html",
    },
    kagero: {
      version: "v0.4.5",
      text: "Live thumbnails for every layer, a new look, animated GIF export about 1.5 times as fast.",
      url: "kagero/download.html",
    },
    kiseki: {
      version: "v0.1.0",
      title: "First release, 0.1.0",
      text: "Snap tap for any pair of keys, a profile for each game, a live view of what the game receives.",
      url: "https://github.com/senzukisu/Kiseki/releases/latest",
    },
    mizu: {
      version: "v0.4.4",
      text: "Type / to run commands, darken sites that have no dark theme, hide anything on a page with a click.",
      url: "mizu/#commands",
    },
  },

  // Archive a repo on GitHub and its card gets an "archived" mark by itself, after the active projects.
  // A click on the mark shows why. The text is taken from the first place that has one:
  //   1. the list below
  //   2. a hidden line in the repo's README (add it before archiving, later the repo is read-only):
  //        <!-- archived: Replaced by a newer project. -->
  //   3. archivedText, the same for every project
  // To hide an archived repo, put its name into `exclude`.
  archivedText: "I'm not actively working on this project anymore. There may still be an update now and then, but very rarely. The code stays on GitHub.",
  archived: {
    kiseki: "Kiseki already does what I made it for, so there's no point in updating it regularly. There may still be an update now and then, but very rarely. You can download 0.1.0 and read the code as before.",
  },

  // The card's text, when it should differ from the repo's description on GitHub
  // (an archived repo is read-only, its description can't be edited there)
  descriptions: {
    kiseki: "Snap Tap (SOCD) for any keyboard, made for VALORANT. Rust, auto-updates.",
  },

  // How a repo's name is written on its card (otherwise the repo name, capitalized)
  names: {
    reicod: "ReiCod",
  },

  extra: [
    // {
    //   name: "my-project",
    //   url: "https://github.com/someone/my-project",
    //   description: "What it does, in one line.",
    //   language: "JavaScript",
    //   topics: ["web", "tool"],
    //   homepage: "https://example.com"   // optional
    // },
  ],

  fallback: [
    {
      name: "reicod",
      description:
        "Fast native code editor in Rust + GPUI, growing into notes that understand your code. Terminal, git, 29 languages.",
      language: "Rust",
      stars: 1,
      forks: 0,
      release: "v0.4.3",
      updated: "2026-12-21T12:00:00Z",
      topics: ["code-editor", "gpui", "markdown", "notes"],
      homepage: "",
    },
    {
      name: "mizu",
      description:
        "Mizu — a fast, privacy-focused Windows browser written in Rust. Built-in ad blocking (uBlock-compatible), password manager, userscripts, Chrome extensions, vertical tabs and signed auto-updates.",
      language: "Rust",
      stars: 4,
      forks: 1,
      release: "v0.4.4",
      updated: "2026-12-25T00:45:13Z",
      topics: ["browser", "privacy", "adblock", "rust", "windows", "vertical-tabs"],
      homepage: "https://github.com/senzukisu/mizu/releases/latest",
    },
    {
      name: "kagero",
      description:
        "Kagero 陽炎 — an independent pixel-art and sprite-animation editor by Kagi Studio (Rust, Windows)",
      language: "Rust",
      stars: 6,
      forks: 0,
      release: "v0.5.0",
      updated: "2026-12-26T02:18:23Z",
      topics: ["pixel-art", "sprite-animation", "egui", "gamedev", "rust", "lua"],
      homepage: "",
    },
    {
      name: "kiseki",
      description: "Snap Tap (SOCD) for any keyboard, made for VALORANT. Rust, auto-updates.",
      language: "Rust",
      stars: 0,
      forks: 0,
      release: "v0.1.0",
      updated: "2026-12-11T12:00:00Z",
      topics: ["counter-strafe", "egui", "keyboard", "rust"],
      homepage: "",
    },
  ],
};
