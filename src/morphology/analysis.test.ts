import { describe, it, expect } from 'bun:test';
import { norm, type FlatTable } from './analysis';
import { correctedPos, dominantPos } from './resolve';

/**
 * `norm()` é o contrato entre os motores de morfologia (adapters lazy) e a
 * tela de gramática. Todo motor devolve exatamente este formato — se um campo
 * mudar de nome ou de tipo, a tela muda junto sem o TypeScript reclamar.
 *
 * Estes testes travam o formato: os NINE campos, a ordem de leitura e os
 * padrões (`?? null`) de `gloss` e `action`.
 */

const TABELA: FlatTable = {
  caption: 'Presente',
  head: ['Pessoa', 'Forma'],
  rows: [['1ª', 'amo']],
};

describe('norm', () => {
  it('devolve exatamente os nove campos do NormAnalysis', () => {
    const a = norm('amar', 'verbo', 'Verbo', [TABELA], ['nota'], 'extra', 'https://w.example');
    expect(Object.keys(a).sort()).toEqual(
      ['action', 'extra', 'gloss', 'kindId', 'kindLabel', 'lemma', 'notes', 'tables', 'wikiUrl'].sort(),
    );
  });

  it('repassa lemma, kindId, kindLabel, tables, notes, extra e wikiUrl sem alterar', () => {
    const notes = ['nota um', 'nota dois'];
    const tables = [TABELA];
    const a = norm('amar', 'verbo', 'Verbo', tables, notes, 'tema: a-', 'https://w.example/x');
    expect(a.lemma).toBe('amar');
    expect(a.kindId).toBe('verbo');
    expect(a.kindLabel).toBe('Verbo');
    expect(a.tables).toBe(tables);
    expect(a.notes).toBe(notes);
    expect(a.extra).toBe('tema: a-');
    expect(a.wikiUrl).toBe('https://w.example/x');
  });

  it('sem opts, gloss e action são null (não undefined)', () => {
    const a = norm('amar', 'verbo', 'Verbo', [], [], '', '');
    expect(a.gloss).toBeNull();
    expect(a.action).toBeNull();
    expect('gloss' in a).toBe(true);
    expect('action' in a).toBe(true);
  });

  it('opts sem gloss/action também dá null (o ?? cobre undefined)', () => {
    const a = norm('amar', 'verbo', 'Verbo', [], [], '', '', {});
    expect(a.gloss).toBeNull();
    expect(a.action).toBeNull();
  });

  it('gloss explícito e action explícito são repassados', () => {
    const action = { label: 'Conjugar a raiz', lemma: 'amar' };
    const a = norm('amar', 'verbo', 'Verbo', [], [], '', '', { gloss: 'amar', action });
    expect(a.gloss).toBe('amar');
    expect(a.action).toBe(action);
  });

  it("gloss vazio ('') sobrevive ao ?? null", () => {
    // O ?? só troca null/undefined: string vazia é uma glosa válida (o motor
    // pode ter produzindo string vazia de propósito).
    const a = norm('amar', 'verbo', 'Verbo', [], [], '', '', { gloss: '' });
    expect(a.gloss).toBe('');
  });

  it('gloss null explícito continua null', () => {
    const a = norm('amar', 'verbo', 'Verbo', [], [], '', '', { gloss: null });
    expect(a.gloss).toBeNull();
  });

  it('action null explícito continua null', () => {
    const a = norm('amar', 'verbo', 'Verbo', [], [], '', '', { action: null });
    expect(a.action).toBeNull();
  });

  it('gloss undefined explícito vira null (?? null pega undefined)', () => {
    const a = norm('amar', 'verbo', 'Verbo', [], [], '', '', { gloss: undefined });
    expect(a.gloss).toBeNull();
  });

  it('não muta as entradas: devolve as mesmas referências de tables/notes', () => {
    const tables = [TABELA];
    const notes = ['x'];
    const a = norm('l', 'k', 'K', tables, notes, '', '');
    expect(a.tables).toBe(tables);
    expect(a.notes).toBe(notes);
    expect(a.tables[0]).toBe(TABELA);
  });

  it('campos vazios são aceitos sem erro', () => {
    const a = norm('', '', '', [], [], '', '');
    expect(a.lemma).toBe('');
    expect(a.kindId).toBe('');
    expect(a.kindLabel).toBe('');
    expect(a.tables).toEqual([]);
    expect(a.notes).toEqual([]);
    expect(a.extra).toBe('');
    expect(a.wikiUrl).toBe('');
  });
});

describe('resolve helpers (DICT-08)', () => {
  it('dominantPos desempata a favor do fallback', () => {
    expect(dominantPos({ VERB: 1, NOUN: 1 }, 'NOUN')).toBe('NOUN');
    expect(dominantPos({ VERB: 2, NOUN: 1 }, 'NOUN')).toBe('VERB');
  });

  it('correctedPos classifica fr/commencement como NOUN', () => {
    expect(correctedPos('fr', 'commencement')).toBe('NOUN');
  });
});
