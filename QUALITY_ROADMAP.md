# EXTREME 4X4 — Quality Roadmap

## Phase 1.1 graphics upgrade (implemented in this build)

The current browser prototype now includes procedural terrain noise/color, normal and roughness maps, Ultra-mode SSAO, a procedural HDRI-style sky, soft PCF shadows, planar water reflection, surface spray particles, snow-like sheen response, atmospheric light shafts, speed-dependent screen-space blur approximation, and filmic color grading with vignette/grain. Vehicle visuals have been expanded with body panels, glass, bumpers, lights, wheels/rims, spare tire and roof rack. These are procedural meshes, not final licensed manufacturer assets.

The 12 visual terms from the supplied reference video are treated as a quality target, not as a claim that every effect is physically exact. In particular, the sky is procedural rather than an HDR panorama, snow scattering is approximated with physical material sheen, and motion blur is a lightweight screen-space approximation.

# EXTREME 4X4 — Stage 2 Visual & Simulation Quality Roadmap

## Current baseline and honesty note
Stage 1 is a playable technical foundation using procedural terrain, placeholder vehicle geometry and a custom four-wheel raycast suspension/traction layer on Rapier rigid-body physics. It is **not** SnowRunner-level quality. The six vehicle entries are configuration-ready; the current prototype uses generic geometry rather than licensed, model-accurate vehicles. Terrain surface classes currently alter traction, but full deformation, wheel excavation and fluid simulation remain future work.

## Upgrade principles
- Preserve module boundaries and stable interfaces; do not rewrite the game loop for visual upgrades.
- Keep physics authoritative. Visual wheel travel, tire effects and deformation must consume physics state, never replace it.
- Use legally licensed assets with documented provenance. Do not redistribute ripped game assets.
- Profile desktop and mobile independently. Quality presets may change rendering budgets, not core fixed-step physics.

## 1. High-quality realistic vehicle models
**Upgrade:** Replace temporary meshes with dimensionally accurate GLB models for Wrangler Rubicon, LC79, LC300, Patrol Y61, current Patrol and F-150 Raptor. Add correct wheelbase, track width, body mass distribution and attachment points.
**Requirements:** Licensed GLB assets, PBR textures, model scale validation, origin/axis conventions, asset manifest.
**Modules:** `vehicles/`, `systems/vehicle.ts`, `config/vehicles.ts`.

## 2. Detailed interiors and cockpits
**Upgrade:** Model dashboard, seats, steering wheel, mirrors, instruments, glass and switchgear; create first-person camera anchors per vehicle.
**Requirements:** Interior GLB meshes, baked AO, separate glass materials, animation clips.
**Modules:** `vehicles/`, `systems/camera.ts`, `systems/vehicleAnimation.ts`.

## 3. Realistic vehicle materials
**Upgrade:** Use layered metallic/roughness maps, clearcoat paint, dirt accumulation masks, glass tint and physically plausible rubber.
**Requirements:** 2K–4K texture sets for desktop, compressed KTX2 variants for mobile.
**Modules:** `systems/graphics/`, vehicle asset pipeline.

## 4. Advanced suspension animations
**Upgrade:** Animate independent suspension links, solid axles, dampers and springs from per-wheel suspension travel and chassis transforms. Support vehicle-specific geometry.
**Requirements:** Rigged GLB suspension parts, measured travel limits, physics-to-bone mapping.
**Modules:** `systems/vehicle.ts`, new `systems/vehicleAnimation.ts`.

## 5. High-quality tire models
**Upgrade:** Detailed tread, sidewall lettering, deformation shader and per-tire mud/snow accumulation. Keep collision radius separate from rendered tire mesh.
**Requirements:** Tire GLBs or procedural tread meshes, shader material and surface-state inputs.
**Modules:** `systems/vehicle.ts`, `systems/terrain.ts`, `systems/graphics/tireMaterial.ts`.

## 6. Realistic mud deformation
**Upgrade:** Add local deformable height/volume patches, wheel rut accumulation, soil displacement and material transition based on tire load and slip.
**Requirements:** GPU displacement or clipmap terrain, CPU collision proxy updates, bounded deformation tiles and persistence budget.
**Modules:** `systems/terrain.ts`, new `systems/deformation/`.

## 7. Deep snow deformation
**Upgrade:** Snow compression, berm formation, track persistence and depth-dependent rolling resistance.
**Requirements:** Snow depth field, deformation textures, particle snow and collision heightfield update strategy.
**Modules:** `systems/terrain.ts`, `systems/deformation/`, `systems/particles/`.

## 8. Advanced water rendering
**Upgrade:** Shoreline depth fade, normal flow maps, reflections, wake displacement, wheel splash volumes and water depth sampling.
**Requirements:** Three.js water shader or WebGPU node material; optional planar reflection only on capable devices.
**Modules:** `systems/water.ts`, `systems/graphics/`.

## 9. Realistic terrain textures
**Upgrade:** Blend rock, gravel, soil, mud, grass and snow using slope, altitude, moisture and macro variation. Add decals and detail normals.
**Requirements:** PBR material libraries, texture arrays/atlases, terrain splat maps.
**Modules:** `systems/terrain.ts`, `systems/graphics/terrainMaterial.ts`.

## 10. High-quality vegetation
**Upgrade:** Replace simple tree primitives with varied pine, shrub, grass and alpine vegetation assets; add wind response and density rules.
**Requirements:** Instanced GLB assets, impostors, wind shader, biome placement masks.
**Modules:** `systems/world/vegetation.ts`, `systems/world/generation.ts`.

## 11. Cinematic lighting
**Upgrade:** Physically plausible sun/sky, time-of-day presets, atmospheric scattering and exposure adaptation.
**Requirements:** HDR environment maps or procedural sky, calibrated light rigs.
**Modules:** `systems/graphics/lighting.ts`, `systems/weather.ts`.

## 12. Realistic shadows
**Upgrade:** Cascaded shadow maps, contact shadows and vehicle self-shadowing with distance-aware resolution.
**Requirements:** CSM implementation, shadow bias tuning and per-preset budgets.
**Modules:** `systems/graphics/shadows.ts`.

## 13. Ambient occlusion
**Upgrade:** GTAO/SSAO for contact depth around tires, rocks and vehicle body; optional baked AO for interiors.
**Requirements:** Post-processing pipeline and depth texture.
**Modules:** `systems/graphics/postprocessing.ts`.

## 14. Reflection systems
**Upgrade:** Environment probes for paint/glass and selective planar water reflections. Avoid expensive full-scene reflections on mobile.
**Requirements:** PMREM environment maps, reflection probes and quality-tier routing.
**Modules:** `systems/graphics/reflections.ts`.

## 15. Particle effects
**Upgrade:** Surface-specific mud clods, water spray, snow powder, dust, gravel and impact debris driven by wheel slip and contact load.
**Requirements:** GPU particle pool, deterministic spawn budget, pooled textures.
**Modules:** `systems/particles/`, `systems/vehicle.ts`.

## 16. Weather effects
**Upgrade:** Rain, snowfall, fog banks, wetness accumulation, wind and changing surface grip.
**Requirements:** Weather state machine, precipitation particle system and surface wetness parameters.
**Modules:** `systems/weather.ts`, `systems/terrain.ts`, `systems/graphics/`.

## 17. Improved engine and environmental audio
**Upgrade:** Layered engine loops by RPM/load, drivetrain whine, tire surface audio, suspension knocks, wind, water and forest ambience.
**Requirements:** Licensed or original audio, Web Audio API mixer, spatial audio and audio LOD.
**Modules:** `systems/audio/`, `systems/vehicle.ts`, `systems/terrain.ts`.

## 18. Advanced camera effects
**Upgrade:** Camera collision, spring-arm smoothing, terrain-aware framing, speed-dependent FOV, subtle impact shake and cockpit head movement.
**Requirements:** Camera collision queries, per-vehicle anchors and accessibility toggles.
**Modules:** `systems/camera.ts`.

## 19. Level-of-detail optimization
**Upgrade:** Multi-LOD vehicle/world assets, instancing, frustum/occlusion culling, terrain clipmaps, streaming sectors and asset prefetch.
**Requirements:** LOD asset variants, sector manifest, memory budget and profiling.
**Modules:** `systems/world/streaming.ts`, `systems/graphics/quality.ts`.

## 20. High-end graphics presets
**Upgrade:** `Performance`, `Balanced`, `High`, `Ultra` profiles controlling render scale, shadows, AO, reflections, vegetation density, particles and texture resolution.
**Requirements:** Capability detection, settings persistence, live preset switching and graceful fallback.
**Modules:** new `systems/graphics/quality.ts`, `main.ts`.

## Suggested delivery order
1. Asset pipeline + accurate vehicle scale and collision calibration.
2. Suspension rigs, wheel visuals and cockpit cameras.
3. Terrain material pipeline and deformation prototypes.
4. Water, particles, weather and audio.
5. Lighting/post effects and LOD/streaming.
6. Device matrix testing, profiling and final presets.
