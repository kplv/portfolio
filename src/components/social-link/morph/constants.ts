/* Lists the links' settings choose from: /canvas, the Links panel and
   home-links.ts share them. */

/** one pass of the flowing colour, ms */
export const FLOW_SPEEDS: { name: string; ms: number }[] = [
  { name: 'Crawl', ms: 10000 },
  { name: 'Slow', ms: 6500 },
  { name: 'Medium', ms: 4000 },
  { name: 'Fast', ms: 2400 },
  { name: 'Frantic', ms: 1400 },
];

/** easings the widening can take, for /canvas and the dials */
export const GROW_EASES: { name: string; value: string }[] = [
  { name: 'Ease out', value: 'cubic-bezier(0.23, 1, 0.32, 1)' },
  { name: 'iOS drawer', value: 'cubic-bezier(0.32, 0.72, 0, 1)' },
  { name: 'Ease in out', value: 'cubic-bezier(0.77, 0, 0.175, 1)' },
  // springs, sampled: settle in about the first 60% of the time
  {
    name: 'Spring, soft',
    value:
      'linear(0, 0.102, 0.303, 0.509, 0.681, 0.808, 0.895, 0.949, 0.98, 0.996, 1.004, 1.006, 1.006, 1.005, 1.004, 1.002, 1.001, 1.001, 1, 1, 1, 1, 1, 1, 1)',
  },
  {
    name: 'Spring, bouncy',
    value:
      'linear(0, 0.107, 0.327, 0.561, 0.757, 0.897, 0.984, 1.029, 1.045, 1.044, 1.035, 1.024, 1.014, 1.007, 1.002, 0.999, 0.998, 0.998, 0.998, 0.999, 0.999, 1, 1, 1, 1)',
  },
  { name: 'Linear', value: 'linear' },
];
