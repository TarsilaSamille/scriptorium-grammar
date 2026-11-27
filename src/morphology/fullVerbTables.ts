// As seis tabelas do verbo irregular completo.
//
// Todo motor de línguas romanceanas que tem verbo irregular monta a MESMA
// sequência: presente → imperfeito → passado → futuro/condicional →
// subjuntivo → imperativo com as formas nominais. As CABEÇALHAS e os RÓTULOS
// das linhas são da língua (o italiano diz "Passato remoto", o português
// "Pretérito perfeito"), então entram como parâmetro — o que é igual entre
// as línguas (a sequência, os cabeçalhos das colunas, as seções) fica escrito
// uma vez só aqui.
//
// A ORDEM das tabelas importa: é a ordem em que a tela mostra o paradigma, e
// ela muda de língua (o português põe o pretérito perfeito antes do
// imperfeito). Por isso as três tabelas do indicativo são dadas como uma
// LISTA, na ordem em que devem aparecer.

import { table, HEAD6, type MorphTable } from './morph-common';

/** Títulos das tabelas e rótulos das linhas — a parte que muda de língua. */
export interface FullVerbLabels {
  /** Título da tabela do futuro/condicional. */
  fut: string;
  /** Título da tabela do subjuntivo. */
  subj: string;
  /** Título da tabela do imperativo com as formas nominais. */
  imperative: string;
  /** Rótulo da linha do futuro. */
  futRow: string;
  /** Rótulo da linha do condicional. */
  condRow: string;
  /** Rótulo da linha do presente do subjuntivo. */
  subjPresRow: string;
  /** Rótulo da linha do imperfeito do subjuntivo. */
  subjImpRow: string;
  /** Rótulo da terceira linha do subjuntivo (só o português tem futuro). */
  subjFutRow?: string;
}

/** As seções onde as tabelas aparecem (o nome do modo, na língua do motor). */
export interface FullVerbSections {
  /** Seção dos modosuverais. */
  ind: string;
  /** Seção do subjuntivo. */
  subj: string;
  /** Seção do imperativo. */
  imp: string;
}

/** Uma tabela do indicativo: o título e as seis formas. */
export interface IndicativeEntry {
  /** Título da tabela (o nome do tempo, na língua do motor). */
  label: string;
  /** As seis formas, na ordem dos seis lugares. */
  forms: string[];
}

/** Tudo que a montagem das seis tabelas precisa saber. */
export interface FullVerbTablesSpec {
  /** A forma conjugada (dá o título de cada tabela). */
  display: string;
  /** Os seis lugares (rotulam as colunas de futuro e subjuntivo). */
  persons: string[];
  /** Títulos e rótulos, na língua do motor. */
  labels: FullVerbLabels;
  /** Seções, na língua do motor. */
  sections: FullVerbSections;
  /** As tabelas do indicativo, NA ORDEM em que aparecem. */
  indicative: IndicativeEntry[];
  /** As formas do futuro e do condicional. */
  fut: string[];
  cond: string[];
  /** As formas do subjuntivo. */
  subj: string[];
  impSubj: string[];
  /** Futuro do subjuntivo (só o português tem). */
  subjFut?: string[];
  /** Linhas da tabela do imperativo e das formas nominais. */
  imperativeRows: string[][];
}

/** Monta as seis tabelas do verbo irregular, na ordem em que aparecem. */
export function buildFullVerbTables(spec: FullVerbTablesSpec): MorphTable[] {
  const { display, persons, labels, sections } = spec;
  const subjRows: string[][] = [
    [labels.subjPresRow, ...spec.subj],
    [labels.subjImpRow, ...spec.impSubj],
  ];
  if (spec.subjFut && labels.subjFutRow) {
    subjRows.push([labels.subjFutRow, ...spec.subjFut]);
  }
  return [
    ...spec.indicative.map((entry) =>
      table(`${entry.label} — ${display}`, HEAD6, [['ativo', ...entry.forms]], undefined, sections.ind),
    ),
    table(
      `${labels.fut} — ${display}`,
      ['tempo', ...persons],
      [
        [labels.futRow, ...spec.fut],
        [labels.condRow, ...spec.cond],
      ],
      undefined,
      sections.ind,
    ),
    table(
      `${labels.subj} — ${display}`,
      ['modo', ...persons],
      subjRows,
      undefined,
      sections.subj,
    ),
    table(
      `${labels.imperative} — ${display}`,
      ['categoria', 'forma'],
      spec.imperativeRows,
      undefined,
      sections.imp,
    ),
  ];
}
