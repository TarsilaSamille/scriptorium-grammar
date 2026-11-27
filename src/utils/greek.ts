// Grego: normalizacao, indice forma -> lema e casamento exato.

export const normalizeGreek = (word: string) => {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
};

export const stripGreekDiacritics = (word: string) => {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
};

// Precomputed index: normalized Greek surface form -> normalized lemma.
// Built from public/data/dict/grc/*.json (surface -> {root}). Lets every
// morphological form resolve to its canonical lemma so highlighting groups all
// forms of a word (e.g. παρεκαλεσαν -> παρακαλεω), instead of failing when a
// stem heuristic diverges (παρε- vs παρα-).
let GREEK_INDEX: Record<string, string> | null = null;
let GREEK_INDEX_LOADING: Promise<Record<string, string>> | null = null;

export const loadGreekIndex = (): Promise<Record<string, string>> => {
  if (GREEK_INDEX) return Promise.resolve(GREEK_INDEX);
  if (GREEK_INDEX_LOADING) return GREEK_INDEX_LOADING;
  const base = (import.meta as any).env?.BASE_URL ?? '/';
  GREEK_INDEX_LOADING = fetch(`${base}data/dict/grc-index.json`)
    .then((r) => r.json())
    .then((idx) => {
      GREEK_INDEX = idx;
      return idx;
    })
    .catch(() => {
      GREEK_INDEX = {};
      return {};
    });
  return GREEK_INDEX_LOADING;
};

// Canonicalize a Greek lemma so all morphological forms of a word resolve to a
// single key: collapse ω↔ο and strip a trailing sigma (θεος/θεω/θεον -> θεο).
// The raw dictionary `root` values are inconsistent across forms (θεος -> θεο
// but θεου -> θεος), so we normalize the lemma itself.
export const canonicalGreekLemma = (lemma: string): string => {
  let s = lemma.replace(/ω/g, 'ο');
  s = s.replace(/[σς]$/, '');
  s = s.replace(/ο$/, ''); // drop trailing omicron so citation forms (παρακαλεω) match (παρεκαλεσαν -> παρακαλε)
  return s;
};

// Resolve a Greek surface word to its canonical lemma, or null.
export const getGreekLemma = (surface: string): string | null => {
  if (!GREEK_INDEX) return null;
  const raw = GREEK_INDEX[normalizeGreek(surface)];
  return raw ? canonicalGreekLemma(raw) : null;
};

// Lema grego CHEIO (não canônico) — p/ lookup no dicionário, cujas chaves
// são lemas de citação (ex: ἀρχή → "ἀρχή", não "αρχ").
export const getGreekLemmaRaw = (surface: string): string | null => {
  if (!GREEK_INDEX) return null;
  return GREEK_INDEX[normalizeGreek(surface)] ?? null;
};

export const isGreekMatch = (textWord: string, lemma: string): boolean => {
  if (!GREEK_INDEX) return stripGreekDiacritics(textWord) === stripGreekDiacritics(lemma);
  const wordLemma = getGreekLemma(textWord);
  if (!wordLemma) return stripGreekDiacritics(textWord) === stripGreekDiacritics(lemma);
  return wordLemma === normalizeGreek(lemma);
};
