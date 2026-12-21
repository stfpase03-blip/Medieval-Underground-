export function validateHit(hit) {
  if (!hit || !['cut','thrust','blunt'].includes(hit.kind) || !['torso','arm','leg','head'].includes(hit.region) || !Number.isFinite(hit.power) || hit.power < 0 || hit.power > 100) throw new RangeError('Invalid hit');
  return hit;
}
