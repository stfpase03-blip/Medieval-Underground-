// Arena: bunter Dorfplatz. Häuser aus village.glb, Gras, Bäume, Wimpel und Himmel entstehen hier.
export function createStage(B,canvas,base='./assets/'){
  const engine=new B.Engine(canvas,true,{stencil:false,powerPreference:'high-performance',audioEngine:false},false);
  engine.setHardwareScalingLevel(1/Math.min(globalThis.devicePixelRatio||1,2));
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
  let sd=5;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
  const mesh=(n,o,m,recv=true)=>{const x=new B.Mesh(n,s),vd=new B.VertexData();Object.assign(vd,o);vd.applyToMesh(x);x.material=m;x.receiveShadows=recv;x.isPickable=false;x.freezeWorldMatrix();return x;};
  // Himmel mit gemalten Wolken
  B.Effect.ShadersStore.himmelVertexShader='precision highp float;attribute vec3 position;uniform mat4 world,viewProjection;varying vec3 vP;void main(){vP=position;gl_Position=viewProjection*(world*vec4(position,1.));}';
  B.Effect.ShadersStore.himmelFragmentShader=`precision highp float;varying vec3 vP;uniform float zeit;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){a+=w*n(p);p*=2.15;w*=.5;}return a;}
   void main(){vec3 d=normalize(vP);float y=d.y;vec3 k=mix(vec3(.66,.88,.95),vec3(.16,.44,.80),smoothstep(.0,.55,y));vec2 q=vec2(d.x*2.6+d.z*1.3+3.+zeit*.004,y*5.5+d.z*.8);float c=fb(q),c2=fb(q+vec2(.09,.16));k=mix(k,mix(vec3(.80,.86,.95),vec3(1.,.985,.94),smoothstep(-.02,.09,c-c2+.03)),smoothstep(.50,.60,c)*smoothstep(-.02,.06,y));gl_FragColor=vec4(k,1.);}`;
  const dome=B.MeshBuilder.CreateSphere('himmel',{diameter:150,segments:12,sideOrientation:2},s),dm=new B.ShaderMaterial('himmel',s,'himmel',{attributes:['position'],uniforms:['world','viewProjection','zeit']});dm.backFaceCulling=false;dome.material=dm;dome.isPickable=false;dome.applyFog=false;
  // Pflaster
  const gm=mat('pflaster',[.86,.84,.96],.9);const tex=n=>{const t=new B.Texture(base+'arena/'+n,s);t.uScale=t.vScale=75;t.anisotropicFilteringLevel=8;return t;};gm.albedoTexture=tex('cobble.jpg');gm.bumpTexture=tex('cobble_n.jpg');const ground=B.MeshBuilder.CreateGround('boden',{width:200,height:200},s);ground.material=gm;ground.receiveShadows=true;ground.isPickable=false;
  // Hügel
  const hg=mat('huegel',[.13,.3,.06],1);for(const [x,z,w,h] of [[-34,-46,30,9],[4,-60,40,11],[38,-46,30,10],[-46,-8,22,7],[46,-6,22,7],[-30,42,30,9],[30,44,30,9]]){const q=B.MeshBuilder.CreateSphere('hg',{diameter:2,segments:14},s);q.scaling.set(w,h,w*.6);q.position.set(x,-1.5,z);q.material=hg;q.isPickable=false;}
  // Wiesen und Gras
  const wiese=[[-13,-3.4,7,2.6],[13,-3.6,7,2.4],[-7.5,-5.4,3,1.3],[7.4,-6.2,4,1.4],[0,-7.4,5,1.1],[-10,6.6,6,2.2],[10,6.8,6,2.2],[0,8.2,6,1.6]],gr=mat('gras',[.17,.34,.05],1);
  for(const [i,[a,b,r,q]] of wiese.entries()){const c=B.MeshBuilder.CreateDisc('w',{radius:1,tessellation:36},s);c.rotation.x=-Math.PI/2;c.scaling.set(r,q,1);c.position.set(a,.012+i*.002,b);c.material=gr;c.receiveShadows=true;c.isPickable=false;}
  {const p=[],I=[],N=[],C=[];for(let i=0;i<9500;i++){const q=wiese[i%wiese.length],a=rn()*6.283,u=Math.sqrt(rn())*1.04,x=q[0]+Math.cos(a)*q[2]*u,z=q[1]+Math.sin(a)*q[3]*u;if(Math.abs(z)<2.1&&Math.abs(x)<7)continue;const h=.18+rn()*.28,w=.024+rn()*.02,t=rn()*3.14,bx=(rn()-.5)*.2,k=p.length/3,cx=Math.cos(t)*w,cz=Math.sin(t)*w,y=.75+rn()*.5,ge=rn();
    p.push(x-cx,0,z-cz,x+cx,0,z+cz,x+bx,h,z);I.push(k,k+1,k+2);for(let j=0;j<3;j++){N.push(0,1,.25);const l=[.5,.5,1.3][j]*y;C.push((.17+.16*ge)*l,.4*l,.055*l,1);}}
   mesh('halme',{positions:p,indices:I,normals:N,colors:C},mat('halme',[1,1,1],.9));}
  // Bäume und Büsche: ein gemeinsames Netz
  {const lt=new B.DynamicTexture('laub',256,s,true),g=lt.getContext();g.clearRect(0,0,256,256);for(let i=0;i<20;i++){const a=i/20*6.283+rn()*.5,R=38+rn()*58;g.save();g.translate(128+Math.cos(a)*R,128+Math.sin(a)*R);g.rotate(a+rn());g.fillStyle=`rgb(${200+rn()*55|0},${215+rn()*40|0},${170+rn()*50|0})`;g.beginPath();g.ellipse(0,0,34,15,0,0,6.3);g.fill();g.restore();}g.fillStyle='#e6f0d0';g.beginPath();g.arc(128,128,52,0,7);g.fill();lt.update();lt.hasAlpha=true;
   const lm=mat('laub',[1,1,1],.9);lm.albedoTexture=lt;lm.useAlphaFromAlbedoTexture=false;lm.transparencyMode=1;lm.alphaCutOff=.5;const st=mat('stamm',[.22,.11,.06]);const p=[],I=[],N=[],U=[],C=[];
   const baum=(x,z,h,r,busch)=>{const K=busch?[[0,r*.45,0,r]]:[[0,h,0,r],[r*.75,h-.5*r,.2,r*.72],[-r*.8,h-.35*r,.1,r*.75],[.1,h+.62*r,-.1,r*.72],[.2,h-.4*r,r*.6,r*.7]],warm=rn();
    for(const [a,b,c,R] of K)for(let k=0;k<(busch?70:105);k++){const y=1-2*rn(),t=rn()*6.283,q=Math.sqrt(1-y*y),n=v3([q*Math.cos(t),y,q*Math.sin(t)]),o=n.scale(R*(.82+.2*rn())).add(v3([a+x,b,c+z])),sz=R*(.27+.14*rn()),up=Math.abs(n.y)>.9?B.Axis.X:B.Axis.Y,ax=B.Vector3.Normalize(B.Vector3.Cross(up,n).add(n.scale((rn()-.5)*.8))),ay=B.Vector3.Normalize(B.Vector3.Cross(n,ax)),k0=p.length/3;
     for(const [e,f] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const w=o.add(ax.scale(e*sz)).add(ay.scale(f*sz));p.push(w.x,Math.max(.02,w.y),w.z);const m=B.Vector3.Normalize(n.add(v3([0,.25,0])));N.push(m.x,m.y,m.z);U.push((e+1)/2,(f+1)/2);const l=(.62+.38*(n.y*.5+.5))*(.85+.3*rn());C.push((.2+.1*warm+.06*n.y)*l,(.46+.05*n.y)*l,.085*l,1);}I.push(k0,k0+1,k0+2,k0,k0+2,k0+3);}
    if(!busch){const t=B.MeshBuilder.CreateCylinder('stamm',{height:h,diameterTop:r*.18,diameterBottom:r*.36,tessellation:8},s);t.material=st;t.position.set(x,h/2,z);t.isPickable=false;}};
   for(const b of [[-4.4,-14,5,2.5],[13.8,-16,6.5,3.2],[-16,-15.5,7,3.6],[7.5,-23,8,3.6],[-8,-25,9,4],[-21,-5,5,2.8],[21,-8,5.4,2.8],[0,20,6,3],[-15,12,5,2.6],[14,13,5.6,2.8]])baum(...b);
   for(const [x,z,r] of [[-2.4,-7.2,.6],[2.6,-7.4,.75],[8.2,-6.2,.65],[-11,-4.8,.8],[11.2,-4.8,.8],[-5,8.4,.8],[5.5,8.6,.7]])baum(x,z,0,r,true);
   mesh('laub',{positions:p,indices:I,normals:N,uvs:U,colors:C},lm);
   // Wimpelketten
   const P=[],J=[],M=[],F=[],farben=[[.72,.05,.05],[.85,.5,.07],[.06,.2,.5],[.8,.75,.6]];for(const [x0,x1,y,z,hang] of [[-7,6.6,6,-8,1.35],[7,-6.6,5.6,11,1.2]]){const pt=u=>[x0+u*(x1-x0),y-Math.sin(u*Math.PI)*hang,z],seil=[];for(let i=0;i<=24;i++)seil.push(v3(pt(i/24)));const l=B.MeshBuilder.CreateTube('seil',{path:seil,radius:.018,tessellation:5},s);l.material=st;l.isPickable=false;for(let i=1;i<40;i+=2){const c=pt(i/40),k=P.length/3,f=farben[(i>>1)%4];P.push(c[0]-.17,c[1],c[2],c[0]+.17,c[1],c[2],c[0]+.03,c[1]-.48,c[2]+.07);J.push(k,k+2,k+1);for(let j=0;j<3;j++){M.push(0,.1,1);F.push(...f,1);}}}
   mesh('wimpel',{positions:P,indices:J,normals:M,colors:F},mat('wimpel',[1,1,1],.8),false);}
  let t=0;
  const masken={};
  return {engine,scene:s,camera,sun,shadow,ground,
    maske(n){return masken[n]??=(()=>{const x=new B.Texture(base+'models/'+n+'-teile.png',s,false,false);x.wrapU=x.wrapV=0;x.anisotropicFilteringLevel=4;return x;})();},
    async village(progress){const r=await B.SceneLoader.ImportMeshAsync('',base+'models/','village.glb',s,progress);for(const m of r.meshes){m.isPickable=false;m.receiveShadows=false;if(m.material){m.material.environmentIntensity=.8;}m.freezeWorldMatrix?.();}
      const inn=mat('innen',[.1,.055,.035],1);for(const [x,z,ry,w,d] of [[-9.6,-9.4,.38,3,4],[8.8,-10.6,-.42,3,4],[-1.6,-19,.1,3,3],[17,3,-Math.PI/2+.15,3,4],[-18,4,Math.PI/2-.2,3,3],[6,18,Math.PI+.2,3,4],[-7,17,Math.PI-.25,3,3]]){const q=B.MeshBuilder.CreateBox('innen',{width:w*2-.8,height:5.6,depth:d*2-.8},s);q.position.set(x,2.9,z);q.rotation.y=ry;q.material=inn;q.isPickable=false;}},
    frame(cx,cz,dt=0){t+=dt;dm.setFloat('zeit',t);sun.position.set(cx-sun.direction.x*13,-sun.direction.y*13,cz-sun.direction.z*13);}};
}
