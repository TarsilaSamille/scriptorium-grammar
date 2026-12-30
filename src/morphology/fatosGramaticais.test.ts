import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from './adaptersSync';
import { buildLemmaOptions } from './morphologyLookup';
import { trCaption, trText } from './table-i18n';

/** Formas conferidas em gramáticas, uma a uma. [língua, lema, classe, devem sair, não podem sair] */
type Fato = [string, string, 'verb' | 'noun' | 'adjective', string[], string[]?];
const FATOS: Fato[] = [
  // Hebraico: o texto manda onde a raiz fraca foge do modelo.
  ['heb', 'נתן', 'verb', ['וַיִּתֵּן', 'יִתֵּן', 'לָתֵת'], ['וַיִּתֹּן']],
  ['heb', 'לקח', 'verb', ['יִקַּח', 'קַח', 'לָקַחַת', 'וַיִּקַּח'], ['יִלְקַח']],
  ['heb', 'נשׂא', 'verb', ['יִשָּׂא', 'לָשֵׂאת', 'שָׂא', 'וַיִּשָּׂא']],
  ['heb', 'ראה', 'verb', ['יֵרָאֶה', 'הֶרְאָה', 'וַיַּרְא', 'לֵרָאוֹת'], ['יִרָּאֶה']],
  ['heb', 'חיה', 'verb', ['וַיְחִי'], ['וַיִּחְיֶה']],
  ['heb', 'אָב', 'noun', ['אֲבִי', 'אָבִיו', 'אָבוֹת']],
  ['heb', 'פה', 'noun', ['פֶּה', 'פִּי', 'פִּיו']],
  // Árabe: plural quebrado não vira *-ون.
  ['ar', 'جبل', 'noun', ['جِبَال'], ['جبلون']],
  ['ar', 'أَب', 'noun', ['أَبُو', 'أَبَا', 'أَبِي', 'آبَاء']],
  ['ar', 'أَنْبِيَاء', 'noun', ['أَنْبِيَاء'], ['أَنْبِيَاءُونَ']],
  // Grego
  ['grc', 'ἵστημι', 'verb', ['ἵστημι', 'ἔστησα', 'ἔστην', 'ἱστᾶσα', 'στᾶσα']],
  ['grc', 'δείκνυμι', 'verb', ['δεικνύασι(ν)', 'ἔδειξα', 'δεικνῦσα']],
  ['grc', 'διαρρήγνυμι', 'verb', ['διέρρηξα', 'διαρρήγνυς']],
  ['grc', 'ἔρχομαι', 'verb', ['ἦλθον', 'ἐλεύσομαι', 'ἐλήλυθα']],
  // Digitados na busca, chegam com a classe errada ou sem classe.
  ['grc', 'μέγας', 'noun', ['μέγας', 'μεγάλου', 'μεγάλη'], ['μέγου']],
  // Latim
  ['la', 'fero', 'verb', ['tuli', 'fert', 'ferre']],
  ['la', 'domus', 'noun', ['domum', 'domos', 'domibus']],
  ['la', 'eo', 'verb', ['eunt', 'ibo']],
  // Alemão
  ['de', 'Haus', 'noun', ['Häuser', 'Häusern', 'Hauses']],
  ['de', 'gehen', 'verb', ['ging', 'gegangen']],
  // Russo
  ['ru', 'идти', 'verb', ['иду', 'идёт', 'шёл', 'шла']],
  ['ru', 'время', 'noun', ['времени', 'времена', 'времён']],
  // Italiano
  ['it', 'amico', 'noun', ['amici'], ['amichi']],
  ['it', 'antico', 'adjective', ['antichi', 'antiche'], ['antici']],
  ['it', 'profeta', 'noun', ['profeti'], ['profete']],
  ['it', 'collega', 'noun', ['colleghi / colleghe']],
  ['it', 'faccia', 'noun', ['facce'], ['faccie']],
  ['it', 'moglie', 'noun', ['mogli']],
  ['it', 'zio', 'noun', ['zii']],
  ['it', 'città', 'noun', ['città']],
  ['it', 'guarire', 'verb', ['guarisco', 'guarirò']],
  // Francês, espanhol, português
  ['fr', 'blanc', 'adjective', ['blanche', 'blancs', 'blanches']],
  ['es', 'español', 'adjective', ['española', 'españoles']],
  ['es', 'orden', 'noun', ['órdenes']],
  ['es', 'errar', 'verb', ['yerro', 'yerran']],
  ['pt', 'feliz', 'adjective', ['felizes']],
  ['pt', 'fóssil', 'noun', ['fósseis']],
  ['pt', 'fuzil', 'noun', ['fuzis']],
  ['pt', 'reaver', 'verb', ['reouve']],
  // Inglês
  ['en', 'lie', 'verb', ['lay', 'lain', 'lied']],
  // Coreano, japonês, indonésio
  ['ko', '듣다', 'verb', ['들어요', '들었다']],
  ['ko', '푸르다', 'adjective', ['푸르러요']],
  ['ja', '行く', 'verb', ['行って', '行った'], ['行いて']],
  ['ja', '問う', 'verb', ['問うて']],
  ['id', 'ajar', 'verb', ['belajar'], ['berajar']],
];

describe('formas conferidas em gramáticas', () => {
  it.each(FATOS)('%s %s (%s)', (lang, lema, classe, sim, nao = []) => {
    const a = loadMorphSync(lang as never).analyze(lema, { posHint: classe, surface: lema }, 'pt');
    const celulas = new Set((a?.tables ?? []).flatMap((t) => t.rows.flat()).flatMap((c) => [c, ...c.split(' / '), ...c.split(/[ ,/]+/)]).map((c) => c.normalize('NFC')));
    expect(sim.filter((f) => !celulas.has(f.normalize('NFC')))).toEqual([]);
    expect(nao.filter((f) => celulas.has(f.normalize('NFC')))).toEqual([]);
  });

  it('hebraico: diz em quais binyanim o verbo ocorre na Bíblia', () => {
    const a = loadMorphSync('heb').analyze('נתן', { posHint: 'verb', surface: 'נתן' }, 'pt');
    expect(a?.notes.some((n) => n.startsWith("Na Bíblia este verbo aparece em: Pa'al, Nif'al, Huf'al."))).toBe(true);
  });
});

describe('legendas e rótulos em inglês, espanhol e indonésio', () => {
  it.each([
    ['Presente do indicativo — λύω', 'Present indicative — λύω', 'Presente de indicativo — λύω', 'Kala kini indikatif — λύω'],
    ['Particípio aoristo ativo — λύσας', 'Aorist active participle — λύσας', 'Participio aoristo activo — λύσας', 'Partisip aoris aktif — λύσας'],
  ])('%s', (pt, en, es, id) => {
    expect([trCaption(pt, 'en'), trCaption(pt, 'es'), trCaption(pt, 'id')]).toEqual([en, es, id]);
  });

  it('o lema depois do travessão nunca é traduzido', () => {
    expect(trCaption('Substantivo — presente', 'en')).toBe('Noun — presente');
  });

  it('rótulo só traduz inteiro; palavra da língua estudada fica como está', () => {
    expect(trText('3ª ms (dele)', 'en')).toBe('3rd ms (his)');
    expect(trText('de', 'es')).toBe('de');
    expect(trText('et, ou, mais', 'id')).toBe('et, ou, mais');
  });
});

describe('busca digitada', () => {
  it('formas de μέγας e πολύς levam ao adjetivo, não a um substantivo inventado', () => {
    const { analyze } = loadMorphSync('grc')!;
    for (const [forma, lema] of [['μέγας', 'μέγας'], ['μεγάλου', 'μέγας'], ['μεγάλη', 'μέγας'], ['πολλοὶ', 'πολύς']])
      expect(buildLemmaOptions(analyze as never, 'grc', forma).map((o) => o.lemma)).toEqual([lema]);
  });
});
