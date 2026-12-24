// Reteste final — cinco achados de QA do módulo Gramática.
// Cada caso congela a causa-raiz corrigida no motor (não apenas o sintoma na UI).

import { describe, expect, it } from 'bun:test';
import { loadMorph } from './adapters';
import { correctedPos } from './resolve';
import { buildLemmaOptions } from './morphologyLookup';
import { lemmaGloss } from './gloss/glossLookup';
import { priorityLemmaGloss } from './gloss/priorityGloss';
import { generateForms } from '../grammar/forms';

describe('reteste final · cinco bugs de QA', () => {
  it('1. id: berkata e menjadi resolvem só a raiz verbal real', async () => {
    const id = await loadMorph('id');
    const opts = (form: string) =>
      buildLemmaOptions((l) => id.analyze(l), 'id', form);

    expect(correctedPos('id', 'berkata')).toBe('VERB');
    expect(correctedPos('id', 'menjadi')).toBe('VERB');
    expect(opts('berkata').map((o) => o.lemma)).toEqual(['kata']);
    expect(opts('berkata')[0].wordClass).toBe('verb');
    expect(opts('menjadi').map((o) => o.lemma)).toEqual(['jadi']);
    expect(opts('menjadi')[0].wordClass).toBe('verb');
    // Nenhuma raiz inventada pela remoção mecânica de afixos.
    for (const fake of ['rkata', 'menjad', 'jad', 'njad', 'mjad', 'ngjad', 'njadi']) {
      expect(opts('berkata').map((o) => o.lemma), fake).not.toContain(fake);
      expect(opts('menjadi').map((o) => o.lemma), fake).not.toContain(fake);
    }
  });

  it('2. heb: qatal Pa\'al de כתב tem glosa de pretérito, não imperativo/nominal', () => {
    expect(priorityLemmaGloss('heb', 'כָּתְבוּ', '', 'pt')).toBe('escreveram');
    expect(priorityLemmaGloss('heb', 'כָּתְבָה', '', 'pt')).toBe('escreveu');
    expect(lemmaGloss('heb', 'כָּתְבוּ', 'pt')).toBe('escreveram');
    expect(lemmaGloss('heb', 'כָּתְבָה', 'pt')).toBe('escreveu');
    // A chave apontada não pode cair no verbete nu do dicionário.
    for (const form of ['כָּתְבוּ', 'כָּתְבָה']) {
      const g = lemmaGloss('heb', form, 'pt') ?? '';
      expect(g).not.toMatch(/escrevei|escritura|inscri[çc][aã]o/i);
    }
  });

  it('3. id: reduplicação não herda a contagem da raiz', async () => {
    const id = await loadMorph('id');
    for (const form of ['kasih', 'kata']) {
      const forms = generateForms(id, form, 'pt', undefined, 'id');
      expect(forms).toContain(form);
      // Reteste 24/12 (ERR-221): a reduplicação volta à lista porque o índice
      // guarda a palavra com hífen inteira; a busca a procura como chave única
      // (searchParts no app), então ela não herda a contagem da raiz.
      expect(forms, form).toContain(`${form}-${form}`);
    }
    for (const form of ['kasih-kasih', 'kata-kata']) {
      expect(generateForms(id, form, 'pt', undefined, 'id'), form).toEqual([]);
    }
  });

  it('4. fr: aimiez é o imperfeito de aimer, com glosa verbal', async () => {
    const fr = await loadMorph('fr');
    const a = fr.analyze('aimiez');
    expect(a?.lemma).toBe('aimer');
    expect(a?.kindId).toBe('verb');
    expect(a?.tables.map((t) => t.caption).join(' ')).toContain('Imperfeito — aimer');
    expect(a?.tables.flatMap((t) => t.rows.flat())).toContain('aimiez');
    expect(lemmaGloss('fr', 'aimiez', 'pt')).toBe('amáveis');
    expect(priorityLemmaGloss('fr', 'aimiez', '', 'pt')).toBe('amáveis');
    // A regra não pode inventar lemas para irregulares nem para -iss-.
    expect(fr.analyze('vouliez')?.lemma).toBe('vouloir');
    expect(fr.analyze('finissiez')?.lemma).toBe('finir');
  });

  it('5. id: glosas em português, sem vazamento do campo en do verbete', () => {
    for (const [form, expected] of [
      ['mengasihi', 'amar'],
      ['kata', 'palavra'],
      ['kami', 'nós'],
    ] as const) {
      expect(lemmaGloss('id', form, 'pt'), form).toContain(expected);
      expect(priorityLemmaGloss('id', form, '', 'pt'), form).toContain(expected);
      expect(priorityLemmaGloss('id', form, '', 'pt'), form).not.toContain('to love');
      expect(priorityLemmaGloss('id', form, '', 'pt'), form).not.toContain('we; us');
      expect(priorityLemmaGloss('id', form, '', 'pt'), form).not.toContain('word; say');
    }
  });

  it('6. es: amo (presente) não herda a glosa de amó (pretérito)', () => {
    expect(priorityLemmaGloss('es', 'amo', '', 'pt')).toBe('amar (1ª sg do presente)');
    expect(priorityLemmaGloss('es', 'amó', '', 'pt')).toBe('amar (3ª sg do pretérito)');
    expect(priorityLemmaGloss('es', 'amo', '', 'en')).toBe('I love (present of amar)');
    expect(priorityLemmaGloss('es', 'amó', '', 'en')).toBe('he/she loved (preterite of amar)');
  });
});
