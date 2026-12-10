export class Hud {
  private container: HTMLElement;

  constructor() {
    this.container = document.getElementById('hud')!;
  }

  public update(params: {
    speedKmh: number;
    score: number;
    distanceToCheckpoint: number;
    elapsedSeconds: number;
    muted: boolean;
  }): void {
    const mins = Math.floor(params.elapsedSeconds / 60)
      .toString()
      .padStart(2, '0');
    const secs = Math.floor(params.elapsedSeconds % 60)
      .toString()
      .padStart(2, '0');

    this.container.innerHTML = `
      <div style="display: flex; justify-content: space-between; gap: 20px; font-size: 14px; opacity: 0.9;">
        <span>Точок: <b>${params.score}</b></span>
        <span>Ціль: <b>${params.distanceToCheckpoint} м</b></span>
        <span>Час: <b>${mins}:${secs}</b></span>
      </div>
      <div style="font-size: 28px; font-weight: bold; margin-top: 6px;">
        ${params.speedKmh} <span style="font-size: 14px;">км/год</span>
      </div>
      <div style="font-size: 12px; opacity: 0.75; margin-top: 4px;">
        WASD — рух | Space — ручник | R — скинути | M — звук (${params.muted ? 'OFF' : 'ON'})
      </div>
    `;
  }
}