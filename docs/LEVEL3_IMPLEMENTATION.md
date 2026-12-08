# Level 3 — The Gravity Awakening
Branch: Rafi-Samanta. Implementation commits use the connected Samanta503 account. This chapter follows GAME_DESIGN.md; Level 4 is not implemented yet.

## Mission and controls
The Guardian enters Vortex's abandoned research facility carrying the upgraded sword (J) and blaster (K). Entry and retry restore energy to 100, including judge direct access. Gravity is initially locked, the timer is stopped, and the reactor area contains no enemies or lethal hazards. Contact the reactor to discover Vortex's failed Gravity Core experiment, unlock G, and start the 240-second self-destruct countdown. G toggles personal gravity (400ms cooldown); hold jump to jump away from whichever surface is supporting the hero. E activates a switch while grounded on the marked floor or ceiling. Mobile shows G instead of the one-way drop button. Both switches and three fragments are mandatory. The first ceiling switch opens the tutorial gate. The exit requires all five objectives; Vortex's kidnapping transmission appears on completion. Retry resets timer, gravity, switches, fragments and pickups; extra dev lives remain per existing run rules.

## Layout and hazards
104×17 tile map. Enclosed floor/ceiling corridor with four alternating solid barriers, a toxic pit, floor and ceiling spikes, six cycling lasers (1.9s safe / 0.9s warning / 1s active), 14 enemies, 34 coins, 8 energy capsules. Floor and ceiling switches require matching gravity and grounding; fragments require matching gravity and proximity. All mandatory routes use two-sided solid tiles, not one-way/moving platforms. The approved lvl3.png is loaded locally and fixed behind the foreground. Reactor/switch/laser/toxic graphics are gameplay props, not generated character substitutes.

## Physics and combat
Player.gravitySign and gravityUnlocked control only the player body. Net acceleration = sign × TUNING.gravity via per-body offset; the world stays positive. Mirrored body offset keeps the 96×64 hero frame aligned with the floor/ceiling. Jump, early jump release, stomp, spring, hurt/death velocity and animation direction are sign-aware. G clears jump/coyote buffers, zeroes vertical velocity, flashes violet and plays an original cue. The reusable CityStage projectile/energy controller continues J/K combat. Mutant bats dive and fire, mimics stay dormant until approached, enhanced eyes shoot two projectiles. HP: 120/180/160 respectively. Dedicated bat/mimic sprites are not present in the committed artwork: their initial visual variants use the approved flying-eye/goblin sheets with distinct tint and behavior. Replace with native CC0 bat/mimic animation packs if available; do not use unlicensed art. No dedicated gun sheet; retain the existing blaster pose and projectile.

## Implementation and verification
- src/utils/gravity.ts: pure sign/offset math.
- src/entities/Player.ts: shared gravity controller; reuse for Chapter 4.
- src/systems/MissionSystem.ts: reactor-start timer, inherited equipment, unique switches/fragments.
- src/systems/LabStage.ts: reactor, gate, interactables and hazards.
- src/levels/world1/1-3.json and worlds.ts: layout and registration.
- src/scenes/HudScene.ts: timer, switches, fragments, energy and gravity readiness.
- tests/unit/gravity.test.ts and labMission.test.ts; browser smoke test covers reactor/flip/switch/fragment/exit. Smoke test uses controlled repositioning, not a full playthrough.

The full Phaser build and manual playthrough are not verified in the assistant environment because external Git/npm network access is unavailable. Run npm run check, npm run test:e2e, and manually play the level before submission. Tune difficulty if necessary. Chapter 4 still needs registration and implementation of the fortress, Keeper rescue and Titan boss; use this controller, initialize gravityUnlocked at Chapter 4 entry and extend mission state rather than duplicating it.
