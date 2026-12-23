// Fünf fertig gestaltete Schwerter: Klinge mit Hohlkehle, geschmiedete Parierstange, gewickelter Griff, Knauf.
// Je Schwert nur drei Netze (Klinge, Beschläge, Griff), damit viele Gegner flüssig laufen.
import {farbe} from './zubehoer.mjs';
export const SCHWERTER={
  ritter:{b:.050,sp:.80,zu:.20,kehle:[.26,.74],beschlag:['#aab2bd',.85,.30],griff:'#5a2a20',stange:{w:.125,r:.0115,fall:-.012,ende:1.35},knauf:'scheibe'},
  breit:{b:.062,sp:.86,zu:.10,kehle:[.34,.82],beschlag:['#9a7440',.85,.36],griff:'#3d2a1e',stange:{w:.095,r:.0165,fall:0,ende:1.0},knauf:'lappen'},
  falchion:{einseitig:true,beschlag:['#565c66',.8,.42],griff:'#6a4428',stange:{w:.095,r:.0115,fall:.02,ende:1.1},knauf:'kugel'},
  saebel:{einseitig:true,krumm:true,kehle:[.18,.8],beschlag:['#a8844a',.88,.28],griff:'#1f1c1b',stange:{w:.075,r:.0095,fall:-.004,ende:1.5},buegel:true,knauf:'kappe'},
  degen:{b:.021,sp:.5,zu:.42,beschlag:['#b4bcc6',.9,.24],griff:'#26231f',stange:{w:.115,r:.0072,fall:0,ende:1.7},korb:true,knauf:'birne'}};
export const STAHL_KLINGE=["#ccd3dc",.78,.24];
function klinge(B,s,q,L){const n=30,R=[];for(let i=0;i<=n;i++){const u=i/n,y=u*L;let a,b; // a = linke, b = rechte Kante
    if(q.einseitig){if(q.krumm){const c=-.115*u*u+.06*u,w=u<.8?.029-.005*u:.025*Math.sqrt(Math.max(0,(1-u)/.2));a=c-.026*(u<.75?1:Math.sqrt(Math.max(0,(1-u)/.25)));b=c+w*.9;}
      else {a=u<.82?-.030+.012*u:-.0202+.058*((u-.82)/.18)**1.4;b=u<.72?.034+.040*u:Math.max(a,.0628*Math.cos((u-.72)/.28*1.25)+.0);if(u>.995)a=b=.03;}}
    else {const w=u<q.sp?q.b*(1-q.zu*u/q.sp):q.b*(1-q.zu)*Math.pow((1-u)/(1-q.sp),.72);a=-w;b=w;}
    R.push([y,a,b,u]);}
  const P=[],C=[],I=[],ring=(y,a,b,u)=>{const m=(a+b)/2,h=(b-a)/2,d=Math.min(.0095,.004+.13*h)*(u>.985?.1:1),K=q.kehle&&u<q.kehle[1]?Math.min(1,(q.kehle[1]-u)*9)*Math.min(1,u*30):0,rk=q.kehle?.30:0,S=[[-1,0,1.25],[-.62,.80,1.0],[-rk||-.001,1,1.0],[0,1-.72*K,.62+.38*(1-K)],[rk||.001,1,1.0],[.62,.80,1.0],[1,0,1.25]];
    const o=[];for(const [x,z,c] of S)o.push([m+h*x,z*d,c]);for(const [x,z,c] of S.slice(1,-1).reverse())o.push([m+h*x,-z*d,c]);return o.map(([x,z,c])=>[x,y,z,c]);};
  const G=R.map(r=>ring(...r)),k=G[0].length;for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=G[i][j],b=G[i][(j+1)%k],c=G[i+1][j],d=G[i+1][(j+1)%k];for(const v of [a,c,b,b,c,d]){I.push(P.length/3);P.push(v[0],v[1],v[2]);C.push(v[3],v[3],v[3],1);}}
  const N=[],v=new B.VertexData();B.VertexData.ComputeNormals(P,I,N);
  // Normalen nur der Länge nach glätten: saubere Facetten ohne Streifen
  v.positions=P;v.indices=I;v.normals=N;v.colors=C;const m=new B.Mesh('klinge',s);v.applyToMesh(m);return m;}
export function schwertTeile(B,s,art,L){const q=SCHWERTER[art]??SCHWERTER.ritter,V=(x,y,z)=>new B.Vector3(x,y,z),E=[],M=B.MeshBuilder,rein=(m,sx=1,sy=1,sz=1,p)=>{m.scaling.set(sx,sy,sz);if(p)m.position.set(...p);E.push(m);return m;};
  const g=q.stange,pf=[];for(let i=0;i<=16;i++){const x=(i/8-1);pf.push(V(x*g.w,g.fall*x*x*(art==='falchion'&&x<0?-1:1),0));}
  rein(M.CreateTube('st',{path:pf,tessellation:14,cap:3,radiusFunction:i=>{const x=Math.abs(i/8-1);return g.r*(1.12-.3*x+(x>.82?(x-.82)/.18*(g.ende-.82):0));}},s),1,1,1.15);
  // Klingenwurzel sitzt in einem kleinen Block
  rein(M.CreateSphere('bl',{diameter:2,segments:12},s),(q.b??.04)*.62+.006,.017,.016,[0,.002,0]);
  const k=q.knauf,ky=-.178;if(k==='scheibe'){const d=rein(M.CreateLathe('kn',{shape:[[0,-.016],[.013,-.0155],[.017,-.012],[.028,-.009],[.0305,-.004],[.0305,.004],[.028,.009],[.017,.012],[.013,.0155],[0,.016]].map(p=>V(p[0],p[1],0)),tessellation:30},s));d.rotation.x=Math.PI/2;d.position.y=ky-.008;}
  else if(k==='lappen'){for(const [x,r] of [[-.022,.017],[0,.022],[.022,.017]])rein(M.CreateSphere('kn',{diameter:2,segments:14},s),r,r,.0165,[x,ky-.012,0]);rein(M.CreateSphere('kn',{diameter:2,segments:12},s),.040,.0085,.017,[0,ky+.007,0]);}
  else if(k==='kugel')rein(M.CreateSphere('kn',{diameter:.056,segments:16},s),1,.9,.85,[0,ky-.004,0]);
  else if(k==='kappe')rein(M.CreateSphere('kn',{diameter:2,segments:16},s),.021,.022,.018,[-.004,ky+.004,0]);
  else {rein(M.CreateLathe('kn',{shape:[[0,-.040],[.007,-.039],[.010,-.034],[.020,-.022],[.0225,-.010],[.016,.002],[.010,.010],[.012,.014],[0,.016]].map(p=>V(p[0],p[1],0)),tessellation:22},s),1,1,1,[0,ky,0]);}
  if(q.buegel){const b=[];for(let i=0;i<=18;i++){const t=i/18,a=t*Math.PI;b.push(V(.010+.060*Math.sin(a)**.8+.012*(1-t),-.004-.172*t,0));}rein(M.CreateTube('bg',{path:b,radius:.0058,tessellation:10,cap:3},s),1,1,1.5);}
  if(q.korb){for(const [w,r] of [[0,.0048],[.75,.0042],[-.75,.0042]]){const b=[];for(let i=0;i<=16;i++){const t=i/16;b.push(V(.012+.056*Math.sin(t*Math.PI)**.85*Math.cos(w),-.002-.166*t,.050*Math.sin(t*Math.PI)*Math.sin(w)));}rein(M.CreateTube('bg',{path:b,radius:r,tessellation:9,cap:3},s));}
    const ri=rein(M.CreateTorus('ri',{diameter:.082,thickness:.0085,tessellation:28},s));ri.scaling.z=.8;ri.position.y=.010;}
  for(const y of [-.022,-.160]){const r=rein(M.CreateTorus('zw',{diameter:.034,thickness:.007,tessellation:20},s),1,1,.86);r.position.y=y;}
  const beschlag=B.Mesh.MergeMeshes(E,true,true);
  // Griff: leicht bauchig, mit Lederwicklung
  const gp=[];for(let i=0;i<=60;i++){const t=i/60;gp.push(V((.0158+.0032*Math.sin(t*Math.PI))*(1+.055*Math.abs(Math.sin(t*Math.PI*11))),-.018-.146*t,0));}const griff=M.CreateLathe('griff',{shape:gp,tessellation:18,sideOrientation:2},s);griff.scaling.z=.86;
  return {klinge:klinge(B,s,q,L),beschlag,griff,q};}
