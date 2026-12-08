# Decodify — Rise of the Last Guardian

*Decodify — Rise of the Last Guardian* is a four-chapter 2D Phaser 3 + TypeScript superhero rescue platformer built for the **Decode December: Online Preliminary Hackathon**.

## Campaign Chapters
1. **1-1 · The Beginning of Chaos** — Rescue 4 caged villagers (including Keeper) across Meadow World within 180s.
2. **1-2 · The City of Flames** — Equip the Guardian Blade (`J`) and Energy Blaster (`K`) in Keeper's workshop, rescue 5 civilians in the burning city (210s), and recover the Gravity Crystal.
3. **1-3 · The Gravity Awakening** — Unlock Gravity Inversion (`G`) at the underground reactor, collect 3 energy fragments, flip 2 security switches, and escape before the 240s collapse.
4. **1-4 · The Final Reckoning** — Activate 3 fortress switches, rescue Keeper, defeat the three-phase **Lord Vortex (Gravity Titan)** boss, and neutralize the Gravity Core.

## Prerequisites and quickstart

Install **Node 22.12+ LTS** before the hackathon starts (`node -v` to verify).

```bash
npm install
npm run dev
```

On Windows PowerShell, if `npm` fails with a script execution policy error, run `npm.cmd` (or use Command Prompt or Git Bash). Open the printed URL, press Enter twice, and play.

## Keep the name

The game must remain named **Decodify** across the title screen, browser tab (`index.html`), this README heading, and `package.json`. Change the levels, hero, story, mechanics, art, and audio, but keep the name so judging compares every team against the same baseline.

## Controls

| Action | Keys | Touch |
| :--- | :--- | :--- |
| Move | `A` / `D` or Left / Right | ◀ / ▶ |
| Jump | `Space`, `W`, `Z`, or Up | ⤒ |
| Drop through one-way platform | `S` or Down | — |
| Interact / Rescue / Switch | `E` | E |
| Guardian Blade (L2+) | `J` | J |
| Energy Blaster (L2+) | `K` | K |
| Gravity Flip (L3+) | `G` | G |
| Keeper Tactical Hint | `H` | ? |
| Mute / Unmute Audio | `M` | 🔊 / 🔇 |
| Pause | `Esc` or `P` | ❚❚ |
| Restart level | `R` | — |
| Unlock all levels (Level Select) | `U` | — |
| Tuning panel | `` ` `` / `~` | — |
| Erase saved progress | `R` twice on the title screen | — |

Touch devices get on-screen controls automatically.

## Campaign Mechanics, AI & Asset Credits
- **Mission & Rescue System (`src/systems/MissionSystem.ts`)**: Timed chapter rescues, locked gates, security switches, energy fragments, and dual-bound fall checks.
- **Combat & Gravity (`src/systems/CombatSystem.ts`, `src/entities/Player.ts`)**: Guardian Blade melee (`J`), Energy Blaster (`K`, 10 energy), and signed per-body Gravity Flip (`G`, unlocked in Chapter 3).
- **Three-Phase Boss (`src/entities/boss/LordVortex.ts`)**: Escalating slam, beam, and polarity phases with chest-core recovery windows.
- **Keeper Tactical Hints (`src/ai/keeperHints.ts`)**: Pressing `H` (or after 2 deaths in a chapter) immediately displays a deterministic offline hint, optionally upgrading via `src/ai/client.ts` (`/llm/v1`) when a local gateway is running. Zero credentials are bundled; gameplay never blocks when offline.
- **Audio (`src/core/audio.ts`)**: Event-driven Web Audio SFX and ambient loop with `M` mute toggle.
- **Asset Credits**: Character/boss/background art is original AI-assisted project art (`docs/character-art/`, `public/assets/backgrounds/`), civilians/cages/FX are procedurally generated (`scripts/process-assets.py`), and all audio is synthesized in-browser (`src/core/audio.ts`). See [docs/CREDITS.md](docs/CREDITS.md) for full details.

## Hackathon rules and judging

- **Time and cutoff:** 5 hours. The top 50 teams qualify for the Onsite Final.
- **AI coding assistants:** Cursor, Copilot, Claude, Codex, and similar tools are allowed. Test and understand every change you submit.
- **Originality rule:** Copying tutorial examples from [docs/CHALLENGES.md](docs/CHALLENGES.md) (`Bouncer`, `Gem`, `npc.keeper`) unchanged only meets the minimum `R3`/`R4` baseline. High Creativity scores require original mechanics, enemies, level design, or visual identity.
- **Deliverables:** Your GitHub repository (or project folder), a **2 to 5 minute demo or explanatory video** showing your changes and gameplay, and a short change summary in your README (plus offline AI proof if you implement the AI track; a live URL is optional).

### Scoring rubric (100% Base + Up to 15% Bonus)

| Criterion | Weight | What judges look for |
| :--- | :---: | :--- |
| Gameplay and Fun | 30% | Playable, readable, fair progression, enjoyable for a first-time player |
| Technical Execution | 25% | Clean data-driven code, zero console errors, passes `npm run check` |
| Creativity and Identity | 25% | Original mechanics, enemies, level ideas, art, or theme |
| Craft and Polish | 20% | Controls, visual readability, juice, feedback, audio |
| AI Integration (Optional Bonus) | Up to +15% | Runtime AI feature (dialogue, levels, cast) with graceful offline fallback |

A strong non-AI game competes at full 100% weight. If you add AI, the game must still boot and finish with the AI gateway switched off.

## What is in the box

- **1-1 "First Steps"** and **1-2 "The Toolkit"**, plus `_template.json` for new levels.
- **Procedural canvas art** in `src/core/textures.ts`, plus ready-to-load PNG examples in `public/assets/`.
- **Live tuning panel** (`~`) to adjust gravity, jump height, and acceleration during play.
- **Level validator** (`npm run validate`) checking ragged maps, unknown legend characters, spawns inside walls, and missing goals.
- **Unit and E2E tests** via Vitest and Playwright (`tests/`).
- **Optional AI seam** in `src/ai/client.ts` (`ask`, `askJson`, `askLines`, `25 s` timeout) wired through Vite's `/llm` dev proxy for FreeLLMAPI or any OpenAI-compatible `/v1` endpoint. Read [docs/AI.md](docs/AI.md) before using it.

## Project map

```text
src/
  main.ts                 Phaser config + scene list
  types.ts                shared, Phaser-free data types
  ai/client.ts            optional OpenAI-compatible client (unused by default)
  config/                 game size, depth, physics tuning, themes
  core/                   event bus, entity registry, procedural art, animations
  content/                hero spec + custom entity registrations
  data/legend.ts          map character -> tile kind rules
  entities/               Player, Enemy, Walker, Coin, Npc, Goal, MovingPlatform
  levels/                 worlds.ts + world1/*.json
  scenes/                 Boot, Title, LevelSelect, Game, HUD, Pause, Result
  systems/                input, save, run state, level builder
  ui/                     Button, TuningPanel, TouchControls
  utils/                  math, level validation
public/
  assets/                 custom character PNGs
  audio/                  optional sound files (Challenge 11)
scripts/
  validate-levels.ts      level JSON validator
  verify-submission.ts    one-command pre-submission check (npm run check)
docs/                     CHALLENGES.md, CHARACTERS.md, AI.md, EXTENDING.md, LEVEL_FORMAT.md, TUNING.md, ASSETS.md, Decodify_Problem_Statement.pdf
```

## Common tasks

| I want to... | Do this |
| :--- | :--- |
| Draw a character | Put art in `public/assets/`, load in `PreloadScene`, point a texture key at it |
| Change the hero's look | Draw a 256x32 sheet and point `PLAYER_SPEC.texture` at it |
| Change how the hero moves | Subclass `Player` and return it from `createPlayer` |
| Add an NPC | Add `"type": "npc.keeper"` in level JSON, or register a type in `src/content/index.ts` |
| Add an enemy | Copy `Walker`, change `tick()`, register in `src/content/index.ts` |
| Add a level | Copy `_template.json`, import and add it in `src/levels/worlds.ts` |
| Change physics feel | Press `~` and tune live, then copy values into `src/config/physics.ts` |
| Add sound | Follow [CHALLENGES.md](docs/CHALLENGES.md#challenge-11--give-it-a-voice) |
| Add runtime AI (Bonus) | Follow [docs/AI.md](docs/AI.md) |

## Scripts and submission check

Run `npm run check` before submitting. It verifies that the `Decodify` name is intact, checks `src/` for hardcoded API keys, and runs `validate`, `typecheck`, `test`, and `build`.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with hot reload |
| `npm run check` | Run Decodify identity check, secret scan, `validate`, `typecheck`, `test`, and `build` |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright smoke test (`npx playwright install chromium` once) |
| `npm run validate` | Validate every level JSON |
| `npm run format` | Run Prettier across the project |

## Deploying (optional)

`vite.config.ts` sets `base: './'`, so `dist/` works on Vercel, Netlify, or GitHub Pages. Never commit `.env.local` or put real provider keys in `VITE_` variables.

## Note for organizers and judges

Read [docs/Decodify_Problem_Statement.pdf](docs/Decodify_Problem_Statement.pdf) and [docs/CHALLENGES.md](docs/CHALLENGES.md) before kickoff. On Level Select, press **`U`** to unlock every level in a team's build immediately so you can reach custom levels in seconds.
