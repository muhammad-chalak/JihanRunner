import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import "./style.css";
import { VEHICLES } from "./config/vehicles";
import { InputSystem } from "./systems/input";
import { TerrainSystem } from "./systems/terrain";
import { Vehicle } from "./systems/vehicle";
import { CameraRig } from "./systems/camera";
import { GraphicsSystem, SurfaceParticles, createProceduralSky, type QualityMode } from "./systems/graphics";

async function boot() {
  const app = document.querySelector<HTMLDivElement>("#app")!;
  app.innerHTML = `<div id="boot-error" class="boot-error"></div><div id="game"></div>
  <div class="hud"><div class="topbar"><div class="brand">EXTREME 4X4<small>OFF-ROAD WORLD SIMULATOR</small></div><div class="pill" id="surface">SURFACE · DIRT</div></div>
  <div class="stats"><div class="stat"><b id="speed">0</b><span>KM/H</span></div><div class="stat"><b id="gear">H1</b><span>RANGE / GEAR</span></div><div class="stat"><b id="rpm">850</b><span>ENGINE RPM</span></div></div>
  <div class="controls-help"><strong>WASD</strong> DRIVE &nbsp; <strong>SPACE</strong> HANDBRAKE<br><strong>L</strong> LOW RANGE &nbsp; <strong>C</strong> CAMERA<br>ESC · PAUSE</div>
  <div class="drive-hint" id="hint">4WD · HIGH RANGE</div></div>
  <div class="menu" id="menu"><div class="panel"><div class="eyebrow">EXPLORE BEYOND THE ROAD</div><h1>EXTREME<br>4X4</h1><p>Take a 4x4 into a living off-road world. Mud, snow, rock and water change the way the vehicle grips the ground.</p>
  <select class="vehicle-select" id="vehicle">${VEHICLES.map(v => `<option value="${v.id}">${v.name}</option>`).join("")}</select>
  <button class="action" id="start">ENTER THE WILD</button><button class="action secondary" id="quality">GRAPHICS: BALANCED</button>
  <div class="menu-foot">WEBGL OFF-ROAD SIMULATOR · PROCEDURAL VEHICLE PROTOTYPES</div></div></div>
  <div class="mobile"><div class="pad"><button class="touch" data-key="KeyA">◀</button><button class="touch" data-key="KeyD">▶</button></div><div class="pad"><button class="touch long" data-key="Space">BRAKE</button><button class="touch long" data-key="KeyW">GO</button></div></div>`;

  const $ = (id: string) => document.getElementById(id)!;
  const game = document.querySelector<HTMLDivElement>("#game")!;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#9aa99b", 0.0032);
  createProceduralSky(scene);
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 700);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35)); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  game.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight("#dceaf0", "#4a513e", 1.7));
  const sun = new THREE.DirectionalLight("#ffe7c4", 3.1); sun.position.set(-70, 110, 35); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -115; sun.shadow.camera.right = 115; sun.shadow.camera.top = 115; sun.shadow.camera.bottom = -115; sun.shadow.bias = -.00018; sun.shadow.normalBias = .035; scene.add(sun);
  const fill = new THREE.DirectionalLight("#a7c5e3", .55); fill.position.set(45, 35, -55); scene.add(fill);

  const errorPanel = $("boot-error");
  window.addEventListener("error", e => { errorPanel.style.display = "block"; errorPanel.textContent = `Loading error: ${e.message}`; });
  window.addEventListener("unhandledrejection", e => { errorPanel.style.display = "block"; errorPanel.textContent = `Startup error: ${String(e.reason)}`; });
  try { await RAPIER.init(); } catch (error) { errorPanel.style.display = "block"; errorPanel.textContent = `Physics engine failed to initialize: ${String(error)}`; throw error; }
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = 1 / 60;
  const terrain = new TerrainSystem(scene, world); terrain.build();
  const graphics = new GraphicsSystem(renderer, scene, camera);
  const particles = new SurfaceParticles(scene);
  const input = new InputSystem(); let vehicle: Vehicle; let cameraRig: CameraRig; let running = false, paused = false, last = performance.now();
  let quality: QualityMode = "balanced";
  function spawn(id: string) { if (vehicle) { scene.remove(vehicle.group); world.removeRigidBody(vehicle.body); } const cfg = VEHICLES.find(v => v.id === id)!; vehicle = new Vehicle(world, scene, cfg, terrain); cameraRig = new CameraRig(camera); camera.position.set(0, 8, -12); }
  function start() { spawn(($("vehicle") as HTMLSelectElement).value); $("menu").style.display = "none"; running = true; paused = false; last = performance.now(); }
  $("start").addEventListener("click", start);
  $("quality").addEventListener("click", () => { quality = quality === "balanced" ? "ultra" : quality === "ultra" ? "performance" : "balanced"; graphics.setQuality(quality); const label = quality.toUpperCase(); ($("quality") as HTMLButtonElement).textContent = `GRAPHICS: ${label}`; });
  window.addEventListener("keydown", e => { if (e.code === "Escape" && running) { paused = !paused; $("menu").style.display = paused ? "flex" : "none"; ($("start") as HTMLButtonElement).textContent = paused ? "RESUME EXPEDITION" : "ENTER THE WILD"; } });
  document.querySelectorAll<HTMLButtonElement>("[data-key]").forEach(b => { const key = b.dataset.key!; const down = (e: Event) => { e.preventDefault(); input.setTouch(key, true); b.classList.add("active"); }; const up = (e: Event) => { e.preventDefault(); input.setTouch(key, false); b.classList.remove("active"); }; b.addEventListener("pointerdown", down); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up); });
  window.addEventListener("resize", () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); graphics.resize(innerWidth, innerHeight); });
  function loop(now: number) { requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, .04); last = now; let speed = 0;
    if (running && !paused) { input.update(); world.timestep = 1 / 60; world.step(); vehicle.update(dt, input.state, input.state.lowRange); cameraRig.update(vehicle.body, input.state.camera, dt); speed = vehicle.speed; $("speed").textContent = Math.abs(speed).toFixed(0); $("gear").textContent = input.state.lowRange ? "L1" : "H1"; $("rpm").textContent = vehicle.rpm.toFixed(0); const p = vehicle.body.translation(); const surface = terrain.surfaceAt(p.x, p.z); particles.update(dt, new THREE.Vector3(p.x, p.y, p.z), speed, surface); $("surface").textContent = `SURFACE · ${surface.toUpperCase()}`; $("hint").textContent = input.state.lowRange ? "4WD · LOW RANGE" : "4WD · HIGH RANGE"; }
    graphics.update(dt, speed); graphics.render();
  }
  requestAnimationFrame(loop);
}
void boot();
