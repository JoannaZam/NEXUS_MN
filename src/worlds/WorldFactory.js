import { ChronoRush } from './ChronoRush.js';
import { CurveBuilder } from './CurveBuilder.js';
import { NexusSurvival } from './NexusSurvival.js';
import { buildHubWorld } from './WorldGeometry.js';
export function createWorld(name,scene,player){
  if(name==='chrono')return new ChronoRush(scene,player);
  if(name==='curve')return new CurveBuilder(scene,player);
  if(name==='survival')return new NexusSurvival(scene,player);
  return buildHubWorld(scene);
}
