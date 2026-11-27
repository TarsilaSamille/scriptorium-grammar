// Índice forma→lema a partir das próprias tabelas do motor (verdade local).
// Cobre irregulares (FULL/STEM), que a reversão por terminações não alcança
// (quiero→querer, disse→dire, dit→dire, fiz→fazer). Lazy, por língua, ~4k
// entradas — sem peso no bundle inicial (mora no chunk do motor).

import { bareKey as bareKeyOf } from '../utils/diacritics';

export function bareKey(s: string): string {
  return bareKeyOf(s);
}

interface TablesLike {
  tables: Array<{ rows: string[][] }>;
}

/** O que os motores passam para `analyze`: o suficiente para decidir se a
 *  forma está nas tabelas do lema. */
type Analyzable = {
  kind: string;
  lemma: string;
  tables: Array<{ rows: string[][] }>;
} | null;

/** Indexa todas as células (coluna >0) das tabelas dos lemas dados. */
export function buildLemmaIndex(
  lemmas: string[],
  analyze: (lemma: string) => TablesLike | null,
): Map<string, string[]> {
  const idx = new Map<string, string[]>();
  const push = (key: string, lemma: string) => {
    if (!key || key.length < 2) return;
    const arr = idx.get(key);
    if (arr) {
      if (!arr.includes(lemma) && arr.length < 4) arr.push(lemma);
    } else idx.set(key, [lemma]);
  };
  for (const lemma of lemmas) {
    let a: TablesLike | null = null;
    try {
      a = analyze(lemma);
    } catch {
      a = null;
    }
    if (!a?.tables) continue;
    push(lemma.toLowerCase(), lemma);
    for (const t of a.tables) {
      for (const row of t.rows) {
        for (let j = 1; j < row.length; j++) {
          const cell = row[j];
          if (!cell || cell.length < 2) continue;
          // Células compostas ("tenho amado", "di / dite") → indexa os pedaços
          for (const part of cell.split(/[/(),;·]/)) {
            const p = part.trim().toLowerCase();
            if (p.length < 2 || p.includes(' ') || p.includes('—')) continue;
            push(p, lemma);
            const b = bareKey(p);
            if (b !== p) push(b, lemma);
          }
        }
      }
    }
  }
  return idx;
}

/** Índice forma→lema memoizado por motor.
 *
 *  Devolve um ACESSOR, não o mapa: o motor guarda o acessor e o índice só é
 *  construído na primeira consulta (o `Object.keys` das listas de irregulares
 *  já é calculado aqui, mas a varredura das tabelas é preguiçosa de verdade).
 */
export function lazyLemmaIndex(
  lemmas: string[],
  analyze: (lemma: string) => TablesLike | null,
): () => Map<string, string[]> {
  let idx: Map<string, string[]> | null = null;
  let building = false;
  return () => {
    if (!idx) {
      if (building) return new Map();
      building = true;
      try {
        idx = buildLemmaIndex(lemmas, analyze);
      } finally {
        building = false;
      }
    }
    return idx;
  };
}

/** Lemas de uma forma: o que o índice tem + o que a própria superfície
 *  prova. É a MESMA busca para todos os motores: o que muda é o índice, o
 *  analisador e as superfícies — que entram como argumento.
 *
 *  `restore` reconstrói o infinitivo a partir da forma (fr: donne→donner);
 *  sem ele, só a superfície conta.
 */
export function lemmaOfForm(
  index: Map<string, string[]>,
  analyze: (lemma: string) => Analyzable,
  isVerbKind: (kind: string) => boolean,
  surfaceForms: string[],
  restore?: (surface: string) => string[],
): string[] {
  return [
    ...indexLookup(index, analyze, isVerbKind, surfaceForms),
    ...directSurfaceLemmas(analyze, isVerbKind, surfaceForms, restore),
  ];
}

/** Consulta o índice com verificação: o lema entra se for verbo E a forma de
 *  superfície aparece nas tabelas (fora da linha do infinitivo, que sempre
 *  "casa" com o próprio lema). Impede verbos inventados (dir, diriar). */
export function indexLookup(
  idx: Map<string, string[]>,
  analyze: (lemma: string) => Analyzable,
  isVerbKind: (kind: string) => boolean,
  surfaceForms: string[],
): string[] {
  const found: string[] = [];
  for (const surface of surfaceForms) {
    const keys = new Set([surface.toLowerCase(), bareKey(surface)]);
    for (const key of keys) {
      const hit = idx.get(key);
      if (!hit) continue;
      for (const lemma of hit) {
        if (found.includes(lemma)) continue;
        try {
          const a = analyze(lemma);
          if (!a || !isVerbKind(a.kind)) continue;
          const target = bareKey(surface);
          const ok = a.tables.some((t) =>
            t.rows.some((row) =>
              row
                .slice(1)
                .some(
                  (cell) => bareKey(cell) === target && !/infinitiv|infinitif/i.test(row[0] ?? ''),
                ),
            ),
          );
          if (ok) found.push(a.lemma);
        } catch {
          /* noop */
        }
      }
    }
  }
  return found;
}

/** Superfícies que SÃO o lema regular (donne→donner): analisa direto e exige
 *  a forma nas tabelas. Cobre regulares + clítico, que o índice não tem.
 *  `restore` reconstrói o infinitivo (fr: donne→donner); a exigência continua
 *  sendo a SUPERFÍCIE original nas tabelas — invenção não passa. */
export function directSurfaceLemmas(
  analyze: (lemma: string) => Analyzable,
  isVerbKind: (kind: string) => boolean,
  surfaceForms: string[],
  restore: (surface: string) => string[] = () => [],
): string[] {
  const found: string[] = [];
  for (const s of surfaceForms) {
    if (s.length < 3) continue;
    const target = bareKey(s);
    for (const cand of [s, ...restore(s)]) {
      try {
        const a = analyze(cand);
        // Sem exigir lemma==surface: regular conjugado (donne→donner) tem lema
        // diferente; a exigência real é a forma estar nas tabelas (abaixo).
        if (!a || !isVerbKind(a.kind) || found.includes(a.lemma)) continue;
        const ok = a.tables.some((t) =>
          t.rows.some((row) =>
            row
              .slice(1)
              .some(
                (cell) => bareKey(cell) === target && !/infinitiv|infinitif/i.test(row[0] ?? ''),
              ),
          ),
        );
        if (ok) found.push(a.lemma);
      } catch {
        /* noop */
      }
    }
  }
  return found;
}
