// Busca de glosa na tabela local, por chave normalizada.

import { RAW, type Gloss } from './glossTable';

const EDGE_PUNCT = /^[\s.,;:!?…"'()\[\]«»·—–-]+|[\s.,;:!?…"'()\[\]«»·—–-]+$/g;
const HEB_NIQQUD = /[\u05B0-\u05C7]/;
const AR_HARAKAT = /[\u064B-\u065F\u0670]/;

function stripEdgePunct(s: string): string {
  return s.trim().replace(EDGE_PUNCT, '');
}

function hasVocalization(lang: string, s: string): boolean {
  if (lang === 'heb') return HEB_NIQQUD.test(s);
  if (lang === 'ar') return AR_HARAKAT.test(s);
  return false;
}

function normKey(s: string): string {
  return (
    stripEdgePunct(s)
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

const NORMED: Record<string, Map<string, Gloss>> = Object.create(null);
// Chave sem vogais (apenas entradas originalmente sem niqqud/harakat):
// impede que uma forma vocalizada (ex.: יִכָּתֵב Nif'al ou כִּתְבוּ Imperativo)
// caia por fallback em outra forma vocalizada distinta (יִכְתֹב / כָּתְבוּ).
const BARE_UNVOCALIZED: Record<string, Map<string, Gloss>> = Object.create(null);
// Índice exato (sem remover acentos) é consultado PRIMEIRO: él ≠ el, אֵת ≠ את.
// O índice normalizado continua como fallback para LUMIÈRE/ΘΕΟΣ etc.
const EXACT: Record<string, Map<string, Gloss>> = Object.create(null);

// Só a cantilação (te'amim) sai da chave exata hebraica: os pontos de
// shin/sin (U+05C1/U+05C2) e as vogais ficam, para que שָׂמִים ("pondo") não
// caia na mesma chave de שָׁמַיִם ("céus").
const HEBREW_CANTILLATION = /[\u0591-\u05AF\u05BD\u05C0\u05C3-\u05C6]/g;
function exactKey(lang: string, s: string): string {
  const n = stripEdgePunct(s).normalize('NFC').toLowerCase();
  return lang === 'heb' ? n.replace(HEBREW_CANTILLATION, '') : n;
}

export function rebuildGlossIndex(): void {
  for (const key of Object.keys(NORMED)) delete NORMED[key];
  for (const key of Object.keys(BARE_UNVOCALIZED)) delete BARE_UNVOCALIZED[key];
  for (const key of Object.keys(EXACT)) delete EXACT[key];
  for (const [lang, map] of Object.entries(RAW)) {
    const m = new Map<string, Gloss>();
    const u = new Map<string, Gloss>();
    const e = new Map<string, Gloss>();
    for (const [k, v] of Object.entries(map)) {
      const nk = normKey(k);
      m.set(nk, v);
      if (!hasVocalization(lang, k)) u.set(nk, v);
      e.set(exactKey(lang, k), v);
    }
    NORMED[lang] = m;
    BARE_UNVOCALIZED[lang] = u;
    EXACT[lang] = e;
  }
}

rebuildGlossIndex();

/** Glosa local do lema no idioma do site (pt/en), ou null se fora do mapa. */
export function lemmaGloss(lang: string, lemma: string, appLang: string): string | null {
  const exactHit = EXACT[lang]?.get(exactKey(lang, lemma));
  const g =
    exactHit ??
    (hasVocalization(lang, lemma)
      ? BARE_UNVOCALIZED[lang]?.get(normKey(lemma))
      : NORMED[lang]?.get(normKey(lemma)));
  if (!g) return null;
  return appLang === 'en' ? g.en : g.pt;
}

// MyMemory (grátis, sem chave) para lemas fora do mapa local. Grego antigo e
// hebraico vão como el/he modernos — aproximado, marcado com ~ no retorno.
