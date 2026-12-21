export function recordContactWound(wounds,{id,kind,contact,origin,power},limit=24){
 if(!contact||power<=0)return wounds;
 if(!Number.isInteger(limit)||limit<1)throw new RangeError('Invalid limit');
 if(wounds.some(w=>w.id===id))return wounds;
 const point=Object.fromEntries(['x','y','z'].map(k=>[k,contact.point[k]-(origin[k]??0)]));
 if(!Object.values(point).every(Number.isFinite))throw new RangeError('Invalid contact');
 return [...wounds,{id,kind,region:contact.region,point,intensity:Math.min(1,power/30),aspect:kind==='cut'?4:1}].slice(-limit);
}
