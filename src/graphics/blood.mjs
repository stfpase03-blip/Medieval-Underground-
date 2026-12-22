// Wunden: im Shader an der Ruhehaltung verankert. Schnitt = klaffende Linie, Stich = kurzer Schlitz, Kratzer = blanke Spur auf der Platte.
import {add,mul,mad,norm,sub,len,cross} from '../duel/math.mjs';
const MAX=12;
export function addBloodPlugin(B,material,name,maske=null){
  class Blood extends B.MaterialPluginBase{
    constructor(m){super(m,name,220,{BLUT:true,LOOK:false});this.lf=new Float32Array(28);for(const k of 'abcd')this['w'+k]=new Float32Array(MAX*4);this.n=0;this._enable(true);}
    getClassName(){return 'Blood';}
    prepareDefines(d){d.BLUT=true;d.LOOK=!!maske;}
    getSamplers(l){if(maske)l.push('teileS');}
    isReadyForSubMesh(){return !maske||maske.isReady();}
    getUniforms(){return {ubo:[...'ABCD'].map(k=>({name:'blut'+k,size:4,arraySize:MAX,type:'vec4'})).concat({name:'blutN',size:1,type:'float'},{name:'lookF',size:4,arraySize:7,type:'vec4'})};}
    bindForSubMesh(u){for(const k of 'abcd')u.updateFloatArray('blut'+k.toUpperCase(),this['w'+k]);u.updateFloat('blutN',this.n);u.updateFloatArray('lookF',this.lf);if(maske)u.setTexture('teileS',maske);}
    getCustomCode(t){return t==='vertex'?{CUSTOM_VERTEX_DEFINITIONS:'varying vec3 vRuhe;',CUSTOM_VERTEX_UPDATE_POSITION:'vRuhe=position;'}:t!=='fragment'?null:{
      CUSTOM_FRAGMENT_DEFINITIONS:`
#ifdef LOOK
uniform sampler2D teileS;
#endif
varying vec3 vRuhe;float gBlut=0.;float gLoch=0.;float gRitz=0.;
        float bh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float bn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}`,
      // A: Mitte + Fleck, B: Laufweite, Breite, Spaltbreite, Art (0 Stich, 1 Schnitt, 2 Kratzer), C: halbe Schnittlinie + Tiefe, D: Normale
      CUSTOM_FRAGMENT_UPDATE_ALBEDO:`
#ifdef LOOK
        {vec2 lu=vAlbedoUV;vec3 m1=texture2D(teileS,vec2(lu.x,lu.y*.5)).rgb,m2=texture2D(teileS,vec2(lu.x,lu.y*.5+.5)).rgb,al=surfaceAlbedo;float hell=dot(al,vec3(.35,.45,.2)),g[7];g[1]=m1.r;g[2]=m1.g;g[3]=m1.b;g[4]=m2.r;g[5]=m2.g;g[6]=m2.b;float su=m1.r+m1.g+m1.b+m2.r+m2.g+m2.b;if(su>1.)for(int k=1;k<7;k++)g[k]/=su;g[0]=max(0.,1.-su);vec3 neu=vec3(0.);
         for(int k=0;k<7;k++){vec4 q=lookF[k];vec3 f=q.a>0.?q.rgb*min(hell/q.a,2.3):q.a<0.?al*q.rgb:al;neu+=g[k]*f;}surfaceAlbedo=neu;}
#endif
        if(blutN>.5){float n1=bn(vRuhe*34.),n2=bn(vRuhe*120.),n3=bn(vRuhe*11.);float rand=0.;
        for(int i=0;i<${MAX};i++){if(float(i)>=blutN)break;vec4 a=blutA[i],b=blutB[i],c=blutC[i],e=blutD[i];vec3 d=vRuhe-a.xyz;if(dot(d,d)>.42)continue;
          d-=e.xyz*dot(d,e.xyz)*.72;float hl=length(c.xyz),q=hl>.001?clamp(dot(d,c.xyz)/(hl*hl),-1.,1.):0.;vec3 l=d-c.xyz*q;float dl=length(l);
          float offen=b.z*(1.-q*q*.85)*(hl>.001?1.:1.);
          if(b.w>1.5){gRitz=max(gRitz,(1.-smoothstep(.005,.0105,dl+(n2-.5)*.004))*(1.-smoothstep(.8,1.,abs(q))));continue;}
          float r=a.w,dd=length(l*vec3(1.,l.y<0.?.72:1.15,1.))+(n1-.5)*r*.6+(n2-.5)*.012;float soak=1.-smoothstep(r*.5,r*1.04,dd);
          float bahn=0.;for(int k=0;k<3;k++){float o=float(k)-1.;vec3 s=d-c.xyz*o*.72;float dy=-s.y,hz=length(s.xz+vec2(n3-.5,n1-.5)*.05*clamp(dy*4.,0.,1.));float w=b.y*(k==1?1.:.62),z=b.x*(k==1?1.:k==0?.55:.75);if(hl<.001&&k!=1)continue;bahn=max(bahn,(1.-smoothstep(w*.45,w,hz+(n2-.5)*.008))*step(0.,dy)*(1.-smoothstep(z*.75,z,dy+(n1-.5)*.07)));}
          gBlut=max(gBlut,max(soak,bahn));float o2=dl+(n2-.5)*.005;gLoch=max(gLoch,1.-smoothstep(offen*.35,offen*.75,o2));rand=max(rand,1.-smoothstep(offen*.8,offen*1.55,o2));}
        vec3 blut=mix(vec3(.34,.008,.010),vec3(.12,.003,.005),clamp(gBlut*.5+n3*.5,0.,1.));
        surfaceAlbedo=mix(surfaceAlbedo,mix(surfaceAlbedo*vec3(.62,.05,.04),blut,.82),smoothstep(.05,.7,gBlut));
        surfaceAlbedo=mix(surfaceAlbedo,vec3(.46,.035,.03),rand*.85);surfaceAlbedo=mix(surfaceAlbedo,vec3(.045,.002,.003),gLoch);surfaceAlbedo=mix(surfaceAlbedo,vec3(.05,.055,.07),smoothstep(.05,.45,gRitz)*.85);surfaceAlbedo=mix(surfaceAlbedo,vec3(.93,.95,1.),smoothstep(.6,.95,gRitz));}`,
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS:'metallicRoughness.r=mix(metallicRoughness.r,0.,smoothstep(.1,.5,gBlut)*.9);metallicRoughness.g=mix(metallicRoughness.g,.3,smoothstep(.3,.95,gBlut)*.8);metallicRoughness.g=mix(metallicRoughness.g,.18,gRitz);'};}
  }
  const p=new Blood(material);
  p.set=(i,{pos,soak=0,drip=0,width=0,hole=0,art=0,line=[0,0,0],n=[0,0,1]})=>{p.wa.set([...pos,soak],i*4);p.wb.set([drip,width,hole,art],i*4);p.wc.set([...line,0],i*4);p.wd.set([...n,0],i*4);p.n=Math.max(p.n,i+1);};
  // Farbe eines Körperteils: farbe = linear RGB, basis = Helligkeit im Bild (negativ: Farbe nur einfärben), null = wie gemalt
  p.farbe=(k,farbe,basis)=>{p.lf.set(farbe?[...farbe,basis]:[0,0,0,0],k*4);};
  p.clear=()=>{p.n=0;for(const k of 'abcd')p['w'+k].fill(0);};
  p.MAX=MAX;return p;
}

// Fliegende Tropfen und Flecken am Boden
export function createBloodFx(B,scene,shadow){
  const wet=new B.PBRMaterial('blutstropfen',scene);wet.albedoColor=new B.Color3(.55,.015,.015);wet.metallic=0;wet.roughness=.4;wet.emissiveColor=new B.Color3(.035,.001,.001);
  const N=220,drop=B.MeshBuilder.CreateSphere('tropfen',{diameter:1,segments:4},scene);drop.material=wet;drop.isPickable=false;drop.alwaysSelectAsActiveMesh=true;
  const dm=new Float32Array(N*16);drop.thinInstanceSetBuffer('matrix',dm,16,false);
  const cv=new B.DynamicTexture('fleck',{width:512,height:512},scene,true),g=cv.getContext();
  // vier Fleckformen in einem Bild
  let sd=11;const r=()=>(sd=sd*16807%2147483647)/2147483647;
  g.clearRect(0,0,512,512);
  for(let k=0;k<4;k++){const cx=128+256*(k%2),cy=128+256*(k>>1);g.save();g.beginPath();g.rect(cx-126,cy-126,252,252);g.clip();
    const gr=g.createRadialGradient(cx,cy,10,cx,cy,80);gr.addColorStop(0,'rgba(96,4,6,.97)');gr.addColorStop(.75,'rgba(126,8,9,.95)');gr.addColorStop(1,'rgba(104,6,7,.88)');g.fillStyle=gr;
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
