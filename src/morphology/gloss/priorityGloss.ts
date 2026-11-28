// Glosas prioritárias: vencem glosas ruidosas de dicionário/Strong.
// Espelho do antigo PRIORITY_GLOSS_RAW do Kotlin (gen_grammar_data.py).
// Fonte única do Mobile e do Web depois da ponte via bundle.

import type { Gloss } from './glossTable';

export const PRIORITY_GLOSS: Record<string, Record<string, Gloss>> = {
  pt: {
    maligno: { pt: 'mau; perverso; o Maligno', en: 'evil; wicked; the Evil One' },
    pelo: { pt: 'por + o (contração)', en: 'by the (por + o)' },
    // Presente de faltar (3ª sg) antes do substantivo: "carência" era a glosa
    // exibida na Gramática de faltar.
    falta: { pt: 'faltar (3ª sg do presente); falta (substantivo)', en: 'lacks; lack (noun)' },
    falto: { pt: 'faltoso; com falta', en: 'lacking; wanting' },
    comigo: { pt: 'com mim', en: 'with me' },
  },
  es: {
    falto: { pt: 'faltar (1ª sg); faltoso (adjetivo)', en: 'I lack; lacking (adjective)' },
    faltas: { pt: 'faltar (2ª sg); faltas (substantivo)', en: 'you lack; faults (noun)' },
    pastor: { pt: 'pastor', en: 'shepherd' },
  },
  en: {
    created: { pt: 'criar (passado de create); criado', en: 'created — past of create' },
  },
  fr: {
    est: { pt: 'é; está (être)', en: 'is (être)' },
    sont: { pt: 'são; estão (être)', en: 'are (être)' },
    sommes: { pt: 'somos; estamos (être)', en: 'are — 1st pl. (être)' },
    étais: { pt: 'era; eras (être)', en: 'was — 1st/2nd sg. (être)' },
    fus: { pt: 'fui; foste (être)', en: 'was — 1st/2nd sg. (être)' },
    condamnation: { pt: 'condenação', en: 'condemnation' },
  },
  grc: {
    'αὐτοῦ': { pt: 'dele; seu', en: 'of him; his' },
    'αὐτός': { pt: 'ele; mesmo', en: 'himself; he' },
  },
  ru: {
    словах: { pt: 'palavras (locativo)', en: 'words (locative)' },
    светить: { pt: 'brilhar; iluminar', en: 'to shine; to give light' },
    светил: { pt: 'brilhou; iluminou', en: 'shone; illuminated' },
    светили: { pt: 'brilhavam; iluminavam', en: 'shone; illuminated' },
  },
  ja: {
    耐える: { pt: 'suportar; aguentar', en: 'endure; bear' },
    乏しい: { pt: 'pobre; necessitado; sem recursos', en: 'poor; needy; destitute' },
    乏しく: { pt: 'pobre; necessitado (adverbial)', en: 'poorly; in need (adverbial)' },
  },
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
  // Ml 2:2 — scriptorium-grammar@9d9c19d. A ordem das chaves preserva
  // שָׂמִים (participio de שׂים) distinto de שָׁמַיִם (céus).
  heb: {
    'לָתֵת': { pt: 'dar; para dar', en: 'giving; to give' },
    'לָתֶת': { pt: 'dar; para dar', en: 'giving; to give' },
    'שָׂמִים': { pt: 'pondo; colocando', en: 'putting; laying' },
    'שָׂמִים': { pt: 'pondo; colocando', en: 'putting; laying' },
    'שָׁמַיִם': { pt: 'céus', en: 'heavens; skies' },
    'שָׁמָיִם': { pt: 'céus', en: 'heavens; skies' },
    'אֵינְכֶם': { pt: 'vós não sois; vocês não são', en: 'you are not; not you' },
    'אָרֹותִיהָ': { pt: 'já as amaldiçoei', en: 'already cursed' },
    'בָּרְאָה': { pt: 'criou (ela); criar', en: 'she created; to create' },
  },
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

// Mesma regra do glossLookup: em hebraico a forma apontada exata vence a
// chave dobrada. Sem isto שָׂמִים e שָׁמַיִם colidiriam em `שמימ`.
const HEBREW_CANTILLATION = /[\u0591-\u05AF\u05BD\u05C0\u05C3-\u05C6]/g;
function exactKey(lang: string, s: string): string {
  const n = s.normalize('NFC').toLowerCase();
  return lang === 'heb' ? n.replace(HEBREW_CANTILLATION, '') : n;
}
const EXACT: Record<string, Map<string, Gloss>> = Object.fromEntries(
  Object.entries(PRIORITY_GLOSS).map(([lang, entries]) => [
    lang,
    new Map(Object.entries(entries).map(([k, v]) => [exactKey(lang, k), v])),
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
  const exact = EXACT[lang];
  const g =
    (lang === 'heb' ? exact?.get(exactKey(lang, lemma)) ?? exact?.get(exactKey(lang, surface)) : undefined) ??
    map.get(normKey(lemma)) ??
    map.get(normKey(surface));
  if (!g) return null;
  return appLang === 'en' ? g.en : g.pt;
}
