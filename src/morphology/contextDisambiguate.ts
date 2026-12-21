// Desambiguação contextual leve para homógrafos usando tokens vizinhos no versículo.
// Infere um posHint confiável (noun | verb | adjective) quando não há etiqueta do dicionário,
// olhando o token imediatamente anterior (artigo, preposição, pronome sujeito, auxiliar, negação).

import NOUN_TRIGGERS_JSON_pt from '../../tabelas/pt/antes-de-substantivo.json';
import NOUN_TRIGGERS_JSON_es from '../../tabelas/es/antes-de-substantivo.json';
import NOUN_TRIGGERS_JSON_fr from '../../tabelas/fr/antes-de-substantivo.json';
import NOUN_TRIGGERS_JSON_it from '../../tabelas/it/antes-de-substantivo.json';
import NOUN_TRIGGERS_JSON_en from '../../tabelas/en/antes-de-substantivo.json';
import NOUN_TRIGGERS_JSON_de from '../../tabelas/de/antes-de-substantivo.json';
import NOUN_TRIGGERS_JSON_grc from '../../tabelas/grc/antes-de-substantivo.json';
import NOUN_TRIGGERS_JSON_la from '../../tabelas/la/antes-de-substantivo.json';
import NOUN_TRIGGERS_JSON_ru from '../../tabelas/ru/antes-de-substantivo.json';
import NOUN_TRIGGERS_JSON_id from '../../tabelas/id/antes-de-substantivo.json';
import VERB_TRIGGERS_JSON_pt from '../../tabelas/pt/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_es from '../../tabelas/es/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_fr from '../../tabelas/fr/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_it from '../../tabelas/it/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_en from '../../tabelas/en/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_de from '../../tabelas/de/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_grc from '../../tabelas/grc/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_la from '../../tabelas/la/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_ru from '../../tabelas/ru/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_heb from '../../tabelas/heb/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_ar from '../../tabelas/ar/antes-de-verbo.json';
import VERB_TRIGGERS_JSON_id from '../../tabelas/id/antes-de-verbo.json';
import ADJ_TRIGGERS_JSON_pt from '../../tabelas/pt/antes-de-adjetivo.json';
import ADJ_TRIGGERS_JSON_es from '../../tabelas/es/antes-de-adjetivo.json';
import ADJ_TRIGGERS_JSON_fr from '../../tabelas/fr/antes-de-adjetivo.json';
import ADJ_TRIGGERS_JSON_it from '../../tabelas/it/antes-de-adjetivo.json';
import ADJ_TRIGGERS_JSON_en from '../../tabelas/en/antes-de-adjetivo.json';
import ADJ_TRIGGERS_JSON_de from '../../tabelas/de/antes-de-adjetivo.json';
import ADJ_TRIGGERS_JSON_ru from '../../tabelas/ru/antes-de-adjetivo.json';
import ADJ_TRIGGERS_JSON_id from '../../tabelas/id/antes-de-adjetivo.json';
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
  pt: new Set(NOUN_TRIGGERS_JSON_pt),
  es: new Set(NOUN_TRIGGERS_JSON_es),
  fr: new Set(NOUN_TRIGGERS_JSON_fr),
  it: new Set(NOUN_TRIGGERS_JSON_it),
  en: new Set(NOUN_TRIGGERS_JSON_en),
  de: new Set(NOUN_TRIGGERS_JSON_de),
  grc: new Set(NOUN_TRIGGERS_JSON_grc),
  la: new Set(NOUN_TRIGGERS_JSON_la),
  ru: new Set(NOUN_TRIGGERS_JSON_ru),
  id: new Set(NOUN_TRIGGERS_JSON_id),
};

const VERB_TRIGGERS: Partial<Record<LangTab, Set<string>>> = {
  pt: new Set(VERB_TRIGGERS_JSON_pt),
  es: new Set(VERB_TRIGGERS_JSON_es),
  fr: new Set(VERB_TRIGGERS_JSON_fr),
  it: new Set(VERB_TRIGGERS_JSON_it),
  en: new Set(VERB_TRIGGERS_JSON_en),
  de: new Set(VERB_TRIGGERS_JSON_de),
  grc: new Set(VERB_TRIGGERS_JSON_grc),
  la: new Set(VERB_TRIGGERS_JSON_la),
  ru: new Set(VERB_TRIGGERS_JSON_ru),
  heb: new Set(VERB_TRIGGERS_JSON_heb),
  ar: new Set(VERB_TRIGGERS_JSON_ar),
  id: new Set(VERB_TRIGGERS_JSON_id),
};

const ADJ_TRIGGERS: Partial<Record<LangTab, Set<string>>> = {
  pt: new Set(ADJ_TRIGGERS_JSON_pt),
  es: new Set(ADJ_TRIGGERS_JSON_es),
  fr: new Set(ADJ_TRIGGERS_JSON_fr),
  it: new Set(ADJ_TRIGGERS_JSON_it),
  en: new Set(ADJ_TRIGGERS_JSON_en),
  de: new Set(ADJ_TRIGGERS_JSON_de),
  ru: new Set(ADJ_TRIGGERS_JSON_ru),
  id: new Set(ADJ_TRIGGERS_JSON_id),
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
