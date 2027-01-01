import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
export class CameraRig{
 constructor(private camera:THREE.PerspectiveCamera){}
 update(body:RAPIER.RigidBody,mode:number,dt:number){const p=body.translation(),r=body.rotation();const q=new THREE.Quaternion(r.x,r.y,r.z,r.w);const target=new THREE.Vector3(p.x,p.y+.9,p.z);let offset:THREE.Vector3;
 if(mode===1)offset=new THREE.Vector3(0,2.3,-5.2).applyQuaternion(q);else if(mode===2)offset=new THREE.Vector3(0,1.55,.35).applyQuaternion(q);else offset=new THREE.Vector3(0,4.8,-9.5).applyQuaternion(q);
 const desired=target.clone().add(offset);this.camera.position.lerp(desired,1-Math.exp(-5*dt));this.camera.lookAt(target.clone().add(new THREE.Vector3(0,mode===2 ? .1 : .25,mode===2?5:0).applyQuaternion(q)));}
}
