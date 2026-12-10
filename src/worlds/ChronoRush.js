import * as THREE from 'three';
import { addArena } from './WorldGeometry.js';
import { derivativeAt } from '../mathematics/derivatives.js';
import { showToast } from '../ui/HUD.js';
export class ChronoRush{
 constructor(scene,player){
  this.scene=scene;this.player=player;this.group=addArena(scene,{size:70,color:0x202b49});
  this.title='CHRONO RUSH';this.t=0;this.running=false;this.samples=[];this.markKeyWasDown=false;this.markerGroup=new THREE.Group();this.group.add(this.markerGroup);
  const track=new THREE.Mesh(new THREE.BoxGeometry(8,.18,52),new THREE.MeshStandardMaterial({color:0x303c5e,metalness:.25,roughness:.5}));track.position.set(0,.1,-8);track.receiveShadow=true;this.group.add(track);
  for(let x of [-4,4]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.22,.45,52),new THREE.MeshStandardMaterial({color:0x53e9e2,emissive:0x126b78}));rail.position.set(x,.28,-8);this.group.add(rail);}
  this.mover=new THREE.Mesh(new THREE.SphereGeometry(.48,24,18),new THREE.MeshStandardMaterial({color:0xffb347,emissive:0x713300,emissiveIntensity:.8}));this.mover.castShadow=true;this.group.add(this.mover);
  this.mover.position.set(0,.8,17);this.speed=3.5;
 }
 update(dt,keys){if(this.running){this.t+=dt;const z=17-this.speed*this.t;this.mover.position.z=Math.max(-32,z);if(z<=-32){this.running=false;showToast('Recorrido terminado. Revisa tus mediciones.');}}
  const mark=keys.Space;if(mark&&!this.markKeyWasDown&&this.running)this.mark();this.markKeyWasDown=mark;
 }
 start(){this.t=0;this.samples=[];this.running=true;this.mover.position.z=17;this.clearMarkers();showToast('¡En marcha! Presiona ESPACIO para registrar un punto.');}
 mark(){const position=this.speed*this.t;this.samples.push({t:this.t,x:position});const marker=new THREE.Mesh(new THREE.SphereGeometry(.16,14,10),new THREE.MeshBasicMaterial({color:0xff4d68}));marker.position.set(0,.95,this.mover.position.z);this.markerGroup.add(marker);const result=derivativeAt(this.samples,this.samples.length-1);showToast(`Punto ${this.samples.length}: t=${this.t.toFixed(2)} s · v≈${result.value.toFixed(2)} m/s (${result.method})`);}
 clearMarkers(){while(this.markerGroup.children.length)this.markerGroup.remove(this.markerGroup.children[0]);}
 getHUD(){return{time:`${this.t.toFixed(2)} s`,position:`${(this.speed*this.t).toFixed(2)} m`};}
 dispose(){this.scene.remove(this.group);}
}
