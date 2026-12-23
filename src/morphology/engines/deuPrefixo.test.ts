import { describe, expect, it } from 'bun:test';
import { analyzeGermanWord } from './deu';

const celulas = (w: string): string =>
  analyzeGermanWord(w, { posHint: 'verb' }).tables.flatMap((t) => t.rows.flat()).join(' | ');

// verbo → [tem de aparecer, não pode aparecer]
const CASOS: Record<string, [string[], string[]]> = {
  verstehen: [['ich habe verstanden'], ['bin']],
  auferstehen: [['ich bin auferstanden'], ['habe auf']],
  begehen: [['ich habe begangen'], ['bin']],
  gefallen: [['ich habe gefallen', 'gefällt', 'gefiel'], ['bin']],
  übersetzen: [['ich habe übersetzt', 'zu übersetzen'], ['geübersetzt']],
  überwinden: [['überwand', 'ich habe überwunden'], ['überwindete']],
  untergehen: [['ging unter', 'ich bin untergegangen', 'unterzugehen', 'unterging'], []],
  umgeben: [['umgibt', 'ich habe umgeben'], ['umgegeben']],
  umkommen: [['ich bin umgekommen', 'umkam'], []],
  segnen: [['segnet', 'segnete', 'gesegnet'], ['segnte']],
  rechnen: [['rechnet', 'gerechnet'], ['gerechnt']],
  wandeln: [['wandle', 'gewandelt'], []],
  opfern: [['opferst', 'geopfert'], ['opferner']],
  bereiten: [['bereitete', 'bereitet'], ['beritt']],
  auftun: [['tat auf', 'auftat', 'aufgetan', 'aufzutun'], ['auftute']],
  vermögen: [['vermag', 'vermochte', 'vermocht'], ['mövern', 'gevermögt']],
  prophezeien: [['prophezeit'], ['geprophezeit']],
  antworten: [['antwortete', 'geantwortet'], ['tworte an']],
};

describe('alemão · prefixos, auxiliar e -e- de ligação (ERR-154)', () => {
  for (const [w, [sim, nao]] of Object.entries(CASOS))
    it(w, () => {
      const c = celulas(w);
      for (const f of sim) expect(c).toContain(f);
      for (const f of nao) expect(c).not.toContain(f);
    });
});
