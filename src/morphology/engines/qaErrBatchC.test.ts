import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from '../adaptersSync';
import { glosaContextualDaCelula } from '../glosasCelulas';
import { analyzeWithProperGate } from '../adapterFactories';
import { lookupAnaliseOverride, lookupSubstituicoesParadigma } from '../jsonOverrides';
import { analyzeArabicWord } from './ara';
import { analyzeGermanWord } from './deu';
import { analyzeGreekWord } from './grc';
import { analyzeIndonesianWord } from './ind';
import { analyzeJapaneseWord } from './jpn';
import { analyzeRussianWord } from './rus';
import { analyzeChineseWord } from './zho';
import esIrreg from '../../../tabelas/es/verbos-irregulares.json';
import deClosed from '../../../tabelas/de/classes-fechadas.json';

describe('QA Batch C — universal declarative JSON overrides & all remaining bugs', () => {
  describe('Universal declarative JSON layer', () => {
    it('loads overrides-analise and substituicoes-paradigma cleanly', () => {
      expect(lookupAnaliseOverride('fr', 'allions')?.lemma).toBe('aller');
      expect(lookupAnaliseOverride('fr', 'ALLIONS')?.lemma).toBe('aller');
      expect(lookupSubstituicoesParadigma('grc', 'σῴζω')?.['ἐσῴσθην']).toBe('ἐσώθην');
      expect(lookupAnaliseOverride('fr', 'nao-existe-xyz')).toBeUndefined();
    });
  });

  describe('FR — ERR-823, ERR-824, ERR-711, ERR-712', () => {
    const fr = loadMorphSync('fr');

    it('resolves irregular verb forms via overrides-analise with real tables & PT glosses', () => {
      const cases: Array<[string, string, string]> = [
        ['allions', 'aller', 'íamos; vamos (subj.)'],
        ['venions', 'venir', 'vínhamos; venhamos (subj.)'],
        ['viennent', 'venir', 'vêm; venham (subj.)'],
        ['prends', 'prendre', 'tomo; tomas; toma!'],
        ['sache', 'savoir', 'saiba'],
        ['connus', 'connaître', 'conheci; conheceste; conhecidos'],
      ];
      for (const [form, lemma, gloss] of cases) {
        const res = fr.analyze(form);
        expect(res?.lemma).toBe(lemma);
        expect(res?.kindId).toBe('verb-irregular');
        expect(res?.gloss).toBe(gloss);
        expect((res?.tables.length ?? 0) > 0).toBe(true);
      }
    });

    it('resolves car as conjunction with PT gloss and reference table', () => {
      const car = fr.analyze('car');
      expect(car?.kindId).toBe('conjunction');
      expect(car?.gloss).toBe('pois; porque');
      expect((car?.tables.length ?? 0) > 0).toBe(true);
    });

    it('attaches homograph notes to devoir (en devant) and aller (allier)', () => {
      expect(fr.analyze('devoir')?.notes.join(' ')).toContain('en devant');
      expect(fr.analyze('aller')?.notes.join(' ')).toContain('allier');
    });
  });

  describe('GRC — ERR-831, ERR-832, ERR-760', () => {
    const grc = loadMorphSync('grc');

    it('ERR-831: provides all 10 contextual cell glosses in glosas-celulas.json', () => {
      expect(glosaContextualDaCelula('grc', '', '*', 'γινόμενος')?.pt).toBeTruthy();
      expect(glosaContextualDaCelula('grc', '', '*', 'πληρούμενος')?.pt).toBeTruthy();
      expect(glosaContextualDaCelula('grc', '', '*', 'πληρώσας')?.pt).toBeTruthy();
      expect(glosaContextualDaCelula('grc', '', '*', 'πληρωθείς')?.pt).toBeTruthy();
      expect(glosaContextualDaCelula('grc', '', '*', 'πληρωθέντων')?.pt).toContain('imp.');
      expect(glosaContextualDaCelula('grc', '', '*', 'πληροῦσθε')?.pt).toContain('imp.');
      expect(glosaContextualDaCelula('grc', 'σῴζω', 'Futuro do indicativo', 'σώσω')?.pt).toBe('salvarei');
      expect(glosaContextualDaCelula('grc', 'σῴζω', 'Subjuntivo — aoristo (sem aumento)', 'σώσω')?.pt).toBe('salve');
      expect(glosaContextualDaCelula('grc', 'σῴζω', 'Particípios e infinitivos (temas principais)', 'σῶσαι')?.pt).toContain('salvar');
      expect(glosaContextualDaCelula('grc', 'σῴζω', 'Imperativo', 'σῶσαι')?.pt).toContain('imp. médio');
      expect(glosaContextualDaCelula('grc', '', '*', 'χάριν')?.pt).toBe('graça; favor; por causa de');
      expect(glosaContextualDaCelula('grc', '', '*', 'χάριτος')?.pt).toBe('da graça; do favor');
    });

    it('ERR-832: removes intrusive -σθ- in σῴζω passive aorist/future/subjunctive via substituicoes-paradigma', () => {
      const res = grc.analyze('σῴζω');
      const cells = res!.tables.flatMap((t) => t.rows.flat());
      expect(cells).toContain('ἐσώθην');
      expect(cells).toContain('σωθήσομαι');
      expect(cells).toContain('σωθῶ');
      expect(cells).not.toContain('ἐσῴσθην');
      expect(cells).not.toContain('σῳσθήσομαι');
      expect(cells).not.toContain('σῳσθῶ');
    });

    it('ERR-832: normalizes movable (ν) in εἶπε(ν) and labels λέγω/εἶπον as suppletive', () => {
      const le = grc.analyze('λέγω');
      const eipon = grc.analyze('εἶπον');
      const eipen = grc.analyze('εἶπεν');
      const eipeNu = grc.analyze('εἶπε(ν)');
      for (const r of [le, eipon, eipen, eipeNu]) {
        expect(r?.lemma).toBe('λέγω');
        expect(r?.kindId).toBe('verb-irregular');
        expect(r?.kindLabel.toLowerCase()).toContain('supletivo');
      }
      expect(analyzeGreekWord('εἶπε(ν)').lemma).toBe('λέγω');
    });

    it('ERR-760: aligns definite articles on 3rd declension feminine -ις (πόλις)', () => {
      const polis = analyzeGreekWord('πόλις');
      expect(polis.tables[0].rows[0]).toEqual(['nominativo', 'ἡ πόλις', 'αἱ πόλεις']);
      expect(polis.tables[0].rows[1]).toEqual(['genitivo', 'τῆς πόλεως', 'τῶν πόλεων']);
      expect(polis.tables[0].rows[2]).toEqual(['dativo', 'τῇ πόλει', 'ταῖς πόλεσι(ν)']);
      expect(polis.tables[0].rows[3]).toEqual(['acusativo', 'τὴν πόλιν', 'τὰς πόλεις']);
    });
  });

  describe('ID — ERR-835, ERR-836, ERR-762, ERR-656', () => {
    const id = loadMorphSync('id');

    it('ERR-835: fills all 5 glosas-celulas for janji and keeps belum negation table', () => {
      for (const form of ['janji', 'janji-janji', 'janjiku', 'janjimu', 'janjinya']) {
        expect(glosaContextualDaCelula('id', 'janji', '*', form)?.pt).toBeTruthy();
      }
      const belum = analyzeIndonesianWord('belum');
      expect(belum?.tables[0]?.caption).toBe('Negação — tidak, bukan, belum, jangan');
    });

    it('ERR-836: decomposes diper-/memper-...-kan recursively to mulia with no bogus double prefixes', () => {
      for (const w of ['dipermuliakan', 'mempermuliakan']) {
        const res = analyzeIndonesianWord(w);
        expect(res?.lemma).toBe('mulia');
        const flat = res!.tables.flatMap((t) => t.rows.flat()).join(' ');
        for (const bad of ['perpermulia', 'memperpermulia', 'memermulia', 'bepermulia', 'pemermulia', 'kepermuliaan']) {
          expect(flat).not.toContain(bad);
        }
      }
    });

    it('ERR-836: recognizes peN-, peN-...-an, per-...-an derivations with clear badge/note', () => {
      const peny = id.analyze('penyelamat');
      expect(peny?.lemma).toBe('selamat');
      expect(peny?.extra).toContain('peN-');
      expect(peny?.notes.join(' ')).toContain('s → ny');

      const peng = id.analyze('pengampunan');
      expect(peng?.lemma).toBe('ampun');
      expect(peng?.extra).toContain('peN-');

      const perj = id.analyze('perjanjian');
      expect(perj?.lemma).toBe('janji');
      expect(perj?.extra).toContain('per-');
    });

    it('ERR-836: handles lebih selamat & paling selamat with clear comparative/superlative note', () => {
      const comp = id.analyze('lebih selamat');
      expect(comp?.lemma).toBe('selamat');
      expect(comp?.notes.join(' ')).toContain('comparativo');

      const sup = id.analyze('paling selamat');
      expect(sup?.lemma).toBe('selamat');
      expect(sup?.notes.join(' ')).toContain('superlativo');
    });
  });

  describe('AR — ERR-829', () => {
    it('verifies قَالَ, دَعَا, سَلَام', () => {
      const qala = analyzeArabicWord('قَالَ');
      expect(qala.lemma).toBe('قَالَ');
      expect(qala.tables[0].rows[0]).toContain('قَالَ');

      const daa = analyzeArabicWord('دَعَا');
      expect(daa.root).toBe('دعو');
      expect(daa.tables[2].rows).toContainEqual(['masdar (nome verbal)', 'دُعَاء']);

      const salam = analyzeArabicWord('سَلَام');
      const flat = salam.tables[0].rows.flat().join(' ');
      expect(flat).not.toContain('سَلَامُونَ');
      expect(flat).not.toContain('سَلَامَات');
    });
  });

  describe('ES — ERR-812', () => {
    const es = loadMorphSync('es');

    it('haber has no "he amado" and hecha/hechos resolve to hacer verb participle', () => {
      expect((esIrreg as Record<string, { notes: string[] }>).haber.notes.join(' ')).not.toContain('he amado');
      const hecha = es.analyze('hecha');
      expect(hecha?.lemma).toBe('hacer');
      expect(hecha?.kindId).toBe('verb-irregular');
      const hechos = es.analyze('hechos');
      expect(hechos?.lemma).toBe('hacer');
      expect(hechos?.kindId).toBe('verb-irregular');
    });
  });

  describe('IT — ERR-816', () => {
    const itAdapter = loadMorphSync('it');

    it('diceste resolves to dire with Congiuntivo imperfetto gloss', () => {
      const r = itAdapter.analyze('diceste');
      expect(r?.lemma).toBe('dire');
      expect(r?.kindId).toBe('verb-irregular');
      expect(r?.gloss).toContain('dissésseis');
    });
  });

  describe('LA — ERR-732', () => {
    const la = loadMorphSync('la');

    it('optimum resolves to bonus with PT gloss', () => {
      const r = la.analyze('optimum');
      expect(r?.lemma).toBe('bonus');
      expect(r?.gloss).toBe('ótimo; o melhor');
    });
  });

  describe('EN — ERR-693', () => {
    const en = loadMorphSync('en');

    it('the best resolves to good ("o melhor") and going to has override/note', () => {
      const best = en.analyze('the best');
      expect(best?.lemma).toBe('good');
      expect(best?.gloss).toBe('o melhor');

      const goingTo = en.analyze('going to');
      expect(goingTo?.lemma).toBe('go');
      expect(goingTo?.notes.join(' ')).toContain('going to');
    });
  });

  describe('DE — ERR-743, ERR-674, ERR-635, ERR-777', () => {
    it('keeps all DE QA assertions green', () => {
      expect(deClosed.pronoun.some((t) => t.caption.includes('Demonstrativpronomen') && !t.caption.includes('derselbe'))).toBe(false);
      expect(analyzeGermanWord('liebe').lemma).toBe('lieben');
      expect(glosaContextualDaCelula('de', 'gehen', 'Conjuntivo', 'ginge')?.pt).toContain('fosse');
      expect(glosaContextualDaCelula('de', 'lieben', 'Conjuntivo', 'liebte')?.pt).toContain('amasse');
      expect(analyzeGermanWord('stehe auf').lemma).toBe('aufstehen');
      expect(analyzeGermanWord('stand auf').lemma).toBe('aufstehen');
      expect(analyzeGermanWord('Gebet').kind).toBe('noun');
      expect(analyzeGermanWord('Gaben').kind).toBe('noun');
      expect(analyzeGermanWord('Sprachen').kind).toBe('noun');
      for (const cell of ['bin', 'bist', 'ist', 'sind', 'war']) {
        expect(glosaContextualDaCelula('de', 'sein', '*', cell)?.pt).toBeTruthy();
      }
    });
  });

  describe('RU — ERR-776, ERR-738', () => {
    const ru = loadMorphSync('ru');

    it('молитесь resolves to молиться with "ora; orai" and есть carries homonym note', () => {
      const mol = ru.analyze('молитесь');
      expect(mol?.lemma).toBe('молиться');
      expect(mol?.gloss).toBe('ora; orai');
      expect(analyzeRussianWord('есть')?.notes.join(' ')).toContain('comer');
    });
  });

  describe('JA — ERR-806, ERR-641', () => {
    it('を is a particle and 来る uses ASCII " / "', () => {
      const wo = loadMorphSync('ja').analyze('を');
      expect(wo?.kindId).toBe('particle');
      const kuru = analyzeJapaneseWord('来る');
      const cells = kuru!.tables.flatMap((t) => t.rows.flat());
      expect(cells.some((c) => c.includes('／'))).toBe(false);
      expect(cells.some((c) => c.includes(' / '))).toBe(true);
    });
  });

  describe('ZH — ERR-749', () => {
    it('在 has PT gloss and preposition reference table attached via adapter', () => {
      const zai = loadMorphSync('zh').analyze('在');
      expect(zai?.kindId).toBe('preposition');
      expect(zai?.gloss).toContain('em');
      expect((zai?.tables.length ?? 0) > 0).toBe(true);
      expect(analyzeWithProperGate(loadMorphSync('zh'), '在', undefined, 'pt')?.kindId).toBe('preposition');
      expect(analyzeChineseWord('在')?.wordClass).toBe('preposition');
    });
  });
});
