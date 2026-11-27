import { afterAll, describe, expect, it } from 'bun:test';
import {
  clearVerbLemmas,
  installVerbLemmas,
  verbLemma,
  verbLemmaVersion,
} from './verbLemmas';
import { englishLemmaOfForm } from './engines/eng';

const DIR = new URL('../../data/verb-lemmas/', import.meta.url);
const LANGS = ['en', 'es', 'it', 'ja', 'heb', 'pt'];
const ALL: Record<string, Record<string, string>> = {};
for (const lang of LANGS) {
  ALL[lang] = JSON.parse(await Bun.file(new URL(`${lang}.json`, DIR)).text());
}
const EN = ALL.en;

afterAll(() => {
  // Devolve o store ao estado semeado pelo preload para não afetar outros testes.
  installVerbLemmas(ALL);
});

describe('verbLemmas — store injetável', () => {
  it('instala por língua e devolve as chaves ordenadas', () => {
    const langs = installVerbLemmas({ zz: { f: 'g' }, aa: { x: 'y' } });
    expect(langs).toEqual(['aa', 'zz']);
    expect(verbLemma('aa')).toEqual({ x: 'y' });
    expect(verbLemma('zz')).toEqual({ f: 'g' });
    expect(verbLemma('nunca-instalada')).toBeUndefined();
  });

  it('aceita string JSON e o envelope de uma língua', () => {
    const langs = installVerbLemmas(JSON.stringify({ lang: 'it', lemmas: { fui: 'essere' } }));
    expect(langs).toEqual(['it']);
    expect(verbLemma('it')?.fui).toBe('essere');
  });

  it('mescla quando pedido, substitui por padrão e incrementa a versão', () => {
    installVerbLemmas({ pt: { a: 'b' } });
    const v1 = verbLemmaVersion();
    expect(installVerbLemmas({ pt: { c: 'd' } }, { merge: true })).toEqual(['pt']);
    expect(verbLemma('pt')).toEqual({ a: 'b', c: 'd' });
    expect(verbLemmaVersion()).toBe(v1 + 1);
    installVerbLemmas({ pt: { final: 'only' } });
    expect(verbLemma('pt')).toEqual({ final: 'only' });
  });

  it('invalida índices derivados quando a injeção acontece depois do módulo', () => {
    installVerbLemmas({ en: { ...EN, formasintetica: 'be' } });
    expect(englishLemmaOfForm('formasintetica')).toContain('be');
    clearVerbLemmas();
    expect(verbLemma('en')).toBeUndefined();
    installVerbLemmas({ en: EN });
    expect(verbLemma('en')).toEqual(EN);
  });
});
