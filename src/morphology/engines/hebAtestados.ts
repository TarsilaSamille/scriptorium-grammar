/**
 * Formas verbais atestadas na Bíblia Hebraica. O modelo regular erra nas raízes
 * fracas (וַיִּתֹּן por וַיִּתֵּן, יִרָּאֶה por יֵרָאֶה); onde o texto traz a forma, vale o texto.
 * Tabela gerada por scripts/gerar-verbos-atestados-heb.ts.
 */
import type { MorphTable } from '../morph-common';
import ATESTADOS_JSON from '../../../tabelas/heb/verbos-atestados.json';

type Atestado = { b: string; f?: Record<string, string> };
const ATESTADOS = new Map(Object.entries(ATESTADOS_JSON as Record<string, Atestado>));
const BINYANIM: Record<string, string> = {
  q: "Pa'al",
  N: "Nif'al",
  p: "Pi'el",
  P: "Pu'al",
  h: "Hif'il",
  H: "Huf'al",
  t: "Hitpa'el",
};
const LETRA = Object.fromEntries(Object.entries(BINYANIM).map(([k, v]) => [v, k]));

let desligado = false;
/** Roda `fn` só com o modelo regular (usado pelo gerador da tabela). */
export function semAtestadas<T>(fn: () => T): T {
  desligado = true;
  try {
    return fn();
  } finally {
    desligado = false;
  }
}

/** Iguala grafia plena e defectiva (קוֹטֵל = קֹטֵל, קָטוּל = קָטֻל) para comparar formas. */
export function normalizaFormaHeb(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0591-\u05AF\u05BD\u05BF\u05C0\u05C3-\u05C6]/g, '')
    .replace(/\u05D5\u05B9|\u05B9\u05D5(?![\u05B0-\u05BC])/g, '\u05B9')
    .replace(/([\u05B4-\u05B6])\u05D9(?![\u05B0-\u05BC])/g, '$1')
    .replace(/\u05D5\u05BC(?![\u05B0-\u05BB])/g, '\u05BB')
    .normalize('NFC');
}

function busca(raiz: string, sin: boolean): Atestado | undefined {
  const comSin = raiz.replace(/ש/g, 'ש\u05C2').normalize('NFC');
  return sin ? (ATESTADOS.get(comSin) ?? ATESTADOS.get(raiz)) : (ATESTADOS.get(raiz) ?? ATESTADOS.get(comSin));
}

export function aplicaAtestadas(tables: MorphTable[], raiz: string, sin: boolean): { tables: MorphTable[]; nota: string | null } {
  const at = desligado ? undefined : busca(raiz, sin);
  if (!at) return { tables, nota: null };
  const f = at.f ?? {};
  const poe = (r: string[], b: string, tipo: string, desde = 0): string[] =>
    r.map((c, i) => (i === 0 ? c : (f[`${b}${tipo}${i - 1 + desde}`] ?? c)));
  const out = tables.map((t) => {
    const cap = t.caption ?? '';
    if (cap.startsWith('Vav-consecutivo')) return { ...t, rows: t.rows.map((r) => (LETRA[r[0]] ? poe(r, LETRA[r[0]], 'w') : r)) };
    const b = Object.keys(BINYANIM).find((k) => cap.includes(BINYANIM[k]));
    if (!b) return t;
    // Linhas gêmeas da tabela: "eles" e "elas" no passado; 3ª e 2ª fpl no futuro.
    if (cap.startsWith('Passado')) return { ...t, rows: t.rows.map((r, i) => [r[0], f[`${b}p${i === 6 ? 5 : i}`] ?? r[1], ...r.slice(2)]) };
    if (cap.startsWith('Futuro'))
      return {
        ...t,
        rows: t.rows.map((r, i) => {
          const gemea = i === 5 ? 7 : i === 7 ? 5 : i;
          return [r[0], f[`${b}i${i}`] ?? f[`${b}i${gemea}`] ?? r[1], ...r.slice(2)];
        }),
      };
    if (!cap.startsWith('Imperativo')) return t;
    return {
      ...t,
      rows: t.rows.map((r) => {
        if (r[0] === 'imperativo') return poe(r, b, 'v');
        if (r[0] === 'infinitivo') return poe(r, b, 'c');
        if (/^particípio passivo/.test(r[0])) return poe(r, b, 's');
        return /^particípio/.test(r[0]) ? poe(r, b, 'r') : r;
      }),
    };
  });
  const ha = [...at.b].map((k) => BINYANIM[k]);
  const nota =
    ha.length === 7
      ? null
      : `Na Bíblia este verbo aparece em: ${ha.join(', ')}. ${ha.length === 1 ? 'Os outros binyanim' : 'Os demais binyanim'} abaixo só mostram o modelo e não ocorrem no texto.`;
  return { tables: out, nota };
}
