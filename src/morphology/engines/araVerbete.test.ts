import { describe, expect, it } from 'vitest';
import { analyzeArabicWord } from './ara';
import { analyzeKoreanWord } from './kor';

const nfc = (s: string) => s.normalize('NFC');
const formas = (w: string) => {
  const a = analyzeArabicWord(w, { posHint: 'verb', verbete: true })!;
  return { lema: a.lemma, legenda: a.tables[0].caption ?? '', celulas: a.tables.flatMap((t) => t.rows.flat()).map((c) => nfc(String(c))) };
};

describe('árabe: verbete vocalizado diz a forma do verbo', () => {
  it.each([
    ['تَوَقَّعَ', 'Verbo V forma', 'يَتَوَقَّعُ'],
    ['تَقَاتَلَ', 'Verbo VI forma', 'يَتَقَاتَلُ'],
    ['أَحَبَّ', 'Verbo IV forma', 'يُحِبُّ'],
    ['اِهْتَمَّ', 'Verbo VIII forma', 'يَهْتَمُّ'],
    ['اِصْطَلَحَ', 'Verbo VIII forma', 'يَصْطَلِحُ'],
    ['اِتَّكَلَ', 'Verbo VIII forma', 'يَتَّكِلُ'],
    ['اِسْتَحَقَّ', 'Verbo X forma', 'يَسْتَحِقُّ'],
    ['أَوْفَى', 'Verbo IV forma', 'يُوفِي'],
  ])('%s → %s', (w, legenda, presente) => {
    const f = formas(w);
    expect(f.legenda).toContain(legenda);
    expect(f.celulas).toContain(nfc(presente));
  });

  it.each([
    ['عَمِلَ', 'عَمِلْتُ', 'يَعْمَلُ'],
    ['نَزَلَ', 'نَزَلْتُ', 'يَنْزِلُ'],
    ['كَتَبَ', 'كَتَبْتُ', 'يَكْتُبُ'],
    ['وَضَعَ', 'وَضَعْتُ', 'يَضَعُ'],
    ['وَرِثَ', 'وَرِثْتُ', 'يَرِثُ'],
    ['رَفَّ', 'رَفَفْتُ', 'يَرِفُّ'],
    ['مَدَّ', 'مَدَدْتُ', 'يَمُدُّ'],
  ])('%s: passado %s, presente %s', (w, passado, presente) => {
    const f = formas(w);
    expect(nfc(f.lema)).toBe(nfc(w));
    expect(f.celulas).toContain(nfc(passado));
    expect(f.celulas).toContain(nfc(presente));
  });
});

describe('coreano: X되다 é verbo, não nome + partícula', () => {
  it.each(['기록되다', '해방되다', '되다'])('%s', (w) => {
    const a = analyzeKoreanWord(w, { posHint: 'verb' })!;
    expect(a.lemma).toBe(w);
    expect(a.tables.some((t) => t.caption?.startsWith('Conjugação'))).toBe(true);
  });
});
