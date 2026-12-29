// Motor local de morfologia do espanhol (offline-first).
// Verbo: presente, pretérito perfecto simple, imperfecto, futuro, condicional,
// subjuntivo (presente + imperfecto -ra), imperativo, infinitivo/gerundio/participio.
// Ditongação (e→ie, o→ue, e→i) + irregulares frequentes (ser, estar, ir, haber,
// tener, hacer, decir...). Substantivo: gênero + plural. Adjetivo: grau.
// Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
import { semProto } from '../semProto';
import ES_PRIMEIRA_PESSOA_GO_JSON from '../../../tabelas/es/primeira-pessoa-go.json';
import INVARIANT_DEMONSTRATIVES_JSON from '../../../tabelas/es/demonstrativos.json';
import NOMINAL_EXCEPTIONS_JSON from '../../../tabelas/es/substantivos-excecao.json';
import FIXED_NOUNS_JSON from '../../../tabelas/es/substantivos-fixos.json';
import ES_COMPOUND_JSON from '../../../tabelas/es/verbos-compostos.json';
import ES_PART_JSON from '../../../tabelas/es/participios-irregulares.json';
import { tabelasDoComposto } from './compostos';
import SPANISH_KIND_LABEL_JSON from '../../../tabelas/es/rotulos.json';
import ES_KNOWN_INF_JSON from '../../../tabelas/es/infinitivos.json';
import IRREG_STEM_JSON from '../../../tabelas/es/verbos-radicais.json';
import FULL_IRREG_JSON from '../../../tabelas/es/verbos-irregulares.json';
import ES_SG_S_JSON from '../../../tabelas/es/singulares-em-s.json';
import ES_NOUN_PL_JSON from '../../../tabelas/es/plurais.json';
import ES_IRREG_SURFACE_JSON from '../../../tabelas/es/formas-verbais.json';
import ES_CLIT_JSON from '../../../tabelas/es/cliticos.json';
import { indexLookup, lazyLemmaIndex, lemmaOfForm } from '../fullIndex';
import { buildFullVerbTables } from '../fullVerbTables';
import { stripTrailingClitics } from '../decliticize';
import type { MorphAnalyzeOptions } from '../adapters';
import {
  applyEsOrtho,
  computeStemChangePair,
  ES_STEM_CHANGE,
} from './spaMorphRules';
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
import { verbLemma } from '../verbLemmas';
export type { MorphTable } from '../morph-common';

export type SpanishKind = 'verb' | 'verb-irregular' | 'noun' | 'adjective' | 'unknown';

export interface SpanishAnalysis {
  lemma: string;
  kind: SpanishKind;
  stem: string;
  conj: string;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlEs = (lemma: string): string => wiktionaryUrl(lemma, 'Spanish');

export const SPANISH_KIND_LABEL: Record<SpanishKind, string> = semProto(SPANISH_KIND_LABEL_JSON) as unknown as Record<SpanishKind, string>;



// Infinitivos frequentes fora do grupo de irregulares, mas cujas formas
// flexionadas aparecem no texto (cumpliese → cumplir).
const ES_KNOWN_INF = new Set<string>(ES_KNOWN_INF_JSON);

// Ditongação / fechamento vocálico: construído sistematicamente via `ES_STEM_CHANGE`
// + exceções de pretérito forte.
const STEM_CHANGE: Record<string, [string, string]> = Object.fromEntries(
  Object.entries(ES_STEM_CHANGE).map(([inf, kind]) => [inf, computeStemChangePair(inf, kind)]),
);
STEM_CHANGE.querer = ['quier', 'quis'];
STEM_CHANGE.decir = ['dig', 'dij'];
STEM_CHANGE.venir = ['veng', 'vin'];

interface IrregSpec {
  presStem: string;
  pretStem: string;
  futStem: string;
  part: string;
  gerund: string;
  subjPres?: string[];
}
// -go no presente, -j- no pretérito, futuro com síncope
const IRREG_STEM: Record<string, IrregSpec> = semProto(IRREG_STEM_JSON) as unknown as Record<string, IrregSpec>;

function endings(conj: string) {
  if (conj === 'ar') {
    return {
      pres: ['o', 'as', 'a', 'amos', 'áis', 'an'],
      pret: ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'],
      imp: ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'],
      subj: ['e', 'es', 'e', 'emos', 'éis', 'en'],
      impSubj: ['ara', 'aras', 'ara', 'áramos', 'arais', 'aran'],
      ger: 'ando',
      part: 'ado',
      impTu: null as string | null,
      impVos: 'ad',
    };
  }
  const pres =
    conj === 'er' ? ['o', 'es', 'e', 'emos', 'éis', 'en'] : ['o', 'es', 'e', 'imos', 'ís', 'en'];
  return {
    pres,
    pret: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'],
    imp: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'],
    subj: ['a', 'as', 'a', 'amos', 'áis', 'an'],
    impSubj: ['iera', 'ieras', 'iera', 'iéramos', 'ierais', 'ieran'],
    ger: 'iendo',
    part: 'ido',
    impTu: null as string | null,
    impVos: conj === 'er' ? 'ed' : 'id',
  };
}

// Verbo composto -> verbo-base (mantener -> tener) e particípios irregulares (abrir -> abierto).
const COMPOUND: Record<string, string> = semProto(ES_COMPOUND_JSON) as unknown as Record<string, string>;
const PART_IRREG: Record<string, string> = semProto(ES_PART_JSON) as unknown as Record<string, string>;
const COMPOUND_ACCENT: Record<string, string> = {
  ten: 'tén', pon: 'pón', ven: 'vén', di: 'dice', ve: 'vé', ves: 'vés', vi: 'ví', vio: 'vió',
};

function conjVerb(display: string, stem: string, conj: string, spec?: IrregSpec): MorphTable[] {
  // Irregular completo (estar, ser, ir…): a tabela pronta vale para qualquer forma que caia aqui (estaba).
  if (Object.hasOwn(FULL_IRREG, display)) return fullIrregTables(display, FULL_IRREG[display]);
  const comp = spec ? undefined : COMPOUND[display];
  if (comp) {
    const b = analyzeSpanishWordImpl(comp, undefined, false);
    if (b?.tables.length) return tabelasDoComposto(b.tables, comp, display, COMPOUND_ACCENT);
  }
  const e = endings(conj);
  const sc = STEM_CHANGE[display];
  const presStem = spec?.presStem ?? sc?.[0] ?? stem;
  const pretStem = spec?.pretStem ?? sc?.[1] ?? stem;
  const futStem = spec?.futStem ?? display;
  // leído, caído: hiato leva acento; pidiendo, durmiendo: o gerúndio usa o tema do pretérito.
  const part = spec?.part ?? PART_IRREG[display] ?? stem + (/[aeo]$/.test(stem) && conj !== 'ar' ? 'ído' : e.part);
  const gerund = spec?.gerund ?? applyEsOrtho(display, conj === 'ir' ? pretStem : stem, conj, conj === 'ir' && /ñ$/.test(pretStem) ? 'endo' : e.ger);
  // presente: ditongo em tudo menos nosotros/vosotros + alternância ortográfica produtiva
  const pres = e.pres.map((en, i) => {
    const base = i === 3 || i === 4 ? stem : presStem;
    return applyEsOrtho(display, base, conj, en);
  });
  // 1ª sg com -go (tengo, pongo, hago, digo, salgo, traigo, caigo, oigo, vengo)
  const goVerbs: Record<string, string> = semProto(ES_PRIMEIRA_PESSOA_GO_JSON) as unknown as Record<string, string>;
  if (goVerbs[display]) {
    pres[0] = goVerbs[display];
  }
  // caber, valer, bendecir…: a 1ª pessoa sai do subjuntivo (quepa → quepo, bendiga → bendigo).
  if (conj !== 'ar' && !goVerbs[display] && spec?.subjPres?.[0].endsWith('a')) {
    pres[0] = spec.subjPres[0].replace(/a$/, 'o');
  }
  if (display === 'saber') pres[0] = 'sé';
  // ERR-344: oír/reír/freír acentuam o hiato na 1ª pl (oímos, reímos).
  if (/^(oír|reír|freír|sonreír|desoír)$/.test(display)) pres[3] = pres[3].replace(/imos$/, 'ímos');
  if (display === 'dar') pres[0] = 'doy';
  const pretEnd =
    conj === 'ar'
      ? ['é', 'aste', 'ó', 'amos', 'asteis', 'aron']
      : ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'];
  // pretérito forte: -e, -iste, -o, -imos, -isteis, -eron (tuv-, pus-, dij- sem acento no -o)
  // Com tema próprio na tabela, vale também o composto: conduj-, bendij-, satisfic-.
  const strongPret =
    /^(cup|tuv|pus|hic|quis|pud|sup|vin|anduv|estuv|traj|dij)$/.test(pretStem) ||
    (!!spec && /(cup|tuv|pus|hic|fic|quis|pud|sup|vin|duv|traj|dij|duj)$/.test(pretStem));
  let pret: string[];
  if (strongPret) {
    const jStem = pretStem.endsWith('j');
    pret = [
      `${pretStem}e`,
      `${pretStem}iste`,
      // hacer: hic- + o → hizo (c antes de o vira z).
      pretStem.endsWith('c') ? `${pretStem.slice(0, -1)}zo` : `${pretStem}o`,
      `${pretStem}imos`,
      `${pretStem}isteis`,
      jStem ? `${pretStem}eron` : `${pretStem}ieron`,
    ];
  } else {
    pret = pretEnd.map((en, i) => {
      // convirtió, convirtieron: o tema fechado vale também para o verbo com tema na tabela.
      const base = sc && (!spec || conj === 'ir') && (i === 2 || i === 5) ? pretStem : stem;
      if (/ñ$/.test(base) && i === 2) return `${base}ó`; // ciñó, riñó
      if (/ñ$/.test(base) && i === 5) return `${base}eron`;
      if (/[aeo]$/.test(base) && conj !== 'ar' && /^i[sm]/.test(en)) return `${base}í${en.slice(1)}`; // leíste, leímos
      return applyEsOrtho(display, base, conj, en);
    });
  }
  if (display === 'dar') pret = ['di', 'diste', 'dio', 'dimos', 'disteis', 'dieron'];
  const imp = e.imp.map((en) => stem + en);
  const fut = ['é', 'ás', 'á', 'emos', 'éis', 'án'].map((en) => futStem + en);
  const cond = ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'].map((en) => futStem + en);
  const subjEnd = e.subj;
  const subj = subjEnd.map((en, i) => {
    if (spec?.subjPres) return spec.subjPres[i];
    if (goVerbs[display] && !spec?.subjPres) {
      const base = pres[0].replace(/o$/, '');
      return base + en;
    }
    // ERR-138: irregular sem subjuntivo explícito ditonga como o presente
    // (quiera/quieras/quieran; nunca *quera).
    if (spec) {
      return applyEsOrtho(display, i === 3 || i === 4 ? stem : presStem, conj, en);
    }
    const base =
      sc && !spec
        ? i === 3 || i === 4
          ? ES_STEM_CHANGE[display] === 'e>ie/i' || ES_STEM_CHANGE[display] === 'o>ue/u' || ES_STEM_CHANGE[display] === 'e>i'
            ? pretStem
            : stem
          : presStem
        : stem;
    return applyEsOrtho(display, base, conj, en);
  });
  // Tema forte em -j- perde o -i- da desinência (trajera/trajese, dijera).
  const jDrop = (pst: string, en: string) =>
    conj !== 'ar' && /[jñ]$/.test(pst) && /^i[eé]/.test(en) ? en.slice(1) : en;
  const impSubj = e.impSubj.map((en) => {
    // pidiera, pidieras…: o tema fechado vale para todas as pessoas.
    // andar: anduviera, com desinência de -er/-ir.
    const fim = conj === 'ar' && strongPret ? en.replace(/^a/, 'ie').replace(/^á/, 'ié') : en;
    return applyEsOrtho(display, pretStem, conj, jDrop(pretStem, fim));
  });
  // Variante -se do imperfeito do subjuntivo (cumpliese, hablases…): o
  // motor só gerava -ra, e a forma virava substantivo na Gramática.
  const seEnd =
    conj === 'ar'
      ? ['se', 'ses', 'se', 'semos', 'seis', 'sen']
      : ['iese', 'ieses', 'iese', 'iésemos', 'ieseis', 'iesen'];
  const impSubjSe = seEnd.map((en, i) => {
    const pst = pretStem;
    const forte = conj === 'ar' && strongPret;
    const ending =
      forte ? `ie${en}`.replace('iesemos', 'iésemos') : conj !== 'ar' ? jDrop(pst, en) : i === 3 ? 'ásemos' : `a${en}`;
    return applyEsOrtho(display, pst, conj, ending);
  });
  const impTuFixed =
    display === 'decir'
      ? 'di'
      : display === 'hacer'
        ? 'haz'
        : display === 'poner'
          ? 'pon'
          : display === 'salir'
            ? 'sal'
            : display === 'tener'
              ? 'ten'
              : display === 'venir'
                ? 'ven'
                : display === 'ser'
                  ? 'sé'
                  : display === 'ir'
                    ? 've'
                    : display === 'oír'
                      ? 'oye'
                      : pres[2];
  // ERR-154: dar é -ar mas conjuga o pretérito e o subjuntivo imperfeito como
  // -er/-ir (diera, diese), e os monossílabos não levam acento (dais, deis),
  // salvo dé (subjuntivo, distinto da preposição de).
  if (display === 'dar') {
    pres.splice(0, 6, 'doy', 'das', 'da', 'damos', 'dais', 'dan');
    subj.splice(0, 6, 'dé', 'des', 'dé', 'demos', 'deis', 'den');
    impSubj.splice(0, 6, 'diera', 'dieras', 'diera', 'diéramos', 'dierais', 'dieran');
    impSubjSe.splice(0, 6, 'diese', 'dieses', 'diese', 'diésemos', 'dieseis', 'diesen');
  }
  return [
    table(`Presente do indicativo — ${display}`, HEAD6, [['ativo', ...pres]], undefined, SEC_IND),
    table(
      `Pretérito perfecto simple — ${display}`,
      HEAD6,
      [['ativo', ...pret]],
      undefined,
      SEC_IND,
    ),
    table(`Pretérito imperfecto — ${display}`, HEAD6, [['ativo', ...imp]], undefined, SEC_IND),
    table(
      `Futuro / condicional — ${display}`,
      ['tempo', ...HEAD6.slice(1)],
      [
        ['futuro', ...fut],
        ['condicional', ...cond],
      ],
      futStem === display || futStem === display.normalize('NFD').replace(/\u0301/g, '').normalize('NFC')
        ? `Futuro e condicional usam o tema do infinitivo (${futStem}-).`
        : `Futuro e condicional usam radical irregular (${futStem}-).`,
      SEC_IND,
    ),
    table(
      `Subjuntivo — ${display}`,
      ['modo', ...HEAD6.slice(1)],
      [
        ['presente', ...subj],
        ['imperfecto (-ra)', ...impSubj],
        ['imperfecto (-se)', ...impSubjSe],
      ],
      undefined,
      SEC_SUBJ,
    ),
    table(
      `Imperativo · formas nominais — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo tú', impTuFixed],
        ['imperativo Ud.', subj[2]],
        ['imperativo vosotros', /[aeo]$/.test(stem) && conj !== 'ar' ? `${stem}${conj === 'ir' ? 'íd' : 'ed'}` : stem + e.impVos],
        ['imperativo Uds.', subj[5]],
        ['infinitivo', display],
        ['gerúndio', gerund],
        ['particípio', part],
      ],
      `Perfeitos com haber + particípio (he ${part}); progressivo com estar + gerúndio.`,
      SEC_IMP,
    ),
  ];
}

const FULL_IRREG: Record<
  string,
  {
    label: string;
    pres: string[];
    pret: string[];
    imp: string[];
    fut: string[];
    cond: string[];
    subj: string[];
    impSubj: string[];
    impSubjSe?: string[];
    impTu: string;
    impVos: string;
    ger: string;
    part: string;
    notes: string[];
  }
> = semProto(FULL_IRREG_JSON) as unknown as Record<
  string,
  {
    label: string;
    pres: string[];
    pret: string[];
    imp: string[];
    fut: string[];
    cond: string[];
    subj: string[];
    impSubj: string[];
    impSubjSe?: string[];
    impTu: string;
    impVos: string;
    ger: string;
    part: string;
    notes: string[];
  }
>;

function fullIrregTables(display: string, s: (typeof FULL_IRREG)['ser']): MorphTable[] {
  const tables = buildFullVerbTables({
    display,
    persons: HEAD6.slice(1),
    labels: {
      fut: 'Futuro / condicional',
      subj: 'Subjuntivo',
      imperative: 'Imperativo · formas nominais',
      futRow: 'futuro',
      condRow: 'condicional',
      subjPresRow: 'presente',
      subjImpRow: 'imperfecto (-ra)',
    },
    sections: { ind: SEC_IND, subj: SEC_SUBJ, imp: SEC_IMP },
    indicative: [
      { label: 'Presente do indicativo', forms: s.pres },
      { label: 'Pretérito perfecto simple', forms: s.pret },
      { label: 'Pretérito imperfecto', forms: s.imp },
    ],
    fut: s.fut,
    cond: s.cond,
    subj: s.subj,
    impSubj: s.impSubj,
    imperativeRows: [
      ...(display === 'haber' ? [['impessoal (há / existe)', 'hay'] as [string, string]] : []),
      ['imperativo tú', s.impTu],
      ['imperativo Ud.', s.subj[2]],
      ['imperativo vosotros', s.impVos],
      ['imperativo Uds.', s.subj[5]],
      ['infinitivo', display],
      ['gerúndio', s.ger],
      ['particípio', s.part],
    ],
  });
  if (s.impSubjSe?.length === 6) {
    const subjTable = tables.find((t) => t.caption.startsWith('Subjuntivo —'));
    if (subjTable) {
      subjTable.rows.push(['imperfecto (-se)', ...s.impSubjSe]);
    }
  }
  return tables;
}

let esNounPlReverse: Map<string, string> | null = null;

function nounTables(word: string): { tables: MorphTable[]; notes: string[]; gender: string } {
  const low = word.toLowerCase();
  const genderOverrides: Record<string, string> = {
    luz: 'feminino',
    país: 'masculino',
  };
  let gender = genderOverrides[low] ?? 'masculino / feminino (indefinido)';
  if (!genderOverrides[low]) {
    if (/(o|or|aje|ambre|ema|oma|ista)$/.test(low)) gender = 'masculino (provável)';
    if (/(a|ad|ud|umbre|ie|sis|itis|triz|esa|isa|ina)$/.test(low)) gender = 'feminino (provável)';
    if (low.endsWith('ista')) gender = 'comum de dois gêneros';
  }
  let plural = word + 's';
  if (!esNounPlReverse) {
    esNounPlReverse = new Map();
    for (const k of Object.keys(ES_NOUN_PL)) {
      const v = ES_NOUN_PL[k];
      if (!esNounPlReverse.has(v)) esNounPlReverse.set(v, k);
    }
  }
  const irregPl = esNounPlReverse.get(low);
  if (irregPl) plural = irregPl;
  else if (/[aeiouáéíóú]s$/.test(low)) plural = word;
  else if (/[áéíóú][ns]$/.test(low)) {
    const deacc: Record<string, string> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' };
    plural = `${word.slice(0, -2)}${deacc[word.slice(-2, -1).toLowerCase()] ?? word.slice(-2, -1)}${word.slice(-1)}es`;
  }
  else if (/[z]$/.test(low)) plural = word.slice(0, -1) + 'ces';
  else if (/[^aeiouáéíóú]$/.test(low)) plural = word + 'es';
  return {
    tables: [
      nounNumberTable({
        word,
        plural,
        note: `Gênero: ${gender}.`,
        section: SEC_NOUN,
      }),
    ],
    notes: [
      `Plural regular: -s após vogal átona, -es após consoante (árbol→árboles), -z→-ces (luz→luces).`,
    ],
    gender,
  };
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  if (low === 'mejor' || low === 'mejores') {
    return [
      adjectiveGenderTable({
        word: 'mejor',
        masc: 'mejor',
        fem: 'mejor',
        mpl: 'mejores',
        fpl: 'mejores',
        note: 'Comparativo irregular invariável em gênero de bueno (no lugar de *más bueno); plural: mejores.',
        section: SEC_ADJ,
      }),
    ];
  }
  let masc = word,
    fem = word,
    mpl = word,
    fpl = word;
  if (low.endsWith('o')) {
    fem = word.slice(0, -1) + 'a';
    mpl = word.slice(0, -1) + 'os';
    fpl = word.slice(0, -1) + 'as';
  } else if (low.endsWith('a')) {
    masc = word.slice(0, -1) + 'o';
    mpl = masc + 's';
    fpl = word + 's';
  } else if (
    (low.endsWith('or') || low.endsWith('és') || low.endsWith('ín') || low.endsWith('ón')) &&
    !/(ción|sión|xón)$/.test(low)
  ) {
    fem = word + 'a';
    mpl = word + 'es';
    fpl = fem + 's';
  } else {
    mpl = word + 's';
    fpl = word + 's';
  }
  return [
    adjectiveGenderTable({
      word,
      masc,
      fem,
      mpl,
      fpl,
      note: 'Grau: más/menos + adjetivo; superlativo el/la más…; -ísimo (buenísimo).',
      section: SEC_ADJ,
    }),
  ];
}

const ES_SG_S = new Set<string>(ES_SG_S_JSON);
const ES_NOUN_PL: Record<string, string> = semProto(ES_NOUN_PL_JSON) as unknown as Record<string, string>;
const ACUTE: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };

/** Singular de um plural nominal espanhol, ou null. */
export function spanishNounSingular(word: string): string | null {
  const w = word.toLowerCase();
  if (ES_NOUN_PL[w]) return ES_NOUN_PL[w];
  if (ES_SG_S.has(w) || w.length < 4 || !w.endsWith('s')) return null;
  if (w.endsWith('ces')) return w.slice(0, -3) + 'z';
  // corazones→corazón, naciones→nación (acento volta na última sílaba).
  const on = w.match(/^(.*)([aeiou])(n|s)es$/);
  if (on && /(ion|on)es$/.test(w)) return on[1] + ACUTE[on[2]] + on[3];
  if (/[bcdfgptv][rl]es$/.test(w)) return w.slice(0, -1); // hombres, padres
  if (/[aeiouáéíóú][dlnrjy]es$/.test(w)) return w.slice(0, -2); // ciudades, mares, mujeres
  if (/[aeiouáéíóú]s$/.test(w)) return w.slice(0, -1); // cielos, aguas, calles, tardes
  return null;
}

function esAdjectiveBase(word: string): string {
  const low = word.toLowerCase();
  if (low.endsWith('os') && low.length > 4) return low.slice(0, -1);
  if (low.endsWith('as') && low.length > 4) return `${low.slice(0, -2)}o`;
  if (low.endsWith('es') && /(ores|eses|ines|ones)$/.test(low)) return low.slice(0, -2);
  if (low.endsWith('es') && low.length > 4) return low.slice(0, -1);
  return low;
}

const ES_IRREG_SURFACE: Record<string, string> = semProto(ES_IRREG_SURFACE_JSON) as unknown as Record<string, string>;

export function analyzeSpanishWord(input: string, opts?: MorphAnalyzeOptions): SpanishAnalysis | null {
  const _esClean = (input || '').trim().toLowerCase();
  // ERR-479: imperativo irregular curto + enclítico (dime = di + me, hazlo =
  // haz + lo, dímelo = di + me + lo): a nota guia o destaque da célula "di".
  const _semAcento = _esClean.normalize('NFD').replace(/[\u0301]/g, '').normalize('NFC');
  const _imp = (!opts?.posHint || opts.posHint === 'verb')
    ? _semAcento.match(/^(di|haz|pon|sal|ten|ven|ve|se|oye|da)(me|te|se|nos|os|lo|la|le|los|las|les)(lo|la|le|los|las|les)?$/)
    : null;
  // Homógrafos de palavras comuns (Dios, vela, sala) e "se" sem acento ficam de fora.
  if (_imp && (/^(dios|vela|velo|velas|velos|sala|salas|sale|sales|salle|dale?s?|venos|tenle)$/.test(_semAcento) && !/^(dale|dales)$/.test(_semAcento) || (_imp[1] === 'se' && !_esClean.startsWith('sé')))) _imp.length = 0;
  if (_imp && _imp.length) {
    const IMP: Record<string, string> = { di: 'decir', haz: 'hacer', pon: 'poner', sal: 'salir', ten: 'tener', ven: 'venir', ve: 'ir', se: 'ser', oye: 'oír', da: 'dar' };
    const lema = IMP[_imp![1]];
    const base = analyzeSpanishWordImpl(lema, { ...opts, posHint: 'verb' }, false);
    if (base) {
      const forma = _imp![1] === 'se' ? 'sé' : _imp![1];
      const cliticos = [_imp![2], _imp![3]].filter(Boolean).join(' + ');
      return { ...base, notes: [`Enclítico: ${_esClean} = ${forma} (imperativo de ${lema}) + ${cliticos}.`, ...base.notes] };
    }
  }
  if ((!opts?.posHint || opts.posHint === 'verb') && ES_IRREG_SURFACE[_esClean]) {
    const _base = analyzeSpanishWord(ES_IRREG_SURFACE[_esClean], opts);
    if (_base) return { ..._base, notes: [`Forma flexionada de ${ES_IRREG_SURFACE[_esClean]}.`, ..._base.notes] };
  }
  return analyzeSpanishWordImpl(input, opts, true);
}

function analyzeSpanishWordImpl(
  input: string,
  opts: MorphAnalyzeOptions | undefined,
  allowReverse: boolean,
): SpanishAnalysis | null {
  const firstPart = input.split(/[;,]/)[0] ?? input;
  const word = firstPart.trim().toLowerCase();
  if (!word) return null;
  const posHint = opts?.posHint ?? null;
  // A frase já disse que não é verbo (así, trono, pueblo): não procura verbo pela forma.
  const naoVerbo = !!posHint && posHint !== 'verb';
  // Demonstrativos e outras palavras invariáveis: interceptar ANTES de qualquer análise verbal
  // para evitar que 'este' seja confundido com forma de 'estar', etc.
  const INVARIANT_DEMONSTRATIVES = new Set<string>(INVARIANT_DEMONSTRATIVES_JSON);
  if (INVARIANT_DEMONSTRATIVES.has(word)) {
    return invariantResult({
      word,
      note: 'Pronome/adjetivo demonstrativo (invariável no gênero/número exceto concordância).',
      conj: '—',
    });
  }
  // 'verbo' é substantivo masculino (classe de palavra), não forma de 'ver'.
  // Antes caía numa nota de invariável; agora mostra a declinação regular.
  if (word === 'verbo') {
    const n = nounTables(word);
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      conj: '—',
      tables: n.tables,
      notes: [
        'Verbo (Logos) / "palavra" em Jo 1:1; também nome da classe de palavras. Plural: verbos.',
        ...n.notes,
      ],
      gloss: 'verbo',
    };
  }
  if (word === 'repente') {
    const n = nounTables(word);
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      conj: '—',
      tables: n.tables,
      notes: ['Substantivo masculino (ou locução adverbial "de repente" = subitamente).', ...n.notes],
      gloss: 'de repente; súbitamente',
    };
  }
  // Nomes próprios e substantivos comuns que a heurística verbal poderia
  // classificar incorretamente como verbo (ERR-51: falsos positivos verbais).
  const NOMINAL_EXCEPTIONS = new Set<string>(NOMINAL_EXCEPTIONS_JSON);
  if (NOMINAL_EXCEPTIONS.has(word)) {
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
  if (/^(todo|toda|todos|todas)$/.test(word)) {
    return {
      lemma: 'todo',
      kind: 'adjective',
      stem: 'tod',
      conj: '—',
      tables: adjectiveTables('todo'),
      notes: ['Determinante / pronome indefinido (todo, toda, todos, todas).'],
      gloss: 'tudo; todos',
    };
  }
  if (Object.hasOwn(FULL_IRREG, word)) {
    const s = FULL_IRREG[word];
    return {
      lemma: word,
      kind: 'verb-irregular',
      stem: word,
      conj: '—',
      tables: fullIrregTables(word, s),
      notes: s.notes,
    };
  }
  const m = word.match(/^(.*?)(ar|er|ir|ír)$/);
  // O infinitivo é uma forma verbal inequívoca; um POS errado do tagger
  // não pode fazer "amar" cair em substantivo/adjetivo.
  if (m && m[1].length >= 1) {
    const [, stem, rawConj] = m;
    const conj = rawConj === 'ír' ? 'ir' : rawConj;
    const spec = IRREG_STEM[word];
    const sc = STEM_CHANGE[word];
    return {
      lemma: word,
      kind: spec || sc || COMPOUND[word] ? 'verb-irregular' : 'verb',
      stem,
      conj,
      tables: conjVerb(word, stem, conj, spec),
      notes:
        spec || sc
          ? ['Verbo com alternância vocálica ou tema forte (ver notas por tempo).']
          : ['Verbo regular.'],
    };
  }
  if (word.endsWith('mente')) {
    return {
      lemma: word,
      kind: 'adjective',
      stem: word,
      conj: '—',
      tables: adjectiveTables(word.replace(/mente$/, '')),
      notes: ['Advérbio em -mente (invariável).'],
    };
  }
  if (
      /^(el|la|los|las|un|una|este|esta|estos|estas|ese|esa|esos|esas|aquel|aquella|aquellos|aquellas|mi|tu|su|mis|tus|sus|nuestro|nuestra|nuestros|nuestras|vuestro|vuestra|vuestros|vuestras|verbo|muy|más|menos|tan|algo|nada|siempre|nunca|ahora|conforme|además|asimismo|apenas|hoy|ayer|aquí|ahí|allí|donde|cuando|como|porque|pero|sino|aunque|si|que|de|en|con|por|para|sin|sobre|entre|hasta|desde|pe)$/.test(
        word,
      )
    ) {
      // Demonstrativos: dar etiqueta específica
      const demonstratives = ['este', 'esta', 'estos', 'estas', 'ese', 'esa', 'esos', 'esas', 'aquel', 'aquella', 'aquellos', 'aquellas'];
      const note = demonstratives.includes(word)
        ? 'Pronome/adjetivo demonstrativo (invariável no gênero/número exceto concordância).'
        : word === 'verbo'
        ? 'Verbo (Logos) / "palavra" em Jo 1:1 — classe de palavras.'
        : 'Palavra invariável (artigo, pronome, advérbio, preposição ou conjunção).';
      return invariantResult({
        word,
        note,
        conj: '—',
      });
    }
  // Formas flexionadas de verbo (presente 3ª sg -e/-a, pretérito imperfecto -aba/-ía, etc.)
  // antes do fallback substantivo. Ex.: resplandece (resplandecer), compreende (compreender),
  // llamaba (llamar), vivía (vivir).
  const conjVerbMatch = word.match(
    /^(.*?)(iésemos|ieseis|iesen|iese|ieses|ábamos|abais|aban|abas|aba|íamos|íais|ían|ías|ía|amos|emos|imos|áis|éis|is|an|en|on|as|es|a|e|o)$/,
  );
  if (!naoVerbo && conjVerbMatch && conjVerbMatch[1].length >= 3) {
    const stem = conjVerbMatch[1];
    // Verificar se stem+ar/er/ir é um verbo conhecido (irregular/ditongante)
    // ou um verbo regular ATTESTADO no índice de verbos (evita falsos positivos
    // como "palabra" -> "palabrar").
    for (const ending of ['ar', 'er', 'ir']) {
      const infinitive = stem + ending;
      const isKnownIrregular =
        STEM_CHANGE[infinitive] ||
        IRREG_STEM[infinitive] ||
        FULL_IRREG[infinitive] ||
        ES_KNOWN_INF.has(infinitive);
      // Para verbos regulares, exigir que o infinitivo exista no índice de verbos
      // (verbLemma) para evitar classificar substantivos como "palabra" como verbos.
      const isAttestedVerb = isKnownIrregular || (verbLemma('es')?.[infinitive] ?? false);
      if (isAttestedVerb) {
        const tables = conjVerb(infinitive, stem, ending, IRREG_STEM[infinitive]);
        // trono não é forma de tronar (trueno), nem solo de soler (suelo).
        if (STEM_CHANGE[infinitive] && !tables.some((t) => t.rows.some((r) => r.some((c) => c.split(' / ').includes(word))))) continue;
        return {
          lemma: infinitive,
          kind: isKnownIrregular ? 'verb-irregular' : 'verb',
          stem,
          conj: ending,
          tables,
          notes: [`Forma flexionada de ${infinitive}.`],
        };
      }
    }
  }
  // Pretérito de verbos -cer conhecidos (prevaleció/prevalecieron → prevalecer):
  // sem isto a forma caía no fallback substantivo e virava "SUBSTANTIVO" ao
  // abrir o verbete pelo Dicionário.
  const pastCer = word.match(/^(.+?)(ió|ieron)$/);
  if (pastCer && pastCer[1].length >= 3) {
    const infinitive = `${pastCer[1]}er`;
    if (IRREG_STEM[infinitive]) {
      const stem = pastCer[1];
      return {
        lemma: infinitive,
        kind: 'verb-irregular',
        stem,
        conj: 'er',
        tables: conjVerb(infinitive, stem, 'er', IRREG_STEM[infinitive]),
        notes: [`Forma do pretérito de ${infinitive}.`],
      };
    }
  }
  // Lema verbal vindo dos verbetes POS-tagged do dicionário (forma → root):
  // substitui listas manuais de irregulares e cobre pretéritos -er/-ir (subió → subir)
  // antes da heurística -ó → -ar (senão subió viraria *subiar).
  const generatedInf = verbLemma('es')?.[word];
  if (generatedInf && /(ar|er|ir|ír)$/.test(generatedInf) && generatedInf.length > 2) {
    if (FULL_IRREG[generatedInf]) {
      const s = FULL_IRREG[generatedInf];
      return {
        lemma: generatedInf,
        kind: 'verb-irregular',
        stem: generatedInf,
        conj: '—',
        tables: fullIrregTables(generatedInf, s),
        notes: [`Forma flexionada de ${generatedInf}.`, ...s.notes],
      };
    }
    const rawConj = generatedInf.slice(-2);
    const conj = rawConj === 'ír' ? 'ir' : rawConj;
    const stem = generatedInf.slice(0, -2);
    return {
      lemma: generatedInf,
      kind: IRREG_STEM[generatedInf] || STEM_CHANGE[generatedInf] ? 'verb-irregular' : 'verb',
      stem,
      conj,
      tables: conjVerb(generatedInf, stem, conj, IRREG_STEM[generatedInf]),
      notes: [`Forma flexionada de ${generatedInf} (verbete do dicionário).`],
    };
  }
  // Pretérito simples 3ª sg de verbos regulares em -ar (ex.: amó → amar).
  // Só cai aqui se `verbLemma('es')` não conhecia a forma (-er/-ir como subió).
  if (
    allowReverse &&
    posHint !== 'noun' &&
    posHint !== 'adjective' &&
    word.endsWith('ó') &&
    !word.endsWith('ió') &&
    word.length >= 4
  ) {
    const infAr = `${word.slice(0, -1)}ar`;
    const analyzed = analyzeSpanishWordImpl(infAr, { ...opts, posHint: 'verb' }, false);
    if (analyzed && (analyzed.kind === 'verb' || analyzed.kind === 'verb-irregular')) {
      return {
        ...analyzed,
        notes: [`Forma do pretérito (3ª sg) de ${infAr}.`, ...analyzed.notes],
      };
    }
  }
  // Formas irregulares e enclíticos (serán → ser, viendo → ver, sentándose → sentar, gozaos → gozar)
  if (allowReverse && !naoVerbo) {
    const decliticized = decliticizeEs(word);
    const encM = word.match(/^(.+?)(se|les|le|lo|la|los|las|me|te|nos|os)$/i);
    const encBase = encM ? encM[1].normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
    const encNote = encM && encM[1].length >= 4 && decliticized.length > 1
      ? `Enclítico: ${word} = ${encBase} + -${encM[2]}.`
      : null;
    for (const d of decliticized) {
      if (FULL_IRREG[d]) {
        const s = FULL_IRREG[d];
        return {
          lemma: d,
          kind: 'verb-irregular',
          stem: d,
          conj: '—',
          tables: fullIrregTables(d, s),
          notes: [`Forma de ${d}.`, ...s.notes],
        };
      }
      const dm = d.match(/^(.*?)(ar|er|ir|ír)$/);
      if (dm && dm[1].length >= 2 && (posHint === 'verb' || d !== word)) {
        const [, dStem, rawDConj] = dm;
        const dConj = rawDConj === 'ír' ? 'ir' : rawDConj;
        return {
          lemma: d,
          kind: IRREG_STEM[d] || STEM_CHANGE[d] ? 'verb-irregular' : 'verb',
          stem: dStem,
          conj: dConj,
          tables: conjVerb(d, dStem, dConj, IRREG_STEM[d]),
          notes: [...(encNote ? [encNote] : []), `Forma flexionada de ${d}.`],
        };
      }
      // Imperativo vosotros sem clítico (gozaos → gozad → gozar)
      const vosM = d.match(/^(.+?)(ad|ed|id)$/);
      // gozaos = gozad + os (o -d cai); "bienaventurados" não é imperativo + os.
      const falseVos = d !== word && word.endsWith(`${d}os`);
      if (vosM && !falseVos && vosM[1].length >= 2 && (posHint === 'verb' || d !== word)) {
        const inf = d === 'id' ? 'ir' : `${vosM[1]}${vosM[2][0]}r`;
        if (FULL_IRREG[inf]) {
          const s = FULL_IRREG[inf];
          return {
            lemma: inf,
            kind: 'verb-irregular',
            stem: inf,
            conj: '—',
            tables: fullIrregTables(inf, s),
            notes: [`Imperativo vosotros de ${inf}.`, ...s.notes],
          };
        }
        const conj = inf.slice(-2);
        const stem = inf.slice(0, -2);
        return {
          lemma: inf,
          kind: IRREG_STEM[inf] || STEM_CHANGE[inf] ? 'verb-irregular' : 'verb',
          stem,
          conj,
          tables: conjVerb(inf, stem, conj, IRREG_STEM[inf]),
          notes: [`Imperativo vosotros de ${inf}.`],
        };
      }
    }
    // Índice de irregulares/ditongantes (serán → ser, viendo → ver, siento → sentar)
    const idxLemmas = indexLookup(
      spanishIdx(),
      (l) => analyzeSpanishWordImpl(l, undefined, false),
      isEsVerb,
      decliticized,
    );
    if (idxLemmas.length > 0) {
      const target = idxLemmas[0];
      if (FULL_IRREG[target]) {
        const s = FULL_IRREG[target];
        return {
          lemma: target,
          kind: 'verb-irregular',
          stem: target,
          conj: '—',
          tables: fullIrregTables(target, s),
          notes: [...(encNote ? [encNote] : []), `Forma flexionada de ${target}.`, ...s.notes],
        };
      }
      const tm = target.match(/^(.*?)(ar|er|ir|ír)$/);
      if (tm) {
        const [, tStem, rawTConj] = tm;
        const tConj = rawTConj === 'ír' ? 'ir' : rawTConj;
        return {
          lemma: target,
          kind: 'verb-irregular',
          stem: tStem,
          conj: tConj,
          tables: conjVerb(target, tStem, tConj, IRREG_STEM[target]),
          notes: [...(encNote ? [encNote] : []), `Forma flexionada de ${target}.`],
        };
      }
    }
  }
  // Particípio adjetival do corpus (bienaventurados → bienaventurado).
  const partAdj = verbLemma('es')?.[word];
  if (partAdj && /[ai]d[oa]$/.test(partAdj) && posHint !== 'noun' && posHint !== 'verb') {
    const base = partAdj.replace(/a$/, 'o');
    return {
      lemma: base,
      kind: 'adjective',
      stem: base,
      conj: '—',
      tables: adjectiveTables(base),
      notes: [`Forma flexionada de ${base} (particípio adjetival).`],
    };
  }
  if (posHint === 'adjective') {
    const base = esAdjectiveBase(word);
    return {
      lemma: base,
      kind: 'adjective',
      stem: base,
      conj: '—',
      tables: adjectiveTables(base),
      notes: ['Adjetivo: concorda em gênero e número.'],
    };
  }
  // ERR-130/138/123: plural nominal → singular (hombres→hombre, luces→luz).
  const sg = spanishNounSingular(word);
  if (sg && sg !== word) {
    const base = analyzeSpanishWordImpl(sg, { ...opts, posHint: 'noun' }, false);
    if (base && base.kind === 'noun') {
      return { ...base, notes: [`Plural de ${sg}.`, ...base.notes] };
    }
  }
  const n = nounTables(word);
  if (posHint === 'noun') {
    return { lemma: word, kind: 'noun', stem: word, conj: '—', tables: n.tables, notes: n.notes };
  }
  // -ción/-sión/-xón são substantivos: não abrem tabela de adjetivo
  // (*condenacióna). Adjetivos em -ón são raros e listados à parte.
  const FIXED_NOUNS = new Set<string>(FIXED_NOUNS_JSON);
  if (
    !FIXED_NOUNS.has(word) &&
    !/(ción|sión|xón)$/.test(word) &&
    /o$|a$|or$|és$|ín$|ón$|e$|ista$/.test(word) &&
    word.length > 3
  ) {
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      conj: '—',
      tables: [...n.tables, ...adjectiveTables(word)],
      notes: [...n.notes, 'Forma pode ser substantivo ou adjetivo — ambas as leituras acima.'],
    };
  }
  return { lemma: word, kind: 'noun', stem: word, conj: '—', tables: n.tables, notes: n.notes };
}

// ---- clíticos + índice forma→lema (irregulares: quiero→querer, dime→decir) ----
const ES_CLIT = ES_CLIT_JSON as unknown as string[];

function unstressEsAccented(s: string): string {
  return s
    .replace(/á/g, 'a')
    .replace(/é/g, 'e')
    .replace(/í/g, 'i')
    .replace(/ó/g, 'o')
    .replace(/ú/g, 'u');
}

/** Tira até 2 clíticos do fim (dímelo → dí/di; cuéntame → cuenta; sentándose → sentando; gozaos → gozad). */
export function decliticizeEs(form: string): string[] {
  const raw = stripTrailingClitics(form, { clitics: ES_CLIT });
  const out = new Set<string>();
  const low = form.toLowerCase();
  // Imperativo vosotros + os cai o -d (gozaos → gozad, levantaos → levantad, idos → id)
  if (/aos$/.test(low) && low.length > 4) out.add(`${low.slice(0, -2)}d`);
  if (/eos$/.test(low) && low.length > 4) out.add(`${low.slice(0, -2)}d`);
  if (/íos$/.test(low) && low.length > 4) out.add(`${low.slice(0, -2)}id`);
  if (low === 'idos') out.add('id');
  for (const cand of raw) {
    out.add(cand);
    const unstressed = unstressEsAccented(cand);
    if (unstressed !== cand) out.add(unstressed);
  }
  return [...out];
}

const spanishIdx = lazyLemmaIndex(
  [
    ...Object.keys(FULL_IRREG),
    ...Object.keys(IRREG_STEM),
    ...Object.keys(STEM_CHANGE),
    ...Object.keys(COMPOUND),
    ...Object.keys(PART_IRREG),
    ...ES_KNOWN_INF,
  ],
  (l) => analyzeSpanishWordImpl(l, undefined, false),
);
export const spanishLemmaIndex = spanishIdx;

const isEsVerb = (k: string) => k === 'verb' || k === 'verb-irregular';

export function spanishLemmaOfForm(form: string): string[] {
  const low = form.toLowerCase();
  const surfaces = decliticizeEs(form);
  const fromDict = surfaces
    .map((s) => verbLemma('es')?.[s.toLowerCase()])
    .filter((l): l is string => !!l && /(ar|er|ir|ír)$/.test(l));
  const fromVosImp = low.endsWith('os')
    ? surfaces
        .filter((s) => s !== low && /([aei])d$/.test(s) && s.length >= 4)
        .map((s) => (s === 'id' ? 'ir' : `${s.slice(0, -1)}r`))
    : [];
  return [
    ...new Set([
      ...fromDict,
      ...fromVosImp,
      ...lemmaOfForm(spanishIdx(), (l) => analyzeSpanishWordImpl(l, undefined, false), isEsVerb, surfaces),
    ]),
  ];
}

/** Tabelas de nome e adjetivo para a palavra que o dicionário diz não ser verbo. */
export const nominalTables = {
  noun: (w: string) => nounTables(w).tables,
  adjective: (w: string) => adjectiveTables(w),
};
