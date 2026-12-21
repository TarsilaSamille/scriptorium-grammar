import type { MorphTable } from '../morph-common';

/**
 * Verbo composto conjuga como o verbo-base com o prefixo na frente
 * (mantener = man + tener). `acentos` traz as formas monossílabas da base que
 * ganham acento no composto (ten → mantén).
 */
export function tabelasDoComposto(
  tables: MorphTable[],
  base: string,
  composto: string,
  acentos: Record<string, string> = {},
): MorphTable[] {
  const pre = composto.slice(0, composto.length - base.length);
  const forma = (f: string) => {
    if (!f || f === '—') return f;
    if (f === base) return composto;
    const en = f.match(/^en (.+)$/);
    return en ? `en ${pre}${en[1]}` : pre + (acentos[f] ?? f);
  };
  return tables.map((t) => ({
    ...t,
    caption: t.caption.replace(`— ${base}`, `— ${composto}`),
    rows: t.rows.map((r) =>
      r.map((c, i) => (i === 0 || t.head[i] === 'nota' ? c : c.split(' / ').map(forma).join(' / '))),
    ),
  }));
}
