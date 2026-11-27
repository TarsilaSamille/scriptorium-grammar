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
  analyze(lang: string, lemma: string, optionsJson: string): string;
  translateTables(tables: string, appLang: string): string;
  applyDataOverlay(overlay: string): string[];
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
if (!Array.isArray(api.applyDataOverlay(JSON.stringify({ 'pos-corrections': {} })))) {
  throw new Error('applyDataOverlay inválido');
}
console.log(`bundle OK — v${api.version}, ${code.length} bytes, sem APIs de navegador`);
