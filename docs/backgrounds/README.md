# Static chapter background art
Original static SVG files created for this design handoff, sized 960×540 (16:9). SVG is an image format; these are authored vector/pixel-style landscapes, not raster AI-generated images. All background geometry is decorative. Do not collide with it. Runtime copy destination is public/assets/backgrounds/ with exactly the same filename. Render screen-fixed behind foreground. Keep docs as source of truth; if artwork changes update both source and runtime copy in the same commit.

| Chapter ID | Source file / runtime filename | Theme |
|---|---|---|
| 1-1 | [level-1-meadow.svg](level-1-meadow.svg) | rural village under invasion, green/teal dusk |
| 1-2 | [level-2-city.svg](level-2-city.svg) | ruined burning city, orange smoke, workshop foreground |
| 1-3 | [level-3-laboratory.svg](level-3-laboratory.svg) | underground gravity lab, cyan/violet |
| 1-4 | [level-4-fortress.svg](level-4-fortress.svg) | floating dark fortress, storm and purple core |

One image per chapter; no separate workshop or boss backdrop. Foreground platforms, NPCs, enemies, fire collision, boss and UI are separate. Use low contrast behind game sprites. Preload from local assets; no remote image request. Verify at 960×540 and scaled mobile dimensions. These files are not yet wired into the game.
