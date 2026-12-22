// Steuerung wie bei Fighting Underground: links Steuerkreuz, rechts Schlag und Block.
// Richtung beim Schlag: vor = Stich, zurück = weiter Hieb, hoch = Hals, runter = Bein, neutral = Schlagfolge.
export function readMove(x,y){return y>0?['schlag2','hals']:y<0?['schlag1','bein']:x>0?['stich','rumpf']:x<0?['sturm','rumpf']:['schlag1','rumpf'];}
export function bindDuelControls(root){
  const $=q=>root.querySelector(q),pad=$('#pad'),nub=$('#nub'),zeiger=new Map();let keys={},pid=null,X=0,Y=0,press=null,dash=0,last={d:0,t:0},alt=0;const now=()=>performance.now();
  const tap=d=>{if(last.d===d&&now()-last.t<290)dash=d;last={d,t:now()};};
  const stick=e=>{const r=pad.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const l=Math.hypot(x,y),m=r.width*.33;if(l>m){x*=m/l;y*=m/l;}nub.style.transform=`translate(${x}px,${y}px)`;
    if(l>r.width*.11){const a=Math.round(Math.atan2(-y,x)/(Math.PI/4))*Math.PI/4;X=Math.round(Math.cos(a));Y=Math.round(Math.sin(a));}else X=Y=0;const h=Y?0:X;if(h&&h!==alt)tap(h);alt=h;};
  const los=()=>{pid=null;X=Y=alt=0;nub.style.transform='';};
  pad.addEventListener('pointerdown',e=>{if(pid!==null)return;pid=e.pointerId;try{pad.setPointerCapture(pid);}catch{}stick(e);});pad.addEventListener('pointermove',e=>{if(e.pointerId===pid)stick(e);});
  const frei=p=>{const b=zeiger.get(p);if(b){zeiger.delete(p);if(![...zeiger.values()].includes(b))b.classList.remove('an');}if(p===pid)los();};
  for(const [q,f] of [['#schlag',()=>{press=now();}],['#block',()=>{}]]){const b=$(q);b.addEventListener('pointerdown',e=>{e.preventDefault();zeiger.set(e.pointerId,b);b.classList.add('an');try{b.setPointerCapture(e.pointerId);}catch{}f();});}
  for(const t of ['pointerup','pointercancel'])addEventListener(t,e=>frei(e.pointerId),true);
  const clear=()=>{keys={};los();for(const p of [...zeiger.keys()])frei(p);press=null;dash=0;};
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.repeat)return;keys[k]=1;if(k==='j')press=now();if(k==='arrowright'||k==='d')tap(1);if(k==='arrowleft'||k==='a')tap(-1);if(document.body.classList.contains('spielt')&&(k.startsWith('arrow')||k===' '))e.preventDefault();});
  addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0;});addEventListener('blur',clear);
  for(const t of ['contextmenu','selectstart','gesturestart'])document.addEventListener(t,e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(document.body.classList.contains('spielt'))e.preventDefault();},{passive:false});
  return {read(){const x=X||((keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0)),y=Y||((keys.arrowup||keys.w?1:0)-(keys.arrowdown||keys.s?1:0));if(press&&now()-press>320)press=null;const d=dash;dash=0;return {x,y,schlag:press,dash:d,block:[...zeiger.values()].some(b=>b.id==='block')||!!keys.k};},done(){press=null;},clear};
}
