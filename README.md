<div align="center">
  <img src="icon-192.png" width="104" height="104" alt="SHASHKI game icon">

  <h1>SHASHKI</h1>

  <p><strong>Overtake. Switch lanes. Keep your combo.</strong></p>

  <p>A mobile-first arcade driving game with dynamic traffic, drifting and a stylized 2.5D road.<br>
  Chase your personal best, customize your car and keep the run alive.</p>

  <p>
    <a href="https://lgg.github.io/shashki-game/"><img src="https://img.shields.io/badge/PLAY%20NOW-C6FA61?style=for-the-badge&logo=googlechrome&logoColor=101510" alt="Play SHASHKI"></a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/version-v0.6.4-555555" alt="Version 0.6.4">
    <img src="https://img.shields.io/badge/status-playable%20preview-orange" alt="Playable preview">
    <img src="https://img.shields.io/badge/platform-browser%20%2F%20PWA-555555" alt="Browser and PWA">
    <img src="https://img.shields.io/badge/runtime%20dependencies-0-43853d" alt="Zero runtime dependencies">
  </p>

  <p>
    <a href="#features">Features</a> ·
    <a href="#how-to-play">How to play</a> ·
    <a href="#install-as-an-app">Install</a> ·
    <a href="#run-locally">Run locally</a> ·
    <a href="#development">Development</a>
  </p>
</div>

---

## Features

| | |
| --- | --- |
| **Two game modes** | Endless driving or a 60-second sprint. |
| **Dynamic traffic** | Cars, trucks, buses and motorcycles with independent positions and speeds, lane preferences, safe distant lane changes and spacing checks. Three difficulty levels and 3–12 lanes available directly in the garage. |
| **Race instruments** | Purpose-built race dashboard, shared control console, live nitro dial, segmented health and coordinated pause/result menus. |
| **Arcade mechanics** | Overtakes, close-call bonuses, counter-steering drift animations, combos, health, nitro and shields. |
| **Garage** | Choose from 11 stylized vehicles and six paint options. Spend earned in-game coins on paint and extra shields. |
| **2.5D visuals** | Detailed procedural vehicle models, responsive perspective camera, lighting, tire trails and adaptive rendering quality. |
| **Four environments** | Night, day, coast and winter, with automatic environment switching available. |
| **Flexible controls** | Swipe or use on-screen buttons on mobile; keyboard controls on desktop. Sound and reduced-effects settings are available. |
| **Languages** | English and Russian, automatic detection and a single alternate-language flag in the settings row. |
| **Local progress** | Personal records, garage selections, coins and preferences are saved in the browser. No account or backend required. |

## How to play

Open the [game](https://lgg.github.io/shashki-game/), choose a car, mode, traffic difficulty and lane count, then start a run. Move between lanes to avoid traffic and build a score through virtual arcade maneuvers. Use nitro and shields strategically, and try to improve your personal record.

| Action | Touch | Keyboard |
| --- | --- | --- |
| Change lanes | Swipe or tap the road in swipe mode; arrows in button mode | ← / → or A / D |
| Drift | Tap **DRIFT**, then change lanes | Shift, then change lanes |
| Nitro | **NITRO** when charged | Space |
| Shield | Shield button | E |
| Pause | Pause button | Esc / P |

Hard difficulty gives every vehicle three health points. Records are tracked separately by game mode, lane count, car and traffic difficulty. Earlier record categories remain in local storage.

> SHASHKI is a playable preview. The game supports English and Russian; it detects the browser language and remembers manual selection. It is an arcade game set in a fictional environment, not a real-world driving simulator.

## Install as an app

SHASHKI is a Progressive Web App (PWA). On a compatible browser, open the hosted game over HTTPS:

- **Android (Chrome):** open the browser menu and select **Install app** or **Add to Home screen**, if available.
- **iOS (Safari):** tap **Share**, then **Add to Home Screen**.
- **Desktop:** use the browser's install option where supported.

Offline play is available after the service worker successfully caches the game on the first online visit. Browser storage can be cleared by the user or browser, so local records are not a cloud backup. The game serializes progress writes between tabs using Web Locks; if another tab changed the save, or the browser cannot provide safe storage and locking, it warns instead of overwriting progress. The game notifies you when an update has downloaded. Close all open game tabs/windows and reopen the game to activate it.

## Run locally

The game uses HTML, CSS and JavaScript with Canvas rendering. The gameplay model, browser adapter and progress storage are separate scripts. The published HTML embeds the runtime modules, so there is no package installation, build step or external runtime dependency for players.

Clone the repository and start a local static server:

```sh
git clone https://github.com/lgg/shashki-game.git
cd shashki-game
python -m http.server 4173 --bind 127.0.0.1
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/).

You can also open [index.html](index.html) directly in a modern browser, but service worker caching and PWA installation require a supported secure origin (HTTPS or localhost).

## Development

- [Development guide](docs/development.md) — architecture, local testing and static hosting.
- [Changelog](CHANGELOG.md) — user-facing version history.
- [Credits and references](docs/credits.md) — original artwork and research references.
- [Documentation archive](docs/archive/README.md) — historical design proposals and implementation notes.

For bugs and suggestions, open a [GitHub issue](https://github.com/lgg/shashki-game/issues). Include your browser, device, game mode and steps to reproduce the issue.

## License

No software license has been specified yet. Public visibility does not grant permission to redistribute or reuse the source or artwork. Vehicle references are stylized; no affiliation with automotive manufacturers is implied.
