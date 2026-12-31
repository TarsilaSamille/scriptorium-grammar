// Motor local de morfologia do latim (offline-first).
// Verbo: 4 conjugações (+ -io), depoentes, irregulares (esse, posse, velle,
// ferre, ire, dare, nolle/malle, fieri) — infectum e perfectum completos,
// subjuntivo, imperativo, infinitivos, particípios, gerúndio/supino.
// Substantivo: 5 declinações (com genitivo opcional p/ a 3ª) + adjetivo.
// Mesma interface MorphTable[] dos módulos grego/hebraico/alemão.
// Fonte de referência/enriquecimento ao vivo: Wiktionary (sem chave).
import { semProto } from '../semProto';
import LA_PUNCTUAL_JSON from '../../../tabelas/la/palavras-fixas.json';
import SURFACE_VERB_JSON from '../../../tabelas/la/formas-verbais.json';
import { adjetivoEspecial, chaveLa, grausRegulares, nominativoDaObliqua, nominativoDaSegunda, temaEmEr, temGenitivoConhecido, terceira } from './latNome';
import ADJ_IS_JSON from '../../../tabelas/la/adjetivos-em-is.json';
import FINITE_JSON from '../../../tabelas/la/formas-finitas.json';
import LA_1SG_JSON from '../../../tabelas/la/verbos-primeira-pessoa.json';
import LA_COMPOUND_JSON from '../../../tabelas/la/verbos-compostos.json';
import DEP_PART_JSON from '../../../tabelas/la/depoentes-participio.json';
import PERF_SUFIXO_JSON from '../../../tabelas/la/verbos-perfeito-compostos.json';
import { tabelasDoComposto } from './compostos';
import LA_CONJ2_JSON from '../../../tabelas/la/segunda-conjugacao.json';
import LA_IO_JSON from '../../../tabelas/la/verbos-io.json';
import LATIN_KIND_LABEL_JSON from '../../../tabelas/la/rotulos.json';
import LA_GLOSS_JSON from '../../../tabelas/la/glosas-motor.json';
import PERFECT_STEM_JSON from '../../../tabelas/la/verbos-perfeito.json';
import SPECIAL_PART2_JSON from '../../../tabelas/la/verbos-supino.json';
import LA_KNOWN_GEN_JSON from '../../../tabelas/la/genitivos.json';
import LA_I_STEM_JSON from '../../../tabelas/la/temas-em-i.json';
import LA_PL_TANTUM_1_JSON from '../../../tabelas/la/so-plural.json';
import IRREG_VERBS_JSON from '../../../tabelas/la/verbos-irregulares.json';
import LA_3RD_DECL_JSON from '../../../tabelas/la/terceira-declinacao.json';
import LA_VULG_SURFACE_JSON from '../../../tabelas/la/formas-lemas.json';
import LA_VULG_PROPER_JSON from '../../../tabelas/la/nomes-proprios.json';
import LA_GRAUS_IRREGULARES_JSON from '../../../tabelas/la/graus-irregulares.json';
import LA_VULG_INVARIANT_JSON from '../../../tabelas/la/invariaveis.json';
import LA_PURE_US_NOUNS_JSON from '../../../tabelas/la/substantivos-us.json';
import LA_4TH_DECL_JSON from '../../../tabelas/la/quarta-declinacao.json';
import LA_QUINTA_JSON from '../../../tabelas/la/quinta-declinacao.json';
const LA_QUINTA = new Set<string>(LA_QUINTA_JSON as string[]);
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
import { irregularLa, tabelasCompletasLa } from './latCompleto';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

const NOTA_VIS = '3ª declinação irregular (singular vim, vi; plural vires, virium): força, poder (também 2ª sg. de volo “queres”).';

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

export const LATIN_KIND_LABEL: Record<LatinKind, string> = semProto(LATIN_KIND_LABEL_JSON) as unknown as Record<LatinKind, string>;

const LA_GLOSS: Record<string, string> = semProto(LA_GLOSS_JSON) as unknown as Record<string, string>;

// Tema do perfeito dos frequentes (infinitivo → tema). Fallback: regra + aviso.
const PERFECT_STEM: Record<string, string> = semProto(PERFECT_STEM_JSON) as unknown as Record<string, string>;

const SEC_INF = 'Indicativo · infectum (presente)';
const SEC_PERF = 'Indicativo · perfectum (passado)';

type Conj = 'c1' | 'c2' | 'c3' | 'c4' | 'c3io';

const CONJ2 = new Set<string>(LA_CONJ2_JSON);
/** 3ª mista (capio, capere). */
const IO3 = new Set<string>(LA_IO_JSON);

/** 1ª pessoa, como o dicionário cita o verbo (mitto, loquor) → infinitivo. */
const LA_1SG: Record<string, string> = LA_1SG_JSON;
const LA_INFINITIVOS = new Set(Object.values(LA_1SG));
const LA_DEPOENTES = new Set(Object.keys(LA_1SG).filter((k) => k.endsWith('or')).map((k) => LA_1SG[k]));
const DEP_GLOSS_1SG: Record<string, string> = {
  conari: 'esforço-me', loqui: 'falo', sequi: 'sigo', mori: 'morro', nasci: 'nasço', pati: 'sofro', ingredi: 'entro', egredi: 'saio', proficisci: 'parto', hortari: 'exorto', mirari: 'admiro-me', uti: 'uso', fateri: 'confesso', confiteri: 'confesso', laetari: 'alegro-me', misereri: 'compadeço-me', dominari: 'domino', gloriari: 'glorio-me', operari: 'opero', precari: 'rogo', testificari: 'testemunho', venerari: 'venero', vereri: 'temo', polliceri: 'prometo'
};
const DEP_PART: Record<string, string> = DEP_PART_JSON;
const LA_COMPOUND: Record<string, { base: string; perfeito?: string; participio?: string }> = LA_COMPOUND_JSON;
const PERF_SUFIXO: Record<string, string[]> = PERF_SUFIXO_JSON;
/** 1ª pessoa que também é dativo/ablativo de nome: só é verbo quando a frase diz. */
const LA_1SG_OU_NOME = /^(servo|muro|medio|dono|regno|somnio|sacro|loco|numero|solido|foedo|acervo)$/;
const LA_PREFIXO =
  /^(|a|ab|abs|ac|ad|af|ag|al|am|an|ap|ar|as|at|bene|circum|co|col|com|con|cor|contra|de|di|dif|dir|dis|e|ef|ex|exs|il|im|in|inter|intro|ir|male|ob|oc|of|op|per|prae|praeter|pro|re|red|retro|satis|sub|subinter|suc|suf|sug|sum|sup|super|sur|sus|trans)$/;

/** Perfeito e particípio do verbo-base, para compostos: re + mittere → remis-, remissus. */
function principaisDoComposto(inf: string): { perf: string; part?: string } | null {
  for (let i = 0; i < inf.length - 4; i++) {
    const p = PERF_SUFIXO[inf.slice(i)];
    if (!p) continue;
    const pre = inf.slice(0, i);
    if (!LA_PREFIXO.test(pre) && inf.length - i < 7) return null;
    return { perf: pre + p[0], part: p[1] && pre + p[1] };
  }
  return null;
}

function detectConj(inf: string): Conj | null {
  if (inf.endsWith('are')) return 'c1';
  if (inf.endsWith('ire')) return 'c4';
  if (inf.endsWith('ere')) {
    // -ēre (2ª) e -ere (3ª) têm a mesma grafia: a lista decide.
    if (CONJ2.has(inf)) return 'c2';
    if (IO3.has(inf)) return 'c3io';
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
      presP = [`${io}or`, `${io.slice(0, -1)}eris`, `${io}tur`, `${io}mur`, `${io}mini`, `${io}untur`];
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
  // facere e compostos em -facere: a passiva é fio (fit, fiunt).
  if (display.endsWith('facere')) {
    const pre = display.slice(0, -6);
    presP = ['fio', 'fis', 'fit', 'fimus', 'fitis', 'fiunt'].map((f) => pre + f);
  }
  // Semidepoentes: infectum só tem voz ativa; não existe *gaudeor/*audeor/*soleor.
  const SEMI_DEPONENTS = new Set(['gaudere', 'audere', 'solere', 'fidere', 'confidere', 'diffidere']);
  const isSemiDep = SEMI_DEPONENTS.has(display);
  if (isSemiDep) {
    presP = ['—', '—', '—', '—', '—', '—'];
  }
  const P = ['eu', 'tu', 'ele', 'nós', 'vós', 'eles'];
  return [
    table(
      `Presente — ${display}`,
      ['pessoa', 'ativo', 'passivo'],
      P.map((p, i) => [p, presA[i], presP[i]]),
      isSemiDep ? 'Semidepoente: infectum com forma ativa e perfectum composto (ex.: gavisus sum), sem passivo.' : undefined,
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
  const comp = principaisDoComposto(inf);
  if (comp) return { stem: comp.perf, certain: true };
  const s = presStem(inf);
  // Incoativos: evanescere → evanui.
  if (s.endsWith('esc')) return { stem: `${s.slice(0, -3)}u`, certain: false };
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
const SPECIAL_PART2: Record<string, string> = semProto(SPECIAL_PART2_JSON) as unknown as Record<string, string>;

function part2Of(inf: string, conj: Conj): { p: string; certain: boolean } {
  if (SPECIAL_PART2[inf]) return { p: SPECIAL_PART2[inf], certain: true };
  const comp = principaisDoComposto(inf);
  if (comp) return { p: comp.part ?? '—', certain: true };
  const s = presStem(inf);
  if (s.endsWith('esc')) return { p: '—', certain: true };
  if (conj === 'c1') return { p: `${s}atus`, certain: true };
  if (conj === 'c4') return { p: `${s}itus`, certain: true };
  if (conj === 'c2') return { p: `${s}itus`, certain: false };
  if (/[ghc]$/.test(s)) return { p: `${s.slice(0, -1)}ctus`, certain: false };
  if (/[pb]$/.test(s)) return { p: `${s.slice(0, -1)}ptus`, certain: false };
  if (/[dt]$/.test(s)) return { p: `${s.replace(/[dt]+$/, '')}sus`, certain: false };
  if (s.endsWith('u')) return { p: `${s}tus`, certain: false };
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
        part2 === '—' ? '—' : `${i > 2 ? part2.replace(/us$/, 'i') : part2} ${['sum', 'es', 'est', 'sumus', 'estis', 'sunt'][i]}`,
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
  else if (conj === 'c4' || conj === 'c3io')
    // audiam, capiam: o -i- do tema fica.
    pres = [`${stem}iam`, `${stem}ias`, `${stem}iat`, `${stem}iamus`, `${stem}iatis`, `${stem}iant`];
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
        : conj === 'c2'
          ? `${stem}ete`
          : `${stem}ite`;
  const presPart = conj === 'c1' ? `${stem}ans` : conj === 'c4' || conj === 'c3io' ? `${stem}iens` : `${stem}ens`;
  const gerund =
    conj === 'c1'
      ? `${stem}andum`
      : conj === 'c2'
        ? `${stem}endum`
        : conj === 'c3io' || conj === 'c4'
          ? `${stem}iendum`
          : `${stem}endum`;
  // Imperativos curtos: dic, duc, fac.
  const impCurto = /(dic|duc)ere$/.test(inf) || /facere$/.test(inf) ? impSg.slice(0, -1) : impSg;
  return [
    table(
      `Imperativo — ${display}`,
      ['forma', 'sg', 'pl'],
      [
        ['presente', impCurto, impPl],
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
        ['inf. presente', inf, inf.endsWith('facere') ? inf.replace(/facere$/, 'fieri') : conj === 'c3' || conj === 'c3io' ? `${stem}i` : `${inf.replace(/re$/, 'ri')}`],
        ['inf. perfeito', perf ? `${perf}isse` : `${presStem(inf)}isse`, part2 === '—' ? '—' : `${part2} esse`],
        [
          'inf. futuro',
          part2 === '—' ? '—' : `${part2.replace(/us$/, 'urus')} esse`,
          part2 === '—' ? '—' : `${part2.replace(/us$/, 'um')} iri`,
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

type ConjDep = Conj;

function completoDepoente(low: string): MorphTable[] {
  const conj = conjDepoente(low);
  const tema = low.slice(0, conj === 'c3' || conj === 'c3io' ? -1 : -3);
  const part = DEP_PART[low] ?? (conj === 'c1' ? `${tema}atus` : conj === 'c4' ? `${tema}itus` : undefined);
  const inf = tema + (conj === 'c1' ? 'are' : conj === 'c4' ? 'ire' : 'ere');
  return tabelasCompletasLa({ display: low, conj, tema, inf, part, depoente: true });
}


/** Conjugação do depoente: -ari, -eri (2ª), -iri (4ª), -i (3ª; mista em mori, pati, -gredi). */
function conjDepoente(inf: string): ConjDep {
  if (inf.endsWith('ari')) return 'c1';
  if (inf.endsWith('iri')) return 'c4';
  if (inf.endsWith('eri') && !/(quer|gere)i$/.test(inf)) return 'c2';
  return /(mori|pati|peti|gredi|gradi)$/.test(inf) ? 'c3io' : 'c3';
}

function deponentTables(display: string, conj: ConjDep): MorphTable[] {
  const s = display.slice(0, conj === 'c3' || conj === 'c3io' ? -1 : -3); // loqu-, con-, ver-
  const P = ['eu', 'tu', 'ele', 'nós', 'vós', 'eles'];
  const T = {
    c1: { v: 'a', i: '', eu: 'or', eles: 'antur' },
    c2: { v: 'e', i: 'e', eu: 'eor', eles: 'entur' },
    c3: { v: 'i', i: '', eu: 'or', eles: 'untur' },
    c3io: { v: 'i', i: 'i', eu: 'ior', eles: 'iuntur' },
    c4: { v: 'i', i: 'i', eu: 'ior', eles: 'iuntur' },
  }[conj];
  const tu = conj === 'c3' || conj === 'c3io' ? 'eris' : `${T.v}ris`;
  const pres = [T.eu, tu, `${T.v}tur`, `${T.v}mur`, `${T.v}mini`, T.eles].map((e) => s + e);
  const imp = s + (conj === 'c1' ? 'a' : conj === 'c2' ? 'e' : `${T.i}e`);
  const fut =
    conj === 'c1' || conj === 'c2'
      ? [`${s}${T.v}bor`, `${s}${T.v}bitur`, `${s}${T.v}buntur`]
      : [`${s}${T.i}ar`, `${s}${T.i}etur`, `${s}${T.i}entur`];
  const vs = conj === 'c1' ? 'e' : `${T.i}a`;
  const part =
    DEP_PART[display] ??
    (conj === 'c1' ? `${s}atus` : conj === 'c4' ? `${s}itus` : null);
  const nt = s + (conj === 'c1' ? 'an' : conj === 'c2' ? 'en' : `${T.i}en`);
  return [
    table(
      `Presente (sentido ativo) — ${display}`,
      ['pessoa', 'forma'],
      P.map((p, i) => [p, pres[i]]),
      // ERR-280 (reteste 24/12): a nota citava conor em todo depoente.
      DEP_GLOSS_1SG[display] ? `Forma passiva, tradução ativa: ${pres[0]} = “eu ${DEP_GLOSS_1SG[display]}”.` : 'Forma passiva, tradução ativa.',
      'Depoente',
    ),
    table(
      `Imperfeito · futuro · subjuntivo — ${display}`,
      ['tempo', 'eu', 'ele', 'eles'],
      [
        ['imperfeito', `${imp}bar`, `${imp}batur`, `${imp}bantur`],
        ['futuro', ...fut],
        ['subj. presente', `${s}${vs}r`, `${s}${vs}tur`, `${s}${vs}ntur`],
      ],
      undefined,
      'Depoente',
    ),
    table(
      `Perfeito · particípios — ${display}`,
      ['categoria', 'forma', 'nota'],
      [
        ['perfeito', part ? `${part} sum` : '—', 'particípio + esse'],
        ['part. presente', `${nt}s`, 'ativo em sentido'],
        ['part. futuro', part ? (part === 'mortuus' ? 'moriturus' : part.replace(/us$/, 'urus')) : '—', ''],
        ['gerundivo', `${nt}dus`, ''],
        ['imperativo', `${s}${conj === 'c1' ? 'are' : conj === 'c4' ? 'ire' : 'ere'} / ${pres[4]}`, 'sg / pl'],
      ],
      'Depoentes comuns: conor (esforçar-se), vereor (temer), sequor (seguir), morior (morrer), patior (sofrer), utor (usar).',
      'Depoente',
    ),
  ];
}

// Genitivos conhecidos da 3ª declinação (tema = gen. sem -is).
const LA_KNOWN_GEN: Record<string, string> = semProto(LA_KNOWN_GEN_JSON) as unknown as Record<string, string>;
const LA_I_STEM = new Set<string>(LA_I_STEM_JSON);
const LA_4TH_DECL = semProto(LA_4TH_DECL_JSON) as unknown as Record<string, { fem?: boolean; ubus?: boolean }>;
const LA_PL_TANTUM_1 = new Set<string>(LA_PL_TANTUM_1_JSON);

/** Declinação da 3ª a partir do tema conhecido, com os irregulares vis, bos, nemo e vas. */
function tabelasDaTerceira(word: string, t: NonNullable<ReturnType<typeof terceira>>): MorphTable[] {
  const CASOS = ['nominativo', 'genitivo', 'dativo', 'acusativo', 'ablativo', 'vocativo'];
  const s = t.tema;
  const low = chaveLa(word);
  const mk = (cap: string, sg: string[], pl: string[], note: string): MorphTable =>
    table(cap, ['caso', 'singular', 'plural'], CASOS.map((c, i) => [c, sg[i], pl[i]]), note, SEC_NOUN);
  const cap = `3ª declinação — ${word} (tema ${s}-)`;
  if (low === 'vis')
    return [mk(`3ª declinação — ${word} (irregular)`, [word, '—', '—', 'vim', 'vi', word], ['vires', 'virium', 'viribus', 'vires', 'viribus', 'vires'], 'No singular só tem vis, vim e vi (força, violência); o plural vires, virium (forças) usa outro tema.')];
  if (low === 'bos')
    return [mk(`3ª declinação — ${word} (tema bov-)`, [word, 'bovis', 'bovi', 'bovem', 'bove', word], ['boves', 'boum', 'bobus / bubus', 'boves', 'bobus / bubus', 'boves'], 'Irregular no plural: boum e bobus.')];
  if (low === 'nemo')
    return [table(`Pronome indefinido — ${word}`, ['caso', 'singular'], [['nominativo', word], ['genitivo', 'neminis / nullius'], ['dativo', 'nemini'], ['acusativo', 'neminem'], ['ablativo', 'nemine / nullo']], 'Nemo (ne + homo) = ninguém. Só singular; genitivo e ablativo costumam vir de nullus.', SEC_NOUN)];
  if (low === 'vas')
    return [mk(cap, [word, 'vasis', 'vasi', word, 'vase', word], ['vasa', 'vasorum', 'vasis', 'vasa', 'vasis', 'vasa'], 'Neutro: singular da 3ª declinação, plural da 2ª (vasa, vasorum).')];
  const gpl = `${s}${t.temaI ? 'ium' : 'um'}`;
  if (t.neutro) {
    const emI = t.temaI && /(e|al|ar)$/.test(low);
    const a = `${s}${emI ? 'ia' : 'a'}`;
    // Neutros gregos em -ma: dativo e ablativo plural também em -is (diadematis).
    const dat = /mat$/.test(chaveLa(s)) ? `${s}ibus / ${s}is` : `${s}ibus`;
    const princ = mk(cap, [word, `${s}is`, `${s}i`, word, `${s}${emI ? 'i' : 'e'}`, word], [a, gpl, dat, a, dat, a], emI ? 'Neutro com tema em -i: ablativo em -i, plural em -ia, genitivo plural em -ium.' : 'Neutro: nominativo, acusativo e vocativo iguais; plural em -a.');
    if (low !== 'os') return [princ];
    return [
      { ...princ, caption: '3ª declinação — os, oris (boca, rosto)', rows: princ.rows.map((r) => (r[0] === 'genitivo' ? [r[0], r[1], '—'] : r)) },
      mk('3ª declinação — os, ossis (osso)', ['os', 'ossis', 'ossi', 'os', 'osse', 'os'], ['ossa', 'ossium', 'ossibus', 'ossa', 'ossibus', 'ossa'], 'Outra palavra com o mesmo nominativo: os, ossis = osso.'),
    ];
  }
  const im = /^(turris|sitis|tussis|securis|febris|puppis|basis|tigris|genesis|haeresis|thesis|crisis|poesis)$/.test(low);
  return [
    mk(
      cap,
      [word, `${s}is`, `${s}i`, im ? `${s}im / ${s}em` : `${s}em`, im || low === 'ignis' || low === 'civis' || low === 'navis' ? `${s}e / ${s}i` : `${s}e`, word],
      [`${s}es`, gpl, `${s}ibus`, `${s}es`, `${s}ibus`, `${s}es`],
      `Genitivo ${s}is${t.temaI ? '; genitivo plural em -ium (tema em -i)' : ''}.`,
    ),
  ];
}

/** Comparativo em -ior: declina pela 3ª, sem tema em -i (fortiorem, fortiora, fortiorum). */
function comparativoTable(comp: string, neutro?: string): MorphTable {
  const n = neutro ?? `${comp.slice(0, -2)}us`;
  return table(
    `Comparativo — ${comp}, ${n}`,
    ['caso', 'm./f. sg', 'neutro sg', 'm./f. pl', 'neutro pl'],
    [
      ['nominativo', comp, n, `${comp}es`, `${comp}a`],
      ['genitivo', `${comp}is`, `${comp}is`, `${comp}um`, `${comp}um`],
      ['dativo', `${comp}i`, `${comp}i`, `${comp}ibus`, `${comp}ibus`],
      ['acusativo', `${comp}em`, n, `${comp}es`, `${comp}a`],
      ['ablativo', `${comp}e / ${comp}i`, `${comp}e / ${comp}i`, `${comp}ibus`, `${comp}ibus`],
    ],
    'Comparativo: declina pela 3ª declinação, com genitivo plural em -um.',
    SEC_ADJ,
  );
}

function superlativoTable(sup: string): MorphTable {
  const s = sup.slice(0, -2);
  return table(
    `Superlativo — ${sup}, -a, -um`,
    ['caso', 'masc sg', 'fem sg', 'neutro sg', 'masc pl', 'fem pl', 'neutro pl'],
    [
      ['nominativo', `${s}us`, `${s}a`, `${s}um`, `${s}i`, `${s}ae`, `${s}a`],
      ['genitivo', `${s}i`, `${s}ae`, `${s}i`, `${s}orum`, `${s}arum`, `${s}orum`],
      ['dativo', `${s}o`, `${s}ae`, `${s}o`, `${s}is`, `${s}is`, `${s}is`],
      ['acusativo', `${s}um`, `${s}am`, `${s}um`, `${s}os`, `${s}as`, `${s}a`],
      ['ablativo', `${s}o`, `${s}ā`, `${s}o`, `${s}is`, `${s}is`, `${s}is`],
    ],
    'Superlativo: declina como bonus, -a, -um.',
    SEC_ADJ,
  );
}

/** Nome ou adjetivo cuja classe já veio do texto: usa os fatos da tabela, sem passar pelas heurísticas. */
function nominalComClasse(raw: string, posHint: string): LatinAnalysis | null {
  const w = raw.trim();
  const low = w.toLowerCase();
  const plano = low.replace(/æ/g, 'ae').replace(/œ/g, 'oe');
  if (!/^[\p{L}]+$/u.test(w) || detectProperNoun(low)) return null;
  if (posHint === 'adjective') {
    const comparativo = /[^s]ior$/.test(plano) && !LA_GRAU_PARA_POSITIVO[plano.replace(/j/g, 'i')];
    const esp = adjetivoEspecial(low);
    const emIs = /is$/.test(plano) && ((ADJ_IS_JSON as string[]).includes(plano) || /(?:al|ar|il|el|ns|str)is$/.test(plano));
    if (!comparativo && !esp && !emIs) return null;
    return {
      lemma: low,
      kind: 'adjective',
      stem: esp?.tema ?? low.slice(0, -2),
      tables: comparativo ? [comparativoTable(low)] : adjectiveTables(low),
      notes: [comparativo ? 'Comparativo usado como adjetivo (prior, posterior, superior).' : esp ? '' : 'Adjetivo de 2ª classe (fortis, -e): um tema para os três gêneros.'].filter(Boolean),
      gloss: LA_GLOSS[plano],
    };
  }
  if (posHint !== 'noun' || Object.hasOwn(LA_4TH_DECL, plano) || LA_QUINTA.has(plano) || LA_PL_TANTUM_1.has(plano)) return null;
  const conhecido = temGenitivoConhecido(low);
  if (!conhecido) {
    const nom = nominativoDaObliqua(low) ?? nominativoDaSegunda(plano, ehSegundaConhecida) ?? LA_3RD_FORM_OF()[plano];
    if (nom && nom !== low) {
      const base = nominalComClasse(nom, 'noun') ?? analyzeLatinWord(nom, undefined, 'noun');
      if (base) return { ...base, notes: [`Forma flexionada de ${nom}.`, ...base.notes] };
    }
    // Forma em -tate, -ionem etc. não é nominativo: segue para as regras gerais.
    if (/(tis|nis|ris|cis|dis|gis)$/.test(plano) && !/^(?:[a-z]{2,4}|vestis|testis|hostis|postis|pestis|funis|finis|penis|crinis|amnis|ignis|omnis|auris|naris|turris|fascis|piscis|unguis|anguis|messis)$/.test(plano)) return null;
  }
  const t = terceira(low);
  if (!t) return null;
  return {
    lemma: low,
    kind: 'noun',
    stem: t.tema,
    tables: tabelasDaTerceira(low, t),
    notes: [plano === 'vis' ? NOTA_VIS : LA_3RD_DECL[plano] ? `3ª declinação (tema ${t.tema}-): ${LA_3RD_DECL[plano].gloss}.` : `3ª declinação: ${low}, ${t.tema}is.`],
    gloss: LA_GLOSS[plano] ?? LA_3RD_DECL[plano]?.gloss,
  };
}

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
  const quartaOuQuinta = Object.hasOwn(LA_4TH_DECL, low) || LA_QUINTA.has(low);
  const t3 = !genOverride && !quartaOuQuinta ? terceira(word) : null;
  if (t3) return { label: `3ª decl. (${t3.neutro ? 'n.' : 'm./f.'})`, notes: [], tables: tabelasDaTerceira(word, t3) };
  // Caelum é neutro no singular e masculino no plural (caeli, caelorum).
  if (/^c(?:ae|æ|oe|œ)lum$/.test(low)) {
    const s = word.slice(0, -2);
    return {
      label: '2ª decl. (n., plural m.)',
      tables: [nc('2ª declinação · neutro, plural masculino', [word, `${s}i`, `${s}o`, word, `${s}o`, word], [`${s}i`, `${s}orum`, `${s}is`, `${s}os`, `${s}is`, `${s}i`], 'Neutro no singular (caelum) e masculino no plural (caeli, caelorum, caelos).')],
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
  // ERR-224: 4ª declinação (-us, gen. -ūs): spiritus, manus, fructus...
  const quarta = Object.hasOwn(LA_4TH_DECL, low) ? LA_4TH_DECL[low] : undefined;
  if (quarta && (!gen || /us$/i.test(gen))) {
    const s = word.slice(0, -2);
    if (low === 'domus') {
      return {
        label: '4ª decl. (f.) · mista',
        tables: [
          nc(
            '4ª declinação · fem. (mista com a 2ª)',
            [word, `${s}us`, `${s}ui/${s}o`, `${s}um`, `${s}o/${s}u`, word],
            [`${s}us`, `${s}uum/${s}orum`, `${s}ibus`, `${s}os/${s}us`, `${s}ibus`, `${s}us`],
            'Locativo domi (em casa); domum (para casa), domo (de casa).',
          ),
        ],
        notes: [],
      };
    }
    const dat = quarta.ubus ? `${s}ubus` : `${s}ibus`;
    return {
      label: `4ª decl. (${quarta.fem ? 'f.' : 'm.'})`,
      tables: [
        nc(
          `4ª declinação · ${quarta.fem ? 'fem.' : 'masc.'}`,
          [word, `${s}us`, `${s}ui`, `${s}um`, `${s}u`, word],
          [`${s}us`, `${s}uum`, dat, `${s}us`, dat, `${s}us`],
          'Genitivo singular e nominativo plural em -ūs (u longo).',
        ),
      ],
      notes: [],
    };
  }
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
    const s = temaEmEr(word);
    return {
      label: '2ª decl. (m.)',
      tables: [
        nc(
          `2ª declinação · -er (tema ${s}-)`,
          [word, `${s}i`, `${s}o`, `${s}um`, `${s}o`, word],
          [`${s}i`, `${s}orum`, `${s}is`, `${s}os`, `${s}is`, `${s}i`],
          s === word ? 'O -e- fica em todos os casos (puer, pueri).' : `O -e- do nominativo cai nos outros casos: ${word}, ${s}i.`,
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
  if (LA_QUINTA.has(low) && !gen) {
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

// ERR-429 / ERR-589: graus irregulares (bonus → melior, optimus).
const LA_GRAUS_IRREGULARES: Record<string, string> = semProto(LA_GRAUS_IRREGULARES_JSON) as unknown as Record<string, string>;
const LA_GRAU_PARA_POSITIVO: Record<string, { positivo: string; grau: string }> = {
  melior: { positivo: 'bonus', grau: 'comparativo (m./f.)' },
  melius: { positivo: 'bonus', grau: 'comparativo (n.)' },
  optimus: { positivo: 'bonus', grau: 'superlativo' },
  optimum: { positivo: 'bonus', grau: 'superlativo (n./ac.)' },
  optima: { positivo: 'bonus', grau: 'superlativo (f./n. pl.)' },
  optimi: { positivo: 'bonus', grau: 'superlativo (gen./m. pl.)' },
  optimo: { positivo: 'bonus', grau: 'superlativo (dat./abl.)' },
  optimam: { positivo: 'bonus', grau: 'superlativo (f. ac.)' },
  optimos: { positivo: 'bonus', grau: 'superlativo (m. pl. ac.)' },
  optimas: { positivo: 'bonus', grau: 'superlativo (f. pl. ac.)' },
  optimis: { positivo: 'bonus', grau: 'superlativo (dat./abl. pl.)' },
  peior: { positivo: 'malus', grau: 'comparativo (m./f.)' },
  peius: { positivo: 'malus', grau: 'comparativo (n.)' },
  pejor: { positivo: 'malus', grau: 'comparativo (m./f., grafia Vulgata)' },
  pejus: { positivo: 'malus', grau: 'comparativo (n., grafia Vulgata)' },
  pessimus: { positivo: 'malus', grau: 'superlativo' },
  pessimum: { positivo: 'malus', grau: 'superlativo (n./ac.)' },
  pessima: { positivo: 'malus', grau: 'superlativo (f./n. pl.)' },
  pessimi: { positivo: 'malus', grau: 'superlativo (gen./m. pl.)' },
  pessimo: { positivo: 'malus', grau: 'superlativo (dat./abl.)' },
  pessimam: { positivo: 'malus', grau: 'superlativo (f. ac.)' },
  pessimos: { positivo: 'malus', grau: 'superlativo (m. pl. ac.)' },
  pessimas: { positivo: 'malus', grau: 'superlativo (f. pl. ac.)' },
  pessimis: { positivo: 'malus', grau: 'superlativo (dat./abl. pl.)' },
  maior: { positivo: 'magnus', grau: 'comparativo (m./f.)' },
  maius: { positivo: 'magnus', grau: 'comparativo (n.)' },
  major: { positivo: 'magnus', grau: 'comparativo (m./f., grafia Vulgata)' },
  majus: { positivo: 'magnus', grau: 'comparativo (n., grafia Vulgata)' },
  maximus: { positivo: 'magnus', grau: 'superlativo' },
  minor: { positivo: 'parvus', grau: 'comparativo (m./f.)' },
  minus: { positivo: 'parvus', grau: 'comparativo (n.)' },
  minimus: { positivo: 'parvus', grau: 'superlativo' },
  plus: { positivo: 'multus', grau: 'comparativo (n.)' },
  plures: { positivo: 'multus', grau: 'comparativo (pl.)' },
  plurimus: { positivo: 'multus', grau: 'superlativo' },
};

// ERR-623: tabela dos graus irregulares, para a forma pesquisada (melior,
// optimus) ter célula e destaque, não só a nota.
const LA_GRAUS_TABELA: Record<string, [string, string, string]> = {
  bonus: ['melior', 'melius', 'optimus'],
  malus: ['peior', 'peius', 'pessimus'],
  magnus: ['maior', 'maius', 'maximus'],
  parvus: ['minor', 'minus', 'minimus'],
  multus: ['plures', 'plus', 'plurimus'],
};
function grausIrregularesTable(pos: string): MorphTable | null {
  const g = LA_GRAUS_TABELA[pos];
  if (!g) return null;
  const s = pos.slice(0, -2);
  const sup = g[2].slice(0, -2);
  return table(
    `Graus — ${pos} (comparativo e superlativo irregulares)`,
    ['grau', 'masc.', 'fem.', 'neutro'],
    [
      ['positivo', pos, `${s}a`, `${s}um`],
      ['comparativo', g[0], g[0], g[1]],
      ['superlativo', g[2], `${sup}a`, `${sup}um`],
    ],
    'O comparativo declina como a 3ª declinação (melior, melioris); o superlativo, como bonus, -a, -um.',
    'Adjetivo',
  );
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  const esp = adjetivoEspecial(word);
  const irreg = LA_GRAUS_TABELA[low];
  const g = grausRegulares(word, esp?.tema ?? word.slice(0, -2));
  // Comparativo e superlativo declinados: são formas que o texto usa (fortiorem, maximis).
  const graus = irreg
    ? [...(low === 'multus' ? [] : [comparativoTable(irreg[0], irreg[1])]), superlativoTable(irreg[2])]
    : g
      ? [comparativoTable(g.comp), superlativoTable(g.sup)]
      : [];
  return [...(esp ? tabelaEspecial(word, esp) : adjetivoBase(word)), ...graus];
}

/** Adjetivos em -er (miser, pulcher, acer) e de uma terminação (felix, vetus). */
function tabelaEspecial(word: string, a: NonNullable<ReturnType<typeof adjetivoEspecial>>): MorphTable[] {
  const s = a.tema;
  if (a.tipo === 'er12')
    return [
      table(
        `Adjetivo 1ª classe — ${word}, ${s}a, ${s}um`,
        ['caso', 'masc sg', 'fem sg', 'neutro sg', 'masc pl', 'fem pl', 'neutro pl'],
        [
          ['nominativo', word, `${s}a`, `${s}um`, `${s}i`, `${s}ae`, `${s}a`],
          ['genitivo', `${s}i`, `${s}ae`, `${s}i`, `${s}orum`, `${s}arum`, `${s}orum`],
          ['dativo', `${s}o`, `${s}ae`, `${s}o`, `${s}is`, `${s}is`, `${s}is`],
          ['acusativo', `${s}um`, `${s}am`, `${s}um`, `${s}os`, `${s}as`, `${s}a`],
          ['ablativo', `${s}o`, `${s}ā`, `${s}o`, `${s}is`, `${s}is`, `${s}is`],
          ['vocativo', word, `${s}a`, `${s}um`, `${s}i`, `${s}ae`, `${s}a`],
        ],
        s === word ? 'O -e- fica em todas as formas (miser, misera).' : `O -e- só aparece no nominativo masculino: ${word}, ${s}a.`,
        SEC_ADJ,
      ),
    ];
  const tres = a.tipo === 'er3';
  const cons = a.tipo === 'uma' && a.consonantal;
  return [
    table(
      tres ? `Adjetivo 2ª classe — ${word}, ${s}is, ${s}e` : `Adjetivo 2ª classe — ${word}, gen. ${s}is`,
      tres ? ['caso', 'masc sg', 'fem sg', 'neutro sg', 'm./f. pl', 'neutro pl'] : ['caso', 'm./f. sg', 'neutro sg', 'm./f. pl', 'neutro pl'],
      (
        [
          ['nominativo', word, `${s}is`, tres ? `${s}e` : word, `${s}es`, `${s}${cons ? 'a' : 'ia'}`],
          ['genitivo', `${s}is`, `${s}is`, `${s}is`, `${s}${cons ? 'um' : 'ium'}`, `${s}${cons ? 'um' : 'ium'}`],
          ['dativo', `${s}i`, `${s}i`, `${s}i`, `${s}ibus`, `${s}ibus`],
          ['acusativo', `${s}em`, `${s}em`, tres ? `${s}e` : word, `${s}es`, `${s}${cons ? 'a' : 'ia'}`],
          ['ablativo', cons ? `${s}e` : `${s}i${tres ? '' : ` / ${s}e`}`, cons ? `${s}e` : `${s}i`, cons ? `${s}e` : `${s}i${tres ? '' : ` / ${s}e`}`, `${s}ibus`, `${s}ibus`],
        ] as string[][]
      ).map((row) => (tres ? row : row.filter((_, i) => i !== 2))),
      tres
        ? `Três terminações no nominativo: masculino ${word}, feminino ${s}is, neutro ${s}e.`
        : cons
          ? `Uma terminação para os três gêneros; tema em consoante (gen. pl. ${s}um).`
          : 'Uma terminação no nominativo para os três gêneros.',
      SEC_ADJ,
    ),
  ];
}

function adjetivoBase(word: string): MorphTable[] {
  const low = word.toLowerCase();
  if (low.endsWith('us')) {
    const s = word.slice(0, -2);
    const graus = grausIrregularesTable(low);
    return [
      ...(graus ? [graus] : []),
      table(
        `Adjetivo 1ª classe — ${word} (bonus, -a, -um)`,
        ['caso', 'masc sg', 'fem sg', 'neutro sg', 'masc pl', 'fem pl', 'neutro pl'],
        [
          ['nominativo', `${s}us`, `${s}a`, `${s}um`, `${s}i`, `${s}ae`, `${s}a`],
          ['genitivo', `${s}i`, `${s}ae`, `${s}i`, `${s}orum`, `${s}arum`, `${s}orum`],
          ['dativo', `${s}o`, `${s}ae`, `${s}o`, `${s}is`, `${s}is`, `${s}is`],
          ['acusativo', `${s}um`, `${s}am`, `${s}um`, `${s}os`, `${s}as`, `${s}a`],
          ['ablativo', `${s}o`, `${s}ā`, `${s}o`, `${s}is`, `${s}is`, `${s}is`],
          // ERR-429: o vocativo masc. sg. de -us é -e (bone).
          ['vocativo', `${s}e`, `${s}a`, `${s}um`, `${s}i`, `${s}ae`, `${s}a`],
        ],
        LA_GRAUS_IRREGULARES[low] ?? 'Adjetivo de três terminações: masculino -us, feminino -a, neutro -um.',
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
      'Masculino e feminino iguais; neutro em -e. Ablativo em -i.',
      SEC_ADJ,
    ),
  ];
}

const IRREG_VERBS: Record<string, { label: string; tables: MorphTable[]; notes: string[] }> = semProto(IRREG_VERBS_JSON) as unknown as Record<string, { label: string; tables: MorphTable[]; notes: string[] }>;

const LA_3RD_DECL: Record<string, { stem: string; neuter?: boolean; gloss: string }> = semProto(LA_3RD_DECL_JSON) as unknown as Record<string, { stem: string; neuter?: boolean; gloss: string }>;

const LA_VULG_SURFACE: Record<string, string> = semProto(LA_VULG_SURFACE_JSON) as unknown as Record<string, string>;

const LA_VULG_PROPER: Record<string, string> = semProto(LA_VULG_PROPER_JSON) as unknown as Record<string, string>;

const LA_VULG_INVARIANT: Record<string, { kind: LatinKind; gloss: string }> = semProto(LA_VULG_INVARIANT_JSON) as unknown as Record<string, { kind: LatinKind; gloss: string }>;

const LA_PURE_US_NOUNS = new Set<string>(LA_PURE_US_NOUNS_JSON);

const ehSegundaConhecida = (w: string) => Boolean(LA_GLOSS[w]) || LA_PURE_US_NOUNS_JSON.includes(w);

export function analyzeLatinWord(raw: string, genOverride?: string, posHint?: string): LatinAnalysis {
  // ERR-428: mácron e breve (terrā, bonā) não mudam a palavra: tira na entrada.
  raw = (raw || '').normalize('NFD').replace(/[\u0304\u0306]/g, '').normalize('NFC');
  if (!genOverride && (posHint === 'noun' || posHint === 'adjective')) {
    const n = nominalComClasse(raw, posHint);
    if (n) return n;
  }
  // populo, regno: dativo/ablativo da 2ª, não substantivo novo em -o.
  if (!genOverride && posHint !== 'verb') {
    const nom = nominativoDaSegunda(chaveLa(raw), ehSegundaConhecida);
    if (nom) {
      const base = analyzeLatinWord(nom, undefined, 'noun');
      if (base.tables.length) return { ...base, notes: [`Forma flexionada de ${nom}.`, ...base.notes] };
    }
  }
  const _laLow = (raw || '').trim().replace(/Æ/g, 'Ae').replace(/Œ/g, 'Oe').replace(/æ/g, 'ae').replace(/œ/g, 'oe').toLowerCase();

  // LA-SYS-01/02/03/05/07/08 — casos pontuais de regressão (auditoria de gramática).
  // Resolvidos diretamente antes das heurísticas gerais, para não depender da
  // ordem dos blocos de substantivo/adjetivo/verbo.
  const LA_PUNCTUAL: Record<string, { lemma: string; kind: LatinKind; gloss?: string; tables?: 'pronoun' | 'verb' | 'noun' }> = semProto(LA_PUNCTUAL_JSON) as unknown as Record<string, { lemma: string; kind: LatinKind; gloss?: string; tables?: 'pronoun' | 'verb' | 'noun' }>;
  // ERR-457: formas da 5ª declinação (fidei, diei, rem, rebus) → nominativo.
  {
    const q = new RegExp(`^(${[...LA_QUINTA].map((w) => w.slice(0, -2)).join('|')})(ei|em|e|erum|ebus)$`).exec(_laLow);
    if (q && !LA_PUNCTUAL[_laLow] && !(q[1] === 'r' && q[2] === 'e')) {
      const lema = `${q[1]}es`;
      const base = analyzeLatinWord(lema, genOverride, posHint);
      if (base && base.kind !== 'unknown') {
        const caso: Record<string, string> = { ei: 'genitivo/dativo singular', em: 'acusativo singular', e: 'ablativo singular', erum: 'genitivo plural', ebus: 'dativo/ablativo plural' };
        return { ...base, notes: [`${_laLow}: ${caso[q[2]]} de ${lema} (5ª declinação).`, ...(base.notes ?? [])] };
      }
    }
  }
  // ERR-589/732: graus comparativos/superlativos irregulares (melior → bonus, major/maior → magnus).
  const _laLowI = _laLow.replace(/j/g, 'i');
  const grauIrreg = LA_GRAU_PARA_POSITIVO[_laLow] ?? LA_GRAU_PARA_POSITIVO[_laLowI];
  if (grauIrreg) {
    const notaGrau = LA_GRAUS_IRREGULARES[grauIrreg.positivo];
    return {
      lemma: grauIrreg.positivo,
      kind: 'adjective',
      stem: grauIrreg.positivo.replace(/us$/, ''),
      tables: adjectiveTables(grauIrreg.positivo),
      notes: [
        `${_laLow}: ${grauIrreg.grau} irregular de ${grauIrreg.positivo}.${_laLow !== _laLowI ? ` (grafia com j equivalente a ${_laLowI})` : ''}`,
        ...(notaGrau ? [notaGrau] : []),
      ],
      gloss: LA_GLOSS[grauIrreg.positivo],
    };
  }
  // ERR-732: tabela dedicada para ego (evita agregar 85 formas da lista genérica de pronomes).
  if (_laLow === 'ego') {
    return {
      lemma: 'ego',
      kind: 'pronoun',
      stem: 'e',
      tables: [
        table(
          'Pronome pessoal — ego',
          ['Caso', '1ª sg.', '1ª pl. (nos)'],
          [
            ['Nominativo', 'ego', 'nos'],
            ['Genitivo', 'mei', 'nostrum / nostri'],
            ['Dativo', 'mihi', 'nobis'],
            ['Acusativo', 'me', 'nos'],
            ['Ablativo', 'me (mecum)', 'nobis (nobiscum)'],
          ],
          'Pronome pessoal de 1ª pessoa. mecum = ego + cum (comigo).',
          'Pronome',
        ),
      ],
      notes: ['Pronome pessoal de 1ª pessoa do singular (ego). mecum = ego + cum (comigo).'],
      gloss: 'eu',
    };
  }
  const punt = LA_PUNCTUAL[_laLow];
  if (punt) {
    if (_laLow === 'factumque' || _laLow === 'benedixitque') {
      const base = analyzeLatinWord(punt.lemma, genOverride);
      if (base && /verb/.test(base.kind)) {
        return {
          ...base,
          lemma: punt.lemma,
          kind: punt.kind as LatinKind,
          notes: [`Enclítico: -que (“e”) separado de ${_laLow.slice(0, -3)}.`, ...(base.notes ?? [])],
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
        notes: [_laLow === 'quicumque' ? 'quicumque = qui + -cumque: relativo indefinido; só a primeira parte se declina (cuiuscumque, cuicumque).' : `“${raw.trim()}” é forma de quis, quid.`],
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
  // odi, memini: só têm perfectum, com sentido de presente (odeio, lembro-me).
  if (/^(odi|odisse|memini|meminisse)$/.test(_laLow)) {
    const perf = _laLow.startsWith('o') ? 'od' : 'memin';
    const tables = tabelasCompletasLa({ display: `${perf}isse`, conj: 'c3', tema: '', inf: '', perf, semPassiva: true }).slice(0, 1);
    if (perf === 'memin')
      tables.push(table('Imperativo — meminisse', ['pessoa', 'forma'], [['tu', 'memento'], ['vós', 'mementote']], undefined, 'Verbo'));
    return {
      lemma: `${perf}i`,
      kind: 'verb-irregular',
      stem: perf,
      tables,
      notes: [`Verbo defectivo: só tem as formas do perfeito, com sentido de presente (${perf === 'od' ? 'odeio' : 'lembro-me'}).`],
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
        ...irregularLa('ferre', '', '', ''),
      ],
      notes: ['Verbo irregular: fero, ferre, tuli, latum (“levar, trazer, suportar”).'],
    };
  }
  if (!genOverride && _laLow === 'nemo') return nominalComClasse('nemo', 'noun')!;
  if (!genOverride && LA_3RD_DECL[_laLow]) {
    const info = LA_3RD_DECL[_laLow];
    const t = terceira(_laLow) ?? { tema: info.stem, neutro: !!info.neuter, temaI: LA_I_STEM.has(_laLow) };
    return {
      lemma: _laLow,
      kind: 'noun',
      stem: t.tema,
      tables: tabelasDaTerceira(_laLow, t),
      notes: [_laLow === 'vis' ? NOTA_VIS : `3ª declinação (tema ${t.tema}-): ${info.gloss}.`],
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
  if (low.length > 4 && low.endsWith('que') && !/^(quisque|quidque|utrumque|quandoque|utique|hucusque|quousque|quoadusque|adhucusque|qu[a-z]*cumque|ubicumque|undecumque|denique|itaque|undique|quoque|neque|atque|absque|usque|namque|plerumque|ubique|uterque)$/.test(low)) {
    const base = low.slice(0, -3);
    const got = analyzeLatinWord(base, genOverride);
    if (got && got.tables.length && got.kind !== 'unknown') {
      return {
        ...got,
        notes: [`Enclítico: -que (“e”) separado de ${base}.`, ...got.notes],
      };
    }
  }
  // Formas verbais frequentes cuja superfície é idêntica a um nominativo
  // (creo = "eu crio", não o substantivo *creo). A glosa do infinitivo vem
  // abaixo, para não herdar "criou" do particípio.
  const SURFACE_VERB: Record<string, string> = semProto(SURFACE_VERB_JSON) as unknown as Record<string, string>;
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
  // O dicionário cita o verbo na 1ª pessoa (mitto): conjuga pelo infinitivo e guarda o lema.
  const inf = LA_1SG[low];
  if (inf && low !== 'sum' && (!posHint || posHint === 'verb') && (posHint === 'verb' || !LA_1SG_OU_NOME.test(low))) {
    // jaceo e pareo (2ª) têm o infinitivo escrito igual ao de jacio e pario (3ª em -io);
    // conjugam-se como taceo, trocado o tema.
    const homografo = low === 'jaceo' ? 'jac' : low === 'pareo' ? 'par' : null;
    const v: LatinAnalysis = homografo
      ? JSON.parse(JSON.stringify({ ...analyzeLatinWord('tacere', undefined, 'verb'), gloss: undefined }).replace(/tac(?=[eiu])/g, homografo))
      : analyzeLatinWord(inf, undefined, 'verb');
    if (v.tables.length && /verb/.test(v.kind)) {
      return {
        ...v,
        lemma: clean,
        gloss: LA_GLOSS[low] ?? v.gloss,
        notes: [`Infinitivo: ${inf}.`, ...v.notes],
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
  const ADJ_IS = new Set<string>(ADJ_IS_JSON);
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
      tables: [...irr.tables, ...irregularLa(low, '', '', '')],
      notes: [...irr.notes, ...(gloss ? [`Significado base: ${gloss}.`] : [])],
      gloss,
    };
  }

  const compIrr = LA_COMPOUND[low];
  if (compIrr && IRREG_VERBS[compIrr.base]) {
    const { base, perfeito, participio } = compIrr;
    const pre = low.slice(0, low.length - base.length);
    // offerre: ob- diante de tul-/lat- (obtuli, oblatus); o resto leva of-.
    const tables = tabelasDoComposto(IRREG_VERBS[base].tables, base, low).map((t) => ({
      ...t,
      rows: t.rows.map((r) =>
        r.map((c, i) =>
          i === 0 || t.head[i] === 'nota'
            ? c
            : c
                .replace(`${pre}tul`, `${perfeito ?? pre}tul`)
                .replace(`${pre}lat`, `${participio ?? pre}lat`)
                .replace(/^(.*)ii\/ivi$/, '$1ii / $1ivi'),
        ),
      ),
    }));
    return {
      lemma: low,
      kind: 'verb-irregular',
      stem: low,
      tables: [...tables, ...irregularLa(base, pre, perfeito ?? pre, participio ?? pre)],
      notes: [`Composto de ${base}.`, ...(gloss ? [`Significado base: ${gloss}.`] : [])],
      gloss,
    };
  }

  // Infinitivo passivo de verbo ativo conhecido (dari, vocari, regi → dare, vocare, regere).
  if (low.endsWith('ri') && !LA_DEPOENTES.has(low) && (!posHint || posHint === 'verb')) {
    const ativo = `${low.slice(0, -1)}e`;
    if (LA_INFINITIVOS.has(ativo)) {
      const b = analyzeLatinWord(ativo, undefined, 'verb');
      return { ...b, notes: [`Infinitivo passivo de ${ativo}.`, ...b.notes] };
    }
  }
  // Infinitivos depoentes: -ari (1ª), -eri (2ª), -iri (4ª), -i (3ª)
  if (LA_DEPOENTES.has(low) || /ari$|eri$|iri$/.test(low)) {
    return {
      lemma: low,
      kind: 'verb-deponent',
      stem: low.replace(/(ari|eri|iri|i)$/, ''),
      tables: [...deponentTables(low, conjDepoente(low)), ...completoDepoente(low)],
      notes: gloss ? [`Significado base: ${gloss}.`] : [],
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
    const isIo = conj === 'c3io';
    const tables = [
      ...infectumTables(low, conj, isIo ? stem + 'i' : stem),
      ...perfectumTables(low, perf, certain, part2),
      ...subjTables(low, conj, stem, low),
      ...nominalTables(low, conj, stem, low, part2, false, perf),
      ...tabelasCompletasLa({ display: low, conj, tema: stem, inf: low, perf, part: part2 }),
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
  const FINITE: Record<string, string> = semProto(FINITE_JSON) as unknown as Record<string, string>;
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
  // ERR-224: 3ª declinação em -tas flexionada (caritate, veritatem -> caritas, veritas).
  const tat = !genOverride && LA_GLOSS[low] === undefined ? low.match(/^(.{2,})tat(e|em|is|i|es|um|ibus)$/) : null;
  if (tat) {
    const lema = `${clean.slice(0, tat[1].length)}tas`;
    const { tables, notes } = nounDeclension(lema, `${clean.slice(0, tat[1].length)}tatis`);
    return {
      lemma: lema,
      kind: 'noun',
      stem: `${clean.slice(0, tat[1].length)}tat`,
      tables,
      notes: [`${clean} → ${lema} (3ª declinação).`, ...notes],
      gloss: LA_GLOSS[lema.toLowerCase()],
    };
  }
  // ERR-224: adjetivo de 1ª/2ª flexionado (bonum, bona, boni -> bonus).
  const adjFlex =
    posHint === 'adjective' && !low.endsWith('us') && !/(ia|ium|ibus|e|es|is)$/.test(low)
      ? low.match(/^(.{2,}?)(orum|arum|um|ae|am|os|as|a|i|o)$/)
      : null;
  if (adjFlex && !(ADJ_IS_JSON as string[]).includes(`${adjFlex[1]}is`)) {
    const lema = `${clean.slice(0, adjFlex[1].length)}us`;
    return {
      lemma: lema,
      kind: 'adjective',
      stem: clean.slice(0, adjFlex[1].length),
      tables: adjectiveTables(lema),
      notes: [`${clean} → ${lema} (adjetivo de 1ª e 2ª declinação: -us, -a, -um).`],
      gloss: LA_GLOSS[lema.toLowerCase()],
    };
  }
  // ERR-590: 2ª declinação neutra no genitivo -i (regni -> regnum).
  if (!genOverride && LA_GLOSS[low] === undefined && low.endsWith('i') && low.length >= 3) {
    const neutCand = `${low.slice(0, -1)}um`;
    if (LA_GLOSS[neutCand] !== undefined) {
      const lema = `${clean.slice(0, -1)}um`;
      const { tables, notes } = nounDeclension(lema, genOverride);
      return {
        lemma: lema,
        kind: 'noun',
        stem: clean.slice(0, -1),
        tables,
        notes: [`${clean} → ${lema} (2ª declinação neutra, genitivo singular em -i).`, ...notes],
        gloss: LA_GLOSS[neutCand],
      };
    }
  }
  // Substantivo / adjetivo
  if (
    (LA_GLOSS[low] !== undefined ||
      /(a|us|um|er|ir|es|u|o|ex|ix|as|ns|rs|ps|bs|cs|x|men|tio|sio|tas)$/.test(low))
  ) {
    const isPureNoun = LA_PURE_US_NOUNS.has(low) || Object.hasOwn(LA_4TH_DECL, low) || posHint === 'noun';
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

  // ERR-623: forma oblíqua de 3ª declinação conhecida (pacem → pax, regem → rex)
  // que nenhuma regra acima reconheceu.
  const terc = LA_3RD_FORM_OF()[low];
  if (terc && posHint !== 'verb') {
    const base = analyzeLatinWord(terc, genOverride, posHint);
    if (base.tables.length) return { ...base, notes: [`Forma flexionada de ${terc}.`, ...base.notes] };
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

let laTercIdx: Record<string, string> | null = null;
function LA_3RD_FORM_OF(): Record<string, string> {
  if (laTercIdx) return laTercIdx;
  const idx: Record<string, string> = semProto({});
  for (const [lemma, info] of Object.entries(LA_3RD_DECL)) {
    const ends = info.neuter ? ['is', 'i', 'e', 'a', 'um', 'ibus'] : ['is', 'i', 'em', 'e', 'es', 'um', 'ibus'];
    for (const e of ends) {
      const f = `${info.stem}${e}`;
      if (f !== lemma && f.length >= 4 && !idx[f]) idx[f] = lemma;
    }
  }
  laTercIdx = idx;
  return idx;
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
  [...new Set([...Object.keys(IRREG_VERBS), ...Object.keys(PERFECT_STEM), ...LA_DEPOENTES])],
  (l) => analyzeLatinWord(l),
);
export const latinLemmaIndex = latinIdx;

export function latinLemmaOfForm(form: string): string[] {
  const low = form
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe');
  const lowI = low.replace(/j/g, 'i');
  const grau = LA_GRAU_PARA_POSITIVO[low] ?? LA_GRAU_PARA_POSITIVO[lowI];
  if (grau) return [grau.positivo];
  const surfaces = [low];
  if (lowI !== low) surfaces.push(lowI);
  // Enclítica -que: "dixitque" aponta para dicere, não para um lema dixitque.
  if (low.endsWith('que') && low.length > 4) surfaces.push(low.slice(0, -3));
  return [...new Set(lemmaOfForm(latinIdx(), analyzeLatinWord, isLaVerb, surfaces))];
}
