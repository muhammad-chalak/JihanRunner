import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";

const FilmShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, grade: { value: 0.22 }, blur: { value: 0 }, blurDirection: { value: new THREE.Vector2(1, 0) }, resolution: { value: new THREE.Vector2(innerWidth, innerHeight) } },
  vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform float grade; uniform float blur; uniform vec2 blurDirection; uniform vec2 resolution; varying vec2 vUv;
  void main(){vec4 c=texture2D(tDiffuse,vUv)*0.24;
  for(int i=1;i<=3;i++){float f=float(i);c+=texture2D(tDiffuse,vUv+blurDirection*(1.0/resolution)*f*blur)*0.13;c+=texture2D(tDiffuse,vUv-blurDirection*(1.0/resolution)*f*blur)*0.13;}
  vec3 col=c.rgb; col=(col-0.5)*(1.0+grade*0.12)+0.5; col.r*=1.025; col.b*=0.985; float vig=smoothstep(0.82,0.22,length((vUv-0.5)*vec2(1.0,0.82))); col*=mix(0.84,1.05,vig); float grain=fract(sin(dot(vUv*vec2(1920.0,1080.0)+time,vec2(12.9898,78.233)))*43758.5453); col+=(grain-0.5)*0.012; gl_FragColor=vec4(col,1.0);}`
};

export type QualityMode = "performance" | "balanced" | "ultra";
export class GraphicsSystem {
  readonly composer: EffectComposer;
  private film: ShaderPass;
  private bloom: UnrealBloomPass;
  private ssao: SSAOPass;
  private mode: QualityMode = "balanced";
  private clock = 0;
  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.PerspectiveCamera) {
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));
    this.ssao = new SSAOPass(scene, camera, innerWidth, innerHeight);
    this.ssao.kernelRadius = 10; this.ssao.minDistance = 0.002; this.ssao.maxDistance = 0.12;
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.22, 0.55, 0.88);
    this.film = new ShaderPass(FilmShader);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.film);
    this.setQuality("balanced");
  }
  setQuality(mode: QualityMode) {
    this.mode = mode;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, mode === "ultra" ? 1.65 : mode === "balanced" ? 1.35 : 1));
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.renderer.shadowMap.enabled = mode !== "performance";
    this.bloom.strength = mode === "ultra" ? 0.3 : mode === "balanced" ? 0.18 : 0.08;
    this.film.uniforms.grade.value = mode === "ultra" ? 0.38 : 0.2;
    this.ssao.enabled = mode === "ultra";
    this.composer.passes = this.composer.passes.filter(p => p !== this.ssao);
    if (mode === "ultra") this.composer.insertPass(this.ssao, 1);
  }
  resize(width: number, height: number) { this.composer.setSize(width, height); this.ssao.setSize(width, height); this.film.uniforms.resolution.value.set(width, height); }
  update(dt: number, speed: number) { this.clock += dt; this.film.uniforms.time.value = this.clock; this.film.uniforms.blur.value = this.mode === "ultra" ? Math.min(1.15, Math.abs(speed) * 0.012) : 0; }
  render() { this.composer.render(); }
}

export function createProceduralSky(scene: THREE.Scene) {
  const geo = new THREE.SphereGeometry(500, 32, 18);
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color("#7194b0") }, horizon: { value: new THREE.Color("#d8c9a9") }, sunDir: { value: new THREE.Vector3(-0.55, 0.62, 0.2).normalize() } },
    vertexShader: `varying vec3 vWorld; void main(){vec4 p=modelMatrix*vec4(position,1.0);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `uniform vec3 top;uniform vec3 horizon;uniform vec3 sunDir;varying vec3 vWorld;void main(){vec3 d=normalize(vWorld);float h=smoothstep(-0.12,0.72,d.y);vec3 c=mix(horizon,top,h);float sun=pow(max(dot(d,normalize(sunDir)),0.0),320.0);c+=vec3(1.0,.78,.5)*sun*1.8;gl_FragColor=vec4(c,1.0);}` });
  const sky = new THREE.Mesh(geo, mat); sky.name = "procedural-hdri-sky"; scene.add(sky); return sky;
}

export class SurfaceParticles {
  private positions: Float32Array;
  private velocities: Float32Array;
  private life: Float32Array;
  private geometry: THREE.BufferGeometry;
  private points: THREE.Points;
  private cursor = 0;
  constructor(scene: THREE.Scene, private capacity = 180) {
    this.positions = new Float32Array(capacity * 3); this.velocities = new Float32Array(capacity * 3); this.life = new Float32Array(capacity);
    this.geometry = new THREE.BufferGeometry(); this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    const material = new THREE.PointsMaterial({ color: "#d7e0dc", size: .18, transparent: true, opacity: .8, depthWrite: false, sizeAttenuation: true });
    this.points = new THREE.Points(this.geometry, material); this.points.frustumCulled = false; scene.add(this.points);
  }
  update(dt: number, position: THREE.Vector3, speed: number, surface: string) {
    const active = Math.abs(speed) > 3 && surface !== "rock";
    if (active) for (let n = 0; n < Math.min(4, Math.ceil(Math.abs(speed) / 12)); n++) {
      const i = this.cursor++ % this.capacity, k = i * 3; this.positions[k] = position.x + (Math.random() - .5) * 2.2; this.positions[k + 1] = position.y + .1 + Math.random() * .45; this.positions[k + 2] = position.z - 1.5 + (Math.random() - .5) * 1.2;
      this.velocities[k] = (Math.random() - .5) * 1.4; this.velocities[k + 1] = .7 + Math.random() * 1.7; this.velocities[k + 2] = -1.4 - Math.random() * 2.4; this.life[i] = .45 + Math.random() * .55;
    }
    for (let i = 0; i < this.capacity; i++) { if (this.life[i] <= 0) continue; const k = i * 3; this.life[i] -= dt; this.velocities[k + 1] -= 4.2 * dt; this.positions[k] += this.velocities[k] * dt; this.positions[k + 1] += this.velocities[k + 1] * dt; this.positions[k + 2] += this.velocities[k + 2] * dt; if (this.life[i] <= 0) this.positions[k + 1] = -1000; }
    this.geometry.attributes.position.needsUpdate = true; this.geometry.computeBoundingSphere();
    const mat = this.points.material as THREE.PointsMaterial; mat.color.set(surface === "snow" ? "#e8f5ff" : surface === "water" ? "#a9d8e5" : "#8b765b"); mat.size = surface === "snow" ? .2 : .16;
  }
}
