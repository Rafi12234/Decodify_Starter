/**
 * One global input abstraction: keyboard today, touch (and whatever you add)
 * behind unified gameplay intents.
 *
 * Game code never asks "is Space down?" — it asks for the *intent*:
 * `input.left`, `input.right`, `input.jumpHeld`, `input.consumeJump()`,
 * `input.consumeInteract()`, `input.consumeMelee()`, `input.consumeBlast()`,
 * `input.consumeGravity()`, `input.consumeHint()`.
 */

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const DOWN_KEYS = ['ArrowDown', 'KeyS'];
const JUMP_KEYS = ['Space', 'KeyZ', 'KeyW', 'ArrowUp'];
const INTERACT_KEYS = ['KeyE'];
const MELEE_KEYS = ['KeyJ'];
const BLAST_KEYS = ['KeyK'];
const GRAVITY_KEYS = ['KeyG'];
const HINT_KEYS = ['KeyH'];

const CAPTURED = new Set([
  ...LEFT_KEYS,
  ...RIGHT_KEYS,
  ...DOWN_KEYS,
  ...JUMP_KEYS,
  ...INTERACT_KEYS,
  ...MELEE_KEYS,
  ...BLAST_KEYS,
  ...GRAVITY_KEYS,
  ...HINT_KEYS,
]);

export type TouchAction =
  | 'left'
  | 'right'
  | 'jump'
  | 'interact'
  | 'melee'
  | 'blast'
  | 'gravity'
  | 'hint';

class InputManager {
  private held = new Set<string>();
  private jumpQueued = false;
  private interactQueued = false;
  private meleeQueued = false;
  private blastQueued = false;
  private gravityQueued = false;
  private hintQueued = false;

  private touch: Record<TouchAction, boolean> = {
    left: false,
    right: false,
    jump: false,
    interact: false,
    melee: false,
    blast: false,
    gravity: false,
    hint: false,
  };

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!CAPTURED.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    this.held.add(event.code);

    if (JUMP_KEYS.includes(event.code)) this.jumpQueued = true;
    if (INTERACT_KEYS.includes(event.code)) this.interactQueued = true;
    if (MELEE_KEYS.includes(event.code)) this.meleeQueued = true;
    if (BLAST_KEYS.includes(event.code)) this.blastQueued = true;
    if (GRAVITY_KEYS.includes(event.code)) this.gravityQueued = true;
    if (HINT_KEYS.includes(event.code)) this.hintQueued = true;
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (!CAPTURED.has(event.code)) return;
    event.preventDefault();
    this.held.delete(event.code);
  };

  private onBlur = (): void => {
    this.held.clear();
    for (const key of Object.keys(this.touch) as TouchAction[]) {
      this.touch[key] = false;
    }
  };

  get left(): boolean {
    return this.touch.left || LEFT_KEYS.some((k) => this.held.has(k));
  }

  get right(): boolean {
    return this.touch.right || RIGHT_KEYS.some((k) => this.held.has(k));
  }

  get down(): boolean {
    return DOWN_KEYS.some((k) => this.held.has(k));
  }

  /** True while a jump button is held — used for variable jump height. */
  get jumpHeld(): boolean {
    return this.touch.jump || JUMP_KEYS.some((k) => this.held.has(k));
  }

  /** Returns true exactly once per jump press. */
  consumeJump(): boolean {
    if (!this.jumpQueued) return false;
    this.jumpQueued = false;
    return true;
  }

  /** Returns true exactly once per E / Interact press (rescue, switch, core). */
  consumeInteract(): boolean {
    if (!this.interactQueued) return false;
    this.interactQueued = false;
    return true;
  }

  /** Returns true exactly once per J / Blade attack press. */
  consumeMelee(): boolean {
    if (!this.meleeQueued) return false;
    this.meleeQueued = false;
    return true;
  }

  /** Returns true exactly once per K / Energy Blaster press. */
  consumeBlast(): boolean {
    if (!this.blastQueued) return false;
    this.blastQueued = false;
    return true;
  }

  /** Returns true exactly once per G / Gravity Flip press. */
  consumeGravity(): boolean {
    if (!this.gravityQueued) return false;
    this.gravityQueued = false;
    return true;
  }

  /** Returns true exactly once per H / Keeper Tactical Hint press. */
  consumeHint(): boolean {
    if (!this.hintQueued) return false;
    this.hintQueued = false;
    return true;
  }

  /** Called by on-screen touch buttons (and tests). */
  setTouch(action: TouchAction, down: boolean): void {
    const wasDown = this.touch[action];
    this.touch[action] = down;
    if (down && !wasDown) {
      if (action === 'jump') this.jumpQueued = true;
      else if (action === 'interact') this.interactQueued = true;
      else if (action === 'melee') this.meleeQueued = true;
      else if (action === 'blast') this.blastQueued = true;
      else if (action === 'gravity') this.gravityQueued = true;
      else if (action === 'hint') this.hintQueued = true;
    }
  }

  /** Drop transient edge-trigger state between levels/restarts. */
  clearTransient(): void {
    this.jumpQueued = false;
    this.interactQueued = false;
    this.meleeQueued = false;
    this.blastQueued = false;
    this.gravityQueued = false;
    this.hintQueued = false;
  }

  destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}

export const input = new InputManager();
