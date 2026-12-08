import { describe, expect, it } from 'vitest';
import {gravityOffset, awayVelocity, towardSurface, flippedBodyOffsetY} from '../../src/utils/gravity';
describe('personal gravity',()=>{
  it('leaves world gravity intact and reverses only net player gravity',()=>{
    expect(1900+gravityOffset(1,1900)).toBe(1900);
    expect(1900+gravityOffset(-1,1900)).toBe(-1900);
    expect(1200+gravityOffset(-1,1200)).toBe(-1200);
  });
  it('jumps away from either support and recognizes falling',()=>{
    expect(awayVelocity(1,650)).toBe(-650);
    expect(awayVelocity(-1,650)).toBe(650);
    expect(towardSurface(-1,-200)).toBe(200);
    expect(towardSurface(-1,200)).toBe(-200);
  });
  it('mirrors the collision body within the original frame',()=>{
    expect(flippedBodyOffsetY(1,64,34,18)).toBe(18);
    expect(flippedBodyOffsetY(-1,64,34,18)).toBe(12);
  });
});
