// Contrato comum dos motores de morfologia.
//
// Cada motor (grc, lat, heb, ara…) produz a MESMA coisa: uma lista de tabelas
// de paradigma. Esse arquivo é onde essa forma mora, em vez de estar
// redeclarada em cada motor — were dezesseis cópias que só podiam divergir.
//
// `MorphTable` é o mesmo tipo de `FlatTable` (analysis.ts), com o nome que os
// motores usam. São aliases, não tipos distintos: um paradigma de grego pode
// ir direto para um `FlatTable` e vice-versa.

import type { FlatTable } from './analysis';

/** Um paradigma: título, colunas, linhas, e as notas de rodapé. */
export type MorphTable = FlatTable;

/**
 * Monta um paradigma.
 *
 * `section` agrupa tabelas sob um cabeçalho na tela ("Indicativo",
 * "Subjuntivo"); sem ele a tabela aparece sozinha. É opcional porque nem todo
 * motor agrupa — o grego, por exemplo, manda o nome do modo no próprio título.
 */
export function table(
  caption: string,
  head: string[],
  rows: string[][],
  note?: string,
  section?: string,
): MorphTable {
  return { caption, head, rows, note, section };
}

// Cabeçalhos e seções que os motores de línguas romanceanas/germânicas
// repetem. O VALOR da string é contrato com `table-i18n.ts`, que indexa por
// ela — trocar um caractere aqui troca o rótulo na tela.
//
// Onde o motor tem texto próprio (o italiano diz "Subjuntivo (congiuntivo)",
// o alemão "Imperativo · infinitivo · particípio"), ele mantém a constante
// local: o que se move para cá é o que é literalmente igual em todos.

/** Cabeçalho das seis pessoas do singular e do plural. */
export const HEAD6 = ['', '1ª sg', '2ª sg', '3ª sg', '1ª pl', '2ª pl', '3ª pl'];

/** Seção dos modosuverais. */
export const SEC_IND = 'Indicativo';
export const SEC_SUBJ = 'Subjuntivo';
export const SEC_IMP = 'Imperativo · formas nominais';

/** Seções de substantivo, adjetivo e verbo. */
export const SEC_NOUN = 'Substantivo';
export const SEC_ADJ = 'Adjetivo';
export const SEC_VERB = 'Verbo';

/**
 * A tabela de nome próprio.
 *
 * Nome próprio não flexiona: o motor mostra no máximo o significado, numa
 * tabela de duas colunas (categoria → valor). Todos os motores que têm
 * gazetteer montam a MESMA tabela; o que muda é o texto — o significado
 * traduzido, a célula de flexão, a nota e a seção. Esses quatro entram como
 * argumento, porque o texto é o que a tela mostra e cada motor escreve o
 * dele.
 */
export function properNounTable(opts: {
  /** Forma canônica (o título da tabela). */
  display: string;
  /** Significado na língua do motor (célula "significado"). */
  meaning: string;
  /** Célula "flexão" — como a língua mostra que o nome não flexiona. */
  flexion: string;
  /** Nota de rodapé. */
  note: string;
  /** Seção onde a tabela aparece. */
  section: string;
}): MorphTable {
  return table(
    `Nome próprio — ${opts.display}`,
    ['categoria', 'valor'],
    [
      ['significado', opts.meaning],
      ['flexão', opts.flexion],
    ],
    opts.note,
    opts.section,
  );
}

/** Nota que acompanha a tabela de nome próprio: o motor não conjuga. */
export const NOTE_PROPER = 'Nome próprio bíblico: mostra no máximo o significado.';

/**
 * A tabela de número do substantivo: singular e plural.
 *
 * Todo motor que flexiona por número monta a mesma tabela de duas colunas
 * (número → forma). O que muda é o plural — cada língua tem a sua regra —
 * e a nota (o gênero, quando o motor o deduz).
 */
export function nounNumberTable(opts: {
  /** Forma do singular (também é o título da tabela). */
  word: string;
  /** Forma do plural. */
  plural: string;
  /** Nota de rodapé (o gênero deduzido, quando houver). */
  note?: string;
  /** Seção onde a tabela aparece. */
  section?: string;
}): MorphTable {
  return table(
    `Substantivo — ${opts.word}`,
    ['número', 'forma'],
    [
      ['singular', opts.word],
      ['plural', opts.plural],
    ],
    opts.note,
    opts.section,
  );
}

/**
 * O resultado de uma palavra invariável.
 *
 * Artigo, preposição, conjunção, advérbio: a palavra não flexiona, então o
 * motor não mostra paradigma nenhum — devolve a palavra, sem tabelas, com uma
 * nota que diz o que ela é. O texto da nota é POR MOTOR (é a lista de
 * classes que cada língua usa), então ele entra como argumento.
 *
 * A ORDEM das chaves importa: o motor devolve o objeto no mesmo formato em
 * todos os ramos, e o teste golden grava o JSON.
 */
export function invariantResult<
  K extends string = 'unknown',
  C extends string | undefined = undefined,
>(opts: {
  /** A palavra (também é o lema e a raiz). */
  word: string;
  /** A nota que diz o que a palavra é. */
  note: string;
  /** Classe do resultado; o padrão é "palavra que não sabemos classificar". */
  kind?: K;
  /** Campo "conj" (o motor de conjunção); fora dos que o têm, é omitido. */
  conj?: C;
}): {
  lemma: string;
  kind: K;
  stem: string;
  tables: MorphTable[];
  notes: string[];
} & (C extends undefined ? {} : { conj: C }) {
  const { word, note } = opts;
  const base = {
    lemma: word,
    kind: opts.kind ?? ('unknown' as K),
    stem: word,
  };
  const tables: MorphTable[] = [];
  const notes: string[] = [note];
  if (opts.conj === undefined) {
    return { ...base, tables, notes } as {
      lemma: string;
      kind: K;
      stem: string;
      tables: MorphTable[];
      notes: string[];
    } & (C extends undefined ? {} : { conj: C });
  }
  return { ...base, conj: opts.conj, tables, notes } as unknown as {
    lemma: string;
    kind: K;
    stem: string;
    tables: MorphTable[];
    notes: string[];
  } & (C extends undefined ? {} : { conj: C });
}

/**
 * A tabela de gênero e número do adjetivo.
 *
 * Quatro colunas de verdade: a linha é o número, a coluna o gênero. O
 * comparativo e o superlativo não entram aqui — são uma nota, porque a
 * formação muda de língua para língua.
 */
export function adjectiveGenderTable(opts: {
  /** Forma que dá o título da tabela. */
  word: string;
  /** Masculino singular. */
  masc: string;
  /** Feminino singular. */
  fem: string;
  /** Masculino plural. */
  mpl: string;
  /** Feminino plural. */
  fpl: string;
  /** Nota de rodapé (como a língua forma grau). */
  note: string;
  /** Seção onde a tabela aparece. */
  section?: string;
}): MorphTable {
  return table(
    `Adjetivo — ${opts.word}`,
    ['', 'masculino', 'feminino'],
    [
      ['singular', opts.masc, opts.fem],
      ['plural', opts.mpl, opts.fpl],
    ],
    opts.note,
    opts.section,
  );
}
