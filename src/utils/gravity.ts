export type GravitySign = 1 | -1;
/** The world remains positive. Only the player's Arcade body gets an offset. */
export const gravityOffset = (sign: GravitySign, worldGravity: number): number => (sign - 1) * worldGravity;
export const awayVelocity = (sign: GravitySign, strength: number): number => -sign * strength;
export const towardSurface = (sign: GravitySign, velocity: number): number => sign * velocity;
export const flippedBodyOffsetY = (sign: GravitySign, frameHeight: number, height: number, offsetY: number): number =>
  sign === 1 ? offsetY : frameHeight - height - offsetY;
