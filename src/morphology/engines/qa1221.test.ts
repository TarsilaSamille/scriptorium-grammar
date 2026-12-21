import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from '../adaptersSync';
import { buildLemmaOptions } from '../morphologyLookup';
import { analyzeWithProperGate } from '../adapterFactories';

const cells = (lang: string, w: string, opts?: Parameters<ReturnType<typeof loadMorphSync>['analyze']>[1]) =>
  (loadMorphSync(lang).analyze(w, opts)?.tables ?? []).flatMap((t) => t.rows.flat());

describe('QA 21/12 — auditorias da gramática', () => {
  it('ERR-154: futuro e passato remoto de -ire (finirò, finì)', () => {
    const c = cells('it', 'finire', { posHint: 'verb' });
    expect(c).toContain('finirò');
    expect(c).toContain('finì');
    expect(c).not.toContain('finireò');
    expect(c).not.toContain('finé');
  });

  it('ERR-150: 行き aponta para 行く', () => {
    const ad = loadMorphSync('ja');
    const opts = buildLemmaOptions((l) => analyzeWithProperGate(ad, l, undefined, 'pt'), 'ja', '行き', ad.lemmaOfForm, null);
    expect(opts[0]?.lemma).toBe('行く');
  });

  it('ERR-151: דִּי é conjunção com título em português; דְּנָה traz o demonstrativo aramaico', () => {
    const di = loadMorphSync('heb').analyze('דִּי');
    expect(di?.tables[0].caption).toBe('Conjunção — דִּי');
    expect(di?.tables[0].section).toBe('Conjunção');
    const dena = loadMorphSync('heb').analyze('דְּנָה');
    expect(dena?.tables.map((t) => t.caption)).toContain('Pronome demonstrativo aramaico');
  });

  it('A7: lema verbal hebraico com a forma do texto vira verbo (הָגָה ← יֶהְגֶּה)', () => {
    const a = loadMorphSync('heb').analyze('הָגָה', { posHint: 'verb', surface: 'יֶהְגֶּה' });
    expect(a?.kindId.startsWith('verb')).toBe(true);
  });

  it('A7: בַּעֲצַת mostra o clítico na ficha da palavra', () => {
    const a = loadMorphSync('heb').analyze('בַּעֲצַת');
    const card = a?.tables.find((t) => t.caption === 'A palavra');
    expect(card?.rows.find((r) => r[0] === 'clíticos')?.[1]).toContain('בַּ');
  });

  it('GRAM-73: بَدْء não perde o ب como se fosse preposição', () => {
    const a = loadMorphSync('ar').analyze('بَدْء', { posHint: 'noun' });
    expect(a?.lemma.replace(/[\u064B-\u0652]/g, '')).toBe('بدء');
  });
});
