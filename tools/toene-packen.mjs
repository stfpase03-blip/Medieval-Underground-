// Packt assets/sound/*.mp3 in eine Datei, damit das Handy nur einmal laden muss: node tools/toene-packen.mjs
import fs from 'node:fs';const d='assets/sound/',o={};for(const f of fs.readdirSync(d).filter(f=>f.endsWith('.mp3')).sort())o[f.slice(0,-4)]=fs.readFileSync(d+f).toString('base64');fs.writeFileSync(d+'toene.json',JSON.stringify(o));console.log(Object.keys(o).length,'Töne');
