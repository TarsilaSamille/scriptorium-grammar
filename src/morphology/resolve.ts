// Fonte única de classe e glosa para o popup de leitura e o painel de gramática.
//
// Antes, o popup lia só a etiqueta do verbete (QUando havia) e o painel lia o
// motor morfológico: as duas telas discordavam (true = adjetivo no popup e
// substantivo no painel; a = artigo no popup e "—" no painel). Aqui as duas
// passam a consumir a MESMA resolução: classe fechada > nome próprio > regras
// da língua > etiqueta do verbete. Nunca fallback cego para substantivo.

import KJV_VERBS_JSON from '../../tabelas/en/roteador-kjv-verbos.json';
import KJV_PRONOUNS_JSON from '../../tabelas/en/roteador-kjv-pronomes.json';
import MODALS_JSON from '../../tabelas/en/roteador-modais.json';
import ADJECTIVES_JSON from '../../tabelas/en/roteador-adjetivos.json';
import EN_ADVERBS_JSON from '../../tabelas/en/roteador-adverbios.json';
import EN_IRREGULAR_VERBS_JSON from '../../tabelas/en/roteador-verbos-irregulares.json';
import ES_ADVERBS_JSON from '../../tabelas/es/roteador-adverbios.json';
import ES_CLITICS_JSON from '../../tabelas/es/roteador-cliticos.json';
import ES_CONTRACTIONS_JSON from '../../tabelas/es/roteador-contracoes.json';
import ES_ADJECTIVES_JSON from '../../tabelas/es/roteador-adjetivos.json';
import ES_FIXED_NOUNS_JSON from '../../tabelas/es/roteador-substantivos.json';
import GRC_PURE_NOUNS_JSON from '../../tabelas/grc/roteador-substantivos.json';
import POS_grc from '../../tabelas/grc/classes-corrigidas.json';
import POS_pt from '../../tabelas/pt/classes-corrigidas.json';
import POS_es from '../../tabelas/es/classes-corrigidas.json';
import POS_de from '../../tabelas/de/classes-corrigidas.json';
import POS_ja from '../../tabelas/ja/classes-corrigidas.json';
import POS_zh from '../../tabelas/zh/classes-corrigidas.json';
import POS_id from '../../tabelas/id/classes-corrigidas.json';
import POS_it from '../../tabelas/it/classes-corrigidas.json';
import POS_ko from '../../tabelas/ko/classes-corrigidas.json';
import POS_ar from '../../tabelas/ar/classes-corrigidas.json';
import POS_en from '../../tabelas/en/classes-corrigidas.json';
import POS_fr from '../../tabelas/fr/classes-corrigidas.json';
import POS_heb from '../../tabelas/heb/classes-corrigidas.json';
import POS_la from '../../tabelas/la/classes-corrigidas.json';
import POS_ru from '../../tabelas/ru/classes-corrigidas.json';
import { closedClassOf } from './closedClassDetect';
import {
  ALIASES_LEMA,
  NOTAS_HOMOGRAFOS,
  appendUniqueNotes,
  lookupHomographNotes,
  lookupLemmaAlias,
  prependUniqueNote,
  type AliasLema,
} from './jsonOverrides';
import { detectProperNoun } from './properNouns';
import { classFromTag, DETERMINER_LANGS, isClosedClass, isProperTag, ORDINAL_ADJETIVO, type WordClassId } from './wordClasses';
import { NO_ARTICLE_LANGS, normalizePos } from '../dictionary/pos';
import type { LangTab } from './adapters';

// Formas da KJV e classes fechadas que o motor resolve sem precisar de rede.
const KJV_VERBS = new Set<string>(KJV_VERBS_JSON);
const KJV_PRONOUNS = new Set<string>(KJV_PRONOUNS_JSON);
const MODALS = new Set<string>(MODALS_JSON);
const ADJECTIVES = new Set<string>(ADJECTIVES_JSON);
const EN_ADVERBS = new Set<string>(EN_ADVERBS_JSON);
const EN_IRREGULAR_VERBS = new Set<string>(EN_IRREGULAR_VERBS_JSON);

// Espanhol (RV1960): classes fechadas que caíam no fallback de substantivo.
// `no`, `se`, `del` viravam "nos", "ses", "deles" — plurais inexistentes.
const ES_ADVERBS = new Set<string>(ES_ADVERBS_JSON);
const ES_CLITICS = new Set<string>(ES_CLITICS_JSON);
const ES_CONTRACTIONS = new Set<string>(ES_CONTRACTIONS_JSON);
const ES_ADJECTIVES = new Set<string>(ES_ADJECTIVES_JSON);
const ES_FIXED_NOUNS = new Set<string>(ES_FIXED_NOUNS_JSON);

// Grego: substantivos puros em -ος que o motor reconhece e que não devem
// abrir o paradigma de adjetivo (λόγη, λόγα) quando não há POS no verbete.
const GRC_PURE_NOUNS = new Set<string>(GRC_PURE_NOUNS_JSON);

// Correções de POS para casos onde o tagger do dicionário errou.
// Chave: "${lang}/${word.lowerCase()}" -> POS correto.
// Mantido à mão enquanto o tagger não é retreinado para essas línguas.
export const POS_CORRECTIONS: Record<string, string> = (() => {
  const out = Object.create(null) as Record<string, string>;
  const fontes = { grc: POS_grc, pt: POS_pt, es: POS_es, de: POS_de, ja: POS_ja, zh: POS_zh, id: POS_id, it: POS_it, ko: POS_ko, ar: POS_ar, en: POS_en, fr: POS_fr, heb: POS_heb, la: POS_la, ru: POS_ru } as Record<string, Record<string, string>>;
  for (const [lang, formas] of Object.entries(fontes)) {
    for (const [forma, pos] of Object.entries(formas)) {
      const k = `${lang}/${forma}`;
      if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') out[k] = pos;
    }
  }
  return out;
})();

export {
  ALIASES_LEMA,
  NOTAS_HOMOGRAFOS,
  appendUniqueNotes,
  lookupHomographNotes,
  lookupLemmaAlias,
  prependUniqueNote,
  type AliasLema,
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
 * O tagger marca como DET tudo que acompanha o nome (all, todo, chaque, jeder).
 * Só é artigo o que está na lista de artigos da língua; o resto é pronome.
 */
function classeDoDet(lang: string, word?: string): WordClassId {
  const w = String(word ?? '').trim();
  if (!w) return DETERMINER_LANGS.has(lang) && NO_ARTICLE_LANGS.has(lang) ? 'determiner' : 'article';
  const daLista = closedClassOf(lang as LangTab, w);
  if (daLista === 'article') return 'article';
  // `mi`, `son`, `all`, 그 também são pronomes; quem decide é o verbete.
  if (DETERMINER_LANGS.has(lang)) return daLista === 'numeral' ? 'numeral' : 'determiner';
  if (lang === 'grc') return 'adjective';
  return daLista === 'numeral' ? 'numeral' : 'pronoun';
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
  if (fixed) return /^DET$/i.test(fixed) && lang !== 'grc' ? classeDoDet(lang, word) : classFromTag(fixed);
  const t = String(tag ?? '').trim();
  if (!t || /^(X|UNKNOWN|---)$/i.test(t)) return null;
  if (isProper(lang, word ?? '', t)) return null;
  // ERR-149: latim, russo e chinês não têm artigo, e a gramática deles põe
  // meus/todo/cada entre os pronomes (la=86, ru=77, zh=26 falsos "Artigo" na auditoria).
  if ((lang === 'la' || lang === 'ru' || lang === 'zh') && /^DET$/i.test(t)) return 'pronoun';
  if (/^DET$/i.test(t)) return classeDoDet(lang, word);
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
  if (DETERMINER_LANGS.has(lang) && /^DET$/i.test(norm)) return 'determiner';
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
  if (counts) {
    let maxCount = 0;
    let firstBest: string | undefined;
    let fallbackTied = false;
    for (const tag in counts) {
      if (!Object.prototype.hasOwnProperty.call(counts, tag)) continue;
      const n = counts[tag];
      if (n <= 0) continue;
      if (n > maxCount) {
        maxCount = n;
        firstBest = tag;
        fallbackTied = fallback === tag;
      } else if (n === maxCount && fallback === tag) {
        fallbackTied = true;
      }
    }
    if (firstBest !== undefined) {
      return fallbackTied ? fallback : firstBest;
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
  // Correção "PROPN" (God, Gott, Dio) afirma o nome próprio; as outras o desmentem.
  correctedPos(lang, word) === 'PROPN' ||
  (!correctedPos(lang, word) &&
  (Boolean(proper) || /^(PROPN|prop\b|pr[oó]prio)/i.test(String(tag ?? '')) || (lang === 'en' && !!detectProperNoun(word))));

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
  /** Forma do texto, quando `word` é o lema. */
  forma?: string,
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
  // `membagikan` não é a preposição `bagi`, nem `penerang` o adjetivo `terang`:
  // a lista e as correções de classe só valem para a forma do texto.
  const outraForma =
    !!tag && !!forma && forma.toLowerCase() !== surface && !closedClassOf(tab, forma);
  const fromTag = tagToClass(lang, tag, outraForma ? forma : surface);
  if (fromTag && isClosedClass(fromTag)) return fromTag;
  const fechada = closedClassOf(tab, surface);
  if (fechada === 'numeral' && fromTag === 'adjective' && ORDINAL_ADJETIVO.has(lang)) return fromTag;
  if (fechada && !(fromTag && (outraForma || (fechada === 'conjunction' && fromTag === 'adverb')))) return fechada;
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
    case 'noun':
    // ERR-254: o classificador chinês (個) se comporta como nome na tela.
    case 'classifier':
      return 'noun';
    case 'verb':
    case 'verb-irregular':
    case 'verb-regular':
    case 'verb-contract':
    case 'verb-deponent':
    case 'modal':
      return 'verb';
    case 'adjective':
    case 'adjective-na':
      return 'adjective';
    case 'adverb': return 'adverb';
    case 'pronoun': return 'pronoun';
    case 'determiner': return 'determiner';
    case 'article': return 'article';
    case 'preposition': return 'preposition';
    case 'conjunction': return 'conjunction';
    case 'numeral': return 'numeral';
    case 'particle': return 'particle';
    case 'interjection': return 'interjection';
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
