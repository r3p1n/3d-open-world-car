import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

export interface ChunkData {
  key: string;
  cx: number;
  cz: number;
  group: THREE.Group;
  colliders: RAPIER.Collider[];
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

export class WorldChunk {
  public static readonly SIZE = 100;

  // Детермінований генератор псевдовипадкових чисел за координатами чанку
  private static hash2D(x: number, z: number, seed = 0): number {
    let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  public static build(
    cx: number,
    cz: number,
    physicsWorld: RAPIER.World
  ): ChunkData {
    const size = WorldChunk.SIZE;
    const half = size / 2;
    const worldX = cx * size;
    const worldZ = cz * size;
    const key = `${cx},${cz}`;

    const group = new THREE.Group();
    group.position.set(worldX, 0, worldZ);

    const colliders: RAPIER.Collider[] = [];
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    // 1. Земля чанку (візуал + колайдер)
    const groundGeo = new THREE.PlaneGeometry(size, size);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x3a5a40,
      roughness: 0.9
    });
    geometries.push(groundGeo);
    materials.push(groundMat);

    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    group.add(groundMesh);

    const groundCollider = physicsWorld.createCollider(
      RAPIER.ColliderDesc.cuboid(half, 0.1, half)
        .setTranslation(worldX, -0.1, worldZ)
        .setFriction(0.85)
    );
    colliders.push(groundCollider);

    // 2. Дороги вздовж осей чанків (створюють сітку вулиць і перехресть)
    const roadWidth = 12;
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x2b2d30,
      roughness: 0.75
    });
    materials.push(roadMat);

    // Дорога вздовж осі Z (проходить через x = 0 у локальних координатах чанку)
    const roadZGeo = new THREE.PlaneGeometry(roadWidth, size);
    geometries.push(roadZGeo);
    const roadZMesh = new THREE.Mesh(roadZGeo, roadMat);
    roadZMesh.rotation.x = -Math.PI / 2;
    roadZMesh.position.y = 0.01;
    roadZMesh.receiveShadow = true;
    group.add(roadZMesh);

    // Дорога вздовж осі X (проходить через z = 0 у локальних координатах чанку)
    const roadXGeo = new THREE.PlaneGeometry(size, roadWidth);
    geometries.push(roadXGeo);
    const roadXMesh = new THREE.Mesh(roadXGeo, roadMat);
    roadXMesh.rotation.x = -Math.PI / 2;
    roadXMesh.position.y = 0.015;
    roadXMesh.receiveShadow = true;
    group.add(roadXMesh);

    // Осьова розмітка на дорозі Z
    const lineGeo = new THREE.PlaneGeometry(0.25, 6);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xe9c46a });
    geometries.push(lineGeo);
    materials.push(lineMat);

    for (let z = -half + 10; z < half; z += 16) {
      // Пропускаємо перехрестя
      if (Math.abs(z) < roadWidth * 0.7) continue;
      const dash = new THREE.Mesh(lineGeo, lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.02, z);
      group.add(dash);
    }

    // 3. Трамплін на кожному другому чанку збоку від дороги
    const rampSeed = this.hash2D(cx, cz, 11);
    if (rampSeed > 0.45 && !(cx === 0 && cz === 0)) {
      const rampGeo = new THREE.BoxGeometry(8, 0.5, 12);
      const rampMat = new THREE.MeshStandardMaterial({ color: 0xf4a261 });
      geometries.push(rampGeo);
      materials.push(rampMat);

      const rampMesh = new THREE.Mesh(rampGeo, rampMat);
      rampMesh.position.set(22, 1.2, 0);
      rampMesh.rotation.x = -0.2;
      rampMesh.castShadow = true;
      rampMesh.receiveShadow = true;
      group.add(rampMesh);

      const rampQuat = new THREE.Quaternion().setFromEuler(rampMesh.rotation);
      const rampCollider = physicsWorld.createCollider(
        RAPIER.ColliderDesc.cuboid(4, 0.25, 6)
          .setTranslation(worldX + 22, 1.2, worldZ)
          .setRotation({ x: rampQuat.x, y: rampQuat.y, z: rampQuat.z, w: rampQuat.w })
      );
      colliders.push(rampCollider);
    }

    // 4. InstancedMesh для стовпчиків/дерев поза межами дороги
    const treeCount = 18;
    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 4, 8);
    trunkGeo.translate(0, 2, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6c584c, roughness: 0.9 });
    geometries.push(trunkGeo);
    materials.push(trunkMat);

    const trunksInstanced = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    trunksInstanced.castShadow = true;
    trunksInstanced.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let placed = 0;
    let attempts = 0;

    while (placed < treeCount && attempts < 120) {
      attempts++;
      const rx = (this.hash2D(cx, cz, attempts * 3 + 1) - 0.5) * (size - 10);
      const rz = (this.hash2D(cx, cz, attempts * 3 + 2) - 0.5) * (size - 10);

      // Не ставимо на дороги та на старті (0, 0)
      const onRoadX = Math.abs(rz) < roadWidth * 0.85;
      const onRoadZ = Math.abs(rx) < roadWidth * 0.85;
      const nearStart = cx === 0 && cz === 0 && Math.hypot(rx, rz) < 15;

      if (onRoadX || onRoadZ || nearStart) continue;

      const scale = 0.75 + this.hash2D(cx, cz, attempts * 7) * 0.7;
      dummy.position.set(rx, 0, rz);
      dummy.rotation.y = this.hash2D(cx, cz, attempts * 13) * Math.PI * 2;
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      trunksInstanced.setMatrixAt(placed, dummy.matrix);

      // Фізичний циліндр для зіткнення з об'єктом
      const pillarCollider = physicsWorld.createCollider(
        RAPIER.ColliderDesc.cylinder(2 * scale, 0.4 * scale)
          .setTranslation(worldX + rx, 2 * scale, worldZ + rz)
      );
      colliders.push(pillarCollider);

      placed++;
    }

    trunksInstanced.count = placed;
    trunksInstanced.instanceMatrix.needsUpdate = true;
    group.add(trunksInstanced);

    return {
      key,
      cx,
      cz,
      group,
      colliders,
      geometries,
      materials
    };
  }

  public static dispose(
    chunk: ChunkData,
    scene: THREE.Scene,
    physicsWorld: RAPIER.World
  ): void {
    scene.remove(chunk.group);

    for (const collider of chunk.colliders) {
      physicsWorld.removeCollider(collider, true);
    }

    for (const geo of chunk.geometries) {
      geo.dispose();
    }

    for (const mat of chunk.materials) {
      mat.dispose();
    }
  }
}