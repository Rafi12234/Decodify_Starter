import {describe,it,expect} from 'vitest';
import {STORIES,afterChapter} from '../../src/content/cutscenes';
describe('campaign cinematics',()=>{
 it('maps the four completed chapters to matching interludes',()=>{
  expect(['1-1','1-2','1-3','1-4'].map(afterChapter)).toEqual(['after-1','after-2','after-3','victory']);
  expect(afterChapter('unknown')).toBeUndefined();
 });
 it('contains readable scripts, legal backgrounds and bounded playback times',()=>{
  expect(Object.keys(STORIES)).toHaveLength(8);
  for(const story of Object.values(STORIES)){
    expect(story.panels.length).toBeGreaterThanOrEqual(2);
    for(const p of story.panels){
      expect([1,2,3,4]).toContain(p.background);
      expect(p.ms).toBeGreaterThan(p.dialogue.length*21+1500);
      expect(p.ms).toBeLessThanOrEqual(9000);
      expect(p.speaker.length).toBeGreaterThan(0);
      expect(p.cast.every(c=>c.x>=0&&c.x<=960)).toBe(true);
    }
  }
 });
});
