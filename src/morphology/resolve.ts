// Fonte única de classe e glosa para o popup de leitura e o painel de gramática.
//
// Antes, o popup lia só a etiqueta do verbete (QUando havia) e o painel lia o
// motor morfológico: as duas telas discordavam (true = adjetivo no popup e
// substantivo no painel; a = artigo no popup e "—" no painel). Aqui as duas
// passam a consumir a MESMA resolução: classe fechada > nome próprio > regras
// da língua > etiqueta do verbete. Nunca fallback cego para substantivo.

import { closedClassOf } from './closedClassDetect';
import { detectProperNoun } from './properNouns';
import { classFromTag, isClosedClass, isProperTag, type WordClassId } from './wordClasses';
import { normalizePos } from '../dictionary/pos';
import type { LangTab } from './adapters';

// Formas da KJV e classes fechadas que o motor resolve sem precisar de rede.
const KJV_VERBS = new Set([
  'shineth', 'maketh', 'cometh', 'goeth', 'saith', 'hath', 'doth', 'sayeth',
  'believeth', 'receiveth', 'speaketh', 'teacheth', 'loveth', 'feareth',
  'hopeth', 'calleth', 'asketh', 'seeketh', 'knocketh', 'abideth', 'dwelleth',
  'art', 'wast', 'wert', 'hast', 'hadst', 'didst', 'spake', 'brake', 'came',
  'saw', 'knew', 'gave', 'took', 'wrote', 'rose', 'knowest', 'believest',
  'multiply', 'forgive', 'forgave',
]);
const KJV_PRONOUNS = new Set(['thou', 'thee', 'thy', 'thine', 'ye', 'thyself']);
const MODALS = new Set([
  'can', 'could', 'may', 'might', 'must', 'shall', 'should', 'will', 'would', 'ought',
]);
const ADJECTIVES = new Set([
  'true', 'truer', 'truest', 'good', 'bad', 'great', 'small', 'little', 'old',
  'new', 'young', 'high', 'low', 'long', 'short', 'holy', 'righteous', 'wicked',
  'eternal', 'living', 'dead', 'first', 'last', 'full', 'empty', 'blind', 'deaf',
  'dumb', 'lame', 'sick', 'whole', 'clean', 'unclean', 'faithful', 'merciful',
  'gracious',
]);
const EN_ADVERBS = new Set([
  'not', 'very', 'too', 'also', 'now', 'then', 'today', 'always', 'never', 'often',
  'here', 'there', 'whence', 'thence', 'hence', 'whither', 'thither', 'hither',
]);
const EN_IRREGULAR_VERBS = new Set([
  'be', 'am', 'is', 'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had',
  'do', 'does', 'did', 'make', 'made', 'say', 'said', 'go', 'went', 'gone',
  'come', 'came', 'see', 'saw', 'seen', 'know', 'knew', 'known', 'take', 'took',
  'taken', 'give', 'gave', 'given', 'find', 'found', 'speak', 'spoke', 'spoken',
  'forgive', 'forgave', 'forgiven',
]);

// Espanhol (RV1960): classes fechadas que caíam no fallback de substantivo.
// `no`, `se`, `del` viravam "nos", "ses", "deles" — plurais inexistentes.
const ES_ADVERBS = new Set([
  'no', 'sí', 'ya', 'aún', 'aun', 'muy', 'más', 'menos', 'también', 'tampoco',
  'aquí', 'allí', 'ahí', 'ahora', 'siempre', 'nunca', 'jamás', 'a veces',
]);
const ES_CLITICS = new Set([
  'se', 'me', 'te', 'le', 'lo', 'la', 'nos', 'os', 'les', 'las', 'los',
]);
const ES_CONTRACTIONS = new Set(['del', 'al']);
const ES_ADJECTIVES = new Set([
  'lleno', 'llena', 'llenos', 'llenas', 'enviado', 'enviada', 'enviados',
  'enviadas', 'primero', 'primera', 'bueno', 'buena', 'grande', 'santo', 'nuevo', 'viejo', 'todo', 'toda', 'otro', 'otra', 'mucho', 'mucha',
]);
const ES_FIXED_NOUNS = new Set([
  'principio', 'principios', 'cielo', 'cielos', 'hombre', 'hombres', 'luz', 'luces',
  'pez', 'peces', 'ley', 'leyes',
]);

// Grego: substantivos puros em -ος que o motor reconhece e que não devem
// abrir o paradigma de adjetivo (λόγη, λόγα) quando não há POS no verbete.
const GRC_PURE_NOUNS = new Set(['λόγος', 'λόγοι', 'φῶς', 'φωτός', 'ἄνθρωπος', 'κόσμος']);

// Correções de POS para casos onde o tagger do dicionário errou.
// Chave: "${lang}/${word.lowerCase()}" -> POS correto.
// Mantido à mão enquanto o tagger não é retreinado para essas línguas.
export const POS_CORRECTIONS: Record<string, string> = {
  // γεννάω is an unambiguous contract verb; remove erroneous noun counts.
  'grc/γεννάω': 'VERB',
  // portugues: verbos marcados como ADP pelo tagger e adjetivos/conj comuns marcados como PROPN
  'pt/ressuscitara': 'VERB',
  'pt/pois': 'SCONJ',
  'pt/maligno': 'ADJ',
  // espanhol: verbos marcados como PROPN/ADP/etc pelo tagger
  'es/ven': 'VERB',
  'es/acechemos': 'VERB',
  'es/levanta': 'VERB',
  // falsos PROPN de início de versículo (presentes no port Kotlin do Mobile)
  'es/gozaos': 'VERB',
  'es/viendo': 'VERB',
  'es/sentándose': 'VERB',
  'es/llegó': 'VERB',
  'es/todos': 'ADJ',
  // alemão: verbos/substantivos marcados erroneamente como PROPN
  'de/ziehet': 'VERB',
  // japonês: advérbio composto não listado em partículas simples
  'ja/はじめに': 'ADV',
  'ja/初めに': 'ADV',
  'ja/いつまでも': 'ADV',
  // chinês: 說/说 marcados como NOUN antes de VERB + palavras ausentes do dicionário
  // ERR-124: 地 sozinho é o substantivo «terra» (dì); a partícula -地 só vive em compostos.
  'zh/地': 'NOUN',
  // QA1219-A9: garam = «sal» (substantivo); o dicionário trazia ADJ.
  'id/garam': 'NOUN',
  // QA1219-A11: beato é adjetivo (o plural beati já está mais abaixo).
  'it/beato': 'ADJ',
  'zh/說': 'VERB',
  'zh/说': 'VERB',
  'zh/沒有': 'VERB',
  'zh/没有': 'VERB',
  'zh/算不得': 'VERB',
  'zh/凡事': 'PRON',
  'zh/如今': 'ADV',
  'zh/雖然': 'SCONJ',
  'zh/虽然': 'SCONJ',
  'zh/若是': 'SCONJ',
  // italiano: 'olocausto' marcado como ADP pelo tagger
  'it/olocausto': 'NOUN',
  // coreano: partículas marcadas como ADV pelo tagger
  // 하나님이 é 하나님 + 이 (partícula de sujeito): não abrir como nome próprio
  // com a partícula colada no título.
  'ko/하나님이': 'NOUN',
  'ko/일에': 'ADP',
  'ko/자에게': 'ADP',
  'ko/자로': 'ADP',
  'ko/근신함을': 'ADP',
  'ko/잠언과': 'ADP',
  // M2-BUG-09: 이다 é cópula/verbo, não partícula de caso.
  'ko/이다': 'VERB',
  // QA 2.5: 말 ('palavra; discurso; cavalo') é substantivo; o verbo é 말하다/말다.
  'ko/말': 'NOUN',
  // árabe: o tagger Stanza erra nestas partículas/clíticos. A chave é SEM
  // harakat (a superfície do leitor também é limpa antes da consulta).
  'ar/في': 'ADP',
  'ar/هذا': 'PRON',
  'ar/يضيء': 'VERB',
  'ar/فِي': 'ADP',
  'ar/هذَا': 'PRON',
  'ar/يُضِيءُ': 'VERB',
  'ar/قَدْ': 'PART',
  'ar/مِنْ': 'ADP',
  'ar/مَنْ': 'PRON',
  'ar/من': 'ADP',
  'ar/قد': 'PART',
  'ar/لك': 'ADP',
  'ar/أن': 'SCONJ',
  'ar/إن': 'SCONJ',
  // QA 27/11 — correções curadas para formas que o tagger erra em todos os
  // idiomas. Eliminam os chips espúrios e as classes contraditórias no popup.
  // grego
  'grc/ἐν': 'ADP',
  'grc/πρὸς': 'ADP',
  'grc/ἦν': 'VERB',
  'grc/ὁ': 'DET',
  'grc/πάντα': 'ADJ',
  'grc/αὐτοῦ': 'PRON',
  // M2-BUG-04: o tagger marca ADJ (6) × VERB (2) e o painel abria
  // "Adjetivo (1 TABELA)" com nota de verbo contrato em -αω.
  'grc/ἀγαπάω': 'VERB',
  // inglês
  'en/created': 'VERB',
  'en/good': 'ADJ',
  'en/upon': 'ADP',
  // japonês
  'ja/牧者': 'NOUN',
  'ja/恐れません': 'VERB',
  'ja/乏い': 'ADJ',
  // alemão
  'de/weidet': 'VERB',
  'de/anfang': 'NOUN',
  'de/das': 'DET',
  'de/dasselbe': 'PRON',
  // chinês
  'zh/創造': 'VERB',
  'zh/好': 'ADJ',
  'zh/這是': 'PRON',
  // 這/这 é demonstrativo com valor pronominal na CUV; o tagger marcou DET e
  // o popup passava a exibir "artigo" depois de carregar o verbete.
  'zh/這': 'PRON',
  'zh/这': 'PRON',
  'zh/的': 'PART',
  // espanhol
  'es/faltará': 'VERB',
  'es/pastor': 'NOUN',
  'es/falto': 'ADJ',
  // francês
  'fr/suis': 'AUX',
  'fr/sont': 'AUX',
  'fr/est': 'AUX',
  'fr/sommes': 'AUX',
  'fr/fus': 'AUX',
  'fr/condamnation': 'NOUN',
  'fr/commencement': 'NOUN',
  // hebraico (chaves sem niqqud; correctedPos also testa a forma raspada)
  'heb/ברא': 'VERB',
  'heb/השמים': 'NOUN',
  'heb/טוב': 'ADJ',
  'heb/אשר': 'PRON',
  'heb/את': 'PART',
  // Formas vocalizadas (niqqud preservado): a chave exata vence sempre.
  'heb/בָּרָא': 'VERB',
  'heb/הַשָּׁמַיִם': 'NOUN',
  'heb/טוֹב': 'ADJ',
  'heb/אֲשֶׁר': 'PRON',
  'heb/אֵת': 'PART',
  // Clítico + substantivo: a forma não é só preposição nem só substantivo.
  'heb/לָרָקִיעַ': 'ADP+NOUN',
  // indonésio
  'id/dijadikan': 'VERB',
  'id/kegelapan': 'NOUN',
  // raiz adjetival: não abrir tabela de substantivo com plural gelap-gelap
  'id/gelap': 'ADJ',
  'id/dia': 'PRON',
  'id/Dia': 'PRON',
  'id/oleh': 'ADP',
  // O verbete não traz POS confiável para voz meN-/ber-: o dicionário marca
  // `berkata` como substantivo e `menjadi` como advérbio, mas as duas formas
  // são verbos derivados das raízes reais `kata` e `jadi`.
  'id/berkata': 'VERB',
  'id/menjadi': 'VERB',
  // latim
  'la/creavit': 'VERB',
  'la/inanis': 'ADJ',
  'la/his': 'PRON',
  'la/dixitque': 'VERB',
  // português
  'pt/faltará': 'VERB',
  'pt/o': 'DET',
  'pt/verdejantes': 'ADJ',
  'pt/comigo': 'PRON',
  'pt/pelo': 'ADP',
  // russo
  'ru/слово': 'NOUN',
  'ru/светит': 'VERB',
  'ru/него': 'PRON',
  // coreano
  'ko/그': 'PRON',
  'ko/좋았더라': 'ADJ',
  'ko/창조하시니라': 'VERB',
  // italiano
  'it/temerei': 'VERB',
  'it/pastore': 'NOUN',
  'en/there': 'ADV',
  'en/here': 'ADV',
  'en/now': 'ADV',
  'en/then': 'ADV',
  'en/where': 'ADV',
  'en/when': 'ADV',
  'en/how': 'ADV',
  'en/why': 'ADV',
  'en/not': 'ADV',
  'en/thus': 'ADV',
  'en/also': 'ADV',
  // ذهب e era são homógrafos: o POS do verbete (VERB/NOUN e AUX/VERB) manda,
  // senão as ocorrências nominais de "ouro" e o auxiliar `era` perdem a classe.
  'fr/créa': 'VERB',

  // === QA v1.4.251 (ERR-92..142): correções de POS por evidência do reteste ===
  // Francês: pretéritos e imperfeitos caíam como substantivo com plural sintético.
  'fr/étais': 'VERB', 'fr/était': 'VERB', 'fr/appela': 'VERB', 'fr/seront': 'VERB',
  'fr/venins': 'VERB', 'fr/venint': 'VERB', 'fr/vinînmes': 'VERB', 'fr/vininrent': 'VERB',
  'fr/vus': 'VERB', 'fr/vut': 'VERB', 'fr/vurent': 'VERB',
  'fr/prins': 'VERB', 'fr/print': 'VERB', 'fr/prinrent': 'VERB', 'fr/prirent': 'VERB', 'fr/vint': 'VERB', 'fr/vinrent': 'VERB',
  'fr/heureux': 'ADJ', 'fr/eaux': 'NOUN',
  // Italiano: passato remoto e plurais irregulares.
  'it/creò': 'VERB', 'it/creòi': 'NOUN', 'it/occhi': 'NOUN', 'it/uomini': 'NOUN',
  'it/beatii': 'ADJ', 'it/dite': 'NOUN', 'it/manii': 'NOUN',
  'it/beati': 'ADJ', 'it/dita': 'NOUN', 'it/mani': 'NOUN', 'it/tenebre': 'NOUN',
  // Alemão: adjetivo e substantivos com gênero errado.
  'de/selig': 'ADJ', 'de/Finsternis': 'NOUN', 'de/Bücher': 'NOUN', 'de/Wassern': 'NOUN',
  'de/nannte': 'VERB', 'de/vergib': 'VERB',
  // Português: formas de ser/ir, preposição e plurais.
  'pt/fosse': 'VERB', 'pt/homens': 'NOUN', 'pt/céus': 'NOUN',
  'pt/boas': 'ADJ', 'pt/bem-aventurados': 'ADJ',
  // Espanhol: plurais e subjuntivo de querer/saber.
  'es/hay': 'VERB', 'es/cielos': 'NOUN', 'es/hombres': 'NOUN', 'es/luces': 'NOUN',
  'es/bienaventurados': 'ADJ', 'es/peces': 'NOUN', 'es/leyes': 'NOUN',
  'es/sées': 'VERB', 'es/sée': 'VERB', 'es/séen': 'VERB',
  // Inglês: -ly não é advérbio em "multiply"; forgive é irregular.
  'en/multiply': 'VERB', 'en/forgive': 'VERB', 'en/forgived': 'VERB',
  // Grego: aoristos eram lidos como substantivo; artigos como adjetivo.
  'grc/ἐποίησεν': 'VERB', 'grc/ἐκάλεσεν': 'VERB', 'grc/θεοῦ': 'NOUN', 'grc/μακάριος': 'ADJ', 'grc/μακαρίου': 'ADJ', 'grc/μακάριοι': 'ADJ', 'grc/τῇ': 'DET',
  'grc/τέκνα': 'NOUN', 'grc/πόλεως': 'NOUN', 'grc/βασιλέως': 'NOUN',
  'grc/οὐρανόν': 'NOUN', 'grc/ἔρχομαι': 'VERB',
  // Coreano: partículas e lemas honríficos.
  'ko/기도': 'NOUN', 'ko/보시기에': 'VERB', 'ko/영접하는': 'VERB', 'ko/계시니라': 'VERB',
  'ko/있나니': 'VERB', 'ko/것임이요': 'NOUN',
  // Indonésio: afixos e classes.
  'id/terang': 'ADJ', 'id/datang': 'VERB', 'id/pergi': 'VERB', 'id/Firman': 'NOUN',
  'id/menciptakan': 'VERB', 'id/berfirman': 'VERB', 'id/jadilah': 'VERB',
  // Árabe: artigo/proclíticos e plural "corações".
  'ar/الْبَدْءِ': 'NOUN', 'ar/السَّمَاوَاتِ': 'NOUN', 'ar/الأَرْضَ': 'NOUN',
  'ar/النُّورَ': 'NOUN', 'ar/الْعَالَمُ': 'NOUN', 'ar/طُوبَى': 'NOUN',
  'ar/قُلُوبِ': 'NOUN', 'ar/ذَهَبَ': 'VERB',
  // Hebraico: tetragrama e pronomes.
  'heb/יְהוָה': 'PROPN', 'heb/בָּנִים': 'NOUN', 'heb/אָנֹכִי': 'PRON',
};

/** Chave exata em NFC, com apóstrofos tipográficos unificados — sem remover
 *  diacríticos. Remover niqqud fazia אֵת cair em אַתְּ e οὐ em οὗ. */
const posKey = (word: string): string =>
  word.normalize('NFC').replace(/[\u2018\u2019\u02BC]/g, "'");

/** POS corrigido: 1) chave exata em NFC; 2) fallback só por caixa. */
export function correctedPos(lang: string, word: string): string | undefined {
  const nfc = posKey(word);
  return POS_CORRECTIONS[`${lang}/${nfc}`] ?? POS_CORRECTIONS[`${lang}/${nfc.toLowerCase()}`];
}

/**
 * Classe a partir da etiqueta do verbete, com as correções que o inglês
 * exige. O pacote KJV marca `not` como PART — em inglês bíblico é advérbio
 * de negação; a nota de partícula era herdada das línguas CJK.
 */
export function tagToClass(lang: string, tag?: string, word?: string): WordClassId | null {
  // Correção de POS do tagger: se sabemos que o dicionário errou (ou faltou), usamos o POS certo.
  // Isso vem ANTES da verificação de nome próprio e de tag vazia, pois um verbete marcado como
  // PROPN pelo tagger pode ser na verdade um verbo (ex.: 'ven' em espanhol) e formas chinesas
  // ausentes do pacote ainda possuem classe lexical definida aqui.
  const fixed = correctedPos(lang, word ?? '');
  if (fixed) return classFromTag(fixed);
  const t = String(tag ?? '').trim();
  if (!t || /^(X|UNKNOWN|---)$/i.test(t)) return null;
  if (isProper(lang, word ?? '', t)) return null;
  // Indonésio não tem artigo: o DET do Stanza marca demonstrativos e
  // quantificadores (itu, suatu, segala) — entram na classe dos pronomes.
  // ERR-149: o mesmo vale para latim, russo, chinês, coreano e japonês,
  // que não têm artigo (la=86, ru=77, zh=26 falsos "Artigo" na auditoria).
  if (['id', 'la', 'ru', 'zh', 'ko', 'ja'].includes(lang) && /^DET$/i.test(t)) return 'pronoun';
  // Grego: o tagger marca quantificadores como DET (ex.: πᾶσαν); só é artigo se for ὁ/ἡ/τό.
  if (lang === 'grc' && /^DET$/i.test(t)) {
    return closedClassOf('grc', word ?? '') === 'article' ? 'article' : 'adjective';
  }
  if (lang === 'en' && /^(PART|PARTICLE)$/i.test(t)) {
    return /^(not|never|always|often|again|thus|thence|whence)$/i.test(word ?? '') ? 'adverb' : null;
  }
  if (lang === 'en' && /^(AUX)$/i.test(t)) return 'verb';
  // O tagger marcou "shineth" como NOUN, mas é verbo arcaico (-eth). Nunca
  // deixar uma tag ruidosa vencer as listas lexicais confiáveis da língua.
  // Quando a palavra está numa lista léxica, retorna a classe dessa lista
  // em vez de null (que faria o resolvedor cair para classFromTag e usar a
  // tag errada do dicionário).
  if (lang === 'en' && /^(NOUN|NN|NNS|NPROPN)$/i.test(t)) {
    const w = (word ?? '').toLowerCase();
    if (KJV_VERBS.has(w) || MODALS.has(w)) return 'verb';
    if (EN_IRREGULAR_VERBS.has(w)) return 'verb';
    if (EN_ADVERBS.has(w)) return 'adverb';
    if (ADJECTIVES.has(w)) return 'adjective';
  }
  // Partículas coreanas (ex.: 에게, 에, 로) são partículas — mantêm como 'particle'
  // em vez de serem remapeadas para 'preposition' (ERR-51).
  const surface = (word ?? '').trim().toLowerCase();
  const fechada = closedClassOf(lang as LangTab, surface);
  if (fechada === 'particle') return 'particle';
  const fromTag = classFromTag(t);
  return fromTag;
}

/**
 * Converte uma etiqueta UD explícita selecionada nos chips de "Classes possíveis"
 * para a classe correspondente, sem heurísticas lexicais que forcem a volta à
 * classe dominante (ex.: `NOUN` em "speak" precisa devolver `'noun'`).
 */
export function explicitTagToClass(lang: string, tag?: string): WordClassId | 'proper' | null {
  const norm = normalizePos(tag) ?? String(tag ?? '').trim();
  if (!norm || /^(X|UNKNOWN|---)$/i.test(norm)) return null;
  if (/^(PROPN|prop\b|pr[oó]prio)/i.test(norm) || isProperTag(norm)) return 'proper';
  if (lang === 'id' && /^DET$/i.test(norm)) return 'pronoun';
  if (lang === 'en' && /^AUX$/i.test(norm)) return 'verb';
  return classFromTag(norm);
}

/**
 * O tagger marca cada ocorrência; `pos` é só a etiqueta de UMA delas. Em
 * "in" (ADP 309 / ADV 4 / VERB 1), usar `pos` fazia o popup chamar VERBO.
 * A classe exibida deve vir da contagem dominante.
 */
export function dominantPos(
  counts?: Record<string, number> | null,
  fallback?: string,
): string | undefined {
  if (counts && Object.keys(counts).length) {
    const entries = Object.entries(counts).filter(([, n]) => n > 0);
    if (entries.length) {
      const maxCount = Math.max(...entries.map(([, n]) => n));
      const tied = entries.filter(([, n]) => n === maxCount).map(([tag]) => tag);
      if (fallback && tied.includes(fallback)) return fallback;
      return tied[0];
    }
  }
  return fallback || undefined;
}

/**
 * Detecta falsos PROPN gerados por inicial maiúscula em início de versículo
 * quando o dicionário conhece um infinitivo verbal diferente da superfície
 * (ex.: ES "Gozaos" com pos=PROPN e root="gozar").
 */
export function isLikelyFalseProperVerb(
  lang: string,
  surface: string,
  root?: string,
  pos?: string,
): boolean {
  if (!pos) return false;
  const tag = String(pos).trim();
  if (!/^(PROPN|prop\b|pr[oó]prio|VERB)/i.test(tag)) return false;
  if (!root) return false;
  const s = surface.trim().toLowerCase();
  const r = root.trim().toLowerCase();
  if (!s || !r || r === s) return false;
  if (lang === 'es' || lang === 'pt') return /(ar|er|ir|arse|erse|irse)$/.test(r);
  if (lang === 'fr') return /(er|ir|re)$/.test(r);
  if (lang === 'it') return /(are|ere|ire)$/.test(r);
  if (lang === 'de') return /(en|eln|ern)$/.test(r);
  if (lang === 'grc') return /(ω|ομαι|μι)$/.test(r);
  if (lang === 'en') return !detectProperNoun(s) && /^[a-z]+$/.test(r);
  return false;
}

/** O verbete diz que é nome próprio (direto ou pela etiqueta PROPN). */
export const isProper = (lang: string, word: string, tag?: string, proper?: boolean): boolean =>
  !correctedPos(lang, word) &&
  (Boolean(proper) || /^(PROPN|prop\b|pr[oó]prio)/i.test(String(tag ?? '')) || (lang === 'en' && !!detectProperNoun(word)));

/**
 * Classe resolvida de forma idêntica para popup e painel.
 * Prioridade: nome próprio > tabela fechada > ETIQUETA DO VERBETE > regras
 * locais > motor. Antes o motor vinha primeiro e uma etiqueta correta do
 * dicionário era ignorada — era por isso que tanta coisa errava.
 */
export function resolvedClass(
  lang: string,
  word: string,
  tag?: string,
  proper?: boolean,
  motorKind?: WordClassId | null,
): WordClassId | null {
  const surface = String(word ?? '').trim().toLowerCase();
  const tab = lang as LangTab;
  if (isProper(lang, surface, tag, proper)) return null; // 'proper' não é WordClassId
  // A tag do dicionário é dado lexical: vale mais que a lista e que o motor,
  // que não conhecem o inventário de classes do aplicativo. Quando a tag é
  // uma classe FECHADA ela manda até sobre a lista — é o caso de "segundo"/
  // "secondo" (ADP no verbete, mas na lista de numerais por ser "second").
  // Uma tag ABERTA (noun/verb) não pode apagar um membro forte da lista, como
  // "conforme", que o verbete erra como NOUN mas a lista sabe que é conjunção.
  const fromTag = tagToClass(lang, tag, surface);
  if (fromTag && isClosedClass(fromTag)) return fromTag;
  const fechada = closedClassOf(tab, surface);
  if (fechada) return fechada;
  if (fromTag) return fromTag;
  if (lang === 'en') {
    if (KJV_PRONOUNS.has(surface)) return 'pronoun';
    if (KJV_VERBS.has(surface) || MODALS.has(surface) || EN_IRREGULAR_VERBS.has(surface)) return 'verb';
    if (ADJECTIVES.has(surface)) return 'adjective';
    if (EN_ADVERBS.has(surface)) return 'adverb';
    // Nunca devolver 'noun' por falta de informação.
    return motorKind && motorKind !== 'noun' ? motorKind : null;
  }
  if (lang === 'grc') {
    if (GRC_PURE_NOUNS.has(surface)) return 'noun';
    // No grego, a classe vinda do motor é lexical explícita — não é o fallback
    // cego que a regra geral evita.
    return motorKind ?? null;
  }
  if (lang === 'es') {
    if (ES_CLITICS.has(surface)) return 'pronoun';
    if (ES_CONTRACTIONS.has(surface)) return 'preposition'; // del = de + el; al = a + el
    if (ES_ADVERBS.has(surface)) return 'adverb';
    if (ES_ADJECTIVES.has(surface)) return 'adjective';
    if (ES_FIXED_NOUNS.has(surface)) return 'noun';
    return motorKind && motorKind !== 'noun' ? motorKind : null;
  }
  return motorKind && motorKind !== 'noun' ? motorKind : null;
}

/** Classe correspondente ao `kindId` do motor morfológico. */
export function kindToClass(kind?: string | null): WordClassId | null {
  switch (kind) {
    case 'noun': return 'noun';
    case 'verb':
    case 'verb-irregular':
    case 'verb-regular':
    case 'verb-contract':
    case 'verb-deponent':
    case 'modal':
      return 'verb';
    case 'adjective': return 'adjective';
    case 'adverb': return 'adverb';
    case 'pronoun': return 'pronoun';
    case 'article': return 'article';
    case 'preposition': return 'preposition';
    case 'conjunction': return 'conjunction';
    case 'numeral': return 'numeral';
    case 'particle': return 'particle';
    // de: verb-weak/verb-strong/verb-modal; grc/heb/ar: verb-*.
    default: return kind && /^verb-/.test(kind) ? 'verb' : null;
  }
}

/**
 * Glosa sem tautologia: "= with" para "with" não é definição.
 * Quando `studyLang !== targetLang` (ex.: es → pt), cognatos idênticos
 * ("ver" = "ver", "subir" = "subir", "monte" = "monte") são glosas válidas
 * e não devem ser descartados.
 */
export function cleanGloss(
  word: string,
  gloss: string | null | undefined,
  opts?: { studyLang?: string; targetLang?: string },
): string | null {
  if (!gloss) return null;
  const g = String(gloss).trim();
  if (!g || /^(sem definição|-+|\.\.\.|…|\?)$/i.test(g)) return null;
  const crossLang = Boolean(opts?.studyLang && opts?.targetLang && opts.studyLang !== opts.targetLang);
  if (crossLang) return g;
  const norm = (s: string) =>
    s.normalize('NFD').replace(/[\u0300-\u036F]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
  const a = norm(g);
  const b = norm(word);
  if (a === b || a === `to ${b}` || a === `o ${b}` || a === `a ${b}`) return null;
  return g;
}
