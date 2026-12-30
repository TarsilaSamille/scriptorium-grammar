// Busca de lemas compartilhada (tela + testes dourados usam a mesma).
// Regras: trava de nome próprio primeiro (1 opção, sem reverso); senão
// direta + reversos verificados, com lema reverso (≠ digitado) na frente.

import { adjetivoIrregular } from './engines/grcAdjetivo';
import HOMOGRAPHS_JSON_en from '../../tabelas/en/homografos.json';
import HOMOGRAPHS_JSON_es from '../../tabelas/es/homografos.json';
import HOMOGRAPHS_JSON_pt from '../../tabelas/pt/homografos.json';
import HOMOGRAPHS_JSON_fr from '../../tabelas/fr/homografos.json';
import KNOWN_GRC_DEPONENTS_JSON from '../../tabelas/grc/verbos-depoentes.json';
import GRC_PREVERBS_JSON from '../../tabelas/grc/preverbios-busca.json';
import ID_VERB_ROOTS_JSON from '../../tabelas/id/formas-verbais.json';
import PT_SER_IR_JSON from '../../tabelas/pt/formas-ser-ir.json';
import type { NormAnalysis, FlatTable } from './analysis';
import { reverseCandidates } from './reverse';
import { detectProperNoun } from './properNouns';
import { bareKey as bareKeyOf } from '../utils/diacritics';
import { classLabel, type WordClassId } from './wordClasses';
import { closedClassFor } from './closedClassDetect';
import { correctedPos, kindToClass } from './resolve';
import { verbLemma } from './verbLemmas';
import type { LangTab } from './adapters';
import { stripHebrewProclitics } from './dictCandidates';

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
  en: HOMOGRAPHS_JSON_en,
  es: HOMOGRAPHS_JSON_es,
  pt: HOMOGRAPHS_JSON_pt,
  fr: HOMOGRAPHS_JSON_fr,
} as unknown as Record<string, Array<{ lemma: string; kindLabel: string; wordClass: WordClassId }>>;

// Raízes depoentes gregas conhecidas (e compostos com preverbos): para essas,
// o candidato reverso artificial *-ομαι → *-ω (ex.: παραγίνομαι → *παραγίνω)
// nunca é leitura válida e inventaria uma voz ativa falsa na UI.
const KNOWN_GRC_DEPONENTS = new Set<string>(KNOWN_GRC_DEPONENTS_JSON);

const GRC_PREVERBS = GRC_PREVERBS_JSON as unknown as string[];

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
const ID_VERB_ROOTS: Record<string, string> = ID_VERB_ROOTS_JSON as unknown as Record<string, string>;

/** Acha a célula da forma nas tabelas (exata, depois sem acentos/niqqud). */
export function findCell(tables: FlatTable[], form: string): string | null {
  const nfc = form.normalize('NFC');
  const bare = (s: string) => bareKeyOf(s);
  const target = bare(nfc);
  // ERR-265 (reteste 24/12): sem niqqud, וַיְבָרֶךְ casa com o Pa'al
  // וַיִּבְרֹךְ e com o Pi'el וַיְבָרֵךְ; a célula mais parecida (vogais
  // incluídas) é a certa, não a primeira.
  let bareHit: string | null = null;
  let bestDist = Infinity;
  for (const tbl of tables) {
    for (const row of tbl.rows) {
      for (const cell of row) {
        if (!cell || cell.length <= 1) continue;
        if (cell.normalize('NFC') === nfc) return cell;
        if (bare(cell) === target) {
          const d = editDistance(cell.normalize('NFC'), nfc);
          if (d < bestDist) {
            bestDist = d;
            bareHit = cell;
          }
        }
      }
    }
  }
  return bareHit;
}

function editDistance(a: string, b: string): number {
  const A = Array.from(a);
  const B = Array.from(b);
  let prev = Array.from({ length: B.length + 1 }, (_, j) => j);
  for (let i = 1; i <= A.length; i++) {
    const cur = [i];
    for (let j = 1; j <= B.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[B.length];
}

export type AnalyzeFn = (lemma: string, stem?: string) => NormAnalysis | null;

function corpusVerbLemma(lang: string, q: string): string | undefined {
  const map = verbLemma(lang);
  if (!map) return undefined;
  const nfc = q.normalize('NFC');
  return map[nfc] ?? map[nfc.toLowerCase()] ?? map[q];
}

/** Verbo gerado por regra (não irregular/depoente/curado). */
function isRegularVerbKind(kindId: string): boolean {
  return kindToClass(kindId) === 'verb' && !/irregular|deponent|modal|strong|contract/.test(kindId);
}

// Verbos da 1ª conj. muito frequentes cujo tema coincide com um falso -ere.
function hasAreTwin(st: string): boolean {
  const map = verbLemma('la');
  if (!map) return false;
  // ERR-150: "dicat" é subjuntivo de dicere, não prova a 1ª conjugação. Com
  // presente da 3ª no corpus (dicit, dicunt), o tema não é da 1ª.
  if (hasThirdTwin(st)) return Boolean(map[`${st}avit`] || map[`${st}are`] || map[`${st}abat`]);
  // amat → amare (1ª): se a 3ª sg em -at está no corpus, o tema é da 1ª.
  return Boolean(map[`${st}at`] || map[`${st}avit`] || map[`${st}are`]);
}

function hasThirdTwin(st: string): boolean {
  const map = verbLemma('la');
  if (!map) return false;
  return Boolean(map[`${st}it`] || map[`${st}unt`] || map[`${st}imus`] || map[`${st}ebat`]);
}

const knownLemmaCache = new Map<string, { map: object; set: Set<string> }>();
/** true se o mapa do corpus não existe/é pequeno (sem evidência) ou conhece o lema. */
function isKnownCorpusVerb(lang: string, lemma: string): boolean {
  const map = verbLemma(lang);
  if (!map) return true;
  let entry = knownLemmaCache.get(lang);
  if (!entry || entry.map !== map) {
    entry = { map, set: new Set(Object.values(map).map((l) => l.normalize('NFC').toLowerCase())) };
    knownLemmaCache.set(lang, entry);
  }
  if (entry.set.size < 500 || lang === 'ar' || lang === 'heb') return true;
  const l = lemma.normalize('NFC').toLowerCase();
  if (entry.set.has(l)) return true;
  // Latim: o corpus guarda a 1ª sg (facio, amo); o motor, o infinitivo.
  if (lang === 'la' && /(are|ere|ire)$/.test(l)) {
    const st = l.slice(0, -3);
    const has = (f: string) => entry!.set.has(f);
    // ERR-150: dico é de dicere (dicit, dixit), não de *dicare.
    if (l.endsWith('are')) return (has(`${st}o`) && (hasAreTwin(st) || !hasThirdTwin(st))) || has(`${st}or`);
    if (l.endsWith('ire')) return has(`${st}io`) || has(`${st}ior`);
    // -ere: 2ª (moneo) ou 3ª (rego/capio); "amo" é de amare, não de *amere.
    return has(`${st}eo`) || has(`${st}io`) || (has(`${st}o`) && !hasAreTwin(st));
  }
  return false;
}

/** Opção única vinda do mapa forma → lema verbal do corpus, se verificável. */
// Pretérito perfeito, mais-que-perfeito e subjuntivos idênticos em ser e ir.
const PT_SER_IR = new Set<string>(PT_SER_IR_JSON);

function corpusVerbOption(
  analyze: AnalyzeFn,
  lang: string,
  q: string,
  posHint: WordClassId | null,
): ReverseOption | null {
  if (posHint && posHint !== 'verb') return null;
  // ERR-203 (reteste 24/12): em alemão a maiúscula marca o substantivo
  // (Glaube, Wille); o mapa de formas verbais (glaube → glauben) só vale para
  // a forma minúscula digitada.
  if (lang === 'de' && /^\p{Lu}/u.test(q)) return null;
  const fixed = correctedPos(lang, q);
  if (fixed && !/^(VERB|AUX)$/i.test(fixed)) return null;
  const lemma = corpusVerbLemma(lang, q);
  if (!lemma || lemma.normalize('NFC').toLowerCase() === q.normalize('NFC').toLowerCase()) return null;
  let a: NormAnalysis | null = null;
  try {
    a = analyze(lemma);
  } catch {
    a = null;
  }
  if (!a || !a.tables.length || kindToClass(a.kindId) !== 'verb') return null;
  return {
    lemma: a.lemma,
    kindLabel: a.kindLabel,
    form: findCell(a.tables, q) ?? q,
    wordClass: 'verb',
  };
}

/** Opções de lema para a busca (desambiguação) ou [] . */
// GRAM-73: em árabe, a forma com artigo definido (الْبَدْءِ, وَالْكَلِمَةُ,
// بِالْ…) é sempre nominal — o artigo não se prende a verbo. O reverso por
// raiz achava بدء e rotulava "Verbo I"; aqui a leitura verbal vira nome.
const AR_MARKS = /[\u064B-\u0652\u0670\u0640]/g;
function arHasArticle(q: string): boolean {
  const bare = q.replace(AR_MARKS, '');
  return /^(?:[وفبلك])?ال\S{2,}$/.test(bare);
}

/**
 * ERR-283/273 (reteste 24/12): com harakat, os moldes nominais que o motor
 * reconhece (مَالِك فَاعِل, تَعْلِيم تَفْعِيل, مَلَكُوت) vêm primeiro; a forma
 * sem vogais caía num verbo III (مَالَكَ) e a tela abria a conjugação.
 */
function arVocalizedNounFirst(analyze: AnalyzeFn, q: string, opts: ReverseOption[]): ReverseOption[] {
  if (!/[\u064B-\u0652]/.test(q)) return opts;
  let a: NormAnalysis | null = null;
  try {
    a = analyze(q);
  } catch {
    a = null;
  }
  if (!a || kindToClass(a.kindId) !== 'noun' || !a.notes?.some((n) => /^\S+: (maṣdar|particípio ativo|substantivo abstrato|substantivo \(فُعْل\))/.test(n)))
    return opts;
  const head: ReverseOption = { lemma: a.lemma, kindLabel: a.kindLabel, form: q, wordClass: 'noun' };
  return [head, ...opts.filter((o) => o.lemma.normalize('NFC') !== a!.lemma.normalize('NFC') && !/^Verbo/.test(o.kindLabel))];
}

/** μεγάλου, πολλοῖς: formas de adjetivo irregular que o reverso nominal leria como *μέγος. */
function grcAdjetivoIrregular(q: string): ReverseOption | null {
  const nfc = q.normalize('NFD').replace(/\u0300/g, '\u0301').normalize('NFC').toLowerCase();
  for (const lemma of ['μέγας', 'πολύς']) {
    const celulas = adjetivoIrregular(lemma, (x) => x)?.tables[0]?.rows.flatMap((r) => r.slice(1)) ?? [];
    const form = celulas.flatMap((c) => c.split(' / ')).find((c) => c.replace('(ν)', '') === nfc || c.replace('(ν)', 'ν') === nfc);
    if (form) return { lemma, kindLabel: 'Adjetivo', form, wordClass: 'adjective' };
  }
  return null;
}

export function buildLemmaOptions(
  analyze: AnalyzeFn,
  lang: string,
  q0: string,
  extraLemmas?: (form: string) => string[],
  /** Classe conhecida da forma digitada (ex.: verbete NOUN do dicionário). */
  posHint?: WordClassId | null,
): ReverseOption[] {
  const irregular = lang === 'grc' ? grcAdjetivoIrregular(q0.trim()) : null;
  if (irregular) return [irregular];
  const opts1 = buildLemmaOptionsInner(analyze, lang, q0, extraLemmas, posHint);
  const opts0 =
    lang === 'la' ? latinEncliticForm(analyze, q0.trim(), opts1)
    : lang === 'id' ? idDirectLemmaFirst(q0.trim(), opts1)
    : opts1;
  const opts =
    lang === 'grc' ? dropGrcParticipleNoun(q0.trim(), dropGrcStemVariants(opts0))
    : lang === 'ar' ? arFormaDerivadaVocalizada(q0.trim(), arVocalizedNounFirst(analyze, q0.trim(), opts0))
    : opts0;
  // Indonésio: a forma afixada (berfirman, mengasihi) já foi lida como verbo;
  // a classe segue para o lema, senão firman/kasih abriam como substantivo.
  if (lang === 'id' || lang === 'ko' || lang === 'ja') {
    return opts.map((o) =>
      !o.wordClass && /^Verbo/i.test(o.kindLabel) && o.lemma.toLowerCase() !== q0.trim().toLowerCase()
        ? { ...o, wordClass: 'verb' as WordClassId }
        : o,
    );
  }
  // QA1219-A7: em hebraico o lema verbal (הָגָה, רָחַף) termina como um
  // substantivo feminino em ־ָה e o lema nominal (חַטָּא) parece qal. Sem a
  // classe da opção, a tela reanalisava o lema e trocava a classe.
  if (lang === 'heb') {
    return opts.map((o) => {
      if (o.wordClass || o.lemma.normalize('NFC') === q0.trim().normalize('NFC')) return o;
      if (/^Verbo/i.test(o.kindLabel)) return { ...o, wordClass: 'verb' as WordClassId };
      if (/^Substantivo/i.test(o.kindLabel)) return { ...o, wordClass: 'noun' as WordClassId };
      if (/^Adjetivo/i.test(o.kindLabel)) return { ...o, wordClass: 'adjective' as WordClassId };
      return o;
    });
  }
  if (lang !== 'ar' || !arHasArticle(q0.trim())) return opts;
  return opts.map((o) =>
    o.wordClass === 'verb' || /^Verbo/i.test(o.kindLabel)
      ? { ...o, kindLabel: 'Substantivo', wordClass: 'noun' as WordClassId, form: q0.trim() }
      : // GRAM-73: sem a classe, a tela reanalisava بَدْء como verbo.
        !o.wordClass && /^Substantivo/i.test(o.kindLabel)
        ? { ...o, wordClass: 'noun' as WordClassId }
        : o,
  );
}

/**
 * ERR-550: عَلَّمَ (II forma, “ensinar”) devolvia o lema nu علم, e a tela o
 * reanalisava como عَلِمَ (I forma, “saber”). Com a shadda digitada, a opção do
 * verbo derivado leva a própria forma vocalizada como lema.
 */
function arFormaDerivadaVocalizada(q: string, opts: ReverseOption[]): ReverseOption[] {
  if (!/\u0651/.test(q)) return opts;
  const nu = (s: string) => s.normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640]/g, '');
  return opts.map((o) =>
    /derivado/i.test(o.kindLabel) && nu(o.lemma) === nu(q) && o.lemma !== q
      ? { ...o, lemma: q, wordClass: 'verb' as WordClassId }
      : o,
  );
}

/**
 * ERR-241 (reteste 24/12): em "dixitque" a opção apontava a forma "dixitque",
 * que não existe na tabela, e a célula dixit ficava sem destaque. Sem -que/-ve/
 * -ne, a forma volta a casar com a célula do paradigma.
 */
function latinEncliticForm(analyze: AnalyzeFn, q: string, opts: ReverseOption[]): ReverseOption[] {
  const m = /^(.{2,}?)(que|ve|ne)$/i.exec(q);
  if (!m) return opts;
  return opts.map((o) => {
    if (o.form.toLowerCase() !== q.toLowerCase()) return o;
    let a: NormAnalysis | null = null;
    try {
      a = analyze(o.lemma);
    } catch {
      a = null;
    }
    const cell = a ? findCell(a.tables, m[1]) : null;
    return cell ? { ...o, form: cell } : o;
  });
}

/**
 * ERR-221 (reteste 24/12): kerajaan é lema próprio (ke-…-an), mas o reverso
 * propunha raja antes e a tela abria "Você quis dizer: raja". Quando a forma
 * digitada já é um dos lemas propostos, ela vem primeiro.
 */
function idDirectLemmaFirst(q: string, opts: ReverseOption[]): ReverseOption[] {
  // Só substantivo derivado (ke-…-an, peN-…-an): belajar continua → ajar.
  // ERR-556: classe fechada (bukan, tetapi, dengan) vence o corte de sufixo
  // (bukan → *buk + -an).
  const i = opts.findIndex(
    (o) =>
      o.lemma.toLowerCase() === q.toLowerCase() &&
      /^(Substantivo|Partícula|Negação|Conjunção|Preposição|Pronome|Advérbio)/i.test(o.kindLabel),
  );
  if (i < 0) return opts;
  return [opts[i]];
}

/**
 * ERR-246 (reteste 24/12): πιστεύων é particípio de πιστεύω; o reverso
 * nominal lia -ων como genitivo plural e inventava *πιστεύος em 1º lugar.
 * Com o verbo do mesmo tema entre as opções, o nome em -ος sai.
 */
function dropGrcParticipleNoun(q: string, opts: ReverseOption[]): ReverseOption[] {
  const bare = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (!/(ων|ουσα|ον|οντος|οντες)$/u.test(bare(q))) return opts;
  const verbStems = new Set(
    opts.filter((o) => o.wordClass === 'verb' || /^Verbo/i.test(o.kindLabel)).map((o) => bare(o.lemma).replace(/ω$/u, '')),
  );
  if (!verbStems.size) return opts;
  return opts.filter((o) => {
    const nominal = /^Substantivo/i.test(o.kindLabel) || o.wordClass === 'noun';
    return !(nominal && verbStems.has(bare(o.lemma).replace(/ος$/u, '')));
  });
}

/**
 * QA1219-A4: o reverso nominal do grego propõe o mesmo tema em todas as
 * declinações (δικαιοσύνη, *δικαιοσύνος; προφήτης, *προφήτος, *προφήτα;
 * ἅλας, *ἅλος). A primeira leitura é a atestada (vem do mapa forma → lema ou
 * do léxico); as variantes do mesmo tema com outra terminação são inventadas
 * e saem da lista de "Você quis dizer".
 */
function dropGrcStemVariants(opts: ReverseOption[]): ReverseOption[] {
  const stemOf = (l: string) =>
    l
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/(ης|ας|ος|ον|ευς|α|η|ο|ς)$/u, '');
  const nominal = (o: ReverseOption) => /^Substantivo|^Adjetivo/i.test(o.kindLabel) || o.wordClass === 'noun';
  const seen = new Set<string>();
  return opts.filter((o) => {
    if (!nominal(o)) return true;
    const k = stemOf(o.lemma);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function buildLemmaOptionsInner(
  analyze: AnalyzeFn,
  lang: string,
  q0: string,
  extraLemmas?: (form: string) => string[],
  posHint?: WordClassId | null,
): ReverseOption[] {
  const q = q0.trim();
  if (!q) return [];
  // ERR-133: "xyzabc123" (letras + dígitos) não é palavra: sem opções, para a
  // busca cair no estado "não encontrado" em vez de inventar um substantivo.
  if (/\d/.test(q) && /\p{L}/u.test(q)) return [];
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
  // QA v1.4.251 (GRAM-74, ERR-119/121/122/124/131/139/142): o mapa forma →
  // lema verbal do corpus (verb-lemmas) é a fonte mais confiável para formas
  // conjugadas (créa→créer, отделил→отделить, fecit→facio, なった→なる).
  // Sem ele o reverso por sufixo inventava lemas (отделиать, nannen, 知く) e
  // o fallback nominal fabricava plurais (étaits, creòi).
  const corpusVerb = corpusVerbOption(analyze, lang, q, posHint ?? null);
  if (corpusVerb) {
    const extra: ReverseOption[] = [];
    // ERR-130: fosse/foi/fora… são formas comuns de ser e de ir — as duas entram.
    if (lang === 'pt' && /^(ser|ir)$/.test(corpusVerb.lemma) && PT_SER_IR.has(q.toLowerCase())) {
      const other = corpusVerb.lemma === 'ir' ? 'ser' : 'ir';
      let b: NormAnalysis | null = null;
      try {
        b = analyze(other);
      } catch {
        b = null;
      }
      if (b && b.tables.length) {
        const both = [
          corpusVerb,
          { lemma: b.lemma, kindLabel: b.kindLabel, form: findCell(b.tables, q) ?? q, wordClass: 'verb' as const },
        ];
        // ser primeiro (uso mais frequente: “se fosse”, “foi feito”)
        return both.sort((x, y) => Number(y.lemma === 'ser') - Number(x.lemma === 'ser'));
      }
    }
    const fechada = closedClassFor(lang as LangTab, q);
    if (fechada) extra.push({ lemma: q, kindLabel: classLabel(fechada, 'pt'), form: q, wordClass: fechada });
    return [corpusVerb, ...extra];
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
  // QA 19/12/2026 (Gn 1:2 וְחֹשֶׁךְ, Sl 1:2 לְעוֹלָם…): proclítico ו/ל/ב/כ/ה
  // colado num nome do léxico. O reverso por sufixo tratava o ךְ final como
  // sufixo "teu (f)" e inventava o nome "וחש" com paradigma falso. Se a base
  // sem proclítico é um nome/adjetivo do léxico (tem glosa), ela é o lema.
  if (lang === 'heb') {
    const sp = stripHebrewProclitics(q);
    if (sp.clitics.length && sp.base && sp.base !== q) {
      let b: NormAnalysis | null = null;
      try {
        b = analyze(sp.base);
      } catch {
        b = null;
      }
      const cls = b ? kindToClass(b.kindId) : null;
      if (b && b.tables.length && b.gloss && (cls === 'noun' || cls === 'adjective')) {
        const keep = opts.filter(
          (o) => o.wordClass && o.lemma.normalize('NFC') !== q.normalize('NFC'),
        );
        return [{ lemma: b.lemma, kindLabel: b.kindLabel, form: q }, ...keep];
      }
    }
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
        // Exceção: hit no índice de irregulares (seront→être, était→être) é
        // evidência forte — o "substantivo" direto era só o fallback nominal.
        if (directIsNoun && a && isVerbKind(a.kindId) && !(a.kindId === 'verb-irregular' && findCell(a.tables, q))) continue;
    if (lang === 'heb' && directIsVerb && a && kindToClass(a.kindId) === 'noun') continue;
        if (lang === 'grc' && directIsDeponent && isKnownGrcDeponent(q) && a && a.kindId !== 'verb-deponent') {
          continue;
        }
        // Palavra de classe fechada (αὐτοῦ → αὐτός) não tem tabela no motor:
        // entra pela classe, para a busca direta não devolver "não identificado".
        const fechada = closedClassFor(lang as LangTab, l);
        if ((!a || !a.tables.length) && !fechada) continue;
        if (a && isRegularVerbKind(a.kindId) && !isKnownCorpusVerb(lang, a.lemma)) continue;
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
    // ERR-123/GRAM-74: verbo regular reconstruído por sufixo (dissar, creir,
    // estabar, llamer, dissere) só entra se o corpus conhece esse lema.
    if (isRegularVerbKind(a.kindId) && !isKnownCorpusVerb(lang, a.lemma)) continue;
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
    // ERR-196: "du" é contração (de + le) / artigo partitivo; não colidir com "dû" (devoir).
    'fr/du',
    // γίνομαι é depoente: o "γίνω" regular é só candidato por sufixo.
    'grc/γίνομαι',
    // QA1219-A4: ἅλας (“sal”, tema ἁλατ-) — ἅλος/ἅλα/ἅλη eram só sufixos.
    'grc/ἅλας',
  ]);
  // Alemão: forma capitalizada é substantivo — "menschen"/"kinder" como
  // verbo fraco reconstruído são lixo (ERR-131).
  if (lang === 'de' && /^[A-ZÄÖÜ]/.test(q) && opts.some((o) => /substantivo/i.test(o.kindLabel))) {
    const kept = opts.filter((o) => !(o.wordClass === 'verb' || /verbo/i.test(o.kindLabel)));
    opts.splice(0, opts.length, ...kept);
  }
  // Indonésio: a mesma raiz chegava duas vezes (jadi/ampun via motor e via
  // reverso, com wordClass diferente).
  if (lang === 'id') {
    const seenL = new Set<string>();
    // QA 19/12/2026: restos da reconstrução de prefixo (rdukacita, roleh,
    // ncela/mcela/ngcela/nycela/ccela, rmuka) quando a raiz limpa já está na lista.
    const lemmas = new Set(opts.map((o) => o.lemma.toLowerCase()));
    const junk = (l: string) =>
      ['r', 'n', 'm', 'ng', 'ny', 'c'].some(
        (p) => l.startsWith(p) && l.length > p.length + 2 && lemmas.has(l.slice(p.length)),
      );
    const kept = opts.filter((o) => {
      const k = o.lemma.toLowerCase();
      if (junk(k)) return false;
      if (seenL.has(k)) return false;
      seenL.add(k);
      return true;
    });
    opts.splice(0, opts.length, ...kept);
  }
  // Grego: τέκνα/δῶρον/ὄνομα/βασιλεία geravam um "τέκνος/δῶρος/ὄνομος/
  // βασιλείος" de 2ª declinação (o -α/-ον casava com a tabela de adjetivo).
  // Se a mesma raiz já tem lema neutro/feminino, o -ος reconstruído sai.
  // QA1219-A2: ἐλεήμονες → ἐλεήμων (adjetivo). O reverso verbal tirava o
  // "aumento" ἐ- e inventava λεήμονω; com um nome/adjetivo que tem a forma na
  // tabela, o verbo regular fora do corpus é descartado.
  if (lang === 'grc' && opts.length > 1) {
    const qnfc = q.normalize('NFC');
    const nominalHit = opts.some(
      (o) => !/verbo/i.test(o.kindLabel) && o.form.normalize('NFC') === qnfc,
    );
    if (nominalHit) {
      const kept = opts.filter(
        (o) => {
          if (!/^Verbo regular/i.test(o.kindLabel)) return true;
          const b = (w: string) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
          return isKnownCorpusVerb(lang, o.lemma) && b(o.lemma).slice(0, 2) === b(q).slice(0, 2);
        },
      );
      if (kept.length) opts.splice(0, opts.length, ...kept);
    }
  }
  if (lang === 'grc' && opts.length > 1) {
    const bare = (w: string) =>
      w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const qb = bare(q);
    const m = qb.match(/^(.+?)(ον|μα|α|η)$/);
    const oxyOn = /όν$/.test(q.normalize('NFC'));
    if (m && !oxyOn) {
      const root = qb.endsWith('μα') ? qb.slice(0, -1) : m[1];
      const hasOther = opts.some((o) => {
        const lb = bare(o.lemma);
        return lb.startsWith(root) && !lb.endsWith('ος');
      });
      if (hasOther) {
        const kept = opts.filter((o) => {
          const lb = bare(o.lemma);
          return !(lb.endsWith('ος') && lb.slice(0, -2) === root);
        });
        if (kept.length) opts.splice(0, opts.length, ...kept);
      }
    }
  }
  // Correção explícita de POS (QA v1.4.251): a leitura nominal sintética
  // (seront → "Substantivo", plural seronts) não entra como opção.
  const fixedPos = correctedPos(lang, q);
  if (fixedPos && opts.length > 1) {
    const isVerbOpt = (o: ReverseOption) => o.wordClass === 'verb' || /verbo|verb/i.test(o.kindLabel);
    const qnf = q.normalize('NFC');
    const exact = opts.filter((o) => o.lemma.normalize('NFC') === qnf);
    // Classe fechada/nome próprio (אָנֹכִי PRON, יְהוָה PROPN): a forma é o
    // próprio lema; candidatos reversos (אנכ, אנך) são lixo de sufixo.
    const kept = /^(PRON|PROPN|DET|ADP|CCONJ|SCONJ|PART|INTJ|NUM)$/i.test(fixedPos) && exact.length
      ? exact
      : /^(VERB|AUX)$/i.test(fixedPos)
        ? opts.filter(isVerbOpt)
        : opts.filter((o) => !isVerbOpt(o));
    if (kept.length) opts.splice(0, opts.length, ...kept);
  }
  const qn = q.normalize('NFC').toLowerCase();
  const isExato = (o: ReverseOption) => o.lemma.normalize('NFC').toLowerCase() === qn;
  // QA 19/12/2026: palavra de classe fechada (id belum, sebelum) e, em indonésio,
  // palavra sem afixo produtivo (pelita, garam) são o próprio lema — o reverso
  // por prefixo inventava raízes (belum→"lum" = chaminé, pelita→"ita").
  const idSemAfixo =
    lang === 'id' &&
    !/[-\s]/.test(qn) &&
    !/^(meng|meny|mem|men|me|di|ber|ter|ke|per|peng|peny|pem|pen|se)/.test(qn) &&
    // be-/bel- só é afixo com raiz verbal (belajar→ajar, bekerja→kerja); belum não.
    !(/^be/.test(qn) && opts.some((o) => !isExato(o) && /verbo/i.test(o.kindLabel))) &&
    !/(kan|nya|lah|kah|pun|an|i|ku|mu)$/.test(qn);
  // QA1219-A10: com o próprio lema presente, a "raiz" que é só o fim da palavra
  // (belum → lum, pelita → ita) não entra em "Você quis dizer".
  if (lang === 'id' && (fechadaQ || idSemAfixo) && opts.some(isExato)) {
    const kept = opts.filter((o) => {
      const l = o.lemma.normalize('NFC').toLowerCase();
      return isExato(o) || !(l.length < qn.length && qn.endsWith(l));
    });
    opts.splice(0, opts.length, ...kept);
  }
  if (EXATO_VENCE.has(`${lang}/${qn}`) || (lang === 'id' && fechadaQ && opts.some(isExato)) || (idSemAfixo && opts.some(isExato))) {
    opts.sort((a, b) => (isExato(b) ? 1 : 0) - (isExato(a) ? 1 : 0));
  } else {
    opts.sort(
      (a, b) => (a.lemma.toLowerCase() === qn ? 1 : 0) - (b.lemma.toLowerCase() === qn ? 1 : 0),
    );
  }
  return opts;
}
