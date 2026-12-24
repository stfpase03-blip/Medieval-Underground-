// Wunden: im Shader an der Ruhehaltung verankert. Schnitt = klaffende Linie, Stich = kurzer Schlitz, Kratzer = blanke Spur auf der Platte.
import {add,mul,mad,norm,sub,len,cross} from '../duel/math.mjs';
const MAX=12;
export function addBloodPlugin(B,material,name,look=null){
  class Blood extends B.MaterialPluginBase{
    constructor(m){super(m,name,220,{BLUT:true,LOOK:false});this.lf=new Float32Array(28);this.lm=new Float32Array(14);this.sa=new Float32Array(16);this.sb=new Float32Array(16);this.sn=0;for(const k of 'abcd')this['w'+k]=new Float32Array(MAX*4);this.n=0;this._enable(true);}
    getClassName(){return 'Blood';}
    prepareDefines(d){d.BLUT=true;d.LOOK=!!look;}
    getSamplers(l){if(look)l.push('teileS');}
    getAttributes(l){if(look)l.push('urform','uv');}
    isReadyForSubMesh(){return !look||look.bild.isReady();}
    getUniforms(){return {ubo:[...'ABCD'].map(k=>({name:'blut'+k,size:4,arraySize:MAX,type:'vec4'})).concat({name:'blutN',size:1,type:'float'},{name:'lookF',size:4,arraySize:7,type:'vec4'},{name:'lookM',size:2,arraySize:7,type:'vec2'},{name:'lookArt',size:1,type:'float'},{name:'lookK',size:2,type:'vec2'},{name:'abA',size:4,arraySize:4,type:'vec4'},{name:'abB',size:4,arraySize:4,type:'vec4'},{name:'abN',size:1,type:'float'})};}
    bindForSubMesh(u){for(const k of 'abcd')u.updateFloatArray('blut'+k.toUpperCase(),this['w'+k]);u.updateFloat('blutN',this.n);u.updateFloatArray('lookF',this.lf);u.updateFloatArray('lookM',this.lm);if(look){u.updateFloat('lookArt',look.art);u.updateFloat2('lookK',look.schnitt??0,0);u.updateFloatArray('abA',this.sa);u.updateFloatArray('abB',this.sb);u.updateFloat('abN',this.sn);u.setTexture('teileS',look.bild);}}
    getCustomCode(t){return t==='vertex'?{CUSTOM_VERTEX_DEFINITIONS:'varying vec3 vRuhe;\n#ifdef LOOK\nattribute vec3 urform;\n#ifndef UV1\nattribute vec2 uv;\n#endif\nvarying vec3 vUr;varying vec2 vZw;\n#endif\n',CUSTOM_VERTEX_UPDATE_POSITION:'vRuhe=position;\n#ifdef LOOK\nvUr=urform;vZw=uv;\n#endif\n'}:t!=='fragment'?null:{
      CUSTOM_FRAGMENT_DEFINITIONS:`
#ifdef LOOK
uniform sampler2D teileS;varying vec3 vUr;varying vec2 vZw;
float kAB(float v,float e,float a){return smoothstep(e-a,e+a,v);}float kBD(float v,float c,float w,float a){return 1.-smoothstep(w-a,w+a,abs(v-c));}
void lage(inout vec3 f,inout vec2 mr,vec3 c,vec2 n,float w){w=clamp(w,0.,1.);f=mix(f,c,w);mr=mix(mr,n,w);}
#endif
varying vec3 vRuhe;float gBlut=0.;float gH=0.;float gNass=0.;float gStoff=0.;float strAb(vec3 p,vec3 a,vec3 b,float m){vec3 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,m));}
       float armAb(vec3 p){vec3 e=vec3(.314,1.23,-.043);return min(strAb(p,vec3(.22,1.475,-.051),e,1.),strAb(p,e,vec3(.428,1.014,.033),1.6));}
       float gHaut=0.;float gAb=0.;vec2 gMR=vec2(.7,.3);float gLoch=0.;float gRitz=0.;
        float bh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float bn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}`,
      // A: Mitte + Fleck, B: Laufweite, Breite, Spaltbreite, Art (0 Stich, 1 Schnitt, 2 Kratzer), C: halbe Schnittlinie + Tiefe, D: Normale
      CUSTOM_FRAGMENT_UPDATE_ALBEDO:`
#ifdef LOOK
        // Farben direkt auf der Form: jede Grenze ist eine Formel und deshalb in jeder Nähe scharf
        {vec3 u=vUr;if(lookK.x>0.&&u.y>lookK.x)discard;
         // Abgetrennt: alles jenseits der Schnittebene weglassen (beim Teil umgekehrt), der Rand ist nass von Blut
         for(int k=0;k<4;k++){if(float(k)>=abN)break;vec3 dv=u-abA[k].xyz;float ta=dot(dv,abB[k].xyz),sr=abB[k].w,sei=sign(sr),art=abs(sr)-1.;float wo=art>.5?-1.:1.;if(u.x*sei<=.012||(abA[k].w>.5?armAb(vec3(abs(u.x),u.yz))>.105:length(dv-abB[k].xyz*ta)>abA[k].w))continue;float za=(bn(u*70.)-.5)*.010+(bn(u*210.)-.5)*.004;if((ta+za)*wo>0.)discard;float ab=-ta*wo,ro=1.-smoothstep(.012,.050+.075*bn(u*vec3(46.,9.,46.)),ab);gAb=max(gAb,ro);}
        float ax=abs(u.x),y=u.y,z=u.z,t=length(vec2(ax-.22,y-1.48)),aY=fwidth(y)*.75+1e-5,aX=fwidth(ax)*.75+1e-5,aT=fwidth(t)*.75+1e-5,ton=1.;vec4 q[7];for(int k=0;k<7;k++)q[k]=lookF[k];
         vec3 f=q[0].rgb;vec2 mr=lookM[0];
         if(lookArt<.5){
           lage(f,mr,q[1].rgb,lookM[1],kAB(y,1.578,aY)); lage(f,mr,q[2].rgb,lookM[2],(1.-kAB(y,1.578,aY))*kAB(y,1.0,aY)*(1.-kAB(ax,.205,aX)));
           float sa=fwidth(vZw.x)*.9+1e-4;lage(f,mr,q[4].rgb,lookM[4],kAB(vZw.x,.46,sa)*(1.-kAB(y,1.0,aY)));
           float g=max(max(kBD(ax,0.,.0135,aX)*kAB(y,1.67,aY),kBD(y,1.034,.0125,aY)*(1.-kAB(ax,.3,aX))),max(kBD(y,.565,.0115,aY)*(1.-kAB(ax,.3,aX)),kBD(y,1.6,.012,aY)*(1.-kAB(ax,.2,aX))));
           g=max(g,kAB(ax,.25,aX)*max(kBD(t,.30,.0105,aT),kBD(t,.43,.0105,aT)));float w1=y-1.40+ax*.9,w2=y-1.33+ax*.9,aw=fwidth(w1)*.75+1e-5;g=max(g,step(.06,z)*(1.-kAB(ax,.2,aX))*kAB(y,1.12,aY)*max(kBD(w1,0.,.0165,aw),kBD(w2,0.,.0115,aw)));lage(f,mr,q[3].rgb,lookM[3],g);
         }else{
           lage(f,mr,q[3].rgb,lookM[3],kAB(y,.40,aY)*(1.-kAB(y,.87,aY))*(1.-kAB(ax,.30,aX))); lage(f,mr,q[4].rgb,lookM[4],max(1.-kAB(y,.40,aY),kAB(t,.42,aT)*kAB(ax,.30,aX)));
           float rk=length(vec2(ax,y-1.545)),ar=fwidth(rk)*.75+1e-5,ad=armAb(vec3(ax,y,z)),rumpf=kAB(ad,.112,fwidth(ad)*.75+1e-5)*(1.-kAB(ax,.27,aX)),wa=kAB(y,.795,aY)*(1.-kAB(y,1.49,aY))*max(max(max(rumpf,1.-kAB(ax,.215,aX)),1.-kAB(t,.235,aT)),(1.-kAB(ax,.29,aX))*(1.-kAB(y,1.13,aY)))*kAB(rk,.135,ar);
           lage(f,mr,q[1].rgb,lookM[1],wa); lage(f,mr,q[2].rgb,lookM[2],wa*max((1.-kAB(y,.872,aY))*(1.-kAB(ax,.3,aX)),(1.-rumpf)*kAB(ax,.2,aX)*kAB(y,1.13,aY)*kAB(t,.200,aT)));
           // Steppnähte im Wams
           float na=max(kBD(fract(u.x/.052+.5),.5,.045,fwidth(u.x/.052)),kBD(fract(y/.085),.5,.026,fwidth(y/.085)));ton*=1.-.20*na*wa*(1.-smoothstep(.25,.6,fwidth(u.x/.052)));
           lage(f,mr,q[4].rgb,lookM[4],kBD(y,1.075,.026,aY)*(1.-kAB(ax,.285,aX))); float sn=kBD(y,1.075,.026,aY)*step(.05,z)*kBD(ax,0.,.030,aX);f=mix(f,vec3(.78,.44,.07),sn);mr=mix(mr,vec2(.75,.3),sn);
           // Ringgeflecht
           vec2 r=vec2((u.x*.8+u.z)*84.,y*84.);r.x+=.5*floor(mod(r.y,2.));float ri=length(fract(r)-.5),fr=max(fwidth(r.x),fwidth(r.y));float ket=1.-max(max(wa,kAB(t,.42,aT)*kAB(ax,.3,aX)),1.-kAB(y,.87,aY));float ringe=1.+.24*(smoothstep(.20,.34,ri)-smoothstep(.38,.50,ri)-.35)*ket*(1.-smoothstep(.3,.8,fr));
           // Gesicht: ein Bild von vorn
           float ges=0.;           vec2 gu=vec2((u.x+.12)/.24,(1.84-y)/.28);if(z>.0&&gu.x>0.&&gu.x<1.&&gu.y>0.&&gu.y<1.){vec3 g=texture2D(teileS,gu).rgb;float fl=g.b*smoothstep(.02,.045,z);ges=fl;lage(f,mr,q[5].rgb,lookM[5],fl); lage(f,mr,q[6].rgb,lookM[6],fl*smoothstep(.35,.65,g.g));
             f*=mix(1.,g.r*1.3,fl);f=mix(f,f*vec3(1.05,.62,.58),fl*(1.-smoothstep(.0,1.,length((gu-vec2(.5,.638))/vec2(.115,.022))))*.8);
             vec2 e=vec2(ax-.0345,y-1.7462);float ew=length(e/vec2(.0135,.0066)),ae=fwidth(ew);float we=(1.-smoothstep(1.-ae,1.+ae,ew))*fl;f=mix(f,vec3(.80,.80,.78),we);float ir=length(e-vec2(-.0006,.0007)),ai=fwidth(ir);f=mix(f,vec3(.07,.13,.20),we*(1.-smoothstep(.0052-ai,.0052+ai,ir)));f=mix(f,vec3(.008),we*(1.-smoothstep(.0026-ai,.0026+ai,ir)));f=mix(f,vec3(1.),we*(1.-smoothstep(.0012-ai,.0012+ai,length(e-vec2(.0016*sign(u.x),.0024)))));f=mix(f,vec3(.05,.02,.012),(smoothstep(.86-ae,1.,ew)-smoothstep(1.14,1.26+ae,ew))*step(0.,e.y)*fl);}
           ton*=mix(ringe,1.,ges);gHaut=ges;
         }
         // gemalte Kanten und Falten, oben heller
         ton*=mix(.62,1.22,vZw.y)*(.90+.12*clamp(y/1.8,0.,1.));surfaceAlbedo=f*ton;gMR=mr;}
#endif
        if(gAb>.0){surfaceAlbedo=mix(surfaceAlbedo,mix(vec3(.24,.003,.005),vec3(.12,.002,.004),bn(vRuhe*60.)),smoothstep(.1,.5,gAb)*.96);gNass=gAb;gBlut=gAb;}
       if(blutN>.5){float stahl=smoothstep(.35,.6,gMR.x),haut=gHaut,stoff=(1.-stahl)*(1.-haut);float n1=bn(vRuhe*38.),n2=bn(vRuhe*140.),n3=bn(vRuhe*12.);float rand=0.,wand=0.,saum=0.,nass=0.;
        for(int i=0;i<${MAX};i++){if(float(i)>=blutN)break;vec4 a=blutA[i],b=blutB[i],c=blutC[i],e=blutD[i];vec3 d=vRuhe-a.xyz;if(dot(d.xz,d.xz)>.085||d.y>.26||d.y<-b.x-.28)continue;
          float weg=dot(d,e.xyz);if(weg<-.14)continue;d-=e.xyz*weg*.72;float hl=length(c.xyz),q=hl>.001?clamp(dot(d,c.xyz)/(hl*hl),-1.,1.):0.;vec3 l=d-c.xyz*q;float dl=length(l);
          if(b.w>1.5){float kr=(1.-smoothstep(.0030,.0085,dl+(n2-.5)*.003))*(1.-smoothstep(.75,1.,abs(q)));gRitz=max(gRitz,kr);gH-=.0022*kr;gH+=.0012*(smoothstep(.006,.010,dl)-smoothstep(.010,.018,dl))*(1.-smoothstep(.75,1.,abs(q)));continue;}
          // Spalt: in der Mitte weit, zu den Enden spitz, Rand leicht ausgefranst
          float of=max(.0012,b.z*(hl>.001?1.-q*q*.92:1.)*(1.+(n1-.5)*.35)),rr=(dl+(n2-.5)*.0022*(1.+stoff))/of;
          gLoch=max(gLoch,1.-smoothstep(.30,.62,rr));wand=max(wand,(1.-smoothstep(.92,1.06,rr))*step(b.z*.12,of));rand=max(rand,smoothstep(.95,1.06,rr)*(1.-smoothstep(1.25,1.75+.5*haut,rr)));
          gH+=-.0065*(1.-smoothstep(.2,1.05,rr))+.0026*exp(-pow((rr-1.32)/.30,2.));
          // Blutfleck: zieht nur in Stoff ein, mit dunklerem Saum; auf Haut und Stahl bleibt es ein Schmierfilm
          float r=a.w*mix(.42,1.,stoff),dd=length(l*vec3(1.,l.y<0.?.62:1.2,1.))+(n1-.5)*r*.5+(n3-.5)*r*.45;float fl=1.-smoothstep(r*.72,r,dd);gBlut=max(gBlut,fl*mix(.93,.80,stoff));saum=max(saum,stoff*smoothstep(r*.66,r*.86,dd)*(1.-smoothstep(r*.86,r*1.0,dd)));
          // Rinnsale: laufen nach unten, schlängeln sich, vorn sitzt ein dicker Tropfen
          for(int k=0;k<4;k++){float o=float(k);if(hl<.001&&k>1)break;float sitz=hl<.001?0.:(o-1.5)*.55;vec3 s=d-c.xyz*sitz;float dy=-s.y,z=b.x*(k==1?1.:k==2?.78:k==0?.52:.36)*mix(1.,.55,stoff),sl=sin(dy*31.+o*2.3+a.x*40.)*.0055+sin(dy*13.+o*4.1)*.009,hz=length(s.xz+normalize(vec2(e.z,-e.x)+1e-4)*sl*smoothstep(.0,.05,dy)),w=b.y*(k==1?1.:.7)*(1.-.38*smoothstep(0.,z,dy));
            float bahn=(1.-smoothstep(w*.55,w*(.95+.5*stoff),hz))*smoothstep(-.004,.004,dy)*(1.-smoothstep(z-.004,z+.004,dy));float tro=1.-smoothstep(w*.7,w*1.25,length(vec2(hz,(dy-z)*.75)));bahn=max(bahn,tro*step(.02,z));gBlut=max(gBlut,bahn);nass=max(nass,bahn*(1.-stoff*.6));gH+=.0014*bahn*(1.-stoff);}
        }
        nass=max(nass,wand);vec3 frisch=mix(vec3(.30,.004,.006),vec3(.17,.002,.004),n3),alt=vec3(.13,.004,.006),grund=surfaceAlbedo;
        // Stoff: getränkt, Gewebe bleibt sichtbar. Haut und Stahl: deckender Film
        vec3 imStoff=grund*vec3(.27,.018,.018)+vec3(.085,.0015,.003);vec3 film=mix(frisch,alt,.25*n1);
        surfaceAlbedo=mix(grund,mix(film,imStoff,stoff*(1.-nass)),smoothstep(.05,.45,gBlut));surfaceAlbedo=mix(surfaceAlbedo,surfaceAlbedo*vec3(.55,.5,.5),saum*.8*step(.02,gBlut));
        // Wundrand: Haut geschwollen und gerötet, Stoff aufgerissen, Stahl blank gebogen
        vec3 lippe=haut*vec3(.62,.13,.10)+stoff*(grund*.45+vec3(.05,.0,.0))+stahl*vec3(.62,.66,.72);surfaceAlbedo=mix(surfaceAlbedo,lippe,rand*mix(.85,.92,stahl)*(1.-gBlut*.45));
        // Tiefe: nasses Fleisch mit Fasern, innen fast schwarz
        float faser=bn(vRuhe*vec3(260.,90.,260.));vec3 fleisch=mix(vec3(.46,.035,.030),vec3(.26,.012,.014),faser);surfaceAlbedo=mix(surfaceAlbedo,fleisch,wand);surfaceAlbedo=mix(surfaceAlbedo,vec3(.030,.001,.002),gLoch);
        surfaceAlbedo=mix(surfaceAlbedo,vec3(.05,.055,.07),smoothstep(.05,.45,gRitz)*.85);surfaceAlbedo=mix(surfaceAlbedo,vec3(.93,.95,1.),smoothstep(.6,.95,gRitz));gNass=max(gNass,nass);gStoff=stoff*(1.-gAb);}`,
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS:'\n#ifdef LOOK\nmetallicRoughness.rg=gMR;\n#endif\nfloat bl=smoothstep(.1,.5,gBlut);metallicRoughness.r=mix(metallicRoughness.r,0.,max(bl,gNass)*.95);metallicRoughness.g=mix(metallicRoughness.g,mix(.24,.62,gStoff*(1.-gNass)),bl);metallicRoughness.g=mix(metallicRoughness.g,.10,gNass*.9);metallicRoughness.g=mix(metallicRoughness.g,.18,gRitz);',
      // Erhabene Ränder, tiefe Spalten und dickes Blut verändern auch das Licht
      CUSTOM_FRAGMENT_BEFORE_LIGHTS:'if(blutN>.5){vec3 pX=dFdx(vPositionW),pY=dFdy(vPositionW);float hX=dFdx(gH),hY=dFdy(gH);vec3 r1=cross(pY,normalW),r2=cross(normalW,pX);float de=dot(pX,r1);normalW=normalize(abs(de)*normalW-sign(de)*(hX*r1+hY*r2)*1.4);}'};}
  }
  const p=new Blood(material);
  p.set=(i,{pos,soak=0,drip=0,width=0,hole=0,art=0,line=[0,0,0],n=[0,0,1]})=>{p.wa.set([...pos,soak],i*4);p.wb.set([drip,width,hole,art],i*4);p.wc.set([...line,0],i*4);p.wd.set([...n,0],i*4);p.n=Math.max(p.n,i+1);};
  // Farbe (linear), Metall und Rauheit eines Körperteils
  p.farbe=(k,f,me,ro)=>{p.lf.set([...f,1],k*4);p.lm.set([me,ro],k*2);};
  // Schnittebene k: richtung 1 = Körper (jenseits weg), -1 = abgetrenntes Teil
  p.schnitt=(k,e,r)=>{p.sa.set([...e.C,e.R],k*4);p.sb.set([...e.D,e.S*(r>0?1:2)],k*4);p.sn=Math.max(p.sn,k+1);};
  p.clear=()=>{p.n=0;p.sn=0;for(const k of 'abcd')p['w'+k].fill(0);};
  p.MAX=MAX;return p;
}

// Fliegende Tropfen und Flecken am Boden
export function createBloodFx(B,scene,shadow){
  const wet=new B.PBRMaterial('blutstropfen',scene);wet.albedoColor=new B.Color3(.55,.015,.015);wet.metallic=0;wet.roughness=.4;wet.emissiveColor=new B.Color3(.035,.001,.001);
  const N=220,drop=B.MeshBuilder.CreateSphere('tropfen',{diameter:1,segments:4},scene);drop.material=wet;drop.isPickable=false;drop.alwaysSelectAsActiveMesh=true;
  const dm=new Float32Array(N*16);drop.thinInstanceSetBuffer('matrix',dm,16,false);
  // Nur fliegende Tropfen zeichnen. Shader vorab übersetzen, damit der erste Treffer nicht ruckelt.
  wet.forceCompilationAsync(drop,{useInstances:true}).catch(()=>{});drop.isVisible=false;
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
  const M=320,groups=[0,1,2,3].map(k=>{const m=new B.Mesh('fleck'+k,scene),u=(k%2)*.5,v=1-(k>>1)*.5,vd=new B.VertexData();vd.positions=[-1,0,-1,1,0,-1,1,0,1,-1,0,1];vd.normals=[0,1,0,0,1,0,0,1,0,0,1,0];vd.uvs=[u+.004,v-.004,u+.496,v-.004,u+.496,v-.496,u+.004,v-.496];vd.indices=[0,2,1,0,3,2];vd.applyToMesh(m);m.material=sm;m.isPickable=false;m.receiveShadows=true;m.alwaysSelectAsActiveMesh=true;const b=new Float32Array(M/4*16);m.thinInstanceSetBuffer('matrix',b,16,false);return {m,b,i:0,s:[]};});
  const put=(q,i)=>{const e=q.s[i],c=Math.cos(e.a)*e.r,s=Math.sin(e.a)*e.r;q.b.set([c,0,-s*e.e,0,0,1,0,0,s,0,c*e.e,0,e.x,.004+.0004*(i%20),e.z,1],i*16);};
  const splat=(x,z,rad,grow=0)=>{const q=groups[Math.random()*4|0],i=q.i++%(M/4);q.s[i]={x,z,r:grow?rad*.3:rad,to:rad,a:Math.random()*6.28,e:.7+Math.random()*.5,v:grow};put(q,i);q.d=true;return q.s[i];};
  const D=[];let next=0;
  const spray=(at,dir,n,speed,spread=.5,size=1)=>{for(let k=0;k<n;k++){const v=mul(norm(add(dir,[(Math.random()-.5)*2*spread,(Math.random()-.35)*1.6*spread,(Math.random()-.5)*2*spread])),speed*(.25+Math.random()*.9));D[next++%N]={p:at.slice(),v,s:(.004+Math.random()**2*.0105)*size,on:true};}};
  return {spray,splat,update(dt){
      let k=0;for(let i=0;i<N;i++){const d=D[i];if(!d||!d.on)continue;
        d.v[1]-=9.81*dt;d.p=mad(d.p,d.v,dt);if(d.p[1]<.008){d.on=false;splat(d.p[0],d.p[2],d.s*(3.2+Math.random()*3.5));}
        const sp=len(d.v),y=mul(d.v,1/(sp||1)),x=norm(cross(y,Math.abs(y[1])>.9?[1,0,0]:[0,1,0])),z=cross(x,y),l=d.s*(1+Math.min(3.2,sp*.55));dm.set([...mul(x,d.s),0,...mul(y,l),0,...mul(z,d.s),0,...d.p,1],k++*16);}
      drop.isVisible=k>0;if(k){drop.thinInstanceCount=k;drop.thinInstanceBufferUpdated('matrix');}
      for(const q of groups){q.s.forEach((e,i)=>{if(e.v&&e.r<e.to){e.r=Math.min(e.to,e.r+e.v*dt*(1.05-e.r/e.to));put(q,i);q.d=true;}});if(q.d){q.m.thinInstanceBufferUpdated('matrix');q.d=false;}}},
    clear(){D.length=0;for(const q of groups){q.s.length=0;q.b.fill(0);q.i=0;q.d=true;}}};
}
