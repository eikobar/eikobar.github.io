# eikobar-site

Public site for **eikobar** — the Eikobar Bar Symbol Model, the format-free
linear (1-D) bar-code super-model: the `Bars` symbol (symbology, data, module
and element structure, quiet zones, checksum), the `ToBars` and `FromBars`
projection traits, the shared `LossReport`, and the Code 128, EAN-13, UPC-A
and Code 39 symbologies.

Served from [www.eikobar.org](https://www.eikobar.org) via GitHub Pages (the
custom domain is set in `public/CNAME`).

Sibling sites: [eikogram](https://www.eikogram.org) (the vector drawing
super-model), [eikopixel](https://www.eikopixel.org) (the raster super-model)
and [eikomatrix](https://www.eikomatrix.org) (the 2-D matrix-symbol
super-model). The [claricle](https://github.com/claricle) organization is the
suite and hub.

## Develop

The site is dependency-free: plain HTML, CSS and one small script, built by a
Node script. Node 22.12 or newer is required; there is nothing to install.

```sh
npm run dev      # build into dist/ and serve on http://localhost:4321
npm run build    # build into dist/
npm run check    # internal links, anchors, ids and page structure
npm test         # node:test suite (builds first)
```

## Structure

- `src/layout.html` — the shared HTML skeleton with `{{placeholders}}` for
  the title, description, canonical link, navigation, footer and content.
- `src/partials/nav.html`, `src/partials/footer.html` — the shared header and
  footer.
- `src/pages/` — one HTML file per page with a leading front-matter comment
  (`title`, `description`, `nav`, optional `canonical: none` / `noindex`);
  `index.html` is home, with `docs/`, `examples/`, `roadmap/` and `404.html`.
- `src/assets/brand.css` — the eikobar palette (bar ink on label stock,
  light and dark) and all component styles; `src/assets/theme.js` — the
  theme toggle.
- `public/` — copied verbatim to `dist/`: `CNAME`, `favicon.svg`,
  `robots.txt`, and `examples/*.svg`, the bar symbols rendered by the
  `eikobar` Rust crate (`to_svg` and `document_to_svg`). The SVGs are real
  crate output for fixed payloads; regenerate them by running the crate's
  `svg` and `label_sheet` examples.
- `scripts/build.mjs` — the zero-dependency build (pages, sitemap, assets,
  public files); `scripts/check.mjs` — the site checker; `scripts/serve.mjs`
  — the local preview server.
- `test/site.test.mjs` — the `node:test` suite: page structure, internal
  links, content coverage (all four symbologies, docs, roadmap), example
  SVGs, hygiene and build determinism.

## License

Code is licensed under BSD-2-Clause (see `LICENSE`); site content is
licensed under CC BY 4.0. An open source project of
[Ribose Inc.](https://www.ribose.com).
