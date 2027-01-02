// The search of the shop and of the admin. Both projects have the same file: change them together.
// It finds other spellings ("daal"), plurals, other languages ("jeera", "komijn"), glued words and typing mistakes, and puts the best first.

/** Words that mean the same here: English, Hindi, Dutch and French. */
const SAME = [
  'rice chawal rijst riz', 'flour atta maida meel bloem farine', 'besan gram chickpea', 'lentil dal pulse linze linzen lentille', 'chickpea chana channa chole kikkererwt kikkererwten',
  'turmeric haldi kurkuma curcuma', 'cumin jeera zeera komijn', 'coriander dhania cilantro koriander', 'chili chilli chilly mirch mirchi chilipeper piment', 'pepper peper poivre',
  'cardamom cardamon elaichi kardemom cardamome', 'clove laung kruidnagel', 'cinnamon dalchini kaneel cannelle', 'asafoetida hing', 'fenugreek methi fenegriek', 'mustard rai sarson mosterd moutarde',
  'ginger adrak gember gingembre', 'garlic lahsun lasun knoflook ail', 'onion pyaz ui ajuin oignon', 'potato aloo aardappel', 'okra bhindi ladyfinger', 'spinach palak spinazie', 'kidney rajma nierboon',
  'bean boon bonen haricot', 'mung moong mungbean', 'urad urid udad', 'toor tur tuvar arhar', 'poha avalakki avalaki', 'semolina sooji suji rava griesmeel semoule', 'salt namak zout sel', 'sugar cheeni shakkar suiker sucre',
  'jaggery gud gur', 'milk doodh melk lait', 'yogurt yoghurt dahi curd', 'oil tel olie huile', 'tea chai thee', 'coffee koffie', 'coconut nariyal kokos kokosnoot coco', 'almond badam amandel amande',
  'cashew kaju', 'raisin kishmish rozijn', 'peanut groundnut mungfali moongfali pinda cacahuete', 'tamarind imli', 'pickle achar achaar', 'papad papadum poppadom pappadam', 'snack namkeen', 'biscuit cookie koek koekje',
  'mango aam', 'lemon lime nimbu limoen citroen citron', 'sesame til sesam', 'fennel saunf venkel', 'ajwain carom', 'nigella kalonji', 'sabudana sago tapioca', 'paratha parotta parantha', 'flatbread roti chapati naan',
  'chicken murgh kip poulet', 'fish machli vis poisson', 'spice masala kruiden epice', 'vegetable veg sabzi groente legume', 'frozen diepvries surgele', 'banana kela banaan', 'fryums murukku murruku chakli',
  'kg kilo kilogram', 'g gr gram', 'l liter litre ltr', 'ml milliliter'
].map((line) => line.split(' '));
/** Words that say nothing about what is wanted. */
const FILLER = new Set('a an and the for of with in on to my me show find search some buy please'.split(' '));

/** Small letters, no accents, and only words and numbers: "Crème 1kg" is "creme", "1", "kg". */
export const wordsOf = (text: string): string[] =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/(\d)(?=\p{L})|(\p{L})(?=\d)/gu, '$& ').match(/[\p{L}\p{N}]+/gu) ?? [];

const isNumber = (word: string) => /^\d+$/.test(word);

/** One of it: "lentils" is "lentil". */
const single = (word: string) =>
  word.length < 4 ? word : word.replace(/ies$/, 'y').replace(/oes$/, 'o').replace(/(sh|ch|x|ss)es$/, '$1').replace(/([^s])s$/, '$1');

/** How it sounds: "daal" and "dal", "ghee" and "ghi", "chilly" and "chilli" are the same. */
const soundOf = (word: string) =>
  single(word).replace(/ph/g, 'f').replace(/([bdgkt])h/g, '$1').replace(/sh/g, 's').replace(/w/g, 'v').replace(/z/g, 'j').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/y/g, 'i').replace(/(.)\1+/g, '$1');

const meaningsOf = (word: string) => {
  const one = single(word);
  return new Set(SAME.filter((same) => same.some((other) => single(other) === one)).flat().map(single));
};

/** How many letters are wrong, missing, extra or swapped. */
const mistakes = (a: string, b: string) => {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const now = [i];
    for (let j = 1; j <= b.length; j += 1) {
      now[j] = Math.min(last[j] + 1, now[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], before[j - 2] + 1);
    }
    before = last;
    last = now;
  }
  return last[b.length];
};

type Wanted = { word: string; one: string; sound: string; meanings: Set<string> };

/** How well one typed word fits one word of a name. 0 is not at all. */
const fit = ({ word, one, sound, meanings }: Wanted, token: string): number => {
  if (token === word) return 10;
  // 12 is not 120, but a part of a phone number or order code is enough.
  if (isNumber(word)) return word.length >= 3 && isNumber(token) && token.includes(word) ? 7 : 0;
  if (single(token) === one) return 9;
  if (token.startsWith(word)) return 8;
  if (word.length >= 3 && soundOf(token) === sound) return 7;
  if (meanings.has(single(token))) return 6;
  return sound.length >= 4 && soundOf(token).startsWith(sound) ? 5 : 0;
};

/** With typing mistakes, or in the middle of a word. Only asked when nothing fits properly, so "rice" never finds "price". */
const fitLoosely = ({ word }: Wanted, token: string) => {
  if (word.length < 4 || isNumber(word) || token.length < 3) return 0;
  if (token.includes(word)) return 4;
  const most = word.length < 8 ? 1 : 2;
  if (word[0] !== token[0] && word.length < 6) return 0;
  // Also while still typing: the beginning of a longer word.
  const near = Math.min(...[token, token.slice(0, word.length - 1), token.slice(0, word.length), token.slice(0, word.length + 1)].map((part) => mistakes(word, part)));
  return near <= most ? 4 - near : 0;
};

/** `more`: what else may be searched, which counts less than the name. `boost`: higher or lower in the list. */
export type Row<T> = { item: T; label: string; more?: string; boost?: number };
export type Result<T> = { found: T[]; best: number }[];

const wantedFrom = (text: string): Wanted[] => {
  const words = [...new Set(wordsOf(text))];
  const useful = words.filter((word) => !FILLER.has(word));
  return (useful.length ? useful : words).slice(0, 12).map((word) => ({ word, one: single(word), sound: soundOf(word), meanings: meaningsOf(word) }));
};

/** Whether the letters start at the beginning of a word, with the spaces left out: "basmatirice", "chick pea". */
const hasGlued = (tokens: string[], glued: string) => glued.length >= 5 && tokens.some((_, index) => tokens.slice(index).join('').startsWith(glued));

/**
 * Searches several lists as one. All words must fit; only when nothing does, typing mistakes and a part of the words are enough (`isClosest`).
 * `mayGuess`: false while lists are still loading, so that no guess is shown before the real answer.
 */
export const findIn = <T,>(lists: Row<T>[][], text: string, mayGuess = true): { lists: Result<T>; isClosest: boolean } => {
  const wanted = wantedFrom(text);
  const nothing = { lists: lists.map(() => ({ found: [], best: 0 })), isClosest: false };
  if (!wanted.length) return nothing;
  const glued = wordsOf(text).join('');
  const rows = lists.map((list) => list.map((row) => {
    const name = wordsOf(row.label);
    const more = wordsOf(row.more ?? '');
    const score = (rate: typeof fit) => wanted.map((one) => Math.max(0, ...name.map((token) => rate(one, token)), ...more.map((token) => rate(one, token) * 0.4)));
    return { row, name, isGlued: hasGlued(name, glued), scores: score(fit), score };
  }));
  const every = rows.flat();
  const unknown = wanted.map((_, index) => !every.some(({ scores }) => scores[index] > 0));
  let isClosest = false;
  if (mayGuess && unknown.some(Boolean) && !every.some(({ isGlued }) => isGlued)) {
    isClosest = true;
    for (const line of every) {
      const loose = line.score(fitLoosely);
      line.scores = line.scores.map((value, index) => (unknown[index] ? loose[index] : value));
    }
  }
  const countOf = ({ scores, isGlued }: (typeof every)[number]) => (isGlued ? wanted.length : scores.filter((value) => value > 0).length);
  let least = wanted.length;
  if (mayGuess && !every.some((line) => countOf(line) === least)) {
    isClosest = true;
    least = every.reduce((most, line) => Math.max(most, countOf(line)), 0);
    if (least < wanted.length / 2) return nothing;
  }
  const phrase = wordsOf(text).join(' ');
  const total = ({ row, name, scores, isGlued }: (typeof every)[number]) => {
    const label = name.join(' ');
    const sum = scores.reduce((all, value) => all + value, 0) / wanted.length;
    const order = label === phrase ? 8 : label.startsWith(phrase) ? 5 : ` ${label}`.includes(` ${phrase}`) ? 3 : 0;
    return (isGlued ? Math.max(sum, 8) : sum) + order + Math.min(1, wanted.length / Math.max(1, name.length)) + (row.boost ?? 0);
  };
  return {
    isClosest: isClosest && every.some((line) => countOf(line) >= least),
    lists: rows.map((list) => {
      const fitting = list.filter((line) => countOf(line) >= least).map((line) => ({ item: line.row.item, value: total(line) })).sort((a, b) => b.value - a.value);
      return { found: fitting.map(({ item }) => item), best: fitting[0]?.value ?? 0 };
    })
  };
};

/** A name in parts, with the letters that fit marked. */
export const markFound = (label: string, text: string): { text: string; isHit: boolean }[] => {
  const wanted = wantedFrom(text);
  return (label.match(/[\p{L}\p{M}]+|\p{N}+|[^\p{L}\p{M}\p{N}]+/gu) ?? []).flatMap((part) => {
    const [token] = wordsOf(part);
    if (!token) return [{ text: part, isHit: false }];
    const begin = wanted.find(({ word }) => token.startsWith(word) && !isNumber(word));
    if (begin && token.length === part.length) return [{ text: part.slice(0, begin.word.length), isHit: true }, { text: part.slice(begin.word.length), isHit: false }].filter((piece) => piece.text);
    return [{ text: part, isHit: wanted.some((one) => fit(one, token) > 0 || fitLoosely(one, token) >= 3) }];
  });
};
