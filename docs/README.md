# Decodify — team documentation entry point
**Start here.** The approved campaign is Rise of the Last Guardian. This fork contains the story, implementation contracts and uploaded source artwork. This is planning and asset preparation, not a completed game.

| Read order | Document | Purpose |
|---|---|---|
| 1 | [GAME_DESIGN.md](GAME_DESIGN.md) | four chapters, story, goals, enemies, powers, boss, score, timers |
| 2 | [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | shared systems, source files, ownership, input, physics, AI, tests |
| 3 | [character-art/README.md](character-art/README.md) | exact uploaded PNGs and hero run/jump/attack/rescue mapping |
| 4 | [CHARACTER_ASSETS.md](CHARACTER_ASSETS.md) | native open-source supplementary animation packs and credits |
| 5 | [backgrounds/README.md](backgrounds/README.md) | four actual PNGs and runtime mapping |
| 6 | [Decodify_Problem_Statement.pdf](Decodify_Problem_Statement.pdf) | official requirements (takes precedence) |

Original starter guides: [AI](AI.md), [assets](ASSETS.md), [challenges](CHALLENGES.md), [characters](CHARACTERS.md), [extending](EXTENDING.md), [level format](LEVEL_FORMAT.md), [tuning](TUNING.md). Their demo shapes, eight-frame starter sprite and example levels are teaching references, not final campaign art or requirements.

## Readiness
Story, four chapter objectives, controls, physics plan, enemy/weapon/rescue logic and three-phase boss are specified. 4 backgrounds and 7 raw character sheets are committed. Background runtime copies are present. Missing: normalized game-ready character atlases, actual civilian assets (and optional extra enemies), foreground art, level maps, systems implementation and playtesting. Dedicated hero rescue/hurt/death/blaster poses are not supplied; use the documented short state/effects fallbacks. Prioritize full campaign over stretch enemies or AI. Do not claim build/tests passed until run. Every agent must read the above docs before editing. Keep one consistent source of truth.

## Current implementation branch
`Rafi-Samanta` continues the full history of `feature/level1-rescue`. Read [Level 1 implementation](LEVEL1_IMPLEMENTATION.md) and [Level 2 implementation](LEVEL2_IMPLEMENTATION.md) for actual code and remaining tests. The canonical story documents remain the target for Chapters 3–4.

Chapter 3 is implemented on `Rafi-Samanta`; see [Level 3 implementation](LEVEL3_IMPLEMENTATION.md). Chapter 4 is now implemented.

Chapter 4 is implemented on `Rafi-Samanta`; see [Level 4 implementation](LEVEL4_IMPLEMENTATION.md). All four campaign levels are registered. Final browser testing and submission verification remain required.

[Cutscene implementation and scripts](CUTSCENES.md) — eight skippable story sequences, visual sources, transition rules and testing.
