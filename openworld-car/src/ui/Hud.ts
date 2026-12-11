export class Hud {
  private container: HTMLElement;

  constructor() {
    this.container = document.getElementById('hud')!;
  }

  public update(params: {
    speedKmh: number;
    score: number;
    bestScore: number;
    distanceToCheckpoint: number;
    elapsedSeconds: number;
    muted: boolean;
    paused: boolean;
  }): void {
    const mins = Math.floor(params.elapsedSeconds / 60)
      .toString()
      .padStart(2, '0');
    const secs = Math.floor(params.elapsedSeconds % 60)
      .toString()
      .padStart(2, '0');

    const pauseBanner = params.paused
      ? `<div style="margin-bottom: 8px; padding: 6px 10px; background: rgba(230, 57, 70, 0.85); border-radius: 6px; font-size: 14px; font-weight: bold; text-align: center;">ПАУЗА (P / Esc — продовжити)</div>`
      : '';

    this.container.innerHTML = `
      ${pauseBanner}
      <div style="display: flex; justify-content: space-between; gap: 16px; font-size: 13px; opacity: 0.9;">
        <span>Точок: <b>${params.score}</b></span>
        <span>Рекорд: <b>${params.bestScore}</b></span>
        <span>Ціль: <b>${params.distanceToCheckpoint} м</b></span>
        <span>Час: <b>${mins}:${secs}</b></span>
      </div>
      <div style="font-size: 28px; font-weight: bold; margin-top: 6px;">
        ${params.speedKmh} <span style="font-size: 14px;">км/год</span>
      </div>
      <div style="font-size: 11px; opacity: 0.75; margin-top: 4px;">
        WASD — рух | Space — ручник | R — скинути | M — звук (${params.muted ? 'OFF' : 'ON'}) | P — пауза
      </div>
    `;
  }
}