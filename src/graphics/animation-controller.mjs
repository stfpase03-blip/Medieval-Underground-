// Explicit clip mapping avoids guessing names across different rigs.
export function createAnimationController(groups, mapping) {
  const clips = new Map(groups.map(g => [g.name,g]));
  let active = null;
  let state = null;
  return {
    play(next, loop = true) {
      const clip = clips.get(mapping[next]);
      if (!clip) return false;
      if (active === clip && state === next && loop) return true;
      if (active) active.stop();
      clip.start(loop);
      active = clip;
      state = next;
      return true;
    },
    stop() { if (active) active.stop(); active = null; state = null; },
    missing() { return Object.keys(mapping).filter(key => !clips.has(mapping[key])); }
  };
}
