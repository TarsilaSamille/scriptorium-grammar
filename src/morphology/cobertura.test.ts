import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from './adaptersSync';
import FORMAS from './__fixtures__/formas-atestadas.json';

/**
 * Cobertura: das formas que o texto bíblico traz para os 250 lemas mais
 * comuns, quantas o motor gera a partir do lema. Se o número cair abaixo do
 * mínimo, uma mudança quebrou paradigmas. Quando subir, suba o mínimo.
 */
const MINIMO: Record<keyof typeof FORMAS, number> = { grc: 97.5, la: 98.5, de: 97, en: 99, es: 99, fr: 99, it: 98, pt: 98, ru: 97.5 };
const CLASSE = { NOUN: 'noun', VERB: 'verb', ADJ: 'adjective' } as const;

/** Iguala o que é só grafia: acentos do grego (grave/agudo), v/u e j/i do latim, ё do russo. */
function iguala(lang: string, s: string): string {
  let t = s.toLowerCase().replace(/ё/g, 'е');
  if (lang === 'grc' || lang === 'la')
    t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ').replace(/j/g, 'i').replace(/v/g, 'u').replace(/æ/g, 'ae').replace(/œ/g, 'oe');
  return t.normalize('NFC');
}

describe('cobertura das formas do texto', () => {
  it.each(Object.keys(FORMAS) as (keyof typeof FORMAS)[])('%s gera as formas atestadas', (lang) => {
    const motor = loadMorphSync(lang);
    let total = 0;
    const faltam: string[] = [];
    for (const [chave, lista] of Object.entries(FORMAS[lang])) {
      const [lema, pos] = chave.split('|');
      const a = motor.analyze(lema, { posHint: CLASSE[pos as keyof typeof CLASSE], surface: lema }, 'pt');
      const texto = (a?.tables ?? []).flatMap((t) => t.rows.flat()).join(' ').replace(/([\p{L}\p{M}]+)\(ν\)/gu, '$1 $1ν');
      const geradas = new Set(texto.split(/[^\p{L}\p{M}]+/u).map((x) => iguala(lang, x)));
      geradas.add(iguala(lang, lema));
      for (const f of lista.split(' ')) {
        total++;
        if (!geradas.has(iguala(lang, f.replace(/[⸀-⸅]/g, '')))) faltam.push(`${lema}:${f}`);
      }
    }
    const cobertura = Math.floor((1000 * (total - faltam.length)) / total) / 10;
    expect(cobertura, `faltam ${faltam.length} de ${total}: ${faltam.slice(0, 25).join(', ')}`).toBeGreaterThanOrEqual(MINIMO[lang]);
  });
});
