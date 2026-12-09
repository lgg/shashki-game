# SHASHKI race UI

The visual source is the asphalt, lane markings and compact motorsport dashboard already present in the game. The race interface is a single instrument deck above and a shared control console below, not a row of floating cards. The lime nitro dial is the visual signature; no decorative borders or glows are added to compete with it.

## Tokens and roles

- Asphalt #142027 / deep #0c151c; warm white #f0f4e9; muted #a7b6b5; divider #627477.
- Lime #c6fa61 = boost/primary; blue #8cceff = shield; red #ff8290 = critical health; amber #ffd08b = drift armed.
- Self-hosted Oswald 200–700 for race numerals and menus (Latin and Cyrillic); original garage typography remains. Labels 11–13px, values 13–25px, score 32–46px, menu title 35–48px.
- 8–12px edge insets plus safe-area constraints. Score and HP first; location/difficulty and aligned time/distance in second row. Pause is a separate tactile round control. Steering paddles flank a connected three-action dock; swipe mode hides paddles.
- Actual state drives health pips, numeric HP, drift/boost/shield indicators. Disabled, active, armed, pressed and focus-visible are distinct; color is never the only status cue.
- Pause uses a centered heading and two large centered metrics with pictograms, one bright resume action, and straight rectangular secondary actions with the same upright Oswald typography as the garage action and centered labels. Results use a single six-row timing sheet rather than disconnected cards, with a matching set of vector pictograms and readable Oswald labels on the left; primary and garage actions share centered typography. Auto input mode resolves to keyboard on desktop and swipes on mobile; explicit Keys, Swipes or Buttons are selectable in both garage and pause. The pause input selector uses a single centered heading, four icon-led choices and one highlighted selection without duplicate status text. Keyboard hints follow the resolved mode, not viewport width or mouse hover. Existing keyboard shortcuts still work in touch modes. Keyboard Tab stays inside modal; Escape resumes play.

## Implementation and verification

`src/index.template.html` owns semantic markup and original inline SVG pictograms; `app.js` owns browser state, localization, input and rendering; `engine.js` owns the deterministic gameplay model; `progress.js` owns progress validation and persistence. The shared, race and garage presentation lives in `base.css`, `race-ui.css` and `garage-ui.css`. The published `index.html` is generated from these sources and embeds all runtime scripts and styles; the Oswald font is self-hosted. Progress writes use an exclusive Web Lock to prevent stale saves from participating tabs overwriting newer progress. If safe saving is unavailable, the game warns and retains changes for the current session. HUD text/attributes are written only when their values change; updates retain the existing throttled presentation cadence. See [Development](development.md) for the build and verification procedure.

Check mobile 320/390px and desktop, both locales, swipe/buttons, safe-area placement, damage, charge depletion, pause focus order and resume, results, offline font loading, and long score strings.

References consulted: [frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design), [game-ui-design](https://github.com/jeremylongworth-source/AgentSkills/tree/main/skills/game-ui-design), [game-ui-ux](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/disciplines/game-ui-ux). Font: [Oswald](https://github.com/google/fonts/tree/main/ofl/oswald), SIL OFL 1.1, see assets/OFL-Oswald.txt.

### Results composition (0.5.3)

Treat the results as a race timing sheet: title, clearly labeled score, secondary coin reward, six aligned metric rows, then actions. Use the existing asphalt/white/lime/gold palette without adding cards or glow. Keep the score caption larger than the payout text (23/17 px, compact 20/17), labels at 18 px and values at 23 px, with equal-sized vector icons and 26–36 px section spacing on taller screens; compact screens retain separation and allow vertical scroll. Check both locales and the 320 px viewport.

### Pit-lane garage (0.6.0)

The main screen follows the race interface rather than a web form: logo, centered wallet/record strip, vehicle bay with integrated previous/model-list/next rail, a two-by-two setup console, traffic and input selectors, shield/utility controls, and a single lime launch action. The car is the primary visual. Use the existing asphalt, metal, white, lime, blue and gold tokens; Oswald for instrument labels and values, the original SHASHKI wordmark, and the same vector icon family as the race. Selected controls use a shared lime underline, not separate rounded tiles. Native selects remain as a fallback; enhanced lists retain keyboard navigation and use the actual scroll viewport to choose their opening direction. Compact layouts scroll naturally, keep touch targets at least 44 px, and keep all options accessible. Styles live in `garage-ui.css` and are embedded in the generated offline shell.

Visual review: preserve a prominent car bay while shortening non-interactive spacing, removing decorative transforms that can overflow on narrow screens, and constraining every grid track. Keep the primary action close to the setup; on short viewports the remaining content scrolls without horizontal overflow.

### Garage refinement (0.6.1)

The settings region and launch dock are separate layout tracks, not an absolute overlay. The scroll region has its own safe-area insets and all content can reach its bottom edge. The dock retains Play and the install action only when supported by the browser. Center option names and field labels with balanced chevron columns. Traffic selection uses cool blue / amber / lime plus an underline and semantic pressed state. Use Oswald for display/values and system sans for explanatory text, rather than compressing every label into the same narrow face. Keep shield inventory, use toggle and purchase price together; put the current control hints immediately beneath the mode selector. Verify both locales, 320px width and short screens, both dock states and dropdown access above the dock.

### Notifications and shield inventory (0.6.2)

Feedback uses a single transient app-style notification at the top safe area, with the SHASHKI wordmark, semantic icon and message. Ordinary success, warning and error messages use a 3.8-second lifetime; informational messages and persistence warnings use 6.5 seconds. New messages replace the old one and restart the timer; language changes update the current text without extending its lifetime. The notification is nonblocking, does not reflow the scroll region and clears on screen transitions. Persistence failures are also surfaced in pause and results; each screen has a polite live region for assistive technology. Reduced motion suppresses transitions. In-race event feedback remains attached to the game world. Shield inventory, equip toggle and purchase are distinct, with readable unavailable pricing and no changes to costs or gameplay. The motto uses the full available width and adaptive sizing rather than a fixed character limit.
