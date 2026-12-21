// Static mesh decals. Animated skin attachment requires a separate adapter.
export function createWoundRenderer(B,scene,{limit=24}={}){
 if(!Number.isInteger(limit)||limit<1)throw new RangeError('Invalid decal limit');
 const material=new B.StandardMaterial('wound-mark',scene);
 material.diffuseColor=new B.Color3(.24,.055,.045);
 material.specularColor=new B.Color3(0,0,0);
 material.zOffset=-2;
 const marks=new Map();
 function remove(id){const mesh=marks.get(id);if(mesh){mesh.dispose();marks.delete(id);}}
 function add({id,kind,mesh,point,normal,intensity=.5}){
 if(marks.has(id))return marks.get(id);
 if(!mesh||!point||!normal||!Number.isFinite(intensity))throw new RangeError('Invalid decal');
 const scale=.035+.065*Math.max(0,Math.min(1,intensity));
 const decal=B.MeshBuilder.CreateDecal('wound-'+id,mesh,{position:point,normal,size:new B.Vector3(scale*(kind==='cut'?4:1),scale,.08),cullBackFaces:true,localMode:true});
 decal.material=material;decal.isPickable=false;
 marks.set(id,decal);
 while(marks.size>limit)remove(marks.keys().next().value);
 return decal;
 }
 return {add,remove,clear(){for(const id of marks.keys())remove(id);},dispose(){for(const id of marks.keys())remove(id);material.dispose();},get count(){return marks.size;}};
}
