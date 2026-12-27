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
import { isSafeKey, nullProtoObject, safeCopyInto } from './morphology/semProto';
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
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Overlay de gramática inválido');
  }
  const applied: string[] = [];

  if (data['class-tables'] && typeof data['class-tables'] === 'object') {
    for (const [lang, classes] of Object.entries(data['class-tables'])) {
      if (!isSafeKey(lang) || !classes || typeof classes !== 'object' || Array.isArray(classes)) {
        continue;
      }
      const existing = CLOSED_TABLES[lang as LangTab];
      const current = existing ?? nullProtoObject<Partial<Record<WordClassId, FlatTable[]>>>();
      if (!existing) CLOSED_TABLES[lang as LangTab] = current;
      safeCopyInto(current as Record<string, unknown>, classes as Record<string, unknown>);
    }
    applied.push('class-tables');
  }
  if (Array.isArray(data['proper-nouns'])) {
    const indexByKey = new Map<string, number>();
    for (let i = 0; i < RAW_PROPER_NOUNS.length; i++) {
      indexByKey.set(JSON.stringify(RAW_PROPER_NOUNS[i][0]), i);
    }
    for (const entry of data['proper-nouns']) {
      if (!Array.isArray(entry) || !Array.isArray(entry[0])) continue;
      const key = JSON.stringify(entry[0]);
      const existingIdx = indexByKey.get(key);
      if (existingIdx !== undefined) {
        RAW_PROPER_NOUNS[existingIdx] = entry;
      } else {
        indexByKey.set(key, RAW_PROPER_NOUNS.length);
        RAW_PROPER_NOUNS.push(entry);
      }
    }
    rebuildProperNounIndex();
    applied.push('proper-nouns');
  }
  if (data['pos-corrections'] && typeof data['pos-corrections'] === 'object') {
    safeCopyInto(POS_CORRECTIONS, data['pos-corrections']);
    applied.push('pos-corrections');
  }
  if (data['gloss-overrides'] && typeof data['gloss-overrides'] === 'object') {
    for (const [lang, entries] of Object.entries(data['gloss-overrides'])) {
      if (!isSafeKey(lang) || !entries || typeof entries !== 'object' || Array.isArray(entries)) {
        continue;
      }
      const existing = RAW[lang];
      const target = existing ?? nullProtoObject<Record<string, { pt: string; en: string }>>();
      if (!existing) RAW[lang] = target;
      safeCopyInto(target, entries);
    }
    rebuildGlossIndex();
    applied.push('gloss-overrides');
  }
  if (data.government && typeof data.government === 'object') {
    for (const [lang, entries] of Object.entries(data.government)) {
      if (!isSafeKey(lang) || !entries || typeof entries !== 'object' || Array.isArray(entries)) {
        continue;
      }
      const existing = RAW_GOVERNMENT[lang];
      const target = existing ?? nullProtoObject<Record<string, { pt: string; en: string }>>();
      if (!existing) RAW_GOVERNMENT[lang] = target;
      safeCopyInto(target, entries);
    }
    rebuildGovernmentIndex();
    applied.push('government');
  }
  if (data['curated-glosses'] && typeof data['curated-glosses'] === 'object') {
    applyCuratedGlossesOverlay(data['curated-glosses']);
    applied.push('curated-glosses');
  }
  if (data['priority-gloss'] && typeof data['priority-gloss'] === 'object') {
    for (const [lang, entries] of Object.entries(data['priority-gloss'])) {
      if (!isSafeKey(lang) || !entries || typeof entries !== 'object' || Array.isArray(entries)) {
        continue;
      }
      const existing = PRIORITY_GLOSS[lang];
      const target =
        existing ?? nullProtoObject<Record<string, { pt: string; en: string; es?: string; id?: string }>>();
      if (!existing) PRIORITY_GLOSS[lang] = target;
      safeCopyInto(target, entries);
    }
    rebuildPriorityGlossIndex();
    applied.push('priority-gloss');
  }
  if (applied.length > 0) bumpAdapterCacheEpoch();
  return applied;
}

export type { ProperEntry };
