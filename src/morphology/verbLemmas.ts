// Store mutável das tabelas forma → lema verbal (en/es/pt/it/heb/ja).
// Antes este mapa era um módulo TS gerado e entrava inteiro no bundle (~2,9 MB).
// Agora cada língua é um JSON separado, injetado sob demanda pelo host
// (web: fetch de /data/verb-lemmas/<lang>.json; mobile: bridge Kotlin).
//
// Sync, sem DOM/fetch: funciona em QuickJS (Android) e em Node/Bun (testes).
// Toda injeção incrementa `verbLemmaVersion()` para que índices derivados
// (IRREG_SURFACE do inglês, VERB_SET_EXT do hebraico) possam ser memoizados
// com segurança mesmo quando a injeção acontece depois do bundle ser avaliado.

import { isSafeKey, nullProtoObject } from './semProto';

export type VerbLemmaMap = Record<string, string>;
export type VerbLemmaStore = Record<string, VerbLemmaMap>;

export interface InstallVerbLemmasOptions {
  /** false (padrão): substitui a língua; true: mescla com o que já existe. */
  merge?: boolean;
}

let store: VerbLemmaStore = nullProtoObject<VerbLemmaStore>();
let version = 0;
let source: ((lang: string) => VerbLemmaMap | undefined) | undefined;

function asMap(raw: unknown, lang: string): VerbLemmaMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`verb-lemmas: mapa de "${lang}" deve ser um objeto`);
  }
  const out: VerbLemmaMap = nullProtoObject<VerbLemmaMap>();
  for (const [surface, lemma] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof lemma !== 'string' || !lemma) continue;
    const key = surface.normalize('NFC');
    if (!isSafeKey(key)) continue;
    out[key] = lemma.normalize('NFC');
  }
  return out;
}

/**
 * Aceita (a) um objeto/string JSON com chaves de língua:
 *   {"en":{"born":"bear"}, "es":{"fui":"ser"}}
 * ou (b) um envelope de uma única língua:
 *   {"lang":"en","lemmas":{"born":"bear"}}
 * Devolve as línguas instaladas (ordenadas).
 */
function parseInput(input: string | object): VerbLemmaStore {
  let value: unknown = input;
  if (typeof input === 'string') {
    try {
      value = JSON.parse(input);
    } catch {
      throw new Error('verb-lemmas: JSON inválido');
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('verb-lemmas: entrada deve ser um objeto');
  }
  const obj = value as Record<string, unknown>;
  if (typeof obj.lang === 'string' && obj.lang && obj.lemmas) {
    const out: VerbLemmaStore = nullProtoObject<VerbLemmaStore>();
    if (isSafeKey(obj.lang)) {
      out[obj.lang] = asMap(obj.lemmas, obj.lang);
    }
    return out;
  }
  const out: VerbLemmaStore = nullProtoObject<VerbLemmaStore>();
  for (const [lang, map] of Object.entries(obj)) {
    if (!lang || !isSafeKey(lang)) continue;
    out[lang] = asMap(map, lang);
  }
  return out;
}

/** Instala (ou mescla) mapas por língua e invalida os índices derivados. */
export function installVerbLemmas(
  input: string | object,
  opts: InstallVerbLemmasOptions = {},
): string[] {
  const incoming = parseInput(input);
  const merge = opts.merge === true;
  for (const [lang, map] of Object.entries(incoming)) {
    if (!isSafeKey(lang)) continue;
    store[lang] = merge
      ? Object.assign(nullProtoObject<VerbLemmaMap>(), store[lang], map)
      : map;
  }
  version += 1;
  return Object.keys(incoming).sort();
}

/** Mapa forma → lema da língua, ou undefined se ainda não foi injetado. */
export function verbLemma(lang: string): VerbLemmaMap | undefined {
  if (store[lang] === undefined && source) {
    const map = source(lang);
    if (map) store[lang] = map;
  }
  return store[lang];
}

/**
 * Fonte síncrona consultada na primeira leitura de cada língua. Evita carregar
 * os 12 mapas (~4,7 MB) quando só um, ou nenhum, vai ser usado.
 */
export function setVerbLemmaSource(fn: ((lang: string) => VerbLemmaMap | undefined) | undefined): void {
  source = fn;
  version += 1;
}

/** Incrementado a cada instalação/limpeza; use como chave de memoização. */
export function verbLemmaVersion(): number {
  return version;
}

/** Zera o store (testes / troca de corpus) e invalida os índices derivados. */
export function clearVerbLemmas(): void {
  store = Object.create(null) as VerbLemmaStore;
  source = undefined;
  version += 1;
}
