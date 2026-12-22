// Gegner: hält Abstand, täuscht, pariert, nutzt Lücken und wird verletzt vorsichtig.
export const LEVELS=Object.freeze({leicht:{react:.34,parry:.28,pause:1.5,punish:.35},normal:{react:.22,parry:.5,pause:.95,punish:.65},schwer:{react:.15,parry:.72,pause:.55,punish:.9}});
export function createFencer(level='normal',rnd=Math.random){const L=LEVELS[level]??LEVELS.normal;
  let wait=1.4,mode='kreisen',modeT=0,side=1,seen=null,plan=null,hold=0;
  return {think(dt,me,foe){const cmd={mx:0,mz:0,guard:false};if(!me.alive||!foe.alive)return cmd;
    const d=Math.hypot(foe.p[0]-me.p[0],foe.p[2]-me.p[2]),fx=me.fx,a=foe.act;
    wait-=dt;modeT-=dt;hold-=dt;
    if(modeT<=0){modeT=.6+rnd()*1.3;side=rnd()<.5?-1:1;mode=rnd()<.62?'druck':'kreisen';if(fx.weak>.35&&rnd()<.6||me.stam<28)mode='weichen';}
    // Angriff erkennen und einmalig entscheiden
    if(a&&(a.k==='stich'||a.k==='hieb')){if(seen!==a){seen=a;plan=rnd()<L.parry*(.6+.4*fx.handling)?(rnd()<.72||me.stam<30?'block':'weg'):null;}
      if(plan&&a.t>L.react&&d<2.6&&!me.act){if(plan==='weg'){me.dodge(side*.7,-.8);plan=null;}else hold=.32;}}
    if(hold>0){cmd.guard=true;return cmd;}
    const far=2.25;cmd.mz=d>far+.25?1:d<1.55?-1:mode==='weichen'?-.8:mode==='druck'&&d>1.95?.55:0;cmd.mx=mode==='kreisen'?side*.65:side*.15;
    const lane=foe.openT>.15&&d<2.35;
    if(!me.act&&d<2.45&&(wait<=0&&me.stam>38||lane&&rnd()<L.punish*dt*9&&me.stam>22)){
      const r=rnd(),plate=foe.plate&&!lane;const kind=plate&&r<.45||!plate&&r<.2?'hieb':'stich';const q=rnd();
      foe.aimH=.15+rnd()*.95;if(me.start(kind,q<.62?'rumpf':q<.87?'bein':'hals'))wait=L.pause*(.6+rnd())*(1+fx.weak*.6);}
    return cmd;}};
}
