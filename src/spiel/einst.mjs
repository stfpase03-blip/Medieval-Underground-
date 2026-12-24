// Einstellungen wie in Fighting Underground: Werte, Speichern, Benachrichtigung
const lager={get(k){try{return globalThis.localStorage?.getItem(k)??null;}catch{return null;}},set(k,v){try{globalThis.localStorage?.setItem(k,v);}catch{}}};
export const lies=(k,sonst)=>{try{return JSON.parse(lager.get(k))??sonst;}catch{return sonst;}},schreib=(k,v)=>lager.set(k,JSON.stringify(v));
const STD={vol:.9,volOn:1,fx:1,fxOn:1,amb:.7,ambOn:1,q:'hoch',shake:1,stop:0,ks:1,ko:1,diff:1,blut:2,ab:1,tempo:1.28};
export const QS={niedrig:{pr:1,sh:0},mittel:{pr:2,sh:1024},hoch:{pr:2.5,sh:1536}};
export const E={...STD,...(e=>{if(e&&e.tempo===undefined)delete e.stop;return e;})(lies('mu-einst',{}))};if(!QS[E.q])E.q='hoch';
export const blutMenge=()=>[0,.5,1,1.8][E.blut]??1;
const L=[];export const beiAenderung=f=>{L.push(f);f(null);};
export function setze(k,v){E[k]=v;schreib('mu-einst',E);for(const f of L)f(k);}
