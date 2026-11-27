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
const OPEN_EXAMPLES: Partial<Record<LangTab, Partial<Record<WordClassId, string>>>> = {
  grc: { noun: 'λόγος', verb: 'ἀγαπάω', adjective: 'ἀγαθός', adverb: 'μᾶλλον' },
  la: { noun: 'verbum', verb: 'amare', adjective: 'bonus', adverb: 'mox' },
  heb: { noun: 'דָּבָר', verb: 'שָׁמַע', adjective: 'טוֹב', adverb: 'מְאֹד' },
  de: { noun: 'Wort', verb: 'glauben', adjective: 'gut', adverb: 'sehr' },
  es: { noun: 'palabra', verb: 'amar', adjective: 'bueno', adverb: 'muy' },
  fr: { noun: 'parole', verb: 'aimer', adjective: 'bon', adverb: 'très' },
  it: { noun: 'parola', verb: 'amare', adjective: 'buono', adverb: 'molto' },
  pt: { noun: 'palavra', verb: 'amar', adjective: 'bom', adverb: 'muito' },
  ru: { noun: 'слово', verb: 'любить', adjective: 'добрый', adverb: 'очень' },
  ar: { noun: 'كلمة', verb: 'آمَن', adjective: 'جميل', adverb: 'جدًّا' },
  en: { noun: 'word', verb: 'love', adjective: 'good', adverb: 'very' },
  id: { noun: 'kata', verb: 'mencintai', adjective: 'baik', adverb: 'sangat' },
  zh: { noun: '道', verb: '爱', adjective: '善', adverb: '很' },
  ja: { noun: '言葉', verb: '愛する', adjective: '良い', adverb: 'とても' },
  ko: { noun: '말', verb: '사랑하다', adjective: '좋은', adverb: '매우' },
};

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
export const CLOSED_TABLES: Partial<Record<LangTab, Partial<Record<WordClassId, FlatTable[]>>>> = {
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
};
