import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from '../adaptersSync';
import { analyzeWithProperGate } from '../adapterFactories';
import { buildLemmaOptions } from '../morphologyLookup';

/** Reteste da planilha de QA de 24/12 (22h): ERR-265…287. */
const an = (lang: string, w: string) => analyzeWithProperGate(loadMorphSync(lang), w, undefined, 'pt')!;
const cells = (a: { tables: { rows: string[][] }[] }) => a.tables.flatMap((t) => t.rows.flat());
const opts = (lang: string, w: string) => {
  const ad = loadMorphSync(lang);
  return buildLemmaOptions((l) => analyzeWithProperGate(ad, l, undefined, 'pt'), lang, w, ad.lemmaOfForm, null);
};

describe('reteste QA 24/12 (22h)', () => {
  it('ERR-265: Pi\'el sem dagesh em gutural/ר e destaque no Pi\'el', () => {
    expect(cells(an('heb', 'רָחַף'))).toContain('מְרַחֶפֶת');
    expect(cells(an('heb', 'בָּרַךְ'))).toEqual(expect.arrayContaining(['בֵּרֵךְ', 'מְבָרֵךְ', 'וַיְבָרֵךְ']));
    expect(opts('heb', 'וַיְבָרֶךְ')[0].form).toBe('וַיְבָרֵךְ');
  });
  it('ERR-265: תּוֹרָה com sufixos vocalizados e לָהֶם como preposição', () => {
    expect(cells(an('heb', 'תּוֹרָה'))).toContain('תּוֹרָתִי');
    expect(opts('heb', 'לָהֶם')[0].lemma).toBe('לְ');
    expect(cells(an('heb', 'לְ'))).toContain('לָהֶם');
  });
  it('ERR-266/267/273: verbos e nomes hebraicos', () => {
    expect(an('heb', 'בֵּרַךְ').kindLabel).toMatch(/Verbo/);
    expect(cells(an('heb', 'עֵינַיִם'))).toEqual(expect.arrayContaining(['עֵינַי', 'עֵינֵי']));
    expect(an('heb', 'נָשִׁים').lemma).toBe('אִשָּׁה');
    expect(an('heb', 'אַהֲבָה').kindLabel).toMatch(/Substantivo/);
    expect(cells(an('heb', 'נָתַן'))).toEqual(expect.arrayContaining(['נָתַתִּי', 'יִתֵּן']));
    expect(cells(an('heb', 'קוּם'))).toContain('לָקוּם');
    expect(cells(an('heb', 'הָיָה'))).toContain('יְהִי');
  });
  it('ERR-272/273/283: moldes árabes', () => {
    expect(an('ar', 'يَغْفِرُ').lemma).toBe('غَفَرَ');
    expect(an('ar', 'تَعْلِيم').extra).toContain('علم');
    expect(opts('ar', 'مَالِك')[0].kindLabel).toBe('Substantivo');
    expect(cells(an('ar', 'مَلَكُوت')).join(' ')).not.toContain('ملكوتون');
  });
  it('ERR-275/277: indonésio', () => {
    expect(cells(an('id', 'mengasihi'))).toEqual(expect.arrayContaining(['kukasihi', 'kaukasihi']));
    expect(cells(an('id', 'kerajaan'))).toContain('kerajaan-kerajaan');
    expect(an('id', 'terbesar').kindLabel).toBe('Adjetivo');
    expect(cells(an('id', 'hati'))).not.toContain('hati-hati');
  });
  it('ERR-284: honoríficos coreanos', () => {
    expect(an('ko', '주셨으니').lemma).toBe('주다');
    expect(an('ko', '크신').lemma).toBe('크다');
  });
});

describe('reteste QA 25/12', () => {
  it('ERR-254: 個 continua Classificador com a classe de substantivo', () => {
    const a = analyzeWithProperGate(loadMorphSync('zh'), '個', { posHint: 'noun' }, 'pt')!;
    expect(a.kindLabel).toBe('Classificador (量詞)');
  });
  it('ERR-295: حُكْم vocalizado é substantivo', () => {
    expect(an('ar', 'حُكْم').kindId).toBe('noun');
    expect(an('ar', 'حُكْم').lemma).toBe('حُكْم');
  });
  it('ERR-294: adjetivo-na 静か e 聖なる', () => {
    const a = analyzeWithProperGate(loadMorphSync('ja'), '静か', { posHint: 'adjective' }, 'pt')!;
    expect(a.kindId).toBe('adjective-na');
    expect(cells(a)).toEqual(expect.arrayContaining(['静かな', '静かだった', '静かではない']));
    expect(analyzeWithProperGate(loadMorphSync('ja'), '聖なる', { posHint: 'adjective' }, 'pt')!.kindId).toBe('adjective-na');
  });
});

describe('reteste QA 25/12 (madrugada)', () => {
  it('ERR-297: qatal de בָּרָא e sufixos de אִשָּׁה', () => {
    expect(cells(an('heb', 'בָּרָא'))).toEqual(expect.arrayContaining(['בָּרָא', 'בָּרָאתָ', 'בָּרָאתִי']));
    expect(cells(an('heb', 'אִשָּׁה'))).toEqual(expect.arrayContaining(['אִשְׁתִּי', 'נָשַׁי']));
  });
  it('ERR-297 (27/12): נָתַן e פ״נ sem formas truncadas', () => {
    const c = cells(an('heb', 'נָתַן'));
    expect(c).toEqual(expect.arrayContaining(['נְתַתֶּם', 'נְתַתֶּן', 'נְתוּנָה', 'נְתוּנִים', 'לְהַתִּין', 'הֻתַּן']));
    for (const errada of ['תַּתֶּם', 'תּוּנָה', 'לְהַתִּן', 'הָתַּן']) expect(c).not.toContain(errada);
    expect(cells(an('heb', 'נָפַל'))).toEqual(expect.arrayContaining(['לְהַפִּיל', 'הֻפַּל']));
  });
  it('ERR-284: honorífico coreano no paradigma', () => {
    expect(cells(an('ko', '주셨으니'))).toContain('주셨으니');
    expect(cells(an('ko', '크신'))).toEqual(expect.arrayContaining(['크신', '커요']));
  });
});
