import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import "./style.css";
import {VEHICLES} from "./config/vehicles";
import {InputSystem} from "./systems/input";
import {TerrainSystem} from "./systems/terrain";
import {Vehicle} from "./systems/vehicle";
import {CameraRig} from "./systems/camera";

const app=document.querySelector<HTMLDivElement>("#app")!;
window.addEventListener("error",e=>{const el=document.getElementById("boot-error");if(el){el.style.display="block";el.textContent=`Loading error: ${e.message}`;}});
window.addEventListener("unhandledrejection",e=>{const el=document.getElementById("boot-error");if(el){el.style.display="block";el.textContent=`Startup error: ${String(e.reason)}`;}});
app.innerHTML=`<div id="boot-error" style="position:fixed;z-index:20;left:12px;right:12px;bottom:12px;color:#fff;background:#7b241c;padding:10px;border-radius:8px;font:12px monospace;display:none"></div><div id="game"></div><div class="hud"><div class="topbar"><div class="brand">EXTREME 4X4<small>OFF-ROAD WORLD SIMULATOR</small></div><div class="pill" id="surface">SURFACE · DIRT</div></div><div class="stats"><div class="stat"><b id="speed">0</b><span>KM/H</span></div><div class="stat"><b id="gear">H1</b><span>RANGE / GEAR</span></div><div class="stat"><b id="rpm">850</b><span>ENGINE RPM</span></div></div><div class="controls-help"><strong>WASD</strong> DRIVE &nbsp; <strong>SPACE</strong> HANDBRAKE<br><strong>L</strong> LOW RANGE &nbsp; <strong>C</strong> CAMERA<br>ESC · PAUSE</div></div>
<div class="menu" id="menu"><div class="panel"><div class="eyebrow">EXPLORE BEYOND THE ROAD</div><h1>EXTREME<br>4X4</h1><p>A physics-first off-road prototype. Climb ridgelines, cross rough ground and feel the terrain work against your tires.</p><select class="vehicle-select" id="vehicle">${VEHICLES.map(v=>`<option value="${v.id}">${v.name}</option>`).join("")}</select><button class="action" id="start">ENTER THE WILD</button><button class="action secondary" id="quality">GRAPHICS: BALANCED</button><div class="menu-foot">PHASE 1 FOUNDATION · VEHICLE MODELS ARE TEMPORARY PROTOTYPE GEOMETRY</div></div></div>
<div class="mobile"><div class="pad"><button class="touch" data-key="KeyA">◀</button><button class="touch" data-key="KeyD">▶</button></div><div class="pad"><button class="touch long" data-key="Space">BRAKE</button><button class="touch long" data-key="KeyW">GO</button></div></div>`;
const game=document.querySelector<HTMLDivElement>("#game")!;
const scene=new THREE.Scene();scene.background=new THREE.Color("#a8b7b9");scene.fog=new THREE.Fog("#a8b7b9",90,310);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,700);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;game.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight("#e5eff0","#43523e",2));const sun=new THREE.DirectionalLight("#fff0d7",3);sun.position.set(-70,110,35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-120;sun.shadow.camera.right=120;sun.shadow.camera.top=120;sun.shadow.camera.bottom=-120;scene.add(sun);
async function boot(){
try {
 await RAPIER.init();
} catch (error) {
 const panel=document.getElementById("boot-error");
 if(panel){panel.style.display="block";panel.textContent=`Physics engine failed to initialize: ${String(error)}`;}
 throw error;
}
const world=new RAPIER.World({x:0,y:-9.81,z:0});world.timestep=1/60;
const terrain=new TerrainSystem(scene,world);terrain.build();
const input=new InputSystem();let vehicle:Vehicle;let cameraRig:CameraRig;let running=false,paused=false,last=performance.now(),quality=1;
const $=(id:string)=>document.getElementById(id)!;
function spawn(id:string){if(vehicle){scene.remove(vehicle.group);world.removeRigidBody(vehicle.body);}const cfg=VEHICLES.find(v=>v.id===id)!;vehicle=new Vehicle(world,scene,cfg,terrain);cameraRig=new CameraRig(camera);camera.position.set(0,8,-12);}
function start(){spawn(($("vehicle") as HTMLSelectElement).value);$("menu").style.display="none";running=true;paused=false;last=performance.now();}
$("start").addEventListener("click",start);$("quality").addEventListener("click",()=>{quality=(quality+1)%3;const labels=["BALANCED","HIGH","PERFORMANCE"];($("quality") as HTMLButtonElement).textContent=`GRAPHICS: ${labels[quality]}`;renderer.setPixelRatio(Math.min(devicePixelRatio,quality===1?2:quality===2?1:1.5));renderer.shadowMap.enabled=quality!==2;});
window.addEventListener("keydown",e=>{if(e.code==="Escape"&&running){paused=!paused;$("menu").style.display=paused?"flex":"none";($("start") as HTMLButtonElement).textContent=paused?"RESUME EXPEDITION":"ENTER THE WILD";}});
document.querySelectorAll<HTMLButtonElement>("[data-key]").forEach(b=>{const key=b.dataset.key!;const down=(e:Event)=>{e.preventDefault();input.setTouch(key,true);b.classList.add("active");};const up=(e:Event)=>{e.preventDefault();input.setTouch(key,false);b.classList.remove("active");};b.addEventListener("pointerdown",down);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("pointerleave",up);});
window.addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
function loop(now:number){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.04);last=now;if(running&&!paused){input.update();world.timestep=1/60;world.step();vehicle.update(dt,input.state,input.state.lowRange);cameraRig.update(vehicle.body,input.state.camera,dt);$("speed").textContent=Math.abs(vehicle.speed).toFixed(0);$("gear").textContent=input.state.lowRange?"L1":"H1";$("rpm").textContent=vehicle.rpm.toFixed(0);const p=vehicle.body.translation();const surface=terrain.surfaceAt(p.x,p.z);$("surface").textContent=`SURFACE · ${surface.toUpperCase()}`;}renderer.render(scene,camera);}
requestAnimationFrame(loop);
}

void boot();
