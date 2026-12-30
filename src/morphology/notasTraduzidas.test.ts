import { describe, expect, it } from 'bun:test';
import MODELOS from '../../tabelas/comum/notas-modelos.json';
import { loadMorphSync } from './adaptersSync';
import { trCaption, trExtra, trText } from './table-i18n';

const lacunas = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort().join();
const nota = (lang: string, w: string, opts?: object) => loadMorphSync(lang as never).analyze(w, opts)?.notes?.join(' ') ?? '';

describe('notas de gramática em inglês, espanhol e indonésio', () => {
  it('toda tradução tem os três idiomas e as mesmas lacunas do original', () => {
    const erradas = Object.entries(MODELOS as unknown as Record<string, string[]>).filter(
      ([pt, em]) => em.length !== 3 || em.some((t) => !t.trim() || lacunas(t) !== lacunas(pt)),
    );
    expect(erradas).toEqual([]);
  });

  it('traduz a nota mantendo as formas da língua estudada', () => {
    expect(trText('Genitivo passionis.', 'en')).toBe('Genitive passionis.');
    expect(trText('“良し” é forma flexionada de 良い.', 'id')).toBe('“良し” adalah bentuk infleksi dari 良い.');
    expect(trText('Gênero: masculino, 2ª declinação.', 'en')).toBe('Gender: masculine, 2nd declension.');
  });

  it('nunca deixa a nota meio traduzida', () => {
    const meia = 'Leitura: cháng. Esta frase não existe nas tabelas.';
    for (const l of ['en', 'es', 'id']) expect(trText(meia, l)).toBe(meia);
    expect(trText('Raiz 말하; -다 é a desinência de dicionário.', 'en')).toBe('Stem 말하; -다 is the dictionary ending.');
  });
});

describe('análises que a revisão das notas achou erradas', () => {
  it.each([
    ['la', 'quousque', 'quousque'],
    ['la', 'filiusque', 'filius'],
    ['grc', 'κρινεῖ', 'κρίνω'],
    ['grc', 'κέκληται', 'καλέω'],
    ['heb', 'שְׁנֵי', 'שְׁנַיִם'],
    ['heb', 'מַלְכוּת', 'מַלְכוּת'],
    ['ja', '必ず', '必ず'],
    ['id', 'jumlah', 'jumlah'],
    ['id', 'mengasuh', 'asuh'],
    ['fr', 'encens', 'encens'],
  ])('%s: %s vem de %s', (lang, forma, lema) => {
    expect(loadMorphSync(lang as never).analyze(forma)?.lemma).toBe(lema);
  });

  it('todo rótulo de classe de palavra tem tradução', async () => {
    const semTraducao: string[] = [];
    for (const p of new Bun.Glob('tabelas/*/rotulos.json').scanSync('.')) {
      const rotulos = Object.values((await Bun.file(p).json()) as Record<string, string>);
      // Em indonésio nenhum rótulo em português fica igual, fora o "—" e o "Kata dasar".
      for (const r of rotulos) if (r !== '—' && trText(r, 'id') === r) semTraducao.push(`${p}: ${r}`);
    }
    expect(semTraducao).toEqual([]);
  });

  it.each([
    ['Presente do indicativo (ἀγαπάω — contrato em -αω)', 'es', 'Presente de indicativo (ἀγαπάω — contracto en -αω)'],
    ['Declinação — ager (2ª declinação · -er (tema agr-))', 'es', 'Declinación — ager (2.ª declinación · -er (raíz agr-))'],
    ['Adjetivo — predicativo e graus — groß', 'es', 'Adjetivo — predicativo y grados — groß'],
    ['Imperativo — presente', 'en', 'Imperative — present'],
    ['Contração — del', 'id', 'Kontraksi — del'],
    // O lema nunca é traduzido, mesmo quando parece palavra portuguesa.
    ['Adjetivo — presente', 'en', 'Adjective — presente'],
  ])('título: %s em %s', (pt, lang, esperado) => {
    expect(trCaption(pt, lang)).toBe(esperado);
  });

  it('campo extra: traduz a classe e tira o sentido que só existe em português', () => {
    expect(trExtra('אוֹר · substantivo masculino · “luz”', 'es')).toBe('אוֹר · sustantivo masculino');
    expect(trExtra('אוֹר · substantivo masculino · “luz”', 'pt')).toBe('אוֹר · substantivo masculino · “luz”');
  });

  it('particípio espanhol não é imperativo com pronome', () => {
    expect(nota('es', 'vestidos')).not.toContain('Enclítico');
    expect(nota('es', 'matarlo')).toContain('matar + -lo');
  });

  it('나아가다 não é forma de 낫다', () => {
    expect(loadMorphSync('ko' as never).analyze('나아가다')?.lemma).toBe('나아가다');
  });

  it('coreano: -(으)되 é conectivo, não passivo', () => {
    expect(nota('ko', '받되다', { posHint: 'verb' })).toContain('conectiva');
    expect(nota('ko', '제시되다', { posHint: 'verb' })).toContain('passivo');
  });
});
