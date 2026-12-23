// Testmodus „Von hinten“: freie Bewegung auf dem ganzen Dorfplatz, Kamera hinter dem eigenen Ritter.
import {add,sub,mul,mad,clamp,damp,lerp,mix,turn,smooth} from './math.mjs';
import {createMatch} from './duel.mjs';
// Begehbarer Platz [x0,x1,z0,z1], Kamera darf etwas weiter hinaus
export const PLATZ=[-12,12,-3.4,5.4],KAM=[-15,15,-5,8];
const ebene=(a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2]);
export function createFrei(rigs,armour,rnd,opt){const m=createMatch(rigs,armour,rnd,opt);m.frei=true;m.F.forEach((f,i)=>{f.frei=PLATZ;const x=i?2.6:-2.6;f.p=[x,0,1];for(const s of 'LR')f.legs[s].at=f.toW([s==='L'?.17:-.17,0,s==='L'?.2:-.2]);});return m;}
// Steuerkreuz (x rechts, y vor, aus Sicht der Kamera) in eine Bewegung des Kämpfers umrechnen. Weit weg vom Gegner: rennen in Laufrichtung.
export function lauf(f,g,kamW,x,y,gebunden){const l=Math.hypot(x,y);if(l<.12)return {mx:0,mz:0};const n=Math.min(1,l),w=kamW+Math.atan2(-x,y),d=ebene(f.p,g.p),rennt=!gebunden&&d>3.4&&l>.5,dir=[Math.sin(w)*n,0,Math.cos(w)*n];
  return {welt:dir,rennt,blick:rennt?w:null};}
export const richtung=(f,g)=>Math.atan2(g.p[0]-f.p[0],g.p[2]-f.p[2]);
// Gegner umkreist dich und weicht auch zur Seite aus
// und holt vor dem ersten Schlag sichtbar aus (f.droht), damit man blocken oder ausweichen kann. ausholen = Sekunden
export function createKreiser(ai,rnd=Math.random,ausholen=.3){let s=1,t=0,kraft=.5,plan=null,echt=null;return {think(dt,me,foe){
    if(!echt){echt=me.start;me.start=(k,ziel,kette)=>{if(kette||me.act||k==='tritt')return echt(k,ziel,kette);if(plan||!me.hasSword||me.stam<8)return false;plan={k,ziel,t:ausholen*(.85+.3*rnd())};me.droht=true;return true;};}
    if(plan){if(me.act||!me.alive||!foe.alive||me.knieT>.1){plan=null;me.droht=false;}else {if((plan.t-=dt)<=0){const p=plan;plan=null;me.droht=false;echt(p.k,p.ziel);}else return {mz:ebene(me.p,foe.p)>1.7?.5:0,mx:0,guard:false};}}
    const c=ai.think(dt,me,foe),d=ebene(me.p,foe.p);t-=dt;if(t<=0){t=.9+rnd()*2;s=rnd()<.5?-1:1;kraft=rnd()<.3?0:.35+rnd()*.45;}
    // An der Platzkante in die freie Richtung laufen
    const L=me.left(),z=add(me.p,mul(L,s*1.2));if(z[0]<PLATZ[0]||z[0]>PLATZ[1]||z[2]<PLATZ[2]||z[2]>PLATZ[3])s=-s;
    c.mx=!c.guard&&d<3.6?s*kraft:0;return c;}};}
// Kamera über der Schulter, folgt weich der Linie zum Gegner
export function createKamera(){let w=null,P=null,T=null,D=null,t=0,te=0;return {get w(){return w??0;},reset(){w=P=T=D=null;t=te=0;},
  frame(dt,a,b,asp,ende,zoom=0){t+=dt;if(ende)te+=dt;const pa=a.alive?a.p:[a.pose.torso.mid[0],0,a.pose.torso.mid[2]],pb=b.alive?b.p:[b.pose.torso.mid[0],0,b.pose.torso.mid[2]],d=ebene(pa,pb),ziel=d>.5?Math.atan2(pb[0]-pa[0],pb[2]-pa[2]):w??0;
    w=w===null?ziel:w+turn(w,ziel)*damp(ende?1.2:d<1.2?2.2:4.6,dt);const F=[Math.sin(w),0,Math.cos(w)],R=[-F[2],0,F[0]],hoch=asp<1,weit=(hoch?4.5:3.1)+.10*Math.min(4,d)-zoom*.5,seit=hoch?.30:.62,
      // Schräg über die Schulter: je näher der Gegner, desto mehr, damit der Ritter ihn nicht verdeckt
      nah=clamp((3.4-d)/2),
      // Am Anfang schwenkt die Kamera hinter dich, nach dem Kampf kreist sie langsam
      v=w+(hoch?.16+.26*nah:.12+.34*nah)+2.3*(1-smooth(clamp(t/1.5)))+.22*te,V=[Math.sin(v),0,Math.cos(v)];
    let Q=add(mad(pa,V,-weit),mul(R,seit));
    // Nicht in Häuser hinein: näher heran und dafür höher
    let k=1;for(const [i,u,o] of [[0,KAM[0],KAM[1]],[2,KAM[2],KAM[3]]]){const v=Q[i]-pa[i];if(Q[i]<u)k=Math.min(k,(u-pa[i])/v);if(Q[i]>o)k=Math.min(k,(o-pa[i])/v);}k=clamp(k,.42,1);D=D===null?k:mix(D,k,damp(k<D?9:3,dt));Q=lerp(pa,Q,D);
    const y=(hoch?2.75:2.08)+(1-D)*1.5,vor=clamp(d*.62,.7,2.4),Z=add(add(mad(pa,F,vor),mul(R,seit*(hoch?.5:.45))),[0,hoch?.78:1.18,0]);Q=[Q[0],y,Q[2]];P=P?lerp(P,Q,damp(9,dt)):Q;T=T?lerp(T,Z,damp(10,dt)):Z;return {p:P,t:T,F,R,mitte:lerp(pa,pb,.5),d};}};}
