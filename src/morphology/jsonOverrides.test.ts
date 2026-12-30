import { describe, expect, it } from 'bun:test';
import {
  appendUniqueNotes,
  lookupHomographNotes,
  lookupLemmaAlias,
  lookupParadigmaCompleto,
  PARADIGMAS_COMPLETOS,
  prependUniqueNote,
} from './jsonOverrides';
import { ScriptoriumGrammar } from '../runtime/bundleEntry';

const resolve = (lang: string, query: string) =>
  JSON.parse(
    ScriptoriumGrammar.resolveGrammar(JSON.stringify({ query, lang, appLanguage: 'pt' })),
  ) as {
    displayLemma?: string;
    activeClass?: string | null;
    notes: string[];
    paradigm: { lemma: string; notes: string[] } | null;
  };

describe('jsonOverrides (aliases-lema + notas-homografos)', () => {
  it('resolve aliases de lema por chave exata e minúscula', () => {
    expect(lookupLemmaAlias('de', 'Gottes')?.lema).toBe('Gott');
    expect(lookupLemmaAlias('de', 'gottes')?.lema).toBe('Gott');
    expect(lookupLemmaAlias('de', 'bin gewesen')?.lema).toBe('sein');
    expect(lookupLemmaAlias('la', 'major')?.lema).toBe('magnus');
    expect(lookupLemmaAlias('ru', 'Слова')?.lema).toBe('слово');
    expect(lookupLemmaAlias('ru', 'глаголет')?.lema).toBe('глаголать');
    expect(lookupLemmaAlias('ja', 'しろ')?.lema).toBe('する');
    expect(lookupLemmaAlias('ja', '良く')?.lema).toBe('良い');
    expect(lookupLemmaAlias('en', 'constructor')).toBeUndefined();
  });

  it('devolve notas de homógrafos sem duplicação', () => {
    const fr = lookupHomographNotes('fr', 'aller', 'aller');
    expect(fr.length).toBe(1);
    expect(fr[0]).toContain('allier');
    expect(lookupHomographNotes('ru', 'быть')[0]).toContain('есть');
    expect(lookupHomographNotes('ko', '듣다')[0]).toContain('들다');
    expect(lookupHomographNotes('ar', 'ملك')[0]).toContain('مُلُوك');
    expect(lookupHomographNotes('heb', 'דבר')[0]).toContain('דִּבֶּר');
  });

  it('prependUniqueNote e appendUniqueNotes não duplicam', () => {
    const base = ['nota A'];
    expect(prependUniqueNote(base, 'nota A')).toEqual(['nota A']);
    expect(prependUniqueNote(base, 'nota 0')).toEqual(['nota 0', 'nota A']);
    expect(appendUniqueNotes(base, ['nota A', 'nota B', 'nota B'])).toEqual(['nota A', 'nota B']);
  });

  it('resolveGrammar aplica alias + nota no bundle (Web e Mobile)', () => {
    const gott = resolve('de', 'Götter');
    expect(gott.paradigm?.lemma).toBe('Gott');
    expect(gott.notes[0]).toContain('Plural de Gott');

    const sein = resolve('de', 'bin gewesen');
    expect(sein.paradigm?.lemma).toBe('sein');
    expect(sein.notes[0]).toContain('Perfekt');

    const fr = resolve('fr', 'aller');
    expect(fr.notes.some((n) => n.includes('allier'))).toBe(true);
    expect(fr.paradigm?.notes).toEqual(fr.notes);

    const ru = resolve('ru', 'быть');
    expect(ru.notes.some((n) => n.includes('есть'))).toBe(true);

    const ar = resolve('ar', 'ملك');
    expect(ar.notes.some((n) => n.includes('مُلُوك'))).toBe(true);

    const heb = resolve('heb', 'דבר');
    expect(heb.notes.some((n) => n.includes('דִּבֶּר'))).toBe(true);
  });

  it('expõe paradigmas-completos nos 15 idiomas e protege chaves inseguras', () => {
    const langs = ['ar', 'de', 'en', 'es', 'fr', 'grc', 'heb', 'id', 'it', 'ja', 'ko', 'la', 'pt', 'ru', 'zh'];
    for (const lang of langs) {
      expect(PARADIGMAS_COMPLETOS[lang]).toBeDefined();
    }
    expect(lookupParadigmaCompleto('en', 'constructor')).toBeUndefined();
    expect(lookupParadigmaCompleto('fr', '__proto__')).toBeUndefined();
    expect(lookupParadigmaCompleto('heb', '')).toBeUndefined();
  });
});
