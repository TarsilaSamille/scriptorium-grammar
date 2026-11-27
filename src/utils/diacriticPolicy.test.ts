import { describe, expect, it } from 'bun:test';
import { canonicalSurfaceKey, cellTokenCompareKey } from './diacriticPolicy';

describe('destaque de células (contrato Web + QuickJS)', () => {
  it('árabe: harakat não impedem o match, mas -ون e -ين continuam distintos', () => {
    expect(cellTokenCompareKey('ar', 'كَثِيرُونَ')).toBe('كثيرون');
    expect(cellTokenCompareKey('ar', 'كَثِيرِينَ')).toBe('كثيرين');
    expect(canonicalSurfaceKey('ar', 'كَثِيرُونَ')).toBe('كثيرون');
  });

  it('chinês: tradicional/simplificado e pinyin à direita', () => {
    expect(cellTokenCompareKey('zh', '雖然 suīrán')).toBe('虽然');
    expect(cellTokenCompareKey('zh', '凡事 fánshì')).toBe('凡事');
  });
});
