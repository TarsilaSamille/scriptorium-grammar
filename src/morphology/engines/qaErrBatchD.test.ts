import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from '../adaptersSync';
import { glosaContextualDaCelula } from '../glosasCelulas';
import { analyzeArabicWord } from './ara';
import { germanLemmaOfForm } from './deu';
import { analyzeEnglishWord } from './eng';
import { analyzeGreekWord } from './grc';
import { analyzeJapaneseWord } from './jpn';
import { analyzeKoreanWord, tabelaParticulasCoreanas } from './kor';
import { analyzeLatinWord } from './lat';
import { analyzeChineseWord } from './zho';
import koGlosas from '../../../tabelas/ko/glosas.json';
import koIrregRaizes from '../../../tabelas/ko/irregulares-raizes.json';
import koDesinenciasKrv from '../../../tabelas/ko/desinencias-krv.json';
import koDesinencias from '../../../tabelas/ko/desinencias.json';
import laGlosas from '../../../tabelas/la/glosas.json';
import laHomografos from '../../../tabelas/la/homografos-classe.json';
import ruGlosas from '../../../tabelas/ru/glosas.json';
import esIrreg from '../../../tabelas/es/verbos-irregulares.json';

describe('QA Batch D — Drive v3 patches (KO/LA/RU), open motor bugs (LA/KO), and all remaining partials', () => {
  describe('KO — ERR-918, ERR-919, ERR-733', () => {
    it('ERR-918: 이르다 gloss + 르-irregular + KRV endings -소서 / -시되', () => {
      expect((koGlosas as Record<string, { pt: string }>)['이르다'].pt).not.toContain('cedo');
      expect((koGlosas as Record<string, { pt: string }>)['이르다'].pt).toContain('dizer');
      expect((koIrregRaizes as { reuRegular: string[] }).reuRegular).not.toContain('이르');
      expect(koDesinenciasKrv as string[]).toContain('소서');
      expect(koDesinenciasKrv as string[]).toContain('시되');

      const ireuda = analyzeKoreanWord('이르다');
      const cells = ireuda!.tables.flatMap((t) => t.rows.flat());
      expect(cells).toContain('일러요');
      expect(cells).toContain('일렀다');
      expect(cells).not.toContain('이러요');
      expect(cells).not.toContain('이렀다');

      const ireusidoe = analyzeKoreanWord('이르시되');
      expect(ireusidoe?.lemma).toBe('이르다');
      expect(ireusidoe?.notes.join(' ')).toContain('-시되');

      const guwon = analyzeKoreanWord('구원하소서');
      expect(guwon?.lemma).toBe('구원하다');
      expect(guwon?.notes.join(' ')).toContain('-소서');
    });

    it('ERR-919: ㄹ nominalization (앎/삶), ㅎ-irregular adjectives (그렇다), particle labels, and PT plain form', () => {
      const alda = analyzeKoreanWord('알다');
      const aldaCells = alda!.tables.flatMap((t) => t.rows.flat());
      expect(aldaCells).toContain('앎');
      expect(aldaCells).not.toContain('알음');

      const salda = analyzeKoreanWord('살다');
      const saldaCells = salda!.tables.flatMap((t) => t.rows.flat());
      expect(saldaCells).toContain('삶');
      expect(saldaCells).not.toContain('살음');

      const geureota = analyzeKoreanWord('그렇다');
      const geoCells = geureota!.tables.flatMap((t) => t.rows.flat());
      expect(geureota!.tables.some((t) => t.caption.includes('Conjugação'))).toBe(true);
      expect(geoCells).toContain('그래요');
      expect(geoCells).toContain('그래');
      expect(geoCells).toContain('그런');

      const pt = tabelaParticulasCoreanas('은혜');
      expect(pt.rows.flat().join(' ')).not.toContain('가)');
      expect(pt.rows.flat().join(' ')).not.toContain('(이/가)');

      expect((koDesinencias as Array<{ papel: string }>).some((d) => d.papel.includes('plain form'))).toBe(false);
    });

    it('ERR-733: 부르 keeps clean disambiguation note (Pur vs 부르다)', () => {
      const r = analyzeKoreanWord('부르');
      expect(r?.notes.join(' ')).toContain('Pur');
      expect(r?.notes.join(' ')).toContain('부르다');
    });
  });

  describe('LA — ERR-911, ERR-912', () => {
    const la = loadMorphSync('la');

    it('ERR-911: malus without macieira, peior/peius/pessima/pessimum glosses, eo homograph', () => {
      expect((laGlosas as Record<string, { pt: string }>).malus.pt).not.toContain('macieira');
      expect((laGlosas as Record<string, { pt: string }>).malus.pt).toContain('mau');
      expect(glosaContextualDaCelula('la', 'malus', '*', 'peior')?.pt).toBe('pior');
      expect(glosaContextualDaCelula('la', 'malus', '*', 'peius')?.pt).toBe('pior');
      expect(glosaContextualDaCelula('la', 'malus', '*', 'pessima')?.pt).toContain('péssima');
      expect(glosaContextualDaCelula('la', 'malus', '*', 'pessimum')?.pt).toContain('péssimo');
      expect((laHomografos as Record<string, string>).eo).toBe('verb');
    });

    it('ERR-912: eo/ire full verb conjugation, is/ea/id and ille/illa/illud tables, i/j variants, fieri semidepoente', () => {
      const eo = la.analyze('eo');
      expect(eo?.kindId).toBe('verb-irregular');
      const eoCells = eo!.tables.flatMap((t) => t.rows.flat());
      expect(eoCells).toContain('eunt');
      expect(eoCells).toContain('imus');

      const is = la.analyze('is');
      const isCaps = is!.tables.map((t) => t.caption).join(' ');
      expect(isCaps).toContain('is, ea, id');

      const ille = la.analyze('ille');
      const illeCaps = ille!.tables.map((t) => t.caption).join(' ');
      expect(illeCaps).toContain('ille, illa, illud');
      const illeCells = ille!.tables.flatMap((t) => t.rows.flat());
      expect(illeCells).toContain('illius');
      expect(illeCells).toContain('illorum');

      expect(analyzeLatinWord('pejor')?.lemma).toBe('malus');
      expect(analyzeLatinWord('pejus')?.lemma).toBe('malus');
      expect(analyzeLatinWord('pessima')?.lemma).toBe('malus');
      expect(analyzeLatinWord('pessimum')?.lemma).toBe('malus');

      const fieri = la.analyze('fieri');
      const fieriCaps = fieri!.tables.map((t) => t.caption).join(' | ');
      expect(fieriCaps).not.toContain('Infectum (ativo)');
      expect(fieriCaps.toLowerCase()).toContain('semidepoente');
      const fieriCells = fieri!.tables.flatMap((t) => t.rows.flat());
      expect(fieriCells).toContain('fi');
      expect(fieriCells).toContain('fite');
      expect(fieriCells).toContain('factus sum');
      expect(fieriCells).toContain('factus sim');
    });
  });

  describe('RU — ERR-922, ERR-776', () => {
    it('ERR-922: мир/миры, имя/имён, идти (ё forms + шла), человек/о человеке/о людях', () => {
      expect((ruGlosas as Record<string, { pt: string }>)['мир'].pt).toContain('mundo');
      expect(glosaContextualDaCelula('ru', 'мир', '*', 'миры')?.pt).toBe('mundos; pazes');
      expect(glosaContextualDaCelula('ru', 'мир', '*', 'миры')?.pt).not.toContain('Mirra');
      expect(glosaContextualDaCelula('ru', 'имя', '*', 'имён')?.pt).toBe('dos nomes');
      for (const f of ['идёшь', 'идёт', 'идём', 'идёте', 'шёл', 'шла']) {
        expect(glosaContextualDaCelula('ru', 'идти', '*', f)?.pt).toBeTruthy();
      }
      expect(glosaContextualDaCelula('ru', 'идти', '*', 'шла')?.pt).not.toBe('ir; andar');
      expect(glosaContextualDaCelula('ru', 'человек', '*', 'человек')?.pt).not.toContain('homens');
      expect(glosaContextualDaCelula('ru', 'человек', '*', 'о человеке')?.pt).toBeTruthy();
      expect(glosaContextualDaCelula('ru', 'человек', '*', 'о людях')?.pt).toBeTruthy();
    });

    it('ERR-776: молись resolves to ora!', () => {
      expect(glosaContextualDaCelula('ru', '', '*', 'молись')?.pt).toContain('ora');
    });
  });

  describe('GRC — ERR-832 (CRÍTICA)', () => {
    it('neither direct analyzeGreekWord nor adapter ever emits -σθ- passive aorist/future forms for σῴζω', () => {
      const badForms = [
        'ἐσῴσθην', 'ἐσῴσθης', 'ἐσῴσθη', 'ἐσῴσθημεν', 'ἐσῴσθητε', 'ἐσῴσθησαν',
        'σῳσθήσομαι', 'σῳσθήσῃ', 'σῳσθήσεται', 'σῳσθησόμεθα', 'σῳσθήσεσθε', 'σῳσθήσονται',
        'σῳσθῶ', 'σῳσθῇς', 'σῳσθῇ', 'σῳσθῶμεν', 'σῳσθῆτε', 'σῳσθῶσι(ν)',
        'σῳσθείην', 'σῴσθητι', 'σῴσθητε', 'σῳσθῆναι', 'σῳσθείς',
      ];
      for (const cells of [
        analyzeGreekWord('σῴζω').tables.flatMap((t) => t.rows.flat()),
        loadMorphSync('grc').analyze('σῴζω')!.tables.flatMap((t) => t.rows.flat()),
      ]) {
        expect(cells).toContain('ἐσώθην');
        expect(cells).toContain('σωθήσομαι');
        expect(cells).toContain('σωθῶ');
        for (const bad of badForms) {
          expect(cells).not.toContain(bad);
        }
      }
    });
  });

  describe('FR — ERR-823, ERR-824, ERR-711, ERR-712', () => {
    const fr = loadMorphSync('fr');

    it('all listed irregular verb forms return verb-irregular and car returns conjunction with table', () => {
      const forms = [
        'sache', 'su', 'saurions', 'durent', 'devions', 'deviez', 'doivent', 'dois',
        'prends', 'pris', 'prenions', 'preniez', 'prennent', 'connais', 'connus',
        'connaissions', 'connaissiez', 'connaissent', 'allions', 'alliez', 'venions',
        'veniez', 'viennent',
      ];
      for (const f of forms) {
        const r = fr.analyze(f);
        expect(r?.kindId).toBe('verb-irregular');
        expect((r?.tables.length ?? 0) > 0).toBe(true);
      }

      const car = fr.analyze('car');
      expect(car?.kindId).toBe('conjunction');
      expect((car?.tables.length ?? 0) > 0).toBe(true);

      expect(fr.analyze('devoir')?.notes.join(' ')).toContain('en devant');
    });
  });

  describe('ID — ERR-836, ERR-762, ERR-656', () => {
    const id = loadMorphSync('id');

    it('penyelamat, pengampunan, perjanjian keep root visible with derivation badge', () => {
      expect(id.analyze('penyelamat')?.lemma).toBe('selamat');
      expect(id.analyze('penyelamat')?.extra).toContain('peN-');
      expect(id.analyze('pengampunan')?.lemma).toBe('ampun');
      expect(id.analyze('pengampunan')?.extra).toContain('peN-');
      expect(id.analyze('perjanjian')?.lemma).toBe('janji');
      expect(id.analyze('perjanjian')?.extra).toContain('per-');
    });
  });

  describe('AR — ERR-829', () => {
    it('قَالَ is labeled as hollow verb (أجوف) and سَلَام omits Plurais quebrados table', () => {
      const qala = loadMorphSync('ar').analyze('قَالَ');
      expect(qala?.kindLabel).toContain('أجوف');
      expect(qala?.notes.join(' ')).toContain('أجوف');

      const salam = analyzeArabicWord('سَلَام');
      expect(salam.tables.map((t) => t.caption).join(' ')).not.toContain('Plurais quebrados');
    });
  });

  describe('DE — ERR-777, ERR-743, ERR-674, ERR-635', () => {
    const de = loadMorphSync('de');

    it('ginge/liebte/bin/bist/ist/sind/war resolve properly and capitalized nouns do not leak to verbs', () => {
      expect(de.analyze('ginge')?.lemma).toBe('gehen');
      expect(de.analyze('ginge')?.kindId).toBe('verb-irregular');

      expect(de.analyze('liebte')?.lemma).toBe('lieben');
      expect(de.analyze('liebte')?.kindId).toBe('verb-weak');
      expect(de.analyze('liebte')?.gloss).toBeTruthy();

      for (const f of ['bin', 'bist', 'ist', 'sind', 'war']) {
        const r = de.analyze(f);
        expect(r?.lemma).toBe('sein');
        expect(r?.kindId).toBe('verb-irregular');
      }

      expect(germanLemmaOfForm('Gebet')).not.toContain('geben');
      expect(germanLemmaOfForm('Gaben')).not.toContain('geben');
      expect(germanLemmaOfForm('Sprachen')).not.toContain('sprechen');

      expect(glosaContextualDaCelula('de', 'sprechen', '*', 'sprach')?.pt).toBeTruthy();
      expect(glosaContextualDaCelula('de', 'geben', '*', 'gab')?.pt).toBeTruthy();
    });
  });

  describe('ES — ERR-812', () => {
    const es = loadMorphSync('es');

    it('mejor→bueno (adj), hecha/hechos→hacer, dicha→decir, venida→venir, no "he amado"', () => {
      expect(es.analyze('mejor')?.lemma).toBe('bueno');
      expect(es.analyze('mejor')?.kindId).toBe('adjective');
      expect(es.analyze('hecha')?.lemma).toBe('hacer');
      expect(es.analyze('hecha')?.kindId).toBe('verb-irregular');
      expect(es.analyze('hechos')?.lemma).toBe('hacer');
      expect(es.analyze('hechos')?.kindId).toBe('verb-irregular');
      expect(es.analyze('dicha')?.lemma).toBe('decir');
      expect(es.analyze('dicha')?.kindId).toBe('verb-irregular');
      expect(es.analyze('venida')?.lemma).toBe('venir');
      expect(es.analyze('venida')?.kindId).toBe('verb-irregular');
      expect((esIrreg as Record<string, { notes: string[] }>).haber.notes.join(' ')).not.toContain('he amado');
    });
  });

  describe('IT — ERR-816', () => {
    const itAdapter = loadMorphSync('it');

    it('possiamo/poteste→potere and diceste→dire as verb-irregular', () => {
      expect(itAdapter.analyze('possiamo')?.lemma).toBe('potere');
      expect(itAdapter.analyze('possiamo')?.kindId).toBe('verb-irregular');
      expect(itAdapter.analyze('poteste')?.lemma).toBe('potere');
      expect(itAdapter.analyze('poteste')?.kindId).toBe('verb-irregular');
      expect(itAdapter.analyze('diceste')?.lemma).toBe('dire');
      expect(itAdapter.analyze('diceste')?.kindId).toBe('verb-irregular');
    });
  });

  describe('EN — ERR-693, ZH — ERR-749, JA — ERR-806', () => {
    it('analyzeEnglishWord("going to") is defined', () => {
      const r = analyzeEnglishWord('going to');
      expect(r).toBeTruthy();
      expect(r?.lemma).toBe('go');
    });

    it('ZH 在 includes 介詞 preposition reference table', () => {
      const direct = analyzeChineseWord('在');
      expect(direct?.tables.map((t) => t.caption).join(' ')).toContain('介詞');
      const adapted = loadMorphSync('zh').analyze('在');
      expect(adapted?.tables.map((t) => t.caption).join(' ')).toContain('介詞');
    });

    it('JA を returns particle info', () => {
      const wo = analyzeJapaneseWord('を');
      expect(wo?.kind).toBe('particle');
      expect(wo?.notes.join(' ')).toContain('objeto direto');
    });
  });
});
