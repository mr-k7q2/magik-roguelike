# Rift swarm recovery
Restored the approved altered ordinary mob artwork by extracting the approved right-side sprites from four Library JPG comparison sheets, using the separately corrected two-eyed slug card for that creature. These are recovered approved pixels with a newly extracted alpha mask, not the lost original transparent files. Source card raster resolution is about 200–330px; no generated substitute or new design.
The restored encounter implementation uses persisted cleared-course origin snapshots. Accepted older snapshots without the field remain unchanged. New runs get fixed 8–16/14–21 rosters, 7/9 concurrent cap, deterministic staggered entry, no extra rewards, and no new arrivals once all altered elites are defeated. Existing arrivals must still be defeated.
Known recovered hard pressure coefficients: abyss layer 2 elite 1.65x, layer 3 1.10x, altered mobs layer2 1.55/1.3x and layer3 1.2/1.1x; hard abyss floor radius 1.52, warning 1.05 seconds. Remaining timing/attack parameters reconstructed, not claimed byte-identical.

## Recalibration after restoration
The recovered hard L2 elite coefficient 1.65x gave 25.4s (upper, 65 HP) and 31.32s (delayed, 45 HP) for the existing challenge probe's built L2 loadout. Swept 2.20, 2.25, 2.30, 2.35, 2.40 and 2.65. Chose 2.25x for **new-swarm hard L2 only**; no global damage, smaller mobs, normal or legacy challenge changes.

Actual no-god engine, synthetic controllers (upper 0.12s, delayed 0.45s), HP70, no permanent upgrades, no healing consumables, existing built L2 loadout:
| map seed | upper clear s | upper HP | upper mob median s | delayed clear s | delayed HP |
|--:|--:|--:|--:|--:|--:|
|1031|36.92|69|3.47|41.10|42|
|2049|48.92|67|2.95|48.65|32|
|3009|45.83|63|3.02|61.28|14|
|4012|43.35|70|3.57|55.05|53|

Upper median 44.59s, median mob approximately 3.24s, delayed mean remaining HP35.25 (half). Unequal maps and controllers produce variation; not empirical human play statistics nor exact prior historical run. Hard tight fissure actual walk escape and damage on reentry is tested separately. 
