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
 private buildVisual(){const c=this.config.color;const bodyMat=new THREE.MeshStandardMaterial({color:c,metalness:.28,roughness:.48});const dark=new THREE.MeshStandardMaterial({color:"#171b18",roughness:.8});const glass=new THREE.MeshStandardMaterial({color:"#1b292b",metalness:.25,roughness:.2});
 const shell=new THREE.Mesh(new THREE.BoxGeometry(2.08,.82,3.75),bodyMat);shell.position.y=.65;shell.castShadow=true;this.group.add(shell);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.82,.8,1.9),bodyMat);cabin.position.set(0,1.38,-.12);cabin.castShadow=true;this.group.add(cabin);
 const windshield=new THREE.Mesh(new THREE.BoxGeometry(1.72,.57,.04),glass);windshield.position.set(0,1.4, .85);this.group.add(windshield);
 for(const x of [-.8,.8])for(const z of [-1.18,1.18]){const tire=new THREE.Mesh(new THREE.CylinderGeometry(this.config.wheelRadius,this.config.wheelRadius,.34,18),dark);tire.rotation.z=Math.PI/2;tire.castShadow=true;tire.position.set(x,-.02,z);this.group.add(tire);this.wheels.push({local:new THREE.Vector3(x,-.12,z),mesh:tire,steer:z>0,radius:this.config.wheelRadius,compression:0});}
 const bumper=new THREE.Mesh(new THREE.BoxGeometry(2.15,.2,.22),dark);bumper.position.set(0,.28,1.94);this.group.add(bumper);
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
