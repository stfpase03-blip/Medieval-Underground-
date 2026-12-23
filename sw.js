// Lädt immer den neuesten Stand. Unveränderte Dateien kommen aus dem Speicher des Handys; ohne Netz läuft der letzte Stand.
// Erkennung: GitHub Pages gibt allen Dateien einer Veröffentlichung dieselbe Zeit (last-modified).
const VOR='medieval-',META=VOR+'meta';
let stand=null;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const zeit=r=>r.headers.get('last-modified');
const holeStand=async()=>stand??=await (await caches.open(META)).match('stand').then(r=>r?.text())??null;
async function seite(req){
  try{
    const r=await fetch(req.url,{cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(!r.ok||!zeit(r))return r;
    stand=zeit(r);
    await (await caches.open(META)).put('stand',new Response(stand));
    await (await caches.open(VOR+stand)).put('seite',r.clone());
    for(const k of await caches.keys())if(k.startsWith(VOR)&&k!==META&&k!==VOR+stand)await caches.delete(k);
    return r;
  }catch(err){
    const s=await holeStand(),alt=s&&await (await caches.open(VOR+s)).match('seite');
    if(alt)return alt;throw err;
  }
}
// Ohne „no-cache“ würde der Browser alten Spielcode bis zu 10 Minuten am Service Worker vorbei benutzen.
const frisch=r=>{const h=new Headers(r.headers);h.set('cache-control','no-cache');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});};
async function datei(req){
  const s=await holeStand();
  if(!s)return fetch(req.url,{cache:'no-cache'});
  const c=await caches.open(VOR+s),da=await c.match(req.url);
  if(da)return frisch(da);
  const r=await fetch(req.url,{cache:'no-cache'});
  if(r.status===200&&zeit(r)===s)await c.put(req.url,r.clone()).catch(()=>{});
  return r.ok?frisch(r):r;
}
// Grafik-Bibliothek und Schriften haben feste Versionen und bleiben gespeichert.
async function fremd(req){
  const c=await caches.open(META),da=await c.match(req.url);
  if(da)return da;
  const r=await fetch(req);
  if(r.ok||r.type==='opaque')await c.put(req.url,r.clone()).catch(()=>{});
  return r;
}
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||r.headers.has('range'))return;
  if(r.mode==='navigate')e.respondWith(seite(r));
  else if(u.origin===location.origin&&u.href.startsWith(self.registration.scope))e.respondWith(datei(r));
  else if(['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'].includes(u.hostname))e.respondWith(fremd(r));
});
