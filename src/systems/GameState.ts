import { bus } from '@/core/EventBus';

export interface ChapterSnapshot {
  levelId: string;
  coins: number;
  score: number;
}

/**
 * Run state that must survive a scene restart: lives, coins, score, and
 * chapter-start snapshots for anti-farming retry restoration.
 */
export class GameState {
  lives = 3;
  /** Coins collected across the whole run (shown in the HUD). */
  coins = 0;
  score = 0;
  /** Coins collected in the current level attempt (saved as the level best). */
  levelCoins = 0;
  currentLevelId = '';
  /** Deaths in the current chapter (triggers auto-hint at 2 deaths). */
  chapterDeaths = 0;
  lastFailureCause = '';

  private chapterSnapshot: ChapterSnapshot | null = null;

  startRun(levelId: string): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.chapterDeaths = 0;
    this.lastFailureCause = '';
    this.chapterSnapshot = null;
    this.startLevel(levelId);
  }

  /**
   * Enter a level. If `levelId` differs from the snapshot, captures a fresh
   * baseline; if retrying the same level, restores baseline coins/score so
   * players cannot farm points across retries.
   */
  startLevel(levelId: string): void {
    if (this.chapterSnapshot && this.chapterSnapshot.levelId === levelId) {
      this.coins = this.chapterSnapshot.coins;
      this.score = this.chapterSnapshot.score;
      this.levelCoins = 0;
      this.currentLevelId = levelId;
      bus.emit('coins:changed', { coins: this.coins });
      bus.emit('score:changed', { score: this.score });
      return;
    }

    this.currentLevelId = levelId;
    this.levelCoins = 0;
    this.chapterDeaths = 0;
    this.lastFailureCause = '';
    this.chapterSnapshot = {
      levelId,
      coins: this.coins,
      score: this.score,
    };
  }

  /** Commit chapter completion so the next chapter starts from the new totals. */
  commitChapterComplete(): void {
    this.chapterSnapshot = null;
    this.chapterDeaths = 0;
    this.lastFailureCause = '';
  }

  addCoin(): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(10);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  /** Record a death/life loss. Returns true when the player still has lives left. */
  loseLife(cause = ''): boolean {
    this.lives = Math.max(0, this.lives - 1);
    if (cause) this.lastFailureCause = cause;
    this.chapterDeaths += 1;
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  reset(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.currentLevelId = '';
    this.chapterDeaths = 0;
    this.lastFailureCause = '';
    this.chapterSnapshot = null;
  }
}

export const gameState = new GameState();
