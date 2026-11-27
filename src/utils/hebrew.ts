// Hebraico: normalizacao, casamento de flexao e divisao com niqqud.

// O cache de `isHebrewMatch` e por motor de flexao; fica com a funcao que o usa.

export const stripNiqqud = (word: string) => {
  return word.replace(/[\u0591-\u05C7\u05EF]/g, '');
};

// Remove só cantilação/pontuação (te'amim, maqaf, paseq, sof pasuq) — MANTÉM
// vogais, dagesh e pontos shin/sin. Serve para comparar homógrafos: שָׁם ≠ שֵׁם.
export const stripHebrewCantillation = (word: string): string => {
  return Array.from(word)
    .filter((ch) => {
      const cp = ch.codePointAt(0)!;
      if (cp >= 0x0591 && cp <= 0x05af) return false; // te'amim
      if (cp === 0x05bd || cp === 0x05be || cp === 0x05bf || cp === 0x05c0) return false; // meteg/maqaf/rafe/paseq
      if (cp >= 0x05c3 && cp <= 0x05c6) return false; // sof pasuq e marcas
      return true;
    })
    .join('');
};

export const normalizeHebrew = (word: string) => {
  return stripNiqqud(word)
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u0591-\u05AF\u05BD\u05C3]/g, '') // Cantillation
    .replace(/[\u05B0-\u05BC\u05C1\u05C2\u05C4\u05C5\u05C7]/g, '') // Vowels/Points
    .normalize('NFD') // Decompose
    .replace(/שׂ/g, 'ש')
    .replace(/שׁ/g, 'ש')
    .replace(/ך/g, 'כ')
    .replace(/ם/g, 'מ')
    .replace(/ן/g, 'נ')
    .replace(/ף/g, 'פ')
    .replace(/ץ/g, 'צ');
};

const VALID_PREFIXES = [
  '',
  'ו',
  'ה',
  'ב',
  'ל',
  'מ',
  'כ',
  'ש',
  'וה',
  'וב',
  'ול',
  'ומ',
  'וכ',
  'הו',
  'הא',
  'וי',
  'ות',
  'וא',
  'ונ',
  'תי',
  'ת',
  'י',
  'נ',
  'א',
  'שה',
  'שב',
  'של',
  'שמ',
  'שכ',
  'ושה',
  'ושב',
  'ושל',
  'ושמ',
  'ושכ',
  'מב',
  'מה',
  'והה',
  'והב',
  'והל',
  'והם',
  'והכ',
  'והש',
  'ויל',
  'ויב',
  'ויה',
  'וימ',
  'ויכ',
  'ויש',
];
const VALID_SUFFIXES = [
  '',
  'ים',
  'ות',
  'ו',
  'ה',
  'י',
  'נו',
  'כם',
  'כן',
  'ם',
  'ן',
  'ך',
  'הם',
  'הן',
  'יו',
  'יה',
  'יהם',
  'ת',
  'תי',
  'תם',
  'תן',
  'תה',
  'נוה',
  'הו',
  'נה',
  'נא',
  'ני',
  'ונו',
  'יהו',
  'יהן',
  'הו',
];

let NORM_PREFIXES: string[] | null = null;
let NORM_SUFFIXES: string[] | null = null;

const HEBREW_MATCH_CACHE = new Map<
  string,
  { isMatch: boolean; prefixLen: number; suffixLen: number }
>();

export const isHebrewMatch = (
  textWord: string,
  lemma: string,
): {
  isMatch: boolean;
  prefixLen: number;
  suffixLen: number;
  normWord: string;
  validPs: { orig: string; norm: string }[];
  validSs: { orig: string; norm: string }[];
} => {
  const normWord = normalizeHebrew(textWord);

  if (!NORM_PREFIXES) NORM_PREFIXES = VALID_PREFIXES.map((p) => normalizeHebrew(p));
  if (!NORM_SUFFIXES) NORM_SUFFIXES = VALID_SUFFIXES.map((s) => normalizeHebrew(s));

  // Find all valid prefixes and suffixes (sorted by length descending for better matching)
  const validPs = VALID_PREFIXES.map((p, i) => ({ orig: p, norm: NORM_PREFIXES![i] }))
    .filter((p) => normWord.startsWith(p.norm))
    .sort((a, b) => b.norm.length - a.norm.length);
  const validSs = VALID_SUFFIXES.map((s, i) => ({ orig: s, norm: NORM_SUFFIXES![i] }))
    .filter((s) => normWord.endsWith(s.norm))
    .sort((a, b) => b.norm.length - a.norm.length);

  if (lemma === '') {
    // Search mode
    return { isMatch: false, prefixLen: 0, suffixLen: 0, normWord, validPs, validSs };
  }

  const cacheKey = `${textWord}:${lemma}`;
  if (HEBREW_MATCH_CACHE.has(cacheKey)) {
    const cached = HEBREW_MATCH_CACHE.get(cacheKey)!;
    return { ...cached, normWord, validPs, validSs };
  }

  const normLemma = normalizeHebrew(lemma);

  if (normWord === normLemma) {
    const res = { isMatch: true, prefixLen: 0, suffixLen: 0 };
    HEBREW_MATCH_CACHE.set(cacheKey, res);
    return { ...res, normWord, validPs, validSs };
  }

  for (const p of validPs) {
    const normP = p.norm;
    for (const s of validSs) {
      const normS = s.norm;

      if (normP.length + normS.length >= normWord.length) continue;
      // Partículas/lemas curtos (את, אל, עם…): sufixos verbais de perfeito
      // (ת/תי/תם/תן/תה) nunca flexionam partícula — sem isso, לְאֹתֹת
      // ("como sinais") grifava como אֵת (DOM). Verbos têm lema de
      // 3 letras e não entram aqui; o paradigma de מת usa ה/ים/ות.
      if (
        normLemma.length <= 2 &&
        (normS === 'ת' || normS === 'תי' || normS === 'תם' || normS === 'תן' || normS === 'תה')
      )
        continue;
      const extractedRoot = normWord.slice(normP.length, normWord.length - normS.length);

      if (extractedRoot === normLemma) {
        const res = { isMatch: true, prefixLen: p.orig.length, suffixLen: s.orig.length };
        HEBREW_MATCH_CACHE.set(cacheKey, res);
        return { ...res, normWord, validPs, validSs };
      }

      // Participial Vav
      if (extractedRoot.length >= 3 && extractedRoot[1] === 'ו') {
        const simpleRoot = extractedRoot[0] + extractedRoot.slice(2);
        if (simpleRoot === normLemma) {
          const res = { isMatch: true, prefixLen: p.orig.length, suffixLen: s.orig.length };
          HEBREW_MATCH_CACHE.set(cacheKey, res);
          return { ...res, normWord, validPs, validSs };
        }
      }
      if (extractedRoot.length === 3) {
        const participialRoot = extractedRoot[0] + 'ו' + extractedRoot.slice(1);
        if (participialRoot === normLemma) {
          const res = { isMatch: true, prefixLen: p.orig.length, suffixLen: s.orig.length };
          HEBREW_MATCH_CACHE.set(cacheKey, res);
          return { ...res, normWord, validPs, validSs };
        }
      }

      const lemmaBase = normLemma.slice(0, -1);
      // Case: Lamed-He roots
      if (normLemma.endsWith('ה')) {
        if (extractedRoot === lemmaBase + 'ת' || extractedRoot === lemmaBase) {
          const res = { isMatch: true, prefixLen: p.orig.length, suffixLen: s.orig.length };
          HEBREW_MATCH_CACHE.set(cacheKey, res);
          return { ...res, normWord, validPs, validSs };
        }
      }

      // Plural construct
      if (normLemma.endsWith('ים') || normLemma.endsWith('ין')) {
        const lemmaConstruct = normLemma.slice(0, -2) + 'י';
        if (extractedRoot === lemmaConstruct) {
          const res = { isMatch: true, prefixLen: p.orig.length, suffixLen: s.orig.length };
          HEBREW_MATCH_CACHE.set(cacheKey, res);
          return { ...res, normWord, validPs, validSs };
        }
      }

      // Pe-Nun roots
      if (normLemma.startsWith('נ') && normLemma.length >= 3) {
        if (extractedRoot === normLemma.slice(1)) {
          const res = { isMatch: true, prefixLen: p.orig.length, suffixLen: s.orig.length };
          HEBREW_MATCH_CACHE.set(cacheKey, res);
          return { ...res, normWord, validPs, validSs };
        }
      }

      // Ayin-Vav/Yod roots (e.g. קום -> קם, בוא -> בא)
      if (normLemma.length === 3 && (normLemma[1] === 'ו' || normLemma[1] === 'י')) {
        const altRoot = normLemma[0] + normLemma[2];
        if (extractedRoot === altRoot) {
          const res = { isMatch: true, prefixLen: p.orig.length, suffixLen: s.orig.length };
          HEBREW_MATCH_CACHE.set(cacheKey, res);
          return { ...res, normWord, validPs, validSs };
        }
      }
    }
  }

  const fail = { isMatch: false, prefixLen: 0, suffixLen: 0 };
  HEBREW_MATCH_CACHE.set(cacheKey, fail);
  return { ...fail, normWord, validPs, validSs };
};

export const splitHebrewWithNiqqud = (
  word: string,
  prefixBareLen: number,
  suffixBareLen: number,
) => {
  const chars = Array.from(word);
  let consonantCount = 0;
  let prefixEndIndex = 0;
  let suffixStartIndex = chars.length;

  // Find prefix end
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    if (char >= '\u05D0' && char <= '\u05EA') {
      consonantCount++;
    }
    if (prefixBareLen > 0 && consonantCount === prefixBareLen && prefixEndIndex === 0) {
      // Find the end of niqqud following this consonant
      let j = i + 1;
      while (j < chars.length && (chars[j] < '\u05D0' || chars[j] > '\u05EA')) {
        j++;
      }
      prefixEndIndex = j;
    }
  }

  const totalConsonants = consonantCount;
  consonantCount = 0;

  // Find suffix start
  if (suffixBareLen > 0) {
    const targetConsonant = totalConsonants - suffixBareLen + 1;
    for (let i = 0; i < chars.length; i++) {
      const char = chars[i];
      if (char >= '\u05D0' && char <= '\u05EA') {
        consonantCount++;
      }
      if (consonantCount === targetConsonant) {
        suffixStartIndex = i;
        break;
      }
    }
  }

  if (prefixBareLen === 0) prefixEndIndex = 0;
  if (suffixBareLen === 0) suffixStartIndex = chars.length;

  return {
    prefix: chars.slice(0, prefixEndIndex).join(''),
    root: chars.slice(prefixEndIndex, suffixStartIndex).join(''),
    suffix: chars.slice(suffixStartIndex).join(''),
  };
};
