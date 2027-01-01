export type VehicleConfig = {
  id:string; name:string; subtitle:string; mass:number; engineForce:number; brakeForce:number;
  maxSpeed:number; wheelRadius:number; suspensionRest:number; spring:number; damper:number;
  grip:number; steering:number; color:string; torqueBias:number;
};
export const VEHICLES: VehicleConfig[] = [
 {id:"wrangler",name:"JEEP WRANGLER RUBICON",subtitle:"SHORT-WHEELBASE TRAIL SPECIALIST",mass:2050,engineForce:6900,brakeForce:9000,maxSpeed:28,wheelRadius:.43,suspensionRest:.48,spring:31000,damper:4200,grip:1.12,steering:.52,color:"#c5c9b7",torqueBias:.5},
 {id:"lc79",name:"TOYOTA LAND CRUISER 79",subtitle:"HEAVY-DUTY 4X4 PICKUP",mass:2450,engineForce:7600,brakeForce:10000,maxSpeed:27,wheelRadius:.46,suspensionRest:.5,spring:36000,damper:4800,grip:1.05,steering:.43,color:"#7b8d74",torqueBias:.52},
 {id:"lc300",name:"TOYOTA LAND CRUISER 300",subtitle:"LUXURY FULL-SIZE OFF-ROADER",mass:2650,engineForce:8200,brakeForce:11000,maxSpeed:30,wheelRadius:.45,suspensionRest:.46,spring:39000,damper:5000,grip:1.08,steering:.42,color:"#a9aaa5",torqueBias:.5},
 {id:"patrol-y61",name:"NISSAN PATROL Y61 · 2002",subtitle:"SOLID-AXLE CLASSIC",mass:2380,engineForce:7200,brakeForce:9800,maxSpeed:27,wheelRadius:.45,suspensionRest:.5,spring:34000,damper:4600,grip:1.1,steering:.45,color:"#a2a69a",torqueBias:.5},
 {id:"patrol-modern",name:"NISSAN PATROL · MODERN",subtitle:"FULL-SIZE ALL-TERRAIN SUV",mass:2750,engineForce:8500,brakeForce:11500,maxSpeed:30,wheelRadius:.46,suspensionRest:.47,spring:40000,damper:5200,grip:1.04,steering:.4,color:"#8d9694",torqueBias:.5},
 {id:"raptor",name:"FORD F-150 RAPTOR",subtitle:"HIGH-PERFORMANCE DESERT 4X4",mass:2850,engineForce:9600,brakeForce:12000,maxSpeed:34,wheelRadius:.49,suspensionRest:.56,spring:43000,damper:5600,grip:1.16,steering:.48,color:"#9d563b",torqueBias:.5}
];
