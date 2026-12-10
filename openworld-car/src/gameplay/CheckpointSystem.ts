import * as THREE from 'three';

export class CheckpointSystem {
  private scene: THREE.Scene;
  private markerGroup: THREE.Group;
  private ringMesh: THREE.Mesh;
  private beaconMesh: THREE.Mesh;

  private currentPos = new THREE.Vector3();
  private readonly triggerRadius = 6.5;
  private score = 0;
  private elapsedSeconds = 0;
  private active = false;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.markerGroup = new THREE.Group();

    const ringGeo = new THREE.TorusGeometry(4.5, 0.35, 12, 32);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85
    });
    this.ringMesh = new THREE.Mesh(ringGeo, ringMat);
    this.ringMesh.position.y = 0.4;
    this.markerGroup.add(this.ringMesh);

    const beaconGeo = new THREE.CylinderGeometry(0.4, 0.4, 24, 12, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide
    });
    this.beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    this.beaconMesh.position.y = 12;
    this.markerGroup.add(this.beaconMesh);

    this.scene.add(this.markerGroup);
  }

  public spawnNear(playerPos: THREE.Vector3): void {
    // Вибираємо наступну точку на відстані 85–140 м попереду/збоку
    const angle = (Math.random() - 0.5) * Math.PI * 1.1;
    const distance = 90 + Math.random() * 50;

    // Вирівнюємо до найближчої осі дороги (x=0 або z=0 з кроком 100 м)
    let targetX = playerPos.x + Math.sin(angle) * distance;
    let targetZ = playerPos.z + Math.cos(angle) * distance;

    if (Math.random() > 0.5) {
      targetX = Math.round(targetX / 100) * 100;
    } else {
      targetZ = Math.round(targetZ / 100) * 100;
    }

    this.currentPos.set(targetX, 0, targetZ);
    this.markerGroup.position.copy(this.currentPos);
    this.active = true;
  }

  public update(dt: number, playerPos: THREE.Vector3): void {
    this.elapsedSeconds += dt;

    if (!this.active) {
      this.spawnNear(playerPos);
      return;
    }

    // Легка анімація кільця
    this.ringMesh.rotation.z += dt * 1.5;

    const dx = playerPos.x - this.currentPos.x;
    const dz = playerPos.z - this.currentPos.z;
    const distSq = dx * dx + dz * dz;

    if (distSq <= this.triggerRadius * this.triggerRadius) {
      this.score += 1;
      this.spawnNear(playerPos);
    }
  }

  public getScore(): number {
    return this.score;
  }

  public getElapsedSeconds(): number {
    return this.elapsedSeconds;
  }

  public getDistanceToTarget(playerPos: THREE.Vector3): number {
    return Math.round(Math.hypot(playerPos.x - this.currentPos.x, playerPos.z - this.currentPos.z));
  }
}