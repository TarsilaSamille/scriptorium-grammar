// Entrypoint do bundle embutido no Android (QuickJS).
// Contrato: zero DOM, zero fetch, zero localStorage, zero React.
// Toda a comunicação é feita com strings JSON (idénticas dos lados Kotlin/TS).

import pkg from '../../package.json';
import {
  analyzeWithProperGate,
  loadMorphSync,
  type MorphAnalyzeOptions,
} from '../morphology/adaptersSync';
import type { LangTab } from '../morphology/adapters';
import { WORD_CLASSES, type WordClassId } from '../morphology/wordClasses';
import type { FlatTable, NormAnalysis } from '../morphology/analysis';
import { reverseCandidates } from '../morphology/reverse';
import { parseMorphOccurrence } from '../morphology/parseOccurrence';
import { analyzeInContext, disambiguatePosInContext } from '../morphology/contextDisambiguate';
import { buildLemmaOptions as buildLemmaOptionsImpl } from '../morphology/morphologyLookup';
import { closedClassFor } from '../morphology/closedClassDetect';
import { detectProperNoun, properGloss } from '../morphology/properNouns';
import { trCaption, trExtra, trText } from '../morphology/table-i18n';
import { lemmaGloss as lookupLemmaGloss } from '../morphology/gloss/glossLookup';
import { lemmaGovern as lookupLemmaGovern } from '../morphology/government';
import { priorityLemmaGloss } from '../morphology/gloss/priorityGloss';
import {
  staticGloss as lookupStaticGloss,
  staticGlossExact as lookupStaticGlossExact,
  hasPriorityGloss as hasCuratedPriorityGloss,
  staticTranslit as lookupStaticTranslit,
} from '../morphology/gloss/curatedGlosses';
import {
  dictCandidates,
  stripHebrewProclitics,
  isArabicNominalWithBareRoot,
  cleanCrossLangGloss,
} from '../morphology/dictCandidates';
import {
  appendUniqueNotes,
  correctedPos,
  isLikelyFalseProperVerb,
  lookupHomographNotes,
  lookupLemmaAlias,
  prependUniqueNote,
  tagToClass,
} from '../morphology/resolve';
import { buildGrammarViewModel } from '../grammar/viewModel';
import {
  filterVerbHomographForms,
  generateFormsFromTables,
  toTab,
  type HomographDictEntry,
} from '../grammar/forms';
import { applyDataOverlay } from '../dataOverlay';
import { installVerbLemmas as installVerbLemmasStore } from '../morphology/verbLemmas';

const VERSION = pkg.version;

interface GrammarResolveInput {
  query: string;
  lang: string;
  stem?: string;
  appLanguage?: string;
  posCounts?: Record<string, number>;
  selectedPosTag?: string | null;
  initialLemma?: string;
  initialForm?: string;
  dictLemma?: string;
  initialWordClass?: string | null;
  initialProper?: boolean;
  manualWordClass?: string | null;
  properLabel?: string;
}

const RESOLVE_CACHE_MAX = 128;
const PARSE_CACHE_MAX = 256;
const resolveCache = new Map<string, string>();
const parseCache = new Map<string, string>();

function lruGet(cache: Map<string, string>, key: string): string | undefined {
  const hit = cache.get(key);
  if (hit === undefined) return undefined;
  cache.delete(key);
  cache.set(key, hit);
  return hit;
}

function lruSet(cache: Map<string, string>, max: number, key: string, value: string): void {
  if (cache.has(key)) cache.delete(key);
  else if (cache.size >= max) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

function clearBundleCaches(): void {
  resolveCache.clear();
  parseCache.clear();
}

function resolveGrammar(inputJson: string): string {
  const cached = lruGet(resolveCache, inputJson);
  if (cached !== undefined) return cached;
  const input = JSON.parse(inputJson) as GrammarResolveInput;
  const tab: LangTab = toTab(input.lang);
  // Alias declarativo de lema (tabelas/<lang>/aliases-lema.json):
  // redireciona forma de superfície/expressão ao lema canônico com classe/nota opcionais.
  const alias = lookupLemmaAlias(tab, input.query) ?? lookupLemmaAlias(tab, input.initialForm);
  const effectiveQuery = alias?.lema ?? input.query;
  const effectiveInitialForm = input.initialForm ?? (alias ? input.query : undefined);
  // O app manda a etiqueta crua do dicionário (DET, NOUN+AUX) ou a classe já pronta.
  if (input.initialWordClass && !WORD_CLASSES.some((c) => c.id === input.initialWordClass)) {
    input.initialWordClass = tagToClass(tab, input.initialWordClass, effectiveInitialForm || effectiveQuery);
  }
  const appLang = appLangCode(input.appLanguage);
  const adapter = loadMorphSync(tab);
  const opts: MorphAnalyzeOptions = {
    stem: input.stem || undefined,
    posHint: (input.initialWordClass ?? input.manualWordClass ?? undefined) as
      | MorphAnalyzeOptions['posHint']
      | undefined,
    surface: effectiveInitialForm,
  };
  // O tagger erra em alguns lemas conhecidos (ex.: "Gozaos" marcado PROPN).
  // A correção vem antes da seleção da classe, como no antigo port Kotlin.
  const correction =
    correctedPos(tab, effectiveQuery) ??
    (effectiveInitialForm ? correctedPos(tab, effectiveInitialForm) : undefined);
  let selectedPos = input.selectedPosTag ?? null;
  let initialProper = input.initialProper ?? false;
  let initialWordClass = (input.initialWordClass ?? null) as WordClassId | null;
  if (alias?.pos) {
    const aliasClass = WORD_CLASSES.some((c) => c.id === alias.pos)
      ? (alias.pos as WordClassId)
      : tagToClass(tab, alias.pos, effectiveQuery);
    if (aliasClass) {
      opts.posHint = aliasClass;
      initialWordClass = aliasClass;
      selectedPos = null;
      initialProper = false;
    }
  } else if (correction) {
    const correctedClass = tagToClass(tab, correction, effectiveQuery);
    if (correctedClass) {
      opts.posHint = correctedClass;
      selectedPos = null;
      initialProper = false;
    }
  }

  const analysis = analyzeWithProperGate(adapter, effectiveQuery, opts, appLang);
  const vm = buildGrammarViewModel({
    tab,
    lemma: effectiveQuery,
    initialLemma: alias ? alias.lema : input.initialLemma,
    initialForm: effectiveInitialForm,
    dictLemma: input.dictLemma,
    analysis,
    initialWordClass,
    initialProper,
    initialPosCounts: input.posCounts,
    selectedPos,
    manualKlass: (input.manualWordClass ?? null) as WordClassId | null,
    appLang,
    properLabel:
      input.properLabel ??
      (appLang === 'en'
        ? 'Proper noun'
        : appLang === 'es'
          ? 'Nombre propio'
          : appLang === 'id'
            ? 'Kata benda khusus'
            : 'Nome próprio'),
    trText,
  });
  const homographNotes = lookupHomographNotes(
    tab,
    input.query,
    input.initialForm,
    effectiveQuery,
    vm.displayLemma,
    analysis?.lemma,
  );
  const mergedNotes = appendUniqueNotes(
    prependUniqueNote(vm.notes, alias?.nota),
    homographNotes,
  );
  const formsForOccurrences = generateFormsFromTables(vm.rawTables, effectiveQuery, tab, {
    isProper: vm.activeClass === 'proper',
    isClosed: vm.isClosed,
  });
  // O paradigma entregue ao Kotlin DEVE ser o mesmo que a UI consumiu: tabelas
  // filtradas por activeClass, lema/rótulo/notas do ViewModel. Caso contrário,
  // classes fechadas (sem análise do motor) chegam com `paradigm = null` no
  // Android, e as demais mostram tabelas cruas em vez das tabelas escolhidas.
  const paradigm: NormAnalysis | null =
    analysis || vm.rawTables.length > 0
      ? {
          kindId: analysis?.kindId ?? vm.activeClass ?? '',
          kindLabel: vm.kindLabel || analysis?.kindLabel || '',
          lemma: vm.displayLemma ?? analysis?.lemma ?? effectiveQuery,
          tables: vm.rawTables,
          notes: mergedNotes,
          extra: analysis?.extra ?? '',
          wikiUrl: analysis?.wikiUrl ?? '',
          gloss: analysis?.gloss ?? null,
          action: analysis?.action ?? null,
        }
      : null;
  const serialized = JSON.stringify({
    paradigm,
    ...vm,
    notes: mergedNotes,
    isProper: vm.activeClass === 'proper',
    formsForOccurrences,
  });
  lruSet(resolveCache, RESOLVE_CACHE_MAX, inputJson, serialized);
  return serialized;
}

function reverseLemmas(lang: string, query: string): string {
  return JSON.stringify(reverseCandidates(lang, query));
}

/** Análise crua (NormAnalysis), sem o ViewModel — usada pelo registry Kotlin. */
function analyze(lang: string, lemma: string, optionsJson: string): string {
  const options = JSON.parse(optionsJson) as {
    stem?: string;
    posHint?: string | null;
    surface?: string;
    appLanguage?: string;
  };
  const tab: LangTab = toTab(lang);
  const opts: MorphAnalyzeOptions = {
    stem: options.stem || undefined,
    posHint: (options.posHint ?? undefined) as MorphAnalyzeOptions['posHint'] | undefined,
    surface: options.surface,
  };
  const result = analyzeWithProperGate(
    loadMorphSync(tab),
    lemma,
    opts,
    options.appLanguage ?? 'pt',
  );
  return JSON.stringify(result ?? null);
}

function translateTables(tablesJson: string, appLang: string): string {
  const tables = JSON.parse(tablesJson) as FlatTable[];
  if (!Array.isArray(tables)) throw new Error('tablesJson deve ser um array');
  return JSON.stringify(
    tables.map((t) => ({
      ...t,
      caption: trCaption(t.caption ?? '', appLang),
      section: t.section ? trCaption(t.section, appLang) : t.section,
      note: t.note ? trText(t.note, appLang) : t.note,
    })),
  );
}

/** Nomes de idioma do app ("English", "Português", "Español", "Indonesia"…) → código. */
function appLangCode(value: string | undefined | null): string {
  const v = (value ?? '').trim().toLowerCase();
  if (!v) return 'pt';
  if (v === 'en' || v === 'english' || v.startsWith('en-')) return 'en';
  if (v === 'es' || v === 'español' || v === 'espanol' || v === 'spanish' || v.startsWith('es-')) {
    return 'es';
  }
  if (
    v === 'id' ||
    v === 'indonesian' ||
    v === 'indonesio' ||
    v === 'bahasa indonesia' ||
    v.startsWith('id-')
  ) {
    return 'id';
  }
  if (
    v === 'pt' ||
    v === 'português' ||
    v === 'portugues' ||
    v === 'portuguese' ||
    v.startsWith('pt-')
  ) {
    return 'pt';
  }
  return v;
}

interface GlossBridgeInput {
  lang: string;
  lemma: string;
  surface?: string;
  appLanguage?: string;
}

function glossInput(json: string): { lang: string; lemma: string; surface: string; appLang: string } {
  const i = JSON.parse(json) as GlossBridgeInput;
  return {
    lang: i.lang,
    lemma: i.lemma,
    surface: i.surface ?? '',
    appLang: appLangCode(i.appLanguage),
  };
}

/** Glosa local do lema — mesma regra do antigo GrammarGloss.kt. */
function lemmaGlossBridge(json: string): string {
  const { lang, lemma, appLang } = glossInput(json);
  return JSON.stringify(lookupLemmaGloss(lang, lemma, appLang));
}

/** Glosa prioritária (vence ruído do dicionário/Strong). */
function priorityLemmaGlossBridge(json: string): string {
  const { lang, lemma, surface, appLang } = glossInput(json);
  return JSON.stringify(priorityLemmaGloss(lang, lemma, surface, appLang));
}

/** Regência do lema — mesma regra do antigo GrammarGovernment.kt. */
function lemmaGovernBridge(json: string): string {
  const { lang, lemma, appLang } = glossInput(json);
  return JSON.stringify(lookupLemmaGovern(lang, lemma, appLang));
}

/** Traduz o cromo do paradigma (rótulo/tabela), preservando as formas flexionadas. */
function translateAnalysis(json: string): string {
  const input = JSON.parse(json) as { analysis: NormAnalysis | null; appLanguage?: string };
  const analysis = input.analysis;
  if (!analysis) return 'null';
  const lang = appLangCode(input.appLanguage);
  const out: NormAnalysis = {
    ...analysis,
    kindLabel: trText(analysis.kindLabel ?? '', lang),
    extra: trExtra(analysis.extra ?? '', lang),
    notes: (analysis.notes ?? []).map((n) => trText(n, lang)),
    tables: (analysis.tables ?? []).map((t) => ({
      ...t,
      caption: trCaption(t.caption ?? '', lang),
      section: t.section ? trText(t.section, lang) : t.section,
      head: (t.head ?? []).map((h) => trText(h, lang)),
      rows: (t.rows ?? []).map((row) => row.map((cell, i) => (i === 0 ? trText(cell, lang) : cell))),
      note: t.note ? trText(t.note, lang) : t.note,
    })),
  };
  return JSON.stringify(out);
}

function buildLemmaOptionsBridge(json: string): string {
  const input = JSON.parse(json) as {
    lang: string;
    query: string;
    posHint?: WordClassId | null;
  };
  const tab: LangTab = toTab(input.lang);
  const adapter = loadMorphSync(tab);
  const analyzeFn = (lemma: string, stem?: string) =>
    adapter.analyze(lemma, stem ? { stem } : undefined);
  return JSON.stringify(
    buildLemmaOptionsImpl(analyzeFn, tab, input.query, adapter.lemmaOfForm, input.posHint),
  );
}

function cleanCrossLangGlossBridge(json: string): string {
  const input = JSON.parse(json) as {
    raw: string | null | undefined;
    surface: string;
    lemma?: string;
    studyLang?: string;
    targetLang?: string;
  };
  return JSON.stringify(
    cleanCrossLangGloss(
      input.raw,
      input.surface,
      input.lemma ?? input.surface,
      input.studyLang ?? '',
      input.targetLang ?? '',
    ),
  );
}

function isLikelyFalseProperVerbBridge(json: string): boolean {
  const input = JSON.parse(json) as {
    lang: string;
    surface: string;
    root?: string;
    pos?: string;
  };
  return isLikelyFalseProperVerb(input.lang, input.surface, input.root, input.pos);
}

function filterVerbHomographFormsBridge(json: string): string {
  const input = JSON.parse(json) as {
    forms: string[];
    lemma: string;
    isVerb: boolean;
    entriesByForm?: Record<string, HomographDictEntry | null>;
  };
  const entries = input.entriesByForm ?? {};
  return JSON.stringify(
    filterVerbHomographForms(
      input.forms ?? [],
      input.lemma ?? '',
      Boolean(input.isVerb),
      (f) => (Object.prototype.hasOwnProperty.call(entries, f) ? entries[f] : null),
    ),
  );
}

const api = {
  version: VERSION,
  resolveGrammar,
  reverseLemmas,
  buildLemmaOptions: buildLemmaOptionsBridge,
  analyze,
  translateTables,
  lemmaGloss: lemmaGlossBridge,
  priorityLemmaGloss: priorityLemmaGlossBridge,
  lemmaGovern: lemmaGovernBridge,
  translateAnalysis,
  closedClassOf: (lang: string, word: string): string | null =>
    closedClassFor(toTab(lang), word) ?? null,
  properGloss: (word: string, appLanguage?: string): string | null =>
    properGloss(word, appLangCode(appLanguage)),
  detectProperNoun: (word: string): string => JSON.stringify(detectProperNoun(word)),
  correctedPos: (lang: string, word: string): string | null =>
    correctedPos(toTab(lang), word) ?? null,
  isLikelyFalseProperVerb: isLikelyFalseProperVerbBridge,
  filterVerbHomographForms: filterVerbHomographFormsBridge,
  cleanCrossLangGloss: cleanCrossLangGlossBridge,
  staticGloss: (lang: string, word: string, glossLang: string): string | null =>
    lookupStaticGloss(lang, word, appLangCode(glossLang)),
  staticGlossExact: (lang: string, word: string, glossLang: string): string | null =>
    lookupStaticGlossExact(lang, word, appLangCode(glossLang)),
  hasPriorityGloss: (lang: string, word: string): boolean => hasCuratedPriorityGloss(lang, word),
  staticTranslit: (lang: string, word: string): string => lookupStaticTranslit(lang, word),
  dictCandidates: (lang: string, word: string): string =>
    JSON.stringify(dictCandidates(lang, word)),
  stripHebrewProclitics: (word: string): string => JSON.stringify(stripHebrewProclitics(word)),
  isArabicNominalWithBareRoot: (word: string, rawRoot?: string): boolean =>
    isArabicNominalWithBareRoot(word, rawRoot),
  applyDataOverlay: (overlayJson: string): string[] => {
    clearBundleCaches();
    return applyDataOverlay(overlayJson);
  },
  /**
   * Injeta os mapas forma → lema verbal por língua. JSON de entrada:
   *   {"en":{"born":"bear"},"es":{...}}   (uma ou mais línguas)
   * ou {"lang":"en","lemmas":{"born":"bear"}} (envelope de uma língua).
   * Devolve as línguas instaladas. Substitui cada mapa por padrão.
   */
  installVerbLemmas: (json: string): string[] => {
    clearBundleCaches();
    return installVerbLemmasStore(json);
  },
  parseOccurrence: (lang: string, surface: string, appLanguage?: string): string => {
    const code = appLangCode(appLanguage);
    const ui: 'pt' | 'en' | 'es' = code === 'es' ? 'es' : code === 'en' ? 'en' : 'pt';
    const key = `${lang}\0${ui}\0${surface}`;
    const cached = lruGet(parseCache, key);
    if (cached !== undefined) return cached;
    const serialized = JSON.stringify(parseMorphOccurrence(toTab(lang), surface, undefined, ui));
    lruSet(parseCache, PARSE_CACHE_MAX, key, serialized);
    return serialized;
  },
  disambiguatePosInContext: (lang: string, tokensJson: string, index: number): string => {
    const tokens = JSON.parse(tokensJson) as string[];
    return JSON.stringify(disambiguatePosInContext(toTab(lang), tokens, index));
  },
  analyzeInContext: (lang: string, tokensJson: string, index: number): string => {
    const tokens = JSON.parse(tokensJson) as string[];
    return JSON.stringify(analyzeInContext(toTab(lang), tokens, index));
  },
};

declare global {
  // eslint-disable-next-line no-var
  var ScriptoriumGrammar: typeof api;
}

globalThis.ScriptoriumGrammar = api;

export { api as ScriptoriumGrammar };
