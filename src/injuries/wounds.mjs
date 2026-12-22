// Verletzungen je nach Körperstelle und Art des Treffers. Reine Logik ohne Grafik.
// stich = tiefer Kanal, schnitt = offene Wunde quer zur Klinge, prellung = stumpf durch die Rüstung.
// Grundlage: Berichte über echte Duelle (F. Lurz): selten sofort tot, Blutverlust und Gelenke entscheiden. Zeiten gerafft.
const z=(text,s,c,x={})=>Object.freeze({text,stich:s,schnitt:c,...x}); // [Blutverlust, Blutung je Sekunde, Schock]
export const ZONES=Object.freeze({
  kopf:z('Kopf',[100,0,1],[17,1.5,.95]), hals:z('Hals',[27,9,.95],[24,8,.95]),
  brust:z('Brust',[21,1.4,.75],[14,1.2,.55]), bauch:z('Bauch',[17,1.2,.85],[16,1.6,.75]),
  schulterL:z('linke Schulter',[9,.7,.5],[9,.9,.5]), schulterR:z('rechte Schulter',[9,.7,.5],[9,.9,.5]),
  oberarmL:z('linker Oberarm',[7,.6,.4],[8,.9,.45]), oberarmR:z('Schwertarm',[7,.6,.4],[8,.9,.45]),
  unterarmL:z('linker Unterarm',[6,.6,.4],[7,.9,.45]), unterarmR:z('Schwerthand',[6,.6,.5],[7,.9,.55]),
  schenkelL:z('linker Oberschenkel',[12,1.3,.55],[11,1.5,.5]), schenkelR:z('rechter Oberschenkel',[12,1.3,.55],[11,1.5,.5]),
  wadeL:z('linkes Schienbein',[7,.6,.55],[7,.8,.55]), wadeR:z('rechtes Schienbein',[7,.6,.55],[7,.8,.55])});
export const isZone=q=>Object.hasOwn(ZONES,q);
export const createBody=()=>({blood:100,shock:0,wounds:[],down:false,disarmed:false,cause:null});
const sum=(b,...q)=>b.wounds.reduce((s,w)=>s+(q.includes(w.zone)?w.depth*(w.kind==='prellung'?.3:1):0),0);
export function addWound(b,zone,kind,depth=1,faktor=1){
  if(!isZone(zone))throw new RangeError('Unbekannte Zone: '+zone);
  if(!['stich','schnitt','prellung'].includes(kind))throw new RangeError('Unbekannte Art: '+kind);
  if(!Number.isFinite(depth)||depth<0||depth>1)throw new RangeError('Ungültige Tiefe');
  if(b.down||depth===0)return b;
  const v0=kind==='prellung'?[3,0,.55]:ZONES[zone][kind],v=[v0[0]*faktor,v0[1]*faktor,v0[2]],blood=Math.max(0,b.blood-v[0]*depth*(zone==='kopf'&&kind==='stich'?1/Math.max(.5,depth):.82));
  const n={...b,blood,shock:Math.min(1,b.shock+v[2]*depth),wounds:[...b.wounds,{zone,kind,depth,bleed:v[1]*depth,age:0}]};
  if(blood===0)return {...n,down:true,cause:zone};
  if(!b.disarmed&&effects(n).grip<.3)n.disarmed=true;
  return n;
}
// Verband zwischen zwei Wellen: Blut zurück, Wunden bluten nicht mehr und behindern weniger
export const verbinden=(b,blut=35,rest=.45)=>b.down?b:{...b,blood:Math.min(100,b.blood+blut),wounds:b.wounds.map(w=>({...w,bleed:0,depth:w.depth*rest})).filter(w=>w.depth>.08)};
export function tickBody(b,dt,effort=0){
  if(b.down)return b;let out=0;
  const wounds=b.wounds.map(w=>{out+=w.bleed*(1+effort*.6)*dt;return {...w,age:w.age+dt,bleed:w.zone==='hals'?w.bleed:w.bleed*Math.exp(-dt/15)};});
  const blood=Math.max(0,b.blood-out),down=blood===0;
  return {...b,blood,wounds,shock:Math.max(0,b.shock-dt*.5),down,cause:down?(wounds.reduce((a,w)=>w.bleed>a.bleed?w:a,wounds[0])?.zone??null):null};
}
export function effects(b){
  const c=Math.min,legL=c(1,sum(b,'schenkelL')*.55+sum(b,'wadeL')*.45),legR=c(1,sum(b,'schenkelR')*.55+sum(b,'wadeR')*.45);
  const armL=c(1,sum(b,'oberarmL','unterarmL')*.65+sum(b,'schulterL')*.45),armR=c(1,sum(b,'oberarmR','unterarmR')*.36+sum(b,'schulterR')*.3);
  const lung=c(1,sum(b,'brust')*.5),gut=c(1,sum(b,'bauch')*.5),throat=c(1,sum(b,'hals')),head=c(1,sum(b,'kopf')*.6),weak=c(1,Math.max(0,(62-b.blood)/52));
  return {legL,legR,armL,armR,lung,gut,throat,head,weak,
    speed:Math.max(.25,1-.45*Math.max(legL,legR)-.25*c(legL,legR)-.12*gut-.28*weak),
    breath:Math.max(.25,1-.6*lung-.3*weak),
    handling:Math.max(.6,1-.3*armR-.1*gut-.2*weak-.08*head),
    grip:1-sum(b,'unterarmR')*.42-sum(b,'oberarmR')*.26-sum(b,'schulterR')*.16,
    kneel:legL>=.5&&legR>=.5};
}
// Schutz: Platte gegen Kettenhemd/Stoff. Ergebnis: {kind, depth} oder {kind:'platte'}
const GAP={kopf:.2,hals:.5,brust:.22,bauch:.4,schulterL:.3,schulterR:.3,oberarmL:.3,oberarmR:.3,unterarmL:.34,unterarmR:.34,schenkelL:.42,schenkelR:.42,wadeL:.25,wadeR:.25};
export function resolveHit({plate,zone,kind,depth,open,roll,heavy=false}){
  if(plate){
    const p=GAP[zone]+(open?.38:0)+(kind==='stich'?.12:-.06);
    if(roll<p)return {kind,depth:Math.min(1,depth*(kind==='stich'?1:.8)),gap:true};
    return {kind:'platte',bruise:heavy||kind==='schnitt'&&['kopf','unterarmR','unterarmL','wadeL','wadeR'].includes(zone)?.6:.3};
  }
  // Kettenhaube und Kettenärmel bremsen Schnitte, dicker Stoff etwas
  if(kind==='schnitt'){const mail=zone==='kopf'||zone.startsWith('unterarm');return {kind,depth:Math.min(1,depth*(mail?.62:.85))};}
  return {kind,depth};
}
// ---------- Abtrennen ----------
// Reicht der Hieb, um das Glied zu durchtrennen? Stoff und Kette: ein schwerer Hieb oder zwei gute Treffer. Platte: mehrere schwere Treffer.
export function trennt(b,{zone,kind,depth,heavy=false,plate=false}){const q=zone.replace(/[LR]$/,'');if(kind!=='schnitt'||!['schenkel','wade','oberarm','unterarm'].includes(q))return null;
  const S=zone.slice(-1),bein=q==='schenkel'||q==='wade',teile=bein?['schenkel'+S,'wade'+S]:['oberarm'+S,'unterarm'+S],vor=b.wounds.reduce((s,w)=>s+(teile.includes(w.zone)&&w.kind==='schnitt'?w.depth:0),0),summe=vor+depth;
  if(plate?heavy&&summe>=1.45:heavy&&depth>=.25||summe>=.65)return (bein?'bein':'arm')+S;return null;}
export const side=q=>q.endsWith('L')?'L':q.endsWith('R')?'R':null;
export const part=q=>q.replace(/[LR]$/,'');
