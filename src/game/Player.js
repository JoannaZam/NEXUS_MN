import * as THREE from 'three';
export class Player{
  constructor(scene){
    this.group=new THREE.Group();this.group.position.set(0,0,5);scene.add(this.group);
    const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.85,5,10),new THREE.MeshStandardMaterial({color:0x42d9cb,roughness:.35}));
    body.position.y=1.15;body.castShadow=true;this.group.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.36,20,16),new THREE.MeshStandardMaterial({color:0xffd3a1}));head.position.y=1.95;head.castShadow=true;this.group.add(head);
    const visor=new THREE.Mesh(new THREE.BoxGeometry(.48,.12,.12),new THREE.MeshStandardMaterial({color:0x18264a,metalness:.4,roughness:.2}));visor.position.set(0,2,.29);this.group.add(visor);
    const pack=new THREE.Mesh(new THREE.BoxGeometry(.55,.62,.3),new THREE.MeshStandardMaterial({color:0x7967ff,metalness:.3}));pack.position.set(0,1.2,-.38);this.group.add(pack);
    this.speed=8;this.jumpVelocity=0;this.grounded=true;
  }
  update(dt,keys){
    const dir=new THREE.Vector3();if(keys.KeyW||keys.ArrowUp)dir.z-=1;if(keys.KeyS||keys.ArrowDown)dir.z+=1;if(keys.KeyA||keys.ArrowLeft)dir.x-=1;if(keys.KeyD||keys.ArrowRight)dir.x+=1;
    if(dir.lengthSq()>0){dir.normalize();const boost=keys.ShiftLeft||keys.ShiftRight?1.55:1;this.group.position.addScaledVector(dir,this.speed*boost*dt);this.group.rotation.y=Math.atan2(dir.x,dir.z);}
    this.group.position.x=THREE.MathUtils.clamp(this.group.position.x,-12,12);this.group.position.z=THREE.MathUtils.clamp(this.group.position.z,-18,18);
    if(keys.Space&&this.grounded){this.jumpVelocity=8;this.grounded=false;}
    this.jumpVelocity-=20*dt;this.group.position.y+=this.jumpVelocity*dt;if(this.group.position.y<=0){this.group.position.y=0;this.jumpVelocity=0;this.grounded=true;}
  }
  reset(){this.group.position.set(0,0,5);this.group.rotation.set(0,0,0);this.jumpVelocity=0;this.grounded=true;}
}
