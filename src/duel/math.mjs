// Kleine Vektor-/Quaternion-Helfer. Vektor [x,y,z], Quaternion [x,y,z,w].
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const mad=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=a=>Math.hypot(a[0],a[1],a[2]);
export const norm=a=>{const l=len(a)||1e-9;return [a[0]/l,a[1]/l,a[2]/l];};
export const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export const mix=(a,b,t)=>a+(b-a)*t;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export const damp=(rate,dt)=>1-Math.exp(-rate*dt);
export const orth=(v,n)=>mad(v,n,-dot(v,n)); // Anteil von v senkrecht zu n
export const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export const qinv=q=>[-q[0],-q[1],-q[2],q[3]];
export const qnorm=q=>{const l=Math.hypot(...q)||1;return q.map(x=>x/l);};
export const qrot=(q,v)=>{const u=[q[0],q[1],q[2]],t=mul(cross(u,v),2);return add(mad(v,t,q[3]),cross(u,t));};
export const qaxis=(a,t)=>{const s=Math.sin(t/2);return [a[0]*s,a[1]*s,a[2]*s,Math.cos(t/2)];};
export const qslerp=(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];const s=d<0?-1:1;d*=s;
  if(d>.9995)return qnorm(a.map((x,i)=>x+(b[i]*s-x)*t));
  const o=Math.acos(d),k=Math.sin(o),x=Math.sin((1-t)*o)/k,y=Math.sin(t*o)/k*s;return a.map((v,i)=>v*x+b[i]*y);};
// Drehung aus Spaltenachsen
export const qbasis=(x,y,z)=>{const t=x[0]+y[1]+z[2];let s;
  if(t>0){s=Math.sqrt(t+1)*2;return [(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4];}
  if(x[0]>y[1]&&x[0]>z[2]){s=Math.sqrt(1+x[0]-y[1]-z[2])*2;return [s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s];}
  if(y[1]>z[2]){s=Math.sqrt(1+y[1]-x[0]-z[2])*2;return [(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s];}
  s=Math.sqrt(1+z[2]-x[0]-y[1])*2;return [(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s];};
// Rahmen: Hauptachse a, Nebenachse b (wird senkrecht gemacht)
export const qframe=(a,b)=>{const y=norm(a),z=norm(orth(b,y));return qbasis(cross(y,z),y,z);};
export const turn=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d;};
// Zwei-Knochen-IK: liefert Mittelgelenk und erreichbares Ende
export function ik(root,target,l1,l2,pole){let d=sub(target,root),L=len(d);const m=l1+l2-.004;
  if(L>m){d=mul(d,m/L);L=m;}if(L<Math.abs(l1-l2)+.02)L=Math.abs(l1-l2)+.02;
  const n=norm(d),a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a)),p=norm(orth(pole,n));
  return {mid:add(mad(root,n,a),mul(p,h)),end:mad(root,n,L),bend:mul(p,-1)};}
