// Regressões de QA do japonês (rodada 28/11): adjetivo-i sem leitura/glosa,
// composto de する conjugado como する nu, e partícula へ lida como "he".

import { describe, expect, it } from 'bun:test';
import { analyzeJapaneseWord } from './jpn';
import { closedTables } from '../classTables';

describe('jpn · adjetivo-i — leitura e glosa em todas as linhas', () => {
  const analysis = analyzeJapaneseWord('美しい')!;

  it('classifica como adjetivo-i e usa coluna própria de leitura', () => {
    expect(analysis.kind).toBe('adjective-i');
    expect(analysis.tables).toHaveLength(1);
    expect(analysis.tables[0].head).toEqual(['categoria', 'forma', 'leitura', 'significado']);
  });

  it('tronca as cinco leituras esperadas (e a forma polida sem barra órfã)', () => {
    const rows = Object.fromEntries(analysis.tables[0].rows.map((r) => [r[0], r]));
    expect(rows.presente[1]).toBe('美しい');
    expect(rows.presente[2]).toBe('utsukushii');
    expect(rows.passado[2]).toBe('utsukushikatta');
    expect(rows.negativo[2]).toBe('utsukushikunai');
    expect(rows['advérbio'][2]).toBe('utsukushiku');
    expect(rows.polido[2]).toBe('utsukushii desu');
    expect(rows['passado polido'][2]).toBe('utsukushikatta desu');
    // Nenhuma forma polida com " / " → a romanização automática devolvia só " / ".
    for (const row of analysis.tables[0].rows) {
      expect(row[1]).not.toContain(' / ');
      expect(row[2]).toBeTruthy();
      expect(row[3]).toBeTruthy();
    }
  });

  it('dá glosa também ao negativo e ao polido', () => {
    const rows = Object.fromEntries(analysis.tables[0].rows.map((r) => [r[0], r]));
    expect(rows.negativo[3]).toContain('belo');
    expect(rows.polido[3]).toContain('belo');
    expect(rows['passado polido'][3]).toContain('belo');
  });

  it('usa a mesma tabela para a forma flexionada 乏い', () => {
    const poor = analyzeJapaneseWord('乏い')!;
    expect(poor.lemma).toBe('乏しい');
    const rows = Object.fromEntries(poor.tables[0].rows.map((r) => [r[0], r]));
    expect(rows.presente[2]).toBe('toboshii');
    expect(rows.passado[2]).toBe('toboshikatta');
  });
});

describe('jpn · 愛する — paradigma do composto, não do auxiliar', () => {
  const analysis = analyzeJapaneseWord('愛する')!;

  it('conjuga o composto com o prefixo 愛', () => {
    expect(analysis.lemma).toBe('愛する');
    const table = analysis.tables[0];
    expect(table.head).toEqual(['categoria', 'forma', 'leitura', 'significado']);
    expect(table.rows.map((r) => r[1])).toEqual([
      '愛する',
      '愛した',
      '愛して',
      '愛しない',
      '愛します',
      '愛せる',
    ]);
    expect(table.rows.map((r) => r[2])).toEqual([
      'aisuru',
      'aishita',
      'aishite',
      'aishinai',
      'aishimasu',
      'aiseru',
    ]);
    expect(table.rows.every((r) => /amar/.test(r[3]))).toBe(true);
  });

  it('não mostra as glosas de fazer/poder do する nu', () => {
    const flat = JSON.stringify(analysis.tables[0].rows);
    expect(flat).not.toContain('できる');
    expect(flat).not.toContain('fazer');
    expect(analysis.tables[0].note).toContain('できる');
    expect(analysis.tables[0].note).toContain('auxiliar');
  });

  it('mantém o paradigma nu para する sozinho', () => {
    const suru = analyzeJapaneseWord('する')!;
    expect(suru.tables[0].head).toEqual(['categoria', 'forma', 'leitura', 'significado']); // ERR-641
    expect(suru.tables[0].rows.map((r) => r[1])).toContain('できる');
  });
});

describe('ja · partícula へ — leitura direcional', () => {
  it('usa "e" e não "he" na tabela de partículas', () => {
    const tables = closedTables('ja', 'particle');
    const particleTable = tables.find((t) => t.head[0] === 'Partícula')!;
    const he = particleTable.rows.find((r) => r[0] === 'へ')!;
    expect(he[1]).toBe('e');
    const pairs = tables.find((t) => t.head[0] === 'Par')!;
    expect(pairs.rows.some((r) => r[0].includes('へ (he)'))).toBe(false);
    expect(pairs.rows.some((r) => r[0].includes('へ (e)'))).toBe(true);
  });
});

describe('jpn · ある — potencial lexicalizado', () => {
  it('não deriva o potencial mecânico incorreto あれる', () => {
    const analysis = analyzeJapaneseWord('ある')!;
    expect(analysis.lemma).toBe('ある');
    expect(analysis.tables[0].head).toEqual(['categoria', 'forma', 'leitura', 'significado']);
    const rows = Object.fromEntries(analysis.tables[0].rows.map((row) => [row[0], row]));
    expect(rows.polido[1]).toBe('あります');
    expect(rows.potencial[1]).toBe('あり得る');
    expect(rows.potencial[2]).toBe('ariuru / arieru');
    expect(rows.negativo[1]).toBe('ない');
    expect(analysis.tables[0].note).toContain('あれる');
  });

  it('mantém o mesmo formato de tabela para 言う', () => {
    const analysis = analyzeJapaneseWord('言う')!;
    expect(analysis.tables[0].head).toEqual(['categoria', 'forma', 'leitura', 'significado']);
    const rows = Object.fromEntries(analysis.tables[0].rows.map((row) => [row[0], row]));
    expect(rows['presente (dicionário)'].slice(1)).toEqual(['言う', 'iu', 'dizer']);
    expect(rows.passado.slice(1)).toEqual(['言った', 'itta', 'disse; dizia']);
  });
});
