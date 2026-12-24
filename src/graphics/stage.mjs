// Arena: bunter Dorfplatz. Häuser aus village.glb, Gras, Bäume, Wimpel und Himmel entstehen hier.
export function createStage(B,canvas,base='./assets/'){
  const engine=new B.Engine(canvas,true,{stencil:false,powerPreference:'high-performance',audioEngine:false},false);
  engine.setHardwareScalingLevel(1/Math.min(globalThis.devicePixelRatio||1,3));
  const s=new B.Scene(engine),v3=a=>new B.Vector3(...a);s.useRightHandedSystem=true;s.skipPointerMovePicking=true;s.clearColor=new B.Color4(.55,.76,.9,1);
  const camera=new B.FreeCamera('kamera',new B.Vector3(0,1.2,5),s);camera.minZ=.15;camera.maxZ=160;camera.fov=.7;
  s.environmentTexture=new B.HDRCubeTexture(base+'arena/light.hdr',s,128,false,true,false,true);s.environmentIntensity=.62;
  const ip=s.imageProcessingConfiguration;ip.toneMappingEnabled=true;ip.toneMappingType=1;ip.exposure=1.1;ip.contrast=1.22;ip.colorCurvesEnabled=true;const cc=new B.ColorCurves();cc.globalSaturation=32;ip.colorCurves=cc;
  const sun=new B.DirectionalLight('sonne',v3([.45,-.68,-.55]).normalize(),s);sun.diffuse=new B.Color3(1,.9,.7);sun.intensity=5.2;sun.autoUpdateExtends=false;sun.autoCalcShadowZBounds=false;sun.orthoLeft=-3.6;sun.orthoRight=3.6;sun.orthoBottom=-3.6;sun.orthoTop=3.6;sun.shadowMinZ=1;sun.shadowMaxZ=26;
  const hl=new B.HemisphericLight('himmelslicht',B.Axis.Y,s);hl.diffuse=new B.Color3(.62,.76,1);hl.groundColor=new B.Color3(.42,.34,.26);hl.intensity=.85;
  const kante=new B.DirectionalLight('kante',v3([-.35,-.35,.8]).normalize(),s);kante.diffuse=new B.Color3(.75,.88,1);kante.intensity=1.2;
  const shadow=new B.ShadowGenerator(1536,sun);shadow.usePercentageCloserFiltering=true;shadow.filteringQuality=B.ShadowGenerator.QUALITY_MEDIUM;shadow.bias=.004;shadow.normalBias=0;shadow.darkness=.12;
  s.fogMode=B.Scene.FOGMODE_LINEAR;s.fogColor=new B.Color3(.62,.8,.9);s.fogStart=13;s.fogEnd=105;
  const mat=(n,c,ro=.95)=>{const x=new B.PBRMaterial(n,s);x.albedoColor=new B.Color3(...c);x.metallic=0;x.roughness=ro;x.backFaceCulling=false;return x;};
  // Alles, was steht, bekommt sein Licht einmal fest in die Punkte gerechnet. Danach kostet es beim Zeichnen fast nichts.
  const flach=(n,c=[1,1,1])=>{const x=mat(n,c);x.unlit=true;return x;},SD=sun.direction,KD=kante.direction;
  const licht=(x,y,z)=>{const h=y*.5+.5,a=Math.max(0,-(x*SD.x+y*SD.y+z*SD.z)),k=Math.max(0,-(x*KD.x+y*KD.y+z*KD.z));return [.26+.24*h+1.12*a+.10*k,.24+.32*h+1.0*a+.12*k,.22+.46*h+.78*a+.16*k];};
  const backen=(m,c=[1,1,1])=>{const P=m.getVerticesData('position'),N=m.getVerticesData('normal'),C0=m.getVerticesData('color'),W=m.computeWorldMatrix(true),C=new Float32Array(P.length/3*4),v=new B.Vector3(),o=new B.Vector3();for(let i=0,k=0;i<P.length;i+=3,k+=4){B.Vector3.TransformNormalFromFloatsToRef(N[i],N[i+1],N[i+2],W,v);v.normalize();B.Vector3.TransformCoordinatesFromFloatsToRef(P[i],P[i+1],P[i+2],W,o);const l=licht(v.x,v.y,v.z),b=.74+.26*Math.min(1,Math.max(0,o.y/.7));C[k]=l[0]*b*c[0]*(C0?C0[k]:1);C[k+1]=l[1]*b*c[1]*(C0?C0[k+1]:1);C[k+2]=l[2]*b*c[2]*(C0?C0[k+2]:1);C[k+3]=1;}m.setVerticesData('color',C);m.useVertexColors=true;m.receiveShadows=false;return m;};
  let sd=5;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
  const mesh=(n,o,m,recv=true)=>{const x=new B.Mesh(n,s),vd=new B.VertexData();Object.assign(vd,o);vd.applyToMesh(x);x.material=m;x.receiveShadows=recv;x.isPickable=false;x.freezeWorldMatrix();if(m.unlit)backen(x);return x;};
  // Himmel mit gemalten Wolken
  B.Effect.ShadersStore.himmelVertexShader='precision highp float;attribute vec3 position;uniform mat4 world,viewProjection;varying vec3 vP;void main(){vP=position;gl_Position=viewProjection*(world*vec4(position,1.));}';
  B.Effect.ShadersStore.himmelFragmentShader=`precision highp float;varying vec3 vP;uniform float zeit;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){a+=w*n(p);p*=2.15;w*=.5;}return a;}
   void main(){vec3 d=normalize(vP);float y=d.y;vec3 k=mix(vec3(.66,.88,.95),vec3(.16,.44,.80),smoothstep(.0,.55,y));vec2 q=vec2(d.x*2.6+d.z*1.3+3.+zeit*.004,y*5.5+d.z*.8);float c=fb(q),c2=fb(q+vec2(.09,.16));k=mix(k,mix(vec3(.80,.86,.95),vec3(1.,.985,.94),smoothstep(-.02,.09,c-c2+.03)),smoothstep(.50,.60,c)*smoothstep(-.02,.06,y));gl_FragColor=vec4(k,1.);}`;
  const dome=B.MeshBuilder.CreateSphere('himmel',{diameter:150,segments:12,sideOrientation:2},s),dm=new B.ShaderMaterial('himmel',s,'himmel',{attributes:['position'],uniforms:['world','viewProjection','zeit']});dm.backFaceCulling=false;dome.material=dm;dome.isPickable=false;dome.applyFog=false;
  // Pflaster
  const gm=mat('pflaster',[.86,.84,.96],.9);const tex=n=>{const t=new B.Texture(base+'arena/'+n,s);t.uScale=t.vScale=75;t.anisotropicFilteringLevel=16;return t;};gm.albedoTexture=tex('cobble.jpg');gm.environmentIntensity=.9;gm.specularIntensity=.15;const ground=B.MeshBuilder.CreateGround('boden',{width:200,height:200},s);ground.material=gm;ground.receiveShadows=true;ground.isPickable=false;
  // Hügel
  const hg=flach('huegel');for(const [x,z,w,h] of [[-34,-46,30,9],[4,-60,40,11],[38,-46,30,10],[-46,-8,22,7],[46,-6,22,7],[-30,42,30,9],[30,44,30,9]]){const q=B.MeshBuilder.CreateSphere('hg',{diameter:2,segments:18},s);q.scaling.set(w,h,w*.6);q.position.set(x,-1.5,z);q.material=hg;q.isPickable=false;backen(q,[.15,.34,.07]);q.freezeWorldMatrix();}
  // Wiesen und Gras
  const wiese=[[-13,-4.6,7,2.4],[13,-4.8,7,2.4],[-7.5,-5.4,3,1.3],[7.4,-6.2,4,1.4],[0,-7.4,5,1.1],[-10,8.3,6,2.2],[10,8.5,6,2.2],[0,8.6,6,1.6],[-23,-4.4,6,1.8],[23,-4.6,6,1.8],[-21,8.6,6,2.2],[21,8.8,6,2.2]],gr=mat('gras',[.17,.34,.05],1);
  for(const [i,[a,b,r,q]] of wiese.entries()){const c=B.MeshBuilder.CreateDisc('w',{radius:1,tessellation:36},s);c.rotation.x=-Math.PI/2;c.scaling.set(r,q,1);c.position.set(a,.012+i*.002,b);c.material=gr;c.receiveShadows=true;c.isPickable=false;}
  {const p=[],I=[],N=[],C=[];for(let i=0;i<7600;i++){const q=wiese[i%wiese.length],a=rn()*6.283,u=Math.sqrt(rn())*1.04,x=q[0]+Math.cos(a)*q[2]*u,z=q[1]+Math.sin(a)*q[3]*u;if(Math.abs(z)<2.1&&Math.abs(x)<20)continue;const h=.17+rn()*.25,w=.036+rn()*.022,t=(rn()-.5)*1.8,bx=(rn()-.5)*.24,k=p.length/3,cx=Math.cos(t)*w,cz=Math.sin(t)*w,y=.78+rn()*.45,ge=rn();
    p.push(x-cx,0,z-cz,x+cx,0,z+cz,x-cx*.8+bx*.3,h*.55,z-cz*.8,x+cx*.8+bx*.3,h*.55,z+cz*.8,x+bx,h,z);I.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);for(const l0 of [.42,.42,.85,.85,1.3]){N.push(0,1,.25);const l=l0*y;C.push((.17+.16*ge)*l,.41*l,.055*l,1);}}
   mesh('halme',{positions:p,indices:I,normals:N,colors:C},flach('halme'));}
  // Bäume und Büsche: ein gemeinsames Netz
  // Kugelige Kronen mit weichem Farbverlauf, darauf einzelne runde Blätter: alles echte Formen, deshalb überall glatte Kanten
  {const lm=flach('laub'),st=flach('stamm');const p=[],I=[],N=[],C=[],netz={},ico=n=>netz[n]??=B.VertexData.CreateIcoSphere({radius:1,subdivisions:n,flat:false}),
     // Krone aus vielen weichen Polstern auf einer Kugel: rund, aber lebendig
     krone=(c,R,warm,unten,oben,fein)=>{const k0=p.length/3,eins=ico(fein),E=eins.positions,Q=[];for(let k=0;k<30;k++){const y=1-2*(k+.5)/30,t=k*2.39996+rn()*.7,q=Math.sqrt(1-y*y);Q.push([q*Math.cos(t),y,q*Math.sin(t),.40+.16*rn()]);}
       for(let i=0;i<E.length;i+=3){const n=[E[i],E[i+1],E[i+2]];let su=0;const best=[0,0,0];for(const q of Q){const d=Math.hypot(n[0]-q[0],n[1]-q[1],n[2]-q[2])/q[3],h=d<1?Math.sqrt(1-d*d)*q[3]:0,g=(h*2.4)**7;su+=g;for(let a=0;a<3;a++)best[a]+=q[a]*g;}const b=Math.min(.6,su**(1/7)/2.4);if(su>1e-9)for(let a=0;a<3;a++)best[a]/=su;
         const w=.86+b*.52,o=su>1e-9?[(n[0]-best[0])*1.4+n[0]*.75,(n[1]-best[1])*1.4+n[1]*.75,(n[2]-best[2])*1.4+n[2]*.75]:n,l0=Math.hypot(...o)||1;p.push(c[0]+n[0]*R*w,Math.max(.02,c[1]+n[1]*R*.92*w),c[2]+n[2]*R*w);N.push(o[0]/l0,o[1]/l0,o[2]/l0);
         const h=Math.min(1,Math.max(0,(c[1]+n[1]*R-unten)/(oben-unten))),l=(.40+.66*h)*(.58+1.25*Math.min(.42,b));C.push((.16+.13*warm+.10*h)*l,(.42+.12*h)*l,.075*l,1);}for(const q of eins.indices)I.push(k0+q);},
     blaetter=(c,R,warm,unten,oben,zahl)=>{for(let k=0;k<zahl;k++){const y=1-1.75*rn(),t=rn()*6.283,q=Math.sqrt(Math.max(0,1-y*y)),n=[q*Math.cos(t),y,q*Math.sin(t)],nn=v3(n),up=Math.abs(y)>.9?B.Axis.X:B.Axis.Y,ax0=B.Vector3.Normalize(B.Vector3.Cross(up,nn)),ay0=B.Vector3.Cross(nn,ax0),w=rn()*6.283,ax=ax0.scale(Math.cos(w)).add(ay0.scale(Math.sin(w))),ay=B.Vector3.Normalize(B.Vector3.Cross(nn,ax).add(nn.scale(.35))),s=.115+.05*rn(),o=v3(c).add(new B.Vector3(n[0]*R*1.03,n[1]*R*.95,n[2]*R*1.03)),k0=p.length/3,h=Math.min(1,Math.max(0,(c[1]+n[1]*R-unten)/(oben-unten))),l=(.50+.78*h)*(.88+.3*rn());
       for(let i=0;i<8;i++){const a=i/8*6.283,x=o.add(ax.scale(Math.cos(a)*s*1.55)).add(ay.scale(Math.sin(a)*s*.85));p.push(x.x,Math.max(.03,x.y),x.z);N.push(n[0],n[1]*.8+.25,n[2]);C.push((.17+.14*warm+.09*h)*l,(.44+.11*h)*l,.08*l,1);}for(let i=1;i<7;i++)I.push(k0,k0+i,k0+i+1);}};
   const baum=(x,z,h,r,busch)=>{const warm=rn(),K=busch?[[0,r*.42,0,r*.86],[r*.62,r*.3,.1,r*.6],[-r*.6,r*.32,.12,r*.62]]:[[0,h,0,r],[r*.78,h-.42*r,.25,r*.72],[-r*.82,h-.32*r,.15,r*.76],[.1,h+.6*r,-.1,r*.72],[.15,h-.35*r,r*.62,r*.68]],un=busch?0:h-1.2*r,ob=busch?r*1.3:h+1.3*r;
    for(const [a,b,c,R] of K){krone([a+x,b,c+z],R,warm,un,ob,busch?8:Math.hypot(x,z)<17?13:7);if(Math.hypot(x,z)<17)blaetter([a+x,b,c+z],R*1.08,warm,un,ob,busch?14:Math.round(R*R*9));}
    if(!busch){const t=B.MeshBuilder.CreateCylinder('stamm',{height:h,diameterTop:r*.18,diameterBottom:r*.36,tessellation:16},s);t.material=st;t.position.set(x,h/2,z);t.isPickable=false;backen(t,[.27,.14,.075]);t.freezeWorldMatrix();}};
   for(const b of [[-4.4,-14,5,2.5],[13.8,-16,6.5,3.2],[-16,-15.5,7,3.6],[7.5,-23,8,3.6],[-8,-25,9,4],[-15.6,-8.6,4.8,2.2],[15.4,-9.4,5,2.3],[-31,-6,5.4,3],[31,-8,5.4,3],[0,20,6,3],[-15,12,5,2.6],[14,13,5.6,2.8]])baum(...b);
   for(const [x,z,r] of [[-2.4,-7.2,.6],[2.6,-7.4,.75],[8.2,-6.2,.65],[-11,-5.2,.8],[11.2,-5.4,.8],[-17.4,-5.4,.7],[17.6,-5.6,.75],[-25.5,-4.9,.7],[25,-5,.8],[-5,8.4,.8],[5.5,8.6,.7]])baum(x,z,0,r,true);
   mesh('laub',{positions:p,indices:I,normals:N,colors:C},lm);
   // Wimpelketten
   const P=[],J=[],M=[],F=[],farben=[[.72,.05,.05],[.85,.5,.07],[.06,.2,.5],[.8,.75,.6]];for(const [x0,x1,y,z,hang] of [[-7,6.6,6,-8,1.35],[7,-6.6,5.6,11,1.2]]){const pt=u=>[x0+u*(x1-x0),y-Math.sin(u*Math.PI)*hang,z],seil=[];for(let i=0;i<=24;i++)seil.push(v3(pt(i/24)));const l=B.MeshBuilder.CreateTube('seil',{path:seil,radius:.018,tessellation:5},s);l.material=st;l.isPickable=false;backen(l,[.3,.2,.12]);for(let i=1;i<40;i+=2){const c=pt(i/40),k=P.length/3,f=farben[(i>>1)%4];P.push(c[0]-.17,c[1],c[2],c[0]+.17,c[1],c[2],c[0]+.03,c[1]-.48,c[2]+.07);J.push(k,k+2,k+1);for(let j=0;j<3;j++){M.push(0,.1,1);F.push(...f,1);}}}
   mesh('wimpel',{positions:P,indices:J,normals:M,colors:F},flach('wimpel'),false);}
  let t=0;
  const masken={};
  return {engine,scene:s,camera,sun,shadow,ground,
    gesicht(){return masken.g??=(()=>{const x=new B.Texture(base+'models/gesicht.png',s,false,false);x.wrapU=x.wrapV=0;x.anisotropicFilteringLevel=8;return x;})();},
    async village(progress){const r=await B.SceneLoader.ImportMeshAsync('',base+'models/','village.glb',s,progress);
      // Mehr Platz: die beiden Häuser an den Enden rücken nach außen, hinten kommt je Seite ein Haus dazu (Kopien im selben Netz)
      const RAUS=[[12,24,-3.5,9.5,11],[-25,-13,-3,10.5,-11]],KOPIE=[[-15,-3.8,-15.5,-3.6,31.5],[3.4,14.4,-16,-4.6,-30.6]],drin=(x,z,q)=>x>q[0]&&x<q[1]&&z>q[2]&&z<q[3];
      for(const m of r.meshes){if(!m.getTotalVertices?.())continue;const W=m.computeWorldMatrix(true),J=W.clone().invert(),P=m.getVerticesData('position'),n=P.length/3,X=new Float32Array(n),Z=new Float32Array(n),v=new B.Vector3();for(let i=0;i<n;i++){B.Vector3.TransformCoordinatesFromFloatsToRef(P[i*3],P[i*3+1],P[i*3+2],W,v);X[i]=v.x;Z[i]=v.z;}
        const weg=d=>{const a=new B.Vector3();B.Vector3.TransformNormalFromFloatsToRef(d,0,0,J,a);return a;},A={},I=Array.from(m.getIndices());for(const k of ['position','normal','uv','color','uv2','tangent'])if(m.isVerticesDataPresent(k))A[k]=Array.from(m.getVerticesData(k));
        for(const q of RAUS){const d=weg(q[4]);for(let i=0;i<n;i++)if(drin(X[i],Z[i],q)){A.position[i*3]+=d.x;A.position[i*3+1]+=d.y;A.position[i*3+2]+=d.z;}}
        const I0=I.length;for(const q of KOPIE){const d=weg(q[4]),neu=new Map(),hol=i=>{let k=neu.get(i);if(k===undefined){k=A.position.length/3;neu.set(i,k);for(const a in A){const w=m.getVertexBuffer(a).getSize();for(let c=0;c<w;c++)A[a].push(A[a][i*w+c]);}A.position[k*3]+=d.x;A.position[k*3+1]+=d.y;A.position[k*3+2]+=d.z;}return k;};for(let t=0;t<I0;t+=3)if(drin(X[I[t]],Z[I[t]],q)&&drin(X[I[t+1]],Z[I[t+1]],q)&&drin(X[I[t+2]],Z[I[t+2]],q))I.push(hol(I[t]),hol(I[t+1]),hol(I[t+2]));}
        if(A.position.length/3===n)m.setVerticesData('position',new Float32Array(A.position));else {for(const a in A)m.setVerticesData(a,new Float32Array(A[a]),false,m.getVertexBuffer(a).getSize());m.setIndices(I);}}
      for(const m of r.meshes){m.isPickable=false;if(!m.getTotalVertices?.())continue;backen(m);const x=m.material;x.unlit=true;x.backFaceCulling=true;for(const t of x.getActiveTextures())t.anisotropicFilteringLevel=8;m.freezeWorldMatrix();m.doNotSyncBoundingInfo=true;}
      const inn=flach('innen',[.045,.025,.016]);for(const [x,z,ry,w,d] of [[-9.6,-9.4,.38,3,4],[8.8,-10.6,-.42,3,4],[-1.6,-19,.1,3,3],[28,3,-Math.PI/2+.15,3,4],[-29,4,Math.PI/2-.2,3,3],[21.9,-9.4,.38,3,4],[-21.8,-10.6,-.42,3,4],[6,18,Math.PI+.2,3,4],[-7,17,Math.PI-.25,3,3]]){const q=B.MeshBuilder.CreateBox('innen',{width:w*2-.8,height:5.6,depth:d*2-.8},s);q.position.set(x,2.9,z);q.rotation.y=ry;q.material=inn;q.isPickable=false;}},
    schattenWeite(w){if(Math.abs(sun.orthoRight-w)<.05)return;sun.orthoLeft=sun.orthoBottom=-w;sun.orthoRight=sun.orthoTop=w;sun.forceProjectionMatrixCompute?.();},
    frame(cx,cz,dt=0){t+=dt;dm.setFloat('zeit',t);sun.position.set(cx-sun.direction.x*13,-sun.direction.y*13,cz-sun.direction.z*13);}};
}
