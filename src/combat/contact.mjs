// Local-space spherical proxies; replace with animated bone positions later.
export function segmentContact(start,end,zones,radius=0){
 const v=['x','y','z'].map(k=>end[k]-start[k]);const a=v.reduce((s,n)=>s+n*n,0);let best=null;
 for(const zone of zones){const w=['x','y','z'].map(k=>start[k]-zone.center[k]);const r=zone.radius+radius;const c=w.reduce((s,n)=>s+n*n,0)-r*r;let t=0;
 if(c>0){if(a===0)continue;const b=w.reduce((s,n,i)=>s+n*v[i],0);const disc=b*b-a*c;if(disc<0)continue;t=(-b-Math.sqrt(disc))/a;if(t<0||t>1)continue;}
 if(!best||t<best.t)best={region:zone.region,t,point:{x:start.x+t*v[0],y:start.y+t*v[1],z:start.z+t*v[2]}};
 }return best;
}
export function bodyZones(p){return [{region:'head',center:{x:p.x,y:1.65,z:p.z},radius:.19},{region:'torso',center:{x:p.x,y:1.12,z:p.z},radius:.32},...[-1,1].flatMap(side=>[{region:'arm',center:{x:p.x+side*.42,y:1.1,z:p.z},radius:.18},{region:'leg',center:{x:p.x+side*.16,y:.45,z:p.z},radius:.23}])];}
