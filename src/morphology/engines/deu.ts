// Motor local de morfologia do alemão (offline-first).
// Verbo: presente, pretérito, perfeito, mais-que-perfeito, futuro I/II,
// conjuntivo I/II (II dos fortes com umlaut: gäbe, käme), imperativo,
// infinitivos, particípios — + substantivo (gênero, plural, 4 casos)
// e adjetivo (por posição).
// Verbos irregulares frequentes com tabelas próprias; resto segue o
// paradigma fraco/forte + prefixo separável. Mesma interface MorphTable[]
// dos módulos grego (grc.ts), hebraico (heb.ts) e latino (lat.ts).
// Fonte de referência/enriquecimento ao vivo: Wiktionary (sem chave).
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

export const GERMAN_KIND_LABEL: Record<GermanKind, string> = {
  'verb-weak': 'Verbo fraco (regular)',
  'verb-strong': 'Verbo forte',
  'verb-irregular': 'Verbo irregular',
  'verb-modal': 'Verbo modal / auxiliar',
  noun: 'Substantivo (declinação)',
  adjective: 'Adjetivo (forte/fraca/mista)',
  pronoun: 'Pronome',
  numeral: 'Numeral',
  preposition: 'Preposição',
  conjunction: 'Conjunção',
  article: 'Artigo',
  adverb: 'Advérbio',
  proper: 'Nome próprio',
  unknown: '—',
};



// Glossário PT dos verbos/substantivos mais frequentes na LUT.
const DE_GLOSS: Record<string, string> = {
  sein: 'ser, estar',
  haben: 'ter',
  werden: 'tornar-se, ficar',
  können: 'poder, saber',
  müssen: 'dever, precisar',
  dürfen: 'ter permissão',
  sollen: 'dever',
  wollen: 'querer',
  wissen: 'saber',
  tun: 'fazer',
  machen: 'fazer',
  sagen: 'dizer',
  geben: 'dar',
  nehmen: 'tomar',
  kommen: 'vir',
  gehen: 'ir',
  sehen: 'ver',
  hören: 'ouvir',
  glauben: 'crer',
  lieben: 'amar',
  hoffen: 'esperar',
  beten: 'orar',
  loben: 'louvar',
  danken: 'agradecer',
  segnen: 'abençoar',
  heiligen: 'santificar',
  schaffen: 'criar',
  sprechen: 'falar',
  rufen: 'chamar',
  antworten: 'responder',
  fragen: 'perguntar',
  bitten: 'pedir',
  suchen: 'buscar',
  finden: 'encontrar',
  bauen: 'construir',
  wohnen: 'habitar',
  stehen: 'ficar de pé',
  fallen: 'cair',
  sterben: 'morrer',
  leben: 'viver',
  essen: 'comer',
  trinken: 'beber',
  ruhen: 'descansar',
  ziehen: 'puxar; vestir',
  ziehet: 'vestir; puxar',
  anziehen: 'vestir; colocar',
  böse: 'mau; maligno',
  arbeiten: 'trabalhar',
  herrschen: 'reinar',
  richten: 'julgar',
  kämpfen: 'lutar',
  siegen: 'vencer',
  retten: 'salvar',
  vergeben: 'perdoar',
  fürchten: 'temer',
  vertrauen: 'confiar',
  gott: 'Deus',
  herr: 'Senhor',
  himmel: 'céu',
  erde: 'terra',
  mensch: 'ser humano',
  mann: 'homem',
  frau: 'mulher',
  kind: 'criança',
  volk: 'povo',
  könig: 'rei',
  wort: 'palavra',
  gesetz: 'lei',
  bund: 'aliança',
  glaube: 'fé',
  liebe: 'amor',
  gnade: 'graça',
  sünde: 'pecado',
  herz: 'coração',
  seele: 'alma',
  geist: 'espírito',
  licht: 'luz',
  finsternis: 'trevas',
  wasser: 'água',
  brot: 'pão',
  blut: 'sangue',
  haus: 'casa',
  stadt: 'cidade',
  land: 'terra, país',
  berg: 'monte',
  weg: 'caminho',
  tag: 'dia',
  nacht: 'noite',
  jahr: 'ano',
  zeit: 'tempo',
  hand: 'mão',
  auge: 'olho',
};

// Verbos fortes: infinitivo → [3sg presente, pretérito 3sg, particípio II, usa-sein?]
const STRONG: Record<string, [string, string, string, boolean]> = {
  geben: ['gibt', 'gab', 'gegeben', false],
  nehmen: ['nimmt', 'nahm', 'genommen', false],
  sehen: ['sieht', 'sah', 'gesehen', false],
  sprechen: ['spricht', 'sprach', 'gesprochen', false],
  kommen: ['kommt', 'kam', 'gekommen', true],
  gehen: ['geht', 'ging', 'gegangen', true],
  stehen: ['steht', 'stand', 'gestanden', true],
  fallen: ['fällt', 'fiel', 'gefallen', true],
  finden: ['findet', 'fand', 'gefunden', false],
  trinken: ['trinkt', 'trank', 'getrunken', false],
  essen: ['isst', 'aß', 'gegessen', false],
  rufen: ['ruft', 'rief', 'gerufen', false],
  schaffen: ['schafft', 'schuf', 'geschaffen', false],
  tragen: ['trägt', 'trug', 'getragen', false],
  schlagen: ['schlägt', 'schlug', 'geschlagen', false],
  fangen: ['fängt', 'fing', 'gefangen', false],
  laufen: ['läuft', 'lief', 'gelaufen', true],
  sterben: ['stirbt', 'starb', 'gestorben', true],
  werfen: ['wirft', 'warf', 'geworfen', false],
  helfen: ['hilft', 'half', 'geholfen', false],
  brechen: ['bricht', 'brach', 'gebrochen', false],
  stehlen: ['stiehlt', 'stahl', 'gestohlen', false],
  befehlen: ['befiehlt', 'befahl', 'befohlen', false],
  waschen: ['wäscht', 'wusch', 'gewaschen', false],
  laden: ['lädt', 'lud', 'geladen', false],
  schlafen: ['schläft', 'schlief', 'geschlafen', false],
  halten: ['hält', 'hielt', 'gehalten', false],
  raten: ['rät', 'riet', 'geraten', false],
  fahren: ['fährt', 'fuhr', 'gefahren', true],
  graben: ['gräbt', 'grub', 'gegraben', false],
  schreiben: ['schreibt', 'schrieb', 'geschrieben', false],
  bleiben: ['bleibt', 'blieb', 'geblieben', true],
  leiden: ['leidet', 'litt', 'gelitten', false],
  schneiden: ['schneidet', 'schnitt', 'geschnitten', false],
  sitzen: ['sitzt', 'saß', 'gesessen', true],
  ziehen: ['zieht', 'zog', 'gezogen', false],
};

// Verbos mistos (tema muda, desinências fracas): nennen → nannte → genannt.
const MIXED: Record<string, [string, string, string]> = {
  nennen: ['nannte', 'genannt', 'nennte'],
  kennen: ['kannte', 'gekannt', 'kennte'],
  brennen: ['brannte', 'gebrannt', 'brennte'],
  rennen: ['rannte', 'gerannt', 'rennte'],
  senden: ['sandte', 'gesandt', 'sendete'],
  wenden: ['wandte', 'gewandt', 'wendete'],
  denken: ['dachte', 'gedacht', 'dächte'],
  bringen: ['brachte', 'gebracht', 'brächte'],
  wissen: ['wusste', 'gewusst', 'wüsste'],
};

const INSEPARABLE = ['miss', 'emp', 'ent', 'zer', 'ver', 'be', 'er', 'ge'];

/** Forte com prefixo inseparável (vergeben, erkennen…): sem ge- no particípio. */
function inseparableStrong(inf: string): [string, string, string, boolean] | undefined {
  for (const p of INSEPARABLE) {
    if (!inf.startsWith(p) || inf.length < p.length + 4) continue;
    const s = STRONG[inf.slice(p.length)];
    if (!s) continue;
    const [sg3, pret3, part2, useSein] = s;
    return [p + sg3, p + pret3, p + part2.replace(/^ge/, ''), useSein];
  }
  return undefined;
}

// Exceções do conjuntivo II forte (pretérito → tema com umlaut).
const KONJ2_STEM_FIX: Record<string, string> = {
  starb: 'stürb',
  warf: 'würf',
  half: 'hülf',
  verdarb: 'verdürb',
};

// Prefixos separáveis comuns.
const SEPARABLE = [
  'ab',
  'an',
  'auf',
  'aus',
  'bei',
  'ein',
  'mit',
  'nach',
  'vor',
  'zu',
  'zurück',
  'zusammen',
  'her',
  'hin',
  'los',
  'weg',
  'weiter',
  'fest',
  'frei',
  'heim',
];

function splitPrefix(inf: string): { prefix: string; base: string } {
  const low = inf.toLowerCase();
  for (const p of [...SEPARABLE].sort((a, b) => b.length - a.length)) {
    if (low.startsWith(p) && low.length > p.length + 3) {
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

const NEEDS_E = (stem: string): boolean => /[dt]$/.test(stem);
const SIBILANT = (stem: string): boolean => /[sßxz]$/.test(stem);

/** du-forma: deriva da 3sg (gibt→gibst, sieht→siehst, isst→isst, lädt→lädst). */
function duForm(stem: string, sg3: string): string {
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
  if (!inf.endsWith('en')) return [`${st}e`, `${st}est`, `${st}e`, inf, `${st}et`, inf];
  return [`${st}e`, `${st}est`, `${st}e`, `${st}en`, `${st}et`, `${st}en`];
}

function konj2Forms(pret3: string): string[] {
  const s = konj2Stem(pret3);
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
        ['perfeito', `${aux === 'sein' ? 'bin / ist …' : 'habe / hat …'} ${part2}`],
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
        ['futuro I', `werde / wird … ${display}`],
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
        ['imperativo sg', g(impSg ?? `${stemOf(display)}e`), '—'],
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

const IRREGULARS: Record<string, IrregularEntry> = {
  sein: {
    label: 'ser, estar (auxiliar + verbo pleno)',
    tables: [
      table(
        'Presente (Präsens) — sein',
        ['', ...HEAD6.slice(1)],
        [['forma', 'bin', 'bist', 'ist', 'sind', 'seid', 'sind']],
        undefined,
        SEC_IND,
      ),
      table(
        'Pretérito (Präteritum) — sein',
        ['', ...HEAD6.slice(1)],
        [['forma', 'war', 'warst', 'war', 'waren', 'wart', 'waren']],
        undefined,
        SEC_IND,
      ),
      table(
        'Perfeito / futuro — sein',
        ['tempo', 'forma'],
        [
          ['perfeito', 'bin / ist … gewesen'],
          ['futuro I', 'werde / wird … sein'],
        ],
        undefined,
        SEC_IND,
      ),
      table(
        'Conjuntivo — sein',
        ['modo', ...HEAD6.slice(1)],
        [
          ['konj. I', 'sei', 'seiest', 'sei', 'seien', 'seiet', 'seien'],
          ['konj. II', 'wäre', 'wärest', 'wäre', 'wären', 'wäret', 'wären'],
        ],
        undefined,
        SEC_KONJ,
      ),
      table(
        'Imperativo · particípios — sein',
        ['categoria', 'forma', 'nota'],
        [
          ['imperativo', 'sei / seid', ''],
          ['part. I', 'seiend', ''],
          ['part. II', 'gewesen', ''],
        ],
        undefined,
        SEC_IMP,
      ),
    ],
    notes: ['Auxiliar do perfeito dos verbos de movimento/mudança (er ist gekommen).'],
  },
  haben: {
    label: 'ter (auxiliar + verbo pleno)',
    tables: [
      table(
        'Presente (Präsens) — haben',
        ['', ...HEAD6.slice(1)],
        [['forma', 'habe', 'hast', 'hat', 'haben', 'habt', 'haben']],
        undefined,
        SEC_IND,
      ),
      table(
        'Pretérito (Präteritum) — haben',
        ['', ...HEAD6.slice(1)],
        [['forma', 'hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten']],
        undefined,
        SEC_IND,
      ),
      table(
        'Perfeito / futuro — haben',
        ['tempo', 'forma'],
        [
          ['perfeito', 'habe / hat … gehabt'],
          ['futuro I', 'werde / wird … haben'],
        ],
        undefined,
        SEC_IND,
      ),
      table(
        'Conjuntivo — haben',
        ['modo', ...HEAD6.slice(1)],
        [
          ['konj. I', 'habe', 'habest', 'habe', 'haben', 'habet', 'haben'],
          ['konj. II', 'hätte', 'hättest', 'hätte', 'hätten', 'hättet', 'hätten'],
        ],
        undefined,
        SEC_KONJ,
      ),
      table(
        'Imperativo · particípios — haben',
        ['categoria', 'forma', 'nota'],
        [
          ['imperativo', 'hab / habe · habt', ''],
          ['part. I', 'habend', ''],
          ['part. II', 'gehabt', ''],
        ],
        undefined,
        SEC_IMP,
      ),
    ],
    notes: ['Auxiliar do perfeito da maioria dos verbos (er hat geglaubt).'],
  },
  werden: {
    label: 'tornar-se (auxiliar do futuro e da passiva)',
    tables: [
      table(
        'Presente (Präsens) — werden',
        ['', ...HEAD6.slice(1)],
        [['forma', 'werde', 'wirst', 'wird', 'werden', 'werdet', 'werden']],
        undefined,
        SEC_IND,
      ),
      table(
        'Pretérito (Präteritum) — werden',
        ['', ...HEAD6.slice(1)],
        [['forma', 'wurde', 'wurdest', 'wurde', 'wurden', 'wurdet', 'wurden']],
        undefined,
        SEC_IND,
      ),
      table(
        'Perfeito / futuro — werden',
        ['tempo', 'forma'],
        [
          ['perfeito', 'bin / ist … geworden'],
          ['futuro I', 'werde / wird … werden'],
        ],
        undefined,
        SEC_IND,
      ),
      table(
        'Conjuntivo — werden',
        ['modo', ...HEAD6.slice(1)],
        [
          ['konj. I', 'werde', 'werdest', 'werde', 'werden', 'werdet', 'werden'],
          ['konj. II', 'würde', 'würdest', 'würde', 'würden', 'würdet', 'würden'],
        ],
        undefined,
        SEC_KONJ,
      ),
      table(
        'Imperativo · particípios — werden',
        ['categoria', 'forma', 'nota'],
        [
          ['imperativo', 'werde · werdet', ''],
          ['part. I', 'werdend', ''],
          [
            'part. II',
            'geworden / worden (passiva)',
            'worden na passiva: er wird geliebt worden sein',
          ],
        ],
        undefined,
        SEC_IMP,
      ),
    ],
    notes: [
      'würd- + infinitivo forma o “Konjunktiv-Ersatz” (ich würde gehen). Passiva: werden + part. II.',
    ],
  },
  tun: {
    label: 'fazer (irregular)',
    tables: [
      table(
        'Presente (Präsens) — tun',
        ['', ...HEAD6.slice(1)],
        [['forma', 'tue', 'tust', 'tut', 'tun', 'tut', 'tun']],
        undefined,
        SEC_IND,
      ),
      table(
        'Pretérito (Präteritum) — tun',
        ['', ...HEAD6.slice(1)],
        [['forma', 'tat', 'tatest', 'tat', 'taten', 'tatet', 'taten']],
        undefined,
        SEC_IND,
      ),
      table(
        'Perfeito / futuro — tun',
        ['tempo', 'forma'],
        [
          ['perfeito', 'habe / hat … getan'],
          ['futuro I', 'werde / wird … tun'],
        ],
        undefined,
        SEC_IND,
      ),
      table(
        'Conjuntivo — tun',
        ['modo', ...HEAD6.slice(1)],
        [
          ['konj. I', 'tue', 'tuest', 'tue', 'tuen', 'tuet', 'tuen'],
          ['konj. II', 'täte', 'tätest', 'täte', 'täten', 'tätet', 'täten'],
        ],
        undefined,
        SEC_KONJ,
      ),
      table(
        'Imperativo · particípios — tun',
        ['categoria', 'forma', 'nota'],
        [
          ['imperativo', 'tu / tue · tut', ''],
          ['part. I', 'tuend', ''],
          ['part. II', 'getan', ''],
        ],
        undefined,
        SEC_IMP,
      ),
    ],
    notes: [],
  },
};

const MODALS: Record<string, [string, string, string]> = {
  // inf → [sg3 presente, pretérito 3sg, part. II]
  können: ['kann', 'konnte', 'gekonnt'],
  müssen: ['muss', 'musste', 'gemusst'],
  dürfen: ['darf', 'durfte', 'gedurft'],
  sollen: ['soll', 'sollte', 'gesollt'],
  wollen: ['will', 'wollte', 'gewollt'],
  mögen: ['mag', 'mochte', 'gemocht'],
  wissen: ['weiß', 'wusste', 'gewusst'],
};

function modalFull(inf: string): { tables: MorphTable[]; notes: string[] } {
  const forms: Record<string, string[][]> = {
    können: [
      ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'],
      ['konnte', 'konntest', 'konnte', 'konnten', 'konntet', 'konnten'],
      ['könne', 'könnest', 'könne', 'können', 'könnet', 'können'],
      ['könnte', 'könntest', 'könnte', 'könnten', 'könntet', 'könnten'],
    ],
    müssen: [
      ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'],
      ['musste', 'musstest', 'musste', 'mussten', 'musstet', 'mussten'],
      ['müsse', 'müssest', 'müsse', 'müssen', 'müsset', 'müssen'],
      ['müsste', 'müsstest', 'müsste', 'müssten', 'müsstet', 'müssten'],
    ],
    dürfen: [
      ['darf', 'darfst', 'darf', 'dürfen', 'dürft', 'dürfen'],
      ['durfte', 'durftest', 'durfte', 'durften', 'durftet', 'durften'],
      ['dürfe', 'dürfest', 'dürfe', 'dürfen', 'dürfet', 'dürfen'],
      ['dürfte', 'dürftest', 'dürfte', 'dürften', 'dürftet', 'dürften'],
    ],
    sollen: [
      ['soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'],
      ['sollte', 'solltest', 'sollte', 'sollten', 'solltet', 'sollten'],
      ['solle', 'sollest', 'solle', 'sollen', 'sollet', 'sollen'],
      ['sollte', 'solltest', 'sollte', 'sollten', 'solltet', 'sollten'],
    ],
    wollen: [
      ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'],
      ['wollte', 'wolltest', 'wollte', 'wollten', 'wolltet', 'wollten'],
      ['wolle', 'wollest', 'wolle', 'wollen', 'wollet', 'wollen'],
      ['wollte', 'wolltest', 'wollte', 'wollten', 'wolltet', 'wollten'],
    ],
    mögen: [
      ['mag', 'magst', 'mag', 'mögen', 'mögt', 'mögen'],
      ['mochte', 'mochtest', 'mochte', 'mochten', 'mochtet', 'mochten'],
      ['möge', 'mögest', 'möge', 'mögen', 'möget', 'mögen'],
      ['möchte', 'möchtest', 'möchte', 'möchten', 'möchtet', 'möchten'],
    ],
    wissen: [
      ['weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen'],
      ['wusste', 'wusstest', 'wusste', 'wussten', 'wusstet', 'wussten'],
      ['wisse', 'wissest', 'wisse', 'wissen', 'wisset', 'wissen'],
      ['wüsste', 'wüsstest', 'wüsste', 'wüssten', 'wüsstet', 'wüssten'],
    ],
  };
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
const DE_NIS_FEM = new Set([
  'finsternis', 'kenntnis', 'erkenntnis', 'erlaubnis', 'besorgnis', 'fäulnis',
  'bedrängnis', 'betrübnis', 'wildnis', 'verdammnis', 'empfängnis',
]);
// Masculinos fracos (n-Deklination): den/dem/des Menschen.
const DE_WEAK_MASC = new Set([
  'mensch', 'herr', 'knabe', 'hirte', 'prophet', 'fürst', 'held', 'bote', 'löwe',
  'junge', 'christ', 'nachbar', 'zeuge', 'erbe', 'gefährte', 'jude', 'heide',
  'apostel', 'name',
].filter((w) => w !== 'apostel'));
// ERR-131/GRAM-76: plural (ou dativo plural) → singular do lema.
const DE_SG_OF_PL: Record<string, string> = {
  menschen: 'Mensch', kinder: 'Kind', kindern: 'Kind', bücher: 'Buch', büchern: 'Buch',
  männer: 'Mann', männern: 'Mann', frauen: 'Frau', häuser: 'Haus', häusern: 'Haus',
  götter: 'Gott', wörter: 'Wort', worte: 'Wort', worten: 'Wort', väter: 'Vater', vätern: 'Vater',
  mütter: 'Mutter', brüder: 'Bruder', brüdern: 'Bruder', söhne: 'Sohn', söhnen: 'Sohn',
  hände: 'Hand', händen: 'Hand', nächte: 'Nacht', tage: 'Tag', tagen: 'Tag',
  himmeln: 'Himmel', wassern: 'Wasser', wasser: 'Wasser', jünger: 'Jünger', jüngern: 'Jünger',
  herren: 'Herr', propheten: 'Prophet', engel: 'Engel', engeln: 'Engel',
  völker: 'Volk', völkern: 'Volk', augen: 'Auge', herzen: 'Herz', sünden: 'Sünde',
  finsternisse: 'Finsternis', geheimnisse: 'Geheimnis', zeichen: 'Zeichen',
  tiere: 'Tier', tieren: 'Tier', lichter: 'Licht', früchte: 'Frucht', bäume: 'Baum',
  vögel: 'Vogel', fische: 'Fisch', fischen: 'Fisch', sterne: 'Stern', sternen: 'Stern',
};

function nounTables(word: string): {
  tables: MorphTable[];
  notes: string[];
  gender: string;
  plural: string;
} {
  const low = word.toLowerCase();
  // Heurística de gênero + plural
  let gender = 'der (masc.)';
  if (/heit$|keit$|schaft$|ung$|tät$|ion$|ie$|ik$|e$|in$/.test(low)) gender = 'die (fem.)';
  if (/chen$|lein$|ment$|um$|tum$|o$|ma$/.test(low)) gender = 'das (neutro)';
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
    ].includes(low)
  )
    gender = 'das (neutro)';
  // -nis: neutro por padrão (Geheimnis), feminino nos abstratos listados.
  if (low.endsWith('nis')) gender = DE_NIS_FEM.has(low) ? 'die (fem.)' : 'das (neutro)';
  if (DE_WEAK_MASC.has(low)) gender = 'der (masc.)';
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
  const PLURAL_IRREG: Record<string, string> = {
    anfang: 'Anfänge',
    anfänge: 'Anfänge',
    mann: 'Männer',
    männer: 'Männer',
    frau: 'Frauen',
    kind: 'Kinder',
    haus: 'Häuser',
    buch: 'Bücher',
    gott: 'Götter',
    wort: 'Wörter',
    vater: 'Väter',
    mutter: 'Mütter',
    bruder: 'Brüder',
    sohn: 'Söhne',
    hand: 'Hände',
    nacht: 'Nächte',
    kraft: 'Kräfte',
    burg: 'Burgen',
    zeit: 'Zeiten',
  };
  let plural = PLURAL_IRREG[low] ?? `${word}e`;
  const weakMasc = DE_WEAK_MASC.has(low);
  if (low.endsWith('nis')) plural = `${word}se`;
  else if (weakMasc) plural = low.endsWith('e') ? `${word}n` : `${word}en`;
  else if (!PLURAL_IRREG[low] && low.endsWith('e')) plural = `${word}n`;
  else if (PLURAL_IRREG[low]) plural = PLURAL_IRREG[low];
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
  return {
    gender,
    plural,
    tables: [
      table(
        `Declinação — ${word} (${gender}) · plural ${plural}`,
        ['caso', 'singular', 'plural'],
        [
          ['nominativo', `${art[0]} ${word}`, `die ${plural}`],
          [
            'genitivo',
            `${art[1]} ${weakMasc ? plural : `${word}${gender.startsWith('die') ? '' : 's/es'}`}`,
            `der ${plural}`,
          ],
          ['dativo', `${art[2]} ${weakMasc ? plural : word}`, `den ${plural}${/[ns]$/.test(plural) ? '' : 'n'}`],
          ['acusativo', `${art[3]} ${weakMasc ? plural : word}`, `die ${plural}`],
        ],
        'Masculinos fracos (Herr, Mensch, Name) fazem acus./gen./dat. sg. em -(e)n.',
        'Substantivo',
      ),
    ],
    notes: [
      `Gênero inferido: ${gender}. Plural inferido: ${plural} — confira no dicionário da aba Leitura.`,
    ],
  };
}

// Declinação completa do adjetivo: fraca (após der/die/das), mista (após
// ein/mein), forte (sem artigo). 4 casos × 3 gêneros + plural + graus.
function adjectiveTables(lemma: string): MorphTable[] {
  const s = lemma.endsWith('e') ? lemma.slice(0, -1) : lemma;
  const sup = `${s}${/[dtzsßx]$/.test(s) ? 'e' : ''}sten`;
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
        ['comparativo', `${s}er (stärker)`],
        ['superlativo', `am ${sup} (am stärksten)`],
      ],
      'Umlaut em einsilbigen (groß → größer, stark → stärker).',
      'Adjetivo',
    ),
  ];
}

// Adjetivos minúsculos: sufixos típicos + lista dos frequentes (gut, heilig…).
const DE_ADJ_END = /(ig|lich|isch|bar|sam|los|voll|haft|ern|iv)$/;
const DE_ADJ_COMMON = new Set([
  'gut',
  'groß',
  'gross',
  'klein',
  'neu',
  'alt',
  'jung',
  'hoch',
  'heilig',
  'ewig',
  'wahr',
  'falsch',
  'stark',
  'schwach',
  'schnell',
  'langsam',
  'teuer',
  'billig',
  'warm',
  'kalt',
  'hell',
  'dunkel',
  'böse',
  'bose',
  'gut',
  'schön',
  'schon',
  'fern',
  'nah',
  'tief',
  'breit',
  'lang',
  'kurz',
  'voll',
  'leer',
  'rein',
  'klar',
  'froh',
  'treu',
  'frei',
  'fromm',
  'mild',
  'wild',
  'sanft',
  'gleich',
  'eigen',
]);

const DE_NOUN_ISCH = new Set([
  'harnisch',
  'tisch',
  'fisch',
  'wisch',
  'mensch',
  'wunsch',
  'busch',
  'marsch',
]);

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
const DE_SURFACE_LEMMA: Record<string, string> = {
  weidet: 'weiden',
  weidete: 'weiden',
  weidetest: 'weiden',
  weideten: 'weiden',
  geweidet: 'weiden',
  // ERR-74/ERR-76: pretérito forte, pretérito fraco e dativo plural.
  schuf: 'schaffen',
  schwebte: 'schweben',
  wassern: 'Wasser',
};

// Classes fechadas que o sufixo verbal sequestrava (und → *unde/undest/undet).
// O adaptador converte `unknown` pela tabela de classes fechadas do motor.
// DE-SYS-02: classes fechadas alemãs com kind específico, para não caírem no
// fallback verb-weak. Inclui artigos, pronomes, preposições, conjunções,
// advérbios, numerais e contrações.
const DE_CLOSED: Record<string, GermanKind> = {
  // Artigos
  'der': 'article', 'die': 'article', 'das': 'article', 'den': 'article',
  'dem': 'article', 'des': 'article', 'ein': 'article', 'eine': 'article',
  'einen': 'article', 'einem': 'article', 'einer': 'article', 'eines': 'article',
  // Conjunções
  'und': 'conjunction', 'oder': 'conjunction', 'aber': 'conjunction',
  'sondern': 'conjunction', 'denn': 'conjunction', 'weil': 'conjunction',
  'während': 'conjunction', 'bis': 'conjunction', 'bevor': 'conjunction',
  'wenn': 'conjunction', 'obwohl': 'conjunction', 'damit': 'conjunction',
  'also': 'conjunction', 'deshalb': 'conjunction', 'da': 'conjunction',
  // Preposições
  'in': 'preposition', 'an': 'preposition', 'zu': 'preposition',
  'auf': 'preposition', 'mit': 'preposition', 'von': 'preposition',
  'bei': 'preposition', 'nach': 'preposition', 'vor': 'preposition',
  'über': 'preposition', 'unter': 'preposition', 'durch': 'preposition',
  'für': 'preposition', 'ohne': 'preposition', 'gegen': 'preposition',
  'um': 'preposition', 'hinter': 'preposition', 'neben': 'preposition',
  'zwischen': 'preposition', 'entlang': 'preposition',
  // Contrações ADP+DET
  'im': 'preposition', 'ins': 'preposition', 'zum': 'preposition',
  'zur': 'preposition', 'am': 'preposition',
  'vom': 'preposition', 'beim': 'preposition', 'aufs': 'preposition',
  'durchs': 'preposition', 'fürs': 'preposition', 'ums': 'preposition',
  // Advérbios
  'nicht': 'adverb', 'ja': 'adverb', 'nein': 'adverb', 'schon': 'adverb',
  // Substantivos comuns que não devem cair em adverb sem tabela
  'morgen': 'noun',
  'wahrlich': 'adverb', 'auch': 'adverb', 'nur': 'adverb', 'sehr': 'adverb',
  'wieder': 'adverb', 'noch': 'adverb', 'bald': 'adverb', 'heute': 'adverb',
  'gestern': 'adverb', 'hier': 'adverb', 'dort': 'adverb',
  // Numerais
  'eins': 'numeral', 'zwei': 'numeral', 'drei': 'numeral', 'vier': 'numeral',
  'fünf': 'numeral', 'sechs': 'numeral', 'sieben': 'numeral', 'acht': 'numeral',
  'neun': 'numeral', 'zehn': 'numeral',
};

export function analyzeGermanWord(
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
        notes: [...n.notes, `Substantivo (classe fechada): ${clean}`],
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
  const DE_PRETERITE: Record<string, string> = {
    ging: 'gehen', gingen: 'gehen', kam: 'kommen', kamen: 'kommen',
    sprach: 'sprechen', gesprochen: 'sprechen', sah: 'sehen', gesehen: 'sehen',
    gab: 'geben', gegeben: 'geben', nahm: 'nehmen', genommen: 'nehmen',
    fand: 'finden', gefunden: 'finden', trank: 'trinken', getrunken: 'trinken',
    sang: 'singen', gesungen: 'singen', schrieb: 'schreiben', geschrieben: 'schreiben',
    blieb: 'bleiben', geblieben: 'bleiben', fiel: 'fallen', gefallen: 'fallen',
    hielt: 'halten', gehalten: 'halten', ließ: 'lassen', gelassen: 'lassen',
    lief: 'laufen', gelaufen: 'laufen', rief: 'rufen', gerufen: 'rufen',
    trug: 'tragen', getragen: 'tragen', wuchs: 'wachsen', gewachsen: 'wachsen',
    wusste: 'wissen', gewusst: 'wissen',
    sahen: 'sehen', sprachen: 'sprechen',
    gaben: 'geben', nahmen: 'nehmen',
    war: 'sein', waren: 'sein', hatte: 'haben', hatten: 'haben',
    wurde: 'werden', wurden: 'werden', stand: 'stehen', standen: 'stehen',
    tat: 'tun', taten: 'tun', blieben: 'bleiben',
  };
  if (!opts?.posHint && DE_PRETERITE[lemma]) {
    const _base = analyzeGermanWord(DE_PRETERITE[lemma]);
    return { ..._base, notes: [`Pretérito forte de ${DE_PRETERITE[lemma]}.`, ..._base.notes] };
  }
  const DE_UMLAUT_PL: Record<string, string> = {
    männer: 'Mann', häuser: 'Haus', väter: 'Vater', brüder: 'Bruder',
    söhne: 'Sohn', götter: 'Gott', bücher: 'Buch', wörter: 'Wort',
    länder: 'Land', hände: 'Hand', städte: 'Stadt', nächte: 'Nacht',
  };
  if (!opts?.posHint && DE_UMLAUT_PL[lemma]) {
    const _base = analyzeGermanWord(DE_UMLAUT_PL[lemma]);
    return { ..._base, notes: [`“${clean}” é o plural de ${DE_UMLAUT_PL[lemma]}.`, ..._base.notes] };
  }
  if (DE_SURFACE_LEMMA[lemma]) {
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
  const DEMONSTRATIVES = new Set([
    'derselbe', 'dieselbe', 'dasselbe', 'denselben', 'demselben', 'derselben',
    'desselben', 'dieselben',
  ]);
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
  const stripZu = lemma.startsWith('zu ') ? lemma.slice(3) : lemma;
  const { prefix, base } = splitPrefix(stripZu);
  const gloss = DE_GLOSS[stripZu] ?? DE_GLOSS[base] ?? DE_GLOSS[lemma];

  if (IRREGULARS[base] || IRREGULARS[stripZu]) {
    const irr = IRREGULARS[base] ?? IRREGULARS[stripZu];
    return {
      lemma: stripZu,
      kind: 'verb-irregular',
      stem: stripZu,
      prefix,
      tables: irr.tables,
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
  if (opts?.posHint !== 'noun' && isGermanAdjectiveForm(lemma)) {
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
  if (base.endsWith('et') && base.length >= 4) {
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
    const w = sgLemma ?? clean;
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
  if (isGermanAdjective(lemma)) {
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
  const strong = STRONG[base] ?? inseparableStrong(base);
  const stem = stemOf(base);
  const sepNote = prefix
    ? `Verbo de prefixo SEPARÁVEL (${prefix}-): na oração principal o prefixo vai para o fim (… ${prefix}). No particípio, ge- entra no meio: ${prefix}ge${stem}t.`
    : undefined;
  const g = (f: string) => (prefix ? `${f} ${prefix}` : f);
  if (strong) {
    const [sg3, pret3, part2, useSein] = strong;
    const aux = (useSein ? 'sein' : 'haben') as 'haben' | 'sein';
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
      `${ps}en`,
      NEEDS_E(ps) || SIBILANT(ps) ? (NEEDS_E(ps) ? `${ps}et` : `${ps}t`) : `${ps}t`,
      `${ps}en`,
    ];
    const k2 = konj2Forms(pret3);
    // Imperativo sg com e→i (gib, sieh, nimm, sprich, vergib); demais: gehe/bleibe.
    const impSg = /i/.test(sg3) && !/i/.test(stem) ? sg3.replace(/t$/, '') : undefined;
    const { tables } = fullTables(base, presForms, pret, part2, aux, k2, '', sepNote, impSg);
    // aplica o prefixo separável às formas e ao particípio real do mapa
    for (const t of tables) {
      for (const row of t.rows) {
        for (let i = 1; i < row.length; i++) {
          if (prefix && /^[a-zäöü]/.test(row[i]) && !row[i].includes(prefix)) row[i] = g(row[i]);
        }
      }
    }
    tables[2].rows[0][1] = `${useSein ? 'bin / ist …' : 'habe / hat …'} ${part2}`;
    tables[2].rows[1][1] = useSein
      ? `ich bin ${prefix ? part2 + ' ' + prefix : part2}`
      : `ich habe ${prefix ? part2 + ' ' + prefix : part2}`;
    tables[2].rows[2][1] = `${useSein ? 'war …' : 'hatte …'} ${part2}`;
    tables[3].rows[0][1] = `werde / wird … ${prefix ? base + ' ' + prefix : base}`;
    tables[3].rows[1][1] = `werde … ${part2} ${useSein ? 'sein' : 'haben'}`;
    // Linha 2 = infinitivo (zu…), linha 4 = particípio II.
    tables[5].rows[2][2] = prefix ? `${prefix}zu${base}` : `zu ${base}`;
    tables[5].rows[4][1] = prefix ? `${prefix}${part2.startsWith(prefix) ? part2.slice(prefix.length) : part2}` : part2;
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
  const mixed = MIXED[base];
  if (mixed && !prefix) {
    const [pret3, part2m, k2base] = mixed;
    const pst = pret3.slice(0, -1);
    const presM = base === 'wissen'
      ? ['weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen']
      : [`${stem}e`, duForm(stem, erFormWeak(stem)), erFormWeak(stem), base, NEEDS_E(stem) ? `${stem}et` : `${stem}t`, base];
    const pretM = [pret3, `${pst}est`, pret3, `${pst}en`, `${pst}et`, `${pst}en`];
    const k2b = k2base.slice(0, -1);
    const k2m = [k2base, `${k2b}est`, k2base, `${k2b}en`, `${k2b}et`, `${k2b}en`];
    const { tables } = fullTables(base, presM, pretM, part2m, 'haben', k2m, '', undefined);
    tables[5].rows[4][1] = part2m;
    return {
      lemma: base,
      kind: 'verb-irregular',
      stem,
      prefix: '',
      tables,
      notes: [`Verbo misto: ${base} → ${pret3} → ${part2m} (muda a vogal, desinências fracas).`],
      gloss,
    };
  }
  // Verbo fraco (regular)
  const presW = [
    `${stem}e`,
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
  const part2 = prefix ? `${prefix}ge${stem}${e}t` : `ge${stem}${e}t`;
  const { tables } = fullTables(
    base,
    presW.map(g),
    pretW.map(g),
    part2,
    'haben',
    k2w.map(g),
    '',
    sepNote,
  );
  tables[2].rows[0][1] = `habe / hat … ${prefix ? `${part2} (${prefix} separável no fim: ich habe … ${prefix})` : part2}`;
  tables[2].rows[1][1] = `ich habe ${part2}`;
  tables[3].rows[0][1] = `ich werde ${prefix ? base + ' ' + prefix : base}`;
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
  [...Object.keys(STRONG), ...Object.keys(MODALS), ...Object.keys(IRREGULARS)],
  (l) => analyzeGermanWord(l),
);
export const germanLemmaIndex = germanIdx;

export function germanLemmaOfForm(form: string): string[] {
  const low = form.toLowerCase();
  if (DE_SURFACE_LEMMA[low]) return [DE_SURFACE_LEMMA[low]];
  const surfaces = [low];
  if (low.endsWith('et') && low.length >= 5) {
    surfaces.push(`${low.slice(0, -2)}t`);
  }
  return lemmaOfForm(germanIdx(), analyzeGermanWord, isDeVerb, surfaces);
}
