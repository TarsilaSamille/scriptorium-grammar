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

import OVERRIDES_ar from '../../tabelas/ar/overrides-analise.json';
import OVERRIDES_de from '../../tabelas/de/overrides-analise.json';
import OVERRIDES_en from '../../tabelas/en/overrides-analise.json';
import OVERRIDES_es from '../../tabelas/es/overrides-analise.json';
import OVERRIDES_fr from '../../tabelas/fr/overrides-analise.json';
import OVERRIDES_grc from '../../tabelas/grc/overrides-analise.json';
import OVERRIDES_heb from '../../tabelas/heb/overrides-analise.json';
import OVERRIDES_id from '../../tabelas/id/overrides-analise.json';
import OVERRIDES_it from '../../tabelas/it/overrides-analise.json';
import OVERRIDES_ja from '../../tabelas/ja/overrides-analise.json';
import OVERRIDES_ko from '../../tabelas/ko/overrides-analise.json';
import OVERRIDES_la from '../../tabelas/la/overrides-analise.json';
import OVERRIDES_pt from '../../tabelas/pt/overrides-analise.json';
import OVERRIDES_ru from '../../tabelas/ru/overrides-analise.json';
import OVERRIDES_zh from '../../tabelas/zh/overrides-analise.json';

import SUBS_ar from '../../tabelas/ar/substituicoes-paradigma.json';
import SUBS_de from '../../tabelas/de/substituicoes-paradigma.json';
import SUBS_en from '../../tabelas/en/substituicoes-paradigma.json';
import SUBS_es from '../../tabelas/es/substituicoes-paradigma.json';
import SUBS_fr from '../../tabelas/fr/substituicoes-paradigma.json';
import SUBS_grc from '../../tabelas/grc/substituicoes-paradigma.json';
import SUBS_heb from '../../tabelas/heb/substituicoes-paradigma.json';
import SUBS_id from '../../tabelas/id/substituicoes-paradigma.json';
import SUBS_it from '../../tabelas/it/substituicoes-paradigma.json';
import SUBS_ja from '../../tabelas/ja/substituicoes-paradigma.json';
import SUBS_ko from '../../tabelas/ko/substituicoes-paradigma.json';
import SUBS_la from '../../tabelas/la/substituicoes-paradigma.json';
import SUBS_pt from '../../tabelas/pt/substituicoes-paradigma.json';
import SUBS_ru from '../../tabelas/ru/substituicoes-paradigma.json';
import SUBS_zh from '../../tabelas/zh/substituicoes-paradigma.json';

import PARADIGMAS_ar from '../../tabelas/ar/paradigmas-completos.json';
import PARADIGMAS_de from '../../tabelas/de/paradigmas-completos.json';
import PARADIGMAS_en from '../../tabelas/en/paradigmas-completos.json';
import PARADIGMAS_es from '../../tabelas/es/paradigmas-completos.json';
import PARADIGMAS_fr from '../../tabelas/fr/paradigmas-completos.json';
import PARADIGMAS_grc from '../../tabelas/grc/paradigmas-completos.json';
import PARADIGMAS_heb from '../../tabelas/heb/paradigmas-completos.json';
import PARADIGMAS_id from '../../tabelas/id/paradigmas-completos.json';
import PARADIGMAS_it from '../../tabelas/it/paradigmas-completos.json';
import PARADIGMAS_ja from '../../tabelas/ja/paradigmas-completos.json';
import PARADIGMAS_ko from '../../tabelas/ko/paradigmas-completos.json';
import PARADIGMAS_la from '../../tabelas/la/paradigmas-completos.json';
import PARADIGMAS_pt from '../../tabelas/pt/paradigmas-completos.json';
import PARADIGMAS_ru from '../../tabelas/ru/paradigmas-completos.json';
import PARADIGMAS_zh from '../../tabelas/zh/paradigmas-completos.json';

import { isSafeKey, nullProtoObject } from './semProto';
import type { FlatTable, NormAnalysis } from './analysis';

export interface AliasLema {
  lema: string;
  pos?: string;
  nota?: string;
}

export interface AnaliseOverride {
  lemma?: string;
  kind?: string;
  kindId?: string;
  kindLabel?: string;
  gloss?: string | null;
  extra?: string;
  notes?: string[];
  notesAdd?: string[];
  tableCaption?: string;
  wikiUrl?: string;
}

export type SubstituicoesParadigma = Record<string, string>;

export interface ParadigmaCompleto {
  lemma?: string;
  kindId?: string;
  kindLabel?: string;
  gloss?: string | null;
  extra?: string;
  notes?: string[];
  wikiUrl?: string;
  mode?: 'replace' | 'prepend' | 'append';
  tables: FlatTable[];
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

export const OVERRIDES_ANALISE: Record<string, Record<string, AnaliseOverride>> = buildSafeMap({
  ar: OVERRIDES_ar as Record<string, AnaliseOverride>,
  de: OVERRIDES_de as Record<string, AnaliseOverride>,
  en: OVERRIDES_en as Record<string, AnaliseOverride>,
  es: OVERRIDES_es as Record<string, AnaliseOverride>,
  fr: OVERRIDES_fr as Record<string, AnaliseOverride>,
  grc: OVERRIDES_grc as Record<string, AnaliseOverride>,
  heb: OVERRIDES_heb as Record<string, AnaliseOverride>,
  id: OVERRIDES_id as Record<string, AnaliseOverride>,
  it: OVERRIDES_it as Record<string, AnaliseOverride>,
  ja: OVERRIDES_ja as Record<string, AnaliseOverride>,
  ko: OVERRIDES_ko as Record<string, AnaliseOverride>,
  la: OVERRIDES_la as Record<string, AnaliseOverride>,
  pt: OVERRIDES_pt as Record<string, AnaliseOverride>,
  ru: OVERRIDES_ru as Record<string, AnaliseOverride>,
  zh: OVERRIDES_zh as Record<string, AnaliseOverride>,
});
const OVERRIDES_ANALISE_LOWER = buildLowerIndex(OVERRIDES_ANALISE);

export const SUBSTITUICOES_PARADIGMA: Record<string, Record<string, SubstituicoesParadigma>> = buildSafeMap({
  ar: SUBS_ar as Record<string, SubstituicoesParadigma>,
  de: SUBS_de as Record<string, SubstituicoesParadigma>,
  en: SUBS_en as Record<string, SubstituicoesParadigma>,
  es: SUBS_es as Record<string, SubstituicoesParadigma>,
  fr: SUBS_fr as Record<string, SubstituicoesParadigma>,
  grc: SUBS_grc as Record<string, SubstituicoesParadigma>,
  heb: SUBS_heb as Record<string, SubstituicoesParadigma>,
  id: SUBS_id as Record<string, SubstituicoesParadigma>,
  it: SUBS_it as Record<string, SubstituicoesParadigma>,
  ja: SUBS_ja as Record<string, SubstituicoesParadigma>,
  ko: SUBS_ko as Record<string, SubstituicoesParadigma>,
  la: SUBS_la as Record<string, SubstituicoesParadigma>,
  pt: SUBS_pt as Record<string, SubstituicoesParadigma>,
  ru: SUBS_ru as Record<string, SubstituicoesParadigma>,
  zh: SUBS_zh as Record<string, SubstituicoesParadigma>,
});
const SUBSTITUICOES_PARADIGMA_LOWER = buildLowerIndex(SUBSTITUICOES_PARADIGMA);

export const PARADIGMAS_COMPLETOS: Record<string, Record<string, ParadigmaCompleto>> = buildSafeMap({
  ar: PARADIGMAS_ar as Record<string, ParadigmaCompleto>,
  de: PARADIGMAS_de as Record<string, ParadigmaCompleto>,
  en: PARADIGMAS_en as Record<string, ParadigmaCompleto>,
  es: PARADIGMAS_es as Record<string, ParadigmaCompleto>,
  fr: PARADIGMAS_fr as Record<string, ParadigmaCompleto>,
  grc: PARADIGMAS_grc as Record<string, ParadigmaCompleto>,
  heb: PARADIGMAS_heb as Record<string, ParadigmaCompleto>,
  id: PARADIGMAS_id as Record<string, ParadigmaCompleto>,
  it: PARADIGMAS_it as Record<string, ParadigmaCompleto>,
  ja: PARADIGMAS_ja as Record<string, ParadigmaCompleto>,
  ko: PARADIGMAS_ko as Record<string, ParadigmaCompleto>,
  la: PARADIGMAS_la as Record<string, ParadigmaCompleto>,
  pt: PARADIGMAS_pt as Record<string, ParadigmaCompleto>,
  ru: PARADIGMAS_ru as Record<string, ParadigmaCompleto>,
  zh: PARADIGMAS_zh as Record<string, ParadigmaCompleto>,
});
const PARADIGMAS_COMPLETOS_LOWER = buildLowerIndex(PARADIGMAS_COMPLETOS);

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

/** Busca override declarativo de análise por forma exata em NFC ou fallback em minúsculas. */
export function lookupAnaliseOverride(lang: string, word: string | null | undefined): AnaliseOverride | undefined {
  if (!word) return undefined;
  const table = OVERRIDES_ANALISE[lang];
  if (!table) return undefined;
  const key = normalizeKey(word);
  if (!key) return undefined;
  if (isSafeKey(key) && key in table) return table[key];
  const lower = key.toLowerCase();
  const lowerTable = OVERRIDES_ANALISE_LOWER[lang];
  if (lowerTable && isSafeKey(lower) && lower in lowerTable) return lowerTable[lower];
  return undefined;
}

/** Busca substituições exatas de célula para um lema (NFC ou minúsculas). */
export function lookupSubstituicoesParadigma(
  lang: string,
  lemma: string | null | undefined,
): SubstituicoesParadigma | undefined {
  if (!lemma) return undefined;
  const table = SUBSTITUICOES_PARADIGMA[lang];
  if (!table) return undefined;
  const key = normalizeKey(lemma);
  if (!key) return undefined;
  if (isSafeKey(key) && key in table) return table[key];
  const lower = key.toLowerCase();
  const lowerTable = SUBSTITUICOES_PARADIGMA_LOWER[lang];
  if (lowerTable && isSafeKey(lower) && lower in lowerTable) return lowerTable[lower];
  return undefined;
}

/** Busca paradigma completo declarativo em JSON por forma/lema (NFC ou minúsculas). */
export function lookupParadigmaCompleto(
  lang: string,
  ...candidates: Array<string | null | undefined>
): ParadigmaCompleto | undefined {
  const table = PARADIGMAS_COMPLETOS[lang];
  if (!table) return undefined;
  const lowerTable = PARADIGMAS_COMPLETOS_LOWER[lang];
  for (const raw of candidates) {
    if (!raw) continue;
    const key = normalizeKey(raw);
    if (!key) continue;
    if (isSafeKey(key) && key in table) return table[key];
    const lower = key.toLowerCase();
    if (lowerTable && isSafeKey(lower) && lower in lowerTable) return lowerTable[lower];
  }
  return undefined;
}

/** Aplica substituições exatas de texto de célula em todas as tabelas de uma análise. */
export function applyParadigmSubstitutions(
  lang: string,
  res: NormAnalysis,
  ...candidates: Array<string | null | undefined>
): NormAnalysis {
  const merged = nullProtoObject<Record<string, string>>();
  let hasAny = false;
  for (const cand of candidates) {
    const subs = lookupSubstituicoesParadigma(lang, cand);
    if (!subs) continue;
    for (const [match, replacement] of Object.entries(subs)) {
      if (isSafeKey(match) && !(match in merged)) {
        merged[match] = replacement;
        hasAny = true;
      }
    }
  }
  if (!hasAny || !res.tables.length) return res;
  let changed = false;
  const tables = res.tables.map((tbl) => {
    let tblChanged = false;
    const rows = tbl.rows.map((row) => {
      let rowChanged = false;
      const nextRow = row.map((cell) => {
        const trimmed = cell.trim();
        if (isSafeKey(cell) && cell in merged) {
          rowChanged = true;
          return merged[cell];
        }
        if (trimmed && isSafeKey(trimmed) && trimmed in merged) {
          rowChanged = true;
          return merged[trimmed];
        }
        return cell;
      });
      if (rowChanged) {
        tblChanged = true;
        return nextRow;
      }
      return row;
    });
    if (tblChanged) {
      changed = true;
      return { ...tbl, rows };
    }
    return tbl;
  });
  return changed ? { ...res, tables } : res;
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
