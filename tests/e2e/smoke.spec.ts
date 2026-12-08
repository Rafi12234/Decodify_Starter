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

async function bootToLevel(page: Page): Promise<void> {
  await bootToTitle(page);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect(await activeScenes(page)).toContain('LevelSelect');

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
