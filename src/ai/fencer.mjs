// Gegner: hält Abstand, schlägt Folgen, pariert, zielt auf Lücken und wird verletzt vorsichtig.
export const LEVELS=Object.freeze({leicht:{react:.36,parry:.26,pause:1.6,punish:.3,folge:.3,perfekt:0},normal:{react:.24,parry:.48,pause:1.0,punish:.6,folge:.55,perfekt:.12},schwer:{react:.16,parry:.7,pause:.6,punish:.9,folge:.78,perfekt:.3}});
export function createFencer(level='normal',rnd=Math.random){const L=typeof level==='object'?level:LEVELS[level]??LEVELS.normal;
  let wait=1.2,mode='druck',modeT=0,seen=null,plan=null,hold=0,late=0,last=null;
  return {think(dt,me,foe){const cmd={mz:0,guard:false};if(!me.alive||!foe.alive)return cmd;
    const d=Math.abs(foe.p[0]-me.p[0]),fx=me.fx,a=foe.act;wait-=dt;modeT-=dt;hold-=dt;
    if(modeT<=0){modeT=.5+rnd()*1.1;mode=rnd()<.6?'druck':rnd()<.5?'warten':'weichen';if(fx.weak>.35&&rnd()<.6||me.stam<26)mode='weichen';}
    if(a?.angriff&&seen!==a){seen=a;late=L.perfekt>rnd()?.05:0;plan=rnd()<L.parry*(.55+.45*fx.handling)?(rnd()<.8||me.stam<25?'block':'weg'):null;}
    if(plan&&a?.angriff&&!a.rec&&a.phase!=='zurueck'&&d<3&&!me.act){const start=a.m.clip?a.m.hit[0]*.8:.2;if(plan==='weg'){if(a.t>L.react){me.dodge(0,-1);plan=null;}}else if(late?(a.clip?a.u>start-.03:a.t>.2):a.t>L.react)hold=.3;}
    if(hold>0){cmd.guard=true;return cmd;}
    const far=1.95;cmd.mz=d>far+.3?1:d<1.3?-1:mode==='weichen'?-.8:mode==='druck'&&d>1.6?.55:0;
    // Folge fortsetzen
    if(me.act?.angriff&&me.act!==last&&(me.act.phase==='stoss'||me.act.phase==='zurueck')){last=me.act;if(rnd()<L.folge&&me.stam>18&&d<2.1)me.queue('weiter',rnd()<.6?'rumpf':rnd()<.5?'bein':'hals');}
    const chance=foe.openT>.15&&d<2.1;
    if(!me.act&&d<2.6&&(wait<=0&&me.stam>30||chance&&rnd()<L.punish*dt*9&&me.stam>18)){
      const r=rnd(),q=rnd(),aim=q<.6?'rumpf':q<.85?'bein':'hals';foe.aimH=.15+rnd()*.95;
      const kind=d>2.15?(r<.5?'sturm':'stich'):foe.plate?(r<.5?'stich':'schlag1'):(r<.3?'stich':r<.85?'schlag1':'schlag2');
      if(me.start(kind,aim))wait=L.pause*(.6+rnd())*(1+fx.weak*.6);}
    return cmd;}};
}
