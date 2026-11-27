// Glosas prioritárias: vencem glosas ruidosas de dicionário/Strong.
// Espelho do antigo PRIORITY_GLOSS_RAW do Kotlin (gen_grammar_data.py).
// Fonte única do Mobile e do Web depois da ponte via bundle.

import type { Gloss } from './glossTable';

export const PRIORITY_GLOSS: Record<string, Record<string, Gloss>> = {
  pt: { maligno: { pt: 'mau; perverso; o Maligno', en: 'evil; wicked; the Evil One' } },
  ja: { 耐える: { pt: 'suportar; aguentar', en: 'endure; bear' } },
  ar: {
    كثير: { pt: 'muito; muitos', en: 'many; much' },
    كثيرون: { pt: 'muitos', en: 'many' },
    كثيرين: { pt: 'muitos (obl.)', en: 'many (obl.)' },
  },
  ko: {
    서다: { pt: 'ficar firme; estar de pé', en: 'stand; stand firm' },
    서기: { pt: 'ficar firme; estar de pé', en: 'standing; stand firm' },
    입다: { pt: 'vestir; pôr; revestir-se', en: 'put on; wear' },
    입으라: { pt: 'vestir; pôr (imperativo)', en: 'put on (imperative)' },
    전신갑주: { pt: 'toda a armadura; armadura completa', en: 'full armor' },
    전신갑주를: { pt: 'toda a armadura; armadura completa', en: 'full armor' },
    악하다: { pt: 'mau; perverso; maligno', en: 'evil; wicked' },
    악한: { pt: 'mau; perverso; maligno', en: 'evil; wicked' },
    대적하다: { pt: 'resistir; opor-se; enfrentar', en: 'withstand; resist; oppose' },
    대적하고: { pt: 'resistir; opor-se; enfrentar', en: 'withstand; resist' },
  },
  id: { 'tiba-tiba': { pt: 'de repente; subitamente', en: 'suddenly' } },
  zh: {
    沒有: { pt: 'não ter; não haver', en: 'not have; there is not' },
    没有: { pt: 'não ter; não haver', en: 'not have; there is not' },
    算不得: { pt: 'nada valer; não contar como', en: 'be nothing; count for nothing' },
    凡事: { pt: 'todas as coisas; tudo', en: 'all things' },
  },
};

function normKey(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\u0591-\u05C7\u064B-\u065F\u0670]/g, '')
    .normalize('NFC')
    .toLowerCase();
}

const NORMED: Record<string, Map<string, Gloss>> = Object.fromEntries(
  Object.entries(PRIORITY_GLOSS).map(([lang, entries]) => [
    lang,
    new Map(Object.entries(entries).map(([k, v]) => [normKey(k), v])),
  ]),
);

/** Glosa prioritária (lemma ou superfície), no idioma do app (pt/en). */
export function priorityLemmaGloss(
  lang: string,
  lemma: string,
  surface = '',
  appLang = 'pt',
): string | null {
  const map = NORMED[lang];
  if (!map) return null;
  const g = map.get(normKey(lemma)) ?? map.get(normKey(surface));
  if (!g) return null;
  return appLang === 'en' ? g.en : g.pt;
}
