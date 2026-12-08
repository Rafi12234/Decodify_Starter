# Level 4 — The Final Reckoning

Branch: Rafi-Samanta. All four chapters registered; this final chapter reuses the shared Player gravity controller, CityStage weapon/projectile logic and LabStage switch/laser logic.

## Story and objectives
The Guardian reaches Vortex's floating fortress to save Keeper. Start with upgraded sword, blaster, 100 energy and gravity unlocked. Two additional lives are granted once on entering the chapter (a fresh direct run begins with five; carried lives are preserved and increased by two). R and death retries do not repeatedly grant the bonus. Development-only + remains separate.

180 seconds to activate three security switches (ceiling, floor, ceiling), then E rescue Keeper. Four alternating solid barriers require gravity inversion. The arena gate opens only after all switches and Keeper. Entering closes the gate behind the player and freezes the approach timer. Vortex transforms into the giant Gravity Titan. After defeating him the core chamber opens; press E near the core, then reach the final goal. The victory screen celebrates the rescue and shows a glowing surviving fragment.

## Combat and artwork
Original uploaded lvl4.png, exact boss.png copied to public/assets/characters/source/titan.png. Eight individually selected pose rectangles normalized at a common anchor into 320×280 frames. Visible standing Titan height ~210 px vs ~42 px Guardian (~5×); no giant contact collider. The separate glowing chest weak point at roughly y=353 is reachable by a full jump, gravity descent or a blaster shot. Boss stays in its arena, using windup, slam, beam, recovery and defeated poses. The custom Titan is the selected appearance; native Rune Golem pack remains an approved fallback. Static PNG sources contain discrete poses rather than complete native animation cycles.

Titan 1000 HP. Phase 1 (>660 HP): slam and close punch; phase 2 (>330 HP): beam, slam and punch; phase 3 (<=330): ceiling strike, gravity pulse, beam and slam. Telegraph 1.2s (1s in phase 3), active 0.65s, recover 3.2s. Warning lane freezes its target at telegraph; stay out of the lane. Attack damage only at the glowing exposed core during recovery. J 60 damage, K 80 damage/10 energy; once per attack/projectile. Energy recharges 10/sec in arena. The boss is stationary by design; no forced gravity reversal or summons to avoid unavoidable hits. Attack lane collision separate from visual sprite. Timer/attack cycle use active scene time, pausing together.

## Map
100×17, 9 elite guards (240 HP), 7 elite eyes (220 HP, double shots), 32 coins, 12 energy pickups, six lasers, six ceiling spikes, five floor spikes, toxic gap. Elite guards use tinted uploaded goblin sprites rather than a separate skeleton pack. G flips gravity, E activates switch/rescues/neutralizes core, J sword, K blaster, Space jump, A/D movement. Mobile retains G/E/J/K. All four level-select cards fit within the existing 960×540 viewport. Old completed best entries unlock the registered successor without needing U; U remains available for judges.

## Verification
Unit test cases cover fortress gating, frozen timer, boss recovery/phase/HP rules, two-life bonus and old save migration. Structural map/entity/objective/art checks and actual gameplay verification are distinct: run npm run check and npm run test:e2e, manually play all four levels and tune difficulty. No claim of complete browser playtesting or bug-free release. 
