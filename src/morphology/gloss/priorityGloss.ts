// Glosas prioritárias: vencem glosas ruidosas de dicionário/Strong.
// Espelho do antigo PRIORITY_GLOSS_RAW do Kotlin (gen_grammar_data.py).
// Fonte única do Mobile e do Web depois da ponte via bundle.

import PRIORITY_GLOSS_JSON_pt from '../../../tabelas/pt/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_es from '../../../tabelas/es/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_en from '../../../tabelas/en/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_fr from '../../../tabelas/fr/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_grc from '../../../tabelas/grc/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_ru from '../../../tabelas/ru/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_ja from '../../../tabelas/ja/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_ar from '../../../tabelas/ar/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_ko from '../../../tabelas/ko/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_id from '../../../tabelas/id/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_heb from '../../../tabelas/heb/glosas-prioritarias.json';
import PRIORITY_GLOSS_JSON_zh from '../../../tabelas/zh/glosas-prioritarias.json';
import type { Gloss } from './glossTable';
import { nullProtoObject, semProtoDeep } from '../semProto';

export const PRIORITY_GLOSS: Record<string, Record<string, Gloss & { es?: string; id?: string }>> =
  semProtoDeep({
    pt: PRIORITY_GLOSS_JSON_pt,
    es: PRIORITY_GLOSS_JSON_es,
    en: PRIORITY_GLOSS_JSON_en,
    fr: PRIORITY_GLOSS_JSON_fr,
    grc: PRIORITY_GLOSS_JSON_grc,
    ru: PRIORITY_GLOSS_JSON_ru,
    ja: PRIORITY_GLOSS_JSON_ja,
    ar: PRIORITY_GLOSS_JSON_ar,
    ko: PRIORITY_GLOSS_JSON_ko,
    id: PRIORITY_GLOSS_JSON_id,
    heb: PRIORITY_GLOSS_JSON_heb,
    zh: PRIORITY_GLOSS_JSON_zh,
  } as unknown as Record<string, Record<string, Gloss & { es?: string; id?: string }>>);

const EDGE_PUNCT = /^[\s.,;:!?…"'()\[\]«»·—–-]+|[\s.,;:!?…"'()\[\]«»·—–-]+$/g;
const HEB_NIQQUD = /[\u05B0-\u05C7]/;
const AR_HARAKAT = /[\u064B-\u065F\u0670]/;

function stripEdgePunct(s: string): string {
  return s.trim().replace(EDGE_PUNCT, '');
}

function hasVocalization(lang: string, s: string): boolean {
  if (lang === 'heb') return HEB_NIQQUD.test(s);
  if (lang === 'ar') return AR_HARAKAT.test(s);
  if (lang === 'grc') return /[\u0300-\u036F]/.test(s.normalize('NFD'));
  return false;
}

function normKey(s: string): string {
  return stripEdgePunct(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\u0591-\u05C7\u064B-\u065F\u0670]/g, '')
    .normalize('NFC')
    .toLowerCase();
}

type PriorityGlossEntry = Gloss & { es?: string; id?: string };

const NORMED: Record<string, Map<string, PriorityGlossEntry>> = nullProtoObject();
// Apenas entradas originalmente SEM niqqud/harakat: impede que uma forma
// vocalizada hebraica/árabe (ex.: יִכָּתֵב Nif'al) caia em outra forma
// vocalizada distinta (ex.: יִכְתֹב Pa'al) por remoção de vogais.
const BARE_UNVOCALIZED: Record<string, Map<string, PriorityGlossEntry>> = nullProtoObject();

// Mesma regra do glossLookup: em hebraico a forma apontada exata vence a
// chave dobrada. Sem isto שָׂמִים e שָׁמַיִם colidiriam em `שמימ`.
const HEBREW_CANTILLATION = /[\u0591-\u05AF\u05BD\u05C0\u05C3-\u05C6]/g;
function exactKey(lang: string, s: string): string {
  const n = stripEdgePunct(s).normalize('NFC').toLowerCase();
  return lang === 'heb' ? n.replace(HEBREW_CANTILLATION, '') : n;
}
const EXACT: Record<string, Map<string, PriorityGlossEntry>> = nullProtoObject();

export function rebuildPriorityGlossIndex(): void {
  for (const key of Object.keys(NORMED)) delete NORMED[key];
  for (const key of Object.keys(BARE_UNVOCALIZED)) delete BARE_UNVOCALIZED[key];
  for (const key of Object.keys(EXACT)) delete EXACT[key];
  for (const [lang, entries] of Object.entries(PRIORITY_GLOSS)) {
    const nMap = new Map<string, PriorityGlossEntry>();
    const uMap = new Map<string, PriorityGlossEntry>();
    const eMap = new Map<string, PriorityGlossEntry>();
    for (const [k, v] of Object.entries(entries)) {
      const nk = normKey(k);
      nMap.set(nk, v);
      if (!hasVocalization(lang, k)) uMap.set(nk, v);
      eMap.set(exactKey(lang, k), v);
    }
    NORMED[lang] = nMap;
    BARE_UNVOCALIZED[lang] = uMap;
    EXACT[lang] = eMap;
  }
}

rebuildPriorityGlossIndex();

/** Glosa prioritária (lemma ou superfície), no idioma do app (pt/en/es/id). */
export function priorityLemmaGloss(
  lang: string,
  lemma: string,
  surface = '',
  appLang = 'pt',
): string | null {
  const map = NORMED[lang];
  if (!map) return null;
  const exact = EXACT[lang];
  const bare = BARE_UNVOCALIZED[lang];
  const lookupFallback = (w: string): PriorityGlossEntry | undefined => {
    if (!w) return undefined;
    return hasVocalization(lang, w) ? bare?.get(normKey(w)) : map.get(normKey(w));
  };
  // Chave exata primeiro em TODOS os idiomas: `amo` (presente) e `amó`
  // (pretérito) normalizam para a mesma chave e o Map de normKey sobrescrevia
  // a entrada do presente com a do pretérito. Heb/ar já seguiam esta regra.
  const g =
    exact?.get(exactKey(lang, lemma)) ??
    exact?.get(exactKey(lang, surface)) ??
    lookupFallback(lemma) ??
    lookupFallback(surface);
  if (!g) return null;
  if (appLang === 'es' && g.es) return g.es;
  if (appLang === 'id' && g.id) return g.id;
  return appLang === 'en' ? g.en : g.pt;
}
