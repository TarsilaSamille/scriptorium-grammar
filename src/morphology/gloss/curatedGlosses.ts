import curatedJson from '../../../data/curated-glosses.json';

export interface CuratedGlossEntry {
  pt: string;
  en: string;
  es?: string;
  id?: string;
}

type StaticGlossMap = Record<string, Record<string, CuratedGlossEntry>>;
type StaticTranslitMap = Record<string, Record<string, string>>;

const STATIC_GLOSS: StaticGlossMap = {};
const STATIC_TRANSLIT: StaticTranslitMap = {};
const PRIORITY = new Set<string>();

function loadInitial(): void {
  const data = curatedJson as {
    staticGloss?: StaticGlossMap;
    priorityKeys?: string[];
    staticTranslit?: StaticTranslitMap | Record<string, string>;
  };
  for (const [lang, entries] of Object.entries(data.staticGloss ?? {})) {
    STATIC_GLOSS[lang] = { ...entries };
  }
  for (const pk of data.priorityKeys ?? []) {
    PRIORITY.add(pk);
  }
  const rawTranslit = data.staticTranslit ?? {};
  for (const [k, v] of Object.entries(rawTranslit)) {
    if (v && typeof v === 'object') {
      STATIC_TRANSLIT[k] = { ...(v as Record<string, string>) };
    } else if (typeof v === 'string') {
      (STATIC_TRANSLIT.__flat ??= {})[k] = v;
    }
  }
}

loadInitial();

export function applyCuratedGlossesOverlay(overlay: {
  staticGloss?: StaticGlossMap;
  priorityKeys?: string[];
  staticTranslit?: StaticTranslitMap;
}): void {
  for (const [lang, entries] of Object.entries(overlay.staticGloss ?? {})) {
    STATIC_GLOSS[lang] = { ...(STATIC_GLOSS[lang] ?? {}), ...entries };
  }
  for (const pk of overlay.priorityKeys ?? []) {
    PRIORITY.add(pk);
  }
  for (const [lang, entries] of Object.entries(overlay.staticTranslit ?? {})) {
    if (entries && typeof entries === 'object') {
      STATIC_TRANSLIT[lang] = { ...(STATIC_TRANSLIT[lang] ?? {}), ...entries };
    }
  }
}

const HEBREW_CANTILLATION = /[\u0591-\u05AF\u05BD\u05C0\u05C3\u05C6]/g;
const HEBREW_MARKS = /[\u0591-\u05C7]/g;
const HEBREW_FINALS: Record<string, string> = {
  ך: 'כ',
  ם: 'מ',
  ן: 'נ',
  ף: 'פ',
  ץ: 'צ',
};

function normalizeHebrew(s: string): string {
  return s
    .normalize('NFC')
    .replace(HEBREW_MARKS, '')
    .replace(/[ךםןףץ]/g, (ch) => HEBREW_FINALS[ch] ?? ch)
    .replace(/\u05E9/g, 'ש');
}

const EDGE_PUNCT = /^[\s.,;:!?…"'()\[\]«»·—–-]+|[\s.,;:!?…"'()\[\]«»·—–-]+$/g;
const HEB_NIQQUD = /[\u05B0-\u05C7]/;

function lookupForms(lang: string, word: string): string[] {
  const trimmed = word.trim();
  const stripped = trimmed.replace(EDGE_PUNCT, '');
  const nfc = (stripped || trimmed).normalize('NFC');
  if (lang !== 'heb') {
    const rawNfc = trimmed.normalize('NFC');
    return rawNfc && rawNfc !== nfc ? [rawNfc, nfc] : [nfc];
  }
  const table = STATIC_GLOSS.heb ?? {};
  const pointed = nfc.replace(HEBREW_CANTILLATION, '');
  const pointedKeys = Object.keys(table).filter(
    (key) => key.normalize('NFC').replace(HEBREW_CANTILLATION, '') === pointed,
  );
  const canonical = normalizeHebrew(nfc);
  const inputHasNiqqud = HEB_NIQQUD.test(pointed);
  // Se a entrada hebraica está vocalizada (ex.: יִכָּתֵב Nif'al ou כִּתְבוּ Imperativo),
  // só aceita fallback em chaves SEM niqqud — nunca cruza com outra forma vocalizada.
  const foldedKeys = Object.keys(table).filter(
    (key) =>
      normalizeHebrew(key) === canonical &&
      (!inputHasNiqqud || !HEB_NIQQUD.test(key)),
  );
  return [...pointedKeys, pointed, ...foldedKeys, canonical, nfc];
}

function glossMap(lang: string, word: string): CuratedGlossEntry | undefined {
  const table = STATIC_GLOSS[lang];
  if (!table) return undefined;
  for (const form of lookupForms(lang, word)) {
    const map = table[form] ?? table[form.toLowerCase()];
    if (map) return map;
  }
  return undefined;
}

export function staticGloss(lang: string, word: string, glossLang: string): string | null {
  const map = glossMap(lang, word);
  if (!map) return null;
  const key = glossLang as keyof CuratedGlossEntry;
  return map[key] ?? map.pt ?? map.en ?? null;
}

export function staticGlossExact(lang: string, word: string, glossLang: string): string | null {
  const map = glossMap(lang, word);
  if (!map) return null;
  const key = glossLang as keyof CuratedGlossEntry;
  const value = map[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function hasPriorityGloss(lang: string, word: string): boolean {
  return lookupForms(lang, word).some(
    (form) => PRIORITY.has(`${lang}/${form}`) || PRIORITY.has(`${lang}/${form.toLowerCase()}`),
  );
}

export function staticTranslit(lang: string, word: string): string {
  if (!word) return '';
  const byLang = STATIC_TRANSLIT[lang] ?? STATIC_TRANSLIT.__flat;
  if (!byLang) return '';
  for (const form of lookupForms(lang, word)) {
    const hit = byLang[form] ?? byLang[form.toLowerCase()];
    if (hit) return hit;
  }
  return '';
}
