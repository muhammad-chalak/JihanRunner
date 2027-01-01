import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
export type Surface="dirt"|"mud"|"snow"|"rock"|"water";
export class TerrainSystem{
 readonly size=420; readonly segments=150; mesh!:THREE.Mesh; surfaceAt:(x:number,z:number)=>Surface;
 constructor(private scene:THREE.Scene,private world:RAPIER.World){this.surfaceAt=(x,z)=>{const m=Math.sin(x*.045+Math.sin(z*.025))*Math.cos(z*.052);if(z>34&&z<57&&x>-26&&x<22)return "water";if(m>.64&&z<-30)return "snow";if(Math.sin(x*.11)*Math.cos(z*.09)>.65)return "rock";if(Math.cos(x*.07+z*.04)>.68)return "mud";return "dirt";};}
 height(x:number,z:number){const ridge=Math.sin(x*.025)*Math.cos(z*.021)*10+Math.sin((x+z)*.045)*3.2;const hills=Math.sin(x*.075+1.3)*Math.cos(z*.065)*2.3;const valley=-Math.exp(-Math.pow((z-44)/11,2))*2;return ridge+hills+valley;}
 build(){const n=this.segments,step=this.size/n,positions:number[]=[],indices:number[]=[];for(let iz=0;iz<=n;iz++)for(let ix=0;ix<=n;ix++){const x=(ix/n-.5)*this.size,z=(iz/n-.5)*this.size;positions.push(x,this.height(x,z),z);}
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){const a=z*(n+1)+x,b=a+1,c=a+n+1,d=c+1;indices.push(a,c,b,b,c,d);}
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
 const colors:number[]=[];for(let i=0;i<positions.length;i+=3){const s=this.surfaceAt(positions[i],positions[i+2]);const col=new THREE.Color(s==="snow"?"#d4d9d6":s==="rock"?"#666b65":s==="mud"?"#514438":s==="water"?"#355e65":"#536348");colors.push(col.r,col.g,col.b);}geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
 this.mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98}));this.mesh.receiveShadow=true;this.scene.add(this.mesh);
 const verts=new Float32Array(positions);const inds=new Uint32Array(indices);this.world.createCollider(RAPIER.ColliderDesc.trimesh(verts,inds).setFriction(1.1));
 this.addWater();this.addTrees();this.addRocks();}
 private addWater(){const water=new THREE.Mesh(new THREE.PlaneGeometry(44,18),new THREE.MeshStandardMaterial({color:"#477c88",roughness:.25,metalness:.12,transparent:true,opacity:.82}));water.rotation.x=-Math.PI/2;water.position.set(0,this.height(0,44)+.16,44);this.scene.add(water);}
 private addTrees(){const trunkMat=new THREE.MeshStandardMaterial({color:"#4b3929"}),leafMat=new THREE.MeshStandardMaterial({color:"#263f2e",roughness:1});for(let i=0;i<260;i++){const x=Math.sin(i*91.7)*175,z=Math.cos(i*37.3)*175;if(Math.abs(x)<18&&z>30&&z<60)continue;const h=this.height(x,z);const g=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,2.2,6),trunkMat);trunk.position.y=1.1;g.add(trunk);for(let j=0;j<3;j++){const cone=new THREE.Mesh(new THREE.ConeGeometry(1.15-j*.22,2.3,7),leafMat);cone.position.y=2.3+j*.78;g.add(cone);}g.position.set(x,h,z);g.scale.setScalar(.8+(i%5)*.12);this.scene.add(g);}}
 private addRocks(){const mat=new THREE.MeshStandardMaterial({color:"#64665f",roughness:1});for(let i=0;i<90;i++){const x=Math.sin(i*12.7)*100,z=Math.cos(i*6.1)*130;if(Math.abs(x)<8&&z>30&&z<60)continue;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.7+(i%4)*.25,0),mat);rock.position.set(x,this.height(x,z)+.35,z);rock.scale.set(1.5,.8,1.1);rock.rotation.set(i*.4,i*.7,i*.2);rock.castShadow=true;this.scene.add(rock);this.world.createCollider(RAPIER.ColliderDesc.ball(.75+(i%4)*.2).setTranslation(x,this.height(x,z)+.35,z).setFriction(1.3));}}
}
