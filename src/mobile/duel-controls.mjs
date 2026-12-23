// Steuerung wie bei Fighting Underground: links Steuerkreuz, rechts Schlag und Block.
// Richtung beim Schlag: vor = Stich, zurück = weiter Hieb, hoch = Hals, runter = Bein, neutral = Schlagfolge.
// Von hinten gesehen: vor = Stich, zurück = weiter Hieb, links = Hals, rechts = Bein
export function readFrei(x,y){return Math.hypot(x,y)<.45?['schlag1','rumpf']:Math.abs(y)>=Math.abs(x)?y>0?['stich','rumpf']:['sturm','rumpf']:x<0?['schlag2','hals']:['schlag1','bein'];}
export function readMove(x,y){return y>0?['schlag2','hals']:y<0?['schlag1','bein']:x>0?['stich','rumpf']:x<0?['sturm','rumpf']:['schlag1','rumpf'];}
export function bindDuelControls(root){
  const $=q=>root.querySelector(q),pad=$('#pad'),nub=$('#nub'),zeiger=new Map();let keys={},pid=null,X=0,Y=0,ax=0,ay=0,frei4=false,sprung=0,wisch=null,letzt={d:'',t:0},alt4='',press=null,dash=0,last={d:0,t:0},alt=0;const now=()=>performance.now();
  const tap=d=>{if(last.d===d&&now()-last.t<290)dash=d;last={d,t:now()};};
  const RI={r:[1,0],l:[-1,0],v:[0,1],z:[0,-1]},tap4=d=>{if(letzt.d===d&&now()-letzt.t<320)wisch=RI[d];letzt={d,t:now()};};
  const stick=e=>{const r=pad.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const l=Math.hypot(x,y),m=r.width*.33;if(l>m){x*=m/l;y*=m/l;}nub.style.transform=`translate(${x}px,${y}px)`;ax=x/m;ay=-y/m;if(frei4){const s=Math.hypot(ax,ay),d=s<.5?'':Math.abs(ax)>Math.abs(ay)?(ax>0?'r':'l'):(ay>0?'v':'z');if(s<.3||d&&d!==alt4){if(d)tap4(d);alt4=d;}}
    if(l>r.width*.11){const a=Math.round(Math.atan2(-y,x)/(Math.PI/4))*Math.PI/4;X=Math.round(Math.cos(a));Y=Math.round(Math.sin(a));}else X=Y=0;const h=Y?0:X;if(h&&h!==alt)tap(h);alt=h;};
  const los=()=>{pid=null;X=Y=alt=0;ax=ay=0;alt4='';nub.style.transform='';};
  pad.addEventListener('pointerdown',e=>{if(pid!==null)return;pid=e.pointerId;try{pad.setPointerCapture(pid);}catch{}stick(e);});pad.addEventListener('pointermove',e=>{if(e.pointerId===pid)stick(e);});
  const frei=p=>{const b=zeiger.get(p);if(b){zeiger.delete(p);if(![...zeiger.values()].includes(b))b.classList.remove('an');}if(p===pid)los();};
  for(const [q,f] of [['#schlag',()=>{press=now();}],['#block',()=>{}],['#weg',()=>{sprung=now();}]]){const b=$(q);if(!b)continue;b.addEventListener('pointerdown',e=>{e.preventDefault();zeiger.set(e.pointerId,b);b.classList.add('an');try{b.setPointerCapture(e.pointerId);}catch{}f();});}
  for(const t of ['pointerup','pointercancel'])addEventListener(t,e=>frei(e.pointerId),true);
  const clear=()=>{keys={};los();for(const p of [...zeiger.keys()])frei(p);press=null;dash=0;wisch=null;sprung=0;};
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.repeat)return;keys[k]=1;if(k==='j')press=now();if(k==='l')sprung=now();{const q={arrowright:'r',d:'r',arrowleft:'l',a:'l',arrowup:'v',w:'v',arrowdown:'z',s:'z'}[k];if(frei4&&q)tap4(q);}if(k==='arrowright'||k==='d')tap(1);if(k==='arrowleft'||k==='a')tap(-1);if(document.body.classList.contains('spielt')&&(k.startsWith('arrow')||k===' '))e.preventDefault();});
  addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0;});addEventListener('blur',clear);
  for(const t of ['contextmenu','selectstart','gesturestart'])document.addEventListener(t,e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(document.body.classList.contains('spielt'))e.preventDefault();},{passive:false});
  return {read(){const x=X||((keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0)),y=Y||((keys.arrowup||keys.w?1:0)-(keys.arrowdown||keys.s?1:0));if(press&&now()-press>320)press=null;const d=dash,wi=wisch,sp=sprung&&now()-sprung<260;dash=0;wisch=null;return {sprung:sp,x,y,ax:pid!==null?ax:x,ay:pid!==null?ay:y,wisch:wi,schlag:press,dash:d,block:[...zeiger.values()].some(b=>b.id==='block')||!!keys.k};},set frei(v){frei4=v;},done(){press=null;},gesprungen(){sprung=0;},clear};
}
