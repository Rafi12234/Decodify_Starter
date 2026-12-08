import {describe,it,expect} from 'vitest';
import {meleeHits} from '../../src/utils/melee';
const player={left:90,right:110,top:50,bottom:84};
const right={left:130,right:150,top:56,bottom:84};
const left={left:50,right:70,top:56,bottom:84};
describe('starter blade hit area',()=>{
 it('hits enemies only on the facing side',()=>{
  expect(meleeHits(player,right,1)).toBe(true);
  expect(meleeHits(player,left,1)).toBe(false);
  expect(meleeHits(player,left,-1)).toBe(true);
  expect(meleeHits(player,right,-1)).toBe(false);
 });
 it('rejects distant enemies and enemies on different elevations',()=>{
  expect(meleeHits(player,{...right,left:150,right:170},1)).toBe(false);
  expect(meleeHits(player,{...right,top:0,bottom:20},1)).toBe(false);
 });
});
