import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from '../adaptersSync';
import { buildLemmaOptions } from '../morphologyLookup';
import { priorityLemmaGloss } from '../gloss/priorityGloss';
import { lemmaGloss } from '../gloss/glossLookup';
import { analyzeArabicWord } from './ara';
import { analyzeHebrewWord } from './heb';
import { foldHebrewNiqqudCompare } from '../../utils/diacriticPolicy';
import { expandGreekParticipleCell } from '../../grammar/forms';

describe('QA regressões consolidadas (Módulo 2)', () => {
  it('2.2: reconhece être como verbo irregular e não sugere êtrer/êtrre', () => {
    const fr = loadMorphSync('fr');
    const opts = buildLemmaOptions(fr.analyze, 'fr', 'être', fr.lemmaOfForm);
    expect(opts[0]?.lemma).toBe('être');
    expect(opts.map((o) => o.lemma)).not.toContain('êtrer');
    expect(opts.map((o) => o.lemma)).not.toContain('êtrre');
    const analysis = fr.analyze('être');
    expect(analysis?.kindId).toBe('verb-irregular');
    expect(analysis?.tables[0]?.rows.map((r) => r[1])).toContain('suis');
  });

  it('2.6: resolve הָלַכְתִּי para a raiz verbal הלך e nunca para לְכְתִּי', () => {
    const heb = loadMorphSync('heb');
    const analysis = analyzeHebrewWord('הָלַכְתִּי');
    expect(analysis?.kind).toBe('verb');
    expect(analysis?.root).toBe('הלך');
    const opts = buildLemmaOptions(heb.analyze, 'heb', 'הָלַכְתִּי', heb.lemmaOfForm);
    expect(opts[0]?.lemma).toBe('הלך');
  });

  it('2.13: Forma IV de آمَن usa madda e hamza corretos (آمَنَ, يُؤْمِنُ, إِيمَان, مُؤْمِن)', () => {
    const a = analyzeArabicWord('آمَن')!;
    const iv = a.tables.find((t) => /IV forma/i.test(t.caption));
    expect(iv).toBeDefined();
    expect(iv!.rows.map((r) => r[1])).toEqual(['آمَنَ', 'يُؤْمِنُ', 'آمِنْ', 'إِيمَان', 'مُؤْمِن']);
  });

  it('2.4: ὁ não colide com ὃ e formas declinadas do artigo grego têm glosa PT', () => {
    expect(priorityLemmaGloss('grc', 'ὁ', 'ὁ', 'pt')).toContain('artigo definido');
    expect(priorityLemmaGloss('grc', 'ὁ', 'ὁ', 'pt')).not.toContain('relativo');
    expect(priorityLemmaGloss('grc', 'τό', 'τό', 'pt')).toContain('artigo definido');
    expect(priorityLemmaGloss('grc', 'τοῦ', 'τοῦ', 'pt')).toContain('gen.');
    expect(priorityLemmaGloss('grc', 'οἱ', 'οἱ', 'pt')).toContain('nom. pl.');
  });

  it('2.15: work e wrought possuem glosa completa em português', () => {
    expect(lemmaGloss('en', 'work', 'pt')).toBeTruthy();
    expect(lemmaGloss('en', 'wrought', 'pt')).toBeTruthy();
    expect(lemmaGloss('en', 'work', 'pt')).not.toBe('...');
  });

  it('2.5a: foldHebrewNiqqudCompare distingue Paal vs Nifal preservando vogais', () => {
    expect(foldHebrewNiqqudCompare('כִּתְבוּ')).not.toBe(foldHebrewNiqqudCompare('כָּתְבוּ'));
    expect(foldHebrewNiqqudCompare('שָׁלֹ֔ום')).toBe(foldHebrewNiqqudCompare('שָׁלוֹם'));
  });

  it('2.1c: expandGreekParticipleCell inclui formas flexionadas comuns', () => {
    expect(expandGreekParticipleCell('γεννῶν')).toContain('γεννῶσα');
    expect(expandGreekParticipleCell('γεννήσας')).toContain('γεννήσαντα');
    expect(expandGreekParticipleCell('γεννώμενος')).toContain('γεννώμενον');
  });
});
