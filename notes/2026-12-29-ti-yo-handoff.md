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
