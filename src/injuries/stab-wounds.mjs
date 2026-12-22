// Regeln für Stichwunden. Reine Logik ohne Grafik.
// Grundlage: F. Lurz, "The Dubious Quick Kill" – Stiche stoppen selten sofort; Blutverlust entscheidet.
// Die Zeiten sind fürs Spiel stark gerafft.
export const ZONES=Object.freeze({
  kopf:  {loss:100,bleed:0,  shock:1,  text:'Kopf'},
  hals:  {loss:26, bleed:9,  shock:.9, text:'Hals'},
  brust: {loss:20, bleed:1.3,shock:.7, text:'Brust'},
  bauch: {loss:16, bleed:1.1,shock:.75,text:'Bauch'},
  armR:  {loss:7,  bleed:.5, shock:.4, text:'Schwertarm'},
  armL:  {loss:7,  bleed:.5, shock:.4, text:'linker Arm'},
  beinR: {loss:10, bleed:.8, shock:.5, text:'rechtes Bein'},
  beinL: {loss:10, bleed:.8, shock:.5, text:'linkes Bein'}});
export const isZone=z=>Object.hasOwn(ZONES,z);
export function createBody(){return {blood:100,shock:0,wounds:[],down:false,cause:null};}
export function addStab(body,zone,depth=1){
  if(!isZone(zone))throw new RangeError('Unbekannte Zone');
  if(!Number.isFinite(depth)||depth<0||depth>1)throw new RangeError('Ungültige Tiefe');
  if(body.down||depth===0)return body;
  const z=ZONES[zone],blood=Math.max(0,body.blood-z.loss*depth);
  return {...body,blood,shock:Math.min(1,body.shock+z.shock*depth),wounds:[...body.wounds,{zone,depth,bleed:z.bleed*depth,age:0}],
    down:blood===0,cause:blood===0?zone:null};
}
export function tickBody(body,dt,effort=0){
  if(body.down)return body;
  let out=0;
  const wounds=body.wounds.map(w=>{out+=w.bleed*(1+effort*.6)*dt;return {...w,age:w.age+dt,bleed:w.zone==='hals'?w.bleed:w.bleed*Math.exp(-dt/16)};});
  const blood=Math.max(0,body.blood-out);
  return {...body,blood,wounds,shock:Math.max(0,body.shock-dt*.55),down:blood===0,cause:blood===0?(wounds.reduce((a,b)=>b.bleed>a.bleed?b:a,wounds[0])?.zone??null):null};
}
const sum=(b,z)=>b.wounds.reduce((s,w)=>s+(w.zone===z?w.depth:0),0);
// Folgen der Wunden, alle Werte 0..1
export function effects(b){
  const legL=Math.min(1,sum(b,'beinL')*.55),legR=Math.min(1,sum(b,'beinR')*.55),armL=Math.min(1,sum(b,'armL')*.6),armR=Math.min(1,sum(b,'armR')*.45);
  const lung=Math.min(1,sum(b,'brust')*.5),gut=Math.min(1,sum(b,'bauch')*.5),throat=Math.min(1,sum(b,'hals'));
  const weak=Math.min(1,Math.max(0,(62-b.blood)/52));
  return {legL,legR,armL,armR,lung,gut,throat,weak,
    speed:Math.max(.22,1-.45*Math.max(legL,legR)-.25*Math.min(legL,legR)-.12*gut-.3*weak),
    breath:Math.max(.25,1-.85*lung-.3*weak),
    handling:Math.max(.45,1-.3*armR-.15*armL-.15*gut-.25*weak),
    oneHanded:armL>=.5,kneel:legL>=.5&&legR>=.5};
}
// Rüstung: Platte lässt den Stich abgleiten, außer eine Lücke liegt offen (Achsel, Visier, Schritt, Kniekehle).
export function resolveStab({plate,open,roll}){
  if(!plate)return 'wunde';
  return roll<(open?.92:.42)?'wunde':'platte';
}
