import { bus } from '@/core/EventBus';

/**
 * Run state that must survive a scene restart: lives, coins, score.
 *
 * Kept as a module singleton on purpose — restarting the GameScene (death,
 * retry) should not wipe the run.
 */
class GameState {
  lives = 3;
  /** Coins collected across the whole run (shown in the HUD). */
  coins = 0;
  score = 0;
  /** Coins collected in the current level (saved as the level best). */
  levelCoins = 0;
  currentLevelId = '';
  private attemptBase = { coins: 0, score: 0 };

  startRun(levelId: string): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.currentLevelId = '';
    this.startLevel(levelId);
  }

  /** Entering a new level keeps lives/score, resets per-level counters. */
  startLevel(levelId: string): void {
    if (this.currentLevelId === levelId) {
      this.coins = this.attemptBase.coins;
      this.score = this.attemptBase.score;
    } else {
      this.attemptBase = { coins: this.coins, score: this.score };
      // Two bonus lives only when entering the final chapter, never on R/death restart.
      if (levelId === '1-4') {
        this.lives += 2;
        bus.emit('lives:changed', { lives: this.lives });
      }
    }
    this.currentLevelId = levelId;
    this.levelCoins = 0;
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

  /** Grant an extra life for development testing; no three-life cap. */
  addLife(): void {
    this.lives += 1;
    bus.emit('lives:changed', { lives: this.lives });
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  reset(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.currentLevelId = '';
  }
}

export const gameState = new GameState();
