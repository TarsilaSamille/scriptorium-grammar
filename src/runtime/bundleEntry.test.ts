import { describe, expect, it } from 'bun:test';
import { ScriptoriumGrammar } from './bundleEntry';
import type { FlatTable, NormAnalysis } from '../morphology/analysis';

interface Resolved {
  paradigm: NormAnalysis | null;
  activeClass: string | null;
  rawTables: FlatTable[];
  displayLemma?: string;
  kindLabel: string;
  notes: string[];
}

function resolve(input: Record<string, unknown>): Resolved {
  return JSON.parse(ScriptoriumGrammar.resolveGrammar(JSON.stringify(input))) as Resolved;
}

describe('resolveGrammar — paradigma entregue ao Mobile', () => {
  it('entrega as tabelas, o lema, o rótulo e as notas do ViewModel', () => {
    const out = resolve({ query: 'λόγος', lang: 'grc', appLanguage: 'pt' });
    expect(out.paradigm).not.toBeNull();
    expect(out.paradigm!.tables).toEqual(out.rawTables);
    expect(out.paradigm!.lemma).toBe(out.displayLemma ?? out.paradigm!.lemma);
    expect(out.paradigm!.kindLabel).toBe(out.kindLabel);
    expect(out.paradigm!.notes).toEqual(out.notes);
  });

  it('cria paradigma para classe fechada sem análise do motor', () => {
    const out = resolve({
      query: 'for',
      lang: 'en',
      appLanguage: 'pt',
      posCounts: { ADP: 200, CCONJ: 150 },
      selectedPosTag: 'CCONJ',
    });
    expect(out.activeClass).toBe('conjunction');
    expect(out.rawTables.length).toBeGreaterThan(0);
    expect(out.paradigm).not.toBeNull();
    expect(out.paradigm!.tables).toEqual(out.rawTables);
    expect(out.paradigm!.notes).toEqual(out.notes);
  });

  it('cobre classe fechada mesmo sem posCounts', () => {
    const out = resolve({ query: 'Sekalipun', lang: 'id', appLanguage: 'pt' });
    expect(out.activeClass).toBe('conjunction');
    expect(out.paradigm).not.toBeNull();
    expect(out.paradigm!.tables).toEqual(out.rawTables);
  });
});
