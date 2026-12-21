export function injuryEffects(wounds) {
  const penalty = region => Math.max(0.25, 1 - wounds.filter(w => w.region === region).reduce((s,w)=>s+w.power,0)/200);
  return { mobility: penalty('leg'), handling: penalty('arm') };
}
