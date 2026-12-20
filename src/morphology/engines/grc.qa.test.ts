import { describe, expect, it } from 'bun:test';
import { analyzeGreekWord, greekLemmaOfForm } from './grc';

describe('GRC contract verb QA', () => {
  it('γεννάω resolve como verbo contrato com formas átonas e contraídas', () => {
    const analysis = analyzeGreekWord('γεννάω', undefined, { posHint: 'verb', surface: 'γεννάω' });
    expect(analysis.lemma).toBe('γεννάω');
    expect(analysis.kind).toBe('verb-contract');
    expect(analysis.tables.length).toBeGreaterThan(0);
    expect(analysis.tables.flatMap((table) => table.rows.flat())).toContain('γεννᾷ');
    expect(analysis.notes.join(' ')).toContain('Verbo contrato');
  });

  it('formas geradas de γεννάω não vazam para nominal nem duplicam lemas', () => {
    const lemmas = greekLemmaOfForm('γεννᾷ');
    expect(lemmas).toContain('γεννάω');
    expect(new Set(lemmas).size).toBe(lemmas.length);
  });

  it('inclui aumento no mais-que-perfeito médio-passivo e acento no imperativo', () => {
    const analysis = analyzeGreekWord('γεννάω', undefined, { posHint: 'verb', surface: 'γεννάω' });
    const pluperfect = analysis.tables.find((table) =>
      table.caption.startsWith('Mais-que-perfeito'),
    );
    const imperative = analysis.tables.find((table) => table.caption.startsWith('Imperativo'));
    expect(pluperfect?.rows.find((row) => row[0] === 'médio-passivo')?.[4]).toBe(
      'ἐγεγεννήμεθα',
    );
    expect(imperative?.rows.find((row) => row[0] === 'pres. ativo')?.[1]).toBe('γέννα');
  });

  it('gera os acentos corretos nos particípios de γεννάω', () => {
    const analysis = analyzeGreekWord('γεννάω', undefined, { posHint: 'verb', surface: 'γεννάω' });
    const participles = analysis.tables.find((table) => table.caption.startsWith('Particípios'));
    expect(participles?.rows).toContainEqual([
      'futuro',
      'γεννήσων',
      'γεννησόμενος',
      'γεννηθησόμενος',
    ]);
    expect(participles?.rows).toContainEqual([
      'aoristo',
      'γεννήσας',
      'γεννησάμενος',
      'γεννηθείς',
    ]);
    expect(participles?.rows).toContainEqual([
      'perfeito',
      'γεγεννηκώς',
      'γεγεννημένος',
      'γεγεννημένος',
    ]);
  });
});

describe('QA1219 — Mateus 5 (lemas e paradigmas)', () => {
  const cells = (w: string) => analyzeGreekWord(w).tables.flatMap((t) => t.rows.flat());
  it.each([
    ['πενθοῦντες', 'πενθέω'],
    ['καθίσαντος', 'καθίζω'],
    ['δεδιωγμένοι', 'διώκω'],
    ['ψευδόμενοι', 'ψεύδομαι'],
    ['ἐλεήμονες', 'ἐλεήμων'],
    ['γῆν', 'γῆ'],
    ['καρδίᾳ', 'καρδία'],
    ['δικαιοσύνην', 'δικαιοσύνη'],
    ['προφήτας', 'προφήτης'],
    ['πραεῖς', 'πραΰς'],
    ['ἅλας', 'ἅλας'],
  ])('%s → %s', (form, lemma) => {
    expect(analyzeGreekWord(form).lemma).toBe(lemma);
  });
  it.each([
    ['καθαροὶ', 'καθαρός'],
    ['υἱοὶ', 'υἱός'],
    ['μαθηταὶ', 'μαθητής'],
    ['πονηρὸν', 'πονηρός'],
    ['μισθὸς', 'μισθός'],
  ])('grave de %s não passa para o lema', (form, lemma) => {
    expect(analyzeGreekWord(form).lemma).toBe(lemma);
  });
  it('ἅλας declina no tema ἁλατ-', () => {
    expect(cells('ἅλας')).toContain('ἅλατος');
  });
  it('ἁγιάζω: dental some antes de σ/κ e vira σ antes de μ/θ', () => {
    const c = cells('ἁγιάζω');
    for (const f of ['ἁγιάσω', 'ἡγίασα', 'ἡγίακα', 'ἡγίασμαι', 'ἡγιάσθην', 'ἁγίασον', 'ἁγιάσαι']) expect(c).toContain(f);
    expect(c.some((x) => /ζ[σκμ]/.test(x.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))).toBe(false);
  });
  it('penúltima longa leva circunflexo no infinitivo/imperativo', () => {
    expect(cells('κληρονομέω')).toEqual(expect.arrayContaining(['κληρονομῆσαι', 'κεκληρονομῆσθαι']));
    expect(cells('λύω')).toEqual(expect.arrayContaining(['λῦσαι', 'λῦσον', 'λελύσθαι']));
  });
});

describe('temas em velar e labial', () => {
  const cells = (w: string) => analyzeGreekWord(w).tables.flatMap((t) => t.rows.flat());
  it('διώκω: διώξω, ἐδίωξα, ἐδιώχθην, δεδίωγμαι, δεδιῶχθαι', () => {
    expect(cells('διώκω')).toEqual(expect.arrayContaining(['διώξω', 'ἐδίωξα', 'ἐδιώχθην', 'δεδίωγμαι', 'δεδιῶχθαι', 'δεδιωγμένος']));
  });
  it('γράφω/πέμπω: ἔγραψα, γεγραμμένος, ἔπεμψα, πεπεμμένος', () => {
    expect(cells('γράφω')).toEqual(expect.arrayContaining(['γράψω', 'ἔγραψα', 'ἐγράφθην', 'γεγραμμένος']));
    expect(cells('πέμπω')).toEqual(expect.arrayContaining(['ἔπεμψα', 'πεπεμμένος']));
    expect(cells('πέμπω').some((c) => c.includes('μμμ'))).toBe(false);
  });
});
