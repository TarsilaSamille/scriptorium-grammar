// Substantivo hebraico (offline-first) — léxico + mishkalim + sufixos.
// Resolve o problema de entradas como הארץ (ha-aretz, "a terra", Gn 1:1):
// antes caíam no gerador verbal e "conjugavam" ארץ nos 7 binyanim — um verbo
// que não existe. Agora: clíticos (ה/ב/כ/ל/מ/ו/ש) + léxico de ~120 substantivos
// bíblicos com paradigma explícito + classes de mishkal (segolado m/f,
// qatal, feminina em ־ָה/־ֶת) com sufixos pronominais e construto.
// Usado por heb.ts: caminho substantivo tem prioridade; o verbal só abre
// com evidência morfológica (prefixos de yiqtol, sufixos de qatal, ל/m- etc.)
// ou raiz atestada como verbo.

import { semProto } from '../semProto';
import NOUN_LEXICON_JSON from '../../../tabelas/heb/substantivos.json';
import HEBREW_PROPER_JSON from '../../../tabelas/heb/nomes-proprios.json';
import PARTICLES_JSON from '../../../tabelas/heb/particulas.json';
import DUAL_NOUN_FIRST_JSON from '../../../tabelas/heb/substantivo-antes-de-verbo.json';
import EXTRA_VERB_ROOTS_JSON from '../../../tabelas/heb/raizes-verbais-extras.json';
import type { MorphTable } from '../morph-common';

export interface NounEntry {
  v: string; // absoluto singular vocalizado (אֶרֶץ)
  g: 'm' | 'f'; // gênero
  gloss: string; // PT
  pl?: string; // absoluto plural (אֲרָצוֹת)
  csg?: string; // construto singular (אֶרֶץ)
  cpl?: string; // construto plural (אַרְצוֹת)
  dual?: string; // dual (יָדַיִם)
  cdual?: string; // construto dual (יְדֵי)
  note?: string; // uso (gênero contraintuitivo, plural-only, duplo sentido…)
  /** Só existe no plural (שמים, מים): a linha "singular" é enganosa. */
  pluraliaTantum?: boolean;
  /** Raiz verbal aparentada (ירושלים ← שלם "paz") — exibida, sem paradigma. */
  root?: string;
  rootGloss?: string;
}

// Chave = consoantes mediais sem niqqud (ארץ, שמים, דבר…).
export const NOUN_LEXICON: Record<string, NounEntry> = semProto(NOUN_LEXICON_JSON) as unknown as Record<string, NounEntry>;

// Raízes que são substantivo comum E verbo: sem marca verbal, o substantivo vence.
// Léxico com chaves normalizadas (finais→mediais: ארץ→ארצ), pois a busca usa medial().
const LEX: Record<string, NounEntry> = semProto({});
for (const [k, v] of Object.entries(NOUN_LEXICON)) LEX[medial(k)] = v;
export function lookupNoun(consMedial: string): NounEntry | null {
  return LEX[consMedial] ?? null;
}

// Nomes próprios hebraicos frequentes (chave = consoantes mediais).
// Não flexionam: quem cai aqui recebe só identificação + significado,
// nunca os 7 binyanim nem paradigma de substantivo comum.
export interface HebrewProper {
  v: string;
  g: 'm' | 'f';
  gloss: string;
  note?: string;
  /** Raiz verbal da qual o nome deriva (ex. יוסף ← יסף "acrescentar").
   *  Mostrada no cartão com botão "Conjugar raiz" — o nome em si continua
   *  invariável, mas a raiz é importante (é ela que dá o sentido). */
  root?: string;
}
export const HEBREW_PROPER: Record<string, HebrewProper> = semProto(HEBREW_PROPER_JSON) as unknown as Record<string, HebrewProper>;
// Chaves normalizadas (finais→mediais: אברהם→אברהמ), pois a busca usa medial().
const PROPER_NORM: Record<string, HebrewProper> = semProto({});
for (const [k, v] of Object.entries(HEBREW_PROPER)) PROPER_NORM[medial(k)] = v;
export function lookupHebrewProper(consMedial: string): HebrewProper | null {
  return PROPER_NORM[consMedial] ?? null;
}
// Partículas invariáveis: não flexionam — recebem só nota, sem tabelas.
const PARTICLES: Record<string, string> = semProto(PARTICLES_JSON) as unknown as Record<string, string>;
// As chaves mantêm as finais ם/ן do texto; a consulta chega com מ/נ (medial).
// Normalizar as chaves uma vez recupera גם, אם, עם, מן e פן.
let particleNorm: Record<string, string> | null = null;

export function lookupParticle(consMedial: string): string | null {
  if (PARTICLES[consMedial]) return PARTICLES[consMedial];
  particleNorm ??= Object.fromEntries(
    Object.entries(PARTICLES).map(([k, v]) => [medial(consOf(k)), v]),
  );
  return particleNorm[medial(consMedial)] ?? null;
}

const DUAL_NOUN_FIRST = new Set<string>(DUAL_NOUN_FIRST_JSON);

// Verbos extras (além do ROOT_GLOSS de heb.ts) para reconhecer morfologia verbal.
export const EXTRA_VERB_ROOTS = new Set<string>(EXTRA_VERB_ROOTS_JSON);

const NIQQUD_RE = /[ְֱֲֳִֵֶַָֹֺֻּֽֿׁׂ֑-֮׀]/g;
const HEB_RE = '[אבגדהוזחטיכךלמםנןסעפףצץקרשת]';
const HEB_CHAR_RE = new RegExp(HEB_RE);

function stripVowels(s: string): string {
  return s.replace(NIQQUD_RE, '');
}
export function consOf(s: string): string {
  return Array.from(stripVowels(s))
    .filter((ch) => HEB_CHAR_RE.test(ch))
    .join('');
}
export function medial(s: string): string {
  return s
    .replace(/ך/g, 'כ')
    .replace(/ם/g, 'מ')
    .replace(/ן/g, 'נ')
    .replace(/ף/g, 'פ')
    .replace(/ץ/g, 'צ');
}

const CLITIC_NAME: Record<string, string> = {
  ו: 'וְ (= e)',
  ש: 'שֶׁ (= que)',
  ה: 'הַ (= o/a)',
  ב: 'בְּ (= em)',
  כ: 'כְּ (= como)',
  ל: 'לְ (= para)',
  מ: 'מִ (= de)',
};

/** Remove proclíticos com lastro no léxico: ש/ה/ב/כ/ל/מ só saem se o resto
 *  existir no léxico (בְּרֵאשִׁית→ראשית OK, mas שָׁמַיִם e מִצְרַיִם ficam intactos).
 *  ו (conjunção) sai livre; וַ/וָ (consecutivo) nunca sai. */
export function stripProclitics(vocalized: string): { base: string; clitics: string[] } {
  let rest = vocalized.trim();
  const clitics: string[] = [];
  const cutFirst = (): string => {
    const chars = Array.from(rest);
    let i = 0;
    while (i < chars.length && NIQQUD_RE.test(chars[i])) i++;
    if (i < chars.length) i++;
    while (i < chars.length && NIQQUD_RE.test(chars[i])) i++;
    return chars
      .slice(i)
      .join('')
      .replace(/^[\u05BC\u05BD\u05BF]/, '');
  };
  for (let pass = 0; pass < 3; pass++) {
    const letters = medial(consOf(rest));
    if (letters.length <= 3) break;
    if (lookupNoun(letters)) break; // palavra inteira no léxico: não mexe
    const head = letters[0];
    if (head === 'ו' && /^[\u05B7\u05B8]/.test(rest.slice(1))) break; // wayyiqtol
    if (head !== 'ו' && 'שהבכלמ'.includes(head) === false) break;
    const after = cutFirst();
    const afterCons = medial(consOf(after));
    if (head !== 'ו' && !lookupNoun(afterCons)) break; // sem lastro: não arranca
    rest = after;
    clitics.push(head);
  }
  return { base: rest, clitics };
}

/** Evidência morfológica de verbo na base vocalizada. */
export function looksVerbal(baseVow: string, verbSet: Set<string>): boolean {
  const v = baseVow;
  // wayyiqtol / yiqtol: וַיִּ/יִּ/תִּ/אֶ/נִ… no início
  if (/^וַ[יתאנ]/.test(v)) return true;
  if (/^[ית][ְִַָ]/.test(v) && verbSet.has(medial(consOf(v).slice(1)).slice(0, 3))) return true;
  // yiqtol hifil com sufixo objeto (יַנְחֵנִי): o patah no prefixo e o -נִי
  // colado não podem derrubar a leitura verbal.
  const obj = v.match(/^[ית][ְִַָ](.+?)(נִי|ךָ|וֹ|ָה|נוּ|כֶם|כֵן|ם|ן)$/);
  if (obj) {
    const c = medial(consOf(v));
    const stem = c.slice(1).replace(/(ני|ך|ו|ה|נו|כם|כן|ם|ן)$/, '');
    if (
      verbSet.has(stem) ||
      verbSet.has(`${stem}ה`) ||
      verbSet.has(stem.slice(0, 3))
    )
      return true;
  }
  if (/^[אנ][ְֶַָ]/.test(v) && consOf(v).length >= 4) {
    const cand = medial(consOf(v).slice(1));
    if (verbSet.has(cand.slice(0, 3)) || verbSet.has(cand.slice(-3))) return true;
  }
  // sufixos de qatal — só com lastro na raiz verbal
  const qm = v.match(/(תִּי|תָּ|תְּ|נוּ|תֶּם|תֶּן|וּ)$/);
  if (qm && consOf(v).length >= 4) {
    const core = medial(consOf(v)).slice(0, -consOf(qm[1]).length);
    if (verbSet.has(core) || verbSet.has(core.slice(0, 3)) || verbSet.has(core.slice(-3)))
      return true;
  }
  // infinitivo ל… / particípio מ… — só com lastro na raiz verbal
  if (/^ל[ְִַ]/.test(v) && consOf(v).length >= 4) {
    const core = medial(consOf(v).slice(1));
    if (verbSet.has(core) || verbSet.has(core.slice(0, 3)) || verbSet.has(core.slice(-3)))
      return true;
  }
  if (/^מ[ְִֶַ]/.test(v) && consOf(v).length >= 4 && !/^מַ[^\u05B9]*\u05B9/.test(v)) {
    const core = medial(consOf(v).slice(1));
    if (verbSet.has(core) || verbSet.has(core.slice(0, 3)) || verbSet.has(core.slice(-3)))
      return true;
  }
  // particípio plural sem niqqud (מדברים, משמרים): מ + raiz + ים/ות.
  // Só no plural: no singular (מזבח, משפט, משכן…) o מ pode ser da raiz e o
  // substantivo vence — restringir evita transformar "altar" em verbo.
  if (v.startsWith('מ') && !/^מַ[^\u05B9]*\u05B9/.test(v)) {
    const cons = medial(consOf(v));
    const pl = cons.endsWith('ימ') || cons.endsWith('ות') ? cons.slice(1, -2) : null;
    if (pl && (verbSet.has(pl) || verbSet.has(pl.slice(0, 3)) || verbSet.has(pl.slice(-3))))
      return true;
  }
  const toFinal = (s: string) =>
    s.replace(/[כמנפצ]$/, (c) => ({ כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' })[c] ?? c);
  const hasRoot = (s: string) => verbSet.has(s) || verbSet.has(toFinal(s));
  // hif‘il הִ…/הֶ…/הַ… (inclui guturais como הֶאֱמִין → אמן) e nif‘al נִ…/נֶ… (ex.: נִגְלָתָה → גלה)
  if (/^ה[ִֶַ]/.test(v) && consOf(v).length >= 4) {
    const core = medial(consOf(v).slice(1));
    const noMater =
      core.length === 4 ? `${core[0]}${core.slice(1, 3).replace(/[יו]/g, '')}${core[3]}` : core;
    if (hasRoot(core) || hasRoot(noMater) || hasRoot(core.slice(0, 3))) return true;
  }
  if (/^נ[ִֵַ]/.test(v) && consOf(v).length >= 3) {
    const core = medial(consOf(v).slice(1)).replace(/(תה|ת|נו|תם|תן|ו|ה)$/, '');
    if (hasRoot(core) || hasRoot(`${core}ה`) || hasRoot(core.slice(0, 3))) return true;
  }
  if (v.startsWith('הִ') && consOf(v).length >= 4) return true;
  return false;
}

export type NounClass = 'seg-m' | 'seg-f' | 'qatal' | 'fem-ah' | 'fem-et' | 'fem-it' | 'other';

export function guessClass(
  entry: NounEntry | null,
  cons: string,
): { cls: NounClass; inferred: boolean } {
  if (entry?.v) {
    // Entrada explicitamente masculina que termina em ה (רעה = pastor) não é
    // "feminino em ־ָה": o léxico manda sobre a forma. Senão os sufixos saíam
    // de רָעָה ("mal") em vez de רֹעִי ("meu pastor").
    if (entry.g === 'm' && cons.endsWith('ה') && cons.length >= 3)
      return { cls: 'other', inferred: false };
    if (cons.endsWith('ה') && cons.length > 2) return { cls: 'fem-ah', inferred: false };
    if (entry.g === 'm' && cons.endsWith('ת') && cons.length > 2)
      return { cls: 'other', inferred: false };
    if (cons.endsWith('ת') && cons.length > 2) {
      const isIt = /\u05B4\u05D9\u05EA$/.test(entry.v.normalize('NFD').replace(/[\u0591-\u05AF\u05BD\u05C1\u05C2]/g, ''));
      return { cls: isIt ? 'fem-it' : 'fem-et', inferred: false };
    }
    if (cons.length === 3) {
      // Segolado: CֶCֶC (segol em ambas as sílabas, ex. מֶלֶךְ, סֵפֶר, עֶבֶד).
      // דָּבָר, יוֹם, חֹשֶׁךְ etc. são qatal/padrão — NÃO segolados.
      // QA1219-A8: também os segolados com tsere/holem na 1ª sílaba (סֵפֶר,
      // חֵפֶץ, קֹדֶשׁ) e os de gutural (נַעַר); pontos/dagesh não atrapalham.
      const sk = entry.v
        .normalize('NFD')
        .replace(/[\u0591-\u05AF\u05BC\u05BD\u05C1\u05C2]/g, '')
        .replace(/\u05B0$/, '');
      const isSegol =
        /^[א-ת][\u05B6\u05B5\u05B9\u05B7][א-ת]\u05B6[א-ת]$/.test(sk) || /^[א-ת]\u05B7[אהחע]\u05B7[א-ת]$/.test(sk);
      return {
        cls: isSegol ? (entry.g === 'f' ? 'seg-f' : 'seg-m') : 'qatal',
        inferred: false,
      };
    }
    return { cls: 'other', inferred: false };
  }
  // Palpite para fora do léxico
  if (cons.endsWith('ה') && cons.length > 2) return { cls: 'fem-ah', inferred: true };
  if (cons.endsWith('ת') && cons.length > 2) return { cls: 'fem-et', inferred: true };
  if (cons.length === 3) return { cls: 'seg-m', inferred: true };
  return { cls: 'other', inferred: true };
}

const SUF_PERSONS = [
  '1ª sg (meu)',
  '2ª ms (teu)',
  '2ª fs (tua)',
  '3ª ms (dele)',
  '3ª fs (dela)',
  '1ª pl (nosso)',
  '2ª mpl (vosso)',
  '2ª fpl (vossa)',
  '3ª mpl (deles)',
  '3ª fpl (delas)',
];

/** Sufixos sobre o singular. Recebe o "tronco" pronto por classe. */
function sgSuffixes(stemA: string, stemB: string): string[] {
  // hateph seguido de shewa vira vogal plena (נַעֲר + ְךָ → נַעַרְךָ).
  const fix = (f: string) =>
    f.normalize('NFD').replace(/\u05B2([\u05D0-\u05EA]\u05BC?)\u05B0/, '\u05B7$1\u05B0').normalize('NFC');
  return sgSuffixesRaw(stemA, stemB).map(fix);
}
function sgSuffixesRaw(stemA: string, stemB: string): string[] {
  return [
    `${stemA}ִי`,
    `${stemA}ְךָ`,
    `${stemA}ֵךְ`,
    `${stemA}וֹ`,
    `${stemA}ָהּ`,
    `${stemA}ֵנוּ`,
    `${stemB}כֶם`,
    `${stemB}כֶן`,
    `${stemA}ָם`,
    `${stemA}ָן`,
  ];
}

/**
 * QA1219-A8: os troncos são remontados a partir das consoantes, o que apagava
 * o ponto do shin/sin (רְשָעִי) e o dagesh lene inicial. Devolve à N-ésima
 * consoante do tronco os pontos que ela tinha na palavra original.
 */
function restoreDots(stem: string, vow: string): string {
  const orig = Array.from(vow.normalize('NFD'));
  const marks: string[] = [];
  let ci = -1;
  for (const ch of orig) {
    if (/[\u05D0-\u05EA]/.test(ch)) {
      ci++;
      marks[ci] = '';
    } else if (ci >= 0 && /[\u05C1\u05C2]/.test(ch)) {
      marks[ci] += ch;
    } else if (ci === 0 && ch === '\u05BC') {
      marks[0] += ch;
    }
  }
  let out = '';
  let k = -1;
  for (const ch of Array.from(stem.normalize('NFD'))) {
    out += ch;
    if (/[\u05D0-\u05EA]/.test(ch)) {
      k++;
      const m = marks[k] ?? '';
      if (ch === 'ש' && /[\u05C1\u05C2]/.test(m)) out += m.replace(/\u05BC/g, '');
      if (k === 0 && m.includes('\u05BC') && /[בגדכפת]/.test(ch)) out += '\u05BC';
    }
  }
  return out.normalize('NFC');
}

function segStem(vow: string): string {
  // CֶCֶC → CַCְCְ (אַרְצ־): troca as duas primeiras vogais. QA1219-A8: o tipo
  // do segolado vem da 1ª vogal: tsere = qitl (סֵפֶר → סִפְר־; gutural → חֶפְצ־),
  // holem = qutl (קֹדֶשׁ → קָדְשׁ־), seghol/patah = qatl (מֶלֶךְ → מַלְכּ־).
  const c = consOf(vow);
  const [a, b, d] = Array.from(medial(c)).slice(0, 3);
  const nfd = vow.normalize('NFD');
  const v1 = nfd.match(/[\u05B0-\u05BB\u05C7]/)?.[0] ?? '';
  const first =
    v1 === '\u05B5' ? (/[אהחע]/.test(a) ? '\u05B6' : '\u05B4') : v1 === '\u05B9' ? '\u05B8' : '\u05B7';
  const dl = d && /[בגדכפת]/.test(d) ? '\u05BC' : '';
  // Gutural no meio leva hateph-patah, não shewa: נַעַר → נַעֲרִי.
  const mid = /[אהחע]/.test(b) ? '\u05B2' : '\u05B0';
  return restoreDots(`${a}${first}${b}${mid}${d}${dl}`, vow);
}

function qatalStems(vow: string): [string, string] {
  const c = Array.from(medial(consOf(vow))).slice(0, 3);
  if (c.length < 3) return [vow, vow];
  const [a, b, d] = c;
  // QA1219-A8: sufixo pesado sobre o construto: דְּבַרְכֶם (não *דִּבַרְכֶם).
  const sh = /[אהחע]/.test(a) ? '\u05B2' : '\u05B0';
  return [restoreDots(`${a}ְ${b}ָ${d}`, vow), restoreDots(`${a}${sh}${b}ַ${d}ְ`, vow)]; // דְּבָר / דְּבַרְ
}

function femAhStems(vow: string): [string, string] {
  // תּוֹרָה → tronco A תּוֹרָת / tronco B תּוֹרַתְ. ERR-265 (reteste 24/12): o
  // tronco perdia todas as vogais e o dagesh (תורָתִי, lido "tvrati"); agora
  // fica com a vocalização da base, sem o ־ָה final.
  const nfc = vow.normalize('NFC');
  const stemCore = /\u05B8ה$/.test(nfc) ? nfc.replace(/\u05B8ה$/, '') : stripVowels(vow).replace(/ה$/, '');
  return [`${stemCore}ָת`, `${stemCore}ַתְ`];
}

export interface NounAnalysis {
  baseVow: string; // base vocalizada p/ exibir
  entry: NounEntry | null;
  cls: NounClass;
  inferred: boolean;
  clitics: string[];
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
  titleExtra: string;
}

const CLS_LABEL: Record<NounClass, string> = {
  'seg-m': 'segolado masculino',
  'seg-f': 'segolado feminino',
  qatal: 'modelo qatal',
  'fem-ah': 'feminino em ־ָה',
  'fem-et': 'feminino em ־ֶת',
  'fem-it': 'feminino em ־ִית',
  other: 'padrão',
};

function withArticle(vow: string): string {
  // הַ antes de consoante comum; הָ antes de א/ע/ר átonos
  const first = medial(consOf(vow))[0] ?? '';
  const art = 'אער'.includes(first) ? 'הָ' : 'הַ';
  // QA1219-A8: o artigo dobra a consoante seguinte (dagesh forte): הַמֶּלֶךְ.
  // Guturais e ר não levam dagesh (ה/ח só com duplicação virtual).
  if ('אהחער'.includes(first)) return `${art}${vow}`;
  const nfd = vow.normalize('NFD');
  if (nfd.length > 1 && /[\u05D0-\u05EA]/.test(nfd[0]) && !/^.[\u0591-\u05C7]*\u05BC/.test(nfd)) {
    return `${art}${(nfd[0] + '\u05BC' + nfd.slice(1)).normalize('NFC')}`;
  }
  return `${art}${vow}`;
}

export function analyzeHebrewNoun(rawInput: string): NounAnalysis | null {
  const input = (rawInput || '').trim();
  if (!input) return null;
  const { base, clitics } = stripProclitics(input);
  const cons = medial(consOf(base));
  if (!cons) return null;
  const key = cons;
  const entry = lookupNoun(key);
  const { cls, inferred } = guessClass(entry, cons);
  const baseVow = entry?.v ?? base;
  const tables: MorphTable[] = [];
  const notes: string[] = [];
  const sec = baseVow;

  const cliticLabel = clitics.length
    ? clitics.map((c) => CLITIC_NAME[c] ?? c).join(' + ') +
      (entry ? ' + artigo assimilado quando houver' : '')
    : '—';

  // T1 — identificação
  const numNote = entry?.pluraliaTantum
    ? 'pluralia tantum (plural de extensão) — não existe singular no léxico'
    : entry && !entry.pl && !entry.dual
      ? 'singular tantum no léxico'
      : '';
  tables.push({
    caption: 'A palavra',
    head: ['campo', 'valor'],
    rows: [
      ['forma no texto', input],
      ['clíticos', cliticLabel],
      ['base', baseVow],
      ['classe', CLS_LABEL[cls] + (inferred ? ' (inferida — confira)' : '')],
      ['gênero', entry ? (entry.g === 'f' ? 'feminino' : 'masculino') : 'incerto (fora do léxico)'],
      ['significado', entry?.gloss ?? '—'],
      ...(entry?.root
        ? [
            [
              'raiz aparentada',
              `${entry.root} (“${entry.rootGloss ?? 'ver paradigma'}”)`,
            ] as string[],
          ]
        : []),
      ...(numNote ? [['número', numNote] as string[]] : []),
    ],
    section: sec,
  });

  // T2 — absoluto / construto / artigo
  const csg =
    entry?.csg ??
    (cls === 'seg-m' || cls === 'seg-f'
      ? baseVow
      : cls === 'fem-ah'
        ? femAhStems(baseVow)[0].replace(/ָת$/, 'ַת')
        : cls === 'qatal'
          ? qatalStems(baseVow)[0].replace(/^(.)ְ(.)ָ(.)$/, '$1ְ$2ַ$3')
          : baseVow);
  const hasPl = !!entry?.pl;
  const cpl = entry?.cpl ?? '';
  tables.push({
    caption: 'Absoluto · construto · com artigo',
    head: ['', 'absoluto', 'construto (“X de…”)', 'com artigo'],
    rows: [
      ...(entry?.pluraliaTantum
        ? []
        : [['singular', baseVow, csg, withArticle(baseVow)] as string[]]),
      ...(hasPl ? [['plural', entry!.pl!, cpl || '—', withArticle(entry!.pl!)] as string[]] : []),
      ...(entry?.dual
        ? [
            [
              'dual',
              entry.dual,
              entry.cdual ??
                (/\u05B7?\u05D9\u05B4\u05DD$/.test(entry.dual.normalize('NFC'))
                  ? `${entry.dual.normalize('NFC').replace(/\u05B7?\u05D9\u05B4\u05DD$/, '')}ֵי`
                  : '—'),
              withArticle(entry.dual),
            ] as string[],
          ]
        : []),
    ],
    note: 'O construto liga duas palavras (דְּבַר־יְהוָה “a palavra do SENHOR”); o artigo some no construto e reaparece no 2º termo.',
    section: sec,
  });

  // T3 — sufixos sobre o singular
  let sA = '',
    sB = '';
  if (cls === 'seg-m' || cls === 'seg-f') {
    const s = segStem(baseVow);
    sA = s;
    sB = `${s}ְ`;
  } else if (cls === 'qatal' && /\u05D5[\u05B9\u05BC]|\u05B4\u05D9/.test(baseVow.normalize('NFD'))) {
    // QA1219-A8: vogal longa escrita com mater (יוֹם, סוּס, שִׁיר) não reduz:
    // יוֹמִי, não יְוָמִי.
    const fixed = baseVow.normalize('NFC').replace(/[ךםןףץ]([\u0591-\u05C7]*)$/, (m, marks) => medial(m[0]) + marks.replace(/\u05B0/g, ''));
    sA = fixed;
    sB = `${fixed}ְ`;
  } else if (cls === 'qatal') {
    const [a, b] = qatalStems(baseVow);
    sA = a;
    sB = b;
  } else if (cls === 'fem-ah') {
    const [a, b] = femAhStems(baseVow);
    sA = a;
    sB = b;
  } else if (cls === 'fem-et' || cls === 'fem-it') {
    sA = baseVow;
    sB = `${baseVow}ְ`;
  } else if (cls === 'other' && entry?.csg && /\u05D5\u05B9|\u05D5\u05BC/.test(entry.csg.normalize('NFD'))) {
    // ERR-495: שָׁלוֹם → construto שְׁלוֹם, sufixos sobre ele (שְׁלוֹמִי, שְׁלוֹמְךָ).
    const fixed = entry.csg.normalize('NFC').replace(/[ךםןףץ]([\u0591-\u05C7]*)$/, (m, marks) => medial(m[0]) + marks.replace(/\u05B0/g, ''));
    sA = fixed;
    sB = `${fixed}ְ`;
  } else if (cls === 'other' && entry?.g === 'm' && cons.endsWith('ת') && entry.csg) {
    // ERR-931: בַּיִת → construto בֵּית, sufixos sobre ele (בֵּיתִי, בֵּיתְךָ, בֵּיתוֹ).
    sA = entry.csg;
    sB = `${entry.csg}ְ`;
  } else if (entry?.g === 'm' && cons.endsWith('ה') && cons.length >= 3) {
    // Lamed-he masculino (רֹעֶה): tema = base sem a vogal final + ה.
    const stem = baseVow.replace(/ֶה$/, '');
    sA = stem;
    sB = `${stem}ְ`;
  }
  // Pataḥ furtivo (רוּחַ, יָדוּעַ) só existe no fim da palavra: com sufixo some
  // (רוּחִי, não *רוּחִַי com duas vogais na mesma letra).
  const semFurtivo = (x: string) => x.normalize('NFC').replace(/([חעה]\u05BC?)\u05B7$/, '$1');
  sA = sA && semFurtivo(sA);
  sB = sB && sB.normalize('NFC').replace(/([חעה]\u05BC?)\u05B7(\u05B0)$/, '$1$2');
  const IRREG_SG_SUFFIXES: Record<string, string[]> = {
    בנ: ['בְּנִי', 'בִּנְךָ', 'בְּנֵךְ', 'בְּנוֹ', 'בְּנָהּ', 'בְּנֵנוּ', 'בִּנְכֶם', 'בִּנְכֶן', 'בְּנָם', 'בְּנָן'],
  };
  const irregSg = IRREG_SG_SUFFIXES[cons];
  if (irregSg) {
    tables.push({
      caption: 'Sufixos pronominais — singular (“meu filho”, “teu filho”…) ',
      head: ['pessoa', 'forma'],
      rows: SUF_PERSONS.map((p, i) => [p, irregSg[i]]),
      note: 'Ex.: בְּנִי “meu filho”, בִּנְךָ “teu filho”, בְּנוֹ “o filho dele”.',
      section: sec,
    });
  } else if (sA) {
    tables.push({
      caption: 'Sufixos pronominais — singular (“minha terra”, “tua palavra”…) ',
      head: ['pessoa', 'forma'],
      rows: SUF_PERSONS.map((p, i) => [p, sgSuffixes(sA, sB)[i].normalize('NFC').replace(/([חעה]\u05BC?)(?:\u05B7([\u05B0-\u05B6\u05B8-\u05BB])|([\u05B0-\u05B6\u05B8-\u05BB])\u05B7)/g, '$1$2$3')]),
      note: 'Ex.: אַרְצִי “minha terra”, דְּבָרְךָ “tua palavra”, תּוֹרָתוֹ “a lei dele”.',
      section: sec,
    });
  }

  // T4 — sufixos sobre o plural
  if (entry?.pl) {
    const plStem = stripVowels(entry.pl).replace(/ם$/, '');
    const femPl = medial(consOf(entry.pl)).endsWith('ות');
    // Plural feminino: o tema é o plural vocalizado (תּוֹרוֹתַי, não תורותַי).
    const femStem = entry.pl.normalize('NFC');
    const forms = femPl
      ? [
          `${femStem}ַי`,
          `${femStem}ֶיךָ`,
          `${femStem}ַיִךְ`,
          `${femStem}ָיו`,
          `${femStem}ֶיהָ`,
          `${femStem}ֵינוּ`,
          `${femStem}ֵיכֶם`,
          `${femStem}ֵיכֶן`,
          `${femStem}ֵיהֶם`,
          `${femStem}ֵיהֶן`,
        ]
      : (() => {
          // ERR-134: o plural masculino já termina em -ִים; somar -ַי ao tema
          // consonantal "בני" duplicava o yod (בניַי). Tema leve = plural
          // absoluto sem -ִים (בָּנַי); tema pesado = construto sem -ֵי (בְּנֵיכֶם).
          const plNfd = entry.pl.normalize('NFD');
          const light = /\u05B4[\u05BC\u05C1\u05C2]*ים$/.test(plNfd)
            ? plNfd.replace(/\u05B4([\u05BC\u05C1\u05C2]*)ים$/, '$1').normalize('NFC')
            : /\u05B4?ים$/.test(entry.pl)
              ? entry.pl.replace(/\u05B4?ים$/, '')
              : plStem.replace(/י$/, '');
          const heavy = entry.cpl && /\u05B5י$/.test(entry.cpl)
            ? entry.cpl.replace(/\u05B5י$/, '')
            : light;
          return [
            `${light}ַי`,
            `${light}ֶיךָ`,
            `${light}ַיִךְ`,
            `${light}ָיו`,
            `${light}ֶיהָ`,
            `${light}ֵינוּ`,
            `${heavy}ֵיכֶם`,
            `${heavy}ֵיכֶן`,
            `${heavy}ֵיהֶם`,
            `${heavy}ֵיהֶן`,
          ].map((x) => x.normalize('NFC'));
        })();
    tables.push({
      caption: 'Sufixos pronominais — plural (“minhas palavras”…) ',
      head: ['pessoa', 'forma'],
      rows: SUF_PERSONS.map((p, i) => [p, forms[i]]),
      note: 'Ex.: דְּבָרַי “minhas palavras”, בָּנָיו “os filhos dele”.',
      section: sec,
    });
  }

  // T5 — dual com sufixo (só se houver dual)
  if (entry?.dual) {
    // ERR-267 (reteste 24/12): sem vogais o ־ַיִם não saía e ficava עיניםַי.
    const dualNfc = entry.dual.normalize('NFC');
    const d0 = /\u05B7?\u05D9\u05B4\u05DD$/.test(dualNfc)
      ? dualNfc.replace(/\u05B7?\u05D9\u05B4\u05DD$/, '')
      : stripVowels(entry.dual).replace(/ים$/, '');
    const cdual = entry.cdual ?? `${d0}ֵי`;
    tables.push({
      caption: 'Dual com sufixo',
      head: ['pessoa', 'forma'],
      rows: [
        ['1ª sg (minhas duas…)', `${d0}ַי`],
        ['2ª ms', `${d0}ֶיךָ`],
        ['3ª ms', `${d0}ָיו`],
        ['1ª pl', `${d0}ֵינוּ`],
        ['3ª mpl', `${cdual}הֶם`],
      ],
      note: 'Ex.: עֵינַי “meus olhos”, יָדֶיךָ “tuas mãos”.',
      section: sec,
    });
  }

  if (entry?.note) notes.push(entry.note);
  if (inferred)
    notes.push(
      'Fora do léxico: classe e formas INFERIDAS pela regra — confira no dicionário da aba Leitura.',
    );
  if (DUAL_NOUN_FIRST.has(key))
    notes.push(
      'Esta raiz também é verbal — pesquise a forma verbal (ex. futuro com י/ת) para ver a conjugação.',
    );

  return {
    baseVow,
    entry,
    cls,
    inferred,
    clitics,
    tables,
    notes,
    gloss: entry?.gloss,
    titleExtra: `${baseVow} · substantivo ${entry ? (entry.g === 'f' ? 'feminino' : 'masculino') : ''}${entry?.gloss ? ` · “${entry.gloss}”` : ''}`,
  };
}

export { DUAL_NOUN_FIRST };
