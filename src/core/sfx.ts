/** Original, lightweight synthesized game cues. Audio never gates gameplay. */
type Cue = 'jump' | 'coin' | 'rescue' | 'stomp' | 'slash' | 'blast' | 'hurt' | 'spring' | 'gravity' | 'complete';
const CUES: Record<Cue, {from:number;to:number;duration:number;wave:OscillatorType;gain:number}> = {
  jump: {from:280,to:520,duration:0.10,wave:'sine',gain:0.055},
  coin: {from:720,to:1200,duration:0.12,wave:'triangle',gain:0.07},
  rescue: {from:420,to:880,duration:0.28,wave:'triangle',gain:0.08},
  stomp: {from:180,to:70,duration:0.12,wave:'triangle',gain:0.08},
  blast: {from:950,to:240,duration:0.16,wave:'triangle',gain:0.06},
  slash: {from:640,to:160,duration:0.14,wave:'triangle',gain:0.065},
  hurt: {from:160,to:60,duration:0.20,wave:'triangle',gain:0.065},
  spring: {from:240,to:680,duration:0.18,wave:'sine',gain:0.065},
  gravity: {from:210,to:960,duration:0.27,wave:'sine',gain:0.08},
  complete: {from:440,to:1046,duration:0.40,wave:'triangle',gain:0.08},
};
class Sfx {
  private context?: AudioContext;
  muted=false;
  constructor(){
    if(typeof window==='undefined')return;
    try{this.muted=localStorage.getItem('decodify.muted')==='1';}catch{/* storage disabled */}
    const unlock=()=>{
      try{
        if(!this.context&&typeof AudioContext!=='undefined')this.context=new AudioContext();
        if(this.context?.state==='suspended')void this.context.resume().catch(()=>{});
      }catch{/* unavailable audio is not a game error */}
    };
    window.addEventListener('pointerdown',unlock,{passive:true});
    window.addEventListener('keydown',unlock,{passive:true});
  }
  toggle():boolean {
    this.muted=!this.muted;
    try{localStorage.setItem('decodify.muted',this.muted?'1':'0');}catch{/* no storage */}
    return this.muted;
  }
  /** Original short atmospheric arpeggio, scheduled only while a story scene is active. */
  storyNote(mood:'peace'|'hope'|'danger'|'magic',index:number):void {
    const ctx=this.context;if(this.muted||!ctx||ctx.state!=='running')return;
    const notes=mood==='danger'?[110,130.81,164.81,116.54]:mood==='magic'?[146.83,220,261.63,196]:mood==='hope'?[196,246.94,293.66,392]:[130.81,196,261.63,329.63];
    try{
      const start=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type='sine';osc.frequency.value=notes[index%notes.length];
      gain.gain.setValueAtTime(0.0001,start);gain.gain.exponentialRampToValueAtTime(0.032,start+0.1);gain.gain.exponentialRampToValueAtTime(0.0001,start+0.58);
      osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+0.6);
      osc.onended=()=>{osc.disconnect();gain.disconnect();};
    }catch{/* audio optional */}
  }
  play(cue:Cue):void {
    const ctx=this.context;
    if(this.muted||!ctx||ctx.state!=='running')return;
    try{
      const c=CUES[cue],start=ctx.currentTime;
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=c.wave;osc.frequency.setValueAtTime(c.from,start);osc.frequency.exponentialRampToValueAtTime(c.to,start+c.duration);
      gain.gain.setValueAtTime(0.0001,start);gain.gain.exponentialRampToValueAtTime(c.gain,start+0.012);gain.gain.exponentialRampToValueAtTime(0.0001,start+c.duration);
      osc.connect(gain);gain.connect(ctx.destination);
      osc.start(start);osc.stop(start+c.duration+0.02);
      osc.onended=()=>{osc.disconnect();gain.disconnect();};
    }catch{/* optional cue failure */}
  }
}
export const sfx=new Sfx();
