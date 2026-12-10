/* Colour runs across a hovered label, after Balatro's card editions and seals.
   Stops are mid-dark enough to read on the light page and the dark one. */

const run = (...stops: string[]) => `linear-gradient(100deg, ${[...stops, stops[0]].join(', ')})`;

export const COLOURS: { name: string; fill: string | null }[] = [
  { name: 'Accent', fill: null },
  { name: 'Foil', fill: run('#5b7fa6', '#9fc4e0', '#c9d6e8', '#6f8fb8') },
  { name: 'Holographic', fill: run('#ff5fa2', '#f5b301', '#12b981', '#0ea5e9', '#8b5cf6') },
  { name: 'Polychrome', fill: run('#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7') },
  { name: 'Negative', fill: run('#6d28d9', '#0891b2', '#db2777') },
  { name: 'Gold seal', fill: run('#8a6a12', '#e0a81e', '#f6d365', '#b57f0f') },
  { name: 'Red deck', fill: run('#d7263d', '#fe5f55', '#ff9a3c') },
  { name: 'Blue chips', fill: run('#0057d9', '#009dff', '#35c2e8') },
  { name: 'Mult', fill: run('#fe5f55', '#009dff') },
  { name: 'Tarot', fill: run('#5b2a86', '#a77bd8', '#d4a73a') },
  { name: 'Spectral', fill: run('#0d9488', '#8b5cf6', '#ec4899') },
  { name: 'Lucky card', fill: run('#15803d', '#4ade80', '#eab308') },
];
