/** Framework-free melee geometry; the attack starts at the hero torso. */
export interface HitBounds { left: number; right: number; top: number; bottom: number }
export function meleeHits(player: HitBounds, enemy: HitBounds, direction: number): boolean {
  const center = (player.left + player.right) / 2;
  const left = direction < 0 ? center - 46 : center;
  const right = direction < 0 ? center : center + 46;
  return enemy.right > left && enemy.left < right &&
    enemy.bottom > player.top - 6 && enemy.top < player.bottom + 6;
}
