# Desert and Glacier ground mechanics (19c8061)
Stage-only, independent of enemies. No changes to enemy stats, enemy counts, attacks/projectiles, damage, growth, rewards or pathing/collision tiles.
- Desert: **流砂の流路**. One 3×1 narrow marked floor strip, stream direction shown by three arrows; 1.25s fixed tell, then 4s of .52 tiles/s gentle flow (.75 tiles/s for 4.8s on HARD). It moves the player only while on its footprint and not rolling. Normal movement can always oppose or leave sideways.
- Glacier: **薄氷の滑走面**. Same bounded floor geometry with icy streaks and facet detail; 1.25s fixed tell. Movement acceleration/deceleration time constants .12/.21s (HARD .15/.27s), normal input reversal and roll bypass the delay. Distinct from the existing timed damaging ice fissures; no new damage/slow statuses.
- Candidate rectangle and its two lateral exits from every center-line tile are reachable, body-clear and away from existing hazardous floor; if none exists, skip and retry later. Zero RNG changes. Candidate geometry fixed after tell. First opening room excluded, ordinary battles in later rows and normal subsequent layers plus HARD and trial-elite converted regular battles included, ordinary elites, bosses, rare, lab and rift excluded. Floor graphics drawn beneath all combat tells, actors and bullets, no blanketing effects.
Actual tests: dg_ground.battle.test.js, desert_glacier_gate.battle.test.js, boss_wave_tell.test.js (32 fights). Real warning/active clay floor proofs in shared handoff dg-stage-results/proof, native actual draw() with frozen enemies for visibility.
Matched spot check normal seeds 1000,1037,1074, skills novice/mid/expert. Compared with final-scoped-ccb959b5e64a raw baseline using same controller and growth:
- Desert 0/3,1/3,3/3 both before/after; all expert final HP same 131,115,70.
- Glacier 0/3,3/3,3/3 both before/after; all expert final HP same 131,115,95. Intermediate seed1000 HP70→59, other intermediate HP2,70 same.
- Real contacts occurred in both courses; actual active seconds identified in route logs. No timeouts.
This is a small spot test, not a re-estimate of the entire original 10-seed difficulty data. Player movement has a slight local extra consideration; enemies unchanged.

Additional HARD expert seed1000 in each course: both cleared at 111 HP (same baseline), encountered and touched new local ground. All 20 full trials resolved; raw gzip and outcomes in dg-ground-results/.
