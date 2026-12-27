/**
 * Tira o protótipo de uma tabela: sem isto `TABELA['constructor']` (es, en, pt:
 * "constructor", Hb 3:4) devolve a função do JavaScript em vez de undefined.
 */
export function semProto<T>(tabela: T): T {
  if (tabela && typeof tabela === 'object' && !Array.isArray(tabela)) Object.setPrototypeOf(tabela, null);
  return tabela;
}

/** Bloqueia chaves que acessam ou poluem o protótipo do objeto. */
export function isSafeKey(key: string): boolean {
  return key !== '__proto__' && key !== 'constructor' && key !== 'prototype';
}

/** Cria um objeto vazio sem protótipo (`Object.create(null)`). */
export function nullProtoObject<T extends object = Record<string, unknown>>(): T {
  return Object.create(null) as T;
}

/** Copia apenas chaves próprias seguras de `source` para `target`. */
export function safeCopyInto<T extends Record<string, unknown>>(
  target: T,
  source: Record<string, unknown>,
): T {
  for (const key of Object.keys(source)) {
    if (!isSafeKey(key)) continue;
    (target as Record<string, unknown>)[key] = source[key];
  }
  return target;
}

/** Aplica `Object.setPrototypeOf(x, null)` recursivamente em objetos simples (ignora arrays). */
export function semProtoDeep<T>(obj: T, seen = new WeakSet<object>()): T {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
  if (seen.has(obj as object)) return obj;
  seen.add(obj as object);
  Object.setPrototypeOf(obj, null);
  for (const key of Object.keys(obj)) {
    semProtoDeep((obj as Record<string, unknown>)[key], seen);
  }
  return obj;
}

