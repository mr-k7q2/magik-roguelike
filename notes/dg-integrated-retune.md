# Early/mid normal Desert and Glacier retune after integrations

Baseline c74de0c added 12 evolutions and other skill enhancements, altering the route-test build combinations and reward outcomes. Matching the original ten beginner-model seeds now gave 1/10 clears in each course, versus 0/10 in the earlier isolated balance. Do not nerf those weapon synergies, change player strength based on skill classification, or reduce L3.

## Retune
- Desert: in a normal early/mid ordinary battle, one living ranged caster at a time (basic shooter or ranged roles such as mortar, fan, wave, ring, homing, kite) can release a **short** sand wave. One second visible locked warning, speed 5, halfwidth .55, radius 7.8, base damage 17 versus the existing boss/elite wave's 23. Source's other attacks pause during the wave, no overlap of successive waves, defeat during warning cancels it. Roll or move beyond its radius. The existing boss/elite ring remains as before. No hard/L3 changes.
- Glacier: widen existing ice fissures from 1.67/1.72 to 1.87/1.92; increase warning to 1.25/1.30 seconds; reduce idle gaps to 4.25/4.85 seconds. Damage and chill are unchanged. Real walkable safe exit still required; existing slow movement is accounted for. Base snow volley has eight spaced projectiles instead of six, and ranged fan roles have nine instead of seven. No hard/L3 changes.
- No new or changed rewards, evolutions, player HP/damage, global enemy HP/damage, or seed/profile condition.

## Matched benchmark
The shared full game route simulator uses real battle code with the existing beginner controller. Same ten seeds 1000,1037,1074,1111,1148,1185,1222,1259,1296,1333. Additional independent holdout seeds 1901,2137,2519,2789,3301 chosen before seeing their results. The human-response skilled controller is a separate simulated profile (reaction and positioning constraints), not a human play test.

| course | baseline matched beginner | final matched beginner | baseline holdout beginner | final holdout beginner | final human-response skilled sample |
|---|---:|---:|---:|---:|---:|
| Desert normal | 1/10 | 0/10 | 0/5 | 0/5 | 4/4 |
| Glacier normal | 1/10 | 0/10 | 1/5 | 0/5 | 4/4 |

No timeout or runtime error in the 38 final novice and skilled trials. The four skilled sample seeds per course are 1000,1074,1222,1333. Desert final HP: 115,90,131,70; Glacier final HP: 115,89,131,70. On the new holdout novice seed 2519 the earlier Glacier build had cleared at HP109, but the final candidate did not clear. The matched and previously unseen samples therefore both show the desired direction while skilled play maintains successful clears. This is a sample result, not a promise that a real first-time player cannot ever clear.

Raw logs in `notes/dg-integrated-results/`. The benchmark runner copies are under the shared balance audit working directory, `integrated-c74de0c3527a/full-route-runner.js` and `full-route-tell-expert-human.js`.

`node tests/desert_glacier_gate.battle.test.js` checks real battle entry, fixed preview, no warning damage, live roll/walk escape, cramped-floor suppression, short wave cancellation, one caster, shooter and mortar role suppression, altered snow projectile count, and preservation of L3/hard behavior. Existing boss shockwave geometry regression passes 32 live fights, including eight courses in L2/L3 and both difficulties.
