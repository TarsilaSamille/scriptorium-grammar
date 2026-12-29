// Sobrescritas declarativas em JSON (aliases de lema e notas de homógrafos).
// Compartilhado entre Web e Mobile via bundle `scriptorium-grammar`.

import ALIASES_ar from '../../tabelas/ar/aliases-lema.json';
import ALIASES_de from '../../tabelas/de/aliases-lema.json';
import ALIASES_en from '../../tabelas/en/aliases-lema.json';
import ALIASES_es from '../../tabelas/es/aliases-lema.json';
import ALIASES_fr from '../../tabelas/fr/aliases-lema.json';
import ALIASES_grc from '../../tabelas/grc/aliases-lema.json';
import ALIASES_heb from '../../tabelas/heb/aliases-lema.json';
import ALIASES_id from '../../tabelas/id/aliases-lema.json';
import ALIASES_it from '../../tabelas/it/aliases-lema.json';
import ALIASES_ja from '../../tabelas/ja/aliases-lema.json';
import ALIASES_ko from '../../tabelas/ko/aliases-lema.json';
import ALIASES_la from '../../tabelas/la/aliases-lema.json';
import ALIASES_pt from '../../tabelas/pt/aliases-lema.json';
import ALIASES_ru from '../../tabelas/ru/aliases-lema.json';
import ALIASES_zh from '../../tabelas/zh/aliases-lema.json';

import NOTAS_ar from '../../tabelas/ar/notas-homografos.json';
import NOTAS_de from '../../tabelas/de/notas-homografos.json';
import NOTAS_en from '../../tabelas/en/notas-homografos.json';
import NOTAS_es from '../../tabelas/es/notas-homografos.json';
import NOTAS_fr from '../../tabelas/fr/notas-homografos.json';
import NOTAS_grc from '../../tabelas/grc/notas-homografos.json';
import NOTAS_heb from '../../tabelas/heb/notas-homografos.json';
import NOTAS_id from '../../tabelas/id/notas-homografos.json';
import NOTAS_it from '../../tabelas/it/notas-homografos.json';
import NOTAS_ja from '../../tabelas/ja/notas-homografos.json';
import NOTAS_ko from '../../tabelas/ko/notas-homografos.json';
import NOTAS_la from '../../tabelas/la/notas-homografos.json';
import NOTAS_pt from '../../tabelas/pt/notas-homografos.json';
import NOTAS_ru from '../../tabelas/ru/notas-homografos.json';
import NOTAS_zh from '../../tabelas/zh/notas-homografos.json';

import { isSafeKey, nullProtoObject } from './semProto';

export interface AliasLema {
  lema: string;
  pos?: string;
  nota?: string;
}

const normalizeKey = (word: string): string =>
  word.trim().normalize('NFC').replace(/[\u2018\u2019\u02BC]/g, "'");

function buildSafeMap<V>(sources: Record<string, Record<string, V>>): Record<string, Record<string, V>> {
  const out = nullProtoObject<Record<string, Record<string, V>>>();
  for (const [lang, entries] of Object.entries(sources)) {
    if (!isSafeKey(lang)) continue;
    const inner = nullProtoObject<Record<string, V>>();
    for (const [k, v] of Object.entries(entries)) {
      if (!isSafeKey(k)) continue;
      inner[normalizeKey(k)] = v;
    }
    out[lang] = inner;
  }
  return out;
}

function buildLowerIndex<V>(
  exactMap: Record<string, Record<string, V>>,
): Record<string, Record<string, V>> {
  const out = nullProtoObject<Record<string, Record<string, V>>>();
  for (const [lang, entries] of Object.entries(exactMap)) {
    const inner = nullProtoObject<Record<string, V>>();
    for (const [k, v] of Object.entries(entries)) {
      const lower = k.toLowerCase();
      if (isSafeKey(lower) && !(lower in inner)) inner[lower] = v;
    }
    out[lang] = inner;
  }
  return out;
}

export const ALIASES_LEMA: Record<string, Record<string, AliasLema>> = buildSafeMap({
  ar: ALIASES_ar,
  de: ALIASES_de,
  en: ALIASES_en,
  es: ALIASES_es,
  fr: ALIASES_fr,
  grc: ALIASES_grc,
  heb: ALIASES_heb,
  id: ALIASES_id,
  it: ALIASES_it,
  ja: ALIASES_ja,
  ko: ALIASES_ko,
  la: ALIASES_la,
  pt: ALIASES_pt,
  ru: ALIASES_ru,
  zh: ALIASES_zh,
});
const ALIASES_LEMA_LOWER = buildLowerIndex(ALIASES_LEMA);

export const NOTAS_HOMOGRAFOS: Record<string, Record<string, string[]>> = buildSafeMap({
  ar: NOTAS_ar,
  de: NOTAS_de,
  en: NOTAS_en,
  es: NOTAS_es,
  fr: NOTAS_fr,
  grc: NOTAS_grc,
  heb: NOTAS_heb,
  id: NOTAS_id,
  it: NOTAS_it,
  ja: NOTAS_ja,
  ko: NOTAS_ko,
  la: NOTAS_la,
  pt: NOTAS_pt,
  ru: NOTAS_ru,
  zh: NOTAS_zh,
});
const NOTAS_HOMOGRAFOS_LOWER = buildLowerIndex(NOTAS_HOMOGRAFOS);

/** Busca alias de lema por chave exata em NFC ou fallback em minúsculas. */
export function lookupLemmaAlias(lang: string, word: string | null | undefined): AliasLema | undefined {
  if (!word) return undefined;
  const table = ALIASES_LEMA[lang];
  if (!table) return undefined;
  const key = normalizeKey(word);
  if (!key) return undefined;
  if (isSafeKey(key) && key in table) return table[key];
  const lower = key.toLowerCase();
  const lowerTable = ALIASES_LEMA_LOWER[lang];
  if (lowerTable && isSafeKey(lower) && lower in lowerTable) return lowerTable[lower];
  return undefined;
}

/** Busca notas de desambiguação de homógrafos para uma ou mais chaves, sem duplicar. */
export function lookupHomographNotes(
  lang: string,
  ...candidates: Array<string | null | undefined>
): string[] {
  const table = NOTAS_HOMOGRAFOS[lang];
  if (!table) return [];
  const lowerTable = NOTAS_HOMOGRAFOS_LOWER[lang];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of candidates) {
    if (!raw) continue;
    const key = normalizeKey(raw);
    if (!key) continue;
    const exact = isSafeKey(key) ? table[key] : undefined;
    const lowerKey = key.toLowerCase();
    const lower = lowerTable && isSafeKey(lowerKey) ? lowerTable[lowerKey] : undefined;
    for (const list of [exact, lower]) {
      if (!list) continue;
      for (const note of list) {
        const trimmed = note.trim();
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed);
          out.push(trimmed);
        }
      }
    }
  }
  return out;
}

/** Prepend `note` se presente e ainda não existir na lista. */
export function prependUniqueNote(existing: string[], note: string | null | undefined): string[] {
  const trimmed = note?.trim();
  if (!trimmed || existing.includes(trimmed)) return existing;
  return [trimmed, ...existing];
}

/** Anexa `extra` sem duplicar notas já presentes. */
export function appendUniqueNotes(existing: string[], extra: string[]): string[] {
  if (!extra.length) return existing;
  const seen = new Set(existing);
  const out = [...existing];
  for (const note of extra) {
    const trimmed = note.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}
