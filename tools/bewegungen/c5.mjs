import fs from 'fs';import {Q} from './c3.mjs';import {sub,mad,len} from '/home/claude/medieval-underground-/src/duel/math.mjs';
const {default:ALT}=await import('/home/claude/work/basis/clips_alt.mjs');const out={...ALT},R=x=>Math.round(x*1000)/1000;
// Name, Paket, Clip, Bilder von/bis, Trefferfenster (Sekunden ab Anfang)
const L=[['H1','oa','Sword_Heavy_Combo',4,21,.28,.40],['H2','oa','Sword_Heavy_Combo',25,41,.27,.35],['H3','oa','Sword_Heavy_Combo',46,62,.21,.29],['H4','oa','Sword_Heavy_Combo',68,94,.27,.38],['S','d1','Sword_Attack',6,25,.19,.29],['K','kk','1H_Melee_Attack_Slice_Diagonal',5,22,.20,.29],['W','kk','2H_Melee_Attack_Spin',20,42,.46,.60],['T','kk','Unarmed_Melee_Attack_Kick',2,26,.24,.4]];
const info={};
for(const [k,q,n,a,b,h0,h1] of L){let f=Q[q].extract(n).f.map(x=>structuredClone(x));
 if(q==='kk')for(const x of f){for(const s of ['fl','fr']){x[s][0]*=.42;x[s][1]=Math.max(.1,x[s][1]-.26);x[s][2]=x[s][2]*.62+(s==='fl'?.12:-.08);}const dz=x.hp[2]*.5,dy=.93-1.0;x.hilt[2]-=dz;x.hl[2]-=dz;x.hp[2]-=dz;x.hp[1]+=dy;x.hilt[1]+=dy;x.hl[1]+=dy;}
 // Vorwärtsweg aus dem Standfuß: der tiefere Fuß bleibt stehen, der Körper geht vor
 const rz=[0];for(let i=1;i<f.length;i++){const A=f[i-1],B=f[i],s=(A.fl[1]+B.fl[1]<A.fr[1]+B.fr[1]-.02)?['fl']:(A.fr[1]+B.fr[1]<A.fl[1]+B.fl[1]-.02)?['fr']:['fl','fr'],d=s.map(z=>A[z][2]-B[z][2]);rz.push(rz[i-1]+(q==='kk'?0:Math.max(0,Math.min(...d.map(Math.abs))===Math.abs(d[0])?d[0]:d[1]??d[0])));}
 f=f.slice(a,b+1);const r=rz.slice(a,b+1).map(v=>v-rz[a]);
 out[k]={fps:30,n:f.length,f:f.map((q,i)=>[r[i],...q.hp,...q.hq,...q.cq,...q.nq,...q.hilt,...q.dir,...q.hl,q.fl[0],q.fl[1],q.fl[2]+r[i],q.fr[0],q.fr[1],q.fr[2]+r[i],r[i],r[i],...q.bl,...q.br].map(R))};
 const at=t=>f[Math.round(t*30)],tip=x=>mad(x.hilt,x.dir,.92),hs=[];let s='';for(let i=0;i<f.length;i++){const t=tip(f[i]),v=i?len(sub(t,tip(f[i-1])))*30:0;if(i/30>=h0-.02&&i/30<=h1+.02){hs.push(t[1]);}s+=`${(i/30).toFixed(2)}:${v.toFixed(0)}(${t.map(x=>x.toFixed(1))}) `;}
 info[k]={h0:R(hs.reduce((a,b)=>a+b,0)/hs.length),weg:R(r[Math.round(h0*30)]),ges:R(r.at(-1))};console.log(k,JSON.stringify(info[k]),s);}
fs.writeFileSync('/home/claude/medieval-underground-/src/duel/clips.mjs','// Schwertbewegungen, alle CC0, umgerechnet mit 30 Bildern/s: "Universal Animation Library" 1 und 2 von Quaternius (A-D, G, H1-H4, S), "Adventurers" von Kay Lousberg (K, W, T).\n// je Bild: Weg, Becken xyz, Becken-, Brust-, Kopfdrehung, Griff, Klinge, linke Hand, Fuß L, Fuß R, Standweg L/R, Fußdrehung L/R\nexport default '+JSON.stringify(out)+';\n');
