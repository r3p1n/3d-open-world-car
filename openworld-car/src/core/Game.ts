import * as THREE from 'three';
import { InputManager } from './InputManager';
import { PhysicsWorld } from './PhysicsWorld';
import { TestArena } from '../world/TestArena';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private input: InputManager;
  private physics: PhysicsWorld;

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
    this.scene.fog = new THREE.Fog(0x87ceeb, 80, 260);

    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      500
    );
    this.camera.position.set(0, 5, 12);
    this.camera.lookAt(0, 0, 0);

    this.input = new InputManager();
    this.physics = new PhysicsWorld();

    window.addEventListener('resize', () => this.onResize());
  }

  public async start(): Promise<void> {
    await this.physics.init();
    new TestArena(this.scene, this.physics.world);

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  private loop(currentTime: number): void {
    const frameTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
    this.lastTime = currentTime;
    this.accumulator += frameTime;

    // Фіксований крок фізики незалежно від герцовки монітора
    while (this.accumulator >= this.fixedTimeStep) {
      this.physics.step(this.fixedTimeStep);
      this.accumulator -= this.fixedTimeStep;
    }

    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame((t) => this.loop(t));
  }

  private onResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}