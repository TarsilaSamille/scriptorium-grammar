// Adapters lazy dos motores de morfologia (um chunk por língua).
// `loadMorph(lang)` importa o motor sob demanda e devolve `analyze()` já
// normalizado para `NormAnalysis` — mesma saída da tela (e dos testes).

import { norm, type FlatTable, type NormAnalysis } from './analysis';
import { completarVerbo } from './engines/complementos';
import { detectProperNoun, properGloss } from './properNouns';
import { properNounTable, NOTE_PROPER } from './morph-common';
import { deinflectJapaneseVerb } from '../utils';
import { verbLemma, verbLemmaVersion } from './verbLemmas';
import { reverseCandidates } from './reverse';
import { kindToClass } from './resolve';
import { closedClassOf } from './closedClassDetect';
import { closedTables } from './classTables';
import { classLabel } from './wordClasses';
import type { WordClassId } from './wordClasses';
import {
  appendUniqueNotes,
  applyParadigmSubstitutions,
  lookupAnaliseOverride,
  lookupHomographNotes,
  lookupParadigmaCompleto,
} from './jsonOverrides';

export type LangTab =
  | 'grc'
  | 'heb'
  | 'de'
  | 'la'
  | 'es'
  | 'fr'
  | 'it'
  | 'pt'
  | 'ru'
  | 'ar'
  | 'en'
  | 'id'
  | 'zh'
  | 'ja'
  | 'ko';

export interface MorphAnalyzeOptions {
  stem?: string;
  /** Dica lexical vinda do dicionário (POS dominante) ou da seleção do usuário. */
  posHint?: WordClassId | 'proper' | null;
  /** Superfície clicada no texto (ex.: "giveth", "God", "gozaos"). */
  surface?: string;
}

/**
 * Muitos verbetes árabes trazem a raiz separada por espaços ("ب د أ") no lugar
 * do lema. Verbo: junta as letras (خلق, قال). Nome: a raiz não é a palavra; o lema é
 * a forma do texto sem artigo, sem o que vem colado antes dele e sem o caso.
 */
function lemaDeRaizArabe(lemma: string, opts: MorphAnalyzeOptions, ehIya: (raiz: string) => boolean): string {
  if (!/^[ء-ي](?:[ -][ء-ي]){2,3}$/.test(lemma.trim())) return lemma;
  const junta = lemma.replace(/[ -]/g, '');
  if (opts.posHint !== 'noun' && opts.posHint !== 'adjective') {
    if (ehIya(junta)) return junta;
    // Radical fraca vira alif no lema: ق و ل → قال, د ع و → دعا, ر م ي → رمى.
    return junta.replace(/^([ء-ي])[وي](?=[^وي]$)/, '$1ا').replace(/^(..)و$/, '$1ا').replace(/^(..)ي$/, '$1ى');
  }
  if (!opts.surface) return junta;
  return opts.surface
    .normalize('NFC')
    .replace(AR_DEF_PREFIX_RE, '')
    .replace(AR_LILL_PREFIX_RE, '')
    .replace(AR_INIT_SHADDA_RE, '$1')
    .replace(AR_TANWIN_ALIF_RE, (fim) => (fim.includes('\u064B') ? '' : fim))
    .replace(AR_CASE_END_RE, '');
}

const AR_V = '[\u064B-\u0652\u0670]*';
const AR_DEF_PREFIX_RE = new RegExp(`^(?:[وف]${AR_V})?(?:[بك]${AR_V})?ا${AR_V}ل${AR_V}(?=[ء-ي])`);
const AR_LILL_PREFIX_RE = new RegExp(`^(?:[وف]${AR_V})?ل${AR_V}ل${AR_V}(?=[ء-ي]${AR_V}[ء-ي])`);
const AR_INIT_SHADDA_RE = /^([ء-ي])\u0651/;
const AR_TANWIN_ALIF_RE = /\u064B?ا\u064B?$/;
const AR_CASE_END_RE = /[\u064B-\u0650]$/;

export interface MorphAdapter {
  analyze: (lemma: string, stemOrOpts?: string | MorphAnalyzeOptions) => NormAnalysis | null;
  /** Lemas irregulares para uma forma (índice do motor + clíticos). */
  lemmaOfForm?: (form: string) => string[];
  /** Tabelas de nome/adjetivo, para a palavra que o motor leria como verbo. */
  nominalTables?: { noun: (w: string) => FlatTable[]; adjective: (w: string) => FlatTable[] };
}

const verbosConhecidos = new Map<string, { versao: number; lemas: Set<string> }>();

/** O dicionário usa esta palavra como lema de algum verbo? null = mapa não instalado. */
function ehVerboDoDicionario(lang: string, lemma: string): boolean | null {
  const mapa = verbLemma(lang);
  if (!mapa) return null;
  let c = verbosConhecidos.get(lang);
  if (!c || c.versao !== verbLemmaVersion()) {
    const lemas = new Set<string>();
    for (const v of Object.values(mapa)) {
      lemas.add(v.toLowerCase());
    }
    c = { versao: verbLemmaVersion(), lemas };
    verbosConhecidos.set(lang, c);
  }
  return c.lemas.has(lemma.toLowerCase());
}

/**
 * A forma do texto é a própria palavra do verbete (œuvres/œuvre), e não um
 * derivado de um verbo (parleur/parler)?
 */
function mesmaPalavra(lang: string, surface: string | undefined, lemma: string): boolean {
  if (!surface) return false;
  const s = surface.toLowerCase().replace(/^.*['’]/, '');
  const l = lemma.toLowerCase();
  if (s === l) return true;
  if (lang === 'ja' || lang === 'zh' || lang === 'ko') return false;
  const raiz = l.slice(0, Math.max(3, l.length - 1));
  return s.startsWith(raiz) && s.length >= l.length && s.length - l.length <= 2;
}

/**
 * O dicionário diz que é nome, adjetivo ou advérbio e o motor chutou verbo pela
 * terminação (frère, ganze, dazu): vale o dicionário. Raiz verbal de verdade
 * (parler em "parleur") continua mostrando a conjugação.
 */
function respeitaClasse(
  adapter: MorphAdapter,
  lang: LangTab,
  lemma: string,
  hint: MorphAnalyzeOptions['posHint'],
  surface: string | undefined,
  res: NormAnalysis,
): NormAnalysis {
  if (hint !== 'noun' && hint !== 'adjective' && hint !== 'adverb') return res;
  const classe = kindToClass(res.kindId);
  const palavraIgual = mesmaPalavra(lang, surface, lemma);
  if (hint === 'adverb') {
    // Advérbio não se parte nem se conjuga (함께 não é 함 + partícula).
    const mudou = res.lemma.normalize('NFD').toLowerCase() !== lemma.trim().normalize('NFD').toLowerCase();
    if (classe !== 'verb' && !(mudou && lang === 'ko')) return res;
  } else if (res.kindId === 'unknown' && lang === 'ja' && palavraIgual) {
    // しるし, あわれみ: nome em hiragana que o motor não conhece.
  } else if (classe === 'noun' && hint === 'adjective' && adapter.nominalTables && palavraIgual) {
    // présent: o motor só tinha a tabela de substantivo.
  } else if (classe !== 'verb') return res;
  // Coreano: o adjetivo conjuga como verbo; só a classe muda.
  if (lang === 'ko' && hint === 'adjective') {
    return {
      ...res,
      kindId: 'adjective',
      kindLabel: classLabel('adjective', 'pt'),
      tables: res.tables.map((t) => ({ ...t, wordClass: 'adjective' as const })),
    };
  }
  const conhecido = ehVerboDoDicionario(lang, lemma);
  if (hint !== 'adverb' && !palavraIgual && (conhecido ?? !/^verb(-weak)?$/.test(res.kindId))) return res;
  const palavra = lemma.trim();
  const tables = hint === 'adverb' ? [] : (adapter.nominalTables?.[hint](palavra) ?? []);
  const label = classLabel(hint, 'pt');
  return norm(
    palavra,
    hint,
    label,
    tables.length
      ? tables.map((t) => ({ ...t, wordClass: hint }))
      : [{ caption: `Palavra — ${palavra}`, head: ['palavra', 'forma'], rows: [['palavra', palavra]], note: hint === 'adverb' ? 'Advérbio: não muda de forma.' : undefined, section: label, wordClass: hint }],
    [],
    '',
    res.wikiUrl,
    { gloss: null },
  );
}

function toAnalyzeOpts(stemOrOpts?: string | MorphAnalyzeOptions): MorphAnalyzeOptions {
  if (!stemOrOpts) return {};
  return typeof stemOrOpts === 'string' ? { stem: stemOrOpts } : stemOrOpts;
}

function inferTableWordClass(tbl: FlatTable, kindId: string): WordClassId | 'proper' | undefined {
  if (tbl.wordClass) return tbl.wordClass;
  const sec = tbl.section ?? '';
  const cap = tbl.caption ?? '';
  if (sec.startsWith('Nome próprio') || cap.startsWith('Nome próprio') || kindId === 'proper') {
    return 'proper';
  }
  if (sec.startsWith('Adjetivo') || cap.startsWith('Adjetivo')) return 'adjective';
  if (sec.startsWith('Advérbio') || cap.startsWith('Advérbio')) return 'adverb';
  if (sec.startsWith('Determinante') || cap.startsWith('Determinante')) return 'determiner';
  if (sec.startsWith('Pronome') || cap.startsWith('Pronome')) return 'pronoun';
  if (sec.startsWith('Substantivo') || cap.startsWith('Declinação')) return 'noun';
  if (
    sec.startsWith('Verbo') ||
    sec === 'Indicativo' ||
    sec === 'Condicional' ||
    sec === 'Subjuntivo' ||
    sec.startsWith('Imperativo') ||
    /^(Presente|Pretérito|Imperfeito|Futuro|Condicional|Aoristo|Perfeito|Mais-que-perfeito|Subjuntivo|Optativo|Imperativo|Infinitivo|Particípio|Simple|Continuous|Perfect|Verbo)/.test(
      cap,
    )
  ) {
    return 'verb';
  }
  return kindToClass(kindId) ?? undefined;
}

function stampTableWordClasses(a: NormAnalysis | null): NormAnalysis | null {
  if (!a || !a.tables.length) return a;
  let changed = false;
  const tables = a.tables.map((t) => {
    const wc = inferTableWordClass(t, a.kindId);
    if (!wc || t.wordClass === wc) return t;
    changed = true;
    return { ...t, wordClass: wc };
  });
  return changed ? { ...a, tables } : a;
}


let overlayEpoch = 0;

/** Invalida os caches LRU de análise (chamado após applyDataOverlay). */
export function bumpAdapterCacheEpoch(): void {
  overlayEpoch += 1;
}

/** Envolve um MorphAdapter com cache LRU leve em memória (padrão: 200 entradas). */
export function wrapWithLruCache(adapter: MorphAdapter, lang?: LangTab, maxEntries = 200): MorphAdapter {
  const lru = new Map<string, NormAnalysis | null>();
  let lastEpoch = -1;
  return {
    ...adapter,
    analyze(lemma, stemOrOpts) {
      const epoch = overlayEpoch + verbLemmaVersion() * 100000;
      if (epoch !== lastEpoch) {
        lru.clear();
        lastEpoch = epoch;
      }
      const key =
        typeof stemOrOpts === 'string'
          ? `${lemma}${stemOrOpts}`
          : stemOrOpts
            ? `${lemma}${stemOrOpts.stem ?? ''}${stemOrOpts.posHint ?? ''}${stemOrOpts.surface ?? ''}`
            : lemma;
      if (lru.has(key)) {
        const hit = lru.get(key)!;
        lru.delete(key);
        lru.set(key, hit);
        return hit;
      }
      let res = adapter.analyze(lemma, stemOrOpts);
      if (lang && res && stemOrOpts && typeof stemOrOpts !== 'string') {
        res = respeitaClasse(adapter, lang, lemma, stemOrOpts.posHint, stemOrOpts.surface, res);
      }
      const isStubOnly = (tabs: NormAnalysis['tables']) =>
        tabs.length === 0 || tabs.every((t) => t.caption === 'Forma não analisada');
      // ERR-479/347: palavra da lista de classes fechadas (del, al, a, degli) que
      // o motor leu como substantivo pela terminação: a classe fechada vence,
      // salvo quando o verbete mandou outra classe.
      if (lang && res && (res.kindId === 'noun' || res.kindId === 'adjective')) {
        const closed = closedClassOf(lang, lemma);
        const hint = stemOrOpts && typeof stemOrOpts !== 'string' ? stemOrOpts.posHint : undefined;
        if (
          closed &&
          ['preposition', 'article', 'conjunction'].includes(closed) &&
          (!hint || hint === closed)
        ) {
          const ct = closedTables(lang, closed);
          if (ct.length) {
            res = norm(res.lemma || lemma, closed, classLabel(closed, 'pt'), ct, [], res.extra, res.wikiUrl, {
              gloss: res.gloss,
              action: res.action,
            });
          }
        }
      }
      if (lang && res && res.kindId === 'unknown') {
        const closed = closedClassOf(lang, lemma);
        if (closed) {
          const ct = isStubOnly(res.tables) ? closedTables(lang, closed) : res.tables;
          res = norm(
            res.lemma || lemma,
            closed,
            classLabel(closed, 'pt'),
            ct,
            res.notes,
            res.extra,
            res.wikiUrl,
            { gloss: res.gloss, action: res.action },
          );
        }
      }
      if (lang && res && res.tables.length === 0) {
        const closedKind =
          res.kindId === 'article' ||
          res.kindId === 'determiner' ||
          res.kindId === 'pronoun' ||
          res.kindId === 'preposition' ||
          res.kindId === 'conjunction' ||
          res.kindId === 'numeral' ||
          res.kindId === 'particle'
            ? res.kindId
            : null;
        if (closedKind) {
          const ct = closedTables(lang, closedKind);
          const fallback = ct.length ? ct : closedClassOf(lang, lemma) ? closedTables(lang, closedClassOf(lang, lemma)!) : [];
          if (fallback.length) {
            res = { ...res, tables: fallback };
          } else {
            const label = classLabel(closedKind, 'pt');
            const desc = res.notes[0] || `${label} invariável.`;
            res = {
              ...res,
              tables: [
                {
                  caption: `${label} — ${res.lemma || lemma}`,
                  section: label,
                  wordClass: closedKind,
                  head: ['forma', 'função'],
                  rows: [[res.lemma || lemma, desc]],
                  note: desc,
                },
              ],
            };
          }
        }
      }
      if (lang) {
        const ovr = lookupAnaliseOverride(lang, lemma);
        if (ovr) {
          const targetLemma = ovr.lemma ?? res?.lemma ?? lemma;
          const targetKind = ovr.kindId ?? ovr.kind;
          if (
            ovr.lemma &&
            ovr.lemma !== lemma &&
            (!res || res.lemma !== ovr.lemma || (targetKind && res.kindId !== targetKind))
          ) {
            const base = adapter.analyze(ovr.lemma, stemOrOpts);
            if (base && base.tables.length > 0 && base.kindId !== 'unknown') {
              res = base;
            }
          }
          const nextKind = targetKind ?? res?.kindId ?? 'unknown';
          const nextClass = kindToClass(nextKind);
          const nextLabel =
            ovr.kindLabel ??
            (targetKind && targetKind !== res?.kindId
              ? targetKind === 'verb-irregular'
                ? 'Verbo irregular'
                : nextClass
                  ? classLabel(nextClass, 'pt')
                  : res?.kindLabel ?? '—'
              : res?.kindLabel ?? (nextClass ? classLabel(nextClass, 'pt') : '—'));
          const baseNotes = ovr.notes !== undefined ? [...ovr.notes] : [...(res?.notes ?? [])];
          const nextNotes = ovr.notesAdd?.length ? appendUniqueNotes(baseNotes, ovr.notesAdd) : baseNotes;
          let nextTables = res?.tables ?? [];
          if (ovr.tableCaption && nextTables.length > 0) {
            nextTables = nextTables.map((t, i) => (i === 0 ? { ...t, caption: ovr.tableCaption! } : t));
          }
          res = norm(
            targetLemma,
            nextKind,
            nextLabel,
            nextTables,
            nextNotes,
            ovr.extra !== undefined ? ovr.extra : (res?.extra ?? ''),
            ovr.wikiUrl ?? res?.wikiUrl ?? `https://en.wiktionary.org/wiki/${encodeURIComponent(targetLemma)}`,
            {
              gloss: ovr.gloss !== undefined ? ovr.gloss : (res?.gloss ?? null),
              action: res?.action ?? null,
            },
          );
          if (res.tables.length === 0) {
            const closedKind =
              res.kindId === 'article' ||
              res.kindId === 'determiner' ||
              res.kindId === 'pronoun' ||
              res.kindId === 'preposition' ||
              res.kindId === 'conjunction' ||
              res.kindId === 'numeral' ||
              res.kindId === 'particle'
                ? res.kindId
                : null;
            if (closedKind) {
              const ct = closedTables(lang, closedKind);
              if (ct.length) res = { ...res, tables: ct };
            }
          }
        }
        const fullPar = lookupParadigmaCompleto(lang, lemma, res?.lemma);
        if (fullPar) {
          const mode = fullPar.mode ?? 'replace';
          const targetLemma = fullPar.lemma ?? res?.lemma ?? lemma;
          const nextKind = fullPar.kindId ?? res?.kindId ?? 'unknown';
          const nextClass = kindToClass(nextKind);
          const nextLabel =
            fullPar.kindLabel ??
            (fullPar.kindId && fullPar.kindId !== res?.kindId
              ? fullPar.kindId === 'verb-irregular'
                ? 'Verbo irregular'
                : nextClass
                  ? classLabel(nextClass, 'pt')
                  : res?.kindLabel ?? '—'
              : res?.kindLabel ?? (nextClass ? classLabel(nextClass, 'pt') : '—'));
          const existingTables = res?.tables ?? [];
          const nextTables =
            mode === 'prepend'
              ? [...fullPar.tables, ...existingTables]
              : mode === 'append'
                ? [...existingTables, ...fullPar.tables]
                : [...fullPar.tables];
          const nextNotes =
            fullPar.notes !== undefined
              ? appendUniqueNotes([...(res?.notes ?? [])], fullPar.notes)
              : [...(res?.notes ?? [])];
          res = stampTableWordClasses(
            norm(
              targetLemma,
              nextKind,
              nextLabel,
              nextTables,
              nextNotes,
              fullPar.extra !== undefined ? fullPar.extra : (res?.extra ?? ''),
              fullPar.wikiUrl ?? res?.wikiUrl ?? `https://en.wiktionary.org/wiki/${encodeURIComponent(targetLemma)}`,
              {
                gloss: fullPar.gloss !== undefined ? fullPar.gloss : (res?.gloss ?? null),
                action: res?.action ?? null,
              },
            ),
          );
        }
        if (res) {
          const homNotes = lookupHomographNotes(lang, lemma, res.lemma);
          if (homNotes.length) {
            const merged = appendUniqueNotes(res.notes, homNotes);
            if (merged !== res.notes) res = { ...res, notes: merged };
          }
          res = applyParadigmSubstitutions(lang, res, res.lemma, lemma);
        }
      }
      lru.set(key, res);
      if (lru.size > maxEntries) {
        const oldest = lru.keys().next().value;
        if (oldest !== undefined) lru.delete(oldest);
      }
      return res;
    },
  };
}

export const ADAPTER_FACTORIES = {
  grc: (m: typeof import('./engines/grc')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeGreekWord(lemma, opts.stem || undefined, opts);
        if (!a) return null;
        return stampTableWordClasses(
          norm(
            a.lemma,
            a.kind,
            m.GREEK_KIND_LABEL[a.kind],
            a.tables,
            a.notes ?? [],
            a.stem ? `tema: ${a.stem}-` : '',
            m.wiktionaryUrl(a.lemma),
          ),
        );
      },
      lemmaOfForm: (form) => m.greekLemmaOfForm(form),
    };
  },
  heb: (m: typeof import('./engines/heb')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        // פה sem vogais é “aqui” (פֹּה) ou “boca” (פֶּה): a classe pedida decide.
        let a = m.analyzeHebrewWord(opts.posHint === 'noun' && lemma === 'פה' ? 'פֶּה' : lemma);
        // QA1219-A7: a classe escolhida na busca vale. O lema verbal pontuado
        // (הָגָה) parece substantivo em ־ָה; a forma do texto (יֶהְגֶּה) é o verbo. E o
        // lema nominal (חַטָּא) parece qal; a forma do texto (חַטָּאִים) é o nome.
        if (a && opts.posHint === 'verb' && !String(a.kind).startsWith('verb')) {
          const s = opts.surface && opts.surface !== lemma ? m.analyzeHebrewWord(opts.surface) : null;
          const sameLemma = s && String(s.kind).startsWith('verb') && m.stripNiqqud(s.lemma) === m.stripNiqqud(lemma);
          // Só com prova: a forma do texto é desse verbo, ou o dicionário
          // registra a raiz como verbo.
          if (sameLemma || m.isKnownHebrewVerbRoot(lemma)) a = m.analyzeHebrewVerbLemma(lemma) ?? a;
        } else if (
          a &&
          (opts.posHint === 'noun' || opts.posHint === 'adjective') &&
          String(a.kind).startsWith('verb') &&
          opts.surface &&
          opts.surface !== lemma
        ) {
          const r = m.analyzeHebrewWord(opts.surface);
          if (r && !String(r.kind).startsWith('verb') && r.lemma.normalize('NFC') === lemma.normalize('NFC')) a = r;
        }
        // A ficha "A palavra" do lema descreve a forma do texto quando ela
        // leva ao mesmo lema (בַּעֲצַת → עֵצָה: clíticos בַּ).
        if (a && opts.surface && opts.surface !== lemma && !String(a.kind).startsWith('verb')) {
          const r = m.analyzeHebrewWord(opts.surface);
          const cardDaForma = r?.tables.find((t) => t.caption === 'A palavra');
          // A análise da forma devolve a própria forma como lema (הַשָּׁמַיִם) e
          // a base sem clítico na linha "base": vale também quando a base é o lema (ERR-213).
          const baseDaForma = cardDaForma?.rows.find((row) => row[0] === 'base')?.[1];
          const mesmoLema =
            r?.lemma.normalize('NFC') === a.lemma.normalize('NFC') ||
            (!!baseDaForma && m.stripNiqqud(baseDaForma) === m.stripNiqqud(a.lemma));
          const card = mesmoLema ? cardDaForma : undefined;
          if (card) {
            const pick = (k: string) => card.rows.find((row) => row[0] === k);
            const cur = a;
            a = {
              ...cur,
              tables: cur.tables.map((t) =>
                t.caption === 'A palavra'
                  ? {
                      ...t,
                      rows: t.rows.map((row) =>
                        row[0] === 'forma no texto' || row[0] === 'clíticos' ? (pick(row[0]) ?? row) : row,
                      ),
                    }
                  : t,
              ),
            };
          }
        }
        if (!a) return null;
        return norm(
          a.lemma,
          a.kind,
          m.HEB_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          a.titleExtra ?? (a.root ? `raiz: ${Array.from(a.root).map((c, i, arr) => (i === arr.length - 1 ? ({ כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' } as Record<string, string>)[c] ?? c : c)).join('-')}` : ''),
          m.wiktionaryUrlHeb(a.lemma),
          { gloss: a.gloss ?? null, action: a.rootAction ?? null },
        );
      },
      lemmaOfForm: (form) => {
        const a = m.analyzeHebrewWord(form);
        if (a?.kind === 'verb' && a.root && a.root !== form) return [a.root];
        return [];
      },
    };
  },
  de: (m: typeof import('./engines/deu')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        // Verbo com maiúscula é só início de frase (Ziehet, Ef 6:11).
        const palavra = opts.posHint === 'verb' ? lemma.toLowerCase() : lemma;
        const a = m.analyzeGermanWord(palavra, { posHint: opts.posHint });
        if (!a) return null;
        const g = (a as { gloss?: string }).gloss ?? null;
        return norm(
          a.lemma,
          a.kind,
          m.GERMAN_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          // Palavra invariável (und, aber) não tem tema de flexão.
          a.stem && a.tables.length ? `tema: ${a.prefix ? `${a.prefix}- + ` : ''}${a.stem}-` : '',
          m.wiktionaryUrlDe(a.lemma),
          { gloss: g },
        );
      },
      lemmaOfForm: (form) => m.germanLemmaOfForm(form),
      nominalTables: m.nominalTables,
    };
  },
  la: (m: typeof import('./engines/lat')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeLatinWord(lemma, opts.stem || undefined, opts.posHint || undefined);
        if (!a) return null;
        const g = (a as { gloss?: string }).gloss ?? null;
        return norm(
          a.lemma,
          a.kind,
          m.LATIN_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          a.stem && a.kind !== 'noun' && a.kind !== 'unknown' ? `tema: ${a.stem}-` : '',
          m.wiktionaryUrlLa(a.lemma),
          { gloss: g },
        );
      },
      lemmaOfForm: (form) => m.latinLemmaOfForm(form),
    };
  },
  es: (m: typeof import('./engines/spa')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeSpanishWord(lemma, opts);
        if (!a) return null;
        const g = (a as { gloss?: string }).gloss ?? null;
        return stampTableWordClasses(
          norm(
            a.lemma,
            a.kind,
            m.SPANISH_KIND_LABEL[a.kind],
            completarVerbo('es', a.tables),
            a.notes ?? [],
            '',
            m.wiktionaryUrlEs(a.lemma),
            { gloss: g },
          ),
        );
      },
      lemmaOfForm: (form) => m.spanishLemmaOfForm(form),
      nominalTables: m.nominalTables,
    };
  },
  fr: (m: typeof import('./engines/fra')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const a = m.analyzeFrenchWord(lemma, toAnalyzeOpts(stemOrOpts)?.posHint);
        if (!a) return null;
        const g = (a as { gloss?: string }).gloss ?? null;
        return norm(
          a.lemma,
          a.kind,
          m.FRENCH_KIND_LABEL[a.kind],
          completarVerbo('fr', a.tables),
          a.notes ?? [],
          '',
          m.wiktionaryUrlFr(a.lemma),
          { gloss: g },
        );
      },
      lemmaOfForm: (form) => m.frenchLemmaOfForm(form),
      nominalTables: m.nominalTables,
    };
  },
  it: (m: typeof import('./engines/ita')): MorphAdapter => {
    return {
      analyze: (lemma) => {
        const a = m.analyzeItalianWord(lemma);
        if (!a) return null;
        const g = (a as { gloss?: string }).gloss ?? null;
        return norm(
          a.lemma,
          a.kind,
          m.ITALIAN_KIND_LABEL[a.kind],
          completarVerbo('it', a.tables),
          a.notes ?? [],
          '',
          m.wiktionaryUrlIt(a.lemma),
          { gloss: g },
        );
      },
      lemmaOfForm: (form) => m.italianLemmaOfForm(form),
      nominalTables: m.nominalTables,
    };
  },
  pt: (m: typeof import('./engines/por')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzePortugueseWord(lemma, { posHint: opts.posHint });
        if (!a) return null;
        return norm(
          a.lemma,
          a.kind,
          m.PORTUGUESE_KIND_LABEL[a.kind],
          completarVerbo('pt', a.tables),
          a.notes ?? [],
          '',
          m.wiktionaryUrlPt(a.lemma),
          { gloss: a.gloss ?? null },
        );
      },
      lemmaOfForm: (form) => m.portugueseLemmaOfForm(form),
      nominalTables: m.nominalTables,
    };
  },
  ru: (m: typeof import('./engines/rus')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const o = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeRussianWord(lemma, { posHint: o.posHint });
        if (!a) return null;
        const g = (a as { gloss?: string }).gloss ?? null;
        return stampTableWordClasses(
          norm(
            a.lemma,
            a.kind,
            m.RUSSIAN_KIND_LABEL[a.kind],
            a.tables,
            a.notes ?? [],
            '',
            m.wiktionaryUrlRu(a.lemma),
            { gloss: g },
          ),
        );
      },
      lemmaOfForm: (form) => m.russianLemmaOfForm(form),
      nominalTables: m.nominalTables,
    };
  },
  ar: (m: typeof import('./engines/ara')): MorphAdapter => {
    return {
      analyze: (doVerbete, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const lemma = lemaDeRaizArabe(doVerbete, opts, m.ehNaqisIya);
        const a = m.analyzeArabicWord(lemma, {
          posHint: opts.posHint,
          verbete: Boolean(opts.surface && opts.surface !== lemma),
        });
        if (!a) return null;
        // GRAM-73: aberta pelo lema (خلق) a partir da forma do texto (وَخَلَقَ),
        // a nota do proclítico sumia; ela vem da análise da própria forma.
        let arNotes = a.notes ?? [];
        if (opts.surface && opts.surface !== lemma) {
          const s = m.analyzeArabicWord(opts.surface, { posHint: opts.posHint });
          const procl = s?.notes?.find((n) => /^(ال|و|ف|ب|ل) \+ /.test(n));
          if (procl && !arNotes.includes(procl)) arNotes = [procl, ...arNotes];
        }
        return stampTableWordClasses(
          norm(
            a.lemma,
            a.kind,
            m.ARABIC_KIND_LABEL[a.kind],
            a.tables,
            arNotes,
            a.root && a.root !== '—' ? `raiz: ${a.root}` : '',
            m.wiktionaryUrlAr(a.lemma),
            { gloss: a.gloss ?? null },
          ),
        );
      },
      lemmaOfForm: (form) => m.arabicLemmaOfForm(form),
    };
  },
  en: (m: typeof import('./engines/eng')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeEnglishWord(lemma, opts);
        if (!a) return null;
        const g = (a as { gloss?: string }).gloss ?? null;
        return stampTableWordClasses(
          norm(
            a.lemma,
            a.kind,
            m.ENGLISH_KIND_LABEL[a.kind],
            a.tables,
            a.notes ?? [],
            '',
            m.wiktionaryUrlEn(a.lemma),
            { gloss: g },
          ),
        );
      },
      lemmaOfForm: (form) => m.englishLemmaOfForm(form),
    };
  },
  id: (m: typeof import('./engines/ind')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeIndonesianWord(lemma, { posHint: opts.posHint, surface: opts.surface });
        if (!a) return null;
        return norm(
          a.lemma,
          a.kind,
          m.INDONESIAN_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          a.stem && a.stem !== a.lemma ? `raiz: ${a.stem}` : '',
          m.wiktionaryUrlId(a.lemma),
        );
      },
      lemmaOfForm: (form) => reverseCandidates('id', form),
    };
  },
  zh: (m: typeof import('./engines/zho')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeChineseWord(lemma, { posHint: opts.posHint });
        if (!a) return null;
        return stampTableWordClasses(
          norm(
            a.lemma,
            // ERR-254 (reteste 25/12): o classificador (個) com classe de
            // substantivo forçada pelo dicionário continua "Classificador".
            a.kind === 'classifier' ? a.kind : (a.wordClass ?? a.kind),
            a.kind === 'classifier' || !a.wordClass ? m.CHINESE_KIND_LABEL[a.kind] : classLabel(a.wordClass, 'pt'),
            a.tables,
            a.notes ?? [],
            '',
            m.wiktionaryUrlZh(a.lemma),
            { gloss: a.gloss ?? null },
          ),
        );
      },
    };
  },
  ja: (m: typeof import('./engines/jpn')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeJapaneseWord(lemma, { posHint: opts.posHint });
        if (!a) return null;
        return norm(
          a.lemma,
          a.kind,
          m.JAPANESE_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          '',
          m.wiktionaryUrlJa(a.lemma),
          { gloss: a.gloss ?? null },
        );
      },
      // 言われた → 言う: o mesmo desinflexionador vira busca reversa no popup.
      lemmaOfForm: (form) => {
        const fromDict = verbLemma('ja')?.[form.toLowerCase()];
        // ERR-150: 連用形 solto (行き, 言い): kanji + uma kana da fileira -i é
        // o verbo no meio da frase. Só entra se a forma polida do
        // verbo confirmar.
        const renyou: string[] = [];
        const mm = /^(\p{Script=Han}+)([いきぎしちにびみり])$/u.exec(form);
        if (mm) {
          const IROW: Record<string, string> = { い: 'う', き: 'く', ぎ: 'ぐ', し: 'す', ち: 'つ', に: 'ぬ', び: 'ぶ', み: 'む', り: 'る' };
          const cand = mm[1] + IROW[mm[2]];
          const a = m.analyzeJapaneseWord(cand, { posHint: 'verb' });
          // A forma polida (行きます) é o 連用形 + ます.
          // E o verbo tem de existir no corpus: 大き não é 連用形 de *大く.
          const map = verbLemma('ja');
          const known = Boolean(map && Object.values(map).includes(cand));
          const has =
            known &&
            /^verb/.test(String(a?.kind ?? '')) &&
            a?.tables.some((t) => t.rows.some((r) => r.some((c) => String(c) === `${form}ます`)));
          if (has) renyou.push(cand);
        }
        return [...new Set([...renyou, ...deinflectJapaneseVerb(form), ...(fromDict ? [fromDict] : [])])];
      },
    };
  },
  ko: (m: typeof import('./engines/kor')): MorphAdapter => {
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeKoreanWord(lemma, { posHint: opts.posHint });
        if (!a) return null;
        let kindStr: string = (a.kind as any) ?? '';
        // GRAM-78/ERR-125/132: a busca troca 땅을 pelo lema 땅 e a divisão
        // nome + partícula (땅 + 을, 하나님 + 의) sumia. A tabela da forma do
        // texto volta na frente quando ela leva ao mesmo lema.
        let tables = a.tables;
        if (opts.surface && opts.surface !== lemma) {
          const sa = m.analyzeKoreanWord(opts.surface, { posHint: opts.posHint });
          const seg = sa?.tables.find(
            (t) => t.caption.endsWith(`— ${opts.surface}`) && !t.caption.startsWith('Blocos'),
          );
          if (sa && seg && sa.lemma === a.lemma) {
            tables = [seg, ...a.tables];
            // 땅 sozinho é "Palavra (por bloco)"; 땅을 já mostrou que é nome.
            if (kindStr === 'word' && sa.kind === 'noun') kindStr = 'noun';
          }
        }
        const kindLabel = (m.KOREAN_KIND_LABEL as Record<string, string>)[kindStr] ?? '';
        return norm(
          a.lemma,
          kindStr,
          kindLabel,
          tables,
          a.notes ?? [],
          '',
          m.wiktionaryUrlKo(a.lemma),
          { gloss: a.gloss ?? null },
        );
      },
      // O coreano não flexiona a raiz, mas o motor já reduz formas flexionadas
      // (ex. '말했다' → '하다' pelo índice de irregulares) ao lema do dicionário.
      // Expõe isso para que a busca reversa (`buildLemmaOptions` / `analyzeWithProperGate`)
      // funcione para ko como para as outras línguas.
      lemmaOfForm: (form) => {
        const a = m.analyzeKoreanWord(form);
        if (!a || a.lemma === form) return [];
        return [a.lemma];
      },
    };
  },
};


export function splitCompoundLemma(raw: string): string[] {
  return raw
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const PLACEHOLDER_RE = /\bTEMA\b|¨[A-Za-zÄÖÜäöüß]/;

function sanitizeAnalysisTables(a: NormAnalysis | null): NormAnalysis | null {
  if (!a || !a.tables.length) return a;
  const clean = a.tables.filter(
    (tbl) =>
      !PLACEHOLDER_RE.test(tbl.caption) &&
      !tbl.rows.some((row) => row.some((cell) => PLACEHOLDER_RE.test(cell))),
  );
  return clean.length === a.tables.length ? a : { ...a, tables: clean };
}

/** Análise com trava universal de nome próprio: se o motor já devolveu
 *  `proper` (pt/heb/grc/ind, com raiz etc.), mantém; senão, o gazetteer
 *  multilíngue ou a dica lexical `posHint === 'proper'` assume — vale para
 *  qualquer das 15 abas, mesmo sem o nome estar no gazetteer. */
function formaFlexionadaNaTabela(a: NormAnalysis, surface: string): boolean {
  const norm = (x: string) => x.normalize('NFC').toLowerCase().trim();
  const w = norm(surface);
  if (!w || w === norm(a.lemma)) return false;
  return a.tables.some((t) =>
    (t.rows ?? []).length > 1 &&
    (t.rows ?? []).some((row) => row.slice(1).some((c) => typeof c === 'string' && c.split(/\s*[/,;]\s*/).some((p) => norm(p) === w))),
  );
}

export function analyzeWithProperGate(
  adapter: MorphAdapter,
  lemma: string,
  stemOrOpts: string | MorphAnalyzeOptions | undefined,
  appLang: string,
): NormAnalysis | null {
  const opts = toAnalyzeOpts(stemOrOpts);
  // ERR-133: letras + dígitos (xyzabc123) não é palavra — estado "não encontrado".
  if (/\d/.test(lemma) && /\p{L}/u.test(lemma)) return null;
  const parts = splitCompoundLemma(lemma);
  const candidates = parts.length > 0 ? parts : [lemma];
  let a: NormAnalysis | null = null;
  let resolvedLemma = candidates[0] ?? lemma;
  for (const cand of candidates) {
    const runAnalysis = (cand: string): NormAnalysis | null => {
      try {
        return sanitizeAnalysisTables(stampTableWordClasses(adapter.analyze(cand, opts)));
      } catch {
        return null;
      }
    };
    let hit = runAnalysis(cand);
    const wantsOpenClass =
      opts.posHint === 'verb' || opts.posHint === 'noun' || opts.posHint === 'adjective';
    const hitClass = hit ? kindToClass(hit.kindId) : null;
    const isKnownInvariant =
      !!hit &&
      hit.notes.some((n) => /invari[áa]vel|part[íi]cula|pronome|artigo|preposi[çc]|conjun[çc]/i.test(n));
    if (
      (!hit || (hit.kindId === 'unknown' && !isKnownInvariant) || (wantsOpenClass && hitClass !== opts.posHint)) &&
      adapter.lemmaOfForm
    ) {
      const revLemmas = adapter.lemmaOfForm(cand).filter((l) => l && l !== cand);
      for (const rl of revLemmas) {
        // O verbete já é a palavra (œuvre, しるし): não trocar por um verbo parecido.
        if (hit && hit.kindId !== 'unknown' && hitClass === opts.posHint) break;
        const revHit = runAnalysis(rl);
        if (revHit && revHit.tables.length > 0 && revHit.kindId !== 'unknown') {
          if (!wantsOpenClass || kindToClass(revHit.kindId) === opts.posHint || !hit || hit.kindId === 'unknown') {
            hit = revHit;
            break;
          }
        }
      }
    }
    if (hit && hit.tables.length > 0) {
      a = hit;
      resolvedLemma = cand;
      break;
    }
    if (!a && hit) {
      a = hit;
      resolvedLemma = cand;
    }
  }
  if (a && a.kindId === 'proper') {
    // Motor já devolveu proper: mantém a análise, mas a legenda da tabela usa
    // a forma que está no texto (John/Juan), não a tradução PT (João).
    const surface = opts.surface || resolvedLemma;
    const tables = a.tables.map((t, i) =>
      i === 0 && /^Nome próprio/i.test(t.caption)
        ? { ...t, caption: `Nome próprio — ${surface}`, wordClass: 'proper' as const }
        : { ...t, wordClass: t.wordClass ?? ('proper' as const) },
    );
    const out = { ...a, tables };
    // Glosa no idioma do site (o motor não sabe o appLang).
    if (!out.gloss) {
      const p = detectProperNoun(out.lemma) ?? detectProperNoun(surface);
      if (p) return { ...out, gloss: appLang === 'en' ? p.en : p.pt };
    }
    return out;
  }
  const proper = detectProperNoun(resolvedLemma);
  // ERR-632: o dicionário marca Господи como nome próprio, mas é o vocativo de
  // Господь. Forma flexionada que o motor achou dentro de uma declinação de
  // substantivo fica com a tabela (e o destaque), não vira "invariável".
  if (!proper && opts.posHint === 'proper' && a && a.kindId === 'noun' && formaFlexionadaNaTabela(a, opts.surface || lemma)) {
    return a;
  }
  if (proper || opts.posHint === 'proper') {
    const displayName = opts.surface || resolvedLemma;
    const gloss = proper
      ? (properGloss(resolvedLemma, appLang) ?? proper.pt)
      : (a?.gloss ?? null);
    return norm(
      proper?.display ?? displayName,
      'proper',
      'Nome próprio',
      [
        {
          ...properNounTable({
            // O cabeçalho já usa a superfície do texto (John/Juan/God); a legenda da
            // tabela não pode mostrar a tradução PT do gazetteer (João).
            display: displayName,
            meaning: gloss || displayName,
            flexion: 'invariável — não conjuga',
            note: 'Nome próprio: sem plural nem conjugação.',
            section: 'Nome próprio',
          }),
          wordClass: 'proper',
        },
      ],
      [NOTE_PROPER],
      // A glosa já aparece na linha "= ..." do painel: repeti-la no extra
      // produzia "= Javé é gracioso = Javé é gracioso".
      '',
      `https://en.wiktionary.org/wiki/${encodeURIComponent(proper?.display ?? displayName)}`,
      { gloss },
    );
  }
  return a;
}
