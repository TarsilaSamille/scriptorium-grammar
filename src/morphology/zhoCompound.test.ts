import { describe, expect, it } from 'bun:test';
import { analyzeChineseWord } from './engines/zho';
import { cellTokenCompareKey } from '../utils/diacriticPolicy';

describe('tabela Caracteres do chinês', () => {
  it('inclui a palavra composta para destacar a célula clicada', () => {
    for (const word of ['雖然', '凡事']) {
      const a = analyzeChineseWord(word, { posHint: undefined });
      const chars = a?.tables?.[0];
      expect(chars?.caption).toBe(`Caracteres — ${word}`);
      expect(chars?.rows[0]?.[0]).toBe(word);
      expect(chars?.rows.some((r) => cellTokenCompareKey('zh', r[0]) === '虽然')).toBe(
        word === '雖然',
      );
    }
  });
});
