# Changelog

User-facing changes in SHASHKI. For historical engineering notes, see the [documentation archive](docs/archive/README.md).

## 0.6.4 — Atomic saves and legacy offline recovery

- Serialize progress writes across current game tabs using Web Locks; warn instead of writing without safe locking or overwriting another tab's changes.
- Generate the published HTML from separate source modules and styles so legacy network-first workers can cache a complete playable page even if the new worker installation is interrupted.
- Add concurrency, generated-shell integrity and migration regression checks.

## 0.6.3 — Reliability and regression hardening

- Prevent repeated damage from a single traffic vehicle, including contacts during temporary invulnerability; stop gameplay processing after a fatal collision.
- Keep an installed PWA shell on one cache generation and activate updates after the previous game windows close. Version runtime CSS and scripts together, verify asset integrity and announce downloaded updates.
- Report storage access, corruption and concurrent-tab conflicts without falsely reporting successful persistence; preserve existing saves when their contents cannot be read.
- Separate gameplay, browser logic, progress storage and base styling; remove unreachable renderer code, improve focus handling and expand regression coverage.

## 0.6.2 — Garage notifications and shield polish

- Replaced inline garage messages with top-positioned, localized, self-dismissing in-game notifications; added semantic icons, screen-reader announcements and reduced-motion handling.
- Refined shield inventory, equip state and purchase controls, including readable unavailable purchase styling.
- Removed the unnecessary slogan width limit and scaled the type to fit a single line on supported screen widths. Traffic difficulty styling is unchanged.

## 0.6.1 — Garage refinement

- Centered setup captions, selected values and list options; unified section headings, improved garage labels and typography.
- Replaced traffic glyphs with distinct selected color treatments, redesigned shield purchase and utility switches, and moved context-sensitive input hints directly below controls.
- Kept Play and supported installation actions in a dedicated bottom dock; settings scroll independently without overlapping the actions.

## 0.6.0 — Pit-lane garage redesign

- Rebuilt the garage around the vehicle preview, an integrated model picker and a shared wallet/record instrument strip.
- Replaced rounded form chrome with a compact motorsport setup console, icon-led selectors and traffic/input indicators, coherent switches and the shared race-action styling.
- Kept all cars, paint purchases, extra shields, settings, record keys, languages and game mechanics intact; improved dropdown viewport handling and offline caching.

## 0.5.3 — Results screen refinement

- Increased the visual prominence of the score label, quieted the coin reward, and separated the heading, score, statistics and actions with responsive vertical spacing.
- Refined result pictograms, label sizing and alignment while retaining the existing numerical style and game mechanics.

## 0.5.2 — Menu typography and control selector polish

- Replaced ambiguous score pictograms and refined the left column of the results sheet with consistent race iconography and larger Oswald labels.
- Unified pause and result action typography, including the garage-without-reward action.
- Centered the pause controls heading, removed the duplicate mode label, and consolidated the four input options into one icon-led selector.

## 0.5.1 — Race UI refinement

- Centered the pause heading, live score and distance, and action labels; increased telemetry readability.
- Replaced six isolated result tiles with a single race-statistics sheet and unified centered result actions.
- Added automatic device-aware controls and manual Auto, Keys, Swipes, Buttons selection in the garage and pause menu. Touch modes hide keyboard prompts; choices persist without interrupting the current run.
- Kept physics, rendering, scoring and local records unchanged.

## 0.5.0 — Race interface overhaul

- Replaced individually framed HUD controls with a unified dashboard and control console; custom vector icons and a live nitro dial.
- Introduced Oswald (Latin and Cyrillic) as a bundled race typeface, a clear score/health/telemetry hierarchy and dedicated pause control.
- Rebuilt pause and result actions as a consistent motorsport menu, with a run summary and keyboard focus management.
- Preserved game physics, balance, currency, records and existing controls.

## 0.4.2 — Race instruments and settings

- Reworked the in-race HUD and controls with angular motorsport bezels, health segments and live power meters.
- Exposed all 3–12 lane counts in the regular selector; removed the experimental toggle.
- Moved language switching into the settings row as a single alternate-language flag.

## 0.4.1 — Languages and menu polish

- Added complete Russian and English UI localization, browser language detection and a persistent flag switch.
- Centered the coin and best-score cards and refreshed the offline cache without changing record categories.

## 0.4.0 — Gameplay and rendering polish

- Refined model-specific vehicle proportions, body panels, truck cabs, buses and garage framing.
- Added smooth camera follow and nitro zoom; improved steering and counter-steering transitions.
- Improved traffic spacing, heavy-vehicle lane preferences, subtle within-lane movement and reserved distant lane changes that settle before the collision zone.
- Fixed nitro at maximum cruising speed and removed shield-induced instantaneous lateral jumps; protected cars fade when no safe yielding path exists.
- Optimized distant meshes, scenery, lane markings, HUD updates, idle rendering (no continuous animation frames outside gameplay) and traffic reachability calculations. Adaptive quality targets smoother gameplay; actual FPS varies by device.
- Added optional `?perf=1` FPS/render-cost diagnostics and new model/Chromium regression coverage.
- Separated 0.4.0 records from earlier balance categories without deleting local progress.

## 0.3.1 — Garage and controls

- Improved garage previews with an orthographic three-quarter view and adaptive vehicle scaling.
- Refined the Priora and Granta vehicle silhouettes.
- Added a persistent swipe/button control preference; keyboard input remains available.
- Standardized Hard difficulty at three health points per vehicle, with separate records for the new balance.
- Refined Nitro styling and settings layout.

## 0.3.0 — 2.5D road and traffic

- Introduced perspective rendering, procedural vehicle bodies, lighting and tire trails.
- Expanded the garage to 11 vehicles.
- Replaced synchronized traffic rows with independent vehicle positions and approach speeds.
- Added varied traffic types and reachability checks for generated traffic.

## 0.2.1 — Vehicle proportions

- Improved vehicle proportions and aligned collision widths with their silhouettes.
- Adjusted traffic spacing and added iOS installation guidance.

## 0.2.0 — Gameplay and PWA

- Redesigned the garage, HUD, results screen and settings.
- Added traffic difficulty options, close-call scoring and counter-steering drift animation.
- Improved shield effects and added a reduced-effects option.
- Added installable PWA support and offline caching.

## 0.1.0 — Initial playable prototype

- Introduced the arcade driving loop, traffic generation, lane switching, scoring and power-ups.
- Added local progress and the initial model self-test.
