# Power Bolt Engineering

**Design P · District** is the selected landing page. Open `previews/P-District.html` for the self-contained version. The build also writes District to `website/index.html`.

[Original design review](https://powerbolt-design-review.yehtetzawr.chatgpt.site) or open `previews/PowerBolt-Compare.html` locally. The individual offline previews run from A (Horizon) to P (District).

## Build and test

Use Node.js 18 or newer. No package installation is needed.

```sh
node build.mjs
node templates/check-palette.mjs
```

Edit the files in `templates/`, `assets/`, `site.css`, and `site.js`. Rebuild before committing the generated `website/`, `previews/`, and `assets-by-page.json`. The light headers use the transparent logo treatment from the December 13 review.

See [PROJECT.md](PROJECT.md) for the brief and [REVIEW.md](REVIEW.md) for checks and deployment instructions. Keep the repository root out of the public web directory.
