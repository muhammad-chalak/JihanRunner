# EXTREME 4X4 — Off-Road World Simulator

A browser-based 3D off-road prototype foundation. Built with Three.js, TypeScript, Vite and Rapier 3D.

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite. For a production build:
```bash
npm run build
npm run preview
```

## Controls
- `W` / `↑`: throttle
- `S` / `↓`: brake / reverse braking
- `A` / `←`, `D` / `→`: steer
- `Space`: handbrake
- `L`: toggle low range
- `C`: cycle third-person / close / cockpit camera
- `Esc`: pause / resume

On touch screens use the on-screen steering, brake and throttle controls.

## Implemented in this foundation
- Procedural mountainous terrain mesh with dirt, mud, snow, rock and a river zone.
- Rapier rigid-body chassis, terrain trimesh and rock colliders.
- Four wheel raycasts, spring/damper suspension impulses, surface-dependent traction and wheel drive/braking impulses.
- Configurable six-vehicle roster with individual mass, power, tire radius, suspension, grip and steering parameters.
- Third-person and cockpit-style camera modes, keyboard/touch input, basic HUD and graphics toggle.

## Known limitations — not claimed as finished
- Vehicle visuals are generic temporary geometry, not exact licensed vehicle models.
- Surface effects currently modify traction only; deep wheel sinking, deformable ruts, snow compaction, water displacement and splash particles are not yet implemented.
- The drivetrain is a simplified 4-wheel torque model. Differential locking, realistic gear ratios, transfer-case torque split and full engine/transmission simulation are not yet complete.
- Vehicle wheel meshes are basic and do not yet have full articulated suspension rigs, steering-wheel animation, lights or detailed collision damage.
- The generated world is a compact prototype area, not a streamed open world.
- Mobile performance and browser/device compatibility still require real-device testing.

See `QUALITY_ROADMAP.md` for the Stage 2 upgrade plan.
