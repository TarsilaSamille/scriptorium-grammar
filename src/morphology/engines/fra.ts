// Motor local de morfologia do francês (offline-first).
// Verbo: présent, imparfait, passé simple, futur, conditionnel, subjonctif
// (présent + imparfait), impératif, infinitif/participe/gérondif.
// -er/-ir/-re regulares + irregulares frequentes (être, avoir, aller, faire,
// dire, pouvoir...). Substantivo: gênero + plural. Adjetivo: flexão + grau.
// Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
import { lazyLemmaIndex, lemmaOfForm } from '../fullIndex';
import { buildFullVerbTables } from '../fullVerbTables';
import {
  table,
  nounNumberTable,
  adjectiveGenderTable,
  invariantResult,
  HEAD6,
  SEC_IND,
  SEC_SUBJ,
  SEC_IMP,
  SEC_NOUN,
  SEC_ADJ,
  type MorphTable,
} from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type FrenchKind = 'verb' | 'verb-irregular' | 'noun' | 'adjective' | 'adverb' | 'pronoun' | 'preposition' | 'conjunction' | 'unknown';

export interface FrenchAnalysis {
  lemma: string;
  kind: FrenchKind;
  stem: string;
  conj: string;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlFr = (lemma: string): string => wiktionaryUrl(lemma, 'French');

export const FRENCH_KIND_LABEL: Record<FrenchKind, string> = {
  verb: 'Verbo (conjugação regular)',
  'verb-irregular': 'Verbo irregular',
  noun: 'Substantivo',
  adjective: 'Adjetivo',
  adverb: 'Advérbio',
  pronoun: 'Pronome',
  preposition: 'Preposição',
  conjunction: 'Conjunção',
  unknown: '—',
};

const PERSONS = ['je', 'tu', 'il/elle', 'nous', 'vous', 'ils/elles'];

interface FullIrreg {
  label: string;
  pres: string[];
  imp: string[];
  pret: string[];
  fut: string[];
  cond: string[];
  subj: string[];
  impSubj: string[];
  imperative: string[];
  inf: string;
  ger: string;
  part: string;
  notes: string[];
}

const FULL: Record<string, FullIrreg> = {
  être: {
    label: 'ser, estar (auxiliar)',
    pres: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'],
    imp: ['étais', 'étais', 'était', 'étions', 'étiez', 'étaient'],
    pret: ['fus', 'fus', 'fut', 'fûmes', 'fûtes', 'furent'],
    fut: ['serai', 'seras', 'sera', 'serons', 'serez', 'seront'],
    cond: ['serais', 'serais', 'serait', 'serions', 'seriez', 'seraient'],
    subj: ['sois', 'sois', 'soit', 'soyons', 'soyez', 'soient'],
    impSubj: ['fusse', 'fusses', 'fût', 'fussions', 'fussiez', 'fussent'],
    imperative: ['sois', 'soyons', 'soyez'],
    inf: 'être',
    ger: 'en étant',
    part: 'été',
    notes: ['Auxiliar dos tempos compostos com particípio concordado (elle est venue).'],
  },
  avoir: {
    label: 'ter (auxiliar)',
    pres: ['ai', 'as', 'a', 'avons', 'avez', 'ont'],
    imp: ['avais', 'avais', 'avait', 'avions', 'aviez', 'avaient'],
    pret: ['eus', 'eus', 'eut', 'eûmes', 'eûtes', 'eurent'],
    fut: ['aurai', 'auras', 'aura', 'aurons', 'aurez', 'auront'],
    cond: ['aurais', 'aurais', 'aurait', 'aurions', 'auriez', 'auraient'],
    subj: ['aie', 'aies', 'ait', 'ayons', 'ayez', 'aient'],
    impSubj: ['eusse', 'eusses', 'eût', 'eussions', 'eussiez', 'eussent'],
    imperative: ['aie', 'ayons', 'ayez'],
    inf: 'avoir',
    ger: 'en ayant',
    part: 'eu',
    notes: ['Auxiliar da maioria dos verbos (j’ai cru).'],
  },
  aller: {
    label: 'ir (movimento + futuro próximo)',
    pres: ['vais', 'vas', 'va', 'allons', 'allez', 'vont'],
    imp: ['allais', 'allais', 'allait', 'allions', 'alliez', 'allaient'],
    pret: ['allai', 'allas', 'alla', 'allâmes', 'allâtes', 'allèrent'],
    fut: ['irai', 'iras', 'ira', 'irons', 'irez', 'iront'],
    cond: ['irais', 'irais', 'irait', 'irions', 'iriez', 'iraient'],
    subj: ['aille', 'ailles', 'aille', 'allions', 'alliez', 'aillent'],
    impSubj: ['allasse', 'allasses', 'allât', 'allassions', 'allassiez', 'allassent'],
    imperative: ['va', 'allons', 'allez'],
    inf: 'aller',
    ger: 'en allant',
    part: 'allé',
    notes: ['Supletivo (vais/allons/irai). Futuro próximo: aller + infinitivo.'],
  },
  faire: {
    label: 'fazer',
    pres: ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'],
    imp: ['faisais', 'faisais', 'faisait', 'faisions', 'faisiez', 'faisaient'],
    pret: ['fis', 'fis', 'fit', 'fîmes', 'fîtes', 'firent'],
    fut: ['ferai', 'feras', 'fera', 'ferons', 'ferez', 'feront'],
    cond: ['ferais', 'ferais', 'ferait', 'ferions', 'feriez', 'feraient'],
    subj: ['fasse', 'fasses', 'fasse', 'fassions', 'fassiez', 'fassent'],
    impSubj: ['fisse', 'fisses', 'fît', 'fissions', 'fissiez', 'fissent'],
    imperative: ['fais', 'faisons', 'faites'],
    inf: 'faire',
    ger: 'en faisant',
    part: 'fait',
    notes: [],
  },
};

interface StemSpec {
  pres: string[];
  impStem: string;
  pretStem: string;
  futStem: string;
  subjStem?: string;
  part: string;
  ger?: string;
}
// Tema do imperfeito/subjuntivo deriva do 1pl do presente; aqui vai direto.
const STEM: Record<string, StemSpec> = {
  dire: {
    pres: ['dis', 'dis', 'dit', 'disons', 'dites', 'disent'],
    impStem: 'dis',
    pretStem: 'd',
    futStem: 'dir',
    subjStem: 'dis',
    part: 'dit',
  },
  pouvoir: {
    pres: ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'],
    impStem: 'pouv',
    pretStem: 'p',
    futStem: 'pourr',
    subjStem: 'puiss',
    part: 'pu',
  },
  savoir: {
    pres: ['sais', 'sais', 'sait', 'savons', 'savez', 'savent'],
    impStem: 'sav',
    pretStem: 's',
    futStem: 'saur',
    subjStem: 'sach',
    part: 'su',
  },
  vouloir: {
    pres: ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'],
    impStem: 'voul',
    pretStem: 'voul',
    futStem: 'voudr',
    subjStem: 'veuill',
    part: 'voulu',
  },
  devoir: {
    pres: ['dois', 'dois', 'doit', 'devons', 'devez', 'doivent'],
    impStem: 'dev',
    pretStem: 'd',
    futStem: 'devr',
    subjStem: 'doiv',
    part: 'dû',
  },
  recevoir: {
    pres: ['reçois', 'reçois', 'reçoit', 'recevons', 'recevez', 'reçoivent'],
    impStem: 'recev',
    pretStem: 'reç',
    futStem: 'recevr',
    subjStem: 'reçoiv',
    part: 'reçu',
  },
  venir: {
    pres: ['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'],
    impStem: 'ven',
    pretStem: 'vin',
    futStem: 'viendr',
    subjStem: 'vienn',
    part: 'venu',
  },
  prendre: {
    pres: ['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'],
    impStem: 'pren',
    pretStem: 'pr',
    futStem: 'prendr',
    subjStem: 'prenn',
    part: 'pris',
  },
  mettre: {
    pres: ['mets', 'mets', 'met', 'mettons', 'mettez', 'mettent'],
    impStem: 'mett',
    pretStem: 'm',
    futStem: 'mettr',
    subjStem: 'mett',
    part: 'mis',
  },
  voir: {
    pres: ['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'],
    impStem: 'voy',
    pretStem: 'v',
    futStem: 'verr',
    subjStem: 'voi',
    part: 'vu',
  },
  croire: {
    pres: ['crois', 'crois', 'croit', 'croyons', 'croyez', 'croient'],
    impStem: 'croy',
    pretStem: 'cr',
    futStem: 'croir',
    subjStem: 'croi',
    part: 'cru',
  },
  lire: {
    pres: ['lis', 'lis', 'lit', 'lisons', 'lisez', 'lisent'],
    impStem: 'lis',
    pretStem: 'l',
    futStem: 'lir',
    subjStem: 'lis',
    part: 'lu',
  },
  écrire: {
    pres: ['écris', 'écris', 'écrit', 'écrivons', 'écrivez', 'écrivent'],
    impStem: 'écriv',
    pretStem: 'écriv',
    futStem: 'écrir',
    subjStem: 'écriv',
    part: 'écrit',
  },
  boire: {
    pres: ['bois', 'bois', 'boit', 'buvons', 'buvez', 'boivent'],
    impStem: 'buv',
    pretStem: 'b',
    futStem: 'boir',
    subjStem: 'boiv',
    part: 'bu',
  },
  vivre: {
    pres: ['vis', 'vis', 'vit', 'vivons', 'vivez', 'vivent'],
    impStem: 'viv',
    pretStem: 'véc',
    futStem: 'vivr',
    subjStem: 'viv',
    part: 'vécu',
  },
  suivre: {
    pres: ['suis', 'suis', 'suit', 'suivons', 'suivez', 'suivent'],
    impStem: 'suiv',
    pretStem: 'suiv',
    futStem: 'suivr',
    subjStem: 'suiv',
    part: 'suivi',
  },
  mourir: {
    pres: ['meurs', 'meurs', 'meurt', 'mourons', 'mourez', 'meurent'],
    impStem: 'mour',
    pretStem: 'mour',
    futStem: 'mourr',
    subjStem: 'meur',
    part: 'mort',
  },
  naître: {
    pres: ['naîs', 'naîs', 'naît', 'naissons', 'naissez', 'naissent'],
    impStem: 'naiss',
    pretStem: 'naqu',
    futStem: 'naîtr',
    subjStem: 'naiss',
    part: 'né',
  },
  partir: {
    pres: ['pars', 'pars', 'part', 'partons', 'partez', 'partent'],
    impStem: 'part',
    pretStem: 'part',
    futStem: 'partir',
    subjStem: 'part',
    part: 'parti',
  },
  sortir: {
    pres: ['sors', 'sors', 'sort', 'sortons', 'sortez', 'sortent'],
    impStem: 'sort',
    pretStem: 'sort',
    futStem: 'sortir',
    subjStem: 'sort',
    part: 'sorti',
  },
  dormir: {
    pres: ['dors', 'dors', 'dort', 'dormons', 'dormez', 'dorment'],
    impStem: 'dorm',
    pretStem: 'dorm',
    futStem: 'dormir',
    subjStem: 'dorm',
    part: 'dormi',
  },
  servir: {
    pres: ['sers', 'sers', 'sert', 'servons', 'servez', 'servent'],
    impStem: 'serv',
    pretStem: 'serv',
    futStem: 'servir',
    subjStem: 'serv',
    part: 'servi',
  },
  pleuvoir: {
    pres: ['pleut', 'pleut', 'pleut', 'pleuvent', 'pleuvent', 'pleuvent'],
    impStem: 'pleuv',
    pretStem: 'pl',
    futStem: 'pleuvr',
    subjStem: 'pleuv',
    part: 'plu',
  },
};

function fullTables(display: string, s: FullIrreg): MorphTable[] {
  const base = buildFullVerbTables({
    display,
    persons: PERSONS,
    labels: {
      fut: 'Futuro / condicional',
      subj: 'Subjuntivo',
      imperative: 'Imperativo · formas nominais',
      futRow: 'futuro',
      condRow: 'condicional',
      subjPresRow: 'presente',
      subjImpRow: 'imperfeito',
    },
    sections: { ind: SEC_IND, subj: SEC_SUBJ, imp: SEC_IMP },
    indicative: [
      { label: 'Presente', forms: s.pres },
      { label: 'Imperfeito', forms: s.imp },
      { label: 'Passado simples', forms: s.pret },
    ],
    fut: s.fut,
    cond: s.cond,
    subj: s.subj,
    impSubj: s.impSubj,
    imperativeRows: [
      ['imperativo', s.imperative.join(' / ')],
      ['infinitivo', s.inf],
      ['gerúndio', s.ger],
      ['particípio', s.part],
    ],
  });
  return base.flatMap((tbl) => {
    if (!tbl.caption.startsWith('Futuro / condicional —')) return [tbl];
    return [
      table(`Futuro — ${display}`, HEAD6, [['ativo', ...s.fut]], undefined, SEC_IND),
      table(`Condicional — ${display}`, HEAD6, [['ativo', ...s.cond]], undefined, 'Condicional'),
    ];
  });
}

function stemTables(display: string, _stem: string, conj: string, spec: StemSpec): MorphTable[] {
  const IMP_END = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'];
  const imp = IMP_END.map((en) => spec.impStem + en);
  let pret: string[];
  if (conj === 'er') {
    pret = ['ai', 'as', 'a', 'âmes', 'âtes', 'èrent'].map((en) => spec.pretStem + en);
  } else {
    pret = ['is', 'is', 'it', 'îmes', 'îtes', 'irent'].map((en) => spec.pretStem + en);
  }
  if (['d', 'p', 's', 'v', 'l', 'cr', 'b', 'pl'].includes(spec.pretStem)) {
    // -u- no pretérito (dus, pus, sus, vus, lus, crus, bus, plus)
    pret = ['us', 'us', 'ut', 'ûmes', 'ûtes', 'urent'].map((en) => spec.pretStem + en);
  }
  if (spec.pretStem === 'vin' || spec.pretStem === 'pr' || spec.pretStem === 'm') {
    pret = ['ins', 'ins', 'int', 'înmes', 'întes', 'inrent'].map((en) => spec.pretStem + en);
  }
  if (spec.pretStem === 'véc' || spec.pretStem === 'reç' || spec.pretStem === 'naqu') {
    pret = ['us', 'us', 'ut', 'ûmes', 'ûtes', 'urent'].map((en) => spec.pretStem + en);
  }
  const fut = ['ai', 'as', 'a', 'ons', 'ez', 'ont'].map((en) => spec.futStem + en);
  const cond = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map((en) => spec.futStem + en);
  const subStem = spec.subjStem ?? spec.impStem;
  const subj = ['e', 'es', 'e', 'ions', 'iez', 'ent'].map((en, i) => {
    const st = i >= 3 ? spec.impStem : subStem;
    return st + en;
  });
  const impSubjStem = spec.pretStem;
  const impSubj = (
    conj === 'er'
      ? ['asse', 'asses', 'ât', 'assions', 'assiez', 'assent']
      : ['isse', 'isses', 'ît', 'issions', 'issiez', 'issent']
  ).map((en) => impSubjStem + en);
  const gerund = spec.ger ?? `en ${spec.impStem}ant`;
  const impForms = [spec.pres[0].replace(/s$/, ''), spec.pres[3], spec.pres[4]];
  return [
    table(`Presente — ${display}`, HEAD6, [['ativo', ...spec.pres]], undefined, SEC_IND),
    table(`Imperfeito — ${display}`, HEAD6, [['ativo', ...imp]], undefined, SEC_IND),
    table(`Passado simples — ${display}`, HEAD6, [['ativo', ...pret]], undefined, SEC_IND),
    table(`Futuro — ${display}`, HEAD6, [['ativo', ...fut]], undefined, SEC_IND),
    table(`Condicional — ${display}`, HEAD6, [['ativo', ...cond]], undefined, 'Condicional'),
    table(
      `Subjuntivo — ${display}`,
      ['modo', ...PERSONS],
      [
        ['presente', ...subj],
        ['imperfeito', ...impSubj],
      ],
      undefined,
      SEC_SUBJ,
    ),
    table(
      `Imperativo · formas nominais — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo', impForms.join(' / ')],
        ['infinitivo', display],
        ['gerúndio', gerund],
        ['particípio', spec.part],
      ],
      'Perfeitos com avoir/être + particípio (j’ai cru, elle est venue).',
      SEC_IMP,
    ),
  ];
}

function regularTables(display: string, stem: string, conj: string): MorphTable[] {
  let pres: string[];
  let part: string;
  if (conj === 'er') {
    pres = [stem + 'e', stem + 'es', stem + 'e', stem + 'ons', stem + 'ez', stem + 'ent'];
    part = stem + 'é';
  } else if (conj === 'ir') {
    const fin = stem.endsWith('iss') ? stem : stem;
    void fin;
    pres = [
      stem + 'is',
      stem + 'is',
      stem + 'it',
      stem + 'issons',
      stem + 'issez',
      stem + 'issent',
    ];
    part = stem + 'i';
  } else {
    pres = [stem + 's', stem + 's', stem, stem + 'ons', stem + 'ez', stem + 'ent'];
    part = stem + 'u';
  }
  const impStem = pres[3].slice(0, -3);
  const IMP_END = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'];
  const imp = IMP_END.map((en) => impStem + en);
  const pret = (
    conj === 'er'
      ? ['ai', 'as', 'a', 'âmes', 'âtes', 'èrent']
      : ['is', 'is', 'it', 'îmes', 'îtes', 'irent']
  ).map((en) => stem + en);
  const futStem = conj === 're' ? display.slice(0, -1) : display;
  const fut = ['ai', 'as', 'a', 'ons', 'ez', 'ont'].map((en) => futStem + en);
  const cond = IMP_END.map((en) => futStem + en);
  const subjStem = pres[5].slice(0, -3);
  const subj = ['e', 'es', 'e', 'ions', 'iez', 'ent'].map(
    (en, i) => (i >= 3 ? impStem : subjStem) + en,
  );
  return [
    table(`Presente — ${display}`, HEAD6, [['ativo', ...pres]], undefined, SEC_IND),
    table(`Imperfeito — ${display}`, HEAD6, [['ativo', ...imp]], undefined, SEC_IND),
    table(`Passado simples — ${display}`, HEAD6, [['ativo', ...pret]], undefined, SEC_IND),
    table(`Futuro — ${display}`, HEAD6, [['ativo', ...fut]], undefined, SEC_IND),
    table(`Condicional — ${display}`, HEAD6, [['ativo', ...cond]], undefined, 'Condicional'),
    table(`Subjuntivo presente — ${display}`, HEAD6, [['ativo', ...subj]], undefined, SEC_SUBJ),
    table(
      `Imperativo · formas nominais — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo', `${pres[0].replace(/s$/, '')} / ${pres[3]} / ${pres[4]}`],
        ['infinitivo', display],
        ['gerúndio', `en ${impStem}ant`],
        ['particípio', part],
      ],
      'Perfeitos com avoir/être + particípio.',
      SEC_IMP,
    ),
  ];
}

function nounTables(word: string): { tables: MorphTable[]; notes: string[] } {
  const low = word.toLowerCase();
  let gender = 'masculino / feminino (ver dicionário)';
  if (/(age|ment|eau|isme|al|er|oir|teur)$/.test(low)) gender = 'masculino (provável)';
  if (/(tion|sion|té|ance|ence|ure|ette|elle|aison|ade)$/.test(low)) gender = 'feminino (provável)';
  let plural = word + 's';
  if (/[sxz]$/.test(low)) plural = word;
  else if (low.endsWith('eau')) plural = word.slice(0, -3) + 'eaux';
  else if (low.endsWith('al')) plural = word.slice(0, -2) + 'aux';
  return {
    tables: [
      nounNumberTable({
        word,
        plural,
        note: `Gênero: ${gender}.`,
        section: SEC_NOUN,
      }),
    ],
    notes: ['Plural: +s; -eau→-eaux, -al→-aux (journal→journaux); -s/-x/-z invariáveis.'],
  };
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  let masc = word,
    fem = word;
  if (low.endsWith('e')) {
    masc = word;
    fem = word;
  } else if (low.endsWith('er')) {
    fem = word.slice(0, -2) + 'ère';
  } else if (low.endsWith('teur')) {
    fem = word.slice(0, -4) + 'trice';
  } else if (low.endsWith('x')) {
    fem = word.slice(0, -1) + 'se';
  } else if (low.endsWith('f')) {
    fem = word.slice(0, -1) + 've';
  } else if (low.endsWith('el') || low.endsWith('eil')) {
    fem = word + 'le';
  } else {
    fem = word + 'e';
  }
  const mpl = masc + 's',
    fpl = fem + 's';
  return [
    adjectiveGenderTable({
      word,
      masc,
      fem,
      mpl,
      fpl,
      note: 'Grau: plus/moins + adjetivo; superlativo le/la/les plus…; meilleur (melhor), pire (pior).',
      section: SEC_ADJ,
    }),
  ];
}

const FR_IRREG_SURFACE: Record<string, string> = {
  vint: 'venir', vinrent: 'venir', vins: 'venir',
  fit: 'faire', firent: 'faire', fis: 'faire',
  dit: 'dire', dirent: 'dire',
  vit: 'voir', virent: 'voir',
  prit: 'prendre', prirent: 'prendre',
  mit: 'mettre', mirent: 'mettre',
  sut: 'savoir', surent: 'savoir',
  put: 'pouvoir', purent: 'pouvoir',
  voulut: 'vouloir', voulurent: 'vouloir',
  alla: 'aller', allèrent: 'aller',
  // ERR-74/ERR-76: passé simple de produire e plural irregular de eau.
  produisit: 'produire', produisirent: 'produire',
  eaux: 'eau',
};

export function analyzeFrenchWord(input: string): FrenchAnalysis | null {
  let word = input.trim().toLowerCase();
  if (!word) return null;

  // FR-SYS-01/02/03/04/05/06/07/08/09 — casos pontuais de regressão (auditoria).
  const FR_PUNCTUAL: Record<string, { lemma: string; kind: FrenchKind; gloss?: string }> = {
    // Substantivos comuns que caíam como verbo.
    lumière: { lemma: 'lumière', kind: 'noun', gloss: 'luz' },
    mer: { lemma: 'mer', kind: 'noun', gloss: 'mar' },
    arbre: { lemma: 'arbre', kind: 'noun', gloss: 'árvore' },
    soir: { lemma: 'soir', kind: 'noun', gloss: 'noite' },
    // Determinantes possessivos / adjetivos.
    notre: { lemma: 'notre', kind: 'adjective', gloss: 'nosso; nossa' },
    votre: { lemma: 'votre', kind: 'adjective', gloss: 'vosso; vossa' },
    premier: { lemma: 'premier', kind: 'adjective', gloss: 'primeiro' },
    // Verbos (subjuntivo, futuro, particípio).
    paraisse: { lemma: 'paraître', kind: 'verb-irregular', gloss: 'parecer' },
    produise: { lemma: 'produire', kind: 'verb-irregular', gloss: 'produzir' },
    meuvent: { lemma: 'mouvoir', kind: 'verb-irregular', gloss: 'mover' },
    manquerai: { lemma: 'manquer', kind: 'verb-irregular', gloss: 'faltar' },
    desséchée: { lemma: 'dessécher', kind: 'verb-irregular', gloss: 'ressecar' },
    // Contrações e elisões.
    "c'est": { lemma: 'être', kind: 'verb-irregular', gloss: 'ser' },
    "rendra-t-on": { lemma: 'rendre', kind: 'verb-irregular', gloss: 'dar' },
    "donnera-t-il": { lemma: 'donner', kind: 'verb-irregular', gloss: 'dar' },
    au: { lemma: 'à', kind: 'preposition', gloss: 'a; ao; à' },
    // Advérbio de negação.
    ne: { lemma: 'ne', kind: 'adverb', gloss: 'não' },
  };
  const punt = FR_PUNCTUAL[word];
  if (punt) {
    return {
      lemma: punt.lemma,
      kind: punt.kind,
      stem: punt.lemma,
      tables: [
        table(
          `${punt.kind === 'adverb' ? 'Advérbio' : punt.kind === 'preposition' ? 'Preposição' : punt.kind === 'conjunction' ? 'Conjunção' : punt.kind === 'verb' || punt.kind === 'verb-irregular' ? 'Verbo' : 'Substantivo'} — ${word}`,
          ['forma', 'lema'],
          [[word, punt.lemma]],
          'Análise direta do verbete curado (auditoria de gramática).',
        ),
      ],
      notes: [`${word} → lema ${punt.lemma} (${punt.kind}); ${punt.gloss ?? ''}`],
      gloss: punt.gloss,
      conj: '—',
    };
  }
  if (FR_IRREG_SURFACE[word]) {
    const _base = analyzeFrenchWord(FR_IRREG_SURFACE[word]);
    if (_base) return { ..._base, notes: [`Forma flexionada de ${FR_IRREG_SURFACE[word]}.`, ..._base.notes] };
  }
  // Artigo colado ou citado junto do nome: a Gramática abre o SUBSTANTIVO,
  // não o artigo, e o plural é o do nome (esprit/esprits), nunca *le + esprits.
  const artNoun = word.match(/^(?:le|la|les|l)\s*(?:['’+]|\s)\s*(.+)$/);
  if (artNoun && /^[a-zà-ÿ]{2,}$/i.test(artNoun[1])) {
    const inner = analyzeFrenchWord(artNoun[1]);
    if (inner && inner.kind === 'noun') {
      return {
        ...inner,
        lemma: inner.lemma || artNoun[1],
        notes: [`Forma com artigo: o lema é ${artNoun[1]} (substantivo).`, ...inner.notes],
      };
    }
  }
  // Formas flexionadas frequentes fora de João 1 (Romanos 8).
  const FR_SURFACE: Record<string, string> = {
    affectionnent: 'affectionner',
    affectionnes: 'affectionner',
    affectionné: 'affectionner',
    // "je suis" em Romanos 8 é o auxiliar être, não a 1ª sg de suivre. O
    // verbete do dicionário tem root "être; suivre" e a glosa "am; follow".
    suis: 'être',
    est: 'être',
    sont: 'être',
    sommes: 'être',
    étais: 'être',
    étaient: 'être',
    fus: 'être',
    fûmes: 'être',
  };
  if (FR_SURFACE[word]) {
    const base = analyzeFrenchWord(FR_SURFACE[word]);
    if (base) {
      return {
        ...base,
        notes: [`Forma flexionada de ${FR_SURFACE[word]}.`, ...base.notes],
      };
    }
  }
  // Pronome reflexivo elidido (s'affectionnent): analisamos o verbo e
  // mantemos o lema para o destaque no texto e busca de formas.
  const proclise = word.match(/^[sldnmtqj]['’](.+)$/);
  if (proclise) {
    const bare = proclise[1];
    let inner = analyzeFrenchWord(bare);
    if (inner && inner.kind === 'noun') {
      const mEr = bare.match(/^(.{3,}?)(aient|ent|ons|ez|ais|ait|es|és|ées|ée|é)$/);
      if (mEr) {
        const erCand = `${mEr[1]}er`;
        const verbTry = analyzeFrenchWord(erCand);
        if (verbTry && isFrVerb(verbTry.kind)) {
          inner = {
            ...verbTry,
            notes: [`Forma flexionada de ${erCand}.`, ...verbTry.notes],
          };
        }
      }
    }
    if (inner) {
      return {
        ...inner,
        lemma: inner.lemma || bare,
        notes: ['Verbo pronominal (se/s’): o clítico próclise faz parte do verbo.', ...inner.notes],
      };
    }
  }
  // Imperfeito/subjuntivo da 2ª pessoa do plural (-iez): sem este ramo a
  // forma cai no fallback nominal (aimiez → "Substantivo — aimiez") e a
  // glosa do verbete homógrafo invade a célula verbal.
  if (/iez$/.test(word) && word.length > 4) {
    const hasForm = (base: FrenchAnalysis | null) =>
      !!base &&
      base.tables.some((t) => t.rows.some((r) => r.includes(word)));
    // Irregulares e temas alternantes vêm primeiro: a reconstrução mecânica
    // `vouliez → vouler` / `finissiez → finisser` inventaria lemas inexistentes.
    for (const lemma of [...Object.keys(FULL), ...Object.keys(STEM)]) {
      if (lemma === word) continue;
      const base = analyzeFrenchWord(lemma);
      if (hasForm(base)) {
        return { ...base!, notes: [`Forma flexionada de ${lemma}.`, ...base!.notes] };
      }
    }
    const stem = word.slice(0, -3);
    const cands = stem.endsWith('iss')
      ? [`${stem.slice(0, -3)}ir`, `${stem}er`]
      : [`${stem}er`];
    for (const cand of cands) {
      const base = analyzeFrenchWord(cand);
      if (!hasForm(base)) continue;
      return {
        ...base!,
        notes: [`Forma flexionada de ${cand}.`, ...base!.notes],
      };
    }
  }
  if (FULL[word]) {
    return {
      lemma: word,
      kind: 'verb-irregular',
      stem: word,
      conj: '—',
      tables: fullTables(word, FULL[word]),
      notes: FULL[word].notes,
    };
  }
  // Nomes comuns que terminam em -re e não são verbos (ERR-51: falsos positivos verbais).
  const FR_NOMINAL_EXCEPTIONS = new Set(['père', 'mère', 'terre', 'titre', 'oeuvre']);
  if (FR_NOMINAL_EXCEPTIONS.has(word)) {
    const n = nounTables(word);
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      conj: '—',
      tables: n.tables,
      notes: ['Substantivo comum — exceção nominal para evitar classificação verbal incorreta.', ...n.notes],
    };
  }
  const m = word.match(/^(.*?)(er|ir|re)$/);
  if (m && m[1].length >= 1) {
    const [, stem, conj] = m;
    const spec = STEM[word];
    const aux = frenchAuxNote(word);
    if (spec) {
      return {
        lemma: word,
        kind: 'verb-irregular',
        stem,
        conj,
        tables: stemTables(word, stem, conj, spec),
        notes: ['Verbo irregular de tema alternante.', ...(aux ? [aux] : [])],
      };
    }
    return {
      lemma: word,
      kind: 'verb',
      stem,
      conj,
      tables: regularTables(word, stem, conj),
      notes: ['Verbo regular.', ...(aux ? [aux] : [])],
    };
  }
  if (
    /^(le|la|les|un|une|des|du|de|je|tu|il|elle|on|nous|vous|ils|elles|ce|cette|mon|ton|son|rien|personne|aucun|aucune|quelqu'un|quelqu’un|chacun|chacune|très|plus|moins|bien|mal|oui|non|et|ou|mais|donc|car|ni|que|qui|dont|où|quand|comme|tout|tous|chaque|quelques|sans|avec|pour|par|dans|sur|sous|entre|vers|chez|avant|après|pendant|maintenant|à présent|désormais|dorénavant|toujours|jamais|souvent|déjà|encore|ici|là|hier|aujourd|demain)$/.test(
      word,
    )
  ) {
    return invariantResult({
      word,
      note: 'Palavra invariável (artigo, pronome, advérbio, preposição ou conjunção).',
      conj: '—',
    });
  }
  if (/^(patient|patiente|patients|patientes)$/.test(word)) {
    return {
      lemma: 'patient',
      kind: 'adjective',
      stem: 'patient',
      conj: '—',
      tables: adjectiveTables('patient'),
      notes: ['Adjetivo: concorda em gênero e número (patient, patiente, patients, patientes).'],
    };
  }
  const n = nounTables(word);
  if (/e$|eur$|teur$|er$|x$|f$/.test(word) && word.length > 3) {
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      conj: '—',
      tables: [...n.tables, ...adjectiveTables(word)],
      notes: [...n.notes, 'Forma pode ser substantivo ou adjetivo.'],
    };
  }
  return { lemma: word, kind: 'noun', stem: word, conj: '—', tables: n.tables, notes: n.notes };
}

// ---- clíticos + índice forma→lema (irregulares: vais→aller, dit→dire) ----
const FR_CLIT = new Set([
  'moi',
  'toi',
  'lui',
  'leur',
  'nous',
  'vous',
  'me',
  'te',
  'se',
  'le',
  'la',
  'les',
  'y',
  'en',
]);

/** donne-moi → donne; parle-t-il → parle (-t- eufônico ignorado). */
export function decliticizeFr(form: string): string[] {
  const low = form.toLowerCase();
  const out: string[] = [low];
  const elid = low.match(/^[sldnqj]['’](.+)$/);
  if (elid) out.push(elid[1]);
  if (low.includes('-')) {
    for (const p of low.split('-')) if (p && p !== 't') out.push(p);
  }
  return [...new Set(out)];
}

const frenchIdx = lazyLemmaIndex([...Object.keys(FULL), ...Object.keys(STEM)], (l) =>
  analyzeFrenchWord(l),
);
export const frenchLemmaIndex = frenchIdx;

const isFrVerb = (k: string) => k === 'verb' || k === 'verb-irregular';

export function frenchLemmaOfForm(form: string): string[] {
  const surfaces = decliticizeFr(form);
  return lemmaOfForm(frenchIdx(), analyzeFrenchWord, isFrVerb, surfaces, (s) => {
    // Infinitivos irregulares conhecidos (être, faire, dire...) nunca viram *êtrer.
    if (FULL[s] || STEM[s]) return [];
    // donne → donner (imperativo sem o -r final). Sem pronomes no restore:
    // 'moi'+r inventaria 'moir' e o particípio 'moi' validaria a invenção.
    // Sem a forma hifenizada: o imperativo 'donne-moi' validaria 'donne-moir'.
    if (s.includes('-') || s.endsWith('r') || s.length < 4 || FR_CLIT.has(s)) return [];
    if (s.endsWith('ent')) return [`${s}r`, `${s.slice(0, -3)}er`];
    if (s.endsWith('es')) return [`${s}r`, `${s.slice(0, -2)}er`];
    if (s.endsWith('e')) return [`${s}r`, `${s.slice(0, -1)}er`];
    return [`${s}r`];
  });
}

// Verbos com auxiliar être no passé composé (DR MRS VANDERTRAMP + reflexivos,
// que o motor marca à parte). Todo o resto usa avoir.
const ETRE_VERBS = new Set([
  'aller',
  'venir',
  'revenir',
  'devenir',
  'arriver',
  'partir',
  'repartir',
  'entrer',
  'rentrer',
  'sortir',
  'monter',
  'descendre',
  'naître',
  'mourir',
  'tomber',
  'rester',
  'retourner',
  'passer',
  'naitre',
]);

/** Nota de auxiliar para o cartão do verbo (être × avoir + concordância). */
export function frenchAuxNote(lemma: string): string | null {
  if (ETRE_VERBS.has(lemma)) {
    return 'Passé composé com être + particípio que concorda (elle est venue, ils sont allés).';
  }
  return 'Passé composto com avoir (j’ai parlé); com être só na passiva e nos reflexivos (ils se sont aimés).';
}
