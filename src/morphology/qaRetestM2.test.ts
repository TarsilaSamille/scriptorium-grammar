// Reteste do Módulo 2 (Gramática) — 14 achados de QA em 15 idiomas.
// Cada expectativa aqui trava uma correção que antes só existia na UI.

import { describe, expect, it } from 'bun:test';
import { loadMorph } from './adapters';
import { correctedPos } from './resolve';
import { generateForms } from '../grammar/forms';
import { lemmaGloss } from './gloss/glossLookup';
import { priorityLemmaGloss } from './gloss/priorityGloss';
import { closedItemCount } from './classTables';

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
      'ἠγαπώμην', 'ἠγάπω', 'ἠγαπᾶτο', 'ἠγαπώμεθα', 'ἠγαπᾶσθε', 'ἠγαπῶντο',
    ]);
    expect(impf?.rows.flat().join(' ')).not.toMatch(/ἠγαπά\(ν\)|ἠγαπωμέν|ἠγαπατέ/);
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
    expect(copula?.kindId).toBe('particle');
    expect(closedItemCount('ko', 'particle')).toBe(31);
  });

  it('M2-BUG-07: tabela ichidan tem as mesmas 4 colunas dos outros verbos JA', async () => {
    const ja = await loadMorph('ja');
    const t = ja.analyze('信じる')?.tables.find((x) => /Presente · passado/.test(x.caption));
    expect(t?.head).toEqual(['categoria', 'forma', 'leitura', 'significado']);
    expect(t?.rows[0]).toEqual(['presente (dicionário)', '信じる', 'shinjiru', 'crer; acreditar']);
  });

  it('M2-BUG-08: は/を têm leitura de partícula no transliterador curado', () => {
    expect((curated as any).staticTranslit['は']).toBe('wa');
    expect((curated as any).staticTranslit['を']).toBe('o');
  });

  it('M2-BUG-11: 信 tem glosa alinhada à classe nominal exibida', () => {
    expect(lemmaGloss('zh', '信', 'pt')).toMatch(/fé|confiança/);
  });

  it('M2-BUG-05/09: glosas de pessoa/tempo curadas no motor', () => {
    expect(priorityLemmaGloss('heb', 'יִכְתֹב', '', 'pt')).toContain('escreverá');
    expect(priorityLemmaGloss('heb', 'תִּכְתֹבוּ', '', 'pt')).not.toContain('!');
    expect(priorityLemmaGloss('ar', 'كَتَبْتَ', '', 'pt')).toBe('tu escreveste');
    expect(priorityLemmaGloss('ru', 'верили', '', 'pt')).toContain('creram');
  });
});
