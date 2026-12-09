import { describe, expect, it } from 'bun:test';
import { analyzeSpanishWord } from './spa';

describe('ES amar QA', () => {
  it('mantém as glosas em espanhol para verbo e repente', () => {
    expect(analyzeSpanishWord('verbo')?.gloss).toBe('verbo');
    expect(analyzeSpanishWord('repente')?.gloss).toBe('de repente; súbitamente');
  });

  it('amar permanece infinitivo verbal mesmo com POS incorreto', () => {
    for (const posHint of ['noun', 'adjective'] as const) {
      const analysis = analyzeSpanishWord('amar', { posHint });
      expect(analysis?.lemma).toBe('amar');
      expect(analysis?.kind).toBe('verb');
      expect(analysis?.conj).toBe('ar');
    }
  });

  it('o paradigma ativo de amar tem acentos e não duplica legendas', () => {
    const analysis = analyzeSpanishWord('amar');
    const captions = analysis?.tables.map((table) => table.caption) ?? [];
    expect(new Set(captions).size).toBe(captions.length);
    const forms = analysis?.tables.flatMap((table) => table.rows.flat()) ?? [];
    expect(forms).toContain('amábamos');
    expect(forms).toContain('amaré');
    expect(forms).toContain('ame');
  });

  it('inclui a vogal temática na variante -se do subjuntivo imperfeito', () => {
    const table = analyzeSpanishWord('amar')?.tables.find((item) =>
      item.caption.startsWith('Subjuntivo'),
    );
    const row = table?.rows.find((item) => item[0] === 'imperfecto (-se)');
    expect(row?.slice(1)).toEqual(['amase', 'amases', 'amase', 'amásemos', 'amaseis', 'amasen']);
  });
});
