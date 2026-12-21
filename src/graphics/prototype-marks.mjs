export function createPrototypeMarks(B,scene,root,limit=24){
 const material=new B.StandardMaterial(root.name+'-hit-mark',scene);
 material.diffuseColor=new B.Color3(.28,.06,.045);
 const marks=[];
 function add(contact,origin,kind){
 const mesh=B.MeshBuilder.CreateSphere(root.name+'-mark',{diameter:1,segments:6},scene);
 mesh.parent=root;mesh.position.set(contact.point.x-origin.x,contact.point.y,contact.point.z-origin.z);
 mesh.scaling.set(kind==='cut'?.16:.045,.035,.045);mesh.material=material;mesh.isPickable=false;
 marks.push(mesh);if(marks.length>limit)marks.shift().dispose();
 }
 return {add,dispose(){for(const mesh of marks)mesh.dispose();marks.length=0;material.dispose();}};
}
