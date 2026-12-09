# Development

SHASHKI is a static, mobile-first browser game. No package manager, bundler, external game engine, CDN or backend is needed at runtime.

## Project structure

| Path | Purpose |
| --- | --- |
| [src/index.template.html](../src/index.template.html) | Editable game UI markup. |
| [index.html](../index.html) | Generated standalone runtime shell, committed for static hosting. |
| [engine.js](../engine.js) | Deterministic gameplay model and model checks. |
| [app.js](../app.js) | Browser adapter, input, rendering and localization. |
| [progress.js](../progress.js) | Local progress validation and persistence. |
| `base.css`, `race-ui.css`, `garage-ui.css` | Shared, race and garage presentation. |
| [manifest.webmanifest](../manifest.webmanifest) | PWA metadata, display mode and icons. |
| [sw.js](../sw.js) | Offline caching for the game shell. |
| `icon-*.png` | Game and installation icons. |
| [CHANGELOG.md](../CHANGELOG.md) | Player-facing version history. |
| [credits.md](credits.md) | Artwork and research references. |
| [archive/](archive/README.md) | Historical design and implementation notes. |

Race presentation lives in `race-ui.css` with a self-hosted Oswald font (SIL OFL); see [race UI design](race-ui.md) for visual rules and verification.

The deterministic gameplay model (`createEngine`) is independent of the browser adapter (`browserApp`). Progress persistence is isolated in `progress.js`. Current tabs acquire an exclusive Web Lock before comparing and writing localStorage. Browsers without Web Locks or accessible storage run in session-only mode with a warning; older game versions that do not participate in locking must be closed before using concurrent tabs. The browser adapter owns RU/EN translations and locale detection; manual language choices are stored independently of gameplay record keys. When adding user-visible labels, update the translation dictionary and browser checks. The game uses local browser storage; records are not intended as trusted competitive scores.

## Run locally

From the repository root:

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open [the game](http://127.0.0.1:4173/) in a modern browser. No build is required.

## Verification

Run the dependency-free model, persistence, offline-cache and version checks with Node.js 22:

```sh
node --test tests/*.test.cjs
```

The optional Chromium smoke test uses Playwright as a development-only dependency. Start the static server above, install Playwright separately, then run `node tests/browser.cjs` (set `PLAYWRIGHT_MODULE` to an absolute module path if installed outside the project). The pull-request CI runs both checks and collects browser screenshots; it does not deploy the game.

Add `?perf=1` to show measured animation-frame FPS, JavaScript/Canvas draw time and the current adaptive resolution percentage. This is diagnostic information, not a guarantee of 60 FPS. Record device, browser, lane count, difficulty and theme when reporting performance. The graphics quality adapts only during active runs. The idle garage and paused/result screens render only when invalidated. Traffic may make reserved distant adjacent-lane merges; both lanes are checked for spacing, and merges finish before the encounter region checked by the route solver.

Open [the built-in model self-test](http://127.0.0.1:4173/?test=1). The game displays a self-test notification; detailed diagnostics are logged to the browser console.

For gameplay changes, also manually check:

- Endless and sprint modes; each difficulty; all lane counts from 3 to 12.
- Touch and keyboard input, all control modes, drift, nitro, shield, pause and results.
- All garage previews, paint selection, local currency and persistence after reload.
- Mobile portrait layout, sound and reduced effects.
- PWA installation and offline launch after successful initial caching.

The embedded self-test verifies the model. The Node suite additionally covers slow encounters, fatal collisions, extended routes, failed writes, stale-tab conflicts, corrupted saves, cache integrity and version-isolated recovery. Chromium smoke tests cover garage rendering, input, pause/result transitions, persistence and offline reload in an emulated mobile viewport, concurrent purchases from two actual pages, and interrupted legacy-worker migration with offline gameplay. The legacy worker fixture is the unmodified 0.6.2 worker, with a minimal initial document served by the test. They are not real-device acceptance, a visual quality benchmark or a measured mobile FPS guarantee. Real-device playtesting remains necessary.

## Static hosting

Serve the repository root as static files over HTTPS. For GitHub Pages, the intended configuration is **Deploy from a branch → master → / (root)**. No custom build workflow is required.

When changing runtime code, edit the source modules or `src/index.template.html`, not the generated HTML. Update the version in the template, `sw.js`, README and changelog together. Run `node scripts/build-shell.cjs --write` followed by `node scripts/update-cache-integrity.cjs --write`. CI verifies the generated HTML byte-for-byte against the source files. CI verifies the SHA-256 values against the checked-in assets. The worker validates downloads using those hashes, including recovery of a missing asset, so a partially switched deployment cannot produce a mixed cached shell. The installed worker serves one cached shell; a waiting update activates after all old controlled game tabs/windows close, then claims eligible clients; the first installation also claims the initial online page. Close and reopen the game to use the update. The generated shell embeds all gameplay scripts and styles so a legacy 0.6.2 network-first worker can cache a playable document even if the new worker fails to install. A device already stuck on an incomplete 0.6.3 offline document must reconnect once to recover. Documentation-only edits do not require a game version or cache change.

## Contributing

Use [GitHub Issues](https://github.com/lgg/shashki-game/issues) for bug reports and feature requests. Keep changes focused, document reproducible verification, and distinguish implemented features from proposals. Update the changelog for user-facing changes and keep historical development notes out of the main README.

The project has no declared software license; public access alone does not grant reuse or redistribution rights.
