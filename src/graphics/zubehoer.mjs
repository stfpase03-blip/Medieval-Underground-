// Helme, Klingen und Hände aus einfachen, runden Formen.
export const lin=h=>[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
export const farbe=(B,h)=>new B.Color3(...lin(h));
export function stoffe(B,s,tag){const c={};return (k,h,metall=0,rau=.8)=>{const m=c[k]??=(()=>{const x=new B.PBRMaterial(tag+k,s);x.backFaceCulling=false;x.twoSidedLighting=true;return x;})();m.albedoColor=farbe(B,h);m.metallic=metall;m.roughness=rau;return m;};}
const dreh=(B,s,prof)=>B.MeshBuilder.CreateLathe('helm',{shape:prof.map(p=>new B.Vector3(p[0],p[1],0)),tessellation:44,sideOrientation:2},s);
// K: Maße des Kopfes relativ zum Kopfgelenk {top,zc,rx,rz,y0}
export function helmBauen(B,s,art,K,mat,L){const o=[],stahl=mat('helm',L.helmf??'#8fa3bd',.75,.34),zier=mat('helmzier',L.zierf??'#e0a63a',.75,.34),add=(m,x)=>{m.material=x;m.parent=null;o.push(m);return m;},form=m=>{m.scaling.set(K.rx,1,K.rz);m.position.z=K.zc;return m;};let h=0;
  if(art==='eisenhut'){const y=K.top-.105;add(form(dreh(B,s,[[1.72,y-.028],[1.7,y-.018],[1.16,y+.012],[1.13,y+.055],[1,y+.1],[.68,y+.138],[.3,y+.156],[0,y+.16]])),stahl);add(form(dreh(B,s,[[1.18,y+.006],[1.21,y+.018],[1.175,y+.03]])),zier);h=.055;}
  if(art==='nasal'){const y=K.top-.12;add(form(dreh(B,s,[[1.13,y-.012],[1.14,y+.03],[1.08,y+.075],[.86,y+.125],[.5,y+.168],[.16,y+.2],[0,y+.212]])),stahl);add(form(dreh(B,s,[[1.15,y-.016],[1.19,y+.002],[1.15,y+.02]])),zier);const n=add(B.MeshBuilder.CreateBox('nase',{width:.02,height:.085,depth:.009},s),zier);n.position.set(0,y-.045,K.zc+K.rz*1.17);h=.09;}
  if(art==='topf'){const y=K.y0+.0,t=K.top+.004;add(form(dreh(B,s,[[1.16,y-.012],[1.3,y+.05],[1.3,t-.085],[1.12,t-.022],[.62,t+.004],[0,t+.01]])),stahl);const dunkel=mat('schlitz','#0a0a0c',0,1),v=K.zc+K.rz*1.3,a=y+(t-y)*.56;
    for(const q of [-1,1]){const b=add(B.MeshBuilder.CreateBox('schlitz',{width:K.rx*.72,height:.017,depth:.02},s),dunkel);b.position.set(q*K.rx*.46,a,v-.0065);b.rotation.y=q*.42;}
    const l=add(B.MeshBuilder.CreateBox('kreuz',{width:.016,height:t-y-.03,depth:.012},s),zier);l.position.set(0,(t+y)/2-.012,v+.002);for(const q of [-1,1]){const c=add(B.MeshBuilder.CreateBox('kreuz',{width:K.rx*.95,height:.014,depth:.012},s),zier);c.position.set(q*K.rx*.44,a+.021,v-.008);c.rotation.y=q*.42;}h=.02;}
  return {o,h};}
// Klingen: halbe Breite w(u) und Versatz x(u) über die Länge
const KL={ritter:{w:u=>u<.8?.052-.013*u:.0416*(1-u)/.2,x:()=>0},breit:{w:u=>u<.86?.066-.008*u:.059*(1-u)/.14,x:()=>0},falchion:{w:u=>u<.7?.036+.036*u:.0612*Math.sqrt(Math.max(0,(1-u)/.3)),x:u=>.02*Math.sin(u*2.2)},saebel:{w:u=>u<.8?.036-.006*u:.0312*(1-u)/.2,x:u=>-.105*u*u+.055*u},degen:{w:u=>.024*(1-u)**.35,x:()=>0}};
export function klingeBauen(B,s,art,BLADE){const k=KL[art]??KL.ritter,P=[],I=[],N=[],n=26;for(let i=0;i<=n;i++){const u=i/n,w=Math.max(0,k.w(u)),c=k.x(u),y=u*BLADE,d=Math.min(.02,.3*w+.004)*(u>.99?0:1);P.push(c-w,y,0,c,y,d,c+w,y,0,c,y,-d);}
  for(let i=0;i<n;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;I.push(a,b,a+4,b,b+4,a+4);}const m=new B.Mesh('klinge',s),v=new B.VertexData();v.positions=P;v.indices=I;B.VertexData.ComputeNormals(P,I,N);v.normals=N;v.applyToMesh(m);m.convertToFlatShadedMesh();return m;}
// Hand aus gebogenen Fingern. Ursprung = Handgelenk, z = Finger, y = Daumenseite, x = Handfläche (rechts) – links gespiegelt.
// faust: Finger umschließen den Griff, der genau durch GRIFF läuft (passt zu wristOf in fighter.mjs). Sonst lockere Hand.
const AL=.45,GRIFF=.085;
export function handBauen(B,s,seite,faust,eisen){const T=[],q=seite,ca=Math.cos(AL),sa=Math.sin(AL),
    // o = vom Gelenk zum Griff, g = Klingenrichtung, p = Handfläche
    o=faust?[0,-sa,ca]:[0,0,1],g=faust?[0,ca,sa]:[0,1,0],M=[0,0,GRIFF],P=(a,b,c)=>new B.Vector3(q*c,M[1]+o[1]*a+g[1]*b,M[2]+o[2]*a+g[2]*b),
    rohr=(pf,r,spitz=.82)=>{const n=pf.length-1;T.push(B.MeshBuilder.CreateTube('f',{path:pf,tessellation:14,radiusFunction:i=>r*(1-(1-spitz)*i/n),cap:0},s));for(const [v,k] of [[pf[0],1],[pf[n],spitz]]){const e=B.MeshBuilder.CreateSphere('k',{diameter:2*r*k,segments:10},s);e.position.copyFrom(v);T.push(e);}},
    kugel=(v,x,y,z,dreh=faust?-AL:0)=>{const e=B.MeshBuilder.CreateSphere('p',{diameter:2,segments:16},s);e.scaling.set(x,y,z);e.position.copyFrom(v);e.rotation.x=-dreh;T.push(e);return e;};
  // Handballen und Handrücken, Gelenk
  kugel(faust?P(-.046,-.008,-.012):P(-.044,0,0),.030,.052,.052);kugel(faust?P(-.022,.002,-.026):P(-.012,.002,-.004),faust?.020:.021,.052,.036);kugel(new B.Vector3(0,0,-.004),.033,.036,.040,0);
  for(let i=0;i<4;i++){const b=.0415-.0275*i,r=[.0162,.0168,.0162,.0146][i],pf=[];
    if(faust){const R=.0185+r;for(let k=0;k<=12;k++){const a=(-112+k/12*262)*Math.PI/180;pf.push(P(Math.cos(a)*R,b-.002*i,Math.sin(a)*R));}kugel(P(Math.cos(-1.3)*R,b,Math.sin(-1.3)*R-.004),r*(eisen?1.28:1.1),r*1.02,r*1.25);}
    else {const L=[.082,.090,.084,.068][i];let a=.12+.05*i,z=.012,x=-.004;for(let k=0;k<=9;k++){pf.push(P(z,b*(1+.05*k/9),x));z+=Math.cos(a)*L/9;x+=Math.sin(a)*L/9;a+=.135+.012*i;}}
    rohr(pf,r);}
  if(faust)rohr([P(-.050,.030,.004),P(-.036,.050,.022),P(-.012,.056,.041),P(.012,.050,.050),P(.030,.040,.046)],.0168,.86);else rohr([P(-.052,.030,.006),P(-.030,.052,.016),P(-.006,.062,.027),P(.016,.062,.036)],.0168,.84);
  // Eisenplatten auf dem Handrücken
  if(eisen)for(let i=0;i<2;i++)kugel(faust?P(-.052+.026*i,.002,-.030):P(-.050+.030*i,.002,-.017),.012,.050,.021);
  const m=B.Mesh.MergeMeshes(T,true,true);m.isPickable=false;return m;}
