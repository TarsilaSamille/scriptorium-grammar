// Paradigmas das classes fechadas — it.
//
// Cortado de classTables/index.ts: um arquivo por lingua, para que "como esta
// lingua conjuga o artigo definido" abra um arquivo so. A chave e a CLASSE.
//
// Ver docs/planos/CLASSES-DE-PALAVRAS.md.

import TABLES_JSON from '../../../tabelas/it/classes-fechadas.json';
import type { FlatTable } from '../analysis';
import type { WordClassId } from '../wordClasses';

export const TABLES: Partial<Record<WordClassId, FlatTable[]>> = TABLES_JSON as unknown as Partial<Record<WordClassId, FlatTable[]>>;
