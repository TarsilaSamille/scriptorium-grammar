import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from '../adaptersSync';
import { analyzeWithProperGate } from '../adapterFactories';
import { buildLemmaOptions } from '../morphologyLookup';

/** Reteste da planilha de QA de 24/12 (15h): ERR-250, 254, 255, 257. */
const an = (lang: string, w: string, hint?: string) =>
  analyzeWithProperGate(loadMorphSync(lang), w, hint ? { posHint: hint } : undefined, 'pt')!;
const cells = (a: { tables: { rows: string[][] }[] }) => a.tables.flatMap((t) => t.rows.flat());
const opts = (lang: string, w: string) => {
  const ad = loadMorphSync(lang);
  return buildLemmaOptions((l) => analyzeWithProperGate(ad, l, undefined, 'pt'), lang, w, ad.lemmaOfForm, null);
};

describe('reteste QA 24/12 (15h)', () => {
  it('ERR-250: сотворил volta a сотворить (não *сотвориать)', () => {
    expect(opts('ru', 'сотворил').map((o) => o.lemma)).toEqual(['сотворить']);
    expect(an('ru', 'светила').lemma).toBe('светить');
  });
  it('ERR-250: блаженный traz a linha das formas curtas', () => {
    const a = an('ru', 'блаженный');
    expect(cells(a)).toContain('блаженны');
    expect(cells(a)).toContain('блажен');
    expect(cells(an('ru', 'нищий'))).toEqual(expect.arrayContaining(['нищ', 'нище', 'нищи']));
  });
  it('ERR-255: shalt, wilt e brethren estão nas tabelas', () => {
    expect(cells(an('en', 'shall'))).toContain('shalt');
    expect(cells(an('en', 'will'))).toContain('wilt');
    expect(cells(an('en', 'brother'))).toContain('brethren');
  });
  it('ERR-257: رَحِيم é adjetivo da raiz رحم, com ou sem a classe pedida', () => {
    for (const h of [undefined, 'noun', 'adjective']) {
      const a = an('ar', 'رَحِيم', h);
      expect(a.kindLabel).toBe('Adjetivo');
      expect(a.extra).toContain('رحم');
    }
    expect(an('ar', 'سَبِيل').kindLabel).toBe('Substantivo');
  });
  it('ERR-254: 個 é classificador, com tabela de 量詞', () => {
    expect(an('zh', '個').tables[0].caption).toContain('量詞');
  });
});
