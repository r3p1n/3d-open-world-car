export class EngineSound {
  private ctx: AudioContext | null = null;
  private oscMain: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private muted = false;
  private initialized = false;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = 0.0;

    // Основний тон двигуна (пилкоподібна хвиля дає характерний тембр)
    this.oscMain = this.ctx.createOscillator();
    this.oscMain.type = 'sawtooth';
    this.oscMain.frequency.value = 55;

    // Нижній гармонічний тон для «об’єму»
    this.oscSub = this.ctx.createOscillator();
    this.oscSub.type = 'triangle';
    this.oscSub.frequency.value = 27.5;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    this.oscMain.connect(filter);
    this.oscSub.connect(filter);
    filter.connect(this.gainNode);
    this.gainNode.connect(this.ctx.destination);

    this.oscMain.start();
    this.oscSub.start();
    this.initialized = true;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted && this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public update(speedMs: number, throttle: number): void {
    if (!this.initialized || !this.ctx || !this.oscMain || !this.oscSub || !this.gainNode) {
      return;
    }

    if (this.muted || this.ctx.state !== 'running') {
      this.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      return;
    }

    // Імітація обертів двигуна зі зміною «передач»
    const normalizedSpeed = Math.min(speedMs / 38, 1);
    const gearRatio = (normalizedSpeed * 4) % 1;
    const baseFreq = 48 + normalizedSpeed * 85 + gearRatio * 28 + throttle * 22;

    const targetGain = Math.min(0.08, 0.02 + throttle * 0.045 + normalizedSpeed * 0.02);

    this.oscMain.frequency.setTargetAtTime(baseFreq, this.ctx.currentTime, 0.05);
    this.oscSub.frequency.setTargetAtTime(baseFreq * 0.5, this.ctx.currentTime, 0.05);
    this.gainNode.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.06);
  }
}