export function createClock(step=1/60,maxSteps=5){
 if(!Number.isFinite(step)||step<=0||!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('Invalid clock');
 let accumulator=0;
 return {advance(seconds,tick){if(!Number.isFinite(seconds)||seconds<0)throw new RangeError('Invalid delta'); accumulator=Math.min(accumulator+seconds,step*maxSteps);let count=0;while(accumulator+1e-10>=step&&count<maxSteps){tick(step);accumulator=Math.max(0,accumulator-step);count++;}return count;},reset(){accumulator=0;}};
}

// Gleichlauf: jedes Bild rechnet genau seine Zeit, aufgeteilt in gleich große Schritte. Kein Rest, deshalb kein Ruckeln.
export function createTakt(grenze=1/80,max=8){let glatt=1/60;
 return {
  // Bildzeit beruhigen: kleine Messfehler glätten, echte Aussetzer begrenzen
  zeit(dt){dt=Math.min(.05,Math.max(0,dt));if(Math.abs(dt-glatt)<glatt*.35)glatt+=(dt-glatt)*.12;else glatt+=(dt-glatt)*.5;return Math.min(glatt,.05);},
  advance(s,tick){if(!Number.isFinite(s)||s<0)throw new RangeError('Invalid delta');if(s<1e-6)return 0;const n=Math.min(max,Math.max(1,Math.ceil(s/grenze-1e-6)));for(let i=0;i<n;i++)tick(s/n);return n;},reset(){}};
}
