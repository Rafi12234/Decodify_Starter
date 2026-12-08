import { expect, test, type Page } from '@playwright/test';

/**
 * End-to-end smoke tests.
 *
 * They prove the built game boots, reaches a level, survives input, completes
 * a level, unlocks the next one, and starts it — all without a runtime error.
 *
 *   npx playwright install chromium
 *   npm run test:e2e
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((scene: any) => scene.scene.key as string);
  });
}

async function bootToTitle(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__;
    return Boolean(game?.isBooted);
  });
  await page.waitForTimeout(700);
  await expect.poll(() => activeScenes(page)).toContain('Title');
}

async function skipCinematic(page: Page, id: string): Promise<void> {
  await expect.poll(()=>page.evaluate(()=>{
    const game=(window as any).__DECODIFY__;
    return game.scene.isActive('Cutscene') ? game.scene.getScene('Cutscene').dataIn.id : null;
  })).toBe(id);
  await page.keyboard.press('Escape');
  await expect.poll(()=>activeScenes(page)).not.toContain('Cutscene');
}
async function enterSelect(page: Page): Promise<void> {
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await skipCinematic(page,'opening');
  await expect.poll(()=>activeScenes(page)).toContain('LevelSelect');
}
async function bootToLevel(page: Page): Promise<void> {
  await enterSelect(page);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);

  const scenes = await activeScenes(page);
  expect(scenes).toContain('Game');
  expect(scenes).toContain('Hud');
}

test('boots, starts 1-1, and survives movement input', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(350);
  await page.keyboard.press('Space');
  await page.waitForTimeout(350);
  await page.keyboard.up('ArrowRight');

  expect(errors, errors.join('\n')).toEqual([]);
});

test('completing 1-1 unlocks 1-2 and Enter starts the next level', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  // First prove the exit is locked, then use actual E presses to free the four captives.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });
  await page.waitForTimeout(300);
  expect(await activeScenes(page)).toContain('Game');
  for (const id of ['l1-mira','l1-rowan','l1-luma','l1-keeper']) {
    await page.evaluate((id) => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      const captive = scene.captives.find((c: any) => c.rescueId === id);
      scene.player.body.reset(captive.x, captive.y - 4);
    }, id);
    await page.keyboard.press('e');
    await page.waitForTimeout(100);
  }
  await expect.poll(() => page.evaluate(() => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game').mission.snapshot().rescued)).toBe(4);
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });

  await expect.poll(()=>activeScenes(page)).toContain('Cutscene');
  const savedBeforeCinematic=await page.evaluate(()=>JSON.parse(localStorage.getItem('decodify.save.v1')??'null'));
  expect(savedBeforeCinematic.unlocked).toContain('1-2');
  await skipCinematic(page,'after-1');
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  const result = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Result');
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return {
      outcome: scene?.result?.outcome ?? null,
      unlocked: save?.unlocked ?? [],
      best: save?.best ?? {},
    };
  });

  expect(result.outcome).toBe('complete');
  expect(result.unlocked).toContain('1-2');
  expect(result.best['1-1']).toBeTruthy();

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && scene?.levelDef?.id === '1-2';
    },
    null,
    { timeout: 8000 },
  );

  expect(await activeScenes(page)).toContain('Hud');
  expect(errors, errors.join('\n')).toEqual([]);
});


test('mission timer pauses and R resets the rescue attempt', async ({ page }) => {
  await bootToLevel(page);
  const snapshot = () => page.evaluate(() => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game').mission.snapshot());
  await page.keyboard.press('Escape');
  await expect.poll(() => activeScenes(page)).toContain('Pause');
  const paused = await snapshot();
  await page.waitForTimeout(1250);
  expect(await snapshot()).toEqual(paused);
  await page.keyboard.press('Escape');
  await expect.poll(() => activeScenes(page)).toContain('Game');
  await expect.poll(async () => (await snapshot()).remainingSeconds).toBeLessThan(paused.remainingSeconds);
  await page.keyboard.press('r');
  await expect.poll(async () => (await snapshot()).rescued).toBe(0);
  expect((await snapshot()).remainingSeconds).toBeGreaterThanOrEqual(179);
});


test('starter sword defeats a nearby monster', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const enemy = scene.groups.enemies.getChildren().find((e: any) => e.alive);
    // Isolate the target and position the player just outside contact range.
    scene.groups.enemies.getChildren().forEach((e: any) => {
      if (e !== enemy) { e.body.enable = false; e.alive = false; }
    });
    enemy.body.reset(480, 432);
    scene.player.body.reset(448, 432);
    scene.player.facing = 1;
    scene.player.setFlipX(false);
    scene.testSwordTarget = enemy;
  });
  await page.keyboard.press('j');
  await expect.poll(() => page.evaluate(() => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    return scene.testSwordTarget.alive;
  })).toBe(false);
  await page.waitForTimeout(500);
  expect(errors, errors.join('\n')).toEqual([]);
});


test('Chapter 2 workshop unlocks both weapons before timer, then requires the elite crystal and all five rescues', async ({page})=>{
  const errors=collectErrors(page);
  await enterSelect(page);
  await page.keyboard.press('u');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect.poll(()=>page.evaluate(()=> (window as any).__DECODIFY__.scene.getScene('Game').levelDef?.id)).toBe('1-2');
  const snap=()=>page.evaluate(()=> (window as any).__DECODIFY__.scene.getScene('Game').mission.snapshot());
  const moveTo=async(x:number,y:number)=>page.evaluate(([x,y])=>{(window as any).__DECODIFY__.scene.getScene('Game').player.body.reset(x,y);},[x,y]);
  await expect.poll(async()=> (await snap()).timerRunning).toBe(false);
  await page.waitForTimeout(1100);
  expect((await snap()).remainingSeconds).toBe(210);
  await moveTo(304,460);await page.keyboard.press('e');
  await expect.poll(async()=> (await snap()).weapons).toBe(1);
  expect((await snap()).timerRunning).toBe(false);
  await moveTo(432,460);await page.keyboard.press('e');
  await expect.poll(async()=> (await snap()).weapons).toBe(2);
  expect((await snap()).energy).toBe(100);
  await skipCinematic(page,'weapons');
  await moveTo(570,460);
  await expect.poll(async()=> (await snap()).timerRunning).toBe(true);
  await page.keyboard.press('k');
  await expect.poll(async()=> (await snap()).energy).toBe(90);
  await page.evaluate(()=>{
    const scene=(window as any).__DECODIFY__.scene.getScene('Game');
    scene.groups.enemies.getChildren().forEach((e:any)=>{if(!e.elite){e.alive=false;e.body.enable=false;}});
  });
  for(const id of ['l2-ada','l2-bram','l2-cora','l2-dain','l2-elin']){
    await page.evaluate(id=>{const s=(window as any).__DECODIFY__.scene.getScene('Game');const c=s.captives.find((c:any)=>c.rescueId===id);s.player.body.reset(c.x,c.y-4);},id);
    await page.keyboard.press('e');await page.waitForTimeout(120);
  }
  await expect.poll(async()=> (await snap()).rescued).toBe(5);
  expect((await snap()).canExit).toBe(false);
  await page.evaluate(()=>{const s=(window as any).__DECODIFY__.scene.getScene('Game');const e=s.groups.enemies.getChildren().find((e:any)=>e.elite);s.hitEnemy(e,200,s.time.now);});
  await page.waitForTimeout(500);
  await moveTo(3472,460);
  await expect.poll(async()=> (await snap()).canExit).toBe(true);
  await moveTo(3536,460);
  await skipCinematic(page,'after-2');
  await expect.poll(()=>activeScenes(page)).toContain('Result');
  expect(errors,errors.join('\n')).toEqual([]);
});


test('Chapter 3 reactor unlocks personal gravity and gates escape on both switches and three fragments', async ({page})=>{
  const errors=collectErrors(page);
  await enterSelect(page);
  await page.keyboard.press('u');
  await page.waitForTimeout(300);
  await page.keyboard.press('3');
  await expect.poll(()=>page.evaluate(()=> (window as any).__DECODIFY__.scene.getScene('Game').levelDef?.id)).toBe('1-3');
  const snap=()=>page.evaluate(()=>{const s=(window as any).__DECODIFY__.scene.getScene('Game');return {...s.mission.snapshot(),sign:s.player.gravitySign,worldGravity:s.physics.world.gravity.y,personalGravity:s.player.body.gravity.y,grounded:s.player.grounded};});
  const moveTo=async(x:number,y:number)=>page.evaluate(([x,y])=>{const s=(window as any).__DECODIFY__.scene.getScene('Game');s.player.body.reset(x,y);},[x,y]);
  const initial=await snap();
  expect(initial).toMatchObject({gravityUnlocked:false,remainingSeconds:240,energy:100,sign:1});
  await page.keyboard.press('g');await page.waitForTimeout(200);
  expect((await snap()).sign).toBe(1);
  await moveTo(9*32+16,460);
  await expect.poll(async()=> (await snap()).gravityUnlocked).toBe(true);
  await expect.poll(()=>activeScenes(page)).toContain('Cutscene');
  const beforeStory=await snap();
  await page.waitForTimeout(1300);
  expect(await snap()).toEqual(beforeStory);
  await skipCinematic(page,'awakening');
  expect((await snap()).canExit).toBe(false);
  await page.keyboard.press('g');
  await expect.poll(async()=> (await snap()).sign).toBe(-1);
  expect((await snap()).worldGravity).toBe(initial.worldGravity);
  expect((await snap()).personalGravity).toBe(-2*initial.worldGravity);
  await expect.poll(async()=> (await snap()).grounded).toBe(true);
  await moveTo(18*32+16,148);
  await expect.poll(async()=> (await snap()).grounded).toBe(true);
  await page.keyboard.press('e');
  await expect.poll(async()=> (await snap()).switches).toBe(1);
  await page.evaluate(()=>{const s=(window as any).__DECODIFY__.scene.getScene('Game');for(const e of s.groups.enemies.getChildren()){e.alive=false;e.body.enable=false;}});
  await moveTo(34*32+16,148);
  await expect.poll(async()=> (await snap()).fragments).toBe(1);
  await page.waitForTimeout(450);await page.keyboard.press('g');
  await expect.poll(async()=> (await snap()).sign).toBe(1);
  await moveTo(48*32+16,460);
  await expect.poll(async()=> (await snap()).grounded).toBe(true);
  await page.keyboard.press('e');
  await expect.poll(async()=> (await snap()).switches).toBe(2);
  await moveTo(59*32+16,460);
  await expect.poll(async()=> (await snap()).fragments).toBe(2);
  await page.waitForTimeout(450);await page.keyboard.press('g');
  await expect.poll(async()=> (await snap()).sign).toBe(-1);
  await moveTo(77*32+16,148);
  await expect.poll(async()=> (await snap()).canExit).toBe(true);
  await page.waitForTimeout(450);await page.keyboard.press('g');
  await expect.poll(async()=> (await snap()).sign).toBe(1);
  await moveTo(100*32+16,460);
  await skipCinematic(page,'after-3');
  await expect.poll(()=>activeScenes(page)).toContain('Result');
  expect(errors,errors.join('\n')).toEqual([]);
});

test('opening skip persists and C replays it without erasing progress',async({page})=>{
 const errors=collectErrors(page);
 await enterSelect(page);
 await page.reload();
 await expect.poll(()=>activeScenes(page)).toContain('Title');
 await page.keyboard.press('Enter');
 await expect.poll(()=>activeScenes(page)).toContain('LevelSelect');
 await page.keyboard.press('Escape');
 await expect.poll(()=>activeScenes(page)).toContain('Title');
 await page.keyboard.press('c');
 await skipCinematic(page,'opening');
 await expect.poll(()=>activeScenes(page)).toContain('LevelSelect');
 expect(errors,errors.join('\n')).toEqual([]);
});

test('final reveal pauses the encounter and victory routes to results',async({page})=>{
 const errors=collectErrors(page);
 await enterSelect(page);await page.keyboard.press('u');
 await page.keyboard.press('4');
 await expect.poll(()=>page.evaluate(()=> (window as any).__DECODIFY__.scene.getScene('Game').levelDef?.id)).toBe('1-4');
 // Controlled state setup; tests scene flow, not a full boss playthrough.
 await page.evaluate(()=>{
   const s=(window as any).__DECODIFY__.scene.getScene('Game');
   for(const e of s.groups.enemies.getChildren()){e.alive=false;e.body.enable=false;}
   for(const id of ['l4-switch-a','l4-switch-b','l4-switch-c'])s.mission.activateSwitch(id);
   s.mission.rescue('l4-keeper');s.player.body.reset(72*32+16,460);
 });
 await expect.poll(()=>activeScenes(page)).toContain('Cutscene');
 const state=()=>page.evaluate(()=>{const s=(window as any).__DECODIFY__.scene.getScene('Game');return {snapshot:s.mission.snapshot(),fight:s.fortress.fight.state,hp:s.fortress.fight.hp};});
 const before=await state();await page.waitForTimeout(1200);expect(await state()).toEqual(before);
 await skipCinematic(page,'titan');
 await page.evaluate(()=>{
   const s=(window as any).__DECODIFY__.scene.getScene('Game');
   s.mission.defeatBoss();s.mission.neutralizeCore();s.completeLevel();
 });
 await skipCinematic(page,'victory');
 await expect.poll(()=>activeScenes(page)).toContain('Result');
 expect(await page.evaluate(()=> (window as any).__DECODIFY__.scene.getScene('Result').result.outcome)).toBe('complete');
 expect(errors,errors.join('\n')).toEqual([]);
});
