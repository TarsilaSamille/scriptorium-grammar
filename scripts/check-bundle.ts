// Contrato do bundle: executa em sandbox SEM window/document/fetch/localStorage.

import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../dist/grammar-engine.bundle.js', import.meta.url), 'utf8');
const sandbox: Record<string, unknown> = {};
runInNewContext(code, sandbox, { timeout: 15_000 });

interface Api {
  version: string;
  resolveGrammar(input: string): string;
  reverseLemmas(lang: string, query: string): string;
  buildLemmaOptions(input: string): string;
  analyze(lang: string, lemma: string, optionsJson: string): string;
  translateTables(tables: string, appLang: string): string;
  lemmaGloss(input: string): string;
  priorityLemmaGloss(input: string): string;
  lemmaGovern(input: string): string;
  translateAnalysis(input: string): string;
  closedClassOf(lang: string, word: string): string | null;
  properGloss(word: string, appLang?: string): string | null;
  detectProperNoun(word: string): string;
  correctedPos(lang: string, word: string): string | null;
  isLikelyFalseProperVerb(input: string): boolean;
  cleanCrossLangGloss(input: string): string;
  staticGloss(lang: string, word: string, glossLang: string): string | null;
  staticGlossExact(lang: string, word: string, glossLang: string): string | null;
  hasPriorityGloss(lang: string, word: string): boolean;
  staticTranslit(lang: string, word: string): string;
  dictCandidates(lang: string, word: string): string;
  stripHebrewProclitics(word: string): string;
  isArabicNominalWithBareRoot(word: string, rawRoot?: string): boolean;
  applyDataOverlay(overlay: string): string[];
  installVerbLemmas(json: string): string[];
}

const api = sandbox.ScriptoriumGrammar as Api | undefined;
if (!api) throw new Error('ScriptoriumGrammar não foi exposto no globalThis');
if (typeof api.version !== 'string') throw new Error('version inválida');

const input = JSON.stringify({ query: 'λόγος', lang: 'grc', appLanguage: 'pt' });
const parsed = JSON.parse(api.resolveGrammar(input)) as {
  paradigm: { lemma: string; tables: unknown[] } | null;
  activeClass: string | null;
  rawTables: unknown[];
  formsForOccurrences: string[];
};
if (!parsed.paradigm || parsed.paradigm.lemma !== 'λόγος') {
  throw new Error('resolveGrammar não resolveu λόγος');
}
if (!Array.isArray(parsed.formsForOccurrences)) throw new Error('formsForOccurrences inválido');
if (JSON.stringify(parsed.paradigm?.tables ?? null) !== JSON.stringify(parsed.rawTables ?? null)) {
  throw new Error('paradigma divergente das tabelas filtradas do ViewModel');
}
const closed = JSON.parse(api.resolveGrammar(JSON.stringify({
  query: 'for',
  lang: 'en',
  appLanguage: 'pt',
  posCounts: { ADP: 200, CCONJ: 150 },
  selectedPosTag: 'CCONJ',
}))) as typeof parsed;
if (
  closed.activeClass !== 'conjunction' ||
  !closed.paradigm ||
  JSON.stringify(closed.paradigm.tables) !== JSON.stringify(closed.rawTables)
) {
  throw new Error('classe fechada sem paradigma sincronizado com o ViewModel');
}
if (!Array.isArray(JSON.parse(api.reverseLemmas('la', 'amat')))) {
  throw new Error('reverseLemmas inválido');
}
if (!JSON.parse(api.analyze('la', 'amat', '{}'))?.lemma) {
  throw new Error('analyze inválido');
}
if (typeof JSON.parse(api.translateTables('[]', 'en')) !== 'object') {
  throw new Error('translateTables inválido');
}
const bridgeInput = JSON.stringify({ lang: 'grc', lemma: 'λόγος', appLanguage: 'English' });
for (const [name, fn] of [
  ['lemmaGloss', api.lemmaGloss],
  ['priorityLemmaGloss', api.priorityLemmaGloss],
  ['lemmaGovern', api.lemmaGovern],
] as const) {
  const value = JSON.parse(fn(bridgeInput));
  if (value !== null && typeof value !== 'string') throw new Error(`${name} inválido`);
}
if (!JSON.parse(api.translateAnalysis(JSON.stringify({ analysis: parsed.paradigm, appLanguage: 'English' })))) {
  throw new Error('translateAnalysis inválido');
}
if (!Array.isArray(api.applyDataOverlay(JSON.stringify({ 'pos-corrections': {} })))) {
  throw new Error('applyDataOverlay inválido');
}

// verb-lemmas vivem fora do bundle: sem injeção, "gotten" cai no fallback.
// A injeção via bridge precisa invalidar os índices derivados do motor (EN).
const beforeInstall = JSON.parse(api.analyze('en', 'gotten', '{}')) as { lemma: string } | null;
if (!beforeInstall || beforeInstall.lemma === 'get') {
  throw new Error('verb-lemmas não deveriam estar embutidos no bundle');
}
const installed = api.installVerbLemmas(JSON.stringify({ en: { gotten: 'get' } }));
if (JSON.stringify(installed) !== JSON.stringify(['en'])) {
  throw new Error('installVerbLemmas não devolveu as línguas instaladas');
}
const afterInstall = JSON.parse(api.analyze('en', 'gotten', '{}')) as { lemma: string } | null;
if (!afterInstall || afterInstall.lemma !== 'get') {
  throw new Error('installVerbLemmas não resolveu a forma flexionada "gotten" → "get"');
}

if (api.closedClassOf('grc', 'ὁ') !== 'article') {
  throw new Error('closedClassOf inválido para grc/ὁ');
}
if (api.staticGloss('bju', 'Takal', 'en') !== 'when; at the time of') {
  throw new Error('staticGloss inválido para bju/Takal');
}
if (api.staticTranslit('ja', '創造') !== 'souzou' || api.staticTranslit('zh', '創造') !== 'chuàng zào') {
  throw new Error('staticTranslit por idioma inválido para 創造');
}
if (!JSON.parse(api.dictCandidates('heb', 'בְּרֵאשִׁית')).includes('רֵאשִׁית')) {
  throw new Error('dictCandidates heb inválido');
}
if (!api.isArabicNominalWithBareRoot('رَاعِيَّ', 'رعي')) {
  throw new Error('isArabicNominalWithBareRoot inválido');
}
const koOpts = JSON.parse(api.buildLemmaOptions(JSON.stringify({ lang: 'ko', query: '말' }))) as Array<{ lemma: string }>;
if (koOpts[0]?.lemma !== '말') {
  throw new Error('buildLemmaOptions inválido para ko/말');
}
console.log(`bundle OK — v${api.version}, ${code.length} bytes, sem APIs de navegador`);
