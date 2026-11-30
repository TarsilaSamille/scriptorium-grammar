// Adapters lazy dos motores de morfologia (um chunk por língua).
// `loadMorph(lang)` importa o motor sob demanda e devolve `analyze()` já
// normalizado para `NormAnalysis` — mesma saída da tela (e dos testes).

import { norm, type FlatTable, type NormAnalysis } from './analysis';
import { detectProperNoun, properGloss } from './properNouns';
import { properNounTable, NOTE_PROPER } from './morph-common';
import { deinflectJapaneseVerb } from '../utils';
import { verbLemma } from './verbLemmas';
import { reverseCandidates } from './reverse';
import { kindToClass } from './resolve';
import type { WordClassId } from './wordClasses';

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

export interface MorphAdapter {
  analyze: (lemma: string, stemOrOpts?: string | MorphAnalyzeOptions) => NormAnalysis | null;
  /** Lemas irregulares para uma forma (índice do motor + clíticos). */
  lemmaOfForm?: (form: string) => string[];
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

type Builder = () => Promise<MorphAdapter>;
const cache = new Map<LangTab, Promise<MorphAdapter>>();

const builders: Record<LangTab, Builder> = {
  grc: async () => {
    const m = await import('./engines/grc');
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
  heb: async () => {
    const m = await import('./engines/heb');
    return {
      analyze: (lemma) => {
        const a = m.analyzeHebrewWord(lemma);
        if (!a) return null;
        return norm(
          a.lemma,
          a.kind,
          m.HEB_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          a.titleExtra ?? (a.root ? `raiz: ${a.root[0]}-${a.root[1]}-${a.root[2]}` : ''),
          m.wiktionaryUrlHeb(a.lemma),
          { gloss: a.gloss ?? null, action: a.rootAction ?? null },
        );
      },
    };
  },
  de: async () => {
    const m = await import('./engines/deu');
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeGermanWord(lemma, { posHint: opts.posHint });
        if (!a) return null;
        const g = (a as { gloss?: string }).gloss ?? null;
        return norm(
          a.lemma,
          a.kind,
          m.GERMAN_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          a.stem ? `tema: ${a.prefix ? `${a.prefix}- + ` : ''}${a.stem}-` : '',
          m.wiktionaryUrlDe(a.lemma),
          { gloss: g },
        );
      },
      lemmaOfForm: (form) => m.germanLemmaOfForm(form),
    };
  },
  la: async () => {
    const m = await import('./engines/lat');
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeLatinWord(lemma, opts.stem || undefined);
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
  es: async () => {
    const m = await import('./engines/spa');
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
            a.tables,
            a.notes ?? [],
            '',
            m.wiktionaryUrlEs(a.lemma),
            { gloss: g },
          ),
        );
      },
      lemmaOfForm: (form) => m.spanishLemmaOfForm(form),
    };
  },
  fr: async () => {
    const m = await import('./engines/fra');
    return {
      analyze: (lemma) => {
        const a = m.analyzeFrenchWord(lemma);
        if (!a) return null;
        const g = (a as { gloss?: string }).gloss ?? null;
        return norm(
          a.lemma,
          a.kind,
          m.FRENCH_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          '',
          m.wiktionaryUrlFr(a.lemma),
          { gloss: g },
        );
      },
      lemmaOfForm: (form) => m.frenchLemmaOfForm(form),
    };
  },
  it: async () => {
    const m = await import('./engines/ita');
    return {
      analyze: (lemma) => {
        const a = m.analyzeItalianWord(lemma);
        if (!a) return null;
        const g = (a as { gloss?: string }).gloss ?? null;
        return norm(
          a.lemma,
          a.kind,
          m.ITALIAN_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          '',
          m.wiktionaryUrlIt(a.lemma),
          { gloss: g },
        );
      },
      lemmaOfForm: (form) => m.italianLemmaOfForm(form),
    };
  },
  pt: async () => {
    const m = await import('./engines/por');
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzePortugueseWord(lemma, { posHint: opts.posHint });
        if (!a) return null;
        return norm(
          a.lemma,
          a.kind,
          m.PORTUGUESE_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          '',
          m.wiktionaryUrlPt(a.lemma),
          { gloss: a.gloss ?? null },
        );
      },
      lemmaOfForm: (form) => m.portugueseLemmaOfForm(form),
    };
  },
  ru: async () => {
    const m = await import('./engines/rus');
    return {
      analyze: (lemma) => {
        const a = m.analyzeRussianWord(lemma);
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
    };
  },
  ar: async () => {
    const m = await import('./engines/ara');
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeArabicWord(lemma, { posHint: opts.posHint });
        if (!a) return null;
        return stampTableWordClasses(
          norm(
            a.lemma,
            a.kind,
            m.ARABIC_KIND_LABEL[a.kind],
            a.tables,
            a.notes ?? [],
            a.root && a.root !== '—' ? `raiz: ${a.root}` : '',
            m.wiktionaryUrlAr(a.lemma),
            { gloss: a.gloss ?? null },
          ),
        );
      },
      lemmaOfForm: (form) => m.arabicLemmaOfForm(form),
    };
  },
  en: async () => {
    const m = await import('./engines/eng');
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
  id: async () => {
    const m = await import('./engines/ind');
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeIndonesianWord(lemma, { posHint: opts.posHint });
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
  zh: async () => {
    const m = await import('./engines/zho');
    return {
      analyze: (lemma, stemOrOpts) => {
        const opts = toAnalyzeOpts(stemOrOpts);
        const a = m.analyzeChineseWord(lemma, { posHint: opts.posHint });
        if (!a) return null;
        return stampTableWordClasses(
          norm(
            a.lemma,
            a.kind,
            m.CHINESE_KIND_LABEL[a.kind],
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
  ja: async () => {
    const m = await import('./engines/jpn');
    return {
      analyze: (lemma) => {
        const a = m.analyzeJapaneseWord(lemma);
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
        return [...new Set([...deinflectJapaneseVerb(form), ...(fromDict ? [fromDict] : [])])];
      },
    };
  },
  ko: async () => {
    const m = await import('./engines/kor');
    return {
      analyze: (lemma) => {
        const a = m.analyzeKoreanWord(lemma);
        if (!a) return null;
        return norm(
          a.lemma,
          a.kind,
          m.KOREAN_KIND_LABEL[a.kind],
          a.tables,
          a.notes ?? [],
          '',
          m.wiktionaryUrlKo(a.lemma),
          { gloss: a.gloss ?? null },
        );
      },
      // O coreano não flexiona a raiz, mas o motor já reduz formas flexionadas
      // (ex. '말했다' → 'hada' pelo índice de irregulares) ao lema do dicionário.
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

/** Descarta o cache de um motor (usado pelo botão "tentar de novo" da tela). */
export function clearMorphCache(lang: LangTab): void {
  cache.delete(lang);
}

export function loadMorph(lang: LangTab): Promise<MorphAdapter> {
  let p = cache.get(lang);
  if (!p) {
    p = builders[lang]().catch((err) => {
      cache.delete(lang);
      throw err;
    });
    cache.set(lang, p);
  }
  return p;
}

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
export function analyzeWithProperGate(
  adapter: MorphAdapter,
  lemma: string,
  stemOrOpts: string | MorphAnalyzeOptions | undefined,
  appLang: string,
): NormAnalysis | null {
  const opts = toAnalyzeOpts(stemOrOpts);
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
