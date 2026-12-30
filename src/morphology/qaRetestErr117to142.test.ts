// Reteste do quadro de QA ERR-117..142 / GRAM-73..78 (dez/2026): o fluxo da
// busca da Gramática (opções de lema → análise do lema → tabelas) para as
// formas citadas no quadro. Cada caso fixa o lema esperado e, quando o erro
// era de paradigma, uma forma que precisa estar nas tabelas.
import { describe, expect, it } from 'bun:test';
import { loadMorphSync, analyzeWithProperGate } from './adaptersSync';
import { buildLemmaOptions } from './morphologyLookup';
import { correctedPos, tagToClass } from './resolve';
import { toTab } from '../grammar/forms';
import { transliterateKorean } from '../utils';

function search(lang: string, q: string) {
  const tab = toTab(lang);
  const ad = loadMorphSync(tab);
  const opts = buildLemmaOptions(
    (l) => analyzeWithProperGate(ad, l, undefined, 'pt'),
    tab,
    q,
    ad.lemmaOfForm,
    null,
  );
  let lemma = q;
  let klass: string | null = null;
  if (opts.length && opts[0].lemma.toLowerCase() !== q.toLowerCase()) {
    lemma = opts[0].lemma;
    klass = opts[0].wordClass ?? null;
  }
  const corr = correctedPos(tab, q);
  const hint = klass ?? (corr ? tagToClass(tab, corr, q) : null);
  const a = analyzeWithProperGate(ad, lemma, { posHint: (hint as never) ?? undefined, surface: q }, 'pt');
  const cells = new Set((a?.tables ?? []).flatMap((t) => t.rows.flatMap((r) => r.slice(1).flatMap((c) => [c, ...c.split(/[\s/]+/)]))));
  return { opts, a, cells };
}

// [idioma, forma buscada, lema esperado, formas que a tabela precisa ter]
const CASES: [string, string, string, string[]][] = [
  // GRAM-74 / ERR-119 / ERR-127
  ['fr', 'était', 'être', []],
  ['fr', 'créa', 'créer', []],
  ['fr', 'appela', 'appeler', ['appelle', 'appellerai']],
  ['fr', 'vint', 'venir', ['vins', 'vînmes', 'vinrent']],
  ['fr', 'vit', 'voir', ['vis']],
  ['fr', 'prit', 'prendre', ['pris']],
  ['fr', 'hommes', 'homme', []],
  ['fr', 'yeux', 'œil', []],
  ['fr', 'seront', 'être', []],
  ['it', 'creò', 'creare', []],
  ['it', 'uomini', 'uomo', []],
  ['it', 'occhi', 'occhio', []],
  ['it', 'dita', 'dito', []],
  ['it', 'mani', 'mano', []],
  // ERR-130 / ERR-138
  ['pt', 'céus', 'céu', []],
  ['pt', 'homens', 'homem', []],
  ['pt', 'fosse', 'ser', []],
  ['pt', 'boas', 'bom', []],
  ['pt', 'águas,', 'água', []],
  ['es', 'cielos', 'cielo', []],
  ['es', 'hombres', 'hombre', []],
  ['es', 'luces', 'luz', []],
  ['en', 'multiply', 'multiply', []],
  ['en', 'forgave', 'forgive', ['forgiven']],
  // ERR-122 / ERR-131 / ERR-136
  ['de', 'nannte', 'nennen', []],
  ['de', 'vergib', 'vergeben', []],
  ['de', 'Menschen', 'Mensch', []],
  ['la', 'fecit', 'facio', []],
  ['la', 'homines', 'homo', []],
  ['la', 'corda', 'cor', []],
  ['la', 'dedit', 'dare', []],
  // ERR-121 / ERR-131 / ERR-139
  ['ru', 'отделил', 'отделить', []],
  ['ru', 'сотворил', 'сотворить', []],
  ['ru', 'пошёл', 'пойти', []],
  ['ru', 'пришёл', 'прийти', []],
  ['ru', 'землю', 'земля', []],
  ['ru', 'детей', 'ребёнок', []],
  ['ru', 'братья', 'брат', []],
  // ERR-120 / ERR-131 / ERR-140
  ['grc', 'θεοῦ', 'θεός', ['θεοῦ', 'θεῷ']],
  ['grc', 'οὐρανόν', 'οὐρανός', ['οὐρανοῦ']],
  ['grc', 'σκότος', 'σκότος', ['σκότους']],
  ['grc', 'τέκνα', 'τέκνον', []],
  ['grc', 'ἄνθρωπος', 'ἄνθρωπος', ['ἀνθρώπου']],
  ['grc', 'μακάριος', 'μακάριος', ['μακαρίου']],
  ['grc', 'πόλεως', 'πόλις', ['πόλεως']],
  ['grc', 'βασιλέως', 'βασιλεύς', ['βασιλέως', 'βασιλεῖς']],
  // ERR-126 / ERR-134
  ['heb', 'בָּנִים', 'בֵּן', ['בָּנַי']],
  ['heb', 'הָלַךְ', 'הלך', ['הָלַכְתָּ', 'יֵלֵךְ']],
  ['heb', 'הָיְתָה', 'היה', ['הָיְתָה', 'לִהְיוֹת']],
  ['heb', 'שְׁמוֹ', 'שֵׁם', []],
  ['heb', 'וַיַּעַשׂ', 'עָשָׂה', []],
  // ERR-118 / ERR-129 / ERR-135
  ['ar', 'كَانَتِ', 'كَانَ', []],
  ['ar', 'يَكُونُ', 'كَانَ', []],
  ['ar', 'جَاءَ', 'جَاءَ', ['جِئْتُ', 'يَجِيءُ']],
  ['ar', 'يُؤْمِنُ', 'آمن', []],
  ['ar', 'أَعْطَاهُمْ', 'أعطى', []],
  ['ar', 'قُلُوبِ', 'قلب', []],
  // GRAM-77 / ERR-117 / ERR-128 / ERR-141
  ['id', 'meminta', 'minta', []],
  ['id', 'menjadikan', 'jadi', []],
  ['id', 'menciptakan', 'cipta', []],
  ['id', 'menerima', 'terima', []],
  ['id', 'berdoa', 'doa', []],
  ['id', 'pergi', 'pergi', []],
  // GRAM-78 / ERR-125 / ERR-132 / ERR-142
  ['ko', '보시기에', '보다', []],
  ['ko', '영접하는', '영접하다', []],
  ['ko', '기도', '기도', []],
  ['ko', '있나니', '있다', []],
  // GRAM-74 / ERR-124 / ERR-132 / ERR-142
  ['ja', '信じ', '信じる', []],
  ['ja', '呼び', '呼ぶ', []],
  ['ja', '知って', '知る', []],
];

describe('reteste QA ERR-117..142 / GRAM-73..78 — busca da Gramática', () => {
  it.each(CASES)('%s: %s → %s', (lang, q, lemma, forms) => {
    const { a, cells } = search(lang, q);
    expect(a?.lemma).toBe(lemma);
    for (const f of forms) expect(cells.has(f), `${lang}/${q}: falta ${f}`).toBe(true);
  });

  it('ERR-133: letras + dígitos não viram substantivo', () => {
    const { opts, a } = search('pt', 'xyzabc123');
    expect(opts).toEqual([]);
    expect(a).toBeNull();
  });

  it('ERR-123/128/141: sem lemas inventados nas sugestões', () => {
    expect(search('id', 'menerima').opts.map((o) => o.lemma)).toEqual(['terima']);
    expect(search('id', 'pergi').opts.map((o) => o.lemma)).toEqual(['pergi']);
    expect(search('grc', 'ὄνομα').opts.map((o) => o.lemma)).toEqual(['ὄνομα']);
    expect(search('heb', 'אָנֹכִי').opts.map((o) => o.lemma)).toEqual(['אָנֹכִי']);
  });

  it('ERR-125: romanização com mudanças de som', () => {
    expect(transliterateKorean('좋았더라')).toBe('joatdeora');
    expect(transliterateKorean('하나님의')).toBe('hananimui');
  });

  it('GRAM-78: 땅을 mostra 땅 + 을', () => {
    const { a } = search('ko', '땅을');
    const seg = a?.tables.find((t) => t.caption.startsWith('Nome + partícula'));
    expect(seg?.rows.some((r) => r[1] === '을')).toBe(true);
  });
});
