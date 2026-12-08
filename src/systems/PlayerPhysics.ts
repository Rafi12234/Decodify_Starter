import type { GravityDirection, PlayerAnimState } from '@/types';

/**
 * Pure, framework-free gravity math and animation priority resolver.
 * Shared by `Player` and unit tests so physics invariants are verified in Node.
 */

/**
 * Per-body gravity Y offset added to Arcade's positive world gravity (`TUNING.gravity`).
 *  - g = +1 (floor): offset = 0  → net accel = +worldGravity
 *  - g = -1 (ceiling): offset = -2 * worldGravity → net accel = -worldGravity
 */
export function computeGravityOffsetY(gravityDir: GravityDirection, worldGravity: number): number {
  return gravityDir < 0 ? -2 * worldGravity : 0;
}

/** Signed initial velocity when jumping away from the current gravity surface. */
export function computeJumpVelocity(gravityDir: GravityDirection, jumpSpeed: number): number {
  return -gravityDir * Math.abs(jumpSpeed);
}

/** True when the body is currently moving away from its gravity surface (ascending). */
export function isMovingAwayFromGravity(
  velocityY: number,
  gravityDir: GravityDirection,
): boolean {
  return velocityY * gravityDir < 0;
}

/** Compute vertical body offset when sprite is flipped vertically (`flipY`). */
export function computeFlippedOffsetY(
  spriteHeight: number,
  bodyHeight: number,
  normalOffsetY: number,
  gravityDir: GravityDirection,
): number {
  if (gravityDir > 0) return normalOffsetY;
  return Math.max(0, spriteHeight - bodyHeight - normalOffsetY);
}

export interface AnimPriorityInput {
  dead: boolean;
  hurtActive: boolean;
  attackActive: boolean;
  interactActive: boolean;
  landActive: boolean;
  onGround: boolean;
  velocityX: number;
  velocityY: number;
  gravityDir: GravityDirection;
}

/**
 * Strict animation priority state machine:
 * Death → Hurt → Attack → Interact → Landing → Jump/Fall → Running → Idle
 */
export function resolvePlayerAnimState(state: AnimPriorityInput): PlayerAnimState {
  if (state.dead) return 'death';
  if (state.hurtActive) return 'hurt';
  if (state.attackActive) return 'attack';
  if (state.interactActive) return 'interact';
  if (state.onGround && state.landActive) return 'land';
  if (!state.onGround) {
    return isMovingAwayFromGravity(state.velocityY, state.gravityDir) ? 'jump' : 'fall';
  }
  if (Math.abs(state.velocityX) > 18) return 'run';
  return 'idle';
}
