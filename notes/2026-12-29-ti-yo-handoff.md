# Little Hexes v0.23.0 development handoff (2026-12-29)
Based on Claude's published v0.22.7 (b6637a6). Local continuation branch only; the public GitHub Pages build has not been updated.

## Latest user directives (Claude, through 2026-12-29 09:52 JST)
- Integrate the supplied title turn-back, broom-catch and wind-motion frames; preserve the prior entrance flicker correction.
- Integrate the supplied 19 enemy replacements, 16 rare-elite graphics and 14 attack/effect graphics; replace plain combat geometry with context-appropriate artwork. Spawn from a space rift, use attack-appropriate telegraphs, and hide the player's hitbox indicator without changing collision.
- Fix the enemy wall-spawn/landing softlock (including the reported forest boss).
- Final-layer boss always preceded by rest and shop; the map may be one room longer.
- Add barrier as an orb type (blocks one projectile) and legendary meteor (continuous, whole-screen meteors).
- Detailed per-weapon damage statistics in results; use existing character art for the victory ensemble and strengthen the celebration/music.

## Integrated changes
- Final-layer route: rest → shop → boss, 31 total rooms; upgrade existing saves before the final boss without changing already-entered boss state. Existing boss difficulty scaling unchanged.
- Circle-vs-wall spawn/landing validation, safe fallback, reserve spawn/landing sites against wall growth, actual wall-embedded enemy recovery; player collision unchanged.
- Barrier is a normal fusible orb. Launch arms a non-stacking one-projectile barrier; dodge invulnerability does not spend it. Legend-exclusive meteor rains 40 impacts over ~8 seconds across all 15 arena regions; the original starting meteor remains.
- Actual enemy HP loss, capped at remaining HP, attributed to direct hits, descendants, chains, DoT, persistent effects, bombs and items; persisted across runs and displayed with hit, kill and damage share. Old saves mark partial statistics. Victory uses nine existing approved character sprites and an original eight-bar fanfare.
- Supplied 49 combat sprites, 22 title motion files and 6 barrier/meteor graphics integrated. Player laser, aura, warning rings, enemy bullets, rare visuals, wall warning and spawn rift use sprites; aiming dots and atmospheric particles still serve as readability aids. Collision unaffected by artwork.
- Versioned title sprites and decoded frame swapping, staged turn-back and broom, eight-frame wind, original 1.95-second camera sequence / max 2.25x / monotonic flash retained.

## Verification
Unit tests, engine tests under a mocked canvas, asset geometry and deterministic title timeline tests are available in tests/. No real-browser or mobile acoustic/performance verification could run: the local Chromium binary is not available and the cloud browser cannot reach localhost. Do not describe these tests as real-device validation. Difficulty simulations are measured under a mocked-canvas real battle engine and are not player win-rate tests.

## v0.24.0 development continuation
User additionally approved magic workshop, optional dimensional rift and sacrifice altar; all have dedicated map tokens and room backgrounds. The rift offers a unique tiered prism relic. Workshop and altar choices are explicit and persisted.
Existing 8 common elites are now layer-1 only (+10% HP); 8 separate common elites each in layers 2 and 3, all with unique attacks and original clay artwork. Course-specific and rare elite pools remain independent.
Enemy HP layer multipliers 2.4→2.59 and 3.8→4.26; damage multipliers stay 1.38/1.7. Added 100/200/300-HIT awakening, source-aware chain defeats, short low-HP just-dodge limit break, six deterministic fusion jackpots. Eight optional high-only Hex contracts with unique icons and explicit Curse inversion. Shop HP refresh, explicit item controls, safe pre-drinking of identified potions also implemented.
26 JS integration suites passed plus title asset checks (four screen sizes). Actual browser and device verification still pending.
Difficulty smoke comparison at commit 5bb16f6 vs b6637a6: 189+189 fixed-seed real battle engine simulations with mocked canvas, 132→135 clears, 57→54 cap timeouts, 111→110 damage-budget survivals, max single hit 23→23, zero engine errors. This predates the latest new elites/HP/awakening; remeasure after integration.

## v0.25.0 integrated development candidate
- 143 real tracked achievements across exploration, characters, weapons, combat, rooms and challenge; earned perks individually enabled/disabled and frozen at adventure start. Legacy 13 earned perks continue to work. Six independent optional Ascension enemy modifiers.
- Six genuinely new base orbs (34 total; old 28 remain available): echo / clock / deflect / comet / seal / resonance, unlocked from achievement keys combo100, nodmg, rift_win, w_volcano, asc_level_3, jackpot respectively. Unlocks apply in subsequent adventures, locked orbs excluded from ordinary pools. Actual effects and fusion/native/secondary inheritance implemented, original sprite assets included.
- Six initial playable characters. Hoshi unlocks after space clear (mirror world unlocked), with one-time skippable quiet-space apparition → ritual opening Mirror Dimension cinematic; Luna is visibly imprisoned before the mirror layer-one boss, released and unlocked on actual victory; Curse unlocks after final mirror clearance. Old used/unlocked characters and in-progress saves are grandfathered; scene skip/reload and saved rewards verified.
- New elite sprites revised for distinct teal, cobalt, scarlet, green, ivory and gothic palettes while preserving each silhouette.
- Final integrated tests: all 32 Node JS test suites passed, including 504,667 core checks, 143 real achievement artworks, all six ascension factors, new orb pools/effects, story skip/reload/victory hooks, and original title compatibility; four static viewport title geometry tests passed; Python test syntax checked. Real browser/mobile visuals, audio listening, frame-rate and performance remains unverified.
- Difficulty v0.24.0 (585e531) vs previous 5bb16f6: 189 simulated conditions each, clear 135→137, damage-budget survival 110→115, timeout 54→52, median clear time 26.4→29.7s, maximum single hit 23 unchanged, no runtime errors; high builds timed out against two late bosses at the 150-second cap. 42 arenas changed after map additions, fixed seed smoke only, not human win-rate. No hidden automatic difficulty changes following the measurement.
