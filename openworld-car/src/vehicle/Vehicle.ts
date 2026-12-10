import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { InputManager } from '../core/InputManager';

export class Vehicle {
  private scene: THREE.Scene;
  private physicsWorld: RAPIER.World;
  public chassisBody!: RAPIER.RigidBody;
  private controller!: RAPIER.DynamicRayCastVehicleController;

  private chassisMesh!: THREE.Group;
  private wheelMeshes: THREE.Mesh[] = [];

  // Налаштування фізики авто
  private readonly maxEngineForce = 2400;
  private readonly maxBrakeForce = 65;
  private readonly maxSteerAngle = 0.52; // ~30 градусів
  private currentSteer = 0;

  // Геометрія підвіски
  private readonly wheelRadius = 0.4;
  private readonly wheelWidth = 0.28;
  private readonly suspensionRestLength = 0.35;

  constructor(
    scene: THREE.Scene,
    physicsWorld: RAPIER.World,
    spawnPos = new THREE.Vector3(0, 2, 0)
  ) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.initPhysics(spawnPos);
    this.initVisuals();
  }

  private initPhysics(spawnPos: THREE.Vector3): void {
    // 1. Тверде тіло кузова
    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawnPos.x, spawnPos.y, spawnPos.z)
      .setLinearDamping(0.1)
      .setAngularDamping(0.5);

    this.chassisBody = this.physicsWorld.createRigidBody(bodyDesc);

    // Колайдер кузова (напіврозміри: ширина 1.0, висота 0.4, довжина 2.2)
    // Трохи зміщуємо центр мас вниз для стійкості в поворотах
    const colliderDesc = RAPIER.ColliderDesc.cuboid(0.95, 0.38, 2.1)
      .setDensity(150)
      .setFriction(0.5);

    this.physicsWorld.createCollider(colliderDesc, this.chassisBody);

    // 2. Raycast-контролер автомобіля
    this.controller = this.physicsWorld.createVehicleController(this.chassisBody);

    // Осі автомобіля у Rapier:
    // indexUpAxis = 1 (Y вгору), indexForwardAxis = 2 (Z вперед)
    this.controller.indexUpAxis = 1;
    this.controller.setIndexForwardAxis = 2;

    const wheelDirection = { x: 0, y: -1, z: 0 };
    const wheelAxle = { x: -1, y: 0, z: 0 };

    // Координати кріплення 4 коліс (передні: +Z, задні: -Z)
    const wheelPositions = [
      { x: 0.9, y: -0.1, z: 1.35 },  // 0: Переднє ліве
      { x: -0.9, y: -0.1, z: 1.35 }, // 1: Переднє праве
      { x: 0.9, y: -0.1, z: -1.35 }, // 2: Заднє ліве
      { x: -0.9, y: -0.1, z: -1.35 } // 3: Заднє праве
    ];

    wheelPositions.forEach((pos, index) => {
      this.controller.addWheel(
        pos,
        wheelDirection,
        wheelAxle,
        this.suspensionRestLength,
        this.wheelRadius
      );

      // Жорсткість та амортизація підвіски
      this.controller.setWheelSuspensionStiffness(index, 32.0);
      this.controller.setWheelMaxSuspensionTravel(index, 0.35);
      this.controller.setWheelSuspensionCompression(index, 4.2);
      this.controller.setWheelSuspensionRelaxation(index, 5.0);
      this.controller.setWheelFrictionSlip(index, index >= 2 ? 1.8 : 2.1); // трохи менше зчеплення ззаду для легкого дрифту
    });
  }

  private initVisuals(): void {
    this.chassisMesh = new THREE.Group();

    // Нижня частина кузова
    const bodyGeo = new THREE.BoxGeometry(1.9, 0.65, 4.2);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      roughness: 0.35,
      metalness: 0.2
    });
    const bodyBox = new THREE.Mesh(bodyGeo, bodyMat);
    bodyBox.castShadow = true;
    bodyBox.receiveShadow = true;
    this.chassisMesh.add(bodyBox);

    // Кабіна (верх)
    const cabinGeo = new THREE.BoxGeometry(1.55, 0.55, 2.1);
    const cabinMat = new THREE.MeshStandardMaterial({
      color: 0x1d3557,
      roughness: 0.15,
      metalness: 0.6
    });
    const cabinBox = new THREE.Mesh(cabinGeo, cabinMat);
    cabinBox.position.set(0, 0.55, -0.25);
    cabinBox.castShadow = true;
    this.chassisMesh.add(cabinBox);

    // Фари (щоб бачити, де перед авто)
    const lightGeo = new THREE.BoxGeometry(0.35, 0.15, 0.1);
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
    const leftLight = new THREE.Mesh(lightGeo, lightMat);
    leftLight.position.set(0.6, 0.05, 2.11);
    const rightLight = leftLight.clone();
    rightLight.position.x = -0.6;
    this.chassisMesh.add(leftLight, rightLight);

    this.scene.add(this.chassisMesh);

    // 4 колеса
    const wheelGeo = new THREE.CylinderGeometry(
      this.wheelRadius,
      this.wheelRadius,
      this.wheelWidth,
      20
    );
    wheelGeo.rotateZ(Math.PI / 2); // Повертаємо циліндр як колесо
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: 0.8
    });

    for (let i = 0; i < 4; i++) {
      const wheelMesh = new THREE.Mesh(wheelGeo, wheelMat);
      wheelMesh.castShadow = true;
      this.scene.add(wheelMesh);
      this.wheelMeshes.push(wheelMesh);
    }
  }

  public update(dt: number, input: InputManager): void {
    // 1. Скидання авто, якщо перевернулося (клавіша R)
    if (input.reset) {
      this.resetPosition();
    }

    // 2. Плавний поворот керма
    const targetSteer = input.steer * this.maxSteerAngle;
    const steerSpeed = 5.0;
    this.currentSteer += (targetSteer - this.currentSteer) * Math.min(1, steerSpeed * dt);

    // Керування передніми колесами (0 і 1)
    this.controller.setWheelSteering(0, this.currentSteer);
    this.controller.setWheelSteering(1, this.currentSteer);

    // 3. Газ, задній хід та гальма
    const forwardSpeed = this.getForwardSpeed();
    let engineForce = 0;
    let brakeForce = 0;

    if (input.throttle > 0) {
      if (forwardSpeed < -1) {
        // Якщо котимося назад — спочатку гальмуємо
        brakeForce = this.maxBrakeForce;
      } else {
        engineForce = this.maxEngineForce * input.throttle;
      }
    } else if (input.brake > 0) {
      if (forwardSpeed > 1) {
        // Якщо їдемо вперед — гальмуємо
        brakeForce = this.maxBrakeForce;
      } else {
        // Інакше їдемо заднім ходом
        engineForce = -this.maxEngineForce * 0.55;
      }
    }

    // Повний привід (AWD) для стабільного старту та контролю
    for (let i = 0; i < 4; i++) {
      this.controller.setWheelEngineForce(i, engineForce);
      this.controller.setWheelBrake(i, brakeForce);
    }

    // Ручне гальмо на задні колеса (Space)
    if (input.handbrake) {
      this.controller.setWheelBrake(2, this.maxBrakeForce * 1.5);
      this.controller.setWheelBrake(3, this.maxBrakeForce * 1.5);
      this.controller.setWheelFrictionSlip(2, 0.85);
      this.controller.setWheelFrictionSlip(3, 0.85);
    } else {
      this.controller.setWheelFrictionSlip(2, 1.8);
      this.controller.setWheelFrictionSlip(3, 1.8);
    }

    // 4. Оновлення фізики контролера
    this.controller.updateVehicle(dt);

    // 5. Синхронізація 3D-моделі з фізичним тілом
    this.syncVisuals();
  }

  private syncVisuals(): void {
    const pos = this.chassisBody.translation();
    const rot = this.chassisBody.rotation();

    this.chassisMesh.position.set(pos.x, pos.y, pos.z);
    this.chassisMesh.quaternion.set(rot.x, rot.y, rot.z, rot.w);

    const chassisQuat = this.chassisMesh.quaternion;
    const chassisPos = this.chassisMesh.position;

    for (let i = 0; i < 4; i++) {
      const connection = this.controller.wheelChassisConnectionPointCs(i);
      const suspensionLen = this.controller.wheelSuspensionLength(i) ?? this.suspensionRestLength;
      const steering = this.controller.wheelSteering(i) ?? 0;
      const rotation = this.controller.wheelRotation(i) ?? 0;

      if (!connection) continue;

      // Позиція колеса відносно кузова з урахуванням стиснення підвіски
      const localWheelPos = new THREE.Vector3(
        connection.x,
        connection.y - suspensionLen,
        connection.z
      );
      localWheelPos.applyQuaternion(chassisQuat).add(chassisPos);
      this.wheelMeshes[i].position.copy(localWheelPos);

      // Обертання колеса: орієнтація кузова * кут повороту керма * обертання навколо осі
      const steerQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), steering);
      const spinQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rotation);

      this.wheelMeshes[i].quaternion
        .copy(chassisQuat)
        .multiply(steerQuat)
        .multiply(spinQuat);
    }
  }

  public resetPosition(): void {
    const pos = this.chassisBody.translation();
    this.chassisBody.setTranslation({ x: pos.x, y: pos.y + 2.5, z: pos.z }, true);
    this.chassisBody.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    this.chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  public getPosition(): THREE.Vector3 {
    const t = this.chassisBody.translation();
    return new THREE.Vector3(t.x, t.y, t.z);
  }

  public getQuaternion(): THREE.Quaternion {
    const r = this.chassisBody.rotation();
    return new THREE.Quaternion(r.x, r.y, r.z, r.w);
  }

  /** Проєкція швидкості вздовж осі руху авто (м/с) */
  private getForwardSpeed(): number {
    const v = this.chassisBody.linvel();
    const velVec = new THREE.Vector3(v.x, v.y, v.z);
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(this.getQuaternion());
    return velVec.dot(forward);
  }

  public getSpeedMs(): number {
    const v = this.chassisBody.linvel();
    return Math.hypot(v.x, v.y, v.z);
  }

  public getSpeedKmh(): number {
    return Math.round(this.getSpeedMs() * 3.6);
  }
}