import { describe, it, expect } from 'bun:test';
import {
  bareKey,
  buildLemmaIndex,
  indexLookup,
  directSurfaceLemmas,
} from './fullIndex';

/**
 * Índice forma→lema do motor de morfologia.
 *
 * A ideia é cobrir os irregulares (quero→querer, disse→dire) que a reversão
 * por terminações não alcança: o índice nasce das próprias tabelas do motor.
 *
 * `bareKey` é a normalização que tira acentos, niqqud e tashkeel — e, ao
 * contrário de `src/lib/grammar/forms.ts`, ela ALSO tira o tatweel e o
 * tashkeel árabe (a classe de caracteres vai até U+0670).
 */

const T = (rows: string[][]) => ({ tables: [{ rows }] });

describe('bareKey', () => {
  it.each([
    ['Bible', 'bible'],
    ['BÍBLE', 'bible'],
    ['ÉCOLE', 'ecole'],
    ['café', 'cafe'],
    ['CAFÉ', 'cafe'],
    ['a\u0301b', 'ab'],
    ['ÅNGSTRÖM', 'angstrom'],
    ['ÆØÅ', 'æøa'],
    ['ΑΒΓ', 'αβγ'],
    ['ἀγαπάω', 'αγαπαω'],
    ['Ἀγαπάω', 'αγαπαω'],
  ])('tira acento e caixa de %j', (entrada, esperado) => {
    expect(bareKey(entrada)).toBe(esperado);
  });

  it.each([
    ['שָׁמַע', 'שמע'],
    ['שָׁמַע', 'שמע'],
    ['אֶת', 'את'],
  ])('tira niqqud do hebraico: %j → %j', (entrada, esperado) => {
    expect(bareKey(entrada)).toBe(esperado);
  });

  it.each([
    ['كِتاب', 'كتاب'],
    ['كِتَاب', 'كتاب'],
    ['أَحْمَد', 'احمد'],
    ['مُحَمَّد', 'محمد'],
  ])('tira tashkeel do árabe: %j → %j', (entrada, esperado) => {
    expect(bareKey(entrada)).toBe(esperado);
  });

  it('tira o tatweel (U+0640) do árabe', () => {
    expect(bareKey('كــتاب')).toBe('كتاب');
  });

  it('não mexe em escrita sem diacríticos (devanagari, japonês, coreano)', () => {
    expect(bareKey('नमस्ते')).toBe('नमस्ते');
    expect(bareKey('日本')).toBe('日本');
    expect(bareKey('한국')).toBe('한국');
  });

  it('tira também a cedilha e o til (são diacríticos combinantes)', () => {
    expect(bareKey('çà')).toBe('ca');
    expect(bareKey('ñ')).toBe('n');
  });

  it('string vazia devolve vazia', () => {
    expect(bareKey('')).toBe('');
  });

  it('normaliza para NFC (a forma decomposta volta composta)', () => {
    expect(bareKey('é')).toBe('e');
  });
});

describe('buildLemmaIndex', () => {
  it('indexa o lema e as células das colunas 1..n das tabelas', () => {
    const idx = buildLemmaIndex(['amar'], () =>
      T([
        ['Presente', 'amo', 'amas'],
        ['Pretérito', 'amé', 'amaste'],
      ]),
    );
    expect([...idx.entries()]).toEqual([
      ['amar', ['amar']],
      ['amo', ['amar']],
      ['amas', ['amar']],
      ['amé', ['amar']],
      ['ame', ['amar']],
      ['amaste', ['amar']],
    ]);
  });

  it('indexa também a versão sem acento da célula, quando é diferente', () => {
    const idx = buildLemmaIndex(['amar'], () => T([['Pretérito', 'amé']]));
    expect(idx.get('amé')).toEqual(['amar']);
    expect(idx.get('ame')).toEqual(['amar']);
  });

  it('NÃO indexa a coluna 0 (é o rótulo da linha)', () => {
    const idx = buildLemmaIndex(['amar'], () => T([['Presente', 'amo']]));
    expect(idx.has('presente')).toBe(false);
    expect(idx.get('amo')).toEqual(['amar']);
  });

  it('divide célula composta em pedaços ("di / dite")', () => {
    const idx = buildLemmaIndex(['dizer'], () => T([['X', 'di / dite']]));
    expect(idx.get('di')).toEqual(['dizer']);
    expect(idx.get('dite')).toEqual(['dizer']);
    expect(idx.has('di / dite')).toBe(false);
  });

  it('ignora célula com espaço ("tenho amado")', () => {
    const idx = buildLemmaIndex(['dizer'], () => T([['X', 'tenho amado']]));
    expect([...idx.keys()]).toEqual(['dizer']);
  });

  it('ignora célula de uma letra só', () => {
    const idx = buildLemmaIndex(['dizer'], () => T([['X', 'a']]));
    expect([...idx.keys()]).toEqual(['dizer']);
  });

  it('ignora o lema quando ele tem menos de 2 letras — mas guarda como valor', () => {
    const idx = buildLemmaIndex(['a'], () => T([['X', 'ab']]));
    expect(idx.has('a')).toBe(false);
    expect(idx.get('ab')).toEqual(['a']);
  });

  it('guarda no máximo 4 lemas por chave', () => {
    const idx = buildLemmaIndex(['l1', 'l2', 'l3', 'l4', 'l5'], () => T([['X', 'comum']]));
    expect(idx.get('comum')).toEqual(['l1', 'l2', 'l3', 'l4']);
    expect(idx.get('comum')).toHaveLength(4);
  });

  it('analyze que lança exceção não derruba o índice', () => {
    const idx = buildLemmaIndex(['amar'], () => {
      throw new Error('boom');
    });
    expect(idx.size).toBe(0);
  });

  it('analyze que devolve null é ignorado', () => {
    const idx = buildLemmaIndex(['amar'], () => null);
    expect(idx.size).toBe(0);
  });

  it('o lema entra com a chave em minúsculas', () => {
    const idx = buildLemmaIndex(['Amar'], () => T([['X', 'amo']]));
    expect(idx.get('amar')).toEqual(['Amar']);
  });
});

describe('indexLookup', () => {
  const tabelas = [{ rows: [['Presente', 'amo', 'amas'], ['Infinitivo', 'amar']] }];
  const analise = (lema: string) => {
    if (lema === 'amar') return { kind: 'verbo', lemma: 'amar', tables: tabelas };
    if (lema === 'nome') return { kind: 'substantivo', lemma: 'nome', tables: [{ rows: [['X', 'ama']] }] };
    return null;
  };
  const ehVerbo = (kind: string) => kind === 'verbo';
  const idx = buildLemmaIndex(['amar'], () => ({ tables: tabelas }));

  it('acha o lema quando a forma está nas tabelas', () => {
    expect(indexLookup(idx, analise, ehVerbo, ['amo'])).toEqual(['amar']);
  });

  it('não acha quando a forma só aparece na linha do infinitivo', () => {
    expect(indexLookup(idx, analise, ehVerbo, ['amar'])).toEqual([]);
  });

  it('não acha forma que não está nas tabelas', () => {
    expect(indexLookup(idx, analise, ehVerbo, ['amei'])).toEqual([]);
  });

  it('só aceita lemas de verbo', () => {
    expect(indexLookup(idx, analise, ehVerbo, ['nome'])).toEqual([]);
  });

  it('analyze que lança exceção é engolida', () => {
    const lanca = () => {
      throw new Error('boom');
    };
    expect(indexLookup(idx, lanca, ehVerbo, ['amo'])).toEqual([]);
  });

  it('nenhuma forma → lista vazia', () => {
    expect(indexLookup(idx, analise, ehVerbo, [])).toEqual([]);
  });
});

describe('directSurfaceLemmas', () => {
  const tabelas = [{ rows: [['Presente', 'amo', 'amas'], ['Infinitivo', 'amar']] }];
  const analise = (lema: string) => {
    if (lema === 'amar' || lema === 'amo') return { kind: 'verbo', lemma: 'amar', tables: tabelas };
    return null;
  };
  const ehVerbo = (kind: string) => kind === 'verbo';

  it('acha o lema cuja tabela contém a superfície', () => {
    expect(directSurfaceLemmas(analise, ehVerbo, ['amo'])).toEqual(['amar']);
  });

  it('ignora superfície de menos de 3 letras', () => {
    expect(directSurfaceLemmas(analise, ehVerbo, ['am'])).toEqual([]);
    expect(directSurfaceLemmas(analise, ehVerbo, ['ab'])).toEqual([]);
  });

  it('a exigência é a SUPERFÍCIE original estar nas tabelas, mesmo com restore', () => {
    // `restore` reconstrói o infinitivo, mas a forma pedida é a que tem de
    // aparecer nas tabelas — senão qualquer palavra casaria com qualquer lema.
    expect(directSurfaceLemmas(analise, ehVerbo, ['xyz'], () => ['amo'])).toEqual([]);
  });

  it('restore que devolve a forma que está nas tabelas funciona', () => {
    expect(directSurfaceLemmas(analise, ehVerbo, ['xyz'], () => ['xyz'])).toEqual([]);
    expect(directSurfaceLemmas(analise, ehVerbo, ['amo'], () => ['xyz'])).toEqual(['amar']);
  });

  it('a superfície que só está na linha do infinitivo não passa', () => {
    expect(directSurfaceLemmas(analise, ehVerbo, ['amar'])).toEqual([]);
  });

  it('analyze que lança exceção é engolida', () => {
    const lanca = () => {
      throw new Error('boom');
    };
    expect(directSurfaceLemmas(lanca, ehVerbo, ['amor'])).toEqual([]);
  });

  it('não repete o mesmo lema', () => {
    expect(directSurfaceLemmas(analise, ehVerbo, ['amo', 'amo'])).toEqual(['amar']);
  });
});
