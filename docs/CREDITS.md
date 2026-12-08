# Decodify — Asset Credits & Licenses

All artwork, sprites, backgrounds, and audio used in *Decodify — Rise of the Last Guardian* are either original project assets or synthesized locally with zero unlicensed third-party files.

## Character & Boss Artwork (Original Project Art)
- **Guardian (`hero attack.png`, `hero jump and run.png`)** — AI-assisted original project art (`docs/character-art/`), segmented and normalized into `public/assets/hero/hero.png` + `hero.json` via `scripts/process-assets.py`.
- **Keeper (`npc1.png`)** — AI-assisted original project art (`docs/character-art/`), normalized into `public/assets/keeper/keeper.png` + `keeper.json`.
- **Monsters (`monster1.png`, `monster2.png`, `monster3.png`)** — AI-assisted original project art (`docs/character-art/`), normalized into `public/assets/monsters/{mushroom,goblin,flying-eye}.{png,json}`.
- **Lord Vortex — Gravity Titan (`boss.png`)** — AI-assisted original project art (`docs/character-art/`), normalized into `public/assets/boss/boss.png` + `boss.json`.

## Backgrounds (Original Project Art)
- **Chapter 1–4 Backdrops (`lvl1.png`–`lvl4.png`)** — AI-assisted original raster artwork (1672×941 RGB PNGs), stored in `docs/backgrounds/` and `public/assets/backgrounds/`, cover-fit to the 960×540 viewport at runtime via `src/core/BackgroundLayer.ts`.

## Civilians, Cages, FX & Audio (Original Project Code/Assets)
- **Civilians (`mira`, `rowan`, `luma`, `ada`, `bram`, `cora`, `dain`, `elin`), Cage & FX Atlases** — Generated procedurally by `scripts/process-assets.py` into `public/assets/npc/{civilians,cage,fx}.{png,json}`.
- **Sound Effects & Ambient Music** — Synthesized in-browser via Web Audio API in `src/core/audio.ts` (zero external audio files, 100% offline-safe).
