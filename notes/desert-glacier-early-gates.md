# Desert / Glacier early gates
Base: f526807 (0.33.20 development). Ordinary difficulty, layers 1–2 only; existing third-layer and hard-mode attack statistics unchanged. No rules inspect player skill, run seed, damage rate, or controller identity. No course-wide HP or damage multiplier adjustment.

- Desert: base shot fan expands 3 → 5 bullets with wider angular spacing. Bosses and elites can emit a sand shockwave, after a bright dashed one-second warning from its fixed origin. Existing roll/invulnerability timing counters it. Ring stops at radius 12; cancelled by defeat or break before activation, one ring at a time, no simultaneous boss wind-up. Actual damage uses existing defense/damage formula.
- Glacier: basic slow volleys expand 2 → 6 bullets; role fan attacks expand 5 → 7 and trigger at a wider range. Boss/elite fan3 → 5, fan5 → 7, radial shots 14/11 → 18/14; mortar and rain areas increase with longer anticipation (no instant damage). Frost fissures place up to two fixed ice circles (current position + direction ahead), with 1.2–1.25s warning, and ordinary damage/brief slow only on an actual hit. The second circle requires an open sidestep route; if the player lacks a walkable exit no circle appears. The topmost dashed/solid boundaries match the collision radius; existing clay warning art remains underneath. Cannot stack new frost volleys on existing frost warning/active areas or on a winding-up big enemy. Distinct sand/dodge and ice/spacing checks.

## Matched route tests
Shared established full-route engine runner: `handoff/clear-rate-03320/full-route-runner.js` (original beginner controller) and `full-route-tell-expert.js` (supplemental skilled controller using visible attack tells and wall-aware movement). Same 10 seeds: 1000,1037,1074,1111,1148,1185,1222,1259,1296,1333. Fresh saves, auto-shoot on; real battle engine with mocked DOM/canvas; simulated bot profiles, not human clear-rate estimates or a guarantee that all future novice players fail.

| Course | Baseline beginner | Adjusted beginner | Baseline original skilled | Adjusted tell-aware skilled |
|---|---:|---:|---:|---:|
| Desert | 3/10 | 0/10 | 10/10 | 10/10 |
| Glacier | 1/10 | 0/10 | 9/10 | 10/10 |

Original and newer skilled controller results are **not directly interchangeable**. The original novice controller is unchanged for the matched 0/10 result. See `notes/dg-balance-results/` for raw results. No test failures or timeouts in the completed rows. Desert beginner deaths: layer 1=5, layer 2=4, layer 3=1; Glacier layer 1=8, layer 2=2. Actual canvas screenshots of desert preview/live and glacier preview/active were also rendered and visually inspected.

Run `node tests/desert_glacier_gate.battle.test.js` for deterministic live engine simulation of early warning, warning-fixed positions, 2nd frost marker, cramped area with no exit, no damage during warning, roll/sideways walk counterplay, survivable individual impact, projectile counts, L3/hard isolation, and canvas draw. Existing boss-wave precision regression passes all 32 fights; quake and special-room combat regressions also pass.
