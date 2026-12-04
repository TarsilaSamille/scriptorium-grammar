// Desambiguação contextual leve para homógrafos usando tokens vizinhos no versículo.
// Infere um posHint confiável (noun | verb | adjective) quando não há etiqueta do dicionário,
// olhando o token imediatamente anterior (artigo, preposição, pronome sujeito, auxiliar, negação).

import { loadMorphSync, type LangTab } from './adaptersSync';
import type { NormAnalysis } from './analysis';
import type { WordClassId } from './wordClasses';

export type ContextPosHint = 'noun' | 'verb' | 'adjective' | null;

export interface ContextDisambiguation {
  posHint: ContextPosHint;
  reason: string | null;
}

const NORM_TOKEN = (s: string): string =>
  s
    .trim()
    .replace(/^[\s.,;:!?¡¿"'«»“”‘’()[\]{}—–-]+|[\s.,;:!?¡¿"'«»“”‘’()[\]{}—–-]+$/g, '')
    .toLowerCase();

const NOUN_TRIGGERS: Partial<Record<LangTab, Set<string>>> = {
  pt: new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'ao', 'à', 'aos', 'às', 'pelo', 'pela', 'meu', 'minha', 'teu', 'tua', 'seu', 'sua', 'nosso', 'nossa', 'este', 'esta', 'esse', 'essa', 'aquele', 'aquela']),
  es: new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'del', 'al', 'mi', 'tu', 'su', 'mis', 'tus', 'sus', 'nuestro', 'nuestra', 'este', 'esta', 'ese', 'esa', 'aquel', 'aquella']),
  fr: new Set(['le', 'la', 'les', 'un', 'une', 'des', 'du', 'au', 'aux', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'notre', 'votre', 'leur', 'ce', 'cet', 'cette', 'ces']),
  it: new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'del', 'dello', 'della', 'dei', 'degli', 'delle', 'al', 'nel', 'sul', 'mio', 'mia', 'tuo', 'tua', 'suo', 'sua', 'questo', 'questa', 'quello', 'quella']),
  en: new Set(['the', 'a', 'an', 'my', 'thy', 'your', 'his', 'her', 'its', 'our', 'their', 'this', 'that', 'these', 'those', 'every', 'each']),
  de: new Set(['der', 'die', 'das', 'des', 'dem', 'den', 'ein', 'eine', 'einen', 'einem', 'einer', 'mein', 'dein', 'sein', 'ihr', 'unser', 'euer', 'dieser', 'diese', 'dieses']),
  grc: new Set(['ὁ', 'ἡ', 'τό', 'τοῦ', 'τῆς', 'τῷ', 'τῇ', 'τόν', 'τήν', 'οἱ', 'αἱ', 'τά', 'τῶν', 'τοῖς', 'ταῖς', 'τούς', 'τάς']),
  la: new Set(['in', 'ad', 'ex', 'de', 'cum', 'per', 'pro', 'sub', 'super', 'inter', 'coram', 'contra', 'ante', 'post']),
  ru: new Set(['в', 'на', 'из', 'с', 'по', 'к', 'от', 'о', 'об', 'у', 'под', 'над', 'мой', 'твой', 'свой', 'наш', 'ваш', 'этот', 'эта', 'это', 'тот', 'та', 'то']),
  id: new Set(['sang', 'para', 'seorang', 'sebuah', 'di', 'ke', 'dari', 'pada', 'dalam']),
};

const VERB_TRIGGERS: Partial<Record<LangTab, Set<string>>> = {
  pt: new Set(['eu', 'tu', 'ele', 'ela', 'nós', 'vós', 'eles', 'elas', 'não', 'nunca', 'jamais', 'já', 'ainda', 'se', 'me', 'te', 'lhe', 'nos', 'vos']),
  es: new Set(['yo', 'tú', 'él', 'ella', 'nosotros', 'vosotros', 'ellos', 'ellas', 'no', 'nunca', 'jamás', 'ya', 'se', 'me', 'te', 'le', 'nos', 'os', 'he', 'has', 'ha', 'hemos', 'han']),
  fr: new Set(['je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles', 'ne', 'n', 'ai', 'as', 'a', 'avons', 'avez', 'ont']),
  it: new Set(['io', 'tu', 'lui', 'lei', 'noi', 'voi', 'loro', 'non', 'ho', 'hai', 'ha', 'abbiamo', 'avete', 'hanno']),
  en: new Set(['i', 'thou', 'he', 'she', 'we', 'ye', 'you', 'they', 'to', 'will', 'shall', 'would', 'should', 'can', 'could', 'may', 'might', 'must', 'do', 'does', 'did', 'doth', 'didst', 'shalt', 'wilt', 'not']),
  de: new Set(['ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'nicht', 'kann', 'will', 'soll', 'muss', 'darf', 'mag', 'hat', 'habe', 'haben', 'wird', 'werden']),
  grc: new Set(['οὐ', 'οὐκ', 'οὐχ', 'μή', 'ἐγώ', 'σύ', 'ἡμεῖς', 'ὑμεῖς']),
  la: new Set(['ego', 'tu', 'nos', 'vos', 'non', 'ne', 'ut']),
  ru: new Set(['я', 'ты', 'он', 'она', 'оно', 'мы', 'вы', 'они', 'не', 'буду', 'будешь', 'будет', 'будем', 'будете', 'будут']),
  heb: new Set(['לֹא', 'לא', 'אַל', 'אל', 'אֲנִי', 'אני', 'אָנֹכִי', 'אנכי', 'אַתָּה', 'אתה', 'הוּא', 'הוא', 'הִיא', 'היא']),
  ar: new Set(['لا', 'لَا', 'لم', 'لَمْ', 'لن', 'لَنْ', 'قد', 'قَدْ', 'سوف', 'سَوْفَ', 'أنا', 'أنت', 'هو', 'هي', 'نحن', 'هم']),
  id: new Set(['tidak', 'akan', 'telah', 'sudah', 'sedang', 'harus', 'dapat', 'boleh', 'saya', 'aku', 'engkau', 'kamu', 'ia', 'dia', 'kami', 'kita', 'mereka']),
};

const ADJ_TRIGGERS: Partial<Record<LangTab, Set<string>>> = {
  pt: new Set(['muito', 'tão', 'mais', 'menos', 'bastante', 'extremamente']),
  es: new Set(['muy', 'tan', 'más', 'menos', 'sumamente']),
  fr: new Set(['très', 'trop', 'plus', 'moins', 'si', 'fort']),
  it: new Set(['molto', 'troppo', 'più', 'meno', 'così']),
  en: new Set(['very', 'too', 'more', 'most', 'quite', 'so', 'exceedingly']),
  de: new Set(['sehr', 'zu', 'ganz', 'höchst']),
  ru: new Set(['очень', 'весьма', 'слишком', 'более']),
  id: new Set(['sangat', 'amat', 'terlalu', 'paling']),
};

/**
 * Infere um `posHint` contextual para `tokens[index]` a partir do token anterior
 * (e do seguinte para CJK: partículas pós-positivas em japonês/coreano).
 */
export function disambiguatePosInContext(
  lang: LangTab,
  tokens: string[],
  index: number,
): ContextDisambiguation {
  if (index < 0 || index >= tokens.length) return { posHint: null, reason: null };
  const prev = index > 0 ? NORM_TOKEN(tokens[index - 1]) : '';
  const next = index + 1 < tokens.length ? NORM_TOKEN(tokens[index + 1]) : '';

  // Japonês e coreano: partículas pós-positivas (は/が/を/の; 은/는/이/가/을/를) marcam substantivo antes delas
  if (lang === 'ja' && /^(は|が|を|の|に|へ|と|から|まで)$/.test(next)) {
    return { posHint: 'noun', reason: `seguido pela partícula nominal “${next}”` };
  }
  if (lang === 'ko' && /^(은|는|이|가|을|를|의|에|에서|으로|로)$/.test(next)) {
    return { posHint: 'noun', reason: `seguido pela partícula nominal “${next}”` };
  }
  if (lang === 'zh' && /^(的|之)$/.test(next)) {
    return { posHint: 'noun', reason: `seguido por “${next}”` };
  }

  if (prev) {
    if (NOUN_TRIGGERS[lang]?.has(prev)) {
      return { posHint: 'noun', reason: `precedido por determinante/preposição “${prev}”` };
    }
    if (VERB_TRIGGERS[lang]?.has(prev)) {
      return { posHint: 'verb', reason: `precedido por sujeito/auxiliar/negação “${prev}”` };
    }
    if (ADJ_TRIGGERS[lang]?.has(prev)) {
      return { posHint: 'adjective', reason: `precedido por advérbio de grau “${prev}”` };
    }
  }

  return { posHint: null, reason: null };
}

/**
 * Analisa `tokens[index]` usando o motor da língua com o `posHint` inferido do contexto
 * quando nenhum `explicitPosHint` foi informado.
 */
export function analyzeInContext(
  lang: LangTab,
  tokens: string[],
  index: number,
  explicitPosHint?: WordClassId | 'proper' | null,
): { analysis: NormAnalysis | null; context: ContextDisambiguation } {
  const token = tokens[index]?.trim() ?? '';
  if (!token) return { analysis: null, context: { posHint: null, reason: null } };
  const context = explicitPosHint
    ? { posHint: null, reason: null }
    : disambiguatePosInContext(lang, tokens, index);
  const posHint = explicitPosHint ?? context.posHint ?? undefined;
  const adapter = loadMorphSync(lang);
  const analysis = adapter.analyze(token, posHint ? { posHint, surface: token } : undefined);
  return { analysis, context };
}
