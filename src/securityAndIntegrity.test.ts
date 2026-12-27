import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { applyDataOverlay } from './dataOverlay';
import { ScriptoriumGrammar } from './runtime/bundleEntry';
import { trText } from './morphology/table-i18n';
import { glosaContextualDaCelula } from './morphology/glosasCelulas';
import { parseMorphOccurrence } from './morphology/parseOccurrence';
import { properGloss } from './morphology/properNouns';

describe('segurança e integridade da gramática (Onda 1)', () => {
  it('bloqueia Prototype Pollution em todos os canais de applyDataOverlay', () => {
    const marker = '__scriptorium_polluted_test__';
    const payload = JSON.stringify({
      'class-tables': { __proto__: { [marker]: [{ caption: 'x', head: [], rows: [] }] } },
      'pos-corrections': { __proto__: { 'en/cat': 'VERB' }, constructor: 'VERB', prototype: 'VERB' },
      'gloss-overrides': { __proto__: { [marker]: { pt: 'pwn', en: 'pwn' } } },
      government: { __proto__: { [marker]: { pt: 'pwn', en: 'pwn' } } },
      'priority-gloss': { __proto__: { [marker]: { pt: 'pwn', en: 'pwn' } } },
      'curated-glosses': {
        staticGloss: { __proto__: { [marker]: { pt: 'pwn', en: 'pwn' } } },
        staticTranslit: { __proto__: { [marker]: 'pwn' } },
      },
    });

    applyDataOverlay(payload);

    expect(({} as Record<string, unknown>)[marker]).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(Object.prototype, marker)).toBe(false);
    expect(ScriptoriumGrammar.correctedPos('en', 'cat')).not.toBe('VERB');
    expect(ScriptoriumGrammar.correctedPos('en', 'constructor')).toBeNull();
  });

  it('atualiza entrada existente em applyDataOverlay(proper-nouns)', () => {
    applyDataOverlay({
      'proper-nouns': [[['__scriptorium_test_name__'], 'Nome Original', 'Original Name', 'person']],
    });
    expect(properGloss('__scriptorium_test_name__', 'pt')).toBe('Nome Original');

    applyDataOverlay({
      'proper-nouns': [[['__scriptorium_test_name__'], 'Nome Atualizado', 'Updated Name', 'person']],
    });
    expect(properGloss('__scriptorium_test_name__', 'pt')).toBe('Nome Atualizado');
  });

  it('não quebra nem vaza propriedades de Object.prototype em palavras reservadas do JS', () => {
    for (const word of ['constructor', 'toString', 'valueOf', 'hasOwnProperty']) {
      expect(() =>
        ScriptoriumGrammar.resolveGrammar(JSON.stringify({ query: word, lang: 'en', appLanguage: 'pt' })),
      ).not.toThrow();
      expect(() =>
        ScriptoriumGrammar.buildLemmaOptions(JSON.stringify({ lang: 'en', query: word })),
      ).not.toThrow();
      expect(() => ScriptoriumGrammar.dictCandidates('ja', word)).not.toThrow();
      expect(ScriptoriumGrammar.staticTranslit('ja', word)).toBe('');
      expect(trText(word, 'en')).toBe(word);
      expect(trText(word, 'es')).toBe(word);
      expect(glosaContextualDaCelula('en', word, 'pres', word)).toBeNull();
    }
  });

  it('ERR-331: passadoArabeVocalizado usa kindId e vocaliza cabeçalho de verbo derivado árabe', () => {
    const res = JSON.parse(
      ScriptoriumGrammar.resolveGrammar(JSON.stringify({ query: 'أرسل', lang: 'ar', appLanguage: 'pt' })),
    ) as { paradigm?: { kindId?: string } | null; displayLemma?: string };
    expect(res.paradigm?.kindId).toBe('verb-derived');
    expect(res.displayLemma).toBe('أَرْسَلَ');
  });

  it('expande ν móvel grego em parseMorphOccurrence', () => {
    const parsed = parseMorphOccurrence('grc', 'λύουσιν', undefined, 'pt');
    expect(parsed).not.toBeNull();
    expect(parsed!.matches.length).toBeGreaterThan(0);
  });

  it('mantém todas as chaves de tabelas/ e verb-lemmas (heb, grc) em NFC', () => {
    const glob = new Bun.Glob('tabelas/**/*.json');
    const nonNfc: string[] = [];
    for (const file of glob.scanSync('.')) {
      if (file === 'tabelas/indice.json') continue;
      const data = JSON.parse(readFileSync(file, 'utf8')) as unknown;
      const walk = (node: unknown, path: string): void => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
          node.forEach((v, i) => walk(v, `${path}[${i}]`));
          return;
        }
        for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
          if (k.normalize('NFC') !== k) nonNfc.push(`${file}:${path}.${k}`);
          walk(v, `${path}.${k}`);
        }
      };
      walk(data, '');
    }
    expect(nonNfc).toEqual([]);

    for (const lang of ['heb', 'grc']) {
      const map = JSON.parse(readFileSync(`data/verb-lemmas/${lang}.json`, 'utf8')) as Record<string, string>;
      for (const [k, v] of Object.entries(map)) {
        expect(k.normalize('NFC')).toBe(k);
        expect(v.normalize('NFC')).toBe(v);
      }
    }
  });
});
