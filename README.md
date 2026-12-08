# senzukisu.github.io

My little corner of the internet: https://senzukisu.github.io

Plain HTML, CSS and JS, no build step. Just push and GitHub Pages does the rest.

## Adding projects

Everything lives in [`repos.js`](repos.js).

- Public repos show up on their own. Make a repo public and it's on the site.
- Don't want one shown? Add its name to `exclude`.
- Want one at the top? Add it to `pinned`.
- Something that isn't a public repo of mine? Drop it into `extra`, there's a template right there.

## Running locally

```
python -m http.server
```

then open http://localhost:8000
