# Last Guardian — character art and animation guide
**Installation status:** PENDING_BINARY_UPLOAD — six transparent custom PNG concept sheets have been prepared separately and must be installed using the art package. They are original AI-assisted appearance references, not the third-party open-source sprites.

**Do not use the round blue demo hero shown in the old CHARACTERS.md screenshot.** Our approved Guardian is a blue/silver armored superhero with a short gold-trimmed cape and luminous cyan chest emblem. All characters in the actual game must be recognizable sprite-based art. The selected full animation packs remain the authoritative runtime sources because their frames are authored for game animation.

## Custom appearance references
| Filename | Role | Eight poses, left to right (zero-based frames 0–7) |
|---|---|---|
| guardian.png | Hero, all chapters | idle, run 1–4, jump, fall, sword attack |
| keeper.png | Inventor NPC | idle 1–2, talk 1–2, work 1–2, point, celebrate |
| mushroom.png | Level 1 mushroom beast | idle, walk 1–4, attack, hurt, defeated |
| goblin.png | Level 2 warrior | idle, walk 1–4, attack, hurt, defeated |
| flying-eye.png | Level 2–4 aerial enemy | hover 1–4, charge, attack, hurt, defeated |
| gravity-titan.png | Lord Vortex visual concept | idle, walk 1–2, windup, slam, beam, hurt, defeated |

Each custom source image is a transparent RGBA PNG, 2172×724. This is NOT eight equally sized square cells: 2172 is not divisible by eight and some art crosses nominal eighth boundaries. Do not blindly load as a 32×32 or 271×724 sheet, or treat sword attack as the starter hurt frame. These are pose references, not verified animation atlases. If the team chooses to use the custom art at runtime, the art owner must manually isolate each pose, remove stray pixels, normalize padding/pivots at consistent scale, export an atlas and preview the animation, then add missing hurt/death/blaster animation frames for the hero. Do not implement fake animation by moving a single static sprite. Keep the canonical Rune Golem Void pack as the approved final-boss runtime source unless the team explicitly changes that decision.

## Actual downloadable open-source animations (primary runtime)
- Hero: [Hero Knight — LuizMelo](https://luizmelo.itch.io/hero-knight), CC0. Idle, run, jump, fall, two attacks, hurt, death. Recolor blue/silver to match the Guardian reference. Use native sheets, not the demo hero's 8-frame strip.
- Keeper: [Lively NPC Blacksmith — chierit](https://chierit.itch.io/free-lively-npc-blacksmith), CC BY 4.0. Idle, talk/greeting, work.
- Rescue civilians: [Lively NPCs — chierit](https://chierit.itch.io/lively-npcs), CC BY 4.0. Pick distinct sprites for eight civilians. Use the actual pack, not invented placeholder NPCs.
- Mushroom, goblin, skeleton, flying eye: [Monsters Creatures Fantasy — LuizMelo](https://luizmelo.itch.io/monsters-creatures-fantasy), CC0.
- Slime, bat, mimic: [Monsters Creatures Fantasy 2 — LuizMelo](https://luizmelo.itch.io/monsters-creatures-fantasy-2), CC0.
- Optional fortress guardian: [Evil Wizard 3 — LuizMelo](https://luizmelo.itch.io/evil-wizard-3), CC0.
- **Final boss:** [Fantasy Creatures Bundle — PulsarCP](https://pulsarcp.itch.io/fantasy-creatures), Rune Golem Void variant, CC0, published 208×184 frames. Giant 4–5× hero visible height, native idle/walk/slam/punch/beam/hurt/death. The custom titan concept is visual direction, not the PulsarCP asset.

Download from creator pages and inspect included licenses, file structure, actual frame dimensions and pivots before committing. Record author/source/license/modifications. See [CHARACTER_ASSETS.md](../CHARACTER_ASSETS.md) for full manifest and exact role/level assignments.

## Implementation contract
Preload PNG/atlas in BootScene.ts PreloadScene with local relative URLs. Extend PlayerSpec and core/animations.ts to allow separate sheets/textures or atlas keys; don't force all animations into demo strip. Use namespaced Phaser animations; loop idle/run and flight, play jump/fall based on signed gravity velocity, lock attack/hurt/death until completion, flipX for facing and flipY for gravity. Set collision body to torso/feet rather than full art padding, cape or sword effects. Test both gravity directions and weapon attack. Enemies and boss use distinct native animations; boss attack collision timing is separate from visual sheet. No third-party images are downloaded yet; the guide does not claim runtime integration or tested animations.
