// Menü, Einstellungen und Charakter-Editor im Stil von Fighting Underground.
import {E,setze} from '../spiel/einst.mjs';
import {WAHL,PALETTE,METALL,HAUT,HAAR,FARBTEILE,VORLAGE,held,sichern,aktiv,setAktiv,zufall,gegner,stufe,setStufe,bestes,STUFEN} from '../spiel/helden.mjs';
const $=s=>document.querySelector(s);
export const h=(t,a={},...k)=>{const e=document.createElement(t);for(const n in a)n==='on'?Object.entries(a[n]).forEach(([x,f])=>e.addEventListener(x,f)):a[n]!=null&&e.setAttribute(n,a[n]);for(const c of k.flat())if(c!=null&&c!==false)e.append(c);return e;};
const ZU='<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
// ---------- Einstellungen ----------
const pz=v=>Math.round(v*100)+' %';
function regler(k,lo,hi,an){const w=h('span',{class:'wert'},pz(E[k])),i=h('input',{class:'rg',type:'range',min:lo,max:hi,step:.01,'aria-label':k});i.value=E[k];const p=()=>i.style.setProperty('--p',(i.value-lo)/(hi-lo)*100+'%');p();i.addEventListener('input',()=>{p();w.textContent=pz(+i.value);setze(k,+i.value);});if(an)i.disabled=!E[an];return [i,w];}
const schalter=(k,name,ziel)=>{const b=h('button',{class:'sw2',role:'switch','aria-checked':!!E[k],'aria-label':name});b.onclick=()=>{setze(k,E[k]?0:1);b.setAttribute('aria-checked',!!E[k]);if(ziel)ziel.disabled=!E[k];};return b;};
const wahl=(k,o)=>{const s=h('div',{class:'seg',role:'group'});for(const [v,n] of o){const b=h('button',{'aria-pressed':E[k]===v},n);b.onclick=()=>{setze(k,v);for(const c of s.children)c.setAttribute('aria-pressed',c===b);};s.append(b);}return s;};
const zeile=(n,sub,...c)=>h('div',{class:'zeile'+(c.length<2?' z2':'')},h('div',{class:'nm2'},n,sub?h('em',{},sub):null),...c);
const laut=(n,k)=>{const [i,w]=regler(k,0,1,k+'On');return zeile(n,null,i,h('div',{class:'wr'},w,schalter(k+'On',n,i)));};
const SEITEN={Ton:()=>[laut('Gesamtlautstärke','vol'),laut('Schläge und Treffer','fx'),laut('Musik und Dorf','amb')],
  Grafik:()=>[zeile('Qualität','Niedrig: schnell, ohne Schatten. Ultra: volle Schärfe.',wahl('q',[['niedrig','Niedrig'],['mittel','Mittel'],['hoch','Hoch'],['ultra','Ultra']])),zeile('Kamera-Wackeln','Bild wackelt bei Treffern',schalter('shake','Kamera-Wackeln')),zeile('Zeitlupe','Kurze Zeitlupe bei harten Treffern',schalter('stop','Zeitlupe'))],
  Blut:()=>[zeile('Blut und Wunden','Aus: keine Wunden, kein Blut zu sehen. Die Folgen der Treffer bleiben.',wahl('blut',[[0,'Aus'],[1,'Wenig'],[2,'Normal'],[3,'Viel']]))],
  Steuerung:()=>[zeile('Tasten-Größe',null,...regler('ks',.7,1.4)),zeile('Tasten-Sichtbarkeit',null,...regler('ko',.3,1))],
  Spiel:()=>[zeile('Schwierigkeit','Gilt ab dem nächsten Kampf',wahl('diff',STUFEN.map((s,i)=>[i,s[0]])))]};
let tab='Ton';
export function einstellungen(danach){if($('#opt'))return;const bd=h('div',{class:'bd'}),tabs=h('div',{class:'tabs2',role:'tablist'}),zeig=n=>{tab=n;bd.replaceChildren(...SEITEN[n]());for(const b of tabs.children)b.setAttribute('aria-selected',b.textContent===n);};
  for(const n in SEITEN)tabs.append(h('button',{role:'tab',on:{click:()=>zeig(n)}},n));const weg=()=>{o.remove();danach?.();},x=h('button',{class:'ib','aria-label':'Zurück',on:{click:weg}});x.innerHTML=ZU;
  const o=h('div',{id:'opt',role:'dialog','aria-modal':'true'},h('div',{class:'opt'},h('header',{},h('h2',{},'Einstellungen'),x),tabs,bd,h('footer',{},h('span',{},'Wird automatisch gespeichert.'),h('button',{class:'bt2',on:{click:weg}},'Fertig'))));o.addEventListener('pointerdown',e=>{if(e.target===o)weg();});document.body.append(o);zeig(tab);}
// ---------- Charakter-Editor ----------
export function editor(api){let platz=aktiv(),D=held(platz),reiter='Rüstung',warte=0;const el=$('#ed');
  const neu=()=>{cancelAnimationFrame(warte);warte=requestAnimationFrame(()=>{sichern(platz,D);api.zeige(D);});},mach=(f,b)=>{f();neu();malen();if(b)api.blick(b);};
  const kn=(k,b)=>h('div',{class:'ch'},WAHL[k].map(([v,n])=>h('button',{'aria-pressed':D[k]===v,on:{click:()=>mach(()=>{D[k]=v;},b)}},n)));
  const fa=(o,k,P,null0)=>h('div',{class:'ch sws'},null0?h('button',{class:'sw ur','aria-label':'Wie am Anfang','aria-pressed':!o[k],on:{click:()=>mach(()=>{delete o[k];})}}):null,P.map(c=>h('button',{class:'sw',style:'background:'+c,'aria-label':'Farbe '+c,'aria-pressed':o[k]===c,on:{click:()=>mach(()=>{o[k]=c;})}})));
  const zl=(n,...x)=>h('div',{class:'ez'},h('h3',{},n),...x),sl=(n,k)=>{const i=h('input',{class:'rg',type:'range',min:0,max:1,step:.01,'aria-label':n});i.value=D[k];const p=()=>i.style.setProperty('--p',i.value*100+'%');p();i.addEventListener('input',()=>{D[k]=+i.value;p();neu();});return h('label',{class:'es'},n,i);};
  const kn2=()=>D.typ==='knecht';
  const R={Rüstung:['ganz',()=>[h('label',{class:'es'},'Name',(()=>{const i=h('input',{class:'nmf',type:'text',maxlength:16,placeholder:'Du',autocomplete:'off'});i.value=D.name;i.addEventListener('input',()=>{D.name=i.value;sichern(platz,D);const b=el.querySelector('.slots [aria-pressed=true] b');if(b)b.textContent=D.name||'Du';});return i;})()),zl('Art',kn('typ')),zl('Schultern',kn('schulter'),D.schulter!=='ohne'&&fa(D,'schulterf',METALL)),zl('Kragen',kn('kragen'),D.kragen!=='ohne'&&fa(D,'kragenf',PALETTE))]],
    Farben:['ganz',()=>FARBTEILE[D.typ].map(([k,n,P])=>zl(n,fa(D.farben,k,P,true)))],
    Helm:['kopf',()=>[kn2()&&zl('Helm',kn('helm'),D.helm!=='ohne'&&fa(D,'helmf',METALL),D.helm!=='ohne'&&h('h3',{},'Rand'),D.helm!=='ohne'&&fa(D,'zierf',METALL)),zl('Zier',kn('zierde'),!['ohne','hoerner'].includes(D.zierde)&&fa(D,'zierdef',PALETTE))]],
    Körper:['ganz',()=>[sl('Größe','hoehe'),sl('Breite','breite'),sl('Arme','arme'),sl('Beine','beine'),sl('Bauch','bauch'),sl('Kopf','kopf'),kn2()&&zl('Haut',fa(D.farben,'haut',HAUT)),kn2()&&zl('Bart',kn('bart','kopf'),D.bart!=='ohne'&&fa(D.farben,'bart',HAAR))]],
    Umhang:['ruecken',()=>[zl('Länge',kn('umhang')),...(D.umhang==='ohne'?[]:[zl('Farbe',fa(D,'uf',PALETTE)),zl('Muster',kn('muster'),D.muster!=='ohne'&&fa(D,'uf2',PALETTE)),zl('Wappen',kn('wappen'),D.wappen&&fa(D,'wappenf',PALETTE))])]],
    Schwert:['schwert',()=>[zl('Form',kn('schwert')),zl('Klinge',fa(D,'klinge',METALL)),zl('Parierstange',fa(D,'parier',METALL)),zl('Griff',fa(D,'griff',PALETTE))]]};
  let alt='';function malen(){const pn=el.querySelector('.pn'),y=alt===reiter?pn?.scrollTop??0:0,tx=el.querySelector('.tabs')?.scrollLeft??0;alt=reiter;
    el.replaceChildren(h('div',{class:'slots'},[0,1,2].map(i=>h('button',{'aria-pressed':i===platz,on:{click:()=>{if(i===platz)return;platz=i;setAktiv(i);D=held(i);api.zeige(D);malen();}}},h('small',{},'Platz '+(i+1)),h('b',{},held(i).name||'Du')))),
      h('div',{class:'tabs'},Object.keys(R).map(n=>h('button',{'aria-pressed':n===reiter,on:{click:()=>{reiter=n;api.blick(R[n][0]);malen();}}},n))),h('div',{class:'pn'},R[reiter][1]()),
      h('div',{class:'efuss'},h('button',{class:'btn',on:{click:()=>mach(()=>{D=zufall(D.name,Math.random,D.typ);})}},'Zufall'),h('button',{class:'btn',on:{click:()=>mach(()=>{D={...structuredClone(VORLAGE[platz]),name:D.name};})}},'Zurücksetzen'),h('button',{class:'btn m',on:{click:()=>{sichern(platz,D);api.fertig();}}},'Fertig')));
    el.querySelector('.pn').scrollTop=y;el.querySelector('.tabs').scrollLeft=tx;}
  malen();api.zeige(D);api.blick(R[reiter][0]);}
// ---------- Hauptmenü ----------
export function menue(api){let sicher=0;
  const los=(id,f)=>{$(id).onclick=()=>{api.klick();f();};};
  los('#go',()=>api.start('liga'));los('#mz',()=>api.start('massaker'));los('#tr',()=>api.start('training'));los('#kf',api.editor);for(const i of ['#st','#st2','#st3'])los(i,()=>einstellungen());
  los('#hw',()=>hilfe(false));los('#hx',()=>{$('#help').hidden=true;api.weiter();});los('#hm',()=>{$('#help').hidden=true;api.menue();});
  $('#lr').onclick=()=>{api.klick();if(!sicher){sicher=1;$('#lr').textContent='Wirklich? Nochmal tippen';setTimeout(()=>{sicher=0;$('#lr').textContent='Liga von vorn';},2600);}else {setStufe(0);sicher=0;$('#lr').textContent='Liga von vorn';auffrischen();}};
  document.addEventListener('click',e=>{if(e.target.closest?.('#opt button,#ed button'))api.klick();});auffrischen();}
export function hilfe(pause){$('#help').hidden=false;$('#help h2').textContent=pause?'Pause':'Steuerung';$('#hx').textContent=pause?'Weiter':'Zurück';$('#hm').hidden=!pause;}
export function auffrischen(){const g=gegner(stufe(),E.diff);$('#lg').textContent='Gegner '+(g.i+1)+' von 8: '+g.n;$('#mzs').textContent=bestes()?'Beste Welle: '+bestes():'Räuber von links und rechts';$('#kfs').textContent=held(aktiv()).name||'Du';}
let vsN=0;export function vs(a,b,unten,modus){const n=++vsN,v=$('#vs');$('#vs1').textContent=a;$('#vs2').textContent=b;$('#vsm').textContent=modus;$('#vst').textContent=unten??'';v.classList.remove('weg');v.hidden=false;for(const e of v.querySelectorAll('.sd,.vv')){e.style.animation='none';void e.offsetWidth;e.style.animation='';}return ()=>{if(n!==vsN)return;v.classList.add('weg');setTimeout(()=>{if(n===vsN)v.hidden=true;},450);};}
