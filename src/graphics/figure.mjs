// Verbindet Modell, Schwert, Umhang und Wunden mit der berechneten Haltung.
import {add,sub,mul,mad,dot,len,qmul,qinv,qrot,qbasis,cross,norm,orth,lerp} from '../duel/math.mjs';
import {addBloodPlugin} from './blood.mjs';
import {BLADE} from '../duel/fighter.mjs';
import {TEILE,NAMEN} from './teile.mjs';
import {lin,farbe,stoffe,helmBauen,zierBauen,schulterBauen,klingeBauen,stoffMalen,handBauen} from './zubehoer.mjs';
export const loadModel=(B,scene,file,progress,base='./assets/models/')=>B.SceneLoader.LoadAssetContainerAsync(base,file,scene,progress);
const HALB={kopf:.05,hals:.045,brust:.115,bauch:.12,schulter:.065,oberarm:.055,unterarm:.05,schenkel:.085,wade:.065};
function schwertBauen(B,s,tag,shadow){const n=new B.TransformNode(tag+'schwert',s),pb=(k,c,me,ro)=>{const x=new B.PBRMaterial(tag+k,s);x.albedoColor=new B.Color3(...c);x.metallic=me;x.roughness=ro;x.backFaceCulling=false;return x;};
  const stahl=pb('stahl',[.62,.72,.85],.7,.28),gold=pb('gold',[.78,.42,.08],.75,.32),griff=pb('griff',[.28,.08,.05],0,.7);let teile=[];const dazu=(x,m,p)=>{x.material=m;x.parent=n;x.position.set(...p);x.isPickable=false;shadow.addShadowCaster(x);teile.push(x);return x;};n.rotationQuaternion=new B.Quaternion();
  return {n,blut:addBloodPlugin(B,stahl,'Blut'),bau(L){for(const t of teile){shadow.removeShadowCaster(t);t.dispose();}teile=[];const a=L.schwert??'ritter';stahl.albedoColor=farbe(B,L.klinge??'#cedaee');gold.albedoColor=farbe(B,L.parier??'#e3ac51');griff.albedoColor=farbe(B,L.griff??'#904f3f');
    dazu(klingeBauen(B,s,a,BLADE),stahl,[0,0,0]);const w=a==='breit'?.29:a==='degen'?.16:.24;
    if(a==='degen'){const k=dazu(B.MeshBuilder.CreateSphere('korb',{diameter:.13,segments:10,slice:.5,sideOrientation:2},s),gold,[0,-.005,0]);k.rotation.x=Math.PI;}
    if(a==='saebel'){const b=dazu(B.MeshBuilder.CreateTorus('buegel',{diameter:.17,thickness:.016,tessellation:20},s),gold,[.055,-.09,0]);b.rotation.x=Math.PI/2;b.scaling.x=.62;}
    dazu(B.MeshBuilder.CreateBox('parier',{width:w,height:.036,depth:.042},s),gold,[0,0,0]);for(const q of [-w*.52,w*.52])dazu(B.MeshBuilder.CreateSphere('knauf',{diameter:.056,segments:8},s),gold,[q,0,0]);
    dazu(B.MeshBuilder.CreateCylinder('griff',{height:.15,diameter:.036,tessellation:10},s),griff,[0,-.09,0]);dazu(B.MeshBuilder.CreateSphere('knauf',{diameter:.068,segments:10},s),gold,[0,-.18,0]);}};}
// Umhang als Stoffnetz (Verlet)
function umhang(B,s,tag,shadow){const W=8,H=11,m=new B.Mesh(tag+'umhang',s),mat=new B.PBRMaterial(tag+'stoff',s);const bild=new B.DynamicTexture(tag+'stoff',{width:256,height:256},s,true);mat.albedoTexture=bild;mat.metallic=0;mat.roughness=.85;mat.backFaceCulling=false;mat.twoSidedLighting=true;
  const n=(W+1)*(H+1),pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=[],ind=[];for(let y=0;y<=H;y++)for(let x=0;x<=W;x++)uv.push(1-x/W,1-y/H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*(W+1)+x;ind.push(k,k+1,k+W+1,k+1,k+W+2,k+W+1);}
  const vd=new B.VertexData();vd.positions=pos;vd.normals=nor;vd.uvs=uv;vd.indices=ind;vd.applyToMesh(m,true);m.material=mat;m.isPickable=false;m.alwaysSelectAsActiveMesh=true;shadow.addShadowCaster(m);
  let p=null,o=null,alt=null,dy=.094;const anker=(f,x)=>{const T=f.pose.pos,D=f.pose.chestD,u=x/W,q=lerp(T.LeftArm,T.RightArm,.06+u*.88);return add(q,qrot(D,[0,.055+.02*Math.sin(u*Math.PI),-.10-.055*Math.sin(u*Math.PI)]));};
  return {m,mat,look(L){stoffMalen(bild,L);dy=L.umhang==='kurz'?.056:.094;p=null;},reset(){p=null;alt=null;},step(f,dt,t){const back=qrot(f.pose.chestD,[0,0,-1]);
      if(!p){p=[];for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){const a=anker(f,x);p.push(mad([a[0],Math.max(.03,a[1]-y*dy),a[2]],back,.02+y*.02));}o=p.map(q=>q.slice());}
      const mitte=f.pose.pos.Spine;if(alt){const d=mul(sub(mitte,alt),.72);for(let i=W+1;i<p.length;i++){p[i]=add(p[i],d);o[i]=add(o[i],d);}}alt=mitte;
      const T=f.pose.pos,kugeln=[[lerp(T.Hips,T.Spine02,.3),.2],[T.Spine01,.185],[lerp(T.Spine,T.neck,.3),.17],[lerp(T.LeftUpLeg,T.LeftLeg,.4),.115],[lerp(T.RightUpLeg,T.RightLeg,.4),.115],[T.LeftLeg,.085],[T.RightLeg,.085]],n=2,h=Math.min(dt,.034)/n;
      if(h>1e-5)for(let q=0;q<n;q++){
        for(let i=W+1;i<p.length;i++){const a=p[i],v=sub(a,o[i]),w=i/(W+1)|0;o[i]=a;const wind=.8*Math.sin(t*1.7+a[0]*2+w*.4)+.5*Math.sin(t*3.9+i);p[i]=[a[0]+v[0]*.965+(wind*.5+back[0]*2.2)*h*h*1.4,a[1]+v[1]*.982-8.2*h*h,a[2]+v[2]*.965+(wind*.35+back[2]*2.6)*h*h];}
        for(let x=0;x<=W;x++){p[x]=anker(f,x);o[x]=p[x];}
        for(let it=0;it<4;it++){const c=(i,j,l,nur)=>{const d=sub(p[j],p[i]),L=len(d)||1e-6;if(nur&&L>l)return;const r=(L-l)/L,a=i<=W?0:.5,b=j<=W?0:.5,z=a+b||1;p[i]=mad(p[i],d,r*a/z);p[j]=mad(p[j],d,-r*b/z);};
          for(let y=1;y<=H;y++)for(let x=0;x<=W;x++){const k=y*(W+1)+x;c(k-W-1,k,dy);if(x<W)c(k,k+1,(.036+.0042*y));if(x<W-1)c(k,k+2,(.036+.0042*y)*1.55,1);if(y>1)c(k-2*W-2,k,dy*1.75,1);}
          for(let i=W+1;i<p.length;i++){for(const [z,r] of kugeln){const d=sub(p[i],z),L=len(d);if(L<r)p[i]=mad(z,L>1e-4?mul(d,1/L):back,r);}if(p[i][1]<.025)p[i]=[p[i][0]*.5+o[i][0]*.5,.025,p[i][2]*.5+o[i][2]*.5];}}}
      for(let i=0;i<p.length;i++){pos[i*3]=p[i][0];pos[i*3+1]=p[i][1];pos[i*3+2]=p[i][2];}B.VertexData.ComputeNormals(pos,ind,nor);m.updateVerticesData('position',pos);m.updateVerticesData('normal',nor);}};}
export function createFigure(B,stage,box,tag,{plate}){const typ=plate?'ritter':'knecht';
  const inst=box.instantiateModelsToScene(n=>tag+n,true),s=stage.scene,all=inst.rootNodes.flatMap(r=>[r,...r.getDescendants(false)]),by=n=>all.find(x=>x.name===tag+n),mesh=all.find(x=>x.getTotalVertices?.()>1000);
  mesh.alwaysSelectAsActiveMesh=true;mesh.receiveShadows=true;mesh.isPickable=false;stage.shadow.addShadowCaster(mesh,false);const maske=stage.maske(plate?'knight':'man-at-arms'),blood=addBloodPlugin(B,mesh.material,'Blut',maske);
  const bones={},order=[],q0=n=>{const q=n.rotationQuaternion;return q?[q.x,q.y,q.z,q.w]:[0,0,0,1];};
  const go=(node,pn,pq,pp)=>{const name=node.name.slice(tag.length),t=mul([node.position.x,node.position.y,node.position.z],.01),q=qmul(pq,q0(node)),p=add(pp,qrot(pq,t));bones[name]={parent:pn,t,bindQ:q,bindP:p,node};order.push(name);for(const c of node.getChildren())go(c,name,q,p);};
  go(by('Hips'),null,[0,0,0,1],[0,0,0]);
  // Die Hände des Modells sind offen und starr: bis auf die Stulpe einziehen (einmal je Modell), dafür eigene Hände
  if(!box.ohneHand){box.ohneHand=true;const v=new Float32Array(mesh.getVerticesData('position')),mi=mesh.getVerticesData('matricesIndices'),mw=mesh.getVerticesData('matricesWeights'),nam=mesh.skeleton.bones.map(b=>b.name.replace(tag,'')),mx=mw[0]+mw[1]+mw[2]+mw[3];
    for(const S of ['Left','Right']){const k=nam.indexOf(S+'Hand'),H=bones[S+'Hand'].bindP,D=norm(sub(H,bones[S+'ForeArm'].bindP));for(let j=0;j<v.length/3;j++){let w=0;for(let q=0;q<4;q++)if(mi[j*4+q]===k)w+=mw[j*4+q]/mx;if(w<.02)continue;const p=sub([v[j*3],v[j*3+1],v[j*3+2]],H),l=dot(p,D),t=Math.max(0,Math.min(1,(l-.012)/.03)),e=1-.93*Math.min(1,w*1.6)*t*t*(3-2*t);for(let a=0;a<3;a++)v[j*3+a]=H[a]+p[a]*e;}}
    mesh.setVerticesData('position',v);}
  const ur=mesh.getVerticesData('position'),vn=mesh.getVerticesData('normal'),KG=plate?1.24:1.34;let vp=ur,h=1,look={},rig={bones};
  const schwert=schwertBauen(B,s,tag,stage.shadow),sword=schwert.n,sb=schwert.blut,cape=umhang(B,s,tag,stage.shadow),mat=stoffe(B,s,tag);
  const schal=B.MeshBuilder.CreateTorus(tag+'schal',{diameter:.25,thickness:.07,tessellation:26,updatable:true},s),schalP=schal.getVerticesData('position').slice();schal.rotationQuaternion=new B.Quaternion();schal.isPickable=false;stage.shadow.addShadowCaster(schal);
  const knoten=n=>{const k=new B.TransformNode(tag+n,s);k.rotationQuaternion=new B.Quaternion();return k;},kopf=knoten('kopf'),schL=knoten('schulterL'),schR=knoten('schulterR'),haR=knoten('handR'),haL=knoten('handL');for(const [k,q,f] of [[haR,1,true],[haL,-1,false]]){const m=handBauen(B,s,q,f,plate);m.parent=k;stage.shadow.addShadowCaster(m);k.hand=m;}let anbau=[];
  // Maße des Kopfes für Helme und Zier
  const K=(()=>{const c=bones.Head.bindP;let t=0,x=0,z0=9,z1=-9;for(let i=0;i<ur.length;i+=3){const y=ur[i+1]-c[1];if(y>t)t=y;if(y>.05&&y<.15){x=Math.max(x,Math.abs(ur[i]-c[0]));z0=Math.min(z0,ur[i+2]);z1=Math.max(z1,ur[i+2]);}}return {top:t,y0:0,rx:x,rz:(z1-z0)/2,zc:(z1+z0)/2-c[2]};})();
  // Körperbau: Punkte rund um die Knochen verschieben
  const gruppe=(()=>{const mi=mesh.getVerticesData('matricesIndices'),mw=mesh.getVerticesData('matricesWeights'),nam=mesh.skeleton.bones.map(b=>b.name.replace(tag,'')),g=new Float32Array(ur.length),art=nam.map(n=>/Arm/.test(n)?0:/Leg/.test(n)?1:/Hips|Spine/.test(n)?2:-1),su=mw.reduce((a,b)=>a+b,0)/(ur.length/3)||1;for(let i=0;i<mi.length;i++){const a=art[mi[i]];if(a>=0)g[(i>>2)*3+a]+=mw[i]/su;}return g;})();
  const naechster=(x,y,z,ks)=>{let b=null,bd=9;for(const [p,q] of ks){const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],t=Math.max(0,Math.min(1,((x-p[0])*d[0]+(y-p[1])*d[1]+(z-p[2])*d[2])/(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]))),c=[p[0]+d[0]*t,p[1]+d[1]*t,p[2]+d[2]*t],l=(x-c[0])**2+(y-c[1])**2+(z-c[2])**2;if(l<bd){bd=l;b=c;}}return b;};
  const P0=n=>bones[n].bindP,kA=['Left','Right'].map(S=>[[P0(S+'Arm'),P0(S+'ForeArm')],[P0(S+'ForeArm'),P0(S+'Hand')]]),kB=['Left','Right'].map(S=>[[P0(S+'UpLeg'),P0(S+'Leg')],[P0(S+'Leg'),P0(S+'Foot')]]);
  function koerper(L){const f=(v,a)=>1+((v??.5)-.5)*2*a,sa=f(L.arme,.24)-1,sl=f(L.beine,.2)-1,st=f(L.breite,.16)-1,ba=Math.max(0,(L.bauch??.2)-.2)*.2;
    if(!sa&&!sl&&!st&&!ba){if(vp===ur)return;vp=ur;}else {vp=new Float32Array(ur);for(let i=0;i<ur.length;i+=3){const x=ur[i],y=ur[i+1],z=ur[i+2],q=x<0?1:0;let dx=0,dy=0,dz=0;const a=gruppe[i],b=gruppe[i+1],c=gruppe[i+2];
        if(a>.02&&sa){const n=naechster(x,y,z,kA[q]);dx+=(x-n[0])*sa*a;dy+=(y-n[1])*sa*a;dz+=(z-n[2])*sa*a;}if(b>.02&&sl){const n=naechster(x,y,z,kB[q]);dx+=(x-n[0])*sl*b;dy+=(y-n[1])*sl*b;dz+=(z-n[2])*sl*b;}
        if(c>.02){dx+=x*st*c;dz+=z*st*c;if(ba){const g=Math.exp(-(((y-1.13)/.15)**2))*c;dz+=(z>0?1:.15)*ba*g*Math.min(1,Math.abs(z)*9);dx+=x*ba*1.6*g;}}vp[i]+=dx;vp[i+1]+=dy;vp[i+2]+=dz;}}
    if(!mesh.eigen){mesh.makeGeometryUnique();mesh.eigen=true;}mesh.setVerticesData('position',vp,true);}
  function anziehen(L){look=L;h=.94+.12*(L.hoehe??.5);bones.Hips.node.scaling.setAll(h);const kg=KG*(.88+.24*(L.kopf??.5));bones.Head.node.scaling.setAll(kg);for(const q of ['LeftFoot','RightFoot'])bones[q].node.scaling.setAll(1.18);
    const rb={};for(const n in bones){const b=bones[n];rb[n]={...b,t:mul(b.t,h),bindP:mul(b.bindP,h)};}rig={bones:rb};kopf.scaling.setAll(kg*h);schL.scaling.setAll(h*(1+((L.arme??.5)-.5)*.3));schR.scaling.copyFrom(schL.scaling);koerper(L);
    NAMEN[typ].forEach((n,k)=>{const c=L.farben?.[n],b=TEILE[typ][k];if(n==='haut'){const g=c?lin(c).map((v,i)=>v*.62/b[1+i]):null;blood.farbe(k,g,-1);}else if(n==='bart'&&L.bart==='ohne'){blood.farbe(k,lin(L.farben?.haut??'#e8a277').map(v=>v*.56),b[0]*1.25);}else if(n==='bart'&&L.bart==='stoppel'){const u=lin(L.farben?.haut??'#e8a277'),v=lin(c??'#7b4522');blood.farbe(k,u.map((x,i)=>x*.36+v[i]*.3),b[0]);}else blood.farbe(k,c?lin(c):null,b[0]);});
    for(const a of anbau){stage.shadow.removeShadowCaster(a);a.dispose();}anbau=[];const an=(o,k)=>{for(const m of o){m.parent=k;m.isPickable=false;stage.shadow.addShadowCaster(m);anbau.push(m);}};
    const he=helmBauen(B,s,plate?'ohne':L.helm??'ohne',K,mat,L);an(he.o,kopf);an(zierBauen(B,s,L.zierde??'ohne',K,he.h,mat,L),kopf);an(schulterBauen(B,s,L.schulter??'ohne',1,mat,L),schL);an(schulterBauen(B,s,L.schulter??'ohne',-1,mat,L),schR);
    const kr=L.kragen??'schal',pz=kr==='pelz';if(kr!=='ohne'){const q=schalP.slice();let sd=7;const rn=()=>(sd=sd*16807%2147483647)/2147483647;if(pz)for(let i=0;i<q.length;i+=3){const g=.55+rn()*.75,l=Math.hypot(q[i],q[i+2])||1;q[i]*=1.2+.24*g*(l>.12?1:0);q[i+2]*=1.2+.24*g*(l>.12?1:0);q[i+1]=q[i+1]*(1.1+g*.5)-.02;}schal.updateVerticesData('position',q);const nn=[];B.VertexData.ComputeNormals(q,schal.getIndices(),nn);schal.updateVerticesData('normal',nn);schal.material=mat('kragen',L.kragenf??L.uf??'#a51f22',0,.9);}
    {const hm=plate?mat('hand',L.farben?.ruest??'#8fa3bd',.72,.36):mat('hand',L.farben?.leder??'#7d4526',0,.76);haR.hand.material=haL.hand.material=hm;haR.scaling.setAll(1.06);haL.scaling.setAll(1.06*h);}
    schal.scaling.set(1.12*h,1.15*h,h);if(L.umhang!=='ohne')cape.look(L);schwert.bau(L);sicht();}
  let an=true;const sicht=()=>{mesh.setEnabled(an);sword.setEnabled(an);cape.m.setEnabled(an&&look.umhang!=='ohne');schal.setEnabled(an&&look.kragen!=='ohne');for(const k of [kopf,schL,schR,haR,haL])k.setEnabled(an);tr.setEnabled(an);};
  // Lichtspur der Klinge
  const TN=14,tr=new B.Mesh(tag+'spur',s),tp=new Float32Array(TN*6),tc=new Float32Array(TN*8),ti=[];for(let i=0;i<TN-1;i++){const k=i*2;ti.push(k,k+1,k+2,k+1,k+3,k+2);}{const vd=new B.VertexData();vd.positions=tp;vd.colors=tc;vd.indices=ti;vd.normals=new Float32Array(TN*6).fill(0).map((_,i)=>i%3===1?1:0);vd.applyToMesh(tr,true);}
  const tm=new B.StandardMaterial(tag+'spur',s);tm.emissiveColor=B.Color3.White();tm.disableLighting=true;tm.backFaceCulling=false;tr.material=tm;tr.hasVertexAlpha=true;tr.alwaysSelectAsActiveMesh=true;tr.isPickable=false;tr.applyFog=false;let spur=[];
  let wounds=[],loose=null,zeit=0;
  const pose=(p,dir,x)=>{sword.position.set(...p);sword.rotationQuaternion.set(...qbasis(x,dir,cross(x,dir)));};
  return {get rig(){return rig;},get look(){return look;},mesh,blood,plate,typ,anziehen,zeigen(v){an=v;sicht();},get an(){return an;},
    // Eintrittspunkt auf der Oberfläche suchen
    surface(p0,d){const p=mul(p0,1/h);let best=1e9,bi=-1;for(let i=0;i<vp.length;i+=3){const a=vp[i]-p[0],b=vp[i+1]-p[1],c=vp[i+2]-p[2],l2=a*a+b*b+c*c;if(l2>.07)continue;const al=a*d[0]+b*d[1]+c*d[2],fn=vn[i]*d[0]+vn[i+1]*d[1]+vn[i+2]*d[2],w=(l2-al*al)*3+(al+.05)*(al+.05)*.25+(fn>-.15?.06:0);if(w<best){best=w;bi=i;}}return bi<0?{p:p0,n:mul(d,-1)}:{p:[vp[bi]*h,vp[bi+1]*h,vp[bi+2]*h],n:norm([vn[bi],vn[bi+1],vn[bi+2]])};},
    wound(w){const q=this.surface(w.bind,w.bindDir),o={...w,pos:q.p,n:q.n,age:0,i:wounds.length%blood.MAX};if(w.kind!=='stich'){const t=orth(w.bindSwing,q.n),h=(HALB[w.part]??.06)*(.7+.5*w.depth);o.line=len(t)>.05?mul(norm(t),h):[h,0,0];}wounds.push(o);return o;},
    get wounds(){return wounds;},
    bloodSword(d){sb.set(0,{pos:[0,.78,0],soak:.06+.05*d,drip:.3,width:.012});},
    reset(){wounds=[];loose=null;spur=[];blood.clear();sb.clear();cape.reset();},
    sync(f,dt,mitBlut=true){if(!an)return;zeit+=dt;const W=f.pose.W,H=bones.Hips.node;H.position.set(f.pose.hp[0]*100,f.pose.hp[1]*100,f.pose.hp[2]*100);
      for(const n of order){const b=bones[n],q=W[n];if(q)b.node.rotationQuaternion.set(...(b.parent?qmul(qinv(W[b.parent]),q):q));}
      for(const o of wounds){o.age+=dt;if(!mitBlut)continue;if(o.kind==='platte'){if(!o.set){o.set=1;blood.set(o.i,{pos:mul(o.pos,1/h),line:o.line??[.03,0,0],n:o.n,art:2});}continue;}
        const k=1-Math.exp(-o.age/4.5*(f.dead?.35:1)),g=o.part==='hals'?1.35:1,cut=o.kind==='schnitt',auf=Math.min(1,o.age*14);
        blood.set(o.i,{pos:mul(o.pos,1/h),n:o.n,line:cut?mul(o.line,.35+.65*auf):[0,0,0],art:cut?1:0,soak:((cut?.018:.022)+.012*o.depth+(cut?.032:.045)*(.6+o.depth)*g*k)*(plate?.7:1),drip:(.05+.42*k)*(.55+o.depth*.65)*g,width:.012+.011*o.depth,hole:cut?.010+.011*o.depth:.014+.007*o.depth});}
      const nk=f.pose.pos.neck;schal.position.set(nk[0],nk[1]+.035,nk[2]);schal.rotationQuaternion.set(...f.pose.chestD);if(look.umhang!=='ohne')cape.step(f,dt,zeit);const ha=(k,n)=>{const q=f.pose.pos[n];k.position.set(...q);k.rotationQuaternion.set(...qmul(W[n],qinv(bones[n].bindQ)));};ha(kopf,'Head');for(const [k,S,n] of [[haR,'R','RightHand'],[haL,'L','LeftHand']]){const a=f.pose['arm'+S],F=norm(a.F),T=norm(orth(a.T,F));k.position.set(...f.pose.pos[n]);k.rotationQuaternion.set(...qbasis(cross(T,F),T,F));}if(anbau.length){ha(schL,'LeftArm');ha(schR,'RightArm');}
      // Klingenspur nur bei schnellen Bewegungen
      if(f.sword){const tip=mad(f.sword.p,f.sword.dir,BLADE),l=spur[0],v=l&&dt>0?len(sub(tip,l.a))/dt:0;spur.unshift({a:tip,b:mad(f.sword.p,f.sword.dir,BLADE*.35),g:Math.min(1,Math.max(0,(v-9)/22))});if(spur.length>TN)spur.pop();}else spur=[];
      for(let i=0;i<TN;i++){const q=spur[Math.min(i,spur.length-1)],a=q??{a:[0,-5,0],b:[0,-5,0],g:0};tp.set(a.a,i*6);tp.set(a.b,i*6+3);const al=(q?a.g:0)*(1-i/(TN-1))**1.5*.6;tc.set([1,.98,.9,al,1,.98,.9,al*.1],i*8);}tr.updateVerticesData('position',tp);tr.updateVerticesData('color',tc);
      if(f.sword){pose(f.sword.p,f.sword.dir,f.sword.x);loose=null;}
      else if(f.drop){const d=f.drop,L=BLADE+.18;if(!loose)loose={a:mad(d.p,d.dir,-.18),b:mad(d.p,d.dir,BLADE),x:d.x,va:add(d.v,[0,.2,0]),vb:add(d.v,[d.w,-.3,d.w*.6]),rest:false};
        if(!loose.rest){for(const [k,v] of [['a','va'],['b','vb']]){loose[v][1]-=9.81*dt;loose[k]=mad(loose[k],loose[v],dt);if(loose[k][1]<.03){if(loose[v][1]<-1.2&&!loose.rang){loose.rang=true;f.klang=true;}loose[k][1]=.03;loose[v]=[loose[v][0]*.75,-loose[v][1]*.22,loose[v][2]*.75];}}
          const m=mul(add(loose.a,loose.b),.5),dd=norm(sub(loose.b,loose.a));loose.a=mad(m,dd,-L/2);loose.b=mad(m,dd,L/2);loose.x=norm(orth(add(loose.x,mul(norm(cross(dd,[0,1,0])),loose.a[1]<.1?.25:.02)),dd));
          if(loose.a[1]<.05&&loose.b[1]<.05&&len(loose.va)<.15&&len(loose.vb)<.15)loose.rest=true;pose(mad(loose.a,dd,.18),dd,loose.x);}}}};
}
