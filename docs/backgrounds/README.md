# Approved static chapter backgrounds (raster artwork)
**Status: 4/4 PNGs committed in docs and synchronized byte-for-byte to public/assets/backgrounds/.** Old SVGs have been removed. The original PNG headers were checked: all four are RGB 1672×941 (~16:9), not 960×540 JPG. The game viewport remains 960×540; cover-fit at runtime. No extra asset package or installation step is required for the background files.

| Chapter | Actual committed source | Runtime filename | Scene |
|---|---|---|---|
| 1-1 | [lvl1.png](lvl1.png) | assets/backgrounds/lvl1.png | meadow village under siege |
| 1-2 | [lvl2.png](lvl2.png) | assets/backgrounds/lvl2.png | burning ruined city |
| 1-3 | [lvl3.png](lvl3.png) | assets/backgrounds/lvl3.png | underground gravity reactor |
| 1-4 | [lvl4.png](lvl4.png) | assets/backgrounds/lvl4.png | floating fortress |

![Level 1](lvl1.png)
![Level 2](lvl2.png)
![Level 3](lvl3.png)
![Level 4](lvl4.png)

One fixed image per chapter; workshop and boss arena are foreground changes, not additional backgrounds. Decorative hazards in the image do not collide. Use Phaser this.load.image with Vite base-relative URLs. Center a single image at GAME.WIDTH/2, GAME.HEIGHT/2 with scrollFactor(0), depth DEPTH.background; scale = max(GAME.WIDTH / image.width, GAME.HEIGHT / image.height). Use a subtle dark overlay if necessary. Never stretch to the entire world or generate replacement backgrounds with code. Keep source and runtime copies byte-identical; credit AI-assisted original raster art in README. Runtime files are present but scene integration/playtesting remains pending.
