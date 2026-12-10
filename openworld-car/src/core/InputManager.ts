export class InputManager {
  private keys = new Set<string>();

  constructor() {
    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  public isPressed(code: string): boolean {
    return this.keys.has(code);
  }

  public get throttle(): number {
    return this.isPressed('KeyW') || this.isPressed('ArrowUp') ? 1 : 0;
  }

  public get brake(): number {
    return this.isPressed('KeyS') || this.isPressed('ArrowDown') ? 1 : 0;
  }

  public get steer(): number {
    const left = this.isPressed('KeyA') || this.isPressed('ArrowLeft') ? 1 : 0;
    const right = this.isPressed('KeyD') || this.isPressed('ArrowRight') ? 1 : 0;
    return left - right;
  }

  public get handbrake(): boolean {
    return this.isPressed('Space');
  }

  public get reset(): boolean {
    return this.isPressed('KeyR');
  }
}