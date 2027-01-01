import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { Reflector } from "three/addons/objects/Reflector.js";
export type Surface = "dirt" | "mud" | "snow" | "rock" | "water";

function noiseTexture(base: string, dark: string, size = 256) {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!; ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  let seed = 71237; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 16000; i++) { const v = rand(); ctx.globalAlpha = 0.05 + rand() * 0.2; ctx.fillStyle = v > 0.5 ? "#ffffff" : dark; const r = 0.4 + rand() * 2.8; ctx.beginPath(); ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1; const tex = new THREE.CanvasTexture(canvas); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(24, 24); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
function normalTexture(size = 256) {
  const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d")!; const im = x.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let a = 0; a < size; a++) { const i = (y * size + a) * 4; const v = Math.sin(a * .22) * Math.cos(y * .19) * 18 + Math.sin((a + y) * .055) * 12; im.data[i] = 128 + v; im.data[i + 1] = 128 - v * .55; im.data[i + 2] = 245; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 24); return t;
}
export class TerrainSystem {
  readonly size = 420; readonly segments = 150; mesh!: THREE.Mesh; surfaceAt: (x: number, z: number) => Surface;
  private water?: THREE.Object3D;
  constructor(private scene: THREE.Scene, private world: RAPIER.World) {
    this.surfaceAt = (x, z) => { const m = Math.sin(x * .045 + Math.sin(z * .025)) * Math.cos(z * .052); if (z > 34 && z < 57 && x > -26 && x < 22) return "water"; if (m > .64 && z < -30) return "snow"; if (Math.sin(x * .11) * Math.cos(z * .09) > .65) return "rock"; if (Math.cos(x * .07 + z * .04) > .68) return "mud"; return "dirt"; };
  }
  height(x: number, z: number) { const ridge = Math.sin(x * .025) * Math.cos(z * .021) * 10 + Math.sin((x + z) * .045) * 3.2; const hills = Math.sin(x * .075 + 1.3) * Math.cos(z * .065) * 2.3; const valley = -Math.exp(-Math.pow((z - 44) / 11, 2)) * 2; return ridge + hills + valley; }
  build() {
    const n = this.segments, positions: number[] = [], indices: number[] = [], colors: number[] = [];
    const dirt = new THREE.Color("#62533c"), mud = new THREE.Color("#382e26"), snow = new THREE.Color("#d8e0e4"), rock = new THREE.Color("#626660"), water = new THREE.Color("#315c67");
    for (let iz = 0; iz <= n; iz++) for (let ix = 0; ix <= n; ix++) { const x = (ix / n - .5) * this.size, z = (iz / n - .5) * this.size; positions.push(x, this.height(x, z), z); const s = this.surfaceAt(x, z); const col = s === "snow" ? snow : s === "rock" ? rock : s === "mud" ? mud : s === "water" ? water : dirt; const variation = (Math.sin(x * 1.7 + z * .9) * .035); colors.push(col.r + variation, col.g + variation, col.b + variation); }
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { const a = z * (n + 1) + x, b = a + 1, c = a + n + 1, d = c + 1; indices.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3)); geo.setIndex(indices); geo.computeVertexNormals();
    const colorMap = noiseTexture("#d0d0d0", "#777777"), normalMap = normalTexture(), roughMap = noiseTexture("#bdbdbd", "#252525");
    const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: colorMap, normalMap, normalScale: new THREE.Vector2(.32, .32), roughnessMap: roughMap, roughness: .92, metalness: .015, sheen: .16, sheenColor: new THREE.Color("#d5e4ee"), sheenRoughness: .92 });
    this.mesh = new THREE.Mesh(geo, material); this.mesh.receiveShadow = true; this.mesh.castShadow = false; this.scene.add(this.mesh);
    this.world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(positions), new Uint32Array(indices)).setFriction(1.1));
    this.addWater(); this.addTrees(); this.addRocks(); this.addLightShafts();
  }
  private addWater() {
    const waterMat = new THREE.MeshPhysicalMaterial({ color: "#477c88", roughness: .12, metalness: .16, clearcoat: 1, clearcoatRoughness: .08, transparent: true, opacity: .92 });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(44, 18), waterMat); plane.rotation.x = -Math.PI / 2; plane.position.set(0, this.height(0, 44) + .13, 44); plane.receiveShadow = true; this.scene.add(plane); this.water = plane;
    // Real-time planar reflection, kept small for mobile GPU budgets.
    const reflector = new Reflector(new THREE.PlaneGeometry(38, 14), { clipBias: .004, textureWidth: 512, textureHeight: 512, color: 0x819ba0 }); reflector.rotation.x = -Math.PI / 2; reflector.position.set(0, this.height(0, 44) + .145, 44); reflector.material.transparent = true; reflector.material.opacity = .42; this.scene.add(reflector);
  }
  private addTrees() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: "#443326", roughness: 1 }), leafMat = new THREE.MeshPhysicalMaterial({ color: "#263f2e", roughness: .95, sheen: .18 });
    for (let i = 0; i < 380; i++) { const x = Math.sin(i * 91.7) * 175, z = Math.cos(i * 37.3) * 175; if (Math.abs(x) < 18 && z > 30 && z < 60) continue; const h = this.height(x, z), g = new THREE.Group(); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.12, .2, 2.5, 7), trunkMat); trunk.position.y = 1.25; g.add(trunk); for (let j = 0; j < 3; j++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(1.25 - j * .23, 2.5, 8), leafMat); cone.position.y = 2.45 + j * .8; cone.castShadow = true; g.add(cone); } g.position.set(x, h, z); g.scale.setScalar(.75 + (i % 7) * .09); this.scene.add(g); }
  }
  private addRocks() { const mat = new THREE.MeshStandardMaterial({ color: "#62665f", roughness: .94, normalMap: normalTexture(64), normalScale: new THREE.Vector2(.2, .2) }); for (let i = 0; i < 125; i++) { const x = Math.sin(i * 12.7) * 100, z = Math.cos(i * 6.1) * 130; if (Math.abs(x) < 8 && z > 30 && z < 60) continue; const r = .65 + (i % 4) * .22, rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat); rock.position.set(x, this.height(x, z) + .3, z); rock.scale.set(1.5, .8, 1.1); rock.rotation.set(i * .4, i * .7, i * .2); rock.castShadow = true; rock.receiveShadow = true; this.scene.add(rock); this.world.createCollider(RAPIER.ColliderDesc.ball(r).setTranslation(x, this.height(x, z) + .3, z).setFriction(1.3)); } }
  private addLightShafts() { const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { color: { value: new THREE.Color("#f6dfb1") } }, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`, fragmentShader: `uniform vec3 color;varying vec2 vUv;void main(){float edge=smoothstep(.5,0.0,abs(vUv.x-.5));float fade=smoothstep(0.0,.25,vUv.y)*(1.0-smoothstep(.72,1.0,vUv.y));gl_FragColor=vec4(color,edge*fade*.075);}` });
    for (let i = 0; i < 5; i++) { const beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 32), mat); beam.position.set(-35 + i * 16, 15, -48 - i * 8); beam.rotation.set(-.12, -.25 + i * .08, .08); this.scene.add(beam); }
  }
}
