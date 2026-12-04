// Glosas prioritárias: vencem glosas ruidosas de dicionário/Strong.
// Espelho do antigo PRIORITY_GLOSS_RAW do Kotlin (gen_grammar_data.py).
// Fonte única do Mobile e do Web depois da ponte via bundle.

import type { Gloss } from './glossTable';

export const PRIORITY_GLOSS: Record<string, Record<string, Gloss & { es?: string; id?: string }>> = {
  pt: {
    maligno: { pt: 'mau; perverso; o Maligno', en: 'evil; wicked; the Evil One' },
    pelo: { pt: 'por + o (contração)', en: 'by the (por + o)' },
    // Presente de faltar (3ª sg) antes do substantivo: "carência" era a glosa
    // exibida na Gramática de faltar.
    falta: { pt: 'faltar (3ª sg do presente); falta (substantivo)', en: 'lacks; lack (noun)' },
    falto: { pt: 'faltoso; com falta', en: 'lacking; wanting' },
    comigo: { pt: 'com mim', en: 'with me' },
    amo: { pt: 'amar (1ª sg do presente)', en: 'I love (present of amar)', es: 'amar (1.ª sg del presente)', id: 'aku mencintai' },
    amas: { pt: 'amar (2ª sg do presente)', en: 'you love (present of amar)', es: 'amar (2.ª sg del presente)', id: 'engkau mencintai' },
  },
  es: {
    // Células do presente de `faltar`: só o sentido verbal. O substantivo
    // `falta` e o adjetivo `falto` são homógrafos, mas não pertencem à
    // conjugação — misturá-los aqui fazia a tabela e "Onde aparece" exibirem
    // "faltas (substantivo)" / "falta (substantivo)" dentro do paradigma.
    falto: { pt: 'faltar (1ª sg do presente)', en: 'I lack (present of faltar)' },
    faltas: { pt: 'faltar (2ª sg do presente)', en: 'you lack (present of faltar)' },
    falta: { pt: 'faltar (3ª sg do presente)', en: 'he/she lacks (present of faltar)' },
    pastor: { pt: 'pastor', en: 'shepherd' },
    amo: { pt: 'amar (1ª sg do presente)', en: 'I love (present of amar)', es: 'amar (1.ª sg del presente)', id: 'aku mencintai' },
    amas: { pt: 'amar (2ª sg do presente)', en: 'you love (present of amar)', es: 'amar (2.ª sg del presente)', id: 'engkau mencintai' },
    amó: { pt: 'amar (3ª sg do pretérito)', en: 'he/she loved (preterite of amar)', es: 'amar (3.ª sg del pretérito simple)' },
    amaste: { pt: 'amar (2ª sg do pretérito)', en: 'you loved (preterite of amar)', es: 'amar (2.ª sg del pretérito simple)' },
    amamos: { pt: 'amar (1ª pl do pretérito)', en: 'we loved (preterite of amar)', es: 'amar (1.ª pl del pretérito simple)' },
    amasteis: { pt: 'amar (2ª pl do pretérito)', en: 'you loved (preterite of amar)', es: 'amar (2.ª pl del pretérito simple)' },
    amaron: { pt: 'amar (3ª pl do pretérito)', en: 'they loved (preterite of amar)', es: 'amar (3.ª pl del pretérito simple)' },
    era: { pt: 'era — passado de ser', en: 'was — past of ser' },
  },
  en: {
    created: { pt: 'criar (passado de create); criado', en: 'created — past of create' },
    moved: { pt: 'moveu', en: 'moved' },
  },
  fr: {
    crééa: { pt: 'criou', en: 'created' },
    mouvait: { pt: 'movia', en: 'moved' },
    est: { pt: 'é; está (être)', en: 'is (être)' },
    sont: { pt: 'são; estão (être)', en: 'are (être)' },
    sommes: { pt: 'somos; estamos (être)', en: 'are — 1st pl. (être)' },
    étais: { pt: 'era; eras (être)', en: 'was — 1st/2nd sg. (être)' },
    fus: { pt: 'fui; foste (être)', en: 'was — 1st/2nd sg. (être)' },
    condamnation: { pt: 'condenação', en: 'condemnation' },
    // "vous aimiez" é o imperfeito de aimer (2ª pl), não o substantivo
    // homógrafo nem a forma isolada do dicionário.
    aimiez: { pt: 'amáveis', en: 'you loved' },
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
    верили: { pt: 'creram; acreditaram', en: 'they believed' },
  },
  ja: {
    耐える: { pt: 'suportar; aguentar', en: 'endure; bear' },
    乏しい: { pt: 'pobre; necessitado; sem recursos', en: 'poor; needy; destitute' },
    乏しく: { pt: 'pobre; necessitado (adverbial)', en: 'poorly; in need (adverbial)' },
  },
  ar: {
    'كَتَبْتَ': { pt: 'tu escreveste', en: 'you wrote' },
    'كَتَبْتُ': { pt: 'eu escrevi', en: 'I wrote' },
    'كَتَبْتِ': { pt: 'tu escreveste (f)', en: 'you wrote (feminine)' },
    'كَتَبَتْ': { pt: 'ela escreveu', en: 'she wrote' },
    'لِيَكُنْ': { pt: 'que haja', 'en': 'let there be' },
    كثير: { pt: 'muito; muitos', en: 'many; much' },
    كثيرون: { pt: 'muitos', en: 'many' },
    كثيرين: { pt: 'muitos (obl.)', en: 'many (obl.)' },
  },
  ko: {
    이리라: { pt: 'será; deve ser', en: 'will be; must be' },
    이시니라: { pt: 'é; era (honorífico bíblico)', en: 'is; was (biblical honorific)' },
    하시매: { pt: 'fazendo; dizendo; quando', en: 'making; saying; when' },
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
  id: {
    'tiba-tiba': { pt: 'de repente; subitamente', en: 'suddenly' },
    cipta: { pt: 'criar', en: 'create' },
    mencipta: { pt: 'cria; criar', en: 'create; to create' },
    tercipta: { pt: 'foi criado; criado', en: 'was created; created' },
    // O verbete do dicionário traz a glosa em inglês; a Gramática em pt não
    // pode herdar "to love"/"word; say"/"we; us (excl.)".
    mengasihi: { pt: 'amar; amar muito', en: 'to love' },
    kata: { pt: 'palavra; dizer', en: 'word; say' },
    kami: { pt: 'nós (excl.)', en: 'we (excl.)' },
  },
  // Ml 2:2 — scriptorium-grammar@9d9c19d. A ordem das chaves preserva
  // שָׂמִים (participio de שׂים) distinto de שָׁמַיִם (céus).
  heb: {
    'אֵת': { pt: 'marcador de objeto direto', en: 'direct object marker' },
    'בראשית': { pt: 'no princípio', en: 'in the beginning' },
    'לָתֵת': { pt: 'dar; para dar', en: 'giving; to give' },
    'לָתֶת': { pt: 'dar; para dar', en: 'giving; to give' },
    'שָׂמִים': { pt: 'pondo; colocando', en: 'putting; laying' },
    'שָׂמִים': { pt: 'pondo; colocando', en: 'putting; laying' },
    'שָׁמַיִם': { pt: 'céus', en: 'heavens; skies' },
    'שָׁמָיִם': { pt: 'céus', en: 'heavens; skies' },
    'אֵינְכֶם': { pt: 'vós não sois; vocês não são', en: 'you are not; not you' },
    'אָרֹותִיהָ': { pt: 'já as amaldiçoei', en: 'already cursed' },
    'בָּרְאָה': { pt: 'criou (ela); criar', en: 'she created; to create' },
    // Qatal Pa'al de כתב: as formas apontadas casam no dicionário com as
    // chaves nuas (כתבו = "write!", כתבה = "this Scripture"). Na célula do
    // pretérito a leitura é verbal, não imperativo nem substantivo.
    'כָּתְבוּ': { pt: 'escreveram', en: 'they wrote' },
    'כָּתְבָה': { pt: 'escreveu', en: 'she wrote' },
    'יִכְתֹב': { pt: 'ele escreverá; escrever', en: 'he will write; to write' },
    'תִּכְתֹב': { pt: 'tu escreverás; ela escreverá', en: 'you will write; she will write' },
    'אֶכְתֹב': { pt: 'eu escreverei', en: 'I will write' },
    'יִכְתֹבוּ': { pt: 'eles escreverão', en: 'they will write' },
    'תִּכְתֹבוּ': { pt: 'elas escreverão; vós escrevereis', en: 'they will write; you will write' },
    'נִכְתֹב': { pt: 'nós escreveremos', en: 'we will write' },
    'כְּתֹב': { pt: 'escreve!', en: 'write!' },
    'כִּתְבוּ': { pt: 'escrevei!', en: 'write! (plural)' },
    'כָתֹב': { pt: 'escrever', en: 'to write' },
    'נִכְתַּב': { pt: 'foi escrito', en: 'was written' },
    'נִכְתָּב': { pt: 'escrito', en: 'written' },
    'הִכָּתֵב': { pt: 'sê escrito', en: 'be written' },
    'הִכָּתֹב': { pt: 'ser escrito', en: 'to be written' },
    'לְהִכָּתֵב': { pt: 'ser escrito', en: 'to be written' },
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

type PriorityGlossEntry = Gloss & { es?: string; id?: string };

const NORMED: Record<string, Map<string, PriorityGlossEntry>> = Object.fromEntries(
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
const EXACT: Record<string, Map<string, PriorityGlossEntry>> = Object.fromEntries(
  Object.entries(PRIORITY_GLOSS).map(([lang, entries]) => [
    lang,
    new Map(Object.entries(entries).map(([k, v]) => [exactKey(lang, k), v])),
  ]),
);

/** Glosa prioritária (lemma ou superfície), no idioma do app (pt/en/es/id). */
export function priorityLemmaGloss(
  lang: string,
  lemma: string,
  surface = '',
  appLang = 'pt',
): string | null {
  const map = NORMED[lang];
  if (!map) return null;
  const exact = EXACT[lang];
  // Chave exata primeiro em TODOS os idiomas: `amo` (presente) e `amó`
  // (pretérito) normalizam para a mesma chave e o Map de normKey sobrescrevia
  // a entrada do presente com a do pretérito. Heb/ar já seguiam esta regra.
  const g =
    exact?.get(exactKey(lang, lemma)) ??
    exact?.get(exactKey(lang, surface)) ??
    map.get(normKey(lemma)) ??
    map.get(normKey(surface));
  if (!g) return null;
  if (appLang === 'es' && g.es) return g.es;
  if (appLang === 'id' && g.id) return g.id;
  return appLang === 'en' ? g.en : g.pt;
}
