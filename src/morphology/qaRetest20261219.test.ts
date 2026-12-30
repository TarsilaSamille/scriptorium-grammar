// Reteste da Gramática em produção (v1.4.252, 19/12/2026): erros que ainda
// apareciam no scriptorium.fun depois das correções ERR-117..142.
import { describe, expect, it } from 'bun:test';
import { loadMorphSync, analyzeWithProperGate } from './adaptersSync';
import { buildLemmaOptions } from './morphologyLookup';
import { toTab } from '../grammar/forms';

function search(lang: string, q: string) {
  const tab = toTab(lang);
  const ad = loadMorphSync(tab);
  const opts = buildLemmaOptions((l) => analyzeWithProperGate(ad, l, undefined, 'pt'), tab, q, ad.lemmaOfForm, null);
  const lemma = opts.length ? opts[0].lemma : q;
  const a = analyzeWithProperGate(ad, lemma, { surface: q }, 'pt');
  return { opts, a };
}
const table = (lang: string, lemma: string, caption: string) =>
  analyzeWithProperGate(loadMorphSync(toTab(lang)), lemma, undefined, 'pt')?.tables.find((t) =>
    t.caption.startsWith(caption),
  );

describe('reteste QA 19/12/2026 — grego', () => {
  it('ERR-140: ἔρχομαι (depoente) sem imperativo/infinitivo/particípio ativos', () => {
    const imp = table('grc', 'ἔρχομαι', 'Imperativo');
    // ERR-651: o aoristo ἦλθον é ativo (ἐλθέ, ἐλθέτω…); o presente segue só m/p.
    expect(imp?.rows.map((r) => r[0])).toEqual(['pres. m/p', 'aor. ativo', 'aor. ativo (1º)']);
    // O presente é só médio; infinitivo e particípio ativos existem apenas no aoristo e no perfeito.
    expect(table('grc', 'ἔρχομαι', 'Infinitivos')?.rows[0].slice(0, 3)).toEqual(['presente', '—', 'ἔρχεσθαι']);
    expect(table('grc', 'ἔρχομαι', 'Particípios')?.rows[0].slice(0, 3)).toEqual(['presente', '—', 'ἐρχόμενος']);
  });
  it('perfeito com acento recessivo (ἐληλύθαμεν, εἰρήκαμεν, πεποιήκαμεν)', () => {
    expect(table('grc', 'ἔρχομαι', 'Perfeito')?.rows[0][4]).toBe('ἐληλύθαμεν');
    expect(table('grc', 'λέγω', 'Perfeito')?.rows[0][4]).toBe('εἰρήκαμεν');
    expect(table('grc', 'ποιέω', 'Perfeito')?.rows[0].slice(1)).toEqual([
      'πεποίηκα', 'πεποίηκας', 'πεποίηκε(ν)', 'πεποιήκαμεν', 'πεποιήκατε', 'πεποιήκασι(ν)',
    ]);
  });
  it('imperativo de contrato em -έω e aoristo com acento recessivo', () => {
    const imp = table('grc', 'ποιέω', 'Imperativo');
    expect(imp?.rows[0][1]).toBe('ποίει');
    expect(imp?.rows.find((r) => r[0] === 'aor. ativo')?.[1]).toBe('ποίησον');
  });
});

describe('reteste QA 19/12/2026 — hebraico', () => {
  it('וַיְהִי e וַיֵּלֶךְ no vav-consecutivo', () => {
    expect(table('heb', 'היה', 'Vav-consecutivo')?.rows[0].slice(1)).toEqual([
      'וַיְהִי', 'וַתְּהִי', 'וַתִּהְיִי', 'וָאֱהִי', 'וַיִּהְיוּ', 'וַנְּהִי',
    ]);
    expect(table('heb', 'הלך', 'Vav-consecutivo')?.rows[0][1]).toBe('וַיֵּלֶךְ');
  });
  it('ל״ה sem formas truncadas (וַיִּבֶן apocopado, וַיִּבְנוּ)', () => {
    const row = table('heb', 'בנה', 'Vav-consecutivo')?.rows[0];
    // QA1219-A8: a 3ª ms narrativa é apocopada (וַיִּבֶן), como וַיַּעַשׂ.
    expect(row?.[1]).toBe('וַיִּבֶן');
    expect(row?.[5]).toBe('וַיִּבְנוּ');
  });
  it.each([
    ['וְחֹשֶׁךְ', 'חֹשֶׁךְ'],
    ['לְעוֹלָם', 'עוֹלָם'],
    ['וְהָאָרֶץ', 'אֶרֶץ'],
    ['וּבְדֶרֶךְ', 'דֶּרֶךְ'],
  ])('proclítico + nome do léxico: %s → %s', (q, lemma) => {
    expect(search('heb', q).opts[0]?.lemma).toBe(lemma);
  });
});

describe('reteste QA 19/12/2026 — indonésio', () => {
  it.each([
    ['belum', 'belum'],
    ['sebelum', 'sebelum'],
    ['pelita', 'pelita'],
    ['belajar', 'ajar'],
    ['bekerja', 'kerja'],
  ])('%s → %s', (q, lemma) => {
    expect(search('id', q).opts[0]?.lemma).toBe(lemma);
  });
  it('sem raízes-lixo da reconstrução nasal (rdukacita, ncela, roleh)', () => {
    expect(search('id', 'berdukacita').opts.map((o) => o.lemma)).toEqual(['dukacita']);
    expect(search('id', 'mencela').opts.map((o) => o.lemma)).toEqual(['cela']);
    expect(search('id', 'beroleh').opts.map((o) => o.lemma)).not.toContain('roleh');
  });
});
