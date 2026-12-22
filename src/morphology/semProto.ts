/**
 * Tira o protótipo de uma tabela: sem isto `TABELA['constructor']` (es, en, pt:
 * "constructor", Hb 3:4) devolve a função do JavaScript em vez de undefined.
 */
export function semProto<T>(tabela: T): T {
  if (tabela && typeof tabela === 'object' && !Array.isArray(tabela)) Object.setPrototypeOf(tabela, null);
  return tabela;
}
