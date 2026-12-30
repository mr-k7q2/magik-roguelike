# Forest normal early-layer balance, 0.36.0
Baseline 83b3f04 / engine 4443aeb: modeled novice 6/10. Same route seeds 1000 through 1333 increment 37: candidate novice 3/10 and expert telegraph-reading controller 10/10. These are deterministic synthetic controller runs, not measured human clear rates.

- Forest normal, layers 1–2 ordinary fights after the first row: match five locked shot directions to their existing .62s warning.
- Early forest ring attacks use unchanged 5.8 speed, 1s lead, .55 collision halfwidth; initial cooldown 2.0/2.4 seconds, repeat 5.2; raw mob damage 15/18, big foe 22.
- Add this same readable ring to ordinary second-layer forest elite/boss; still prevent overlapping rings. No change to wave timing or geometry during preview.
- No change to hard, layer 3, other courses, reward/growth/weapon systems, rare encounters or rifts.

Commands use unchanged matched-route runners in the 4443aeb growth audit directory and BENCH_FIGHT_LIMIT=180. tests/boss_wave_tell.test.js and tests/space_skill.test.js pass; expanded coverage for exact forest and cave shot angles, damage, and actual dodge timing.

## Independent holdout
Ten additional seeds, 1409 through 1742 increment 37. Baseline 4443aeb novice 8/10; candidate novice 4/10, expert 10/10. Combined calibrating and holdout tests: baseline novice 14/20, candidate novice 7/20, expert 20/20. The baseline snapshot predates the sequential contract UI; the runner grants no contracts, so those core changes do not affect the trial. No additional tuning against holdout results, to limit seed overfitting.
