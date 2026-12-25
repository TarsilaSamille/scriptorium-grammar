import { describe, it, expect } from 'bun:test';
import { findCell, buildLemmaOptions } from './morphologyLookup';
import { loadMorphSync } from './adaptersSync';
import { lemmaGloss } from './gloss/glossLookup';
import type { FlatTable, NormAnalysis } from './analysis';

/**
 * Busca de lemas compartilhada entre a tela e os testes dourados.
 *
 * Regras fixas: nome próprio trava (uma opção só, sem reverso); senão a
 *forma digitada é analisada direto e, depois, os candidatos reversos são
 * verificados contra as tabelas do motor.
 */

const TABELAS: FlatTable[] = [
  {
    caption: 'Presente',
    head: ['Pessoa', 'Forma'],
    rows: [
      ['1ª', 'amo', 'amás'],
      ['3ª', 'ama'],
    ],
  },
  {
    caption: 'Pretérito',
    head: ['Pessoa', 'Forma'],
    rows: [['1ª', 'amé']],
  },
];

describe('findCell', () => {
  it('acha a célula exata e devolve o texto da tabela', () => {
    expect(findCell(TABELAS, 'amás')).toBe('amás');
  });

  it('acha ignorando acentos (devolve a célula COM acento)', () => {
    expect(findCell(TABELAS, 'amas')).toBe('amás');
  });

  it('procura em todas as tabelas', () => {
    expect(findCell(TABELAS, 'amé')).toBe('amé');
  });

  it('devolve null quando não acha', () => {
    expect(findCell(TABELAS, 'comi')).toBeNull();
  });

  it('ignora células de uma letra só', () => {
    // A célula 'a' existe na tabela, mas o tamanho 1 é pulado: forma de uma
    // letra nunca é flexão confiável.
    const t: FlatTable[] = [{ caption: 'c', head: ['a', 'b'], rows: [['x', 'a']] }];
    expect(findCell(t, 'a')).toBeNull();
  });

  it('olha também a coluna 0 (o rótulo da linha)', () => {
    const t: FlatTable[] = [{ caption: 'c', head: ['Pessoa', 'Forma'], rows: [['amar', 'amo']] }];
    expect(findCell(t, 'amar')).toBe('amar');
  });

  it('prefere a correspondência exata mesmo que uma "sem acento" venha antes', () => {
    const t: FlatTable[] = [
      { caption: 'c', head: ['a', 'b'], rows: [['x', 'amás']] },
      { caption: 'd', head: ['a', 'b'], rows: [['x', 'amas']] },
    ];
    expect(findCell(t, 'amas')).toBe('amas');
  });

  it('sem acento exato: devolve a célula "pelada" mais parecida (empate: a primeira)', () => {
    const t: FlatTable[] = [
      { caption: 'c', head: ['a', 'b'], rows: [['x', 'coração']] },
      { caption: 'd', head: ['a', 'b'], rows: [['x', 'coracão']] },
    ];
    expect(findCell(t, 'coracao')).toBe('coracão');
    expect(findCell(t, 'coraçao')).toBe('coração');
  });

  it('lista vazia devolve null', () => {
    expect(findCell([], 'amo')).toBeNull();
  });
});

/** Analisador falso: só conhece um dicionário de Surface → análise. */
type Entrada = { lemma: string; tables: FlatTable[]; kindLabel?: string };
function analisador(dic: Record<string, Entrada>) {
  return (lemma: string): NormAnalysis | null => {
    const hit = dic[lemma];
    if (!hit) return null;
    return {
      lemma: hit.lemma,
      kindId: 'verbo',
      kindLabel: hit.kindLabel ?? 'Verbo',
      tables: hit.tables,
      notes: [],
      extra: '',
      wikiUrl: '',
      gloss: null,
      action: null,
    };
  };
}

const COMO: FlatTable[] = [{ caption: 'Presente', head: ['Pessoa', 'Forma'], rows: [['1ª', 'como']] }];
const AMAR_COM_AMAMOS: FlatTable[] = [
  ...TABELAS,
  { caption: 'Perfeito', head: ['Pessoa', 'Forma'], rows: [['1ª', 'amamos']] },
];

describe('buildLemmaOptions', () => {
  it('busca vazia devolve lista vazia', () => {
    expect(buildLemmaOptions(analisador({}), 'es', '')).toEqual([]);
    expect(buildLemmaOptions(analisador({}), 'es', '   ')).toEqual([]);
  });

  it('nome próprio trava a busca: uma opção só, sem reverso', () => {
    const opts = buildLemmaOptions(analisador({}), 'es', 'Belém');
    expect(opts).toEqual([{ lemma: 'Belém', kindLabel: 'Nome próprio', form: 'Belém' }]);
  });

  it('nome próprio em outra grafia também trava', () => {
    const opts = buildLemmaOptions(analisador({}), 'es', 'bethlehem');
    expect(opts).toEqual([{ lemma: 'Belém', kindLabel: 'Nome próprio', form: 'bethlehem' }]);
  });

  it('a forma digitada, quando o motor reconhece, vira a primeira opção', () => {
    const analyze = analisador({ amo: { lemma: 'amar', tables: TABELAS } });
    const opts = buildLemmaOptions(analyze, 'es', 'amo');
    expect(opts).toEqual([{ lemma: 'amar', kindLabel: 'Verbo', form: 'amo' }]);
  });

  it('a opção traz a célula da tabela, não a forma digitada', () => {
    const analyze = analisador({ amas: { lemma: 'amar', tables: TABELAS } });
    const opts = buildLemmaOptions(analyze, 'es', 'amas');
    expect(opts[0].form).toBe('amás');
  });

  it('sem a forma na tabela, a opção cai para a forma digitada', () => {
    const analyze = analisador({ amamos: { lemma: 'amar', tables: TABELAS } });
    const opts = buildLemmaOptions(analyze, 'es', 'amamos');
    expect(opts[0].lemma).toBe('amar');
    expect(opts[0].form).toBe('amamos');
  });

  it('o lema reverso vem antes da opção direta quando são diferentes', () => {
    // "amamos" é a forma; a análise direta devolve o lema errado ("amamos" como
    // se fosse lema) e o lema verdadeiro ("amar") vem do reverso.
    const analyze = analisador({
      amamos: { lemma: 'amamos', tables: [{ caption: 'x', head: ['a', 'b'], rows: [['x', 'amamos']] }] },
      amar: { lemma: 'amar', tables: AMAR_COM_AMAMOS },
    });
    const opts = buildLemmaOptions(analyze, 'es', 'amamos');
    expect(opts.map((o) => o.lemma)).toEqual(['amar', 'amamos']);
    expect(opts[0].form).toBe('amamos');
  });

  it('candidato reverso só entra se a forma estiver nas tabelas dele', () => {
    const analyze = analisador({
      como: { lemma: 'como', tables: COMO },
      comer: { lemma: 'comer', tables: [{ caption: 'x', head: ['a', 'b'], rows: [['x', 'outra']] }] },
    });
    const opts = buildLemmaOptions(analyze, 'es', 'como');
    expect(opts.map((o) => o.lemma)).toEqual(['como']);
  });

  it('candidato reverso com a forma nas tabelas entra na lista', () => {
    const analyze = analisador({
      como: { lemma: 'como', tables: COMO },
      comer: { lemma: 'comer', tables: [{ caption: 'x', head: ['a', 'b'], rows: [['x', 'como']] }] },
    });
    const opts = buildLemmaOptions(analyze, 'es', 'como');
    expect(opts.map((o) => o.lemma)).toEqual(['comer', 'como']);
  });

  it('extraLemmas entra antes dos reversos, e o total fica no teto de 6', () => {
    const uma = (lemma: string) => ({
      lemma,
      tables: [{ caption: 'x', head: ['a', 'b'], rows: [['x', 'zzz']] }],
    });
    const dic: Record<string, Entrada> = { zzz: { lemma: 'zzz', tables: uma('zzz').tables } };
    for (const k of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7']) dic[k] = uma(k);
    const opts = buildLemmaOptions(analisador(dic), 'es', 'zzz', () => [
      'a1',
      'a2',
      'a3',
      'a4',
      'a5',
      'a6',
      'a7',
    ]);
    expect(opts.length).toBe(6);
    // O lema IGUAL ao digitado vai para o fim (a "direta-lixo" fica depois).
    expect(opts[0].lemma).toBe('a1');
    expect(opts[4].lemma).toBe('a5');
    expect(opts[5].lemma).toBe('zzz');
  });

  it('extraLemmas que repetem o lema direto não duplica a opção', () => {
    const analyze = analisador({ amar: { lemma: 'amar', tables: TABELAS } });
    const opts = buildLemmaOptions(analyze, 'es', 'amar', () => ['amar']);
    expect(opts).toEqual([{ lemma: 'amar', kindLabel: 'Verbo', form: 'amar' }]);
  });

  it('analyze que lança exceção não derruba a busca', () => {
    const lanca = () => {
      throw new Error('boom');
    };
    expect(buildLemmaOptions(lanca as never, 'es', 'amo')).toEqual([]);
  });

  it('língua sem reverso devolve só a opção direta', () => {
    const analyzeFn = analisador({ amo: { lemma: 'amar', tables: TABELAS } });
    const opts = buildLemmaOptions(analyzeFn, 'xx', 'amo');
    expect(opts).toEqual([{ lemma: 'amar', kindLabel: 'Verbo', form: 'amo' }]);
  });

  it('depoente grego conhecido (παραγίνομαι) não inventa voz ativa *παραγίνω e tem glosa curada', () => {
    const grc = loadMorphSync('grc');
    const opts = buildLemmaOptions((w) => grc.analyze(w), 'grc', 'παραγίνομαι', undefined, undefined, grc.extraLemmas);
    expect(opts.map((o) => o.lemma)).toContain('παραγίνομαι');
    expect(opts.map((o) => o.lemma)).not.toContain('παραγίνω');
    expect(opts[0]?.kindLabel).toBe('Verbo depoente');
    expect(lemmaGloss('grc', 'παραγίνομαι', 'Português')).toBe('chegar, apresentar-se, comparecer');
  });
});
