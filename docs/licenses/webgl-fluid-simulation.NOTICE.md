# WebGL Fluid Simulation — Little Hexes adaptation

Upstream: [PavelDoGreat/WebGL-Fluid-Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation).
Copyright (c) 2017 Pavel Dobryakov. MIT; full notice in `webgl-fluid-simulation.MIT.txt`.

Source verified directly from upstream `master/script.js` and `master/LICENSE`:
- script.js SHA-256 `291d86de38ea23b8fb63d1879afeea77e9a4556900bbd67e13bc1d5ea007ce4e`
- LICENSE SHA-256 `1be448ae1212de2bee77b4cf851ab0acea0a7f7f32d21cd73095dd94dc173f66`

Little Hexes uses a **small CPU Canvas2D port** of the Gaussian splat,
semi-Lagrangian bilinear advection, curl/vorticity, divergence, Jacobi pressure,
and gradient subtraction math. No upstream UI, GPU shader program, bloom,
GUI package, network assets, tracking, installation scripts, or external runtime
is used. The scene-owned 40×≤72 buffer updates at 20 Hz with at most 12 ordinary
emitters, three pressure iterations, and a visual-only black-hole attractor.
It is composited below existing warning art. Battle simulation remains unchanged.

## Fallback and evaluation
- Reduced motion skips the simulation entirely.
- `?fluid=0` explicitly opts out without changing game state.
- Canvas failures or repeated >9 ms simulation steps automatically disable the
  effect for the remainder of the page session. A skipped frame never catches up.
- Native Canvas2D same-seed A/B battle test verifies identical HP, enemy positions,
  actual suction, hazards, walls, bomb state and collision outcomes.
- On one cloud machine, 40×72 grid averaged ~3.4ms per simulated step including
  cold initialization; not a Xiaomi benchmark. Browser test is provided;
  actual device validation remains recommended before release.
