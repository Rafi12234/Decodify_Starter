# Decodify — Rise of the Last Guardian
**Team source of truth • v1.2 • planning phase • 8 December 2026**

Read this first, then [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) and [CHARACTER_ASSETS.md](CHARACTER_ASSETS.md). The official [problem statement](Decodify_Problem_Statement.pdf) and original starter guides remain authoritative for competition rules. This is the approved game concept and a proposed implementation specification, not a claim that features are already implemented. Numbers, key bindings, minor NPC names and technical details are proposed defaults; tune with playtesting and record changes here before changing shared contracts. Preserve the official name **Decodify** (subtitle is optional).

## Vision and rules
A side-scrolling, single-player superhero rescue adventure. Four increasingly difficult chapters connect timed civilian rescues, weapon combat, a new gravity-switching superpower, and a gigantic final boss. Keep the existing Phaser 3/TypeScript/Vite engine, movement, variable jump, coins, score, spikes, pits, springs, moving platforms, lives, pause/restart, touch controls, level selection and saved progression where appropriate. No multiplayer, 3D or engine rewrite. Focus on tracks A (levels), B (mechanics), C/D (polish), optional E (runtime AI). Each chapter has enemies. Add two genuinely new playable levels, while redesigning the first two. Keep U judge unlock. Node 22.12+, clean repo, no secrets, passing npm run check, README credits, 2–5 minute demo. AI bonus up to 15% only if a working runtime feature with offline fallback is demonstrated.

## Canonical story
Meadow World was peaceful until an army of monsters began abducting civilians and setting cities ablaze. The Guardian, an armored young superhero, rises to protect them. The attacks are coordinated by Lord Vortex, formerly a scientist who was corrupted by the ancient Gravity Core. The hero rescues Keeper, an inventor, obtains weapons, discovers the source of the invasion, gains gravity inversion in an underground laboratory, and ultimately saves Keeper and the world from Vortex's transformed Gravity Titan form.

### Chapter 1 — The Beginning of Chaos (1-1)
![Chapter 1 background](backgrounds/lvl1.png)
**Approved backdrop:** `lvl1.png`.
A monster invasion turns a peaceful village into a battlefield. The Guardian runs, jumps, stomps easy monsters, collects coins and crosses spikes, springs, gaps and moving platforms to rescue four civilians caged across different elevations. The fourth captive, Keeper, reveals that the invasion is controlled by an unknown entity. Once every captive is freed, the exit to Keeper's workshop opens. The hero has a limited rescue timer; failing it triggers a retry, not a permanent loss of progress.
- Route: safe tutorial path → low cage → mid-level cage → high cage → guarded Keeper cage → exit. All reachable with the original jump; no weapon or gravity requirement.
- Captives: Mira (villager), Rowan (farmer), Luma (healer), Keeper (inventor). Stable IDs l1-mira, l1-rowan, l1-luma, l1-keeper.
- Enemies: mushroom and slime; slow patrols, stompable, readable contact damage.
- Proposed time: 180 seconds, 4/4 rescues required. 12–20 coins, optional safe/risks routes.
- Dialogue: Keeper: “These creatures are following someone’s orders. Come to my workshop. We have little time.”
- Success: all 4 rescues + reach unlocked exit; unlock Chapter 2. Failure: lives exhausted or timer expired.

### Chapter 2 — The City of Flames (1-2)
![Chapter 2 background](backgrounds/lvl2.png)
**Approved backdrop:** `lvl2.png`.
Keeper upgrades the Guardian’s basic blade (available in Chapter 1) and equips an energy blaster in his workshop. When both are acquired, the gate opens into a ruined city engulfed in flames. More powerful enemies attack while the hero collects coins and energy, uses weapons, crosses burning floors and falling debris, and saves five people trapped in a collapsing building. A defeated monster drops a mysterious fragment; Keeper identifies its connection to a gravity research facility. Vortex sends a threatening transmission: “You have saved a few lives, Guardian. But you cannot save them all.”
- Two sequential parts in ONE registered chapter: workshop safe zone at left; city combat zone after a locked gate. Reuse the city backdrop throughout; foreground workshop walls/props distinguish part 1. The rescue timer begins only on entering the city after both pickups, not during dialogue or tutorial.
- Workshop items: guardian-blade and energy-blaster. The upgraded blade uses J; K ranged blast consumes energy. The basic Chapter 1 blade is replaced in the workshop.
- Captives: Ada, Bram, Cora, Dain, Elin. Stable IDs l2-ada, l2-bram, l2-cora, l2-dain, l2-elin. Place at five distinct accessible platforms around one burning building complex.
- Enemies: goblin warrior, skeleton soldier, flying eye. Stronger health and attacks than Chapter 1. Fire contact, telegraphed falling debris, pits and spikes.
- Proposed time: 210 seconds, 5/5 rescues, one required crystal drop from marked elite enemy. Allow retrieval even if it falls off map (respawn at safe nearby point). Never block on ordinary enemy kills except explicitly marked enemy.
- Success: both weapons acquired + all 5 rescued + crystal collected + exit. Weapons persist for next chapters. On restart restore chapter-start loadout, not a stale gate.

### Chapter 3 — The Gravity Awakening (1-3)
![Chapter 3 background](backgrounds/lvl3.png)
**Approved backdrop:** `lvl3.png`.
The crystal leads the Guardian to an abandoned underground lab where mutated creatures, lasers and security traps protect an unstable reactor. Logs reveal that Vortex was once a scientist and became corrupted by his own experiments. He initiates self-destruction. A reactor surge grants the hero the ability to reverse personal gravity, run on ceilings and jump away from them. The Guardian must master inversion, defeat lab monsters, activate switches, collect three reactor fragments and escape before the lab collapses. A transmission reveals Keeper has been kidnapped and taken to Vortex's floating fortress.
- Start with standard gravity and weapons; safe reactor chamber grants power automatically on contact. Demonstrate inversion with a short, fully enclosed training section. Timer starts at acquisition; no lethal hazards directly at pickup.
- Route: abandoned entry → reactor tutorial → ceiling corridor with inverted spikes → floor/ceiling switch puzzle → fragment chambers → timed escape.
- Enemies: mutant bat, mimic and enhanced flying eye. Hazards: telegraphed laser cycle, toxic pits, floor/ceiling spikes. Use solid two-sided tiles in inversion rooms.
- Proposed time: 240 seconds after reactor, 3 unique fragments and 2 switches. All objectives readable in HUD. Keep routes short and teach gravity with one safe switch before harder rooms.
- Dialogue: reactor log: “Gravity Core experiment failed. Vortex has become the anomaly.” Final message: “Keeper is mine. Come to the fortress if you dare.”
- Success: acquire gravity power + 3 fragments + 2 switches + exit. Gravity and weapons available in Chapter 4.

### Chapter 4 — The Final Reckoning (1-4)
![Chapter 4 background](backgrounds/lvl4.png)
**Approved backdrop:** `lvl4.png`.
The Guardian reaches a floating fortress amid violent purple storms. Elite guards and flying monsters protect three security switches and the imprisoned Keeper. The hero must combine weapons, energy, timing and gravity inversion to free Keeper before the Gravity Core activates. In the final chamber Vortex absorbs the core, transforming into the gigantic Gravity Titan (Rune Golem, Void variant). Three attack phases escalate from ground strikes to beams and gravity manipulation. The Guardian strikes the exposed chest core during recovery, defeats the Titan, neutralizes the core and escapes with Keeper. Meadow World is saved, but a tiny glowing fragment remains in the ruins, teasing a future threat.
- Route: fortress approach → alternating floor/ceiling platforming → 3 security switches → Keeper rescue → boss arena → final core interaction → exit/ending.
- Enemies: elite skeleton, enhanced flying eye, optional Evil Wizard 3 as fortress guardian (not the final boss). Hazards: cycling laser, disappearing platform (stretch), spikes/pits.
- Two additional lives granted on entry (five on a fresh direct run); no repeated grant on R/death. 180 seconds for pre-boss security/rescue; freeze timer at boss entry; no mandatory boss countdown. Optional 30-second post-boss escape only after full campaign works; otherwise scripted escape text and exit.
- Boss size: visible silhouette ~4–5x hero height, not simply enlarged collision body; use the normalized custom Titan atlas, or the Rune Golem Void native 208×184 frame atlas if needed, and tune display scale. Proposed 1000 HP; a sword hit 60, energy shot 80, recovery windows generous; test time-to-kill and resource availability.
- Phase 1 (100–66% HP): telegraphed ground slam, punch; switch to ceiling to avoid ground wave, then attack glowing chest in recovery.
- Phase 2 (66–33%): crystal beam with visible warning lane; optional one summoned enemy at a time; provide renewable energy.
- Phase 3 (33–0%): warning before polarity pulse, alternating floor/ceiling dangerous lanes, beam or slam; keep player control and give a safe recovery route. Only force a polarity change if clearly telegraphed and tested; simpler fallback is alternating hazard lanes that encourage manual gravity switching.
- State machine: INTRO → TELEGRAPH → ATTACK → RECOVER → repeat; phase is derived from HP. Damage only when vulnerable, one hit per attack per target. On death stop hazards, play death animation, disable boss collisions, open core/exit objective. Victory only after Keeper + switches + boss defeated + core neutralized + exit. Ending text: “The world remembers its Last Guardian.” Final fragment glows.

## Progression, scoring and controls
| Chapter | Unlocks | Required objective | Time (proposed) |
|---|---|---|---|
| 1 | basic movement | 4 rescues | 180s |
| 2 | blade + blaster | 5 rescues + crystal | 210s (city only) |
| 3 | gravity switching | 3 fragments + 2 switches | 240s (after reactor) |
| 4 | final battle | 3 switches + Keeper + boss + core | 180s (approach only) |

Retain A/D or arrows, Space/W/Z/Up jump, S/Down drop intent if supported, Enter menus, R restart, Esc/P pause, Q quit from pause, backtick tuning, U judge unlock on select. Proposed new keys: E interact/rescue/equip/switch; J blade; K energy blast; G gravity flip (only after reactor); H optional tactical hint. Provide equivalent touch buttons when implementing touch support; do not bind conflicting keys. Timer uses active play time, pauses with game, clamps at zero. Proposed points: coin +10, rescue +100, normal enemy +50, elite +100, fragment +150, boss +1000. Optional level time bonus remaining seconds ×2 (award once); no mandatory coin quota. Energy max 100, capsules +25, blast costs 10, blade free. Existing three lives retained; hazards/death restart level attempt; contact hits grant temporary invulnerability. Reset attempt-specific counters/score on retry from snapshot to prevent farming; preserve completed level bests and unlocks. Tune values in one config module.

## Presentation
Use animated external PNG sprites for ALL hero, NPC, combat enemies and boss (not generated placeholder shapes in final build). See asset manifest. Four static backdrops only; no AI-generated backgrounds at runtime, no video, no scrolling parallax requirement. Foreground tiles, cages, doors, workshop, fire and hazards remain separate gameplay objects. Keep backgrounds dark/low contrast relative to foreground and HUD. Each level uses its matching background in [backgrounds/](backgrounds/README.md). Approved backgrounds are the four colorful hand-painted-style PNGs (1672×941 source, cover-fit into 960×540 viewport), not the superseded SVGs. See [background mapping](backgrounds/README.md). Keep the docs and runtime copies byte-identical. Use the manually uploaded custom character sheets in [character art guide](character-art/README.md) as the preferred visual source for the Guardian, Keeper, mushroom, goblin, flying eye and Gravity Titan after frame isolation, normalization and testing. Use the selected open-source animation packs for missing characters or if the custom art cannot be made reliable within the time budget. Rune Golem Void remains the approved native-animation alternative for Lord Vortex. No generated placeholder character shapes.
HUD: lives/hearts, score, coins, remaining time, rescue count, weapon and energy, gravity direction/cooldown, fragments/switch counts where relevant; boss health and phase only in arena. Objective text and icon/shape warnings, not color alone. Show tutorial prompts and actionable locked-exit message. Sound: jump, rescue, coin, damage, attack, gravity flip, gate open, boss warning; optional looping music and mute toggle. Use short synthesized or licensed assets, credit all. Five skippable chapter cinematics and three skippable in-game story moments, implemented as local Phaser motion comics using the approved artwork. Gameplay and timers pause during story moments. See [CUTSCENES.md](CUTSCENES.md).

## AI bonus (optional, after core gameplay)
Keeper's contextual tactical hints via existing src/ai/client.ts. Provide deterministic hint immediately; optionally replace with valid AI response after explicit H hint request or capped stuck trigger (2 deaths, as specified in implementation plan). Context: chapter, objective counts, gravity unlocked, recent failure category; never personal data, keys or arbitrary player input. One request in flight, cooldown, short text limit, no game-state mutation. Offline, timeout, malformed content, pause/restart/scene exit: keep fallback and ignore stale response. Level 1 hint: check higher platforms; Level 2: use energy wisely; Level 3: invert toward ceiling; Level 4: attack exposed core during recovery. No AI dependency for rescue, combat, puzzles or progression. Real server secrets stay server-side, not in VITE_ variables. Demonstrate live + disconnected. If time runs out omit AI cleanly rather than ship a fake feature.
