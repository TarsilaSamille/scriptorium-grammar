// Motor local de morfologia do grego koiné (offline-first).
// Paradigmas regulares segundo Smyth; verbos irregulares com tabelas próprias.
// Fonte de referência/enriquecimento ao vivo: Wiktionary (sem chave).
// Roadmap: heb/ (7 binyanim) e de/ seguem a mesma interface MorphTable[].

import type { MorphTable } from '../morph-common';
import type { MorphAnalyzeOptions } from '../adapters';
import { closedClassOf } from '../closedClassDetect';
import { lazyLemmaIndex, lemmaOfForm } from '../fullIndex';
import {
  augmentWithPreverb,
  buildPrincipalPartTables,
  GRC_PRINCIPAL_PARTS,
  reduplicateWithPreverb,
  resolvePrincipalParts,
} from './grcPrincipalParts';
import { wiktionaryUrl as wikiUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

/** Superfícies flexionadas frequentes fora de João 1 (ex.: Mateus 5). */
const GRC_SURFACE_LEMMA: Record<string, string> = {
  μακαριοι: 'μακάριος',
  // QA1219-A1/A2/A4: particípios e casos oblíquos de Mateus 5 que caíam em
  // lema inventado (δεδιωγω, ψευδοω, δικαιοσύνος, προφήτος, πραειδ-).
  πενθουντες: 'πενθέω',
  καθισαντος: 'καθίζω',
  δεδιωγμενοι: 'διώκω',
  ψευδομενοι: 'ψεύδομαι',
  ελεημονες: 'ἐλεήμων',
  γην: 'γῆ',
  δικαιοσυνην: 'δικαιοσύνη',
  δικαιοσυνης: 'δικαιοσύνη',
  προφητας: 'προφήτης',
  προφηται: 'προφήτης',
  πραεις: 'πραΰς',
  υιοι: 'υἱός',
  μαθηται: 'μαθητής',
  ειρηνοποιοι: 'εἰρηνοποιός',
  καθαροι: 'καθαρός',
  πονηρον: 'πονηρός',
  εσταυρωθη: 'σταυρόω',
  ηγερθη: 'ἐγείρω',
  απεκριθη: 'ἀποκρίνομαι',
  εβαπτισθη: 'βαπτίζω',
  δυναμενος: 'δύναμαι',
  γεγραμμενον: 'γράφω',
  γεγραμμενος: 'γράφω',
  προσευξαμενος: 'προσεύχομαι',
  ων: 'εἰμί',
  εστιν: 'εἰμί',
  // ERR-76: genitivo de θεός/κόσμος (3ª declinação corrompida).
  θεου: 'θεός',
  κοσμου: 'κόσμος',
  ειδως: 'οἶδα',
  δοθησεται: 'δίδωμι',
  λημφθησεται: 'λαμβάνω',
  ειπον: 'λέγω',
  ειπεν: 'λέγω',
  ειπε: 'λέγω',
  ηλθον: 'ἔρχομαι',
  ηλθεν: 'ἔρχομαι',
  ηλθε: 'ἔρχομαι',
  ειδον: 'ὁράω',
  ειδεν: 'ὁράω',
  ελαβον: 'λαμβάνω',
  ελαβεν: 'λαμβάνω',
  ευρον: 'εὑρίσκω',
  ευρεν: 'εὑρίσκω',
  εβαλον: 'βάλλω',
  εβαλεν: 'βάλλω',
  επεσον: 'πίπτω',
  επεσεν: 'πίπτω',
  εφαγον: 'ἐσθίω',
  εφαγεν: 'ἐσθίω',
  επιον: 'πίνω',
  εγνων: 'γινώσκω',
  εγνω: 'γινώσκω',
  εστην: 'ἵστημι',
  εστη: 'ἵστημι',
  εδωκα: 'δίδωμι',
  εδωκεν: 'δίδωμι',
  πτωχοι: 'πτωχός',
  παρακληθησονται: 'παρακαλέω',
  απεσταλμενος: 'ἀποστέλλω',
  εγενετο: 'γίνομαι',
  γενεσθαι: 'γίνομαι',
  γενναω: 'γεννάω',
  γεννω: 'γεννάω',
  γεννας: 'γεννάω',
  γεννα: 'γεννάω',
  γεννουμεν: 'γεννάω',
  γεννατε: 'γεννάω',
  γεννωσι: 'γεννάω',
  φωτος: 'φῶς',
  αληθινον: 'ἀληθινός',
  αυτου: 'αὐτός',
  αρχη: 'ἀρχή',
  αρχης: 'ἀρχή',
  αρχην: 'ἀρχή',
  αρχαι: 'ἀρχή',
  αρχαις: 'ἀρχή',
  αρχας: 'ἀρχή',
  ιωαννης: 'Ἰωάννης',
  ιδων: 'ὁράω',
  ανεβη: 'ἀναβαίνω',
  χαιρετε: 'χαίρω',
  πνευματι: 'πνεῦμα',
  πνευματος: 'πνεῦμα',
  αγαπην: 'ἀγάπη',
  πασαν: 'πᾶς',
  πασα: 'πᾶς',
  παν: 'πᾶς',
  παντα: 'πᾶς',
  παντες: 'πᾶς',
  παντων: 'πᾶς',
  πασι: 'πᾶς',
  πασης: 'πᾶς',
  πασας: 'πᾶς',
  ουδεις: 'οὐδείς',
  ουδεμια: 'οὐδείς',
  ουδεν: 'οὐδείς',
  ουθεν: 'οὐδείς',
  ουδενος: 'οὐδείς',
  ουδεμιας: 'οὐδείς',
  ουδενι: 'οὐδείς',
  ουδενα: 'οὐδείς',
  ουδεμιαν: 'οὐδείς',
  // ERR-120/131/140: acusativo masculino, neutros plurais e 3ª declinação.
  ουρανον: 'οὐρανός',
  ουρανου: 'οὐρανός',
  ουρανω: 'οὐρανός',
  ουρανοι: 'οὐρανός',
  ουρανους: 'οὐρανός',
  ουρανων: 'οὐρανός',
  λογον: 'λόγος',
  θεον: 'θεός',
  κοσμον: 'κόσμος',
  ανθρωπον: 'ἄνθρωπος',
  ανθρωπου: 'ἄνθρωπος',
  ανθρωποι: 'ἄνθρωπος',
  ανθρωπων: 'ἄνθρωπος',
  ανθρωποις: 'ἄνθρωπος',
  ανθρωπους: 'ἄνθρωπος',
  κυριον: 'κύριος',
  υιον: 'υἱός',
  αρτον: 'ἄρτος',
  οικον: 'οἶκος',
  λαον: 'λαός',
  οχλον: 'ὄχλος',
  ηλιον: 'ἥλιος',
  νομον: 'νόμος',
  θανατον: 'θάνατος',
  αδελφον: 'ἀδελφός',
  τεκνα: 'τέκνον',
  τεκνων: 'τέκνον',
  τεκνοις: 'τέκνον',
  τεκνου: 'τέκνον',
  τεκνω: 'τέκνον',
  δωρα: 'δῶρον',
  ονοματος: 'ὄνομα',
  ονοματι: 'ὄνομα',
  ονοματα: 'ὄνομα',
  πολεως: 'πόλις',
  πολει: 'πόλις',
  πολιν: 'πόλις',
  πολεις: 'πόλις',
  πολεων: 'πόλις',
  βασιλεως: 'βασιλεύς',
  βασιλει: 'βασιλεύς',
  βασιλεα: 'βασιλεύς',
  βασιλεις: 'βασιλεύς',
  βασιλεων: 'βασιλεύς',
  βασιλειας: 'βασιλεία',
  βασιλειαν: 'βασιλεία',
  σκοτους: 'σκότος',
  σκοτει: 'σκότος',
  μακαριου: 'μακάριος',
  μακαριον: 'μακάριος',
  μακαριων: 'μακάριος',
};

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
  const long = LENGTHEN[low] ?? low;
  const upper = s.base !== low;
  const nb = (upper ? long.toUpperCase() : long) + breathingOf(s.marks);
  return (nb + s.rest).normalize('NFC');
}

/** Aumento: ἐ- antes de consoante; alongamento antes de vogal (ἀκούω → ἤκουον). */
export function augment(stem: string): string {
  if (splitInitial(stem)) return lengthenedInitial(stem);
  return 'ἐ' + stem;
}

/** Reduplicação do perfeito: consoante + ε; vogal inicial alonga (Smyth 443). */
function reduplicate(stem: string): string {
  if (splitInitial(stem)) return lengthenedInitial(stem);
  const c = stem[0] ?? '';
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

const CONTRACT_TABLES: Record<Exclude<Contract, null>, ContractTables> = {
  α: {
    presIndAct: ['ῶ', 'ᾷς', 'ᾷ', 'ῶμεν', 'ᾶτε', 'ῶσι(ν)'],
    presIndMp: ['ῶμαι', 'ᾷ', 'ᾶται', 'ώμεθα', 'ᾶσθε', 'ῶνται'],
    // 3ª sg sem ν móvel: a terminação -α não admite o ν (ἠγάπα, não ἠγάπα(ν)).
    impfIndAct: ['ων', 'ας', 'α', 'ῶμεν', 'ᾶτε', 'ων'],
    impfIndMp: ['ώμην', 'ῶ', 'ᾶτο', 'ώμεθα', 'ᾶσθε', 'ῶντο'],
    subjAct: ['ῶ', 'ᾷς', 'ᾷ', 'ῶμεν', 'ᾶτε', 'ῶσι(ν)'],
    subjMp: ['ῶμαι', 'ᾷ', 'ᾶται', 'ώμεθα', 'ᾶσθε', 'ῶνται'],
    optAct: ['ῴην', 'ῴης', 'ῴη', 'ῴημεν', 'ῴητε', 'ῴησαν'],
    optMp: ['ῴμην', 'ῷο', 'ῷτο', 'ῴμεθα', 'ῷσθε', 'ῷντο'],
    imperAct: ['α', 'άτω', 'ᾶτε', 'ώντων'],
    imperMp: ['ῶ', 'άσθω', 'ᾶσθε', 'άσθων'],
    infAct: 'ᾶν',
    infMp: 'ᾶσθαι',
    partAct: 'ῶν',
    partMp: 'ώμενος',
  },
  ε: {
    presIndAct: ['ῶ', 'εῖς', 'εῖ', 'οῦμεν', 'εῖτε', 'οῦσι(ν)'],
    presIndMp: ['οῦμαι', 'ῇ', 'εῖται', 'ούμεθα', 'εῖσθε', 'οῦνται'],
    impfIndAct: ['ουν', 'εις', 'ει(ν)', 'οῦμεν', 'εῖτε', 'ουν'],
    impfIndMp: ['ούμην', 'οῦ', 'εῖτο', 'ούμεθα', 'εῖσθε', 'οῦντο'],
    subjAct: ['ῶ', 'ῇς', 'ῇ', 'ῶμεν', 'ῆτε', 'ῶσι(ν)'],
    subjMp: ['ῶμαι', 'ῇ', 'ῆται', 'ώμεθα', 'ῆσθε', 'ῶνται'],
    optAct: ['οίην', 'οίης', 'οίη', 'οίημεν', 'οίητε', 'οίησαν'],
    optMp: ['οίμην', 'οῖο', 'οῖτο', 'οίμεθα', 'οῖσθε', 'οῖντο'],
    imperAct: ['ει', 'είτω', 'εῖτε', 'ούντων'],
    imperMp: ['οῦ', 'είσθω', 'εῖσθε', 'είσθων'],
    infAct: 'εῖν',
    infMp: 'εῖσθαι',
    partAct: 'ῶν',
    partMp: 'ούμενος',
  },
  ο: {
    presIndAct: ['ῶ', 'οῖς', 'οῖ', 'οῦμεν', 'οῦτε', 'οῦσι(ν)'],
    presIndMp: ['οῦμαι', 'οῖ', 'οῦται', 'ούμεθα', 'οῦσθε', 'οῦνται'],
    impfIndAct: ['ουν', 'ους', 'ου(ν)', 'οῦμεν', 'οῦτε', 'ουν'],
    impfIndMp: ['ούμην', 'οῦ', 'οῦτο', 'ούμεθα', 'οῦσθε', 'οῦντο'],
    subjAct: ['ῶ', 'οῖς', 'οῖ', 'ῶμεν', 'ῶτε', 'ῶσι(ν)'],
    subjMp: ['ῶμαι', 'οῖ', 'ῶται', 'ώμεθα', 'ῶσθε', 'ῶνται'],
    optAct: ['οίην', 'οίης', 'οίη', 'οίημεν', 'οίητε', 'οίησαν'],
    optMp: ['οίμην', 'οῖο', 'οῖτο', 'οίμεθα', 'οῖσθε', 'οῖντο'],
    imperAct: ['ου', 'ούτω', 'οῦτε', 'ούντων'],
    imperMp: ['οῦ', 'ούσθω', 'οῦσθε', 'ούσθων'],
    infAct: 'οῦν',
    infMp: 'οῦσθαι',
    partAct: 'ῶν',
    partMp: 'ούμενος',
  },
};

/** Tema sigmatico dos contratos: α→η, ε→η, ο→ω (ἀγαπάω → ἀγαπήσω). */
function sigmaticStem(plain: string, cv: Contract): string {
  if (!cv) return plain;
  const last = plain[plain.length - 1];
  // O tema puro já veio sem a vogal? Não: plain = stem sem -ω (ex.: ἀγαπά).
  // Troca a vogal final: α→η, ε→η, ο→ω.
  const map: Record<string, string> = { α: 'η', ά: 'ή', ε: 'η', έ: 'ή', ο: 'ω', ό: 'ώ' };
  if (map[last]) return plain.slice(0, -1) + map[last];
  return plain;
}

// ---- verbos irregulares: tabelas próprias ----
const IRREGULARS: Record<string, { label: string; tables: MorphTable[]; notes: string[] }> = {
  εἰμί: {
    label: 'ser/estar',
    tables: [
      {
        caption: 'Presente — ser',
        head: ['', ...PERSONS],
        rows: [['ativo', 'εἰμί', 'εἶ', 'ἐστί(ν)', 'ἐσμέν', 'ἐστέ', 'εἰσί(ν)']],
      },
      {
        caption: 'Imperfeito — ser',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἤμην', 'ἦς', 'ἦν', 'ἦμεν', 'ἦτε', 'ἦσαν']],
      },
      {
        caption: 'Futuro — ser',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἔσομαι', 'ἔσῃ', 'ἔσται', 'ἐσόμεθα', 'ἔσεσθε', 'ἔσονται']],
      },
      {
        caption: 'Infinitivos',
        head: ['tempo', 'forma'],
        rows: [
          ['presente', 'εἶναι'],
          ['futuro', 'ἔσεσθαι'],
        ],
      },
    ],
    notes: ['Verbo atemático: sem vogal temática; memorizar as formas.'],
  },
  οἶδα: {
    label: 'saber (perfeito com sentido de presente)',
    tables: [
      {
        caption: 'Perfeito (sentido presente) — saber',
        head: ['', ...PERSONS],
        rows: [['ativo', 'οἶδα', 'οἶδας', 'οἶδε(ν)', 'οἴδαμεν', 'οἴδατε', 'οἴδασι(ν)']],
      },
      {
        caption: 'Mais-que-perfeito — saber',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ᾔδη', 'ᾔδης', 'ᾔδει', 'ᾔδεμεν', 'ᾔδετε', 'ᾔδεσαν']],
      },
      {
        caption: 'Futuro — saber',
        head: ['', ...PERSONS],
        rows: [['ativo', 'εἰδήσω', 'εἰδήσεις', 'εἰδήσει', 'εἰδήσομεν', 'εἰδήσετε', 'εἰδήσουσι(ν)']],
      },
    ],
    notes: ['Forma de perfeito, tradução no presente: «sei».'],
  },
  φημί: {
    label: 'dizer',
    tables: [
      {
        caption: 'Presente — dizer',
        head: ['', ...PERSONS],
        rows: [['ativo', 'φημί', 'φῄς', 'φησί(ν)', 'φαμέν', 'φατέ', 'φασί(ν)']],
      },
      {
        caption: 'Imperfeito — dizer',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἔφην', 'ἔφησθα', 'ἔφη', 'ἔφαμεν', 'ἔφατε', 'ἔφασαν']],
      },
      {
        caption: 'Futuro — dizer',
        head: ['', ...PERSONS],
        rows: [['ativo', 'φήσω', 'φήσεις', 'φήσει', 'φήσομεν', 'φήσετε', 'φήσουσι(ν)']],
      },
      {
        caption: 'Aoristo — dizer',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἔφησα', 'ἔφησας', 'ἔφησε(ν)', 'ἐφήσαμεν', 'ἐφήσατε', 'ἔφησαν']],
      },
    ],
    notes: ['Atemático no presente/imperfeito; regular (sigmatico) no futuro/aoristo.'],
  },
  δίδωμι: {
    label: 'dar',
    tables: [
      {
        caption: 'Presente — dar',
        head: ['', ...PERSONS],
        rows: [['ativo', 'δίδωμι', 'δίδως', 'δίδωσι(ν)', 'δίδομεν', 'δίδοτε', 'διδόασι(ν)']],
      },
      {
        caption: 'Imperfeito — dar',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἐδίδουν', 'ἐδίδους', 'ἐδίδου', 'ἐδίδομεν', 'ἐδίδοτε', 'ἐδίδοσαν']],
      },
      {
        caption: 'Aoristo — dar',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἔδωκα', 'ἔδωκας', 'ἔδωκε(ν)', 'ἐδώκαμεν', 'ἐδώκατε', 'ἔδωκαν']],
      },
      {
        caption: 'Perfeito — dar',
        head: ['', ...PERSONS],
        rows: [['ativo', 'δέδωκα', 'δέδωκας', 'δέδωκε(ν)', 'δεδώκαμεν', 'δεδώκατε', 'δεδώκασι(ν)']],
      },
    ],
    notes: ['Verbo em -μι com reduplicação no presente (δι-δω-).'],
  },
  τίθημι: {
    label: 'pôr/colocar',
    tables: [
      {
        caption: 'Presente — pôr',
        head: ['', ...PERSONS],
        rows: [['ativo', 'τίθημι', 'τίθης', 'τίθησι(ν)', 'τίθεμεν', 'τίθετε', 'τιθέασι(ν)']],
      },
      {
        caption: 'Imperfeito — pôr',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἐτίθην', 'ἐτίθεις', 'ἐτίθει', 'ἐτίθεμεν', 'ἐτίθετε', 'ἐτίθεσαν']],
      },
      {
        caption: 'Aoristo — pôr',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἔθηκα', 'ἔθηκας', 'ἔθηκε(ν)', 'ἐθήκαμεν', 'ἐθήκατε', 'ἔθηκαν']],
      },
    ],
    notes: ['Verbo em -μι com reduplicação no presente (τι-θη-).'],
  },
  ἵστημι: {
    label: 'pôr de pé / estar de pé',
    tables: [
      {
        caption: 'Presente — pôr de pé',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἵστημι', 'ἵστης', 'ἵστησι(ν)', 'ἵσταμεν', 'ἵστατε', 'ἱστᾶσι(ν)']],
      },
      {
        caption: 'Aoristo 1º (transitivo) — pôr de pé',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἔστησα', 'ἔστησας', 'ἔστησε(ν)', 'ἐστήσαμεν', 'ἐστήσατε', 'ἔστησαν']],
      },
      {
        caption: 'Aoristo 2º / perfeito (intransitivo) — estar de pé',
        head: ['', ...PERSONS],
        rows: [
          [
            'ativo',
            'ἔστην · ἕστηκα',
            'ἔστης · ἕστηκας',
            'ἔστη · ἕστηκε(ν)',
            'ἔστημεν · ἑστήκαμεν',
            'ἔστητε · ἑστήκατε',
            'ἔστησαν · ἑστᾶσι(ν)',
          ],
        ],
      },
    ],
    notes: [
      'Aoristo 1º transitivo («pus de pé»); aoristo 2º/perfeito intransitivo («estou de pé»).',
    ],
  },
  ἀπόλλυμι: {
    label: 'destruir; (médio) perecer',
    tables: [
      {
        caption: 'Presente — destruir',
        head: ['', ...PERSONS],
        rows: [
          ['ativo', 'ἀπόλλυμι', 'ἀπόλλυς', 'ἀπόλλυσι(ν)', 'ἀπόλλυμεν', 'ἀπόλλυτε', 'ἀπολλύασι(ν)'],
        ],
      },
      {
        caption: 'Imperfeito — destruir',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἀπώλλυν', 'ἀπώλλυς', 'ἀπώλλυ', 'ἀπώλλυμεν', 'ἀπώλλυτε', 'ἀπώλλυσαν']],
      },
      {
        caption: 'Aoristo — destruir',
        head: ['', ...PERSONS],
        rows: [
          ['ativo', 'ἀπώλεσα', 'ἀπώλεσας', 'ἀπώλεσε(ν)', 'ἀπωλέσαμεν', 'ἀπωλέσατε', 'ἀπώλεσαν'],
        ],
      },
      {
        caption: 'Perfeito — destruir',
        head: ['', ...PERSONS],
        rows: [
          [
            'ativo',
            'ἀπολώλεκα',
            'ἀπολώλεκας',
            'ἀπολώλεκε(ν)',
            'ἀπολωλέκαμεν',
            'ἀπολωλέκατε',
            'ἀπολωλέκασι(ν)',
          ],
        ],
      },
    ],
    notes: [
      'Verbo em -μι (classe -νυ-); no médio significa «perecer, estar perdido» (Lc 15: o filho perdido).',
    ],
  },
  δείκνυμι: {
    label: 'mostrar',
    tables: [
      {
        caption: 'Presente — mostrar',
        head: ['', ...PERSONS],
        rows: [
          ['ativo', 'δείκνυμι', 'δείκνυς', 'δείκνυσι(ν)', 'δείκνυμεν', 'δείκνυτε', 'δεικνύασι(ν)'],
        ],
      },
      {
        caption: 'Imperfeito — mostrar',
        head: ['', ...PERSONS],
        rows: [
          ['ativo', 'ἐδείκνυν', 'ἐδείκνυς', 'ἐδείκνυ', 'ἐδείκνυμεν', 'ἐδείκνυτε', 'ἐδείκνυσαν'],
        ],
      },
      {
        caption: 'Aoristo — mostrar',
        head: ['', ...PERSONS],
        rows: [['ativo', 'ἔδειξα', 'ἔδειξας', 'ἔδειξε(ν)', 'ἐδείξαμεν', 'ἐδείξατε', 'ἔδειξαν']],
      },
      {
        caption: 'Perfeito — mostrar',
        head: ['', ...PERSONS],
        rows: [
          ['ativo', 'δέδειχα', 'δέδειχας', 'δέδειχε(ν)', 'δεδείχαμεν', 'δεδείχατε', 'δεδείχασι(ν)'],
        ],
      },
    ],
    notes: ['Verbo em -μι (classe -νυ-); aoristo e perfeito seguem o tema δεικ-.'],
  },
};

/**
 * QA1219-A5: penúltima longa + última breve leva circunflexo (κληρονομῆσαι,
 * κεκληρονομῆσθαι, πιστεῦσαι, λῦσον). Só para terminações -σαι/-σθαι/-σον,
 * onde a forma é montada por concatenação e herda o agudo do tema.
 * `longUI`: ι/υ do tema são longos (λύω → λῦσαι; o perfeito λελύσθαι é breve).
 */
function penultCirc(form: string, longUI = false): string {
  const nfd = form.normalize('NFD');
  const m = nfd.match(/([αεηιοωυ])([\u0313\u0314\u0308]?)\u0301(σαι|[σχφ]θαι|σον)$/);
  if (!m || m.index === undefined) return form;
  const v = m[1];
  const prev = nfd[m.index - 1] ?? '';
  const diph = (v === 'ι' || v === 'υ') && /[αεοη]/.test(prev);
  const long = v === 'η' || v === 'ω' || diph || (longUI && (v === 'ι' || v === 'υ') && !/[αεοη]/.test(prev));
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
function stopSandhi(form: string, cls: StopClass): string {
  let f = form.normalize('NFD');
  if (cls === 'dental') {
    f = f.replace(new RegExp(`[ζδθ]${M}(σ|κ)`, 'g'), '$1$2').replace(new RegExp(`[ζδθ]${M}(μ|τ|θ)`, 'g'), 'σ$1$2');
  } else if (cls === 'velar') {
    f = f
      .replace(new RegExp(`[κγχ]${M}σθ`, 'g'), 'χ$1θ')
      .replace(new RegExp(`[κγχ]${M}σ`, 'g'), 'ξ$1')
      .replace(new RegExp(`[κγχ]${M}κ`, 'g'), 'χ$1')
      .replace(new RegExp(`[κγχ]${M}θ`, 'g'), 'χ$1θ')
      .replace(new RegExp(`[κγχ]${M}μ`, 'g'), 'γ$1μ')
      .replace(new RegExp(`[κγχ]${M}τ`, 'g'), 'κ$1τ');
  } else {
    f = f
      .replace(new RegExp(`[πβφ]${M}σθ`, 'g'), 'φ$1θ')
      .replace(new RegExp(`[πβφ]${M}σ`, 'g'), 'ψ$1')
      .replace(new RegExp(`[πβφ]${M}κ`, 'g'), 'φ$1')
      .replace(new RegExp(`[πβφ]${M}θ`, 'g'), 'φ$1θ')
      .replace(new RegExp(`[πβφ]${M}μ`, 'g'), 'μ$1μ')
      .replace(new RegExp(`[πβφ]${M}τ`, 'g'), 'π$1τ')
      .replace(/μ([\u0300-\u036f]*)μμ/g, 'μ$1μ'); // πέμπ + μαι → πέπεμμαι
  }
  return f.normalize('NFC');
}

function regularVerbTables(
  lemma: string,
  stem: string,
  cv: Contract,
  deponent: boolean,
): { tables: MorphTable[]; notes: string[] } {
  const raw = regularVerbTablesRaw(lemma, stem, cv, deponent);
  const stemB = withoutAccent(stem);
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
  const red = reduplicateWithPreverb(sigmaticStem(stem, cv), reduplicate);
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
      out = penultCirc(out, longUI);
    } else if (isInf && rowLabel === 'perfeito' && col >= 2) {
      out = penultCirc(out, false);
    }
    return out;
  };
  const tables = raw.tables.map((t) => ({
    ...t,
    rows: t.rows.map((r) => r.map((c, i) => (i === 0 ? c : fix(c, t.caption ?? '', r[0], i)))),
  }));
  const notes = dental
    ? [...raw.notes, `Tema em ${stemB.slice(-1)}: a consoante final se assimila antes de σ, κ, μ, τ e θ (${stopCls === 'velar' ? 'κ + σ = ξ' : stopCls === 'labial' ? 'π + σ = ψ' : 'ζ cai antes de σ'}); a 3ª pl. do perfeito médio é perifrástica: ${ptc} εἰσί(ν).`]
    : raw.notes;
  return { tables, notes };
}

function regularVerbTablesRaw(
  lemma: string,
  stem: string,
  cv: Contract,
  deponent: boolean,
): { tables: MorphTable[]; notes: string[] } {
  const tables: MorphTable[] = [];
  const notes: string[] = [];
  const sig = sigmaticStem(stem, cv); // tema p/ futuro/aoristo/perfeito
  // γίνομαι é supletivo no futuro: γενήσομαι, não *γίνσομαι.
  const futStem = lemma === 'γίνομαι' ? 'γενή' : sig;
  const aug = augmentWithPreverb(sig, augment, recessive);
  const augPlain = cv ? augmentWithPreverb(stem, augment, recessive) : '';
  const red = reduplicateWithPreverb(sig, reduplicate);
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
      forms.map((f, i) => (preaccented.has(i) ? withoutAccent(A) + f : R(A + f, 1)));
    tables.push(
      table('Imperfeito do indicativo (com aumento)', [
        ['ativo', ...auImpf(ct.impfIndAct, IMPF_ACT_PREACCENTED)],
        ['médio-passivo', ...auImpf(ct.impfIndMp, IMPF_MP_PREACCENTED)],
      ]),
    );
    notes.push(
      `Verbo contrato em -${cv}ω: presente, imperfeito, subjuntivo e optativo contraem; futuro/aoristo/perfeito usam o tema alongado ${sig}-.`,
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
          R(`${aug}ον`),
          R(`${aug}ες`),
          R(`${aug}ε(ν)`),
          R(`${aug}ομεν`),
          R(`${aug}ετε`),
          R(`${aug}ον`),
        ],
        [
          'médio-passivo',
          R(`${aug}όμην`),
          R(`${aug}ου`),
          R(`${aug}ετο`),
          R(`${aug}όμεθα`),
          R(`${aug}εσθε`),
          R(`${aug}οντο`),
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
          R(`${aug}όμην`),
          R(`${aug}ου`),
          R(`${aug}ετο`),
          R(`${aug}όμεθα`),
          R(`${aug}εσθε`),
          R(`${aug}οντο`),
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
              R(`${aug}σάμην`),
              R(`${aug}σω`),
              R(`${aug}σατο`),
              R(`${aug}σάμεθα`),
              R(`${aug}σασθε`),
              R(`${aug}σαντο`),
            ],
            [
              'passivo',
              R(`${aug}θην`),
              R(`${aug}θης`),
              R(`${aug}θη`),
              R(`${aug}θημεν`),
              R(`${aug}θητε`),
              R(`${aug}θησαν`),
            ],
          ]
        : [
            [
              'ativo',
              R(`${aug}σα`),
              R(`${aug}σας`),
              R(`${aug}σε(ν)`),
              R(`${aug}σαμεν`),
              R(`${aug}σατε`),
              R(`${aug}σαν`),
            ],
            [
              'médio',
              R(`${aug}σάμην`),
              R(`${aug}σω`),
              R(`${aug}σατο`),
              R(`${aug}σάμεθα`),
              R(`${aug}σασθε`),
              R(`${aug}σαντο`),
            ],
            [
              'passivo',
              R(`${aug}θην`),
              R(`${aug}θης`),
              R(`${aug}θη`),
              R(`${aug}θημεν`),
              R(`${aug}θητε`),
              R(`${aug}θησαν`),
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
              R(`${red}μαι`),
              R(`${red}σαι`),
              R(`${red}ται`),
              R(`${red}μεθα`),
              R(`${red}σθε`),
              R(`${red}νται`),
            ],
          ]
        : [
            [
              'ativo',
              R(`${red}κα`),
              R(`${red}κας`),
              `${R(`${red}κε`)}(ν)`,
              R(`${red}καμεν`),
              R(`${red}κατε`),
              `${R(`${red}κασι`)}(ν)`,
            ],
            [
              'médio-passivo',
              R(`${red}μαι`),
              R(`${red}σαι`),
              R(`${red}ται`),
              R(`${red}μεθα`),
              R(`${red}σθε`),
              R(`${red}νται`),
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
              R(`${augmentWithPreverb(red, augment, recessive)}μην`),
              R(`${augmentWithPreverb(red, augment, recessive)}σο`),
              R(`${augmentWithPreverb(red, augment, recessive)}το`),
              R(`${augmentWithPreverb(red, augment, recessive)}μεθα`),
              R(`${augmentWithPreverb(red, augment, recessive)}σθε`),
              R(`${augmentWithPreverb(red, augment, recessive)}ντο`),
            ],
          ]
        : [
            [
              'ativo',
              R(`${augment(red)}κη`),
              R(`${augment(red)}κης`),
              R(`${augment(red)}κει(ν)`),
              R(`${augment(red)}κεμεν`),
              R(`${augment(red)}κετε`),
              R(`${augment(red)}κεσαν`),
            ],
            [
              'médio-passivo',
              R(`${augmentWithPreverb(red, augment, recessive)}μην`),
              R(`${augmentWithPreverb(red, augment, recessive)}σο`),
              R(`${augmentWithPreverb(red, augment, recessive)}το`),
              R(`${augmentWithPreverb(red, augment, recessive)}μεθα`),
              R(`${augmentWithPreverb(red, augment, recessive)}σθε`),
              R(`${augmentWithPreverb(red, augment, recessive)}ντο`),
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
          R(P + ct.imperAct[0]),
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
  const pp = resolvePrincipalParts(lemma);
  if (pp) {
    return buildPrincipalPartTables(lemma, tables, pp.spec, pp.split, recessive);
  }
  return { tables, notes };
}

// Neutros da 3ª declinação em -ος (sem acento): gen. -ους, pl. -η.
const GRC_NEUTER_S_STEMS = new Set([
  'σκοτος', 'γενος', 'εθνος', 'ορος', 'ετος', 'μερος', 'πληθος', 'τελος', 'ελεος',
  'κρατος', 'σκευος', 'μελος', 'βαρος', 'ψευδος', 'θαμβος',
  'μεγεθος', 'βαθος', 'υψος', 'μηκος', 'πλατος', 'ελκος', 'σκηνος', 'στηθος',
  'ξιφος', 'κλεος', 'ανθος', 'ειδος', 'ηθος', 'εδαφος', 'τειχος',
  'λαχος', 'σθενος', 'αισχος', 'ακος', 'ζευγος',
]);

function nounTables(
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
    return {
      stem: lemma.slice(0, -2),
      notes,
      tables: [
        nc(
          pa([`${s}ος`, `${s}ου`, `${s}ῳ`, `${s}ον`, `${s}ε`]),
          pa([`${s}οι`, `${s}ων`, `${s}οις`, `${s}ους`, `${s}οι`]),
        ),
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
          [`${s}ας`, `${s}ου`, `${s}ᾳ`, `${s}αν`, `${s}α`],
          [`${s}αι`, `${sBare}ῶν`, `${s}αις`, `${s}ας`, `${s}αι`],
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
          [`${s}ης`, `${s}ου`, `${s}ῃ`, `${s}ην`, `${s}α`],
          [`${s}αι`, `${sBare}ῶν`, `${s}αις`, `${s}ας`, `${s}αι`],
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
    const sg = acuteFinal
      ? [`${s}ή`, `${s}ῆς`, `${s}ῇ`, `${s}ήν`, `${s}ή`]
      : [`${s}η`, `${s}ης`, `${s}ῃ`, `${s}ην`, `${s}η`];
    const pl = acuteFinal
      ? [`${s}αί`, `${s}ῶν`, `${s}αῖς`, `${s}άς`, `${s}αί`]
      : [`${s}αι`, `${sBare}ῶν`, `${s}αις`, `${s}ας`, `${s}αι`];
    return {
      stem: s,
      notes: ['Feminino da 1ª declinação.', ...notes],
      tables: [nc(sg, pl)],
    };
  }
  // 3ª declinação neutra em -μα (πνεῦμα, ὄνομα, σῶμα, ῥῆμα, αἷμα): tema em -ματ-.
  // Deve vir ANTES da regra de 1ª declinação em -α (*πνεῦμας/*πνεῦμαν).
  if (bareLemma.endsWith('μα') && bareLemma.length >= 3) {
    const stemNoAccent = lemma;
    return {
      stem: `${stemNoAccent}τ`,
      notes: ['Neutro da 3ª declinação em -μα: tema em -ματ- (gen. -ματος, dat. -ματι).'],
      tables: [
        nc(
          [
            lemma,
            recessive(`${stemNoAccent}τος`),
            recessive(`${stemNoAccent}τι`),
            lemma,
            lemma,
          ],
          [
            recessive(`${stemNoAccent}τα`),
            recessive(`${stemNoAccent}των`),
            `${recessive(`${stemNoAccent}σι`)}(ν)`,
            recessive(`${stemNoAccent}τα`),
            recessive(`${stemNoAccent}τα`),
          ],
        ),
      ],
    };
  }
  if (bareLemma.endsWith('α')) {
    const s = lemma.slice(0, -1);
    const sBare = withoutAccent(s);
    return {
      stem: s,
      notes: ['Feminino da 1ª declinação (puro após ρ/ε/ι; senão pode seguir -η no sg.).'],
      tables: [
        nc(
          [`${s}α`, `${s}ας`, `${s}ᾳ`, `${s}αν`, `${s}α`],
          [
            persistentAccent(lemma, `${sBare}αι`),
            `${sBare}ῶν`,
            persistentAccent(lemma, `${sBare}αις`, { longUltima: true }),
            persistentAccent(lemma, `${sBare}ας`, { longUltima: true }),
            persistentAccent(lemma, `${sBare}αι`),
          ],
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
    const isIotaStem = /(σις|ξις|ψις|τις|λις|μις)$/.test(bareLemma) && !/ίς$/.test(lemma);
    const s = lemma.slice(0, -2);
    const sBare = withoutAccent(s);
    if (isIotaStem) {
      return {
        stem: `${sBare}ε`,
        notes: ['Feminino da 3ª declinação em -ις (gen. -εως, tipo πόλις / πίστις).'],
        tables: [
          nc(
            [
              lemma,
              recessive(`${sBare}εος`).replace(/ος$/, 'ως'),
              recessive(`${sBare}ει`),
              `${s}ιν`,
              `${s}ι`,
            ],
            [
              recessive(`${sBare}εις`),
              recessive(`${sBare}εον`).replace(/ον$/, 'ων'),
              `${recessive(`${sBare}εσι`)}(ν)`,
              recessive(`${sBare}εις`),
              recessive(`${sBare}εις`),
            ],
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
          ['genitivo', A(`${b}ου`, true), femSg[1], A(`${b}ου`, true), A(`${b}ων`, true), `${bareCleanStem}ῶν`, A(`${b}ων`, true)],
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
const INDECLINABLE: Record<string, { gloss: string; heb?: string }> = {
  Βηθλεέμ: { gloss: 'Belém (“casa do pão”)', heb: 'בֵּית לֶחֶם (bêt “casa de” + lékhem “pão”)' },
  Ἰσραήλ: { gloss: 'Israel (“Deus prevalece”)', heb: 'יִשְׂרָאֵל' },
  Ἰσραηλ: { gloss: 'Israel (“Deus prevalece”)', heb: 'יִשְׂרָאֵל' },
  Ναζαρέτ: { gloss: 'Nazaré (“rebento”)', heb: 'נָצְרַת' },
  Ναζαρέθ: { gloss: 'Nazaré (“rebento”)', heb: 'נָצְרַת' },
  Καπερναούμ: { gloss: 'Cafarnaum (“vila de Naum”)', heb: 'כְּפַר נַחוּם' },
  Ἐμμανουήλ: { gloss: 'Emanuel (“Deus conosco”)', heb: 'עִמָּנוּ אֵל' },
  Μελχισέδεκ: { gloss: 'Melquisedeque (“rei de justiça”)', heb: 'מַלְכִּי־צֶדֶק' },
  Ἀβραάμ: { gloss: 'Abraão (“pai de multidão”)', heb: 'אַבְרָהָם' },
  Ἰσαάκ: { gloss: 'Isaque (“riso”)', heb: 'יִצְחָק' },
  Ἰακώβ: { gloss: 'Jacó (“suplantador”)', heb: 'יַעֲקֹב' },
  Ἰωσήφ: { gloss: 'José (“que Javé acrescente”)', heb: 'יוֹסֵף' },
  Δαυίδ: { gloss: 'Davi (“amado”)', heb: 'דָּוִד' },
};

// Nomes próprios gregos neutros plurais da 2ª declinação (Ἱεροσόλυμα, Σόδομα, Γόμορρα).
const NEUTER_PL_PROPER: Record<string, { gloss: string; gen: string; dat: string }> = {
  ἱεροσόλυμα: { gloss: 'Jerusalém', gen: 'Ἱεροσολύμων', dat: 'Ἱεροσολύμοις' },
  σόδομα: { gloss: 'Sodoma', gen: 'Σοδόμων', dat: 'Σοδόμοις' },
  γόμορρα: { gloss: 'Gomorra', gen: 'Γομόρρων', dat: 'Γομόρροις' },
};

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

const GRC_EXTRA_LEX: Record<string, { kind: GreekKind; lemma: string; note: string; gloss: string }> = {
  αγγαι: { kind: 'proper', lemma: 'Ἀγγαί', note: 'Nome próprio bíblico (Ageu).', gloss: 'Ageu' },
  αγχις: { kind: 'adverb', lemma: 'ἄγχι', note: 'Advérbio (“perto, próximo”).', gloss: 'perto' },
  αιε: { kind: 'adverb', lemma: 'ἀεί', note: 'Advérbio (“sempre”).', gloss: 'sempre' },
};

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
  const GRC_INDECL_PROPER: Record<string, [string, string]> = {
    ααρων: ['Ἀαρών', 'Aarão (nome próprio hebraico indeclinável)'],
    αβελ: ['Ἄβελ', 'Abel (nome próprio hebraico indeclinável)'],
    αβιασαφ: ['Ἀβιασάφ', 'Abiasafe (nome próprio hebraico indeclinável)'],
    αβιμεηλ: ['Ἀβιμεήλ', 'Abimael (nome próprio hebraico indeclinável)'],
    αβιουδ: ['Ἀβιούδ', 'Abiúde (nome próprio hebraico indeclinável)'],
    αβρααμ: ['Ἀβραάμ', 'Abraão (nome próprio hebraico indeclinável)'],
    αβραμ: ['Ἀβράμ', 'Abrão (nome próprio hebraico indeclinável)'],
    αγαρ: ['Ἄγαρ', 'Agar (nome próprio hebraico indeclinável)'],
    αδαδ: ['Ἀδάδ', 'Hadade (nome próprio hebraico indeclinável)'],
    αδαμ: ['Ἀδάμ', 'Adão (nome próprio hebraico indeclinável)'],
    αιζηλ: ['Αἰζήλ', 'Aizel (nome próprio bíblico indeclinável)'],
    αιλαμ: ['Αἰλάμ', 'Elão (nome próprio bíblico indeclinável)'],
    αιμαν: ['Αἰμάν', 'Hemã (nome próprio hebraico indeclinável)'],
    αιναν: ['Αἰνάν', 'Enã (nome próprio hebraico indeclinável)'],
  };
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
  const GRC_3RD_IRREG: Record<string, { lemma: string; stem: string; sg: [string, string, string, string, string]; pl: [string, string, string, string, string]; note: string }> = {
    υδωρ: {
      lemma: 'ὕδωρ', stem: 'ὑδατ',
      sg: ['ὕδωρ', 'ὕδατος', 'ὕδατι', 'ὕδωρ', 'ὕδωρ'],
      pl: ['ὕδατα', 'ὑδάτων', 'ὕδασι(ν)', 'ὕδατα', 'ὕδατα'],
      note: '3ª declinação neutra irregular (ὕδωρ, ὕδατος = “água”).',
    },
    ανηρ: {
      lemma: 'ἀνήρ', stem: 'ἀνδρ',
      sg: ['ἀνήρ', 'ἀνδρός', 'ἀνδρί', 'ἄνδρα', 'ἄνερ'],
      pl: ['ἄνδρες', 'ἀνδρῶν', 'ἀνδράσι(ν)', 'ἄνδρας', 'ἄνδρες'],
      note: '3ª declinação masculina sincopada (ἀνήρ, ἀνδρός = “homem, varão”).',
    },
    χειρ: {
      lemma: 'χείρ', stem: 'χειρ',
      sg: ['χείρ', 'χειρός', 'χειρί', 'χεῖρα', 'χείρ'],
      pl: ['χεῖρες', 'χειρῶν', 'χερσί(ν)', 'χεῖρας', 'χεῖρες'],
      note: '3ª declinação feminina em líquida (χείρ, χειρός = “mão”; dat. pl. χερσί).',
    },
    σαρξ: {
      lemma: 'σάρξ', stem: 'σαρκ',
      sg: ['σάρξ', 'σαρκός', 'σαρκί', 'σάρκα', 'σάρξ'],
      pl: ['σάρκες', 'σαρκῶν', 'σαρξί(ν)', 'σάρκας', 'σάρκες'],
      note: '3ª declinação feminina em gutural (σάρξ, σαρκός = “carne”).',
    },
    νυξ: {
      lemma: 'νύξ', stem: 'νυκτ',
      sg: ['νύξ', 'νυκτός', 'νυκτί', 'νύκτα', 'νύξ'],
      pl: ['νύκτες', 'νυκτῶν', 'νυξί(ν)', 'νύκτας', 'νύκτες'],
      note: '3ª declinação feminina em -κτ- (νύξ, νυκτός = “noite”).',
    },
    πυρ: {
      lemma: 'πῦρ', stem: 'πυρ',
      sg: ['πῦρ', 'πυρός', 'πυρί', 'πῦρ', 'πῦρ'],
      pl: ['πυρά', 'πυρῶν', 'πυροῖς', 'πυρά', 'πυρά'],
      note: '3ª declinação neutra (πῦρ, πυρός = “fogo”).',
    },
    φως: {
      lemma: 'φῶς', stem: 'φωτ',
      sg: ['φῶς', 'φωτός', 'φωτί', 'φῶς', 'φῶς'],
      pl: ['φῶτα', 'φώτων', 'φωσί(ν)', 'φῶτα', 'φῶτα'],
      note: '3ª declinação neutra contrata (φῶς, φωτός = “luz”).',
    },
    γυνη: {
      lemma: 'γυνή', stem: 'γυναικ',
      sg: ['γυνή', 'γυναικός', 'γυναικί', 'γυναῖκα', 'γύναι'],
      pl: ['γυναῖκες', 'γυναικῶν', 'γυναιξί(ν)', 'γυναῖκας', 'γυναῖκες'],
      note: '3ª declinação feminina irregular (γυνή, γυναικός = “mulher, esposa”).',
    },
    μαρτυς: {
      lemma: 'μάρτυς', stem: 'μαρτυρ',
      sg: ['μάρτυς', 'μάρτυρος', 'μάρτυρι', 'μάρτυρα', 'μάρτυς'],
      pl: ['μάρτυρες', 'μαρτύρων', 'μάρτυσι(ν)', 'μάρτυρας', 'μάρτυρες'],
      note: '3ª declinação masculina (μάρτυς, μάρτυρος = “testemunha”).',
    },
    κυων: {
      lemma: 'κύων', stem: 'κυν',
      sg: ['κύων', 'κυνός', 'κυνί', 'κύνα', 'κύον'],
      pl: ['κύνες', 'κυνῶν', 'κυσί(ν)', 'κύνας', 'κύνες'],
      note: '3ª declinação irregular (κύων, κυνός = “cão”).',
    },
    γονυ: {
      lemma: 'γόνυ', stem: 'γονατ',
      sg: ['γόνυ', 'γόνατος', 'γόνατι', 'γόνυ', 'γόνυ'],
      pl: ['γόνατα', 'γονάτων', 'γόνασι(ν)', 'γόνατα', 'γόνατα'],
      note: '3ª declinação neutra irregular (γόνυ, γόνατος = “joelho”).',
    },
    δακρυ: {
      lemma: 'δάκρυ', stem: 'δακρυ',
      sg: ['δάκρυ', 'δάκρυος', 'δάκρυι', 'δάκρυ', 'δάκρυ'],
      pl: ['δάκρυα', 'δακρύων', 'δάκρυσι(ν)', 'δάκρυα', 'δάκρυα'],
      note: '3ª declinação neutra em -υ (δάκρυ, δάκρυος = “lágrima”).',
    },
    θριξ: {
      lemma: 'θρίξ', stem: 'τριχ',
      sg: ['θρίξ', 'τριχός', 'τριχί', 'τρίχα', 'θρίξ'],
      pl: ['τρίχες', 'τριχῶν', 'θριξί(ν)', 'τρίχας', 'τρίχες'],
      note: '3ª declinação feminina com lei de Grassmann (θρίξ, τριχός = “cabelo”).',
    },
    ναυς: {
      lemma: 'ναῦς', stem: 'νε',
      sg: ['ναῦς', 'νεώς', 'νηΐ', 'ναῦν', 'ναῦ'],
      pl: ['νῆες', 'νεῶν', 'ναυσί(ν)', 'ναῦς', 'νῆες'],
      note: '3ª declinação feminina irregular em ditongo (ναῦς, νεώς = “navio”).',
    },
    ους: {
      lemma: 'οὖς', stem: 'ὠτ',
      sg: ['οὖς', 'ὠτός', 'ὠτί', 'οὖς', 'οὖς'],
      pl: ['ὦτα', 'ὤτων', 'ὠσί(ν)', 'ὦτα', 'ὦτα'],
      note: '3ª declinação neutra irregular (οὖς, ὠτός = “ouvido, orelha”).',
    },
    βους: {
      lemma: 'βοῦς', stem: 'βο',
      sg: ['βοῦς', 'βοός', 'βοΐ', 'βοῦν', 'βοῦ'],
      pl: ['βόες', 'βοῶν', 'βουσί(ν)', 'βοῦς', 'βόες'],
      note: '3ª declinação em ditongo (βοῦς, βοός = “boi, vaca”).',
    },
    αλας: {
      lemma: 'ἅλας', stem: 'ἁλατ',
      sg: ['ἅλας', 'ἅλατος', 'ἅλατι', 'ἅλας', 'ἅλας'],
      pl: ['ἅλατα', 'ἁλάτων', 'ἅλασι(ν)', 'ἅλατα', 'ἅλατα'],
      note: '3ª declinação neutra em dental -ατ (ἅλας, ἅλατος = “sal”).',
    },
    σωτηρ: {
      lemma: 'σωτήρ', stem: 'σωτηρ',
      sg: ['σωτήρ', 'σωτῆρος', 'σωτῆρι', 'σωτῆρα', 'σῶτερ'],
      pl: ['σωτῆρες', 'σωτήρων', 'σωτῆρσι(ν)', 'σωτῆρας', 'σωτῆρες'],
      note: '3ª declinação masculina em líquida -ηρ (σωτήρ, σωτῆρος = “salvador”).',
    },
    πατηρ: {
      lemma: 'πατήρ', stem: 'πατρ',
      sg: ['πατήρ', 'πατρός', 'πατρί', 'πατέρα', 'πάτερ'],
      pl: ['πατέρες', 'πατέρων', 'πατράσι(ν)', 'πατέρας', 'πατέρες'],
      note: '3ª declinação masculina sincopada em -ηρ (πατήρ, πατρός = “pai”).',
    },
    μητηρ: {
      lemma: 'μήτηρ', stem: 'μητρ',
      sg: ['μήτηρ', 'μητρός', 'μητρί', 'μητέρα', 'μῆτερ'],
      pl: ['μητέρες', 'μητέρων', 'μητράσι(ν)', 'μητέρας', 'μητέρες'],
      note: '3ª declinação feminina sincopada em -ηρ (μήτηρ, μητρός = “mãe”).',
    },
    θυγατηρ: {
      lemma: 'θυγάτηρ', stem: 'θυγατρ',
      sg: ['θυγάτηρ', 'θυγατρός', 'θυγατρί', 'θυγατέρα', 'θύγατερ'],
      pl: ['θυγατέρες', 'θυγατέρων', 'θυγατράσι(ν)', 'θυγατέρας', 'θυγατέρες'],
      note: '3ª declinação feminina sincopada em -ηρ (θυγάτηρ, θυγατρός = “filha”).',
    },
    αστηρ: {
      lemma: 'ἀστήρ', stem: 'ἀστερ',
      sg: ['ἀστήρ', 'ἀστέρος', 'ἀστέρι', 'ἀστέρα', 'ἀστήρ'],
      pl: ['ἀστέρες', 'ἀστέρων', 'ἀστράσι(ν)', 'ἀστέρας', 'ἀστέρες'],
      note: '3ª declinação masculina em -ηρ (ἀστήρ, ἀστέρος = “estrela”).',
    },
    πους: {
      lemma: 'πούς', stem: 'ποδ',
      sg: ['πούς', 'ποδός', 'ποδί', 'πόδα', 'πούς'],
      pl: ['πόδες', 'ποδῶν', 'ποσί(ν)', 'πόδας', 'πόδες'],
      note: '3ª declinação masculina em dental (πούς, ποδός = “pé”).',
    },
  };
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
  const GRC_PUNCTUAL: Record<string, { lemma: string; kind: GreekKind; gloss?: string }> = {
    // Verbos (incluindo aoristos, imperativos, futuros, particípios).
    'λύσῃ': { lemma: 'λύω', kind: 'verb-regular', gloss: 'soltar; libertar' },
    'εἴπῃ': { lemma: 'λέγω', kind: 'verb-regular', gloss: 'dizer; falar' },
    'ἐξέλθῃς': { lemma: 'ἐξέρχομαι', kind: 'verb-regular', gloss: 'sair; ir para fora' },
    'ἐρχόμενος': { lemma: 'ἔρχομαι', kind: 'verb-regular', gloss: 'vir; ir' },
    'κληρονομήσουσιν': { lemma: 'κληρονομέω', kind: 'verb-regular', gloss: 'herdar' },
    'δότω': { lemma: 'δίδωμι', kind: 'verb-regular', gloss: 'dar' },
    'ἔστω': { lemma: 'εἰμί', kind: 'verb-irregular', gloss: 'ser; existir' },
    // Substantivos oblíquos (genitivo/dativo/plural).
    'θεοῦ': { lemma: 'θεός', kind: 'noun', gloss: 'Deus; deus' },
    'οὐρανοῖς': { lemma: 'οὐρανός', kind: 'noun', gloss: 'céu; céus' },
    'ἔργα': { lemma: 'ἔργον', kind: 'noun', gloss: 'obra; ação' },
    'πατέρα': { lemma: 'πατήρ', kind: 'noun', gloss: 'pai' },
    'κρίσει': { lemma: 'κρίσις', kind: 'noun', gloss: 'julgamento; decisão' },
    'δυνάμεις': { lemma: 'δύναμις', kind: 'noun', gloss: 'poder; força' },
    // Classes fechadas.
    'οἱ': { lemma: 'ὁ', kind: 'article', gloss: 'o' },
    'τὰ': { lemma: 'τὸ', kind: 'article', gloss: 'o' },
    'κἀγὼ': { lemma: 'καί', kind: 'conjunction', gloss: 'e; eu' },
    'ἵνα': { lemma: 'ἵνα', kind: 'conjunction', gloss: 'para que; a fim de que' },
    'ἐάν': { lemma: 'ἐάν', kind: 'conjunction', gloss: 'se; quando' },
    'καθ᾽': { lemma: 'κατά', kind: 'preposition', gloss: 'segundo; conforme; contra' },
    // Advérbios.
    'ἐκεῖ': { lemma: 'ἐκεῖ', kind: 'adverb', gloss: 'ali; lá' },
    'κἀκεῖ': { lemma: 'κἀκεῖ', kind: 'conjunction', gloss: 'e ali; e lá' },
    'ἤδη': { lemma: 'ἤδη', kind: 'adverb', gloss: 'já; agora' },
  };
  const punt = GRC_PUNCTUAL[lemma];
  if (punt) {
    return {
      lemma: punt.lemma,
      kind: punt.kind,
      stem: punt.lemma,
      tables: [
        {
          caption: `${punt.kind} — ${lemma}`,
          head: ['forma', 'lema'],
          rows: [[lemma, punt.lemma]],
          note: '',
        },
      ],
      notes: [`${lemma} → lema ${punt.lemma} (${punt.kind}); ${punt.gloss ?? ''}`],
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
  const EXACT_SURFACE_LEMMA: Record<string, string> = {
    'ἀρχῇ': 'ἀρχή',
    'ἀρχῆς': 'ἀρχή',
    'ἀρχήν': 'ἀρχή',
    'ἀρχαί': 'ἀρχή',
    'ἀρχαῖς': 'ἀρχή',
    'ἀρχάς': 'ἀρχή',
    'καρδίᾳ': 'καρδία',
    'καρδίαν': 'καρδία',
  };
  const exactNoun = EXACT_SURFACE_LEMMA[lemma.normalize('NFC').toLowerCase()];
  const surfaceNoun = exactNoun ?? GRC_SURFACE_LEMMA[bareGrc];
  const surfaceNounBare = surfaceNoun
    ? surfaceNoun.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    : '';
  if (surfaceNoun && surfaceNoun !== lemma && (exactNoun || surfaceNounBare !== bareGrc)) {
    const base = analyzeGreekWordImpl(surfaceNoun, stemOverride, opts, false);
    if (base && base.tables.length) {
      return { ...base, notes: [`Forma flexionada de ${surfaceNoun}.`, ...base.notes] };
    }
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
  if (IRREGULARS[lemma]) {
    const irr = IRREGULARS[lemma];
    return {
      lemma,
      kind: 'verb-irregular',
      stem: lemma,
      tables: irr.tables,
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
    const { tables, notes } = regularVerbTables(lemma, base, cv, deponent);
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
      const GRC_PREFS = ['παρα', 'κατα', 'μετα', 'περι', 'προς', 'ανα', 'απο', 'δια', 'επι', 'υπο', 'εισ', 'συν', 'προ', 'εξ', 'εκ', 'εν', 'αν', 'απ', 'δι', 'επ', 'κατ', 'μετ', 'παρ', 'υπ'];
      for (const pref of GRC_PREFS) {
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
      const perfMap: Record<string, string> = {
        τετελεσται: 'τελέω',
        γεγραπται: 'γράφω',
        πεπληρωται: 'πληρόω',
        δεδοται: 'δίδωμι',
        κεκριται: 'κρίνω',
        ανεσται: 'ἀνίστημι',
        ανεστη: 'ἵστημι',
        κατεβη: 'βαίνω',
      };
      if (perfMap[bareGrc]) {
        const base = analyzeGreekWordImpl(perfMap[bareGrc], stemOverride, opts, false);
        if (base && base.tables.length) {
          return { ...base, notes: [`Forma verbal flexionada de ${perfMap[bareGrc]}.`, ...base.notes] };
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
  if (bareGrc.endsWith('ος') && lemma.length <= 12) {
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
  'γεννάω',
  'ἀναβαίνω',
  'καταβαίνω',
  'εἰσέρχομαι',
  'ἐξέρχομαι',
  'προσέρχομαι',
  'ἀπέρχομαι',
  'παρέρχομαι',
  'παραγίνομαι',
  'παραλαμβάνω',
  'ἐκβάλλω',
  'ἀποστέλλω',
  'παρακαλέω',
  'ἀποθνῄσκω',
  'προσφέρω',
  'συνάγω',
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

export const GREEK_KIND_LABEL: Record<GreekKind, string> = {
  'verb-regular': 'Verbo regular em -ω',
  'verb-contract': 'Verbo contrato',
  'verb-deponent': 'Verbo depoente',
  'verb-irregular': 'Verbo irregular / em -μι',
  noun: 'Substantivo (declinação)',
  adjective: 'Adjetivo',
  pronoun: 'Pronome (declinação)',
  adverb: 'Advérbio',
  preposition: 'Preposição',
  conjunction: 'Conjunção',
  article: 'Artigo',
  proper: 'Nome próprio (indeclinável)',
  unknown: '—',
};
