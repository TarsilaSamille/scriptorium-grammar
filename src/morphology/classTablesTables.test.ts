import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'bun:test';
import { TABLES as TABLES_GRC } from './classTables/grcTables';
import { TABLES as TABLES_LA } from './classTables/la';
import { TABLES as TABLES_PT } from './classTables/pt';
import { TABLES as TABLES_EN } from './classTables/en';
import { TABLES as TABLES_ES } from './classTables/es';
import { TABLES as TABLES_FR } from './classTables/fr';
import { TABLES as TABLES_IT } from './classTables/it';
import { TABLES as TABLES_DE } from './classTables/de';
import { TABLES as TABLES_RU } from './classTables/ru';
import { TABLES as TABLES_HEB } from './classTables/hebTables';
import { TABLES as TABLES_AR } from './classTables/ar';
import { TABLES as TABLES_ID } from './classTables/id';
import { TABLES as TABLES_ZH } from './classTables/zh';
import { TABLES as TABLES_JA } from './classTables/ja';
import { TABLES as TABLES_KO } from './classTables/ko';

/**
 * Paradigmas das classes fechadas, carregados da fonte única em
 * `tabelas/<lang>/classes-fechadas.json`.
 *
 * A forma de cada entrada é { caption, head, rows } (+ note/section quando
 * houver), e é comparada com toEqual: chave a chave, valor a valor.
 */

const TABELAS_DIR = path.resolve(import.meta.dirname, '../../tabelas');
const LANGS = [
  'grc',
  'la',
  'pt',
  'en',
  'es',
  'fr',
  'it',
  'de',
  'ru',
  'heb',
  'ar',
  'id',
  'zh',
  'ja',
  'ko',
] as const;

const ESPERADO: Record<string, Record<string, unknown[]>> = Object.fromEntries(
  LANGS.map((lang) => [
    lang,
    JSON.parse(fs.readFileSync(path.join(TABELAS_DIR, lang, 'classes-fechadas.json'), 'utf8')) as Record<
      string,
      unknown[]
    >,
  ]),
);

/** Todas as tabelas de uma língua, indexadas pela classe. */
const TABELAS: Record<string, Record<string, unknown[]>> = {
  grc: TABLES_GRC,
  la: TABLES_LA,
  pt: TABLES_PT,
  en: TABLES_EN,
  es: TABLES_ES,
  fr: TABLES_FR,
  it: TABLES_IT,
  de: TABLES_DE,
  ru: TABLES_RU,
  heb: TABLES_HEB,
  ar: TABLES_AR,
  id: TABLES_ID,
  zh: TABLES_ZH,
  ja: TABLES_JA,
  ko: TABLES_KO,
};

const CASOS: [lang: string, klass: string][] = [
  ['grc', 'article'],
  ['grc', 'pronoun'],
  ['grc', 'preposition'],
  ['grc', 'conjunction'],
  ['grc', 'numeral'],
  ['la', 'article'],
  ['la', 'pronoun'],
  ['la', 'preposition'],
  ['la', 'conjunction'],
  ['la', 'numeral'],
  ['pt', 'article'],
  ['pt', 'pronoun'],
  ['pt', 'preposition'],
  ['pt', 'conjunction'],
  ['pt', 'numeral'],
  ['en', 'article'],
  ['en', 'pronoun'],
  ['en', 'preposition'],
  ['en', 'conjunction'],
  ['en', 'numeral'],
  ['es', 'article'],
  ['es', 'pronoun'],
  ['es', 'preposition'],
  ['es', 'conjunction'],
  ['es', 'numeral'],
  ['fr', 'article'],
  ['fr', 'pronoun'],
  ['fr', 'preposition'],
  ['fr', 'conjunction'],
  ['fr', 'numeral'],
  ['it', 'article'],
  ['it', 'pronoun'],
  ['it', 'preposition'],
  ['it', 'conjunction'],
  ['it', 'numeral'],
  ['de', 'article'],
  ['de', 'pronoun'],
  ['de', 'preposition'],
  ['de', 'conjunction'],
  ['de', 'numeral'],
  ['ru', 'article'],
  ['ru', 'pronoun'],
  ['ru', 'preposition'],
  ['ru', 'conjunction'],
  ['ru', 'numeral'],
  ['heb', 'article'],
  ['heb', 'pronoun'],
  ['heb', 'preposition'],
  ['heb', 'conjunction'],
  ['heb', 'numeral'],
  ['ar', 'article'],
  ['ar', 'pronoun'],
  ['ar', 'preposition'],
  ['ar', 'conjunction'],
  ['ar', 'numeral'],
  ['id', 'article'],
  ['id', 'pronoun'],
  ['id', 'preposition'],
  ['id', 'conjunction'],
  ['id', 'numeral'],
  ['zh', 'article'],
  ['zh', 'pronoun'],
  ['zh', 'preposition'],
  ['zh', 'conjunction'],
  ['zh', 'numeral'],
  ['zh', 'particle'],
  ['ja', 'article'],
  ['ja', 'pronoun'],
  ['ja', 'preposition'],
  ['ja', 'particle'],
  ['ja', 'conjunction'],
  ['ja', 'numeral'],
  ['ko', 'article'],
  ['ko', 'pronoun'],
  ['ko', 'preposition'],
  ['ko', 'particle'],
  ['ko', 'conjunction'],
  ['ko', 'numeral'],
];

describe('tabelas de classes fechadas', () => {
  it.each(CASOS)('%s/%s tem o texto exato', (lang, klass) => {
    expect(TABELAS[lang][klass]).toEqual(ESPERADO[lang][klass]);
  });

  it('a classe partícula existe só em mandarim, japonês e coreano', () => {
    const comParticula = CASOS.filter(([, k]) => k === 'particle').map(([l]) => l);
    expect(comParticula).toEqual(['zh', 'ja', 'ko']);
  });

  it('cada linha tem exatamente o número de colunas do cabeçalho', () => {
    for (const [lang, klass] of CASOS) {
      for (const tbl of TABELAS[lang][klass] as { head: string[]; rows: string[][] }[]) {
        for (const row of tbl.rows) {
          expect(row.length, `${lang}/${klass}/${tbl.head.length}`).toBe(tbl.head.length);
        }
      }
    }
  });

  it('toda tabela tem título e cabeçalho preenchidos', () => {
    for (const [lang, klass] of CASOS) {
      for (const tbl of TABELAS[lang][klass] as { caption: string; head: string[] }[]) {
        expect(tbl.caption.trim().length, `${lang}/${klass}`).toBeGreaterThan(0);
        expect(tbl.head.length, `${lang}/${klass}`).toBeGreaterThan(1);
      }
    }
  });

  it('as únicas células vazias são de observação (hebraico e coreano)', () => {
    const vazias: string[] = [];
    for (const [lang, klass] of CASOS) {
      for (const tbl of TABELAS[lang][klass] as { rows: string[][] }[]) {
        for (const row of tbl.rows) {
          for (const cell of row) {
            if (cell.trim().length === 0) vazias.push(`${lang}/${klass}`);
          }
        }
      }
    }
    // Quirk congelado: a coluna de observação fica vazia em 3 linhas do
    // hebraico e em todas as linhas do coreano (que tem duas tabelas).
    const contagem = vazias.reduce<Record<string, number>>((acc, k) => {
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {});
    expect(contagem).toEqual({ 'heb/numeral': 3, 'ko/numeral': 19 });
  });

  it('as 15 línguas do catálogo estão aqui', () => {
    expect(Object.keys(TABELAS).sort()).toEqual([
      'ar',
      'de',
      'en',
      'es',
      'fr',
      'grc',
      'heb',
      'id',
      'it',
      'ja',
      'ko',
      'la',
      'pt',
      'ru',
      'zh',
    ]);
  });
});
