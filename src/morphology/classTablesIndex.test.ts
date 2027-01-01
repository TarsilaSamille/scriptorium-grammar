import { describe, it, expect } from 'bun:test';
import {
  closedTables,
  closedItemCount,
  openExample,
  hasClosedTables,
} from './classTables';
import type { LangTab } from './adapters';
import type { WordClassId } from './wordClasses';

/**
 * Índice dos paradigmas das CLASSES FECHADAS por língua.
 *
 * Uma classe fechada cabe numa tabela completa (artigo, pronome, preposição,
 * conjunção, numeral — e partícula, que só o mandarim/coreano/japonês têm
 * no catálogo); uma classe aberta (substantivo, verbo, adjetivo, advérbio)
 * não cabe, e aparece como exemplo + link para o paradigma do motor.
 */

const LINGUAS: LangTab[] = [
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
];

const NUCLEO: WordClassId[] = ['article', 'pronoun', 'preposition', 'conjunction', 'numeral'];
const ABERTAS: WordClassId[] = ['noun', 'verb', 'adjective', 'adverb'];

/** Quantos itens cada classe fechada mostra em cada língua. */
const ITENS: Record<string, Partial<Record<WordClassId, number>>> = {
  grc: { article: 11, pronoun: 19, preposition: 13, conjunction: 10, numeral: 10, particle: 6 },
  la: { article: 2, pronoun: 44, preposition: 12, conjunction: 12, numeral: 10 },
  pt: { article: 4, pronoun: 19, preposition: 6, conjunction: 9, numeral: 10 },
  en: { article: 3, pronoun: 8, preposition: 5, conjunction: 5, numeral: 10 },
  es: { article: 5, pronoun: 3, preposition: 4, conjunction: 7, numeral: 10 },
  fr: { article: 6, pronoun: 7, preposition: 6, conjunction: 6, numeral: 10 },
  it: { article: 4, pronoun: 4, preposition: 4, conjunction: 6, numeral: 10 },
  de: { article: 4, pronoun: 16, preposition: 3, conjunction: 18, numeral: 10 },
  ru: { article: 2, pronoun: 11, preposition: 6, conjunction: 16, numeral: 10 },
  heb: { article: 2, pronoun: 10, preposition: 9, conjunction: 6, numeral: 7 },
  ar: { article: 2, pronoun: 15, preposition: 22, conjunction: 8, numeral: 10 },
  id: { article: 2, pronoun: 4, preposition: 10, conjunction: 6, numeral: 10 },
  zh: {
    article: 2,
    pronoun: 14,
    preposition: 15,
    conjunction: 24,
    numeral: 17,
    particle: 16,
  },
  ja: {
    article: 4,
    pronoun: 19,
    preposition: 3,
    conjunction: 18,
    numeral: 18,
    particle: 19,
  },
  ko: {
    article: 5,
    pronoun: 26,
    preposition: 4,
    conjunction: 33,
    numeral: 37,
    particle: 30, // 이다 saiu: cópula/verbo, não partícula (reteste v1.4.187)
  },
};

describe('hasClosedTables', () => {
  it.each(LINGUAS)('%s tem classes fechadas cadastradas', (lang) => {
    expect(hasClosedTables(lang)).toBe(true);
  });

  it('língua fora do catálogo não tem', () => {
    expect(hasClosedTables('xx' as LangTab)).toBe(false);
  });
});

describe('closedTables', () => {
  it('toda língua do catálogo tem as 5 classes fechadas do núcleo', () => {
    for (const lang of LINGUAS) {
      for (const klass of NUCLEO) {
        expect(closedTables(lang, klass).length, `${lang}/${klass}`).toBeGreaterThan(0);
      }
    }
  });

  it('a classe partícula só existe onde foi cadastrada', () => {
    const comParticula = LINGUAS.filter((l) => closedTables(l, 'particle').length > 0);
    expect(comParticula).toEqual(['grc', 'heb', 'zh', 'ja', 'ko']);
  });

  it('classe aberta não tem tabela', () => {
    for (const lang of LINGUAS) {
      for (const klass of ABERTAS) {
        expect(closedTables(lang, klass), `${lang}/${klass}`).toEqual([]);
      }
    }
  });

  it('língua fora do catálogo devolve lista vazia', () => {
    expect(closedTables('xx' as LangTab, 'article')).toEqual([]);
  });

  it('o grego tem duas tabelas de artigo (o definido e o indefinido)', () => {
    expect(closedTables('grc', 'article').length).toBe(2);
  });

  it('toda tabela tem caption, head e rows preenchidos', () => {
    for (const lang of LINGUAS) {
      for (const klass of [...NUCLEO, 'particle' as WordClassId]) {
        for (const tbl of closedTables(lang, klass)) {
          expect(tbl.caption.length, `${lang}/${klass}`).toBeGreaterThan(0);
          expect(tbl.head.length, `${lang}/${klass}`).toBeGreaterThan(1);
          for (const row of tbl.rows) {
            expect(row.length, `${lang}/${klass}/${tbl.caption}`).toBe(tbl.head.length);
          }
        }
      }
    }
  });
});

describe('closedItemCount', () => {
  it.each(
    LINGUAS.flatMap((lang) =>
      Object.entries(ITENS[lang]).map(
        ([klass, n]) => [lang, klass as WordClassId, n] as [string, WordClassId, number],
      ),
    ),
  )('%s/%s mostra %i itens', (lang, klass, n) => {
    expect(closedItemCount(lang as LangTab, klass)).toBe(n);
  });

  it('conta as linhas de TODAS as tabelas da classe', () => {
    const tabelas = closedTables('grc', 'article');
    const total = tabelas.reduce((n, t) => n + t.rows.length, 0);
    expect(closedItemCount('grc', 'article')).toBe(total);
  });

  it('classe sem tabela conta zero', () => {
    expect(closedItemCount('grc', 'noun')).toBe(0);
    expect(closedItemCount('xx' as LangTab, 'article')).toBe(0);
  });
});

describe('openExample', () => {
  it('cada classe aberta tem o seu exemplo', () => {
    const esperado: Record<string, [string, string, string, string]> = {
      grc: ['λόγος', 'ἀγαπάω', 'ἀγαθός', 'μᾶλλον'],
      la: ['verbum', 'amare', 'bonus', 'mox'],
      heb: ['דָּבָר', 'שָׁמַע', 'טוֹב', 'מְאֹד'],
      de: ['Wort', 'glauben', 'gut', 'sehr'],
      es: ['palabra', 'amar', 'bueno', 'muy'],
      fr: ['parole', 'aimer', 'bon', 'très'],
      it: ['parola', 'amare', 'buono', 'molto'],
      pt: ['palavra', 'amar', 'bom', 'muito'],
      ru: ['слово', 'любить', 'добрый', 'очень'],
      ar: ['كلمة', 'آمَن', 'جميل', 'جدًّا'],
      en: ['word', 'love', 'good', 'very'],
      id: ['kata', 'mencintai', 'baik', 'sangat'],
      zh: ['道', '爱', '善', '很'],
      ja: ['言葉', '愛する', '良い', 'とても'],
      ko: ['말', '사랑하다', '좋은', '매우'],
    };
    for (const lang of LINGUAS) {
      const [noun, verb, adj, adv] = esperado[lang];
      expect(openExample(lang, 'noun'), `${lang}/noun`).toBe(noun);
      expect(openExample(lang, 'verb'), `${lang}/verb`).toBe(verb);
      expect(openExample(lang, 'adjective'), `${lang}/adjective`).toBe(adj);
      expect(openExample(lang, 'adverb'), `${lang}/adverb`).toBe(adv);
    }
  });

  it('classe fechada não tem exemplo', () => {
    expect(openExample('grc', 'article')).toBeUndefined();
    expect(openExample('grc', 'particle')).toBeUndefined();
  });

  it('língua fora do catálogo não tem exemplo', () => {
    expect(openExample('xx' as LangTab, 'noun')).toBeUndefined();
  });
});
