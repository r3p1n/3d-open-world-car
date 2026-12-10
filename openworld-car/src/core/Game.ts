import * as THREE from 'three';
import { InputManager } from './InputManager';
import { PhysicsWorld } from './PhysicsWorld';
import { ChunkManager } from '../world/ChunkManager';
import { Vehicle } from '../vehicle/Vehicle';
import { FollowCamera } from '../vehicle/FollowCamera';
import { Hud } from '../ui/Hud';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private input: InputManager;
  private physics: PhysicsWorld;
  private hud: Hud;

  private chunkManager!: ChunkManager;
  private vehicle!: Vehicle;
  private followCamera!: FollowCamera;

  private lastTime = 0;
  private accumulator = 0;
  private readonly fixedTimeStep = 1 / 60;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 70, 210);

    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      400
    );

    this.input = new InputManager();
    this.physics = new PhysicsWorld();
    this.hud = new Hud();

    window.addEventListener('resize', () => this.onResize());
  }

  public async start(): Promise<void> {
    await this.physics.init();

    this.chunkManager = new ChunkManager(this.scene, this.physics.world, 1);
    this.vehicle = new Vehicle(this.scene, this.physics.world);
    this.followCamera = new FollowCamera(this.camera);

    // Початкове завантаження чанків навколо стартової позиції
    this.chunkManager.update(this.vehicle.getPosition());

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  private loop(currentTime: number): void {
    const frameTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
    this.lastTime = currentTime;
    this.accumulator += frameTime;

    while (this.accumulator >= this.fixedTimeStep) {
      this.vehicle.update(this.fixedTimeStep, this.input);
      this.physics.step(this.fixedTimeStep);
      this.accumulator -= this.fixedTimeStep;
    }

    const carPos = this.vehicle.getPosition();
    this.chunkManager.update(carPos);
    this.followCamera.update(frameTime, this.vehicle);
    this.hud.update(this.vehicle.getSpeedKmh());

    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame((t) => this.loop(t));
  }

  private onResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}