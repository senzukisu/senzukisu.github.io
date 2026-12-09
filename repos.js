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
 *     Repo names shown first, in this order, with a "featured" badge.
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
  languages: ["Rust", "JavaScript"],

  autoPublic: true,
  exclude: ["senzukisu", "senzukisu.github.io", "mizu-site"],
  pinned: ["mizu", "kagero"],

  // Now playing on Spotify, live. Works through Lanyard (Discord presence):
  //   1. join https://discord.gg/lanyard with your Discord account
  //   2. connect Spotify in Discord (Settings → Connections) and keep
  //      "Display Spotify as your status" on
  //   3. put your Discord user ID here (Discord → Settings → Advanced →
  //      Developer Mode, then right-click yourself → Copy User ID)
  // Empty = not used.
  discordId: "509712218879819776",

  // Fallback (and "last played" when nothing is on): ListenBrainz. Free, no keys.
  //   1. sign up at https://listenbrainz.org
  //   2. install the Web Scrobbler browser extension and connect ListenBrainz
  //      in its settings (paste your token from listenbrainz.org/settings)
  //   3. put your ListenBrainz username here
  listenbrainz: {
    user: "Takamary",
  },

  // Project websites: adds a "Website" button to that repo's card
  websites: {
    mizu: "mizu/",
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
      name: "mizu",
      description:
        "Mizu — a fast, privacy-focused Windows browser written in Rust. Built-in ad blocking (uBlock-compatible), password manager, userscripts, Chrome extensions, vertical tabs and signed auto-updates.",
      language: "Rust",
      stars: 4,
      forks: 1,
      release: "v0.4.2",
      updated: "2026-12-07T08:14:18Z",
      topics: ["browser", "privacy", "adblock", "rust", "windows", "vertical-tabs"],
      homepage: "https://github.com/senzukisu/mizu/releases/latest",
    },
    {
      name: "kagero",
      description:
        "Kagero 陽炎 — an independent pixel-art and sprite-animation editor by Kagi Studio (Rust, Windows)",
      language: "Rust",
      stars: 4,
      forks: 0,
      release: "v0.4.3",
      updated: "2026-12-08T00:31:36Z",
      topics: ["pixel-art", "sprite-animation", "egui", "gamedev", "rust", "lua"],
      homepage: "",
    },
  ],
};
