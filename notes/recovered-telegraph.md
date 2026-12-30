# Restored organic clay attack warnings — recovery branch

This is a reconstruction from the previously approved comparison images and the
retained 9d0d9a9 source, not the exact lost V8 commit. No new assets are generated:
existing clay sparkle, crack atlas, ice and dark swirl material are reused.

* Attack previews have stable irregular clay sparks, branching fracture texture,
  and feathered warning-colored floor haze. The old connected lines / rigid
  outline rings / rectangular outlines are not rendered for these previews,
  even when the image-backed material is missing. Invisible geometric clipping
  masks do not appear on screen.
* Ray endpoints/angles come from the existing locked, wall-clipped plans; floor
  spots use their actual supplied radius, never a hardcoded preview radius. Purple
  and pink abyss warnings, orange magma, ice, blue safe mirror origin, other
  course/pattern colors are retained; active beam art is still beam art.
* Delayed paths have a slightly sparser/softer spark trail; zone brightness
  increases towards activation without strobing. Reduced motion suppresses
  particle phase pulsing and uses the same bounds. Static patterns are derived
  from coordinates without touching battle RNG.
* The changes to the simulation source are only three tell:true flags on
  already scheduled, visual-only ring particles (echo, ordinary ring windup,
  safety marker). No damage, timer, hit radius, wave, movement or AI is changed.
* Shader/sprite fallbacks for player-owned FX and non-threat UI/decorative
  elements remain unchanged; enemy telegraphs are the specific request.
* Existing test expectations checking obsolete warning atlas names were replaced
  with organic-clay markers, actual image-backed spark draw, no enemy-beam
  preview atlas, live-beam material preservation, and zero strokes even with
  missing forecast sprites.
* New deterministic telegraph_render.test.js compares real Battle.start/tick
  draw state and captures seven native 390×844 scenes with optional source
  override (baseline/current); explicit 1.52 world radius, warning 1.05 seconds
  is a test fixture to check the later recovered hard balance, not a change
  to gameplay. Normal and reduced-motion output have byte-identical state
  snapshots against baseline; preview images are separate proof deliverables.

No publication.
