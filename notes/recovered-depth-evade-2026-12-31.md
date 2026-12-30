# Recovery: depth HP / evade tutorial (Dec 31)
Rebuilt from the passed-work summary after the cloud checkout disappeared, on
recovered base 9d0d9a9. This does not claim byte identity to lost 5771dca.

Normal combat, layer 2/3 extra HP: Forest/Cave 1.65/2.2; Desert 1.8/2.4;
Glacier 1.5/1.75; Volcano 1.75/2.3; Space 1.3/1.5; Mirror 1.35/1.5;
Overworld 1.35/1.65. Layer 1 and all boss/rare/minion/special utility enemies,
lab, accepted rift/abyss scaling unchanged. Additional uplift role weighted so
fragile swarms and already durable or splitting/shielded enemies do not
receive full bulk. Exact old role coefficients were unavailable in summary;
recovery uses an explicit conservative table (swarm/tank 0.65, shield/split
0.75, bomber 0.70, other normal roles 1.0), applied to only the extra amount.
Regular elites Forest/Cave L1/2/3 ×1.15/1.3/1.4, other courses ×1/1.1/1.2.
Opening cooldown ×0.95 only if extra elite HP applies; no subsequent cooldown,
attack power, warning, movement, count, or other generic rule changed.
Historical setup did not state whether unaffected first-layer elite cooldowns
were adjusted; leave those unchanged for fidelity to protected starts.
Rift/abyss-specific balance belongs to another recovery branch.

Tutorial title '移動・回避': explicit bold double-tap. Moving: second finger
double-tap or right-hand evade button. Invulnerability, last-instant counter,
keyboard Shift/R/double-click. Still six original high-res pages + conditional
challenge pages; no in-battle control or save changes.

Evidence: actual Battle.start/addEnemy deterministic paired comparisons,
and actual title and first-run modal UI entry tests. Prior synthetic win rates
and time-to-kill numbers cannot carry over without rerunning the original
controllers. This recovery is not human telemetry.
