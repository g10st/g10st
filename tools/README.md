# Profile assets

Everything in [`../assets`](../assets) is generated from this folder. The README loads no third-party widgets or remote fonts.

| File | What it builds |
| --- | --- |
| `build-svg.mjs` | Hero, section headers, learning log, toolkit and footer, in light and dark versions where the image sits directly on the page |
| `capture.mjs` | Desktop (1440×900 @2x) and mobile (390×844 @3x) screenshots of each live site, saved to `captures/` |
| `compose-previews.mjs` | The project boards (`project-*.webp`) from those screenshots |

```sh
cd tools
npm install
npm run build        # or: npm run svg / npm run capture / npm run previews
```

`capture.mjs` and `compose-previews.mjs` drive a local Chrome. Set `CHROME_PATH` if it isn't at `/usr/bin/google-chrome`.

## Design notes

- **Type:** Instrument Serif for the name and section titles, IBM Plex Sans for text, IBM Plex Mono for terminal lines and status tags. GitHub shows README images without web fonts, so `build-svg.mjs` converts every letter to vector outlines with opentype.js.
- **Colour:** graphite `#15181B` plates, ink `#E9ECEA` / `#16191C`, muted `#8D949C` / `#59616A`, emerald `#3CC48D` on dark and `#0B7A55` on light. Emerald only marks things that are live or in progress: the cursor, section numbers, status squares.
- **Structure:** the hero borrows a man page's running header (`G10ST(1)`), and the footer closes the page with its last line.
- **Editing text:** change the content arrays at the top of each function in `build-svg.mjs` (`SECTIONS`, `LOG`, `TOOLS`) and run `npm run svg`. Keep the alt text in `../README.md` in step with the log and toolkit.
