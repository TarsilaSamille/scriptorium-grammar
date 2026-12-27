// Invariantes por idioma (pedido do QA, 27/12): em vez de um teste por palavra,
// regras que valem para todo o corpus. Ver scripts/invariantes.ts.
import { describe, expect, it } from 'bun:test';
import corpus from './__fixtures__/engines-corpus.json';
import { CLASSES_ESPERADAS, verificar } from '../../scripts/invariantes';
import type { LangTab } from './adapters';

describe('invariantes por idioma', () => {
  for (const [lang, palavras] of Object.entries(corpus as Record<string, string[]>)) {
    it(`${lang}: vogais (ar), niqqud (heb) e classe das palavras-chave`, () => {
      const lista = [...new Set([...palavras, ...Object.keys(CLASSES_ESPERADAS[lang] ?? {})])];
      const erros = lista.flatMap((p) => verificar(lang as LangTab, p)).map((v) => `${v.palavra} [${v.regra}] ${v.detalhe}`);
      expect(erros).toEqual([]);
    });
  }
});
