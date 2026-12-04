// Overlay de dados puros. O código JS permanece embutido no bundle (APK/AAB);
// somente estes JSONs podem ser atualizados via release OTA.
//
// A aplicação é feita por mutação das estruturas já usadas pelos motores, sem
// tocar em nenhuma API de rede/DOM. Chamadas repetidas são idempotentes.

import { CLOSED_TABLES } from './morphology/classTables';
import {
  RAW_PROPER_NOUNS,
  rebuildProperNounIndex,
  type ProperEntry,
} from './morphology/properNouns';
import { POS_CORRECTIONS } from './morphology/resolve';
import { RAW } from './morphology/gloss/glossTable';
import { rebuildGlossIndex } from './morphology/gloss/glossLookup';
import { RAW_GOVERNMENT, rebuildGovernmentIndex } from './morphology/government';
import { applyCuratedGlossesOverlay } from './morphology/gloss/curatedGlosses';
import { PRIORITY_GLOSS, rebuildPriorityGlossIndex } from './morphology/gloss/priorityGloss';
import { bumpAdapterCacheEpoch } from './morphology/adapterFactories';
import type { FlatTable } from './morphology/analysis';
import type { LangTab } from './morphology/adapters';
import type { WordClassId } from './morphology/wordClasses';

export interface GrammarDataOverlay {
  'class-tables'?: Partial<Record<LangTab, Partial<Record<WordClassId, FlatTable[]>>>>;
  'proper-nouns'?: Array<[string[], string, string, string]>;
  'pos-corrections'?: Record<string, string>;
  'gloss-overrides'?: Record<string, Record<string, { pt: string; en: string }>>;
  'priority-gloss'?: Record<string, Record<string, { pt: string; en: string; es?: string; id?: string }>>;
  government?: Record<string, Record<string, { pt: string; en: string }>>;
  'curated-glosses'?: {
    staticGloss?: Record<string, Record<string, { pt: string; en: string; es?: string; id?: string }>>;
    priorityKeys?: string[];
    staticTranslit?: Record<string, Record<string, string>>;
  };
}

/** Aplica (ou reaplica) um overlay. Devolve as chaves efetivamente aplicadas. */
export function applyDataOverlay(overlay: GrammarDataOverlay | string): string[] {
  const data: GrammarDataOverlay =
    typeof overlay === 'string' ? (JSON.parse(overlay) as GrammarDataOverlay) : overlay;
  if (!data || typeof data !== 'object') throw new Error('Overlay de gramática inválido');
  const applied: string[] = [];

  if (data['class-tables']) {
    for (const [lang, classes] of Object.entries(data['class-tables'])) {
      const current = (CLOSED_TABLES[lang as LangTab] ??= {});
      Object.assign(current, classes);
    }
    applied.push('class-tables');
  }
  if (Array.isArray(data['proper-nouns'])) {
    const seen = new Set(RAW_PROPER_NOUNS.map((entry) => JSON.stringify(entry[0])));
    for (const entry of data['proper-nouns']) {
      const key = JSON.stringify(entry[0]);
      if (seen.has(key)) continue;
      seen.add(key);
      RAW_PROPER_NOUNS.push(entry);
    }
    rebuildProperNounIndex();
    applied.push('proper-nouns');
  }
  if (data['pos-corrections']) {
    Object.assign(POS_CORRECTIONS, data['pos-corrections']);
    applied.push('pos-corrections');
  }
  if (data['gloss-overrides']) {
    for (const [lang, entries] of Object.entries(data['gloss-overrides'])) {
      Object.assign((RAW[lang] ??= {}), entries);
    }
    rebuildGlossIndex();
    applied.push('gloss-overrides');
  }
  if (data.government) {
    for (const [lang, entries] of Object.entries(data.government)) {
      Object.assign((RAW_GOVERNMENT[lang] ??= {}), entries);
    }
    rebuildGovernmentIndex();
    applied.push('government');
  }
  if (data['curated-glosses']) {
    applyCuratedGlossesOverlay(data['curated-glosses']);
    applied.push('curated-glosses');
  }
  if (data['priority-gloss']) {
    for (const [lang, entries] of Object.entries(data['priority-gloss'])) {
      Object.assign((PRIORITY_GLOSS[lang] ??= {}), entries);
    }
    rebuildPriorityGlossIndex();
    applied.push('priority-gloss');
  }
  if (applied.length > 0) bumpAdapterCacheEpoch();
  return applied;
}

export type { ProperEntry };
