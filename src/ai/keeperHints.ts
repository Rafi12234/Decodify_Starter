import { ask } from '@/ai/client';
import { bus } from '@/core/EventBus';

export const CHAPTER_DIALOGUE = {
  l1Intro: [
    'Meadow World is under siege! Monsters have caged the villagers across the valley.',
    'Free all four captives—including Keeper—to unlock the path to his workshop.',
  ],
  l1KeeperRescue: [
    'These creatures are following someone’s orders. Come to my workshop. We have little time.',
  ],
  l2Intro: [
    'Grab the Guardian Blade and Energy Blaster from the workbench to open the city gate.',
  ],
  l2VortexTransmission: [
    'Lord Vortex: "You have saved a few lives, Guardian. But you cannot save them all."',
  ],
  l3Intro: [
    'Reactor Log: "Gravity Core experiment failed. Vortex has become the anomaly."',
  ],
  l3EscapeTransmission: [
    'Lord Vortex: "Keeper is mine. Come to the fortress if you dare."',
  ],
  l4Intro: [
    'Activate all three security switches, rescue Keeper, and shatter Lord Vortex’s Gravity Core!',
  ],
  l4Ending: ['The world remembers its Last Guardian.'],
} as const;

export function fallbackHintFor(
  chapter: number,
  objective?: string,
  lastFailure?: string,
): string {
  if (lastFailure?.includes('timer')) {
    return 'Move swiftly—prioritize rescues and switches before the countdown hits zero.';
  }
  if (lastFailure?.includes('laser') || lastFailure?.includes('ceiling')) {
    return 'Time your movement around hazard cycles, or press G to invert to the safer surface.';
  }
  if (chapter === 1) {
    return 'Check higher platforms and springs—all four caged villagers must be freed (press E).';
  }
  if (chapter === 2) {
    if (objective?.toLowerCase().includes('weapon')) {
      return 'Collect both the Blade (J) and Blaster (K) in Keeper’s workshop to open the gate.';
    }
    return 'Use your Blade (J) up close to save energy for the Blaster (K), and watch for falling debris.';
  }
  if (chapter === 3) {
    return 'Press G after touching the reactor to invert gravity toward the ceiling and reach switches.';
  }
  return 'Dodge Lord Vortex’s slams and beams, then strike his glowing chest core during recovery!';
}

export function sanitizeAiReply(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[*_`#>]/g, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned || cleaned.length > 120) return null;
  return cleaned;
}

class KeeperHintService {
  private initialized = false;
  private epoch = 0;
  private inFlight = false;
  private lastRequestAt = 0;
  private readonly cooldownMs = 8_000;
  private readonly swapWindowMs = 5_500;

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    bus.on('level:started', () => {
      this.epoch += 1;
    });
    bus.on('level:complete', () => {
      this.epoch += 1;
    });
    bus.on('game:over', () => {
      this.epoch += 1;
    });

    bus.on('hint:requested', ({ chapter, objective, lastFailure }) => {
      const fallback = fallbackHintFor(chapter, objective, lastFailure);
      bus.emit('hint:show', { text: fallback, source: 'fallback' });
      void this.tryAiHint(chapter, objective, lastFailure);
    });
  }

  private async tryAiHint(
    chapter: number,
    objective: string,
    lastFailure?: string,
  ): Promise<void> {
    const now = Date.now();
    if (this.inFlight || now - this.lastRequestAt < this.cooldownMs) return;

    const requestEpoch = this.epoch;
    this.inFlight = true;
    this.lastRequestAt = now;
    const startedAt = now;

    try {
      const prompt = [
        `Chapter: ${chapter}.`,
        `Active objective: ${objective || 'complete level'}.`,
        lastFailure ? `Recent failure: ${lastFailure}.` : '',
        'Give one concise 1-sentence tactical tip (max 100 chars, no markdown).',
      ]
        .filter(Boolean)
        .join(' ');

      const raw = await ask(prompt, {
        system:
          'You are Keeper, an inventor guiding the Guardian in a 2D action platformer. Be brief and helpful.',
        temperature: 0.4,
      });

      if (this.epoch !== requestEpoch) return;
      if (Date.now() - startedAt > this.swapWindowMs) return;

      const sanitized = sanitizeAiReply(raw);
      if (sanitized) {
        bus.emit('hint:show', { text: sanitized, source: 'ai' });
      }
    } finally {
      this.inFlight = false;
    }
  }
}

export const keeperHints = new KeeperHintService();
