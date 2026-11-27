// Tira clíticos do fim de uma forma verbal.
//
// Espanhol e italiano fazem a MESMA coisa: a forma perde o hífen, e depois
// se remove até dois clíticos do fim ("dimmelo" → "dimme" → "dimmi"). A
// diferença é que o italiano produz também a variante sem a consoante
// duplicada — "dimmi" é "di" + "mi", e o motor precisa da forma "dimmi" para
// achar o lema.
//
// A ORDEM das superfícies importa: o índice e a busca por forma trabalham
// com a lista como ela sai daqui. Por isso o `Set` (que preserva a ordem de
// inserção) é devolvido como está, sem reordenar.

/** Opções da remoção de clíticos. */
export interface CliticOptions {
  /** Clíticos que podem aparecer no fim da forma. */
  clitics: string[];
  /** Gera também a variante sem consoante duplicada (imperativo + clítico:
   *  "dimmi" = "di" + "mi"). O italiano usa; o espanhol, não. */
  undoubled?: boolean;
}

/**
 * Remove até dois clíticos do fim da forma e devolve as superfícies
 * candidatas, da mais longa para a mais curta.
 *
 * A forma original (sem hífen, minúscula) é sempre a primeira: é ela que
 * precisa aparecer nas tabelas do lema para a busca dar certo.
 */
export function stripTrailingClitics(form: string, opts: CliticOptions): string[] {
  const out = new Set<string>();
  const low = form.toLowerCase().replace(/-/g, '');
  out.add(low);
  for (let n = 0; n < 2; n++) {
    for (const cur of Array.from(out)) {
      for (const c of opts.clitics) {
        if (cur.endsWith(c) && cur.length - c.length >= 2) {
          const head = cur.slice(0, -c.length);
          out.add(head);
          if (opts.undoubled) {
            // imperativo + clítico duplica a consoante (dimmi = di + mi)
            const undoubled = head.replace(/([^aeiou])\1$/, '$1');
            if (undoubled.length >= 2) out.add(undoubled);
          }
        }
      }
    }
  }
  return [...out];
}
