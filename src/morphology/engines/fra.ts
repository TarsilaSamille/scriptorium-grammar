// Motor local de morfologia do francês (offline-first).
// Verbo: présent, imparfait, passé simple, futur, conditionnel, subjonctif
// (présent + imparfait), impératif, infinitif/participe/gérondif.
// -er/-ir/-re regulares + irregulares frequentes (être, avoir, aller, faire,
// dire, pouvoir...). Substantivo: gênero + plural. Adjetivo: flexão + grau.
// Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
import { adjetivoFr } from './adjetivoRomanico';
import { semProto } from '../semProto';
import FR_PUNCTUAL_JSON from '../../../tabelas/fr/palavras-fixas.json';
import FR_CONTRACTIONS_JSON from '../../../tabelas/fr/contracoes.json';
import FR_SURFACE_JSON from '../../../tabelas/fr/formas-verbais-extra.json';
import FR_NOMINAL_EXCEPTIONS_JSON from '../../../tabelas/fr/substantivos-fixos.json';
import FR_COMPOUND_JSON from '../../../tabelas/fr/verbos-compostos.json';
import { tabelasDoComposto } from './compostos';
import FRENCH_KIND_LABEL_JSON from '../../../tabelas/fr/rotulos.json';
import FULL_JSON from '../../../tabelas/fr/verbos-irregulares.json';
import STEM_JSON from '../../../tabelas/fr/verbos-radicais.json';
import FR_DOUBLE_ER_JSON from '../../../tabelas/fr/verbos-dobram-consoante.json';
import FR_IRREG_SURFACE_JSON from '../../../tabelas/fr/formas-verbais.json';
import FR_PL_IRREG_JSON from '../../../tabelas/fr/plurais.json';
import FR_ADJ_IRREG_JSON from '../../../tabelas/fr/adjetivos-irregulares.json';
import FR_SG_S_JSON from '../../../tabelas/fr/singulares-em-s.json';
import FR_CLIT_JSON from '../../../tabelas/fr/cliticos.json';
import ETRE_VERBS_JSON from '../../../tabelas/fr/verbos-com-etre.json';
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

export const FRENCH_KIND_LABEL: Record<FrenchKind, string> = semProto(FRENCH_KIND_LABEL_JSON) as unknown as Record<FrenchKind, string>;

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

const FULL: Record<string, FullIrreg> = semProto(FULL_JSON) as unknown as Record<string, FullIrreg>;

interface StemSpec {
  pres: string[];
  impStem: string;
  pretStem: string;
  futStem: string;
  subjStem?: string;
  part: string;
  ger?: string;
  /** Vogal temática do passé simple: -is (vis), -us (sus) ou -ins (vins). */
  pretType?: 'i' | 'u' | 'in';
  /** Subjuntivo com o mesmo tema em todas as pessoas (sachions, puissions). */
  subjAll?: boolean;
  /** Imperativo irregular (sache/sachons/sachez); [] = sem imperativo. */
  imperative?: string[];
}
// Tema do imperfeito/subjuntivo deriva do 1pl do presente; aqui vai direto.
const STEM: Record<string, StemSpec> = semProto(STEM_JSON) as unknown as Record<string, StemSpec>;

// Verbo composto -> verbo-base (devenir -> venir).
const COMPOUND: Record<string, string> = semProto(FR_COMPOUND_JSON) as unknown as Record<string, string>;

// GRAM-74: verbos em -uire (produire, conduire, construire…) conjugavam como
// -re regular (produi, produions). Tema em -uis- no plural, imperfeito,
// passé simple e subjuntivo; particípio em -uit.
for (const base of ['produire', 'conduire', 'construire', 'détruire', 'instruire', 'réduire', 'traduire', 'séduire', 'introduire', 'reproduire', 'cuire']) {
  const r = base.slice(0, -2); // produi-
  STEM[base] = {
    pres: [`${r}s`, `${r}s`, `${r}t`, `${r}sons`, `${r}sez`, `${r}sent`],
    impStem: `${r}s`,
    pretStem: `${r}s`,
    futStem: `${r}r`,
    subjStem: `${r}s`,
    part: `${r}t`,
    pretType: 'i',
  };
}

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
  const PRET_END: Record<'a' | 'i' | 'u' | 'in', string[]> = {
    a: ['ai', 'as', 'a', 'âmes', 'âtes', 'èrent'],
    i: ['is', 'is', 'it', 'îmes', 'îtes', 'irent'],
    u: ['us', 'us', 'ut', 'ûmes', 'ûtes', 'urent'],
    in: ['ins', 'ins', 'int', 'înmes', 'întes', 'inrent'],
  };
  const IMPSUBJ_END: Record<'a' | 'i' | 'u' | 'in', string[]> = {
    a: ['asse', 'asses', 'ât', 'assions', 'assiez', 'assent'],
    i: ['isse', 'isses', 'ît', 'issions', 'issiez', 'issent'],
    u: ['usse', 'usses', 'ût', 'ussions', 'ussiez', 'ussent'],
    in: ['insse', 'insses', 'înt', 'inssions', 'inssiez', 'inssent'],
  };
  // ERR-127/137: a vogal temática vem do verbete (vins, vis, pris, mis, sus),
  // nunca de heurística pelo tema (gerava vinins, vus, prins, mins).
  const pType = spec.pretType ?? (conj === 'er' ? 'a' : 'i');
  const pret = PRET_END[pType].map((en) => spec.pretStem + en);
  const fut = ['ai', 'as', 'a', 'ons', 'ez', 'ont'].map((en) => spec.futStem + en);
  const cond = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map((en) => spec.futStem + en);
  const subStem = spec.subjStem ?? spec.impStem;
  // 1ª/2ª pl usam o tema do imperfeito (venions); 3ª pl volta ao tema forte
  // (viennent). savoir/pouvoir mantêm sach-/puiss- em todas as pessoas.
  const subj = ['e', 'es', 'e', 'ions', 'iez', 'ent'].map((en, i) => {
    const st = !spec.subjAll && (i === 3 || i === 4) ? spec.impStem : subStem;
    return st + en;
  });
  const impSubj = IMPSUBJ_END[pType].map((en) => spec.pretStem + en);
  const gerund = spec.ger ?? `en ${spec.impStem}ant`;
  // Imperativo de verbos não -er conserva o -s (viens, mets, prends).
  const impForms =
    spec.imperative ??
    [conj === 'er' ? spec.pres[0].replace(/s$/, '') : spec.pres[0], spec.pres[3], spec.pres[4]];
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
        ['imperativo', impForms.length ? impForms.join(' / ') : '—'],
        ['infinitivo', display],
        ['gerúndio', gerund],
        ['particípio', spec.part],
      ],
      'Perfeitos com avoir/être + particípio (j’ai cru, elle est venue).',
      SEC_IMP,
    ),
  ];
}

// -eler/-eter que dobram a consoante (os demais levam è: acheter, geler).
const FR_DOUBLE_ER = new Set<string>(FR_DOUBLE_ER_JSON);

function regularTables(display: string, stem: string, conj: string): MorphTable[] {
  let pres: string[];
  let part: string;
  // ERR-127 (QA): alternância de tema nos -er (appeler → appelle, jeter →
  // jette, lever → lève, acheter → achète, espérer → espère).
  let strong = stem;
  let futOverride: string | null = null;
  let duplo = '';
  if (conj === 'er') {
    const m1 = stem.match(/^(.*)e([^aeiouyéèêëh])$/);
    const m2 = stem.match(/^(.*)é(gn|ch|gu|[^aeiouyéèêë][rl]?)$/);
    if (FR_DOUBLE_ER.has(display)) {
      strong = stem + stem.slice(-1);
      futOverride = `${strong}er`;
    } else if (m1 && m1[1].length >= 1) {
      strong = `${m1[1]}è${m1[2]}`;
      futOverride = `${strong}er`;
    } else if (m2 && m2[1].length >= 1) {
      strong = `${m2[1]}è${m2[2]}`;
    }
  }
  // payer: as duas grafias valem (il paie / il paye).
  if (conj === 'er' && /ay$/.test(stem)) duplo = `${stem.slice(0, -1)}i`;
  // -oyer/-uyer: y -> i antes de e mudo (nettoie, appuiera).
  if (conj === 'er' && /[ou]y$/.test(stem)) {
    strong = `${stem.slice(0, -1)}i`;
    futOverride = `${strong}er`;
  }
  if (conj === 'er') {
    pres = [strong + 'e', strong + 'es', strong + 'e', stem + 'ons', stem + 'ez', strong + 'ent'];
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
  const futStem = futOverride ?? (conj === 're' ? display.slice(0, -1) : display);
  const fut = ['ai', 'as', 'a', 'ons', 'ez', 'ont'].map((en) => futStem + en);
  const cond = IMP_END.map((en) => futStem + en);
  // -cer/-ger: ç/ge antes de a, o (plaçons, mangeait).
  if (conj === 'er' && /[cg]$/.test(stem)) {
    const soft = stem.endsWith('c') ? `${stem.slice(0, -1)}ç` : `${stem}e`;
    for (const arr of [pres, imp, pret])
      arr.splice(0, arr.length, ...arr.map((f) => (f.startsWith(stem) && /^[aâo]/.test(f.slice(stem.length)) ? soft + f.slice(stem.length) : f)));
  }
  const subjStem = pres[5].slice(0, -3);
  const subj = ['e', 'es', 'e', 'ions', 'iez', 'ent'].map(
    (en, i) => (i === 3 || i === 4 ? impStem : subjStem) + en,
  );
  // régnera / règnera: as duas grafias do futuro aparecem nas edições.
  if (conj === 'er' && !futOverride && strong !== stem && /è/.test(strong))
    for (const arr of [fut, cond]) arr.splice(0, arr.length, ...arr.map((f) => `${f} / ${strong}${f.slice(stem.length)}`));
  if (duplo) {
    const comI = (f: string): string => (/^(e|es|ent|er.*)$/.test(f.slice(stem.length)) ? `${duplo}${f.slice(stem.length)} / ${f}` : f);
    for (const arr of [pres, fut, cond, subj]) arr.splice(0, arr.length, ...arr.map(comI));
  }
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
        ['imperativo', `${conj === 'er' ? pres[0].split(' / ')[0] : pres[0]} / ${pres[3]} / ${pres[4]}`],
        ['infinitivo', display],
        ['gerúndio', `en ${imp[0].slice(0, -3)}ant`],
        ['particípio', part],
      ],
      'Perfeitos com avoir/être + particípio.',
      SEC_IMP,
    ),
  ];
}

let frPlIrregReverse: Map<string, string> | null = null;

function nounTables(word: string): { tables: MorphTable[]; notes: string[] } {
  const low = word.toLowerCase();
  let gender = 'masculino / feminino (ver dicionário)';
  if (low === 'eau' || low === 'peau') gender = 'feminino';
  else if (/(age|ment|eau|isme|al|er|oir|teur)$/.test(low)) gender = 'masculino (provável)';
  else if (/(tion|sion|té|ance|ence|ure|ette|elle|aison|ade)$/.test(low)) gender = 'feminino (provável)';
  let plural = word + 's';
  if (!frPlIrregReverse) {
    frPlIrregReverse = new Map();
    for (const k of Object.keys(FR_PL_IRREG)) {
      const v = FR_PL_IRREG[k];
      if (!frPlIrregReverse.has(v)) frPlIrregReverse.set(v, k);
    }
  }
  const irregPl = frPlIrregReverse.get(low);
  if (irregPl) plural = irregPl;
  else if (/[sxz]$/.test(low)) plural = word;
  else if (low.endsWith('eau')) plural = word.slice(0, -3) + 'eaux';
  else if (low.endsWith('eu') && !['bleu', 'pneu'].includes(low)) plural = word + 'x';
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
  const { masc, fem, mpl, fpl } = adjetivoFr(low);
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

const FR_IRREG_SURFACE: Record<string, string> = semProto(FR_IRREG_SURFACE_JSON) as unknown as Record<string, string>;

const FR_PL_IRREG: Record<string, string> = semProto(FR_PL_IRREG_JSON) as unknown as Record<string, string>;
type FrIrregAdjEntry = { masc: string; fem: string; mpl: string; fpl: string; formas: string[]; nota?: string };
const FR_ADJ_IRREG = semProto(FR_ADJ_IRREG_JSON) as unknown as Record<string, FrIrregAdjEntry>;
const FR_ADJ_IRREG_BY_FORM: Map<string, { lemma: string; entry: FrIrregAdjEntry }> = (() => {
  const m = new Map<string, { lemma: string; entry: FrIrregAdjEntry }>();
  for (const [lemma, entry] of Object.entries(FR_ADJ_IRREG)) {
    m.set(lemma.toLowerCase(), { lemma, entry });
    for (const f of entry.formas) m.set(f.toLowerCase(), { lemma, entry });
  }
  return m;
})();
// Singulares terminados em -s/-x/-z (não são plurais).
const FR_SG_S = new Set<string>(FR_SG_S_JSON);

/** Singular de um plural nominal regular/irregular, ou null. */
function frenchNounSingular(word: string): string | null {
  const w = word.toLowerCase();
  if (FR_PL_IRREG[w]) return FR_PL_IRREG[w];
  if (FR_SG_S.has(w) || w.length < 4) return null;
  if (/eaux$/.test(w)) return w.slice(0, -1);
  if (/eux$/.test(w)) return w.slice(0, -1);
  if (/aux$/.test(w)) return w.slice(0, -3) + 'al';
  if (/[^s]s$/.test(w) && !/(ais|ois|us|is|os|ès|as)$/.test(w)) return w.slice(0, -1);
  return null;
}

export function analyzeFrenchWord(input: string, posHint?: string | null): FrenchAnalysis | null {
  let word = input.trim().toLowerCase();
  if (!word) return null;

  // ERR-196: elisões explícitas (l’Éternel = l’ + Éternel, qu’il = que + il, etc.).
  const elisM = word.match(/^(qu|l|d|s|n|m|t|c|j)['’](.+)$/);
  if (elisM && elisM[2].length >= 1) {
    const pre = elisM[1];
    const resto = elisM[2];
    const formaCheia: Record<string, string> = {
      qu: 'que',
      l: 'le/la',
      d: 'de',
      s: 'se',
      n: 'ne',
      m: 'me',
      t: 'te',
      c: 'ce',
      j: 'je',
    };
    const base = analyzeFrenchWord(resto, posHint);
    if (base && base.tables.length > 0 && base.kind !== 'unknown') {
      return {
        ...base,
        notes: [`Elisão: ${word} = ${pre}’ (${formaCheia[pre] ?? pre}) + ${resto}.`, ...(base.notes ?? [])],
      };
    }
    return {
      lemma: resto,
      kind: 'pronoun',
      stem: resto,
      conj: '—',
      tables: [
        table(
          `Pronome — ${word}`,
          ['forma', 'decomposição'],
          [[word, `${pre}’ (${formaCheia[pre] ?? pre}) + ${resto}`]],
          `Elisão de ${formaCheia[pre] ?? pre} diante de vogal ou h mudo.`,
          'Elisão',
        ),
      ],
      notes: [`Elisão: ${word} = ${pre}’ (${formaCheia[pre] ?? pre}) + ${resto}.`],
    };
  }

  // ERR-196: passado simples "créa" deve resolver para "créer" (glosa "criar").
  if (word === 'créa' && posHint !== 'noun') {
    const base = analyzeFrenchWord('créer', 'verb');
    if (base) {
      return {
        ...base,
        gloss: base.gloss || 'criar',
        notes: ['Passé simple (3ª pessoa do singular) de créer.', ...(base.notes ?? [])],
      };
    }
  }
  if (word === 'créer' && posHint !== 'noun') {
    return {
      lemma: 'créer',
      kind: 'verb',
      stem: 'cré',
      conj: 'er',
      gloss: 'criar',
      tables: regularTables('créer', 'cré', 'er'),
      notes: ['Verbo regular do 1º grupo (-er): créer = criar.'],
    };
  }

  // FR-SYS-01/02/03/04/05/06/07/08/09 — casos pontuais de regressão (auditoria).
  const FR_PUNCTUAL: Record<string, { lemma: string; kind: FrenchKind; gloss?: string }> = semProto(FR_PUNCTUAL_JSON) as unknown as Record<string, { lemma: string; kind: FrenchKind; gloss?: string }>;
  // Contrações de preposição + artigo (au = à + le).
  const FR_CONTRACTIONS: Record<string, string> = semProto(FR_CONTRACTIONS_JSON) as unknown as Record<string, string>;
  if (FR_CONTRACTIONS[word]) {
    const parts = FR_CONTRACTIONS[word];
    return {
      lemma: word,
      kind: 'preposition',
      stem: word,
      tables: [
        table(
          `Contração — ${word}`,
          ['forma', 'nota'],
          [[word, parts]],
          'Contração de preposição com artigo definido.',
          'Preposição',
        ),
      ],
      notes: [`Contração: ${word} = ${parts}.`],
      gloss: word === 'aux' ? 'aos; às' : word === 'au' ? 'a + o(s); ao(s); à(s)' : 'de + o(s); do(s); da(s)',
      conj: '—',
    };
  }
  const punt = FR_PUNCTUAL[word];
  if (punt) {
    // O verbete fixa o lema e a classe; o paradigma sai do motor, não de uma linha "forma → lema".
    const base = punt.lemma !== word && !FR_PUNCTUAL[punt.lemma] ? analyzeFrenchWord(punt.lemma, posHint) : null;
    if (base?.tables.length) return { ...base, kind: punt.kind, gloss: punt.gloss ?? base.gloss, notes: [`Forma flexionada de ${punt.lemma}.`, ...base.notes] };
    if (punt.kind === 'adjective' && /^premi|^derni/.test(punt.lemma)) {
      return { lemma: punt.lemma, kind: 'adjective', stem: punt.lemma, tables: adjectiveTables(punt.lemma), notes: [], gloss: punt.gloss, conj: '—' };
    }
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
  const FR_SURFACE: Record<string, string> = semProto(FR_SURFACE_JSON) as unknown as Record<string, string>;
  // étendue sem classe é o substantivo (Gn 1:6); só vira étendre com dica de verbo.
  const soComDica = /^étendues?$/.test(word) && posHint !== 'verb';
  if (FR_SURFACE[word] && !soComDica) {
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
        const extraNotes =
          word === 'alliez' && lemma === 'aller'
            ? ['Nota: não confundir com o homógrafo «allier» (unir, aliar), verbo regular distinto de «aller» (ir).']
            : [];
        const gloss = word === 'alliez' && lemma === 'aller' ? 'íeis; vades (subj. de aller)' : base!.gloss;
        return { ...base!, gloss, notes: [`Forma flexionada de ${lemma}.`, ...extraNotes, ...base!.notes] };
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
  const FR_NOMINAL_EXCEPTIONS = new Set<string>(FR_NOMINAL_EXCEPTIONS_JSON);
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
  const comp = COMPOUND[word];
  if (comp) {
    const b = analyzeFrenchWord(comp);
    const auxC = frenchAuxNote(word);
    if (b) {
      return {
        ...b,
        lemma: word,
        stem: word.slice(0, -2),
        tables: tabelasDoComposto(b.tables, comp, word),
        notes: [`Conjuga como ${comp}.`, ...(auxC ? [auxC] : [])],
      };
    }
  }
  const m = word.match(/^(.*?)(er|ir|ïr|re)$/);
  if (m && m[1].length >= 1) {
    const [, stem] = m;
    const conj = m[2] === 'ïr' ? 'ir' : m[2];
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
  if (/^(celui|celle|ceux|celles|ceci|cela)$/.test(word)) {
    const isNeutral = word === 'ceci' || word === 'cela';
    return {
      lemma: isNeutral ? word : 'celui',
      kind: 'pronoun',
      stem: isNeutral ? word : 'celui',
      conj: '—',
      gloss: isNeutral ? (word === 'ceci' ? 'isto' : 'isso; aquilo') : 'aquele; este; o que',
      tables: [
        table(
          'Pronomes demonstrativos — celui',
          ['gênero', 'singular', 'plural'],
          [
            ['masculino', 'celui', 'ceux'],
            ['feminino', 'celle', 'celles'],
            ['neutro', 'ceci / cela', '—'],
          ],
          'Pronomes demonstrativos invariáveis em caso (não confundir com os determinantes ce/cet/cette/ces).',
          'Pronome',
        ),
      ],
      notes: ['Pronome demonstrativo (celui, celle, ceux, celles).'],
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
  const irregAdj = FR_ADJ_IRREG_BY_FORM.get(word);
  if (irregAdj) {
    const { lemma, entry } = irregAdj;
    return {
      lemma,
      kind: 'adjective',
      stem: lemma,
      conj: '—',
      tables: [
        adjectiveGenderTable({
          word,
          masc: entry.masc,
          fem: entry.fem,
          mpl: entry.mpl,
          fpl: entry.fpl,
          note:
            entry.nota ??
            'Grau: plus/moins + adjetivo; superlativo le/la/les plus…; meilleur (melhor), pire (pior).',
          section: SEC_ADJ,
        }),
      ],
      gloss: lemma === 'meilleur' ? 'melhor' : undefined,
      notes: entry.nota ? [entry.nota] : [`Adjetivo irregular — ${lemma}.`],
    };
  }
  // ERR-130/GRAM-76: plural nominal → singular (hommes→homme, yeux→œil).
  const plLemma = frenchNounSingular(word);
  if (plLemma && plLemma !== word) {
    const base = analyzeFrenchWord(plLemma);
    if (base && base.kind === 'noun') {
      return { ...base, notes: /[ +]/.test(plLemma) ? base.notes : [`Plural de ${plLemma}.`, ...base.notes] };
    }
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
const FR_CLIT = new Set<string>(FR_CLIT_JSON);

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

const frenchIdx = lazyLemmaIndex([...Object.keys(FULL), ...Object.keys(STEM), ...Object.keys(COMPOUND)], (l) =>
  analyzeFrenchWord(l),
);
export const frenchLemmaIndex = frenchIdx;

const isFrVerb = (k: string) => k === 'verb' || k === 'verb-irregular';

export function frenchLemmaOfForm(form: string): string[] {
  const surfaces = decliticizeFr(form);
  return [...new Set(lemmaOfForm(frenchIdx(), analyzeFrenchWord, isFrVerb, surfaces, (s) => {
    // Infinitivos irregulares conhecidos (être, faire, dire...) nunca viram *êtrer.
    if (FULL[s] || STEM[s] || COMPOUND[s]) return [];
    // donne → donner (imperativo sem o -r final). Sem pronomes no restore:
    // 'moi'+r inventaria 'moir' e o particípio 'moi' validaria a invenção.
    // Sem a forma hifenizada: o imperativo 'donne-moi' validaria 'donne-moir'.
    if (s.includes('-') || s.endsWith('r') || s.length < 4 || FR_CLIT.has(s)) return [];
    if (s.endsWith('ent')) return [`${s}r`, `${s.slice(0, -3)}er`];
    if (s.endsWith('es')) return [`${s}r`, `${s.slice(0, -2)}er`];
    if (s.endsWith('e')) return [`${s}r`, `${s.slice(0, -1)}er`];
    return [`${s}r`];
  }))];
}

// Verbos com auxiliar être no passé composé (DR MRS VANDERTRAMP + reflexivos,
// que o motor marca à parte). Todo o resto usa avoir.
const ETRE_VERBS = new Set<string>(ETRE_VERBS_JSON);

/** Nota de auxiliar para o cartão do verbo (être × avoir + concordância). */
export function frenchAuxNote(lemma: string): string | null {
  if (ETRE_VERBS.has(lemma)) {
    return 'Passé composé com être + particípio que concorda (elle est venue, ils sont allés).';
  }
  return 'Passé composto com avoir (j’ai parlé); com être só na passiva e nos reflexivos (ils se sont aimés).';
}

/** Tabelas de nome e adjetivo para a palavra que o dicionário diz não ser verbo. */
export const nominalTables = {
  noun: (w: string) => nounTables(w).tables,
  adjective: (w: string) => adjectiveTables(w),
};
