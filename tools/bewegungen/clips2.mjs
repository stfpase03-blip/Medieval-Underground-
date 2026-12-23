import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {add,sub,mul,norm,qmul,qrot,qinv,qslerp,len,lerp,cross,dot} from '/home/claude/medieval-underground-/src/duel/math.mjs';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
export async function quelle(file,B,opt={}){const d=await io.read(file),nodes=d.getRoot().listNodes(),by=Object.fromEntries(nodes.map(n=>[n.getName(),n])),par=new Map();for(const n of nodes)for(const c of n.listChildren())par.set(c,n);const anim=Object.fromEntries(d.getRoot().listAnimations().map(a=>[a.getName(),a]));
 function sampler(a){const m=new Map();let end=0;if(a)for(const c of a.listChannels()){const s=c.getSampler(),t=s.getInput().getArray(),v=s.getOutput(),n=c.getTargetNode(),p=c.getTargetPath();end=Math.max(end,t[t.length-1]);if(!m.has(n))m.set(n,{});m.get(n)[p]={t,v};}
  const ev=(k,T,rot)=>{const {t,v}=k;let i=0;while(i<t.length-1&&t[i+1]<=T)i++;const a=v.getElement(i,[]),b=v.getElement(Math.min(i+1,t.length-1),[]),u=i<t.length-1?(T-t[i])/(t[i+1]-t[i]):0,U=Math.max(0,Math.min(1,u));return rot?qslerp(a,b,U):lerp(a,b,U);};
  return {end,at(T){const W=new Map(),w=n=>{if(W.has(n))return W.get(n);const c=m.get(n)||{},tr=c.translation?ev(c.translation,T):n.getTranslation(),r=c.rotation?ev(c.rotation,T,true):n.getRotation(),s=n.getScale(),P=par.get(n);let o;if(!P)o={p:tr,q:r,s:s[0]};else{const q=w(P);o={p:add(q.p,mul(qrot(q.q,tr),q.s)),q:qmul(q.q,r),s:q.s*s[0]};}W.set(n,o);return o;};return n=>{if(!by[n])throw Error('fehlt '+n);return w(by[n]);};}};}
 const T0=sampler(anim[opt.ruhe]).at(0);const S=1.045/T0(B.hips).p[1];
 return {anim,by,T0,S,sampler,names:nodes.map(n=>n.getName()),
  extract(name,fps=30){const s=sampler(anim[name]),out=[],n=Math.round(s.end*fps);const sch=k=>T0(k).p;
   // Armlängen auf unser Skelett bringen: Hand relativ zur Schulter strecken, Becken über Beinlänge
   const L=(a,b)=>len(sub(sch(a),sch(b)))*S,arm=L(B.uar,B.lar)+L(B.lar,B.hr),fa=opt.arm?.525/arm:1,sh0=k=>mul(sch(k),S);
   for(let i=0;i<=n;i++){const g=s.at(i/fps),D=b=>qmul(g(b).q,qinv(T0(b).q)),p=b=>mul(g(b).p,S),av=a=>mul(a.map(p).reduce(add),1/a.length);
    let hilt,dir;if(B.finger){hilt=av(B.finger);dir=norm(sub(p(B.finger[4]),p(B.finger[5])));}else{hilt=p(B.slot);dir=norm(qrot(g(B.slot).q,opt.achse));}
    let hl=p(B.hl);const cq=D(B.chest),hp=p(B.hips);if(opt.arm){ // Schulter unseres Ritters an der gedrehten Brust
      const c0=T0(B.chest).p,mk=(k,w)=>{const our=[w*.20,1.47,-.03],b=[0,1.17,0];return add(hp,qrot(cq,sub(our,[0,1.045,0])));};const sR=mk(B.uar,-1),sL=mk(B.ual,1);hilt=add(sR,mul(sub(hilt,p(B.uar)),fa));hl=add(sL,mul(sub(hl,p(B.ual)),fa));}
    out.push({hp,hq:D(B.hips),cq,nq:D(B.head),hilt,dir,hl,fl:p(B.fl),fr:p(B.fr),bl:D(B.fl),br:D(B.fr),root:p(B.root)});}
   return {name,fps,end:s.end,f:out};}};}
export const UAL={hips:'pelvis',chest:'spine_03',head:'Head',uar:'upperarm_r',lar:'lowerarm_r',hr:'hand_r',ual:'upperarm_l',hl:'hand_l',fl:'foot_l',fr:'foot_r',root:'root',finger:['index_02_r','middle_02_r','ring_02_r','pinky_02_r','index_01_r','pinky_01_r']};
export const D1='/home/claude/dl/q/universal_animation_librarystandard/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb',KK='/home/claude/dl/q/gh/kk/addons/kaykit_character_pack_adventures/Characters/gltf/Knight.glb',OA='/home/claude/dl/storm/oa_animations.glb';
if(process.argv[2]==='namen')for(const f of [D1,KK,OA]){const d=await io.read(f);console.log(f.split('/').pop(),d.getRoot().listNodes().map(n=>n.getName()).join(' ').slice(0,1500));}
