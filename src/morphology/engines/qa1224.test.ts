import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from '../adaptersSync';

const analisar = (lang: string, w: string, opts?: Parameters<ReturnType<typeof loadMorphSync>['analyze']>[1]) =>
  loadMorphSync(lang).analyze(w, opts);
const cells = (lang: string, w: string, opts?: Parameters<ReturnType<typeof loadMorphSync>['analyze']>[1]) =>
  (analisar(lang, w, opts)?.tables ?? []).flatMap((t) => t.rows.flat());

describe('QA 24/12 — auditorias da gramática', () => {
  it('ERR-224: spiritus é 4ª declinação', () => {
    const c = cells('la', 'spiritus');
    expect(c).toEqual(expect.arrayContaining(['spirituum', 'spiritui', 'spiritibus', 'spiritu']));
    expect(c).not.toContain('spiriti');
    expect(c).not.toContain('spiritorum');
    expect(cells('la', 'manus')).toContain('manibus');
    expect(cells('la', 'lacus')).toContain('lacubus');
  });

  it('ERR-224: caritate -> caritas e bonum (adjetivo) -> bonus', () => {
    expect(analisar('la', 'caritate')?.lemma).toBe('caritas');
    expect(cells('la', 'caritate')).toContain('caritatis');
    const b = analisar('la', 'bonum', { posHint: 'adjective' });
    expect(b?.lemma).toBe('bonus');
    expect(b?.tables[0].caption).toContain('Adjetivo');
  });

  it('ERR-203: cônsul e procônsul sem tabela de adjetivo (*cônsuis)', () => {
    for (const w of ['cônsul', 'procônsul']) {
      const c = cells('pt', w);
      expect(c).toContain(w.replace('ul', 'ules'));
      expect(c.some((x) => /cônsuis$/.test(x))).toBe(false);
    }
    expect(cells('pt', 'azul')).toContain('azuis');
  });
});

