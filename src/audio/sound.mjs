// Töne: CC0-Aufnahmen plus kleine berechnete Geräusche (Schritte, Aufprall, Atem).
const FILES=['clash1','clash3','clash5','clash7','clash9','clash10','swish3','swish5','swish7','swish9','stab',...Array.from({length:19},(_,i)=>'grunt'+(i+1))];
export function createSound(base='./assets/sound/'){
  let ac=null,out=null,noise=null,muted=false;const buf={};
  const play=(n,{gain=1,rate=1,pan=0,at=0}={})=>{if(!ac||!buf[n])return;const s=ac.createBufferSource();s.buffer=buf[n];s.playbackRate.value=rate;const g=ac.createGain();g.gain.value=gain;const p=ac.createStereoPanner();p.pan.value=Math.max(-.8,Math.min(.8,pan));s.connect(g).connect(p).connect(out);s.start(ac.currentTime+at);};
  const puff=({f=400,q=.8,gain=.3,len=.12,type='lowpass',pan=0,attack=.004})=>{if(!ac)return;const s=ac.createBufferSource();s.buffer=noise;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain(),t=ac.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+attack);g.gain.exponentialRampToValueAtTime(.0005,t+len);const p=ac.createStereoPanner();p.pan.value=pan;s.connect(fl).connect(g).connect(p).connect(out);s.start(t,Math.random()*.8,len+.05);};
  const pick=a=>a[Math.random()*a.length|0],r=(a=.92,b=1.08)=>a+Math.random()*(b-a);
  return {async start(){if(ac){ac.resume();return;}const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;ac=new C();ac.resume();out=ac.createDynamicsCompressor();const m=ac.createGain();m.gain.value=.85;out.connect(m).connect(ac.destination);this.master=m;m.gain.value=muted?0:.85;
      noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      await Promise.all(FILES.map(async n=>{try{const a=await (await fetch(base+n+'.mp3')).arrayBuffer();buf[n]=await new Promise((ok,no)=>ac.decodeAudioData(a,ok,no));}catch{}}));},
    mute(v){muted=v;if(this.master)this.master.gain.value=v?0:.85;},
    clash:(pan,hard)=>play(pick(['clash1','clash3','clash5','clash9','clash10']),{gain:hard?.9:.65,rate:r(),pan}),
    plate:pan=>{play(pick(['clash5','clash7']),{gain:.6,rate:r(.7,.85),pan});puff({f:900,gain:.35,len:.09,pan});},
    swing:(pan,plate)=>play(pick(['swish3','swish5','swish7','swish9']),{gain:.55,rate:r(.55,.75),pan}),
    stab:pan=>{play('stab',{gain:.55,rate:r(.85,1),pan});puff({f:520,gain:.5,len:.13,pan});puff({f:1900,q:2,type:'bandpass',gain:.12,len:.18,pan,attack:.03});},
    pull:pan=>puff({f:1400,q:1.5,type:'bandpass',gain:.16,len:.22,pan,attack:.08}),
    thud:pan=>{puff({f:240,gain:.5,len:.14,pan});},
    hurt:(pan,zone,low)=>play(pick(zone==='bauch'?['grunt2','grunt9','grunt5']:zone==='hals'?['grunt18','grunt14']:zone==='brust'?['grunt6','grunt8','grunt12']:['grunt3','grunt4','grunt11','grunt16','grunt15']),{gain:.6,rate:r(.93,1.04)*(low?.93:1),pan,at:.05}),
    effort:(pan,low)=>{if(Math.random()<.5)play(pick(['grunt11','grunt15','grunt16','grunt3']),{gain:.22,rate:r(1,1.12)*(low?.93:1),pan});},
    die:(pan,low)=>play(pick(['grunt13','grunt14','grunt17','grunt19']),{gain:.6,rate:r(.88,.96)*(low?.94:1),pan}),
    step:(pan,plate,drag)=>{puff({f:drag>.3?700:420,gain:.09+.03*Math.random(),len:drag>.3?.2:.09,pan,attack:drag>.3?.05:.004});if(plate)puff({f:3800,q:3,type:'bandpass',gain:.018,len:.07,pan});},
    fall:(pan,plate)=>{puff({f:170,gain:.9,len:.3,pan});if(plate){play('clash7',{gain:.35,rate:.5,pan});play('clash5',{gain:.25,rate:.62,pan,at:.09});}},
    breath:(pan,amount,inn)=>puff({f:inn?1500:950,q:1.2,type:'bandpass',gain:.05*amount,len:inn?.4:.55,pan,attack:.15}),
    drop:pan=>play('clash7',{gain:.4,rate:1.15,pan})};
}
