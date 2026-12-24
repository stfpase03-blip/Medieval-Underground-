// Verbindet Modell, Schwert, Umhang und Wunden mit der berechneten Haltung.
import {add,sub,mul,mad,dot,len,qmul,qinv,qrot,qbasis,cross,norm,orth,lerp} from '../duel/math.mjs';
import {addBloodPlugin} from './blood.mjs';
import {BLADE} from '../duel/fighter.mjs';
import {TEILE} from './teile.mjs';
import {ebene,createTeile} from './abtrennen.mjs';
import {lin,farbe,stoffe,helmBauen,handBauen} from './zubehoer.mjs';
import {schwertTeile,STAHL_KLINGE} from './schwerter.mjs';
export const loadModel=(B,scene,file,progress,base='./assets/models/')=>B.SceneLoader.LoadAssetContainerAsync(base,file,scene,progress);
const HALB={kopf:.036,hals:.045,brust:.115,bauch:.12,schulter:.065,oberarm:.055,unterarm:.05,schenkel:.085,wade:.065};
// Ruhigere Spiegelungen auf den Platten: Normalen über Nachbarpunkte mitteln, echte Kanten (mehr als 50°) bleiben scharf.
function glattNormalen(N0,P,I,runden=4){const n=P.length/3,id=new Int32Array(n),orte=new Map();for(let i=0;i<n;i++){const k=Math.round(P[i*3]*2e3)+','+Math.round(P[i*3+1]*2e3)+','+Math.round(P[i*3+2]*2e3);let j=orte.get(k);if(j===undefined)orte.set(k,j=orte.size);id[i]=j;}
  const nach=Array.from({length:orte.size},()=>new Set());for(let i=0;i<I.length;i+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){const x=id[I[i+a]],y=id[I[i+b]];if(x!==y){nach[x].add(y);nach[y].add(x);}}
  let N=Float32Array.from(N0);for(let r=0;r<runden;r++){const su=new Float32Array(orte.size*3),neu=new Float32Array(N.length);for(let i=0;i<n;i++)for(let a=0;a<3;a++)su[id[i]*3+a]+=N[i*3+a];for(let j=0;j<orte.size;j++){const l=Math.hypot(su[j*3],su[j*3+1],su[j*3+2])||1;for(let a=0;a<3;a++)su[j*3+a]/=l;}
    for(let i=0;i<n;i++){const x=N[i*3],y=N[i*3+1],z=N[i*3+2];let X=x,Y=y,Z=z;for(const k of nach[id[i]]){const u=su[k*3],v=su[k*3+1],w=su[k*3+2];if(x*u+y*v+z*w>.64){X+=u;Y+=v;Z+=w;}}const l=Math.hypot(X,Y,Z)||1;neu[i*3]=X/l;neu[i*3+1]=Y/l;neu[i*3+2]=Z/l;}N=neu;}
  return N;}
function schwertBauen(B,s,tag,shadow){const n=new B.TransformNode(tag+'schwert',s),pb=(k,[c,me,ro])=>{const x=new B.PBRMaterial(tag+k,s);x.albedoColor=farbe(B,c);x.metallic=me;x.roughness=ro;x.backFaceCulling=false;x.enableSpecularAntiAliasing=true;return x;};
  const stahl=pb('stahl',STAHL_KLINGE),be=pb('beschlag',['#aab2bd',.85,.3]),griff=pb('griff',['#5a2a20',0,.72]);let teile=[],jetzt=null;n.rotationQuaternion=new B.Quaternion();
  return {n,blut:addBloodPlugin(B,stahl,'Blut'),bau(L){const a=L.schwert??'ritter';if(a===jetzt)return;jetzt=a;for(const t of teile){shadow.removeShadowCaster(t);t.dispose();}const T=schwertTeile(B,s,a,BLADE),[c,me,ro]=T.q.beschlag;be.albedoColor=farbe(B,c);be.metallic=me;be.roughness=ro;griff.albedoColor=farbe(B,T.q.griff);teile=[T.klinge,T.beschlag,T.griff];[stahl,be,griff].forEach((m,i)=>{const x=teile[i];x.material=m;x.parent=n;x.isPickable=false;shadow.addShadowCaster(x);});}};}
export function createFigure(B,stage,box,tag,{plate,andere}){const typ=plate?'ritter':'knecht';
  const inst=box.instantiateModelsToScene(n=>tag+n,true),s=stage.scene,all=inst.rootNodes.flatMap(r=>[r,...r.getDescendants(false)]),by=n=>all.find(x=>x.name===tag+n),mesh=all.find(x=>x.getTotalVertices?.()>1000);
  mesh.alwaysSelectAsActiveMesh=true;mesh.receiveShadows=true;mesh.isPickable=false;mesh.material.enableSpecularAntiAliasing=true;stage.shadow.addShadowCaster(mesh,false);const lk={art:plate?0:1,bild:stage.gesicht(),schnitt:0},blood=addBloodPlugin(B,mesh.material,'Blut',lk);
  const bones={},order=[],q0=n=>{const q=n.rotationQuaternion;return q?[q.x,q.y,q.z,q.w]:[0,0,0,1];};
  const go=(node,pn,pq,pp)=>{const name=node.name.slice(tag.length),t=mul([node.position.x,node.position.y,node.position.z],.01),q=qmul(pq,q0(node)),p=add(pp,qrot(pq,t));bones[name]={parent:pn,t,bindQ:q,bindP:p,node};order.push(name);for(const c of node.getChildren())go(c,name,q,p);};
  go(by('Hips'),null,[0,0,0,1],[0,0,0]);
  // Die Hände des Modells sind offen und starr: bis auf die Stulpe einziehen (einmal je Modell), dafür eigene Hände
  if(!box.ohneHand){box.ohneHand=true;const v=new Float32Array(mesh.getVerticesData('position')),mi=mesh.getVerticesData('matricesIndices'),mw=mesh.getVerticesData('matricesWeights'),nam=mesh.skeleton.bones.map(b=>b.name.replace(tag,'')),mx=mw[0]+mw[1]+mw[2]+mw[3];
    for(const S of ['Left','Right']){const k=nam.indexOf(S+'Hand'),H=bones[S+'Hand'].bindP,D=norm(sub(H,bones[S+'ForeArm'].bindP));for(let j=0;j<v.length/3;j++){let w=0;for(let q=0;q<4;q++)if(mi[j*4+q]===k)w+=mw[j*4+q]/mx;if(w<.02)continue;const p=sub([v[j*3],v[j*3+1],v[j*3+2]],H),l=dot(p,D),t=Math.max(0,Math.min(1,(l-.012)/.03)),e=1-.93*Math.min(1,w*1.6)*t*t*(3-2*t);for(let a=0;a<3;a++)v[j*3+a]=H[a]+p[a]*e;}}
    mesh.setVerticesData('position',v);
    if(plate)mesh.setVerticesData('normal',glattNormalen(mesh.getVerticesData('normal'),v,mesh.getIndices()));}
  const ur=mesh.getVerticesData('position'),vn=mesh.getVerticesData('normal'),KG=plate?1.24:1.34;let mitFremd=false,vp=ur,h=1,look={},rig={bones};
  const schwert=schwertBauen(B,s,tag,stage.shadow),sword=schwert.n,sb=schwert.blut,mat=stoffe(B,s,tag);
  const schal=B.MeshBuilder.CreateTorus(tag+'schal',{diameter:.25,thickness:.07,tessellation:40,updatable:true},s),schalP=schal.getVerticesData('position').slice();schal.rotationQuaternion=new B.Quaternion();schal.isPickable=false;stage.shadow.addShadowCaster(schal);
  const knoten=n=>{const k=new B.TransformNode(tag+n,s);k.rotationQuaternion=new B.Quaternion();return k;},kopf=knoten('kopf'),haR=knoten('handR'),haL=knoten('handL');for(const [k,q,f] of [[haR,1,true],[haL,-1,false]]){const m=handBauen(B,s,q,f,plate);m.parent=k;stage.shadow.addShadowCaster(m);k.hand=m;}let anbau=[];
  // Kinnreff: schließt beim Plattenkörper mit fremdem, offenem Kopf Bart und Halsrand ein. Sitzt am Kopf, kann also nicht durchstoßen.
  let kinn=null;
  function kinnreff(){if(kinn)return kinn;
    // Ringe von oben nach unten: Höhe vorn, Höhe hinten, halbe Breite, halbe Tiefe (Maße im Kopf)
    const R=[[-.008,-.008,.156,.148],[-.014,-.020,.158,.150],[-.046,-.052,.148,.143],[-.078,-.080,.135,.134],[-.098,-.098,.142,.140],[-.116,-.114,.156,.150]],N=56;
    const punkt=([yv,yh,rx,rz],i)=>{const a=i/N*Math.PI*2,v=(1+Math.cos(a))/2;return new B.Vector3(Math.sin(a)*rx,yh+(yv-yh)*v*v,.018+Math.cos(a)*rz);};
    const ringe=R.map(r=>Array.from({length:N+1},(_,i)=>punkt(r,i)));
    const schale=B.MeshBuilder.CreateRibbon(tag+'kinn',{pathArray:ringe,sideOrientation:B.Mesh.DOUBLESIDE},s);
    const kante=B.MeshBuilder.CreateTube(tag+'kinnkante',{path:ringe[0],radius:.0065,tessellation:8},s);
    for(const m of [schale,kante]){m.parent=kopf;m.isPickable=false;m.receiveShadows=true;stage.shadow.addShadowCaster(m);}
    return kinn={schale,kante};}
  // Maße des Kopfes für Helme und Zier
  const mass=(P,c)=>{let t=0,x=0,z0=9,z1=-9;for(let i=0;i<P.length;i+=3){const y=P[i+1]-c[1];if(y>t)t=y;if(y>.05&&y<.15){x=Math.max(x,Math.abs(P[i]-c[0]));z0=Math.min(z0,P[i+2]);z1=Math.max(z1,P[i+2]);}}return {top:t,y0:0,rx:x,rz:(z1-z0)/2,zc:(z1+z0)/2-c[2]};};
  const hol=()=>{if(!mesh.getVerticesData('urform'))mesh.setVerticesBuffer(new B.VertexBuffer(s.getEngine(),ur.slice(),'urform',false,false,3));};hol();
  const KE=mass(ur,bones.Head.bindP);let KF=null,fremd=null;
  // Kopf der anderen Figur (Helm oder Gesicht) als eigenes Teil am Kopfgelenk: so passt jeder Helm auf jede Rüstung
  function fremdKopf(){if(fremd)return fremd;const q=andere.meshes.find(m=>m.getTotalVertices?.()>1000),P=andere.urP??=(q.getVerticesData('position').slice()),N=q.getVerticesData('normal'),U=q.getVerticesData('uv'),I=q.getIndices(),hk=andere.kopfP??=(()=>{const g=n=>andere.transformNodes.concat(andere.meshes).find(x=>x.name===n);let n=g('Head'),p=[0,0,0];while(n){const e=n.rotationQuaternion,t=[n.position.x,n.position.y,n.position.z].map(v=>v*.01);if(!/^(Hips|Spine|Spine01|Spine02|neck|Head)$/.test(n.name))break;p=add(t,qrot(e?[e.x,e.y,e.z,e.w]:[0,0,0,1],p));n=n.parent;}return p;})();
    const ab=plate?1.535:1.572,karte=new Map(),A=[],V=[],M=[],W=[],J=[];const raus=v=>P[v*3+1]<ab||P[v*3+1]<1.60&&Math.hypot(P[v*3]-hk[0],P[v*3+2]-hk[2])>.125;for(let i=0;i<I.length;i+=3){if(raus(I[i])||raus(I[i+1])||raus(I[i+2]))continue;for(const k of [0,2,1]){const v=I[i+k];let n=karte.get(v);if(n===undefined){n=karte.size;karte.set(v,n);A.push(P[v*3]-hk[0],P[v*3+1]-hk[1],P[v*3+2]-hk[2]);V.push(P[v*3],P[v*3+1],P[v*3+2]);M.push(N[v*3],N[v*3+1],N[v*3+2]);W.push(U[v*2],U[v*2+1]);}J.push(n);}}
    const m=new B.Mesh(tag+'fremdkopf',s),d=new B.VertexData();d.positions=A;d.normals=M;d.uvs=W;d.indices=J;d.applyToMesh(m);m.setVerticesBuffer(new B.VertexBuffer(s.getEngine(),new Float32Array(V),'urform',false,false,3));const x=new B.PBRMaterial(tag+'kopf',s);x.albedoColor=new B.Color3(1,1,1);x.metallic=.5;x.roughness=.5;x.enableSpecularAntiAliasing=true;x.backFaceCulling=q.material?.backFaceCulling??true;
    const b=addBloodPlugin(B,x,'Blut',{art:plate?1:0,bild:stage.gesicht(),schnitt:0});m.material=x;m.parent=kopf;m.isPickable=false;m.receiveShadows=true;stage.shadow.addShadowCaster(m);KF=mass(P,hk);return fremd={m,b};}
  // Körperbau: Punkte rund um die Knochen verschieben
  const gruppe=(()=>{const mi=mesh.getVerticesData('matricesIndices'),mw=mesh.getVerticesData('matricesWeights'),nam=mesh.skeleton.bones.map(b=>b.name.replace(tag,'')),g=new Float32Array(ur.length),art=nam.map(n=>/Arm/.test(n)?0:/Leg/.test(n)?1:/Hips|Spine/.test(n)?2:-1),su=mw.reduce((a,b)=>a+b,0)/(ur.length/3)||1;for(let i=0;i<mi.length;i++){const a=art[mi[i]];if(a>=0)g[(i>>2)*3+a]+=mw[i]/su;}return g;})();
  const naechster=(x,y,z,ks)=>{let b=null,bd=9;for(const [p,q] of ks){const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],t=Math.max(0,Math.min(1,((x-p[0])*d[0]+(y-p[1])*d[1]+(z-p[2])*d[2])/(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]))),c=[p[0]+d[0]*t,p[1]+d[1]*t,p[2]+d[2]*t],l=(x-c[0])**2+(y-c[1])**2+(z-c[2])**2;if(l<bd){bd=l;b=c;}}return b;};
  const P0=n=>bones[n].bindP,kA=['Left','Right'].map(S=>[[P0(S+'Arm'),P0(S+'ForeArm')],[P0(S+'ForeArm'),P0(S+'Hand')]]),kB=['Left','Right'].map(S=>[[P0(S+'UpLeg'),P0(S+'Leg')],[P0(S+'Leg'),P0(S+'Foot')]]);
  // Rock und Hüftplatten werden bei dünnen Beinen nicht enger, sonst drückt das Bein durch
  const uvK=mesh.getVerticesData('uv'),rockW=(j,y)=>plate&&(uvK[j*2]>.4||y>.87);
  function koerper(L){const f=(v,a)=>1+((v??.5)-.5)*2*a,sa=f(L.arme,.24)-1,sl=f(L.beine,.2)-1,st=f(L.breite,.16)-1,ba=Math.max(0,(L.bauch??.2)-.2)*.2;
    if(!sa&&!sl&&!st&&!ba){if(vp===ur)return;vp=ur;}else {vp=new Float32Array(ur);for(let i=0;i<ur.length;i+=3){const x=ur[i],y=ur[i+1],z=ur[i+2],q=x<0?1:0;let dx=0,dy=0,dz=0;const a=gruppe[i],b=gruppe[i+1],c=gruppe[i+2];
        if(a>.02&&sa){const n=naechster(x,y,z,kA[q]);dx+=(x-n[0])*sa*a;dy+=(y-n[1])*sa*a;dz+=(z-n[2])*sa*a;}if(b>.02&&sl){const n=naechster(x,y,z,kB[q]),k=(rockW(i/3,y)?Math.max(0,sl):sl)*b;dx+=(x-n[0])*k;dy+=(y-n[1])*k;dz+=(z-n[2])*k;}
        if(c>.02){dx+=x*st*c;dz+=z*st*c;if(ba){const g=Math.exp(-(((y-1.13)/.15)**2))*c;dz+=(z>0?1:.15)*ba*g*Math.min(1,Math.abs(z)*9);dx+=x*ba*1.6*g;}}vp[i]+=dx;vp[i+1]+=dy;vp[i+2]+=dz;}}
    if(!mesh.eigen){mesh.makeGeometryUnique();mesh.eigen=true;mesh.setVerticesBuffer(new B.VertexBuffer(s.getEngine(),ur.slice(),'urform',false,false,3));}mesh.setVerticesData('position',vp,true);}
  function anziehen(L){look=L;h=.94+.12*(L.hoehe??.5);bones.Hips.node.scaling.setAll(h);const eigen=(L.helm==='visier')===plate,kg=(eigen?KG:plate?1.34:1.24)*(.88+.24*(L.kopf??.5));if(!eigen)fremdKopf();if(fremd)fremd.m.setEnabled(!eigen);lk.schnitt=eigen?0:plate?1.575:1.60;mitFremd=!eigen;const K=eigen?KE:KF;bones.Head.node.scaling.setAll(kg);for(const q of ['LeftFoot','RightFoot'])bones[q].node.scaling.setAll(1.18);
    const rb={};for(const n in bones){const b=bones[n];rb[n]={...b,t:mul(b.t,h),bindP:mul(b.bindP,h)};}rig={bones:rb};kopf.scaling.setAll(kg*h);koerper(L);
    const faerben=(b,t)=>TEILE[t].forEach(([n,std,me,ro],k)=>{let c=lin((n==='helm'?L.helmf:L.farben?.[n])??std);if(n==='haut')c=c.map(v=>v*.92);if(n==='bart'&&L.bart!=='voll'&&L.bart){const u=lin(L.farben?.haut??'#eaa67c');c=L.bart==='ohne'?u.map(v=>v*1.25):u.map((x,i)=>x*.72+c[i]*.5);}b.farbe(k,c,me,ro);});farben=b=>faerben(b,typ);faerben(blood,typ);if(fremd)faerben(fremd.b,plate?'knecht':'ritter');
    for(const a of anbau){stage.shadow.removeShadowCaster(a);a.dispose();}anbau=[];const an=(o,k)=>{for(const m of o){m.parent=k;m.isPickable=false;stage.shadow.addShadowCaster(m);anbau.push(m);}};
    const he=helmBauen(B,s,L.helm==='visier'?'ohne':L.helm??'ohne',K,mat,L);an(he.o,kopf);
    // Schlichter Halsring nur dort, wo ein fremder Helm auf die Rüstung trifft
    schal.material=plate?mat('ring',L.farben?.kette??'#8ea1bd',.6,.45):mat('ring',L.farben?.kette??'#8ea1bd',.6,.45);
    {const hm=plate?mat('hand',L.farben?.ruest??'#93a7c1',.78,.32):mat('hand',L.farben?.leder??'#8a5230',0,.72);haR.hand.material=haL.hand.material=hm;haR.scaling.setAll(1.06);haL.scaling.setAll(1.06*h);}
    schal.scaling.set(1.02*h,1.0*h,.95*h);
    if(plate&&mitFremd){const k=kinnreff();k.schale.material=mat('kinn',L.farben?.ruest??'#93a7c1',.78,.32);k.kante.material=mat('kinnkante',L.farben?.zier??'#8ea1bd',.8,.3);}
    schwert.bau(L);sicht();}
  // Abtrennen: Netzdaten einmal bereitstellen
  let glieder=null;const teile=()=>glieder??=createTeile(B,stage,{ur,vp:()=>vp,vn,uv:mesh.getVerticesData('uv'),index:mesh.getIndices(),mi:mesh.getVerticesData('matricesIndices'),mw:(()=>{const w=mesh.getVerticesData('matricesWeights'),n=w[0]+w[1]+w[2]+w[3];return n>2?Float32Array.from(w,v=>v/n):w;})(),namen:mesh.skeleton.bones.map(b=>b.name.replace(tag,'')),look:{art:plate?0:1,bild:stage.gesicht(),schnitt:0},faerben:b=>farben(b),h:()=>h});
  let farben=()=>{},handWeg={L:false,R:false};
  let an=true;const sicht=()=>{mesh.setEnabled(an);sword.setEnabled(an);schal.setEnabled(an&&mitFremd&&!plate);kinn?.schale.setEnabled(an&&mitFremd);kinn?.kante.setEnabled(an&&mitFremd);kopf.setEnabled(an);haR.setEnabled(an&&!handWeg.R);haL.setEnabled(an&&!handWeg.L);tr.setEnabled(an);};
  // Lichtspur der Klinge
  const TN=14,tr=new B.Mesh(tag+'spur',s),tp=new Float32Array(TN*6),tc=new Float32Array(TN*8),ti=[];for(let i=0;i<TN-1;i++){const k=i*2;ti.push(k,k+1,k+2,k+1,k+3,k+2);}{const vd=new B.VertexData();vd.positions=tp;vd.colors=tc;vd.indices=ti;vd.normals=new Float32Array(TN*6).fill(0).map((_,i)=>i%3===1?1:0);vd.applyToMesh(tr,true);}
  const tm=new B.StandardMaterial(tag+'spur',s);tm.emissiveColor=B.Color3.White();tm.disableLighting=true;tm.backFaceCulling=false;tr.material=tm;tr.hasVertexAlpha=true;tr.alwaysSelectAsActiveMesh=true;tr.isPickable=false;tr.applyFog=false;let spur=[];
  let wounds=[],loose=null,zeit=0;
  const pose=(p,dir,x)=>{sword.position.set(...p);sword.rotationQuaternion.set(...qbasis(x,dir,cross(x,dir)));};
  const male=(o,w)=>{blood.set(o.i,w);if(mitFremd&&o.part==='kopf')fremd.b.set(o.i,{...w,pos:sub(w.pos,bones.Head.bindP)});};
  return {get rig(){return rig;},get look(){return look;},mesh,blood,plate,typ,anziehen,zeigen(v){an=v;if(!v)glieder?.weg();sicht();},vorbereiten:()=>teile().warm(bones),
    trennen(f,w,teil){const e=ebene(bones,w.zone),S=teil.slice(-1),arm=teil.startsWith('arm'),T=teile().ab(f,e,w.dir,w.swing,arm?(S==='R'?haR:haL).hand:null,blood,glieder.alle.length,w.zone);if(arm){handWeg[S]=true;sicht();}return T;},
    teileTick:(f,dt)=>glieder?glieder.tick(f,dt):[],get abgetrennt(){return glieder?.alle??[];},get an(){return an;},
    // Eintrittspunkt auf der Oberfläche suchen
    surface(p0,d){const p=mul(p0,1/h);let best=1e9,bi=-1;for(let i=0;i<vp.length;i+=3){const a=vp[i]-p[0],b=vp[i+1]-p[1],c=vp[i+2]-p[2],l2=a*a+b*b+c*c;if(l2>.07)continue;const al=a*d[0]+b*d[1]+c*d[2],fn=vn[i]*d[0]+vn[i+1]*d[1]+vn[i+2]*d[2],w=(l2-al*al)*3+(al+.05)*(al+.05)*.25+(fn>-.15?.06:0);if(w<best){best=w;bi=i;}}return bi<0?{p:p0,n:mul(d,-1)}:{p:[vp[bi]*h,vp[bi+1]*h,vp[bi+2]*h],n:norm([vn[bi],vn[bi+1],vn[bi+2]])};},
    wound(w){const q=this.surface(w.bind,w.bindDir),o={...w,pos:q.p,n:q.n,age:0,i:wounds.length%blood.MAX};if(w.kind!=='stich'){const t=orth(w.bindSwing,q.n),h=(HALB[w.part]??.06)*(.7+.5*w.depth);o.line=len(t)>.05?mul(norm(t),h):[h,0,0];}wounds.push(o);return o;},
    get wounds(){return wounds;},
    bloodSword(d){sb.set(0,{pos:[0,.78,0],soak:.06+.05*d,drip:.3,width:.012});},
    reset(){glieder?.weg();handWeg={L:false,R:false};wounds=[];loose=null;spur=[];blood.clear();fremd?.b.clear();sb.clear();},
    sync(f,dt,mitBlut=true){if(!an)return;zeit+=dt;const W=f.pose.W,H=bones.Hips.node;H.position.set(f.pose.hp[0]*100,f.pose.hp[1]*100,f.pose.hp[2]*100);
      for(const n of order){const b=bones[n],q=W[n];if(q)b.node.rotationQuaternion.set(...(b.parent?qmul(qinv(W[b.parent]),q):q));}
      for(const o of wounds){o.age+=dt;if(!mitBlut)continue;if(o.kind==='platte'){if(!o.set){o.set=1;male(o,{pos:mul(o.pos,1/h),line:o.line??[.03,0,0],n:o.n,art:2});}continue;}
        const k=1-Math.exp(-o.age/4.5*(f.dead?.35:1)),g=o.part==='hals'?1.35:1,cut=o.kind==='schnitt',auf=Math.min(1,o.age*14);
        male(o,{pos:mul(o.pos,1/h),n:o.n,line:cut?mul(o.line,.35+.65*auf):[0,0,0],art:cut?1:0,soak:((cut?.018:.022)+.012*o.depth+(cut?.032:.045)*(.6+o.depth)*g*k),drip:(.06+.50*k)*(.55+o.depth*.65)*g,width:.0085+.0065*o.depth,hole:cut?(o.part==='kopf'?.55:1)*(.0075+.0095*o.depth*auf):.0095+.0065*o.depth});}
      const nk=f.pose.pos.neck;schal.position.set(nk[0],nk[1]+.035,nk[2]);schal.rotationQuaternion.set(...f.pose.chestD);const ha=(k,n)=>{const q=f.pose.pos[n];k.position.set(...q);k.rotationQuaternion.set(...qmul(W[n],qinv(bones[n].bindQ)));};ha(kopf,'Head');for(const [k,S,n] of [[haR,'R','RightHand'],[haL,'L','LeftHand']]){const a=f.pose['arm'+S],F=norm(a.F),T=norm(orth(a.T,F));k.position.set(...f.pose.pos[n]);k.rotationQuaternion.set(...qbasis(cross(T,F),T,F));}
      // Klingenspur nur bei schnellen Bewegungen
      if(f.sword){const tip=mad(f.sword.p,f.sword.dir,BLADE),l=spur[0],v=l&&dt>0?len(sub(tip,l.a))/dt:0;spur.unshift({a:tip,b:mad(f.sword.p,f.sword.dir,BLADE*.35),g:f.szene?0:Math.min(1,Math.max(0,(v-9)/22))});if(spur.length>TN)spur.pop();}else spur=[];
      for(let i=0;i<TN;i++){const q=spur[Math.min(i,spur.length-1)],a=q??{a:[0,-5,0],b:[0,-5,0],g:0};tp.set(a.a,i*6);tp.set(a.b,i*6+3);const al=(q?a.g:0)*(1-i/(TN-1))**1.5*.6;tc.set([1,.98,.9,al,1,.98,.9,al*.1],i*8);}tr.updateVerticesData('position',tp);tr.updateVerticesData('color',tc);
      if(f.sword){pose(f.sword.p,f.sword.dir,f.sword.x);loose=null;}
      else if(f.drop){const d=f.drop,L=BLADE+.18;if(!loose)loose={a:mad(d.p,d.dir,-.18),b:mad(d.p,d.dir,BLADE),x:d.x,va:add(d.v,[0,.2,0]),vb:add(d.v,[d.w,-.3,d.w*.6]),rest:false};
        if(!loose.rest){for(const [k,v] of [['a','va'],['b','vb']]){loose[v][1]-=9.81*dt;loose[k]=mad(loose[k],loose[v],dt);if(loose[k][1]<.03){if(loose[v][1]<-1.2&&!loose.rang){loose.rang=true;f.klang=true;}loose[k][1]=.03;loose[v]=[loose[v][0]*.75,-loose[v][1]*.22,loose[v][2]*.75];}}
          const m=mul(add(loose.a,loose.b),.5),dd=norm(sub(loose.b,loose.a));loose.a=mad(m,dd,-L/2);loose.b=mad(m,dd,L/2);loose.x=norm(orth(add(loose.x,mul(norm(cross(dd,[0,1,0])),loose.a[1]<.1?.25:.02)),dd));
          if(loose.a[1]<.05&&loose.b[1]<.05&&len(loose.va)<.15&&len(loose.vb)<.15)loose.rest=true;pose(mad(loose.a,dd,.18),dd,loose.x);}}}};
}
