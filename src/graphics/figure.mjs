// Verbindet Modell, Schwert, Umhang und Wunden mit der berechneten Haltung.
import {add,sub,mul,mad,dot,len,qmul,qinv,qrot,qbasis,cross,norm,orth,lerp} from '../duel/math.mjs';
import {addBloodPlugin} from './blood.mjs';
import {BLADE} from '../duel/fighter.mjs';
export const loadModel=(B,scene,file,progress,base='./assets/models/')=>B.SceneLoader.LoadAssetContainerAsync(base,file,scene,progress);
const HALB={kopf:.05,hals:.045,brust:.115,bauch:.12,schulter:.065,oberarm:.055,unterarm:.05,schenkel:.085,wade:.065};
function schwertBauen(B,s,tag,shadow){const n=new B.TransformNode(tag+'schwert',s),pb=(k,c,me,ro)=>{const x=new B.PBRMaterial(tag+k,s);x.albedoColor=new B.Color3(...c);x.metallic=me;x.roughness=ro;x.backFaceCulling=false;return x;};
  const stahl=pb('stahl',[.62,.72,.85],.7,.28),gold=pb('gold',[.78,.42,.08],.75,.32),griff=pb('griff',[.28,.08,.05],0,.7),dazu=(x,m,p)=>{x.material=m;x.parent=n;x.position.set(...p);x.isPickable=false;shadow.addShadowCaster(x);return x;};
  const sh=[[.052,.02],[.047,.45],[.04,.74],[0,BLADE]],P=[],I=[],N=[];for(const [w,y] of sh)P.push(-w,y,0,0,y,w?.012:0,w,y,0,0,y,w?-.012:0);for(let i=0;i<3;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;I.push(a,b,a+4,b,b+4,a+4);}
  const kl=new B.Mesh('klinge',s),vd=new B.VertexData();vd.positions=P;vd.indices=I;B.VertexData.ComputeNormals(P,I,N);vd.normals=N;vd.applyToMesh(kl);kl.convertToFlatShadedMesh();dazu(kl,stahl,[0,0,0]);
  dazu(B.MeshBuilder.CreateBox('parier',{width:.24,height:.036,depth:.042},s),gold,[0,0,0]);for(const q of [-.125,.125])dazu(B.MeshBuilder.CreateSphere('knauf',{diameter:.056,segments:8},s),gold,[q,0,0]);
  dazu(B.MeshBuilder.CreateCylinder('griff',{height:.15,diameter:.036,tessellation:10},s),griff,[0,-.09,0]);dazu(B.MeshBuilder.CreateSphere('knauf',{diameter:.068,segments:10},s),gold,[0,-.18,0]);
  n.rotationQuaternion=new B.Quaternion();return {n,blut:addBloodPlugin(B,stahl,'Blut')};}
// Umhang als Stoffnetz (Verlet)
function umhang(B,s,tag,farbe,shadow){const W=8,H=11,m=new B.Mesh(tag+'umhang',s),mat=new B.PBRMaterial(tag+'stoff',s);mat.albedoColor=new B.Color3(...farbe);mat.metallic=0;mat.roughness=.85;mat.backFaceCulling=false;mat.twoSidedLighting=true;
  const n=(W+1)*(H+1),pos=new Float32Array(n*3),nor=new Float32Array(n*3),ind=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*(W+1)+x;ind.push(k,k+1,k+W+1,k+1,k+W+2,k+W+1);}
  const vd=new B.VertexData();vd.positions=pos;vd.normals=nor;vd.indices=ind;vd.applyToMesh(m,true);m.material=mat;m.isPickable=false;m.alwaysSelectAsActiveMesh=true;shadow.addShadowCaster(m);
  let p=null,o=null,alt=null;const dy=.094,anker=(f,x)=>{const T=f.pose.pos,D=f.pose.chestD,u=x/W,q=lerp(T.LeftArm,T.RightArm,.06+u*.88);return add(q,qrot(D,[0,.055+.02*Math.sin(u*Math.PI),-.10-.055*Math.sin(u*Math.PI)]));};
  return {m,mat,reset(){p=null;alt=null;},step(f,dt,t){const back=qrot(f.pose.chestD,[0,0,-1]);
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
export function createFigure(B,stage,box,tag,{plate,farbe}){
  const inst=box.instantiateModelsToScene(n=>tag+n,true),s=stage.scene,all=inst.rootNodes.flatMap(r=>[r,...r.getDescendants(false)]),by=n=>all.find(x=>x.name===tag+n),mesh=all.find(x=>x.getTotalVertices?.()>1000);
  mesh.alwaysSelectAsActiveMesh=true;mesh.receiveShadows=true;mesh.isPickable=false;stage.shadow.addShadowCaster(mesh,false);const blood=addBloodPlugin(B,mesh.material,'Blut');
  const bones={},order=[],q0=n=>{const q=n.rotationQuaternion;return q?[q.x,q.y,q.z,q.w]:[0,0,0,1];};
  const go=(node,pn,pq,pp)=>{const name=node.name.slice(tag.length),t=mul([node.position.x,node.position.y,node.position.z],.01),q=qmul(pq,q0(node)),p=add(pp,qrot(pq,t));bones[name]={parent:pn,t,bindQ:q,bindP:p,node};order.push(name);for(const c of node.getChildren())go(c,name,q,p);};
  go(by('Hips'),null,[0,0,0,1],[0,0,0]);
  bones.Head.node.scaling.setAll(plate?1.24:1.34);for(const h of ['LeftHand','RightHand'])bones[h].node.scaling.setAll(1.32);for(const h of ['LeftFoot','RightFoot'])bones[h].node.scaling.setAll(1.18);
  const vp=mesh.getVerticesData('position'),vn=mesh.getVerticesData('normal'),{n:sword,blut:sb}=schwertBauen(B,s,tag,stage.shadow),cape=umhang(B,s,tag,farbe,stage.shadow);
  const schal=B.MeshBuilder.CreateTorus(tag+'schal',{diameter:.25,thickness:.07,tessellation:22},s);schal.material=cape.mat;schal.scaling.set(1.12,1.15,1);schal.rotationQuaternion=new B.Quaternion();schal.isPickable=false;stage.shadow.addShadowCaster(schal);
  // Lichtspur der Klinge
  const TN=14,tr=new B.Mesh(tag+'spur',s),tp=new Float32Array(TN*6),tc=new Float32Array(TN*8),ti=[];for(let i=0;i<TN-1;i++){const k=i*2;ti.push(k,k+1,k+2,k+1,k+3,k+2);}{const vd=new B.VertexData();vd.positions=tp;vd.colors=tc;vd.indices=ti;vd.normals=new Float32Array(TN*6).fill(0).map((_,i)=>i%3===1?1:0);vd.applyToMesh(tr,true);}
  const tm=new B.StandardMaterial(tag+'spur',s);tm.emissiveColor=B.Color3.White();tm.disableLighting=true;tm.backFaceCulling=false;tr.material=tm;tr.hasVertexAlpha=true;tr.alwaysSelectAsActiveMesh=true;tr.isPickable=false;tr.applyFog=false;let spur=[];
  let wounds=[],loose=null,zeit=0;
  const pose=(p,dir,x)=>{sword.position.set(...p);sword.rotationQuaternion.set(...qbasis(x,dir,cross(x,dir)));};
  return {rig:{bones},mesh,blood,plate,
    // Eintrittspunkt auf der Oberfläche suchen
    surface(p,d){let best=1e9,bi=-1;for(let i=0;i<vp.length;i+=3){const a=vp[i]-p[0],b=vp[i+1]-p[1],c=vp[i+2]-p[2],l2=a*a+b*b+c*c;if(l2>.07)continue;const al=a*d[0]+b*d[1]+c*d[2],fn=vn[i]*d[0]+vn[i+1]*d[1]+vn[i+2]*d[2],w=(l2-al*al)*3+(al+.05)*(al+.05)*.25+(fn>-.15?.06:0);if(w<best){best=w;bi=i;}}return bi<0?{p,n:mul(d,-1)}:{p:[vp[bi],vp[bi+1],vp[bi+2]],n:norm([vn[bi],vn[bi+1],vn[bi+2]])};},
    wound(w){const q=this.surface(w.bind,w.bindDir),o={...w,pos:q.p,n:q.n,age:0,i:wounds.length%blood.MAX};if(w.kind!=='stich'){const t=orth(w.bindSwing,q.n),h=(HALB[w.part]??.06)*(.7+.5*w.depth);o.line=len(t)>.05?mul(norm(t),h):[h,0,0];}wounds.push(o);return o;},
    get wounds(){return wounds;},
    bloodSword(d){sb.set(0,{pos:[0,.78,0],soak:.06+.05*d,drip:.3,width:.012});},
    reset(){wounds=[];loose=null;spur=[];blood.clear();sb.clear();cape.reset();},
    sync(f,dt){zeit+=dt;const W=f.pose.W,H=bones.Hips.node;H.position.set(f.pose.hp[0]*100,f.pose.hp[1]*100,f.pose.hp[2]*100);
      for(const n of order){const b=bones[n],q=W[n];if(q)b.node.rotationQuaternion.set(...(b.parent?qmul(qinv(W[b.parent]),q):q));}
      for(const o of wounds){o.age+=dt;if(o.kind==='platte'){if(!o.set){o.set=1;blood.set(o.i,{pos:o.pos,line:o.line??[.03,0,0],n:o.n,art:2});}continue;}
        const k=1-Math.exp(-o.age/4.5*(f.dead?.35:1)),g=o.part==='hals'?1.35:1,cut=o.kind==='schnitt',auf=Math.min(1,o.age*14);
        blood.set(o.i,{pos:o.pos,n:o.n,line:cut?mul(o.line,.35+.65*auf):[0,0,0],art:cut?1:0,soak:((cut?.018:.022)+.012*o.depth+(cut?.032:.045)*(.6+o.depth)*g*k)*(plate?.7:1),drip:(.05+.42*k)*(.55+o.depth*.65)*g,width:.012+.011*o.depth,hole:cut?.010+.011*o.depth:.014+.007*o.depth});}
      const nk=f.pose.pos.neck;schal.position.set(nk[0],nk[1]+.035,nk[2]);schal.rotationQuaternion.set(...f.pose.chestD);cape.step(f,dt,zeit);
      // Klingenspur nur bei schnellen Bewegungen
      if(f.sword){const tip=mad(f.sword.p,f.sword.dir,BLADE),l=spur[0],v=l&&dt>0?len(sub(tip,l.a))/dt:0;spur.unshift({a:tip,b:mad(f.sword.p,f.sword.dir,BLADE*.35),g:Math.min(1,Math.max(0,(v-9)/22))});if(spur.length>TN)spur.pop();}else spur=[];
      for(let i=0;i<TN;i++){const q=spur[Math.min(i,spur.length-1)],a=q??{a:[0,-5,0],b:[0,-5,0],g:0};tp.set(a.a,i*6);tp.set(a.b,i*6+3);const al=(q?a.g:0)*(1-i/(TN-1))**1.5*.6;tc.set([1,.98,.9,al,1,.98,.9,al*.1],i*8);}tr.updateVerticesData('position',tp);tr.updateVerticesData('color',tc);
      if(f.sword){pose(f.sword.p,f.sword.dir,f.sword.x);loose=null;}
      else if(f.drop){const d=f.drop,L=BLADE+.18;if(!loose)loose={a:mad(d.p,d.dir,-.18),b:mad(d.p,d.dir,BLADE),x:d.x,va:add(d.v,[0,.2,0]),vb:add(d.v,[d.w,-.3,d.w*.6]),rest:false};
        if(!loose.rest){for(const [k,v] of [['a','va'],['b','vb']]){loose[v][1]-=9.81*dt;loose[k]=mad(loose[k],loose[v],dt);if(loose[k][1]<.03){if(loose[v][1]<-1.2&&!loose.rang){loose.rang=true;f.klang=true;}loose[k][1]=.03;loose[v]=[loose[v][0]*.75,-loose[v][1]*.22,loose[v][2]*.75];}}
          const m=mul(add(loose.a,loose.b),.5),dd=norm(sub(loose.b,loose.a));loose.a=mad(m,dd,-L/2);loose.b=mad(m,dd,L/2);loose.x=norm(orth(add(loose.x,mul(norm(cross(dd,[0,1,0])),loose.a[1]<.1?.25:.02)),dd));
          if(loose.a[1]<.05&&loose.b[1]<.05&&len(loose.va)<.15&&len(loose.vb)<.15)loose.rest=true;pose(mad(loose.a,dd,.18),dd,loose.x);}}}};
}
