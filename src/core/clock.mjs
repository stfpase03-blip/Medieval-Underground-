export function createClock(step=1/60,maxSteps=5){
 if(!Number.isFinite(step)||step<=0||!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('Invalid clock');
 let accumulator=0;
 return {advance(seconds,tick){if(!Number.isFinite(seconds)||seconds<0)throw new RangeError('Invalid delta'); accumulator=Math.min(accumulator+seconds,step*maxSteps);let count=0;while(accumulator+1e-10>=step&&count<maxSteps){tick(step);accumulator=Math.max(0,accumulator-step);count++;}return count;},reset(){accumulator=0;}};
}
