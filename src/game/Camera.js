import * as THREE from 'three';
export class CameraRig{
  constructor(camera){this.camera=camera;this.offset=new THREE.Vector3(0,5.2,9.5);this.look=new THREE.Vector3();}
  update(dt,target){const desired=target.position.clone().add(this.offset);this.camera.position.lerp(desired,1-Math.pow(.001,dt));this.look.copy(target.position).add(new THREE.Vector3(0,1.2,-2));this.camera.lookAt(this.look);}
  reset(){this.camera.position.set(0,7,15);}
}
