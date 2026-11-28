// Busca de glosa na tabela local, por chave normalizada.

import { RAW, type Gloss } from './glossTable';

function normKey(s: string): string {
  return (
    s
      .normalize('NFD')
      // combining diacritics (grego, latim) + niqqud/te'amim (hebraico) + tashkeel (árabe)
      .replace(
        /[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\u0591-\u05C7\u064B-\u065F\u0670]/g,
        '',
      )
      .normalize('NFC')
      .toLowerCase()
  );
}

const NORMED: Record<string, Map<string, Gloss>> = {};
// Índice exato (sem remover acentos) é consultado PRIMEIRO: él ≠ el, אֵת ≠ את.
// O índice normalizado continua como fallback para LUMIÈRE/ΘΕΟΣ etc.
const EXACT: Record<string, Map<string, Gloss>> = {};

// Só a cantilação (te'amim) sai da chave exata hebraica: os pontos de
// shin/sin (U+05C1/U+05C2) e as vogais ficam, para que שָׂמִים ("pondo") não
// caia na mesma chave de שָׁמַיִם ("céus").
const HEBREW_CANTILLATION = /[\u0591-\u05AF\u05BD\u05C0\u05C3-\u05C6]/g;
function exactKey(lang: string, s: string): string {
  const n = s.normalize('NFC').toLowerCase();
  return lang === 'heb' ? n.replace(HEBREW_CANTILLATION, '') : n;
}

export function rebuildGlossIndex(): void {
  for (const key of Object.keys(NORMED)) delete NORMED[key];
  for (const key of Object.keys(EXACT)) delete EXACT[key];
  for (const [lang, map] of Object.entries(RAW)) {
    const m = new Map<string, Gloss>();
    const e = new Map<string, Gloss>();
    for (const [k, v] of Object.entries(map)) {
      m.set(normKey(k), v);
      e.set(exactKey(lang, k), v);
    }
    NORMED[lang] = m;
    EXACT[lang] = e;
  }
}

rebuildGlossIndex();

/** Glosa local do lema no idioma do site (pt/en), ou null se fora do mapa. */
export function lemmaGloss(lang: string, lemma: string, appLang: string): string | null {
  const g = EXACT[lang]?.get(exactKey(lang, lemma)) ?? NORMED[lang]?.get(normKey(lemma));
  if (!g) return null;
  return appLang === 'en' ? g.en : g.pt;
}

// MyMemory (grátis, sem chave) para lemas fora do mapa local. Grego antigo e
// hebraico vão como el/he modernos — aproximado, marcado com ~ no retorno.
