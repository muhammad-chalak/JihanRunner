export type InputState={throttle:number;brake:number;steer:number;handbrake:boolean;lowRange:boolean;camera:number};
export class InputSystem{
 state:InputState={throttle:0,brake:0,steer:0,handbrake:false,lowRange:false,camera:0};
 private keys=new Set<string>();
 constructor(){window.addEventListener("keydown",e=>{this.keys.add(e.code);if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();if(e.code==="KeyC")this.state.camera=(this.state.camera+1)%3;if(e.code==="KeyL")this.state.lowRange=!this.state.lowRange;});
 window.addEventListener("keyup",e=>this.keys.delete(e.code));}
 setTouch(key:string,on:boolean){if(on)this.keys.add(key);else this.keys.delete(key);}
 update(){const k=this.keys;this.state.throttle=+(k.has("KeyW")||k.has("ArrowUp"));this.state.brake=+(k.has("KeyS")||k.has("ArrowDown"));this.state.steer=(+(k.has("KeyD")||k.has("ArrowRight")))-(+(k.has("KeyA")||k.has("ArrowLeft")));this.state.handbrake=k.has("Space");}
}
