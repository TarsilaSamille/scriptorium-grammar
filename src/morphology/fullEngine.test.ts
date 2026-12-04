// Suíte de validação das 5 frentes do motor morfológico completo:
// 1) Parsing morfológico da ocorrência exata + reverso nos 15 idiomas (incl. ja/ko/zh)
// 2) Morfofonologia generativa / ampliada (heb, ara, grc, lat, deu, rus, kor, spa)
// 3) Desambiguação contextual de homógrafos
// 4) Paridade de i18n (pt/en/es) e regência nos 15 idiomas (incl. ja/ko/zh)
// 5) Benchmark multi-gênero (AT + NT + Salmos + Epístolas)

import { describe, expect, it } from 'bun:test';
import { loadMorphSync, type LangTab } from './adaptersSync';
import { parseMorphOccurrence } from './parseOccurrence';
import { disambiguatePosInContext, analyzeInContext } from './contextDisambiguate';
import { reverseCandidates } from './reverse';
import { lemmaGovern } from './government';
import { trCaption, trExtra, trText } from './table-i18n';
import { ScriptoriumGrammar } from '../runtime/bundleEntry';

describe('Frente 1 — Parsing de ocorrência exata e reverso nos 15 idiomas', () => {
  it('extrai cartão estruturado de ocorrência em pt, en e es', () => {
    const grcPt = parseMorphOccurrence('grc', 'αὐτοῦ', undefined, 'pt');
    expect(grcPt).not.toBeNull();
    expect(grcPt?.lemma).toBe('αὐτός');
    expect(grcPt?.matches.length).toBeGreaterThan(0);
    expect(grcPt?.summary).toContain('αὐτός');

    const grcEn = parseMorphOccurrence('grc', 'αὐτοῦ', undefined, 'en');
    expect(grcEn?.summary).toContain('lemma αὐτός');

    const grcEs = parseMorphOccurrence('grc', 'αὐτοῦ', undefined, 'es');
    expect(grcEs?.summary).toContain('lema αὐτός');

    // Bridge QuickJS para Mobile
    const mobileJson = ScriptoriumGrammar.parseOccurrence('grc', 'αὐτοῦ', 'es');
    const parsed = JSON.parse(mobileJson);
    expect(parsed.lemma).toBe('αὐτός');
    expect(parsed.summary).toContain('lema αὐτός');
  });

  it('cobre busca reversa nos 15 idiomas, incluindo ja, ko e zh', () => {
    expect(reverseCandidates('ja', '信じました')).toContain('信じる');
    expect(reverseCandidates('ja', '書きました')).toContain('書く');
    expect(reverseCandidates('ko', '하나님이')).toContain('하나님');
    expect(reverseCandidates('ko', '사랑했습니다')).toContain('사랑하다');
    expect(reverseCandidates('zh', '說了')).toContain('說');
    expect(reverseCandidates('zh', '我們')).toContain('我');
  });
});

describe('Frente 2 — Morfofonologia ampliada nos motores', () => {
  it('heb: raízes ocas (ע״ו) e pe-nun (פ״נ) geram formas corretas em Pa’al/Nif’al/Hif’il', () => {
    const heb = loadMorphSync('heb');
    const qam = heb.analyze('קום');
    expect(qam?.kindId).toBe('verb');
    const qalRows = qam?.tables[0]?.rows.flat().join(' ') ?? '';
    expect(qalRows).toContain('קָם');

    const nfl = heb.analyze('נפל');
    expect(nfl?.kindId).toBe('verb');
    const allCells = nfl?.tables.flatMap((t) => t.rows.flat()).join(' ') ?? '';
    expect(allCells).toContain('הִפִּיל');
  });

  it('grc e lat: aoristo 2º NT, 3ª declinação bíblica e perfeitos da 3ª conjugação', () => {
    const grc = loadMorphSync('grc');
    expect(grc.analyze('εἶπεν')?.lemma).toBe('λέγω');
    expect(grc.analyze('ἦλθεν')?.lemma).toBe('ἔρχομαι');
    expect(grc.analyze('εἶδον')?.lemma).toBe('ὁράω');

    const la = loadMorphSync('la');
    expect(la.analyze('crux')?.tables[0]?.rows.flat()).toContain('crucis');
    expect(la.analyze('tempus')?.tables[0]?.rows.flat()).toContain('temporis');
    expect(la.analyze('dixit')?.lemma).toBe('dicere');
    expect(la.analyze('misit')?.lemma).toBe('mittere');
  });

  it('de, ru, ko, es, ar: fortes, alternâncias consonantais, irregulares, ditongos e plurais quebrados', () => {
    const de = loadMorphSync('de');
    expect(de.analyze('sprach')?.lemma).toBe('sprechen');
    expect(de.analyze('geschrieben')?.lemma).toBe('schreiben');

    const ru = loadMorphSync('ru');
    expect(ru.analyze('вижу')?.lemma).toBe('видеть');
    expect(ru.analyze('люблю')?.lemma).toBe('любить');

    const ko = loadMorphSync('ko');
    expect(ko.analyze('들어요')?.lemma).toBe('듣다');
    expect(ko.analyze('도와요')?.lemma).toBe('돕다');
    expect(ko.analyze('불러요')?.lemma).toBe('부르다');

    const es = loadMorphSync('es');
    expect(es.analyze('pienso')?.lemma).toBe('pensar');
    expect(es.analyze('vuelvo')?.lemma).toBe('volver');
    expect(es.analyze('pido')?.lemma).toBe('pedir');

    const ar = loadMorphSync('ar');
    expect(ar.analyze('قلوب')?.kindId).toBe('noun');
    expect(ar.analyze('أنبياء')?.kindId).toBe('noun');
  });
});

describe('Frente 3 — Desambiguação contextual de homógrafos', () => {
  it('distingue homógrafos pelo token anterior ou partícula seguinte', () => {
    expect(disambiguatePosInContext('es', ['el', 'amo', 'habló'], 1).posHint).toBe('noun');
    expect(disambiguatePosInContext('es', ['yo', 'amo', 'a', 'Dios'], 1).posHint).toBe('verb');
    expect(disambiguatePosInContext('en', ['the', 'light', 'shines'], 1).posHint).toBe('noun');
    expect(disambiguatePosInContext('en', ['they', 'will', 'light', 'the', 'lamp'], 2).posHint).toBe('verb');
    expect(disambiguatePosInContext('ja', ['神', 'が', '創造'], 0).posHint).toBe('noun');
    expect(disambiguatePosInContext('ko', ['빛', '이', '있으라'], 0).posHint).toBe('noun');

    const ctxNoun = analyzeInContext('en', ['the', 'light'], 1);
    expect(ctxNoun.context.posHint).toBe('noun');
    expect(ctxNoun.analysis?.kindId).toBe('noun');

    // Bridge QuickJS
    const bridgeCtx = JSON.parse(
      ScriptoriumGrammar.disambiguatePosInContext('es', JSON.stringify(['el', 'amo']), 1),
    );
    expect(bridgeCtx.posHint).toBe('noun');
  });
});

describe('Frente 4 — Paridade de i18n (es) e regência nos 15 idiomas', () => {
  it('traduz legendas, textos estruturais e extra para espanhol (es)', () => {
    expect(trText('Substantivo', 'es')).toBe('Sustantivo');
    expect(trText('Advérbio', 'es')).toBe('Adverbio');
    expect(trCaption('3ª declinação — αἰών (tema αἰων-)', 'es')).toBe(
      '3ª declinación — αἰών (raíz αἰων-)',
    );
    expect(trCaption('Verbo IV forma (أَفْعَلَ) — raiz ضوء', 'es')).toBe(
      'Verbo forma IV (أَفْعَلَ) — raíz ضوء',
    );
    expect(trExtra('raiz: كتب', 'es')).toBe('raíz: كتب');
  });

  it('cobre regência verbal em todos os 15 idiomas, incluindo ja, ko e zh', () => {
    const samples: Record<LangTab, string> = {
      grc: 'πιστευω', heb: 'שמע', de: 'glauben', la: 'credere', es: 'creer',
      fr: 'croire', it: 'credere', pt: 'crer', ru: 'верить', ar: 'آمن',
      en: 'believe', id: 'percaya', zh: '信', ja: '信じる', ko: '믿다',
    };
    for (const [lang, lemma] of Object.entries(samples)) {
      expect(lemmaGovern(lang, lemma, 'pt'), `${lang}/${lemma} pt`).not.toBeNull();
      expect(lemmaGovern(lang, lemma, 'en'), `${lang}/${lemma} en`).not.toBeNull();
    }
  });
});

// BLOCO_2_HEB_ES_NOTES — yiqtol/imperativo/particípio fracos em heb + notas em es
describe('Bloco 2 — heb fracos completos e notas pedagógicas em espanhol', () => {
  it('heb: gera yiqtol, imperativo e particípio corretos para ע״ו, פ״נ e ל״ה', () => {
    const heb = loadMorphSync('heb');
    const qamCells = heb.analyze('קום')?.tables.flatMap((tb) => tb.rows.flat()).join(' ') ?? '';
    expect(qamCells).toContain('יָקוּם');
    expect(qamCells).toContain('קוּם');
    expect(qamCells).toContain('מֵקִים');

    const nflCells = (heb.analyze('נפל')?.tables.flatMap((tb) => tb.rows.flat()).join(' ') ?? '').normalize('NFC');
    expect(nflCells).toContain('יִפֹּל'.normalize('NFC'));
    expect(nflCells).toContain('מַפִּיל');

    const bnhCells = heb.analyze('בנה', { posHint: 'verb' })?.tables.flatMap((tb) => tb.rows.flat()).join(' ') ?? '';
    expect(bnhCells).toContain('בּוֹנֶה');
    expect(bnhCells).toContain('בּוֹנִים');
  });

  it('table-i18n: traduz notas pedagógicas longas para espanhol (es)', () => {
    expect(trText('O verbo mais irregular do inglês.', 'es')).toBe('El verbo más irregular del inglés.');
    expect(trText('Nome próprio indeclinável.', 'es')).toBe('Nombre propio indeclinable.');
    expect(trText('Substantivo invariável em japonês.', 'es')).toBe('Sustantivo invariable en japonés.');
  });
});

// AR_WEAK_DERIVED_II_X — formas derivadas II–X de raízes fracas (أجوف e ناقص)
describe('Árabe — formas derivadas II–X de verbos fracos', () => {
  it('conjuga côncavos (أقام / استقام / اختار) e defectivos (صلّى / نادى / اشترى) sem molde regular quebrado', () => {
    const ar = loadMorphSync('ar');
    const aqama = ar.analyze('أَقَامَ')?.tables.flatMap((tb) => tb.rows.flat()).join(' ') ?? '';
    expect(aqama).toContain('أَقَامَ');
    expect(aqama).toContain('يُقِيمُ');
    expect(aqama).toContain('إِقَامَة');

    const istaqama = ar.analyze('اِسْتَقَامَ')?.tables.flatMap((tb) => tb.rows.flat()).join(' ') ?? '';
    expect(istaqama).toContain('يَسْتَقِيمُ');
    expect(istaqama).toContain('اِسْتِقَامَة');

    const ikhtara = ar.analyze('اِخْتَارَ')?.tables.flatMap((tb) => tb.rows.flat()).join(' ') ?? '';
    expect(ikhtara).toContain('يَخْتَارُ');
    expect(ikhtara).toContain('اِخْتِيَار');

    const salla = (ar.analyze('صَلَّى')?.tables.flatMap((tb) => tb.rows.flat()).join(' ') ?? '').normalize('NFC');
    expect(salla).toContain('صَلَّى'.normalize('NFC'));
    expect(salla).toContain('يُصَلِّي'.normalize('NFC'));

    const ishtara = ar.analyze('اِشْتَرَى')?.tables.flatMap((tb) => tb.rows.flat()).join(' ') ?? '';
    expect(ishtara).toContain('يَشْتَرِي');
    expect(ishtara).toContain('اِشْتِرَاء');
  });
});

// STRESS_4_POCKETS — KJV arcaicos (en), 3ª declinação irregular (grc), geminados (ar) e supletivos (la)
describe('Fechamento dos 4 casos raros de estresse', () => {
  it('resolve KJV arcaicos (en), 3ª declinação irregular (grc), geminados (ar) e supletivo tuli (la)', () => {
    const en = loadMorphSync('en');
    for (const w of ['wrought', 'slew', 'smote', 'forsook', 'beheld', 'shalt', 'wilt']) {
      const r = en.analyze(w);
      expect(r?.kindId, `en:${w}`).not.toBe('unknown');
      expect((r?.tables.length ?? 0) > 0, `en:${w}`).toBe(true);
    }
    const grc = loadMorphSync('grc');
    for (const w of ['ὕδωρ', 'ἀνήρ', 'χείρ', 'σάρξ', 'νύξ']) {
      const r = grc.analyze(w);
      expect(r?.kindId, `grc:${w}`).toBe('noun');
      expect((r?.tables.length ?? 0) > 0, `grc:${w}`).toBe(true);
    }
    const ar = loadMorphSync('ar');
    const madda = ar.analyze('مَدَّ');
    expect(madda?.kindId).toBe('verb');
    expect((madda?.tables.length ?? 0) > 0).toBe(true);

    const la = loadMorphSync('la');
    const tuli = la.analyze('tuli');
    expect(tuli?.lemma).toBe('fero');
    expect((tuli?.tables.length ?? 0) > 0).toBe(true);
  });
});

// NIGHTMARE_5_SYSTEMIC_FIXES — falsos positivos revelados na bateria pesadelo
describe('Correção dos 5 falsos positivos sistêmicos (bateria pesadelo)', () => {
  it('grc: aoristos passivos em -θη, particípios -μενος, ὤν e εἰδώς resolvem como verbo', () => {
    const grc = loadMorphSync('grc');
    expect(grc.analyze('ἐσταυρώθη')?.lemma).toBe('σταυρόω');
    expect(grc.analyze('ἠγέρθη')?.lemma).toBe('ἐγείρω');
    expect(grc.analyze('ἀπεκρίθη')?.lemma).toBe('ἀποκρίνομαι');
    expect(grc.analyze('δυνάμενος')?.lemma).toBe('δύναμαι');
    expect(grc.analyze('προσευξάμενος')?.lemma).toBe('προσεύχομαι');
    expect(grc.analyze('ὤν')?.lemma).toBe('εἰμί');
    expect(grc.analyze('εἰδώς')?.lemma).toBe('οἶδα');
  });

  it('en, ar, la, heb: fled->flee, يَقُولُونَ->verb, مَكْتُوبٌ->adjective, respondit->respondere, הָלַכְתִּי->verb', () => {
    const en = loadMorphSync('en');
    expect(en.analyze('fled')?.lemma).toBe('flee');
    expect(en.analyze('forgiven')?.lemma).toBe('forgive');
    expect(en.analyze('hidden')?.lemma).toBe('hide');
    expect(en.analyze('dwelt')?.lemma).toBe('dwell');
    expect(en.analyze('wept')?.lemma).toBe('weep');

    const ar = loadMorphSync('ar');
    expect(ar.analyze('يَقُولُونَ')?.kindId.startsWith('verb')).toBe(true);
    expect(ar.analyze('مَكْتُوبٌ')?.kindId).toBe('adjective');

    const la = loadMorphSync('la');
    expect(la.analyze('respondit')?.kindId.startsWith('verb')).toBe(true);
    expect(la.analyze('resurrexit')?.lemma).toBe('resurgere');
    expect(la.analyze('dixisset')?.lemma).toBe('dicere');

    const heb = loadMorphSync('heb');
    expect(heb.analyze('הָלַכְתִּי')?.kindId).toBe('verb');
  });
});
