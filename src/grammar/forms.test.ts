import { describe, it, expect } from 'bun:test';
import * as forms from './forms';
import { generateForms, toTab } from './forms';
import { norm } from '../morphology/analysis';
import type { MorphAdapter } from '../morphology/adapters';
import type { NormAnalysis } from '../morphology/analysis';

/**
 * As formas flexionadas de um lema.
 *
 * `generateForms` monta a lista de formas que a busca por forma flexionada
 * procura no texto; `toTab` diz em que aba da gramática um idioma deve cair.
 *
 * O detalhe que este arquivo trava é a regex de marcas: aqui ela NÃO tem o
 * intervalo árabe (U+0640–U+065F) que a de `morphology/fullIndex.ts` tem. As
 * duas normalizam diferente, e isso muda o resultado para um nome próprio em
 * árabe.
 */

/**
 * `sectionHue` foi deixado de fora da superfície pública do módulo.
 *
 * O teste continua escrito para o caso de ele voltar a ser exportado: se
 * existir, os valores ficam travados; se não existir, o caso é pulado em vez
 * de dar erro de importação.
 */
const sectionHue = (forms as unknown as Record<string, unknown>).sectionHue as
  | ((section: string) => number)
  | undefined;

/** Adapter falso: devolve sempre a mesma análise. */
const adapterQue = (a: NormAnalysis | null): MorphAdapter => ({
  analyze: () => a,
});

/** Adapter falso que explode — a análise engole a exceção. */
const adapterQueExplode: MorphAdapter = {
  analyze: () => {
    throw new Error('falhou');
  },
};

const analise = (lemma: string, kindId = 'noun'): NormAnalysis =>
  norm(lemma, kindId, 'Substantivo', [], [], '', '');

describe('sectionHue — a cor da seção', () => {
  it.skipIf(!sectionHue)('string vazia dá matiz 0', () => {
    expect(sectionHue!('')).toBe(0);
  });

  it.skipIf(!sectionHue).each([
    ['Indicativo', 254],
    ['Subjuntivo', 241],
    ['Nome próprio', 82],
    ['Presente', 58],
    ['a', 97],
    ['ab', 225],
  ])('%s → %d', (secao, matiz) => {
    expect(sectionHue!(secao)).toBe(matiz);
  });

  it.skipIf(!sectionHue)('a mesma seção dá sempre a mesma matiz', () => {
    expect(sectionHue!('Indicativo')).toBe(sectionHue!('Indicativo'));
  });

  it.skipIf(!sectionHue)('seções diferentes dão matizes diferentes', () => {
    expect(sectionHue!('Indicativo')).not.toBe(sectionHue!('Subjuntivo'));
  });

  it.skipIf(!sectionHue)('a matiz fica sempre entre 0 e 359', () => {
    for (const s of ['a', 'ab', 'abc', 'Indicativo', 'Imperfeito', 'Particípio', 'x'.repeat(50)]) {
      const h = sectionHue!(s);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(360);
    }
  });
});

describe('toTab — a aba da gramática', () => {
  it.each(['grc', 'heb', 'de', 'la', 'es', 'fr', 'it', 'pt', 'ru', 'ar', 'en', 'id', 'zh', 'ja', 'ko'])(
    '%s é uma aba válida',
    (lang) => {
      expect(toTab(lang)).toBe(lang);
    },
  );

  it('idioma sem motor cai no grego', () => {
    expect(toTab(undefined)).toBe('grc');
    expect(toTab('')).toBe('grc');
    expect(toTab('bju')).toBe('grc');
    expect(toTab('tpn')).toBe('grc');
  });

  it('quirk: a checagem diferencia maiúsculas', () => {
    expect(toTab('GRC')).toBe('grc');
    expect(toTab('Heb')).toBe('grc');
  });

  it('quirk: espaço em volta conta como idioma diferente', () => {
    expect(toTab('grc ')).toBe('grc');
    expect(toTab(' grc')).toBe('grc');
  });
});

describe('generateForms — as formas flexionadas', () => {
  it('sem análise, devolve só o lema', () => {
    expect(generateForms(adapterQue(null), 'λόγος', 'pt')).toEqual(['λόγος']);
  });

  it('se a análise explode, devolve só o lema', () => {
    // O `try/catch` engole a falha: a busca por forma não pode quebrar a tela.
    expect(generateForms(adapterQueExplode, 'λόγος', 'pt')).toEqual(['λόγος']);
  });

  it('sem tabelas, devolve só o lema', () => {
    expect(generateForms(adapterQue(analise('λόγος')), 'λόγος', 'pt')).toEqual(['λόγος']);
  });

  it('traz as formas das tabelas, na ordem, com o lema primeiro', () => {
    const a = norm(
      'λόγος',
      'noun',
      'Substantivo',
      [
        {
          caption: 'Presente',
          head: ['', 'singular', 'plural'],
          rows: [
            ['singular', 'αὐτός', 'αὐτοί'],
            ['plural', 'λόγου', 'λόγων'],
          ],
        },
      ],
      [],
      '',
      '',
    );
    expect(generateForms(adapterQue(a), 'λόγος', 'pt')).toEqual([
      'λόγος',
      'αὐτός',
      'αὐτοί',
      'λόγου',
      'λόγων',
    ]);
  });

  it('expande terminações opcionais entre parênteses, como o ν móvel grego', () => {
    const a = norm(
      'γεννάω',
      'verb',
      'Verbo',
      [
        {
          caption: 'Aoristo',
          head: ['', '3ª sg'],
          rows: [['ativo', 'ἐγέννησε(ν)']],
        },
      ],
      [],
      '',
      '',
    );
    expect(generateForms(adapterQue(a), 'γεννάω', 'pt', undefined, 'grc')).toContain(
      'ἐγέννησε',
    );
    expect(generateForms(adapterQue(a), 'γεννάω', 'pt', undefined, 'grc')).toContain(
      'ἐγέννησεν',
    );
  });

  it('não deduplica formas árabes distintas só porque as harakat foram dobradas', () => {
    const a = norm(
      'ذهب',
      'verb',
      'Verbo',
      [
        {
          caption: 'Passado',
          head: ['', '3ª sg'],
          rows: [['ativo', 'ذَهَبَ'], ['substantivo', 'ذَهَب']],
        },
      ],
      [],
      '',
      '',
    );
    expect(generateForms(adapterQue(a), 'ذهب', 'pt', undefined, 'ar')).toEqual([
      'ذَهَبَ',
      'ذَهَب',
    ]);
  });

  it('a coluna 0 (rótulo) nunca vira forma', () => {
    const a = norm(
      'λόγος',
      'noun',
      'Substantivo',
      [{ caption: 'Presente', head: ['', 's'], rows: [['RÓTULO', 'forma']] }],
      [],
      '',
      '',
    );
    expect(generateForms(adapterQue(a), 'λόγος', 'pt')).toEqual(['λόγος', 'forma']);
  });

  it('forma de uma letra também entra como forma (ex.: artigo ὁ, ἡ)', () => {
    const a = norm(
      'λόγος',
      'noun',
      'Substantivo',
      [{ caption: 'Presente', head: ['', 'a'], rows: [['rótulo', 'a', 'ab', '-']] }],
      [],
      '',
      '',
    );
    expect(generateForms(adapterQue(a), 'λόγος', 'pt')).toEqual(['λόγος', 'a', 'ab']);
  });

  it('gera formas das tabelas de classe fechada para o artigo grego ὁ', () => {
    const unknownAnalysis = norm(
      'ὁ',
      'unknown',
      '—',
      [],
      ['Classe não identificada automaticamente.'],
      '',
      '',
    );
    const out = generateForms(adapterQue(unknownAnalysis), 'ὁ', 'pt', undefined, 'grc');
    expect(out).toContain('ὁ');
    expect(out).toContain('ἡ');
    expect(out).toContain('τό');
    expect(out).toContain('τόν');
  });

  it('célula com "·" ou "—" é descartada', () => {
    // São os separadores da tabela: "α · β" e "—", não são palavras.
    const a = norm(
      'λόγος',
      'noun',
      'Substantivo',
      [
        {
          caption: 'Presente',
          head: ['', 'x'],
          rows: [['rótulo', 'α · β', '—', 'γλ']],
        },
      ],
      [],
      '',
      '',
    );
    expect(generateForms(adapterQue(a), 'λόγος', 'pt')).toEqual(['λόγος', 'γλ']);
  });

  it('o lema entra sempre, mesmo que não esteja nas tabelas', () => {
    const a = norm(
      'λόγος',
      'noun',
      'Substantivo',
      [{ caption: 'Presente', head: ['', 's'], rows: [['rótulo', 'outra']] }],
      [],
      '',
      '',
    );
    expect(generateForms(adapterQue(a), 'λόγος', 'pt')).toContain('λόγος');
  });

  it('a mesma forma repetida entra uma vez só', () => {
    const a = norm(
      'λόγος',
      'noun',
      'Substantivo',
      [
        { caption: 'A', head: ['', 's'], rows: [['r', 'igual']] },
        { caption: 'B', head: ['', 's'], rows: [['r', 'igual']] },
      ],
      [],
      '',
      '',
    );
    expect(generateForms(adapterQue(a), 'λόγος', 'pt')).toEqual(['λόγος', 'igual']);
  });

  it('o radical (stem) é repassado ao motor', () => {
    const recebido: (string | undefined)[] = [];
    const adapter: MorphAdapter = {
      analyze: (_lemma, stemOrOpts) => {
        recebido.push(typeof stemOrOpts === 'string' ? stemOrOpts : stemOrOpts?.stem);
        return null;
      },
    };
    generateForms(adapter, 'λόγος', 'pt', 'λογ');
    generateForms(adapter, 'λόγος', 'pt');
    generateForms(adapter, 'λόγος', 'pt', '');
    expect(recebido).toEqual(['λογ', undefined, undefined]);
  });
});

describe('generateForms — nome próprio', () => {
  it('nome próprio sem acento devolve só o lema', () => {
    const a = norm('Deus', 'proper', 'Nome próprio', [], [], '', '');
    expect(generateForms(adapterQue(a), 'Deus', 'pt')).toEqual(['Deus']);
  });

  it('nome próprio com acento devolve o lema e a forma sem acento', () => {
    const a = norm('Ἰησοῦς', 'proper', 'Nome próprio', [], [], '', '');
    expect(generateForms(adapterQue(a), 'Ἰησοῦς', 'pt')).toEqual(['Ἰησοῦς', 'Ιησους']);
  });

  it('o hebraico perde o niqqud', () => {
    const a = norm('שָׁלוֹם', 'proper', 'Nome próprio', [], [], '', '');
    expect(generateForms(adapterQue(a), 'שָׁלוֹם', 'pt')).toEqual(['שָׁלוֹם', 'שלום']);
  });

  it('quirk: o árabe NÃO perde as harakat (a regex de marcas é diferente aqui)', () => {
    // A regex deste módulo cobre U+0300–U+036F, U+1AB0–U+1AFF, U+1DC0–U+1DFF,
    // U+20D0–U+20FF e U+0591–U+05C7 — mas NÃO o intervalo árabe
    // (U+0640–U+065F), que existe em `morphology/fullIndex.ts`. Resultado:
    // o nome próprio árabe fica sem a forma "crua" para buscar no texto.
    const a = norm('مُحَمَّد', 'proper', 'Nome próprio', [], [], '', '');
    expect(generateForms(adapterQue(a), 'مُحَمَّد', 'pt')).toEqual(['مُحَمَّد']);
  });

  it('a busca usa a forma clicada, nunca o rótulo localizado da análise', () => {
    // Antes o nome vinha da análise: em PT, "John" virava "João" e a busca
    // no texto EN retornava 0 versículos. Agora a superfície clicada manda.
    const a = norm('João', 'proper', 'Nome próprio', [], [], '', '');
    expect(generateForms(adapterQue(a), 'John', 'pt', undefined, 'en')).toEqual(['John']);
  });

  it('o tipo "proper-noun" (com hífen) também é invariável', () => {
    const a = norm('Ἰησοῦς', 'proper-noun', 'Nome próprio', [], [], '', '');
    expect(generateForms(adapterQue(a), 'Ἰησοῦς', 'pt')).toEqual(['Ἰησοῦς', 'Ιησους']);
  });

  it('o idioma do app não muda a lista de formas', () => {
    const a = norm('Ἰησοῦς', 'proper', 'Nome próprio', [], [], '', '');
    expect(generateForms(adapterQue(a), 'Ἰησοῦς', 'en')).toEqual(
      generateForms(adapterQue(a), 'Ἰησοῦς', 'pt'),
    );
  });
});
