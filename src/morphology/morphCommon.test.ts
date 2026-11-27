import { describe, it, expect } from 'bun:test';
import { table, type MorphTable } from './morph-common';
import type { FlatTable } from './analysis';

/**
 * Contrato comum dos motores de morfologia.
 *
 * Cada motor (grc, lat, heb, ara…) produz a MESMA coisa: uma lista de
 * tabelas de paradigma. `table()` é onde essa forma mora — e o teste trava
 * o formato exato do objeto, chaves incluídas.
 */

describe('table', () => {
  it('monta a tabela com caption, head e rows', () => {
    const t = table('Presente', ['Pessoa', 'Forma'], [['1ª', 'amo']]);
    expect(t.caption).toBe('Presente');
    expect(t.head).toEqual(['Pessoa', 'Forma']);
    expect(t.rows).toEqual([['1ª', 'amo']]);
  });

  it('sem note e sem section as chaves existem com valor undefined', () => {
    const t = table('Presente', ['Pessoa'], [['1ª']]);
    expect('note' in t).toBe(true);
    expect('section' in t).toBe(true);
    expect(t.note).toBeUndefined();
    expect(t.section).toBeUndefined();
    // toStrictEqual distingue "chave ausente" de "chave com undefined".
    expect(t).toStrictEqual({
      caption: 'Presente',
      head: ['Pessoa'],
      rows: [['1ª']],
      note: undefined,
      section: undefined,
    });
  });

  it('guarda a nota de rodapé', () => {
    const t = table('Presente', ['Pessoa'], [['1ª']], 'nota de rodapé');
    expect(t.note).toBe('nota de rodapé');
    expect(t.section).toBeUndefined();
  });

  it('guarda a seção (agrupa tabelas sob um cabeçalho)', () => {
    const t = table('Presente', ['Pessoa'], [['1ª']], 'nota', 'Indicativo');
    expect(t.section).toBe('Indicativo');
    expect(t.note).toBe('nota');
  });

  it('não copia head nem rows: são as mesmas referências', () => {
    const head = ['Pessoa', 'Forma'];
    const rows = [['1ª', 'amo']];
    const t = table('Presente', head, rows);
    expect(t.head).toBe(head);
    expect(t.rows).toBe(rows);
  });

  it('aceita caption e linhas vazias', () => {
    const t = table('', [], []);
    expect(t.caption).toBe('');
    expect(t.head).toEqual([]);
    expect(t.rows).toEqual([]);
  });

  it('é o mesmo tipo de FlatTable (alias, não tipo novo)', () => {
    const t: MorphTable = table('x', [], []);
    const comoFlat: FlatTable = t;
    expect(comoFlat).toBe(t);
  });
});
