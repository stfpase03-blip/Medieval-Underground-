// Story-Szenen: kleine Filme mit den Figuren aus dem Spiel. Eine Szene ist eine Liste von Einstellungen (Kamera, Text, Haltung).
import {createFighter} from '../duel/fighter.mjs';
import {clamp,lerp,mix,smooth} from '../duel/math.mjs';
import {stimmig} from './helden.mjs';
export const NAMEN={koenig:'Der König',held:'Du'};
const fig=o=>stimmig({farben:{},bart:'voll',...o});
export const FIGUREN={
  koenig:{...fig({typ:'ritter',helm:'krone',schwert:'ritter',zierf:'#b48c46',farben:{stahl:'#b4bfcc',zier:'#b48c46',rock:'#7e2822',haut:'#f3c9a5',bart:'#ebe4d6'}})},
  wache1:fig({typ:'knecht',helm:'eisenhut',schwert:'ritter',bart:'stoppel',farben:{wams:'#7e2822',besatz:'#96713a',hose:'#2c2a2a',stahl:'#8c97a6'}}),
  wache2:fig({typ:'knecht',helm:'eisenhut',schwert:'ritter',farben:{wams:'#7e2822',besatz:'#96713a',hose:'#2c2a2a',stahl:'#8c97a6',bart:'#c98a3c'}}),
  schwarz:fig({typ:'ritter',helm:'visier',schwert:'breit',zierf:'#36373c',farben:{stahl:'#2b2c31',zier:'#36373c',rock:'#2c2a2a'}}),
  scherge1:fig({typ:'knecht',helm:'nasal',schwert:'falchion',farben:{wams:'#2c2a2a',besatz:'#7e2822',hose:'#2c2a2a',stahl:'#414d61'}}),
  scherge2:fig({typ:'knecht',helm:'eisenhut',schwert:'falchion',farben:{wams:'#2c2a2a',besatz:'#7e2822',hose:'#2c2a2a',stahl:'#414d61'}})};
// Startplätze [x,z] und Blickrichtung. Der Rückblick spielt an einer anderen Stelle, damit sich nichts überschneidet.
const PLATZ={held:[-5.2,0,1],koenig:[1,0,-1],wache1:[2.1,1.25,-1],wache2:[2.1,-1.25,-1],schwarz:[-6.4,.2,1],scherge1:[-7.7,1.25,1],scherge2:[-7.9,-1,1]};
const TAG=['held','koenig','wache1','wache2'],NACHT=['schwarz','scherge1','scherge2'];
// Kamera: [Ort, Blickpunkt] am Anfang und Ende der Einstellung. tut: Haltung je Figur ab dieser Einstellung
export const AUFTRAG=[
  {kam:[[[-7.6,1.9,2.5],[-1,1.1,0]],[[-4.6,1.65,2.5],[.4,1.1,0]]],dauer:3.6,tut:{held:'geht',koenig:'wartet'}},
  {wer:'koenig',text:'Da bist du ja. Ich habe auf dich gewartet.',kam:[[[-.55,1.62,-.95],[1,1.5,0]],[[-.35,1.6,-.85],[1,1.5,0]]],tut:{koenig:'spricht'}},
  {wer:'held',text:'Mein König. Was ist geschehen?',kam:[[[.95,1.2,2.6],[-.55,.72,0]],[[.75,1.15,2.3],[-.6,.74,0]]],tut:{held:'kniet',koenig:'wartet'}},
  {wer:'koenig',text:'Heute Nacht wurde meine Tochter entführt. Prinzessin Elin.',kam:[[[-.45,1.5,.95],[1,1.52,0]],[[-.15,1.5,.75],[1,1.54,0]]],tut:{koenig:'trauert'}},
  {wer:'koenig',text:'Der Schwarze Ritter hat sie geholt.',nacht:true,kam:[[[-1.7,.5,.9],[-5.6,1.15,.1]],[[-1.2,.42,.7],[-4.4,1.2,.1]]],dauer:4.4,tut:{schwarz:'geht',scherge1:'geht',scherge2:'geht'}},
  {wer:'koenig',text:'Viele sind ihm gefolgt. Keiner kam zurück.',nacht:true,kam:[[[-1.25,1.72,.55],[-2.9,1.62,.18]],[[-1.55,1.7,.45],[-2.9,1.62,.18]]],tut:{schwarz:'droht',scherge1:'steht',scherge2:'steht'}},
  {wer:'koenig',text:'Du bist meine letzte Hoffnung. Bring sie mir zurück.',kam:[[[-1.9,1.25,1.15],[.9,1.35,0]],[[-1.65,1.25,.95],[.9,1.38,0]]],tut:{koenig:'bittet'}},
  {wer:'held',text:'Ich finde sie. Das schwöre ich.',kam:[[[.65,1.3,-1.6],[-.72,1.35,0]],[[1.0,1.0,-2.2],[-.72,1.5,0]]],dauer:4.2,tut:{held:'schwoert',koenig:'wartet'},ton:'schwur'},
  {ende:true,titel:'Rette die Prinzessin',kam:[[[-2.9,1.2,3.2],[0,1.35,0]],[[-3.7,2.3,5.0],[0,1.5,0]]],dauer:9}];
export const lesezeit=e=>e.dauer??Math.max(3.2,1.5+(e.text?.length??0)*.062);
const HOCH=e=>e<1?mix(1.75,1,clamp((e-.45)/.55)):1;
// Haltungen: überschreiben die Kampfhaltung (siehe f.szene in fighter.mjs)
function haltung(art,t,redet,wer){const atem=Math.sin(t*1.5)*.01,nick=redet?.05*Math.sin(t*3.1)+.035*Math.sin(t*5.3+1):0,b={pitch:.02+atem,twist:0,hips:0,crouch:.015,head:nick,rate:4.5,hilt:[-.31,.88,.16],dir:[-.06,-.72,.62],hand:[.13,-.49,.09]};
  if(wer==='koenig')Object.assign(b,{hilt:[-.20,1.03,.36],dir:[.03,-1,.02],hand:[.12,-.48,.10]});
  if(art==='geht')Object.assign(b,{pitch:.05,hand:[.14,-.47,.08+.17*Math.sin(t*5.2)]});
  if(art==='spricht')b.hand=[.17+.05*Math.sin(t*1.7),-.20+.04*Math.sin(t*2.6),.36];
  if(art==='trauert')Object.assign(b,{head:.30+nick*.6,pitch:.09});
  if(art==='bittet')Object.assign(b,{hand:[.05,-.12+.03*Math.sin(t*2.1),.45],pitch:.07,head:.10+nick});
  if(art==='kniet')Object.assign(b,{kniet:true,head:.20+nick*.5,pitch:.12,crouch:.12,hilt:[-.24,.93,.36],dir:[.03,-.985,.1],hand:[.02,-.36,.32]});
  if(art==='schwoert')Object.assign(b,{hilt:[-.27,1.72,.20],dir:[.02,1,.12],hand:[.10,-.48,.08],head:-.10,pitch:-.04,rate:5.5});
  if(art==='droht')Object.assign(b,{hilt:[-.36,.98,.34],dir:[.10,.18,.95],head:.06,rate:3.5});
  return b;}
// Szene zum Abspielen. rigs/platten je Figur, danach verhält sie sich wie ein Kampf ohne Gegner (match).
export function createSzene(liste,rigs,platten){
  const namen=Object.keys(rigs),W={};for(const n of namen){const [x,z,s]=PLATZ[n];const f=W[n]=createFighter(rigs[n],{plate:platten[n],p:[x,z],yaw:s*Math.PI/2,seed:7+namen.indexOf(n)*13,grenze:12});f.lane=z;f.art='steht';f.seit=0;f.szene=haltung('steht',0,false,n);}
  const m={F:namen.map(n=>W[n]),namen,W,szene:true,schau:true,winner:null,ev:[],t:0,i:0,z:0,fertig:false};
  const an=()=>{const e=liste[m.i];for(const [n,a] of Object.entries(e.tut??{})){if(W[n]&&W[n].art!==a){W[n].art=a;W[n].seit=m.t;}}};an();
  Object.defineProperty(m,'jetzt',{get:()=>liste[m.i]});m.sichtbar=n=>(liste[m.i].nacht?NACHT:TAG).includes(n);
  m.weiter=()=>{if(m.i>=liste.length-1)return false;m.i++;m.z=0;
    // Beim Schnitt steht jeder dort, wo er hingehört
    if(!liste[m.i].nacht&&m.i>=1){const h=W.held;if(h&&h.p[0]<-.75){h.p=[-.72,0,h.p[2]];h.legs.L.at=h.toW([.12,0,.08]);h.legs.R.at=h.toW([-.12,0,-.08]);h.legs.L.t=h.legs.R.t=1;h.vel=[0,0,0];}}
    if(liste[m.i].nacht&&liste[m.i-1].nacht&&W.schwarz){const s=-2.9-W.schwarz.p[0];for(const n of NACHT){const f=W[n];f.p=[f.p[0]+s,0,f.p[2]];for(const S of ['L','R']){f.legs[S].at=[f.legs[S].at[0]+s,f.legs[S].at[1],f.legs[S].at[2]];f.legs[S].t=1;}f.vel=[0,0,0];}}
    an();return true;};
  m.step=dt=>{m.t+=dt;m.z+=dt;m.ev=[];const e=liste[m.i];
    m.F.forEach((f,i)=>{const n=namen[i];if(!m.sichtbar(n))return;const [,z,s]=PLATZ[n],t=m.t+i*1.7;f.szene=haltung(f.art,t,e.wer===n,n);
      const ziel=n==='held'?-.72:9,los=f.art==='geht'&&f.p[0]<ziel;if(f.art==='geht'&&!los){f.szene=haltung('steht',t,false,n);}
      f.knieT=f.szene.kniet?.5:0;if(f.szene.kniet)f.knieS='R';
      const blick=n==='wache1'||n==='wache2'?[W.held?.p[0]??-2,0,W.held?.p[2]??0]:[f.p[0]+s*4,0,z];
      f.update(dt,{mz:los?(n==='held'?.62:.5):0},{p:blick,alive:true,aimPoint:()=>[blick[0],1.3,blick[2]]});for(const q of f.ev)if(q.type==='schritt')m.ev.push({...q,who:i});});
    if(!e.ende&&m.z>=lesezeit(e))m.weiter();return m.ev;};
  m.kamera=asp=>{const e=liste[m.i],u=smooth(clamp(m.z/lesezeit(e))),[[p0,t0],[p1,t1]]=e.kam,T=lerp(t0,t1,u),P=lerp(p0,p1,u),k=HOCH(asp);return {p:P.map((v,i)=>i===1?Math.max(.3,T[1]+(v-T[1])*k):T[i]+(v-T[i])*k),t:T};};
  return m;}
