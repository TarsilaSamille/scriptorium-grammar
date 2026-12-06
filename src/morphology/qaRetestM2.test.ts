// Reteste do Módulo 2 (Gramática) — 14 achados de QA em 15 idiomas.
// Cada expectativa aqui trava uma correção que antes só existia na UI.

import { describe, expect, it } from 'bun:test';
import { loadMorph } from './adapters';
import { correctedPos } from './resolve';
import { generateForms } from '../grammar/forms';
import { lemmaGloss } from './gloss/glossLookup';
import { priorityLemmaGloss } from './gloss/priorityGloss';
import { closedItemCount } from './classTables';
import { buildLemmaOptions } from './morphologyLookup';

import curated from '../../data/curated-glosses.json';

describe('QA Módulo 2 · motor', () => {
  it('M2-BUG-03: imperfeito contrato de ἀγαπάω com acento próprio e sem ν móvel', async () => {
    const grc = await loadMorph('grc');
    const a = grc.analyze('ἀγαπάω');
    const impf = a?.tables.find((t) => /Imperfeito do indicativo/.test(t.caption));
    expect(impf?.rows[0]).toEqual([
      'ativo',
      'ἠγάπων', 'ἠγάπας', 'ἠγάπα', 'ἠγαπῶμεν', 'ἠγαπᾶτε', 'ἠγάπων',
    ]);
    expect(impf?.rows[1]).toEqual([
      'médio-passivo',
      'ἠγαπώμην', 'ἠγαπῶ', 'ἠγαπᾶτο', 'ἠγαπώμεθα', 'ἠγαπᾶσθε', 'ἠγαπῶντο',
    ]);
    expect(impf?.rows.flat().join(' ')).not.toMatch(/ἠγαπά\(ν\)|ἠγαπωμέν|ἠγαπατέ/);

    const phileoImpf = grc.analyze('φιλέω')?.tables.find((t) => /Imperfeito do indicativo/.test(t.caption));
    expect(phileoImpf?.rows[1]?.[2]).toBe('ἐφιλοῦ');
    const delooImpf = grc.analyze('δηλόω')?.tables.find((t) => /Imperfeito do indicativo/.test(t.caption));
    expect(delooImpf?.rows[1]?.[2]).toBe('ἐδηλοῦ');
  });

  it('M2-BUG-04: ἀγαπάω é verbo (não ADJ) mesmo com tag dominante errada', () => {
    expect(correctedPos('grc', 'ἀγαπάω')).toBe('VERB');
  });

  it('M2-BUG-02/12/13: coreano sem advérbio na desinência, nota dinâmica e 이다 partícula', async () => {
    const ko = await loadMorph('ko');
    const faith = ko.analyze('믿다');
    const verbRows = faith?.tables
      .filter((t) => /^Verbo —/.test(t.caption))
      .flatMap((t) => t.rows.flat());
    expect(verbRows).not.toContain('다');
    const forms = generateForms(ko, '믿다', 'pt', undefined, 'ko', 'verb');
    expect(forms).toContain('믿지');
    expect(forms).not.toContain('다');
    const love = ko.analyze('사랑하다');
    const note = love?.tables.find((t) => /Conjugação/.test(t.caption))?.note ?? '';
    expect(note).toContain('사랑하고');
    expect(note).not.toContain('창조하고');
    const copula = ko.analyze('이다');
    // Reteste v1.4.187: 이다 é CÓPULA/verbo, não partícula de caso.
    expect(copula?.kindId).toBe('verb');
    expect(copula?.tables.some((t) => /^Conjugação — 이다$/.test(t.caption))).toBe(true);
    expect(copula?.notes.join(' ')).toMatch(/cópula/);
    expect(closedItemCount('ko', 'particle')).toBe(30);
  });

  it('reteste: 믿다 tem conjugação e 이다 não é forma de partícula', async () => {
    const ko = await loadMorph('ko');
    const conj = ko.analyze('믿다')?.tables.find((t) => /^Conjugação — 믿다$/.test(t.caption));
    expect(conj?.rows).toContainEqual(['presente polido', '믿어요']);
    expect(conj?.rows).toContainEqual(['passado', '믿었다']);
    expect(conj?.rows).toContainEqual(['gerúndio', '믿고']);
    const forms = generateForms(ko, '믿다', 'pt', undefined, 'ko', 'verb');
    expect(forms).not.toContain('믿음');
  });

  it('M2-BUG-08: ko expõe lemmaOfForm e a busca troca o lema exibido', async () => {
    const ko = await loadMorph('ko');
    expect(typeof ko.lemmaOfForm).toBe('function');
    expect(ko.lemmaOfForm!('말했다')).toContain('말하다');
    const opts = buildLemmaOptions(ko.analyze, 'ko', '말', ko.lemmaOfForm);
    expect(opts[0]?.lemma).toBe('말');
    expect(opts.some((o) => o.lemma !== '말' && /다$/.test(o.lemma))).toBe(false);
  });

  it('reteste: imperativo de верить é верь / верьте', async () => {
    const ru = await loadMorph('ru');
    const imp = ru.analyze('верить')?.tables.find((t) => /Imperativo · infinitivo/.test(t.caption));
    expect(imp?.rows.find((r) => r[0] === 'imperativo')?.[1]).toBe('верь / верьте');
    expect(ru.analyze('верьте')?.lemma).toBe('верить');
  });

  it('reteste: kasih não recebe graus de adjetivo', async () => {
    const id = await loadMorph('id');
    const a = id.analyze('kasih');
    expect(a?.tables.map((t) => t.caption).join(' ')).not.toMatch(/Adjetivo|lebih kasih|paling kasih/);
  });

  it.each([
    ['es', 'palabra'],
    ['fr', 'parole'],
    ['it', 'parola'],
    ['pt', 'palavra'],
  ])('reteste: %s/%s abre o substantivo, não um verbo inventado', async (lang, w) => {
    const m = await loadMorph(lang);
    const opts = buildLemmaOptions(m.analyze, lang, w, m.lemmaOfForm, { posHint: 'noun' });
    expect(opts.map((o) => o.lemma)).toEqual([w]);
  });

  it.each([
    ['es', 'palabra'],
    ['fr', 'parole'],
    ['it', 'parola'],
    ['pt', 'palavra'],
  ])('reteste M2-BUG-0%d: %s/%s sem posHint não retorna verbo inventado', async (lang, w) => {
    const m = await loadMorph(lang);
    const opts = buildLemmaOptions(m.analyze, lang, w, m.lemmaOfForm);
    expect(opts[0]?.lemma).toBe(w);
    const verbosInventados = opts.filter((o) =>
      /(palabrar|paroler|parolare|palavrar)$/i.test(o.lemma),
    );
    expect(verbosInventados).toEqual([]);
  });

  it('reteste: negativo JA nega todas as acepções', async () => {
    const ja = await loadMorph('ja');
    const t = ja.analyze('信じる')?.tables.find((x) => /Presente · passado/.test(x.caption));
    expect(t?.rows.find((r) => r[0] === 'negativo')?.[3]).toBe('não crer; não acreditar');
    expect(t?.rows.find((r) => r[0] === 'polido negativo')?.[3]).toBe(
      'não crer; não acreditar (polido)',
    );
  });

  it('M2-BUG-07: tabela ichidan tem as mesmas 4 colunas dos outros verbos JA', async () => {
    const ja = await loadMorph('ja');
    const t = ja.analyze('信じる')?.tables.find((x) => /Presente · passado/.test(x.caption));
    expect(t?.head).toEqual(['categoria', 'forma', 'leitura', 'significado']);
    expect(t?.rows[0]).toEqual(['presente (dicionário)', '信じる', 'shinjiru', 'crer; acreditar']);
  });

  it('M2-BUG-08: は/を têm leitura de partícula no transliterador curado', () => {
    const ja = (curated as any).staticTranslit.ja ?? (curated as any).staticTranslit;
    expect(ja['は']).toBe('wa');
    expect(ja['を']).toBe('o');
  });

  it('M2-BUG-11: 信 tem glosa alinhada à classe nominal exibida', () => {
    expect(lemmaGloss('zh', '信', 'pt')).toMatch(/fé|confiança/);
  });

  it('M2-BUG-05/09: glosas de pessoa/tempo curadas no motor', () => {
    expect(priorityLemmaGloss('heb', 'יִכְתֹב', '', 'pt')).toContain('escreverá');
    expect(priorityLemmaGloss('heb', 'תִּכְתֹבוּ', '', 'pt')).not.toContain('!');
    expect(priorityLemmaGloss('heb', 'כְּתֹב', '', 'pt')).toBe('escreve!');
    expect(priorityLemmaGloss('heb', 'נִכְתַּב', '', 'pt')).toBe('foi escrito');
    expect(priorityLemmaGloss('heb', 'נִכְתָּב', '', 'pt')).toBe('escrito');
    expect(priorityLemmaGloss('ar', 'كَتَبْتَ', '', 'pt')).toBe('tu escreveste');
    expect(priorityLemmaGloss('ko', '이다', '이리라', 'pt')).toBe('será; deve ser');
    expect(priorityLemmaGloss('ko', '이다', '이시니라', 'pt')).toContain('honorífico bíblico');
    expect(priorityLemmaGloss('ru', 'верили', '', 'pt')).toContain('creram');
  });

  it('ar/ذهب: paradigma com fatha (يَذْهَبُ / اِذْهَبْ / ذَهَاب) e leitura nominal por posHint', async () => {
    const ar = await loadMorph('ar');
    const a = ar.analyze('ذهب');
    const forms = a?.tables.flatMap((t) => t.rows.flat()) ?? [];
    for (const form of ['يَذْهَبُ', 'أَذْهَبُ', 'اِذْهَبْ', 'ذَهَاب']) {
      expect(forms, form).toContain(form);
    }
    for (const wrong of ['يَذْهُبُ', 'أَذْهُبُ', 'اُذْهُبْ', 'ذَهْب']) {
      expect(forms, wrong).not.toContain(wrong);
    }
    expect(a?.kindId).toBe('verb');
    // O substantivo "ouro" é homógrafo: com posHint NOUN o motor não pode
    // empurrar a ocorrência para o paradigma verbal.
    expect(ar.analyze('ذهب', { posHint: 'noun' })?.kindId).toBe('noun');
    expect(ar.analyze('ذهب', { posHint: 'verb' })?.kindId).toBe('verb');

    // A forma vocalizada não pode ser colapsada para uma raiz irreconhecível
    // nem trocar a primeira pessoa ativa pelo padrão passivo.
    for (const vocalized of ['ذَهَبَ', 'ذَهَبْتُ', 'ذَهَبْتَ', 'أَذْهَبُ', 'اِذْهَبْ']) {
      expect(ar.analyze(vocalized)?.kindId, vocalized).toBe('verb');
    }
    const activePassive = ar
      .analyze('ذهب', { posHint: 'verb' })
      ?.tables.flatMap((t) => t.rows.flat()) ?? [];
    for (const form of ['ذَهَبَ', 'ذَهَبْتُ', 'أَذْهَبُ', 'ذُهِبَ', 'ذُهِبْتُ', 'أُذْهَبُ', 'يُذْهَبُ']) {
      expect(activePassive, form).toContain(form);
    }
    expect(activePassive).not.toContain('اُذْهَبْ');
  });

  it('GRAM-01: dominus (substantivo puro em -us) não gera paradigma de adjetivo', async () => {
    const la = await loadMorph('la');
    const dom = la.analyze('dominus');
    expect(dom?.tables).toHaveLength(1);
    const flat = dom?.tables.flatMap((t) => t.rows.flat()) ?? [];
    expect(flat).not.toContain('domina');
    expect(flat).not.toContain('dominarum');
    // Adjetivo em -us continua recebendo leitura adjetival
    const bonus = la.analyze('bonus');
    expect(bonus?.tables.length).toBeGreaterThanOrEqual(2);
  });
});
