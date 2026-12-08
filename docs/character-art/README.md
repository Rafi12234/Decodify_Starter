# Last Guardian — character art and animation guide
**Status: 7/7 source sheets committed.** The custom PNGs are the preferred campaign appearance, pending frame extraction and gameplay testing. They are AI-assisted project art, distinct from the selected third-party open-source packs. The raw images are not already usable animation atlases.

**Do not use the round blue demo hero shown in the old CHARACTERS.md screenshot.** Our approved Guardian is a blue/silver armored superhero with a short gold-trimmed cape and luminous cyan chest emblem. All characters in the actual game must be recognizable sprite-based art. Use the uploaded art after normalization. The selected native animation packs are fallback/supplementary assets, and must be downloaded separately; prefer a single consistent hero atlas rather than switching character identities mid-animation.

## Custom appearance references
| Filename | Role | Eight poses, left to right (zero-based frames 0–7) |
|---|---|---|
| [hero attack.png](hero%20attack.png) | Guardian idle and sword | 0 idle, 1–4 alternate run, 5 jump, 6 fall, 7 sword slash |
| [hero jump and run.png](hero%20jump%20and%20run.png) | Guardian locomotion | 0–3 run, 4 takeoff/crouch, 5 ascent, 6 descent, 7 landing |
| [npc1.png](npc1.png) | Inventor NPC | idle 1–2, talk 1–2, work 1–2, point, celebrate |
| [monster1.png](monster1.png) | Level 1 mushroom beast | idle, walk 1–4, attack, hurt, defeated |
| [monster2.png](monster2.png) | Level 2 warrior | idle, walk 1–4, attack, hurt, defeated |
| [monster3.png](monster3.png) | Level 2–4 aerial enemy | hover 1–4, charge, attack, hurt, defeated |
| [boss.png](boss.png) | Lord Vortex custom Gravity Titan | idle, walk 1–2, windup, slam, beam, hurt, defeated |

Each custom source image is a transparent RGBA PNG, 2172×724. This is NOT eight equally sized square cells: 2172 is not divisible by eight and some art crosses nominal eighth boundaries. Do not blindly load as a 32×32 or 271×724 sheet, or treat sword attack as the starter hurt frame. These are pose references, not verified animation atlases. Before using this custom art at runtime, the art owner must isolate each pose, remove stray pixels, normalize padding/pivots at consistent scale, export an atlas and preview the animation, then add missing hurt/death/blaster animation frames for the hero. Do not implement fake animation by moving a single static sprite. The uploaded boss.png is the preferred matching visual for the Gravity Titan; the selected Rune Golem Void native pack is the approved full-animation alternative. Both represent the same Lord Vortex, not two different bosses.

## Actual downloadable open-source animations (supplementary / fallback)
- Hero: [Hero Knight — LuizMelo](https://luizmelo.itch.io/hero-knight), CC0. Idle, run, jump, fall, two attacks, hurt, death. Recolor blue/silver to match the Guardian reference. Use native sheets, not the demo hero's 8-frame strip.
- Keeper: [Lively NPC Blacksmith — chierit](https://chierit.itch.io/free-lively-npc-blacksmith), CC BY 4.0. Idle, talk/greeting, work.
- Rescue civilians: [Lively NPCs — chierit](https://chierit.itch.io/lively-npcs), CC BY 4.0. Pick distinct sprites for eight civilians. Use the actual pack, not invented placeholder NPCs.
- Mushroom, goblin, skeleton, flying eye: [Monsters Creatures Fantasy — LuizMelo](https://luizmelo.itch.io/monsters-creatures-fantasy), CC0.
- Slime, bat, mimic: [Monsters Creatures Fantasy 2 — LuizMelo](https://luizmelo.itch.io/monsters-creatures-fantasy-2), CC0.
- Optional fortress guardian: [Evil Wizard 3 — LuizMelo](https://luizmelo.itch.io/evil-wizard-3), CC0.
- **Final boss:** [Fantasy Creatures Bundle — PulsarCP](https://pulsarcp.itch.io/fantasy-creatures), Rune Golem Void variant, CC0, published 208×184 frames. Giant 4–5× hero visible height, native idle/walk/slam/punch/beam/hurt/death. The uploaded custom Titan sheet is not the PulsarCP asset.

Download from creator pages and inspect included licenses, file structure, actual frame dimensions and pivots before committing. Record author/source/license/modifications. See [CHARACTER_ASSETS.md](../CHARACTER_ASSETS.md) for full manifest and exact role/level assignments.

## Implementation contract
Preload PNG/atlas in BootScene.ts PreloadScene with local relative URLs. Extend PlayerSpec and core/animations.ts to allow separate sheets/textures or atlas keys; don't force all animations into demo strip. Use namespaced Phaser animations; loop idle/run and flight, play jump/fall based on signed gravity velocity, lock attack/hurt/death until completion, flipX for facing and flipY for gravity. Set collision body to torso/feet rather than full art padding, cape or sword effects. Test both gravity directions and weapon attack. Enemies and boss use normalized custom or native animations; boss attack collision timing is separate from visual sheet. No third-party images are downloaded yet; the guide does not claim runtime integration or tested animations.

## Exact Guardian animation contract (approved images)
![Hero locomotion source](hero%20jump%20and%20run.png)
![Hero idle and attack source](hero%20attack.png)

Pose indexes below are **semantic left-to-right indexes**, not Phaser frame numbers until an atlas has been prepared. Keep source files unchanged; use normalized named atlas frames under public/assets/characters/hero/. Source PNGs are 2172×724; do not divide the source into eight equal cells (the attack arc extends across nominal boundaries). Isolate by visible pose/alpha, mask neighboring effects, keep a common torso anchor and original relative vertical offsets, pad all frames to a common canvas, downscale uniformly, export transparent atlas PNG + JSON, inspect at actual gameplay size. Store normalized frame names in a manifest. Do not resize each pose separately.

| Player state | Source | Pose index / named atlas frame | Playback |
|---|---|---|---|
| Idle | hero attack.png | 0 / idle | hold or subtle breathing, no weapon |
| Run right or left | hero jump and run.png | 0,1,2,3 / run-0..run-3 | loop 10–12 fps; flipX for left |
| Takeoff | hero jump and run.png | 4 / takeoff | brief optional crouch, don't delay jump physics |
| Ascent | hero jump and run.png | 5 / jump | hold while velocity points away from gravity |
| Falling | hero jump and run.png | 6 / fall | hold while moving toward gravity |
| Landing | hero jump and run.png | 7 / land | optional 80–120ms once on grounded transition |
| Sword attack | hero attack.png | 7 / slash | one impact pose (~120–200ms) between windup/recovery; only unlocked L2+ |
| Interact / rescue | hero jump and run.png + hero attack.png | 4 (crouch) → idle 0 | short nonblocking interaction + cage-open sprite/particles, rescued NPC disappears safely; no unique rescue pose currently exists |
| Ranged blaster | no dedicated source pose | idle + separate muzzle flash/projectile, or add matching hand pose | only L2+; do not use slash effect as gun blast |
| Hurt / death | no dedicated source pose | idle/fall + flash/tint, knockback/fade | keep original physics; add custom hurt/death art if time permits |
| Gravity switching | same normalized poses | setFlipY(g < 0), retain flipX | use same animations with gravity-relative velocities, no separate sheet needed |

Priority: death > hurt > attack > interact > landing > jump/fall > run > idle. Attack/hurt must not be overwritten by locomotion every frame; release state lock at completion or a short bounded timer. Maintain a stable collider independent of pose dimensions. On a rescue interaction, never pause timer or block the player indefinitely; use one idempotent mission event. Hero uses the basic blade (J) and stomp in Chapter 1; Keeper upgrades the blade and unlocks K energy blast in Chapter 2. Single-image attack pose does not equal a full sword animation: add a short anticipation/recovery and separate effect timing, or use the complete native Hero Knight pack if necessary. Do not claim a dedicated rescue, hurt, death, or gun animation is already supplied.

## Monster / Keeper / boss source previews
![Keeper](npc1.png)
![Mushroom](monster1.png)
![Goblin](monster2.png)
![Flying eye](monster3.png)
![Gravity Titan](boss.png)

- L1: monster1.png mushroom, idle 0, patrol 1–4, attack 5 (optional contact telegraph), hurt 6, defeat 7. Use npc1.png Keeper idle 0–1 / talk 2–3 / celebration 7; other three captives require distinct civilian sprites.
- L2: monster2.png armored goblin, idle 0, walk 1–4, attack 5, hurt 6, defeat 7; monster3.png flying eye, hover 0–3, charge 4, beam 5, hurt 6, defeat 7. Keeper workshop npc1.png work 4–5 / point 6 / talk 2–3. Five rescue civilians require external art. 
- L3: monster3.png enhanced eye (violet/cyan tint and increased difficulty); bat/mimic from approved external pack if time allows; keep same hero and weapons. 
- L4: monster2.png elite guard (dark tint, higher HP) and monster3.png elite eye; optional native skeleton/guard/wizard. Keeper npc1.png idle 0–1 and rescue celebration 7. boss.png (0 idle, 1–2 walk, 3 telegraph, 4 ground slam, 5 beam, 6 hurt/recovery, 7 defeat); use large 4–5× visible hero height, chest weak point and separate collision zones. Boss phase 3 can reuse slam/beam with alternating gravity hazard lanes; no need for a new character.
- Slime, skeleton, bat, mimic, wizard and eight distinct civilian designs have no uploaded custom sheets. Download selected CC0/CC BY packs from manifest. Extra enemy species beyond the three uploaded types can be stretch scope if schedule tight, replacing them with progressively stronger existing monsters without changing objectives/story. Do not substitute Keeper for every civilian. All levels must still have enemies.

## Runtime asset preparation checklist
1. Use committed backgrounds directly via public/assets/backgrounds/lvl1.png ... lvl4.png.
2. Art owner creates normalized PNG/JSON atlases from raw source files, namespaced keys, e.g. hero-idle, hero-run, hero-jump, hero-fall, hero-land, hero-slash. Raw filenames with spaces are documentation source files; use kebab-case runtime paths. Do not load raw strips with load.spritesheet(frameWidth:32,frameHeight:32).
3. Load real sprite and atlas data in PreloadScene, register in core/animations.ts and configure PlayerSpec body dimensions/offset, entity factories and NPC textures. Set fixed origin/scale; test flipX, flipY, attack reach, land alignment and no clipping/adjacent characters.
4. Commit normalized atlases and attribution separately. Test animations in Phaser, then all four levels and npm run check. No runtime character atlases are committed as of this review.
