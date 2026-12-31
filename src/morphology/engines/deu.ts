// Motor local de morfologia do alemão (offline-first).
// Verbo: presente, pretérito, perfeito, mais-que-perfeito, futuro I/II,
// conjuntivo I/II (II dos fortes com umlaut: gäbe, käme), imperativo,
// infinitivos, particípios — + substantivo (gênero, plural, 4 casos)
// e adjetivo (por posição).
// Verbos irregulares frequentes com tabelas próprias; resto segue o
// paradigma fraco/forte + prefixo separável. Mesma interface MorphTable[]
// dos módulos grego (grc.ts), hebraico (heb.ts) e latino (lat.ts).
// Fonte de referência/enriquecimento ao vivo: Wiktionary (sem chave).
import { semProto } from '../semProto';
import DE_MODAIS_JSON from '../../../tabelas/de/modais.json';
import PLURAL_IRREG_JSON from '../../../tabelas/de/plurais-irregulares.json';
import DE_PRETERITE_JSON from '../../../tabelas/de/preteritos.json';
import DE_UMLAUT_PL_JSON from '../../../tabelas/de/plurais-com-umlaut.json';
import DEMONSTRATIVES_JSON from '../../../tabelas/de/demonstrativos.json';
import GERMAN_KIND_LABEL_JSON from '../../../tabelas/de/rotulos.json';
import DE_GLOSS_JSON from '../../../tabelas/de/glosas-motor.json';
import STRONG_JSON from '../../../tabelas/de/verbos-fortes.json';
import MIXED_JSON from '../../../tabelas/de/verbos-mistos.json';
import INSEPARABLE_JSON from '../../../tabelas/de/prefixos-inseparaveis.json';
import KONJ2_STEM_FIX_JSON from '../../../tabelas/de/konjunktiv2-radicais.json';
import COM_PREFIXO from '../../../tabelas/de/verbos-com-prefixo.json';
import NAO_SEPARAVEIS_JSON from '../../../tabelas/de/verbos-nao-separaveis.json';
import SEPARABLE_JSON from '../../../tabelas/de/prefixos-separaveis.json';
import IRREGULARS_JSON from '../../../tabelas/de/verbos-irregulares.json';
import MODALS_JSON from '../../../tabelas/de/verbos-modais.json';
import DE_NIS_FEM_JSON from '../../../tabelas/de/femininos-nis.json';
import DE_NOUNS_JSON from '../../../tabelas/de/substantivos.json';
import DE_NOUN_ADJ_JSON from '../../../tabelas/de/substantivos-adjetivais.json';
import DE_WEAK_MASC_JSON from '../../../tabelas/de/masculinos-fracos.json';
import DE_SG_OF_PL_JSON from '../../../tabelas/de/plurais.json';
import DE_ADJ_COMMON_JSON from '../../../tabelas/de/adjetivos.json';
import DE_GRAUS_JSON from '../../../tabelas/de/graus-irregulares.json';
import DE_NOUN_ISCH_JSON from '../../../tabelas/de/substantivos-isch.json';
import DE_SURFACE_LEMMA_JSON from '../../../tabelas/de/formas-verbais.json';
import DE_CLOSED_JSON from '../../../tabelas/de/classe-por-palavra.json';
import { detectProperNoun } from '../properNouns';
import { lazyLemmaIndex, lemmaOfForm } from '../fullIndex';
import { table, properNounTable, NOTE_PROPER, SEC_IND, HEAD6, type MorphTable, invariantResult } from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type GermanKind =
  | 'verb-weak'
  | 'verb-strong'
  | 'verb-irregular'
  | 'verb-modal'
  | 'noun'
  | 'adjective'
  | 'pronoun'
  | 'proper'
  | 'numeral'
  | 'adverb'
  | 'preposition'
  | 'conjunction'
  | 'article'
  | 'unknown';

export interface GermanAnalysis {
  lemma: string;
  kind: GermanKind;
  stem: string;
  prefix: string;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlDe = (lemma: string): string => wiktionaryUrl(lemma, 'German');

export const GERMAN_KIND_LABEL: Record<GermanKind, string> = semProto(GERMAN_KIND_LABEL_JSON) as unknown as Record<GermanKind, string>;



// Glossário PT dos verbos/substantivos mais frequentes na LUT.
const DE_GLOSS: Record<string, string> = semProto(DE_GLOSS_JSON) as unknown as Record<string, string>;

// Verbos fortes: infinitivo → [3sg presente, pretérito 3sg, particípio II, usa-sein?]
const STRONG: Record<string, [string, string, string, boolean]> = semProto(STRONG_JSON) as unknown as Record<string, [string, string, string, boolean]>;

// Verbos mistos (tema muda, desinências fracas): nennen → nannte → genannt.
const MIXED: Record<string, [string, string, string]> = semProto(MIXED_JSON) as unknown as Record<string, [string, string, string]>;

// über-, unter-, wider-, voll-, hinter- costumam ser átonos (inseparáveis); um-,
// durch- e wieder- só nos verbos da lista. Exceções em tabelas/de/verbos-com-prefixo.json.
const ATONOS = ['über', 'unter', 'hinter', 'wider', 'voll'];
const SEPARA_MESMO_ASSIM = new Set(COM_PREFIXO.separaveisComSentidoProprio);
const INSEPARAVEIS_INTEIROS = new Set(COM_PREFIXO.inseparaveis);
const SEM_GE = new Set(COM_PREFIXO.semGe);
const COM_SEIN = new Set(COM_PREFIXO.sein);
const FRACOS = new Set(COM_PREFIXO.fracosApesarDaBase);
const PREFIXOS_ATONOS = INSEPARABLE_JSON as unknown as string[];

/** Prefixo átono do verbo (verstehen → ver, übersetzen → über), ou ''. */
function prefixoAtono(inf: string): string {
  if (SEPARA_MESMO_ASSIM.has(inf)) return '';
  const forte = ATONOS.find((p) => inf.startsWith(p) && inf.length >= p.length + 4);
  if (forte) return forte;
  if (INSEPARAVEIS_INTEIROS.has(inf)) return /^(um|durch|wieder)/.exec(inf)?.[1] ?? '';
  return '';
}

const INSEPARABLE = PREFIXOS_ATONOS;
const prefixosDe = (inf: string): string[] => {
  const p = prefixoAtono(inf);
  return p ? [p] : INSEPARABLE;
};

/** Forte com prefixo inseparável (vergeben, erkennen…): sem ge- no particípio. */
function inseparableStrong(inf: string): [string, string, string, boolean] | undefined {
  if (FRACOS.has(inf)) return undefined;
  for (const p of prefixosDe(inf)) {
    if (!inf.startsWith(p) || inf.length < p.length + 4) continue;
    const s = STRONG[inf.slice(p.length)];
    if (!s) continue;
    const [sg3, pret3, part2] = s;
    // O auxiliar é do verbo inteiro: ich bin gegangen, mas ich habe begangen.
    return [p + sg3, p + pret3, p + part2.replace(/^ge/, ''), COM_SEIN.has(inf)];
  }
  return undefined;
}

/** Misto com prefixo inseparável (erkennen → erkannte → erkannt). */
function inseparableMixed(inf: string): [string, string, string] | undefined {
  for (const p of prefixosDe(inf)) {
    const m = inf.startsWith(p) ? MIXED[inf.slice(p.length)] : undefined;
    if (m) return [p + m[0], p + m[1].replace(/^ge/, ''), p + m[2]];
  }
  return undefined;
}

/** Fraco sem ge- no particípio: prefixo inseparável (verkauft) ou -ieren (regiert). */
function semGe(inf: string): boolean {
  if (/ieren$/.test(inf) || SEM_GE.has(inf) || prefixoAtono(inf)) return true;
  if (/^(be[iu]|ge[iu]|beten|enden)/.test(inf) && !/^beu(n|r)|^be(un|ur)/.test(inf)) return false;
  return INSEPARABLE.some((p) => {
    const resto = inf.startsWith(p) ? stemOf(inf.slice(p.length)) : '';
    return /[aeiouäöü]/.test(resto) && !/^(.)\1/.test(resto);
  });
}

// Exceções do conjuntivo II forte (pretérito → tema com umlaut).
const KONJ2_STEM_FIX: Record<string, string> = semProto(KONJ2_STEM_FIX_JSON) as unknown as Record<string, string>;

// Prefixos separáveis comuns.
const SEPARABLE = SEPARABLE_JSON as unknown as string[];
const NAO_SEPARAVEIS: ReadonlySet<string> = new Set(NAO_SEPARAVEIS_JSON as unknown as string[]);

function splitPrefix(inf: string): { prefix: string; base: string } {
  const low = inf.toLowerCase();
  // antworten, herrschen, beißen: começam como prefixo, mas são a raiz inteira.
  if (NAO_SEPARAVEIS.has(low) || prefixoAtono(low)) return { prefix: '', base: inf };
  for (const p of [...SEPARABLE].sort((a, b) => b.length - a.length)) {
    if (low.startsWith(p) && (low.length > p.length + 3 || (low === `${p}tun` && p !== 'ver'))) {
      const base = inf.slice(p.length);
      if (base.endsWith('en') || base.endsWith('n'))
        return { prefix: inf.slice(0, p.length), base };
    }
  }
  return { prefix: '', base: inf };
}

function stemOf(inf: string): string {
  if (inf.endsWith('en')) return inf.slice(0, -2);
  if (inf.endsWith('n')) return inf.slice(0, -1);
  return inf;
}

// -d/-t e consoante + m/n (segnen, rechnen, öffnen, atmen): segnet, segnete, gesegnet.
const NEEDS_E = (stem: string): boolean => /[dt]$|(?:ch|[bcdfgkpstvwxz])[mn]$/.test(stem);
/** 1ª pessoa: wandeln → ich wandle. */
const ichForm = (stem: string): string => (/[^aeiouäöü]el$/.test(stem) ? `${stem.slice(0, -2)}le` : `${stem}e`);
const SIBILANT = (stem: string): boolean => /[sßxz]$/.test(stem);

/** du-forma: deriva da 3sg (gibt→gibst, sieht→siehst, isst→isst, lädt→lädst). */
function duForm(stem: string, sg3: string): string {
  // tritt, gilt, flicht: o -t da 3ª pessoa já é do tema (du trittst, giltst, flichtst).
  if (NEEDS_E(stem) && !sg3.endsWith('et')) return (sg3.endsWith('tt') || !sg3.endsWith('dt') ? sg3 : sg3.slice(0, -1)) + 'st';
  const base = sg3.endsWith('t') ? sg3.slice(0, -1) : stem;
  if (SIBILANT(base)) return base + 't';
  if (NEEDS_E(base)) return base + 'est';
  return base + 'st';
}

/** er-forma fraca: arbeitet (tema em -d/-t leva -e-). */
function erFormWeak(stem: string): string {
  if (NEEDS_E(stem)) return stem + 'et';
  return stem + 't';
}

/** Tema do conjuntivo II forte: gab→gäb, kam→käm, fand→fänd (starb→stürb). */
function konj2Stem(pret3: string): string {
  if (KONJ2_STEM_FIX[pret3]) return KONJ2_STEM_FIX[pret3];
  return pret3.replace(/a/g, 'ä').replace(/o/g, 'ö').replace(/u/g, 'ü');
}

/** Konjunktiv I: tema do infinitivo + -e/-est/-e/-en/-et/-en. */
function konj1Forms(inf: string): string[] {
  const st = stemOf(inf);
  if (!inf.endsWith('en')) {
    const eu = ichForm(st);
    return /eln$/.test(inf) ? [eu, `${st}st`, eu, inf, `${st}t`, inf] : [eu, `${st}est`, eu, inf, `${st}et`, inf];
  }
  return [`${st}e`, `${st}est`, `${st}e`, `${st}en`, `${st}et`, `${st}en`];
}

function konj2Forms(pret3: string): string[] {
  const s = konj2Stem(pret3).replace(/ie$/, 'i'); // schrie → schriest, nunca *schrieest
  return [`${s}e`, `${s}est`, `${s}e`, `${s}en`, `${s}et`, `${s}en`];
}

const SEC_KONJ = 'Conjuntivo (Konjunktiv)';
// O alemão junta os três infinitivos numa seção só; o texto não é o do
// português, então a constante fica local.
const SEC_IMP = 'Imperativo · infinitivo · particípio';

interface IrregularEntry {
  label: string;
  tables: MorphTable[];
  notes: string[];
}

function fullTables(
  display: string,
  pres: string[],
  pret: string[],
  part2: string,
  aux: 'haben' | 'sein',
  konj2?: string[],
  prefix = '',
  sepNote?: string,
  impSg?: string,
): { tables: MorphTable[]; notes: string[] } {
  const notes = sepNote ? [sepNote] : [];
  const g = (f: string) => (prefix ? `${f} ${prefix}` : f);
  const k2 = (konj2 ?? pret).map(g);
  const tables: MorphTable[] = [
    table(
      `Presente (Präsens) — ${display}`,
      ['', ...HEAD6.slice(1)],
      [['forma', ...pres.map(g)]],
      undefined,
      SEC_IND,
    ),
    table(
      `Pretérito (Präteritum) — ${display}`,
      ['', ...HEAD6.slice(1)],
      [['forma', ...pret.map(g)]],
      undefined,
      SEC_IND,
    ),
    table(
      `Perfeito / mais-que-perfeito — ${display}`,
      ['tempo', 'forma'],
      [
        // ERR-635: cada alternativa leva o particípio ("bin … gewesen"), senão "bin" sozinho
        // contava todas as ocorrências do auxiliar.
        ['perfeito', aux === 'sein' ? `bin … ${part2} / ist … ${part2}` : `habe … ${part2} / hat … ${part2}`],
        ['ex.: 1ª sg', aux === 'sein' ? `ich bin ${part2}` : `ich habe ${part2}`],
        ['m-q-perfeito', `${aux === 'sein' ? 'war …' : 'hatte …'} ${part2}`],
      ],
      `Perfeito = ${aux} + particípio II; mais-que-perfeito = ${aux === 'sein' ? 'war' : 'hatte'} + particípio II.`,
      SEC_IND,
    ),
    table(
      `Futuro I / II — ${display}`,
      ['tempo', 'forma'],
      [
        ['futuro I', `werde … ${display} / wird … ${display}`],
        ['futuro II', `werde … ${part2} ${aux === 'sein' ? 'sein' : 'haben'}`],
      ],
      'Futuro I = werden + infinitivo; futuro II = werden + particípio II + sein/haben.',
      SEC_IND,
    ),
    table(
      `Conjuntivo I / II — ${display}`,
      ['modo', ...HEAD6.slice(1)],
      [
        // ERR-136: Konjunktiv I = tema do infinitivo + -e/-est/-e/-en/-et/-en
        // (gehe, gehest, gehe…), nunca cópia do indicativo (gehst/geht).
        ['konj. I', ...konj1Forms(display).map((f) => g(f))],
        ['konj. II', ...k2],
      ],
      'Konjunktiv I (discurso indireto) deriva do presente; II (irreal, “se…”) deriva do pretérito com umlaut nos fortes (käme, gäbe).',
      SEC_KONJ,
    ),
    table(
      `Imperativo · infinitivos · particípios — ${display}`,
      ['categoria', 'forma', 'exemplo'],
      [
        ['imperativo sg', g(impSg ?? ichForm(stemOf(display))), '—'],
        ['imperativo pl', g(pres[4]), '—'],
        ['infinitivo', `${display}`, `zu ${display}`],
        (() => {
          // QA1219-A11: o exemplo era fixo («der Betende») para todo verbo.
          const p1 = /n$/.test(display) ? `${display}d` : `${stemOf(display)}end`;
          return ['particípio I', p1, `der ${p1.charAt(0).toUpperCase()}${p1.slice(1)}e (substantivado)`];
        })(),
        // QA1219-A11: «der Geheiligte» era fixo também aqui (gehen → gegangen).
        ['particípio II', part2, `als Adjektiv: die ${String(part2).replace(/^.*\s/, '')}e …`],
      ],
      undefined,
      SEC_IMP,
    ),
  ];
  return { tables, notes };
}

const IRREGULARS: Record<string, IrregularEntry> = semProto(IRREGULARS_JSON) as unknown as Record<string, IrregularEntry>;

const MODALS: Record<string, [string, string, string]> = semProto(MODALS_JSON) as unknown as Record<string, [string, string, string]>;

function modalFull(inf: string): { tables: MorphTable[]; notes: string[] } {
  const forms: Record<string, string[][]> = semProto(DE_MODAIS_JSON) as unknown as Record<string, string[][]>;
  const [pres, pret, konj1, konj2] = forms[inf];
  const [, , part2] = MODALS[inf];
  return {
    tables: [
      table(
        `Presente (Präsens) — ${inf}`,
        ['', ...HEAD6.slice(1)],
        [['forma', ...pres]],
        undefined,
        SEC_IND,
      ),
      table(
        `Pretérito (Präteritum) — ${inf}`,
        ['', ...HEAD6.slice(1)],
        [['forma', ...pret]],
        undefined,
        SEC_IND,
      ),
      table(
        `Perfeito · futuro — ${inf}`,
        ['tempo', 'forma'],
        [
          ['perfeito', `habe … ${part2} / … ${inf} (duplo infinitivo: er hat kommen können)`],
          ['futuro I', `werde … ${inf}`],
        ],
        undefined,
        SEC_IND,
      ),
      table(
        `Conjuntivo I / II — ${inf}`,
        ['modo', ...HEAD6.slice(1)],
        [
          ['konj. I', ...konj1],
          ['konj. II', ...konj2],
        ],
        undefined,
        SEC_KONJ,
      ),
      table(
        `Particípios — ${inf}`,
        ['categoria', 'forma', 'nota'],
        [
          ['part. I', `${stemOf(inf)}end`, ''],
          ['part. II', part2, 'com outro infinitivo usa-se o infinitivo: hat … können'],
        ],
        undefined,
        SEC_IMP,
      ),
    ],
    notes: [
      'Modais regem infinitivo sem zu (ich muss gehen). No perfeito com outro verbo usam o “Ersatzinfinitiv”.',
    ],
  };
}

// Femininos em -nis (os demais -nis são neutros: Geheimnis, Zeugnis).
const DE_NIS_FEM = new Set<string>(DE_NIS_FEM_JSON);
// Masculinos fracos (n-Deklination): den/dem/des Menschen.
const DE_WEAK_MASC = new Set<string>(DE_WEAK_MASC_JSON);
// ERR-131/GRAM-76: plural (ou dativo plural) → singular do lema.
const DE_SG_OF_PL: Record<string, string> = semProto(DE_SG_OF_PL_JSON) as unknown as Record<string, string>;

// Gênero e plural conferidos (Lutherbibel 1912): vencem qualquer heurística.
const DE_NOUNS: Record<string, [string, string]> = semProto({});
for (const [w, d] of Object.entries(DE_NOUNS_JSON as unknown as Record<string, [string, string]>)) DE_NOUNS[w.toLowerCase()] = d;
const DE_NOUN_KEYS = Object.keys(DE_NOUNS).filter((k) => k.length >= 4).sort((a, b) => b.length - a.length);
const DE_ART_LABEL: Record<string, string> = { der: 'der (masc.)', die: 'die (fem.)', das: 'das (neutro)' };

/** Gênero e plural do dicionário; o composto herda da última parte (Feigenbaum → Baum). */
function dadosDoNome(word: string): [string, string] | null {
  const low = word.toLowerCase();
  if (DE_NOUNS[low]) return DE_NOUNS[low];
  const fim = DE_NOUN_KEYS.find((k) => low.length >= k.length + 3 && low.endsWith(k));
  if (!fim) return null;
  const [art, pl] = DE_NOUNS[fim];
  return [art, pl === '—' ? pl : word.slice(0, -fim.length) + pl.toLowerCase()];
}

const DE_NOUN_ADJ = new Set<string>(DE_NOUN_ADJ_JSON.masculinosOuFemininos);
const DE_NOUN_ADJ_N = new Set<string>(DE_NOUN_ADJ_JSON.neutros);

/** Adjetivo usado como substantivo: der Weise / ein Weiser, das Gute. */
function substantivoAdjetival(rawWord: string): ReturnType<typeof nounTables> | null {
  const low = rawWord.toLowerCase();
  const hohe = /^hohe[rn]?priester$/.test(low);
  const base = low.replace(/[rns]$/, '');
  const neutro = DE_NOUN_ADJ_N.has(low) || DE_NOUN_ADJ_N.has(base);
  if (!hohe && !neutro && !DE_NOUN_ADJ.has(low) && !(DE_NOUN_ADJ.has(base) && !DE_NOUNS[low])) return null;
  const b0 = hohe ? 'Hohe' : (neutro ? (DE_NOUN_ADJ_N.has(low) ? low : base) : DE_NOUN_ADJ.has(low) ? low : base);
  const W = b0.charAt(0).toUpperCase() + b0.slice(1);
  const f = (end: string) => (hohe ? `${W}${end}priester` : `${W}${end}`);
  const gs = hohe ? 's' : '';
  const dp = hohe ? 'n' : '';
  const rows = neutro
    ? [
        ['nominativo', `das ${f('')}`, `${f('s')}`, `die ${f('n')}`],
        ['genitivo', `des ${f('n')}`, `${f('n')}`, `der ${f('n')}`],
        ['dativo', `dem ${f('n')}`, `${f('m')}`, `den ${f('n')}`],
        ['acusativo', `das ${f('')}`, `${f('s')}`, `die ${f('n')}`],
      ]
    : [
        ['nominativo', `der ${f('')}`, `ein ${f('r')}`, `die ${f('n')} / ${f('')}`],
        ['genitivo', `des ${f('n')}${gs}`, `eines ${f('n')}${gs}`, `der ${f('n')} / ${f('r')}`],
        ['dativo', `dem ${f('n')}`, `einem ${f('n')}`, `den ${f('n')}${dp}`],
        ['acusativo', `den ${f('n')}`, `einen ${f('n')}`, `die ${f('n')} / ${f('')}`],
      ];
  const gender = neutro ? 'das (neutro)' : 'der (masc.)';
  return {
    gender,
    plural: f('n'),
    tables: [
      table(
        `Declinação — ${f('')} (${neutro ? 'das' : hohe ? 'der' : 'der / die'}) · adjetivo substantivado`,
        ['caso', neutro ? 'com das' : 'com der', neutro ? 'sem artigo' : 'com ein', 'plural'],
        rows,
        hohe
          ? 'O adjetivo hoher também se declina dentro da palavra: der Hohepriester, des Hohenpriesters, ein Hoherpriester.'
          : neutro
            ? 'Adjetivo usado como substantivo: declina como adjetivo (das Gute, etwas Gutes).'
            : `Adjetivo usado como substantivo: declina como adjetivo. Para mulher: die ${f('')}, der ${f('n')}.`,
        'Substantivo',
      ),
    ],
    notes: [`Declina como adjetivo: depois de der usa-se ${f('')}; depois de ein, ${f(neutro ? 's' : 'r')}.`],
  };
}

function nounTables(rawWord: string): {
  tables: MorphTable[];
  notes: string[];
  gender: string;
  plural: string;
} {
  const adjetival = substantivoAdjetival(rawWord);
  if (adjetival) return adjetival;
  const low = rawWord.toLowerCase();
  const dado = dadosDoNome(rawWord ? rawWord.charAt(0).toUpperCase() + rawWord.slice(1) : rawWord);
  const word = rawWord ? rawWord.charAt(0).toUpperCase() + rawWord.slice(1) : rawWord;
  // Heurística de gênero + plural
  let gender = 'der (masc.)';
  if (/heit$|keit$|schaft$|ung$|tät$|ion$|ie$|ik$|e$|in$/.test(low)) gender = 'die (fem.)';
  if (/chen$|lein$|ment$|um$|tum$|o$|ma$/.test(low)) gender = 'das (neutro)';
  if (/ling$/.test(low)) gender = 'der (masc.)';
  if (
    [
      'gnade',
      'liebe',
      'sünde',
      'seele',
      'kirche',
      'stadt',
      'hand',
      'nacht',
      'frau',
      'erde',
      'welt',
    ].includes(low)
  )
    gender = 'die (fem.)';
  if (
    [
      'herz',
      'auge',
      'wort',
      'licht',
      'wasser',
      'brot',
      'blut',
      'haus',
      'kind',
      'volk',
      'jahr',
      'land',
      'buch',
      'meer',
      'feuer',
      'leben',
      'reich',
      'gesetz',
      'zeichen',
      'werk',
      'fleisch',
      'kreuz',
      'schwert',
      'gold',
      'tier',
      'gebet',
      'evangelium',
      'glas',
      'herz',
    ].includes(low)
  )
    gender = 'das (neutro)';
  // -nis: neutro por padrão (Geheimnis), feminino nos abstratos listados.
  if (low.endsWith('nis')) gender = DE_NIS_FEM.has(low) ? 'die (fem.)' : 'das (neutro)';
  const MIXED_MASC = new Set(['name', 'glaube', 'friede', 'wille', 'gedanke']);
  if (low === 'erbe') gender = 'das (neutro)';
  else if (DE_WEAK_MASC.has(low) || MIXED_MASC.has(low)) gender = 'der (masc.)';
  if (dado) gender = DE_ART_LABEL[dado[0]];
  const umlautLast = (w: string): string =>
    w.replace(/(au|Au|[aouAOU])([^aouäöüAOUÄÖÜ]*)$/, (_, v: string, tail: string) => {
      const map: Record<string, string> = {
        au: 'äu',
        Au: 'Äu',
        a: 'ä',
        o: 'ö',
        u: 'ü',
        A: 'Ä',
        O: 'Ö',
        U: 'Ü',
      };
      return (map[v] ?? v) + tail;
    });
  // Plurais irregulares lexicais: a regra mecânica *Anfange não existe.
  const PLURAL_IRREG: Record<string, string> = semProto(PLURAL_IRREG_JSON) as unknown as Record<string, string>;
  let plural = PLURAL_IRREG[low] ?? `${word}e`;
  const weakMasc = (DE_WEAK_MASC.has(low) || MIXED_MASC.has(low)) && !(dado && dado[0] !== 'der');
  const mixedMasc = MIXED_MASC.has(low);
  if (low.endsWith('nis')) plural = `${word}se`;
  else if (PLURAL_IRREG[low]) plural = PLURAL_IRREG[low];
  else if (dado) plural = dado[1];
  else if (weakMasc) plural = low.endsWith('e') ? `${word}n` : `${word}en`;
  else if (/^ge.*e$/.test(low) || /(?:chen|lein)$/.test(low)) plural = word;
  else if (/tum$/.test(low)) plural = `${word.slice(0, -2)}ümer`;
  else if (/um$/.test(low) && low.length > 5) plural = `${word.slice(0, -2)}en`;
  else if (gender.startsWith('die') && /in$/.test(low)) plural = `${word}nen`;
  else if (low.endsWith('e')) plural = `${word}n`;
  else if (/vater$|mutter$|bruder$/.test(low)) plural = umlautLast(word);
  else if (/el$|er$|en$/.test(low)) plural = word;
  else if (gender.startsWith('die')) plural = `${word}en`;
  else if (/haus$|mann$|gott$|wort$|buch$|geist$/.test(low)) plural = `${umlautLast(word)}er`;
  else if (/sohn$/.test(low)) plural = `${umlautLast(word)}e`;
  const art = gender.startsWith('der')
    ? ['der', 'des', 'dem', 'den']
    : gender.startsWith('die')
      ? ['die', 'der', 'der', 'die']
      : ['das', 'des', 'dem', 'das'];
  let genSg: string;
  let datSg: string;
  let accSg: string;
  if (gender.startsWith('die')) {
    genSg = word;
    datSg = word;
    accSg = word;
  } else if (low === 'herz') {
    genSg = `${word}ens`;
    datSg = `${word}en`;
    accSg = word;
  } else if (low === 'herr') {
    genSg = `${word}n`;
    datSg = `${word}n`;
    accSg = `${word}n`;
  } else if (mixedMasc) {
    genSg = `${word}ns`;
    datSg = `${word}n`;
    accSg = `${word}n`;
  } else if (weakMasc) {
    const obl = low.endsWith('e') || low === 'bauer' || low === 'nachbar' ? `${word}n` : `${word}en`;
    genSg = obl;
    datSg = obl;
    accSg = obl;
  } else if (/[^aeiou]nis$/.test(low)) {
    genSg = `${word}ses`;
    datSg = word;
    accSg = word;
  } else if (/[sßxz]$/.test(low)) {
    datSg = /[sz]$/.test(low) ? `${word} / ${word}e` : word;
    genSg = /[rl]oß$/.test(low) && low !== 'schoß' ? `${word.slice(0, -1)}sses` : `${word}es`;
    datSg = word;
    accSg = word;
  } else if (/(?<![ei])e[rln]$/.test(low)) {
    // Final átono (Engel, Feuer); Meer, Heer e Tier são tônicos e fazem -(e)s.
    genSg = `${word}s`;
    datSg = word;
    accSg = word;
  } else {
    // ERR-383: duas formas separadas, para a busca contar Sohns e Sohnes.
    genSg = `${word}s / ${word}es`;
    // Dativo em -e (dem Hause, im Lande), comum na Lutherbibel.
    datSg = /[aeiouäöüyh]$/.test(low) && !/(?:ch|sch|th|eh|uh|oh)$/.test(low) ? word : `${word} / ${word}e`;
    accSg = word;
  }
  const isDoubleWordPlural = low === 'wort';
  const semPl = plural === '—';
  const datPlCell = semPl
    ? '—'
    : isDoubleWordPlural
    ? 'den Worten / Wörtern'
    : `den ${plural}${/[ns]$/.test(plural) ? '' : 'n'}`;
  return {
    gender,
    plural,
    tables: [
      table(
        `Declinação — ${word} (${gender}) · plural ${plural}`,
        ['caso', 'singular', 'plural'],
        [
          ['nominativo', `${art[0]} ${word}`, semPl ? '—' : `die ${plural}`],
          ['genitivo', `${art[1]} ${genSg}`, semPl ? '—' : `der ${plural}`],
          ['dativo', `${art[2]} ${datSg}`, datPlCell],
          ['acusativo', `${art[3]} ${accSg}`, semPl ? '—' : `die ${plural}`],
        ],
        low === 'herz'
          ? 'Neutro irregular: gen. des Herzens, dat. dem Herzen, ac. das Herz.'
          : isDoubleWordPlural
            ? 'Duplo plural: die Worte (palavras conectadas em discurso/mensagem) e die Wörter (palavras isoladas/vocábulos). Dat. pl.: den Worten / den Wörtern.'
            : gender.startsWith('der')
              ? 'Masculinos fracos (Herr, Mensch, Name) fazem acus./gen./dat. sg. em -(e)n.'
              : gender.startsWith('die')
                ? 'Feminino: o singular não muda de forma nos quatro casos.'
                : 'Neutro: genitivo singular em -(e)s; acusativo igual ao nominativo.',
        'Substantivo',
      ),
    ],
    notes: [
      ...(isDoubleWordPlural
        ? ['Duplo plural de das Wort: Worte (palavras em discurso/frase) e Wörter (palavras isoladas/vocábulos).']
        : []),
      ...(dado || weakMasc || PLURAL_IRREG[low]
        ? [`Gênero: ${gender}.${semPl ? ' Usado quase só no singular.' : ` Plural: ${plural}.`}`]
        : [`Gênero inferido: ${gender}. Plural inferido: ${plural} — confira no dicionário da aba Leitura.`]),
    ],
  };
}

// Declinação completa do adjetivo: fraca (após der/die/das), mista (após
// ein/mein), forte (sem artigo). 4 casos × 3 gêneros + plural + graus.
// ERR-635: graus irregulares (gut → besser → best) e com umlaut (groß → größer).
const DE_GRAUS: Record<string, { comp: string; sup: string }> = semProto(DE_GRAUS_JSON) as unknown as Record<string, { comp: string; sup: string }>;
const DE_GRAU_OF: Record<string, string> = (() => {
  const idx: Record<string, string> = semProto({});
  for (const [lemma, g] of Object.entries(DE_GRAUS)) {
    for (const base of [g.comp, g.sup]) {
      for (const end of base === g.comp ? ['', 'e', 'er', 'en', 'em', 'es'] : ['e', 'er', 'en', 'em', 'es']) {
        const f = base + end;
        if (f !== lemma && !idx[f]) idx[f] = lemma;
      }
    }
  }
  return idx;
})();

function adjectiveTables(lemma: string): MorphTable[] {
  // hoch perde o c (hohe); dunkel, edel e teuer perdem o -e- do tema (dunkle, edle, teure).
  const s =
    lemma === 'hoch' ? 'hoh'
    : /(?:el|auer|euer)$/.test(lemma) ? `${lemma.slice(0, -2)}${lemma.slice(-1)}`
    : lemma.endsWith('e') ? lemma.slice(0, -1)
    : lemma;
  const semE = /(?:el|auer|euer)$/.test(lemma);
  const grau = DE_GRAUS[lemma.toLowerCase()];
  const sup = grau ? `${grau.sup}en` : `${semE ? lemma : s}${/[dtzsßx]$/.test(s) ? 'e' : ''}sten`;
  const mk = (caption: string, m: string[], f: string[], n: string[], p: string[]): MorphTable =>
    table(
      caption,
      ['caso', 'masc.', 'fem.', 'neutro', 'plural'],
      [
        ['nominativo', `${s}${m[0]}`, `${s}${f[0]}`, `${s}${n[0]}`, `${s}${p[0]}`],
        ['genitivo', `${s}${m[1]}`, `${s}${f[1]}`, `${s}${n[1]}`, `${s}${p[1]}`],
        ['dativo', `${s}${m[2]}`, `${s}${f[2]}`, `${s}${n[2]}`, `${s}${p[2]}`],
        ['acusativo', `${s}${m[3]}`, `${s}${f[3]}`, `${s}${n[3]}`, `${s}${p[3]}`],
      ],
      undefined,
      'Adjetivo',
    );
  return [
    mk(
      `Adjetivo — fraca (der gute Mann) — ${lemma}`,
      ['e', 'en', 'en', 'en'],
      ['e', 'en', 'en', 'e'],
      ['e', 'en', 'en', 'e'],
      ['en', 'en', 'en', 'en'],
    ),
    mk(
      `Adjetivo — mista (ein guter Mann) — ${lemma}`,
      ['er', 'en', 'en', 'en'],
      ['e', 'en', 'en', 'e'],
      ['es', 'en', 'en', 'es'],
      ['en', 'en', 'en', 'en'],
    ),
    mk(
      `Adjetivo — forte (guter Mann) — ${lemma}`,
      ['er', 'en', 'em', 'en'],
      ['e', 'er', 'er', 'e'],
      ['es', 'en', 'em', 'es'],
      ['e', 'er', 'en', 'e'],
    ),
    table(
      `Adjetivo — predicativo e graus — ${lemma}`,
      ['categoria', 'forma'],
      [
        ['predicativo', `${lemma} (er ist ${lemma})`],
        ...(grau
          ? [
              ['comparativo', grau.comp],
              ['superlativo', `am ${sup}`],
              ['comparativo atributivo', grau.comp === 'mehr' ? 'mehr (não declina)' : `der ${grau.comp}e / ein ${grau.comp}er`],
              ['superlativo atributivo', `der ${grau.sup}e`],
            ]
          : [
              ['comparativo', `${s}er`],
              ['superlativo', `am ${sup}`],
            ]),
      ],
      grau
        ? `Graus irregulares: ${lemma} → ${grau.comp} → am ${sup}.`
        : semE
          ? `O -e- do tema cai antes da terminação: ${lemma} → ${s}e.`
          : undefined,
      'Adjetivo',
    ),
  ];
}

// Adjetivos minúsculos: sufixos típicos + lista dos frequentes (gut, heilig…).
const DE_ADJ_END = /(ig|lich|isch|bar|sam|los|voll|haft|ern|iv)$/;
const DE_ADJ_COMMON = new Set<string>(DE_ADJ_COMMON_JSON);

const DE_NOUN_ISCH = new Set<string>(DE_NOUN_ISCH_JSON);

function isGermanAdjective(lemma: string): boolean {
  if (DE_NOUN_ISCH.has(lemma)) return false;
  if (DE_ADJ_COMMON.has(lemma)) return true;
  // ERR-136: selig/heilig/ewig (5 letras) também são adjetivos em -ig.
  if (lemma.length >= 5 && DE_ADJ_END.test(lemma) && !lemma.endsWith('en')) return true;
  return false;
}

/** Adjetivo flexionado (verdammliches → verdammlich; bösen → böse) também é adjetivo. */
function isGermanAdjectiveForm(lemma: string): boolean {
  if (DE_NOUN_ISCH.has(lemma)) return false;
  if (isGermanAdjective(lemma)) return true;
  const stem = lemma.replace(/(er|es|en|em|e)$/, '');
  if (stem.length < 3 || stem === lemma) return false;
  return isGermanAdjective(stem) || isGermanAdjective(`${stem}e`);
}

// Formas flexionadas que o dicionário guarda como raiz: sem isto "weidet"
// era tratado como infinitivo (*weidete → *weidettete).
const DE_SURFACE_LEMMA: Record<string, string> = semProto(DE_SURFACE_LEMMA_JSON) as unknown as Record<string, string>;

// Classes fechadas que o sufixo verbal sequestrava (und → *unde/undest/undet).
// O adaptador converte `unknown` pela tabela de classes fechadas do motor.
// DE-SYS-02: classes fechadas alemãs com kind específico, para não caírem no
// fallback verb-weak. Inclui artigos, pronomes, preposições, conjunções,
// advérbios, numerais e contrações.
const DE_CLOSED: Record<string, GermanKind> = semProto(DE_CLOSED_JSON) as unknown as Record<string, GermanKind>;

const tabelaSubordinada = (inf: string, rows: string[][]): MorphTable =>
  table(
    `Oração subordinada (prefixo junto) — ${inf}`,
    ['', ...HEAD6.slice(1)],
    rows,
    'Depois de dass, wenn, als, der… o verbo vai para o fim e o prefixo volta a se juntar a ele.',
    SEC_IND,
  );

/** tun, haben, sein, werden e modais com prefixo: auftun → tat auf, aufgetan; vermögen → vermag. */
function irregularComPrefixo(tabelas: MorphTable[], prefix: string, base: string, separa: boolean): MorphTable[] {
  const inf = prefix + base;
  const pessoal = (f: string): string => (separa ? `${f} ${prefix}` : prefix + f);
  const part = (f: string): string => f.replace(/(?<![a-zäöüß])ge(?=[a-zäöü])/, separa ? `${prefix}ge` : prefix);
  const saida = tabelas.map((t) => {
    const legenda = t.caption.replace(`— ${base}`, `— ${inf}`);
    const rows = t.rows.map((r) => {
      if (r.length >= 7) return [r[0], ...r.slice(1).map(pessoal)];
      const v = r[1];
      if (/^imperativo/.test(r[0])) return [r[0], v.split(/( [/·] )/).map((x) => (/[/·]/.test(x) ? x : pessoal(x))).join(''), ...r.slice(2)];
      if (/^part\. I$/.test(r[0])) return [r[0], prefix + v, ...r.slice(2)];
      return [r[0], part(v).replace(new RegExp(`(?<=… |^)${base}`, 'g'), inf), ...r.slice(2).map(() => '')];
    });
    return { ...t, caption: legenda, rows };
  });
  if (separa) {
    const nominais = saida[saida.length - 1].rows;
    nominais.push([nominais[0]?.length > 2 ? 'infinitivo com zu' : 'infinitivo', `${prefix}zu${base}`, '']);
    const cola = (r: string[]): string[] => r.slice(1).map((f) => prefix + f);
    const seis = tabelas.filter((t) => t.rows[0]?.length >= 7);
    saida.push(tabelaSubordinada(inf, [
      ['presente', ...cola(seis[0].rows[0])],
      ['pretérito', ...cola(seis[1].rows[0])],
      ['konj. II', ...cola(seis[2].rows[1])],
    ]));
  }
  return saida;
}

/**
 * Prefixo separável: vai para o fim nas formas pessoais (geht … aus) e fica
 * grudado no infinitivo, no zu e nos particípios (auszugehen, ausgegangen).
 */
function separar(tables: MorphTable[], prefix: string, base: string, part2: string, sein: boolean): void {
  const inf = prefix + base;
  const p2 = prefix + part2;
  const p1 = `${inf}d`;
  const colar = (linha: string[]): string[] => linha.slice(1).map((f) => prefix + f);
  const subordinada = [
    ['presente', ...colar(tables[0].rows[0])],
    ['pretérito', ...colar(tables[1].rows[0])],
    ['konj. II', ...colar(tables[4].rows[1])],
  ];
  for (const t of tables) t.caption = t.caption.replace(`— ${base}`, `— ${inf}`);
  for (const n of [0, 1, 4])
    for (const row of tables[n].rows)
      for (let i = 1; i < row.length; i++) row[i] = `${row[i]} ${prefix}`;
  const [perf, fut, nom] = [tables[2].rows, tables[3].rows, tables[5].rows];
  perf[0][1] = sein ? `bin … ${p2} / ist … ${p2}` : `habe … ${p2} / hat … ${p2}`;
  perf[1][1] = `ich ${sein ? 'bin' : 'habe'} ${p2}`;
  perf[2][1] = `${sein ? 'war …' : 'hatte …'} ${p2}`;
  fut[0][1] = `werde … ${inf} / wird … ${inf}`;
  fut[1][1] = `werde … ${p2} ${sein ? 'sein' : 'haben'}`;
  nom[0][1] = `${nom[0][1]} ${prefix}`;
  nom[1][1] = `${nom[1][1]} ${prefix}`;
  nom[2] = [nom[2][0], inf, `${prefix}zu${base}`];
  nom[3] = [nom[3][0], p1, `der ${p1.charAt(0).toUpperCase()}${p1.slice(1)}e (substantivado)`];
  nom[4] = [nom[4][0], p2, `als Adjektiv: die ${p2}e …`];
  tables.push(tabelaSubordinada(inf, subordinada));
}

/** Lassen, wissen, essen: a Lutherbibel escreve ß no fim da sílaba (läßt, wußte, ißt). */
function comGrafiaAntiga(a: GermanAnalysis): GermanAnalysis {
  if (!a.kind.startsWith('verb') || !/ss/.test(a.lemma) || a.tables.some((t) => t.caption.startsWith('Grafia antiga'))) return a;
  const formas = new Set<string>();
  for (const t of a.tables)
    for (const row of t.rows)
      for (const w of row.slice(1).join(' ').split(/[^\p{L}]+/u)) if (/ss(?![aeiouäöü])/.test(w)) formas.add(w);
  if (!formas.size) return a;
  return {
    ...a,
    tables: [
      ...a.tables,
      table(
        `Grafia antiga — ${a.lemma}`,
        ['hoje', 'Lutherbibel'],
        [...formas].map((f) => [f, f.replace(/ss(?![aeiouäöü])/g, 'ß')]),
        'Antes da reforma de 1996, ss virava ß no fim da sílaba. O texto bíblico daqui usa essa grafia.',
        'Grafia antiga',
      ),
    ],
  };
}

export function analyzeGermanWord(raw: string, opts?: { posHint?: string | null }): GermanAnalysis {
  return comGrafiaAntiga(analyzeGermanWordBase(raw, opts));
}

function analyzeGermanWordBase(
  raw: string,
  opts?: { posHint?: string | null },
): GermanAnalysis {
  const clean = (raw || '').trim().replace(/^(der|die|das)\s+/i, '');
  const lemma = clean.toLowerCase();
  if (!lemma) return { lemma: '', kind: 'unknown', stem: '', prefix: '', tables: [], notes: [] };
  // DE-SYS-02: classes fechadas minúsculas (die, der, und, im, zum …) não são
  // verbos fracos. Retorna a classe específica quando disponível.
  if (DE_CLOSED[lemma]) {
    const kind = DE_CLOSED[lemma];
    if (kind === 'noun') {
      const n = nounTables(clean);
      return {
        lemma: clean,
        kind: 'noun',
        stem: clean,
        prefix: '',
        tables: n.tables,
        notes: n.notes,
        gloss: DE_GLOSS[clean],
      };
    }
    return invariantResult({
      word: clean,
      note: 'Palavra fechada alemã (classe funcional).',
      conj: '—',
      kind,
      prefix: '',
    });
  }
  // ERR-635/743: besser/beste/besten/mehr/höchste/am größten → o adjetivo base (gut, viel, hoch, groß).
  const grauKey = lemma.replace(/^am\s+/, '');
  if (!/^[A-ZÄÖÜ]/.test(clean) && DE_GRAU_OF[grauKey] && opts?.posHint !== 'verb' && opts?.posHint !== 'noun') {
    const base = DE_GRAU_OF[grauKey];
    const g = DE_GRAUS[base];
    const grau = grauKey.startsWith(g.comp) ? 'Comparativo' : 'Superlativo';
    const glossBase = DE_GLOSS[base];
    return {
      lemma: base,
      kind: 'adjective',
      stem: base,
      prefix: '',
      tables: adjectiveTables(base),
      notes: [`${grau} de ${base}.`, ...(glossBase ? [`Significado base: ${glossBase}.`] : [])],
      ...(glossBase ? { gloss: glossBase } : {}),
    };
  }
  // DE-SYS-03: inicial maiúscula em início de frase não é automaticamente
  // substantivo. Quando o verbete declara outra classe (pronoun, verb…),
  // respeitá-la em vez de forçar substantivo.
  if (/^[A-ZÄÖÜ]/.test(clean) && opts?.posHint && opts.posHint !== 'noun' && opts.posHint !== 'proper') {
    const hintKind = (opts.posHint === 'verb' ? 'verb' : opts.posHint === 'pronoun' ? 'pronoun' : opts.posHint === 'adjective' ? 'adjective' : opts.posHint === 'preposition' ? 'preposition' : opts.posHint === 'conjunction' ? 'conjunction' : opts.posHint === 'adverb' ? 'adverb' : null) as GermanKind | null;
    if (hintKind) {
      return invariantResult({
        word: clean,
        note: 'Inicial maiúscula de frase com classe declarada pelo verbete.',
        conj: '—',
        kind: hintKind,
        prefix: '',
      });
    }
  }
  const isCapitalizedNoun = /^[A-ZÄÖÜ]/.test(clean) && opts?.posHint !== 'verb';
  const DE_PRETERITE: Record<string, string> = semProto(DE_PRETERITE_JSON) as unknown as Record<string, string>;
  if (!opts?.posHint && !isCapitalizedNoun && DE_PRETERITE[lemma]) {
    const _base = analyzeGermanWord(DE_PRETERITE[lemma]);
    return { ..._base, notes: [`Pretérito forte de ${DE_PRETERITE[lemma]}.`, ..._base.notes] };
  }
  const DE_UMLAUT_PL: Record<string, string> = semProto(DE_UMLAUT_PL_JSON) as unknown as Record<string, string>;
  if (!opts?.posHint && DE_UMLAUT_PL[lemma]) {
    const _base = analyzeGermanWord(DE_UMLAUT_PL[lemma]);
    return { ..._base, notes: [`“${clean}” é o plural de ${DE_UMLAUT_PL[lemma]}.`, ..._base.notes] };
  }
  if (!isCapitalizedNoun && DE_SURFACE_LEMMA[lemma]) {
    const base = analyzeGermanWord(DE_SURFACE_LEMMA[lemma], opts);
    if (base.tables.length) {
      return {
        ...base,
        notes: [`Forma flexionada de ${DE_SURFACE_LEMMA[lemma]}.`, ...base.notes],
      };
    }
  }
  // Nome próprio (Bethlehem): invariável — antes ganhava plural "Bethleheme".
  const proper = detectProperNoun(lemma);
  if (proper) {
    return {
      lemma: proper.display,
      kind: 'proper',
      stem: proper.display,
      prefix: '',
      tables: [
        properNounTable({
          display: proper.display,
          meaning: proper.pt,
          flexion: 'invariável',
          note: 'Nome próprio: sem declinação.',
          section: 'Nome próprio',
        }),
      ],
      notes: [NOTE_PROPER],
    };
  }
  // "derselbe" é pronome demonstrativo de identidade, não verbo fraco. Sem
  // esta tabela dedicada, forms.ts caía na lista genérica de pronomes e a
  // busca somava as ocorrências de TODOS os pronomes alemães.
  const DEMONSTRATIVES = new Set<string>(DEMONSTRATIVES_JSON);
  if (DEMONSTRATIVES.has(lemma)) {
    return {
      lemma: 'derselbe',
      kind: 'pronoun',
      stem: '',
      prefix: '',
      tables: [
        {
          ...table(
            'Demonstrativpronomen — derselbe/dieselbe/dasselbe',
            ['Caso', 'Masculino', 'Feminino', 'Neutro', 'Plural'],
            [
              ['Nominativ', 'derselbe', 'dieselbe', 'dasselbe', 'dieselben'],
              ['Akkusativ', 'denselben', 'dieselbe', 'dasselbe', 'dieselben'],
              ['Dativ', 'demselben', 'derselben', 'demselben', 'denselben'],
              ['Genitiv', 'desselben', 'derselben', 'desselben', 'derselben'],
            ],
            'Pronome demonstrativo de identidade: derselbe, dieselbe, dasselbe (“o mesmo”). Não é verbo fraco.',
            'Pronome',
          ),
          wordClass: 'pronoun',
        },
      ],
      notes: ['Pronome demonstrativo de identidade — declinação própria.'],
    };
  }
  const DIESER_FORMS = new Set(['dieser', 'diese', 'dieses', 'diesen', 'diesem']);
  if (DIESER_FORMS.has(lemma)) {
    return {
      lemma: 'dieser',
      kind: 'pronoun',
      stem: '',
      prefix: '',
      tables: [
        {
          ...table(
            'Demonstrativpronomen — dieser/diese/dieses',
            ['Caso', 'Masculino', 'Feminino', 'Neutro', 'Plural'],
            [
              ['Nominativ', 'dieser', 'diese', 'dieses', 'diese'],
              ['Akkusativ', 'diesen', 'diese', 'dieses', 'diese'],
              ['Dativ', 'diesem', 'dieser', 'diesem', 'diesen'],
              ['Genitiv', 'dieses', 'dieser', 'dieses', 'dieser'],
            ],
            'Pronome demonstrativo próximo: dieser, diese, dieses (“este, esta, isto”).',
            'Pronome',
          ),
          wordClass: 'pronoun',
        },
      ],
      notes: ['Pronome demonstrativo — declinação própria (4 casos).'],
    };
  }
  const JENER_FORMS = new Set(['jener', 'jene', 'jenes', 'jenen', 'jenem']);
  if (JENER_FORMS.has(lemma)) {
    return {
      lemma: 'jener',
      kind: 'pronoun',
      stem: '',
      prefix: '',
      tables: [
        {
          ...table(
            'Demonstrativpronomen — jener/jene/jenes',
            ['Caso', 'Masculino', 'Feminino', 'Neutro', 'Plural'],
            [
              ['Nominativ', 'jener', 'jene', 'jenes', 'jene'],
              ['Akkusativ', 'jenen', 'jene', 'jenes', 'jene'],
              ['Dativ', 'jenem', 'jener', 'jenem', 'jenen'],
              ['Genitiv', 'jenes', 'jener', 'jenes', 'jener'],
            ],
            'Pronome demonstrativo distante: jener, jene, jenes (“aquele, aquela, aquilo”).',
            'Pronome',
          ),
          wordClass: 'pronoun',
        },
      ],
      notes: ['Pronome demonstrativo — declinação própria (4 casos).'],
    };
  }
  // ERR-635: tempo composto de sein (bin gewesen, bist gewesen, ist gewesen...)
  const perfSein = lemma.match(/^(?:bin|bist|ist|sind|seid|war|warst|waren|wart)\s+gewesen$/);
  if (perfSein) {
    const main = analyzeGermanWord('sein', opts);
    return {
      ...main,
      notes: [`Perfekt / Plusquamperfekt de sein: ${clean} → sein.`, ...main.notes],
    };
  }
  // ERR-635: plural/genitivo nominal conhecido (Göttern → Gott) antes de adjetivo/verbo.
  if (!opts?.posHint && /^[A-ZÄÖÜ]/.test(clean) && DE_SG_OF_PL[lemma]) {
    const sg = DE_SG_OF_PL[lemma];
    const { tables, notes } = nounTables(sg);
    return {
      lemma: sg.charAt(0).toUpperCase() + sg.slice(1),
      kind: 'noun',
      stem: sg.charAt(0).toUpperCase() + sg.slice(1),
      prefix: '',
      tables,
      notes: [`“${clean}” é forma flexionada/plural de ${sg}.`, ...notes],
      gloss: DE_GLOSS[sg.toLowerCase()],
    };
  }
  // ERR-743: futuro composto "werde können" → analisa o verbo principal ("können")
  const futModal = lemma.match(/^(?:werde|wirst|wird|werden|werdet)\s+(.+)$/);
  if (futModal && (MODALS[futModal[1]] || IRREGULARS[futModal[1]])) {
    const main = analyzeGermanWord(futModal[1], opts);
    return {
      ...main,
      notes: [`Futuro I (werden + infinitivo): ${clean} → ${main.lemma}.`, ...main.notes],
    };
  }
  // ERR-674: verbo separável em ordem flexionada ("stehe auf", "stand auf" → "aufstehen")
  const sepMatch = lemma.match(/^([a-zäöüß]+)\s+([a-zäöüß]+)$/);
  if (sepMatch && SEPARABLE.includes(sepMatch[2])) {
    const [, verbForm, sepPref] = sepMatch;
    const baseInf =
      DE_PRETERITE[verbForm] ??
      DE_SURFACE_LEMMA[verbForm] ??
      (verbForm.endsWith('e') ? `${verbForm.slice(0, -1)}en` : null) ??
      (verbForm.endsWith('t') ? `${verbForm.slice(0, -1)}en` : null) ??
      (verbForm.endsWith('st') ? `${verbForm.slice(0, -2)}en` : null);
    if (baseInf) {
      const combined = `${sepPref}${baseInf}`;
      const { base: combBase } = splitPrefix(combined);
      if (STRONG[combBase] || IRREGULARS[combBase] || STRONG[baseInf] || IRREGULARS[baseInf]) {
        const main = analyzeGermanWord(combined, opts);
        return {
          ...main,
          notes: [`Verbo separável: ${clean} → ${combined}.`, ...main.notes],
        };
      }
    }
  }
  // ERR-743: homógrafo "liebe" (minúsculo) pode ser verbo lieben (1ª sg./imp.), adjetivo lieb ou substantivo Liebe.
  if (lemma === 'liebe' && !isCapitalizedNoun && opts?.posHint !== 'noun' && opts?.posHint !== 'adjective') {
    const main = analyzeGermanWord('lieben', { posHint: 'verb' });
    return {
      ...main,
      notes: [
        'Homógrafo: em minúsculo, «liebe» pode ser verbo (1ª sg. / imp. de lieben, “amo; ama!”) ou adjetivo (lieb, “querido; amado”). Em maiúsculo («Liebe»), é o substantivo feminino (“amor”).',
        ...main.notes,
      ],
    };
  }
  const stripZu = lemma.startsWith('zu ') ? lemma.slice(3) : lemma;
  const { prefix, base } = splitPrefix(stripZu);
  const gloss = DE_GLOSS[stripZu] ?? DE_GLOSS[base] ?? DE_GLOSS[lemma];

  const pAtono = prefix ? '' : prefixosDe(base).find((p) => base.startsWith(p) && (IRREGULARS[base.slice(p.length)] || MODALS[base.slice(p.length)])) ?? '';
  if (pAtono && base !== 'gehaben') {
    const nu = base.slice(pAtono.length);
    const t = IRREGULARS[nu]?.tables ?? modalFull(nu).tables;
    return {
      lemma: base,
      kind: 'verb-irregular',
      stem: base,
      prefix: '',
      tables: irregularComPrefixo(t, pAtono, nu, false),
      notes: [`Conjuga como ${nu}, com o prefixo inseparável ${pAtono}- (particípio sem ge-).`, ...(gloss ? [`Significado base: ${gloss}.`] : [])],
      gloss,
    };
  }
  if (IRREGULARS[base] || IRREGULARS[stripZu]) {
    const irr = IRREGULARS[base] ?? IRREGULARS[stripZu];
    return {
      lemma: stripZu,
      kind: 'verb-irregular',
      stem: stripZu,
      prefix,
      tables: prefix ? irregularComPrefixo(irr.tables, prefix, base, true) : irr.tables,
      notes: [...irr.notes, ...(gloss ? [`Significado base: ${gloss}.`] : [])],
      gloss,
    };
  }
  if (MODALS[base] || MODALS[stripZu]) {
    const key = MODALS[base] ? base : stripZu;
    const { tables, notes } = modalFull(key);
    return {
      lemma: key,
      kind: 'verb-modal',
      stem: stemOf(key),
      prefix,
      tables,
      notes: [...notes, ...(gloss ? [`Significado base: ${gloss}.`] : [])],
      gloss,
    };
  }
  // Adjetivo flexionado vem ANTES da porteira de substantivo capitalizado:
  // "Verdammliches" é o neutro de "verdammlich", não um substantivo.
  // Se posHint === 'noun' ou for substantivo em -isch (Harnisch), não trata como adjetivo.
  const ehVerboForte = opts?.posHint !== 'adjective' && (opts?.posHint === 'verb' || lemma !== 'gleichen') && /^[a-zäöüß]/.test(lemma) && !!(STRONG[lemma] ?? inseparableStrong(lemma));
  const ehInfinitivo = opts?.posHint === 'verb' && /(en|ern|eln)$/.test(lemma);
  if (opts?.posHint !== 'noun' && !ehVerboForte && !ehInfinitivo && isGermanAdjectiveForm(lemma)) {
    // A forma flexionada não é o lema: "Verdammliches" é o neutro de "verdammlich"
    // e "bösen" é flexão de "böse". Sem normalizar, gerava *bösee / *böseen.
    const stripped = lemma.replace(/(er|es|en|em|e)$/, '');
    const w = isGermanAdjective(lemma)
      ? lemma
      : isGermanAdjective(`${stripped}e`)
        ? `${stripped}e`
        : stripped;
    return {
      lemma: w,
      kind: 'adjective',
      stem: w,
      prefix: '',
      tables: adjectiveTables(w),
      notes: [
        'Adjetivo: a terminação depende do artigo (fraca/mista/forte abaixo).',
        ...(DE_GLOSS[w] || gloss ? [`Significado base: ${DE_GLOSS[w] || gloss}.`] : []),
      ],
      gloss: DE_GLOSS[w] ?? gloss,
    };
  }
  // Forma verbal arcaica em -et (Lutherbibel: ziehet → ziehen) antes do fallback de substantivo.
  if (!isCapitalizedNoun && base.endsWith('et') && base.length >= 4) {
    const infCand = `${base.slice(0, -2)}en`;
    if (STRONG[infCand] || IRREGULARS[infCand] || MODALS[infCand]) {
      const target = analyzeGermanWord((prefix ? prefix : '') + infCand);
      return {
        ...target,
        notes: [`Forma verbal arcaica (${lemma}) de ${target.lemma}.`, ...target.notes],
      };
    }
  }
  // Substantivo capitalizado ou conhecido
  if (
    opts?.posHint === 'noun' ||
    DE_NOUN_ISCH.has(lemma) ||
    /^[A-ZÄÖÜ]/.test(clean) ||
    (DE_GLOSS[lemma] !== undefined && !base.endsWith('en') && !base.endsWith('n'))
  ) {
    const sgLemma = DE_SG_OF_PL[clean.toLowerCase()];
    const rawW = sgLemma ?? clean;
    const w = rawW.charAt(0).toUpperCase() + rawW.slice(1);
    const { tables, notes } = nounTables(w);
    const all = tables;
    return {
      lemma: w,
      kind: 'noun',
      stem: w,
      prefix: '',
      tables: all,
      notes,
      gloss: DE_GLOSS[w.toLowerCase()],
    };
  }
  // Adjetivo minúsculo (gut, heilig…): antes caía em verbo fraco.
  if (isGermanAdjective(lemma) && !ehInfinitivo) {
    const w = lemma;
    return {
      lemma: w,
      kind: 'adjective',
      stem: w,
      prefix: '',
      tables: adjectiveTables(w),
      notes: [
        'Adjetivo: a terminação depende do artigo (fraca/mista/forte acima).',
        ...(gloss ? [`Significado base: ${gloss}.`] : []),
      ],
      gloss,
    };
  }
  const strong = FRACOS.has(base) || FRACOS.has(stripZu) ? undefined : STRONG[base] ?? inseparableStrong(base);
  const stem = stemOf(base);
  const sepNote = prefix
    ? `Verbo de prefixo SEPARÁVEL (${prefix}-): na oração principal o prefixo vai para o fim (… ${prefix}). No particípio, ge- entra no meio: ${prefix}${strong ? strong[2] : MIXED[base] ? MIXED[base][1] : `${semGe(base) ? '' : 'ge'}${stem}${NEEDS_E(stem) ? 'e' : ''}t`}.`
    : undefined;
  if (strong) {
    const [sg3, pret3, part2, useSein] = strong;
    const comSein = COM_SEIN.has(prefix + base) || (useSein && prefix + base !== 'anfahren');
    const aux = (comSein ? 'sein' : 'haben') as 'haben' | 'sein';
    const presForms = [
      `${stem}e`,
      duForm(stem, sg3),
      sg3,
      base,
      NEEDS_E(stem) ? `${stem}et` : `${stem}t`,
      base,
    ];
    // pretérito forte: 1/3sg = forma cheia; 2sg/2pl com -e- após -d/-t (littest) e -t após sibilante (aßt)
    const ps = pret3;
    const pret = [
      ps,
      SIBILANT(ps) ? `${ps}t` : NEEDS_E(ps) ? `${ps}est` : `${ps}st`,
      pret3,
      /ie$/.test(ps) ? `${ps}n` : `${ps}en`,
      NEEDS_E(ps) || SIBILANT(ps) ? (NEEDS_E(ps) ? `${ps}et` : `${ps}t`) : `${ps}t`,
      /ie$/.test(ps) ? `${ps}n` : `${ps}en`,
    ];
    const k2 = konj2Forms(pret3);
    // Imperativo sg com e→i (gib, sieh, nimm, sprich, vergib); demais: gehe/bleibe.
    const impSg = /i/.test(sg3) && !/i/.test(stem) ? (stem.endsWith('t') ? sg3 : sg3.replace(/t$/, '')) : NEEDS_E(stem) ? undefined : `${stem} / ${stem}e`;
    const { tables } = fullTables(base, presForms, pret, part2, aux, k2, '', sepNote, impSg);
    // aplica o prefixo separável às formas e ao particípio real do mapa
    if (prefix) separar(tables, prefix, base, part2, comSein);
    return {
      lemma: (prefix ? prefix : '') + base,
      kind: 'verb-strong',
      stem,
      prefix,
      tables,
      notes: [
        ...(sepNote ? [sepNote] : []),
        `Verbo forte: ${base} → ${pret3} → ${part2} (muda a vogal do tema).`,
        ...(gloss ? [`Significado base: ${gloss}.`] : []),
      ],
      gloss,
    };
  }
  // ERR-122: verbo misto (nennen → nannte → genannt), sem *nannen/*nennte.
  // entwenden (furtar) é fraco: entwendete, entwendet.
  const mixed = base === 'entwenden' ? undefined : MIXED[base] ?? inseparableMixed(base);
  if (mixed) {
    const [pret3, part2m, k2base] = mixed;
    const pst = pret3.slice(0, -1);
    const presM = base === 'wissen'
      ? ['weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen']
      : [`${stem}e`, duForm(stem, erFormWeak(stem)), erFormWeak(stem), base, NEEDS_E(stem) ? `${stem}et` : `${stem}t`, base];
    const pretM = [pret3, `${pst}est`, pret3, `${pst}en`, `${pst}et`, `${pst}en`];
    const k2b = k2base.slice(0, -1);
    const k2m = [k2base, `${k2b}est`, k2base, `${k2b}en`, `${k2b}et`, `${k2b}en`];
    const { tables } = fullTables(base, presM, pretM, part2m, 'haben', k2m, '', undefined);
    if (prefix) separar(tables, prefix, base, part2m, false);
    return {
      lemma: prefix + base,
      kind: 'verb-irregular',
      stem,
      prefix,
      tables,
      notes: [`Verbo misto: ${base} → ${pret3} → ${part2m} (muda a vogal, desinências fracas).`],
      gloss,
    };
  }
  // Verbo fraco (regular)
  const presW = [
    ichForm(stem),
    duForm(stem, erFormWeak(stem)),
    erFormWeak(stem),
    `${base}`,
    NEEDS_E(stem) ? `${stem}et` : `${stem}t`,
    `${base}`,
  ];
  // Radicais terminados em -d/-t (weiden, arbeiten, warten…) exigem o -e-
  // epentético antes das desinências em -te/-test/-ten/-tet e no particípio:
  // weidete, weidetest, geweidet — não *weidte/*geweidt.
  const e = NEEDS_E(stem) ? 'e' : '';
  const pretW = [
    `${stem}${e}te`,
    `${stem}${e}test`,
    `${stem}${e}te`,
    `${stem}${e}ten`,
    `${stem}${e}tet`,
    `${stem}${e}ten`,
  ];
  const k2w = [...pretW];
  const part2 = `${semGe(base) ? '' : 'ge'}${stem}${e}t`;
  const { tables } = fullTables(
    base,
    presW,
    pretW,
    part2,
    COM_SEIN.has(prefix + base) ? 'sein' : 'haben',
    k2w,
    '',
    sepNote,
  );
  if (prefix) separar(tables, prefix, base, part2, COM_SEIN.has(prefix + base));
  return {
    lemma: (prefix || '') + base,
    kind: 'verb-weak',
    stem,
    prefix,
    tables,
    notes: [...(sepNote ? [sepNote] : []), ...(gloss ? [`Significado base: ${gloss}.`] : [])],
    gloss,
  };
}

const isDeVerb = (k: string) =>
  k === 'verb-weak' || k === 'verb-strong' || k === 'verb-irregular' || k === 'verb-modal';

/** Índice forma→lema (fortes/modais/irregulares: gibt→geben, kann→können). */
const germanIdx = lazyLemmaIndex(
  [...Object.keys(STRONG), ...Object.keys(MIXED), ...Object.keys(MODALS), ...Object.keys(IRREGULARS)],
  (l) => analyzeGermanWord(l),
);
export const germanLemmaIndex = germanIdx;

export function germanLemmaOfForm(form: string): string[] {
  const trimmed = form.trim();
  const low = trimmed.toLowerCase();
  if (/^[A-ZÄÖÜ]/.test(trimmed)) {
    if (DE_SG_OF_PL[low]) return [DE_SG_OF_PL[low]];
    if (DE_SURFACE_LEMMA[low] && /^[A-ZÄÖÜ]/.test(DE_SURFACE_LEMMA[low])) return [DE_SURFACE_LEMMA[low]];
    return [];
  }
  if (DE_SURFACE_LEMMA[low]) return [DE_SURFACE_LEMMA[low]];
  if (DE_SG_OF_PL[low]) return [DE_SG_OF_PL[low]];
  const surfaces = [low];
  if (low.endsWith('et') && low.length >= 5) {
    surfaces.push(`${low.slice(0, -2)}t`);
  }
  return [...new Set(lemmaOfForm(germanIdx(), analyzeGermanWord, isDeVerb, surfaces))];
}

/** Tabelas de nome e adjetivo para a palavra que o dicionário diz não ser verbo (ganz, dritte). */
export const nominalTables = {
  noun: (w: string) => nounTables(w).tables,
  adjective: (w: string) => {
    const semGrau = /^(erst|zweit|dritt|letzt|ander|besonder|halb|einzig|eingeboren|tot)(e|er|es|en|em)?$|(t|st)e$/.test(w);
    return adjectiveTables(w).filter((t) => !semGrau || !/grau|compara/i.test(t.caption));
  },
};
