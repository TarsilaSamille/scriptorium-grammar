import { describe, expect, it } from 'bun:test';
import { analyzeGreekWord, greekLemmaOfForm } from './grc';

describe('GRC contract verb QA', () => {
  it('γεννάω resolve como verbo contrato com formas átonas e contraídas', () => {
    const analysis = analyzeGreekWord('γεννάω', undefined, { posHint: 'verb', surface: 'γεννάω' });
    expect(analysis.lemma).toBe('γεννάω');
    expect(analysis.kind).toBe('verb-contract');
    expect(analysis.tables.length).toBeGreaterThan(0);
    expect(analysis.tables.flatMap((table) => table.rows.flat())).toContain('γεννᾷ');
    expect(analysis.notes.join(' ')).toContain('Verbo contrato');
  });

  it('formas geradas de γεννάω não vazam para nominal nem duplicam lemas', () => {
    const lemmas = greekLemmaOfForm('γεννᾷ');
    expect(lemmas).toContain('γεννάω');
    expect(new Set(lemmas).size).toBe(lemmas.length);
  });

  it('inclui aumento no mais-que-perfeito médio-passivo e acento no imperativo', () => {
    const analysis = analyzeGreekWord('γεννάω', undefined, { posHint: 'verb', surface: 'γεννάω' });
    const pluperfect = analysis.tables.find((table) =>
      table.caption.startsWith('Mais-que-perfeito'),
    );
    const imperative = analysis.tables.find((table) => table.caption.startsWith('Imperativo'));
    expect(pluperfect?.rows.find((row) => row[0] === 'médio-passivo')?.[4]).toBe(
      'ἐγεγεννήμεθα',
    );
    expect(imperative?.rows.find((row) => row[0] === 'pres. ativo')?.[1]).toBe('γέννα');
  });

  it('gera os acentos corretos nos particípios de γεννάω', () => {
    const analysis = analyzeGreekWord('γεννάω', undefined, { posHint: 'verb', surface: 'γεννάω' });
    const participles = analysis.tables.find((table) => table.caption.startsWith('Particípios'));
    expect(participles?.rows).toContainEqual([
      'futuro',
      'γεννήσων',
      'γεννησόμενος',
      'γεννηθησόμενος',
    ]);
    expect(participles?.rows).toContainEqual([
      'aoristo',
      'γεννήσας',
      'γεννησάμενος',
      'γεννηθείς',
    ]);
    expect(participles?.rows).toContainEqual([
      'perfeito',
      'γεγεννηκώς',
      'γεγεννημένος',
      'γεγεννημένος',
    ]);
  });
});
