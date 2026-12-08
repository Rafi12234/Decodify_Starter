# Approved static chapter backgrounds (raster artwork)
**Installation status:** PENDING_BINARY_UPLOAD — JPG artwork has been prepared separately; old SVGs are superseded and are retained only until the raster files can be installed. Do not load SVGs in the campaign. The art package installs the four JPGs, removes the four obsolete SVGs, and copies the JPGs byte-for-byte into public/assets/backgrounds/.

| Chapter | Approved filename | Scene |
|---|---|---|
| 1-1 | `level-1-meadow.jpg` | colorful meadow village under siege, sunset, smoke and distant fortress |
| 1-2 | `level-2-city.jpg` | burning ruined city, destroyed gate, orange fire and smoke |
| 1-3 | `level-3-laboratory.jpg` | cyan/violet underground gravity reactor, crystals, dangerous machinery |
| 1-4 | `level-4-fortress.jpg` | enormous floating fortress, red energy vortex, purple lightning |

The generated 2D game backgrounds are resized/cropped to exactly 960×540 (16:9), high-quality JPG. One image per chapter; no separate workshop or boss image. Images contain no live entities or collision geometry. Decorative flames, lasers, cages and rocks in the background do not cause damage. The level's separate foreground collision and sprites determine gameplay. Use one local, fixed-screen image behind the world with scrollFactor(0), depth DEPTH.background. Load using this.load.image; do not draw the background using code or fetch it at runtime. A subtle dark overlay is permitted if needed for foreground readability. Keep the docs source and runtime copies byte-identical. Credit AI-assisted original raster backgrounds in README.
