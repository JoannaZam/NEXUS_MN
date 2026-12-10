import { addArena } from './WorldGeometry.js';
import { showToast } from '../ui/HUD.js';
export class NexusSurvival{
 constructor(scene,player){this.scene=scene;this.player=player;this.group=addArena(scene,{size:48,color:0x28234c});this.title='NEXUS SURVIVAL';this.elapsed=0;showToast('Arena final: supera tres estaciones matemáticas.');}
 update(dt){this.elapsed+=dt;}
 getHUD(){return{time:`${this.elapsed.toFixed(1)} s`,position:'Arena final'};}
 dispose(){this.scene.remove(this.group);}
}
