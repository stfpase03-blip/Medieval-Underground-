// Verbindet das geladene Modell mit der berechneten Haltung.
import {add,sub,mul,mad,dot,len,qmul,qinv,qrot,qbasis,cross,norm} from '../duel/math.mjs';
import {addBloodPlugin} from './blood.mjs';
export async function loadModel(B,scene,file,base='./assets/models/',progress){return B.SceneLoader.LoadAssetContainerAsync(base,file,scene,progress);}
export function createFigure(B,stage,box,swordBox,tag,tint){
  const inst=box.instantiateModelsToScene(n=>tag+n,true),scene=stage.scene,all=inst.rootNodes.flatMap(r=>[r,...r.getDescendants(false)]);
  const by=n=>all.find(x=>x.name===tag+n),mesh=all.find(x=>x.getTotalVertices?.()>1000);
  mesh.alwaysSelectAsActiveMesh=true;mesh.receiveShadows=true;stage.shadow.addShadowCaster(mesh,false);
  const mat=mesh.material;mat.backFaceCulling=true;if(tint)mat.albedoColor=new B.Color3(...tint);mat.environmentIntensity=1;
  const blood=addBloodPlugin(B,mat,'Blut');
  const bones={},order=[];const q0=n=>{const q=n.rotationQuaternion;return q?[q.x,q.y,q.z,q.w]:[0,0,0,1];};
  const go=(node,pn,pq,pp)=>{const name=node.name.slice(tag.length),t=mul([node.position.x,node.position.y,node.position.z],.01),l=q0(node),q=qmul(pq,l),p=add(pp,qrot(pq,t));bones[name]={parent:pn,t,bindQ:q,bindP:p,node,rest:l};order.push(name);for(const c of node.getChildren())go(c,name,q,p);};
  go(by('Hips'),null,[0,0,0,1],[0,0,0]);
  const vp=mesh.getVerticesData('position'),vn=mesh.getVerticesData('normal');
  // Schwert
  const si=swordBox.instantiateModelsToScene(n=>tag+'schwert'+n,true),sword=new B.TransformNode(tag+'schwert',scene);sword.rotationQuaternion=new B.Quaternion();si.rootNodes[0].parent=sword;
  const sm=sword.getChildMeshes().find(x=>x.getTotalVertices()>0);sm.alwaysSelectAsActiveMesh=true;stage.shadow.addShadowCaster(sm,false);const sb=addBloodPlugin(B,sm.material,'Blut');sm.material.roughness=.62;
  let wounds=[],loose=null;
  const pose=(p,dir,x)=>{const z=cross(x,dir),q=qbasis(x,dir,z);sword.position.set(...p);sword.rotationQuaternion.set(...q);};
  return {rig:{bones},mesh,blood,
    // Eintrittspunkt auf der Oberfläche suchen
    surface(p,d){let best=1e9,bi=-1;for(let i=0;i<vp.length;i+=3){const a=vp[i]-p[0],b=vp[i+1]-p[1],c=vp[i+2]-p[2],al=a*d[0]+b*d[1]+c*d[2];const l2=a*a+b*b+c*c;if(l2>.07)continue;const off=l2-al*al,fn=vn[i]*d[0]+vn[i+1]*d[1]+vn[i+2]*d[2];const s=off*3+al*al*.25+(fn>-.15?.05:0);if(s<best){best=s;bi=i;}}return bi<0?{p,n:mul(d,-1)}:{p:[vp[bi],vp[bi+1],vp[bi+2]],n:norm([vn[bi],vn[bi+1],vn[bi+2]])};},
    wound(w,plate){const s=this.surface(w.bind,w.bindDir);const o={...w,pos:s.p,n:s.n,age:0,plate,i:wounds.length%blood.MAX};wounds.push(o);return o;},
    get wounds(){return wounds;},
    bloodSword(depth){sb.set(0,{pos:[0,1.0,0],soak:.12+.16*depth,drip:.5,width:.02,hole:0});},
    sync(f,dt){const W=f.pose.W,H=bones.Hips.node;H.position.set(f.pose.hp[0]*100,f.pose.hp[1]*100,f.pose.hp[2]*100);
      for(const n of order){const b=bones[n],q=W[n];if(!q)continue;const l=b.parent?qmul(qinv(W[b.parent]),q):q;b.node.rotationQuaternion.set(...l);}
      for(const o of wounds){o.age+=dt;const flow=f.dead?.35:1,k=1-Math.exp(-o.age/4.5*flow),big=o.zone==='hals'?1.3:1;blood.set(o.i,{pos:o.pos,soak:(plateR(o)+(.045+.055*o.depth)*big*k)*(o.plate?.62:1),drip:(.05+.42*k)*(.6+o.depth*.6)*big,width:.013+.012*o.depth,hole:.012+.006*o.depth});}
      if(f.sword){sword.setEnabled(true);pose(f.sword.p,f.sword.dir,f.sword.x);loose=null;}
      else if(f.drop){const d=f.drop;if(!loose)loose={a:mad(d.p,d.dir,-.15),b:mad(d.p,d.dir,1),x:d.x,va:add(d.v,[0,.2,0]),vb:add(d.v,[d.w,-.3,d.w*.6]),L:1.15,rest:false};
        if(!loose.rest){for(const [k,v] of [['a','va'],['b','vb']]){loose[v][1]-=9.81*dt;loose[k]=mad(loose[k],loose[v],dt);if(loose[k][1]<.03){if(loose[v][1]<-1.2&&!loose.rang){loose.rang=true;f.klang=true;}loose[k][1]=.03;loose[v]=[loose[v][0]*.75,-loose[v][1]*.22,loose[v][2]*.75];}}
          const m=mul(add(loose.a,loose.b),.5),dd=norm(sub(loose.b,loose.a));loose.a=mad(m,dd,-.575);loose.b=mad(m,dd,.575);const fl=norm(cross(dd,[0,1,0]));loose.x=norm(add(loose.x,mul(fl,loose.a[1]<.1?.25:.02)));loose.x=norm(sub(loose.x,mul(dd,dot(loose.x,dd))));
          if(loose.a[1]<.05&&loose.b[1]<.05&&len(loose.va)<.15&&len(loose.vb)<.15)loose.rest=true;
          pose(mad(loose.a,dd,.15),dd,loose.x);}}},
    reset(){wounds=[];loose=null;blood.clear();sb.clear();},
    dispose(){inst.dispose();si.dispose();sword.dispose();}};
}
const plateR=o=>.022+.014*o.depth;
