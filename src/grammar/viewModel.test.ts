import { describe, expect, it } from 'bun:test';
import { buildGrammarViewModel, filterPosCounts } from './viewModel';
import { loadMorph } from '../morphology/adapters';

const identityTr = (s: string) => s;

describe('buildGrammarViewModel', () => {
  it('mantém uno sincronizado em PRON (cabeçalho, tabela e formas) sem vazar NUMERAL', async () => {
    const adapter = await loadMorph('es');
    const analysis = adapter.analyze('uno', { posHint: 'pronoun', surface: 'uno' });
    const vm = buildGrammarViewModel({
      tab: 'es',
      lemma: 'uno',
      initialLemma: 'uno',
      initialForm: 'uno',
      analysis,
      initialWordClass: 'pronoun',
      initialProper: false,
      initialPosCounts: { PRON: 47, NUM: 1 },
      selectedPos: null,
      manualKlass: null,
      appLang: 'pt',
      properLabel: 'Nome próprio',
      trText: identityTr,
    });
    expect(vm.activeClass).toBe('pronoun');
    expect(vm.isClosed).toBe(true);
    expect(vm.kindLabel).toBe('Pronome');
    expect(vm.rawTables[0].caption).toMatch(/Pronombres/i);
    // Ruído estatístico (NUM: 1 contra PRON: 47) é filtrado: sem chips
    // espúrios, a classe ativa continua PRON.
    expect(vm.posChips.find((c) => c.tag === 'PRON')).toBeUndefined();
    expect(vm.posChips.find((c) => c.tag === 'NUM')).toBeUndefined();
  });

  it('preserva Pretérito perfecto simple e Subjuntivo para verbos em espanhol (subió)', async () => {
    const adapter = await loadMorph('es');
    const analysis = adapter.analyze('subir', { posHint: 'verb', surface: 'subió' });
    const vm = buildGrammarViewModel({
      tab: 'es',
      lemma: 'subir',
      initialLemma: 'subir',
      initialForm: 'subió',
      analysis,
      initialWordClass: 'verb',
      initialProper: false,
      selectedPos: null,
      manualKlass: null,
      appLang: 'pt',
      properLabel: 'Nome próprio',
      trText: identityTr,
    });
    const captions = vm.rawTables.map((t) => t.caption);
    expect(captions.some((c) => c.includes('Pretérito perfecto simple'))).toBe(true);
    expect(captions.some((c) => c.includes('Subjuntivo'))).toBe(true);
    expect(vm.rawTables.flatMap((t) => t.rows.flat())).toContain('subió');
  });

  it('prefere o paradigma verbal reconhecido pelo motor para γεννάω', async () => {
    const adapter = await loadMorph('grc');
    const analysis = adapter.analyze('γεννάω', { posHint: 'verb', surface: 'γεννάω' });
    const vm = buildGrammarViewModel({
      tab: 'grc',
      lemma: 'γεννάω',
      initialLemma: 'γεννάω',
      initialForm: 'γεννάω',
      analysis,
      initialWordClass: 'noun',
      initialProper: false,
      initialPosCounts: { NOUN: 50, VERB: 26 },
      selectedPos: null,
      manualKlass: null,
      appLang: 'pt',
      properLabel: 'Nome próprio',
      trText: identityTr,
    });

    expect(vm.activeClass).toBe('verb');
    expect(vm.posChips).toEqual([]);
    expect(vm.rawTables.length).toBeGreaterThan(0);
    expect(vm.rawTables.every((table) => !table.caption.includes('Declinação'))).toBe(true);
    expect(vm.notes.join(' ')).toContain('Verbo contrato');
    expect(vm.notes.join(' ')).not.toMatch(/Forma flexionada sem lematização automática/i);
  });

  it('gera comparativo/superlativo e remove nota contraditória para poor (posHint=adjective)', async () => {
    const adapter = await loadMorph('en');
    const analysis = adapter.analyze('poor', { posHint: 'adjective', surface: 'poor' });
    const vm = buildGrammarViewModel({
      tab: 'en',
      lemma: 'poor',
      initialLemma: 'poor',
      initialForm: 'poor',
      analysis,
      initialWordClass: 'adjective',
      initialProper: false,
      selectedPos: null,
      manualKlass: null,
      appLang: 'pt',
      properLabel: 'Nome próprio',
      trText: identityTr,
    });
    expect(vm.activeClass).toBe('adjective');
    expect(vm.kindLabel).toBe('Adjetivo');
    expect(vm.rawTables.flatMap((t) => t.rows.flat())).toContain('poorer / more poor');
    expect(vm.notes.some((n) => /Sem classificação segura/i.test(n))).toBe(false);
  });

  it('filtra ruído estatístico e tags não lexicais de pos_counts (ye, unto)', () => {
    const yeChips = filterPosCounts('en', 'ye', {
      PRON: 99,
      NOUN: 93,
      PROPN: 46,
      DET: 8,
      VERB: 4,
      PUNCT: 1,
    });
    const yeTags = yeChips.map(([t]) => t);
    expect(yeTags).not.toContain('PUNCT');
    expect(yeTags).not.toContain('NOUN');
    expect(yeTags).not.toContain('PROPN');
    expect(yeTags).toContain('PRON');

    const untoChips = filterPosCounts('en', 'unto', { ADP: 434, ADJ: 1 });
    expect(untoChips.map(([t]) => t)).toEqual(['ADP']);
  });

  it('nunca repete o mesmo rótulo de classe em dois chips', () => {
    // `DET` (classe conhecida) e um tag já localizado "artigo" (sem classe)
    // chegavam como dois chips ("artigo | artigo") em zh/這, grc/αὐτοῦ, etc.
    const vm = buildGrammarViewModel({
      tab: 'zh',
      lemma: '這',
      initialLemma: '這',
      initialForm: '這',
      analysis: null,
      initialWordClass: null,
      initialProper: false,
      initialPosCounts: { DET: 12, artigo: 7, PRON: 1 },
      selectedPos: null,
      manualKlass: null,
      appLang: 'pt',
      properLabel: 'Nome próprio',
      trText: identityTr,
    });
    const labels = vm.posChips.map((c) => c.label.toLowerCase());
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('suprime posChips ruidosos para de/Ziehet e aviso de lematização para ja/愛', async () => {
    const deAdapter = await loadMorph('de');
    const ziehet = deAdapter.analyze('ziehen', { posHint: 'verb', surface: 'Ziehet' });
    const vmDe = buildGrammarViewModel({
      tab: 'de',
      lemma: 'ziehen',
      initialLemma: 'ziehen',
      initialForm: 'Ziehet',
      analysis: ziehet,
      initialWordClass: 'verb',
      initialProper: false,
      initialPosCounts: { PROPN: 1, NOUN: 1 },
      selectedPos: null,
      manualKlass: null,
      appLang: 'pt',
      properLabel: 'Nome próprio',
      trText: identityTr,
    });
    expect(vmDe.posChips).toEqual([]);

    const jaAdapter = await loadMorph('ja');
    const ai = jaAdapter.analyze('愛', { posHint: 'noun', surface: '愛' });
    const vmJa = buildGrammarViewModel({
      tab: 'ja',
      lemma: '愛',
      initialLemma: '愛',
      initialForm: '愛',
      analysis: ai,
      initialWordClass: 'noun',
      initialProper: false,
      selectedPos: null,
      manualKlass: null,
      appLang: 'pt',
      properLabel: 'Nome próprio',
      trText: identityTr,
    });
    expect(vmJa.rawTables[0]?.note).not.toMatch(/lematização automática/i);

    const grcAdapter = await loadMorph('grc');
    const ouden = grcAdapter.analyze('οὐδείς', { posHint: 'pronoun', surface: 'οὐδὲν' });
    const vmGrc = buildGrammarViewModel({
      tab: 'grc',
      lemma: 'οὐδείς',
      initialLemma: 'οὐδείς',
      initialForm: 'οὐδὲν',
      analysis: ouden,
      initialWordClass: 'pronoun',
      initialProper: false,
      selectedPos: null,
      manualKlass: null,
      appLang: 'pt',
      properLabel: 'Nome próprio',
      trText: identityTr,
    });
    expect(vmGrc.rawTables[0]?.caption).toContain('οὐδείς');
    expect(vmGrc.rawTables[0]?.rows.flat()).toContain('οὐδέν');
  });
});

describe('lema do verbete hebraico e classe corrigida', () => {
  const abrir = async (tab: 'heb' | 'ru', forma: string, dictLemma?: string) => {
    const adapter = await loadMorph(tab);
    return buildGrammarViewModel({
      tab,
      lemma: forma,
      initialLemma: forma,
      initialForm: forma,
      dictLemma,
      analysis: adapter.analyze(forma, { surface: forma }),
      selectedPos: null,
      manualKlass: null,
      appLang: 'pt',
      properLabel: 'Nome próprio',
      trText: identityTr,
    });
  };

  it('mostra o lema com vogais do verbete, não a palavra do texto', async () => {
    expect((await abrir('heb', 'וְעַל', 'עַל')).displayLemma).toBe('עַל');
    expect((await abrir('heb', 'פָּנָיַ', 'פָּנִים')).displayLemma).toBe('פָּנִים');
  });

  it('raiz sem vogais: usa a base com vogais achada pelo motor', async () => {
    expect((await abrir('heb', 'הָאֹור', 'אור')).displayLemma).toBe('אוֹר');
  });

  it('ignora raiz sem vogais ou composta', async () => {
    const semVerbete = (await abrir('heb', 'וְעַל')).displayLemma;
    expect((await abrir('heb', 'וְעַל', 'על')).displayLemma).toBe(semVerbete);
    expect((await abrir('heb', 'וְעַל', 'עַל; אֶל')).displayLemma).toBe(semVerbete);
  });

  it('a correção de classe vale mais que a lista fechada (ru да)', async () => {
    expect((await abrir('ru', 'да')).activeClass).toBe('particle');
  });
});
