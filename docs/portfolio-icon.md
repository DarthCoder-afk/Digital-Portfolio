# Portfolio icon

The icon represents Sean Michael Borje with the **SM** initials already used by the portfolio navigation. A pixel monogram, stepped dark tile, blueprint corner marks, and one cursor pixel connect it to the site's existing monochrome design and pixel assistant.

The editable source is `public/favicon.svg`. It is a code-native vector, built from filled, grid-aligned shapes rather than a font or a generated bitmap. The 32px drawing uses 2px strokes so the initials remain readable at a 16px tab size. Its baked-in dark background keeps the white mark visible in both light and dark browser chrome.

## Exports

| File                            | Use                                                     |
| ------------------------------- | ------------------------------------------------------- |
| `public/favicon.svg`            | Canonical source and scalable browser-tab icon          |
| `public/favicon.ico`            | Browser fallback containing 16px, 32px, and 48px frames |
| `public/favicon-32.png`         | 32px PNG fallback                                       |
| `public/apple-touch-icon.png`   | Opaque 180px Apple home-screen bookmark icon            |
| `public/portfolio-icon-512.png` | Reusable 512px transparent-corner PNG                   |

`NavBar.jsx` displays the same SVG as the portfolio's 32px home-link logo on desktop and mobile, with a larger pointer target and an accessible full-name/Home label. `index.html` declares all tab and Apple variants. Vite copies them to the root of the production build. The original `public/logo.svg` remains available but is no longer used by the navigation or favicon.

To revise the design, edit the SVG first, then render the same source at the export sizes. The checked-in PNGs were rendered with Sharp's SVG renderer; the ICO packages exact-size PNG frames using Pillow. Preserve hard pixel edges and use a solid `#0a0a0a` background for the Apple export. Browser favicons can be cached; reopen the tab or clear the site's cached icon if an existing tab still shows the old mark after deployment.
