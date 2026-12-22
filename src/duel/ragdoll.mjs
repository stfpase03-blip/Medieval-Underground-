// Fallender Körper aus Massepunkten (Verlet). Muskelspannung lässt beim Zusammenbrechen nach.
import {add,sub,mul,mad,dot,cross,len,norm,lerp,orth,qrot} from './math.mjs';
const R={hL:.11,hR:.11,sL:.12,sR:.12,head:.12,eL:.05,wL:.04,eR:.05,wR:.04,kL:.06,aL:.07,kR:.06,aR:.07};
export function createRagdoll(j,vel,push,dt=1/60){
  const p={},o={},n0={};for(const k in R){p[k]=j[k].slice();const v=vel?.[k]??[0,0,0];o[k]=mad(p[k],v,-dt);}
  if(push)for(const k in push)if(o[k])o[k]=mad(o[k],push[k],-dt);
  const C=[];const c=(a,b,s=1)=>C.push([a,b,len(sub(p[a],p[b])),s]);
  for(const [a,b] of [['hL','hR'],['sL','sR'],['hL','sL'],['hR','sR'],['hL','sR'],['hR','sL'],['sL','head'],['sR','head'],['sL','eL'],['eL','wL'],['sR','eR'],['eR','wR'],['hL','kL'],['kL','aL'],['hR','kR'],['kR','aR']])c(a,b);
  const spine=len(sub(mul(add(p.sL,p.sR),.5),mul(add(p.hL,p.hR),.5)));
  const headDist=len(sub(p.head,mul(add(p.hL,p.hR),.5)));
  let t=0;
  const axes=()=>{const h=mul(add(p.hL,p.hR),.5),s=mul(add(p.sL,p.sR),.5),up=norm(sub(s,h)),left=norm(orth(add(sub(p.hL,p.hR),sub(p.sL,p.sR)),up));return {h,s,up,left,fwd:cross(left,up)};};
  return {p,get t(){return t;},
    speed(){let m=0;for(const k in p)m=Math.max(m,len(sub(p[k],o[k]))/dt);return m;},
    kick(k,v){o[k]=mad(o[k],v,-dt);},
    step(target,muscle){t+=dt;
      for(const k in p){const v=sub(p[k],o[k]);o[k]=p[k];const g=p[k][1]<R[k]+.01?.72:.992;p[k]=[p[k][0]+v[0]*g,p[k][1]+v[1]*.995-9.81*dt*dt,p[k][2]+v[2]*g];
        if(target&&muscle>0)p[k]=lerp(p[k],target[k],muscle);}
      for(let i=0;i<9;i++){
        for(const [a,b,L,s] of C){const d=sub(p[b],p[a]),l=len(d)||1e-6,f=(l-L)/l*.5*s;p[a]=mad(p[a],d,f);p[b]=mad(p[b],d,-f);}
        const x=axes();
        // Kopf bleibt oberhalb der Schultern
        const hd=dot(sub(p.head,x.h),x.up);if(hd<spine+.12)p.head=mad(p.head,x.up,(spine+.12-hd)*.5);
        const hd2=len(sub(p.head,x.h));if(hd2>headDist*1.02)p.head=mad(x.h,norm(sub(p.head,x.h)),headDist*1.02);
        for(const S of ['L','R']){
          // Knie nur nach vorn, Ellbogen nur nach hinten
          const m=mul(add(p['h'+S],p['a'+S]),.5),f=dot(sub(p['k'+S],m),x.fwd);if(f<.03){p['k'+S]=mad(p['k'+S],x.fwd,(.03-f)*.6);p['a'+S]=mad(p['a'+S],x.fwd,-(.03-f)*.4);}
          const e=mul(add(p['s'+S],p['w'+S]),.5),g=dot(sub(p['e'+S],e),x.fwd);if(g>-.02)p['e'+S]=mad(p['e'+S],x.fwd,(-.02-g)*.5);
          const ha=sub(p['a'+S],p['h'+S]),hl=len(ha);if(hl<.32)p['a'+S]=mad(p['a'+S],norm(ha),(.32-hl)*.6);
          // Beine nicht durch den Bauch
          const up=dot(sub(p['k'+S],x.h),x.up);if(up>.18)p['k'+S]=mad(p['k'+S],x.up,-(up-.18)*.6);
          const sd=S==='L'?1:-1,q=dot(sub(p['k'+S],x.h),x.left)*sd;if(q<.03)p['k'+S]=mad(p['k'+S],x.left,(.03-q)*sd*.6);
        }
        for(const k in p)if(p[k][1]<R[k])p[k]=[p[k][0],R[k],p[k][2]];
      }}, axes};
}
