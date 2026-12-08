# Development

SHASHKI is a static, mobile-first browser game. No package manager, bundler, external game engine, CDN or backend is needed at runtime.

## Project structure

| Path | Purpose |
| --- | --- |
| [index.html](../index.html) | Game UI, styles, rendering, input and gameplay engine. |
| [manifest.webmanifest](../manifest.webmanifest) | PWA metadata, display mode and icons. |
| [sw.js](../sw.js) | Offline caching for the game shell. |
| `icon-*.png` | Game and installation icons. |
| [CHANGELOG.md](../CHANGELOG.md) | Player-facing version history. |
| [credits.md](credits.md) | Artwork and research references. |
| [archive/](archive/README.md) | Historical design and implementation notes. |

The HTML contains a deterministic gameplay model (`createEngine`) and a browser adapter (`browserApp`) for rendering, input and persistence. The game uses local browser storage; records are not intended as trusted competitive scores.

## Run locally

From the repository root:

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open [the game](http://127.0.0.1:4173/) in a modern browser. No build is required.

## Verification

Open [the built-in model self-test](http://127.0.0.1:4173/?test=1). The game displays a self-test result in the menu. A failure is reported there as well.

For gameplay changes, also manually check:

- Endless and sprint modes; each difficulty; normal lane counts and the experimental lane option.
- Touch and keyboard input, both control modes, drift, nitro, shield, pause and results.
- All garage previews, paint selection, local currency and persistence after reload.
- Mobile portrait layout, sound and reduced effects.
- PWA installation and offline launch after successful initial caching.

The embedded self-test verifies the model, not actual device rendering or installation. Real-device acceptance and visual playtesting remain necessary.

## Static hosting

Serve the repository root as static files over HTTPS. For GitHub Pages, the intended configuration is **Deploy from a branch → master → / (root)**. No custom build workflow is required.

When changing cached runtime assets, update the cache identifier in `sw.js` together with the application version as appropriate. Documentation-only edits do not require a game version or cache change.

## Contributing

Use [GitHub Issues](https://github.com/lgg/shashki-game/issues) for bug reports and feature requests. Keep changes focused, document reproducible verification, and distinguish implemented features from proposals. Update the changelog for user-facing changes and keep historical development notes out of the main README.

The project has no declared software license; public access alone does not grant reuse or redistribution rights.
