import { describe, expect, it } from 'bun:test';
import { loadMorph, type LangTab } from '../adapters';

// ERR-154: formas irregulares que já saíram erradas, uma linha por forma.
const CASOS: Record<string, Array<[string, string, string[]]>> = {
  la: [
    ['prosum', 'prosum', ['prodest', 'profuit', 'prodesse']],
    ['fero', 'fero', ['tulerat', 'ferebantur', 'ferens']],
    ['memini', 'memini', ['memento', 'meminerunt']],
    ['jaceo', 'jaceo', ['jacebat', 'jacuit', 'jacent']],
    ['jacio', 'jacio', ['jecit', 'jaciunt']],
    ['pareo', 'pareo', ['paret', 'paruit']],
    ['pario', 'pario', ['peperit', 'pareris']],
  ],
  ja: [
    ['負い', '負う', ['負った', '負わない', '負おう']],
    ['いきかえらせ', 'いきかえる', ['いきかえらせる', 'いきかえった']],
    ['居る', '居る', ['居た', '居ない']],
    ['得た', '得る', ['得て', '得ない', '得よう']],
    ['来る', '来る', ['来い / こい', '来ない / こない']],
    ['立ち上がった', '立ち上がる', ['立ち上がって']],
    ['向かった', '向かう', ['向かって']],
    ['行った', '行く', ['行って']],
    ['来た', '来る', ['来て / きて']],
    ['する', 'する', ['される', 'させる']],
  ],
  ar: [
    ['آمَنَّا', 'آمن', ['آمَنَ', 'يُؤْمِنُ']],
    ['كُنَّ', 'كان', ['كُنْتُ', 'يَكُونُ']],
    ['أخذ', 'أخذ', ['آخُذُ', 'يَأْخُذُ', 'خُذْ', 'مَأْخُوذ']],
    ['يأكل', 'أكل', ['آكُلُ', 'كُلْ']],
    ['وجد', 'وجد', ['يَجِدُ', 'جِدْ']],
    ['خاف', 'خَافَ', ['خِفْتُ', 'يَخَافُ', 'خَفْ']],
    ['شاء', 'شَاءَ', ['شِئْتُ', 'يَشَاءُ']],
    ['أذن', 'أذن', ['يَأْذَنُ', 'اِئْذَنْ']],
  ],
};

describe('verbos irregulares (ERR-154)', () => {
  for (const [lang, casos] of Object.entries(CASOS)) {
    for (const [forma, lema, esperadas] of casos) {
      it(`${lang}: ${forma} → ${lema}`, async () => {
        const a = (await loadMorph(lang as LangTab)).analyze(forma);
        const celulas = (a?.tables ?? []).flatMap((t) => t.rows.flat()).join(' ');
        expect(a?.lemma).toBe(lema);
        for (const e of esperadas) expect(celulas).toContain(e);
      });
    }
  }
});

describe('grc: substantivos abrem na palavra certa, com a declinação completa', () => {
  const casos: [string, string, string][] = [
    ['τόπον', 'τόπος', 'τόπους'],
    ['ἀρχῇ', 'ἀρχή', 'ἀρχαῖς'],
    ['φθορᾷ', 'φθορά', 'φθορᾶς'],
    ['ἀληθείας', 'ἀλήθεια', 'ἀληθείᾳ'],
    ['θαλάσσης', 'θάλασσα', 'θαλάσσῃ'],
    ['μαθητοῦ', 'μαθητής', 'μαθηταί'],
    ['φλόγα', 'φλόξ', 'φλογός'],
    ['μῆνας', 'μήν', 'μηνῶν'],
    ['ἰσότητος', 'ἰσότης', 'ἰσότητα'],
    ['ἄρχοντες', 'ἄρχων', 'ἀρχόντων'],
    ['νομοδιδάσκαλοι', 'νομοδιδάσκαλος', 'νομοδιδασκάλων'],
  ];
  for (const [forma, lema, celula] of casos)
    it(`${forma} → ${lema}`, async () => {
      const a = (await loadMorph('grc')).analyze(forma, { posHint: 'noun', surface: forma }, 'pt');
      expect(a?.lemma).toBe(lema);
      // a célula traz o artigo junto ("ταῖς ἀρχαῖς"): confere palavra a palavra
      expect(a?.tables.flatMap((t) => t.rows.flat().join(' ').split(' '))).toContain(celula);
    });
});
