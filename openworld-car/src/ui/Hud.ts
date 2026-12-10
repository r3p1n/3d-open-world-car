export class Hud {
  private container: HTMLElement;

  constructor() {
    this.container = document.getElementById('hud')!;
  }

  public update(speedKmh: number): void {
    this.container.innerHTML = `
      <div style="font-size: 28px; font-weight: bold;">${speedKmh} <span style="font-size: 14px;">км/год</span></div>
      <div style="font-size: 12px; opacity: 0.75; margin-top: 4px;">WASD — рух | Space — ручник | R — скинути</div>
    `;
  }
}