// Motor local de morfologia do grego koiné (offline-first).
// Paradigmas regulares segundo Smyth; verbos irregulares com tabelas próprias.
// Fonte de referência/enriquecimento ao vivo: Wiktionary (sem chave).
// Roadmap: heb/ (7 binyanim) e de/ seguem a mesma interface MorphTable[].

import { adjetivoIrregular } from './grcAdjetivo';
import { compostoDeEimi, participiosDeclinados, temaVerbal, verboEmMi, verboPorTemas } from './grcVerbo';
import { semProto } from '../semProto';
import GRC_INDECL_PROPER_JSON from '../../../tabelas/grc/nomes-indeclinaveis-grafia.json';
import GRC_3RD_IRREG_JSON from '../../../tabelas/grc/terceira-declinacao-irregular.json';
import GRC_PUNCTUAL_JSON from '../../../tabelas/grc/palavras-fixas.json';
import EXACT_SURFACE_LEMMA_JSON from '../../../tabelas/grc/formas-exatas.json';
import GRC_PERFEITOS_JSON from '../../../tabelas/grc/perfeitos.json';
import FORMAS_DE_NOMES_JSON from '../../../tabelas/grc/formas-de-nomes.json';
import TERCEIRA_JSON from '../../../tabelas/grc/terceira-declinacao.json';
import GRC_SURFACE_LEMMA_JSON from '../../../tabelas/grc/formas-lemas.json';
import CONTRACT_TABLES_JSON from '../../../tabelas/grc/verbos-contratos.json';
import IRREGULARS_JSON from '../../../tabelas/grc/verbos-irregulares.json';
import GRC_NEUTER_S_STEMS_JSON from '../../../tabelas/grc/neutros-em-s.json';
import INDECLINABLE_JSON from '../../../tabelas/grc/nomes-indeclinaveis.json';
import NEUTER_PL_PROPER_JSON from '../../../tabelas/grc/nomes-neutros-plurais.json';
import GRC_EXTRA_LEX_JSON from '../../../tabelas/grc/lexico-extra.json';
import GRC_INDEXED_VERBS_JSON from '../../../tabelas/grc/verbos-indexados.json';
import GREEK_KIND_LABEL_JSON from '../../../tabelas/grc/rotulos.json';
import GRC_IS_MASC_JSON from '../../../tabelas/grc/terceira-is-masculinos.json';
const GRC_IS_MASC = new Set<string>(GRC_IS_MASC_JSON as string[]);
import type { MorphTable } from '../morph-common';
import type { MorphAnalyzeOptions } from '../adapters';
import { closedClassOf } from '../closedClassDetect';
import { lazyLemmaIndex, lemmaOfForm } from '../fullIndex';
import {
  augmentWithPreverb,
  splitGreekPreverb,
  buildPrincipalPartTables,
  GRC_PRINCIPAL_PARTS,
  reduplicateWithPreverb,
  resolvePrincipalParts,
} from './grcPrincipalParts';
import { wiktionaryUrl as wikiUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

/** Superfícies flexionadas frequentes fora de João 1 (ex.: Mateus 5). */
const GRC_SURFACE_LEMMA: Record<string, string> = semProto(GRC_SURFACE_LEMMA_JSON) as unknown as Record<string, string>;
/** forma sem acento → substantivo (τοπον → τόπος). Só entram formas que aparecem na declinação do lema. */
const NOME_DA_FORMA: Record<string, string> = semProto(
  Object.fromEntries(
    Object.entries(FORMAS_DE_NOMES_JSON as Record<string, string>).flatMap(([lema, formas]) =>
      formas.split(' ').map((forma) => [forma, lema]),
    ),
  ),
) as Record<string, string>;

export type GreekKind =
  | 'verb-regular'
  | 'verb-contract'
  | 'verb-deponent'
  | 'verb-irregular'
  | 'noun'
  | 'adjective'
  | 'pronoun'
  | 'adverb'
  | 'preposition'
  | 'conjunction'
  | 'article'
  | 'proper'
  | 'unknown';

export interface GreekAnalysis {
  lemma: string;
  kind: GreekKind;
  stem: string;
  tables: MorphTable[];
  notes: string[];
}

export const wiktionaryUrl = (lemma: string): string => wikiUrl(lemma, 'Ancient_Greek');

const PERSONS = ['1ª sg', '2ª sg', '3ª sg', '1ª pl', '2ª pl', '3ª pl'];

function table(caption: string, cols: string[][], note?: string): MorphTable {
  return {
    caption,
    head: ['', ...PERSONS],
    rows: cols.map(([label, ...forms]) => [label, ...forms]),
    note,
  };
}

// ---- aumento temporal: alonga a vogal inicial preservando o espírito ----
const LENGTHEN: Record<string, string> = { α: 'η', ε: 'η', ο: 'ω', ι: 'ι', υ: 'υ', η: 'η', ω: 'ω' };

// Separa a primeira vogal (base + diacríticos) do resto, em NFD.
function splitInitial(stem: string): { base: string; marks: string; rest: string } | null {
  const nfd = stem.normalize('NFD');
  const m = nfd.match(/^([αεηιοωυΑΕΗΙΟΩΥ])([\u0300-\u036f]*)(.*)$/s);
  if (!m) return null;
  return { base: m[1], marks: m[2], rest: m[3] };
}

// Mantém só o espírito (psili U+0313 / dasia U+0314), descarta acento e o resto.
function breathingOf(marks: string): string {
  const b = marks.match(/[\u0313\u0314]/);
  return b ? b[0] : '';
}

function lengthenedInitial(stem: string): string {
  const s = splitInitial(stem);
  if (!s) return stem;
  const low = s.base.toLowerCase();
  // Ditongos: οι → ῳ (ᾠκοδόμησα), αι → ῃ (ᾔτησα); ευ e ει ficam como estão no NT (εὐλόγησεν).
  const dit = /^([ιυ])(?!\u0308)([\u0300-\u036f]*)/.exec(s.rest);
  if (dit && !/[\u0313\u0314]/.test(s.marks)) {
    const esp = breathingOf(dit[2]);
    const resto = s.rest.slice(dit[0].length);
    const maius = s.base !== low;
    const v = (x: string) => (maius ? x.toUpperCase() : x);
    if (dit[1] === 'ι' && (low === 'ο' || low === 'α')) return (v(low === 'ο' ? 'ω' : 'η') + esp + '\u0345' + resto).normalize('NFC');
    // εὐ- + vogal aumenta depois do εὐ: εὐηγγέλισα.
    if (low === 'ε' && dit[1] === 'υ' && /^α/.test(resto)) return `${s.base}${dit[0]}η${resto.slice(1)}`.normalize('NFC');
    if (low === 'ε' || low === 'ο') return stem;
  }
  const long = LENGTHEN[low] ?? low;
  const upper = s.base !== low;
  const nb = (upper ? long.toUpperCase() : long) + breathingOf(s.marks);
  return (nb + s.rest).normalize('NFC');
}

/** Aumento: ἐ- antes de consoante; alongamento antes de vogal (ἀκούω → ἤκουον). */
export function augment(stem: string): string {
  if (splitInitial(stem)) return lengthenedInitial(stem);
  if (/^ῥ/.test(stem)) return 'ἐρρ' + stem.slice(1); // ῥύομαι → ἐρρύσατο
  return 'ἐ' + stem;
}

/** Reduplicação do perfeito: consoante + ε; vogal inicial alonga (Smyth 443). */
function reduplicate(stem: string): string {
  if (splitInitial(stem)) return lengthenedInitial(stem);
  if (/^ῥ/.test(stem)) return 'ἐρρ' + stem.slice(1);
  // Dois sons iniciais (σταυρόω, ζητέω, ξηραίνω): só ἐ-; aspirada perde a aspiração (πεφίληκα).
  const ini = withoutAccent(stem).normalize('NFD');
  if (/^([ζξψ]|σ[^αεηιοωυ]|γν)/.test(ini)) return 'ἐ' + stem;
  const c = ({ φ: 'π', θ: 'τ', χ: 'κ' } as Record<string, string>)[stem[0]] ?? stem[0] ?? '';
  return c + 'ε' + stem;
}

// ---- acento recessivo (pretéritos do indicativo: imperfeito, aoristo, m-q-p) ----
// Tira todos os acentos e recoloca o agudo pela regra: última longa → penúltima;
// última breve → antepenúltima (ou penúltima se só houver 2 sílabas).
const ACCENTS = /[̀́͂]/g; // U+0300 varia, U+0301 agudo, U+0342 circunflexo

function withoutAccent(word: string): string {
  return word.normalize('NFD').replace(ACCENTS, '').normalize('NFC');
}
const NUCLEUS = /^(αυ|ευ|ηυ|αι|ει|οι|υι|ου|[αεηιοωυ])/;
const LONG_DIPH = new Set(['αυ', 'ευ', 'ηυ', 'ου', 'ει', 'υι']);

function isVowel(ch: string): boolean {
  return 'αεηιοωυΑΕΗΙΟΩΥ'.includes(ch);
}

function splitSyllables(nfd: string): string[][] {
  // Retorna sílabas como listas de caracteres (sem acentos).
  const chars = Array.from(nfd);
  // Agrupa onset + núcleo
  type Syl = { onset: string[]; nucleus: string[] };
  const syls: Syl[] = [];
  let i = 0;
  while (i < chars.length) {
    const onset: string[] = [];
    while (i < chars.length && !isVowel(chars[i])) {
      // Diacrítico solto (espírito em vogal anterior etc.) vai para a sílaba corrente
      if (/[̀-ͯ]/.test(chars[i]) && onset.length === 0 && syls.length > 0) {
        syls[syls.length - 1].nucleus.push(chars[i++]);
        continue;
      }
      if (/[̀-ͯ]/.test(chars[i])) {
        i++;
        continue;
      }
      onset.push(chars[i++]);
    }
    const rest = chars.slice(i).join('');
    const m = rest.match(NUCLEUS);
    if (!m) {
      // consoantes finais: grudam na última sílaba
      if (syls.length) syls[syls.length - 1].nucleus.push(...onset, ...chars.slice(i));
      else syls.push({ onset: [], nucleus: [...onset, ...chars.slice(i)] });
      break;
    }
    const nuc = Array.from(m[0]);
    i += nuc.length;
    // Regra de coda: se há consoantes a seguir E outra vogal depois, a última
    // consoante abre a próxima sílaba; resto fica aqui.
    let k = i;
    const cons: string[] = [];
    while (k < chars.length && !isVowel(chars[k]) && !/[̀-ͯ]/.test(chars[k])) cons.push(chars[k++]);
    const hasMoreVowel = chars.slice(k).some(isVowel);
    let coda: string[] = [];
    let nextOnset: string[] = [];
    if (cons.length && hasMoreVowel) {
      nextOnset = [cons[cons.length - 1]];
      coda = cons.slice(0, -1);
    } else {
      coda = cons;
    }
    syls.push({ onset, nucleus: [...nuc, ...coda] });
    // devolve a próxima onset para a próxima iteração
    if (nextOnset.length) {
      i = i + coda.length;
    } else {
      i = i + cons.length;
    }
  }
  return syls.map((s) => [...s.onset, ...s.nucleus]);
}

function ultimaLong(last: string[]): boolean {
  const raw = last.join('').normalize('NFD');
  if (/\u0345/.test(raw)) return true; // iota subscrito sempre longo
  const clean = raw.replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const m = clean.match(/(αυ|ευ|ηυ|αι|ει|οι|υι|ου|[αεηιοωυ])/);
  if (!m) return false;
  const nuc = m[0];
  if (nuc.length > 1) {
    const afterIdx = (m.index ?? 0) + nuc.length;
    const coda = clean.slice(afterIdx);
    // αι/οι finais absolutos contam como breves
    if ((nuc === 'αι' || nuc === 'οι') && coda === '') return false;
    return LONG_DIPH.has(nuc) || nuc === 'αι' || nuc === 'οι';
  }
  return nuc === 'η' || nuc === 'ω';
}

function isLongPenultNucleus(syl: string[]): boolean {
  const clean = syl.join('').normalize('NFD');
  if (/\u0345/.test(clean)) return true;
  const bare = clean.replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return /(αυ|ευ|ηυ|αι|ει|οι|υι|ου|η|ω)/.test(bare);
}

/**
 * Aplica acento recessivo a uma forma aumentada (sem acentos herdados).
 * `minSyl` impede que o acento recue antes do aumento em verbos compostos (Smyth §426).
 */
export function recessive(word: string, minSyl = 0): string {
  const nfd = word.normalize('NFD').replace(ACCENTS, '');
  // O espírito do ῥ inicial não é vogal nem consoante da sílaba: sai e volta.
  if (/^ρ\u0314/.test(nfd)) return `ῥ${recessive(nfd.slice(2), minSyl).slice(0)}`.replace(/^ῥρ/, 'ῥ').normalize('NFC');
  const syls = splitSyllables(nfd);
  if (!syls.length) return word;
  const uLong = ultimaLong(syls[syls.length - 1]);
  const idx = uLong ? syls.length - 2 : syls.length - 3;
  const rawTarget = Math.max(0, idx < 0 ? syls.length - 2 : idx);
  const target = Math.min(syls.length - 1, Math.max(rawTarget, minSyl));
  const syl = syls[target];
  let vowelPos = -1;
  for (let j = syl.length - 1; j >= 0; j--) {
    if (isVowel(syl[j])) {
      vowelPos = j;
      break;
    }
  }
  if (vowelPos >= 0) {
    // Regra σωτῆρα: penúltima naturalmente longa + última breve → circunflexo (εἶδον, ἐξῆλθον)
    const useCircumflex =
      !uLong && target === syls.length - 2 && isLongPenultNucleus(syl);
    const out = [...syl];
    let insertAt = vowelPos + 1;
    while (insertAt < out.length && /[\u0313\u0314\u0308]/.test(out[insertAt])) {
      insertAt++;
    }
    out.splice(insertAt, 0, useCircumflex ? '\u0342' : '\u0301');
    syls[target] = out;
  }
  return syls
    .map((s) => s.join(''))
    .join('')
    .normalize('NFC');
}

/**
 * Acento persistente (substantivos/adjetivos): o acento fica na sílaba do
 * nominativo enquanto a lei de limitação deixar (ἄνθρωπος → ἀνθρώπου,
 * μακάριος → μακαρίου, δῶρον → δώρου). Oxítonos passam a circunflexo no
 * genitivo/dativo (θεός → θεοῦ, θεῷ, θεῶν, θεοῖς).
 */
export function persistentAccent(
  lemma: string,
  form: string,
  opts: { genDat?: boolean; longUltima?: boolean } = {},
): string {
  // Maiúscula inicial (Αἰγύπτιος) quebrava a silabação: processa em minúsculas.
  const first = form.normalize('NFD').charAt(0);
  if (first && first !== first.toLowerCase()) {
    const low = persistentAccent(lemma.toLowerCase(), form.toLowerCase(), opts).normalize('NFD');
    return (low.charAt(0).toUpperCase() + low.slice(1)).normalize('NFC');
  }
  const lnfd = lemma.normalize('NFD');
  const m = lnfd.match(/[\u0301\u0342\u0300]/);
  if (!m || m.index === undefined) return form;
  const mark = m[0];
  const after = lnfd
    .slice(m.index + 1)
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const posFromEnd = (after.match(/(αυ|ευ|ηυ|αι|ει|οι|υι|ου|[αεηιοωυ])/g) ?? []).length;
  const nfd = form.normalize('NFD').replace(ACCENTS, '');
  const syls = splitSyllables(nfd);
  if (!syls.length) return form;
  const uLong = opts.longUltima ?? ultimaLong(syls[syls.length - 1]);
  let target = syls.length - 1 - posFromEnd;
  let useMark = '\u0301';
  if (posFromEnd === 0) {
    useMark = opts.genDat ? '\u0342' : '\u0301';
  } else if (posFromEnd >= 2 && uLong) {
    target = syls.length - 2;
  } else if (posFromEnd === 1) {
    // σωτῆρα: penúltima longa + última breve → circunflexo (βασιλεῖαι, δῶρα).
    useMark = !uLong && (mark === '\u0342' || isLongPenultNucleus(syls[target] ?? [])) ? '\u0342' : '\u0301';
  }
  if (target < 0) target = 0;
  const syl = syls[target];
  let vowelPos = -1;
  for (let j = syl.length - 1; j >= 0; j--) {
    if (isVowel(syl[j])) {
      vowelPos = j;
      break;
    }
  }
  if (vowelPos < 0) return form;
  const out = [...syl];
  let insertAt = vowelPos + 1;
  while (insertAt < out.length && /[\u0313\u0314\u0308\u0345]/.test(out[insertAt])) insertAt++;
  out.splice(insertAt, 0, useMark);
  syls[target] = out;
  return syls.map((s) => s.join('')).join('').normalize('NFC');
}

type Contract = 'α' | 'ε' | 'ο' | null;

function detectContract(lemma: string): Contract {
  if (lemma.endsWith('άω')) return 'α';
  if (lemma.endsWith('έω')) return 'ε';
  if (lemma.endsWith('όω')) return 'ο';
  return null;
}

function stripOmega(lemma: string): string {
  return lemma.endsWith('ω') ? lemma.slice(0, -1) : lemma;
}

// ---- verbos contratos: sufixos já contraídos (Smyth), aplicados ao tema puro ----
// P = tema sem a vogal final (τιμ-, φιλ-, δηλ-); A = P aumentado (ἐτίμ-, ἐφίλ-, ἐδήλ- / ἠγάπ-).
interface ContractTables {
  presIndAct: string[];
  presIndMp: string[];
  impfIndAct: string[];
  impfIndMp: string[];
  subjAct: string[];
  subjMp: string[];
  optAct: string[];
  optMp: string[];
  imperAct: [string, string, string, string]; // 2sg 3sg 2pl 3pl
  imperMp: [string, string, string, string];
  infAct: string;
  infMp: string;
  partAct: string;
  partMp: string;
}

const CONTRACT_TABLES: Record<Exclude<Contract, null>, ContractTables> = semProto(CONTRACT_TABLES_JSON) as unknown as Record<Exclude<Contract, null>, ContractTables>;

/** Tema sigmatico dos contratos: α→η, ε→η, ο→ω (ἀγαπάω → ἀγαπήσω). */
function sigmaticStem(plain: string, cv: Contract): string {
  if (!cv) return plain;
  const last = plain[plain.length - 1];
  // O tema puro já veio sem a vogal? Não: plain = stem sem -ω (ex.: ἀγαπά).
  // Troca a vogal final: α→η, ε→η, ο→ω.
  const map: Record<string, string> = { α: 'η', ά: 'ή', ε: 'η', έ: 'ή', ο: 'ω', ό: 'ώ' };
  // Depois de ε, ι, ρ o α fica longo em vez de virar η: κοπιάσω, ἰάσομαι, ἐάσω (χράομαι é exceção).
  if (/[άα]/.test(last) && /[ειρ]$/.test(plain.slice(0, -1).normalize('NFD').replace(/[\u0300-\u036f]/g, '')) && !/χρ[άα]$/.test(plain)) return plain;
  if (map[last]) return plain.slice(0, -1) + map[last];
  return plain;
}

// ---- verbos irregulares: tabelas próprias ----
const IRREGULARS: Record<string, { label: string; tables: MorphTable[]; notes: string[] }> = semProto(IRREGULARS_JSON) as unknown as Record<string, { label: string; tables: MorphTable[]; notes: string[] }>;

/**
 * QA1219-A5: penúltima longa + última breve leva circunflexo (κληρονομῆσαι,
 * κεκληρονομῆσθαι, πιστεῦσαι, λῦσον). Só para terminações -σαι/-σθαι/-σον,
 * onde a forma é montada por concatenação e herda o agudo do tema.
 * `longUI`: ι/υ do tema são longos (λύω → λῦσαι; o perfeito λελύσθαι é breve).
 */
function penultCirc(form: string, longUI = false, longA = false): string {
  const nfd = form.normalize('NFD');
  const m = nfd.match(/([αεηιοωυ])([\u0313\u0314\u0308]?)\u0301(σαι|[σχφ]θαι|σον)$/);
  if (!m || m.index === undefined) return form;
  const v = m[1];
  const prev = nfd[m.index - 1] ?? '';
  const diph = (v === 'ι' || v === 'υ') && /[αεοη]/.test(prev);
  const long = v === 'η' || v === 'ω' || (longA && v === 'α') || diph || (longUI && (v === 'ι' || v === 'υ') && !/[αεοη]/.test(prev));
  if (!long) return form;
  const at = m.index + m[1].length + m[2].length;
  return (nfd.slice(0, at) + '\u0342' + nfd.slice(at + 1)).normalize('NFC');
}

/**
 * QA1219-A5: verbos de tema em oclusiva. Dental/ζ (ἁγιάζω): cai antes de σ/κ
 * e vira σ antes de μ/τ/θ (ἁγιάσω, ἡγίακα, ἡγίασμαι). Velar (διώκω): +σ = ξ,
 * +θ = χθ, +μ = γμ, +κ = χ (διώξω, ἐδιώχθην, δεδίωγμαι, δεδίωχα). Labial
 * (πέμπω, γράφω): +σ = ψ, +θ = φθ, +μ = μμ, +κ = φ (πέμψω, γέγραφα).
 */
type StopClass = 'dental' | 'velar' | 'labial';
const M = '([\\u0300-\\u036f]*)';
const DENTAL_DROP_RE = new RegExp(`[ζδθ]${M}(σ|κ)`, 'g');
const DENTAL_SIGMA_RE = new RegExp(`[ζδθ]${M}(μ|τ|θ)`, 'g');
const VELAR_STH_RE = new RegExp(`[κγχ]${M}σθ`, 'g');
const VELAR_S_RE = new RegExp(`[κγχ]${M}σ`, 'g');
const VELAR_K_RE = new RegExp(`[κγχ]${M}κ`, 'g');
const VELAR_TH_RE = new RegExp(`[κγχ]${M}θ`, 'g');
const VELAR_M_RE = new RegExp(`[κγχ]${M}μ`, 'g');
const VELAR_T_RE = new RegExp(`[κγχ]${M}τ`, 'g');
const LABIAL_STH_RE = new RegExp(`[πβφ]${M}σθ`, 'g');
const LABIAL_S_RE = new RegExp(`[πβφ]${M}σ`, 'g');
const LABIAL_K_RE = new RegExp(`[πβφ]${M}κ`, 'g');
const LABIAL_TH_RE = new RegExp(`[πβφ]${M}θ`, 'g');
const LABIAL_M_RE = new RegExp(`[πβφ]${M}μ`, 'g');
const LABIAL_T_RE = new RegExp(`[πβφ]${M}τ`, 'g');
const LABIAL_MMM_RE = /μ([\u0300-\u036f]*)μμ/g; // πέμπ + μαι → πέπεμμαι
const GRC_PREFS = ['παρα', 'κατα', 'μετα', 'περι', 'προς', 'ανα', 'απο', 'δια', 'επι', 'υπο', 'εισ', 'συν', 'προ', 'εξ', 'εκ', 'εν', 'αν', 'απ', 'δι', 'επ', 'κατ', 'μετ', 'παρ', 'υπ'];
const GRC_PERFEITOS: Record<string, string> = semProto(GRC_PERFEITOS_JSON) as unknown as Record<string, string>;

function stopSandhi(form: string, cls: StopClass): string {
  let f = form.normalize('NFD');
  if (cls === 'dental') {
    f = f.replace(DENTAL_DROP_RE, '$1$2').replace(DENTAL_SIGMA_RE, 'σ$1$2');
  } else if (cls === 'velar') {
    f = f
      .replace(VELAR_STH_RE, 'χ$1θ')
      .replace(VELAR_S_RE, 'ξ$1')
      .replace(VELAR_K_RE, 'χ$1')
      .replace(VELAR_TH_RE, 'χ$1θ')
      .replace(VELAR_M_RE, 'γ$1μ')
      .replace(VELAR_T_RE, 'κ$1τ');
  } else {
    f = f
      .replace(LABIAL_STH_RE, 'φ$1θ')
      .replace(LABIAL_S_RE, 'ψ$1')
      .replace(LABIAL_K_RE, 'φ$1')
      .replace(LABIAL_TH_RE, 'φ$1θ')
      .replace(LABIAL_M_RE, 'μ$1μ')
      .replace(LABIAL_T_RE, 'π$1τ')
      .replace(LABIAL_MMM_RE, 'μ$1μ');
  }
  return f.normalize('NFC');
}

// Raiz de uma sílaba só contrai antes de ε (πλέω, δέομαι): não entra na regra.
const MONOSSILABO_RE = /^[^αεηιοωυ]*[αεο]$/;

/** Verbo depoente não tem formas ativas: tira as linhas e colunas da voz ativa. */
function soVozMedia(tables: MorphTable[], lemma: string): MorphTable[] {
  return tables.map((t) => {
    const cap = (t.caption ?? '').replace(/\([^)]*contrato em[^)]*\)/, `(${lemma} — contrato depoente)`);
    if (/^(Infinitivos|Particípios)/.test(cap)) return { ...t, caption: cap, rows: t.rows.map((r) => [r[0], '—', ...r.slice(2)]) };
    return { ...t, caption: cap, rows: t.rows.filter((r) => /médio|passivo|m\/p/.test(r[0])) };
  });
}

/** ζάω contrai em η, não em α: ζῇς, ζῇ, ζῆν. */
function verboZao(lemma: string): GreekAnalysis {
  const pre = lemma.slice(0, -3);
  const { tables, notes } = regularVerbTables(lemma, `${pre}ζά`, 'α', false);
  const eta = (c: string) => c.replace(/ζᾷ/g, 'ζῇ').replace(/ζᾶ/g, 'ζῆ').replace(/ζά(?=τω|σθω)/g, 'ζή').replace(/ζα$/, 'ζη');
  const tv = tables
    .filter((t) => !/^(Perfeito|Mais-que)/.test(t.caption))
    .map((t) => {
      const rows = t.rows.filter((r) => !/médio-passivo|m\/p|passivo/.test(r[0])).map((r) => [r[0], ...r.slice(1).map(eta)]);
      if (t.caption.startsWith('Imperativo')) rows[0] = ['pres. ativo', pre ? 'ἀνάζηθι' : 'ζῆθι / ζῆ', `${pre}ζήτω`, `${pre}ζῆτε`, `${pre}ζήτωσαν`];
      if (t.caption.startsWith('Infinitivos')) rows[0] = ['presente', `${pre}ζῆν`, '—', '—'];
      if (t.caption.startsWith('Particípios')) rows[0] = [rows[0][0], rows[0][1], '—', '—'];
      if (t.caption.startsWith('Imperfeito')) rows[0] = ['ativo', ...(pre ? ['ἀνέζων', 'ἀνέζης', 'ἀνέζη', 'ἀνεζῶμεν', 'ἀνεζῆτε', 'ἀνέζων'] : ['ἔζων', 'ἔζης', 'ἔζη', 'ἐζῶμεν', 'ἐζῆτε', 'ἔζων'])];
      return { ...t, rows };
    });
  return { lemma, kind: 'verb-contract', stem: `${pre}ζα-/${pre}ζη`, tables: [...tv, ...participiosDeclinados(lemma, tv, recessive)], notes: ['ζάω contrai em η onde os outros verbos em -άω contraem em α: ζῇς, ζῇ, ζῆν.', ...notes] };
}

function regularVerbTables(
  lemma: string,
  stem: string,
  cv: Contract,
  deponent: boolean,
): { tables: MorphTable[]; notes: string[] } {
  // Depoente contrato (φοβέομαι → φοβοῦμαι): conjuga como o contrato e fica só com a voz média.
  const contratoDep = !cv && deponent && !MONOSSILABO_RE.test(stem.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) ? detectContract(`${stem}ω`) : null;
  if (contratoDep) {
    const { tables, notes } = regularVerbTables(`${stem}ω`, stem, contratoDep, false);
    return { tables: soVozMedia(tables, lemma), notes: ['Depoente: forma média ou passiva, sentido ativo.', ...notes] };
  }
  const tema = cv ? stem : temaVerbal(stem);
  const raw = regularVerbTablesRaw(lemma, stem, cv, deponent, tema);
  const stemB = withoutAccent(tema);
  const stopCls: StopClass | null = cv
    ? null
    : /[ζδθ]$/.test(stemB)
      ? 'dental'
      : /[κγχ]$/.test(stemB) && !/σκ$/.test(stemB)
        ? 'velar'
        : /[πβφ]$/.test(stemB) && !/πτ$/.test(stemB)
          ? 'labial'
          : null;
  const dental = stopCls !== null;
  const longUI = !cv && /[^αεοη][υι]$/.test(stemB);
  const red = reduplicateWithPreverb(sigmaticStem(tema, cv), reduplicate);
  const ptc = stopCls ? stopSandhi(`${withoutAccent(red)}μένοι`, stopCls) : `${withoutAccent(red)}μένοι`;
  const fix = (cell: string, caption: string, rowLabel: string, col: number): string => {
    let out = cell;
    if (dental) {
      if (/[ζδθκγχπβφ]νται$/.test(withoutAccent(out))) return `${ptc} εἰσί(ν)`;
      if (/[ζδθκγχπβφ]ντο$/.test(withoutAccent(out))) return `${ptc} ἦσαν`;
      out = stopSandhi(out, stopCls!);
    }
    const isInf = /^Infinitivos/.test(caption);
    const isImp = /^Imperativo/.test(caption);
    if ((isInf && rowLabel === 'aoristo' && col === 1) || (isImp && /^aor\. (ativo|médio)$/.test(rowLabel) && col === 1)) {
      out = penultCirc(out, longUI, cv === 'α');
    } else if (isInf && rowLabel === 'perfeito' && col >= 2) {
      out = penultCirc(out, false, cv === 'α');
    }
    if (/(?:^|[\u0370-\u03ff])σῴζω$/.test(lemma)) {
      out = out.replace(/(?<!σε)σῴσθ/g, 'σώθ').replace(/(?<!σε)σῳσθ/g, 'σωθ');
    }
    return out;
  };
  const tables = raw.tables.map((t) => ({
    ...t,
    rows: t.rows.map((r) => r.map((c, i) => (i === 0 ? c : fix(c, t.caption ?? '', r[0], i)))),
  }));
  for (const t of tables) {
    if (!t.caption?.startsWith('Imperativo')) continue;
    // No NT e na LXX a 3ª pl. do imperativo é -τωσαν/-σθωσαν (3ª sg. + -σαν); -ντων/-σθων é a forma ática.
    t.rows = t.rows.map((r) => (/σαν/.test(r[4] ?? '') ? r : [...r.slice(0, 4), `${r[2]}σαν / ${r[4]}`]));
  }
  const notes = dental
    ? [...raw.notes, `Tema em ${stemB.slice(-1)}: a consoante final se assimila antes de σ, κ, μ, τ e θ (${stopCls === 'velar' ? `${stemB.slice(-1)} + σ = ξ` : stopCls === 'labial' ? `${stemB.slice(-1)} + σ = ψ` : `${stemB.slice(-1)} cai antes de σ`}); a 3ª pl. do perfeito médio é perifrástica: ${ptc} εἰσί(ν).`]
    : raw.notes;
  return { tables: deponent && !raw.porTemas ? soVozMedia(tables, lemma) : tables, notes };
}

function regularVerbTablesRaw(
  lemma: string,
  stem: string,
  cv: Contract,
  deponent: boolean,
  tema: string = stem,
): { tables: MorphTable[]; notes: string[]; porTemas?: boolean } {
  const tables: MorphTable[] = [];
  const notes: string[] = [];
  const sig = sigmaticStem(tema, cv); // tema p/ futuro/aoristo/perfeito
  // γίνομαι é supletivo no futuro: γενήσομαι, não *γίνσομαι.
  const futStem = lemma === 'γίνομαι' ? 'γενή' : sig;
  const aug = augmentWithPreverb(sig, augment, recessive);
  const augPlain = augmentWithPreverb(stem, augment, recessive);
  const red = reduplicateWithPreverb(sig, reduplicate);
  // Composto: o acento do pretérito não passa do aumento (ὑπῆρχον, não *ὕπηρχον).
  const divisao = splitGreekPreverb(stem);
  const mPrev = divisao ? (withoutAccent(divisao.beforeAugment).normalize('NFD').match(/αι|ει|οι|ου|[αεηιοωυ]/g) ?? []).length : 0;
  // Mais-que-perfeito: só o tema que ganhou consoante + ε leva aumento (ἐπεφιλήκειν, mas ᾐτήκειν).
  const raizRed = divisao ? red.slice(divisao.preverb.length) : red;
  const augRed = splitInitial(raizRed) ? withoutAccent(red) : augmentWithPreverb(withoutAccent(red), augment, recessive);
  const stemBare = withoutAccent(stem);
  const sigBare = withoutAccent(sig);
  const futBare = withoutAccent(futStem);
  const redBare = withoutAccent(red);
  const R = recessive; // acento recessivo nos pretéritos

  if (cv) {
    const ct = CONTRACT_TABLES[cv];
    const P = stem.slice(0, -1); // tema puro sem a vogal (τιμ-)
    const A = augPlain ? augPlain.slice(0, -1) : P; // aumentado sem vogal (ἐτίμ- / ἠγάπ-)
    const at = (forms: string[]) => forms.map((f) => P + f);
    tables.push(
      table(`Presente do indicativo (${lemma} — contrato em -${cv}ω)`, [
        ['ativo', ...at(ct.presIndAct)],
        ['médio-passivo', ...at(ct.presIndMp)],
      ]),
    );
    // O imperfeito contrato já traz acento próprio nas terminações contraídas
    // (ῶμεν, ᾶτε, ᾶτο…). Recessivo só nas TERMINAÇÕES SEM acento, com minSyl=1
    // para não recuar antes do aumento (ἠγάπα, não ἤγαπα).
    //
    // NUNCA `.map(R)`: Array.map passa o índice como 2º argumento e `recessive`
    // recebia 1,2,3… como minSyl, deslocando o acento para a direita
    // (ἠγαπωμέν, ἠγαπατέ, ἠγαπών… — bug M2-BUG-03).
    const IMPF_ACT_PREACCENTED = new Set([3, 4]); // -ῶμεν, -ᾶτε
    const IMPF_MP_PREACCENTED = new Set([0, 1, 2, 3, 4, 5]); // -ώμην, -ῶ, -ᾶτο, -ώμεθα, -ᾶσθε, -ῶντο
    const auImpf = (forms: string[], preaccented: Set<number>) =>
      forms.map((f, i) => {
        if (preaccented.has(i)) return withoutAccent(A) + f;
        // -α e -ας vêm de contração e são longos: ἠγάπα, ἠγάπας.
        const longa = /^ας?$/.test(f);
        const x = R(A + (longa ? f.replace('α', 'ω') : f), mPrev);
        return longa ? x.replace(/ω(ς?)$/, 'α$1') : x;
      });
    tables.push(
      table('Imperfeito do indicativo (com aumento)', [
        ['ativo', ...auImpf(ct.impfIndAct, IMPF_ACT_PREACCENTED)],
        ['médio-passivo', ...auImpf(ct.impfIndMp, IMPF_MP_PREACCENTED)],
      ]),
    );
    notes.push(
      /(?:δοκέω|ὁράω|καλέω|αἱρέω|ὠθέω)$/.test(lemma) && !/προσδοκ/.test(lemma)
        ? `Verbo contrato em -${cv}ω: presente, imperfeito, subjuntivo e optativo contraem; o futuro, o aoristo e o perfeito são irregulares.`
        : `Verbo contrato em -${cv}ω: presente, imperfeito, subjuntivo e optativo contraem; futuro/aoristo/perfeito usam o tema alongado ${sig}-.`,
    );
    // Subjuntivo + optativo contratos
    tables.push(
      table('Subjuntivo — presente', [
        ['ativo', ...at(ct.subjAct)],
        ['médio-passivo', ...at(ct.subjMp)],
      ]),
    );
    tables.push(
      table('Optativo — presente', [
        ['ativo', ...at(ct.optAct)],
        ['médio-passivo', ...at(ct.optMp)],
      ]),
    );
  } else if (!deponent) {
    tables.push(
      table('Presente do indicativo', [
        [
          'ativo',
          `${stem}ω`,
          `${stem}εις`,
          `${stem}ει`,
          `${stem}ομεν`,
          `${stem}ετε`,
          `${stem}ουσι(ν)`,
        ],
        [
          'médio-passivo',
          `${stem}ομαι`,
          `${stem}ῃ`,
          `${stem}εται`,
          `${stemBare}όμεθα`,
          `${stem}εσθε`,
          `${stem}ονται`,
        ],
      ]),
    );
    tables.push(
      table('Imperfeito do indicativo (com aumento)', [
        [
          'ativo',
          R(`${augPlain}ον`, mPrev),
          R(`${augPlain}ες`, mPrev),
          R(`${augPlain}ε(ν)`, mPrev),
          R(`${augPlain}ομεν`, mPrev),
          R(`${augPlain}ετε`, mPrev),
          R(`${augPlain}ον`, mPrev),
        ],
        [
          'médio-passivo',
          R(`${augPlain}όμην`, mPrev),
          R(`${augPlain}ου`, mPrev),
          R(`${augPlain}ετο`, mPrev),
          R(`${augPlain}όμεθα`, mPrev),
          R(`${augPlain}εσθε`, mPrev),
          R(`${augPlain}οντο`, mPrev),
        ],
      ]),
    );
    tables.push(
      table('Subjuntivo — presente', [
        [
          'ativo',
          `${stem}ω`,
          `${stem}ῃς`,
          `${stem}ῃ`,
          `${stem}ωμεν`,
          `${stem}ητε`,
          `${stem}ωσι(ν)`,
        ],
        [
          'médio-passivo',
          `${stem}ωμαι`,
          `${stem}ῃ`,
          `${stem}ηται`,
          `${stemBare}ώμεθα`,
          `${stem}ησθε`,
          `${stem}ωνται`,
        ],
      ]),
    );
    tables.push(
      table('Optativo — presente', [
        [
          'ativo',
          `${stem}οιμι`,
          `${stem}οις`,
          `${stem}οι`,
          `${stem}οιμεν`,
          `${stem}οιτε`,
          `${stem}οιεν`,
        ],
        [
          'médio-passivo',
          `${stemBare}οίμην`,
          `${stem}οιο`,
          `${stem}οιτο`,
          `${stemBare}οίμεθα`,
          `${stem}οισθε`,
          `${stem}οιντο`,
        ],
      ]),
    );
  } else {
    tables.push(
      table('Presente do indicativo (depoente: só médio-passivo)', [
        [
          'médio-passivo',
          `${stem}ομαι`,
          `${stem}ῃ`,
          `${stem}εται`,
          `${stemBare}όμεθα`,
          `${stem}εσθε`,
          `${stem}ονται`,
        ],
      ]),
    );
    tables.push(
      table('Imperfeito do indicativo (depoente)', [
        [
          'médio-passivo',
          R(`${augPlain}όμην`, mPrev),
          R(`${augPlain}ου`, mPrev),
          R(`${augPlain}ετο`, mPrev),
          R(`${augPlain}όμεθα`, mPrev),
          R(`${augPlain}εσθε`, mPrev),
          R(`${augPlain}οντο`, mPrev),
        ],
      ]),
    );
    notes.push(
      'Verbo depoente: forma médio-passiva com sentido ativo. (Supletivos como ἔρχομαι → ἐλεύσομαι usam outro tema no futuro/aoristo: veja o Wiktionary.)',
    );
  }

  // Futuro (sigmatico) — sobre o tema alongado
  tables.push(
    table(
      'Futuro do indicativo',
      deponent
        ? [
            [
              'médio',
              `${futStem}σομαι`,
              `${futStem}σῃ`,
              `${futStem}σεται`,
              `${futBare}σόμεθα`,
              `${futStem}σεσθε`,
              `${futStem}σονται`,
            ],
            [
              'passivo',
              `${sigBare}θήσομαι`,
              `${sigBare}θήσῃ`,
              `${sigBare}θήσεται`,
              `${sigBare}θησόμεθα`,
              `${sigBare}θήσεσθε`,
              `${sigBare}θήσονται`,
            ],
          ]
        : [
            [
              'ativo',
              `${sig}σω`,
              `${sig}σεις`,
              `${sig}σει`,
              `${sig}σομεν`,
              `${sig}σετε`,
              `${sig}σουσι(ν)`,
            ],
            [
              'médio',
              `${futStem}σομαι`,
              `${futStem}σῃ`,
              `${futStem}σεται`,
              `${futBare}σόμεθα`,
              `${futStem}σεσθε`,
              `${futStem}σονται`,
            ],
            [
              'passivo',
              `${sigBare}θήσομαι`,
              `${sigBare}θήσῃ`,
              `${sigBare}θήσεται`,
              `${sigBare}θησόμεθα`,
              `${sigBare}θήσεσθε`,
              `${sigBare}θήσονται`,
            ],
          ],
    ),
  );
  // Aoristo (sigmatico)
  tables.push(
    table(
      'Aoristo do indicativo (com aumento)',
      deponent
        ? [
            [
              'médio',
              R(`${aug}σάμην`, mPrev),
              R(`${aug}σω`, mPrev),
              R(`${aug}σατο`, mPrev),
              R(`${aug}σάμεθα`, mPrev),
              R(`${aug}σασθε`, mPrev),
              R(`${aug}σαντο`, mPrev),
            ],
            [
              'passivo',
              R(`${aug}θην`, mPrev),
              R(`${aug}θης`, mPrev),
              R(`${aug}θη`, mPrev),
              R(`${aug}θημεν`, mPrev),
              R(`${aug}θητε`, mPrev),
              R(`${aug}θησαν`, mPrev),
            ],
          ]
        : [
            [
              'ativo',
              R(`${aug}σα`, mPrev),
              R(`${aug}σας`, mPrev),
              R(`${aug}σε(ν)`, mPrev),
              R(`${aug}σαμεν`, mPrev),
              R(`${aug}σατε`, mPrev),
              R(`${aug}σαν`, mPrev),
            ],
            [
              'médio',
              R(`${aug}σάμην`, mPrev),
              R(`${aug}σω`, mPrev),
              R(`${aug}σατο`, mPrev),
              R(`${aug}σάμεθα`, mPrev),
              R(`${aug}σασθε`, mPrev),
              R(`${aug}σαντο`, mPrev),
            ],
            [
              'passivo',
              R(`${aug}θην`, mPrev),
              R(`${aug}θης`, mPrev),
              R(`${aug}θη`, mPrev),
              R(`${aug}θημεν`, mPrev),
              R(`${aug}θητε`, mPrev),
              R(`${aug}θησαν`, mPrev),
            ],
          ],
    ),
  );
  if (!cv) {
    tables.push(
      table('Subjuntivo — aoristo (sem aumento)', [
        [
          'ativo',
          `${sig}σω`,
          `${sig}σῃς`,
          `${futStem}σῃ`,
          `${sig}σωμεν`,
          `${sig}σητε`,
          `${sig}σωσι(ν)`,
        ],
        [
          'médio',
          `${sig}σωμαι`,
          `${futStem}σῃ`,
          `${sig}σηται`,
          `${sigBare}σώμεθα`,
          `${sig}σησθε`,
          `${sig}σωνται`,
        ],
        [
          'passivo',
          `${sigBare}θῶ`,
          `${sigBare}θῇς`,
          `${sigBare}θῇ`,
          `${sigBare}θῶμεν`,
          `${sigBare}θῆτε`,
          `${sigBare}θῶσι(ν)`,
        ],
      ]),
    );
    tables.push(
      table('Optativo — aoristo', [
        [
          'ativo',
          `${sig}σαιμι`,
          `${sig}σαις`,
          `${sig}σαι`,
          `${sig}σαιμεν`,
          `${sig}σαιτε`,
          `${sig}σαιεν`,
        ],
        [
          'passivo',
          `${sigBare}θείην`,
          `${sigBare}θείης`,
          `${sigBare}θείη`,
          `${sigBare}θεῖμεν`,
          `${sigBare}θεῖτε`,
          `${sigBare}θεῖεν`,
        ],
      ]),
    );
  } else {
    const ct = CONTRACT_TABLES[cv];
    tables.push(
      table('Subjuntivo — aoristo (sem aumento)', [
        [
          'ativo',
          `${sig}σω`,
          `${sig}σῃς`,
          `${futStem}σῃ`,
          `${sig}σωμεν`,
          `${sig}σητε`,
          `${sig}σωσι(ν)`,
        ],
        [
          'médio',
          `${sig}σωμαι`,
          `${futStem}σῃ`,
          `${sig}σηται`,
          `${sigBare}σώμεθα`,
          `${sig}σησθε`,
          `${sig}σωνται`,
        ],
        [
          'passivo',
          `${sigBare}θῶ`,
          `${sigBare}θῇς`,
          `${sigBare}θῇ`,
          `${sigBare}θῶμεν`,
          `${sigBare}θῆτε`,
          `${sigBare}θῶσι(ν)`,
        ],
      ]),
    );
    tables.push(
      table('Optativo — aoristo', [
        [
          'ativo',
          `${sig}σαιμι`,
          `${sig}σαις`,
          `${sig}σαι`,
          `${sig}σαιμεν`,
          `${sig}σαιτε`,
          `${sig}σαιεν`,
        ],
        [
          'passivo',
          `${sigBare}θείην`,
          `${sigBare}θείης`,
          `${sigBare}θείη`,
          `${sigBare}θεῖμεν`,
          `${sigBare}θεῖτε`,
          `${sigBare}θεῖεν`,
        ],
      ]),
    );
    void ct;
  }
  // Perfeito / mais-que-perfeito
  tables.push(
    table(
      'Perfeito do indicativo (com reduplicação)',
      deponent
        ? [
            [
              'médio-passivo',
              R(`${red}μαι`, mPrev),
              R(`${red}σαι`, mPrev),
              R(`${red}ται`, mPrev),
              R(`${red}μεθα`, mPrev),
              R(`${red}σθε`, mPrev),
              R(`${red}νται`, mPrev),
            ],
          ]
        : [
            [
              'ativo',
              R(`${red}κα`, mPrev),
              R(`${red}κας`, mPrev),
              `${R(`${red}κε`, mPrev)}(ν)`,
              R(`${red}καμεν`, mPrev),
              R(`${red}κατε`, mPrev),
              `${R(`${red}κασι`, mPrev)}(ν)`,
            ],
            [
              'médio-passivo',
              R(`${red}μαι`, mPrev),
              R(`${red}σαι`, mPrev),
              R(`${red}ται`, mPrev),
              R(`${red}μεθα`, mPrev),
              R(`${red}σθε`, mPrev),
              R(`${red}νται`, mPrev),
            ],
          ],
    ),
  );
  tables.push(
    table(
      'Mais-que-perfeito do indicativo',
      deponent
        ? [
            [
              'médio-passivo',
              R(`${augRed}μην`, mPrev),
              R(`${augRed}σο`, mPrev),
              R(`${augRed}το`, mPrev),
              R(`${augRed}μεθα`, mPrev),
              R(`${augRed}σθε`, mPrev),
              R(`${augRed}ντο`, mPrev),
            ],
          ]
        : [
            [
              'ativo',
              R(`${augRed}κειν`, mPrev),
              R(`${augRed}κεις`, mPrev),
              R(`${augRed}κει`, mPrev),
              R(`${augRed}κειμεν`, mPrev),
              R(`${augRed}κειτε`, mPrev),
              R(`${augRed}κεισαν`, mPrev),
            ],
            [
              'médio-passivo',
              R(`${augRed}μην`, mPrev),
              R(`${augRed}σο`, mPrev),
              R(`${augRed}το`, mPrev),
              R(`${augRed}μεθα`, mPrev),
              R(`${augRed}σθε`, mPrev),
              R(`${augRed}ντο`, mPrev),
            ],
          ],
      'Mais-que-perfeito médio-passivo recebe aumento antes do tema reduplicado.',
    ),
  );
  // Imperativo
  if (cv) {
    const ct = CONTRACT_TABLES[cv];
    const P = stem.slice(0, -1);
    tables.push({
      caption: 'Imperativo (2ª/3ª sg · 2ª/3ª pl)',
      head: ['', '2ª sg', '3ª sg', '2ª pl', '3ª pl'],
      rows: [
        [
          'pres. ativo',
          // ERR-367: o acento sai da forma NÃO contraída (ἀγάπαε → ἀγάπα,
          // τίμαε → τίμα, ποίεε → ποίει), não da contraída (*ἄγαπα).
          imperativoContrato(R(`${withoutAccent(stem)}ε`), P + ct.imperAct[0]),
          P + ct.imperAct[1],
          P + ct.imperAct[2],
          P + ct.imperAct[3],
        ],
        ['pres. m/p', P + ct.imperMp[0], P + ct.imperMp[1], P + ct.imperMp[2], P + ct.imperMp[3]],
        ['aor. ativo', R(`${sig}σον`), `${sigBare}σάτω`, `${sig}σατε`, `${sigBare}σάντων`],
        ['aor. médio', R(`${sig}σαι`), `${sigBare}σάσθω`, `${sig}σασθε`, `${sigBare}σάσθων`],
        ['aor. passivo', `${sig}θητι`, `${sigBare}θήτω`, `${sig}θητε`, `${sigBare}θέντων`],
      ],
    });
    tables.push({
      caption: 'Infinitivos',
      head: ['tempo', 'ativo', 'médio', 'passivo'],
      rows: [
        ['presente', P + ct.infAct, P + ct.infMp, P + ct.infMp],
        ['futuro', `${sig}σειν`, `${sig}σεσθαι`, `${sigBare}θήσεσθαι`],
        ['aoristo', `${sig}σαι`, `${sig}σασθαι`, `${sigBare}θῆναι`],
        ['perfeito', `${redBare}κέναι`, `${red}σθαι`, `${red}σθαι`],
      ],
    });
    tables.push({
      caption: 'Particípios (nom. sg. masc. · o particípio declina como adjetivo)',
      head: ['tempo', 'ativo (m)', 'médio (m)', 'passivo (m)'],
      rows: [
        ['presente', P + ct.partAct, P + ct.partMp, P + ct.partMp],
        ['futuro', `${sig}σων`, R(`${sigBare}σόμενος`), R(`${sigBare}θησόμενος`)],
        ['aoristo', `${sig}σας`, R(`${sigBare}σάμενος`), `${sigBare}θείς`],
        ['perfeito', `${redBare}κώς`, `${redBare}μένος`, `${redBare}μένος`],
      ],
      note: 'Femininos em -ουσα/-ασα/-κυῖα; neutros em -ον/-αν/-κός.',
    });
  } else {
    tables.push({
      caption: 'Imperativo (2ª/3ª sg · 2ª/3ª pl)',
      head: ['', '2ª sg', '3ª sg', '2ª pl', '3ª pl'],
      rows: [
        ['pres. ativo', R(`${stem}ε`), `${stemBare}έτω`, `${stem}ετε`, `${stemBare}όντων`],
        ['pres. m/p', `${stem}ου`, `${stemBare}έσθω`, `${stem}εσθε`, `${stemBare}έσθων`],
        ['aor. ativo', R(`${sig}σον`), `${sigBare}σάτω`, `${sig}σατε`, `${sigBare}σάντων`],
        ['aor. médio', R(`${sig}σαι`), `${sigBare}σάσθω`, `${sig}σασθε`, `${sigBare}σάσθων`],
        ['aor. passivo', `${sig}θητι`, `${sigBare}θήτω`, `${sig}θητε`, `${sigBare}θέντων`],
      ],
    });
    tables.push({
      caption: 'Infinitivos',
      head: ['tempo', 'ativo', 'médio', 'passivo'],
      rows: [
        ['presente', `${stem}ειν`, `${stem}εσθαι`, `${stem}εσθαι`],
        ['futuro', `${sig}σειν`, `${sig}σεσθαι`, `${sigBare}θήσεσθαι`],
        ['aoristo', `${sig}σαι`, `${sig}σασθαι`, `${sigBare}θῆναι`],
        ['perfeito', `${redBare}κέναι`, `${red}σθαι`, `${red}σθαι`],
      ],
    });
    tables.push({
      caption: 'Particípios (nom. sg. masc. · o particípio declina como adjetivo)',
      head: ['tempo', 'ativo (m)', 'médio (m)', 'passivo (m)'],
      rows: [
        ['presente', `${stem}ων`, `${stemBare}όμενος`, `${stemBare}όμενος`],
        ['futuro', `${sig}σων`, R(`${sigBare}σόμενος`), R(`${sigBare}θησόμενος`)],
        ['aoristo', `${sig}σας`, R(`${sigBare}σάμενος`), `${sigBare}θείς`],
        ['perfeito', `${redBare}κώς`, `${redBare}μένος`, `${redBare}μένος`],
      ],
      note: 'Femininos em -ουσα/-σα/-κυῖα; neutros em -ον/-σαν/-κός. Declinação segue o modelo 3-1-3.',
    });
  }
  const porTemas = verboPorTemas(lemma, tables, recessive, (t) => augmentWithPreverb(t, augment, recessive));
  if (porTemas) return { tables: porTemas.tables, notes: [...porTemas.notes, ...notes], porTemas: true };
  const pp = resolvePrincipalParts(lemma);
  if (pp) {
    return buildPrincipalPartTables(lemma, tables, pp.spec, pp.split, recessive);
  }
  return { tables, notes };
}

// Neutros da 3ª declinação em -ος (sem acento): gen. -ους, pl. -η.
const GRC_NEUTER_S_STEMS = new Set<string>(GRC_NEUTER_S_STEMS_JSON);

type Terceira = Partial<
  Record<'genitivo' | 'acusativo' | 'dativoPlural' | 'plural' | 'vocativo' | 'singular' | 'pluralTodo', string>
>;
const TERCEIRA = semProto(TERCEIRA_JSON) as unknown as Record<string, Terceira>;

/** Os 3ª declinação cujo tema não se vê no nominativo: singular e plural na ordem nom., gen., dat., ac., voc. */
function formasDaTerceira(lemma: string): { singular: string[]; plural: string[]; tema: string } | null {
  // -ότης/-ύτης abstratos (ἰσότης, πραΰτης): femininos em -τητ-, não masculinos da 1ª.
  const abstrato =
    /(ότης|ύτης|ΰτης)$/.test(lemma) && !/(δεσπ|προδ|δ|τοξ|ἱππ|π|πρεσβ)(ότης|ύτης)$/.test(lemma)
      ? {
          genitivo: `${lemma.slice(0, -1)}τος`,
          acusativo: `${lemma.slice(0, -1)}τα`,
          dativoPlural: `${lemma.slice(0, -1)}σι`,
        }
      : undefined;
  const d: Terceira | undefined = TERCEIRA[lemma.normalize('NFC')] ?? abstrato;
  if (!d) return null;
  if (d.singular && d.pluralTodo) {
    const singular = d.singular.split(' ');
    return { singular, plural: d.pluralTodo.split(' '), tema: singular[1].normalize('NFC') };
  }
  const gen = (d.genitivo ?? '').normalize('NFC');
  const naTerminacao = gen.endsWith('ός');
  const tema = gen.slice(0, -2);
  const neutro = !d.acusativo;
  const base = (d.acusativo ?? d.plural ?? '').normalize('NFC').slice(0, -1);
  const genPl = naTerminacao ? `${withoutAccent(tema)}ῶν` : recessive(`${withoutAccent(tema)}ων`);
  const dat = `${tema}${naTerminacao ? 'ί' : 'ι'}`;
  const datPl = `${d.dativoPlural}(ν)`;
  if (neutro) {
    const pl = d.plural ?? '';
    return { singular: [lemma, gen, dat, lemma, lemma], plural: [pl, genPl, datPl, pl, pl], tema };
  }
  const nomPl = d.plural ?? `${base}ες`;
  return {
    singular: [lemma, gen, dat, d.acusativo ?? '', d.vocativo ?? lemma],
    plural: [nomPl, genPl, datPl, nomPl.replace(/ες$/, 'ας'), nomPl],
    tema,
  };
}

/**
 * ERR-218 (reteste 24/12): só λόγος dizia a declinação e o gênero no título
 * da tabela; ἀγάπη e πνεῦμα abriam só "Declinação — …". O título padrão ganha
 * a declinação e o gênero que a terminação do nominativo indica.
 */
function declinacaoDoLema(lemma: string): string {
  const b = lemma.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/^(οδος|ερημος|παρθενος|νησος|αμπελος|βιβλος|ψηφος|νοσος|ραβδος|αβυσσος|ληνος)$/.test(b)) return '2ª declinação · fem.';
  if (/ος$/.test(b)) return '2ª declinação · masc.';
  if (/ον$/.test(b)) return '2ª declinação · neutro';
  if (/μα$/.test(b)) return '3ª declinação · neutro';
  // -ής oxítono (ἀληθής, ἀλλογενής) é 3ª declinação; -ης paroxítono (προφήτης), 1ª.
  if (/ής$/.test(lemma.normalize('NFC')) && !/ῆς$/.test(lemma)) return '3ª declinação';
  if (/ως$/.test(b)) return '';
  if (/(ης|ας)$/.test(b)) return '1ª declinação · masc.';
  if (/(η|α)$/.test(b)) return '1ª declinação · fem.';
  if (/ευς$/.test(b)) return '3ª declinação · masc.';
  // ERR-340: -ις (πίστις, πόλις, χάρις, δύναμις) é feminino; ὄφις é exceção.
  if (/ις$/.test(b) && !GRC_IS_MASC.has(b)) return '3ª declinação · fem.';
  if (/(ις|ξ|ψ|ς|ρ|ν)$/.test(b)) return '3ª declinação';
  return '';
}

function nounTables(
  lemma: string,
  stemOverride?: string,
): { tables: MorphTable[]; notes: string[]; stem: string } {
  const r = nounTablesBase(lemma, stemOverride);
  const decl = declinacaoDoLema(lemma);
  if (!decl) return r;
  return {
    ...r,
    tables: r.tables.map((t) => (t.caption === `Declinação — ${lemma}` ? { ...t, caption: `Declinação — ${lemma} (${decl})` } : t)),
  };
}

function nounTablesBase(
  lemma: string,
  stemOverride?: string,
): { tables: MorphTable[]; notes: string[]; stem: string } {
  const CASES = ['nominativo', 'genitivo', 'dativo', 'acusativo', 'vocativo'];
  const nc = (sg: string[], pl: string[]): MorphTable => ({
    caption: `Declinação — ${lemma}`,
    head: ['', 'singular', 'plural'],
    rows: CASES.map((c, i) => [c, sg[i], pl[i]]),
    // A seção permite ao painel filtrar só a leitura nominal quando o
    // verbete diz NOUN (senão λόγος abria também o paradigma de adjetivo).
    section: 'Substantivo',
  });
  const notes: string[] = [];
  // Nominativos gregos chegam acentuados (ἀρχή, φῶς, πτωχός): comparar a
  // terminação com a vogal crua deixava a palavra sem tabela nenhuma.
  const bareLemma = lemma.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Acento persistente: genitivo e dativo (linhas 1 e 2) levam circunflexo
  // nos oxítonos; proparoxítonos descem para a penúltima com última longa.
  const pa = (forms: string[]): string[] =>
    forms.map((f, i) => persistentAccent(lemma, f, { genDat: i === 1 || i === 2 }));
  const terceira = stemOverride ? null : formasDaTerceira(lemma);
  if (terceira) {
    return {
      stem: terceira.tema,
      notes: [`${terceira.singular[0]}, gen. ${terceira.singular[1]}.`],
      tables: [nc(terceira.singular, terceira.plural)],
    };
  }
  // 1ª declinação: acento persistente em todas as células. `alfaLongo` = α longo nas terminações -ας/-αν/-α.
  const primeira = (fins: string[], alfaLongo = false): string[] => {
    const tema = withoutAccent(lemma.replace(/(ας|ης|α|ᾶς|ῆς)$/u, '')).replace(/(ας|ης|α)$/u, '');
    return fins.map((fim, i) =>
      persistentAccent(lemma, `${tema}${fim}`, {
        genDat: i === 1 || i === 2,
        ...(/α/.test(fim) && fim !== 'αι' ? { longUltima: fim === 'αις' || fim === 'ας' || alfaLongo } : {}),
      }),
    );
  };
  // 3ª declinação neutra em -ος (σκότος, γένος, ἔθνος): tema em -εσ-.
  if (GRC_NEUTER_S_STEMS.has(bareLemma)) {
    const s = lemma.slice(0, -2);
    const b = withoutAccent(s);
    const nomPl = persistentAccent(lemma, `${b}η`);
    return {
      stem: `${b}ε`,
      notes: ['Neutro da 3ª declinação em -ος (tema em -εσ-, gen. -ους, tipo γένος).'],
      tables: [
        nc(
          [lemma, persistentAccent(lemma, `${b}ους`), persistentAccent(lemma, `${b}ει`), lemma, lemma],
          [nomPl, persistentAccent(lemma, `${b}ων`), `${recessive(`${b}εσι`)}(ν)`, nomPl, nomPl],
        ),
      ],
    };
  }
  if (bareLemma.endsWith('ος')) {
    const s = withoutAccent(lemma.slice(0, -2));
    const artSg = ['ὁ ', 'τοῦ ', 'τῷ ', 'τὸν ', ''];
    const artPl = ['οἱ ', 'τῶν ', 'τοῖς ', 'τοὺς ', ''];
    const sg = pa([`${s}ος`, `${s}ου`, `${s}ῳ`, `${s}ον`, `${s}ε`]);
    const pl = pa([`${s}οι`, `${s}ων`, `${s}οις`, `${s}ους`, `${s}οι`]);
    const tbl = nc(
      lemma === 'λόγος' ? sg.map((f, i) => `${artSg[i]}${f}`) : sg,
      lemma === 'λόγος' ? pl.map((f, i) => `${artPl[i]}${f}`) : pl,
    );
    return {
      stem: lemma.slice(0, -2),
      notes: lemma === 'λόγος' ? ['Substantivo masculino da 2ª declinação em -ος (artigo: ὁ / οἱ).', ...notes] : notes,
      tables: [
        lemma === 'λόγος' ? { ...tbl, caption: `Declinação — ${lemma} (2ª declinação · masc.)` } : tbl,
      ],
    };
  }
  if (bareLemma.endsWith('ον')) {
    const s = withoutAccent(lemma.slice(0, -2));
    return {
      stem: lemma.slice(0, -2),
      notes,
      tables: [
        nc(
          pa([`${s}ον`, `${s}ου`, `${s}ῳ`, `${s}ον`, `${s}ον`]),
          pa([`${s}α`, `${s}ων`, `${s}οις`, `${s}α`, `${s}α`]),
        ),
      ],
    };
  }
  if (bareLemma.endsWith('ας')) {
    const s = lemma.slice(0, -2);
    const sBare = withoutAccent(s);
    return {
      stem: s,
      notes: ['Masculino da 1ª declinação.'],
      tables: [
        nc(
          primeira(['ας', 'ου', 'ᾳ', 'αν', 'α'], true),
          [...primeira(['αι']), `${sBare}ῶν`, ...primeira(['', '', 'αις', 'ας', 'αι'], true).slice(2)],
        ),
      ],
    };
  }
  // Adjetivos (e συγγενής) oxítonos em -ής da 3ª declinação: ἀληθής, gen. ἀληθοῦς. Os em -τής são da 1ª.
  if (/[^τ]ής$/.test(lemma.normalize('NFC'))) {
    const b = withoutAccent(lemma.slice(0, -2));
    return {
      stem: `${b}εσ`,
      notes: ['3ª declinação em -ής (gen. -οῦς). Acima, o masculino e feminino; o neutro singular é em -ές, o plural em -ῆ.'],
      tables: [
        nc(
          [lemma, `${b}οῦς`, `${b}εῖ`, `${b}ῆ`, `${b}ές`],
          [`${b}εῖς`, `${b}ῶν`, `${b}έσι(ν)`, `${b}εῖς`, `${b}εῖς`],
        ),
      ],
    };
  }
  if (bareLemma.endsWith('ης')) {
    const s = lemma.slice(0, -2);
    const sBare = withoutAccent(s);
    return {
      stem: s,
      notes: ['Masculino da 1ª declinação.'],
      tables: [
        nc(
          primeira(['ης', 'ου', 'ῃ', 'ην', 'α'], false),
          [...primeira(['αι']), `${sBare}ῶν`, ...primeira(['', '', 'αις', 'ας', 'αι'], true).slice(2)],
        ),
      ],
    };
  }
  if (bareLemma.endsWith('η')) {
    const s = lemma.slice(0, -1);
    const sBare = withoutAccent(s);
    // Nominativos em -η com acento agudo na última sílaba (ἀρχή, ψυχή,
    // ἀλήθεια…) mantêm o acento no nominativo/acusativo/vocativo e passam a
    // circunflexo no genitivo/dativo, com iota subscrito no dativo. Gerar as
    // formas "peladas" fazia o leitor destacar nominativo e dativo ao mesmo
    // tempo (ἀρχη = ἀρχῇ após remoção de diacríticos).
    const acuteFinal = /ή$/.test(lemma);
    const artSg = ['ἡ ', 'τῆς ', 'τῇ ', 'τὴν ', ''];
    const artPl = ['αἱ ', 'τῶν ', 'ταῖς ', 'τὰς ', ''];
    const sg = (acuteFinal
      ? [`${s}ή`, `${s}ῆς`, `${s}ῇ`, `${s}ήν`, `${s}ή`]
      : [`${s}η`, `${s}ης`, `${s}ῃ`, `${s}ην`, `${s}η`]).map((f, i) => `${artSg[i]}${f}`);
    const pl = (acuteFinal
      ? [`${s}αί`, `${s}ῶν`, `${s}αῖς`, `${s}άς`, `${s}αί`]
      : [`${s}αι`, `${sBare}ῶν`, `${s}αις`, `${s}ας`, `${s}αι`]).map((f, i) => `${artPl[i]}${f}`);
    return {
      stem: s,
      notes: ['Feminino da 1ª declinação (artigo: ἡ / αἱ).', ...notes],
      tables: [nc(sg, pl)],
    };
  }
  // 3ª declinação neutra em -μα (πνεῦμα, ὄνομα, σῶμα, ῥῆμα, αἷμα): tema em -ματ-.
  // Deve vir ANTES da regra de 1ª declinação em -α (*πνεῦμας/*πνεῦμαν).
  if (bareLemma.endsWith('μα') && bareLemma.length >= 3) {
    const stemNoAccent = lemma;
    const artSg = ['τὸ ', 'τοῦ ', 'τῷ ', 'τὸ ', ''];
    const artPl = ['τὰ ', 'τῶν ', 'τοῖς ', 'τὰ ', ''];
    const sg = [
      lemma,
      recessive(`${stemNoAccent}τος`),
      recessive(`${stemNoAccent}τι`),
      lemma,
      lemma,
    ].map((f, i) => `${artSg[i]}${f}`);
    const pl = [
      recessive(`${stemNoAccent}τα`),
      recessive(`${stemNoAccent}των`),
      `${recessive(`${stemNoAccent}σι`)}(ν)`,
      recessive(`${stemNoAccent}τα`),
      recessive(`${stemNoAccent}τα`),
    ].map((f, i) => `${artPl[i]}${f}`);
    return {
      stem: `${stemNoAccent}τ`,
      notes: ['Neutro da 3ª declinação em -μα: tema em -ματ- (gen. -ματος, dat. -ματι; artigo: τὸ / τὰ).'],
      tables: [nc(sg, pl)],
    };
  }
  if (bareLemma.endsWith('α')) {
    const s = lemma.slice(0, -1);
    // -α depois de σ, ζ, ξ, ψ, λλ, νν (θάλασσα, δόξα, γέεννα) e estes em ρ no NT: gen. -ης, dat. -ῃ.
    const alfaImpuro =
      /([σζξψ]|λλ|νν)α$/.test(bareLemma) || /^(μαχαιρα|σπειρα|σμυρνα|πρυμνα|πλημμυρα)$/.test(bareLemma);
    const sBare = withoutAccent(s);
    return {
      stem: s,
      notes: ['Feminino da 1ª declinação (puro após ρ/ε/ι; senão pode seguir -η no sg.).'],
      tables: [
        nc(
          alfaImpuro
            ? [lemma, ...primeira(['', 'ης', 'ῃ']).slice(1), `${lemma}ν`, lemma]
            : [lemma, ...primeira(['', 'ας', 'ᾳ']).slice(1), `${lemma}ν`, lemma],
          [...primeira(['αι']), `${sBare}ῶν`, ...primeira(['', '', 'αις', 'ας', 'αι']).slice(2)],
        ),
      ],
    };
  }
  // 3ª declinação neutra em -ως (φῶς, gen. φωτός): tema em -ωτ-.
  if (bareLemma.endsWith('ως')) {
    const s = bareLemma.slice(0, -1);
    return {
      stem: `${s}τ`,
      notes: ['Neutro da 3ª declinação: nominativo curto, genitivo em -τος.'],
      tables: [
        nc(
          [lemma, `${s}τός`, `${s}τί`, lemma, lemma],
          [`${s}τα`, `${s}τῶν`, `${s}σι(ν)`, `${s}τα`, `${s}τα`],
        ),
      ],
    };
  }
  // 3ª declinação, tipo -οῦς (Ἰησοῦς, gen. Ἰησοῦ): tema em -ου.
  if (bareLemma.endsWith('ους')) {
    const s = lemma.slice(0, -3);
    const sBare = withoutAccent(s);
    return {
      stem: `${s}ου`,
      notes,
      tables: [
        nc(
          [`${sBare}οῦς`, `${sBare}οῦ`, `${sBare}οῖ`, `${sBare}οῦν`, `${sBare}οῦ`],
          [`${sBare}οῖ`, `${sBare}ῶν`, `${sBare}οῖς`, `${sBare}οῦς`, `${sBare}οῖ`],
        ),
      ],
    };
  }
  // 3ª declinação em -ις (-σις/-ξις/-ψις → gen. -εως; -ίς oxítono → gen. -ίδος)
  // 3ª declinação em -εύς (βασιλεύς, ἱερεύς, γραμματεύς): gen. -έως.
  if (bareLemma.endsWith('ευς') && bareLemma.length >= 5) {
    const b = withoutAccent(lemma).slice(0, -3);
    return {
      stem: `${b}ευ`,
      notes: ['Masculino da 3ª declinação em -εύς (gen. -έως, tipo βασιλεύς).'],
      tables: [
        nc(
          [`${b}εύς`, `${b}έως`, `${b}εῖ`, `${b}έα`, `${b}εῦ`],
          [`${b}εῖς`, `${b}έων`, `${b}εῦσι(ν)`, `${b}εῖς`, `${b}εῖς`],
        ),
      ],
    };
  }
  if (bareLemma.endsWith('υς') && bareLemma.length >= 4) {
    const base = withoutAccent(lemma.slice(0, -2));
    return {
      stem: `${base}υ`,
      notes: ['3ª declinação em -υς (tema em -υ-, gen. -ύος, tipo ἰχθύς / στάχυς).'],
      tables: [
        nc(
          [lemma, `${base}ύος`, `${base}ύι`, `${base}ύν`, `${base}ύ`],
          [`${base}ύες`, `${base}ύων`, `${base}ύσι(ν)`, `${base}ύας`, `${base}ύες`],
        ),
      ],
    };
  }
  if (bareLemma.endsWith('υ') && bareLemma.length >= 3) {
    const base = withoutAccent(lemma.slice(0, -1));
    return {
      stem: `${base}υ`,
      notes: ['3ª declinação neutra em -υ (tema em -υ-, gen. -υος, tipo δάκρυ / ἄστυ).'],
      tables: [
        nc(
          [lemma, `${base}υος`, `${base}υι`, lemma, lemma],
          [`${base}υα`, `${base}ύων`, `${base}υσι(ν)`, `${base}υα`, `${base}υα`],
        ),
      ],
    };
  }
  if (bareLemma.endsWith('ις') && bareLemma.length >= 4) {
    const isIotaStem = /(σις|ξις|ψις|τις|λις|μις|φις|βρις|υρις)$/.test(bareLemma) && !/ίς$/.test(lemma);
    const s = lemma.slice(0, -2);
    const sBare = withoutAccent(s);
    if (isIotaStem) {
      const artSg = ['ἡ ', 'τῆς ', 'τῇ ', 'τὴν ', ''];
      const artPl = ['αἱ ', 'τῶν ', 'ταῖς ', 'τὰς ', ''];
      return {
        stem: `${sBare}ε`,
        notes: ['Feminino da 3ª declinação em -ις (gen. -εως, tipo πόλις / πίστις; artigo: ἡ / αἱ).'],
        tables: [
          nc(
            [
              lemma,
              recessive(`${sBare}εος`).replace(/ος$/, 'ως'),
              recessive(`${sBare}ει`),
              `${s}ιν`,
              `${s}ι`,
            ].map((f, i) => `${artSg[i]}${f}`),
            [
              recessive(`${sBare}εις`),
              recessive(`${sBare}εον`).replace(/ον$/, 'ων'),
              `${recessive(`${sBare}εσι`)}(ν)`,
              recessive(`${sBare}εις`),
              recessive(`${sBare}εις`),
            ].map((f, i) => `${artPl[i]}${f}`),
          ),
        ],
      };
    }
    return {
      stem: `${sBare}ιδ`,
      notes: ['Feminino da 3ª declinação em -ίς (tema em dental -ιδ-, gen. -ίδος).'],
      tables: [
        nc(
          [lemma, `${sBare}ίδος`, `${sBare}ίδι`, `${sBare}ίδα`, `${sBare}ί`],
          [`${sBare}ίδες`, `${sBare}ίδων`, `${sBare}ίσι(ν)`, `${sBare}ίδας`, `${sBare}ίδες`],
        ),
      ],
    };
  }
  if (bareLemma === 'αιξ') {
    return {
      stem: 'αἰγ',
      notes: ['3ª declinação em gutural: αἴξ, αἰγός (“cabra”).'],
      tables: [
        nc(
          ['αἴξ', 'αἰγός', 'αἰγί', 'αἶγα', 'αἴξ'],
          ['αἶγες', 'αἰγῶν', 'αἰξί(ν)', 'αἶγας', 'αἶγες'],
        ),
      ],
    };
  }
  // 3ª declinação: -ευς, -ων, -ηρ, -ωρ, -ας gen. -ατος, consoantes, -ις/-υς etc.
  const st = stemOverride ?? lemma;
  notes.push(
    stemOverride
      ? `Tema informado: ${st}-.`
      : '3ª declinação: o nominativo não revela o tema. Informe o tema (gen. sg. sem -ος) no campo Tema para gerar as formas exatas.',
  );
  if (!stemOverride) {
    return { stem: st, notes, tables: [] };
  }
  const t = stemOverride;
  return {
    stem: st,
    notes,
    tables: [
      {
        caption: `3ª declinação — tema ${t}-`,
        section: 'Substantivo',
        head: ['', 'singular', 'plural'],
        rows: [
          ['nominativo', lemma, `${t}ες`],
          ['genitivo', `${t}ος`, `${t}ων`],
          ['dativo', `${t}ι`, `${t}σι(ν)`],
          ['acusativo', `${t}α`, `${t}ας`],
          ['vocativo', `${t}`, `${t}ες`],
        ],
        note: 'Neutros: nom./ac./voc. sg. = tema puro; pl. em -α. Ajustes fonéticos (π→ψ, κ→ξ, ντ→ς) seguem o tema real.',
      },
    ],
  };
}

function adjectiveTables(lemma: string): { tables: MorphTable[]; stem: string } {
  // A terminação pode vir acentuada (πτωχός, μακάριος). Compara sem diacríticos e
  // aplica -α pura no feminino singular após ε, ι ou ρ (μακάριος → μακαρία).
  const bare = lemma.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const bareStem = bare.endsWith('ος') ? bare.slice(0, -2) : bare;
  const s = bare.endsWith('ος') ? lemma.slice(0, -2) : lemma;
  const nomSg = lemma.endsWith('ός') ? lemma : `${s}ος`;
  const pureAlpha = /[ειρ]$/.test(bareStem);
  const oxytone = lemma.endsWith('ός');
  const bareCleanStem = s.normalize('NFD').replace(/[\u0300\u0301\u0342]/g, '').normalize('NFC');
  const femLongStem = oxytone ? s : recessive(`${bareCleanStem}η`).slice(0, -1);
  const femSg = oxytone
    ? pureAlpha
      ? [`${s}ά`, `${s}ᾶς`, `${s}ᾷ`, `${s}άν`, `${s}ά`]
      : [`${s}ή`, `${s}ῆς`, `${s}ῇ`, `${s}ήν`, `${s}ή`]
    : pureAlpha
      ? [`${femLongStem}α`, `${femLongStem}ας`, `${femLongStem}ᾳ`, `${femLongStem}αν`, `${femLongStem}α`]
      : [`${femLongStem}η`, `${femLongStem}ης`, `${femLongStem}ῃ`, `${femLongStem}ην`, `${femLongStem}η`];
  const b = withoutAccent(s);
  const A = (f: string, genDat = false, longUltima?: boolean): string =>
    persistentAccent(lemma, f, { genDat, ...(longUltima ? { longUltima } : {}) });
  return {
    stem: s,
    tables: [
      {
        caption: `Adjetivo 2-1-2 — ${lemma} (masc · fem · neutro)`,
        section: 'Adjetivo',
        wordClass: 'adjective',
        head: ['', 'masc sg', 'fem sg', 'neutro sg', 'masc pl', 'fem pl', 'neutro pl'],
        rows: [
          ['nominativo', nomSg, femSg[0], A(`${b}ον`), A(`${b}οι`), A(`${b}αι`), A(`${b}α`)],
          ['genitivo', A(`${b}ου`, true), femSg[1], A(`${b}ου`, true), A(`${b}ων`, true), A(`${b}ων`, true), A(`${b}ων`, true)], // ERR-651: no adjetivo 2-1-2 o gen. fem. pl. acompanha o masculino (ἁγίων, não ἁγιῶν)
          ['dativo', A(`${b}ῳ`, true), femSg[2], A(`${b}ῳ`, true), A(`${b}οις`, true), A(`${b}αις`, true), A(`${b}οις`, true)],
          ['acusativo', A(`${b}ον`), femSg[3], A(`${b}ον`), A(`${b}ους`), A(`${b}ας`, false, true), A(`${b}α`)],
          ['vocativo', A(`${b}ε`), femSg[4], A(`${b}ον`), A(`${b}οι`), A(`${b}αι`), A(`${b}α`)],
        ],
        note: pureAlpha
          ? 'Feminino em -α pura após ε/ι/ρ. Comparativo em -τερος, superlativo em -τατος.'
          : 'Femininos em -α pura após ρ/ε/ι (ex.: ἅγιος → ἁγία). Comparativo em -τερος, superlativo em -τατος.',
      },
    ],
  };
}

// Nomes hebraicos transliterados que o NT não declina (forma única no texto).
// heb = origem hebraica (é ela que dá o sentido — ex. Βηθλεέμ ← בֵּית לֶחֶם).
const INDECLINABLE: Record<string, { gloss: string; heb?: string }> = semProto(INDECLINABLE_JSON) as unknown as Record<string, { gloss: string; heb?: string }>;

// Nomes próprios gregos neutros plurais da 2ª declinação (Ἱεροσόλυμα, Σόδομα, Γόμορρα).
const NEUTER_PL_PROPER: Record<string, { gloss: string; gen: string; dat: string }> = semProto(NEUTER_PL_PROPER_JSON) as unknown as Record<string, { gloss: string; gen: string; dat: string }>;

/** Declinação completa de αὐτός, -ή, -ό (pronome pessoal/intensivo). */
function autosPronounTable(): MorphTable {
  return {
    caption: 'Declinação — αὐτός, αὐτή, αὐτό',
    section: 'Pronome',
    wordClass: 'pronoun',
    head: ['', 'masc. sg.', 'fem. sg.', 'neut. sg.', 'masc. pl.', 'fem. pl.', 'neut. pl.'],
    rows: [
      ['nominativo', 'αὐτός', 'αὐτή', 'αὐτό', 'αὐτοί', 'αὐταί', 'αὐτά'],
      ['genitivo', 'αὐτοῦ', 'αὐτῆς', 'αὐτοῦ', 'αὐτῶν', 'αὐτῶν', 'αὐτῶν'],
      ['dativo', 'αὐτῷ', 'αὐτῇ', 'αὐτῷ', 'αὐτοῖς', 'αὐταῖς', 'αὐτοῖς'],
      ['acusativo', 'αὐτόν', 'αὐτήν', 'αὐτό', 'αὐτούς', 'αὐτάς', 'αὐτά'],
    ],
    note: 'Genitivo αὐτοῦ = “dele/seu”; dativo αὐτῷ = “a ele”. Não é advérbio nem artigo.',
  };
}

const HOUTOS_BARE_FORMS = new Set([
  'ουτος', 'αυτη', 'τουτο', 'τουτου', 'ταυτης', 'τουτω', 'ταυτη', 'τουτον', 'ταυτην',
  'ουτοι', 'αυται', 'ταυτα', 'τουτων', 'τουτοις', 'ταυταις', 'τουτους', 'ταυτας',
]);

function houtosPronounTable(): MorphTable {
  return {
    caption: 'Declinação — οὗτος, αὕτη, τοῦτο',
    section: 'Pronome',
    wordClass: 'pronoun',
    head: ['', 'masc. sg.', 'fem. sg.', 'neut. sg.', 'masc. pl.', 'fem. pl.', 'neut. pl.'],
    rows: [
      ['nominativo', 'οὗτος', 'αὕτη', 'τοῦτο', 'οὗτοι', 'αὗται', 'ταῦτα'],
      ['genitivo', 'τούτου', 'ταύτης', 'τούτου', 'τούτων', 'τούτων', 'τούτων'],
      ['dativo', 'τούτῳ', 'ταύτῃ', 'τούτῳ', 'τούτοις', 'ταύταις', 'τούτοις'],
      ['acusativo', 'τοῦτον', 'ταύτην', 'τοῦτο', 'τούτους', 'ταύτας', 'ταῦτα'],
    ],
    note: 'Pronome demonstrativo próximo (“este, esta, isto”). Não tem vocativo.',
  };
}

const GRC_EXTRA_LEX: Record<string, { kind: GreekKind; lemma: string; note: string; gloss: string }> = semProto(GRC_EXTRA_LEX_JSON) as unknown as Record<string, { kind: GreekKind; lemma: string; note: string; gloss: string }>;

export function analyzeGreekWord(
  rawLemma: string,
  stemOverride?: string,
  opts?: MorphAnalyzeOptions,
): GreekAnalysis {
  // QA1219-A2: acento grave (καθαροὶ, μισθὸς) só existe dentro da frase; isolada
  // a palavra leva agudo, então o lema não pode herdar o grave.
  if (rawLemma && /\u0300/.test(rawLemma.normalize('NFD'))) {
    rawLemma = rawLemma.normalize('NFD').replace(/\u0300/g, '\u0301').normalize('NFC');
  }
  if (rawLemma && /\(ν\)$/.test(rawLemma.trim())) {
    rawLemma = rawLemma.trim().replace(/\(ν\)$/, 'ν');
  }
  const _gBare = (rawLemma || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (GRC_EXTRA_LEX[_gBare]) {
    const info = GRC_EXTRA_LEX[_gBare];
    return {
      lemma: info.lemma,
      kind: info.kind,
      stem: info.lemma,
      tables: [
        {
          caption: `${info.kind === 'proper' ? 'Nome próprio' : 'Advérbio'} — ${info.lemma}`,
          section: info.kind === 'proper' ? 'Nome próprio' : 'Advérbio',
          head: ['forma', 'observação'],
          rows: [[info.lemma, info.gloss]],
          note: info.note,
        },
      ],
      notes: [info.note],
    };
  }
  const GRC_INDECL_PROPER: Record<string, [string, string]> = semProto(GRC_INDECL_PROPER_JSON) as unknown as Record<string, [string, string]>;
  if (GRC_INDECL_PROPER[_gBare]) {
    const [disp, meaning] = GRC_INDECL_PROPER[_gBare];
    return {
      lemma: disp,
      kind: 'proper',
      stem: disp,
      tables: [
        {
          caption: `Nome próprio — ${disp}`,
          section: 'Substantivo',
          wordClass: 'proper',
          head: ['Forma', 'Observação'],
          rows: [[disp, meaning]],
          note: 'Nome próprio de origem hebraica/semítica: invariável nos casos gregos.',
        },
      ],
      notes: ['Nome próprio indeclinável.'],
    };
  }
  const GRC_3RD_IRREG: Record<string, { lemma: string; stem: string; sg: [string, string, string, string, string]; pl: [string, string, string, string, string]; note: string }> = semProto(GRC_3RD_IRREG_JSON) as unknown as Record<string, { lemma: string; stem: string; sg: [string, string, string, string, string]; pl: [string, string, string, string, string]; note: string }>;
  if (GRC_3RD_IRREG[_gBare]) {
    const info = GRC_3RD_IRREG[_gBare];
    return {
      lemma: info.lemma,
      kind: 'noun',
      stem: info.stem,
      tables: [
        {
          caption: `3ª declinação — ${info.lemma} (tema ${info.stem}-)`,
          section: 'Substantivo',
          wordClass: 'noun',
          head: ['Caso', 'Singular', 'Plural'],
          rows: [
            ['Nominativo', info.sg[0], info.pl[0]],
            ['Genitivo', info.sg[1], info.pl[1]],
            ['Dativo', info.sg[2], info.pl[2]],
            ['Acusativo', info.sg[3], info.pl[3]],
            ['Vocativo', info.sg[4], info.pl[4]],
          ],
          note: info.note,
        },
      ],
      notes: [info.note],
    };
  }
  // QA1219-A2: ἐλεήμων é adjetivo de 2 terminações da 3ª declinação (tema
  // ἐλεημον-); sem tabela, ἐλεήμονες caía num verbo inventado (λεήμονω).
  if (_gBare === 'ελεημων' || _gBare === 'ελεημονες') {
    return {
      lemma: 'ἐλεήμων',
      kind: 'adjective',
      stem: 'ἐλεημον',
      tables: [
        {
          caption: '3ª declinação — ἐλεήμων, ἐλεῆμον (tema ἐλεημον-)',
          section: 'Adjetivo',
          wordClass: 'adjective',
          head: ['Caso', 'masc/fem sg', 'neutro sg', 'masc/fem pl', 'neutro pl'],
          rows: [
            ['Nominativo', 'ἐλεήμων', 'ἐλεῆμον', 'ἐλεήμονες', 'ἐλεήμονα'],
            ['Genitivo', 'ἐλεήμονος', 'ἐλεήμονος', 'ἐλεημόνων', 'ἐλεημόνων'],
            ['Dativo', 'ἐλεήμονι', 'ἐλεήμονι', 'ἐλεήμοσι(ν)', 'ἐλεήμοσι(ν)'],
            ['Acusativo', 'ἐλεήμονα', 'ἐλεῆμον', 'ἐλεήμονας', 'ἐλεήμονα'],
            ['Vocativo', 'ἐλεῆμον', 'ἐλεῆμον', 'ἐλεήμονες', 'ἐλεήμονα'],
          ],
          note: 'Adjetivo de duas terminações em -ων, -ον (“misericordioso”).',
        },
      ],
      notes: ['Adjetivo ἐλεήμων, ἐλεῆμον (“misericordioso”), 3ª declinação.'],
    };
  }
  if (_gBare === 'αιων') {
    return {
      lemma: 'αἰών',
      kind: 'noun',
      stem: 'αἰῶν',
      tables: [
        {
          caption: '3ª declinação — αἰών (tema αἰων-)',
          section: 'Substantivo',
          wordClass: 'noun',
          head: ['Caso', 'Singular', 'Plural'],
          rows: [
            ['Nominativo', 'αἰών', 'αἰῶνες'],
            ['Genitivo', 'αἰῶνος', 'αἰώνων'],
            ['Dativo', 'αἰῶνι', 'αἰῶσι(ν)'],
            ['Acusativo', 'αἰῶνα', 'αἰῶνας'],
            ['Vocativo', 'αἰών', 'αἰῶνες'],
          ],
          note: '3ª declinação masculina em nasal -ν (αἰών, αἰῶνος = “era, século, eternidade”).',
        },
      ],
      notes: ['Substantivo masculino da 3ª declinação (tema αἰων-).'],
    };
  }
  if (_gBare === 'αλληλων') {
    return {
      lemma: 'ἀλλήλων',
      kind: 'pronoun',
      stem: 'ἀλλήλ',
      tables: [
        {
          caption: 'Pronome recíproco — ἀλλήλων (“uns aos outros”)',
          section: 'Pronome',
          wordClass: 'pronoun',
          head: ['Caso', 'Masculino pl.', 'Feminino pl.', 'Neutro pl.'],
          rows: [
            ['Genitivo', 'ἀλλήλων', 'ἀλλήλων', 'ἀλλήλων'],
            ['Dativo', 'ἀλλήλοις', 'ἀλλήλαις', 'ἀλλήλοις'],
            ['Acusativo', 'ἀλλήλους', 'ἀλλήλας', 'ἄλληλα'],
          ],
          note: 'Pronome recíproco: ocorre apenas no plural e nos casos oblíquos.',
        },
      ],
      notes: ['ἀλλήλων = uns aos outros (pronome recíproco, só plural).'],
    };
  }
  if (_gBare === 'αλλων') {
    return {
      lemma: 'ἄλλος',
      kind: 'pronoun',
      stem: 'ἄλλ',
      tables: [
        {
          caption: 'Pronome / adjetivo — ἄλλος, ἄλλη, ἄλλο (“outro”)',
          section: 'Pronome',
          wordClass: 'pronoun',
          head: ['Caso', 'Masculino', 'Feminino', 'Neutro'],
          rows: [
            ['Nom. sg.', 'ἄλλος', 'ἄλλη', 'ἄλλο'],
            ['Gen. sg.', 'ἄλλου', 'ἄλλης', 'ἄλλου'],
            ['Dat. sg.', 'ἄλλῳ', 'ἄλλῃ', 'ἄλλῳ'],
            ['Ac. sg.', 'ἄλλον', 'ἄλλην', 'ἄλλο'],
            ['Nom. pl.', 'ἄλλοι', 'ἄλλαι', 'ἄλλα'],
            ['Gen. pl.', 'ἄλλων', 'ἄλλων', 'ἄλλων'],
            ['Dat. pl.', 'ἄλλοις', 'ἄλλαις', 'ἄλλοις'],
            ['Ac. pl.', 'ἄλλους', 'ἄλλας', 'ἄλλα'],
          ],
          note: 'Declinação pronominal (neutro nom./ac. sg. ἄλλο sem -ν). ἄλλων é genitivo plural.',
        },
      ],
      notes: ['ἄλλων é genitivo plural de ἄλλος (“outro”).'],
    };
  }
  if (_gBare === 'ακατασκευαστος') {
    const adj = adjectiveTables('ἀκατασκεύαστος');
    return { lemma: 'ἀκατασκεύαστος', kind: 'adjective', stem: adj.stem, tables: adj.tables, notes: ['Adjetivo composto de 2 terminações (LXX Gn 1:2: “sem forma, informe”).'] };
  }
  return analyzeGreekWordImpl(rawLemma, stemOverride, opts, true);
}

function analyzeGreekWordImpl(
  rawLemma: string,
  stemOverride: string | undefined,
  opts: MorphAnalyzeOptions | undefined,
  allowReverse: boolean,
): GreekAnalysis {
  const lemma = rawLemma.trim();
  if (!lemma) return { lemma, kind: 'unknown', stem: '', tables: [], notes: [] };
  const posHint = opts?.posHint ?? null;

  // GRC-SYS-01/02/03/04/05/06/07/08 — casos pontuais de regressão (auditoria).
  // Resolvidos diretamente antes das heurísticas gerais.
  const GRC_PUNCTUAL: Record<string, { lemma: string; kind: GreekKind; gloss?: string }> = semProto(GRC_PUNCTUAL_JSON) as unknown as Record<string, { lemma: string; kind: GreekKind; gloss?: string }>;
  const punt = GRC_PUNCTUAL[lemma];
  if (punt) {
    return {
      lemma: punt.lemma,
      kind: punt.kind,
      stem: punt.lemma,
      tables: [
        {
          caption: `${GREEK_KIND_LABEL[punt.kind]} — ${lemma}`,
          head: ['forma', 'lema'],
          rows: [[lemma, punt.lemma]],
          note: '',
        },
      ],
      notes: [`${lemma} → lema ${punt.lemma} (${punt.kind}); ${punt.gloss ?? ''}`],
    };
  }

  // Só com a classe do verbete: μέγας, πολύς, ἀληθής, βαθύς, μείζων e os ordinais são adjetivos.
  // μέγας e πολύς não se confundem com outra palavra: valem também sem a classe (busca digitada).
  if (posHint === 'adjective' || /^(μέγας|πολύς)$/.test(lemma.normalize('NFC'))) {
    const adj = adjetivoIrregular(lemma, recessive);
    if (adj) return { lemma, kind: 'adjective', ...adj };
    if (/(^(πρῶτος|δεύτερος|τρίτος|τέταρτος|πέμπτος|ἕκτος|ἕβδομος|ὄγδοος|ἔνατος|δέκατος)|δέκατος|στός)$/.test(lemma.normalize('NFC'))) {
      const { tables: at, stem } = adjectiveTables(lemma);
      return { lemma, kind: 'adjective', stem, tables: at, notes: ['Numeral ordinal: declina como adjetivo.'] };
    }
  }
  // ὀστέον contrai: ὀστοῦν no singular, mas o texto usa as duas formas.
  if (/^(ὀστέον|ὀστοῦν)$/.test(lemma.normalize('NFC'))) {
    return {
      lemma,
      kind: 'noun',
      stem: 'ὀστε',
      tables: [
        {
          caption: 'Declinação — ὀστέον / ὀστοῦν (2ª declinação · neutro contrato)',
          section: 'Substantivo',
          wordClass: 'noun',
          head: ['', 'singular', 'plural'],
          rows: [
            ['nominativo', 'ὀστέον / ὀστοῦν', 'ὀστέα / ὀστᾶ'],
            ['genitivo', 'ὀστέου / ὀστοῦ', 'ὀστέων / ὀστῶν'],
            ['dativo', 'ὀστέῳ / ὀστῷ', 'ὀστέοις / ὀστοῖς'],
            ['acusativo', 'ὀστέον / ὀστοῦν', 'ὀστέα / ὀστᾶ'],
          ],
        },
      ],
      notes: ['Contrato: -έον → -οῦν, -έα → -ᾶ.'],
    };
  }

  // Palavras de classe fechada (artigos, pronomes, preposições, conjunções,
  // partículas, numerais): não devem ser declinadas como substantivos comuns.
  const bareGrc = lemma
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (/^(πας|πασα|παν|πασαν|παντα|παντες|παντων|πασι|πασης|παση|πασας)$/.test(bareGrc)) {
    return {
      lemma: 'πᾶς',
      kind: 'adjective',
      stem: 'παντ',
      tables: [
        {
          caption: 'Adjetivo irregular — πᾶς, πᾶσα, πᾶν (todo, toda, tudo)',
          section: 'Adjetivo',
          wordClass: 'adjective',
          head: ['', 'masc sg', 'fem sg', 'neutro sg', 'masc pl', 'fem pl', 'neutro pl'],
          rows: [
            ['nominativo', 'πᾶς', 'πᾶσα', 'πᾶν', 'πάντες', 'πᾶσαι', 'πάντα'],
            ['genitivo', 'παντός', 'πάσης', 'παντός', 'πάντων', 'πασῶν', 'πάντων'],
            ['dativo', 'παντί', 'πάσῃ', 'παντί', 'πᾶσι(ν)', 'πάσαις', 'πᾶσι(ν)'],
            ['acusativo', 'πάντα', 'πᾶσαν', 'πᾶν', 'πάντας', 'πάσας', 'πάντα'],
          ],
          note: 'Adjetivo de 3ª e 1ª declinações (tema παντ- / πασ-). Significado: todo, cada, inteiro.',
        },
      ],
      notes: ['Adjetivo irregular πᾶς, πᾶσα, πᾶν (“todo, toda, tudo”).'],
    };
  }
  if (/^(ουδεις|ουδεμια|ουδεν|ουθεν|ουδενος|ουδεμιας|ουδενι|ουδενα|ουδεμιαν)$/.test(bareGrc)) {
    return {
      lemma: 'οὐδείς',
      kind: 'adjective',
      stem: 'οὐδεν',
      tables: [
        {
          caption: 'Pronome negativo — οὐδείς, οὐδεμία, οὐδέν (ninguém, nenhum, nada)',
          section: 'Pronome',
          wordClass: 'pronoun',
          head: ['', 'masc sg', 'fem sg', 'neutro sg'],
          rows: [
            ['nominativo', 'οὐδείς', 'οὐδεμία', 'οὐδέν'],
            ['genitivo', 'οὐδενός', 'οὐδεμιᾶς', 'οὐδενός'],
            ['dativo', 'οὐδενί', 'οὐδεμιᾷ', 'οὐδενί'],
            ['acusativo', 'οὐδένα', 'οὐδεμίαν', 'οὐδέν'],
          ],
          note: 'Declina-se como εἷς, μία, ἕν (um/nenhum). O neutro οὐδέν/οὐθέν significa “nada”.',
        },
      ],
      notes: ['Pronome/adjetivo negativo οὐδείς, οὐδεμία, οὐδέν (“ninguém, nenhum, nada”).'],
    };
  }
  // Superfícies flexionadas de substantivos/adjetivos frequentes: sem isto a
  // palavra clicada permanecia como lema (ἀρχῇ → *ἀρχη sem acento/iota).
  // A forma com iota subscrito (ἀρχῇ) tem a MESMA chave "pelada" de ἀρχή:
  // só a comparação com acento distingue as duas e permite lematizar.
  const EXACT_SURFACE_LEMMA: Record<string, string> = semProto(EXACT_SURFACE_LEMMA_JSON) as unknown as Record<string, string>;
  const exactNoun = EXACT_SURFACE_LEMMA[lemma.normalize('NFC').toLowerCase()];
  const nomeDaForma = opts?.posHint === 'verb' ? undefined : NOME_DA_FORMA[bareGrc];
  const surfaceNoun = exactNoun ?? GRC_SURFACE_LEMMA[bareGrc] ?? nomeDaForma;
  const surfaceNounBare = surfaceNoun
    ? surfaceNoun.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    : '';
  if (surfaceNoun && surfaceNoun !== lemma && (exactNoun || nomeDaForma || surfaceNounBare !== bareGrc)) {
    const base = analyzeGreekWordImpl(surfaceNoun, stemOverride, opts, false);
    if (base && base.tables.length) {
      return { ...base, notes: [`Forma flexionada de ${surfaceNoun}.`, ...base.notes] };
    }
  }
  // ERR-554: demonstrativo οὗτος, αὕτη, τοῦτο com paradigma completo (m/f/n, sg/pl).
  const hasRoughBreathing = lemma.normalize('NFD').includes('\u0314');
  if (HOUTOS_BARE_FORMS.has(bareGrc) && (bareGrc !== 'αυτη' || hasRoughBreathing)) {
    return {
      lemma: 'οὗτος',
      kind: 'pronoun',
      stem: 'τουτ-',
      tables: [houtosPronounTable()],
      notes: ['Pronome demonstrativo οὗτος, αὕτη, τοῦτο (“este, esta, isto”) — declinação completa.'],
    };
  }
  // Pronome αὐτός: a superfície αὐτοῦ chega com o artigo/pronome já marcado
  // como classe fechada, então o reverso nunca era alcançado e a tela mostrava
  // a tabela genérica de pronomes pessoais em vez da declinação completa.
  if (/^αυτ/.test(bareGrc) || GRC_SURFACE_LEMMA[bareGrc] === 'αὐτός') {
    return {
      lemma: 'αὐτός',
      kind: 'pronoun',
      stem: 'αὐτ-',
      tables: [autosPronounTable()],
      notes: ['Pronome pessoal/intensivo αὐτός, αὐτή, αὐτό — declinação completa.'],
    };
  }
  if (
    closedClassOf('grc', lemma) ||
    /^(ουκ|ουχ|αλλα|ινα|εαν|ωστε|καθως|αρα|αντι|υπερ)$/.test(bareGrc)
  ) {
    return {
      lemma,
      kind: 'unknown',
      stem: '',
      tables: [],
      notes: ['Palavra de classe fechada (veja a tabela da classe).'],
    };
  }
  const npProper = NEUTER_PL_PROPER[lemma.normalize('NFC').toLowerCase()];
  if (npProper) {
    return {
      lemma,
      kind: 'proper',
      stem: lemma,
      tables: [
        {
          caption: `Nome próprio — ${lemma}`,
          section: 'Nome próprio',
          wordClass: 'proper',
          head: ['', 'plural'],
          rows: [
            ['nominativo', lemma],
            ['genitivo', npProper.gen],
            ['dativo', npProper.dat],
            ['acusativo', lemma],
            ['vocativo', lemma],
          ],
          note: `${npProper.gloss} — neutro plural da 2ª declinação (sem singular).`,
        },
      ],
      notes: ['Nome próprio declinado no neutro plural da 2ª declinação.'],
    };
  }
  // Indeclináveis bíblicos (transliterações hebraicas): não declinam — antes
  // caíam no modelo de "tema TEMA" da 3ª declinação. Só significado.
  const indec = INDECLINABLE[lemma];
  if (indec) {
    return {
      lemma,
      kind: 'proper',
      stem: lemma,
      tables: [
        {
          caption: `Nome próprio — ${lemma}`,
          head: ['campo', 'valor'],
          rows: [
            ['forma no texto', lemma],
            ['significado', indec.gloss],
            ...(indec.heb ? [['origem hebraica', indec.heb] as string[]] : []),
            ['flexão', 'invariável — não declina'],
          ],
          note: 'Nome próprio indeclinável: sem casos nem número.',
        },
      ],
      notes: ['Nome próprio bíblico: mostra no máximo o significado.'],
    };
  }
  // 3ª sg presente dos contratos (ἀγαπᾷ ← ἀγαπάω, ποιεῖ ← ποιέω, δηλοῖ ← δηλόω):
  // antes dava "classe não identificada". Reconstrói o lema e mostra o paradigma.
  // (-ᾷ: o α some junto; -εῖ/-οῖ: a vogal temática fica, só perde o acento.)
  const c3kind =
    lemma.endsWith('ᾷ') || lemma.endsWith('ᾶ')
      ? 'a'
      : lemma.endsWith('εῖ')
        ? 'e'
        : lemma.endsWith('οῖ')
          ? 'o'
          : null;
  if (c3kind) {
    const ACC: Record<string, string> = { α: 'ά', ε: 'έ', ο: 'ό' };
    let rec: string;
    if (c3kind === 'a') {
      rec = `${lemma.slice(0, -1)}άω`;
    } else {
      const bareS = lemma
        .slice(0, -1);
      const last = bareS.slice(-1);
      rec = `${bareS.slice(0, -1)}${ACC[last] ?? last}ω`;
    }
    // κρινεῖ, μενεῖ, ἀποκτενεῖ: futuro contrato de verbo em líquida, não presente de *κρινέω.
    const liquida: Record<string, string> = { κρινέω: 'κρίνω', κατακρινέω: 'κατακρίνω', ἀποκτενέω: 'ἀποκτείνω', μενέω: 'μένω', ἀποστελέω: 'ἀποστέλλω', βαλέω: 'βάλλω', ἐρέω: 'λέγω' };
    if (liquida[rec]) {
      const v = analyzeGreekWordImpl(liquida[rec], stemOverride, opts, false);
      if (v?.tables.length) return { ...v, notes: [`Forma verbal flexionada de ${liquida[rec]}.`, ...v.notes] };
    }
    const base = stripOmega(rec);
    const cv = detectContract(rec);
    const { tables, notes } = regularVerbTables(rec, base, cv, false);
    return {
      lemma: rec,
      kind: 'verb-contract',
      stem: base,
      tables,
      notes: [`${lemma} é forma de 3ª sg no texto; paradigma do lema ${rec}.`, ...notes],
    };
  }
  if (/^(ζάω|ἀναζάω|συζάω)$/.test(lemma.normalize('NFC'))) return verboZao(lemma.normalize('NFC'));
  // Verbos em -μι e compostos (ἀφίημι, ἀνίστημι) vêm da tabela de temas.
  const mi = verboEmMi(lemma, recessive);
  if (mi) {
    return {
      lemma,
      kind: 'verb-irregular',
      stem: lemma.replace(/(μι|μαι)$/, ''),
      tables: [...mi.tables, ...participiosDeclinados(lemma, mi.tables, recessive)],
      notes: mi.notes,
    };
  }
  const deEimi = compostoDeEimi(lemma, IRREGULARS['εἰμί'].tables, recessive);
  if (deEimi) return { lemma, kind: 'verb-irregular', stem: 'ἐσ', tables: deEimi, notes: ['Composto de εἰμί: conjuga como εἰμί, com o preverbo na frente.'] };
  if (IRREGULARS[lemma]) {
    const irr = IRREGULARS[lemma];
    return {
      lemma,
      kind: 'verb-irregular',
      // ERR-373: o tema dos verbos em -μι alterna (δο-/δω-), não é o lema inteiro.
      stem: ({ εἰμί: 'ἐσ', δίδωμι: 'δο-/δω', τίθημι: 'θε-/θη', ἵστημι: 'στα-/στη', ἵημι: 'ἑ-/ἡ', δείκνυμι: 'δεικ', ἀπόλλυμι: 'ὀλ', φημί: 'φα-/φη', εἶμι: 'ἰ-/εἰ', οἶδα: 'εἰδ-/οἰδ' } as Record<string, string>)[lemma] ?? lemma,
      tables: lemma === 'οἶδα' ? [...irr.tables, ...participiosDeclinados(lemma, irr.tables, recessive)] : irr.tables,
      notes: [...irr.notes, `Significado base: ${irr.label}.`],
    };
  }
  const deponent = lemma.endsWith('ομαι') || lemma.endsWith('αμαι');
  const base = deponent ? lemma.slice(0, -4) : stripOmega(lemma);
  if (lemma.endsWith('ω') || deponent || lemma.endsWith('μι')) {
    if (lemma.endsWith('μι') && !deponent) {
      return {
        lemma,
        kind: 'verb-irregular',
        stem: base,
        tables: [],
        notes: [
          'Verbo em -μι fora da lista de irregulares frequentes: veja o Wiktionary para a tabela completa; o padrão segue reduplicação + alternância de tema.',
        ],
      };
    }
    const cv = detectContract(lemma);
    const { tables: tv, notes } = regularVerbTables(lemma, base, cv, deponent);
    const tables = [...tv, ...participiosDeclinados(lemma, tv, recessive)];
    return {
      lemma,
      kind: cv ? 'verb-contract' : deponent ? 'verb-deponent' : 'verb-regular',
      stem: base,
      tables,
      notes,
    };
  }
  if (allowReverse) {
    const surfaceLemma = GRC_SURFACE_LEMMA[bareGrc];
    if (!surfaceLemma) {
      // Prefixos preposicionais sobre formas verbais conhecidas (ex.: ἐξῆλθεν -> ἐξ + ἦλθεν -> ἔρχομαι)
      for (const pref of GRC_PREFS) {
        // ἀπαρχή é palavra própria, não ἀπ- + ἀρχή: nome com classe do verbete não se parte.
        if (opts?.posHint === 'noun') break;
        if (bareGrc.startsWith(pref) && bareGrc.length - pref.length >= 4) {
          const rest = bareGrc.slice(pref.length);
          const hit = GRC_SURFACE_LEMMA[rest];
          if (hit) {
            const base = analyzeGreekWordImpl(hit, stemOverride, opts, false);
            if (base && base.tables.length) {
              return { ...base, notes: [`Forma composta (${pref}- + ${rest}) de ${hit}.`, ...base.notes] };
            }
          }
        }
      }
      // Perfeito médio-passivo reduplicado (ex.: τετέλεσται -> τελέω, γέγραπται -> γράφω, πεπλήρωται -> πληρόω)
      if (GRC_PERFEITOS[bareGrc]) {
        const base = analyzeGreekWordImpl(GRC_PERFEITOS[bareGrc], stemOverride, opts, false);
        if (base && base.tables.length) {
          return { ...base, notes: [`Forma verbal flexionada de ${GRC_PERFEITOS[bareGrc]}.`, ...base.notes] };
        }
      }
      if (/^([βγδζθκλμνπρστφχψ])ε\1/.test(bareGrc) && /(σται|πται|κται|ται)$/.test(bareGrc) && bareGrc.length >= 7) {
        const stripped = bareGrc.slice(2).replace(/(σται|πται|κται|ται)$/, '');
        for (const end of ['έω', 'όω', 'άω', 'ω']) {
          const cand = stripped + end;
          const base = analyzeGreekWordImpl(cand, stemOverride, opts, false);
          if (base && base.tables.length && base.kind.startsWith('verb')) {
            return { ...base, notes: [`Perfeito médio-passivo reduplicado de ${cand}.`, ...base.notes] };
          }
        }
      }
    }
    if (surfaceLemma) {
      const base = analyzeGreekWordImpl(surfaceLemma, stemOverride, opts, false);
      if (base && base.tables.length) {
        return { ...base, notes: [`Forma flexionada de ${surfaceLemma}.`, ...base.notes] };
      }
    }
    const idxHits = greekLemmaOfForm(lemma);
    for (const hit of idxHits) {
      if (hit !== lemma) {
        const base = analyzeGreekWordImpl(hit, stemOverride, opts, false);
        if (base && base.tables.length) {
          return { ...base, notes: [`Forma flexionada de ${hit}.`, ...base.notes] };
        }
      }
    }
  }
  // Aoristo passivo em -θη/-θησαν com aumento inicial (ε-/η-): não classificar como 1ª declinação fem.
  if (!posHint && /^[εη].+(θη|θην|θης|θημεν|θητε|θησαν)$/.test(bareGrc) && bareGrc.length >= 6) {
    const stemRaw = bareGrc.slice(1).replace(/(θη|θην|θης|θημεν|θητε|θησαν)$/, '');
    const cand = stemRaw.endsWith('ω') ? `${stemRaw.slice(0, -1)}όω` : stemRaw.endsWith('σ') ? `${stemRaw.slice(0, -1)}ζω` : `${stemRaw}ω`;
    const base = analyzeGreekWordImpl(cand, stemOverride, { ...opts, posHint: 'verb' }, false);
    if (base && base.kind.startsWith('verb') && base.tables.length) {
      return { ...base, notes: [`Aoristo passivo em -θη derivado de ${cand}.`, ...base.notes] };
    }
  }
  // Particípio médio-passivo em -μενος/-μενη/-μενον: não cair em substantivo de 2ª declinação
  if (!posHint && /(μενος|μενη|μενον|μενοι|μεναι|μενα)$/.test(bareGrc) && bareGrc.length >= 8) {
    const stemRaw = bareGrc.replace(/(ομενος|ομενη|ομενον|αμενος|αμενη|αμενον|μενος|μενη|μενον|μενοι|μεναι|μενα)$/, '');
    if (stemRaw.length >= 3) {
      const cand = `${stemRaw}ω`;
      const base = analyzeGreekWordImpl(cand, stemOverride, { ...opts, posHint: 'verb' }, false);
      if (base && base.kind.startsWith('verb') && base.tables.length) {
        return { ...base, notes: [`Particípio médio-passivo (-μενος) de ${cand}.`, ...base.notes] };
      }
    }
  }
  if (bareGrc.endsWith('ος') && (lemma.length <= 12 || posHint === 'noun')) {
    if (posHint === 'adjective') {
      const { tables: at, stem } = adjectiveTables(lemma);
      return {
        lemma,
        kind: 'adjective',
        stem,
        tables: at,
        notes: ['Adjetivo de 2ª/1ª declinação (modelo 2-1-2).'],
      };
    }
    if (posHint === 'noun') {
      const { tables: nt, stem, notes } = nounTables(lemma);
      return { lemma, kind: 'noun', stem, tables: nt, notes };
    }
    // ἅγιος-style pode ser adjetivo; mostra substantivo + adjetivo 2-1-2
    const { tables: nt, stem } = nounTables(lemma);
    const { tables: at } = adjectiveTables(lemma);
    return {
      lemma,
      kind: 'noun',
      stem,
      tables: [...nt, ...at],
      notes: ['-ος pode ser substantivo masculino ou adjetivo. Acima: as duas leituras.'],
    };
  }
  if (
    /[αη]ς$|[αη]$|ον$|ως$|ευς$|ους$|ων$|ηρ$|ωρ$|ις$|υς$|υ$|ξ$|[βγδθκλμνπρστφχψ]ς?$|[βγδθκλμνπρστφχψ]$/.test(
      bareGrc,
    )
  ) {
    const { tables, notes, stem } = nounTables(lemma, stemOverride);
    return { lemma, kind: 'noun', stem, tables, notes };
  }
  return {
    lemma,
    kind: 'unknown',
    stem: lemma,
    tables: [],
    notes: [
      'Classe não identificada automaticamente. Confira o lema no dicionário da aba Leitura.',
    ],
  };
}

const GRC_INDEXED_VERBS = [
  ...Object.keys(IRREGULARS),
  ...Object.keys(GRC_PRINCIPAL_PARTS),
  ...GRC_INDEXED_VERBS_JSON,
];

const greekIdx = lazyLemmaIndex(GRC_INDEXED_VERBS, (l) => {
  const a = analyzeGreekWordImpl(l, undefined, undefined, false);
  return { lemma: a.lemma, kind: a.kind, tables: a.tables };
});

const isGrcVerb = (k: string) =>
  k === 'verb-regular' || k === 'verb-contract' || k === 'verb-deponent' || k === 'verb-irregular';

export function greekLemmaOfForm(form: string): string[] {
  const out: string[] = [];
  const push = (l?: string) => {
    if (l && !out.includes(l)) out.push(l);
  };
  const bare = form;
  push(GRC_SURFACE_LEMMA[bare]);
  for (const l of lemmaOfForm(greekIdx(), (c) => {
    const a = analyzeGreekWordImpl(c, undefined, undefined, false);
    return { lemma: a.lemma, kind: a.kind, tables: a.tables };
  }, isGrcVerb, [form])) {
    push(l);
  }
  // Sufixos finitos de presente/imperativo frequentes (χαίρετε → χαίρω, λύομεν → λύω) apenas como fallback
  if (out.length === 0) {
    const low = form.normalize('NFC').toLowerCase();
    const finM = low.match(/^(.+?)(ομεν|ετε|ουσι|ουσιν|εις|ει)$/);
    if (finM && finM[1].length >= 2) {
      push(`${finM[1]}ω`);
    }
    const mpM = low.match(/^(.+?)(ομαι|εται|ομεθα|εσθε|ονται)$/);
    if (mpM && mpM[1].length >= 2) {
      push(`${mpM[1]}ομαι`);
    }
  }
  return out;
}

export const GREEK_KIND_LABEL: Record<GreekKind, string> = semProto(GREEK_KIND_LABEL_JSON) as unknown as Record<GreekKind, string>;

/** Contrai o -ε final do imperativo não contraído com acento já posto. */
function imperativoContrato(naoContraido: string, fallback: string): string {
  const m = naoContraido.normalize('NFD').match(/^(.*?)([αεο])(\u0301|\u0342)?ε$/);
  if (!m || m[3]) return recessive(fallback);
  const fim = m[2] === 'α' ? 'α' : m[2] === 'ε' ? 'ει' : 'ου';
  return `${m[1]}${fim}`.normalize('NFC');
}
