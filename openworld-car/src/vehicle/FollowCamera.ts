import * as THREE from 'three';
import { Vehicle } from './Vehicle';

export class FollowCamera {
  private camera: THREE.PerspectiveCamera;
  private currentPosition = new THREE.Vector3();
  private currentLookAt = new THREE.Vector3();

  // Зміщення камери відносно авто: 3.4м вгору, 8.5м позаду (-Z)
  private readonly idealOffset = new THREE.Vector3(0, 3.4, -8.5);
  private readonly idealLookAtOffset = new THREE.Vector3(0, 1.2, 4.0);

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
  }

  public update(dt: number, vehicle: Vehicle): void {
    const carPos = vehicle.getPosition();
    const carQuat = vehicle.getQuaternion();

    // Ігноруємо нахили кузова по X та Z (підстрибування на купинах),
    // беремо лише поворот навколо вертикальної осі Y, щоб камеру не «трусило»
    const euler = new THREE.Euler().setFromQuaternion(carQuat, 'YXZ');
    const yawQuat = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      euler.y
    );

    const targetPos = this.idealOffset.clone().applyQuaternion(yawQuat).add(carPos);
    const targetLookAt = this.idealLookAtOffset.clone().applyQuaternion(yawQuat).add(carPos);

    // Плавна інтерполяція (damping)
    const posLerp = 1 - Math.exp(-8 * dt);
    const lookLerp = 1 - Math.exp(-14 * dt);

    this.currentPosition.lerp(targetPos, posLerp);
    this.currentLookAt.lerp(targetLookAt, lookLerp);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }
}