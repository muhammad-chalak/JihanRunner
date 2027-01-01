import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import type {VehicleConfig} from "../config/vehicles";
import type {InputState} from "./input";
import type {TerrainSystem} from "./terrain";
type Wheel={local:THREE.Vector3;mesh:THREE.Mesh;steer:boolean;radius:number;compression:number};
export class Vehicle{
 body:RAPIER.RigidBody; wheels:Wheel[]=[]; group=new THREE.Group(); speed=0; rpm=850; gear=1; private steerAngle=0;
 constructor(private world:RAPIER.World,private scene:THREE.Scene,readonly config:VehicleConfig,private terrain:TerrainSystem){
  const desc=RAPIER.RigidBodyDesc.dynamic().setTranslation(0,terrain.height(0,0)+2.1,0).setLinearDamping(.08).setAngularDamping(1.2).setCanSleep(false);this.body=world.createRigidBody(desc);
  world.createCollider(RAPIER.ColliderDesc.cuboid(1.05,.48,2.15).setMass(config.mass).setFriction(.8).setRestitution(.03),this.body);
  this.buildVisual();scene.add(this.group);
 }
 private buildVisual(){
  const c=this.config.color;
  const bodyMat=new THREE.MeshStandardMaterial({color:c,metalness:.22,roughness:.42});
  const trim=new THREE.MeshStandardMaterial({color:"#171b19",roughness:.72,metalness:.18});
  const rubber=new THREE.MeshStandardMaterial({color:"#101211",roughness:.96});
  const glass=new THREE.MeshPhysicalMaterial({color:"#172a30",metalness:.12,roughness:.16,transparent:true,opacity:.88,clearcoat:1});
  const chrome=new THREE.MeshStandardMaterial({color:"#9da5a1",metalness:.82,roughness:.24});
  const lamp=new THREE.MeshStandardMaterial({color:"#f4e7bd",emissive:"#e7d49b",emissiveIntensity:1.2});
  const red=new THREE.MeshStandardMaterial({color:"#8e1711",emissive:"#4c0805",emissiveIntensity:.5});
  const add=(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,cast=true)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;this.group.add(m);return m;};
  // Squared off-road body, raised bonnet and cabin silhouette.
  add(new THREE.BoxGeometry(2.12,.76,3.8),bodyMat,0,.58,0);
  add(new THREE.BoxGeometry(2.02,.22,1.02),bodyMat,0,1.02,1.28);
  add(new THREE.BoxGeometry(1.88,.9,1.9),bodyMat,0,1.32,-.42);
  // Window panels on both sides and front/rear glass.
  for(const x of [-.956,.956]){
   add(new THREE.BoxGeometry(.025,.55,1.62),glass,x,1.39,-.42,false);
   add(new THREE.BoxGeometry(.045,.07,1.68),trim,x,1.66,-.42,false);
   add(new THREE.BoxGeometry(.045,.07,1.68),trim,x,1.10,-.42,false);
   add(new THREE.BoxGeometry(.07,.13,.28),trim,x*1.08,1.35,.76);
   add(new THREE.BoxGeometry(.08,.12,.3),chrome,x*1.12,1.38,.82);
   add(new THREE.BoxGeometry(.055,.07,.26),chrome,x*1.01,.98,-.25,false);
  }
  const windshield=add(new THREE.BoxGeometry(1.72,.58,.035),glass,0,1.37,.56,false);windshield.rotation.x=-.12;
  add(new THREE.BoxGeometry(1.72,.5,.035),glass,0,1.38,-1.38,false);
  // Wheel arches, four chunky tires, sidewalls and alloy hubs.
  for(const x of [-1.04,1.04])for(const z of [-1.25,1.25]){
   const arch=add(new THREE.TorusGeometry(.57,.085,8,24,Math.PI),trim,x,.2,z);arch.rotation.z=x<0?Math.PI:0;arch.rotation.y=Math.PI/2;
   const tire=new THREE.Mesh(new THREE.CylinderGeometry(this.config.wheelRadius,this.config.wheelRadius,.38,24),rubber);tire.rotation.z=Math.PI/2;tire.position.set(x,-.02,z);tire.castShadow=true;this.group.add(tire);
   const rim=add(new THREE.CylinderGeometry(this.config.wheelRadius*.62,this.config.wheelRadius*.62,.395,16),chrome,x,-.02,z,false);rim.rotation.z=Math.PI/2;
   const hub=add(new THREE.CylinderGeometry(.105,.105,.41,12),trim,x,-.02,z,false);hub.rotation.z=Math.PI/2;
   for(let k=0;k<16;k++){const lug=add(new THREE.BoxGeometry(.07,.055,.08),trim,x,-.02+Math.sin(k*Math.PI/8)*this.config.wheelRadius*.39,z+Math.cos(k*Math.PI/8)*this.config.wheelRadius*.39,false);lug.rotation.x=k*Math.PI/8;}
   for(let k=0;k<12;k++){const tread=add(new THREE.BoxGeometry(.12,.045,.42),rubber,x,-.02+Math.sin(k*Math.PI/6)*this.config.wheelRadius*.92,z+Math.cos(k*Math.PI/6)*this.config.wheelRadius*.92,false);tread.rotation.x=k*Math.PI/6;}
   this.wheels.push({local:new THREE.Vector3(x,-.12,z),mesh:tire,steer:z>0,radius:this.config.wheelRadius,compression:0});
  }
  // Front/rear bumpers, grille, lamps and spare wheel.
  add(new THREE.BoxGeometry(2.2,.23,.26),trim,0,.25,1.98);add(new THREE.BoxGeometry(2.2,.22,.26),trim,0,.25,-1.98);
  add(new THREE.BoxGeometry(.88,.42,.035),trim,0,.68,1.93);
  for(let i=-2;i<=2;i++)add(new THREE.BoxGeometry(.055,.32,.045),chrome,i*.16,.68,1.96,false);
  for(const x of [-.76,.76]){add(new THREE.BoxGeometry(.34,.2,.08),lamp,x,.76,1.94,false);add(new THREE.BoxGeometry(.28,.19,.07),red,x,.65,-1.94,false);}
  const spare=new THREE.Mesh(new THREE.TorusGeometry(this.config.wheelRadius*.72,.17,10,24),rubber);spare.position.set(0,.88,-2.02);spare.rotation.y=Math.PI/2;spare.castShadow=true;this.group.add(spare);
  const spareHub=add(new THREE.CylinderGeometry(.22,.22,.12,16),chrome,0,.88,-2.04,false);spareHub.rotation.x=Math.PI/2;
  // Roof rack and auxiliary equipment.
  add(new THREE.BoxGeometry(1.72,.09,1.65),trim,0,1.84,-.42);
  for(const x of [-.86,.86])add(new THREE.BoxGeometry(.055,.12,1.72),chrome,x,1.91,-.42,false);
  for(const z of [-1.24,.4])add(new THREE.BoxGeometry(1.78,.12,.055),chrome,0,1.91,z,false);
  add(new THREE.BoxGeometry(.62,.18,.72),trim,0,1.98,-.42);
  // Door seams and handles give the body a less toy-like silhouette.
  for(const x of [-1.071,1.071])for(const z of [-.95,.05]){add(new THREE.BoxGeometry(.012,.52,.012),trim,x,1.32,z,false);add(new THREE.BoxGeometry(.09,.025,.035),chrome,x*1.01,1.46,z+.28,false);}
 }

 update(dt:number,input:InputState,lowRange:boolean){const t=this.body.translation(),rot=this.body.rotation();const q=new THREE.Quaternion(rot.x,rot.y,rot.z,rot.w);const up=new THREE.Vector3(0,1,0).applyQuaternion(q);const forward=new THREE.Vector3(0,0,1).applyQuaternion(q);const right=new THREE.Vector3(1,0,0).applyQuaternion(q);const vel=this.body.linvel();this.speed=new THREE.Vector3(vel.x,vel.y,vel.z).dot(forward)*3.6;
 this.steerAngle=THREE.MathUtils.damp(this.steerAngle,input.steer*this.config.steering,5,dt);
 const gearRatio=lowRange ? .48 : 1;const throttle=input.throttle;const brake=input.brake;let spin=0;
 for(const w of this.wheels){const wp=new THREE.Vector3(t.x,t.y,t.z).add(w.local.clone().applyQuaternion(q));const ray=new RAPIER.Ray({x:wp.x,y:wp.y,z:wp.z},{x:-up.x,y:-up.y,z:-up.z});const hit=this.world.castRayAndGetNormal(ray,this.config.suspensionRest+w.radius+.28,true,undefined,undefined,undefined,this.body);let compression=0;
 if(hit){const dist=hit.timeOfImpact;const length=this.config.suspensionRest;compression=THREE.MathUtils.clamp(length-(dist-w.radius),0,length);const point=ray.pointAt(dist);const n=hit.normal;const pointVel=this.body.velocityAtPoint({x:point.x,y:point.y,z:point.z});const spring= this.config.spring*compression;const damping=this.config.damper*(-(pointVel.x*n.x+pointVel.y*n.y+pointVel.z*n.z));const force=Math.max(0,spring+damping);this.body.applyImpulseAtPoint({x:n.x*force*dt,y:n.y*force*dt,z:n.z*force*dt},point,true);
 const surface=this.terrain.surfaceAt(point.x,point.z);const traction=surface==="mud" ? .38 : surface==="snow" ? .58 : surface==="rock" ? 1.18 : surface==="water" ? .22 : .92;const wheelForward=forward.clone();if(w.steer)wheelForward.applyAxisAngle(up,this.steerAngle);const contactVel=this.body.velocityAtPoint(point);const longitudinal=contactVel.x*wheelForward.x+contactVel.y*wheelForward.y+contactVel.z*wheelForward.z;
 const drive=(throttle*this.config.engineForce*gearRatio)/4;const maxGrip=this.config.mass*9.81*.28*this.config.grip*traction;const forceDrive=THREE.MathUtils.clamp(drive-longitudinal*480,-maxGrip,maxGrip);const sideVel=contactVel.x*right.x+contactVel.y*right.y+contactVel.z*right.z;const sideForce=THREE.MathUtils.clamp(-sideVel*900,-maxGrip,maxGrip);
 this.body.applyImpulseAtPoint({x:(wheelForward.x*forceDrive+right.x*sideForce)*dt,y:(wheelForward.y*forceDrive+right.y*sideForce)*dt,z:(wheelForward.z*forceDrive+right.z*sideForce)*dt},point,true);
 if(brake||input.handbrake){const b=Math.min(Math.abs(longitudinal)*this.config.mass*1.6,this.config.brakeForce*(input.handbrake ? .55 : 1)/4);this.body.applyImpulseAtPoint({x:-wheelForward.x*Math.sign(longitudinal)*b*dt,y:0,z:-wheelForward.z*Math.sign(longitudinal)*b*dt},point,true);}
 spin+=Math.abs(longitudinal);w.compression=compression;
 }else w.compression=0;
 w.mesh.position.y=-.12-w.compression*.45;w.mesh.rotation.x+=spin*dt/(w.radius*4);w.mesh.rotation.y=w.steer?this.steerAngle:0;
 }
 const max=this.config.maxSpeed*(lowRange ? .48 : 1);if(this.speed>max)this.body.setLinvel({x:vel.x*.985,y:vel.y,z:vel.z*.985},true);
 const angular=this.body.angvel();this.body.setAngvel({x:angular.x,y:angular.y+input.steer*.08*Math.min(1,Math.abs(this.speed)/12),z:angular.z},true);
 this.rpm=850+Math.abs(this.speed)*85+throttle*900;this.group.position.set(t.x,t.y,t.z);this.group.quaternion.copy(q);
 }
}
