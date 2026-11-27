// Entrypoint do bundle embutido no Android (QuickJS).
// Contrato: zero DOM, zero fetch, zero localStorage, zero React.
// Toda a comunicação é feita com strings JSON (idénticas dos lados Kotlin/TS).

import {
  analyzeWithProperGate,
  loadMorphSync,
  type MorphAnalyzeOptions,
} from '../morphology/adaptersSync';
import type { LangTab } from '../morphology/adapters';
import type { WordClassId } from '../morphology/wordClasses';
import type { FlatTable, NormAnalysis } from '../morphology/analysis';
import { reverseCandidates } from '../morphology/reverse';
import { trCaption, trText } from '../morphology/table-i18n';
import { correctedPos, tagToClass } from '../morphology/resolve';
import { buildGrammarViewModel } from '../grammar/viewModel';
import { generateFormsFromTables, toTab } from '../grammar/forms';
import { applyDataOverlay } from '../dataOverlay';

const VERSION = '1.0.0';

interface GrammarResolveInput {
  query: string;
  lang: string;
  stem?: string;
  appLanguage?: string;
  posCounts?: Record<string, number>;
  selectedPosTag?: string | null;
  initialLemma?: string;
  initialForm?: string;
  initialWordClass?: string | null;
  initialProper?: boolean;
  manualWordClass?: string | null;
  properLabel?: string;
}

function resolveGrammar(inputJson: string): string {
  const input = JSON.parse(inputJson) as GrammarResolveInput;
  const tab: LangTab = toTab(input.lang);
  const appLang = input.appLanguage ?? 'pt';
  const adapter = loadMorphSync(tab);
  const opts: MorphAnalyzeOptions = {
    stem: input.stem || undefined,
    posHint: (input.initialWordClass ?? input.manualWordClass ?? undefined) as
      | MorphAnalyzeOptions['posHint']
      | undefined,
    surface: input.initialForm,
  };
  // O tagger erra em alguns lemas conhecidos (ex.: "Gozaos" marcado PROPN).
  // A correção vem antes da seleção da classe, como no antigo port Kotlin.
  const correction =
    correctedPos(tab, input.query) ??
    (input.initialForm ? correctedPos(tab, input.initialForm) : undefined);
  let selectedPos = input.selectedPosTag ?? null;
  let initialProper = input.initialProper ?? false;
  if (correction) {
    const correctedClass = tagToClass(tab, correction, input.query);
    if (correctedClass) {
      opts.posHint = correctedClass;
      selectedPos = null;
      initialProper = false;
    }
  }

  const analysis = analyzeWithProperGate(adapter, input.query, opts, appLang);
  const vm = buildGrammarViewModel({
    tab,
    lemma: input.query,
    initialLemma: input.initialLemma,
    initialForm: input.initialForm,
    analysis,
    initialWordClass: (input.initialWordClass ?? null) as WordClassId | null,
    initialProper,
    initialPosCounts: input.posCounts,
    selectedPos,
    manualKlass: (input.manualWordClass ?? null) as WordClassId | null,
    appLang,
    properLabel: input.properLabel ?? (appLang === 'en' ? 'Proper noun' : 'Nome próprio'),
    trText,
  });
  const formsForOccurrences = generateFormsFromTables(vm.rawTables, input.query, tab, {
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
          lemma: vm.displayLemma ?? analysis?.lemma ?? input.query,
          tables: vm.rawTables,
          notes: vm.notes,
          extra: analysis?.extra ?? '',
          wikiUrl: analysis?.wikiUrl ?? '',
          gloss: analysis?.gloss ?? null,
          action: analysis?.action ?? null,
        }
      : null;
  return JSON.stringify({
    paradigm,
    ...vm,
    isProper: vm.activeClass === 'proper',
    formsForOccurrences,
  });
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

const api = {
  version: VERSION,
  resolveGrammar,
  reverseLemmas,
  analyze,
  translateTables,
  applyDataOverlay: (overlayJson: string): string[] => applyDataOverlay(overlayJson),
};

declare global {
  // eslint-disable-next-line no-var
  var ScriptoriumGrammar: typeof api;
}

globalThis.ScriptoriumGrammar = api;

export { api as ScriptoriumGrammar };
