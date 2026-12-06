// Busca de lemas compartilhada (tela + testes dourados usam a mesma).
// Regras: trava de nome próprio primeiro (1 opção, sem reverso); senão
// direta + reversos verificados, com lema reverso (≠ digitado) na frente.

import type { NormAnalysis, FlatTable } from './analysis';
import { reverseCandidates } from './reverse';
import { detectProperNoun } from './properNouns';
import { bareKey as bareKeyOf } from '../utils/diacritics';
import { classLabel, type WordClassId } from './wordClasses';
import { closedClassFor } from './closedClassDetect';
import { kindToClass } from './resolve';
import type { LangTab } from './adapters';

export interface ReverseOption {
  lemma: string;
  kindLabel: string;
  form: string;
  /** Classe quando a mesma superfície tem mais de uma leitura (bear, light…). */
  wordClass?: WordClassId;
}

// Homógrafos em que o painel deve oferecer as duas leituras. Não é lista de
// irregulares: é só desambiguação de classe para a UI.
const HOMOGRAPHS: Record<string, Array<{ lemma: string; kindLabel: string; wordClass: WordClassId }>> = {
  en: [
    { lemma: 'bear', kindLabel: 'Verbo irregular', wordClass: 'verb' },
    { lemma: 'bear', kindLabel: 'Substantivo', wordClass: 'noun' },
  ],
  es: [
    { lemma: 'falto', kindLabel: 'Adjetivo (faltar)', wordClass: 'adjective' },
    { lemma: 'falta', kindLabel: 'Substantivo (carência)', wordClass: 'noun' },
  ],
  pt: [
    { lemma: 'falto', kindLabel: 'Adjetivo (faltar)', wordClass: 'adjective' },
    { lemma: 'falta', kindLabel: 'Substantivo (carência)', wordClass: 'noun' },
  ],
  fr: [
    { lemma: 'est', kindLabel: 'Verbo (être)', wordClass: 'verb' },
    { lemma: 'sont', kindLabel: 'Verbo (être)', wordClass: 'verb' },
  ],
};

// Raízes depoentes gregas conhecidas (e compostos com preverbos): para essas,
// o candidato reverso artificial *-ομαι → *-ω (ex.: παραγίνομαι → *παραγίνω)
// nunca é leitura válida e inventaria uma voz ativa falsa na UI.
const KNOWN_GRC_DEPONENTS = new Set([
  'γινομαι', 'ερχομαι', 'πορευομαι', 'δυναμαι', 'δεχομαι', 'ευχομαι',
  'εργαζομαι', 'αποκρινομαι', 'υποκρινομαι', 'ευαγγελιζομαι', 'λογιζομαι',
  'χαριζομαι', 'αρνεομαι', 'θεαομαι', 'ιαομαι', 'φοβεομαι', 'καυχαομαι',
  'βουλομαι', 'δεομαι', 'ηγεομαι', 'καθημαι', 'κειμαι', 'αισθανομαι',
  'πυνθανομαι', 'σεβομαι', 'φειδομαι', 'κταομαι', 'μιμεομαι', 'παραιτεομαι',
  'οργιζομαι', 'ασπαζομαι', 'εντελλομαι', 'σπλαγχνιζομαι', 'γευομαι',
  'μαινομαι', 'ψευδομαι', 'χραομαι',
]);

const GRC_PREVERBS = [
  'υπερ', 'αντι', 'αμφι', 'περι', 'προσ', 'παρα', 'κατα', 'μετα', 'δια',
  'ανα', 'επι', 'υπο', 'προ', 'συν', 'συμ', 'εισ', 'εξ', 'εκ', 'απ',
  'αφ', 'δι', 'κατ', 'καθ', 'μετ', 'μεθ', 'αν', 'επ', 'εφ', 'υπ', 'υφ',
  'εν', 'εμ',
];

function bareGrcLower(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036F]/g, '').toLowerCase().trim();
}

export function isKnownGrcDeponent(word: string): boolean {
  const bare = bareGrcLower(word);
  if (!bare) return false;
  if (KNOWN_GRC_DEPONENTS.has(bare)) return true;
  for (const pre of GRC_PREVERBS) {
    if (bare.startsWith(pre) && bare.length > pre.length + 3) {
      const base = bare.slice(pre.length);
      if (KNOWN_GRC_DEPONENTS.has(base)) return true;
    }
  }
  return false;
}

export function homographOptions(lang: string, q: string): ReverseOption[] {
  return (HOMOGRAPHS[lang] ?? [])
    .filter((o) => o.lemma.toLowerCase() === q.toLowerCase())
    .map((o) => ({ ...o, form: q }));
}

// Indonésio: o reverso genérico por afixos inventa raízes que não existem
// (`berkata` → `rkata`, `menjadi` → `menjad`/`njadi`/`mjad`/…). Nestas formas
// curadas, a análise direta já devolve a raiz verbal real (`kata`, `jadi`) e
// é a única opção que deve chegar à desambiguação da tela.
const ID_VERB_ROOTS: Record<string, string> = {
  berkata: 'kata',
  menjadi: 'jadi',
};

/** Acha a célula da forma nas tabelas (exata, depois sem acentos/niqqud). */
export function findCell(tables: FlatTable[], form: string): string | null {
  const nfc = form.normalize('NFC');
  const bare = (s: string) => bareKeyOf(s);
  const target = bare(nfc);
  let bareHit: string | null = null;
  for (const tbl of tables) {
    for (const row of tbl.rows) {
      for (const cell of row) {
        if (!cell || cell.length <= 1) continue;
        if (cell.normalize('NFC') === nfc) return cell;
        if (!bareHit && bare(cell) === target) bareHit = cell;
      }
    }
  }
  return bareHit;
}

export type AnalyzeFn = (lemma: string, stem?: string) => NormAnalysis | null;

/** Opções de lema para a busca (desambiguação) ou [] . */
export function buildLemmaOptions(
  analyze: AnalyzeFn,
  lang: string,
  q0: string,
  extraLemmas?: (form: string) => string[],
  /** Classe conhecida da forma digitada (ex.: verbete NOUN do dicionário). */
  posHint?: WordClassId | null,
): ReverseOption[] {
  const q = q0.trim();
  if (!q) return [];
  // Trava universal: nome próprio não gera candidatos verbais (belem→belar).
  const proper = detectProperNoun(q);
  if (proper) {
    return [{ lemma: proper.display, kindLabel: 'Nome próprio', form: q }];
  }
  const idRoot = lang === 'id' ? ID_VERB_ROOTS[q.toLowerCase()] : undefined;
  if (idRoot) {
    try {
      const direct = analyze(q);
      if (direct && direct.lemma.toLowerCase() === idRoot) {
        return [
          {
            lemma: direct.lemma,
            kindLabel: direct.kindLabel,
            form: findCell(direct.tables, q) ?? q,
            wordClass: 'verb',
          },
        ];
      }
    } catch {
      /* noop */
    }
  }
  // M2-BUG-01..04: quando a entrada digitada é um substantivo puro, os
  // sufixos a/e/o do es/pt/fr/it inventam verbos ("palabra"→palabrar).
  // Filtrar por classe preserva casos legítimos (amo → amar: NOUN/VERB).
  const wanted = posHint ?? null;
  const classOk = (a: NormAnalysis | null) =>
    !wanted || !a || kindToClass(a.kindId) === wanted;
  const isVerbKind = (kindId: string) =>
    kindId === 'verb' || kindId === 'verb-irregular';
  const opts: ReverseOption[] = [];
  const seen = new Set<string>();
  const keyOf = (lemma: string, wordClass?: WordClassId) =>
    `${lemma.toLowerCase()}#${wordClass ?? ''}`;
  // M2-BUG-01..04: quando a entrada digitada é um substantivo puro, os
  // sufixos a/e/o do es/pt/fr/it inventam verbos ("palabra"→palabrar).
  // Filtrar por classe preserva casos legítimos (amo → amar: NOUN/VERB).
  let directIsNoun = false;
  let directIsVerb = false;
  let directIsDeponent = false;
  const fechadaQ = closedClassFor(lang as LangTab, q);
  if (fechadaQ) {
    seen.add(keyOf(q, fechadaQ));
    opts.push({
      lemma: q,
      kindLabel: classLabel(fechadaQ, 'pt'),
      form: q,
      wordClass: fechadaQ,
    });
  }
  for (const h of homographOptions(lang, q)) {
    if (seen.has(keyOf(h.lemma, h.wordClass))) continue;
    seen.add(keyOf(h.lemma, h.wordClass));
    opts.push(h);
  }
  try {
    const direct = analyze(q);
    if (direct && direct.tables.length) {
      const wordClass = opts.find((o) => o.lemma.toLowerCase() === q.toLowerCase())?.wordClass;
      if (
        opts.length <= 1 &&
        direct.kindId === 'verb-irregular' &&
        direct.lemma.normalize('NFC').toLowerCase() === q.normalize('NFC').toLowerCase()
      ) {
        return [
          {
            lemma: direct.lemma,
            kindLabel: direct.kindLabel,
            form: findCell(direct.tables, q) ?? q,
            ...(wordClass ? { wordClass } : {}),
          },
        ];
      }
      if (!seen.has(keyOf(direct.lemma, wordClass))) {
        seen.add(keyOf(direct.lemma, wordClass));
        opts.push({
          lemma: direct.lemma,
          kindLabel: direct.kindLabel,
          form: findCell(direct.tables, q) ?? q,
          ...(wordClass ? { wordClass } : {}),
        });
      }
      directIsNoun = kindToClass(direct.kindId) === 'noun';
      directIsVerb = isVerbKind(direct.kindId);
      directIsDeponent = direct.kindId === 'verb-deponent';
    }
  } catch {
    /* noop */
  }
  // Índice de irregulares do motor (quiero→querer, dit→dire) via adapter.
  // O motor já verificou contra a forma sem clítico (di, donne) — aqui só
  // monta a opção, sem re-verificar com a forma cheia (dime ≠ di nas tabelas).
  if (extraLemmas) {
    try {
      for (const l of extraLemmas(q)) {
        if (seen.has(keyOf(l))) continue;
        let a: NormAnalysis | null = null;
        try {
          a = analyze(l);
        } catch {
          a = null;
        }
        if (!classOk(a)) continue;
        // M2-BUG-01..04: quando a palavra digitada é um substantivo puro, não
        // adicionar candidatos de irregulares que são verbos (palabra→palabrar).
        if (directIsNoun && a && isVerbKind(a.kindId)) continue;
    if (lang === 'heb' && directIsVerb && a && kindToClass(a.kindId) === 'noun') continue;
        if (lang === 'grc' && directIsDeponent && isKnownGrcDeponent(q) && a && a.kindId !== 'verb-deponent') {
          continue;
        }
        // Palavra de classe fechada (αὐτοῦ → αὐτός) não tem tabela no motor:
        // entra pela classe, para a busca direta não devolver "não identificado".
        const fechada = closedClassFor(lang as LangTab, l);
        if ((!a || !a.tables.length) && !fechada) continue;
        seen.add(keyOf(a?.lemma ?? l, fechada ?? undefined));
        opts.push(
          a?.tables.length
            ? { lemma: a.lemma, kindLabel: a.kindLabel, form: findCell(a.tables, q) ?? q }
            : {
                lemma: l,
                kindLabel: classLabel(fechada!, 'pt'),
                form: q,
                wordClass: fechada!,
              },
        );
        if (opts.length >= 6) break;
      }
    } catch {
      /* noop */
    }
  }
  for (const cand of reverseCandidates(lang, q)) {
    if (opts.length >= 5) break;
    let a: NormAnalysis | null = null;
    try {
      a = analyze(cand);
    } catch {
      a = null;
    }
    if (!classOk(a)) continue;
    // M2-BUG-01..04: quando a palavra digitada é um substantivo puro, não
    // adicionar candidatos de reverso que são verbos (palabra→palabrar).
    if (directIsNoun && a && isVerbKind(a.kindId)) continue;
    if (lang === 'heb' && directIsVerb && a && kindToClass(a.kindId) === 'noun') continue;
    if (lang === 'grc' && directIsDeponent && isKnownGrcDeponent(q) && a && a.kindId !== 'verb-deponent') {
      continue;
    }
    if (!a || !a.tables.length || seen.has(keyOf(a.lemma))) continue;
    const hit = findCell(a.tables, q);
    if (!hit) continue;
    seen.add(keyOf(a.lemma));
    opts.push({ lemma: a.lemma, kindLabel: a.kindLabel, form: hit });
  }
  // Lema reverso primeiro: forma flexionada (λόγον, amamos) tem a direta-lixo
  // por último e o lema verdadeiro na frente. Exceção: substantivos que são
  // lemas de dicionário e também começam com tema verbal (principio→principiar,
  // carne→carnar) — aí a direta é a leitura correta e o "verbo" é lixo gerado.
  const EXATO_VENCE = new Set([
    'es/principio',
    'es/carne',
    'es/condenación',
    'es/condenacion',
    // γίνομαι é depoente: o "γίνω" regular é só candidato por sufixo.
    'grc/γίνομαι',
  ]);
  const qn = q.normalize('NFC').toLowerCase();
  const isExato = (o: ReverseOption) => o.lemma.normalize('NFC').toLowerCase() === qn;
  if (EXATO_VENCE.has(`${lang}/${qn}`)) {
    opts.sort((a, b) => (isExato(b) ? 1 : 0) - (isExato(a) ? 1 : 0));
  } else {
    opts.sort(
      (a, b) => (a.lemma.toLowerCase() === qn ? 1 : 0) - (b.lemma.toLowerCase() === qn ? 1 : 0),
    );
  }
  return opts;
}
