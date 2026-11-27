// Tipos compartilhados da seção de gramática (UI-agnóstico).
// Fica aqui para que adapters lazy e testes usem o mesmo `norm()` da tela.

import type { WordClassId } from './wordClasses';

export interface FlatTable {
  caption: string;
  head: string[];
  rows: string[][];
  note?: string;
  section?: string;
  /** Classe gramatical tipada da tabela (evita filtragem frágil por título). */
  wordClass?: WordClassId | 'proper';
}

export interface NormAnalysis {
  lemma: string;
  kindId: string;
  kindLabel: string;
  tables: FlatTable[];
  notes: string[];
  extra: string;
  wikiUrl: string;
  /** Glosa trazida pelo motor (DE_GLOSS, ROOT_GLOSS, proper…) — 1ª da cadeia. */
  gloss?: string | null;
  /** Ação contextual (ex. nome próprio → conjugar a raiz). */
  action?: { label: string; lemma: string } | null;
}

export function norm(
  lemma: string,
  kindId: string,
  kindLabel: string,
  tables: FlatTable[],
  notes: string[],
  extra: string,
  wikiUrl: string,
  opts?: { gloss?: string | null; action?: { label: string; lemma: string } | null },
): NormAnalysis {
  return {
    lemma,
    kindId,
    kindLabel,
    tables,
    notes,
    extra,
    wikiUrl,
    gloss: opts?.gloss ?? null,
    action: opts?.action ?? null,
  };
}
