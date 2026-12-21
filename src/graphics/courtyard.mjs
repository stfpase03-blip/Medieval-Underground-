export function buildCourtyard(B,scene){
 const stone=new B.StandardMaterial('courtyard-stone',scene);stone.diffuseColor=new B.Color3(.39,.38,.35);
 const dark=new B.StandardMaterial('courtyard-dark',scene);dark.diffuseColor=new B.Color3(.24,.23,.21);
 function box(name,x,y,z,w,h,d,mat=stone){const m=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);m.position.set(x,y,z);m.material=mat;m.isPickable=false;return m;}
 for(const side of [-1,1]){
 box('side-wall',side*9,2,0,1,4,19);
 box('rear-wall',0,2,side*9,17,4,1);
 for(let i=-8;i<=8;i+=2){box('merlon',side*9,4.35,i,1.1,.7,.85);box('merlon',i,4.35,side*9,.85,.7,1.1);}
 for(const z of [-9,9]){box('tower',side*9,3,z,2.4,6,2.4);box('tower-cap',side*9,6,z,2.7,.35,2.7,dark);}
 }
}
