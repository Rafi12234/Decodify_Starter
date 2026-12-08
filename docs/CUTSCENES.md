# Cinematic campaign
Eight skippable motion-comic sequences use the four approved PNG backgrounds and high-resolution individual crops of the original uploaded hero, Keeper, monster and Titan sheets, plus the credited civilian sprites. No new character designs, external videos or newly generated cinematic paintings. Props, light, particles and crystal effects are drawn in Phaser; music is an original synthesized arpeggio sharing existing mute state. Title uses the approved meadow image.

| ID | Trigger | Beats | Next |
|---|---|---:|---|
| opening | First title play (C replays) | 4 | Level select |
| after-1 | Successful chapter 1 exit | 3 | Result, then chapter 2 |
| weapons | Both workshop weapons equipped | 2 | Resume chapter 2 |
| after-2 | Successful chapter 2 exit | 3 | Result, then chapter 3 |
| awakening | Reactor grants gravity | 3 | Resume chapter 3 |
| after-3 | Successful chapter 3 exit | 3 | Result, then chapter 4 |
| titan | Final arena entered | 3 | Resume chapter 4 |
| victory | Successful final exit after core neutralized | 4 | Campaign result |

Scripts: src/content/cutscenes.ts. Renderer: src/scenes/CutsceneScene.ts. Panels have animated artwork, timed subtitles, scene label, progress line, music and effects. Subtitles occupy a dedicated bottom band. SPACE/ENTER reveals unfinished text or advances, NEXT supports touch, ESC/SKIP skips the sequence, SOUND toggles mute. Automatic advancement 5.5–8.5s per panel. Opening plays before level selection, preserving U and direct selection. Opening and mini-scenes are remembered in an additive v1 save field; retries do not replay viewed mini-scenes. Completion interludes replay on success, not game over. C replays opening; R twice resets watched state along with saved progress.

Progress saves before chapter interludes. In-game reveals pause Game and Hud together and resume the identical attempt. Input clears at both boundaries. No change to mission criteria or boss balance.

Unit and smoke tests added for script mapping, timing, save compatibility, skipping, paused reactor/Titan states and victory routing. Run npm run check and npm run test:e2e locally. Assistant environment cannot resolve GitHub/npm hosts for local checkout; actual browser playthrough remains unverified.
