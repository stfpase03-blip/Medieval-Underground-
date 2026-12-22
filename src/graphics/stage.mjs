// Arena: fotografierter Burghof als Rundumbild mit echtem Boden, Sonne und Schatten.
const SUN=[Math.cos(.62),0,Math.sin(.62)];
export function createStage(B,canvas,base='./assets/'){
  const engine=new B.Engine(canvas,true,{stencil:false,powerPreference:'high-performance',audioEngine:false},false);
  engine.setHardwareScalingLevel(1/Math.min(globalThis.devicePixelRatio||1,2));
  const scene=new B.Scene(engine);scene.useRightHandedSystem=true;scene.skipPointerMovePicking=true;scene.clearColor=new B.Color4(.4,.5,.65,1);
  const camera=new B.FreeCamera('kamera',new B.Vector3(0,1.5,5),scene);camera.minZ=.08;camera.maxZ=120;camera.fov=.72;
  const env=new B.HDRCubeTexture(base+'arena/light.hdr',scene,128,false,true,false,true);scene.environmentTexture=env;scene.environmentIntensity=1.05;
  const ip=scene.imageProcessingConfiguration;ip.toneMappingEnabled=true;ip.toneMappingType=1;ip.exposure=1.18;ip.contrast=1.12;
  const sun=new B.DirectionalLight('sonne',new B.Vector3(-SUN[0]*.73,-.68,-SUN[2]*.73),scene);sun.intensity=4.2;sun.diffuse=new B.Color3(1,.945,.86);sun.autoUpdateExtends=false;sun.autoCalcShadowZBounds=false;
  sun.orthoLeft=-3.4;sun.orthoRight=3.4;sun.orthoBottom=-3.4;sun.orthoTop=3.4;sun.shadowMinZ=1;sun.shadowMaxZ=24;
  const shadow=new B.ShadowGenerator(1536,sun);shadow.usePercentageCloserFiltering=true;shadow.filteringQuality=B.ShadowGenerator.QUALITY_MEDIUM;shadow.bias=.004;shadow.normalBias=0;shadow.darkness=.08;
  // Himmel und Mauern
  B.Effect.ShadersStore.hofVertexShader='precision highp float;attribute vec3 position;uniform mat4 world,viewProjection;varying vec3 vP;void main(){vec4 w=world*vec4(position,1.);vP=w.xyz;gl_Position=viewProjection*w;}';
  B.Effect.ShadersStore.hofFragmentShader=`precision highp float;varying vec3 vP;uniform vec3 auge;uniform sampler2D bild;
   void main(){vec3 d=normalize(vP-auge);const float H=1.75,R=17.;vec3 c=vec3(0.,H,0.);vec3 o=auge-c;float b=dot(o,d),t=-b+sqrt(max(0.,b*b-dot(o,o)+R*R));if(d.y<0.){float g=-auge.y/d.y;t=min(t,g);}
   vec3 q=normalize(o+d*t);float w=atan(q.z,q.x);vec2 uv=vec2(w/6.2831853+.5,acos(clamp(q.y,-1.,1.))/3.14159265);uv.y=1.-uv.y;
   vec3 k=textureLod(bild,uv,0.).rgb;k=mix(k,vec3(.66,.68,.7),.1);gl_FragColor=vec4(k,1.);}`;
  const dome=B.MeshBuilder.CreateSphere('hof',{diameter:90,segments:24,sideOrientation:B.Mesh.BACKSIDE},scene),dmMat=new B.ShaderMaterial('hof',scene,'hof',{attributes:['position'],uniforms:['world','viewProjection','auge'],samplers:['bild']});
  const sky=new B.Texture(base+'arena/sky.jpg',scene,false,true,B.Texture.LINEAR_LINEAR);dmMat.setTexture('bild',sky);dmMat.backFaceCulling=false;dome.material=dmMat;dome.isPickable=false;dome.infiniteDistance=false;
  // Boden, am Rand weich ins Bild übergehend
  const ground=new B.Mesh('boden',scene),P=[],N=[],U=[],C=[],I=[],rings=[0,2,4,5.5,7,9,11,13],S=48;
  rings.forEach((r,i)=>{for(let s=0;s<=S;s++){const a=s/S*Math.PI*2;P.push(Math.cos(a)*r,0,Math.sin(a)*r);N.push(0,1,0);U.push(Math.cos(a)*r/2.6,Math.sin(a)*r/2.6);const al=r<=5.5?1:Math.max(0,1-(r-5.5)/7.5);C.push(1,1,1,al);if(i<rings.length-1&&s<S){const k=i*(S+1)+s;I.push(k,k+S+1,k+1,k+1,k+S+1,k+S+2);}}});
  const vd=new B.VertexData();Object.assign(vd,{positions:P,normals:N,uvs:U,colors:C,indices:I});vd.applyToMesh(ground);ground.hasVertexAlpha=true;ground.receiveShadows=true;ground.isPickable=false;
  const gm=new B.PBRMaterial('boden',scene);gm.albedoTexture=new B.Texture(base+'arena/dirt.jpg',scene);gm.bumpTexture=new B.Texture(base+'arena/dirt_n.jpg',scene);gm.bumpTexture.level=1.1;gm.metallic=0;gm.roughness=.96;gm.albedoColor=new B.Color3(.74,.90,1.12);gm.backFaceCulling=false;gm.albedoTexture.anisotropicFilteringLevel=8;ground.material=gm;ground.alphaIndex=0;
  return {engine,scene,camera,sun,shadow,dome,ground,dmMat,gm,
    async props(){const r=await B.SceneLoader.ImportMeshAsync('',base+'models/','barrel.glb',scene);const root=r.meshes[0];const spots=[[6.6,-5.4,.3],[7.4,-4.9,1.9],[-6.9,5.6,.8]];
      spots.forEach(([x,z,a],i)=>{const n=i?root.instantiateHierarchy(null):root;n.rotationQuaternion=null;n.rotation.y=a;n.position.set(x,0,z);});
      for(const [x,z] of spots){const b=B.MeshBuilder.CreateDisc('fassschatten',{radius:.55,tessellation:24},scene);b.rotation.x=-Math.PI/2;b.position.set(x-SUN[0]*.25,.006,z-SUN[2]*.25);const m=new B.StandardMaterial('fs',scene);m.diffuseColor=m.specularColor=B.Color3.Black();m.alpha=.42;m.backFaceCulling=false;b.material=m;}},
    frame(cx,cz){dmMat.setVector3('auge',camera.position);sun.position.set(cx+SUN[0]*8.8,8.2,cz+SUN[2]*8.8);}};
}
