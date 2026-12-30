import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from './adaptersSync';
import { analyzeWithProperGate } from './adapterFactories';
import { closedClassFor } from './closedClassDetect';
import { lemaDaFormaFechada } from './formasFechadas';
import { classeDoHomografo } from './homografos';
import { resolvedClass, tagToClass } from './resolve';
import { buildGrammarViewModel } from '../grammar/viewModel';
import { nucleoDaTag } from './wordClasses';

/** Erros das auditorias de gramática do Drive (dez/2026): [língua, lema, classe do dicionário, forma, lema esperado, classe]. */
const CASOS: Array<[string, string, string, string, string, string]> = [
  ['en', 'words', 'noun', 'words', 'word', 'noun'],
  ['en', 'enemies', 'noun', 'enemies', 'enemy', 'noun'],
  ['en', 'riches', 'noun', 'riches', 'riches', 'noun'],
  ['en', 'everlasting', 'adjective', 'everlasting', 'everlasting', 'adjective'],
  ['fr', 'lumière', 'noun', 'lumière', 'lumière', 'noun'],
  ['fr', 'étendue', 'noun', 'étendue', 'étendue', 'noun'],
  ['es', 'constructor', 'noun', 'constructor', 'constructor', 'noun'],
  ['de', 'offenbaren', 'verb', 'offenbart', 'offenbaren', 'verb'],
  ['de', 'Ziehet', 'verb', 'Ziehet', 'ziehen', 'verb'],
  ['de', 'finster', 'adjective', 'finster', 'finster', 'adjective'],
  ['ru', 'речь', 'noun', 'речь', 'речь', 'noun'],
  ['ru', 'спастись', 'verb', 'спастись', 'спастись', 'verb'],
  ['id', 'binasa', 'noun', 'kebinasaan', 'binasa', 'noun'],
  ['id', 'terbit', 'verb', 'terbit', 'terbit', 'verb'],
  ['ja', '必ず', 'adverb', '必ず', '必ず', 'adverb'],
  ['ko', '함께', 'adverb', '함께', '함께', 'adverb'],
  ['grc', 'δεῖ', 'verb', 'δεῖ', 'δεῖ', 'verb'],
];

describe('correções de gramática do Drive', () => {
  for (const [lang, lema, dica, forma, esperado, classe] of CASOS) {
    it(`${lang} ${forma} (${dica}) → ${esperado}`, () => {
      const a = analyzeWithProperGate(loadMorphSync(lang as never), lema, { posHint: dica as never, surface: forma }, 'pt');
      expect(a?.lemma).toBe(esperado);
      expect(String(a?.kindId).startsWith(classe)).toBe(true);
    });
  }

  it('a lista de palavras fechadas só vale para a forma do texto', () => {
    expect(closedClassFor('id', 'bagi', 'verb', 'membagikan')).toBeNull();
    expect(closedClassFor('grc', 'οὕτως', 'adverb')).toBeNull();
    expect(closedClassFor('la', 'illud')).toBe('pronoun');
  });

  it('formas de pronome e artigo mostram o lema', () => {
    expect(lemaDaFormaFechada('grc', 'τὸν')).toBe('ὁ');
    expect(lemaDaFormaFechada('ko', '나의')).toBe('나');
    expect(lemaDaFormaFechada('fr', 'constructor')).toBeUndefined();
  });

  it('vogais separam os homógrafos', () => {
    expect(classeDoHomografo('heb', 'עֹשֶׁר')).toBe('noun');
    expect(classeDoHomografo('ar', 'مَنْ')).toBe('pronoun');
    expect(classeDoHomografo('ar', 'مِنْ')).toBeNull();
  });

  it('preposição + pronome conta como preposição', () => {
    expect(nucleoDaTag('ADP+PRON')).toBe('ADP');
  });

  it('DET só é artigo quando está na lista de artigos', () => {
    for (const [l, w] of [['en', 'the'], ['pt', 'uma'], ['fr', 'la'], ['de', 'das'], ['grc', 'τὰ']]) expect(tagToClass(l, 'DET', w)).toBe('article');
    for (const [l, w] of [['pt', 'todo'], ['de', 'jeder'], ['it', 'ogni']]) expect(tagToClass(l, 'DET', w)).toBe('pronoun');
    for (const [l, w] of [['en', 'every'], ['fr', 'chaque'], ['fr', 'mon'], ['es', 'su'], ['es', 'todos'], ['ko', '그'], ['id', 'semua'], ['ko', '모든'], ['ko', '각'], ['ja', 'あらゆる'], ['ja', 'この'], ['id', 'setiap']]) expect(tagToClass(l, 'DET', w)).toBe('determiner');
    for (const [l, w] of [['ru', 'всякого'], ['zh', '各']]) expect(tagToClass(l, 'DET', w)).toBe('pronoun');
  });

  it('ordinal com verbete ADJ é adjetivo em en/es/de e numeral nas outras', () => {
    expect(resolvedClass('es', 'primero', 'ADJ')).toBe('adjective');
    expect(resolvedClass('de', 'dritte', 'ADJ')).toBe('adjective');
    expect(resolvedClass('la', 'tertius', 'ADJ')).toBe('numeral');
  });

  it('o "e" prefixado não é a classe da palavra (וְאֶת, وَأَيُّ)', () => {
    expect(tagToClass('heb', 'CCONJ+PART', 'וְאַל')).toBe('particle');
    expect(tagToClass('ar', 'CCONJ+PRON', 'وَأَيُّ')).toBe('pronoun');
  });

  it('verbos do relatório de 21/12: sem formas inventadas', () => {
    const txt = (l: string, w: string, o = {}) => JSON.stringify(loadMorphSync(l).analyze(w, { posHint: 'verb', ...o }));
    expect(txt('de', 'antworten')).toContain('antwortet');
    expect(txt('de', 'antworten')).not.toContain('tworte an');
    expect(txt('de', 'herrschen')).not.toContain('rsche her');
    expect(txt('de', 'aufstehen')).toContain('auf');
    expect(txt('en', 'see')).toContain('seeing');
    expect(txt('en', 'foreknow')).toContain('foreknew');
    expect(txt('id', 'firman')).toContain('berfirman');
    expect(txt('id', 'firman')).not.toContain('memfirman');
    expect(txt('heb', 'יֶהְגֶּה').length).toBeGreaterThan(900);
  });

  it('árabe: raiz separada por espaços não é o lema do nome; أرض é feminina', () => {
    const ar = loadMorphSync('ar');
    expect(ar.analyze('ب د أ', { posHint: 'noun', surface: 'الْبَدْءِ' })?.lemma).toBe('بَدْء');
    expect(ar.analyze('خ ل ق', { posHint: 'verb', surface: 'فَخَلَقَ' })?.lemma).toBe('خَلَقَ');
    for (const f of ['فيها', 'إليها', 'اليها', 'بها']) expect(ar.lemmaOfForm?.(f)).toEqual([]);
    const formas = (raiz: string, surface: string) => {
      const r = ar.analyze(raiz, { posHint: 'verb', surface });
      return [r?.lemma, JSON.stringify(r?.groups ?? r)] as const;
    };
    for (const [raiz, sup, lema, ...tem] of [
      ['ق و ل', 'يَقُولُ', 'قال', 'قُلْتُ', 'يَقُولُ'],
      ['د ع و', 'دعا', 'دَعَا', 'دَعَوْتُ', 'يَدْعُو', 'دَعَوْا'],
      ['ر م ي', 'رمى', 'رَمَى', 'رَمَيْتُ', 'يَرْمِي'],
      ['ر و ي', 'يَرْوِي', 'روى', 'رَوَيْتُ', 'يَرْوِي'],
      ['ن س ي', 'نسي', 'نسي', 'نَسِيتُ', 'يَنْسَى', 'نَسُوا'],
      ['ب د أ', 'بدأ', 'بَدَأَ', 'بَدَأْتُ', 'يَبْدَأُ', 'بَادِئ'],
      ['س أ ل', 'سأل', 'سَأَلَ', 'سَأَلْتُ', 'يَسْأَلُ', 'سَائِل', 'مَسْؤُول'],
    ]) {
      const [l, t] = formas(raiz, sup);
      // o lema pode vir vocalizado: compara só as consoantes
      expect(l?.replace(/[\u064B-\u0652]/g, '')).toBe(lema.replace(/[\u064B-\u0652]/g, ''));
      for (const f of tem) expect(t).toContain(f);
    }
    expect(JSON.stringify(ar.analyze('أَرْض', { posHint: 'noun' })?.tables)).not.toContain('أرضون');
  });

  it('italiano: preposição com apóstrofo e sullo', () => {
    for (const w of ['sullo', "nell'", 'nell’', 'dell’']) expect(resolvedClass('it', w, null as never) ?? tagToClass('it', 'ADP', w)).toBe('preposition');
  });

  it('verbo latino é citado pelo infinitivo', () => {
    const analysis = loadMorphSync('la').analyze('ascendo', { posHint: 'verb' });
    const vm = buildGrammarViewModel({ tab: 'la', lemma: 'ascendo', analysis, initialWordClass: 'verb', selectedPos: null, manualKlass: null, appLang: 'pt', properLabel: 'Nome próprio', trText: (x) => x });
    expect(vm.displayLemma).toBe('ascendere');
  });

  it('QA 22/12: estaba usa a tabela de estar; Бог é animado; 名づける tem leitura', () => {
    const txt = (l: string, lema: string, posHint: 'verb' | 'noun') => JSON.stringify(loadMorphSync(l).analyze(lema, { posHint })?.tables);
    const es = txt('es', 'estaba', 'verb');
    for (const f of ['estoy', 'está', 'esté']) expect(es).toContain(`"${f}"`);
    expect(es).not.toContain('"esto"');
    for (const [lema, ac, pl] of [['бог', 'бога', 'богов'], ['отец', 'отца', 'отцов'], ['закон', '', '']]) {
      const linha = loadMorphSync('ru').analyze(lema, { posHint: 'noun' })?.tables[0].rows[3].slice(1);
      expect(linha).toEqual(ac ? [ac, pl] : ['закон', 'законы']);
    }
    expect(txt('ja', '名づける', 'verb')).toContain('nazuke');
  });
});
