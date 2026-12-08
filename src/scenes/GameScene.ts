import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackgroundLayer } from '@/core/BackgroundLayer';
import { CampaignFx } from '@/core/fx';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import type { Captive } from '@/entities/Captive';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import type { LordVortex } from '@/entities/boss/LordVortex';
import {
  CityTrigger,
  LockedGate,
  ReactorCore,
  SecuritySwitch,
} from '@/entities/mechanics/Interactables';
import {
  CrystalPickup,
  EnergyCapsule,
  FragmentPickup,
  GravityPickup,
  WeaponPickup,
} from '@/entities/mechanics/Pickups';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { AbilityManager } from '@/systems/AbilityManager';
import { CombatSystem, type BlasterProjectile } from '@/systems/CombatSystem';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { MissionSystem, SCORE_VALUES } from '@/systems/MissionSystem';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  dynamicHazards: Phaser.Physics.Arcade.Group;
  platforms: Phaser.Physics.Arcade.Group;
  captives: Phaser.Physics.Arcade.StaticGroup;
  pickups: Phaser.Physics.Arcade.Group;
  switches: Phaser.Physics.Arcade.StaticGroup;
  gates: Phaser.Physics.Arcade.StaticGroup;
  triggers: Phaser.Physics.Arcade.StaticGroup;
  cores: Phaser.Physics.Arcade.StaticGroup;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * The level scene: builds the world, owns the player, mission, abilities, and
 * combat systems, and resolves every interaction.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;
  mission!: MissionSystem;
  abilities!: AbilityManager;
  combat!: CombatSystem;
  boss?: LordVortex;

  private finished = false;
  private dying = false;
  private tuning?: TuningPanel;
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();
  private lastTimerEmitSec = -1;
  private nextLockedToastAt = 0;

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.boss = undefined;
    this.finished = false;
    this.dying = false;
    this.platformPrev.clear();
    this.lastTimerEmitSec = -1;
    this.nextLockedToastAt = 0;

    gameState.startLevel(def.id);
    input.clearTransient();

    const chapter = def.mission?.chapter ?? 1;
    this.abilities = AbilityManager.forChapter(chapter);
    this.mission = new MissionSystem(def, {
      initialWeapons: this.abilities.unlockedWeapons,
      initialGravityUnlocked: this.abilities.hasGravity,
    });

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackgroundLayer(this, def, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);
    new CampaignFx(this);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      dynamicHazards: this.physics.add.group(),
      platforms: this.physics.add.group({ allowGravity: false }),
      captives: this.physics.add.staticGroup(),
      pickups: this.physics.add.group({ allowGravity: false }),
      switches: this.physics.add.staticGroup(),
      gates: this.physics.add.staticGroup(),
      triggers: this.physics.add.staticGroup(),
      cores: this.physics.add.staticGroup(),
    };

    this.level = new LevelManager(this, def);
    this.level.build();

    const spawn = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);
    this.player.gravityUnlocked = this.abilities.hasGravity;

    this.combat = new CombatSystem(this, this.player, this.abilities);

    this.setupCamera();
    this.setupCollisions();

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    const missionSnap = this.mission.snapshot();
    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
      mission: missionSnap,
    });
    bus.emit('mission:updated', missionSnap);
    bus.emit('energy:changed', {
      energy: this.abilities.energy,
      maxEnergy: this.abilities.maxEnergy,
    });

    if (def.mission?.introLines && def.mission.introLines.length > 0) {
      bus.emit('dialogue:show', {
        speaker: 'Mission Briefing',
        lines: def.mission.introLines,
        skippable: true,
      });
    }

    this.events.on('crystal:dropped', () => {
      bus.emit('toast', { text: 'Gravity Crystal dropped! Collect it!' });
    });

    if (gameState.chapterDeaths >= 2) {
      bus.emit('hint:requested', {
        chapter: this.mission.chapter,
        objective: this.mission.objectiveText(),
        lastFailure: gameState.lastFailureCause || undefined,
        auto: true,
      });
    }

    this.bindKeys();

    this.events.once('shutdown', () => {
      this.combat?.destroy();
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity (player inversion uses per-body offset, never world gravity).
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;

    // Mission countdown timer
    if (this.mission.hasTimer) {
      const expired = this.mission.tick(delta);
      const sec = Math.ceil(this.mission.timerRemainingMs / 1000);
      if (expired || sec !== this.lastTimerEmitSec) {
        this.lastTimerEmitSec = sec;
        bus.emit('mission:timer', {
          remainingMs: this.mission.timerRemainingMs,
          active: this.mission.isTimerActive,
          expired: this.mission.isTimerExpired,
        });
      }
      if (expired) {
        bus.emit('toast', { text: 'Time expired!' });
        this.killPlayer('timer');
        return;
      }
    }

    this.player.update(time, delta);

    // Combat inputs
    if (input.consumeMelee()) this.combat.tryMelee(time);
    if (input.consumeBlast()) this.combat.tryBlast(time);
    this.combat.update(time);

    // Interact prompts & E action
    this.updateInteractables(time);

    // Boss state machine tick (Chapter 4)
    this.boss?.tick(delta);

    // Hint request
    if (input.consumeHint()) {
      bus.emit('hint:requested', {
        chapter: this.mission.chapter,
        objective: this.mission.objectiveText(),
        auto: false,
      });
    }

    this.carryRiders();

    // Bounds check on both bottom AND top (for inverted gravity chapters).
    if (this.player.y > this.level.heightPx + 120 || this.player.y < -120) {
      this.killPlayer('fall');
    }
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.groups.platforms);
    this.physics.add.collider(this.player, this.groups.gates);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.gates);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    // Blaster projectiles stop on solid walls & gates.
    this.physics.add.collider(this.combat.projectiles, this.level.solids, (bolt) => {
      (bolt as BlasterProjectile).destroy();
    });
    this.physics.add.collider(this.combat.projectiles, this.groups.gates, (bolt) => {
      (bolt as BlasterProjectile).destroy();
    });

    // Combat overlaps against enemies.
    this.physics.add.overlap(this.combat.meleeZone, this.groups.enemies, (_zone, obj) => {
      const enemy = obj as Enemy;
      if (this.combat.applyMeleeHit(enemy, this.time.now)) {
        this.burst(enemy.x, enemy.y, 0x38bdf8, 6);
        if (!enemy.isAlive) gameState.addScore(enemy.points);
      }
    });

    this.physics.add.overlap(this.combat.projectiles, this.groups.enemies, (boltObj, obj) => {
      const enemy = obj as Enemy;
      const bolt = boltObj as BlasterProjectile;
      if (this.combat.applyProjectileHit(bolt, enemy, this.time.now)) {
        this.burst(enemy.x, enemy.y, 0x38bdf8, 8);
        if (!enemy.isAlive) gameState.addScore(enemy.points);
      }
    });

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.pickups, (_p, object) => {
      this.handlePickup(object);
    });

    this.physics.add.overlap(this.player, this.groups.triggers, (_p, object) => {
      const trig = object as CityTrigger;
      if (trig.trigger() && this.mission.startTimer()) {
        bus.emit('mission:updated', this.mission.snapshot());
        bus.emit('toast', { text: 'The city is burning! Rescue all civilians!' });
      }
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer('hazard');
    });

    this.physics.add.overlap(this.player, this.groups.dynamicHazards, () => {
      this.killPlayer('debris');
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.completeLevel();
      });
    }

    if (this.boss) {
      const boss = this.boss;
      this.physics.add.overlap(this.combat.meleeZone, boss, () => {
        if (this.combat.applyMeleeHit(boss, this.time.now)) {
          this.burst(boss.x, boss.y, 0x38bdf8, 10);
        }
      });
      this.physics.add.overlap(this.combat.projectiles, boss, (boltObj) => {
        const bolt = boltObj as BlasterProjectile;
        if (this.combat.applyProjectileHit(bolt, boss, this.time.now)) {
          this.burst(boss.x, boss.y, 0x38bdf8, 10);
        }
      });
      this.physics.add.overlap(this.player, boss, () => {
        if (!boss.isAlive) return;
        if (!this.player.hurt(boss.x, this.time.now)) return;
        this.burst(this.player.x, this.player.y, 0xff6b6b, 6);
        const alive = gameState.loseLife('boss');
        bus.emit('player:damaged', {
          x: this.player.x,
          y: this.player.y,
          lives: gameState.lives,
          cause: 'boss',
        });
        if (!alive) this.gameOver();
      });
    }
  }

  /** Register the Chapter 4 boss instance spawned by the entity registry. */
  setBoss(boss: LordVortex): void {
    this.boss = boss;
    boss.onDefeated = () => {
      gameState.addScore(boss.points);
      this.mission.markBossDefeated();
      bus.emit('mission:updated', this.mission.snapshot());
      bus.emit('toast', { text: 'Lord Vortex defeated! Neutralize the Gravity Core!' });
    };
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.finished) this.scene.restart({ levelId: this.levelDef.id });
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /* ------------------------------------------------------- interaction */

  private updateInteractables(time: number): void {
    const pressed = input.consumeInteract();
    let handled = false;

    for (const child of this.groups.captives.getChildren()) {
      const captive = child as Captive;
      if (!captive.canRescue()) continue;
      const near = this.physics.overlap(this.player, captive);
      captive.setPromptVisible(near);
      if (near && pressed && !handled) {
        handled = true;
        this.handleRescue(captive, time);
      }
    }

    for (const child of this.groups.switches.getChildren()) {
      const sw = child as SecuritySwitch;
      if (sw.isActivated) continue;
      const near = this.physics.overlap(this.player, sw);
      sw.setPromptVisible(near);
      if (near && pressed && !handled) {
        handled = true;
        this.handleSwitch(sw, time);
      }
    }

    for (const child of this.groups.cores.getChildren()) {
      const core = child as ReactorCore;
      core.setUnlocked(this.mission.isBossDefeated || !this.levelDef.mission?.bossRequired);
      const near = this.physics.overlap(this.player, core);
      core.setPromptVisible(near);
      if (near && pressed && !handled) {
        handled = true;
        if (core.neutralize() && this.mission.neutralizeCore()) {
          this.player.triggerActionAnim('interact', 220, time);
          bus.emit('core:neutralized', { x: core.x, y: core.y });
          bus.emit('mission:updated', this.mission.snapshot());
          bus.emit('toast', { text: 'Gravity Core neutralized! Reach the exit!' });
          this.burst(core.x, core.y, 0x38bdf8, 20);
        }
      }
    }
  }

  private handleRescue(captive: Captive, time: number): void {
    if (!captive.rescue()) return;
    if (!this.mission.rescue(captive.captiveId)) return;

    this.player.triggerActionAnim('interact', 200, time);
    gameState.addScore(SCORE_VALUES.rescue);

    const snap = this.mission.snapshot();
    bus.emit('rescue:completed', {
      id: captive.captiveId,
      name: captive.captiveName,
      x: captive.x,
      y: captive.y,
      rescuedCount: snap.rescued.length,
      totalCount: snap.requiredRescues.length,
      points: SCORE_VALUES.rescue,
    });
    bus.emit('mission:updated', snap);
    this.burst(captive.x, captive.y, 0x7ef2d0, 14);

    if (captive.lines.length > 0) {
      bus.emit('dialogue:show', {
        speaker: captive.captiveName,
        lines: captive.lines,
        skippable: true,
      });
    }

    this.tryOpenGates();
  }

  private handleSwitch(sw: SecuritySwitch, time: number): void {
    if (!sw.activate()) return;
    if (!this.mission.activateSwitch(sw.switchId)) return;

    this.player.triggerActionAnim('interact', 180, time);
    const snap = this.mission.snapshot();
    bus.emit('switch:activated', {
      id: sw.switchId,
      activatedCount: snap.switches.length,
      totalCount: snap.requiredSwitches.length,
    });
    bus.emit('mission:updated', snap);
    this.burst(sw.x, sw.y, 0x22c55e, 10);
    this.tryOpenGates();
  }

  private handlePickup(object: unknown): void {
    if (object instanceof WeaponPickup) {
      if (!object.collect()) return;
      this.abilities.unlockWeapon(object.weaponId);
      this.mission.collectWeapon(object.weaponId);
      const allCollected = this.mission.hasAllRequiredWeapons();
      bus.emit('weapon:collected', { weaponId: object.weaponId, allCollected });
      bus.emit('mission:updated', this.mission.snapshot());
      bus.emit('toast', {
        text:
          object.weaponId === 'guardian-blade'
            ? 'Guardian Blade equipped! Press [J] to slash.'
            : 'Energy Blaster equipped! Press [K] to fire.',
      });
      this.burst(object.x, object.y, 0x38bdf8, 12);
      this.tryOpenGates();
      return;
    }

    if (object instanceof EnergyCapsule) {
      if (this.abilities.energy >= this.abilities.maxEnergy) return;
      if (!object.collect()) return;
      this.abilities.addEnergy(object.amount);
      bus.emit('energy:changed', {
        energy: this.abilities.energy,
        maxEnergy: this.abilities.maxEnergy,
      });
      this.burst(object.x, object.y, 0x22d3ee, 8);
      return;
    }

    if (object instanceof FragmentPickup) {
      if (!object.collect()) return;
      if (!this.mission.collectFragment(object.fragmentId)) return;
      gameState.addScore(SCORE_VALUES.fragment);
      const snap = this.mission.snapshot();
      bus.emit('fragment:collected', {
        id: object.fragmentId,
        collectedCount: snap.fragments.length,
        totalCount: snap.requiredFragments.length,
        points: SCORE_VALUES.fragment,
      });
      bus.emit('mission:updated', snap);
      this.burst(object.x, object.y, 0x2dd4bf, 12);
      return;
    }

    if (object instanceof GravityPickup) {
      if (!object.collect()) return;
      this.abilities.unlockGravity();
      this.player.gravityUnlocked = true;
      this.mission.unlockGravity();
      bus.emit('gravity:unlocked', { levelId: this.levelDef.id });
      bus.emit('mission:updated', this.mission.snapshot());
      bus.emit('toast', { text: 'Gravity Power unlocked! Press [G] to invert gravity!' });
      this.burst(object.x, object.y, 0xa855f7, 18);
      return;
    }

    if (object instanceof CrystalPickup) {
      if (!object.collect()) return;
      this.mission.collectCrystal();
      bus.emit('crystal:collected', { x: object.x, y: object.y });
      bus.emit('mission:updated', this.mission.snapshot());
      bus.emit('toast', { text: 'Gravity Crystal collected!' });
      this.burst(object.x, object.y, 0xc084fc, 16);
    }
  }

  private tryOpenGates(): void {
    for (const child of this.groups.gates.getChildren()) {
      const gate = child as LockedGate;
      if (gate.isOpened) continue;
      const shouldOpen =
        (gate.requires === 'weapons' && this.mission.hasAllRequiredWeapons()) ||
        (gate.requires === 'switches' && this.mission.hasAllSwitches()) ||
        (gate.requires === 'rescues' && this.mission.hasAllRescues());
      if (shouldOpen && gate.open()) {
        bus.emit('gate:opened', { id: gate.gateId, x: gate.x, y: gate.y });
        bus.emit('toast', { text: 'Gate unlocked!' });
      }
    }
  }

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    gameState.addCoin();
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive) return;

    const player = this.player;
    const movingTowardGravity = player.body.velocity.y * player.gravityDir > 40;
    const approachingFromAbove =
      player.gravityDir > 0
        ? player.body.bottom <= enemy.body.top + 18
        : player.body.top >= enemy.body.bottom - 18;
    const stomping = enemy.stompable && movingTowardGravity && approachingFromAbove;

    if (stomping) {
      enemy.kill();
      player.bounce();
      gameState.addScore(enemy.points);
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    this.burst(player.x, player.y, 0xff6b6b, 5);
    const alive = gameState.loseLife();
    bus.emit('player:damaged', {
      x: player.x,
      y: player.y,
      lives: gameState.lives,
      cause: enemy.enemyType,
    });
    if (!alive) this.gameOver();
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    if (player.body.velocity.y * player.gravityDir < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(cause = 'hazard'): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    this.player.kill();
    const alive = gameState.loseLife(cause);
    bus.emit('player:damaged', {
      x: this.player.x,
      y: this.player.y,
      lives: gameState.lives,
      cause,
    });
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (alive) this.scene.restart({ levelId: this.levelDef.id });
      else this.gameOver();
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;

    if (!this.mission.canExit()) {
      if (this.time.now >= this.nextLockedToastAt) {
        this.nextLockedToastAt = this.time.now + 1800;
        const missing = this.mission.missingObjectives();
        const message = `Exit locked: ${missing.join(' • ')}`;
        bus.emit('mission:exit-locked', { missing, message });
        bus.emit('toast', { text: message });
      }
      return;
    }

    this.finished = true;
    this.mission.markCompleted();
    gameState.commitChapterComplete();

    const timeBonus = this.mission.claimTimeBonus();
    if (timeBonus > 0) gameState.addScore(timeBonus);

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const isEnding =
      outcome === 'complete' &&
      Boolean(this.levelDef.mission?.bossRequired && this.levelDef.mission?.coreRequired);

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
      ending: isEnding || undefined,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (this.player.gravityDir < 0 || !body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
