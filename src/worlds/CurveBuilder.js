import * as THREE from 'three';
import { addArena } from './WorldGeometry.js';
import { integrate } from '../mathematics/integrations.js';
import { showToast } from '../ui/HUD.js';
export class CurveBuilder{
 constructor(scene,player){this.scene=scene;this.player=player;this.group=addArena(scene,{size:50,color:0x192849});this.title='CURVE BUILDER';this.elapsed=0;
  const axes=new THREE.AxesHelper(8);axes.position.set(-8,.08,-8);this.group.add(axes);
  this.curve=new THREE.Group();this.group.add(this.curve);this.drawCurve();
 }
 drawCurve(){const pts=[];for(let i=0;i<=100;i++){const x=i/100*12;const y=1.4+Math.sin(x*.55)*1.2+Math.max(0,Math.sin(x*.2))*.8;pts.push(new THREE.Vector3(x-6,y,-5));}
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x68f1d8}));this.curve.add(line);
  const floorPts=[new THREE.Vector3(-6,.1,-5),...pts,new THREE.Vector3(6,.1,-5)];const geo=new THREE.BufferGeometry().setFromPoints(floorPts);const shape=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial());shape.visible=false;this.curve.add(shape);
 }
 calculate(method='trapezoid',n=8){const f=x=>1.4+Math.sin(x*.55)*1.2+Math.max(0,Math.sin(x*.2))*.8;const r=integrate(f,0,12,n,method);showToast(`${r.label}: área ≈ ${r.value.toFixed(4)} u²`);return r;}
 update(dt){this.elapsed+=dt;}
 getHUD(){return{time:`${this.elapsed.toFixed(1)} s`,position:'Curva 01'};}
 dispose(){this.scene.remove(this.group);}
}
