// Motor local de morfologia do latim (offline-first).
// Verbo: 4 conjugações (+ -io), depoentes, irregulares (esse, posse, velle,
// ferre, ire, dare, nolle/malle, fieri) — infectum e perfectum completos,
// subjuntivo, imperativo, infinitivos, particípios, gerúndio/supino.
// Substantivo: 5 declinações (com genitivo opcional p/ a 3ª) + adjetivo.
// Mesma interface MorphTable[] dos módulos grego/hebraico/alemão.
// Fonte de referência/enriquecimento ao vivo: Wiktionary (sem chave).
import { detectProperNoun } from '../properNouns';
import { lazyLemmaIndex, lemmaOfForm } from '../fullIndex';
import {
  table,
  properNounTable,
  NOTE_PROPER,
  SEC_SUBJ,
  SEC_IMP,
  SEC_NOUN,
  SEC_ADJ,
  type MorphTable,
} from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type LatinKind =
  | 'verb-1'
  | 'verb-2'
  | 'verb-3'
  | 'verb-4'
  | 'verb-3io'
  | 'verb-deponent'
  | 'verb-irregular'
  | 'noun'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'numeral'
  | 'proper'
  | 'unknown';

export interface LatinAnalysis {
  lemma: string;
  kind: LatinKind;
  stem: string;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlLa = (lemma: string): string => wiktionaryUrl(lemma, 'Latin');

export const LATIN_KIND_LABEL: Record<LatinKind, string> = {
  'verb-1': 'Verbo · 1ª conjugação (-āre)',
  'verb-2': 'Verbo · 2ª conjugação (-ēre)',
  'verb-3': 'Verbo · 3ª conjugação (-ere)',
  'verb-4': 'Verbo · 4ª conjugação (-īre)',
  'verb-3io': 'Verbo · 3ª conjugação em -io (capio)',
  'verb-deponent': 'Verbo depoente (forma passiva, sentido ativo)',
  'verb-irregular': 'Verbo irregular',
  noun: 'Substantivo (declinação)',
  adjective: 'Adjetivo',
  adverb: 'Advérbio',
  pronoun: 'Pronome',
  preposition: 'Preposição',
  conjunction: 'Conjunção',
  numeral: 'Numeral',
  proper: 'Nome próprio',
  unknown: '—',
};

const LA_GLOSS: Record<string, string> = {
  amare: 'amar',
  habere: 'ter',
  esse: 'ser, estar',
  posse: 'poder',
  velle: 'querer',
  facere: 'fazer',
  dicere: 'dizer',
  dare: 'dar',
  videre: 'ver',
  audire: 'ouvir',
  credere: 'crer',
  sperare: 'esperar',
  orare: 'orar',
  laudare: 'louvar',
  benedicere: 'abençoar',
  sanctificare: 'santificar',
  creare: 'criar',
  vocare: 'chamar',
  respondere: 'responder',
  quaerere: 'buscar, perguntar',
  invenire: 'encontrar',
  aedificare: 'construir',
  habitare: 'habitar',
  stare: 'estar de pé',
  cadere: 'cair',
  mori: 'morrer',
  vivere: 'viver',
  manducare: 'comer',
  bibere: 'beber',
  requiescere: 'descansar',
  operari: 'trabalhar',
  regnare: 'reinar',
  iudicare: 'julgar',
  pugnare: 'lutar',
  vincere: 'vencer',
  salvare: 'salvar',
  timere: 'temer',
  confidere: 'confiar',
  ire: 'ir',
  venire: 'vir',
  ferre: 'levar, trazer',
  fieri: 'tornar-se, ser feito',
  scire: 'saber',
  nescire: 'não saber',
  debere: 'dever',
  manere: 'permanecer',
  dominus: 'senhor',
  deus: 'Deus',
  verbum: 'palavra',
  caelum: 'céu',
  terra: 'terra',
  homo: 'ser humano',
  filius: 'filho',
  spiritus: 'espírito, sopro',
  lux: 'luz',
  tenebrae: 'trevas',
  rex: 'rei',
  lex: 'lei',
  fides: 'fé',
  gratia: 'graça',
  peccatum: 'pecado',
  cor: 'coração',
  anima: 'alma',
  manus: 'mão',
  oculus: 'olho',
  panis: 'pão',
  aqua: 'água',
  nox: 'noite',
  dies: 'dia',
  annus: 'ano',
  tempus: 'tempo',
  via: 'caminho',
  domus: 'casa',
  populus: 'povo',
  gens: 'povo, nação',
  civitas: 'cidade, cidadania',
  ecclesia: 'igreja',
  servus: 'servo',
  puer: 'menino',
  pater: 'pai',
  mater: 'mãe',
  frater: 'irmão',
  soror: 'irmã',
};

// Tema do perfeito dos frequentes (infinitivo → tema). Fallback: regra + aviso.
const PERFECT_STEM: Record<string, string> = {
  amare: 'amav',
  laudare: 'laudav',
  orare: 'orav',
  sperare: 'sperav',
  vocare: 'vocav',
  habere: 'habu',
  monere: 'monu',
  videre: 'vid',
  timere: 'timu',
  debere: 'debu',
  manere: 'mans',
  tenere: 'tenu',
  sedere: 'sed',
  iubere: 'iuss',
  docere: 'docu',
  respondere: 'respond',
  tacere: 'tacu',
  valere: 'valu',
  credere: 'credid',
  regere: 'rex',
  legere: 'leg',
  agere: 'eg',
  dicere: 'dix',
  ducere: 'dux',
  deducere: 'dedux',
  ambulare: 'ambulav',
  scribere: 'scrips',
  mittere: 'mis',
  capere: 'cep',
  accipere: 'accep',
  facere: 'fec',
  iacere: 'iec',
  frangere: 'freg',
  tangere: 'tetig',
  vincere: 'vic',
  vivere: 'vix',
  petere: 'petiv',
  quaerere: 'quaesiv',
  audire: 'audiv',
  scire: 'sciv',
  venire: 'ven',
  invenire: 'inven',
  dormire: 'dormiv',
  sentire: 'sens',
  aperire: 'aperu',
  punire: 'puniv',
  ponere: 'posu',
  gerere: 'gess',
  cedere: 'cess',
  cadere: 'cecid',
  currere: 'cucurr',
  fallere: 'fefell',
  pellere: 'pepul',
  discere: 'didic',
  crescere: 'crev',
  noscere: 'nov',
  stare: 'stet',
  dare: 'ded',
};

const SEC_INF = 'Indicativo · infectum (presente)';
const SEC_PERF = 'Indicativo · perfectum (passado)';

type Conj = 'c1' | 'c2' | 'c3' | 'c4' | 'c3io';

function detectConj(inf: string): Conj | null {
  if (inf.endsWith('are')) return 'c1';
  if (inf.endsWith('ire')) return 'c4';
  if (inf.endsWith('ere')) {
    // -ēre (2ª) vs -ere (3ª): lista de temas típicos da 2ª
    const stem = inf.slice(0, -3);
    if (
      /^(hab|mon|vid|tim|deb|man|ten|sed|iub|doc|tac|val|luc|aug|cens|mer|del|terr|respond|plac|noc|pav|car|eg|dol|flor|frond|iac|lat|ols|ol|putr|sord|stup|torp|trem|tumes|val)/.test(
        stem,
      )
    )
      return 'c2';
    return 'c3';
  }
  return null;
}

function presStem(inf: string): string {
  return inf.slice(0, -3); // ama-, mone-, reg-, audi-
}

function infectumTables(display: string, conj: Conj, stem: string): MorphTable[] {
  // Presente, imperfeito (-ba-), futuro do indicativo ativo + passivo
  let presA: string[], impf: string[], fut: string[];
  let presP: string[];
  switch (conj) {
    case 'c1':
      presA = [`${stem}o`, `${stem}as`, `${stem}at`, `${stem}amus`, `${stem}atis`, `${stem}ant`];
      impf = [
        `${stem}abam`,
        `${stem}abas`,
        `${stem}abat`,
        `${stem}abamus`,
        `${stem}abatis`,
        `${stem}abant`,
      ];
      fut = [
        `${stem}abo`,
        `${stem}abis`,
        `${stem}abit`,
        `${stem}abimus`,
        `${stem}abitis`,
        `${stem}abunt`,
      ];
      presP = [
        `${stem}or`,
        `${stem}aris`,
        `${stem}atur`,
        `${stem}amur`,
        `${stem}amini`,
        `${stem}antur`,
      ];
      break;
    case 'c2':
      presA = [`${stem}eo`, `${stem}es`, `${stem}et`, `${stem}emus`, `${stem}etis`, `${stem}ent`];
      impf = [
        `${stem}ebam`,
        `${stem}ebas`,
        `${stem}ebat`,
        `${stem}ebamus`,
        `${stem}ebatis`,
        `${stem}ebant`,
      ];
      fut = [
        `${stem}ebo`,
        `${stem}ebis`,
        `${stem}ebit`,
        `${stem}ebimus`,
        `${stem}ebitis`,
        `${stem}ebunt`,
      ];
      presP = [
        `${stem}eor`,
        `${stem}eris`,
        `${stem}etur`,
        `${stem}emur`,
        `${stem}emini`,
        `${stem}entur`,
      ];
      break;
    case 'c4':
      presA = [`${stem}io`, `${stem}is`, `${stem}it`, `${stem}imus`, `${stem}itis`, `${stem}iunt`];
      impf = [
        `${stem}iebam`,
        `${stem}iebas`,
        `${stem}iebat`,
        `${stem}iebamus`,
        `${stem}iebatis`,
        `${stem}iebant`,
      ];
      fut = [
        `${stem}iam`,
        `${stem}ies`,
        `${stem}iet`,
        `${stem}iemus`,
        `${stem}ietis`,
        `${stem}ient`,
      ];
      presP = [
        `${stem}ior`,
        `${stem}iris`,
        `${stem}itur`,
        `${stem}imur`,
        `${stem}imini`,
        `${stem}iuntur`,
      ];
      break;
    case 'c3io': {
      const io = stem; // capi-
      presA = [`${io}o`, `${io}s`, `${io}t`, `${io}mus`, `${io}tis`, `${io}unt`];
      impf = [`${io}ebam`, `${io}ebas`, `${io}ebat`, `${io}ebamus`, `${io}ebatis`, `${io}ebant`];
      fut = [`${io}am`, `${io}es`, `${io}et`, `${io}emus`, `${io}etis`, `${io}ent`];
      presP = [`${io}or`, `${io}ris`, `${io}tur`, `${io}mur`, `${io}mini`, `${io}untur`];
      break;
    }
    default:
      presA = [`${stem}o`, `${stem}is`, `${stem}it`, `${stem}imus`, `${stem}itis`, `${stem}unt`];
      impf = [
        `${stem}ebam`,
        `${stem}ebas`,
        `${stem}ebat`,
        `${stem}ebamus`,
        `${stem}ebatis`,
        `${stem}ebant`,
      ];
      fut = [`${stem}am`, `${stem}es`, `${stem}et`, `${stem}emus`, `${stem}etis`, `${stem}ent`];
      presP = [
        `${stem}or`,
        `${stem}eris`,
        `${stem}itur`,
        `${stem}imur`,
        `${stem}imini`,
        `${stem}untur`,
      ];
  }
  const P = ['eu', 'tu', 'ele', 'nós', 'vós', 'eles'];
  return [
    table(
      `Presente — ${display}`,
      ['pessoa', 'ativo', 'passivo'],
      P.map((p, i) => [p, presA[i], presP[i]]),
      undefined,
      SEC_INF,
    ),
    table(
      `Imperfeito (-ba-) — ${display}`,
      ['pessoa', 'forma'],
      P.map((p, i) => [p, impf[i]]),
      'Ação duradoura no passado (“-ava”).',
      SEC_INF,
    ),
    table(
      `Futuro — ${display}`,
      ['pessoa', 'forma'],
      P.map((p, i) => [p, fut[i]]),
      conj === 'c1' || conj === 'c2'
        ? 'Futuro em -bo (amabo). 3ª/4ª usam -am/-es (regam, audiam).'
        : undefined,
      SEC_INF,
    ),
  ];
}

function perfectStemOf(inf: string, conj: Conj): { stem: string; certain: boolean } {
  if (PERFECT_STEM[inf]) return { stem: PERFECT_STEM[inf], certain: true };
  const s = presStem(inf);
  if (conj === 'c1') return { stem: `${s}av`, certain: false };
  if (conj === 'c2') return { stem: `${s}u`, certain: false };
  if (conj === 'c4') return { stem: `${s}iv`, certain: false };
  // 3ª: -s com ajustes fonéticos (reg+s→rex, scrib+s→scrips, mitt+s→miss)
  let out = s;
  if (s.endsWith('g')) out = s.slice(0, -1) + 'x';
  else if (s.endsWith('c')) out = s.slice(0, -1) + 'x';
  else if (/[bp]$/.test(s)) out = s + 's';
  else if (/[dt]$/.test(s)) out = s.replace(/[dt]+$/, 's');
  else if (/(.)\1$/.test(s)) out = s.slice(0, -1) + 's';
  else out = s + 's';
  return { stem: out, certain: false };
}

// Particípio perfeito: exceções frequentes + regras fonéticas (g→ct, p/b→pt, d→s).
const SPECIAL_PART2: Record<string, string> = {
  sedere: 'sessus',
  venire: 'ventus',
  invenire: 'inventus',
  iubere: 'iussus',
  tacere: 'tacitus',
  manere: 'mansus',
  tenere: 'tentus',
  respondere: 'responsus',
  mittere: 'missus',
  videre: 'visus',
  edere: 'esus',
  cedere: 'cessus',
  currere: 'cursus',
  canere: 'cantus',
  placere: 'placitus',
  dare: 'datus',
  stare: 'status',
  tollere: 'sublatus',
  ferre: 'latus',
  esse: '—',
  credere: 'creditum',
  petere: 'petitus',
  quaerere: 'quaesitus',
};

function part2Of(inf: string, conj: Conj): { p: string; certain: boolean } {
  if (SPECIAL_PART2[inf]) return { p: SPECIAL_PART2[inf], certain: true };
  const s = presStem(inf);
  if (conj === 'c1') return { p: `${s}atus`, certain: true };
  if (conj === 'c4') return { p: `${s}itus`, certain: true };
  if (conj === 'c2') return { p: `${s}itus`, certain: false };
  if (/[ghc]$/.test(s)) return { p: `${s.slice(0, -1)}ctus`, certain: false };
  if (/[pb]$/.test(s)) return { p: `${s}ptus`, certain: false };
  if (s.endsWith('d')) return { p: `${s.slice(0, -1)}sus`, certain: false };
  return { p: `${s}tus`, certain: false };
}

function perfectumTables(
  display: string,
  perf: string,
  certain: boolean,
  part2: string,
): MorphTable[] {
  const P = ['eu', 'tu', 'ele', 'nós', 'vós', 'eles'];
  return [
    table(
      `Perfeito (passado pontual) — ${display}`,
      ['pessoa', 'ativo', 'passivo'],
      P.map((p, i) => [
        p,
        [`${perf}i`, `${perf}isti`, `${perf}it`, `${perf}imus`, `${perf}istis`, `${perf}erunt`][i],
        `${part2} ${['sum', 'es', 'est', 'sumus', 'estis', 'sunt'][i]}`,
      ]),
      certain
        ? 'Passiva perfeita = particípio + esse (“foi amado”).'
        : 'Tema do perfeito INFERIDO pela regra — confira no dicionário (3ª conjugação é imprevisível: rego→rex, facio→fec).',
      SEC_PERF,
    ),
    table(
      `Mais-que-perfeito · futuro exato — ${display}`,
      ['tempo', 'eu', 'ele', 'eles'],
      [
        ['m-q-perfeito', `${perf}eram`, `${perf}erat`, `${perf}erant`],
        ['futuro exato', `${perf}ero`, `${perf}erit`, `${perf}erint`],
      ],
      '“Tinha amado” e “terei amado”.',
      SEC_PERF,
    ),
  ];
}

function subjTables(display: string, conj: Conj, stem: string, inf: string): MorphTable[] {
  const P = ['eu', 'tu', 'ele', 'nós', 'vós', 'eles'];
  let pres: string[];
  if (conj === 'c1')
    pres = [`${stem}em`, `${stem}es`, `${stem}et`, `${stem}emus`, `${stem}etis`, `${stem}ent`];
  else if (conj === 'c2')
    pres = [
      `${stem}eam`,
      `${stem}eas`,
      `${stem}eat`,
      `${stem}eamus`,
      `${stem}eatis`,
      `${stem}eant`,
    ];
  else pres = [`${stem}am`, `${stem}as`, `${stem}at`, `${stem}amus`, `${stem}atis`, `${stem}ant`];
  const impf = [`${inf}m`, `${inf}s`, `${inf}t`, `${inf}mus`, `${inf}tis`, `${inf}nt`].map((f) =>
    f.replace(/re(m|s|t|mus|tis|nt)$/, 're$1'),
  );
  return [
    table(
      `Subjuntivo presente — ${display}`,
      ['pessoa', 'forma'],
      P.map((p, i) => [p, pres[i]]),
      'Desejo, finalidade, dúvida (“que eu ame”). 1ª troca a→e; demais trocam e/i→a.',
      SEC_SUBJ,
    ),
    table(
      `Subjuntivo imperfeito — ${display}`,
      ['pessoa', 'forma'],
      P.map((p, i) => [p, impf[i]]),
      'Infinitivo + desinência (“se eu amasse”: amarem…).',
      SEC_SUBJ,
    ),
  ];
}

function nominalTables(
  display: string,
  conj: Conj,
  stem: string,
  inf: string,
  part2: string,
  deponent: boolean,
  perf?: string,
): MorphTable[] {
  const impSg =
    conj === 'c1'
      ? `${stem}a`
      : conj === 'c4'
        ? `${stem}i`
        : conj === 'c3io'
          ? `${stem}e`
          : `${stem}e`;
  const impPl =
    conj === 'c1'
      ? `${stem}ate`
      : conj === 'c4'
        ? `${stem}ite`
        : conj === 'c3io'
          ? `${stem}ite`
          : `${stem}ite`;
  const presPart = conj === 'c1' ? `${stem}ans` : conj === 'c2' ? `${stem}ens` : `${stem}ens`;
  const gerund =
    conj === 'c1'
      ? `${stem}andum`
      : conj === 'c2'
        ? `${stem}endum`
        : conj === 'c3io'
          ? `${stem}iendum`
          : `${stem}endum`;
  return [
    table(
      `Imperativo — ${display}`,
      ['forma', 'sg', 'pl'],
      [
        ['presente', impSg, impPl],
        // ERR-139: futuro = -to (2ª/3ª sg), -tote / -nto (2ª/3ª pl): amato, amatote, amanto;
        // regito, regitote, regunto (nunca *statnto/*regitnto).
        [
          'futuro',
          `${impPl.replace(/te$/, '')}to`,
          `${impPl.replace(/te$/, '')}tote / ${
            conj === 'c1' ? `${stem}anto` : conj === 'c2' ? `${stem}ento` : conj === 'c4' || conj === 'c3io' ? `${stem}iunto` : `${stem}unto`
          }`,
        ],
      ],
      deponent ? 'Depoente usa forma passiva com sentido ativo.' : undefined,
      SEC_IMP,
    ),
    table(
      `Infinitivos · particípios — ${display}`,
      ['categoria', 'ativo', 'passivo'],
      [
        // Passivo da 3ª: tema + -ī (regi, capi), nunca *regeri.
        ['inf. presente', inf, conj === 'c3' || conj === 'c3io' ? `${stem}i` : `${inf.replace(/re$/, 'ri')}`],
        ['inf. perfeito', perf ? `${perf}isse` : `${presStem(inf)}isse`, `${part2} esse`],
        [
          'inf. futuro',
          `${part2.replace(/us$/, 'urus')} esse`,
          `${part2.replace(/us$/, 'um')} iri`,
        ],
        ['part. presente', presPart, '—'],
        ['part. perfeito', deponent ? part2 : '—', part2],
        ['part. futuro', `${part2.replace(/us$/, 'urus')}`, '—'],
        ['gerundivo', '—', `${gerund.replace(/um$/, 'us')} (-ndus: “a ser …-ado”)`],
      ],
      'Gerúndio (amandi, amando…) e supino (amatum “para amar”, amatu “de amar”) seguem o tema do particípio.',
      SEC_IMP,
    ),
  ];
}

function deponentTables(display: string, stem: string, conj: Conj): MorphTable[] {
  // stem sem -r do infinitivo: cona- (conari), vere- (vereri), parti- (partiri), pati- (pati)
  const P = ['eu', 'tu', 'ele', 'nós', 'vós', 'eles'];
  const e = conj === 'c1' ? 'a' : conj === 'c4' ? 'i' : 'e';
  void e;
  const pres =
    conj === 'c1'
      ? [`${stem}or`, `${stem}aris`, `${stem}atur`, `${stem}amur`, `${stem}amini`, `${stem}antur`]
      : conj === 'c4'
        ? [
            `${stem}or`,
            `${stem}iris`,
            `${stem}itur`,
            `${stem}imur`,
            `${stem}imini`,
            `${stem}iuntur`,
          ]
        : [
            `${stem}or`,
            `${stem}eris`,
            `${stem}etur`,
            `${stem}emur`,
            `${stem}emini`,
            `${stem}entur`,
          ];
  const perf = conj === 'c1' ? `${stem}tus` : `${stem}s(s)us`;
  return [
    table(
      `Presente (sentido ativo) — ${display}`,
      ['pessoa', 'forma'],
      P.map((p, i) => [p, pres[i]]),
      'Forma passiva, tradução ativa (“eu esforço-me”).',
      'Depoente',
    ),
    table(
      `Perfeito · particípios — ${display}`,
      ['categoria', 'forma', 'nota'],
      [
        ['perfeito', `${perf} sum`, 'particípio + esse'],
        ['part. presente', `${stem}ns`, 'ativo em sentido'],
        ['part. futuro', `${stem}turus`, ''],
      ],
      'Depoentes comuns: conor (esforçar-se), vereor (temer), sequor (seguir), morior (morrer), patior (sofrer), utor (usar).',
      'Depoente',
    ),
  ];
}

// Genitivos conhecidos da 3ª declinação (tema = gen. sem -is).
const LA_KNOWN_GEN: Record<string, string> = {
  homo: 'hominis', cor: 'cordis', rex: 'regis', lux: 'lucis', nox: 'noctis',
  pater: 'patris', mater: 'matris', frater: 'fratris', caro: 'carnis', nomen: 'nominis',
  corpus: 'corporis', tempus: 'temporis', caput: 'capitis', mare: 'maris', virgo: 'virginis',
  lex: 'legis', pax: 'pacis', vox: 'vocis', crux: 'crucis', mons: 'montis', pars: 'partis',
  mens: 'mentis', gens: 'gentis', dux: 'ducis', sanguis: 'sanguinis', ordo: 'ordinis',
  opus: 'operis', genus: 'generis', flumen: 'fluminis', lumen: 'luminis', sermo: 'sermonis',
  panis: 'panis', piscis: 'piscis', civis: 'civis', navis: 'navis', urbs: 'urbis',
  iudex: 'iudicis', miles: 'militis', princeps: 'principis', lapis: 'lapidis', pes: 'pedis',
};
const LA_I_STEM = new Set([
  'cor', 'mare', 'animal', 'mons', 'pars', 'gens', 'mens', 'nox', 'urbs', 'civis',
  'navis', 'panis', 'piscis', 'exemplar',
]);
const LA_PL_TANTUM_1 = new Set(['tenebrae', 'divitiae', 'insidiae', 'nuptiae', 'reliquiae', 'deliciae']);

function nounDeclension(
  word: string,
  genOverride?: string,
): { tables: MorphTable[]; notes: string[]; label: string } {
  const low = word.toLowerCase();
  const gen = (genOverride || LA_KNOWN_GEN[low] || '').toLowerCase().replace(/\s*\d.*$/, '');
  const CASES = ['nominativo', 'genitivo', 'dativo', 'acusativo', 'ablativo', 'vocativo'];
  const nc = (label: string, sg: string[], pl: string[], note?: string): MorphTable => ({
    caption: `Declinação — ${word} (${label})`,
    head: ['caso', 'singular', 'plural'],
    rows: CASES.map((c, i) => [c, sg[i], pl[i]]),
    note,
    section: SEC_NOUN,
  });
  // ERR-122: plurale tantum da 1ª (tenebrae, -arum), nunca 3ª decl. *tenebraes.
  if (LA_PL_TANTUM_1.has(low)) {
    const s = word.slice(0, -2);
    return {
      label: '1ª decl. (fem., só plural)',
      tables: [
        nc(
          '1ª declinação · fem. plural (plurale tantum)',
          ['—', '—', '—', '—', '—', '—'],
          [`${s}ae`, `${s}arum`, `${s}is`, `${s}as`, `${s}is`, `${s}ae`],
          'Plurale tantum: só existe no plural (tenebrae, tenebrarum = as trevas).',
        ),
      ],
      notes: [],
    };
  }
  // 1ª: -a
  if (low.endsWith('a') && !gen) {
    const s = word.slice(0, -1);
    return {
      label: '1ª decl. (fem.)',
      tables: [
        nc(
          '1ª declinação · fem.',
          [`${s}a`, `${s}ae`, `${s}ae`, `${s}am`, `${s}ā`, `${s}a`],
          [`${s}ae`, `${s}arum`, `${s}is`, `${s}as`, `${s}is`, `${s}ae`],
        ),
      ],
      notes: [],
    };
  }
  // 2ª: -us (m), -um (n), -er/-ir (m)
  if (low.endsWith('us') && !gen) {
    if (low === 'deus') {
      return {
        label: '2ª decl. irregular',
        tables: [
          nc(
            '2ª decl. · Deus (irregular)',
            ['Deus', 'Dei', 'Deo', 'Deum', 'Deo', 'Deus'],
            ['dei/dii', 'deorum', 'deis/diis', 'deos', 'deis/diis', 'dei/dii'],
            'Plural raro; dativo/abl. pl. também diis.',
          ),
        ],
        notes: [],
      };
    }
    const s = word.slice(0, -2);
    if (low.endsWith('ius')) {
      return {
        label: '2ª decl. (m.)',
        tables: [
          nc(
            '2ª declinação · -ius',
            // ERR-131: tema fili- (filii, filio, filiorum, filios) — sem *filiio/*filiiis.
            [`${word}`, `${s}i`, `${s}o`, `${s}um`, `${s}o`, s],
            [`${s}i`, `${s}orum`, `${s}is`, `${s}os`, `${s}is`, `${s}i`],
          ),
        ],
        notes: [],
      };
    }
    return {
      label: '2ª decl. (m.)',
      tables: [
        nc(
          '2ª declinação · masc.',
          [`${s}us`, `${s}i`, `${s}o`, `${s}um`, `${s}o`, `${s}e`],
          [`${s}i`, `${s}orum`, `${s}is`, `${s}os`, `${s}is`, `${s}i`],
        ),
      ],
      notes: [],
    };
  }
  if (low.endsWith('um') && !gen) {
    const s = word.slice(0, -2);
    return {
      label: '2ª decl. (n.)',
      tables: [
        nc(
          '2ª declinação · neutro',
          [`${s}um`, `${s}i`, `${s}o`, `${s}um`, `${s}o`, `${s}um`],
          [`${s}a`, `${s}orum`, `${s}is`, `${s}a`, `${s}is`, `${s}a`],
          'Neutro: nom./ac./voc. iguais; plural em -a.',
        ),
      ],
      notes: [],
    };
  }
  if (/(er|ir)$/.test(low) && !gen) {
    return {
      label: '2ª decl. (m.)',
      tables: [
        nc(
          '2ª declinação · -er (puer/agro)',
          [
            word,
            `${word}i`.replace(/(er|ir)i$/, '$1i'),
            `${word}o`.replace(/(er|ir)o$/, '$1o'),
            `${word}m`.replace(/(er|ir)m$/, '$1m'),
            `${word}o`.replace(/(er|ir)o$/, '$1o'),
            word,
          ],
          [
            `${word}i`.replace(/(er|ir)i$/, '$1i'),
            `${word}orum`.replace(/(er|ir)orum$/, '$1orum'),
            `${word}is`.replace(/(er|ir)is$/, '$1is'),
            `${word}os`.replace(/(er|ir)os$/, '$1os'),
            `${word}is`.replace(/(er|ir)is$/, '$1is'),
            `${word}i`.replace(/(er|ir)i$/, '$1i'),
          ],
          'Ager perde o -e- (agri, agro); puer mantém (pueri). Informe o genitivo para a forma exata.',
        ),
      ],
      notes: [],
    };
  }
  // 4ª: -us com gen -us (manus) / -u (cornu); 5ª: -es (dies, res)
  if (low.endsWith('u') && !gen) {
    const neutro = ['cornu', 'genu', 'veru'].includes(low);
    return {
      label: '4ª decl.',
      tables: [
        nc(
          `4ª declinação · ${neutro ? 'neutro' : 'masc.'}`,
          neutro
            ? [word, `${word}s`, `${word}`.slice(0, -1) + 'u', word, word, word]
            : [word, `${word}s`, `${word}i`, `${word}m`, `${word}`, word],
          [`${word}s`, `${word}um`, `${word}bus`, `${word}s`, `${word}bus`, `${word}s`],
        ),
      ],
      notes: [],
    };
  }
  if (['dies', 'res', 'fides', 'spes', 'acies', 'facies', 'species'].includes(low) && !gen) {
    const s = word.slice(0, -2);
    return {
      label: '5ª decl. (f.)',
      tables: [
        nc(
          '5ª declinação · fem.',
          [`${s}es`, `${s}ei`, `${s}ei`, `${s}em`, `${s}e`, `${s}es`],
          [`${s}es`, `${s}erum`, `${s}ebus`, `${s}es`, `${s}ebus`, `${s}es`],
        ),
      ],
      notes: [],
    };
  }
  // 3ª: precisa do genitivo (tema = gen. sem -is)
  let stem = '';
  let note = '';
  if (gen && gen.endsWith('is')) {
    stem = gen.slice(0, -2);
  } else {
    // palpite: remove desinência do nominativo
    stem = word.replace(/(es|is|os|us|er|or|o|ex|ix|ax|ns|rs|bs|ps|cs|x|as|a|e|o|u)$/, '');
    note =
      'Tema inferido do nominativo — informe o GENITIVO no campo “Genitivo (3ª decl.)” para as formas exatas (ex.: para rex → regis, tema reg-).';
  }
  const neutro = [
    'corpus',
    'tempus',
    'nomen',
    'flumen',
    'caput',
    'iter',
    'mare',
    'animal',
    'exemplar',
    'cor',
    'ius',
    'os',
  ].includes(low);
  const sgM = [`${word}`, `${stem}is`, `${stem}i`, `${stem}em`, `${stem}e`, `${word}`];
  const iStem = LA_I_STEM.has(low);
  const plM = [`${stem}es`, `${stem}${iStem ? 'ium' : 'um'}`, `${stem}ibus`, `${stem}es`, `${stem}ibus`, `${stem}es`];
  const sgN = [`${word}`, `${stem}is`, `${stem}i`, `${word}`, `${stem}e`, `${word}`];
  const iN = iStem && low !== 'cor' ? 'ia' : 'a';
  const plN = [`${stem}${iN}`, `${stem}${iStem ? 'ium' : 'um'}`, `${stem}ibus`, `${stem}${iN}`, `${stem}ibus`, `${stem}${iN}`];
  return {
    label: `3ª decl. (${neutro ? 'n.' : 'm./f.'})`,
    notes: note ? [note] : [],
    tables: [
      nc(
        `3ª declinação · tema ${stem}-`,
        neutro ? sgN : sgM,
        neutro ? plN : plM,
        'Tipo em -i (civis, mare): gen. pl. -ium, nom./ac. pl. neutro -ia. Neutros: nom./ac./voc. iguais.',
      ),
    ],
  };
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  if (low.endsWith('us')) {
    const s = word.slice(0, -2);
    return [
      table(
        `Adjetivo 1ª classe — ${word} (bonus, -a, -um)`,
        ['caso', 'masc sg', 'fem sg', 'neutro sg', 'masc pl', 'fem pl', 'neutro pl'],
        [
          ['nominativo', `${s}us`, `${s}a`, `${s}um`, `${s}i`, `${s}ae`, `${s}a`],
          ['genitivo', `${s}i`, `${s}ae`, `${s}i`, `${s}orum`, `${s}arum`, `${s}orum`],
          ['dativo', `${s}o`, `${s}ae`, `${s}o`, `${s}is`, `${s}is`, `${s}is`],
          ['acusativo', `${s}um`, `${s}am`, `${s}um`, `${s}os`, `${s}as`, `${s}a`],
          ['ablativo', `${s}o`, `${s}ā`, `${s}o`, `${s}is`, `${s}is`, `${s}is`],
        ],
        'Comparativo em -ior (fortior); superlativo em -issimus (fortissimus).',
        SEC_ADJ,
      ),
    ];
  }
  const t = low.endsWith('is') ? word.slice(0, -2) : word;
  const sg = low.endsWith('is') ? word : `${t}is`;
  return [
    table(
      `Adjetivo 2ª classe — ${word} (fortis, -e)`,
      ['caso', 'm./f. sg', 'neutro sg', 'm./f. pl', 'neutro pl'],
      [
        ['nominativo', sg, `${t}e`, `${t}es`, `${t}ia`],
        ['genitivo', `${t}is`, `${t}is`, `${t}ium`, `${t}ium`],
        ['dativo', `${t}i`, `${t}i`, `${t}ibus`, `${t}ibus`],
        ['acusativo', `${t}em`, `${t}e`, `${t}es`, `${t}ia`],
        ['ablativo', `${t}i`, `${t}i`, `${t}ibus`, `${t}ibus`],
      ],
      'Uma terminação (prudens, -ntis) e comparativos seguem este modelo.',
      SEC_ADJ,
    ),
  ];
}

const IRREG_VERBS: Record<string, { label: string; tables: MorphTable[]; notes: string[] }> = {
  // ERR-74: facio não é substantivo da 3ª declinação; é verbo irregular.
  facio: {
    label: 'fazer',
    tables: [
      table(
        'Presente — facio',
        ['pessoa', 'forma'],
        [
          ['eu', 'facio'],
          ['tu', 'facis'],
          ['ele', 'facit'],
          ['nós', 'facimus'],
          ['vós', 'facitis'],
          ['eles', 'faciunt'],
        ],
        undefined,
        SEC_INF,
      ),
      table(
        'Perfeito — facio',
        ['pessoa', 'forma'],
        [
          ['eu', 'feci'],
          ['tu', 'fecisti'],
          ['ele', 'fecit'],
          ['nós', 'fecimus'],
          ['vós', 'fecistis'],
          ['eles', 'fecerunt'],
        ],
        undefined,
        SEC_INF,
      ),
    ],
    notes: ['facio, facere, feci, factum — verbo irregular da 3ª conjugação.'],
  },
  esse: {
    label: 'ser, estar',
    tables: [
      table(
        'Presente — esse',
        ['pessoa', 'forma'],
        [
          ['eu', 'sum'],
          ['tu', 'es'],
          ['ele', 'est'],
          ['nós', 'sumus'],
          ['vós', 'estis'],
          ['eles', 'sunt'],
        ],
        undefined,
        SEC_INF,
      ),
      table(
        'Imperfeito · futuro — esse',
        ['tempo', 'eu', 'tu', 'ele', 'nós', 'vós', 'eles'],
        [
          ['imperfeito', 'eram', 'eras', 'erat', 'eramus', 'eratis', 'erant'],
          ['futuro', 'ero', 'eris', 'erit', 'erimus', 'eritis', 'erunt'],
        ],
        undefined,
        SEC_INF,
      ),
      table(
        'Perfeito (fui) — esse',
        ['pessoa', 'forma'],
        [
          ['eu', 'fui'],
          ['tu', 'fuisti'],
          ['ele', 'fuit'],
          ['nós', 'fuimus'],
          ['vós', 'fuistis'],
          ['eles', 'fuerunt'],
        ],
        undefined,
        SEC_PERF,
      ),
      table(
        'Subjuntivo — esse',
        ['modo', 'eu', 'tu', 'ele', 'nós', 'vós', 'eles'],
        [
          // ERR-139: sitis é 2ª pl (vós); 3ª pl é sint.
          ['presente', 'sim', 'sis', 'sit', 'simus', 'sitis', 'sint'],
          ['imperfeito', 'essem', 'esses', 'esset', 'essemus', 'essetis', 'essent'],
        ],
        undefined,
        SEC_SUBJ,
      ),
      table(
        'Imperativo · infinitivos · particípio — esse',
        ['categoria', 'forma', 'nota'],
        [
          ['imperativo', 'es / este', '“sê!”'],
          ['inf. presente', 'esse', ''],
          ['inf. perfeito', 'fuisse', ''],
          ['inf. futuro', 'futurus esse / fore', ''],
          ['part. futuro', 'futurus', '“que há de ser”'],
        ],
        undefined,
        SEC_IMP,
      ),
    ],
    notes: [],
  },
  posse: {
    label: 'poder',
    tables: [
      table(
        'Presente — posse',
        ['pessoa', 'forma'],
        [
          ['eu', 'possum'],
          ['tu', 'potes'],
          ['ele', 'potest'],
          ['nós', 'possumus'],
          ['vós', 'potestis'],
          ['eles', 'possunt'],
        ],
        'pot- + esse (o -t- assimila antes de s: possum).',
        SEC_INF,
      ),
      table(
        'Imperfeito · futuro — posse',
        ['tempo', 'eu', 'ele', 'eles'],
        [
          ['imperfeito', 'poteram', 'poterat', 'poterant'],
          ['futuro', 'potero', 'poterit', 'poterunt'],
        ],
        undefined,
        SEC_INF,
      ),
      table(
        'Perfeito · subjuntivo — posse',
        ['categoria', 'forma', 'nota'],
        [
          ['perfeito', 'potui', ''],
          ['subj. presente', 'possim', ''],
          ['subj. imperfeito', 'possem', ''],
        ],
        undefined,
        SEC_PERF,
      ),
    ],
    notes: ['Rege infinitivo (possum facere “posso fazer”).'],
  },
  velle: {
    label: 'querer',
    tables: [
      table(
        'Presente — velle',
        ['pessoa', 'forma'],
        [
          ['eu', 'volo'],
          ['tu', 'vis'],
          ['ele', 'vult'],
          ['nós', 'volumus'],
          ['vós', 'vultis'],
          ['eles', 'volunt'],
        ],
        undefined,
        SEC_INF,
      ),
      table(
        'Imperfeito · futuro · perfeito — velle',
        ['tempo', 'eu', 'ele', 'eles'],
        [
          ['imperfeito', 'volebam', 'volebat', 'volebant'],
          ['futuro', 'volam', 'volet', 'volent'],
          ['perfeito', 'volui', 'voluit', 'voluerunt'],
        ],
        undefined,
        SEC_PERF,
      ),
      table(
        'Subjuntivo — velle',
        ['modo', 'eu', 'ele', 'eles'],
        [
          ['presente', 'velim', 'velit', 'velint'],
          ['imperfeito', 'vellem', 'vellet', 'vellent'],
        ],
        undefined,
        SEC_SUBJ,
      ),
    ],
    notes: [],
  },
  ferre: {
    label: 'levar, trazer, suportar',
    tables: [
      table(
        'Presente — ferre',
        ['pessoa', 'ativo', 'passivo'],
        [
          ['eu', 'fero', 'feror'],
          ['tu', 'fers', 'ferris'],
          ['ele', 'fert', 'fertur'],
          ['nós', 'ferimus', 'ferimur'],
          ['vós', 'fertis', 'ferimini'],
          ['eles', 'ferunt', 'feruntur'],
        ],
        undefined,
        SEC_INF,
      ),
      table(
        'Imperfeito · futuro — ferre',
        ['tempo', 'eu', 'ele', 'eles'],
        [
          ['imperfeito', 'ferebam', 'ferebat', 'ferebant'],
          ['futuro', 'feram', 'feret', 'ferent'],
        ],
        undefined,
        SEC_INF,
      ),
      table(
        'Perfeito (tuli, latus) — ferre',
        ['pessoa', 'ativo', 'passivo'],
        [
          ['eu', 'tuli', 'latus sum'],
          ['tu', 'tulisti', 'latus es'],
          ['ele', 'tulit', 'latus est'],
          ['nós', 'tulimus', 'lati sumus'],
          ['vós', 'tulistis', 'lati estis'],
          ['eles', 'tulerunt', 'lati sunt'],
        ],
        undefined,
        SEC_PERF,
      ),
      table(
        'Subjuntivo · imperativo — ferre',
        ['categoria', 'forma', 'nota'],
        [
          ['subj. presente', 'feram', ''],
          ['subj. imperfeito', 'ferrem', ''],
          ['imperativo', 'fer / ferte', 'sem -e-!'],
          ['infinitivo', 'ferre', ''],
        ],
        undefined,
        SEC_SUBJ,
      ),
    ],
    notes: [],
  },
  ire: {
    label: 'ir',
    tables: [
      table(
        'Presente — ire',
        ['pessoa', 'forma'],
        [
          ['eu', 'eo'],
          ['tu', 'is'],
          ['ele', 'it'],
          ['nós', 'imus'],
          ['vós', 'itis'],
          ['eles', 'eunt'],
        ],
        undefined,
        SEC_INF,
      ),
      table(
        'Imperfeito · futuro · perfeito — ire',
        ['tempo', 'eu', 'ele', 'eles'],
        [
          ['imperfeito', 'ibam', 'ibat', 'ibant'],
          ['futuro', 'ibo', 'ibit', 'ibunt'],
          ['perfeito', 'ii/ivi', 'iit', 'ierunt'],
        ],
        undefined,
        SEC_PERF,
      ),
      table(
        'Subjuntivo · imperativo — ire',
        ['categoria', 'forma', 'nota'],
        [
          ['subj. presente', 'eam', ''],
          ['subj. imperfeito', 'irem', ''],
          ['imperativo', 'i / ite', ''],
          ['part. futuro', 'iturus', ''],
        ],
        undefined,
        SEC_SUBJ,
      ),
    ],
    notes: [],
  },
  dare: {
    label: 'dar',
    tables: [
      table(
        'Presente · imperfeito · futuro — dare',
        ['tempo', 'eu', 'tu', 'ele', 'nós', 'vós', 'eles'],
        [
          ['presente', 'do', 'das', 'dat', 'damus', 'datis', 'dant'],
          ['imperfeito', 'dabam', 'dabas', 'dabat', 'dabamus', 'dabatis', 'dabant'],
          ['futuro', 'dabo', 'dabis', 'dabit', 'dabimus', 'dabitis', 'dabunt'],
        ],
        '1ª conjugação de tema curto (dă-): presente sem -a- (das, dat).',
        SEC_INF,
      ),
      table(
        'Perfeito (dedi) · subjuntivo — dare',
        ['categoria', 'forma', 'nota'],
        [
          ['perfeito', 'dedi, dedisti…', 'reduplicação'],
          ['subj. presente', 'dem, des…', ''],
          ['subj. imperfeito', 'darem…', ''],
          ['imperativo', 'da / date', ''],
          ['particípio', 'datus', ''],
        ],
        undefined,
        SEC_PERF,
      ),
    ],
    notes: [],
  },
  nolle: {
    label: 'não querer',
    tables: [
      table(
        'Presente · perfeito — nolle',
        ['tempo', 'eu', 'tu', 'ele', 'nós', 'vós', 'eles'],
        [
          ['presente', 'nolo', 'non vis', 'non vult', 'nolumus', 'non vultis', 'nolunt'],
          ['perfeito', 'nolui', 'noluisti', 'noluit', 'noluimus', 'noluistis', 'noluerunt'],
        ],
        'ne- + velle.',
        SEC_INF,
      ),
    ],
    notes: [],
  },
  malle: {
    label: 'preferir',
    tables: [
      table(
        'Presente · perfeito — malle',
        ['tempo', 'eu', 'tu', 'ele', 'nós', 'vós', 'eles'],
        [
          ['presente', 'malo', 'mavis', 'mavult', 'malumus', 'mavultis', 'malunt'],
          ['perfeito', 'malui', 'maluisti', 'maluit', 'maluimus', 'maluistis', 'maluerunt'],
        ],
        'magis + velle.',
        SEC_INF,
      ),
    ],
    notes: [],
  },
  fieri: {
    label: 'tornar-se, ser feito (passiva de facere)',
    tables: [
      table(
        'Presente · imperfeito · futuro — fieri',
        ['tempo', 'eu', 'tu', 'ele', 'nós', 'vós', 'eles'],
        [
          ['presente', 'fio', 'fis', 'fit', 'fimus', 'fitis', 'fiunt'],
          ['imperfeito', 'fiebam', 'fiebas', 'fiebat', 'fiebamus', 'fiebatis', 'fiebant'],
          ['futuro', 'fiam', 'fies', 'fiet', 'fiemus', 'fietis', 'fient'],
        ],
        'Supre a passiva de facio no infectum.',
        SEC_INF,
      ),
      table(
        'Perfeito (factus sum) — fieri',
        ['pessoa', 'forma'],
        [
          ['eu', 'factus sum'],
          ['tu', 'factus es'],
          ['ele', 'factus est'],
          ['nós', 'facti sumus'],
          ['vós', 'facti estis'],
          ['eles', 'facti sunt'],
        ],
        undefined,
        SEC_PERF,
      ),
    ],
    notes: [],
  },
};

const LA_3RD_DECL: Record<string, { stem: string; neuter?: boolean; gloss: string }> = {
  rex: { stem: 'reg', gloss: 'rei' },
  os: { stem: 'or', neuter: true, gloss: 'boca, rosto (ou os, ossis = osso)' },
  vis: { stem: 'vir', gloss: 'força, poder (também 2ª sg. de volo “queres”)' },
  ius: { stem: 'iur', neuter: true, gloss: 'direito, lei, justiça' },
  iter: { stem: 'itiner', neuter: true, gloss: 'caminho, jornada' },
  senex: { stem: 'sen', gloss: 'ancião, velho' },
  corpus: { stem: 'corpor', neuter: true, gloss: 'corpo' },
  cor: { stem: 'cord', neuter: true, gloss: 'coração' },
  caput: { stem: 'capit', neuter: true, gloss: 'cabeça' },
  lux: { stem: 'luc', gloss: 'luz' },
  pax: { stem: 'pac', gloss: 'paz' },
  vox: { stem: 'voc', gloss: 'voz' },
  nomen: { stem: 'nomin', neuter: true, gloss: 'nome' },
  pater: { stem: 'patr', gloss: 'pai' },
  mater: { stem: 'matr', gloss: 'mãe' },
  frater: { stem: 'fratr', gloss: 'irmão' },
  homo: { stem: 'homin', gloss: 'homem; ser humano' },
  uxor: { stem: 'uxor', gloss: 'esposa, mulher' },
  pharao: { stem: 'pharaon', gloss: 'faraó' },
  dux: { stem: 'duc', gloss: 'guia, chefe' },
  gens: { stem: 'gent', gloss: 'nação, povo, raça' },
  flumen: { stem: 'flumin', neuter: true, gloss: 'rio' },
  lumen: { stem: 'lumin', neuter: true, gloss: 'luz, luzeiro' },
  semen: { stem: 'semin', neuter: true, gloss: 'semente, descendência' },
  veritas: { stem: 'veritat', gloss: 'verdade' },
  mulier: { stem: 'mulier', gloss: 'mulher' },
  pastor: { stem: 'pastor', gloss: 'pastor' },
  salvator: { stem: 'salvator', gloss: 'salvador' },
  creator: { stem: 'creator', gloss: 'criador' },
  crux: { stem: 'cruc', gloss: 'cruz' },
  lex: { stem: 'leg', gloss: 'lei' },
  grex: { stem: 'greg', gloss: 'rebanho' },
  pes: { stem: 'ped', gloss: 'pé' },
  custos: { stem: 'custod', gloss: 'guarda, sentinela' },
  miles: { stem: 'milit', gloss: 'soldado' },
  sacerdos: { stem: 'sacerdot', gloss: 'sacerdote' },
  civitas: { stem: 'civitat', gloss: 'cidade' },
  potestas: { stem: 'potestat', gloss: 'poder, autoridade' },
  voluntas: { stem: 'voluntat', gloss: 'vontade' },
  caritas: { stem: 'caritat', gloss: 'amor, caridade' },
  tempus: { stem: 'tempor', neuter: true, gloss: 'tempo' },
  opus: { stem: 'oper', neuter: true, gloss: 'obra, trabalho' },
  genus: { stem: 'gener', neuter: true, gloss: 'espécie, geração' },
  scelus: { stem: 'sceler', neuter: true, gloss: 'crime, pecado' },
  mare: { stem: 'mar', neuter: true, gloss: 'mar' },
  animal: { stem: 'animal', neuter: true, gloss: 'animal, ser vivente' },
  sanguis: { stem: 'sanguin', gloss: 'sangue' },
  caro: { stem: 'carn', gloss: 'carne' },
  virgo: { stem: 'virgin', gloss: 'virgem' },
  multitudo: { stem: 'multitudin', gloss: 'multidão' },
};

const LA_VULG_SURFACE: Record<string, string> = {
  tuli: 'fero',
  fert: 'fero',
  fers: 'fero',
  ferunt: 'fero',
  ferimus: 'fero',
  fertis: 'fero',
  vult: 'volo',
  volunt: 'volo',
  volumus: 'volo',
  vultis: 'volo',
  velit: 'volo',
  vellem: 'volo',
  voluit: 'volo',
  voluerunt: 'volo',
  nolit: 'nolo',
  noluit: 'nolo',
  nolunt: 'nolo',
  noli: 'nolo',
  nolite: 'nolo',
  maluit: 'malo',
  mavult: 'malo',
  malunt: 'malo',
  iit: 'eo',
  ierunt: 'eo',
  eunt: 'eo',
  ibit: 'eo',
  ibat: 'eo',
  fit: 'fio',
  fiunt: 'fio',
  fiat: 'fio',
  fiant: 'fio',
  fiebat: 'fio',
  fiet: 'fio',
  potest: 'possum',
  possunt: 'possum',
  potes: 'possum',
  possumus: 'possum',
  potestis: 'possum',
  potuit: 'possum',
  potuerunt: 'possum',
  poterat: 'possum',
  poterit: 'possum',
  possit: 'possum',
  possint: 'possum',
  tulit: 'fero',
  tulerunt: 'fero',
  latum: 'fero',
  latus: 'fero',
  divisit: 'dividere',
  appellavit: 'appellare',
  congregentur: 'congregare',
  germinet: 'germinare',
  abyssi: 'abyssus',
  resurrexit: 'resurgere',
  resurrexerunt: 'resurgere',
  responderunt: 'respondere',
  dixisset: 'dicere',
  dixissent: 'dicere',
  fecisset: 'facere',
  vidisset: 'videre',
  dixit: 'dicere',
  dixerunt: 'dicere',
  scripsit: 'scribere',
  misit: 'mittere',
  posuit: 'ponere',
  quaesivit: 'quaerere',
  sustulit: 'tollere',
  credidit: 'credere',
  tradidit: 'tradere',
  cecidit: 'cadere',
  vicit: 'vincere',
  reliquit: 'relinquere',
  filii: 'filius', filios: 'filius', filiis: 'filius',
  terram: 'terra', terrae: 'terra',
  patris: 'pater', annis: 'annus', uxorem: 'uxor',
  domini: 'dominus', tabernaculi: 'tabernaculum',
  die: 'dies', testimonii: 'testimonium', dei: 'deus',
  pharaonis: 'pharao',
  genuit: 'gigno', respondit: 'respondere', fecit: 'facio', fuerit: 'esse',
  // ERR-76: acusativo/ablativos e nominativo corrompidos por heurística de tema.
  faciem: 'facies', aquis: 'aqua', principio: 'principium',
  // ERR-122/131/139: homo, cor, tenebrae e o perfeito de dare.
  homines: 'homo', hominum: 'homo', hominibus: 'homo', hominem: 'homo', hominis: 'homo',
  homini: 'homo', homine: 'homo',
  corda: 'cor', cordis: 'cor', cordi: 'cor', corde: 'cor', cordium: 'cor', cordibus: 'cor',
  tenebrarum: 'tenebrae', tenebras: 'tenebrae',
  dedit: 'dare', dedi: 'dare', dedisti: 'dare', dedimus: 'dare', dedistis: 'dare',
  dederunt: 'dare', dederat: 'dare', dabit: 'dare', dabo: 'dare', dabat: 'dare', datus: 'dare',
  erunt: 'esse', erat: 'esse', erant: 'esse', eris: 'esse', erit: 'esse',
};

const LA_VULG_PROPER: Record<string, string> = {
  abram: 'Abrão', chanaan: 'Canaã', aaron: 'Arão',
  aegypti: 'Egito', moysen: 'Moisés', moysi: 'Moisés',
};

const LA_VULG_INVARIANT: Record<string, { kind: LatinKind; gloss: string }> = {
  autem: { kind: 'conjunction', gloss: 'porém, contudo' },
  enim: { kind: 'conjunction', gloss: 'pois, porque' },
  ergo: { kind: 'conjunction', gloss: 'portanto, logo' },
  igitur: { kind: 'conjunction', gloss: 'portanto, pois' },
  quoque: { kind: 'adverb', gloss: 'também' },
  cumque: { kind: 'conjunction', gloss: 'e quando (cum + -que)' },
  non: { kind: 'adverb', gloss: 'não' },
  ibi: { kind: 'adverb', gloss: 'ali, lá' },
  mane: { kind: 'adverb', gloss: 'de manhã, pela manhã' },
  ecce: { kind: 'adverb', gloss: 'eis, vede' },
  sicut: { kind: 'conjunction', gloss: 'como, assim como' },
  usque: { kind: 'adverb', gloss: 'até' },
  coram: { kind: 'preposition', gloss: 'diante de, na presença de' },
  post: { kind: 'preposition', gloss: 'depois de, após' },
  inter: { kind: 'preposition', gloss: 'entre' },
  contra: { kind: 'preposition', gloss: 'contra, diante de' },
  septem: { kind: 'numeral', gloss: 'sete (numeral invariável)' },
};

const LA_PURE_US_NOUNS = new Set<string>([
  'abyssus',
  'angelus',
  'annus',
  'apostolus',
  'christus',
  'deus',
  'discipulus',
  'dominus',
  'domus',
  'filius',
  'fructus',
  'gladius',
  'hortus',
  'iesus',
  'jesus',
  'locus',
  'manus',
  'modus',
  'mundus',
  'numerus',
  'oculus',
  'populus',
  'servus',
  'somnus',
  'sonus',
  'spiritus',
  'ventus',
  'vicus',
  'vultus',
]);

export function analyzeLatinWord(raw: string, genOverride?: string, posHint?: string): LatinAnalysis {
  const _laLow = (raw || '').trim().replace(/Æ/g, 'Ae').replace(/Œ/g, 'Oe').replace(/æ/g, 'ae').replace(/œ/g, 'oe').toLowerCase();

  // LA-SYS-01/02/03/05/07/08 — casos pontuais de regressão (auditoria de gramática).
  // Resolvidos diretamente antes das heurísticas gerais, para não depender da
  // ordem dos blocos de substantivo/adjetivo/verbo.
  const LA_PUNCTUAL: Record<string, { lemma: string; kind: LatinKind; gloss?: string; tables?: 'pronoun' | 'verb' | 'noun' }> = {
    // Verbos (incl. particípios e formas finitas).
    fiat: { lemma: 'fio', kind: 'verb-irregular', gloss: 'tornar-se; acontecer' },
    faciamus: { lemma: 'facere', kind: 'verb-1', gloss: 'fazer; criar' },
    vidimus: { lemma: 'videre', kind: 'verb-2', gloss: 'ver' },
    faciens: { lemma: 'facere', kind: 'verb-1', gloss: 'fazendo' },
    ferebatur: { lemma: 'fero', kind: 'verb-irregular', gloss: 'levar; trazer' },
    // Enclítico -que (verbo + conjunção).
    factumque: { lemma: 'facio', kind: 'verb-1', gloss: 'fazer' },
    benedixitque: { lemma: 'benedicere', kind: 'verb-2', gloss: 'abençoar' },
    // Substantivos oblíquos e exceções nominais em -are/-ere/-i.
    piscibus: { lemma: 'piscis', kind: 'noun', gloss: 'peixe' },
    signa: { lemma: 'signum', kind: 'noun', gloss: 'sinal' },
    luminaria: { lemma: 'luminare', kind: 'noun', gloss: 'luminary' },
    lucem: { lemma: 'lux', kind: 'noun', gloss: 'luz' },
    tenebris: { lemma: 'tenebrae', kind: 'noun', gloss: 'trevas' },
    luminare: { lemma: 'luminare', kind: 'noun', gloss: 'luminary' },
    altare: { lemma: 'altare', kind: 'noun', gloss: 'altar' },
    vespere: { lemma: 'vespera', kind: 'noun', gloss: 'tarde; vespera' },
    genere: { lemma: 'genus', kind: 'noun', gloss: 'gênero; tipo' },
    viri: { lemma: 'vir', kind: 'noun', gloss: 'homem' },
    // Classes fechadas.
    a: { lemma: 'ab', kind: 'preposition', gloss: 'de; de perto de' },
    quis: { lemma: 'quis', kind: 'pronoun', gloss: 'quem? qual?' },
    // Advérbio.
    vere: { lemma: 'vere', kind: 'adverb', gloss: 'verdadeiramente' },
    // Composto com cum (pronome + preposição).
    mecum: { lemma: 'ego', kind: 'pronoun', gloss: 'eu' },
  };
  const punt = LA_PUNCTUAL[_laLow];
  if (punt) {
    if (_laLow === 'factumque' || _laLow === 'benedixitque') {
      const base = analyzeLatinWord(punt.lemma, genOverride);
      if (base && /verb/.test(base.kind)) {
        return {
          ...base,
          lemma: punt.lemma,
          kind: punt.kind as LatinKind,
          notes: [`Enclítica -que (“e”) separada de ${punt.lemma}.`, ...(base.notes ?? [])],
        };
      }
    }
    if (_laLow === 'mecum') {
      return {
        lemma: 'ego',
        kind: 'pronoun',
        stem: 'e',
        tables: [
          table(
            'Pronome pessoal — ego',
            ['Caso', '1ª sg.'],
            [['Nominativo', 'ego'], ['Genitivo', 'mei'], ['Dativo', 'mihi'], ['Acusativo', 'me'], ['Ablativo', 'me (mecum)']],
            'mecum = ego + cum (comigo).',
            'Pronome',
          ),
        ],
        notes: ['mecum = ego + cum (comigo).'],
        gloss: 'comigo',
      };
    }
    if (punt.kind === 'pronoun') {
      return {
        lemma: punt.lemma,
        kind: 'pronoun',
        stem: punt.lemma,
        tables: [
          table(
            'Pronome interrogativo — quis, quid',
            ['Caso', 'Masc. sg.', 'Fem. sg.', 'Neutro sg.'],
            [['Nominativo', 'quis', 'quis', 'quid'], ['Genitivo', 'cuius', 'cuius', 'cuius'], ['Dativo', 'cui', 'cui', 'cui'], ['Acusativo', 'quem', 'quam', 'quid'], ['Ablativo', 'quo', 'qua', 'quo']],
            'Pronome interrogativo quis, quid.',
            'Pronome',
          ),
        ],
        notes: [`“${raw.trim()}” é forma de quis, quid.`],
        gloss: punt.gloss,
      };
    }
    if (punt.kind === 'adverb') {
      return {
        lemma: punt.lemma,
        kind: 'adverb',
        stem: punt.lemma,
        tables: [
          table(`Advérbio — ${punt.lemma}`, ['forma', 'valor'], [[raw.trim(), punt.gloss ?? '']], punt.gloss ?? '', 'Advérbio'),
        ],
        notes: [punt.gloss ?? ''],
        gloss: punt.gloss,
      };
    }
    if (punt.kind === 'preposition') {
      return {
        lemma: punt.lemma,
        kind: 'preposition',
        stem: punt.lemma,
        tables: [
          table(`Preposição — ${punt.lemma}`, ['forma', 'valor'], [[raw.trim(), punt.gloss ?? '']], punt.gloss ?? '', 'Preposição'),
        ],
        notes: [punt.gloss ?? ''],
        gloss: punt.gloss,
      };
    }
    // substantivo ou verbo simples (evitar recursão quando o lema é a própria
    // palavra, ex.: luminare, altare já são lemas nominais).
    if (punt.lemma === _laLow && punt.kind === 'noun') {
      return {
        lemma: raw.trim(),
        kind: 'noun',
        stem: punt.lemma,
        tables: [
          table(
            `Substantivo — ${punt.lemma}`,
            ['caso', 'forma'],
            [['nominativo', punt.lemma]],
            `${raw.trim()} → ${punt.lemma} (substantivo).`,
            'Substantivo',
          ),
        ],
        notes: [`${raw.trim()} → ${punt.lemma} (substantivo).`],
        gloss: punt.gloss,
      };
    }
    const base = analyzeLatinWord(punt.lemma, genOverride);
    if (base) {
      return {
        ...base,
        lemma: _laLow === punt.lemma ? raw.trim() : punt.lemma,
        kind: punt.kind as LatinKind,
        notes: [`${raw.trim()} → ${punt.lemma} (${punt.kind}).`, ...(base.notes ?? [])],
        gloss: punt.gloss ?? base.gloss,
      };
    }
  }

  if (!genOverride && LA_VULG_PROPER[_laLow]) {
    const disp = raw.trim();
    return {
      lemma: disp,
      kind: 'proper',
      stem: disp,
      tables: [
        properNounTable({
          display: disp,
          meaning: LA_VULG_PROPER[_laLow],
          flexion: 'nome próprio (Vulgata)',
          note: `Nome próprio bíblico: ${LA_VULG_PROPER[_laLow]}.`,
          section: SEC_NOUN,
        }),
      ],
      notes: [NOTE_PROPER],
    };
  }
  // Mais-que-perfeito do subjuntivo regular (-avisset/-avissent -> -are; -ivisset -> -ire)
  if (!genOverride && !LA_VULG_SURFACE[_laLow] && /(aviss|iviss)(em|es|et|emus|etis|ent)$/.test(_laLow)) {
    const inf = _laLow.replace(/aviss(em|es|et|emus|etis|ent)$/, 'are').replace(/iviss(em|es|et|emus|etis|ent)$/, 'ire');
    const base = analyzeLatinWord(inf);
    if (base && base.kind.startsWith('verb')) {
      return { ...base, notes: [`Mais-que-perfeito do subjuntivo de ${inf}.`, ...base.notes] };
    }
  }
  if (!genOverride && LA_VULG_SURFACE[_laLow]) {
    const target = LA_VULG_SURFACE[_laLow];
    const base = analyzeLatinWord(target);
    return { ...base, notes: [`Forma flexionada de ${target}.`, ...base.notes] };
  }
  if (!genOverride && /^(mihi|mei|tibi|tui|sui)$/.test(_laLow)) {
    const isEgo = _laLow === 'mihi' || _laLow === 'mei';
    const isTu = _laLow === 'tibi' || _laLow === 'tui';
    const lemmaP = isEgo ? 'ego' : isTu ? 'tu' : 'sui';
    return {
      lemma: lemmaP,
      kind: 'pronoun',
      stem: lemmaP,
      tables: [
        table(
          'Casos dos pronomes pessoais (ego · tu · sui)',
          ['Caso', '1ª sg. (ego)', '2ª sg. (tu)', 'Reflexivo 3ª (sui)'],
          [
            ['Nominativo', 'ego', 'tu', '—'],
            ['Genitivo', 'mei', 'tui', 'sui'],
            ['Dativo', 'mihi', 'tibi', 'sibi'],
            ['Acusativo', 'me', 'te', 'se'],
            ['Ablativo', 'me (mecum)', 'te (tecum)', 'se (secum)'],
          ],
          'Pronomes pessoais e reflexivo em latim.',
          'Pronome',
        ),
      ],
      notes: [`“${raw.trim()}” é forma casual de ${lemmaP}.`],
    };
  }
  if (!genOverride && /^(eos|eam|eis|eum|eius|ei|eas|eorum|earum)$/.test(_laLow)) {
    return {
      lemma: 'is',
      kind: 'pronoun',
      stem: 'e',
      tables: [
        table(
          'Declinação de is, ea, id (ele, ela, este)',
          ['Caso', 'Masc. sg.', 'Fem. sg.', 'Neutro sg.', 'Plural (M / F / N)'],
          [
            ['Nominativo', 'is', 'ea', 'id', 'ii (ei) / eae / ea'],
            ['Genitivo', 'eius', 'eius', 'eius', 'eorum / earum / eorum'],
            ['Dativo', 'ei', 'ei', 'ei', 'eis (iis)'],
            ['Acusativo', 'eum', 'eam', 'id', 'eos / eas / ea'],
            ['Ablativo', 'eo', 'ea', 'eo', 'eis (iis)'],
          ],
          'Pronome anafórico / pessoal de 3ª pessoa is, ea, id.',
          'Pronome',
        ),
      ],
      notes: [`“${raw.trim()}” é forma flexionada de is, ea, id (“ele, ela, aquele”).`],
    };
  }
  if (!genOverride && /^(quae|quem|quam|quid|cuius|cui|quo|qua|quibus|quorum|quarum|quos|quas)$/.test(_laLow)) {
    return {
      lemma: _laLow === 'quid' ? 'quis' : 'qui',
      kind: 'pronoun',
      stem: 'qu',
      tables: [
        table(
          'Declinação de qui, quae, quod (que, o qual / quem)',
          ['Caso', 'Masc. sg.', 'Fem. sg.', 'Neutro sg.', 'Plural (M / F / N)'],
          [
            ['Nominativo', 'qui / quis', 'quae', 'quod / quid', 'qui / quae / quae'],
            ['Genitivo', 'cuius', 'cuius', 'cuius', 'quorum / quarum / quorum'],
            ['Dativo', 'cui', 'cui', 'cui', 'quibus'],
            ['Acusativo', 'quem', 'quam', 'quod / quid', 'quos / quas / quae'],
            ['Ablativo', 'quo', 'qua', 'quo', 'quibus'],
          ],
          'Pronome relativo (qui, quae, quod) e interrogativo (quis, quid).',
          'Pronome',
        ),
      ],
      notes: [`“${raw.trim()}” é forma flexionada de ${_laLow === 'quid' ? 'quis/quid (interrogativo)' : 'qui, quae, quod (relativo)'}.`],
    };
  }
  if (!genOverride && /^(suis|tuam)$/.test(_laLow)) {
    const isSuus = _laLow === 'suis';
    const b = isSuus ? 'su' : 'tu';
    return {
      lemma: `${b}us`,
      kind: 'pronoun',
      stem: b,
      tables: [
        table(
          `Pronome possessivo — ${b}us, ${b}a, ${b}um`,
          ['Caso', 'Masc. sg.', 'Fem. sg.', 'Neutro sg.', 'Plural (M / F / N)'],
          [
            ['Nominativo', `${b}us`, `${b}a`, `${b}um`, `${b}i / ${b}ae / ${b}a`],
            ['Genitivo', `${b}i`, `${b}ae`, `${b}i`, `${b}orum / ${b}arum / ${b}orum`],
            ['Dativo', `${b}o`, `${b}ae`, `${b}o`, `${b}is`],
            ['Acusativo', `${b}um`, `${b}am`, `${b}um`, `${b}os / ${b}as / ${b}a`],
            ['Ablativo', `${b}o`, `${b}a`, `${b}o`, `${b}is`],
          ],
          `Adjetivo/pronome possessivo de 1ª/2ª classe (${isSuus ? 'seu, sua' : 'teu, tua'}).`,
          'Pronome',
        ),
      ],
      notes: [`“${raw.trim()}” é forma flexionada de ${b}us, ${b}a, ${b}um.`],
    };
  }
  if (!genOverride && _laLow === 'ait') {
    return {
      lemma: 'aio',
      kind: 'verb-irregular',
      stem: 'ai',
      tables: [
        table(
          'Verbo defectivo — aio (“dizer, afirmar”)',
          ['Tempo / pessoa', '1ª sg.', '2ª sg.', '3ª sg.', '3ª pl.'],
          [
            ['Presente ind.', 'aio', 'ais', 'ait', 'aiunt'],
            ['Imperfeito ind.', 'aiebam', 'aiebas', 'aiebat', 'aiebant'],
            ['Perfeito ind.', '—', '—', 'ait', '—'],
            ['Presente subj.', '—', 'aias', 'aiat', 'aiant'],
          ],
          'Verbo defectivo muito frequente na Vulgata (ait = “diz” ou “disse”).',
          'Indicativo',
        ),
      ],
      notes: ['Verbo defectivo aio: ait atua tanto no presente (“diz”) quanto no perfeito narrativo (“disse”).'],
    };
  }
  if (!genOverride && LA_VULG_INVARIANT[_laLow]) {
    const info = LA_VULG_INVARIANT[_laLow];
    return {
      lemma: raw.trim(),
      kind: info.kind,
      stem: _laLow,
      tables: [
        table(
          `${info.kind === 'preposition' ? 'Preposição' : info.kind === 'conjunction' ? 'Conjunção' : info.kind === 'adverb' ? 'Advérbio' : info.kind === 'numeral' ? 'Numeral' : 'Pronome'} — ${raw.trim()}`,
          ['forma', 'valor'],
          [[raw.trim(), info.gloss]],
          info.gloss,
          info.kind === 'preposition' ? 'Preposição' : info.kind === 'conjunction' ? 'Conjunção' : info.kind === 'adverb' ? 'Advérbio' : info.kind === 'numeral' ? 'Numeral' : 'Pronome',
        ),
      ],
      notes: [info.gloss],
    };
  }
  if (_laLow === 'fero' || _laLow === 'ferre') {
    return {
      lemma: 'fero',
      kind: 'verb-irregular',
      stem: 'fer',
      tables: [
        table(
          'Presente do indicativo — fero (trazer, levar)',
          ['', '1ª sg', '2ª sg', '3ª sg', '1ª pl', '2ª pl', '3ª pl'],
          [
            ['ativo', 'fero', 'fers', 'fert', 'ferimus', 'fertis', 'ferunt'],
            ['passivo', 'feror', 'ferris', 'fertur', 'ferimur', 'ferimini', 'feruntur'],
          ],
          'Verbo irregular (temas supletivos: fero, ferre, tuli, latum).',
          'Verbo',
        ),
        table(
          'Perfeito do indicativo — fero (tema tuli)',
          ['', '1ª sg', '2ª sg', '3ª sg', '1ª pl', '2ª pl', '3ª pl'],
          [['ativo', 'tuli', 'tulisti', 'tulit', 'tulimus', 'tulistis', 'tulerunt']],
          undefined,
          'Verbo',
        ),
      ],
      notes: ['Verbo irregular: fero, ferre, tuli, latum (“levar, trazer, suportar”).'],
    };
  }
  if (!genOverride && LA_3RD_DECL[_laLow]) {
    const info = LA_3RD_DECL[_laLow];
    const s = info.stem;
    const gpl = LA_I_STEM.has(_laLow) ? `${s}ium` : `${s}um`;
    const rows = info.neuter
      ? [
          ['nominativo', _laLow, `${s}a`],
          ['genitivo', `${s}is`, gpl],
          ['dativo', `${s}i`, `${s}ibus`],
          ['acusativo', _laLow, `${s}a`],
          ['ablativo', `${s}e`, `${s}ibus`],
          ['vocativo', _laLow, `${s}a`],
        ]
      : [
          ['nominativo', _laLow, `${s}es`],
          ['genitivo', `${s}is`, gpl],
          ['dativo', `${s}i`, `${s}ibus`],
          ['acusativo', `${s}em`, `${s}es`],
          ['ablativo', `${s}e`, `${s}ibus`],
          ['vocativo', _laLow, `${s}es`],
        ];
    return {
      lemma: _laLow,
      kind: 'noun',
      stem: s,
      tables: [
        table(
          `3ª declinação — ${_laLow} (tema ${s}-)`,
          ['caso', 'singular', 'plural'],
          rows,
          `Substantivo da 3ª declinação (${info.neuter ? 'neutro' : 'masc./fem.'}): genitivo ${s}is.`,
          SEC_NOUN,
        ),
      ],
      notes: [`3ª declinação (tema ${s}-): ${info.gloss}.`],
    };
  }
  // Ligaduras tipográficas da Vulgata: pascuæ = pascuae.
  const clean = (raw || '')
    .trim()
    .replace(/Æ/g, 'Ae')
    .replace(/Œ/g, 'Oe')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe');
  const low = clean.toLowerCase();
  if (!low) return { lemma: '', kind: 'unknown', stem: '', tables: [], notes: [] };

  // Enclítica -que: o lema é a palavra anterior, não "dixitque".
  if (low.length > 4 && low.endsWith('que') && !/^( quisque| quidque| utrumque| quandoque)$/.test(` ${low}`)) {
    const base = low.slice(0, -3);
    const got = analyzeLatinWord(base, genOverride);
    if (got && got.tables.length && /verb/.test(got.kind)) {
      return {
        ...got,
        notes: [`Enclítica -que (“e”) separada de ${base}.`, ...got.notes],
      };
    }
  }
  // Formas verbais frequentes cuja superfície é idêntica a um nominativo
  // (creo = "eu crio", não o substantivo *creo). A glosa do infinitivo vem
  // abaixo, para não herdar "criou" do particípio.
  const SURFACE_VERB: Record<string, string> = {
    creo: 'creare',
    creavit: 'creare',
    dixit: 'dicere',
  };
  if (SURFACE_VERB[low]) {
    const target = SURFACE_VERB[low];
    const got = analyzeLatinWord(target, genOverride);
    if (got && got.tables.length) {
      const infinitiveGloss = target === 'creare' ? 'criar' : 'dizer';
      return {
        ...got,
        gloss: infinitiveGloss,
        notes: [
          ...(low !== target ? [`Forma flexionada de ${target}.`] : []),
          `Significado base: ${infinitiveGloss}.`,
          ...got.notes.filter((n) => !/^Significado base:/.test(n)),
        ],
      };
    }
  }
  // Pronome demonstrativo: "his" é ablativo de hic/haec/hoc, não artigo nem
  // substantivo. A declinação completa vive em classTables/la.ts.
  if (/^(his|hic|haec|hoc|hunc|hanc|hos|has|hi|hae)$/.test(low)) {
    const decl = table(
      'Declinação de hic, haec, hoc (este, esta, isto)',
      ['Caso', 'Masc. sg.', 'Fem. sg.', 'Neutro sg.', 'Plural (M/F/N)'],
      [
        ['Nominativo', 'hic', 'haec', 'hoc', 'hi / hae / haec'],
        ['Genitivo', 'huius', 'huius', 'huius', 'horum / harum / horum'],
        ['Dativo', 'huic', 'huic', 'huic', 'his / his / his'],
        ['Acusativo', 'hunc', 'hanc', 'hoc', 'hos / has / haec'],
        ['Ablativo', 'hoc', 'hac', 'hoc', 'his / his / his'],
      ],
      'Demonstrativo: his é dativo/ablativo plural; não é artigo nem substantivo.',
      'Pronome',
    );
    return {
      lemma: low,
      kind: 'pronoun',
      stem: '',
      tables: [{ ...decl, wordClass: 'pronoun' }],
      notes: ['Pronome demonstrativo hic, haec, hoc — declinação própria abaixo.'],
      gloss: LA_GLOSS[low] ?? 'este; esta; isto',
    };
  }
  // Adjetivos da 2ª classe em -is (inanis, fortis, fidelis…): antes caíam em
  // "classe não identificada" por não terminarem nas vogais do substantivo.
  const ADJ_IS = new Set(['inanis', 'fortis', 'fidelis', 'dulcis', 'suavis', 'tenuis', 'grandis']);
  if (ADJ_IS.has(low)) {
    return {
      lemma: low,
      kind: 'adjective',
      // Tema dos adjetivos em -is é a raiz sem a desinência (inan-is → inan-).
      stem: low.replace(/is$/, ''),
      tables: adjectiveTables(low),
      notes: ['Adjetivo de 2ª classe (fortis, -e): um tema para os três gêneros.'],
      gloss: LA_GLOSS[low],
    };
  }
  const gloss = LA_GLOSS[low];

  // Nome próprio (Iesus, Roma): invariável — antes ganhava declinação comum.
  const proper = detectProperNoun(low);
  if (proper) {
    return {
      lemma: proper.display,
      kind: 'proper',
      stem: proper.display,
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

  if (IRREG_VERBS[low]) {
    const irr = IRREG_VERBS[low];
    return {
      lemma: low,
      kind: 'verb-irregular',
      stem: low,
      tables: irr.tables,
      notes: [...irr.notes, ...(gloss ? [`Significado base: ${gloss}.`] : [])],
      gloss,
    };
  }

  // Infinitivos depoentes: -ari (1ª), -eri (2ª/3ª), -iri (4ª)
  if (/ari$|eri$|iri$/.test(low)) {
    const base = low.replace(/(ari|eri|iri)$/, '');
    const conj: Conj = low.endsWith('ari') ? 'c1' : low.endsWith('iri') ? 'c4' : 'c3';
    return {
      lemma: low,
      kind: 'verb-deponent',
      stem: base,
      tables: deponentTables(low, base + (conj === 'c1' ? 'a' : conj === 'c4' ? 'i' : 'e'), conj),
      notes: gloss ? [`Significado base: ${gloss}.`] : [],
      gloss,
    };
  }
  if (low.endsWith('i') && /^(pati|frui|fungi|loqui|sequi|nasci|mori|oriri)/.test(low)) {
    const base = low.slice(0, -1);
    return {
      lemma: low,
      kind: 'verb-deponent',
      stem: base,
      tables: deponentTables(low, base, 'c3'),
      notes: ['Depoente da 3ª conjugação.'],
      gloss,
    };
  }
  const conj = detectConj(low);
  if ((low.endsWith('are') || low.endsWith('ere') || low.endsWith('ire')) && conj) {
    const stem = presStem(low);
    const { stem: perf, certain } = perfectStemOf(low, conj);
    const { p: part2, certain: partCertain } = part2Of(low, conj);
    const k: LatinKind =
      conj === 'c1' ? 'verb-1' : conj === 'c2' ? 'verb-2' : conj === 'c4' ? 'verb-4' : 'verb-3';
    const isIo = conj === 'c3' && /^(cap|fug|fac|iac|fod|par|rap|sap)/.test(stem);
    const tables = [
      ...infectumTables(low, isIo ? 'c3io' : conj, isIo ? stem + 'i' : stem),
      ...perfectumTables(low, perf, certain, part2),
      ...subjTables(low, conj, stem, low),
      ...nominalTables(low, conj, stem, low, part2, false, perf),
    ];
    const notes = [
      ...(certain
        ? []
        : ['Tema do perfeito inferido pela regra — confira (a 3ª conjugação é imprevisível).']),
      ...(partCertain
        ? []
        : ['Particípio inferido pela regra fonética (g→ct, p→pt, d→s) — confira.']),
      ...(gloss ? [`Significado base: ${gloss}.`] : []),
    ];
    return { lemma: low, kind: isIo ? 'verb-3io' : k, stem, tables, notes, gloss };
  }

  // Formas flexionadas frequentes de esse (sum, est, erat, fuit, sunt...)
  if (
    /^(sum|es|est|sumus|estis|sunt|eram|eras|erat|eramus|eratis|erant|ero|eris|erit|erimus|eritis|erunt|fui|fuisti|fuit|fuimus|fuistis|fuerunt|fuere|fueram|fueras|fuerat|sim|sis|sit|simus|sitis|sint|essem|esses|esset|essemus|essetis|essent)$/.test(
      low,
    )
  ) {
    const base = analyzeLatinWord('esse');
    return {
      ...base,
      notes: [`Forma flexionada de esse.`, ...base.notes],
    };
  }

  // Pronomes / preposições / conjunções fechadas (ex.: ipsum, apud, cum, in)
  // não devem ser declinados como substantivos comuns por terminação (-um/-us).
  if (
    /^(ego|tu|nos|vos|is|ea|id|hic|haec|hoc|ille|illa|illud|qui|quae|quod|meus|tuus|suus|noster|vester|ad|in|cum|per|pro|sine|sub|super|inter|ante|post|ab|de|ex|apud|contra|propter|trans|et|sed|aut|vel|nam|enim|quia|quod|si|ut|ne|cum|dum|ergo|igitur|non|nec|neque)$/.test(
      low,
    )
  ) {
    return {
      lemma: clean,
      kind: 'unknown',
      stem: '',
      tables: [],
      notes: ['Palavra de classe fechada (veja a tabela da classe).'],
    };
  }
  // Advérbios invariáveis frequentes (jam/iam, nunc, tunc...): sem aviso de "Classe não identificada".
  if (
    /^(jam|iam|nunc|tunc|semper|numquam|etiam|quoque|hic|ibi|ubi|sic|ita|valde|statim|iterum|ecce|tandem|adhuc|mox|olim)$/.test(
      low,
    )
  ) {
    return {
      lemma: clean,
      kind: 'unknown',
      stem: '',
      tables: [],
      notes: ['Advérbio invariável (não declina nem conjuga).'],
      gloss: LA_GLOSS[low],
    };
  }
  // Pronome demonstrativo/enfático ipse/ipsa/ipsum — classe fechada (sem tabelas)
  if (/^ips/.test(low) && /^(ipse|ipsa|ipsum|ipsi|ipsius|ipso|ipsos|ipsas|ipsorum|ipsis)$/.test(low)) {
    return {
      lemma: clean,
      kind: 'unknown',
      stem: '',
      tables: [],
      notes: ['Pronome demonstrativo/enfático: "o mesmo, o próprio".'],
      gloss: LA_GLOSS[low],
    };
  }

  // Adjetivos 1ª classe (1ª/2ª declinação) antes de cair em substantivo genérico
  if (low === 'novam' || low === 'nova' || low === 'novum' || low === 'novus') {
    return {
      lemma: 'novus',
      kind: 'adjective',
      stem: 'nov',
      tables: adjectiveTables('novus'),
      notes: [
        ...(low !== 'novus' ? [`Forma flexionada de novus, -a, -um (adjetivo de 1ª e 2ª declinação).`] : []),
        'Adjetivo de 1ª e 2ª declinação (bonus, -a, -um).',
      ],
      gloss: 'novo, nova',
    };
  }
  // Formas finitas e nominais flexionadas frequentes: sem isto caíam em invariável/declinação errada.
  const FINITE: Record<string, string> = {
    deduxit: 'deducere',
    ambulavero: 'ambulare',
    pascuae: 'pascua',
    vidi: 'videre',
    vidit: 'videre',
    viderunt: 'videre',
    civitatem: 'civitas',
    civitatis: 'civitas',
    civitati: 'civitas',
    civitate: 'civitas',
    dixit: 'dicere',
    dixitque: 'dicere',
    creavit: 'creare',
  };
  if (FINITE[low]) {
    const targetLemma = FINITE[low];
    const effectiveGen = targetLemma === 'civitas' ? (genOverride || 'civitatis') : genOverride;
    const base = analyzeLatinWord(targetLemma, effectiveGen);
    if (base) {
      return {
        ...base,
        notes: [
          ...(low !== targetLemma ? [`Forma flexionada de ${targetLemma}.`] : []),
          ...base.notes,
        ],
      };
    }
  }
  if (low === 'civitas' && !genOverride) {
    const { tables, notes } = nounDeclension('civitas', 'civitatis');
    return {
      lemma: 'civitas',
      kind: 'noun',
      stem: 'civitat',
      tables,
      notes: [...notes, 'Significado base: cidade, cidadania.'],
      gloss: LA_GLOSS.civitas,
    };
  }
  // Substantivo / adjetivo
  if (
    (LA_GLOSS[low] !== undefined ||
      /(a|us|um|er|ir|es|u|o|ex|ix|as|ns|rs|ps|bs|cs|x|men|tio|sio|tas)$/.test(low))
  ) {
    const isPureNoun = LA_PURE_US_NOUNS.has(low) || posHint === 'noun';
    const isPureAdj = low.endsWith('us') && posHint === 'adjective';
    if (isPureAdj) {
      const adj = adjectiveTables(clean);
      return {
        lemma: clean,
        kind: 'adjective',
        stem: clean.slice(0, -2),
        tables: adj,
        notes: [
          ...(LA_GLOSS[low] ? [`Significado base: ${LA_GLOSS[low]}.`] : []),
          'Adjetivo de 1ª e 2ª declinação (bonus, -a, -um).',
        ],
        gloss: LA_GLOSS[low],
      };
    }
    const { tables, notes } = nounDeclension(clean, genOverride);
    const includeAdj = low.endsWith('us') && !isPureNoun;
    const adj = includeAdj ? adjectiveTables(clean) : [];
    const all = includeAdj ? [...tables, ...adj] : tables;
    return {
      lemma: clean,
      kind: 'noun',
      stem: clean,
      tables: all,
      notes: [
        ...notes,
        ...(LA_GLOSS[low] ? [`Significado base: ${LA_GLOSS[low]}.`] : []),
        ...(includeAdj
          ? ['Terminação -us pode ser substantivo (dominus) ou adjetivo (bonus) — acima, as duas leituras.']
          : []),
      ],
      gloss: LA_GLOSS[low],
    };
  }

  return {
    lemma: clean,
    kind: 'unknown',
    stem: '',
    tables: [],
    notes: [
      'Classe não identificada. Tente o infinitivo (-are/-ere/-ire) ou o nominativo do substantivo.',
    ],
  };
}

const isLaVerb = (k: string) =>
  k === 'verb-1' ||
  k === 'verb-2' ||
  k === 'verb-3' ||
  k === 'verb-4' ||
  k === 'verb-3io' ||
  k === 'verb-deponent' ||
  k === 'verb-irregular';

/** Índice forma→lema (irregulares: dixit→dicere, tulit→ferre). Cobre os
 *  irregulares + os de perfeito imprevisível (PERFECT_STEM): todo o resto o
 *  reverso por terminações alcança. */
const latinIdx = lazyLemmaIndex(
  [...new Set([...Object.keys(IRREG_VERBS), ...Object.keys(PERFECT_STEM)])],
  (l) => analyzeLatinWord(l),
);
export const latinLemmaIndex = latinIdx;

export function latinLemmaOfForm(form: string): string[] {
  const low = form
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe');
  const surfaces = [low];
  // Enclítica -que: "dixitque" aponta para dicere, não para um lema dixitque.
  if (low.endsWith('que') && low.length > 4) surfaces.push(low.slice(0, -3));
  return lemmaOfForm(latinIdx(), analyzeLatinWord, isLaVerb, surfaces);
}
