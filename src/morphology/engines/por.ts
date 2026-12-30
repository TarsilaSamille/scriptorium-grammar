// Motor local de morfologia do português (offline-first).
// Verbo: presente, pretérito perfeito, imperfeito, futuro do presente,
// futuro do pretérito (condicional), subjuntivo (presente, imperfeito, futuro),
// imperativo, infinitivo/gerúndio/particípio.
// -ar/-er/-ir regulares + irregulares (ser, estar, ir, ter, haver, fazer,
// dizer, poder...). Substantivo: gênero + plural. Adjetivo: flexão + grau.
// Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
import { adjetivoPt, pluralPt } from './adjetivoRomanico';
import { semProto } from '../semProto';
import VERBOS_ER_IR_JSON from '../../../tabelas/pt/verbos-er-ir-regulares.json';
import PT_PUNCTUAL_JSON from '../../../tabelas/pt/palavras-fixas.json';
import PT_COMPOUND_JSON from '../../../tabelas/pt/verbos-compostos.json';
import PT_PART_JSON from '../../../tabelas/pt/participios-irregulares.json';
import PT_STEM_CHANGE_JSON from '../../../tabelas/pt/verbos-alternancia.json';
import { tabelasDoComposto } from './compostos';
import PORTUGUESE_KIND_LABEL_JSON from '../../../tabelas/pt/rotulos.json';
import FULL_JSON from '../../../tabelas/pt/verbos-irregulares.json';
import STEM_JSON from '../../../tabelas/pt/verbos-radicais.json';
import PT_SURFACE_LEMMA_JSON from '../../../tabelas/pt/formas-lemas.json';
import PT_ADJ_SURFACE_JSON from '../../../tabelas/pt/adjetivos-flexionados.json';
import PT_ADJ_IRREG_JSON from '../../../tabelas/pt/adjetivos-irregulares.json';
import PT_CLOSED_JSON from '../../../tabelas/pt/classes-fechadas.json';
import PT_NOUN_PL_JSON from '../../../tabelas/pt/plurais.json';
import PT_PL_TANTUM_JSON from '../../../tabelas/pt/so-plural.json';
import PT_SG_S_JSON from '../../../tabelas/pt/singulares-em-s.json';
import PT_CONTRACTIONS_JSON from '../../../tabelas/pt/contracoes.json';
import PT_IRREG_SURFACE_JSON from '../../../tabelas/pt/formas-verbais.json';
import PART2_JSON from '../../../tabelas/pt/participios-duplos.json';
import PT_CLIT_JSON from '../../../tabelas/pt/cliticos.json';
import PT_MESO_END_JSON from '../../../tabelas/pt/mesoclise-terminacoes.json';
import { detectProperNoun } from '../properNouns';
import { lazyLemmaIndex, bareKey, indexLookup } from '../fullIndex';
import { buildFullVerbTables } from '../fullVerbTables';
import {
  table,
  properNounTable,
  nounNumberTable,
  adjectiveGenderTable,
  invariantResult,
  NOTE_PROPER,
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

function properPt(proper: { pt: string }): string {
  return proper.pt;
}

export type PortugueseKind =
  | 'verb'
  | 'verb-irregular'
  | 'noun'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'proper'
  | 'unknown';

export interface PortugueseAnalysis {
  lemma: string;
  kind: PortugueseKind;
  stem: string;
  conj: string;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlPt = (lemma: string): string => wiktionaryUrl(lemma, 'Portuguese');

export const PORTUGUESE_KIND_LABEL: Record<PortugueseKind, string> = semProto(PORTUGUESE_KIND_LABEL_JSON) as unknown as Record<PortugueseKind, string>;



interface FullIrreg {
  label: string;
  pres: string[];
  pret: string[];
  imp: string[];
  fut: string[];
  cond: string[];
  subj: string[];
  impSubj: string[];
  futSubj: string[];
  imperative: string[];
  ger: string;
  part: string;
  notes: string[];
}

const FULL: Record<string, FullIrreg> = semProto(FULL_JSON) as unknown as Record<string, FullIrreg>;

// Derivados por prefixo (imp0 = imperativo tu com acento próprio).
FULL.provir = prefixFull(FULL.vir, 'pro', 'provém');
FULL.reter = prefixFull(FULL.ter, 're', 'retém');
FULL.conter = prefixFull(FULL.ter, 'con', 'contém');
FULL.manter = prefixFull(FULL.ter, 'man', 'mantém');
FULL.deter = prefixFull(FULL.ter, 'de', 'detém');
FULL.obter = prefixFull(FULL.ter, 'ob', 'obtém');
FULL.ater = prefixFull(FULL.ter, 'a', 'atém');
FULL.refazer = prefixFull(FULL.fazer, 're');
FULL.desfazer = prefixFull(FULL.fazer, 'des');
FULL.satisfazer = prefixFull(FULL.fazer, 'satis');
FULL.bendizer = prefixFull(FULL.dizer, 'ben');
FULL.maldizer = prefixFull(FULL.dizer, 'mal');
FULL.predizer = prefixFull(FULL.dizer, 'pre');

interface StemSpec {
  pres: string[];
  pretStem: string;
  futStem: string;
  subjStem: string;
  part: string;
  ger?: string;
  /** Pretérito explícito (ver: vi/viste/viu...; pôr: pus/pôs...). */
  pret?: string[];
  /** Imperfeito explícito (pôr: punha...; cair: caía...). */
  imp?: string[];
  /** Imperfeito do subjuntivo explícito (ver: visse...). */
  impSubj?: string[];
  /** Haste do imperfeito/futuro do subjuntivo (cair: caís-). */
  impSubjStem?: string;
  futSubjStem?: string;
  /** Usa terminações fortes -e/-este/-e... (pôr: pus-; poder: pud-...). */
  strongPret?: boolean;
}

// Derivados por prefixo de um FULL (reter←ter, refazer←fazer...).
function prefixFull(base: FullIrreg, pre: string, imp0?: string): FullIrreg {
  const P = (s: string) => pre + s;
  return {
    label: P(base.label),
    pres: base.pres.map((f) => P({ tem: 'tém', tens: 'téns', vem: 'vém', vens: 'véns' }[f] ?? f)),
    pret: base.pret.map(P),
    imp: base.imp.map(P),
    fut: base.fut.map(P),
    cond: base.cond.map(P),
    subj: base.subj.map(P),
    impSubj: base.impSubj.map(P),
    futSubj: base.futSubj.map(P),
    imperative: base.imperative.map((s, i) => (i === 0 && imp0 ? imp0 : P(s))),
    ger: P(base.ger),
    part: P(base.part),
    notes: [...base.notes],
  };
}

const STEM: Record<string, StemSpec> = semProto(STEM_JSON) as unknown as Record<string, StemSpec>;

function fullTables(display: string, s: FullIrreg): MorphTable[] {
  return buildFullVerbTables({
    display,
    persons: HEAD6.slice(1),
    labels: {
      fut: 'Futuro do presente / do pretérito',
      subj: 'Subjuntivo',
      imperative: 'Imperativo · formas nominais',
      futRow: 'fut. presente',
      condRow: 'fut. pretérito',
      subjPresRow: 'presente',
      subjImpRow: 'imperfeito',
      subjFutRow: 'futuro',
    },
    sections: { ind: SEC_IND, subj: SEC_SUBJ, imp: SEC_IMP },
    indicative: [
      { label: 'Presente', forms: s.pres },
      { label: 'Pretérito perfeito', forms: s.pret },
      { label: 'Pretérito imperfeito', forms: s.imp },
    ],
    fut: s.fut,
    cond: s.cond,
    subj: s.subj,
    impSubj: s.impSubj,
    subjFut: s.futSubj,
    imperativeRows: [
      ['imperativo', s.imperative.join(' / ')],
      ['infinitivo', display],
      ['gerúndio', s.ger],
      ['particípio', s.part],
    ],
  });
}

function stemTables(display: string, stem: string, conj: string, spec: StemSpec): MorphTable[] {
  const imp =
    spec.imp ??
    (conj === 'ar'
      ? ['ava', 'avas', 'ava', 'ávamos', 'áveis', 'avam'].map(
          (en) => adjStem(stem, display, conj, en[0]) + en,
        )
      : ['ia', 'ias', 'ia', 'íamos', 'íeis', 'iam'].map(
          (en) => adjStem(stem, display, conj, en[0]) + en,
        ));
  const strong = spec.strongPret ?? ['pud', 'soub', 'quis', 'pus', 'troux'].includes(spec.pretStem);
  const pret =
    spec.pret ??
    (strong
      ? ['e', 'este', 'e', 'emos', 'estes', 'eram'].map((en) => spec.pretStem + en)
      : (conj === 'ir'
          ? ['i', 'iste', 'iu', 'imos', 'istes', 'iram']
          : conj === 'er'
            ? ['i', 'este', 'eu', 'emos', 'estes', 'eram']
            : ['ei', 'aste', 'ou', 'amos', 'astes', 'aram']
        ).map((en) => {
          const base = spec.pretStem !== stem ? spec.pretStem : stem;
          return (base === stem ? adjStem(base, display, conj, en[0]) : base) + en;
        }));
  const fut = ['ei', 'ás', 'á', 'emos', 'eis', 'ão'].map((en) => spec.futStem + en);
  const cond = ['ia', 'ias', 'ia', 'íamos', 'íeis', 'iam'].map((en) => spec.futStem + en);
  const subj = ['a', 'as', 'a', 'amos', 'ais', 'am'].map((en, i) => {
    const v = conj === 'ar' ? 'e' : 'a';
    return spec.subjStem + (i >= 3 ? en.replace(/^a/, v) : v + en.slice(1));
  });
  const isEnd =
    conj === 'ar'
      ? ['asse', 'asses', 'asse', 'ássemos', 'ásseis', 'assem']
      : conj === 'er'
        ? ['esse', 'esses', 'esse', 'éssemos', 'ésseis', 'essem']
        : ['isse', 'isses', 'isse', 'íssemos', 'ísseis', 'issem'];
  const isBase = spec.impSubjStem ?? (strong ? spec.pretStem : stem);
  const impSubj =
    spec.impSubj ??
    isEnd.map((en) => hiato((isBase === stem ? adjStem(isBase, display, conj, en[0]) : isBase) + en, isBase));
  const fsEnd =
    conj === 'ar'
      ? null
      : conj === 'er'
        ? ['er', 'eres', 'er', 'ermos', 'erdes', 'erem']
        : ['ir', 'ires', 'ir', 'irmos', 'irdes', 'irem'];
  const fsBase = spec.futSubjStem ?? (strong ? spec.pretStem : stem);
  const futSubj =
    conj === 'ar'
      ? ['er', 'eres', 'er', 'ermos', 'erdes', 'erem'].map(
          (en) =>
            display.slice(0, -2) +
            (en === 'er'
              ? 'ar'
              : en === 'eres'
                ? 'ares'
                : en === 'erdes'
                  ? 'ardes'
                  : en === 'ermos'
                    ? 'armos'
                    : en === 'erem'
                      ? 'arem'
                      : en),
        )
      : fsEnd!.map((en) => hiato((fsBase === stem ? adjStem(fsBase, display, conj, en[0]) : fsBase) + en, fsBase));
  const gerund = spec.ger ?? adjStem(stem, display, conj, conj === 'ar' ? 'a' : 'i') + (conj === 'ar' ? 'ando' : conj === 'ir' ? 'indo' : 'endo');
  const part = participleDisplay(display, spec.part);
  return [
    table(`Presente — ${display}`, HEAD6, [['ativo', ...spec.pres]], undefined, SEC_IND),
    table(`Pretérito perfeito — ${display}`, HEAD6, [['ativo', ...pret]], undefined, SEC_IND),
    table(`Pretérito imperfeito — ${display}`, HEAD6, [['ativo', ...imp]], undefined, SEC_IND),
    table(
      `Futuro do presente / do pretérito — ${display}`,
      ['tempo', ...HEAD6.slice(1)],
      [
        ['fut. presente', ...fut],
        ['fut. pretérito', ...cond],
      ],
      undefined,
      SEC_IND,
    ),
    table(
      `Subjuntivo — ${display}`,
      ['modo', ...HEAD6.slice(1)],
      [
        ['presente', ...subj],
        ['imperfeito', ...impSubj],
        ['futuro', ...futSubj],
      ],
      undefined,
      SEC_SUBJ,
    ),
    table(
      `Imperativo · formas nominais — ${display}`,
      ['categoria', 'forma'],
      [
        // ERR-coração/trazer: imperativo completo (tu, você, nós, vós, vocês).
        ['imperativo', [spec.pres[1].replace(/s$/, ''), subj[2], subj[3], spec.pres[4].replace(/s$/, ''), subj[5]].join(' / ')],
        ['infinitivo', display],
        ['gerúndio', gerund],
        ['particípio', part],
      ],
      'Perfeitos com ter/haver + particípio (tenho amado).',
      SEC_IMP,
    ),
  ];
}

// Ortografia: c→ç/qu, g→gu/j conforme a vogal seguinte e a classe do verbo.
// Classe tirada do infinitivo (-car ≠ -çar: fico/fique × começo/comece).
// Verbo composto -> verbo-base (convir -> vir), particípio irregular (abrir -> aberto)
// e mudança de vogal no presente (conferir: confiro; cobrir: cubro; subir: sobe).
const COMPOUND: Record<string, string> = semProto(PT_COMPOUND_JSON) as unknown as Record<string, string>;
const PART_IRREG: Record<string, string> = semProto(PT_PART_JSON) as unknown as Record<string, string>;
const STEM_CHANGE: Record<string, string> = semProto(PT_STEM_CHANGE_JSON) as unknown as Record<string, string>;
const COMPOUND_ACCENT: Record<string, string> = { tem: 'tém', tens: 'téns', vem: 'vém', vens: 'véns' };

const trocaVogal = (stem: string, de: string, para: string): string => {
  const n = stem.lastIndexOf(de);
  return n < 0 ? stem : stem.slice(0, n) + para + stem.slice(n + de.length);
};

/** Temas do presente: [1ª sg + subjuntivo, 2ª/3ª sg e 3ª pl]. */
function temasDoPresente(stem: string, display: string): [string, string] {
  switch (STEM_CHANGE[display]) {
    case 'e>i': return [trocaVogal(stem, 'e', 'i'), stem];
    case 'o>u': return [trocaVogal(stem, 'o', 'u'), stem];
    case 'u>o': return [stem, trocaVogal(stem, 'u', 'o')];
    case 'e>i/todas': return [trocaVogal(stem, 'e', 'i'), trocaVogal(stem, 'e', 'i')];
    case 'o>u/todas': return [trocaVogal(stem, 'o', 'u'), trocaVogal(stem, 'o', 'u')];
    case 'i>ei': return [stem.replace(/i$/, 'ei'), stem.replace(/i$/, 'ei')];
    case 'acento': {
      const t = stem.replace(/([iu])([^aeiou]*)$/, (_, v, c) => (v === 'i' ? 'í' : 'ú') + c);
      return [t, t];
    }
    default: return [stem, stem];
  }
}

/** Hiato: i tônico depois de vogal leva acento (construí, caísse, moído). */
const hiato = (f: string, stem: string): string => {
  if (!/[aou]$/.test(stem) || /[gq]u$/.test(stem) || !f.startsWith(stem)) return f;
  const en = f.slice(stem.length);
  return /^i(?=$|s$|[^nu][aeo]|st|ss|a)/.test(en) ? `${stem}í${en.slice(1)}` : f;
};

function adjStem(stem: string, display: string, conj: string, vowel: string): string {
  const last = stem[stem.length - 1];
  const low = display.toLowerCase();
  if (conj === 'ar') {
    if (last === 'ç' && vowel === 'e') return stem.slice(0, -1) + 'c'; // stem já com ç: comece, comecei
    if (vowel === 'o' && last === 'c' && low.endsWith('çar')) return stem.slice(0, -1) + 'ç'; // começo
    if (vowel === 'e' && last === 'c' && low.endsWith('car')) return stem.slice(0, -1) + 'qu'; // fique
    if (vowel === 'e' && last === 'g' && low.endsWith('gar')) return stem.slice(0, -1) + 'gu'; // pague
    if (vowel === 'a' && last === 'c' && low.endsWith('çar')) return stem.slice(0, -1) + 'ç'; // começaste
    return stem;
  }
  if (conj === 'er') {
    if ((vowel === 'o' || vowel === 'a') && last === 'c' && low.endsWith('cer'))
      return stem.slice(0, -1) + 'ç'; // venço, vença
    if ((vowel === 'a' || vowel === 'o') && last === 'g' && low.endsWith('ger')) return stem.slice(0, -1) + 'j'; // elejo, eleja
    return stem;
  }
  if (conj === 'ir' && (vowel === 'a' || vowel === 'o')) {
    if (low.endsWith('gir') && last === 'g') return stem.slice(0, -1) + 'j'; // dirijo, dirija
    if (low.endsWith('guir') && stem.endsWith('gu')) return stem.slice(0, -1); // persigo, distinga
  }
  return stem;
}

function regularTables(display: string, stem: string, conj: string): MorphTable[] {
  const A = (s: string, en: string) => adjStem(s, display, conj, en[0]) + en;
  const presEnd =
    conj === 'ar'
      ? ['o', 'as', 'a', 'amos', 'ais', 'am']
      : conj === 'er'
        ? ['o', 'es', 'e', 'emos', 'eis', 'em']
        : ['o', 'es', 'e', 'imos', 'is', 'em'];
  const [t1, t3] = temasDoPresente(stem, display);
  const pres = presEnd.map((en, i) => A(i === 0 ? t1 : i === 3 || i === 4 ? stem : t3, en));
  const ear = conj === 'ar' && stem.endsWith('e'); // passeio, passeia, passeie
  if (ear) for (const i of [0, 1, 2, 5]) pres[i] = `${stem}i${presEnd[i]}`;
  if (conj === 'er' && stem.endsWith('o')) pres.splice(1, 2, `${stem.slice(0, -1)}óis`, `${stem.slice(0, -1)}ói`); // móis, mói
  if (conj === 'ir' && stem.endsWith('a')) {
    pres[0] = `${stem}io`; // caio, cais, cai
    pres[1] = `${stem}is`;
    pres[2] = `${stem}i`;
  }
  if (conj === 'ir' && /[^gq]u$/.test(stem)) {
    pres[1] = `${stem}is`; // possuis, possui
    pres[2] = `${stem}i`;
    if (/str$/.test(stem.slice(0, -1)) && !/instru$/.test(stem)) {
      const o = `${stem.slice(0, -1)}o`; // constrói, constroem
      pres[1] = `${o.slice(0, -1)}óis`;
      pres[2] = `${o.slice(0, -1)}ói`;
      pres[5] = `${o}em`;
    }
  }
  if (conj !== 'ar' && /[au]z$/.test(stem)) pres[2] = stem; // conduz, jaz
  const pretEnd =
    conj === 'ar'
      ? ['ei', 'aste', 'ou', 'amos', 'astes', 'aram']
      : conj === 'er'
        ? ['i', 'este', 'eu', 'emos', 'estes', 'eram']
        : ['i', 'iste', 'iu', 'imos', 'istes', 'iram'];
  const pret = pretEnd.map((en) => A(stem, en));
  const impEnd =
    conj === 'ar'
      ? ['ava', 'avas', 'ava', 'ávamos', 'áveis', 'avam']
      : ['ia', 'ias', 'ia', 'íamos', 'íeis', 'iam'];
  const imp = impEnd.map((en) => A(stem, en));
  const fut = ['ei', 'ás', 'á', 'emos', 'eis', 'ão'].map((en) => display + en);
  const cond = ['ia', 'ias', 'ia', 'íamos', 'íeis', 'iam'].map((en) => display + en);
  const sv = conj === 'ar' ? 'e' : 'a';
  // -er/-ir: o subjuntivo sai da 1ª sg (confiro -> confira, conheço -> conheça).
  const subj = ['a', 'as', 'a', 'amos', 'ais', 'am'].map((en, i) => {
    const forte = !(i === 3 || i === 4);
    if (ear && forte) return `${stem}ie${en.slice(1)}`;
    if (conj === 'ir' && stem.endsWith('a')) return `${stem}ia${en.slice(1)}`;
    const t = conj !== 'ar' && STEM_CHANGE[display] !== 'acento' ? t1 : forte ? t1 : stem;
    return A(t, sv + en.slice(1));
  });
  const isEnd =
    conj === 'ar'
      ? ['asse', 'asses', 'asse', 'ássemos', 'ásseis', 'assem']
      : conj === 'er'
        ? ['esse', 'esses', 'esse', 'éssemos', 'ésseis', 'essem']
        : ['isse', 'isses', 'isse', 'íssemos', 'ísseis', 'issem'];
  const impSubj = isEnd.map((en) => A(stem, en));
  const futSubj =
    conj === 'ar'
      ? ['ar', 'ares', 'ar', 'armos', 'ardes', 'arem'].map((en) => display.slice(0, -2) + en)
      : (conj === 'er'
          ? ['er', 'eres', 'er', 'ermos', 'erdes', 'erem']
          : ['ir', 'ires', 'ir', 'irmos', 'irdes', 'irem']
        ).map((en) => A(stem, en));
  const part = PART_IRREG[display] ?? hiato(A(stem, conj === 'ar' ? 'ado' : 'ido'), stem);
  if (conj !== 'ar')
    for (const arr of [pres, pret, imp, impSubj, futSubj]) arr.splice(0, arr.length, ...arr.map((f) => hiato(f, stem)));
  if (conj === 'ir' && /[^gq]u$|a$/.test(stem)) {
    pres[1] = pres[1].replace(/ís$/, 'is'); // só vós é tônico: possuís
    pres[2] = pres[2].replace(/í$/, 'i');
  }
  return [
    table(`Presente — ${display}`, HEAD6, [['ativo', ...pres]], undefined, SEC_IND),
    table(`Pretérito perfeito — ${display}`, HEAD6, [['ativo', ...pret]], undefined, SEC_IND),
    table(`Pretérito imperfeito — ${display}`, HEAD6, [['ativo', ...imp]], undefined, SEC_IND),
    table(
      `Futuro do presente / do pretérito — ${display}`,
      ['tempo', ...HEAD6.slice(1)],
      [
        ['fut. presente', ...fut],
        ['fut. pretérito', ...cond],
      ],
      undefined,
      SEC_IND,
    ),
    table(
      `Subjuntivo — ${display}`,
      ['modo', ...HEAD6.slice(1)],
      [
        ['presente', ...subj],
        ['imperfeito', ...impSubj],
        ['futuro', ...futSubj],
      ],
      undefined,
      SEC_SUBJ,
    ),
    table(
      `Imperativo · formas nominais — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo', [pres[1].replace(/s$/, ''), subj[2], subj[3], pres[4].replace(/s$/, ''), subj[5]].join(' / ')],
        ['infinitivo', display],
        ['gerúndio', A(stem, conj === 'ar' ? 'ando' : conj === 'ir' ? 'indo' : 'endo')],
        ['particípio', participleDisplay(display, part)],
      ],
      'Perfeitos com ter/haver + particípio.',
      SEC_IMP,
    ),
  ];
}

const PT_MASC_EXCECOES = new Set([
  'coração', 'dia', 'profeta', 'poeta', 'planeta', 'problema', 'sistema', 'tema', 'poema',
  'idioma', 'clima', 'cometa', 'drama', 'mapa', 'programa', 'diadema', 'anátema', 'enigma',
  'dogma', 'estigma', 'telefonema', 'papa', 'guia', 'pijama',
]);

function reversePtNounPl(low: string): string | undefined {
  if (!ptNounPlReverse) {
    ptNounPlReverse = new Map();
    for (const k of Object.keys(PT_NOUN_PL)) {
      const v = PT_NOUN_PL[k];
      if (!ptNounPlReverse.has(v)) ptNounPlReverse.set(v, k);
    }
  }
  return ptNounPlReverse.get(low);
}
let ptNounPlReverse: Map<string, string> | null = null;

function nounTables(word: string): { tables: MorphTable[]; notes: string[] } {
  const low = word.toLowerCase();
  let gender = 'masculino / feminino (ver dicionário)';
  if (/(o|or|ês|l|m|ão|éu|eu)$/.test(low)) gender = 'masculino (provável)';
  if (/(a|ade|ice|ção|são|gem|tude|ia)$/.test(low)) gender = 'feminino (provável)';
  // ERR-coração: -ção/-a que são masculinos.
  if (PT_MASC_EXCECOES.has(low)) gender = 'masculino';
  let plural = word + 's';
  const irregPl = reversePtNounPl(low);
  if (irregPl) plural = irregPl;
  else plural = pluralPt(low) === low ? word : word.slice(0, 1) + pluralPt(low).slice(1);
  return {
    tables: [
      nounNumberTable({
        word,
        plural,
        note: `Gênero: ${gender}.`,
        section: SEC_NOUN,
      }),
    ],
    notes: ['Plural: -s; -m→-ns, -al→-ais, -el→-éis, -il→-is (tônico) ou -eis (átono), -r/-z→-es; -ão→-ões, em alguns -ãos ou -ães.'],
  };
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  const ADJ_IRREG: Record<string, [string, string, string]> = {
    bom: ['boa', 'bons', 'boas'],
    mau: ['má', 'maus', 'más'],
  };
  if (ADJ_IRREG[low]) {
    const [f, mp, fp] = ADJ_IRREG[low];
    return [
      adjectiveGenderTable({
        word, masc: word, fem: f, mpl: mp, fpl: fp,
        note: 'Grau: melhor (comparativo de bom), pior (de mau); ótimo/péssimo.',
        section: SEC_ADJ,
      }),
    ];
  }
  const { masc, fem, mpl, fpl } = adjetivoPt(low);
  return [
    adjectiveGenderTable({
      word,
      masc,
      fem,
      mpl,
      fpl,
      note: 'Grau: mais/menos + adjetivo; superlativo o/a mais…; melhor, pior, maior, menor.',
      section: SEC_ADJ,
    }),
  ];
}

// Formas flexionadas frequentes que o verbete guarda como raiz ("andamos"
// com POS VERB) — sem isto abriam "Palavra — andamos" sem conjugar andar.
const PT_SURFACE_LEMMA: Record<string, string> = semProto(PT_SURFACE_LEMMA_JSON) as unknown as Record<string, string>;

// Plurais de adjetivo em -e terminados em -es (verdejantes → verdejante).
// Sem isto o motor inventava o substantivo *verdejantes → *verdejantess.
const PT_ADJ_SURFACE: Record<string, string> = semProto(PT_ADJ_SURFACE_JSON) as unknown as Record<string, string>;
type PtIrregAdjEntry = { masc: string; fem: string; mpl: string; fpl: string; formas: string[]; nota?: string };
const PT_ADJ_IRREG = semProto(PT_ADJ_IRREG_JSON) as unknown as Record<string, PtIrregAdjEntry>;
const PT_ADJ_IRREG_BY_FORM: Map<string, { lemma: string; entry: PtIrregAdjEntry }> = (() => {
  const m = new Map<string, { lemma: string; entry: PtIrregAdjEntry }>();
  for (const [lemma, entry] of Object.entries(PT_ADJ_IRREG)) {
    m.set(lemma.toLowerCase(), { lemma, entry });
    for (const f of entry.formas) m.set(f.toLowerCase(), { lemma, entry });
  }
  return m;
})();
const PT_OBLIQUOS_TABLE: MorphTable | undefined = (
  PT_CLOSED_JSON as { pronoun?: MorphTable[] }
).pronoun?.find((t) => /oblíquos átonos/i.test(t.caption ?? ''));

// ERR-130/138/GRAM-76: plurais nominais irregulares ou com acento.
const PT_NOUN_PL: Record<string, string> = semProto(PT_NOUN_PL_JSON) as unknown as Record<string, string>;
// Plurale tantum: só existem no plural (as trevas).
const PT_PL_TANTUM = new Set<string>(PT_PL_TANTUM_JSON);
// Singulares terminados em -s (não são plurais).
const PT_SG_S = new Set<string>(PT_SG_S_JSON);

/** Singular de um plural nominal (homens→homem, céus→céu), ou null. */
export function portugueseNounSingular(word: string): string | null {
  const w = word.toLowerCase();
  if (PT_NOUN_PL[w]) return PT_NOUN_PL[w];
  if (PT_SG_S.has(w) || w.length < 4 || !w.endsWith('s')) return null;
  if (w.endsWith('ns')) return w.slice(0, -2) + 'm';
  if (w.endsWith('ões')) return w.slice(0, -3) + 'ão';
  if (w.endsWith('ães') || w.endsWith('ãos')) return w.slice(0, -3) + 'ão';
  if (w.endsWith('éis')) return w.slice(0, -3) + 'el';
  if (w.endsWith('óis')) return w.slice(0, -3) + 'ol';
  if (w.endsWith('ais')) return w.slice(0, -2) + 'l';
  if (w.endsWith('uis')) return w.slice(0, -2) + 'l';
  if (PT_PL_TANTUM.has(w)) return null;
  // -res: árvores/pobres (tema -re, com acento ou grupo consonantal) × mares/flores (tema -r).
  if (/[bcdfgptv]res$/.test(w) || (/res$/.test(w) && /[áéíóúâêô]/.test(w.slice(0, -3)))) return w.slice(0, -1);
  if (/[rz]es$/.test(w)) return w.slice(0, -2);
  if (/[aeiouéêóôáíú]s$/.test(w) && !/[^aeiou]is$/.test(w)) return w.slice(0, -1);
  return null;
}

// ERR-133: contrações preposição + artigo/pronome, com a decomposição.
const PT_CONTRACTIONS: Record<string, string> = semProto(PT_CONTRACTIONS_JSON) as unknown as Record<string, string>;

/** Tabela de contração (nele = em + ele), ou null. */
export function portugueseContraction(word: string): PortugueseAnalysis | null {
  const parts = PT_CONTRACTIONS[word.toLowerCase()];
  if (!parts) return null;
  return {
    lemma: word.toLowerCase(),
    kind: 'preposition',
    stem: word,
    conj: '—',
    tables: [
      table(
        `Contração — ${word}`,
        ['forma', 'decomposição'],
        [[word, parts]],
        'Contração de preposição com artigo/pronome/demonstrativo.',
        'Preposição',
      ),
    ],
    notes: [`Contração: ${word} = ${parts}.`],
  };
}

const PT_IRREG_SURFACE: Record<string, string> = semProto(PT_IRREG_SURFACE_JSON) as unknown as Record<string, string>;

export function analyzePortugueseWord(
  input: string,
  opts?: { posHint?: string | null },
): PortugueseAnalysis | null {
  const word = input.trim().toLowerCase();
  if (!word) return null;

  // PT-SYS-01/03/07/10 — casos pontuais de regressão (auditoria).
  const PT_PUNCTUAL: Record<string, { lemma: string; kind: PortugueseKind; gloss?: string }> = semProto(PT_PUNCTUAL_JSON) as unknown as Record<string, { lemma: string; kind: PortugueseKind; gloss?: string }>;
  const punt = PT_PUNCTUAL[word];
  if (punt) {
    const base = punt.lemma !== word && !PT_PUNCTUAL[punt.lemma] ? analyzePortugueseWord(punt.lemma, opts) : null;
    if (base?.tables.length) return { ...base, kind: punt.kind, gloss: punt.gloss ?? base.gloss, notes: [`Forma flexionada de ${punt.lemma}.`, ...base.notes] };
    if (punt.kind === 'noun') return { lemma: punt.lemma, kind: 'noun', stem: punt.lemma, ...nounTables(punt.lemma), gloss: punt.gloss, conj: '—' };
    return {
      lemma: punt.lemma,
      kind: punt.kind,
      stem: punt.lemma,
      tables: [
        table(
          `${punt.kind === 'pronoun' ? 'Pronome' : punt.kind === 'adverb' ? 'Advérbio' : punt.kind === 'verb' || punt.kind === 'verb-irregular' ? 'Verbo' : 'Substantivo'} — ${word}`,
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

  if (!opts?.posHint && PT_IRREG_SURFACE[word]) {
    const _base = analyzePortugueseWord(PT_IRREG_SURFACE[word], opts);
    if (_base) return { ..._base, notes: [`Forma flexionada de ${PT_IRREG_SURFACE[word]}.`, ..._base.notes] };
  }
  const adjLemma = PT_ADJ_SURFACE[word];
  if (adjLemma) {
    const base = analyzePortugueseWord(adjLemma, { ...opts, posHint: 'adjective' });
    if (base?.tables.length)
      return {
        ...base,
        notes: [`Forma flexionada de ${adjLemma}.`, ...base.notes],
      };
  }
  const surfaceLemma = PT_SURFACE_LEMMA[word];
  if (surfaceLemma) {
    const base = analyzePortugueseWord(surfaceLemma, opts);
    if (base?.tables.length)
      return {
        ...base,
        notes: [`Forma flexionada de ${surfaceLemma}.`, ...base.notes],
      };
  }
  // Ênclise/mesóclise (amá-lo, diz-se, dir-me-ia): reduz à forma verbal e
  // resolve pelo índice de irregulares + reverso; anota o pronome.
  if (word.includes('-')) {
    const got = analyzePtClitic(word);
    if (got) return got;
  }
  // Trava anti-conjugação: nome próprio bíblico nunca vira verbo/substantivo
  // comum (ex. "Belém" mostrava plural "Beléms"; "belem" virava "belar").
  const proper = detectProperNoun(word);
  if (proper) {
    return {
      lemma: proper.display,
      kind: 'proper',
      stem: proper.display,
      conj: '—',
      tables: [
        properNounTable({
          display: proper.display,
          meaning: properPt(proper),
          flexion: 'invariável — não conjuga',
          note: 'Nome próprio: sem plural nem conjugação.',
          section: 'Nome próprio',
        }),
      ],
      notes: [NOTE_PROPER],
      gloss: properPt(proper),
    };
  }
  const contraction = portugueseContraction(word);
  if (contraction) return contraction;
  // ERR-588: pronome relativo cujo / cuja / cujos / cujas.
  if (/^cuj[oa]s?$/.test(word)) {
    return {
      lemma: 'cujo',
      kind: 'pronoun',
      stem: 'cuj-',
      conj: '—',
      tables: [
        table(
          'Pronome relativo — cujo',
          ['gênero', 'singular', 'plural'],
          [
            ['masculino', 'cujo', 'cujos'],
            ['feminino', 'cuja', 'cujas'],
          ],
          'Concorda em gênero e número com o substantivo possuído (não com o possuidor): “o livro cujo autor”, “a casa cuja porta”.',
          'Pronome',
        ),
      ],
      notes: ['Pronome relativo possessivo: cujo / cuja / cujos / cujas (“de que, do qual”).'],
      gloss: 'de que; do qual; da qual',
    };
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
  // Lema verbal do dicionário (forma → infinitivo). Sem isto, "faltará"
  // caía no fallback de substantivo (*faltarás) mesmo com o verbete no mapa
  // injetado pelo leitor — o mesmo caminho que o espanhol já usa.
  const dictLemma = verbLemma('pt')?.[word];
  if (dictLemma && /(ar|er|ir|or|ôr)$/.test(dictLemma) && dictLemma.length > 2) {
    const base = analyzePortugueseWord(dictLemma, opts);
    if (base?.tables.length && base.kind !== 'noun' && base.kind !== 'unknown') {
      return {
        ...base,
        notes: [`Forma flexionada de ${dictLemma} (verbete do dicionário).`, ...base.notes],
      };
    }
  }
  // Nomes comuns que terminam em -r e não são verbos (ERR-51: falsos positivos verbais).
  const PT_NOMINAL_EXCEPTIONS = new Set(['mar', 'mulher']);
  if (PT_NOMINAL_EXCEPTIONS.has(word)) {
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
    const b = analyzePortugueseWord(comp);
    if (b) {
      return {
        ...b,
        lemma: word,
        stem: word.slice(0, -2),
        tables: tabelasDoComposto(b.tables, comp, word, COMPOUND_ACCENT),
        notes: [`Conjuga como ${comp}.`],
      };
    }
  }
  const m = word.match(/^(.*?)(ar|er|ir|or|ôr)$/);
  if (m && m[1].length >= 1 && (m[2] !== 'or' || STEM[word])) {
    const stem = m[1];
    const conj = m[2] === 'or' || m[2] === 'ôr' ? 'er' : m[2]; // pôr/compôr usam terminações de -er
    const spec = STEM[word];
    if (spec) {
      return {
        lemma: word,
        kind: 'verb-irregular',
        stem,
        conj,
        tables: stemTables(word, stem, conj, spec),
        notes: ['Verbo irregular de tema alternante.'],
      };
    }
    return {
      lemma: word,
      kind: 'verb',
      stem,
      conj,
      tables: regularTables(word, stem, conj),
      notes: ['Verbo regular.'],
    };
  }
  // ERR-76: `também` é advérbio de inclusão, não substantivo sequestrado
  // pela heurística de -m. As demais invariáveis continuam no ramo genérico.
  if (word === 'também') {
    return invariantResult({
      word,
      note: 'Advérbio de inclusão — invariável.',
      conj: '—',
      kind: 'adverb',
    });
  }
  if (/^(me|te|se|lhe|lhes|nos|vos)$/.test(word) && PT_OBLIQUOS_TABLE) {
    return {
      lemma: word,
      kind: 'pronoun',
      stem: word,
      conj: '—',
      tables: [PT_OBLIQUOS_TABLE],
      notes: ['Pronome oblíquo átono (complemento verbal: próclise, ênclise ou mesóclise).'],
    };
  }
  const irregAdj = PT_ADJ_IRREG_BY_FORM.get(word);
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
          note: entry.nota ?? 'Grau: mais/menos + adjetivo; superlativo o/a mais…',
          section: SEC_ADJ,
        }),
      ],
      notes: entry.nota ? [entry.nota] : [`Adjetivo irregular — ${lemma}.`],
    };
  }
  if (
    // “o mal”, “o bem” como nome têm plural (males, bens).
    !(opts?.posHint === 'noun' && /^(mal|bem|sim|não)$/.test(word)) &&
    /^(o|a|os|as|um|uma|uns|umas|eu|tu|ele|ela|eles|elas|nós|vós|me|te|se|lhe|lhes|nos|vos|este|esta|estes|estas|esse|essa|esses|essas|aquele|aquela|aqueles|aquelas|meu|teu|seu|nosso|vosso|quem|muito|mais|menos|bem|mal|sim|não|também|e|ou|mas|porque|se|que|de|em|com|por|para|sem|sobre|sob|entre|até|desde|contra|perante|após|pelo|pela|pelos|pelas|mim|comigo|ti|contigo|conosco|convosco|consigo|sempre|nunca|agora|hoje|ontem|aqui|ali|onde|quando|como)$/.test(
      word,
    )
  ) {
    return invariantResult({
      word,
      note: 'Palavra invariável (artigo, pronome, advérbio, preposição ou conjunção).',
      conj: '—',
    });
  }
  const nounSg = portugueseNounSingular(word);
  if (nounSg && nounSg !== word && opts?.posHint !== 'adjective') {
    const base = analyzePortugueseWord(nounSg, opts);
    if (base?.tables.length && (base.kind === 'noun' || base.kind === 'adjective')) {
      return { ...base, notes: [`Plural de ${nounSg}.`, ...base.notes] };
    }
  }
  const adjExplicit = opts?.posHint === 'adjective';
  if (adjExplicit) {
    return {
      lemma: word,
      kind: 'adjective',
      stem: word,
      conj: '—',
      tables: adjectiveTables(word),
      notes: ['Adjetivo: concorda em gênero e número.'],
    };
  }
  const n = nounTables(word);
  // Apenas sufixos tipicamente adjetivais produzem leitura de adjetivo biforme,
  // evitando que substantivos como "verbo" ou "princípio" abram Adjetivo (*verba, *princípia).
  const adjProductive =
    /(oso|ivo|ável|ível|ico|ino|ano|ário|ório|ês|al|ar|el|il|ul|nte|dor|igno|egno)$/.test(word);
  // ERR-203: cônsul/procônsul são só substantivos (plural cônsules, nunca *cônsuis).
  const soSubstantivo = /^(pro|vice-)?cônsul$/.test(word);
  if (adjProductive && word.length > 3 && !soSubstantivo) {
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

// ---- particípios duplos (forma regular + curta): pago/pagado, ganho/ganhado…
const PART2: Record<string, string> = semProto(PART2_JSON) as unknown as Record<string, string>;

/** Exibição do particípio com a forma curta quando existir. */
export function participleDisplay(display: string, regular: string): string {
  const short = PART2[display];
  return short && short !== regular ? `${regular} / ${short}` : regular;
}

// ---- ênclise/mesóclise + índice forma→lema (irregulares) ----
const PT_CLIT = new Set<string>(PT_CLIT_JSON);
const PT_MESO_END = new Set<string>(PT_MESO_END_JSON);

/** Formas verbais candidatas a partir de forma com hífen (amá-lo → amá…, fortalecei-vos → fortalecer). */
export function decliticizePt(form: string): string[] {
  const low = form.toLowerCase();
  if (!low.includes('-')) return [low];
  const parts = low.split('-').filter(Boolean);
  const head = parts[0];
  const out: string[] = [];
  // Imperativo 2ª pl / finito com enclítico (fortalecei-vos → fortalecer, louvai-o → louvar, servi-lo → servir, inclinam-se → inclinar)
  if (/aram$/.test(head) && head.length >= 6) out.push(`${head.slice(0, -4)}ar`);
  if (/eram$/.test(head) && head.length >= 6) out.push(`${head.slice(0, -4)}er`);
  if (/iram$/.test(head) && head.length >= 6) out.push(`${head.slice(0, -4)}ir`);
  if (/am$/.test(head) && head.length >= 4) out.push(`${head.slice(0, -2)}ar`);
  if (/ou$/.test(head) && head.length >= 4) out.push(`${head.slice(0, -2)}ar`);
  if (/[ei]u$/.test(head) && head.length >= 4) out.push(`${head.slice(0, -1)}r`);
  if (/avam?$/.test(head)) out.push(head.replace(/avam?$/, 'ar'));
  if (/em$/.test(head) && head.length >= 4) out.push(`${head.slice(0, -2)}er`, `${head.slice(0, -2)}ir`, `${head.slice(0, -2)}ar`);
  if (/ai$/.test(head) && head.length >= 4) out.push(`${head.slice(0, -2)}ar`);
  if (/ei$/.test(head) && head.length >= 4) out.push(`${head.slice(0, -2)}er`);
  if (/i$/.test(head) && !/[aeo]i$/.test(head) && head.length >= 3) out.push(`${head.slice(0, -1)}ir`);
  if (/[ae]$/.test(head) && head.length >= 4) {
    out.push(`${head.slice(0, -1)}ar`, `${head.slice(0, -1)}er`, `${head.slice(0, -1)}ir`, `${head}r`);
  }
  out.push(head);
  if (!/[aeo]i$/.test(head)) out.push(`${head}r`);
  // mesóclise: dir-me-ia → diria (futuro/condicional + pronome no meio)
  if (parts.length === 3 && PT_CLIT.has(parts[1]) && PT_MESO_END.has(parts[2])) {
    out.push(head + parts[2]);
  }
  return [...new Set(out)];
}

/** Índice forma→lema a partir das tabelas de FULL+STEM (lazy, ~4k). */
const portugueseIdx = lazyLemmaIndex([...Object.keys(FULL), ...Object.keys(STEM), ...Object.keys(COMPOUND), ...Object.keys(STEM_CHANGE), ...Object.keys(PART_IRREG)], (l) =>
  analyzePortugueseWord(l),
);
export const portugueseLemmaIndex = portugueseIdx;

/** Lemas para uma forma (com ou sem clítico): índice + infinitivo VERIFICADO nas tabelas.
 *  A verificação (forma aparece nas tabelas do lema) impede verbos inventados
 *  na hora (dir, diriar, fortaleceir): só entra quem regenera a forma. */
export function portugueseLemmaOfForm(form: string): string[] {
  const exactSurface = PT_IRREG_SURFACE[bareKey(form)];
  if (bareKey(form) === 'crias' && exactSurface) return [exactSurface];
  const cands = decliticizePt(form);
  const found = indexLookup(
    portugueseIdx(),
    analyzePortugueseWord,
    (k) => k === 'verb' || k === 'verb-irregular',
    cands,
  );
  const surfaceTargets = new Set(cands.map((c) => bareKey(c)).filter((b) => !b.endsWith('r')));
  const infCands: string[] = [];
  for (const c of cands) {
    const b = bareKey(c);
    if (b.length < 3) continue;
    if (/(ar|er|ir)$/i.test(b)) infCands.push(b);
    else if (!/[aeo]i$/i.test(b)) infCands.push(`${b}r`);
  }
  for (const inf of [...new Set(infCands)]) {
    try {
      const a = analyzePortugueseWord(inf);
      if (!a || (a.kind !== 'verb' && a.kind !== 'verb-irregular') || found.includes(a.lemma))
        continue;
      const ok = a.tables.some((t) =>
        t.rows.some(
          (row) =>
            !/infinitiv/i.test(row[0] ?? '') &&
            row
              .slice(1)
              .some((cell) => cell.split('/').some((part) => surfaceTargets.has(bareKey(part.trim())))),
        ),
      );
      if (ok) found.push(a.lemma);
    } catch {
      /* noop */
    }
  }
  return found;
}

/** Resolve forma com pronome (amá-lo = amar + o) ou null. */
/** Verbos regulares comuns em -er/-ir: decidem vendem-se → vender (não *vendar). */
const VERBOS_ER_IR = new Set<string>(VERBOS_ER_IR_JSON);
let corpusCache: { de: unknown; set: Set<string> } | null = null;
function verbosDoCorpus(): Set<string> {
  const mapa = verbLemma('pt');
  if (corpusCache?.de !== mapa || !corpusCache) corpusCache = { de: mapa, set: new Set(Object.values(mapa ?? {})) };
  return corpusCache.set;
}

function analyzePtClitic(word: string): PortugueseAnalysis | null {
  const parts = word.split('-').filter(Boolean);
  const clitics = parts.slice(1).join('-');
  const isMeso =
    parts.length === 3 && PT_CLIT.has(parts[1]) && PT_MESO_END.has(parts[2]);
  // bene-hadade e quiriate-arba são nomes compostos, não verbo + pronome.
  if (!isMeso && !parts.slice(1).every((p) => PT_CLIT.has(p))) return null;
  // ajuntem-se: sem prova no dicionário, “ajunter” e “ajuntar” dariam a mesma forma; vale o verbo que existe.
  const lemas = portugueseLemmaOfForm(word);
  const existe = (l: string) => l in FULL || l in STEM || l in STEM_CHANGE || VERBOS_ER_IR.has(l) || verbosDoCorpus().has(l);
  for (const lemma of [...lemas.filter(existe), ...lemas.filter((l) => !existe(l) && /ar$/.test(l)), ...lemas]) {
    const a = analyzePortugueseWord(lemma);
    if (a && (a.kind === 'verb' || a.kind === 'verb-irregular')) {
      const note = isMeso
        ? `Mesóclise: ${word} = ${parts[0] + parts[2]} + pronome (${parts[1]}).`
        : `Enclítico: ${word} = ${a.lemma} + pronome (${clitics}).`;
      return { ...a, notes: [note, ...a.notes] };
    }
  }
  // ERR-476: infinitivo pronominal (entregar-se, arrepender-se): a cabeça já é
  // o infinitivo; não pode cair no substantivo com plural "entregar-ses".
  if (parts.length === 2 && PT_CLIT.has(parts[1]) && /(ar|er|ir|or|ôr)$/.test(parts[0]) && parts[0].length >= 4) {
    const a = analyzePortugueseWord(parts[0]);
    if (a && (a.kind === 'verb' || a.kind === 'verb-irregular')) {
      return { ...a, notes: [`Pronominal: ${word} = ${a.lemma} + pronome (${parts[1]}).`, ...a.notes] };
    }
  }
  return null;
}

/** Tabelas de nome e adjetivo para a palavra que o dicionário diz não ser verbo. */
export const nominalTables = {
  noun: (w: string) => nounTables(w).tables,
  adjective: (w: string) => adjectiveTables(w),
};
