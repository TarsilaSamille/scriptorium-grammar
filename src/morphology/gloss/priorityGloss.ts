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
    terra: { pt: 'solo, chão, planeta Terra, região', en: 'earth / land' },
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
    amamos: { pt: 'amamos (1ª pl do presente / pretérito)', en: 'we love / we loved (amar)', es: 'amamos (1.ª pl del presente / pretérito)' },
    amasteis: { pt: 'amar (2ª pl do pretérito)', en: 'you loved (preterite of amar)', es: 'amar (2.ª pl del pretérito simple)' },
    amaron: { pt: 'amar (3ª pl do pretérito)', en: 'they loved (preterite of amar)', es: 'amar (3.ª pl del pretérito simple)' },
    era: { pt: 'era — passado de ser', en: 'was — past of ser' },
  },
  en: {
    created: { pt: 'criar (passado de create); criado', en: 'created — past of create' },
    moved: { pt: 'moveu', en: 'moved' },
  },
  fr: {
    créa: { pt: 'criou', en: 'created' },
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
    'ἦν': { pt: 'era (imperfeito de εἰμί)', en: 'was (imperf. of εἰμί)' },
    'ὁ': { pt: 'o — artigo definido masc. nom. sg.', en: 'the — def. art. masc. nom. sg.' },
    'ἡ': { pt: 'a — artigo definido fem. nom. sg.', en: 'the — def. art. fem. nom. sg.' },
    'τό': { pt: 'o — artigo definido neutro nom./acus. sg.', en: 'the — def. art. neut. nom./acc. sg.' },
    'τοῦ': { pt: 'do — gen. sg. masc./neutro', en: 'of the — gen. sg. masc./neut.' },
    'τῆς': { pt: 'da — gen. sg. fem.', en: 'of the — gen. sg. fem.' },
    'τῷ': { pt: 'ao — dat. sg. masc./neutro', en: 'to/for the — dat. sg. masc./neut.' },
    'τῇ': { pt: 'à — dat. sg. fem.', en: 'to/for the — dat. sg. fem.' },
    'τόν': { pt: 'o — acus. sg. masc.', en: 'the — acc. sg. masc.' },
    'τήν': { pt: 'a — acus. sg. fem.', en: 'the — acc. sg. fem.' },
    'οἱ': { pt: 'os — nom. pl. masc.', en: 'the — nom. pl. masc.' },
    'αἱ': { pt: 'as — nom. pl. fem.', en: 'the — nom. pl. fem.' },
    'τά': { pt: 'os, as — nom./acus. pl. neutro', en: 'the — nom./acc. pl. neut.' },
    'τῶν': { pt: 'dos, das — gen. pl.', en: 'of the — gen. pl.' },
    'τοῖς': { pt: 'aos — dat. pl. masc./neutro', en: 'to/for the — dat. pl. masc./neut.' },
    'ταῖς': { pt: 'às — dat. pl. fem.', en: 'to/for the — dat. pl. fem.' },
    'τούς': { pt: 'os — acus. pl. masc.', en: 'the — acc. pl. masc.' },
    'τάς': { pt: 'as — acus. pl. fem.', en: 'the — acc. pl. fem.' },
    'ὃ': { pt: 'que; o qual — pronome relativo', en: 'who; which — relative pronoun' },
    'τις': { pt: 'algum, certo — pron. indefinido', en: 'someone, a certain — indef. pron.' },
    'τι': { pt: 'algo, algum — pron. indefinido neutro', en: 'something, anything — indef. pron. neut.' },
    'οὐδείς': { pt: 'nenhum — masc.', en: 'no one, none — masc.' },
    'οὐδεμία': { pt: 'nenhuma — fem.', en: 'no one, none — fem.' },
    'οὐδέν': { pt: 'nada; nenhum — neutro', en: 'nothing; none — neut.' },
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
    は: { pt: '(partícula de tópico)', en: '(topic particle)' },
    が: { pt: '(partícula de sujeito)', en: '(subject particle)' },
    を: { pt: '(partícula de objeto direto)', en: '(direct object particle)' },
    に: { pt: 'em; para; a (partícula)', en: 'in; to; at (particle)' },
    で: { pt: 'em; com; por meio de (partícula)', en: 'at; in; by means of (particle)' },
    へ: { pt: 'para; em direção a (partícula)', en: 'toward; to (particle)' },
    の: { pt: 'de (partícula possessiva/genitiva)', en: 'of (possessive/genitive particle)' },
    も: { pt: 'também (partícula)', en: 'also; too (particle)' },
    や: { pt: 'e (lista aberta — partícula)', en: 'and (non-exhaustive list — particle)' },
    から: { pt: 'de; desde; porque (partícula)', en: 'from; because (particle)' },
    まで: { pt: 'até (partícula)', en: 'until; up to (particle)' },
    か: { pt: '(partícula interrogativa)', en: '(question particle)' },
    ね: { pt: 'né?; não é? (partícula de confirmação)', en: "right?; isn't it? (confirmation particle)" },
    よ: { pt: '(partícula de ênfase / afirmação)', en: '(emphasis / assertion particle)' },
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
    'فَكَانَ': { pt: 'e foi / e houve', en: 'and it was / and there was' },
    'إِسْلام': { pt: 'submissão; entrega (raiz س ل م)', en: 'submission; surrender; Islam (root s-l-m)' },
    'إسلام': { pt: 'submissão; entrega (raiz س ل م)', en: 'submission; surrender; Islam (root s-l-m)' },
    // QA 2.1: paradigma vocalizado de ذهب ('ir') separado do substantivo ذَهَب ('ouro')
    'ذَهَبَ': { pt: 'ele foi; partiu', en: 'he went; departed' },
    'ذَهَبَتْ': { pt: 'ela foi; partiu', en: 'she went; departed' },
    'ذَهَبْتَ': { pt: 'tu foste (m); partiste', en: 'you went (m. sg.)' },
    'ذَهَبْتِ': { pt: 'tu foste (f); partiste', en: 'you went (f. sg.)' },
    'ذَهَبْتُ': { pt: 'eu fui; parti', en: 'I went; departed' },
    'ذَهَبْنَا': { pt: 'nós fomos; partimos', en: 'we went; departed' },
    'ذَهَبْتُمْ': { pt: 'vós fostes (m)', en: 'you went (m. pl.)' },
    'ذَهَبْتُنَّ': { pt: 'vós fostes (f)', en: 'you went (f. pl.)' },
    'ذَهَبُوا': { pt: 'eles foram; partiram', en: 'they went (m.)' },
    'ذَهَبْنَ': { pt: 'elas foram; partiram', en: 'they went (f.)' },
    'أَذْهَبُ': { pt: 'eu vou; irei', en: 'I go; I will go' },
    'تَذْهَبُ': { pt: 'tu vais (m); ela vai', en: 'you go (m. sg.); she goes' },
    'تَذْهَبِينَ': { pt: 'tu vais (f)', en: 'you go (f. sg.)' },
    'يَذْهَبُ': { pt: 'ele vai; irá', en: 'he goes; he will go' },
    'نَذْهَبُ': { pt: 'nós vamos; iremos', en: 'we go; we will go' },
    'تَذْهَبُونَ': { pt: 'vós ides (m)', en: 'you go (m. pl.)' },
    'تَذْهَبْنَ': { pt: 'vós ides (f)', en: 'you go (f. pl.)' },
    'يَذْهَبُونَ': { pt: 'eles vão; irão', en: 'they go (m.)' },
    'يَذْهَبْنَ': { pt: 'elas vão; irão', en: 'they go (f.)' },
    'أُذْهَبُ': { pt: 'sou levado', en: 'I am taken/led' },
    'تُذْهَبُ': { pt: 'és levado; ela é levada', en: 'you are taken; she is taken' },
    'يُذْهَبُ': { pt: 'é levado; vai-se', en: 'he is taken; it is gone' },
    'نُذْهَبُ': { pt: 'somos levados', en: 'we are taken' },
    'اِذْهَبْ': { pt: 'vai! (m. sg.)', en: 'go! (m. sg. imperative)' },
    'اِذْهَبِي': { pt: 'vai! (f. sg.)', en: 'go! (f. sg. imperative)' },
    'اِذْهَبُوا': { pt: 'ide! (m. pl.)', en: 'go! (m. pl. imperative)' },
    'اِذْهَبْنَ': { pt: 'ide! (f. pl.)', en: 'go! (f. pl. imperative)' },
    'ذَهَاب': { pt: 'ida; partida (masdar)', en: 'going; departure (verbal noun)' },
    'ذَاهِب': { pt: 'indo; que vai (particípio ativo)', en: 'going (active participle)' },
    'مَذْهُوب': { pt: 'levado; ido (particípio passivo)', en: 'taken; gone (passive participle)' },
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
    들었더니: { pt: 'ouviu; escutou', en: 'heard; listened' },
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
    // QA 2.4: Nif'al Futuro (passivo) e demais formas apontadas de כתב
    'יִכָּתֵב': { pt: 'será escrito (ele)', en: 'it/he will be written' },
    'תִּכָּתֵב': { pt: 'serás escrito; será escrita', en: 'you/she will be written' },
    'תִּכָּתֵבִי': { pt: 'serás escrita (tu f.)', en: 'you (f. sg.) will be written' },
    'אֶכָּתֵב': { pt: 'serei escrito', en: 'I will be written' },
    'יִכָּתֵבוּ': { pt: 'serão escritos (eles)', en: 'they (m.) will be written' },
    'תִּכָּתֵבוּ': { pt: 'sereis escritos; serão escritas', en: 'you/they (f.) will be written' },
    'נִכָּתֵב': { pt: 'seremos escritos', en: 'we will be written' },
    'נִכְתְּבָה': { pt: 'foi escrita (ela)', en: 'she/it was written' },
    'נִכְתְּבוּ': { pt: 'foram escritos', en: 'they were written' },
    'כִּתְבִי': { pt: 'escreve! (f. sg.)', en: 'write! (f. sg.)' },
    'כְּתֹבְנָה': { pt: 'escrevei! (f. pl.)', en: 'write! (f. pl.)' },
    // QA 3.2: Êxodo 2 (sem vazamento indonésio)
    'לֵוִי': { pt: 'Levi; levita', en: 'Levi; Levite' },
    'גֹּמֶא': { pt: 'papiro; junco', en: 'papyrus; bulrush' },
    'גמא': { pt: 'papiro; junco', en: 'papyrus; bulrush' },
    'הַדָּבָר': { pt: 'a palavra; a coisa', en: 'the word; the thing' },
  },
  zh: {
    沒有: { pt: 'não ter; não haver', en: 'not have; there is not' },
    没有: { pt: 'não ter; não haver', en: 'not have; there is not' },
    算不得: { pt: 'nada valer; não contar como', en: 'be nothing; count for nothing' },
    凡事: { pt: 'todas as coisas; tudo', en: 'all things' },
  },
};

const EDGE_PUNCT = /^[\s.,;:!?…"'()\[\]«»·—–-]+|[\s.,;:!?…"'()\[\]«»·—–-]+$/g;
const HEB_NIQQUD = /[\u05B0-\u05C7]/;
const AR_HARAKAT = /[\u064B-\u065F\u0670]/;

function stripEdgePunct(s: string): string {
  return s.trim().replace(EDGE_PUNCT, '');
}

function hasVocalization(lang: string, s: string): boolean {
  if (lang === 'heb') return HEB_NIQQUD.test(s);
  if (lang === 'ar') return AR_HARAKAT.test(s);
  if (lang === 'grc') return /[\u0300-\u036F]/.test(s.normalize('NFD'));
  return false;
}

function normKey(s: string): string {
  return stripEdgePunct(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\u0591-\u05C7\u064B-\u065F\u0670]/g, '')
    .normalize('NFC')
    .toLowerCase();
}

type PriorityGlossEntry = Gloss & { es?: string; id?: string };

const NORMED: Record<string, Map<string, PriorityGlossEntry>> = {};
// Apenas entradas originalmente SEM niqqud/harakat: impede que uma forma
// vocalizada hebraica/árabe (ex.: יִכָּתֵב Nif'al) caia em outra forma
// vocalizada distinta (ex.: יִכְתֹב Pa'al) por remoção de vogais.
const BARE_UNVOCALIZED: Record<string, Map<string, PriorityGlossEntry>> = {};

// Mesma regra do glossLookup: em hebraico a forma apontada exata vence a
// chave dobrada. Sem isto שָׂמִים e שָׁמַיִם colidiriam em `שמימ`.
const HEBREW_CANTILLATION = /[\u0591-\u05AF\u05BD\u05C0\u05C3-\u05C6]/g;
function exactKey(lang: string, s: string): string {
  const n = stripEdgePunct(s).normalize('NFC').toLowerCase();
  return lang === 'heb' ? n.replace(HEBREW_CANTILLATION, '') : n;
}
const EXACT: Record<string, Map<string, PriorityGlossEntry>> = {};

export function rebuildPriorityGlossIndex(): void {
  for (const key of Object.keys(NORMED)) delete NORMED[key];
  for (const key of Object.keys(BARE_UNVOCALIZED)) delete BARE_UNVOCALIZED[key];
  for (const key of Object.keys(EXACT)) delete EXACT[key];
  for (const [lang, entries] of Object.entries(PRIORITY_GLOSS)) {
    const nMap = new Map<string, PriorityGlossEntry>();
    const uMap = new Map<string, PriorityGlossEntry>();
    const eMap = new Map<string, PriorityGlossEntry>();
    for (const [k, v] of Object.entries(entries)) {
      const nk = normKey(k);
      nMap.set(nk, v);
      if (!hasVocalization(lang, k)) uMap.set(nk, v);
      eMap.set(exactKey(lang, k), v);
    }
    NORMED[lang] = nMap;
    BARE_UNVOCALIZED[lang] = uMap;
    EXACT[lang] = eMap;
  }
}

rebuildPriorityGlossIndex();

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
  const bare = BARE_UNVOCALIZED[lang];
  const lookupFallback = (w: string): PriorityGlossEntry | undefined => {
    if (!w) return undefined;
    return hasVocalization(lang, w) ? bare?.get(normKey(w)) : map.get(normKey(w));
  };
  // Chave exata primeiro em TODOS os idiomas: `amo` (presente) e `amó`
  // (pretérito) normalizam para a mesma chave e o Map de normKey sobrescrevia
  // a entrada do presente com a do pretérito. Heb/ar já seguiam esta regra.
  const g =
    exact?.get(exactKey(lang, lemma)) ??
    exact?.get(exactKey(lang, surface)) ??
    lookupFallback(lemma) ??
    lookupFallback(surface);
  if (!g) return null;
  if (appLang === 'es' && g.es) return g.es;
  if (appLang === 'id' && g.id) return g.id;
  return appLang === 'en' ? g.en : g.pt;
}
