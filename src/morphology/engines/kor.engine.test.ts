import { describe, expect, it } from 'bun:test';
import { analyzeKoreanWord } from './kor';

const rowsByLabel = (word: string) => {
  const analysis = analyzeKoreanWord(word)!;
  const paradigm = analysis.tables.find((table) => table.caption.startsWith('Conjugação —'));
  return Object.fromEntries((paradigm ?? analysis.tables[0]).rows.map((row) => [row[0], row]));
};

describe('kor · existência e cópula', () => {
  it('consolida 있다/없다 em um paradigma sem formas negativas duplicadas', () => {
    for (const [word, lemma] of [
      ['있다', '있다'],
      ['없다', '없다'],
      ['있었다', '있다'],
      ['없었어요', '없다'],
    ]) {
      const analysis = analyzeKoreanWord(word)!;
      expect(analysis.lemma).toBe(lemma);
      expect(analysis.kind).toBe('verb');
      expect(analysis.tables).toHaveLength(1);
      expect(analysis.tables[0].rows.map((row) => row[0])).toEqual([
        'forma de dicionário',
        'presente polido',
        'passado',
        'futuro / conjectura',
        'formal (합쇼체)',
        'passado formal',
        'negação analítica',
        'honorífico (estar, pessoa)',
        'honorífico formal',
      ]);
    }

    const rows = rowsByLabel('있다');
    expect(rows['presente polido'].slice(1)).toEqual([
      '있어요',
      'isseoyo',
      '없어요',
      'eopseoyo',
    ]);
    expect(rows['passado'].slice(1)).toEqual([
      '있었다',
      'isseotda',
      '없었다',
      'eopseotda',
    ]);
    expect(rows['negação analítica'].slice(1)).toEqual(['있지 않다', 'itji anta', '—', '—']);
  });

  it('mantém uma só tabela de 이다 e romaniza as formas da cópula', () => {
    const analysis = analyzeKoreanWord('입니다')!;
    expect(analysis.lemma).toBe('이다');
    expect(analysis.tables).toHaveLength(1);
    expect(analysis.tables[0].note ?? '').not.toContain('*');
    const rows = Object.fromEntries(analysis.tables[0].rows.map((row) => [row[0], row]));
    expect(rows['presente formal'].slice(1)).toEqual(['입니다', 'imnida']);
    expect(rows.negativo.slice(1)).toEqual(['아니다', 'anida']);
  });
});

describe('kor · harmonia e substantivo com partículas', () => {
  it('aplica harmonia vocálica a 좋다 e 믿다', () => {
    const good = rowsByLabel('좋았더라');
    expect(good['presente polido'][1]).toBe('좋아요');
    expect(good.passado[1]).toBe('좋았다');

    const believe = rowsByLabel('믿었다');
    expect(believe['presente polido'][1]).toBe('믿어요');
    expect(believe.passado[1]).toBe('믿었다');
  });

  it('usa 말 como lema-base e separa as partículas reconhecidas pelo motor', () => {
    expect(analyzeKoreanWord('말')!.lemma).toBe('말');
    const analysis = analyzeKoreanWord('말을')!;
    expect(analysis.lemma).toBe('말');
    expect(analysis.tables[0].caption).toBe('Nome + partícula — 말을');
    expect(analysis.tables[0].rows).toContainEqual(['nome', '말', 'não flexiona']);
    expect(analysis.tables[0].rows).toContainEqual(['partícula', '을', 'objeto']);
  });
});
