import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from '../adaptersSync';

describe('QA 20/12 — it, de, ar, heb', () => {
  it('uomo não ganha tabela de adjetivo inventada', () => {
    const a = loadMorphSync('it').analyze('uomo');
    const cells = (a?.tables ?? []).flatMap((t) => t.rows.flat());
    expect(cells).not.toContain('uoma');
    expect(cells).toContain('uomini');
  });
  it('gehen: exemplo do particípio I vem do próprio verbo', () => {
    const cells = (loadMorphSync('de').analyze('gehen')?.tables ?? []).flatMap((t) => t.rows.flat());
    expect(cells.join(' ')).toContain('der Gehende');
    expect(cells.join(' ')).not.toContain('Betende');
  });
  it('árabe: nota do proclítico و aparece quando se abre o lema a partir da forma', () => {
    const a = loadMorphSync('ar').analyze('خلق', { posHint: 'verb', surface: 'وَخَلَقَ' });
    expect(a?.notes[0]).toContain('و = «e»');
  });
  it.each([
    ['רְשָׁעִים', 'רָשָׁע'],
    ['תּוֹרַת', 'תּוֹרָה'],
    ['בַּעֲצַת', 'עֵצָה'],
    ['פְּנֵי', 'פָּנִים'],
    ['חֶפְצוֹ', 'חֵפֶץ'],
    ['יֶהְגֶּה', 'הָגָה'],
    ['וָבֹהוּ', 'בֹּהוּ'],
  ])('hebraico %s → %s', (form, lemma) => {
    expect(loadMorphSync('heb').analyze(form)?.lemma).toBe(lemma);
  });
  it('artigo hebraico dobra a consoante: הַמֶּלֶךְ', () => {
    const cells = (loadMorphSync('heb').analyze('מֶלֶךְ')?.tables ?? []).flatMap((t) => t.rows.flat());
    expect(cells).toContain('הַמֶּלֶךְ');
    expect(cells).not.toContain('הַמֶלֶךְ');
  });
});

describe('QA 20/12 — tabelas hebraicas (A8)', () => {
  const cells = (w: string) => (loadMorphSync('heb').analyze(w)?.tables ?? []).flatMap((t) => t.rows.flat());
  it('sufixos de segolados e ponto do shin', () => {
    expect(cells('חֵפֶץ')).toContain('חֶפְצוֹ');
    expect(cells('מֶלֶךְ')).toContain('מַלְכִּי');
    expect(cells('רָשָׁע')).toContain('רְשָׁעִי');
    expect(cells('יוֹם')).toContain('יוֹמִי');
  });
  it("Hif'il: yod, pe-yod e הלך", () => {
    expect(cells('כתב')).toEqual(expect.arrayContaining(['הִכְתִּיב', 'יַכְתִּיב', 'וַיַּכְתֵּב']));
    expect(cells('הלך')).toEqual(expect.arrayContaining(['הוֹלִיךְ', 'יוֹלִיךְ', 'מוֹלִיךְ']));
    expect(cells('הלך').some((c) => c.includes('הִהְ'))).toBe(false);
  });
});

describe('QA 20/12 — Nif\'al e ponto do shin', () => {
  const cells = (w: string) => (loadMorphSync('heb').analyze(w)?.tables ?? []).flatMap((t) => t.rows.flat());
  it("Nif'al de הלך sem dagesh no ל e הוֹשִׁיב com ponto", () => {
    expect(cells('הלך')).toContain('נִהְלַךְ');
    expect(cells('הלך')).not.toContain('נִהְלַּךְ');
    expect(cells('ישב')).toContain('הוֹשִׁיב');
    expect(cells('שמר')).toContain('נִשְׁמַר');
  });
});
