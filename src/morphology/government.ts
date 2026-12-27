// Regência verbal: preposição/caso que o verbo rege (para os mais frequentes).
// Chave: lema normalizado (sem acentos, minúsculo). Exibido no idioma do site.

import RAW_GOVERNMENT_JSON_grc from '../../tabelas/grc/regencia.json';
import RAW_GOVERNMENT_JSON_la from '../../tabelas/la/regencia.json';
import RAW_GOVERNMENT_JSON_de from '../../tabelas/de/regencia.json';
import RAW_GOVERNMENT_JSON_es from '../../tabelas/es/regencia.json';
import RAW_GOVERNMENT_JSON_fr from '../../tabelas/fr/regencia.json';
import RAW_GOVERNMENT_JSON_it from '../../tabelas/it/regencia.json';
import RAW_GOVERNMENT_JSON_pt from '../../tabelas/pt/regencia.json';
import RAW_GOVERNMENT_JSON_en from '../../tabelas/en/regencia.json';
import RAW_GOVERNMENT_JSON_ru from '../../tabelas/ru/regencia.json';
import RAW_GOVERNMENT_JSON_heb from '../../tabelas/heb/regencia.json';
import RAW_GOVERNMENT_JSON_ar from '../../tabelas/ar/regencia.json';
import RAW_GOVERNMENT_JSON_id from '../../tabelas/id/regencia.json';
import RAW_GOVERNMENT_JSON_ja from '../../tabelas/ja/regencia.json';
import RAW_GOVERNMENT_JSON_ko from '../../tabelas/ko/regencia.json';
import RAW_GOVERNMENT_JSON_zh from '../../tabelas/zh/regencia.json';
import { normWithoutMarks } from '../utils/diacritics';
import { nullProtoObject, semProtoDeep } from './semProto';

type Gov = { pt: string; en: string };

export const RAW_GOVERNMENT: Record<string, Record<string, Gov>> = semProtoDeep({
  grc: RAW_GOVERNMENT_JSON_grc,
  la: RAW_GOVERNMENT_JSON_la,
  de: RAW_GOVERNMENT_JSON_de,
  es: RAW_GOVERNMENT_JSON_es,
  fr: RAW_GOVERNMENT_JSON_fr,
  it: RAW_GOVERNMENT_JSON_it,
  pt: RAW_GOVERNMENT_JSON_pt,
  en: RAW_GOVERNMENT_JSON_en,
  ru: RAW_GOVERNMENT_JSON_ru,
  heb: RAW_GOVERNMENT_JSON_heb,
  ar: RAW_GOVERNMENT_JSON_ar,
  id: RAW_GOVERNMENT_JSON_id,
  ja: RAW_GOVERNMENT_JSON_ja,
  ko: RAW_GOVERNMENT_JSON_ko,
  zh: RAW_GOVERNMENT_JSON_zh,
} as unknown as Record<string, Record<string, Gov>>);

function normKey(s: string): string {
  return normWithoutMarks(s);
}

const NORMED: Record<string, Map<string, Gov>> = nullProtoObject();

export function rebuildGovernmentIndex(): void {
  for (const key of Object.keys(NORMED)) delete NORMED[key];
  for (const [lang, map] of Object.entries(RAW_GOVERNMENT)) {
    const m = new Map<string, Gov>();
    for (const [k, v] of Object.entries(map)) m.set(normKey(k), v);
    NORMED[lang] = m;
  }
}

rebuildGovernmentIndex();

/** Regência do lema no idioma do site, ou null. */
export function lemmaGovern(lang: string, lemma: string, appLang: string): string | null {
  const g = NORMED[lang]?.get(normKey(lemma));
  if (!g) return null;
  return appLang === 'en' ? g.en : g.pt;
}
