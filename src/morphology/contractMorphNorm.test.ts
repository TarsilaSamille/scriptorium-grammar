// Testes de contrato Web x Mobile para normalização (grego/hebraico) e
// análise morfológica nos 15 idiomas.
// Fixture canônica em __fixtures__/contract-morph-norm.json, espelhada em
// bible-app-mobile/core/morphology/src/test/resources/contract-morph-norm.json.

import { describe, expect, it } from 'bun:test';
import { normalizeGreek } from '../utils/greek';
import { normalizeHebrew } from '../utils/hebrew';
import { loadMorph, type LangTab } from './adapters';
import fixture from './__fixtures__/contract-morph-norm.json';

describe('contrato Web × Mobile — normalização e morfologia', () => {
  it('normalização grega (25 formas)', () => {
    for (const item of fixture.greekNormalization) {
      expect(normalizeGreek(item.input), `grc norm: ${item.input}`).toBe(item.expected);
    }
  });

  it('normalização hebraica (25 formas)', () => {
    for (const item of fixture.hebrewNormalization) {
      expect(normalizeHebrew(item.input), `heb norm: ${item.input}`).toBe(item.expected);
    }
  });

  for (const [lang, entries] of Object.entries(fixture.morphology) as Array<
    [LangTab, Array<{ input: string; expected: Record<string, unknown> | null }>]
  >) {
    it(`morfologia ${lang}: contrato Web (${entries.length} formas)`, async () => {
      const adapter = await loadMorph(lang);
      for (const entry of entries) {
        const a = adapter.analyze(entry.input);
        const actual = a
          ? {
              lemma: a.lemma,
              kindLabel: a.kindLabel,
              tablesCount: a.tables.length,
              notesCount: a.notes.length,
              extra: a.extra,
            }
          : null;
        expect(actual, `${lang}:${entry.input}`).toEqual(entry.expected);
      }
    });
  }

  it('regressões jpn e ar: 信じる ichidan, كتب 3ª pl m / 2ª pl f, سَلام substantivo', async () => {
    const ja = await loadMorph('ja');
    const aJa = ja.analyze('信じる');
    expect(aJa?.kindId).toBe('verb-ichidan');
    expect(aJa?.kindLabel.toLowerCase()).toContain('ichidan');

    const ar = await loadMorph('ar');
    const aKataba = ar.analyze('كتب');
    const pastRow = (aKataba?.tables[0]?.rows[0] ?? []).map((s) => s.normalize('NFC'));
    expect(pastRow).toContain('كَتَبُوا');
    expect(pastRow).toContain('كَتَبْتُنَّ'.normalize('NFC'));

    const aSalam = ar.analyze('سَلام');
    expect(aSalam?.kindId).toBe('noun');
    expect(aSalam?.extra).toBe('raiz: سلم');
  });
});
