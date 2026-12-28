import HEBREW_PREFIXES_JSON from '../../tabelas/heb/prefixos-dicionario.json';
import ARABIC_PREFIXES_JSON from '../../tabelas/ar/prefixos-dicionario.json';
import AR_NOMINAL_FA3IL_JSON from '../../tabelas/ar/substantivos-fail.json';
import { deinflectJapaneseVerb } from '../utils';
import { stripProclitics as stripHebProcliticsImpl } from './engines/heb-noun';

const HEBREW_PREFIXES = HEBREW_PREFIXES_JSON as unknown as string[];

const HEBREW_PREFIX_CHARS = 'והבכלמש';
const HEBREW_SHORT_OK_PREFIXES = new Set(['הַ', 'וְ', 'וַ', 'וּ', 'הָ']);
const HEBREW_VOGAL_PREFIXO: Record<string, RegExp> = {
  ב: /^[\u05BC]?[\u05B0\u05B4\u05B7\u05B8]/u,
  כ: /^[\u05BC]?[\u05B0\u05B4\u05B7\u05B8]/u,
  ל: /^[\u05B0\u05B4\u05B7\u05B8\u05B5\u05B2]/u,
  מ: /^[\u05B4\u05B5]/u,
  ש: /^[\u05C1]?[\u05B6\u05B7]/u,
  ה: /^[\u05B7\u05B8\u05B6\u05B2]/u,
  ו: /^[\u05B0\u05BC\u05B7\u05B8\u05B4]/u,
};

function countHebrewConsonants(s: string): number {
  return Array.from(s).filter((ch) => /[א-ת]/.test(ch)).length;
}

function leadingHebrewMarks(s: string): string {
  return (
    s
      .normalize('NFD')
      .slice(1)
      .match(/^[\u0591-\u05C7]*/u)?.[0]
      ?.replace(/[\u0591-\u05AF\u05BD]/gu, '') ?? ''
  );
}

export function hebrewRootCandidates(word: string): string[] {
  const out: string[] = [word];
  const { base: stripped, clitics } = stripHebProcliticsImpl(word);
  if (
    stripped &&
    stripped !== word &&
    countHebrewConsonants(stripped) >= 2 &&
    clitics.every((c) => HEBREW_PREFIX_CHARS.includes(c))
  ) {
    out.push(stripped);
  }
  const cons = Array.from(word).filter((ch) => /[א-ת]/.test(ch));
  const wn = word.normalize('NFC');
  const semNiqqud = !/[\u05B0-\u05BC\u05C1\u05C2]/u.test(wn);
  const firstMarks = leadingHebrewMarks(wn);
  for (const p of [...HEBREW_PREFIXES, 'וּ', 'הָ']) {
    if (!wn.startsWith(p) || wn.length <= p.length + 1) continue;
    if (
      p.length === 1 &&
      !semNiqqud &&
      HEBREW_VOGAL_PREFIXO[p] &&
      !HEBREW_VOGAL_PREFIXO[p].test(firstMarks)
    ) {
      continue;
    }
    const rest = wn.slice(p.length).replace(/^[\u0591-\u05C7]+/, '');
    const curto = HEBREW_SHORT_OK_PREFIXES.has(p) || (semNiqqud && (p === 'ו' || p === 'ה'));
    const restCons = countHebrewConsonants(rest);
    if (restCons >= 3 || (curto && restCons >= 2)) out.push(rest);
  }
  for (let i = 1; i <= 2 && cons.length - i >= 3; i++) {
    if (!cons.slice(0, i).every((c) => HEBREW_PREFIX_CHARS.includes(c))) break;
    if (
      i === 1 &&
      !semNiqqud &&
      HEBREW_VOGAL_PREFIXO[cons[0]] &&
      !HEBREW_VOGAL_PREFIXO[cons[0]].test(firstMarks)
    ) {
      break;
    }
    out.push(cons.slice(i).join(''));
  }
  return [...new Set(out)];
}

const ARABIC_PREFIXES = ARABIC_PREFIXES_JSON as unknown as string[];

const AR_TASHKEEL = /[\u064B-\u065F\u0670\u0640]/g;

function normalizeArabicHamza(s: string): string {
  return s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي');
}

export function arabicRootCandidates(word: string): string[] {
  const out: string[] = [word];
  const plain = word.replace(AR_TASHKEEL, '');
  if (plain && plain !== word) out.push(plain);
  const bare = normalizeArabicHamza(plain);
  if (bare && bare !== plain && bare !== word) out.push(bare);
  for (const base of [word, plain, bare]) {
    if (!base) continue;
    for (const p of ARABIC_PREFIXES) {
      if (base.startsWith(p) && base.length > p.length + 1) {
        const rest = base.slice(p.length);
        out.push(rest);
        const restBare = normalizeArabicHamza(rest.replace(AR_TASHKEEL, ''));
        if (restBare && restBare !== rest) out.push(restBare);
      }
    }
  }
  return [...new Set(out)];
}

export function indonesianRootCandidates(word: string): string[] {
  const out = new Set<string>([word]);
  const add = (c: string) => {
    if (c.length >= 3) out.add(c);
  };
  if (word.includes('-')) {
    const parts = word.split('-').filter(Boolean);
    if (parts.length === 2 && parts[0] === parts[1]) add(parts[0]);
    for (const p of parts) add(p);
    add(word.replace(/-/g, ''));
  }
  for (const c of ['nyalah', 'nyamu', 'nyaku', 'lah', 'kah', 'pun', 'nya', 'ku', 'mu']) {
    if (word.endsWith(c) && word.length - c.length >= 3) add(word.slice(0, -c.length));
  }
  for (const c of ['kau', 'ku']) {
    if (word.startsWith(c) && word.length - c.length >= 4) add(word.slice(c.length));
  }
  const SUF = ['kan', 'an', 'i'];
  const PRE = [
    'mempers', 'memper', 'mempel', 'menger', 'mengel', 'menyal', 'menyam', 'menyan', 'menyus',
    'menge', 'meng', 'meny', 'men', 'mem', 'me',
    'berke', 'berte', 'ber', 'bel', 'be',
    'perke', 'perte', 'pel', 'per', 'peng', 'peny', 'pen', 'pem', 'pe',
    'terke', 'ter', 'di', 'ke', 'se',
  ];
  for (const base of Array.from(out)) {
    for (const s of SUF) {
      if (base.endsWith(s) && base.length - s.length >= 3) add(base.slice(0, -s.length));
    }
  }
  for (const base of Array.from(out)) {
    for (const p of PRE) {
      if (!base.startsWith(p) || base.length - p.length < 3) continue;
      const stem = base.slice(p.length);
      add(stem);
      if (p === 'meny') {
        add('s' + stem);
        add('sy' + stem);
      }
      if (p === 'men' || p === 'mem') {
        for (const n of ['n', 'm', 'ng', 'ny', 'c', 'j', 't', 'p', 's', 'k']) add(n + stem);
      }
      if (p === 'peng' || p === 'pen' || p === 'pem') {
        for (const n of ['k', 's', 't', 'p', 'c', 'j']) add(n + stem);
      }
    }
  }
  for (const base of Array.from(out)) {
    for (const s of SUF) {
      if (base.endsWith(s) && base.length - s.length >= 3) add(base.slice(0, -s.length));
    }
  }
  return [...out];
}

export function dictCandidates(lang: string, word: string): string[] {
  const clean = word.trim();
  if (!clean) return [];
  if (lang === 'heb' || lang === 'he') return hebrewRootCandidates(clean);
  if (lang === 'ar') return arabicRootCandidates(clean);
  if (lang === 'id') return indonesianRootCandidates(clean);
  if (lang === 'ja') return [...new Set([clean, ...deinflectJapaneseVerb(clean)])];
  return [clean];
}

export function stripHebrewProclitics(vocalized: string): { base: string; clitics: string[] } {
  return stripHebProcliticsImpl(vocalized);
}

const AR_NOMINAL_FA3IL = new Set<string>(AR_NOMINAL_FA3IL_JSON);

export function isArabicNominalWithBareRoot(word: string, rawRoot?: string): boolean {
  if (!word) return false;
  const arPlain = word.replace(/[\u064B-\u065F\u0670]/g, '').trim();
  const normArRoot =
    rawRoot && /^[\u0600-\u06FF](?:\s+[\u0600-\u06FF]){1,4}$/.test(rawRoot.trim())
      ? rawRoot.replace(/\s+/g, '')
      : (rawRoot ?? '').replace(/[\u064B-\u065F\u0670]/g, '').trim();
  if (!normArRoot || normArRoot.length > 3 || normArRoot === arPlain) return false;
  if (arPlain.endsWith('ة') || /^([وفبلك]?ال)/.test(arPlain)) return true;
  if (AR_NOMINAL_FA3IL.has(arPlain.replace(/ّ/g, ''))) return true;
  if (/^[\u0621-\u064A]َا[\u0621-\u064A]ِيَّ$/u.test(word.trim())) return true;
  return false;
}

const EMPTY_GLOSS_RE = /^(sem definição|-+|\.\.\.|…|\?)$/i;

export function cleanCrossLangGloss(
  raw: string | null | undefined,
  surface: string,
  lemma: string = surface,
  studyLang = '',
  targetLang = '',
): string | null {
  if (!raw) return null;
  const g = String(raw).trim();
  if (!g || EMPTY_GLOSS_RE.test(g)) return null;
  const crossLang = Boolean(studyLang && targetLang && studyLang !== targetLang);
  if (crossLang) return g;
  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036F]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, '')
      .trim();
  const ng = norm(g);
  for (const ref of [surface, lemma]) {
    const nr = norm(ref);
    if (nr && (ng === nr || ng === `to ${nr}` || ng === `o ${nr}` || ng === `a ${nr}`)) {
      return null;
    }
  }
  return g;
}
