import { describe, expect, it } from 'bun:test';
import { ScriptoriumGrammar } from './bundleEntry';
import type { FlatTable, NormAnalysis } from '../morphology/analysis';

interface Resolved {
  paradigm: NormAnalysis | null;
  activeClass: string | null;
  rawTables: FlatTable[];
  displayLemma?: string;
  kindLabel: string;
  notes: string[];
}

function resolve(input: Record<string, unknown>): Resolved {
  return JSON.parse(ScriptoriumGrammar.resolveGrammar(JSON.stringify(input))) as Resolved;
}

describe('bridges OTA para o Mobile', () => {
  it('glosa/regência saem do mesmo dado que o overlay atualiza', () => {
    const input = JSON.stringify({ lang: 'grc', lemma: 'πιστεύω', appLanguage: 'English' });
    const gloss = JSON.parse(ScriptoriumGrammar.lemmaGloss(input));
    const govern = JSON.parse(ScriptoriumGrammar.lemmaGovern(input));
    expect(gloss === null || typeof gloss === 'string').toBe(true);
    expect(govern === null || typeof govern === 'string').toBe(true);
  });

  it('Ml 2:2: glosas hebraicas curadas pelo bridge (pt/en)', () => {
    const cases: [string, string, string][] = [
      ['לָתֵת', 'dar; para dar', 'giving; to give'],
      ['אָרֹותִיהָ', 'já as amaldiçoei', 'already cursed'],
      ['אֵינְכֶם', 'vós não sois; vocês não são', 'you are not; not you'],
      ['שָׂמִים', 'pondo; colocando', 'putting; laying'],
    ];
    for (const [lemma, pt, en] of cases) {
      const gloss = (appLanguage: string) =>
        JSON.parse(
          ScriptoriumGrammar.lemmaGloss(JSON.stringify({ lang: 'heb', lemma, appLanguage })),
        ) as string | null;
      const priority = (appLanguage: string) =>
        JSON.parse(
          ScriptoriumGrammar.priorityLemmaGloss(
            JSON.stringify({ lang: 'heb', lemma, appLanguage }),
          ),
        ) as string | null;
      expect(gloss('Português')).toBe(pt);
      expect(gloss('English')).toBe(en);
      expect(priority('Português')).toBe(pt);
      expect(priority('English')).toBe(en);
    }
    // שָׂמִים (com ponto de sin) é "pondo"; שָׁמַיִם (shin) continua "céus".
    expect(
      JSON.parse(
        ScriptoriumGrammar.lemmaGloss(
          JSON.stringify({ lang: 'heb', lemma: 'שָׁמַיִם', appLanguage: 'English' }),
        ),
      ),
    ).toBe('heavens; skies');
    expect(
      JSON.parse(
        ScriptoriumGrammar.priorityLemmaGloss(
          JSON.stringify({ lang: 'heb', lemma: 'x', surface: 'שָׂמִ֥ים', appLanguage: 'English' }),
        ),
      ),
    ).toBe('putting; laying');
  });

  it('glosa prioritária usa lemma ou superfície', () => {
    const out = JSON.parse(
      ScriptoriumGrammar.priorityLemmaGloss(
        JSON.stringify({ lang: 'ja', lemma: 'x', surface: '耐える', appLanguage: 'Português' }),
      ),
    );
    expect(out).toBe('suportar; aguentar');
  });

  it('traduz cromo mas preserva formas flexionadas', () => {
    const out = JSON.parse(
      ScriptoriumGrammar.translateAnalysis(
        JSON.stringify({
          appLanguage: 'English',
          analysis: {
            lemma: 'λόγος',
            kindId: 'noun',
            kindLabel: 'Substantivo',
            extra: 'tema: λογ-',
            notes: ['Forma flexionada de λόγος.'],
            tables: [
              {
                caption: 'Declinação — λόγος',
                head: ['caso', 'forma'],
                rows: [['Nominativo', 'λόγος']],
                note: 'Atenção',
              },
            ],
          },
        }),
      ),
    ) as NormAnalysis;
    expect(out.extra).toBe('stem: λογ-');
    expect(out.tables[0].rows[0][1]).toBe('λόγος');
    expect(out.tables[0].caption).not.toBe('Declinação — λόγος');
  });
});

describe('resolveGrammar — paradigma entregue ao Mobile', () => {
  it('entrega as tabelas, o lema, o rótulo e as notas do ViewModel', () => {
    const out = resolve({ query: 'λόγος', lang: 'grc', appLanguage: 'pt' });
    expect(out.paradigm).not.toBeNull();
    expect(out.paradigm!.tables).toEqual(out.rawTables);
    expect(out.paradigm!.lemma).toBe(out.displayLemma ?? out.paradigm!.lemma);
    expect(out.paradigm!.kindLabel).toBe(out.kindLabel);
    expect(out.paradigm!.notes).toEqual(out.notes);
  });

  it('cria paradigma para classe fechada sem análise do motor', () => {
    const out = resolve({
      query: 'for',
      lang: 'en',
      appLanguage: 'pt',
      posCounts: { ADP: 200, CCONJ: 150 },
      selectedPosTag: 'CCONJ',
    });
    expect(out.activeClass).toBe('conjunction');
    expect(out.rawTables.length).toBeGreaterThan(0);
    expect(out.paradigm).not.toBeNull();
    expect(out.paradigm!.tables).toEqual(out.rawTables);
    expect(out.paradigm!.notes).toEqual(out.notes);
  });

  it('cobre classe fechada mesmo sem posCounts', () => {
    const out = resolve({ query: 'Sekalipun', lang: 'id', appLanguage: 'pt' });
    expect(out.activeClass).toBe('conjunction');
    expect(out.paradigm).not.toBeNull();
    expect(out.paradigm!.tables).toEqual(out.rawTables);
  });
});
