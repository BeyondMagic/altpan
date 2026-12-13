<p align="center">
  <a href="https://github.com/BeyondMagic/altpan">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="icons/icon-open-light-128.png">
      <img alt="AltPan Logo" src="icons/icon-open-dark-128.png" width="96">
    </picture>
  </a>
</p>

<h1 align="center">AltPan</h1>

<p align="center">
  A Firefox extension for middle-click drag panning and cursor-centered pinch-zoom across webpages.
</p>

<p align="center">
  <a href="https://github.com/BeyondMagic/altpan/blob/master/LICENSE"><img
    src="https://img.shields.io/badge/License-LGPLv3-blue.svg"
    alt="License: LGPLv3"
  /></a>
  <img
    src="https://img.shields.io/badge/Firefox-Manifest%20V3-orange.svg"
    alt="Firefox Manifest V3"
  />
  <img
    src="https://img.shields.io/badge/Requires-Firefox%20Nightly%20%2F%20Dev-brightgreen.svg"
    alt="Requires Firefox Nightly or Developer Edition"
  />
</p>

Built-in `window.scrollBy()` and browser autoscroll move only the layout viewport, so horizontal panning stops when a pinch-zoomed page fits the window width. AltPan scrolls inner containers in JavaScript and sends page-level visual panning and zoom to Firefox's compositor through a built-in WebExtension Experiment (`experiment_apis`).

```mermaid
flowchart LR
    Drag["Middle drag"] --> Child{"Scrollable child?"}
    Child -->|Yes| DOM["element.scrollBy()"]
    Child -->|No or zoomed| APZ["Parent APZ pan"]
    Wheel["Zoom wheel"] --> Zoom["APZ / visual zoom"]
```

## Installation

Since AltPan relies on `experiment_apis`, use **Firefox Nightly** or **Firefox Developer Edition** with `extensions.experiments.enabled` set to `true` in `about:config`. Permanent `.xpi` installs also require setting `xpinstall.signatures.required` to `false`.

Install the extension from the repository or a release `.xpi` using one of these methods:

1. Run `make install` from the repository root to package and copy `altpan.xpi` into your a Nightly profile (if it exists).
2. Open `about:addons`, click the gear icon, pick "Install Add-on From File...", and choose `altpan.xpi`.
3. Copy `altpan.xpi` to `~/.config/mozilla/firefox/<profile>/extensions/altpan@terra.local.xpi`.
4. Run `bun run build`, open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on...", and pick `dist/manifest.json` for temporary testing.

## Development

Source modules live under `src/` (`shared`, `background`, `popup`, `content`) and are bundled into `dist/` with Bun:

```sh
bun install       # install dev tools (Biome, TypeScript, happy-dom)
bun run build     # bundle the extension into dist/
bun run dev       # rebuild dist/ automatically on change
bun run check     # lint, format check (Biome), and JSDoc type-check (tsc)
bun test          # run unit, DOM, and build smoke tests
make install      # build, package altpan.xpi, and install to Nightly profile
```

## Configuration

Click the AltPan toolbar icon to open settings or toggle the extension with the top eye button:

| Setting          | Default                                    | Behavior                                                             |
| :--------------- | :----------------------------------------- | :------------------------------------------------------------------- |
| Enable AltPan    | `true`                                     | Turns panning and zoom handling on or off globally.                  |
| Modifier         | `None`                                     | Key that must be held during middle-click drag.                      |
| Sensitivity      | `0.5x`                                     | Drag speed multiplier.                                               |
| Momentum         | `true`                                     | Continues coasting after releasing the middle mouse button.          |
| Coast            | `0.92` (`Normal`)                          | Momentum decay factor.                                               |
| Zoom wheel       | `Off`                                      | Modifier plus mouse wheel for cursor-centered zoom.                  |
| Excluded sites   | `figma.com`, `miro.com`, `maps.google.com` | Hostnames to stay inactive and `+ Site` shortcut for the active tab. |
| Force visual pan | `false`                                    | Skip DOM container detection.                                        |
| Debug log        | `false`                                    | Writes frame, target container, and pan metrics to DevTools console. |
| APZ viewport     | Live status                                | Whether `browser.altpan` is active.                                  |

## License

Licensed under [LGPLv3](./LICENSE).
