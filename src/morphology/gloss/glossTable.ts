// Glossas bilingues das palavras mais frequentes, por lema.
//
// Dado puro: lema -> { pt, en }. A busca normalizada e o cache ficam no
// indice; aqui nao ha logica, so a tabela.

import RAW_JSON_es from '../../../tabelas/es/glosas.json';
import RAW_JSON_fr from '../../../tabelas/fr/glosas.json';
import RAW_JSON_it from '../../../tabelas/it/glosas.json';
import RAW_JSON_pt from '../../../tabelas/pt/glosas.json';
import RAW_JSON_de from '../../../tabelas/de/glosas.json';
import RAW_JSON_la from '../../../tabelas/la/glosas.json';
import RAW_JSON_grc from '../../../tabelas/grc/glosas.json';
import RAW_JSON_heb from '../../../tabelas/heb/glosas.json';
import RAW_JSON_ru from '../../../tabelas/ru/glosas.json';
import RAW_JSON_ar from '../../../tabelas/ar/glosas.json';
import RAW_JSON_en from '../../../tabelas/en/glosas.json';
import RAW_JSON_id from '../../../tabelas/id/glosas.json';
import RAW_JSON_ja from '../../../tabelas/ja/glosas.json';
import RAW_JSON_ko from '../../../tabelas/ko/glosas.json';
import RAW_JSON_zh from '../../../tabelas/zh/glosas.json';
import { semProtoDeep } from '../semProto';
export type Gloss = { pt: string; en: string };

export const RAW: Record<string, Record<string, Gloss>> = semProtoDeep({
  es: RAW_JSON_es,
  fr: RAW_JSON_fr,
  it: RAW_JSON_it,
  pt: RAW_JSON_pt,
  de: RAW_JSON_de,
  la: RAW_JSON_la,
  grc: RAW_JSON_grc,
  heb: RAW_JSON_heb,
  ru: RAW_JSON_ru,
  ar: RAW_JSON_ar,
  en: RAW_JSON_en,
  id: RAW_JSON_id,
  ja: RAW_JSON_ja,
  ko: RAW_JSON_ko,
  zh: RAW_JSON_zh,
} as unknown as Record<string, Record<string, Gloss>>);
