# EXTREME 4X4 — Off-Road World Simulator

Browser-based 3D off-road driving prototype built with TypeScript, Three.js, Vite and Rapier 3D physics.

## Run locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Controls

- W / Up: throttle
- S / Down: brake/reverse
- A / D: steering
- Space: handbrake
- L: toggle low range
- C: change camera
- Esc: pause/resume
- Touch buttons are shown on narrow screens.

## Current graphics upgrade

- Procedural sky gradient with sun glow (HDRI-style lighting, not an external HDR image)
- Soft PCF shadows, ACES tone mapping and filmic color grade
- Procedural terrain color, normal and roughness textures
- Ambient-occlusion post effect in Ultra mode
- Planar water reflection, glossy wet-water material
- Atmospheric fog and stylized volumetric light shafts
- Bloom, vignette and subtle film grain
- Speed-dependent screen-space blur approximation in Ultra mode
- Detailed procedural 4x4 body, cabin, glass, bumpers, lamps, wheels, rims and roof rack

## Important limitations

This is an upgraded prototype, not a finished AAA/SnowRunner-equivalent game. The vehicle meshes are procedural approximations, not licensed manufacturer GLB models. Snow scattering is represented with physically based material response rather than a dedicated subsurface-scattering renderer. The motion-blur effect is a lightweight screen-space approximation. Water reflection and Ultra post-processing can be demanding on mobile devices. Test on the target phone and lower graphics quality if frame rate drops.

## Deployment

Deploy the project root to Vercel. Build command: `npm run build`. Output directory: `dist`.
