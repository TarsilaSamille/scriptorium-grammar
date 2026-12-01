// Reteste v1.4.173 — regressões do motor (itens 1–15). Cada caso aqui
// corresponde a um achado do leitor e impede o retorno do defeito.

import { describe, expect, it } from 'bun:test';
import { loadMorph, analyzeWithProperGate } from './adapters';
import { correctedPos } from './resolve';
import { generateForms } from '../grammar/forms';
import { localizePos, splitPosTags } from '../dictionary/pos';
import { closedTables } from './classTables';
import { priorityLemmaGloss } from './gloss/priorityGloss';

import curated from '../../data/curated-glosses.json';

describe('reteste v1.4.173 · motor', () => {
  it('1. sistema: um pos localizado não duplica a tag das contagens no popup', () => {
    expect(localizePos('PRON', 'pt')).toBe('pronome');
    expect(splitPosTags('pronome')).toEqual(['PRON']);
    expect(splitPosTags('PRON/PRON')).toEqual(['PRON']);
    expect(localizePos('DET/DET', 'pt')).toBe('artigo');
    for (const [w, tag] of [
      ['grc', 'αὐτοῦ'],
      ['ja', '牧者'],
      ['pt', 'pelo'],
      ['id', 'Dia'],
      ['ko', '그'],
      ['zh', '這'],
    ] as const) {
      expect(localizePos(correctedPos(w, tag) ?? 'PRON', 'pt'), tag).toBeTruthy();
    }
  });

  it('2. grc: αὐτοῦ abre αὐτός com declinação própria e glosa dele; seu', async () => {
    const grc = await loadMorph('grc');
    const a = analyzeWithProperGate(grc, 'αὐτοῦ', { posHint: 'pronoun', surface: 'αὐτοῦ' }, 'pt');
    expect(a?.lemma).toBe('αὐτός');
    expect(a?.kindId).toBe('pronoun');
    expect(a?.tables[0].caption).toContain('Declinação — αὐτός');
    expect(a?.tables[0].rows.flat()).toContain('αὐτοῦ');
    expect(priorityLemmaGloss('grc', 'αὐτοῦ', '', 'pt')).toBe('dele; seu');
  });

  it('3. en: created lematiza para create sem o JSON injetado e glosa pelo lema', async () => {
    const en = await loadMorph('en');
    const a = en.analyze('created');
    expect(a?.lemma).toBe('create');
    expect(a?.tables[0].rows.flat()).toContain('created');
    expect(priorityLemmaGloss('en', 'created', '', 'pt')).not.toBe('criou');
  });

  it('4. ja: 乏しく é advérbio de 乏しい, não verbo godan; glosa em pt', async () => {
    const ja = await loadMorph('ja');
    const a = ja.analyze('乏しく');
    expect(a?.lemma).toBe('乏しい');
    expect(a?.kindId).toBe('adjective-i');
    expect(a?.tables[0].rows.flat()).toContain('乏しく');
    expect(priorityLemmaGloss('ja', '乏しい', '', 'pt')).not.toMatch(/meagre|poorly/i);
  });

  it('5. de: derselbe conta só as próprias formas, não todos os pronomes', async () => {
    const de = await loadMorph('de');
    const forms = generateForms(de, 'derselbe', 'pt', undefined, 'de', 'pronoun');
    expect(forms).toContain('derselbe');
    expect(forms).toContain('dieselbe');
    for (const other of ['ich', 'du', 'er', 'wir', 'mein', 'dieser']) {
      expect(forms, other).not.toContain(other);
    }
    // Tabela dedicada vence a lista genérica preservada pelo usuário em forms.ts
    const dedicated = closedTables('de', 'pronoun').filter((t) =>
      /derselbe/.test(t.caption),
    );
    expect(dedicated.length).toBeGreaterThan(0);
  });

  it('6. zh: 這 é pronome e o texto CUV não traz simplificados nas notas', () => {
    expect(correctedPos('zh', '這')).toBe('PRON');
    const particle = closedTables('zh', 'particle').map((t) => JSON.stringify(t)).join(' ');
    expect(particle).not.toContain('过');
    expect(particle).not.toContain('吗');
    expect(particle).toContain('過');
    expect(particle).toContain('嗎');
    const prep = closedTables('zh', 'preposition').map((t) => JSON.stringify(t)).join(' ');
    expect(prep).not.toContain('耶稣');
  });

  it('7. es: falto prioriza adjetivo e faltas não é glosa única de faltar', () => {
    expect(correctedPos('es', 'falto')).toBe('ADJ');
    expect(priorityLemmaGloss('es', 'falto', '', 'pt')).toContain('faltar');
    expect(priorityLemmaGloss('es', 'faltas', '', 'pt')).toContain('faltar');
    // O paradigma de faltar não pode herdar o substantivo/adjetivo homógrafo.
    for (const form of ['falto', 'faltas', 'falta']) {
      const g = priorityLemmaGloss('es', form, '', 'pt') ?? '';
      expect(g).toContain('faltar');
      expect(g).not.toMatch(/substantivo|adjetivo|faltoso/i);
    }
  });

  it('8. fr: suis é être e l’esprit abre esprit, não le + esprits', async () => {
    const fr = await loadMorph('fr');
    const suis = analyzeWithProperGate(fr, 'suis', { posHint: 'verb', surface: 'suis' }, 'pt');
    expect(suis?.lemma).toBe('être');
    expect(suis?.tables[0].rows.flat()).toContain('suis');
    for (const surface of ["l'esprit", 'l’esprit', 'le esprit']) {
      const a = fr.analyze(surface);
      expect(a?.lemma).toBe('esprit');
      expect(a?.tables.map((t) => t.caption).join(' ')).not.toMatch(/le \+ esprit/);
      expect(a?.tables[0].rows.flat()).toContain('esprits');
    }
  });

  it('9. heb: אשר com tabela própria, בָּרְאָה com lema de bara, clíticos RTL', async () => {
    const heb = await loadMorph('heb');
    const asher = heb.analyze('אֲשֶׁר');
    expect(asher?.tables.some((t) => /Partícula relativa/.test(t.caption))).toBe(true);
    expect(asher?.tables[0].wordClass).toBe('pronoun');
    const fem = heb.analyze('בָּרְאָה');
    expect(fem?.lemma).toBe('בָּרָא');
    expect(fem?.gloss).toContain('criou');
    const shamayim = heb.analyze('הַשָּׁמַיִם');
    expect(shamayim?.tables[0].rows[1][1]).toContain('\u2067הַ\u2069');
    const raqia = heb.analyze('לָרָקִיעַ');
    expect(raqia?.tables[0].rows[1][1]).toContain('\u2067לָ\u2069');
    expect(raqia?.notes.join(' ')).toMatch(/preposição.+substantivo/);
    expect(raqia?.extra).toContain('preposição');
    expect(correctedPos('heb', 'לָרָקִיעַ')).toBe('ADP+NOUN');
    // Nunca reintroduzir o fallback "bare" que casava אֵת com אַתְּ
    expect(correctedPos('heb', 'אַתְּ')).toBeUndefined();
  });

  it('10. id: gelap é adjetivo-raiz, sem plural gelap-gelap nem possessivos', async () => {
    const id = await loadMorph('id');
    const a = id.analyze('gelap');
    expect(a?.kindId).toBe('adjective');
    const cells = a?.tables.flatMap((t) => t.rows.flat()).join(' ') ?? '';
    expect(cells).not.toContain('gelap-gelap');
    expect(cells).not.toContain('gelapku');
    expect(id.analyze('kegelapan')?.kindId).toBe('noun');
    expect(correctedPos('id', 'gelap')).toBe('ADJ');
  });

  it('11. la: inanis tem tema inan- e his tem declinação de hic/haec/hoc', async () => {
    const la = await loadMorph('la');
    const inanis = la.analyze('inanis');
    expect(inanis?.extra).toBe('tema: inan-');
    const his = analyzeWithProperGate(la, 'his', { posHint: 'pronoun', surface: 'his' }, 'pt');
    expect(his?.tables[0].caption).toContain('hic, haec, hoc');
    expect(his?.tables[0].rows.flat().join(' ')).toMatch(/his \/ his \/ his/);
  });

  it('12. pt: falta não exibe carência e verdejantes lematiza para verdejante', async () => {
    expect(priorityLemmaGloss('pt', 'falta', '', 'pt')).not.toContain('carência');
    const pt = await loadMorph('pt');
    expect(pt.analyze('verdejantes')?.lemma).toBe('verdejante');
  });

  it('13. ar: transliterações curadas preservam al-kalimatu e yuḍīʾu', () => {
    const t = (curated as any).staticTranslit.ar ?? (curated as any).staticTranslit;
    expect(t['الْكَلِمَةُ']).toBe('al-kalimatu');
    expect(t['يُضِيءُ']).toBe('yuḍīʾu');
    expect(t['الْكَلِمَة']).toBe('al-kalimatu');
    expect(t['يضيء']).toBe('yuḍīʾu');
  });

  it('14. ru: светил tem glosa verbal, não "luz"', () => {
    expect(priorityLemmaGloss('ru', 'светил', '', 'pt')).toMatch(/brilh|ilumin/);
    expect(priorityLemmaGloss('ru', 'светил', '', 'pt')).not.toBe('luz');
  });

  it('15. ko: 하나님이 sem partícula no lema, 좋다 com conjugação adjetival', async () => {
    const ko = await loadMorph('ko');
    const god = analyzeWithProperGate(ko, '하나님이', { posHint: 'noun', surface: '하나님이' }, 'pt');
    expect(god?.lemma).toBe('하나님');
    const good = analyzeWithProperGate(ko, '좋았더라', { posHint: 'adjective', surface: '좋았더라' }, 'pt');
    const conj = good?.tables.find((t) => /Conjugação/.test(t.caption));
    expect(conj?.wordClass).toBe('adjective');
    const forms = generateForms(ko, '창조하다', 'pt', undefined, 'ko', 'verb');
    expect(forms).not.toContain('않다');
    const koTranslit = (curated as any).staticTranslit.ko ?? (curated as any).staticTranslit;
    expect(koTranslit['하나님이']).toBe('Hananim');
  });
});
