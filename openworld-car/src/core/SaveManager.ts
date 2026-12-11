export interface SavedGameData {
  bestScore: number;
  muted: boolean;
}

const STORAGE_KEY = 'openworld_car_save_v1';

export class SaveManager {
  private data: SavedGameData = {
    bestScore: 0,
    muted: false
  };

  constructor() {
    this.load();
  }

  public load(): SavedGameData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return this.data;

      const parsed = JSON.parse(raw) as Partial<SavedGameData>;
      this.data = {
        bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? parsed.bestScore : 0,
        muted: typeof parsed.muted === 'boolean' ? parsed.muted : false
      };
    } catch {
      // Ігноруємо помилки доступу до localStorage
    }
    return this.data;
  }

  public save(partial: Partial<SavedGameData>): void {
    this.data = { ...this.data, ...partial };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ігноруємо помилки запису
    }
  }

  public getBestScore(): number {
    return this.data.bestScore;
  }

  public updateBestScore(score: number): number {
    if (score > this.data.bestScore) {
      this.save({ bestScore: score });
    }
    return this.data.bestScore;
  }

  public isMuted(): boolean {
    return this.data.muted;
  }

  public setMuted(muted: boolean): void {
    this.save({ muted });
  }
}