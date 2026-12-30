import { applyDataOverlay } from '../dataOverlay';
import { loadMorphSync } from './adaptersSync';
import { describe, expect, it } from 'bun:test';
import { loadMorph } from './adapters';
import { dictCandidates } from './dictCandidates';
import { lemmaGloss } from './gloss/glossLookup';
import { priorityLemmaGloss } from './gloss/priorityGloss';
import { staticGloss, hasPriorityGloss } from './gloss/curatedGlosses';
import { RAW } from './gloss/glossTable';
import { cleanGloss, correctedPos } from './resolve';
import { filterVerbHomographForms } from '../grammar/forms';
import { buildGrammarViewModel } from '../grammar/viewModel';

describe('QA Consolidado 2026-12-04 — correções no motor scriptorium-grammar', () => {
  it('1.5 AR إِسْلام gera candidatos sem harakat e sem hamza para busca lexical', () => {
    const cands = dictCandidates('ar', 'إِسْلام');
    expect(cands).toContain('إِسْلام');
    expect(cands).toContain('إسلام');
    expect(cands).toContain('اسلام');
    expect(lemmaGloss('ar', 'إِسْلام', 'pt')).toContain('submissão');
  });

  it('2.1 AR ذهب tem glosas distintas por pessoa/voz/tempo e usa hamzat al-wasl', async () => {
    const ar = await loadMorph('ar');
    const a = ar.analyze('ذهب', undefined, 'pt')!;
    expect(a.kindId).toBe('verb');
    const impTable = a.tables.find((t) => t.caption.includes('Imperativo'))!;
    expect(impTable.rows[0][1]).toBe('اِذْهَبْ');
    expect(priorityLemmaGloss('ar', 'ذَهَبْتُ', 'ذَهَبْتُ', 'pt')).toContain('eu fui');
    expect(priorityLemmaGloss('ar', 'ذَهَبْتَ', 'ذَهَبْتَ', 'pt')).toContain('tu foste (m)');
    expect(priorityLemmaGloss('ar', 'ذَهَبْتِ', 'ذَهَبْتِ', 'pt')).toContain('tu foste (f)');
    expect(priorityLemmaGloss('ar', 'ذَهَبَتْ', 'ذَهَبَتْ', 'pt')).toContain('ela foi');
    expect(priorityLemmaGloss('ar', 'أَذْهَبُ', 'أَذْهَبُ', 'pt')).toContain('eu vou');
    expect(priorityLemmaGloss('ar', 'يَذْهَبُ', 'يَذْهَبُ', 'pt')).toContain('ele vai');
    expect(priorityLemmaGloss('ar', 'اِذْهَبْ', 'اِذْهَبْ', 'pt')).toContain('vai!');
  });

  it('2.2 GRC γεννάω e verbos gregos não geram formas com acento duplo', async () => {
    const grc = await loadMorph('grc');
    const ACCENT_RE = /[\u0300\u0301\u0342]/g;
    for (const lemma of ['γεννάω', 'ἀγαπάω', 'ποιέω', 'λύω', 'πιστεύω', 'γίνομαι', 'ἔρχομαι', 'λέγω']) {
      const a = grc.analyze(lemma, undefined, 'pt')!;
      for (const t of a.tables) {
        for (const row of t.rows) {
          // A célula pode trazer variantes ("ἐλθέτωσαν / ἐλθόντων"): cada forma tem um acento.
          for (const cell of row.slice(1).flatMap((c) => c.split(' / '))) {
            const accents = (cell.normalize('NFD').match(ACCENT_RE) ?? []).length;
            expect(accents).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });

  it('2.3 ES amar/amo filtra homógrafo nominal predominante em filterVerbHomographForms', () => {
    const kept = filterVerbHomographForms(['amar', 'amo', 'amas', 'ama'], 'amar', true, (form) => {
      if (form === 'amo') {
        return { pos: 'NOUN / VERB', pos_counts: { NOUN: 45, VERB: 3 }, root: 'amo; amar' };
      }
      return { pos: 'VERB', pos_counts: { VERB: 20 }, root: 'amar' };
    });
    expect(kept).not.toContain('amo');
    expect(kept).toContain('amar');
    expect(kept).toContain('amas');
    expect(priorityLemmaGloss('es', 'amamos', 'amamos', 'pt')).toContain('presente');
  });

  it('2.4 HEB כתב separa Pa’al de Nif’al sem cruzar glosas por remoção de niqqud', () => {
    expect(priorityLemmaGloss('heb', 'כִּתְבוּ', 'כִּתְבוּ', 'pt')).toBe('escrevei!');
    expect(staticGloss('heb', 'כִּתְבוּ', 'pt')).toBe('escrevei!');
    expect(priorityLemmaGloss('heb', 'נִכְתַּב', 'נִכְתַּב', 'pt')).toBe('foi escrito');
    expect(staticGloss('heb', 'נִכְתַּב', 'pt')).toBe('foi escrito');
    expect(priorityLemmaGloss('heb', 'יִכָּתֵב', 'יִכָּתֵב', 'pt')).toContain('será escrito');
    expect(staticGloss('heb', 'יִכָּתֵב', 'pt')).toContain('será escrito');
    expect(priorityLemmaGloss('heb', 'נִכָּתֵב', 'נִכָּתֵב', 'pt')).toContain('seremos escritos');
    // Formas vocalizadas de outros binyanim não herdam glosas vocalizadas de Pa'al/Nif'al
    expect(priorityLemmaGloss('heb', 'יְכַתֵּב', 'יְכַתֵּב', 'pt')).toBeNull();
    expect(priorityLemmaGloss('heb', 'הִכְתִּב', 'הִכְתִּב', 'pt')).toBeNull();
  });

  it('2.5 KO 이다 sem asteriscos literais e 말 prioriza Substantivo sobre Verbo', async () => {
    const ko = await loadMorph('ko');
    const ida = ko.analyze('이다', undefined, 'pt')!;
    expect(ida.notes.join(' ')).not.toContain('*');
    for (const t of ida.tables) {
      expect(t.note ?? '').not.toContain('*');
    }
    expect(correctedPos('ko', '말')).toBe('NOUN');
    const mal = ko.analyze('말', undefined, 'pt')!;
    const vm = buildGrammarViewModel({
      tab: 'ko',
      lemma: '말',
      analysis: mal,
      initialPosCounts: { VERB: 10, NOUN: 3 },
      selectedPos: null,
      manualKlass: null,
      appLang: 'pt',
      properLabel: 'Nome próprio',
      trText: (s) => s,
    });
    expect(vm.activeClass).toBe('noun');
    expect(vm.posChips.every((c) => c.wordClass !== 'verb')).toBe(true);
  });

  it('2.6 JA partículas や e ね têm glosas curadas de partícula (sem flecha/raiz)', () => {
    expect(priorityLemmaGloss('ja', 'や', 'や', 'pt')).toContain('partícula');
    expect(priorityLemmaGloss('ja', 'ね', 'ね', 'pt')).toContain('partícula');
    expect(staticGloss('ja', 'や', 'pt')).toContain('partícula');
    expect(staticGloss('ja', 'ね', 'pt')).toContain('partícula');
    expect(hasPriorityGloss('ja', 'や')).toBe(true);
    expect(hasPriorityGloss('ja', 'ね')).toBe(true);
  });

  it('2.8 PT amar e demais verbetes PT não são descartados como tautologia por cleanGloss', () => {
    const amarGloss = lemmaGloss('pt', 'amar', 'pt');
    expect(amarGloss).toBeTruthy();
    expect(cleanGloss('amar', amarGloss, { studyLang: 'pt', targetLang: 'pt' })).toBe(amarGloss);
    for (const [k, v] of Object.entries(RAW.pt)) {
      expect(cleanGloss(k, v.pt, { studyLang: 'pt', targetLang: 'pt' })).not.toBeNull();
    }
  });

  it('3.1–3.7 glosas curadas cobrem فَكَانَ, לֵוִי, גֹּמֶא, 들었더니, ἦν e terra.', () => {
    expect(staticGloss('ar', 'فَكَانَ', 'en')).toBe('and it was / and there was');
    expect(staticGloss('heb', 'לֵוִי', 'en')).toBe('Levi; Levite');
    expect(staticGloss('heb', 'גֹּמֶא', 'en')).toBe('papyrus; bulrush');
    expect(priorityLemmaGloss('heb', 'גֹּמֶא', 'גֹּמֶא', 'en')).toBe('papyrus; bulrush');
    expect(staticGloss('ko', '들었더니', 'en')).toBe('heard; listened');
    expect(staticGloss('grc', 'ἦν', 'en')).toContain('was');
    expect(staticGloss('pt', 'terra.', 'en')).toBe('earth / land');
    expect(priorityLemmaGloss('pt', 'terra.', 'terra.', 'en')).toBe('earth / land');
  });

  it('EXTRA 1: substantivos e adjetivos gregos não geram acentos duplos em -ῶν', async () => {
    const grc = await loadMorph('grc');
    const ACCENT_RE = /[\u0300\u0301\u0342]/g;
    for (const lemma of ['ἀλήθεια', 'ἅγιος', 'ἀδικία', 'ἄγγελος', 'ᾅδης', 'αἰτία', 'ἄδικος']) {
      const a = grc.analyze(lemma, undefined, 'pt')!;
      for (const t of a.tables) {
        for (const row of t.rows) {
          // A célula pode trazer variantes ("ἐλθέτωσαν / ἐλθόντων"): cada forma tem um acento.
          for (const cell of row.slice(1).flatMap((c) => c.split(' / '))) {
            const accents = (cell.normalize('NFD').match(ACCENT_RE) ?? []).length;
            expect(accents).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });

  it('EXTRA 2–3: it/olocausto é NOUN e fr/créa dispara priorityLemmaGloss', () => {
    expect(correctedPos('it', 'olocausto')).toBe('NOUN');
    expect(priorityLemmaGloss('fr', 'créa', 'créa', 'pt')).toBe('criou');
    expect(priorityLemmaGloss('fr', 'créa', 'créa', 'en')).toBe('created');
  });

  it('EXTRA 4: RAW.en não contém glosas tautológicas descartadas por cleanGloss', () => {
    for (const [k, v] of Object.entries(RAW.en)) {
      expect(cleanGloss(k, v.en, { studyLang: 'en', targetLang: 'en' })).not.toBeNull();
    }
  });

  it('PACOTE 1: adapters.ts e adaptersSync.ts têm paridade e dataOverlay atualiza priority-gloss', async () => {
    const lazyGrc = await loadMorph('grc');
    const syncGrc = loadMorphSync('grc');
    expect(lazyGrc.analyze('λόγος')?.lemma).toBe(syncGrc.analyze('λόγος')?.lemma);
    // LRU cache hit devolve a mesma referência
    expect(syncGrc.analyze('λόγος')).toBe(syncGrc.analyze('λόγος'));
    const applied = applyDataOverlay({
      'priority-gloss': { pt: { teste_ota_chave: { pt: 'glosa ota', en: 'ota gloss' } } },
    });
    expect(applied).toContain('priority-gloss');
    expect(priorityLemmaGloss('pt', 'teste_ota_chave', '', 'pt')).toBe('glosa ota');
  });

  it('PACOTE 2: correções linguísticas nos motores (JA, RU, HEB, AR, LA, EN, PT/ES/FR/IT, DE, ID)', async () => {
    const ja = await loadMorph('ja');
    expect(ja.analyze('行く')?.tables[0].rows[1][1]).toBe('行った');
    expect(ja.analyze('いい')?.tables[0].rows[1][1]).toBe('よかった');

    const ru = await loadMorph('ru');
    expect(ru.analyze('дети')?.kindId).toBe('noun');
    expect(ru.analyze('человек')?.tables[0].rows[0][2]).toBe('люди');

    const heb = await loadMorph('heb');
    expect(heb.analyze('הלך')?.kindId).toBe('verb');
    expect(heb.analyze('נתן')?.kindId).toBe('verb');

    const ar = await loadMorph('ar');
    expect(ar.analyze('كان')?.tables[0].rows[0][6].normalize('NFC')).toBe('كُنَّا'.normalize('NFC'));
    expect(ar.analyze('كان')?.tables[0].rows[0][10].normalize('NFC')).toBe('كُنَّ'.normalize('NFC'));

    const la = await loadMorph('la');
    expect(la.analyze('fero')?.kindId).toBe('verb-irregular');
    expect(la.analyze('rex')?.tables[0].rows[1][1]).toBe('regis');
    expect(la.analyze('corpus')?.tables[0].rows[0][2]).toBe('corpora');

    const en = await loadMorph('en');
    expect(en.analyze('knives')?.lemma).toBe('knife');
    expect(en.analyze('knives')?.kindId).toBe('noun');
    expect(en.analyze('better')?.lemma).toBe('good');

    const pt = await loadMorph('pt');
    expect(pt.analyze('fui')?.kindId).toBe('verb-irregular');
    expect(pt.analyze('fizeram')?.lemma).toBe('fazer');

    const es = await loadMorph('es');
    expect(es.analyze('dijo')?.lemma).toBe('decir');
    expect(es.analyze('corazón')?.tables[0].rows[1][1]).toBe('corazones');

    const fr = await loadMorph('fr');
    expect(fr.analyze('vint')?.lemma).toBe('venir');

    const itm = await loadMorph('it');
    expect(itm.analyze('disse')?.lemma).toBe('dire');
    expect(itm.analyze('uomini')?.lemma).toBe('uomo');

    const de = await loadMorph('de');
    expect(de.analyze('ging')?.lemma).toBe('gehen');
    expect(de.analyze('Männer')?.lemma).toBe('Mann');

    const id = await loadMorph('id');
    expect(id.analyze('mengerti')?.lemma).toBe('mengerti');
    expect(id.analyze('memperhatikan')?.lemma).toBe('memperhatikan');
  });
});

// ZERO_UNKNOWN_CORPUS_TEST — Poda em reverse.ts, 3ª declinação (grc/la) e 0 unknown no corpus
describe('Poda em reverse.ts, 3ª declinação (grc/la) e zero unknown no corpus', () => {
  it('poda candidatos fonotaticamente impossíveis em la e ru', async () => {
    const { reverseCandidates } = await import('./reverse');
    const laCands = reverseCandidates('la', 'loqui');
    expect(laCands).not.toContain('loquiare');
    expect(laCands).not.toContain('loquiire');
    const ruCands = reverseCandidates('ru', 'сказал');
    expect(ruCands).not.toContain('сказаать');
    expect(ruCands).not.toContain('сказаить');
  });

  it('declina temas da 3ª declinação em grego (-ις/-ίς e αἴξ) e latim (uxor/veritas/lumen)', async () => {
    const grc = loadMorphSync('grc');
    for (const w of ['αἵρεσις', 'αἴσθησις', 'ἀκρίς', 'αἰχμαλωτίς', 'αἴξ']) {
      const r = grc.analyze(w);
      expect(r?.kindId, `grc:${w}`).toBe('noun');
      expect((r?.tables.length ?? 0) > 0, `grc:${w} tables`).toBe(true);
    }
    const la = loadMorphSync('la');
    for (const w of ['uxor', 'veritas', 'lumen', 'patris', 'filii']) {
      const r = la.analyze(w);
      expect(r?.kindId, `la:${w}`).toBe('noun');
      expect((r?.tables.length ?? 0) > 0, `la:${w} tables`).toBe(true);
    }
  });

  it('atinge 0 unknown e 0 null em todas as 15 línguas de engines-corpus.json', async () => {
    const corpus = (await import('./__fixtures__/engines-corpus.json')).default;
    for (const [lang, words] of Object.entries(corpus)) {
      const adapter = loadMorphSync(lang as LangTab);
      const unknowns: string[] = [];
      for (const w of words as string[]) {
        const res = adapter.analyze(w);
        if (!res || res.kindId === 'unknown') unknowns.push(w);
      }
      expect(unknowns, `${lang} ainda tem unknown`).toEqual([]);
    }
  });
});

// TABLE_CORRECTNESS_CORPUS_TEST — Corretude estrutural, completude e i18n das tabelas
describe('Corretude das tabelas nos 15 idiomas', () => {
  it('nenhuma forma do corpus retorna tabela vazia, "Forma não analisada", erro estrutural ou legenda EN sem tradução', async () => {
    const corpus = (await import('./__fixtures__/engines-corpus.json')).default;
    const { trCaption } = await import('./table-i18n');
    const empty: string[] = [];
    const formaNao: string[] = [];
    const badStruct: string[] = [];
    const untranslated: string[] = [];
    // Nomes próprios sem flexão (ex.: Deus em árabe) legitimamente não têm tabela.
    const SEM_TABELA = new Set(['ar:الله']);
    for (const [lang, words] of Object.entries(corpus)) {
      const adapter = loadMorphSync(lang as LangTab);
      for (const w of words as string[]) {
        const res = adapter.analyze(w);
        if (!res || res.tables.length === 0) {
          if (SEM_TABELA.has(`${lang}:${w}`)) continue;
          empty.push(`${lang}:${w}`);
          continue;
        }
        for (const tab of res.tables) {
          if (tab.caption === 'Forma não analisada') formaNao.push(`${lang}:${w}`);
          if (tab.caption) {
            const enC = trCaption(tab.caption, 'en');
            if (
              enC === tab.caption &&
              /[ãõçéêáàóôúí]|Palavra|Substantivo|Verbo|Adjetivo|Pronome|Partícula|Preposição|Conjunção|Advérbio|Declinação|Conjugação|Forma não|Demonstrativpronomen/i.test(
                tab.caption,
              )
            ) {
              untranslated.push(`${lang}:${tab.caption}`);
            }
          }
          for (const row of tab.rows) {
            if (tab.head.length && row.length !== tab.head.length) {
              badStruct.push(`${lang}:${w}:${tab.caption}`);
            }
          }
        }
      }
    }
    expect(empty).toEqual([]);
    expect(formaNao).toEqual([]);
    expect(badStruct).toEqual([]);
    expect(untranslated).toEqual([]);
  });
});

describe('ERR-51 — falsos positivos verbais (substantivos comuns classificados como verbo)', () => {
  it('EN thing/things são substantivo, não verbo (exceção nominal antes da flexão -ing/-s)', () => {
    const en = loadMorphSync('en');
    expect(en.analyze('thing')?.kindId).toBe('noun');
    expect(en.analyze('thing')?.lemma).toBe('thing');
    expect(en.analyze('things')?.kindId).toBe('noun');
    expect(en.analyze('things')?.lemma).toBe('thing');
    // Ambiguidade legítima preservada: work/love continuam aceitando leitura verbal.
    expect(en.analyze('work')?.kindId).toBe('verb');
    expect(en.analyze('love')?.kindId).toBe('verb');
  });
  it('RU мать/дочь são substantivo, não verbo (exceção nominal antes do infinitivo -ать)', () => {
    const ru = loadMorphSync('ru');
    expect(ru.analyze('мать')?.kindId).toBe('noun');
    expect(ru.analyze('дочь')?.kindId).toBe('noun');
    expect(ru.analyze('рука')?.kindId).toBe('noun');
  });
  it('FR titre/oeuvre são substantivo, não verbo (exceção nominal -re)', () => {
    const fr = loadMorphSync('fr');
    expect(fr.analyze('titre')?.kindId).toBe('noun');
    expect(fr.analyze('oeuvre')?.kindId).toBe('noun');
    expect(fr.analyze('père')?.kindId).toBe('noun');
  });
});

describe('ERR-44 — Deus é substantivo/nome próprio, nunca verbo', () => {
  it('ES dios/Dios e AR الله são substantivo (não caem em paradigma verbal)', () => {
    const es = loadMorphSync('es');
    expect(es.analyze('dios')?.kindId).toBe('noun');
    expect(es.analyze('Dios')?.kindId).toBe('noun');
    const ar = loadMorphSync('ar');
    expect(ar.analyze('الله')?.kindId).toBe('noun');
    // ERR-216: tabela de casos (nominativo/genitivo/acusativo), nunca paradigma verbal.
    expect(ar.analyze('الله')?.tables.map((t) => t.caption)).toEqual(['Casos — اللهُ (Allāh, Deus)']);
  });
});

describe('ERR-61 — conjugação italiana (somente este subproblema)', () => {
  it('IT amare: presente do indicativo começa em "amo" (não "amino")', () => {
    const it = loadMorphSync('it');
    const pres = it.analyze('amare')?.tables.find((t) => t.caption.startsWith('Presente —'))!;
    expect(pres.rows[0].slice(1)).toEqual(['amo', 'ami', 'ama', 'amiamo', 'amate', 'amano']);
  });
});
