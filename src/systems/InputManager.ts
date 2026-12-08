/**
 * One global input abstraction: keyboard today, touch (and whatever you add)
 * behind the same four intents.
 *
 * Game code never asks "is Space down?" — it asks for the *intent*:
 * `input.left`, `input.right`, `input.jumpHeld`, `input.consumeJump()`.
 */

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const DOWN_KEYS = ['ArrowDown', 'KeyS'];
const JUMP_KEYS = ['Space', 'KeyZ', 'KeyW', 'ArrowUp'];

const CAPTURED = new Set([...LEFT_KEYS, ...RIGHT_KEYS, ...DOWN_KEYS, ...JUMP_KEYS, 'KeyE', 'KeyJ', 'KeyK', 'KeyG']);

class InputManager {
  private held = new Set<string>();
  private jumpQueued = false;
  private interactQueued = false;
  private meleeQueued = false;
  private blastQueued = false;
  private gravityQueued = false;
  private touch = { left: false, right: false, jump: false, interact: false, down: false, melee: false, blast: false, gravity: false };

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (CAPTURED.has(event.code)) {
      event.preventDefault();
      if (event.repeat) return;
      this.held.add(event.code);
      if (JUMP_KEYS.includes(event.code)) this.jumpQueued = true;
      if (event.code === 'KeyE') this.interactQueued = true;
      if (event.code === 'KeyJ') this.meleeQueued = true;
      if (event.code === 'KeyK') this.blastQueued = true;
      if (event.code === 'KeyG') this.gravityQueued = true;
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (CAPTURED.has(event.code)) {
      event.preventDefault();
      this.held.delete(event.code);
    }
  };

  private onBlur = (): void => {
    this.held.clear();
    this.touch.left = this.touch.right = this.touch.jump = this.touch.interact = this.touch.down = this.touch.melee = this.touch.blast = this.touch.gravity = false;
    this.clearTransient();
  };

  get left(): boolean {
    return this.touch.left || LEFT_KEYS.some((k) => this.held.has(k));
  }

  get right(): boolean {
    return this.touch.right || RIGHT_KEYS.some((k) => this.held.has(k));
  }

  get down(): boolean {
    return this.touch.down || DOWN_KEYS.some((k) => this.held.has(k));
  }

  /** True while a jump button is held — used for variable jump height. */
  get jumpHeld(): boolean {
    return this.touch.jump || JUMP_KEYS.some((k) => this.held.has(k));
  }

  /**
   * Returns true exactly once per jump press. The player calls this every
   * frame; the result feeds the jump buffer.
   */
  consumeJump(): boolean {
    if (!this.jumpQueued) return false;
    this.jumpQueued = false;
    return true;
  }

  consumeInteract(): boolean {
    const queued = this.interactQueued;
    this.interactQueued = false;
    return queued;
  }

  consumeMelee(): boolean {
    const queued = this.meleeQueued;
    this.meleeQueued = false;
    return queued;
  }

  consumeBlast(): boolean { const queued = this.blastQueued; this.blastQueued = false; return queued; }

  consumeGravity(): boolean { const queued = this.gravityQueued; this.gravityQueued = false; return queued; }

  /** Called by on-screen touch buttons. */
  setTouch(action: 'left' | 'right' | 'jump' | 'interact' | 'down' | 'melee' | 'blast' | 'gravity', down: boolean): void {
    const fresh = down && !this.touch[action];
    this.touch[action] = down;
    if (action === 'jump' && fresh) this.jumpQueued = true;
    if (action === 'interact' && fresh) this.interactQueued = true;
    if (action === 'melee' && fresh) this.meleeQueued = true;
    if (action === 'blast' && fresh) this.blastQueued = true;
    if (action === 'gravity' && fresh) this.gravityQueued = true;
  }

  /** Drop transient state between levels so a held key does not leak. */
  clearTransient(): void {
    this.jumpQueued = this.interactQueued = this.meleeQueued = this.blastQueued = this.gravityQueued = false;
  }

  /** Clear held keys and mobile buttons at cinematic boundaries. */
  resetForCutscene():void {this.onBlur();}

  destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}

export const input = new InputManager();
