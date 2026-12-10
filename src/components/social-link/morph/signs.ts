/* Pools of symbols a name can turn into. A hover draws as many different ones
   as the name has letters, afresh each time. */

const split = (s: string) =>
  Array.from(new Intl.Segmenter().segment(s.replace(/ /g, '')), (g) => g.segment);

/* U+FE0E asks for a symbol's plain text drawing, so it can take a colour */
const text = (s: string) => split(s).map((c) => `${c}︎`);

export interface SignSet {
  name: string;
  glyphs: string[];
  /** drawn in the text colour, so a gradient can run across them */
  tintable: boolean;
  /** whole inputs: a hover shows one of these, never loose glyphs */
  codes?: string[];
  /** words, not signs: a hover always shows exactly this */
  phrase?: string;
}

const emoji = (name: string, glyphs: string): SignSet => ({
  name,
  glyphs: split(glyphs),
  tintable: false,
});
const symbols = (name: string, glyphs: string): SignSet => ({
  name,
  glyphs: text(glyphs),
  tintable: true,
});

/* Helldivers 2 stratagem inputs, as listed on helldivers.wiki.gg */
const STRATAGEMS = [
  '↑↓→←↑', // Reinforce
  '↑↓→↑', // SOS Beacon
  '↓↓↑→', // Resupply
  '↓↑←↓↑→↓↑', // Hellbomb
  '↑→→', // Eagle Strafing Run
  '↑→↓→', // Eagle Airstrike
  '↑→↓↓→', // Eagle Cluster Bomb
  '↑→↓↑', // Eagle Napalm Airstrike
  '↑→↓↓↓', // Eagle 500kg Bomb
  '→→↑', // Orbital Precision Strike
  '→→→', // Orbital Airburst Strike
  '→→↓→', // Orbital Gas Strike
  '→→←↓', // Orbital EMS Strike
  '→→↓↑', // Orbital Smoke Strike
  '→→↓←→↓', // Orbital 120mm HE Barrage
  '→↓↑↑←↓↓', // Orbital 380mm HE Barrage
  '→↓→↓→↓', // Orbital Walking Barrage
  '→↓←↑↑', // Orbital Gatling Barrage
  '→↓↑→↓', // Orbital Laser
  '→↑↓↓→', // Orbital Railcannon Strike
  '↓↑↑↓↑', // Jump Pack
  '↓←↓↑→', // Machine Gun
  '↓←→↑↓', // Anti-Materiel Rifle
  '↓←↓↑↑←', // Stalwart
  '↓←→→←', // Recoilless Rifle
  '↓←↑↓↑', // Flamethrower
  '↓←↓↑↑→', // Autocannon
  '↓→↓↑←→', // Railgun
  '↓↓↑↓↓', // Spear
  '↓↑→→↑', // Machine Gun Sentry
  '↓↑→←', // Gatling Sentry
  '↓↑→→↓', // Mortar Sentry
  '↓↓←→←→', // Shield Generator Relay
];

/* no U+FE0E here: with it, Safari draws some arrows much smaller than others */
const combos: SignSet = {
  name: 'Combos',
  glyphs: split('← ↑ → ↓'),
  tintable: true,
  codes: STRATAGEMS,
};

export type LinkKey = 'linkedin' | 'arena' | 'about';

/* a pack for what is behind each link: work and career, collecting and
   pictures, the person */
const RELATED: Record<LinkKey, SignSet> = {
  linkedin: emoji('Related', '💼 🤝 📈 🎓 🏢 🧑‍💻 📊 🗓️ ✉️ 📎 🏆 🚀 🎯 📝 👔 ☎️'),
  arena: emoji('Related', '🖼️ 🗂️ 📌 🧩 📷 🎞️ 🗃️ 🪩 🐚 💎 🎨 📚 🔖 🧷 🪞 🏺'),
  about: emoji('Related', '👋 🙂 🧔 ✏️ 🎨 ☕ 🌍 🎧 🚲 💡 🛠️ 🪴 📖 🧠 ✨ 🏡'),
};

/* a line about what is behind each link, in place of its name */
const phrase = (text: string): SignSet => ({ name: 'Copy', glyphs: [], tintable: true, phrase: text });
const COPY: Record<LinkKey, SignSet> = {
  linkedin: phrase('More work'),
  arena: phrase('More pics'),
  about: phrase('More me'),
};

/** the chosen set, as it is for one link */
export const setFor = (index: number, link: LinkKey): SignSet =>
  SIGNS[index].name === 'Related'
    ? RELATED[link]
    : SIGNS[index].name === 'Copy'
      ? COPY[link]
      : SIGNS[index];

export const SIGNS: SignSet[] = [
  // stands for whichever of RELATED fits the link
  RELATED.linkedin,
  // stands for whichever line of COPY belongs to the link
  COPY.linkedin,
  emoji('Work', '💼 🤝 📈 🧠 🚀 🎯 💬 📎 🗂️ 📌 🔗 🧩 ✏️ 📐 💡 🛠️'),
  emoji('Joker', '🃏 🎲 🎰 💰 🪙 👑 💎 🔮 🧿 🎩 🍒 🌶️ 🔥 ⚡ 🌀 🎭'),
  emoji('Fruit machine', '🍒 🍋 🍊 🍇 🍉 🍓 🍑 🍍 🥝 🍌 🍐 🫐 🥭 🍏'),
  emoji('Garden', '🌵 🍄 🌿 🪴 🌸 🌼 🌻 🍀 🐚 🐝 🦋 🐌 🌊 🌈'),
  emoji('Space', '🪐 🌍 🌙 ⭐ 🌟 ☄️ 🚀 🛸 👽 🔭 🌌 🌠 🌞 🛰️'),
  emoji('Hands', '👋 🤝 👉 👌 🫶 ✌️ 🤘 🤙 👏 🙌 🤞 🫰 👍 🖖'),
  emoji('Faces', '😀 😎 🤓 🥸 🤩 😜 🫠 🤠 🥳 😇 🫡 🤖 👻 😺'),
  emoji('Snacks', '🍕 🍔 🌮 🍩 🍪 🍿 🥨 🍣 🍜 🧁 🍦 🥐 ☕ 🧃'),
  symbols('Suits', '♠ ♥ ♦ ♣ ♤ ♡ ♢ ♧ ★ ☆ ♛ ♞ ♜ ♝'),
  symbols('Stars', '✦ ✧ ✶ ✷ ✸ ✹ ✺ ✻ ✼ ✽ ❋ ❉ ✱ ✲'),
  combos,
  symbols('Shapes', '● ○ ◆ ◇ ■ □ ▲ △ ▼ ▽ ◐ ◑ ◒ ◓'),
  symbols('Dice and chess', '⚀ ⚁ ⚂ ⚃ ⚄ ⚅ ♔ ♕ ♖ ♗ ♘ ♙ ♚ ♟'),
  symbols('Blocks', '▓ ▒ ░ █ ▌ ▐ ▀ ▄ ▖ ▗ ▘ ▝ ▚ ▞'),
  symbols('Maths', '∑ ∆ ∏ √ ∞ ≈ ≠ ≡ ⊕ ⊗ ∫ ∂ π µ'),
  symbols('Runes', 'ᚠ ᚢ ᚦ ᚨ ᚱ ᚲ ᚷ ᚹ ᚺ ᚾ ᛁ ᛃ ᛇ ᛈ ᛉ ᛋ'),
  // from the type case
  symbols('Marks', '¶ § † ‡ ※ ⁂ ‽ № @ & # %'),
  symbols('Brackets', '{ } [ ] ( ) ⟨ ⟩ « » ‹ ›'),
  symbols('Code', '/ \\ | _ = + * ; : < > ~ ^'),
  symbols('Ornaments', '❦ ❧ ☙ ✿ ❀ ❁ ✾ ❃ ✤ ✥'),
  symbols('Keys', '⌘ ⌥ ⇧ ⌃ ⏎ ⌫ ⇥ ⎋ ⇪ ⌦'),
  symbols('Greek', 'α β γ δ ε λ μ π σ φ ψ ω Σ Ω'),
  symbols('Money', '€ $ £ ¥ ₩ ₿ ₹ ₺ ₴ ₽ ¢'),
  symbols('Lines', '┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼ ╳ ╱ ╲'),
  symbols('Braille', '⠃ ⠏ ⠗ ⠞ ⠿ ⠵ ⠺ ⠽ ⠭ ⠧'),
];

/** everything exactly `count` characters long: one code, or two with a space between */
function fitting(codes: string[], count: number): string[] {
  const whole = codes.filter((code) => code.length === count);
  const pairs = codes.flatMap((a) =>
    codes
      .filter((b) => b !== a && a.length + 1 + b.length === count)
      .map((b) => `${a} ${b}`),
  );
  const found = [...whole, ...pairs];
  // a name too short or too long for either: cut a run of codes to length
  return found.length ? found : [codes.join(' ').slice(0, count)];
}

/** `count` different glyphs from a set, in a new order each call */
export function draw(set: SignSet, count: number): string {
  if (set.phrase) return set.phrase;
  if (set.codes) {
    const options = fitting(set.codes, count);
    return options[Math.floor(Math.random() * options.length)];
  }
  const pool = [...set.glyphs];
  let out = '';
  for (let i = 0; i < count; i++) {
    if (!pool.length) pool.push(...set.glyphs);
    out += pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  }
  return out;
}

/** the same pick every time for a seed, for a held state that must not differ between server and client */
export function drawFixed(set: SignSet, count: number, seed = 0): string {
  if (set.phrase) return set.phrase;
  if (set.codes) {
    const options = fitting(set.codes, count);
    return options[(seed * 3 + 1) % options.length];
  }
  return Array.from(
    { length: count },
    (_, i) => set.glyphs[(seed * 3 + i * 5 + 1) % set.glyphs.length],
  ).join('');
}

/** the packs of emoji, the link-specific ones included */
export const EMOJI_PACKS: SignSet[] = [
  ...Object.values(RELATED),
  ...SIGNS.filter((set) => !set.tintable && set.name !== 'Related'),
];

/* small themes for what is behind each link: a surprise takes one, so its few
   emoji read together, as a little joke about the link */
export const LINK_PACKS: Record<LinkKey, SignSet[]> = {
  linkedin: [
    emoji('Office', '💼 🖥️ 📎 🗂️ 📅 ☕ 🖊️ 📋'),
    emoji('Growth', '📈 🚀 🎯 🏆 💡 ⭐ 💪 🔝'),
    emoji('People', '🤝 👋 🧑‍💻 👩‍💼 🗣️ 💬 ✉️ 🎓'),
  ],
  arena: [
    emoji('Pictures', '🖼️ 📷 🎞️ 🎨 🖍️ 📸 🌅 🗺️'),
    emoji('Collecting', '📌 🗃️ 🧷 🔖 📚 🗂️ 🧩 🪄'),
    emoji('Finds', '🐚 💎 🪩 🏺 🪞 🍄 🌸 🦋'),
  ],
  about: [
    emoji('Rides', '🚲 🛞 ⛰️ 🌲 🗺️ 🌤️ 🏁 💨'),
    emoji('Days', '☕ 🎧 📖 🪴 🍜 🏡 🌙 🎮'),
    emoji('Making', '✏️ 🛠️ 🎨 💡 🧠 ✨ 🧪 🎛️'),
  ],
};

/** a few emoji from one of `packs` picked at random: between `min` and `max` of them */
export function drawSurprise(packs: SignSet[] = EMOJI_PACKS, min = 3, max = 5): string {
  const pack = packs[Math.floor(Math.random() * packs.length)];
  return draw(pack, min + Math.floor(Math.random() * (max - min + 1)));
}
