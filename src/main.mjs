import {createTakt} from './core/clock.mjs';
import {createStage} from './graphics/stage.mjs';
import {loadModel,createFigure} from './graphics/figure.mjs';
import {createBloodFx} from './graphics/blood.mjs';
import {createMatch,createHorde,createSchau} from './duel/duel.mjs';
import {createFencer} from './ai/fencer.mjs';
import {createSound} from './audio/sound.mjs';
import {bindDuelControls,readMove,readFrei} from './mobile/duel-controls.mjs';
import {ZONES} from './injuries/wounds.mjs';
import {E,QS,blutMenge,beiAenderung,lies,schreib} from './spiel/einst.mjs';
import {held,gegner,stufe,setStufe,setBestes,bestes,koennen,bande,kaempfer,raeuberWerte,LIGA,zufall} from './spiel/helden.mjs';
import {menue,editor,hilfe,auffrischen,vs} from './ui/menue.mjs';
import {createFrei,createKreiser,createKamera,lauf} from './duel/frei.mjs';
import {AUFTRAG,FIGUREN,NAMEN,createSzene} from './spiel/story.mjs';
import {add,sub,mul,mad,cross,dot,len,norm,lerp,mix,damp,clamp} from './duel/math.mjs';
const $=s=>document.querySelector(s),B=globalThis.BABYLON,bar=$('#ld b');
// Kleine Körperfigur je Kämpfer: verletzte Stellen färben sich
const TEILE={kopf:'M20 1h8v9h-8z',hals:'M22 11h4v3h-4z',schulterR:'M10 15h6v6h-6z',schulterL:'M32 15h6v6h-6z',brust:'M17 15h14v11H17z',bauch:'M17 27h14v10H17z',oberarmR:'M9 22h6v9H9z',oberarmL:'M33 22h6v9h-6z',unterarmR:'M7 32h6v11H7z',unterarmL:'M35 32h6v11h-6z',schenkelR:'M16 38h7v12h-7z',schenkelL:'M25 38h7v12h-7z',wadeR:'M16 51h7v13h-7z',wadeL:'M25 51h7v13h-7z'};
for(const n of 'AB')$('#koerper'+n).innerHTML=Object.entries(TEILE).map(([k,d])=>`<path data-z="${k}" d="${d}"/>`).join('');
async function boot(){
  if(!B)throw Error('Die 3D-Technik konnte nicht geladen werden. Bist du online?');
  const stage=createStage(B,$('#arena')),{engine,scene,camera}=stage,sound=createSound(),got={},SUM=5.1e6,prog=k=>e=>{got[k]=e.loaded;bar.style.width=Math.min(96,100*Object.values(got).reduce((a,b)=>a+b,0)/SUM)+'%';};
  const [knight,arms]=await Promise.all([loadModel(B,scene,'knight.glb',prog('k')),loadModel(B,scene,'man-at-arms.glb',prog('m')),stage.village(prog('d'))]);
  const fx=createBloodFx(B,scene),sparks=makeSparks(B,scene),dust=makeDust(B,scene),clock=createTakt(),ctl=bindDuelControls($('#steuerung')),warten=ms=>new Promise(r=>setTimeout(r,ms));
  // Figuren werden wiederverwendet: holen('ritter'|'knecht') gibt eine freie
  const alle=[],holen=typ=>{let q=alle.find(a=>a.typ===typ&&!a.belegt);if(!q){q={typ,fig:createFigure(B,stage,typ==='ritter'?knight:arms,'F'+alle.length+'_',{plate:typ==='ritter',andere:typ==='ritter'?arms:knight})};alle.push(q);}q.belegt=true;q.fig.reset();q.fig.zeigen(true);return q.fig;},gibFrei=fig=>{const q=alle.find(a=>a.fig===fig);if(q){q.belegt=false;fig.zeigen(false);}};
  let truppe=null,finale=0,match,figs=[],modus='menue',ai=null,geg=null,runde=[0,0],trainer='steht',vorlauf=0,los=true,run=true,blick={art:'menue',dreh:0},dreh=0,looks=[];
  let slow=1,slowT=0,slowZ=.3,shake=0,punch=0,camP=null,camT=null,drips=[],atemT=[],herzT=0,ended=false,rot=0,meldT=0,msgT=0;
  const kampf=()=>modus==='liga'||modus==='training'||modus==='massaker'||modus==='frei';
  const kamera=createKamera();let kamR=null;
  const anziehen=(d)=>{const f=holen(d.typ);f.anziehen(d);return f;};
  const alleFrei=()=>{for(const a of alle)gibFrei(a.fig);figs=[];};
  function reset(){fx.clear();drips=[];stuempfe=[];ended=false;camP=null;clock.reset();slow=1;slowT=0;rot=0;punch=0;shake=0;finale=0;atemT=[];meldT=0;$('#meldung').textContent='';for(const p of document.querySelectorAll('.koerper path'))p.removeAttribute('style');$('#ende').hidden=true;document.body.classList.remove('aus');document.body.dataset.modus=modus;}
  const klammer=()=>match.F.forEach((f,i)=>{if(f)klammern(f,figs[i]);});
  function klammern(f,fig){const w=()=>fig.wounds.findLast?.(w=>w.zone===f.clutch?.zone&&w.kind!=='platte');f.clutchAt=()=>{const o=w();return o?f.fromBind(o.bone,o.pos):null;};f.clutchN=()=>{const o=w();return o?f.dirFromBind(o.bone,o.n):null;};}
  // ---------- Szenen ----------
  function schau(d=held()){const a=match?.schau?match.F[0]:null;alleFrei();figs=[anziehen(d)];match=createSchau(figs[0].rig,d.typ==='ritter',a?a.yaw:blick.art==='menue'?.25:0);reset();klammer();hud();view(1);}
  function duell(){alleFrei();figs=looks.map(anziehen);match=(modus==='frei'?createFrei:createMatch)(figs.map(f=>f.rig),looks.map(d=>d.typ==='ritter'),Math.random,modus==='training'?[{hart:0},{hart:.5}]:[{hart:geg.macht},{hart:geg.haut}]);ai=createFencer(modus==='training'?koennen(.35,E.diff).ki:geg.ki);if(modus==='frei'){ai=createKreiser(ai,Math.random,clamp(.17+geg.ki.react*.5,.24,.4));kamera.reset();}reset();klammer();
    $('#nameA').textContent=looks[0].name||'Du';$('#nameB').textContent=modus==='training'?'Übungsgegner':geg.n;punkte();hud();view(1);}
  function horde(){alleFrei();truppe={lv:1,b:bande(1)};const d=looks[0];figs=[anziehen(d)];
    match=createHorde(figs[0].rig,d.typ==='ritter',{hart:koennen(.4,E.diff).macht/.78,denker:k=>createFencer(k),abtrennen:()=>!!E.ab&&E.blut>0,neu:(i,lv)=>{const frei=t=>alle.some(a=>a.typ===t&&!a.belegt),t=frei('ritter')&&(!frei('knecht')||['ritter','schwarz','orden'].includes(truppe.b.g)&&Math.random()<.6)?'ritter':'knecht',l=kaempfer(truppe.b,t);figs[i]=anziehen(l);const w=raeuberWerte(lv,E.diff);return {rig:figs[i].rig,plate:t==='ritter',hart:w.hart*(t==='ritter'?1.3:1),ki:w.ki};},frei:i=>{gibFrei(figs[i]);figs[i]=null;}});
    reset();klammer();$('#nameA').textContent=d.name||'Du';punkte();hud();view(1);}
  const ansage=(t,s=1.3)=>{$('#msg').textContent=t;msgT=s;$('#msg').classList.remove('s');void $('#msg').offsetWidth;$('#msg').classList.add('s');};
  const punkte=()=>{for(const [i,n] of ['A','B'].entries())$('#punkte'+n).innerHTML=modus==='liga'?[0,1].map(k=>`<s class="${runde[i]>k?'an':''}"></s>`).join(''):'';};
  function rundeLos(){los=false;vorlauf=1.05;const r=runde[0]+runde[1]+1;ansage(modus==='frei'?'Bereit?':modus==='training'?'Training':r===3?'Letzte Runde':'Runde '+r);sound.los();}
  async function start(m){if(start.an)return;start.an=true;run=false;los=false;ctl.frei=m==='frei';const neuTon=sound.start();looks=[held()];runde=[0,0];const ich=looks[0].name||'Du';let weg;$('#ende').hidden=true;
    if(m==='liga'){geg=gegner(stufe(),E.diff);looks[1]=geg.d;weg=vs(ich,geg.n,geg.tipp,'Liga · Gegner '+(geg.i+1)+' von '+LIGA.length);}
    else if(m==='frei'){geg=gegner(serie,E.diff);looks[1]=geg.d;weg=vs(ich,geg.n,'Rotes Zeichen über dem Kopf: Er schlägt zu. Block oder weich aus.','Von hinten · Gegner '+(serie+1)+(besteSerie()?' · Beste Serie: '+besteSerie():''));}
    else if(m==='massaker')weg=vs(ich,'Alle gegen dich',bestes()?'Deine beste Welle: '+bestes():'Sie kommen von links und rechts.','Massaker');
    else {looks[1]=zufall('');weg=vs(ich,'Übungsgegner','Du verlierst kein Blut. Probier alles aus.','Training');}
    document.body.classList.add('spielt');$('#menu').hidden=true;$('#ed').hidden=true;ctl.clear();await warten(60);
    try{modus=m;if(m==='massaker'){horde();for(const [t,n] of [['knecht',6],['ritter',2]])while(alle.filter(a=>a.typ===t).length<n){const f=anziehen(kaempfer(bande(3),t));f.sync(match.F[0],0);await warten(0);}for(const a of alle)if(a.fig!==figs[0]){scene.render();gibFrei(a.fig);}if(E.ab)await Promise.all(alle.filter(a=>a.fig!==figs[0]).map(a=>a.fig.vorbereiten()));}else duell();clock.reset();frame(0);await Promise.race([Promise.all([scene.whenReadyAsync(),warten(1250)]),warten(3500)]);}finally{start.an=false;clock.reset();run=true;}
    weg();if(m==='massaker')los=true;else rundeLos();$('#trainer').hidden=m!=='training';sound.trommeln(.35);void neuTon;}
  function zumMenue(){modus='menue';serie=0;blick={art:'menue'};document.body.classList.remove('spielt','aus','pause');$('#ende').hidden=true;$('#ed').hidden=true;$('#menu').hidden=false;$('#trainer').hidden=true;run=true;los=true;ansageWeg();ctl.clear();sound.trommeln(.22);schau();match.F[0].yaw=.25;auffrischen();}
  const ansageWeg=()=>{msgT=0;$('#msg').classList.remove('s');};
  // ---------- Story ----------
  let zeile=-1;const belichtung=scene.imageProcessingConfiguration.exposure;
  async function story(){if(start.an)return;start.an=true;run=false;const S=$('#story');S.hidden=false;S.className='dunkel';$('#kap').hidden=true;$('#rede').hidden=true;$('#menu').hidden=true;zeile=-1;void sound.start();sound.trommeln(.12);const t0=performance.now();await warten(60);
    try{modus='story';alleFrei();const L={held:held(),...FIGUREN},rigs={},pl={};figs=[];for(const n in L){const f=anziehen(L[n]);figs.push(f);rigs[n]=f.rig;pl[n]=L[n].typ==='ritter';await warten(0);}match=createSzene(AUFTRAG,rigs,pl);reset();klammer();
      match.F.forEach((f,i)=>figs[i].sync(f,0));view(1);await Promise.race([scene.whenReadyAsync(),warten(3500)]);scene.render();await warten(Math.max(0,1500-(performance.now()-t0)));}finally{start.an=false;clock.reset();run=true;}
    S.classList.remove('dunkel');}
  function storyBild(){if(match.i!==zeile){zeile=match.i;const e=match.jetzt;match.namen.forEach((n,i)=>figs[i].zeigen(match.sichtbar(n)));document.body.classList.toggle('nachts',!!e.nacht);scene.imageProcessingConfiguration.exposure=belichtung*(e.nacht?.95:1);
      $('#rede').hidden=!e.text;if(e.text){$('#rede b').textContent=e.wer==='held'?held().name||NAMEN.held:NAMEN[e.wer];$('#rede p').textContent=e.text;$('#rede').className=e.wer==='held'?'ich':'';}
      if(e.nacht)sound.trommeln(.4);else if(!e.ende)sound.trommeln(.12);if(e.ton)sound.los();$('#ueber').hidden=!!e.ende;$('#kap').hidden=!e.ende;if(e.ende){$('#kap h2').textContent=e.titel;sound.ende(true);}}}
  function storyEnde(){$('#story').hidden=true;$('#story').className='';document.body.classList.remove('nachts');scene.imageProcessingConfiguration.exposure=belichtung;zumMenue();}
  function zumEditor(){modus='editor';blick={art:'ganz'};$('#menu').hidden=true;$('#ed').hidden=false;document.body.dataset.modus='editor';let letzter=null;
    editor({zeige(d){if(letzter!==d.typ){letzter=d.typ;schau(d);match.F[0].yaw=dreh;}else {figs[0].anziehen(d);const alt=match.F[0];match=createSchau(figs[0].rig,d.typ==='ritter',alt.yaw);klammer();}},blick(a){blick={art:a};dreh=a==='ruecken'?Math.PI*.97:a==='schwert'?.75:.15;},fertig:zumMenue});}
  function pause(an){if(!kampf()||!$('#ende').hidden&&an)return;run=!an;document.body.classList.toggle('pause',an);ctl.clear();clock.reset();if(an)hilfe(true);else $('#help').hidden=true;sound.trommeln(an?.12:.35);}
  // ---------- Anzeige ----------
  const setze=(id,x)=>{$(id).style.transform=`scaleX(${clamp(x)})`;};
  function hud(){if(!kampf()||match.schau)return;const F=match.F;for(let i=0;i<(match.horde?1:2);i++){setze('#blut'+'AB'[i],F[i].body.blood/100);setze('#kraft'+'AB'[i],F[i].stam/100);}const f=F[0];rot=mix(rot,0,.05);$('#schmerz').style.opacity=clamp(rot+f.fx.weak*(.28+.12*Math.sin(f.time*5)));if(match.horde)$('#welle').textContent=match.start?'Mach dich bereit':`Welle ${match.lv} · noch ${match.rest()} · ${match.besiegt} besiegt`;}
  function koerper(i,z){if(i>1||match.horde&&i)return;const f=match.F[i],w=f.body.wounds.filter(x=>x.zone===z).reduce((s,x)=>s+x.depth*(x.kind==='prellung'?.4:1),0),p=$('#koerper'+'AB'[i]+` [data-z=${z}]`);if(p)p.style.fill=w>1?'#8e0f12':w>.6?'#d3221f':w>0?'#f08a24':'';}
  const melde=(t,gut,s=1.9)=>{$('#meldung').textContent=t;$('#meldung').className=gut?'gut':'schlecht';meldT=s;};
  const meldung=e=>e.flanke&&e.by===0?melde('Von der Seite getroffen!',true,1.5):melde((e.who?'Treffer: ':'Du bist verletzt: ')+ZONES[e.zone].text+' ('+(e.kind==='stich'?'Stich':'Schnitt')+(e.depth>.75?', tief':'')+')',!!e.who);
  const pan=p=>kamR&&modus==='frei'?clamp(dot(sub(p,camT??p),kamR)*.22,-.65,.65):clamp((p[0]-(camT?.[0]??0))*.22,-.65,.65);
  function events(ev){const bm=blutMenge(),spr=(p,d,n,...r)=>{if(bm)fx.spray(p,d,Math.max(1,n*bm|0),...r);};for(const e of ev){
    if(e.type==='weg'){dust(e.at,14);stuempfe=stuempfe.filter(q=>figs[e.who]!==null&&q.f.wegT!==undefined&&q.f.wegT<4.5||!q.f.body.down);drips=drips.filter(d=>d.f.gezaehlt!==true||d.f.wegT<4.5);continue;}
    if(e.type==='welle'){if(truppe.lv!==e.lv)truppe={lv:e.lv,b:bande(e.lv)};ansage('Welle '+e.lv);melde(truppe.b.n,true,2);sound.los();continue;}if(e.type==='geschafft'){ansage('Welle '+e.lv+' geschafft',1.6);setBestes(e.lv);melde('Volles Leben, alle Wunden geheilt.',true,2.4);figs[0].reset();drips=drips.filter(d=>d.f!==match.F[0]);rot=0;for(const p of document.querySelectorAll('#koerperA path'))p.removeAttribute('style');continue;}
    if(e.type==='auftritt'){klammern(match.F[e.who],figs[e.who]);atemT[e.who]=1;continue;}if(e.type==='besiegt'){if(!Object.keys(match.F[e.who]?.ab??{}).length)melde(match.besiegt+' besiegt',true,1.2);continue;}
    const f=match.F[e.who??e.by??0];if(!f)continue;const at=e.at??e.point??[f.p[0],1.2,0],pn=pan(at),selbst=e.who===0;
    if(e.type==='schwung')sound.schwung(pn,f.plate,e.heavy,e.stich);
    else if(e.type==='schritt'){if(kampf()||match.szene)sound.schritt(pn,f.plate,e.drag,e.v);if(e.v>1.8)dust(e.at,2);}
    else if(e.type==='sprung'){sound.sprung(pn,f.plate);if(e.durch){dust(f.p,8);if(selbst){eng=9;melde('Vorbeigeschlüpft!',true,1.2);}}}
    else if(e.type==='parade'){sound.parade(pn,e);sparks(at,e.perfekt||e.heavy?26:15);shake=Math.max(shake,e.heavy||e.broken?1:.5);if(e.perfekt){slowT=.12;slowZ=.4;punch=.6;if(e.by===0)melde('Perfekt abgewehrt!',true,1.2);}}
    else if(e.type==='tritt'){sound.stoss(pn,f.plate);dust(add(at,[0,-.8,0]),8);shake=Math.max(shake,e.deckung?1.4:.9);punch=.5;if(e.deckung){sparks(at,14);if(e.by===0)melde('Deckung gebrochen!',true,1.2);else if(selbst)melde('Deine Deckung ist gebrochen!',false,1.2);}}
    else if(e.type==='platte'){const o=figs[e.who].wound(e.w);sound.platte(pn,{heavy:e.heavy,stich:e.stich,kopf:e.part==='kopf'});sparks(f.fromBind(o.bone,o.pos),e.heavy?20:11);shake=Math.max(shake,e.heavy?1.1:.55);if(selbst)rot=.18;}
    else if(e.type==='wunde'){const o=figs[e.who].wound(e.w);e.w.fig=o;const p=f.fromBind(o.bone,o.pos),n=f.dirFromBind(o.bone,o.n),cut=e.kind==='schnitt',held0=e.by===0||selbst;
      if(cut)for(const u of [-.7,0,.7])spr(add(p,f.dirFromBind(o.bone,mul(o.line,u))),add(mul(n,.6),mul(e.swing,1.1)),4+7*e.depth,2.3,.35);else spr(p,add(n,[0,.15,0]),9+12*e.depth,1.3,.55);
      if(bm)figs[e.by].bloodSword(e.depth);sound.wunde(pn,{kind:e.kind,part:e.part,depth:e.depth,plate:f.plate,tot:f.body.down});
      const hz=match.horde?.6:1,letzter=f.body.down&&(!match.horde||selbst||match.rest()===0);if(letzter){slowT=.75;slowZ=.2;finale=1;}else if(E.stop&&(e.heavy||!cut)){slowT=.16*hz;slowZ=.35;}punch=(e.heavy||!cut?1:.45)*hz;shake=Math.max(shake,.7+.5*e.depth);drips.push({f,o,t:0});koerper(e.who,e.zone);if(!match.horde||selbst)meldung(e);if(selbst){rot=.55;navigator.vibrate?.(40);}}
    else if(e.type==='ab'){const fig=figs[e.who],T=fig.trennen(f,e,e.teil);if(T){const S=e.teil.endsWith('L')?'linkes':'rechtes',S2=e.teil.endsWith('L')?'linker':'rechter';stuempfe.push({f,fig,T,t:0,z:0,spur:null});spr(T.a,add(mul(e.swing,1.6),[0,.5,0]),34,3.2,.55,1.25);spr(T.a,add(mul(e.dir,1.2),[0,.8,0]),16,2.4,.7,1.1);
      sound.ab(pn,f.plate);punch=1;shake=Math.max(shake,1.7);slowT=.10;slowZ=.5;navigator.vibrate?.(60);melde(e.teil.startsWith('bein')?'Gegner: '+S+' Bein ab':'Gegner: '+S2+' Arm ab',true,1.8);}}
    else if(e.type==='gezogen'){const o=e.hit.fig,g=match.F[e.hit.who];if(o&&g){spr(g.fromBind(o.bone,o.pos),add(g.dirFromBind(o.bone,o.n),[0,.3,0]),14+18*o.depth*(o.part==='hals'?2:1),o.part==='hals'?2.6:1.9,.4,1.1);sound.raus(pn);}}
    else if(e.type==='sterben')sound.tod(pn,f.plate,f.dying?.zone==='hals');
    else if(e.type==='ergibt')sound.stoss(pn,f.plate);
    else if(e.type==='aufschlag'){sound.sturz(pn,f.plate);dust(at,12);shake=Math.max(shake,.8);f.pool=.01;}}}
  // Stümpfe: Blut stößt im Herzschlag heraus, wird schwächer, beim Kriechen bleibt eine Spur
  let stuempfe=[];function stumpfBlut(dt){const bm=blutMenge();for(const q of stuempfe){const {f,fig,T}=q;if(!T.ort)continue;q.t+=dt;const kraft=f.body.down?Math.max(0,.35-(q.tot=(q.tot??0)+dt)*.12):clamp(f.body.blood/60,.25,1);q.z-=dt;
      if(bm&&kraft>.02&&q.z<=0){const stoss=Math.max(0,Math.sin(q.t*8.2))**2;q.z=.032/bm;if(stoss>.12){const auf=T.ort[1]>.3?.12:.35;fx.spray(T.ort,add(mul(T.richtung,1),[0,auf,0]),1+2*stoss*kraft|0,(.7+2.3*stoss)*kraft+.2,.26,.95);}}
      if(bm&&T.ort[1]<.42&&(!q.spur||len(sub([T.ort[0],0,T.ort[2]],q.spur))>.085)&&kraft>.05){q.spur=[T.ort[0],0,T.ort[2]];fx.splat(T.ort[0]+(Math.random()-.5)*.05,T.ort[2]+(Math.random()-.5)*.06,(.055+.075*Math.random())*(.7+.5*kraft),.3);}
      if(f.alive&&(q.ton=(q.ton??1.1)-dt)<0){q.ton=1.7+Math.random()*1.4;sound.qual(pan(T.ort),f.plate);}}}
  function bluten(dt){stumpfBlut(dt);const bm=blutMenge();for(const d of drips){const f=d.f;d.t-=dt;if(bm&&d.t<=0&&d.o.age<40&&!f.dead&&!f.ab[(/schenkel|wade/.test(d.o.zone)?'bein':/arm/.test(d.o.zone)?'arm':'x')+d.o.zone.slice(-1)]){const hals=d.o.part==='hals',p=f.fromBind(d.o.bone,d.o.pos),n=f.dirFromBind(d.o.bone,d.o.n),tief=d.o.part==='schenkel'&&d.o.depth>.7&&d.o.age<6;
        d.t=(hals?.08:tief?.12:.16+d.o.age*.06)/bm;fx.spray(p,add(mul(n,hals||tief?1:.5),[0,hals?.25:-.2,0]),hals?3:1+(d.o.age<2),hals?1.7*(.5+.6*Math.abs(Math.sin(f.time*4.4))):tief?.9:.45,.3,hals?1.1:.9);if(Math.random()<.07)sound.tropf(pan(p));}}
    match.F.forEach((f,i)=>{if(!f)return;if(f.pool&&f.falls){f.pool+=dt;const w=figs[i].wounds.filter(o=>o.kind!=='platte');if(bm&&!f.pooled&&f.pool>.7&&w.length){f.pooled=true;for(const o of w.slice(-5)){const p=f.fromBind(o.bone,o.pos);fx.splat(p[0],p[2],(.2+.15*o.depth+(o.part==='hals'?.15:0))*Math.min(1.4,.6+.4*bm),.07);}}}
      atemT[i]=(atemT[i]??0)-dt;const e=f.fx;if(atemT[i]<=0&&f.alive){const a=clamp((100-f.stam)/70)+e.lung*1.4+e.weak;atemT[i]=1.15-.45*clamp(a/2);f.ein=!f.ein;if(a>.4)sound.atem(pan(f.p),f.plate,a,f.ein);}
      if(e.throat>.4&&f.alive&&(f.gurT=(f.gurT??1.5)-dt)<0){f.gurT=1.6;sound.gurgel(pan(f.p),f.plate);}
      if(f.klang){f.klang=false;sound.klinge(pan(f.p));}});
    const f=match.F[0];herzT-=dt;if(f.alive&&f.body.blood<38&&herzT<=0){herzT=.62+.012*f.body.blood;sound.herz(.5+.5*(1-f.body.blood/38));}}
  // ---------- Kamera ----------
  function schauKamera(dt){const asp=engine.getRenderWidth()/engine.getRenderHeight(),quer=asp>1,f=match.F[0],t=Math.tan(camera.fov/2),[y,H]={menue:[1.02,quer?2.15:3.6],ganz:[1.0,quer?2.3:4.4],kopf:[1.66,quer?.95:1.9],ruecken:[1.05,quer?2.1:4.1],schwert:[1.0,quer?1.75:3.4]}[blick.art]??[1,2.3],dist=H/(2*t);
    // quer: Figur neben die Kacheln, hoch: Figur über die Kacheln
    const x=quer?(blick.art==='menue'?-.52:.46)*H*asp/2:0,off=quer?0:-H*(blick.art==='menue'?.20:.235),P=[x,Math.max(.25,y+.12+off*.35),dist],T=[x,y+off,0];camP=camP?lerp(camP,P,damp(6,dt)):P;camT=camT?lerp(camT,T,damp(6,dt)):T;camera.minZ=.15;camera.position.set(...camP);camera.setTarget(new B.Vector3(...camT));
    if(modus==='editor'&&!f.zieh)f.yaw+=(dreh-f.yaw)*damp(5,dt);else if(modus==='menue')f.yaw=.25;stage.frame(0,0,dt);}
  // Warnzeichen über dem Kopf, solange der Gegner zum Schlag ausholt
  const warn=$('#warn'),wv=new B.Vector3();let warnAn=false;
  function warnung(){const g=match.F[1],a=g?.act,an=!!match.frei&&!!g&&(g.droht||!!a?.angriff&&!a.rec&&!a.hit&&(a.phase==='aus'||a.phase==='stoss'))&&g.dz<3.1&&match.winner===null&&match.F[0].alive;if(an){const q=g.pose.top;wv.set(q[0],q[1]+.24,q[2]);const w=engine.getRenderWidth(),h=engine.getRenderHeight(),p=B.Vector3.Project(wv,B.Matrix.IdentityReadOnly,camera.getViewMatrix(true).multiply(camera.getProjectionMatrix()),camera.viewport.toGlobal(w,h)),c=$('#arena');warn.style.transform=`translate(${p.x/w*c.clientWidth}px,${Math.max(92,p.y/h*c.clientHeight)}px)`;}if(an!==warnAn){warnAn=an;warn.hidden=!an;}}
  let serie=0;const besteSerie=()=>lies('mu-frei',0)|0;
  function freiKamera(dt){const [a,b]=match.F,aus=match.winner!==null;punch=mix(punch,0,damp(3.4,dt));finale=mix(finale,0,damp(aus?.9:4,dt));shake=mix(shake,0,damp(8,dt));const q=kamera.frame(dt,a,b,engine.getRenderWidth()/engine.getRenderHeight(),aus,punch*.6+finale),k=E.shake?shake*.018:0,r=()=>(Math.random()-.5)*k;
    camT=q.t;camP=null;kamR=q.R;camera.minZ=.15;camera.position.set(q.p[0]+r(),q.p[1]+r(),q.p[2]+r());camera.setTarget(new B.Vector3(...q.t));stage.schattenWeite(clamp(q.d/2+1.6,3.6,7));camera.fov=mix(camera.fov,.7+.09*(a.rw??0),damp(5,dt));stage.frame(q.mitte[0],q.mitte[2],dt);warnung();}
  function view(dt){if(!match.frei){stage.schattenWeite(3.6);camera.fov=.7;if(warnAn){warnAn=false;warn.hidden=true;}}if(match.szene){const k=match.kamera(engine.getRenderWidth()/engine.getRenderHeight()),t=k.t;camera.minZ=.12;camera.position.set(...k.p);camera.setTarget(new B.Vector3(...t));camP=camT=null;stage.frame(t[0],t[2],dt);return;}if(match.schau)return schauKamera(dt);if(match.frei)return freiKamera(dt);
    const hor=match.horde,a=match.F[0],vor=a.fwd()[0]>=0?1:-1,zi=hor?match.F[match.ziel]:match.F[1],b=zi??a,asp=engine.getRenderWidth()/engine.getRenderHeight(),aus=match.winner!==null,wo=f=>aus||!f.alive?[f.pose.torso.mid[0],0,f.pose.torso.mid[2]]:[f.p[0],0,f.p[2]],pa=wo(a),v=[0,0,-1],d=[1,0,0];let pb=wo(b);
    if(hor){const weit=asp<.8?2.2:3.1;pb=[pa[0]+(zi?clamp(pb[0]-pa[0],-weit,weit):vor*1.4),0,0];}
    const back=mix(hor?.7:1.0,.2,clamp((asp-.5)/1.0)),dir=add(mul(v,-Math.cos(back)),mul(d,-Math.sin(back))),ht=Math.tan(camera.fov/2)*asp,rand=asp<.8?.5:aus?1.25:1.5;
    // Abstand so wählen, dass beide samt Rand ins Bild passen
    const t=lerp(pa,pb,.5),re=norm(cross(dir,[0,1,0])),vorn=mul(dir,-1),passt=q=>{const o=sub(q,t);return (Math.abs(dot(o,re))+rand)/ht-dot(o,vorn);};let dist=Math.max(passt(pa),passt(pb),hor?4.2:3.5);punch=mix(punch,0,damp(3.4,dt));finale=mix(finale,0,damp(match.winner!==null?.9:4,dt));dist*=1-.12*punch-.2*finale;
    const low=Math.min(a.pose.torso.mid[1],hor?9:b.pose.torso.mid[1]),T=[t[0],mix(.95,1.2,clamp(low/1.1))-(asp<.8?.2:0),t[2]],P=add(add(t,mul(dir,dist)),[0,1.02+.4*Math.sin(back),0]),w=hor?3.2:5;
    camP=camP?lerp(camP,P,damp(w,dt)):P;camT=camT&&camP!==P?lerp(camT,T,damp(w+1,dt)):T;shake=mix(shake,0,damp(8,dt));const k=E.shake?shake*.022:0,r=()=>(Math.random()-.5)*k;camera.position.set(camP[0]+r(),camP[1]+r(),camP[2]+r());camera.minZ=clamp(len(sub(camP,t))-2.6,.1,2.4);camera.setTarget(new B.Vector3(...camT));stage.frame(t[0],t[2],dt);}
  // Hinweis, wenn man am Rand feststeckt
  let eng=0;const engHinweis=dt=>{eng=Math.max(0,eng-dt);if(kampf()&&!match.schau&&match.F[0].rand&&!eng){eng=9;melde('Am Rand! 2× vor tippen: vorbeischlüpfen',false,2.6);}};
  function command(){const s=ctl.read(),f=match.F[0];if(!los)return {mz:0,guard:s.block};if(match.frei)return freiCommand(s,f,match.F[1]);const vor=f.fwd()[0]>=0?1:-1,x=s.x*vor;
    if(s.dash)f.dodge(0,s.dash*vor>0?1:-1);
    if(s.schlag&&s.block){if(!f.act&&f.start('tritt'))ctl.done();}
    else if(s.schlag){const [k,ziel]=readMove(x,s.y),z=match.horde?match.F[match.ziel]:match.F[1];if(z)z.aimH=.2+Math.random()*.85;if(f.start(k,ziel))ctl.done();else if(f.act?.angriff&&!f.buf){f.queue(s.x||s.y?k:'weiter',ziel);ctl.done();}}
    return {mz:s.y?0:x,guard:s.block};}
  function freiCommand(s,f,g){const c=lauf(f,g,kamera.w,s.ax,s.ay,s.block||!!s.schlag||!!f.act);
    if(s.wisch||s.sprung){const l=Math.hypot(s.ax,s.ay),[x,y]=s.wisch??(l>.3?[s.ax/l,s.ay/l]:[0,-1]),w=kamera.w+Math.atan2(-x,y)-f.yaw;if(f.dodge(Math.sin(w),Math.cos(w)))ctl.gesprungen();}
    if(s.schlag&&s.block){if(!f.act&&f.start('tritt'))ctl.done();}
    else if(s.schlag&&c.rennt&&g.dz<4&&f.start('sturm'))ctl.done();
    else if(s.schlag){const [k,ziel]=readFrei(s.ax,s.ay);g.aimH=.2+Math.random()*.85;if(f.start(k,ziel))ctl.done();else if(f.act?.angriff&&!f.buf){f.queue(Math.hypot(s.ax,s.ay)>.45?k:'weiter',ziel);ctl.done();}}
    return {...c,guard:s.block};}
  const gegnerDenkt=h=>{const F=match.F;if(!los)return {mz:0};if(modus!=='training'||trainer==='kampf')return ai.think(h,F[1],F[0]);return {mz:0,guard:trainer==='blockt'};};
  function zuEnde(){ended=true;const sieg=match.winner===0,[a,b]=match.F,o=(t,p,n)=>{sound.ende(sieg);$('#ende').hidden=false;document.body.classList.add('aus');$('#ende h2').textContent=t;$('#ende p').textContent=p;$('#nochmal').textContent=n;};
    if(modus==='training'){duell();rundeLos();return;}
    if(modus==='massaker'){setBestes(match.lv);o('Du bist gefallen',`Welle ${match.lv}, ${match.besiegt} besiegt. Beste Welle: ${bestes()}.`,'Nochmal');return;}
    if(modus==='frei'){if(sieg){serie++;schreib('mu-frei',Math.max(besteSerie(),serie));o('Sieg',serie===1?'1 Gegner besiegt. Der nächste ist stärker.':serie+' Gegner am Stück besiegt. Der nächste ist stärker.','Nächster Gegner');}else {const n=serie;serie=0;o('Niederlage',`Serie: ${n}. Beste Serie: ${besteSerie()}. ${geg.tipp}`,'Von vorn');}return;}
    if(match.winner>=0)runde[match.winner]++;punkte();
    if(runde[0]<2&&runde[1]<2){duell();rundeLos();return;}
    if(runde[0]===2){const s=stufe();setStufe(s+1);const n=gegner(s+1,E.diff);o((s+1)%LIGA.length?'Sieg':'Du bist der Champion!',(s+1)%LIGA.length?'Nächster Gegner: '+n.n+'.':'Alle acht besiegt. Die Liga beginnt neu, und alle sind stärker.','Weiter');}
    else o(a.gaveUp&&!a.body.down?'Schwert verloren':'Niederlage','Tipp: '+geg.tipp,'Nochmal');}
  const frame=dtR=>{const dt=clock.zeit(dtR);slowT-=dt;slow=mix(slow,slowT>0?slowZ:1,damp(slowT>0?34:12,dt));const h0=dt*slow*(match.schau?1:E.tempo);meldT-=dt;$('#meldung').style.opacity=clamp(meldT*3);
    if(vorlauf>0&&(vorlauf-=dt)<=0){los=true;ansage('Kampf!',.8);}
    clock.advance(h0,h=>{events(match.step(h,match.schau?[]:match.horde?[command()]:[command(),gegnerDenkt(h)]));bluten(h);});
    match.F.forEach((f,i)=>{if(f&&figs[i]){figs[i].sync(f,h0,E.blut>0);for(const a of figs[i].teileTick(f,h0)){sound.teil(pan(a.at),a.w);if(blutMenge()){fx.splat(a.at[0],a.at[2],.07+.09*a.w,.2);fx.spray(a.at,[0,1,0],3+6*a.w|0,1.2,.8,.8);}}}});fx.update(h0);sparks.update(h0);dust.update(h0);if(match.szene)storyBild();view(dt);engHinweis(dt);hud();
    if(!match.schau&&match.winner!==null&&!ended&&match.t-match.endT>(modus==='liga'&&runde[Math.max(0,match.winner)]>0||modus==='massaker'?3.2:2.5))zuEnde();};
  // ---------- Einstellungen anwenden ----------
  let grund=1,fest=0;beiAenderung(k=>{sound.mix(E);const r=document.documentElement.style;r.setProperty('--ks',E.ks);r.setProperty('--ko',E.ko);if(!k||k==='q'){const q=QS[E.q];grund=1/Math.min(globalThis.devicePixelRatio||1,q.pr);engine.setHardwareScalingLevel(grund);fest=0;stage.sun.shadowEnabled=q.sh>0;if(q.sh)stage.shadow.mapSize=q.sh;}if(k==='diff')auffrischen();});
  schau();await scene.whenReadyAsync();view(1);
  // Auflösung nur senken, wenn das Handy es nicht schafft UND es messbar hilft. Manche Handys begrenzen selbst auf 30 Bilder, dann bleibt es scharf.
  let fT=0,fN=0,probe=null;const mass={rate:0,stufen:0};engine.runRenderLoop(()=>{const dt=engine.getDeltaTime()/1000;
    // Ein Fehler in einem Bild darf das Spiel nie anhalten
    try{if(run)frame(dt);scene.render();}catch(e){if(!engine.gemeldet){engine.gemeldet=true;console.error(e);}}
    if(document.hidden||start.an||dt>.25){fT=fN=0;return;}fT+=dt;fN++;if(fT<2.2)return;const r=fN/fT,h=engine.getHardwareScalingLevel();fT=fN=0;mass.rate=r;if(fest||!kampf())return;
    if(probe){if(r<probe.r*1.14){engine.setHardwareScalingLevel(probe.h);fest=1;}else {mass.stufen++;if(r>=52||mass.stufen>=3)fest=1;}probe=null;return;}
    if(r<50&&h<grund*1.75){probe={r,h};engine.setHardwareScalingLevel(h*1.2);}});
  addEventListener('resize',()=>{engine.resize();camP=null;});document.addEventListener('visibilitychange',()=>{clock.reset();ctl.clear();sound.pause(document.hidden);if(document.hidden&&kampf()&&match.winner===null&&!start.an)pause(true);});
  bar.style.width='100%';$('#boot').classList.add('weg');setTimeout(()=>{$('#boot').hidden=true;},500);
  menue({klick:()=>{sound.start();sound.klick();},start,story,editor:zumEditor,weiter:()=>{if(kampf())pause(false);},menue:zumMenue});zumMenue();document.addEventListener('pointerdown',()=>sound.start(),{once:true});
  $('#story').addEventListener('click',e=>{if(!start.an&&match.szene&&!e.target.closest('button')&&match.z>.35)match.weiter();});$('#ueber').onclick=storyEnde;$('#syzu').onclick=storyEnde;$('#synoch').onclick=story;
  $('#pz').onclick=()=>pause(true);$('#nochmal').onclick=()=>start(modus);$('#zurueck').onclick=zumMenue;
  for(const b of document.querySelectorAll('#trainer button'))b.onclick=()=>{if(b.dataset.t==='heil'){duell();rundeLos();return;}trainer=b.dataset.t;for(const c of document.querySelectorAll('#trainer [data-t]:not([data-t=heil])'))c.setAttribute('aria-pressed',c===b);};
  // Figur im Editor mit dem Finger drehen
  let zx=null;$('#arena').addEventListener('pointerdown',e=>{if(modus==='editor')zx=e.clientX;});addEventListener('pointermove',e=>{if(zx!==null&&!e.buttons)zx=null;if(zx!==null&&modus==='editor'){dreh+=(e.clientX-zx)*.012;zx=e.clientX;}});for(const t of ['pointerup','pointercancel'])addEventListener(t,()=>{zx=null;});
  globalThis.duell={get match(){return match;},get figs(){return figs;},get modus(){return modus;},mass,frame,stage,events,sound,start,story,zumMenue,zumEditor,pause(v){run=!v;},looks(a){looks=a;duell();},set geg(g){geg=g;},set modus(m){modus=m;},alle};
}
function pool(B,scene,mat,n,mesh){mesh.material=mat;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;const m=new Float32Array(n*16);mesh.thinInstanceSetBuffer('matrix',m,16,false);return {m,L:[],i:0,n,flush:()=>mesh.thinInstanceBufferUpdated('matrix')};}
function makeSparks(B,scene){const mat=new B.StandardMaterial('funken',scene);mat.emissiveColor=new B.Color3(1,.82,.45);mat.disableLighting=true;const q=pool(B,scene,mat,80,B.MeshBuilder.CreateBox('funke',{size:1},scene));
  const f=(at,n)=>{for(let k=0;k<n;k++)q.L[q.i++%q.n]={p:at.slice(),v:[(Math.random()-.5)*6,Math.random()*3.6,(Math.random()-.5)*6],t:.14+Math.random()*.26};};
  f.update=dt=>{for(let i=0;i<q.n;i++){const s=q.L[i];if(!s||s.t<=0){q.m.fill(0,i*16,i*16+16);continue;}s.t-=dt;s.v[1]-=9*dt;s.p=mad(s.p,s.v,dt);const y=mul(s.v,.014),n=norm(s.v),x=mul(norm(cross(n,[.3,1,.2])),.0036),z=cross(n,x);q.m.set([...x,0,...y,0,...z,0,...s.p,1],i*16);}q.flush();};return f;}
function makeDust(B,scene){const t=new B.DynamicTexture('staub',64,scene,false),g=t.getContext(),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(226,212,190,.5)');r.addColorStop(1,'rgba(226,212,190,0)');g.clearRect(0,0,64,64);g.fillStyle=r;g.fillRect(0,0,64,64);t.update();t.hasAlpha=true;
  const mat=new B.StandardMaterial('staub',scene);mat.diffuseTexture=t;mat.useAlphaFromDiffuseTexture=true;mat.emissiveColor=new B.Color3(.75,.7,.62);mat.disableLighting=true;mat.backFaceCulling=false;mat.alpha=.5;const P=[];
  const f=(at,n)=>{for(let k=0;k<n;k++){let s=P.find(x=>x.t<=0);if(!s){if(P.length>22)return;const m=B.MeshBuilder.CreatePlane('st',{size:1},scene);m.material=mat;m.billboardMode=7;m.isPickable=false;s={m};P.push(s);}const a=Math.random()*6.28;s.p=[at[0]+Math.cos(a)*.08,.05,at[2]+Math.sin(a)*.08];s.v=[Math.cos(a)*(.25+n*.05),.16,Math.sin(a)*(.25+n*.05)];s.t=s.T=.6+Math.random()*.4;s.s=.1+n*.012;s.m.setEnabled(true);}};
  f.update=dt=>{for(const s of P){if(s.t<=0){s.m.setEnabled(false);continue;}s.t-=dt;s.v=mul(s.v,Math.exp(-2*dt));s.p=mad(s.p,s.v,dt);s.m.position.set(...s.p);const u=1-s.t/s.T;s.m.scaling.setAll(s.s*(1+u*3));s.m.visibility=Math.max(0,(1-u)*.8);}};return f;}
boot().catch(e=>{$('#boot').hidden=false;$('#boot').classList.remove('weg');$('#boot').classList.add('fehler');$('#tip').textContent='Konnte nicht starten: '+e.message;console.error(e);});
