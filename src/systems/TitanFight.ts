/** Pure, pause-safe boss cycle. The scene owns geometry and artwork. */
export type TitanState = 'intro'|'telegraph'|'attack'|'recover'|'defeated';
export type TitanAttack = 'slam'|'punch'|'beam'|'ceiling'|'pulse';
export class TitanFight {
  readonly maxHp = 1000;
  hp = this.maxHp;
  state: TitanState = 'intro';
  attack: TitanAttack = 'slam';
  private elapsed = 0;
  private sequence = 0;
  get phase(): number { return this.hp > 660 ? 1 : this.hp > 330 ? 2 : 3; }
  get vulnerable(): boolean { return this.state === 'recover'; }
  get defeated(): boolean { return this.state === 'defeated'; }
  private choose(): void {
    const attacks: TitanAttack[] = this.phase===1?['slam','punch']:this.phase===2?['beam','slam','punch']:['ceiling','pulse','beam','slam'];
    this.attack=attacks[this.sequence++%attacks.length];
  }
  tick(delta:number): boolean {
    if(this.defeated || !Number.isFinite(delta) || delta<=0)return false;
    this.elapsed+=delta;
    const duration=this.state==='intro'?1800:this.state==='telegraph'?(this.phase===3?1000:1200):this.state==='attack'?650:3200;
    if(this.elapsed<duration)return false;
    this.elapsed=0;
    if(this.state==='intro'||this.state==='recover'){this.choose();this.state='telegraph';}
    else if(this.state==='telegraph')this.state='attack';
    else if(this.state==='attack')this.state='recover';
    return true;
  }
  damage(amount:number): boolean {
    if(!this.vulnerable||!Number.isFinite(amount)||amount<=0)return false;
    this.hp=Math.max(0,this.hp-amount);
    if(this.hp===0)this.state='defeated';
    return true;
  }
}
