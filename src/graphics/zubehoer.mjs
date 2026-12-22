// Zubehör aus einfachen Formen: Helme, Helmzier, Schultern, Schwerter, Wappen.
export const lin=h=>[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
export const farbe=(B,h)=>new B.Color3(...lin(h));
export function stoffe(B,s,tag){const c={};return (k,h,metall=0,rau=.8)=>{const m=c[k]??=(()=>{const x=new B.PBRMaterial(tag+k,s);x.backFaceCulling=false;x.twoSidedLighting=true;return x;})();m.albedoColor=farbe(B,h);m.metallic=metall;m.roughness=rau;return m;};}
const band=(B,s,name,zeilen)=>{const P=[],I=[],N=[];for(const [a,b] of zeilen)P.push(...a,...b);for(let i=0;i<zeilen.length-1;i++){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2);}const m=new B.Mesh(name,s),v=new B.VertexData();v.positions=P;v.indices=I;B.VertexData.ComputeNormals(P,I,N);v.normals=N;v.applyToMesh(m);return m;};
// Feder: gebogenes Blatt von p in Richtung (Winkel) nach hinten
function feder(B,s,p,a,laenge,breite,biegung,quer=0){const z=[];let q=p.slice(),w=a;const n=9;for(let i=0;i<=n;i++){const u=i/n,b=breite*Math.sin(Math.PI*(.12+.84*u))**.7,sx=Math.cos(quer)*b,sy=Math.sin(quer)*b;z.push([[q[0]-sx,q[1]-sy,q[2]],[q[0]+sx,q[1]+sy,q[2]]]);w-=biegung/n;q=[q[0]+quer*.02,q[1]+Math.sin(w)*laenge/n,q[2]-Math.cos(w)*laenge/n];}return band(B,s,'feder',z);}
const rohr=(B,s,pfad,r)=>B.MeshBuilder.CreateTube('horn',{path:pfad.map(p=>new B.Vector3(...p)),tessellation:9,radiusFunction:i=>r*(1-.93*i/(pfad.length-1)),cap:3},s);
const dreh=(B,s,prof)=>B.MeshBuilder.CreateLathe('helm',{shape:prof.map(p=>new B.Vector3(p[0],p[1],0)),tessellation:26,sideOrientation:2},s);
// K: Maße des Kopfes relativ zum Kopfgelenk {top,zc,rx,rz,y0}
export function helmBauen(B,s,art,K,mat,L){const o=[],stahl=mat('helm',L.helmf??'#8fa3bd',.75,.34),zier=mat('helmzier',L.zierf??'#e0a63a',.75,.34),add=(m,x)=>{m.material=x;m.parent=null;o.push(m);return m;},form=m=>{m.scaling.set(K.rx,1,K.rz);m.position.z=K.zc;return m;};let h=0;
  if(art==='eisenhut'){const y=K.top-.105;add(form(dreh(B,s,[[1.72,y-.028],[1.7,y-.018],[1.16,y+.012],[1.13,y+.055],[1,y+.1],[.68,y+.138],[.3,y+.156],[0,y+.16]])),stahl);add(form(dreh(B,s,[[1.18,y+.006],[1.21,y+.018],[1.175,y+.03]])),zier);h=.055;}
  if(art==='nasal'){const y=K.top-.12;add(form(dreh(B,s,[[1.13,y-.012],[1.14,y+.03],[1.08,y+.075],[.86,y+.125],[.5,y+.168],[.16,y+.2],[0,y+.212]])),stahl);add(form(dreh(B,s,[[1.15,y-.016],[1.19,y+.002],[1.15,y+.02]])),zier);const n=add(B.MeshBuilder.CreateBox('nase',{width:.02,height:.085,depth:.009},s),zier);n.position.set(0,y-.045,K.zc+K.rz*1.17);h=.09;}
  if(art==='topf'){const y=K.y0+.0,t=K.top+.004;add(form(dreh(B,s,[[1.16,y-.012],[1.3,y+.05],[1.3,t-.085],[1.12,t-.022],[.62,t+.004],[0,t+.01]])),stahl);const dunkel=mat('schlitz','#0a0a0c',0,1),v=K.zc+K.rz*1.3,a=y+(t-y)*.56;
    for(const q of [-1,1]){const b=add(B.MeshBuilder.CreateBox('schlitz',{width:K.rx*.72,height:.017,depth:.02},s),dunkel);b.position.set(q*K.rx*.46,a,v-.0065);b.rotation.y=q*.42;}
    const l=add(B.MeshBuilder.CreateBox('kreuz',{width:.016,height:t-y-.03,depth:.012},s),zier);l.position.set(0,(t+y)/2-.012,v+.002);for(const q of [-1,1]){const c=add(B.MeshBuilder.CreateBox('kreuz',{width:K.rx*.95,height:.014,depth:.012},s),zier);c.position.set(q*K.rx*.44,a+.021,v-.008);c.rotation.y=q*.42;}h=.02;}
  return {o,h};}
export function zierBauen(B,s,art,K,h,mat,L){const o=[],m=mat('zierde',L.zierdef??'#c42f28',0,.8),gold=mat('gold','#e0a63a',.8,.3),horn=mat('horn','#d9c8a4',0,.55),add=(x,t)=>{x.material=t;o.push(x);return x;},t=K.top+h;
  if(art==='federbusch'){for(let i=0;i<9;i++){const q=(i-4)/4;add(feder(B,s,[q*.012,t-.02,K.zc-.02],1.95+.28*Math.cos(i*2.1),.40+.07*Math.sin(i*1.7),.040,2.5+.3*Math.sin(i*3),q*.6),m);}add(B.MeshBuilder.CreateSphere('halter',{diameter:.036,segments:8},s),gold).position.set(0,t-.01,K.zc-.02);}
  if(art==='kamm'){const z=[],v=[],n=16;for(let i=0;i<=n;i++){const a=.5+i/n*2.5,c=Math.cos(a),e=Math.sin(a),r0=.94,r1=1+.62*Math.sin(Math.PI*(.08+.84*i/n))**.6,y0=K.y0+(t-K.y0)*.45,R=t-y0;z.push([[-.016,y0+e*R*r0,K.zc+c*K.rz*r0],[-.026,y0+e*R*r1,K.zc+c*K.rz*r1*1.05]]);v.push([[.016,y0+e*R*r0,K.zc+c*K.rz*r0],[.026,y0+e*R*r1,K.zc+c*K.rz*r1*1.05]]);}add(band(B,s,'kamm',z),m);add(band(B,s,'kamm',v),m);add(band(B,s,'kamm',z.map((q,i)=>[q[1],v[i][1]])),m);}
  if(art==='hoerner')for(const q of [-1,1]){const p=[];for(let i=0;i<=10;i++){const u=i/10;p.push([q*(K.rx*.92+.16*Math.sin(u*1.9)),t-.085+.02*u+.24*u*u,K.zc+.03*Math.sin(u*3)]);}add(rohr(B,s,p,.031),horn);const r=add(B.MeshBuilder.CreateTorus('ring',{diameter:.062,thickness:.016,tessellation:14},s),gold);r.position.set(q*K.rx*1.0,t-.085,K.zc);r.rotation.z=Math.PI/2;}
  if(art==='fluegel')for(const q of [-1,1])for(let i=0;i<5;i++){const f=add(feder(B,s,[0,0,0],1.9-i*.24,.33-.04*i,.026,.5,0),i%2?mat('fluegel2',L.zierdef2??'#f0e6d0',0,.8):m);f.rotation.z=Math.PI/2*0;f.position.set(q*(K.rx*1.08+.006*i),t-.085-.012*i,K.zc+.02-.01*i);f.rotation.y=-q*.42;f.scaling.x=.5;const g=f.clone('f');g.material=f.material;g.rotation.z=-q*1.2;o.push(g);}
  if(art==='krone'){const y=t-.075,r=B.MeshBuilder.CreateLathe('krone',{shape:[[1.14,y],[1.17,y+.01],[1.15,y+.035],[1.2,y+.045]].map(p=>new B.Vector3(p[0],p[1],0)),tessellation:28,sideOrientation:2},s);r.scaling.set(K.rx,1,K.rz);r.position.z=K.zc;add(r,gold);for(let i=0;i<8;i++){const a=i/8*6.283+.39,c=add(B.MeshBuilder.CreateCylinder('zacke',{height:i%2?.06:.085,diameterTop:0,diameterBottom:.034,tessellation:4},s),gold);c.position.set(Math.cos(a)*K.rx*1.18,y+.04+(i%2?.03:.042),K.zc+Math.sin(a)*K.rz*1.18);const e=add(B.MeshBuilder.CreateSphere('stein',{diameter:.02,segments:6},s),m);e.position.set(Math.cos(a)*K.rx*1.17,y+.02,K.zc+Math.sin(a)*K.rz*1.17);}}
  return o;}
// Schulterstück (Seite q), Ursprung = Schultergelenk
export function schulterBauen(B,s,art,q,mat,L){const o=[],m=mat('schulter',L.schulterf??'#8fa3bd',.75,.35),g=mat('schulterrand','#e0a63a',.8,.3);if(art==='ohne')return o;
  for(let i=0;i<3;i++){const c=B.MeshBuilder.CreateSphere('platte',{diameter:.235-.012*i,segments:12,slice:.5,sideOrientation:2},s);c.scaling.set(.92,.72,1);c.position.set(q*(.018+.022*i),.028-.045*i,0);c.rotation.z=-q*(.5+.28*i);c.material=m;o.push(c);}
  const r=B.MeshBuilder.CreateTorus('rand',{diameter:.212,thickness:.012,tessellation:22},s);r.scaling.set(.95,1,1.02);r.position.set(q*.062,-.062,0);r.rotation.z=-q*1.06;r.material=g;o.push(r);
  if(art==='dornen')for(const [a,z,l] of [[.35,0,.13],[.75,.055,.1],[.75,-.055,.1]]){const c=B.MeshBuilder.CreateCylinder('dorn',{height:l,diameterTop:0,diameterBottom:.036,tessellation:8},s),x=q*(.018+Math.sin(a)*(.085+l/2)),y=.028+Math.cos(a)*(.07+l/2);c.position.set(x,y,z);c.rotation.z=-q*a;c.material=m;o.push(c);}
  return o;}
// Klingen: halbe Breite w(u) und Versatz x(u) über die Länge
const KL={ritter:{w:u=>u<.8?.052-.013*u:.0416*(1-u)/.2,x:()=>0},breit:{w:u=>u<.86?.066-.008*u:.059*(1-u)/.14,x:()=>0},falchion:{w:u=>u<.7?.036+.036*u:.0612*Math.sqrt(Math.max(0,(1-u)/.3)),x:u=>.02*Math.sin(u*2.2)},saebel:{w:u=>u<.8?.036-.006*u:.0312*(1-u)/.2,x:u=>-.105*u*u+.055*u},flamme:{w:u=>u<.84?.047-.008*u+.004*Math.sin(u*38):.0403*(1-u)/.16,x:u=>.013*Math.sin(u*30)*(1-u)},degen:{w:u=>.024*(1-u)**.35,x:()=>0}};
export function klingeBauen(B,s,art,BLADE){const k=KL[art]??KL.ritter,P=[],I=[],N=[],n=26;for(let i=0;i<=n;i++){const u=i/n,w=Math.max(0,k.w(u)),c=k.x(u),y=u*BLADE,d=Math.min(.02,.3*w+.004)*(u>.99?0:1);P.push(c-w,y,0,c,y,d,c+w,y,0,c,y,-d);}
  for(let i=0;i<n;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;I.push(a,b,a+4,b,b+4,a+4);}const m=new B.Mesh('klinge',s),v=new B.VertexData();v.positions=P;v.indices=I;B.VertexData.ComputeNormals(P,I,N);v.normals=N;v.applyToMesh(m);m.convertToFlatShadedMesh();return m;}
// Stoffmuster und Wappen
const W={kreuz(g){g.fillRect(-14,-52,28,104);g.fillRect(-46,-24,92,28);},stern(g){g.beginPath();for(let i=0;i<16;i++){const a=i/16*6.283-1.57,r=i%2?18:52;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.fill();},
  krone(g){g.beginPath();g.moveTo(-46,34);g.lineTo(-52,-26);g.lineTo(-25,2);g.lineTo(0,-42);g.lineTo(25,2);g.lineTo(52,-26);g.lineTo(46,34);g.fill();},
  schwerter(g){for(const q of [-1,1]){g.save();g.rotate(q*.7);g.fillRect(-5,-60,10,84);g.fillRect(-19,22,38,8);g.fillRect(-4,30,8,22);g.restore();}},
  turm(g){g.fillRect(-28,-18,56,66);for(const x of [-36,-10,16])g.fillRect(x,-44,20,20);g.fillRect(-36,-28,72,14);g.globalCompositeOperation='destination-out';g.beginPath();g.arc(0,28,11,Math.PI,0);g.lineTo(11,50);g.lineTo(-11,50);g.fill();g.globalCompositeOperation='source-over';},
  sonne(g){g.beginPath();g.arc(0,0,22,0,7);g.fill();for(let i=0;i<12;i++){g.save();g.rotate(i/12*6.283);g.beginPath();g.moveTo(-7,-27);g.lineTo(0,-54);g.lineTo(7,-27);g.fill();g.restore();}},
  wolf(g){g.beginPath();for(const [x,y] of [[-40,-48],[-20,-24],[0,-30],[20,-24],[40,-48],[42,-4],[24,18],[10,48],[-10,48],[-24,18],[-42,-4]])g.lineTo(x,y);g.fill();g.globalCompositeOperation='destination-out';for(const q of [-1,1]){g.beginPath();g.moveTo(q*10,2);g.lineTo(q*28,-10);g.lineTo(q*24,4);g.fill();}g.globalCompositeOperation='source-over';},
  drache(g){g.beginPath();g.moveTo(-8,54);g.bezierCurveTo(-50,40,-30,4,-6,2);g.bezierCurveTo(14,0,16,-18,2,-22);g.lineTo(-22,-16);g.lineTo(-26,-28);g.lineTo(-6,-44);g.lineTo(8,-56);g.lineTo(12,-42);g.bezierCurveTo(46,-34,42,8,14,16);g.bezierCurveTo(-8,22,-22,34,2,40);g.lineTo(26,34);g.lineTo(18,50);g.fill();g.beginPath();g.moveTo(18,2);g.lineTo(58,-44);g.lineTo(54,-10);g.lineTo(62,10);g.lineTo(40,8);g.lineTo(34,24);g.fill();}};
export const WAPPEN=Object.keys(W);
export function stoffMalen(tex,L){const g=tex.getContext(),S=256,a=L.uf??'#a51f22',b=L.uf2??'#e0a63a';g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,S,S);g.fillStyle=a;g.fillRect(0,0,S,S);g.fillStyle=b;
  const m=L.muster;if(m==='geteilt')g.fillRect(128,0,128,S);if(m==='streifen')for(let i=0;i<4;i++)g.fillRect(16+i*64,0,32,S);if(m==='quer')for(let i=0;i<4;i++)g.fillRect(0,20+i*64,S,30);if(m==='schach')for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2)g.fillRect(i*64,j*64,64,64);if(m==='saum'){g.fillRect(0,S-26,S,26);g.fillRect(0,0,12,S);g.fillRect(S-12,0,12,S);}
  if(L.wappen&&W[L.wappen]){const c=document.createElement('canvas');c.width=c.height=S;const q=c.getContext('2d');q.fillStyle=L.wappenf??'#f4e6c4';q.translate(128,112);q.scale(1.15,.95);W[L.wappen](q);g.drawImage(c,0,0);}
  tex.update();}
// Hand aus gebogenen Fingern. Ursprung = Handgelenk, z = Finger, y = Daumenseite, x = Handfläche (rechts) – links gespiegelt.
// faust: Finger umschließen den Griff, der genau durch GRIFF läuft (passt zu wristOf in fighter.mjs). Sonst lockere Hand.
const AL=.45,GRIFF=.085;
export function handBauen(B,s,seite,faust,eisen){const T=[],q=seite,ca=Math.cos(AL),sa=Math.sin(AL),
    // o = vom Gelenk zum Griff, g = Klingenrichtung, p = Handfläche
    o=faust?[0,-sa,ca]:[0,0,1],g=faust?[0,ca,sa]:[0,1,0],M=[0,0,GRIFF],P=(a,b,c)=>new B.Vector3(q*c,M[1]+o[1]*a+g[1]*b,M[2]+o[2]*a+g[2]*b),
    rohr=(pf,r,spitz=.82)=>{const n=pf.length-1;T.push(B.MeshBuilder.CreateTube('f',{path:pf,tessellation:9,radiusFunction:i=>r*(1-(1-spitz)*i/n),cap:0},s));for(const [v,k] of [[pf[0],1],[pf[n],spitz]]){const e=B.MeshBuilder.CreateSphere('k',{diameter:2*r*k,segments:7},s);e.position.copyFrom(v);T.push(e);}},
    kugel=(v,x,y,z,dreh=faust?-AL:0)=>{const e=B.MeshBuilder.CreateSphere('p',{diameter:2,segments:12},s);e.scaling.set(x,y,z);e.position.copyFrom(v);e.rotation.x=-dreh;T.push(e);return e;};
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
