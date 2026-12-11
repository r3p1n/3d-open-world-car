export class InputManager {
  private keys = new Set<string>();
  private muteJustPressed = false;
  private muteHeld = false;
  private pauseJustPressed = false;
  private pauseHeld = false;

  constructor() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);

    if (e.code === 'KeyM' && !this.muteHeld) {
      this.muteJustPressed = true;
      this.muteHeld = true;
    }

    if ((e.code === 'Escape' || e.code === 'KeyP') && !this.pauseHeld) {
      this.pauseJustPressed = true;
      this.pauseHeld = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);

    if (e.code === 'KeyM') {
      this.muteHeld = false;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      this.pauseHeld = false;
    }
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.muteHeld = false;
    this.pauseHeld = false;
  };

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

  public consumeMuteToggle(): boolean {
    if (this.muteJustPressed) {
      this.muteJustPressed = false;
      return true;
    }
    return false;
  }

  public consumePauseToggle(): boolean {
    if (this.pauseJustPressed) {
      this.pauseJustPressed = false;
      return true;
    }
    return false;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}