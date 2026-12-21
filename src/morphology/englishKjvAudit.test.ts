// Auditoria de gramática inglesa (KJV, João 1) — 14 palavras, 10 classes.
// Regressões aqui impedem o retorno dos defeitos: fallback para substantivo
// com plural fictício, artigo herdado de outra língua, glosa tautológica e
// nomes próprios buscados pelo rótulo traduzido.

import { describe, expect, it } from 'bun:test';
import { analyzeEnglishWord } from './engines/eng';
import { lemmaGloss } from './gloss/glossLookup';
import { cleanGloss, resolvedClass, isProper, tagToClass } from './resolve';
import { TABLES } from './classTables/en';
import { generateForms } from '../grammar/forms';
import { loadMorph, analyzeWithProperGate } from './adapters';
import { loadMorphSync } from './adaptersSync';

const WORDS = [
  'beginning', 'john', 'was', 'made', 'shineth', 'might', 'true',
  'not', 'him', 'the', 'a', 'with', 'and', 'two',
] as const;

const EXPECTED_KIND: Record<string, string> = {
  beginning: 'noun', john: 'proper', was: 'verb-irregular', made: 'verb-irregular',
  shineth: 'verb-irregular', might: 'modal', true: 'adjective', not: 'adverb',
  him: 'pronoun', the: 'unknown', a: 'unknown', with: 'unknown',
  and: 'unknown', two: 'unknown',
};

// beginning: a auditoria da Gramática de 20/12/2026 pediu Substantivo
// ("In the beginning", Gn 1:1 / Jo 1:1) e o verbete tem NOUN como classe
// principal; a POS_CORRECTION en/beginning=NOUN fixa isso (antes: null).
const EXPECTED_CLASS: Record<string, string | null> = {
  beginning: 'noun', john: null, was: 'verb', made: 'verb', shineth: 'verb',
  might: 'verb', true: 'adjective', not: 'adverb', him: 'pronoun',
  the: 'article', a: 'article', with: 'preposition', and: 'conjunction',
  two: 'numeral',
};

describe('auditoria KJV · João 1', () => {
  it('nenhuma das 14 palavras cai em substantivo por fallback cego', () => {
    for (const w of WORDS) {
      const a = analyzeEnglishWord(w);
      expect(a, `sem análise para ${w}`).not.toBeNull();
      expect(a!.kind, `classe errada para ${w}`).toBe(EXPECTED_KIND[w]);
    }
  });

  it('não gera plurais fictícios (shineths, trues, mights)', () => {
    for (const w of ['shineth', 'might', 'true', 'not', 'the', 'a']) {
      const a = analyzeEnglishWord(w)!;
      const cells = a.tables.flatMap((t) => t.rows.flat());
      expect(cells.some((c) => /^(shineths|trues|mights|nots|thes|as)$/i.test(c.trim())), w).toBe(false);
    }
  });

  it('lematiza as desinências arcaicas -eth/-est da KJV', () => {
    expect(analyzeEnglishWord('shineth')!.lemma).toBe('shine');
    expect(analyzeEnglishWord('maketh')!.lemma).toBe('make');
    expect(analyzeEnglishWord('hath')!.lemma).toBe('have');
    expect(analyzeEnglishWord('knowest')!.lemma).toBe('know');
    expect(analyzeEnglishWord('spake')!.lemma).toBe('speak');
  });

  it('os pronomes arcaicos aparecem na tabela de pronomes', () => {
    const cells = analyzeEnglishWord('thou')!.tables.flatMap((t) => t.rows.flat()).join(' ');
    for (const p of ['thou', 'thee', 'thy', 'thine', 'ye']) expect(cells).toContain(p);
  });

  it('a tabela de artigos cobre the, a e an com a regra do som', () => {
    const t = TABLES.article![0];
    const all = `${t.caption} ${t.head.join(' ')} ${t.rows.flat().join(' ')} ${t.note}`;
    expect(all).toContain('the');
    expect(all).toContain('a');
    expect(all).toContain('an');
    expect(all.toLowerCase()).not.toContain('no indefinite');
    expect(all.toLowerCase()).not.toContain('only the definite');
  });

  it('as 14 palavras têm glosa PT útil e não tautológica', () => {
    for (const w of WORDS) {
      const g = cleanGloss(w, lemmaGloss('en', w, 'pt'));
      expect(g, `sem glosa para ${w}`).toBeTruthy();
      expect(g!.toLowerCase()).not.toBe(w.toLowerCase());
    }
  });

  it('bloqueia glosas tautológicas e marcadores de vazio', () => {
    expect(cleanGloss('with', 'with')).toBeNull();
    expect(cleanGloss('and', '= and')).toBeNull();
    expect(cleanGloss('the', '...')).toBeNull();
    expect(cleanGloss('beginning', 'princípio')).toBe('princípio');
  });

  it('popup e painel resolvem a mesma classe', () => {
    for (const w of WORDS) {
      expect(resolvedClass('en', w), `classe divergente para ${w}`).toBe(EXPECTED_CLASS[w]);
    }
    expect(isProper('en', 'john')).toBe(true);
  });

  it('nome próprio busca pela forma do texto, não pelo rótulo PT', async () => {
    const adapter = await loadMorph('en');
    const forms = generateForms(adapter, 'John', 'pt', undefined, 'en', null);
    expect(forms).toContain('John');
    expect(forms).not.toContain('João');
  });

  it('a forma de citação de John continua João só como exibição', async () => {
    const adapter = await loadMorph('en');
    const a = analyzeWithProperGate(adapter, 'John', undefined, 'pt');
    expect(a?.lemma).toBe('João');
    expect(a?.kindId).toBe('proper');
    expect(a?.gloss).toContain('Javé');
  });

  it('a conjugação de be ensina "és" na 2ª pessoa do singular', () => {
    const tables = analyzeEnglishWord('was')!.tables;
    const cells = tables.flatMap((t) => t.rows.flat()).join(' ');
    expect(cells).toContain('tu és');
    expect(cells).toContain('art / are');
  });

  it('não devolve substantivo por omissão em forma desconhecida', () => {
    const a = analyzeEnglishWord('shinethsxyz');
    expect(a?.kind).toBe('unknown');
    const cells = a!.tables.flatMap((t) => t.rows.flat()).join(' ');
    expect(cells).not.toMatch(/shinethsxyzs\b/);
  });
  it('a etiqueta do dicionário tem prioridade sobre heurística e motor', () => {
    // 8 das 14 palavras da auditoria já chegam com tag no dict KJV.
    expect(resolvedClass('en', 'beginning', 'NOUN')).toBe('noun');
    expect(resolvedClass('en', 'shineth', 'VERB')).toBe('verb');
    expect(resolvedClass('en', 'true', 'ADJ')).toBe('adjective');
    expect(resolvedClass('en', 'with', 'ADP')).toBe('preposition');
    expect(resolvedClass('en', 'and', 'CCONJ')).toBe('conjunction');
    expect(resolvedClass('en', 'two', 'NUM')).toBe('numeral');
    expect(resolvedClass('en', 'the', 'DET')).toBe('article');
    expect(resolvedClass('en', 'palavra_desconhecida', 'ADJ', false, 'noun')).toBe('adjective');
  });

  it('artigos, demonstrativos e advérbios em -s não viram verbo nem "sem classe"', () => {
    const CLASSE: Record<string, string> = {
      the: 'article', a: 'article', an: 'article',
      this: 'pronoun', that: 'pronoun', these: 'pronoun', those: 'pronoun',
      always: 'adverb', perhaps: 'adverb',
    };
    for (const [w, classe] of Object.entries(CLASSE)) {
      const r = loadMorphSync('en')!.analyze(w);
      expect(`${w}: ${r?.lemma} ${r?.kindId}`).toBe(`${w}: ${w} ${classe}`);
      expect(r!.tables.length, w).toBeGreaterThan(0);
      expect(r!.notes.join(' '), w).not.toContain('Sem classificação segura');
    }
  });

  it('corrige a tag PART que o pacote KJV deu a not', () => {
    expect(tagToClass('en', 'PART', 'not')).toBe('adverb');
    expect(resolvedClass('en', 'not', 'PART')).toBe('adverb');
    expect(tagToClass('en', 'AUX', 'was')).toBe('verb');
  });
});

describe('auditoria RV1960 · João 1 (espanhol)', () => {
  const CLASS: Record<string, string | null> = {
    // closedClassOf (tabelas de classes fechadas) tem prioridade sobre ES_ADVERBS/ES_ADJECTIVES/etc
    // pronoun: él, se | article: el, un | adverb: no | adjective: enviado, lleno | preposition: en, del
    // conjunction: y | numeral: primero | noun: principio | null: juan (nome próprio)
    principio: 'noun', juan: null, llamaba: 'verb', era: 'verb', ha: 'verb',
    enviado: 'adjective', lleno: 'adjective', no: 'adverb',
    él: 'pronoun', se: 'pronoun', el: 'article', un: 'article',
    en: 'preposition', del: 'preposition', y: 'conjunction',
    primero: 'numeral',
  };

  it('classifica as 16 palavras sem fallback para substantivo', async () => {
    const es = await loadMorph('es');
    for (const [w, klass] of Object.entries(CLASS)) {
      const analysis = es.analyze(w);
      const motorKind = analysis?.kindId?.startsWith('verb') ? 'verb' : null;
      const rc = resolvedClass('es', w, undefined, false, motorKind);
      expect(rc, `classe divergente para ${w}`).toBe(klass);
    }
  });

  it('as 16 palavras têm glosa PT', () => {
    for (const w of Object.keys(CLASS)) {
      const g = cleanGloss(w, lemmaGloss('es', w, 'pt'));
      expect(g, `sem glosa PT para ${w}`).toBeTruthy();
    }
  });

  it('busca Juan pela forma do texto e não repete a glosa', async () => {
    const adapter = await loadMorph('es');
    const forms = generateForms(adapter, 'Juan', 'pt', undefined, 'es', null);
    expect(forms).toContain('Juan');
    expect(forms).not.toContain('João');
    const a = analyzeWithProperGate(adapter, 'Juan', undefined, 'pt');
    expect(a?.extra).toBe('');
    expect(a?.gloss).toContain('Javé');
  });
});
