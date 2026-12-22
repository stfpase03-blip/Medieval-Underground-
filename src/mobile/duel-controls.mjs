// Touch: links Steuerknüppel, rechts Tasten. Stich: tippen = Rumpf, hochwischen = Hals, runterwischen = Bein.
export function stabAim(dy,threshold=22){return dy<-threshold?'hals':dy>threshold?'bein':'rumpf';}
export function bindDuelControls(root,canvas){
  const keys=new Set();let stick=null,sx=0,sy=0,guard=false,q=null,qt=0,st=null;const now=()=>performance.now(),push=(k,v)=>{q={[k]:v};qt=now();};
  const pad=root.querySelector('#stick'),nub=pad.querySelector('i'),zone=root.querySelector('#links');
  const show=(x,y)=>{nub.style.transform=`translate(${x*38}px,${y*38}px)`;};
  zone.addEventListener('pointerdown',e=>{if(stick)return;try{zone.setPointerCapture(e.pointerId);}catch{}const r=zone.getBoundingClientRect(),x=Math.max(60,Math.min(r.width-60,e.clientX-r.left)),y=Math.max(60,Math.min(r.height-60,e.clientY-r.top));stick={id:e.pointerId,x:r.left+x,y:r.top+y};pad.style.left=x+'px';pad.style.top=y+'px';pad.style.bottom='auto';});
  zone.addEventListener('pointermove',e=>{if(stick?.id!==e.pointerId)return;let x=(e.clientX-stick.x)/46,y=(e.clientY-stick.y)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}sx=l<.16?0:x;sy=l<.16?0:y;show(x,y);});
  const up=e=>{if(stick?.id!==e.pointerId)return;stick=null;sx=sy=0;show(0,0);};for(const t of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(t,up);
  const S=root.querySelector('#stich'),fire=dy=>{push('stab',stabAim(dy));st=null;S.dataset.ziel='';};
  S.addEventListener('pointerdown',e=>{try{S.setPointerCapture(e.pointerId);}catch{}st={id:e.pointerId,y:e.clientY};});
  S.addEventListener('pointermove',e=>{if(st?.id===e.pointerId&&Math.abs(e.clientY-st.y)>30)fire(e.clientY-st.y);});
  S.addEventListener('pointerup',e=>{if(st?.id===e.pointerId)fire(e.clientY-st.y);});S.addEventListener('pointercancel',()=>{st=null;});
  root.querySelector('#hieb').addEventListener('pointerdown',()=>push('cut',true));root.querySelector('#weg').addEventListener('pointerdown',()=>push('dodge',true));
  const G=root.querySelector('#block');G.addEventListener('pointerdown',e=>{try{G.setPointerCapture(e.pointerId);}catch{}guard=true;});for(const t of ['pointerup','pointercancel','lostpointercapture'])G.addEventListener(t,()=>{guard=false;});
  const clear=()=>{keys.clear();stick=st=q=null;sx=sy=0;guard=false;show(0,0);};
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!e.repeat){if(k==='j')push('stab','rumpf');if(k==='u')push('stab','hals');if(k==='m')push('stab','bein');if(k==='k')push('cut',true);if(k===' ')push('dodge',true);}if(k===' '&&document.body.classList.contains('spielt'))e.preventDefault();keys.add(k);});
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',clear);
  for(const t of ['contextmenu','selectstart','gesturestart'])document.addEventListener(t,e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(document.body.classList.contains('spielt'))e.preventDefault();},{passive:false});
  const has=(...a)=>a.some(k=>keys.has(k));
  return {read(){if(q&&now()-qt>380)q=null;return {x:sx||(has('d','arrowright')-has('a','arrowleft')),y:sy||(has('s','arrowdown')-has('w','arrowup')),guard:guard||has('l'),stab:q?.stab,cut:q?.cut,dodge:q?.dodge};},done(){q=null;},clear};
}
