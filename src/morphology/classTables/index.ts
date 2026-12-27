// classTables — paradigmas das CLASSES FECHADAS por língua.
//
// Cada classe fechada tem um número pequeno e fixo de membros, então cabe em
// uma tabela completa — ao contrário das abertas (substantivo, verbo,
// adjetivo, advérbio), que só aparecem por exemplos e paradigmas.
//
// Os paradigmas moram em ./<lingua>.ts, um arquivo por língua. Este
// arquivo é só o índice que os junta mais as funções que a tela consome — o
// motivo é que 1580 linhas de dado puro num arquivo só tornavam impossível
// achar o paradigma de uma língua.
//
// As tabelas são escritas em português; a tradução para inglês acontece em
// ../table-i18n.ts (trText/trCaption), como o resto dos paradigmas. Para uma
// língua nova: crie ./<lingua>.ts e acrescente a linha do índice.
//
// Ver docs/planos/CLASSES-DE-PALAVRAS.md.

import OPEN_EXAMPLES_JSON_grc from '../../../tabelas/grc/exemplos.json';
import OPEN_EXAMPLES_JSON_la from '../../../tabelas/la/exemplos.json';
import OPEN_EXAMPLES_JSON_heb from '../../../tabelas/heb/exemplos.json';
import OPEN_EXAMPLES_JSON_de from '../../../tabelas/de/exemplos.json';
import OPEN_EXAMPLES_JSON_es from '../../../tabelas/es/exemplos.json';
import OPEN_EXAMPLES_JSON_fr from '../../../tabelas/fr/exemplos.json';
import OPEN_EXAMPLES_JSON_it from '../../../tabelas/it/exemplos.json';
import OPEN_EXAMPLES_JSON_pt from '../../../tabelas/pt/exemplos.json';
import OPEN_EXAMPLES_JSON_ru from '../../../tabelas/ru/exemplos.json';
import OPEN_EXAMPLES_JSON_ar from '../../../tabelas/ar/exemplos.json';
import OPEN_EXAMPLES_JSON_en from '../../../tabelas/en/exemplos.json';
import OPEN_EXAMPLES_JSON_id from '../../../tabelas/id/exemplos.json';
import OPEN_EXAMPLES_JSON_zh from '../../../tabelas/zh/exemplos.json';
import OPEN_EXAMPLES_JSON_ja from '../../../tabelas/ja/exemplos.json';
import OPEN_EXAMPLES_JSON_ko from '../../../tabelas/ko/exemplos.json';
import type { FlatTable } from '../analysis';
import type { LangTab } from '../adapters';
import type { WordClassId } from '../wordClasses';
import { TABLES as grc } from './grcTables';
import { TABLES as la } from './la';
import { TABLES as pt } from './pt';
import { TABLES as en } from './en';
import { TABLES as es } from './es';
import { TABLES as fr } from './fr';
import { TABLES as it } from './it';
import { TABLES as de } from './de';
import { TABLES as ru } from './ru';
import { TABLES as heb } from './hebTables';
import { TABLES as ar } from './ar';
import { TABLES as id } from './id';
import { TABLES as zh } from './zh';
import { TABLES as ja } from './ja';
import { TABLES as ko } from './ko';
import { semProtoDeep } from '../semProto';

/** Tabelas de uma classe fechada na língua pedida; [] se ainda não houver. */
export const closedTables = (lang: LangTab, klass: WordClassId): FlatTable[] =>
  CLOSED_TABLES[lang]?.[klass] ?? [];

/** Tem conteúdo de classe fechada cadastrado para esta língua? */
export const hasClosedTables = (lang: LangTab): boolean => !!CLOSED_TABLES[lang];

/**
 * Exemplos (lemas) de cada classe ABERTA por língua.
 *
 * Classe aberta não cabe em tabela — é um número ilimitado de palavras. O que
 * a tela mostra é o critério da classe mais um exemplo concreto, e um botão que
 * leva ao paradigma desse exemplo no motor de morfologia já existente.
 */
const OPEN_EXAMPLES: Partial<Record<LangTab, Partial<Record<WordClassId, string>>>> = semProtoDeep({
  grc: OPEN_EXAMPLES_JSON_grc,
  la: OPEN_EXAMPLES_JSON_la,
  heb: OPEN_EXAMPLES_JSON_heb,
  de: OPEN_EXAMPLES_JSON_de,
  es: OPEN_EXAMPLES_JSON_es,
  fr: OPEN_EXAMPLES_JSON_fr,
  it: OPEN_EXAMPLES_JSON_it,
  pt: OPEN_EXAMPLES_JSON_pt,
  ru: OPEN_EXAMPLES_JSON_ru,
  ar: OPEN_EXAMPLES_JSON_ar,
  en: OPEN_EXAMPLES_JSON_en,
  id: OPEN_EXAMPLES_JSON_id,
  zh: OPEN_EXAMPLES_JSON_zh,
  ja: OPEN_EXAMPLES_JSON_ja,
  ko: OPEN_EXAMPLES_JSON_ko,
} as unknown as Partial<Record<LangTab, Partial<Record<WordClassId, string>>>>);

/** Lema de exemplo de uma classe aberta nesta língua (se houver). */
export const openExample = (lang: LangTab, klass: WordClassId): string | undefined =>
  OPEN_EXAMPLES[lang]?.[klass];

/**
 * Quantos itens a tabela de uma classe fechada mostra nesta língua.
 *
 * Serve à tela: o número é a prova de que a classe é um sistema fechado — cabe
 * numa contagem. Classe aberta não tem número, e por isso aparece como lista
 * de exemplos.
 */
export const closedItemCount = (lang: LangTab, klass: WordClassId): number =>
  closedTables(lang, klass).reduce((n, tbl) => n + tbl.rows.length, 0);

/** Tabelas de classe fechada por língua. */
export const CLOSED_TABLES: Partial<Record<LangTab, Partial<Record<WordClassId, FlatTable[]>>>> =
  semProtoDeep({
    grc,
    la,
    pt,
    en,
    es,
    fr,
    it,
    de,
    ru,
    heb,
    ar,
    id,
    zh,
    ja,
    ko,
  });
