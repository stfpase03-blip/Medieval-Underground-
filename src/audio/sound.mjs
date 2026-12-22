// Ton: geschichtete Aufnahmen mit Raumhall, Richtung, Stimmen je Kämpfer, Atem, Herzschlag, Umgebung und Trommeln.
const SATZ={klirr:8,bruch:3,ruestung:5,kratzen:3,hieb:6,wucht:3,schnitt:6,stich:5,raus:4,knochen:3,dumpf:3,spritz:4,tropf:3,schritt:6,eisen:6,schleifen:1,stoff:3,rassel:3,sturz:3,eisensturz:3,schwertfall:3,ziehen:1,herz:1,
  k_anstr:5,r_anstr:5,k_schmerz:6,r_schmerz:6,k_schwer:3,r_schwer:3,k_tod:3,r_tod:3,k_gurgel:3,r_gurgel:3,k_atem:4,r_atem:4,k_husten:1,r_husten:1};
const EINZEL=['umgebung','musik_trommel','ende_sieg','ende_tod'];
export function createSound(base='./assets/sound/'){
  const paket=fetch(base+'toene.json').then(r=>r.json()).catch(()=>({}));
  let mx={vol:.9,volOn:1,fx:1,fxOn:1,amb:.7,ambOn:1},fxg,ambg,ac=null,master,trocken,hall,musik,mg,muted=false,amb=null;const buf={},zuletzt={},stimme={r:0,k:0},laeuft={};
  const wahl=s=>{const n=SATZ[s];let i=1+Math.random()*n|0;if(n>1&&i===zuletzt[s])i=i%n+1;zuletzt[s]=i;return s+i;};
  const play=(name,{g=1,r=1,pan=0,at=0,raum=.25,tief=0}={})=>{const b=buf[name];if(!ac||!b||muted)return null;const s=ac.createBufferSource(),v=ac.createGain(),p=ac.createStereoPanner(),h=ac.createGain();s.buffer=b;s.playbackRate.value=r;v.gain.value=g;p.pan.value=Math.max(-.7,Math.min(.7,pan));h.gain.value=raum;let q=s;if(tief){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=tief;s.connect(f);q=f;}q.connect(v).connect(p);p.connect(trocken);p.connect(h).connect(hall);s.start(ac.currentTime+at);return s;};
  const z=(a=.94,b=1.06)=>a+Math.random()*(b-a),v=(s,o={})=>play(wahl(s),{r:z(),...o,g:(o.g??1)*z(.88,1.08)});
  // Eine Stimme je Kämpfer: Wichtiges unterbricht Unwichtiges
  const sag=(wer,art,rang,o)=>{const t=ac?.currentTime??0,l=laeuft[wer];if(l&&l.bis>t){if(l.rang>=rang)return;try{l.g.stop(t+.03);}catch{}}const n=wahl(wer+'_'+art),s=play(n,{raum:.3,...o,r:z(.96,1.04)});if(s)laeuft[wer]={g:s,rang,bis:t+(o?.at??0)+buf[n].duration*.85};};
  const W=p=>p?'r':'k';
  let musikZ=0;const pegel=()=>{if(!ac)return;const t=ac.currentTime;master.gain.setTargetAtTime(mx.volOn?mx.vol*1.28:0,t,.05);fxg.gain.setTargetAtTime(mx.fxOn?mx.fx:0,t,.05);ambg.gain.setTargetAtTime(mx.ambOn?mx.amb*1.4:0,t,.05);};
  return {get bereit(){return !!buf.klirr1;},get anzahl(){return Object.keys(buf).length;},
    async start(){if(ac){ac.resume();return;}const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;ac=new C();ac.resume();
      const k=ac.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;k.attack.value=.002;k.release.value=.16;master=ac.createGain();trocken=ac.createGain();trocken.connect(k);fxg=ac.createGain();ambg=ac.createGain();k.connect(fxg).connect(master);ambg.connect(master);master.connect(ac.destination);pegel();
      hall=ac.createConvolver();const n=ac.sampleRate*1.1|0,ir=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let y=0;for(let i=0;i<n;i++){const t=i/ac.sampleRate;y+=.38*((Math.random()*2-1)-y);d[i]=y*Math.exp(-t/.17)*(t<.012?0:1)*.55;}for(const [t,a] of [[.021,.5],[.034,.38],[.047,.42],[.071,.26],[.103,.2]])d[(t+c*.004)*ac.sampleRate|0]+=a*(c?-1:1);}hall.normalize=true;hall.buffer=ir;const hg=ac.createGain();hg.gain.value=.75;hall.connect(hg).connect(k);
      mg=ac.createGain();mg.gain.value=0;mg.connect(ambg);mg.gain.value=musikZ;
      const namen=[...Object.entries(SATZ).flatMap(([s,n])=>Array.from({length:n},(_,i)=>s+(i+1))),...EINZEL];
      const alle=await paket,lade=async q=>{try{const r=atob(alle[q]),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);const a=u.buffer;buf[q]=await new Promise((ok,no)=>ac.decodeAudioData(a,ok,no));}catch{}};
      await Promise.all(namen.slice(0,60).map(lade));await Promise.all(namen.slice(60).map(lade));
      if(buf.umgebung){amb=ac.createBufferSource();amb.buffer=buf.umgebung;amb.loop=true;amb.loopEnd=Math.min(24,buf.umgebung.duration);const g=ac.createGain();g.gain.value=.55;amb.connect(g).connect(ambg);amb.start();}
      if(buf.musik_trommel){musik=ac.createBufferSource();musik.buffer=buf.musik_trommel;musik.loop=true;musik.loopEnd=Math.min(10,buf.musik_trommel.duration);musik.connect(mg);musik.start();}},
    mix(e){mx=e;pegel();},klick(){v('stoff',{g:.9,raum:0});play('ruestung1',{g:.16,r:1.7,raum:.1});},pause(p){if(ac)p?ac.suspend():ac.resume();},
    trommeln(x){musikZ=x;if(mg)mg.gain.setTargetAtTime(x,ac.currentTime,.8);},
    los(){v('ziehen',{g:.8,pan:-.3});play('ziehen1',{g:.7,pan:.35,at:.22,r:.93});},
    schwung(pan,plate,heavy,stich){v(heavy?'wucht':'hieb',{g:heavy?1:stich?.75:.95,pan,raum:.12});if(plate)v('rassel',{g:.7,pan,at:.03});else v('stoff',{g:.8,pan});if(heavy||Math.random()<.4)sag(W(plate),'anstr',1,{pan,g:heavy?1:.75});},
    parade(pan,{heavy,perfekt,broken}={}){v(broken?'bruch':'klirr',{pan,g:heavy||perfekt?1.1:.9,raum:.42,r:perfekt?z(1.03,1.1):z()});if(heavy)v('bruch',{pan,g:.5});if(perfekt)play('ziehen1',{pan,g:.35,r:1.25,at:.05,raum:.6});},
    platte(pan,{heavy,stich,kopf}={}){v('ruestung',{pan,g:heavy?1.1:.95,raum:.34,r:kopf?z(1.12,1.25):z()});if(stich)v('kratzen',{pan,g:.8,at:.02});if(heavy)v('dumpf',{pan,g:.8});},
    wunde(pan,{kind,part,depth,plate,tot}){const w=W(plate);v(kind,{pan,g:.85+.3*depth,raum:.16});if(plate)v('ruestung',{pan,g:.35,tief:2600});if(['wade','unterarm','kopf'].includes(part))v('knochen',{pan,g:part==='kopf'?.95:.7});if(part==='schulter')v('dumpf',{pan,g:.6});v('spritz',{pan,g:.6+.6*depth,at:.05});
      if(tot)return;if(part==='hals')sag(w,'gurgel',4,{pan,at:.06});else if(part==='bauch'||depth>.78)sag(w,'schwer',3,{pan,at:.05});else sag(w,'schmerz',2,{pan,at:.04});if(part==='brust'&&kind==='stich')v(w+'_husten',{pan,g:.8,at:.95});},
    ab(pan,plate){v('wucht',{pan,g:1});v('schnitt',{pan,g:1.15,raum:.2});v('knochen',{pan,g:1.1,at:.02,r:z(.8,.92)});v('spritz',{pan,g:1.2,at:.05});v('spritz',{pan,g:.8,at:.22});if(plate)v('ruestung',{pan,g:.8});sag(W(plate),'schwer',4,{pan,at:.07,g:1.15});},
    qual(pan,plate){sag(W(plate),Math.random()<.55?'schwer':'gurgel',1,{pan,g:.5});},
    teil(pan,w){v('dumpf',{pan,g:.45+.4*w,r:z(1.0,1.2)});v('spritz',{pan,g:.35});},
    stoss(pan,plate){v('dumpf',{pan,g:.8});sag(W(plate),'anstr',2,{pan});},
    raus:pan=>v('raus',{pan,g:.9,raum:.14}),
    gurgel:(pan,plate)=>sag(W(plate),'gurgel',2,{pan,g:.8}),
    tod(pan,plate,hals){sag(W(plate),hals?'gurgel':'tod',5,{pan,at:.05});},
    schritt(pan,plate,drag,v0){if(drag>.3)v('schleifen',{pan,g:.8,raum:.1});v(plate?'eisen':'schritt',{pan,g:.55+.22*Math.min(2.2,v0),raum:.12});},
    sprung(pan,plate){v('stoff',{pan});if(plate)v('rassel',{pan});},
    sturz(pan,plate){v(plate?'eisensturz':'sturz',{pan,raum:.3});},klinge:pan=>v('schwertfall',{pan,raum:.36}),tropf:pan=>v('tropf',{pan,g:.8,r:z(.85,1.2),raum:.3}),
    atem(pan,plate,x,ein){const s=W(plate);if(laeuft[s]?.bis>(ac?.currentTime??0))return;play(s+'_atem'+((ein?1:2)+(Math.random()<.5?2:0)),{pan,g:.5+.7*Math.min(1.6,x),r:z(),raum:.12});},
    herz:g=>play('herz1',{g,raum:0}),ende:sieg=>play(sieg?'ende_sieg':'ende_tod',{raum:.3})};
}
