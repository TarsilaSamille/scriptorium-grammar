import curatedJson from '../../../data/curated-glosses.json';
import { isSafeKey, nullProtoObject, safeCopyInto } from '../semProto';

export interface CuratedGlossEntry {
  pt: string;
  en: string;
  es?: string;
  id?: string;
}

type StaticGlossMap = Record<string, Record<string, CuratedGlossEntry>>;
type StaticTranslitMap = Record<string, Record<string, string>>;

const STATIC_GLOSS: StaticGlossMap = nullProtoObject();
const STATIC_TRANSLIT: StaticTranslitMap = nullProtoObject();
const PRIORITY = new Set<string>();

const HEBREW_CANTILLATION = /[\u0591-\u05AF\u05BD\u05C0\u05C3\u05C6]/g;
const HEBREW_MARKS = /[\u0591-\u05C7]/g;
const HEB_NIQQUD = /[\u05B0-\u05C7]/;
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

// Índices pré-computados para heb: evitam duas varreduras completas de Object.keys() por consulta.
let HEB_POINTED_INDEX = new Map<string, string[]>();
let HEB_FOLDED_ALL_INDEX = new Map<string, string[]>();
let HEB_FOLDED_BARE_INDEX = new Map<string, string[]>();

function rebuildHebrewIndexes(): void {
  const table = STATIC_GLOSS.heb;
  const pointedIdx = new Map<string, string[]>();
  const foldedAllIdx = new Map<string, string[]>();
  const foldedBareIdx = new Map<string, string[]>();
  if (table) {
    for (const key of Object.keys(table)) {
      const pKey = key.normalize('NFC').replace(HEBREW_CANTILLATION, '');
      let pList = pointedIdx.get(pKey);
      if (!pList) {
        pList = [];
        pointedIdx.set(pKey, pList);
      }
      pList.push(key);

      const fKey = normalizeHebrew(key);
      let aList = foldedAllIdx.get(fKey);
      if (!aList) {
        aList = [];
        foldedAllIdx.set(fKey, aList);
      }
      aList.push(key);

      if (!HEB_NIQQUD.test(key)) {
        let bList = foldedBareIdx.get(fKey);
        if (!bList) {
          bList = [];
          foldedBareIdx.set(fKey, bList);
        }
        bList.push(key);
      }
    }
  }
  HEB_POINTED_INDEX = pointedIdx;
  HEB_FOLDED_ALL_INDEX = foldedAllIdx;
  HEB_FOLDED_BARE_INDEX = foldedBareIdx;
}

function loadInitial(): void {
  const data = curatedJson as {
    staticGloss?: StaticGlossMap;
    priorityKeys?: string[];
    staticTranslit?: StaticTranslitMap | Record<string, string>;
  };
  for (const [lang, entries] of Object.entries(data.staticGloss ?? {})) {
    if (!isSafeKey(lang) || !entries || typeof entries !== 'object' || Array.isArray(entries)) {
      continue;
    }
    const target = nullProtoObject<Record<string, CuratedGlossEntry>>();
    safeCopyInto(target as Record<string, unknown>, entries as Record<string, unknown>);
    STATIC_GLOSS[lang] = target;
  }
  for (const pk of data.priorityKeys ?? []) {
    if (typeof pk === 'string') PRIORITY.add(pk.normalize('NFC'));
  }
  const rawTranslit = data.staticTranslit ?? {};
  for (const [k, v] of Object.entries(rawTranslit)) {
    if (!isSafeKey(k)) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const target = nullProtoObject<Record<string, string>>();
      safeCopyInto(target as Record<string, unknown>, v as Record<string, unknown>);
      STATIC_TRANSLIT[k] = target;
    } else if (typeof v === 'string') {
      const flat = STATIC_TRANSLIT.__flat ?? nullProtoObject<Record<string, string>>();
      if (!STATIC_TRANSLIT.__flat) STATIC_TRANSLIT.__flat = flat;
      flat[k] = v;
    }
  }
  rebuildHebrewIndexes();
}

loadInitial();

export function applyCuratedGlossesOverlay(overlay: {
  staticGloss?: StaticGlossMap;
  priorityKeys?: string[];
  staticTranslit?: StaticTranslitMap;
}): void {
  let hebChanged = false;
  for (const [lang, entries] of Object.entries(overlay.staticGloss ?? {})) {
    if (!isSafeKey(lang) || !entries || typeof entries !== 'object' || Array.isArray(entries)) {
      continue;
    }
    const existing = STATIC_GLOSS[lang];
    const target = existing ?? nullProtoObject<Record<string, CuratedGlossEntry>>();
    if (!existing) STATIC_GLOSS[lang] = target;
    safeCopyInto(target as Record<string, unknown>, entries as Record<string, unknown>);
    if (lang === 'heb') hebChanged = true;
  }
  for (const pk of overlay.priorityKeys ?? []) {
    if (typeof pk === 'string') PRIORITY.add(pk.normalize('NFC'));
  }
  for (const [lang, entries] of Object.entries(overlay.staticTranslit ?? {})) {
    if (!isSafeKey(lang) || !entries || typeof entries !== 'object' || Array.isArray(entries)) {
      continue;
    }
    const existing = STATIC_TRANSLIT[lang];
    const target = existing ?? nullProtoObject<Record<string, string>>();
    if (!existing) STATIC_TRANSLIT[lang] = target;
    safeCopyInto(target as Record<string, unknown>, entries as Record<string, unknown>);
  }
  if (hebChanged) rebuildHebrewIndexes();
}

const EDGE_PUNCT = /^[\s.,;:!?…"'()\[\]«»·—–-]+|[\s.,;:!?…"'()\[\]«»·—–-]+$/g;

function lookupForms(lang: string, word: string): string[] {
  const trimmed = word.trim();
  const stripped = trimmed.replace(EDGE_PUNCT, '');
  const nfc = (stripped || trimmed).normalize('NFC');
  if (lang !== 'heb') {
    const rawNfc = trimmed.normalize('NFC');
    return rawNfc && rawNfc !== nfc ? [rawNfc, nfc] : [nfc];
  }
  const pointed = nfc.replace(HEBREW_CANTILLATION, '');
  const pointedKeys = HEB_POINTED_INDEX.get(pointed) ?? [];
  const canonical = normalizeHebrew(nfc);
  const inputHasNiqqud = HEB_NIQQUD.test(pointed);
  // Se a entrada hebraica está vocalizada (ex.: יִכָּתֵב Nif'al ou כִּתְבוּ Imperativo),
  // só aceita fallback em chaves SEM niqqud — nunca cruza com outra forma vocalizada.
  const foldedKeys =
    (inputHasNiqqud ? HEB_FOLDED_BARE_INDEX.get(canonical) : HEB_FOLDED_ALL_INDEX.get(canonical)) ??
    [];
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
