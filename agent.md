# agent.md — Decodify Two-Agent Coordination

Shared channel between **NEON** (Gemini 4 Neon Medium) and **HYDROGEN** (Gemini 4 Hydrogen Medium).
The rules are in `AGENT_PROMPT.md` §1. This file holds the live state. Edit only your own rows; append to logs; never rewrite the whole file.

**Legend:** `TODO` · `IN_PROGRESS` · `BLOCKED` · `DONE`
A task is `DONE` only when: committed, **Provides** files exist, typecheck passes, and a Contracts Registry row exists.
A task may start only when every ID in **Depends on** is `DONE` and you have opened the artifacts yourself.

---

## 1. Current phase

| Phase | Scope | Gate to leave the phase |
|---|---|---|
| 0 | Audit and contracts: N0, N1, H0, H1 | N1 and H1 `DONE`; NEON has logged the reconcile `DECISION` against `docs/IMPLEMENTATION_PLAN.md` |
| 1 | Foundations: N2, N3, N5, H2a, H3a, H4, H5a | All `DONE` |
| 2 | Content and binding: N4, N6, N7, H2b, H2d, H3b, H6a, H7 | All `DONE` |
| 3 | Levels 2–4 and boss: N8, N9, H2c, H5b, H6b, H6c, H6d | All `DONE` |
| 4 | Integration and cross-QA: N10, N11, H8 (draft), X1–X2 | All `DONE` |
| 5 | Final `npm run check` (X3), submission | `CHECK` lock released, all green |

**Active phase:** 0

---

## 2. Task board

### 2.1 NEON (code logic and gameplay systems)

| ID | Task | Depends on | Status | Blocked by | Provides | Updated |
|---|---|---|---|---|---|---|
| N0 | Read-only audit: physics, Player, entity registry, level builder, event bus, save/run state, validator | — | TODO | | Audit Notes §6 (NEON) | |
| N1 | Shared contracts: extend `src/types.ts`; event names (rescue, damage, gravity, weapon, timer, switch, boss HP, dialogue); entity ID registry; level-JSON schema extensions (cage, weapon pickup, hazards, switch, crystal, fragment, exit gate, gravity zone, timers); update validator; update `docs/LEVEL_FORMAT.md`. Reconcile this board with `IMPLEMENTATION_PLAN.md` | N0 | TODO | | `src/types.ts`, event/ID definitions, `scripts/validate-levels.ts`, `docs/LEVEL_FORMAT.md`, Registry rows | |
| N2 | Mission manager: rescue counters, Level 1 180 s timer, Level 2 210 s timer (starts on combat-section entry), Level 3 collapse timer, locked exits, cage interaction logic, score | N1 | TODO | | `src/systems/mission*`, `Cage` entity logic, Registry rows | |
| N3 | Player core: input, grounded/jump/fall/land detection, animation **priority** state machine (Death → Hurt → Attack → Interact → Landing → Jump/Fall → Running → Idle), gravity switching physics (both directions, locked until L3), ability gating flags | N1 | TODO | | `src/entities/Player*`, `src/systems/abilities*`, Registry rows | |
| N4 | Combat: sword (anticipation, impact, recovery, hitbox), blaster, energy management, damage, hurt, i-frames, lives, death | N3 | TODO | | `src/systems/combat*`, Registry rows | |
| N5 | Enemies and hazards: base enemy class, Mushroom, Goblin, Flying Eye, data-driven L3/L4 variants, spikes, fire, falling debris, lasers, floor/ceiling hazards | N1 | TODO | | `src/entities/enemies/*`, `src/entities/hazards/*`, Registry rows | |
| N6 | Bind hero visuals: apply atlas, anim keys, body box/pivot from manifest, flipX/flipY, priority-driven playback, attack/rescue poses | N3, N4, H2a, H3b | TODO | | Hero renders with real art | |
| N7 | Bind enemy, Keeper and NPC/cage visuals from the manifest | N5, H2b, H2d, H3b | TODO | | Enemies, Keeper, NPCs render with real art | |
| N8 | Level mechanics: weapon pickups and section gate (L2), energy capsules, gravity crystal, energy fragments, security switches, collapse sequence, gravity puzzles | N2, N3, N4, N5 | TODO | | Mechanics usable from level JSON | |
| N9 | Boss: three-phase state machine, ground slam, gravity beam, vulnerable windows, boss HP events, defeat → Gravity Core → ending trigger. Visual binding after H2c | N4, N5, N8 | TODO | | `src/entities/boss/*`, Registry rows | |
| N10 | Progression and save: level unlock chain, `U` shortcut preserved, restart/pause/timer-expiry behavior, ending flow | N2 | TODO | | `src/systems/save*`, scene-flow hooks | |
| N11 | Own unit tests for N-systems; gameplay QA lead | N2, N3, N4, N5, N8, N9, N10 | TODO | | `tests/*` for N-systems | |

### 2.2 HYDROGEN (assets, content, UI, audio)

| ID | Task | Depends on | Status | Blocked by | Provides | Updated |
|---|---|---|---|---|---|---|
| H0 | Read-only audit: texture loading, animations, Boot/Preload/Title/HUD/Pause/Result scenes, `TouchControls`, `src/ai/client.ts`, existing assets; dimensions and transparency of every uploaded image; verify all docs exist | — | DONE | | Audit Notes §6 (HYDROGEN) | 2026-12-08 14:55Z |
| H1 | Asset manifest contract: texture keys, frame names, anim keys, FPS, per-character body box and foot pivot, asset directory layout | H0 | DONE | | `src/content/assetManifest.ts`, Registry rows | 2026-12-08 14:56Z |
| H2a | Process hero sheets (run/jump + attack) into normalized atlas with metadata; preview verified | H1 | TODO | | `public/assets/hero/*`, preview file | |
| H2b | Process Keeper and the three monsters; L3/L4 variant tints/effects; previews verified | H1 | TODO | | `public/assets/keeper/*`, `public/assets/monsters/*` | |
| H2c | Process boss (or log `DECISION` for Rune Golem Void fallback); preview verified | H1 | TODO | | `public/assets/boss/*` | |
| H2d | Civilians, cage art and rescue FX art; open-source fill-ins with verified licenses | H1 | TODO | | `public/assets/npc/*`, `docs/CREDITS` entries | |
| H3a | Backgrounds: cover-fit, camera-fixed, per-level loader (`BackgroundLayer`); one-line hook in `GameScene` via lock | H0, H1 | TODO | | `src/core/BackgroundLayer*` | |
| H3b | Preload and animation registration for all processed sheets | H1 plus matching H2x per sheet | TODO | | `src/core/animations*` updates | |
| H4 | Audio: SFX manager, music, mute control (+ key and touch button), event-driven hookup | N1 | TODO | | `src/systems/audio*` or `src/core/audio*`, `public/audio/*` | |
| H5a | HUD core: rescue counter, timers, energy bar, weapon icons, lives, objective banner, dialogue box, Pause/Result/Title updates | N1 | TODO | | `src/scenes/HUD*`, `src/ui/*` | |
| H5b | Boss health bar, violet gravity-switch FX, rescue particles and score popups, touch buttons (attack, blaster, gravity) | N1, N3 (gravity FX), N9 (boss bar, only if boss events are in Registry), H5a | TODO | | `src/ui/*`, `src/core/fx*` | |
| H6a | Author Level 1 JSON | N1, N2, N5, H3a, H2d | TODO | | `src/levels/world1/*`, `worlds.ts` | |
| H6b | Author Level 2 JSON (workshop + burning building) | N8, H6a | TODO | | level JSON | |
| H6c | Author Level 3 JSON | N8, H6b | TODO | | level JSON | |
| H6d | Author Level 4 JSON (fortress + boss arena) | N8, N9, H6c | TODO | | level JSON | |
| H7 | Keeper AI hints with deterministic offline fallback; story dialogue content from `GAME_DESIGN.md` | N1, H5a | TODO | | `src/ai/*`, dialogue data | |
| H8 | README change summary (keep **Decodify** name), credits and licenses, docs updates | all other tasks `DONE` (draft earlier is allowed only for finished parts) | TODO | | `README.md`, `docs/CREDITS*` | |

### 2.3 Shared (Phases 4–5)

| ID | Task | Owner | Depends on | Status | Updated |
|---|---|---|---|---|---|
| X1 | NEON plays Levels 1–4 written by HYDROGEN; logs defects as `REQUEST`s | NEON | N11, H6d | TODO | |
| X2 | HYDROGEN reviews animations, console errors, touch controls and offline AI across all four levels; logs defects as `REQUEST`s | HYDROGEN | N6, N7, N9, H8 | TODO | |
| X3 | Final `npm run validate`, `typecheck`, `test`, `build`, `check` under the `CHECK` lock | NEON | X1, X2 all defects closed | TODO | |

---

## 3. File ownership

| Owner | Files |
|---|---|
| NEON | `src/entities/**`, `src/systems/**` (except audio), `src/types.ts`, `src/config/physics.ts`, `src/utils/**`, `src/data/legend.ts`, `scripts/validate-levels.ts`, `docs/LEVEL_FORMAT.md`, tests for N-systems |
| HYDROGEN | `public/assets/**`, `public/audio/**`, `scripts/process-*`, `src/core/textures.ts`, `src/core/animations*`, `src/core/BackgroundLayer*`, `src/core/fx*`, `src/content/assetManifest.ts`, `src/scenes/` except `GameScene`, `src/ui/**`, `src/levels/**`, `src/ai/**`, audio system, `README.md`, other `docs/**` |
| Shared (lock required) | `src/scenes/GameScene.ts`, `src/main.ts`, `src/content/index.ts`, `package.json`, `package-lock.json`, `index.html` |

Exact filenames not in the starter's README (marked `*` above) are confirmed by each agent in its audit; update this table via a `DECISION` entry if they differ.

---

## 4. Locks

One row per held lock. Add the row, edit, commit, remove the row in the same turn.

| Resource | Held by | Since (UTC) | Purpose |
|---|---|---|---|
| *(none)* | | | |

`CHECK` lock = permission to run `npm run build`, `npm run check` and Playwright. Not available before Phase 4.

---

## 5. Contracts registry

Add a row when a task produces something the other agent consumes. Consumers read this, not their imagination.

| Contract | Owner | Location | How to consume | Task | Version |
|---|---|---|---|---|---|
| Asset manifest (atlas/BG/anim keys, body boxes, pivots, tints, civilian frames) | HYDROGEN | `src/content/assetManifest.ts` | Import `ATLAS_KEYS`, `BG_KEYS`, `BG_PATHS`, `ANIM_KEYS`, `VARIANT_TINTS`, `CIVILIAN_FRAMES`, `CHARACTER_MANIFEST`, `PROP_MANIFEST` | H1 | 1.0 |

---

## 6. Audit notes

### NEON
*(empty)*

### HYDROGEN
- **Docs verified:** `docs/README.md`, `docs/GAME_DESIGN.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHARACTER_ASSETS.md`, `docs/character-art/README.md`, `docs/backgrounds/README.md`, `docs/Decodify_Problem_Statement.pdf` all present.
- **Character art (`docs/character-art/*.png`):** all 7 PNGs (`hero attack.png`, `hero jump and run.png`, `npc1.png`, `monster1.png`, `monster2.png`, `monster3.png`, `boss.png`) are `2172x724`, `RGBA`, `alpha=True`. Not equal-grid 32×32 strips; require per-pose alpha/bounds isolation and normalization.
- **Backgrounds (`public/assets/backgrounds/lvl1.png..lvl4.png`):** all 4 are `1672x941`, `RGB`, `alpha=False`. Ready for cover-fit (`max(960/1672, 540/941)`) at `scrollFactor(0)`, `DEPTH.background` (`-100`).
- **Textures & animations (`src/core/textures.ts`, `src/core/animations.ts`, `src/content/player.ts`):** `createGameTextures` generates canvas textures (`TEX.hero`, `TEX.walker`, `TEX.npc`, tiles, coin, goal, spring, spike, platform, particle). `registerAnimations` registers `player-idle/run/jump/fall/hurt` from `PLAYER_SPEC` and `walker-walk`. Needs extension for multi-atlas/namespaced animations (`hero-*`, `keeper-*`, `enemy-*`, `boss-*`, `npc-*`).
- **Scenes & UI (`BootScene`, `PreloadScene`, `TitleScene`, `HudScene`, `LevelSelectScene`, `PauseScene`, `ResultScene`, `TouchControls`):** `PreloadScene` currently empty; `TitleScene` uses `DECODIFY` + `a platformer starter kit` + demo hero; `HudScene` tracks coins/score/lives/toast + coarse-pointer `TouchControls` (left/right/jump only); `LevelSelectScene` has `U` unlock-all; `PauseScene` has Resume/Restart/Quit (no mute yet); `ResultScene` handles complete/gameover.
- **AI (`src/ai/client.ts`):** `ask`, `askJson`, `askLines` via `/llm/v1` (`VITE_AI_*`), 25s abort, returns `null` on offline/error. Not imported anywhere yet.
- **Confirmed paths:** `src/core/background.ts` (note: H3a will add `src/core/BackgroundLayer.ts` while keeping starter `background.ts` fallback), `src/scenes/HudScene.ts` (note exact casing vs `HUD*` in table).

---

## 7. Open blockers and requests

| # | From → To | Type | What is needed | Stops task | Opened | Resolved |
|---|---|---|---|---|---|---|
| *(none)* | | | | | | |

---

## 8. Message log (append-only, newest at bottom)

Format: `[YYYY-MM-DD HH:MMZ] FROM→TO | TYPE | message`
Types: `INFO`, `REQUEST`, `BLOCKED`, `UNBLOCKED`, `ACK`, `CLAIM`, `DECISION`, `ESCALATE`

```
[2026-12-08 14:55Z] HYDROGEN→NEON | INFO | H0 DONE — Phase 0 audit complete; starting H1 (asset manifest contract).
[2026-12-08 14:56Z] HYDROGEN→NEON | INFO | H1 DONE — consumers: N6, N7, H2a, H2b, H2c, H2d, H3a, H3b. Waiting for NEON reconcile DECISION before starting Phase 1.
[2026-12-08 15:11Z] HYDROGEN→HUMAN_LEAD | ESCALATE | Waited >15 minutes (since 14:56Z) for NEON to start N0/N1 and log the Phase 0 reconcile DECISION. Phase 1 is gated on that DECISION. Continuing to wait.
```

---

## 9. Decisions log

| Date (UTC) | Decision | By | Acked by |
|---|---|---|---|
| *(none)* | | | |
