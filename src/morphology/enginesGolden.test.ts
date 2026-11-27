// Testes de caracterização (golden) para os 15 motores de morfologia.
// Usa 120 formas reais por idioma (1.800 no total) extraídas dos dados do repo
// em __fixtures__/engines-corpus.json e congela a saída completa de analyze().

import { describe, expect, it } from 'bun:test';
import { loadMorph, type LangTab } from './adapters';
import corpus from './__fixtures__/engines-corpus.json';

const LANGS = Object.keys(corpus) as LangTab[];

describe('motores de morfologia — caracterização em massa (120 formas/idioma)', () => {
  it('cobre os 15 idiomas com pelo menos 100 formas cada', () => {
    expect(LANGS).toHaveLength(15);
    for (const lang of LANGS) {
      expect(corpus[lang].length, `${lang} abaixo de 100 formas`).toBeGreaterThanOrEqual(100);
    }
  });

  for (const lang of LANGS) {
    it(`${lang}: snapshot de analyze() para ${corpus[lang].length} formas`, async () => {
      const adapter = await loadMorph(lang);
      const out = Object.fromEntries(corpus[lang].map((form) => [form, adapter.analyze(form)]));
      expect(out).toMatchSnapshot();
    });
  }
});
