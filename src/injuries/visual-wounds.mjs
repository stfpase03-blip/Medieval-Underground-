// Renderer-independent cosmetic wound descriptors in mesh-local UV coordinates.
export function createVisualWound({id,meshId,kind,u,v,angle=0,intensity=0.5}) {
 if(typeof id!=='string'||!id||typeof meshId!=='string'||!meshId||!['cut','thrust','blunt'].includes(kind)||![u,v,angle,intensity].every(Number.isFinite)||u<0||u>1||v<0||v>1||intensity<0||intensity>1)throw new RangeError('Invalid visual wound');
 return Object.freeze({id,meshId,kind,u,v,angle, intensity,aspect:kind==='cut'?4:1});
}
export function addVisualWound(wounds,wound,limit=24){if(!Number.isInteger(limit)||limit<1)throw new RangeError('Invalid limit');if(wounds.some(w=>w.id===wound.id))return wounds;return [...wounds,wound].slice(-limit);}
