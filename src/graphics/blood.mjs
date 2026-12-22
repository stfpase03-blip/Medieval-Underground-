// Blut: wächst als Fleck am Körper (im Shader, haftet an der Ruhehaltung), Tropfen fliegen, Lachen am Boden.
import {add,mul,mad,norm,sub,len,qbasis,cross,orth} from '../duel/math.mjs';
const MAX=10;
export function addBloodPlugin(B,material,name){
  class Blood extends B.MaterialPluginBase{
    constructor(m){super(m,name,220,{BLUT:true});this.a=new Float32Array(MAX*4);this.b=new Float32Array(MAX*4);this.n=0;this._enable(true);}
    getClassName(){return 'Blood';}
    prepareDefines(d){d.BLUT=true;}
    getUniforms(){return {ubo:[{name:'blutA',size:4,arraySize:MAX,type:'vec4'},{name:'blutB',size:4,arraySize:MAX,type:'vec4'},{name:'blutN',size:1,type:'float'}]};}
    bindForSubMesh(u){u.updateFloatArray('blutA',this.a);u.updateFloatArray('blutB',this.b);u.updateFloat('blutN',this.n);}
    getCustomCode(t){return t==='vertex'?{CUSTOM_VERTEX_DEFINITIONS:'varying vec3 vRuhe;',CUSTOM_VERTEX_UPDATE_POSITION:'vRuhe=position;'}:t!=='fragment'?null:{
      CUSTOM_FRAGMENT_DEFINITIONS:`varying vec3 vRuhe;float gBlut=0.;float gLoch=0.;
        float bh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float bn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}`,
      CUSTOM_FRAGMENT_UPDATE_ALBEDO:`if(blutN>.5){float n1=bn(vRuhe*34.),n2=bn(vRuhe*120.),n3=bn(vRuhe*11.);
        for(int i=0;i<${MAX};i++){if(float(i)>=blutN)break;vec4 a=blutA[i],b=blutB[i];vec3 d=vRuhe-a.xyz;
          float r=a.w,dd=length(d*vec3(1.,d.y<0.?.72:1.15,1.))+(n1-.5)*r*.55+(n2-.5)*.012;float soak=1.-smoothstep(r*.5,r*1.04,dd);
          float dy=-d.y,hz=length(d.xz+vec2(n3-.5,n1-.5)*.05*clamp(dy*4.,0.,1.));float bahn=(1.-smoothstep(b.y*.5,b.y,hz+(n2-.5)*.008))*step(0.,dy)*(1.-smoothstep(b.x*.75,b.x,dy+(n1-.5)*.07));
          gBlut=max(gBlut,max(soak,bahn));
          vec3 q=d-dot(d,vec3(0,1,0))*vec3(0,.62,0);gLoch=max(gLoch,(1.-smoothstep(b.z*.55,b.z,length(q)+(n2-.5)*.006)));}
        vec3 blut=mix(vec3(.15,.006,.004),vec3(.055,.002,.002),clamp(gBlut*.55+n3*.5,0.,1.));
        surfaceAlbedo=mix(surfaceAlbedo,mix(surfaceAlbedo*vec3(.62,.05,.04),blut,.8),smoothstep(.05,.75,gBlut));surfaceAlbedo=mix(surfaceAlbedo,vec3(.022,.001,.001),gLoch);}`,
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS:'metallicRoughness.r=mix(metallicRoughness.r,0.,smoothstep(.1,.5,gBlut)*.9);metallicRoughness.g=mix(metallicRoughness.g,.34+.1*gLoch,smoothstep(.3,.95,gBlut)*.8);'};}
  }
  const p=new Blood(material);
  p.set=(i,{pos,soak,drip,width,hole})=>{p.a.set([...pos,soak],i*4);p.b.set([drip,width,hole,0],i*4);p.n=Math.max(p.n,i+1);};
  p.clear=()=>{p.n=0;p.a.fill(0);p.b.fill(0);};
  p.MAX=MAX;return p;
}

// Fliegende Tropfen und Flecken am Boden
export function createBloodFx(B,scene,shadow){
  const wet=new B.PBRMaterial('blutstropfen',scene);wet.albedoColor=new B.Color3(.42,.012,.01);wet.metallic=0;wet.roughness=.4;wet.emissiveColor=new B.Color3(.035,.001,.001);
  const N=220,drop=B.MeshBuilder.CreateSphere('tropfen',{diameter:1,segments:4},scene);drop.material=wet;drop.isPickable=false;drop.alwaysSelectAsActiveMesh=true;
  const dm=new Float32Array(N*16);drop.thinInstanceSetBuffer('matrix',dm,16,false);
  const cv=new B.DynamicTexture('fleck',{width:512,height:512},scene,true),g=cv.getContext();
  // vier Fleckformen in einem Bild
  let sd=11;const r=()=>(sd=sd*16807%2147483647)/2147483647;
  g.clearRect(0,0,512,512);
  for(let k=0;k<4;k++){const cx=128+256*(k%2),cy=128+256*(k>>1);g.save();g.beginPath();g.rect(cx-126,cy-126,252,252);g.clip();
    const gr=g.createRadialGradient(cx,cy,10,cx,cy,80);gr.addColorStop(0,'rgba(48,2,2,.97)');gr.addColorStop(.75,'rgba(70,4,3,.95)');gr.addColorStop(1,'rgba(58,3,3,.88)');g.fillStyle=gr;
    g.beginPath();const pts=26,rad=[];for(let i=0;i<pts;i++)rad.push(58+r()*22);for(let i=0;i<=pts;i++){const a=i/pts*6.283,R=rad[i%pts],a2=(i+.5)/pts*6.283,R2=(R+rad[(i+1)%pts])/2;i?g.quadraticCurveTo(cx+Math.cos(a)*R*1.04,cy+Math.sin(a)*R*1.04,cx+Math.cos(a2)*R2,cy+Math.sin(a2)*R2):g.moveTo(cx+Math.cos(a2)*R2,cy+Math.sin(a2)*R2);}g.fill();
    for(let i=0;i<26;i++){const a=r()*6.283,q=80+r()*42,s=1.5+r()*r()*9;g.beginPath();g.ellipse(cx+Math.cos(a)*q,cy+Math.sin(a)*q,s*1.6,s,a,0,6.283);g.fill();}g.restore();}
  cv.update();cv.hasAlpha=true;
  const sm=new B.PBRMaterial('flecken',scene);sm.albedoTexture=cv;sm.useAlphaFromAlbedoTexture=true;sm.transparencyMode=2;sm.metallic=0;sm.roughness=.5;sm.environmentIntensity=.35;sm.specularIntensity=.5;sm.zOffset=-2;sm.backFaceCulling=false;
  const M=160,groups=[0,1,2,3].map(k=>{const m=new B.Mesh('fleck'+k,scene),u=(k%2)*.5,v=1-(k>>1)*.5,vd=new B.VertexData();vd.positions=[-1,0,-1,1,0,-1,1,0,1,-1,0,1];vd.normals=[0,1,0,0,1,0,0,1,0,0,1,0];vd.uvs=[u+.004,v-.004,u+.496,v-.004,u+.496,v-.496,u+.004,v-.496];vd.indices=[0,2,1,0,3,2];vd.applyToMesh(m);m.material=sm;m.isPickable=false;m.receiveShadows=true;m.alwaysSelectAsActiveMesh=true;const b=new Float32Array(M/4*16);m.thinInstanceSetBuffer('matrix',b,16,false);return {m,b,i:0,s:[]};});
  const put=(q,i)=>{const e=q.s[i],c=Math.cos(e.a)*e.r,s=Math.sin(e.a)*e.r;q.b.set([c,0,-s*e.e,0,0,1,0,0,s,0,c*e.e,0,e.x,.004+.0004*(i%20),e.z,1],i*16);};
  const splat=(x,z,rad,grow=0)=>{const q=groups[Math.random()*4|0],i=q.i++%(M/4);q.s[i]={x,z,r:grow?rad*.3:rad,to:rad,a:Math.random()*6.28,e:.7+Math.random()*.5,v:grow};put(q,i);q.d=true;return q.s[i];};
  const D=[];let next=0;
  const spray=(at,dir,n,speed,spread=.5,size=1)=>{for(let k=0;k<n;k++){const v=mul(norm(add(dir,[(Math.random()-.5)*2*spread,(Math.random()-.35)*1.6*spread,(Math.random()-.5)*2*spread])),speed*(.25+Math.random()*.9));D[next++%N]={p:at.slice(),v,s:(.004+Math.random()**2*.0105)*size,on:true};}};
  return {spray,splat,update(dt){
      for(let i=0;i<N;i++){const d=D[i];if(!d||!d.on){dm.fill(0,i*16,i*16+16);dm[i*16+15]=1;continue;}
        d.v[1]-=9.81*dt;d.p=mad(d.p,d.v,dt);if(d.p[1]<.008){d.on=false;splat(d.p[0],d.p[2],d.s*(3.2+Math.random()*3.5));}
        const sp=len(d.v),y=mul(d.v,1/(sp||1)),x=norm(cross(y,Math.abs(y[1])>.9?[1,0,0]:[0,1,0])),z=cross(x,y),l=d.s*(1+Math.min(3.2,sp*.55));dm.set([...mul(x,d.s),0,...mul(y,l),0,...mul(z,d.s),0,...d.p,1],i*16);}
      drop.thinInstanceBufferUpdated('matrix');
      for(const q of groups){q.s.forEach((e,i)=>{if(e.v&&e.r<e.to){e.r=Math.min(e.to,e.r+e.v*dt*(1.05-e.r/e.to));put(q,i);q.d=true;}});if(q.d){q.m.thinInstanceBufferUpdated('matrix');q.d=false;}}},
    clear(){D.length=0;for(const q of groups){q.s.length=0;q.b.fill(0);q.i=0;q.d=true;}}};
}
