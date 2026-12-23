// Web-App über GitHub Pages: hält das Spiel aktuell. In der Claude-Vorschau und auf anderen Seiten macht es nichts.
const stand=async()=>{
  const r=await fetch(new URL('./index.html?stand',document.baseURI),{method:'HEAD',cache:'no-store'});
  return r.ok?r.headers.get('last-modified'):null; // GitHub Pages: ändert sich bei jeder Veröffentlichung
};
// Neu laden nur im Hauptmenü, nie im Kampf oder im Editor.
export const darfNeuLaden=(d=document)=>{
  const zu=id=>{const e=d.getElementById(id);return !e||e.hidden;};
  return !zu('menu')&&['help','opt','ed','vs','ende','boot','story'].every(zu);
};
export function starteWebApp(){
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
  let start=null,neu=false,zuletzt=0,laeuft=false;
  const pruefen=async()=>{
    if(document.hidden||laeuft)return;
    if(!neu&&Date.now()-zuletzt>20000){
      laeuft=true;zuletzt=Date.now();
      try{const s=await stand();if(s){if(!start)start=s;else if(s!==start)neu=true;}}catch{}
      laeuft=false;
    }
    if(neu&&!laeuft&&darfNeuLaden()){
      laeuft=true;
      // Spielcode vom allerersten Start liegt noch im Browser-Speicher: vorher frisch holen.
      const code=performance.getEntriesByType('resource').map(e=>e.name).filter(u=>u.startsWith(location.origin)&&/\.(mjs|css)$/.test(u));
      await Promise.allSettled(code.map(u=>fetch(u,{cache:'reload'})));
      location.reload();
    }
  };
  pruefen();setInterval(pruefen,5000);
  document.addEventListener('visibilitychange',()=>{zuletzt=0;pruefen();});
}
if(typeof location!=='undefined'&&/(\.github\.io|^localhost)$/.test(location.hostname))starteWebApp();
