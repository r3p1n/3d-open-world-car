import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

export class TestArena {
  constructor(scene: THREE.Scene, physicsWorld: RAPIER.World) {
    // Освітлення
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(50, 100, 50);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    scene.add(dirLight);

    // Сітка та земля (візуал)
    const groundGeo = new THREE.PlaneGeometry(500, 500);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x2b2d30 });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const grid = new THREE.GridHelper(500, 100, 0x555555, 0x3a3a3a);
    grid.position.y = 0.01;
    scene.add(grid);

    // Земля (фізичний колайдер)
    const groundColliderDesc = RAPIER.ColliderDesc.cuboid(250, 0.1, 250)
      .setTranslation(0, -0.1, 0);
    physicsWorld.createCollider(groundColliderDesc);

    // Додайте в кінець конструктора TestArena:
    const rampGeo = new THREE.BoxGeometry(8, 0.5, 14);
    const rampMat = new THREE.MeshStandardMaterial({ color: 0xf4a261 });
    const rampMesh = new THREE.Mesh(rampGeo, rampMat);
    rampMesh.position.set(0, 1.4, 35);
    rampMesh.rotation.x = -0.22; // нахил для заїзду
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    scene.add(rampMesh);

    const rampQuat = new THREE.Quaternion().setFromEuler(rampMesh.rotation);
    const rampCollider = RAPIER.ColliderDesc.cuboid(4, 0.25, 7)
    .setTranslation(0, 1.4, 35)
    .setRotation({ x: rampQuat.x, y: rampQuat.y, z: rampQuat.z, w: rampQuat.w });
    physicsWorld.createCollider(rampCollider);
  }
}