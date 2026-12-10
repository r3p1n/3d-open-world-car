import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { WorldChunk, type ChunkData } from './WorldChunk';

export class ChunkManager {
  private scene: THREE.Scene;
  private physicsWorld: RAPIER.World;
  private readonly viewRadius: number;

  private chunks = new Map<string, ChunkData>();
  private lastChunkX = Number.NaN;
  private lastChunkZ = Number.NaN;

  constructor(
    scene: THREE.Scene,
    physicsWorld: RAPIER.World,
    viewRadius = 1
  ) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.viewRadius = viewRadius;
    this.setupLighting();
  }

  private setupLighting(): void {
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3a5a40, 0.85);
    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.3);
    dirLight.position.set(80, 120, 60);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 350;

    const d = 110;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;

    this.scene.add(dirLight);
  }

  public update(playerPos: THREE.Vector3): void {
    const size = WorldChunk.SIZE;
    const cx = Math.floor((playerPos.x + size / 2) / size);
    const cz = Math.floor((playerPos.z + size / 2) / size);

    if (cx === this.lastChunkX && cz === this.lastChunkZ) {
      return;
    }

    this.lastChunkX = cx;
    this.lastChunkZ = cz;

    const neededKeys = new Set<string>();

    // Створюємо нові чанки в радіусі огляду
    for (let dx = -this.viewRadius; dx <= this.viewRadius; dx++) {
      for (let dz = -this.viewRadius; dz <= this.viewRadius; dz++) {
        const targetX = cx + dx;
        const targetZ = cz + dz;
        const key = `${targetX},${targetZ}`;
        neededKeys.add(key);

        if (!this.chunks.has(key)) {
          const chunk = WorldChunk.build(targetX, targetZ, this.physicsWorld);
          this.chunks.set(key, chunk);
          this.scene.add(chunk.group);
        }
      }
    }

    // Видаляємо далекі чанки
    for (const [key, chunk] of this.chunks.entries()) {
      if (!neededKeys.has(key)) {
        WorldChunk.dispose(chunk, this.scene, this.physicsWorld);
        this.chunks.delete(key);
      }
    }
  }

  public getActiveChunkCount(): number {
    return this.chunks.size;
  }
}