import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from '../adaptersSync';
import { filterVerbHomographForms, generateFormsFromTables } from '../../grammar/forms';

const analisar = (lang: string, w: string, opts?: Parameters<ReturnType<typeof loadMorphSync>['analyze']>[1]) =>
  loadMorphSync(lang).analyze(w, opts);
const cells = (lang: string, w: string, opts?: Parameters<ReturnType<typeof loadMorphSync>['analyze']>[1]) =>
  (analisar(lang, w, opts)?.tables ?? []).flatMap((t) => t.rows.flat());

describe('QA 24/12 — auditorias da gramática', () => {
  it('ERR-224: spiritus é 4ª declinação', () => {
    const c = cells('la', 'spiritus');
    expect(c).toEqual(expect.arrayContaining(['spirituum', 'spiritui', 'spiritibus', 'spiritu']));
    expect(c).not.toContain('spiriti');
    expect(c).not.toContain('spiritorum');
    expect(cells('la', 'manus')).toContain('manibus');
    expect(cells('la', 'lacus')).toContain('lacubus');
  });

  it('ERR-224: caritate -> caritas e bonum (adjetivo) -> bonus', () => {
    expect(analisar('la', 'caritate')?.lemma).toBe('caritas');
    expect(cells('la', 'caritate')).toContain('caritatis');
    const b = analisar('la', 'bonum', { posHint: 'adjective' });
    expect(b?.lemma).toBe('bonus');
    expect(b?.tables.some((t) => t.caption?.includes('Adjetivo'))).toBe(true);
  });

  it('ERR-203: cônsul e procônsul sem tabela de adjetivo (*cônsuis)', () => {
    for (const w of ['cônsul', 'procônsul']) {
      const c = cells('pt', w);
      expect(c).toContain(w.replace('ul', 'ules'));
      expect(c.some((x) => /cônsuis$/.test(x))).toBe(false);
    }
    expect(cells('pt', 'azul')).toContain('azuis');
  });

  it('ERR-213: אֵת é partícula com transliteração', () => {
    const a = analisar('heb', 'אֵת');
    expect(a?.tables[0].caption).toBe('Partícula — אֵת');
    expect(cells('heb', 'אֵת')).toContain('ʾet');
  });

  it('ERR-213: a ficha do lema mostra os clíticos da forma do texto', () => {
    const a = analisar('heb', 'שָׁמַיִם', { surface: 'הַשָּׁמַיִם' });
    const card = a?.tables.find((t) => t.caption === 'A palavra');
    expect(card?.rows.find((r) => r[0] === 'clíticos')?.[1]).toContain('הַ');
  });

  it('ERR-216: notas de verbo oco usam o próprio verbo; Forma IV sem "virá"; اللهُ com casos', () => {
    const notas = (analisar('ar', 'قَالَ')?.tables ?? []).map((t) => t.note ?? '').join(' ');
    expect(notas).toContain('قَالَ');
    expect(notas).toContain('قُلْتُ');
    expect(notas).not.toContain('كُنْتُ');
    const iv = (analisar('ar', 'يُضِيءُ')?.tables ?? []).map((t) => t.note ?? '').join(' ');
    expect(iv).not.toContain('virá');
    expect(cells('ar', 'اللهُ')).toContain('allāhi');
  });

  it('ERR-218: no paradigma do nome, a forma que é verbo de outro lema não conta (ἀγαπῶν)', () => {
    const dic: Record<string, { root: string; pos: string }> = {
      ἀγαπῶν: { root: 'ἀγαπάω', pos: 'VERB/ADJ' },
      ἀγάπης: { root: 'ἀγάπη', pos: 'NOUN' },
    };
    expect(filterVerbHomographForms(['ἀγάπη', 'ἀγάπης', 'ἀγαπῶν'], 'ἀγάπη', false, (f) => dic[f] as never)).toEqual(['ἀγάπη', 'ἀγάπης']);
  });

  it('ERR-227: 믿는 é verbo (믿다); formas da KRV lematizam', () => {
    expect(analisar('ko', '믿는')?.lemma).toBe('믿다');
    expect(analisar('ko', '사랑하사')?.lemma).toBe('사랑하다');
    expect(analisar('ko', '이르시되')?.lemma).toBe('이르다');
    expect(analisar('ko', '빛이')?.lemma).toBe('빛');
  });

  it('ERR-221: a célula firmannya também procura firman-Nya', () => {
    const tabelas = [{ caption: 'Possessivos — firman', head: ['pessoa', 'forma'], rows: [['3ª', 'firmannya']] }] as never;
    expect(generateFormsFromTables(tabelas, 'firman', 'id')).toEqual(expect.arrayContaining(['firmannya', 'firman-Nya']));
  });
});


import { buildLemmaOptions } from '../morphologyLookup';
import { analyzeWithProperGate } from '../adapterFactories';

const opcoes = (lang: string, q: string) => {
  const ad = loadMorphSync(lang);
  return buildLemmaOptions((l) => analyzeWithProperGate(ad, l, undefined, 'pt'), lang, q, ad.lemmaOfForm, null);
};

describe('QA 24/12 — reteste da tarde', () => {
  it('ERR-203: Glaube com maiúscula é substantivo, glaube minúsculo é verbo', () => {
    expect(opcoes('de', 'Glaube')[0]?.lemma).toBe('Glaube');
    expect(opcoes('de', 'glaube')[0]?.lemma).toBe('glauben');
  });
  it('ERR-241: dixitque destaca dixit e traz a nota do enclítico', () => {
    expect(opcoes('la', 'dixitque')[0]?.form).toBe('dixit');
    expect(analisar('la', 'dixitque')?.notes[0]).toMatch(/^Enclítico: -que/);
  });
  it('ERR-242/221: berbahagialah decompõe ber- e -lah; kerajaan abre como lema próprio', () => {
    expect(analisar('id', 'berbahagialah')?.notes.join(' ')).toContain('Decomposição: ber-');
    expect(opcoes('id', 'kerajaan').map((o) => o.lemma)).toEqual(['kerajaan']);
  });
  it('ERR-245: 목자시니 é substantivo + cópula honorífica', () => {
    const a = analisar('ko', '목자시니');
    expect(a?.lemma).toBe('목자');
    expect(a?.kindId).toBe('noun');
    expect(analisar('ko', '반석이시라')?.lemma).toBe('반석');
  });
  it('ERR-246: πιστεύων abre o verbo, sem o nome inventado', () => {
    expect(opcoes('grc', 'πιστεύων').map((o) => o.lemma)).toEqual(['πιστεύω']);
  });
  it('ERR-243: dual de أَرْض com tashkeel', () => {
    expect(cells('ar', 'أَرْض', { posHint: 'noun' })).toContain('أَرْضَانِ / أَرْضَيْنِ');
  });
  it('ERR-248: 創造された tem glosa e linha de passivo/honorífico passado', () => {
    const a = analisar('ja', '創造された');
    expect(a?.gloss).toBe('criar');
    expect(cells('ja', '創造された')).toContain('創造された');
  });
  it('ERR-218: título da declinação de ἀγάπη e πνεῦμα', () => {
    expect(analisar('grc', 'ἀγάπη')?.tables[0].caption).toBe('Declinação — ἀγάπη (1ª declinação · fem.)');
    expect(analisar('grc', 'πνεῦμα')?.tables[0].caption).toContain('3ª declinação · neutro');
  });
});
