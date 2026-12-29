// Motor local de morfologia do italiano (offline-first).
// Verbo: presente, imperfetto, passato remoto, futuro, condizionale,
// congiuntivo (presente + imperfetto), imperativo, infinito/gerundio/participio.
// -are/-ere/-ire (com infixo -isc-) + irregulares (essere, avere, andare, fare,
// dire, stare, dare...). Substantivo: gênero + plural. Adjetivo: flexão + grau.
// Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
import { semProto } from '../semProto';
import FEM_NOUNS_E_JSON from '../../../tabelas/it/femininos-em-e.json';
import IT_PUNCTUAL_JSON from '../../../tabelas/it/palavras-fixas.json';
import IT_CONTRACTIONS_JSON from '../../../tabelas/it/contracoes.json';
import IT_SURFACE_JSON from '../../../tabelas/it/formas-verbais.json';
import FIXED_NOUNS_JSON from '../../../tabelas/it/substantivos-fixos.json';
import ITALIAN_KIND_LABEL_JSON from '../../../tabelas/it/rotulos.json';
import ISC_VERBS_JSON from '../../../tabelas/it/verbos-isc.json';
import FULL_JSON from '../../../tabelas/it/verbos-irregulares.json';
import STEM_JSON from '../../../tabelas/it/verbos-radicais.json';
import IT_IRREG_PL_JSON from '../../../tabelas/it/plurais-irregulares.json';
import IT_PLURALE_TANTUM_JSON from '../../../tabelas/it/so-plural.json';
import IT_SG_OF_PL_JSON from '../../../tabelas/it/plurais.json';
import IT_ADJ_PL_JSON from '../../../tabelas/it/adjetivos-flexionados.json';
import IT_CLIT_JSON from '../../../tabelas/it/cliticos.json';
import IT_PREP_ARTICOLATE_JSON from '../../../tabelas/it/preposicoes-articuladas.json';
import { lazyLemmaIndex, lemmaOfForm } from '../fullIndex';
import { buildFullVerbTables } from '../fullVerbTables';
import { stripTrailingClitics } from '../decliticize';
import {
  table,
  nounNumberTable,
  adjectiveGenderTable,
  invariantResult,
  HEAD6,
  SEC_IND,
  SEC_IMP,
  SEC_NOUN,
  SEC_ADJ,
  type MorphTable,
} from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
import { verbLemma } from '../verbLemmas';
export type { MorphTable } from '../morph-common';

export type ItalianKind = 'verb' | 'verb-irregular' | 'noun' | 'adjective' | 'adverb' | 'pronoun' | 'preposition' | 'conjunction' | 'unknown';

export interface ItalianAnalysis {
  lemma: string;
  kind: ItalianKind;
  stem: string;
  conj: string;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlIt = (lemma: string): string => wiktionaryUrl(lemma, 'Italian');

export const ITALIAN_KIND_LABEL: Record<ItalianKind, string> = semProto(ITALIAN_KIND_LABEL_JSON) as unknown as Record<ItalianKind, string>;


// O italiano nomeia o modo "Subjuntivo (congiuntivo)": é o mesmo modo, com o
// nome que o italiano usa. Fica local porque o texto NÃO é o do português.
const SEC_SUBJ = 'Subjuntivo (congiuntivo)';

// Verbos em -ire com infixo -isc- (finire, capire, preferire...)
const ISC_VERBS = ISC_VERBS_JSON as unknown as string[];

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
  imp2?: string;
  part: string;
  ger?: string;
  /** Outro tema de futuro em uso (udirò / udrò). */
  futAlt?: string;
}

/** -ere fraco: credei / credetti; depois de t só credei (battei). */
const pretFracoEre = (tema: string): string[] =>
  [['ei', 'etti'], ['esti'], ['é', 'ette'], ['emmo'], ['este'], ['erono', 'ettero']].map((fs) =>
    fs.filter((f) => !/^ett/.test(f) || !tema.endsWith('t')).map((f) => tema + f).join(' / '),
  );

const STEM: Record<string, StemSpec> = semProto(STEM_JSON) as unknown as Record<string, StemSpec>;

function fullTables(display: string, s: FullIrreg): MorphTable[] {
  return buildFullVerbTables({
    display,
    persons: HEAD6.slice(1),
    labels: {
      fut: 'Futuro / condizionale',
      subj: 'Congiuntivo',
      imperative: 'Imperativo · forme nominali',
      futRow: 'futuro',
      condRow: 'condizionale',
      subjPresRow: 'presente',
      subjImpRow: 'imperfetto',
    },
    sections: { ind: SEC_IND, subj: SEC_SUBJ, imp: SEC_IMP },
    indicative: [
      { label: 'Presente', forms: s.pres },
      { label: 'Imperfetto', forms: s.imp },
      { label: 'Passato remoto', forms: s.pret },
    ],
    fut: s.fut,
    cond: s.cond,
    subj: s.subj,
    impSubj: s.impSubj,
    imperativeRows: [
      ['imperativo', s.imperative.join(' / ')],
      ['infinito', display],
      ['gerundio', s.ger],
      ['participio', s.part],
    ],
  });
}

function stemTables(display: string, spec: StemSpec): MorphTable[] {
  const impBase = spec.impStem.replace(/v$/, '');
  const imp = ['vo', 'vi', 'va', 'vamo', 'vate', 'vano'].map((en) => impBase + en);
  // ERR-137: passato remoto forte só em 1sg/3sg/3pl (misi, mise, misero);
  // 2sg/1pl/2pl e o congiuntivo imperfetto usam o tema do infinitivo
  // (mettesti, mettemmo, mettessi — nunca misesti/misessi).
  // O tema fraco vem do imperfeito: bevev- -> bevesti, ponev- -> ponesti, benedicev- -> benedicesti.
  const conjV = spec.impStem.slice(-2, -1);
  const weak = spec.impStem.slice(0, -2);
  const pret =
    spec.pretStem === weak
      ? conjV === 'i'
        ? ['ii', 'isti', 'ì', 'immo', 'iste', 'irono'].map((en) => weak + en)
        : pretFracoEre(weak)
      : [
          spec.pretStem + 'i',
          weak + conjV + 'sti',
          spec.pretStem + 'e',
          weak + conjV + 'mmo',
          weak + conjV + 'ste',
          spec.pretStem + 'ero',
        ];
  const fut = ['ò', 'ai', 'à', 'emo', 'ete', 'anno'].map((en) => [spec.futStem, spec.futAlt].filter(Boolean).map((t) => t + en).join(' / '));
  const cond = ['ei', 'esti', 'ebbe', 'emmo', 'este', 'ebbero'].map((en) => [spec.futStem, spec.futAlt].filter(Boolean).map((t) => t + en).join(' / '));
  const subStem = spec.subjStem ?? spec.impStem.replace(/ev$/, '');
  // 1pl/2pl do congiuntivo = 1pl do presente (sappiamo/sappiate, mettiamo/mettiate).
  const subj = [
    subStem + 'a',
    subStem + 'a',
    subStem + 'a',
    spec.pres[3],
    spec.pres[3].replace(/iamo$/, 'iate'),
    subStem + 'ano',
  ];
  const impSubj = ['ssi', 'ssi', 'sse', 'ssimo', 'ste', 'ssero'].map(
    (en) => weak + conjV + en,
  );
  const gerund = spec.ger ?? `${spec.impStem.replace(/[aei]v$/, '')}endo`;
  return [
    table(`Presente — ${display}`, HEAD6, [['ativo', ...spec.pres]], undefined, SEC_IND),
    table(`Imperfetto — ${display}`, HEAD6, [['ativo', ...imp]], undefined, SEC_IND),
    table(`Passato remoto — ${display}`, HEAD6, [['ativo', ...pret]], undefined, SEC_IND),
    table(
      `Futuro / condizionale — ${display}`,
      ['tempo', ...HEAD6.slice(1)],
      [
        ['futuro', ...fut],
        ['condizionale', ...cond],
      ],
      undefined,
      SEC_IND,
    ),
    table(
      `Congiuntivo — ${display}`,
      ['modo', ...HEAD6.slice(1)],
      [
        ['presente', ...subj],
        ['imperfetto', ...impSubj],
      ],
      undefined,
      SEC_SUBJ,
    ),
    table(
      `Imperativo · forme nominali — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo', `${spec.imp2 ?? spec.pres[1]} / ${spec.imp2 ? subj[4] : spec.pres[4]}`],
        ['infinito', display],
        ['gerundio', gerund],
        ['participio', spec.part],
      ],
      'Perfeitos com avere/essere + particípio (ho creduto, è venuto).',
      SEC_IMP,
    ),
  ];
}

function regularTables(display: string, stem: string, conj: string): MorphTable[] {
  const isc = conj === 'ire' && ISC_VERBS.includes(display);
  const I = (s: string) => (isc ? stem + 'isc' + s : stem + s);
  let pres: string[];
  let part: string;
  if (conj === 'are') {
    pres = [stem + 'o', stem + 'i', stem + 'a', stem + 'iamo', stem + 'ate', stem + 'ano'];
    part = stem + 'ato';
  } else if (conj === 'ere') {
    pres = [stem + 'o', stem + 'i', stem + 'e', stem + 'iamo', stem + 'ete', stem + 'ono'];
    part = stem + 'uto';
  } else {
    pres = [I('o'), I('i'), I('e'), stem + 'iamo', stem + 'ite', I('ono')];
    part = stem + 'ito';
  }
  const impStem = conj === 'are' ? stem + 'av' : stem + (conj === 'ere' ? 'ev' : 'iv');
  const imp = ['o', 'i', 'a', 'amo', 'ate', 'ano'].map((en) => impStem + en);
  const pret =
    conj === 'are'
      ? ['ai', 'asti', 'ò', 'ammo', 'aste', 'arono'].map((en) => stem + en)
      : conj === 'ire'
        ? ['ii', 'isti', 'ì', 'immo', 'iste', 'irono'].map((en) => stem + en)
        : pretFracoEre(stem);
  // ERR-154: o futuro de -ire perde o -e do infinitivo (finirò, não finireò).
  const futStem = conj === 'ire' ? stem + 'ir' : stem + 'er';
  const fut = ['ò', 'ai', 'à', 'emo', 'ete', 'anno'].map((en) => futStem + en);
  const cond = ['ei', 'esti', 'ebbe', 'emmo', 'este', 'ebbero'].map((en) => futStem + en);
  const subjStem = conj === 'are' ? stem + 'i' : stem + 'a';
  const subj =
    conj === 'are'
      ? ['', '', '', 'amo', 'ate', 'no'].map((en) => subjStem + en)
      : ['a', 'a', 'a', 'iamo', 'iate', 'ano'].map((en) => (isc && !/^i/.test(en) ? stem + 'isc' : stem) + en);
  const tv = conj === 'are' ? 'a' : conj === 'ere' ? 'e' : 'i';
  const impSubj = ['ssi', 'ssi', 'sse', 'ssimo', 'ste', 'ssero'].map((en) => stem + tv + en);
  // ERR-154: -care/-gare guardam o som duro antes de i/e (cerchi, preghiamo,
  // cercherò); -ciare/-giare não dobram o i (cominci, mangiamo, mangerò).
  if (conj === 'are') {
    const hard = /[cg]$/.test(stem);
    const soft = /[cg]i$/.test(stem);
    const fix = (f: string) => {
      if (!f.startsWith(stem)) return f;
      const rest = f.slice(stem.length);
      if (hard && /^[ie]/.test(rest)) return `${stem}h${rest}`;
      if (soft && /^[ie]/.test(rest)) return `${stem.slice(0, -1)}${rest}`;
      if (/i$/.test(stem) && !soft && /^i/.test(rest)) return `${stem}${rest.slice(1)}`;
      return f;
    };
    for (const arr of [pres, fut, cond, subj]) arr.splice(0, arr.length, ...arr.map(fix));
  }
  return [
    table(`Presente — ${display}`, HEAD6, [['ativo', ...pres]], undefined, SEC_IND),
    table(`Imperfetto — ${display}`, HEAD6, [['ativo', ...imp]], undefined, SEC_IND),
    table(`Passato remoto — ${display}`, HEAD6, [['ativo', ...pret]], undefined, SEC_IND),
    table(
      `Futuro / condizionale — ${display}`,
      ['tempo', ...HEAD6.slice(1)],
      [
        ['futuro', ...fut],
        ['condizionale', ...cond],
      ],
      undefined,
      SEC_IND,
    ),
    table(
      `Congiuntivo — ${display}`,
      ['modo', ...HEAD6.slice(1)],
      [
        ['presente', ...subj],
        ['imperfetto', ...impSubj],
      ],
      undefined,
      SEC_SUBJ,
    ),
    table(
      `Imperativo · forme nominali — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo', `${conj === 'are' ? pres[2] : pres[1]} / ${pres[4]}`], // 2ª sg do -are = 3ª sg do presente (prega, não *pregha)
        ['infinito', display],
        ['gerundio', stem + (conj === 'are' ? 'ando' : 'endo')],
        ['participio', part],
      ],
      'Perfeitos com avere/essere + particípio.',
      SEC_IMP,
    ),
  ];
}

// ERR-123/132/137: plurais irregulares e plurale tantum (uomini, occhi,
// dita, mani, tenebre) — o gerador genérico inventava uomi/occhii/dite/manii.
const IT_IRREG_PL: Record<string, string> = semProto(IT_IRREG_PL_JSON) as unknown as Record<string, string>;
const IT_PLURALE_TANTUM = new Set<string>(IT_PLURALE_TANTUM_JSON);
const IT_SG_OF_PL: Record<string, string> = semProto({
  ...Object.fromEntries(Object.entries(IT_IRREG_PL).map(([sg, pl]) => [pl, sg])),
  ...IT_SG_OF_PL_JSON,
});
const IT_ADJ_PL: Record<string, string> = semProto(IT_ADJ_PL_JSON) as unknown as Record<string, string>;

function nounTables(word: string): { tables: MorphTable[]; notes: string[] } {
  const low = word.toLowerCase();
  // Substantivos femininos conhecidos que terminam em -e (sem sufixo feminino
  // óbvio): o padrão genérico não os classifica, então abriam o gênero
  // "masculino / feminino (ver dicionário)". luz (la luce) é o caso reportado.
  const FEM_NOUNS_E = new Set<string>(FEM_NOUNS_E_JSON);
  let gender = 'masculino / feminino (ver dicionário)';
  if (FEM_NOUNS_E.has(low)) gender = 'feminino (provável)';
  if (/(o|ore|iere|ale|ore)$/.test(low)) gender = 'masculino (provável)';
  if (/(a|zione|sione|tà|tù|ice|ie)$/.test(low)) gender = 'feminino (provável)';
  let plural = word + 'i';
  if (IT_PLURALE_TANTUM.has(low)) plural = word;
  else if (IT_IRREG_PL[low]) plural = IT_IRREG_PL[low];
  else if (/[àèéìòù]$/.test(low) || /[^aeiou]$/.test(low)) plural = word;
  else if (/(c|g)a$/.test(low)) plural = word.slice(0, -1) + 'he';
  else if (low.endsWith('a')) plural = word.slice(0, -1) + 'e';
  else if (low.endsWith('e')) plural = word.slice(0, -1) + 'i';
  else if (/[^ì]io$/.test(low)) plural = word.slice(0, -1);
  else if (/[^aeiou](c|g)o$/.test(low) || /^.{0,3}(c|g)o$/.test(low)) plural = word.slice(0, -1) + 'hi';
  else if (low.endsWith('o')) plural = word.slice(0, -1) + 'i';
  if (IT_PLURALE_TANTUM.has(low)) gender = 'feminino (plurale tantum)';
  if (IT_IRREG_PL[low] && /a$/.test(IT_IRREG_PL[low])) gender = 'masculino no singular, feminino no plural';
  if (low === 'mano') gender = 'feminino';
  return {
    tables: [
      nounNumberTable({
        word,
        plural,
        note: `Gênero: ${gender}.`,
        section: SEC_NOUN,
      }),
    ],
    notes: ['Plural: -o→-i (libro→libri), -a→-e (casa→case), -e→-i (cane→cani).'],
  };
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  let ms = word,
    fs = word;
  if (low.endsWith('o')) {
    fs = word.slice(0, -1) + 'a';
  } else if (low.endsWith('a')) {
    ms = word.slice(0, -1) + 'o';
    fs = word;
  } else if (low.endsWith('e')) {
    ms = word;
    fs = word;
  }
  const mpl = /[^ì]io$/i.test(ms)
    ? ms.slice(0, -1)
    : /([cg])o$/i.test(ms)
      ? ms.slice(0, -1) + 'hi'
      : ms.endsWith('o')
        ? ms.slice(0, -1) + 'i'
        : ms.endsWith('e')
          ? ms.slice(0, -1) + 'i'
          : ms + 'i';
  const fpl = /([cg])a$/i.test(fs)
    ? fs.slice(0, -1) + 'he'
    : fs.endsWith('a')
      ? fs.slice(0, -1) + 'e'
      : fs.endsWith('e')
        ? fs.slice(0, -1) + 'i'
        : fs + 'i';
  return [
    adjectiveGenderTable({
      word,
      masc: ms,
      fem: fs,
      mpl,
      fpl,
      note: 'Grau: più/meno + adjetivo; superlativo il più…; migliore (melhor), peggiore (pior).',
      section: SEC_ADJ,
    }),
  ];
}

const VERBO_COMPOSTO_IT = /(tenere|porre|mettere|prendere|volgere|chiudere|correre|scrivere|vedere|scendere|trarre|durre|cogliere|togliere|sciogliere)$/;

export function analyzeItalianWord(input: string): ItalianAnalysis | null {
  const word = input.trim().toLowerCase();
  if (!word) return null;

  // ERR-482: elisão (l’uomo = lo + uomo, dell’uomo = dello + uomo, un’anima,
  // c’è, po’ não): analisa a palavra cheia e anota o artigo/preposição.
  const elis = word.match(/^(l|un|dell|nell|all|dall|sull|coll|quell|quest|bell|sant|c|d|m|t|s|v|n)['’](.{2,})$/);
  if (elis) {
    const CHEIA: Record<string, string> = {
      l: 'lo/la (artigo)', un: 'una (artigo)', dell: 'dello/della (di + artigo)', nell: 'nello/nella (in + artigo)',
      all: 'allo/alla (a + artigo)', dall: 'dallo/dalla (da + artigo)', sull: 'sullo/sulla (su + artigo)', coll: 'collo/colla (con + artigo)',
      quell: 'quello/quella', quest: 'questo/questa', bell: 'bello/bella', sant: 'santo/santa',
      c: 'ci', d: 'di', m: 'mi', t: 'ti', s: 'si', v: 'vi', n: 'ne',
    };
    const base = analyzeItalianWord(elis[2]);
    if (base && base.kind !== 'unknown') {
      return {
        ...base,
        notes: [`Elisão: ${word} = ${elis[1]}’ (${CHEIA[elis[1]] ?? elis[1]}) + ${elis[2]}.`, ...(base.notes ?? [])],
      };
    }
  }

  // IT-SYS-01/03/05/06/07/08/09 — casos pontuais de regressão (auditoria).
  const IT_PUNCTUAL: Record<string, { lemma: string; kind: ItalianKind; gloss?: string }> = semProto(IT_PUNCTUAL_JSON) as unknown as Record<string, { lemma: string; kind: ItalianKind; gloss?: string }>;
  // Preposições articuladas (nel = in + il).
  const IT_CONTRACTIONS: Record<string, [string, string]> = semProto(IT_CONTRACTIONS_JSON) as unknown as Record<string, [string, string]>;
  if (Object.hasOwn(IT_CONTRACTIONS, word)) {
    const [parts, gl] = IT_CONTRACTIONS[word];
    return {
      lemma: word,
      kind: 'preposition',
      stem: word,
      tables: [
        table(
          `Contração — ${word}`,
          ['forma', 'nota'],
          [[word, parts]],
          'Preposição articulada (preposição + artigo definido).',
          'Preposição',
        ),
        // ERR-482: o paradigma inteiro (nel/nello/nella… del/dello/della…).
        table(
          'Preposições articuladas',
          ['preposição', 'il', 'lo', 'la', "l'", 'i', 'gli', 'le'],
          IT_PREP_ARTICOLATE_JSON as string[][],
          'A preposição se junta ao artigo definido: in + lo = nello, di + la = della.',
          'Preposição',
        ),
      ],
      notes: [`Contração: ${word} = ${parts}.`],
      gloss: gl,
      conj: '—',
    };
  }
  const punt = IT_PUNCTUAL[word] ?? IT_PUNCTUAL[word.replace(/’/g, "'")];
  if (punt) {
    // ERR-347: quando o verbete curado aponta para um verbo irregular (ex.: sia -> essere),
    // delegar ao paradigma completo para manter a forma destacável (ex.: Congiuntivo).
    if ((punt.kind === 'verb' || punt.kind === 'verb-irregular') && punt.lemma !== word && FULL[punt.lemma]) {
      const base = analyzeItalianWord(punt.lemma);
      if (base && base.tables.length) {
        return {
          ...base,
          gloss: punt.gloss ?? base.gloss,
          notes: [`${word} → lema ${punt.lemma} (${punt.kind}); ${punt.gloss ?? ''}`, ...base.notes],
        };
      }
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

  // ERR-708: dì (com acento grave) = dia (substantivo invariável) × di' (com apóstrofo) = imperativo de dire.
  if (word === 'dì') {
    return {
      lemma: 'dì',
      kind: 'noun',
      stem: 'dì',
      conj: '—',
      gloss: 'dia',
      tables: [
        nounNumberTable({
          word: 'dì',
          plural: 'dì',
          note: "Substantivo masculino invariável («dia»). Não confundir com «di'» (com apóstrofo), imperativo 2ª sg de «dire» (diz!/dize!).",
          section: SEC_NOUN,
        }),
      ],
      notes: [
        "«dì» (com acento grave) = «dia» (substantivo masculino invariável).",
        "Referência cruzada: não confundir com «di'» (com apóstrofo), imperativo 2ª pessoa do singular de «dire» («diz!; dize!»).",
      ],
    };
  }
  // ERR-76: `si` é pronome (reflexivo), não substantivo nem clítico de verbo.
  if (word === 'si') {
    return invariantResult({
      word,
      note: 'Pronome reflexivo — invariável.',
      conj: '—',
      kind: 'pronoun',
    });
  }
  // Lema corrompido pelo tagger (temerei→temereo): a forma é do verbo temere.
  if (word === 'uomini') {
    return {
      lemma: 'uomo',
      kind: 'noun',
      stem: 'uom',
      conj: '—',
      tables: [
        nounNumberTable({
          word: 'uomo',
          plural: 'uomini',
          note: 'Plural irregular: uomo → uomini (“homem / homens”).',
          section: SEC_NOUN,
        }),
      ],
      notes: ['“uomini” é o plural irregular de uomo (“homem”).'],
    };
  }
  // rallegrarsi = rallegrare + si: conjuga como o verbo sem o pronome.
  const semSi = /^(.{2,}[aeio]r)si$/.exec(word);
  if (semSi && !/^(comp|app|scomp|sp|cosp|sc|p)arsi$/.test(word)) {
    const inf = semSi[1].endsWith('or') ? `${semSi[1]}re` : `${semSi[1]}e`;
    if (/[ai]re$/.test(inf) || STEM[inf] || FULL[inf] || VERBO_COMPOSTO_IT.test(inf)) {
      const base = analyzeItalianWord(inf);
      if (base && /^verb/.test(base.kind))
        return { ...base, lemma: word, notes: [`Verbo pronominal: ${inf} + si (mi, ti, si, ci, vi, si antes do verbo).`, ...base.notes] };
    }
  }
  const IT_SURFACE: Record<string, string> = semProto(IT_SURFACE_JSON) as unknown as Record<string, string>;
  if (IT_PLURALE_TANTUM.has(word)) {
    const n = nounTables(word);
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      conj: '—',
      tables: n.tables,
      notes: ['Plurale tantum: só existe no plural (le tenebre = as trevas).'],
    };
  }
  if (IT_ADJ_PL[word]) {
    const lemma = IT_ADJ_PL[word];
    return {
      lemma,
      kind: 'adjective',
      stem: lemma,
      conj: '—',
      tables: adjectiveTables(lemma),
      notes: [`Forma flexionada (plural) de ${lemma}.`],
    };
  }
  if (IT_SG_OF_PL[word] && IT_SG_OF_PL[word] !== word) {
    const lemma = IT_SG_OF_PL[word];
    const n = nounTables(lemma);
    return {
      lemma,
      kind: 'noun',
      stem: lemma,
      conj: '—',
      tables: n.tables,
      notes: [`Plural de ${lemma}.`, ...n.notes],
    };
  }
  if (IT_SURFACE[word]) {
    const base = analyzeItalianWord(IT_SURFACE[word]);
    if (base?.tables.length)
      return {
        ...base,
        notes: [`Forma flexionada de ${IT_SURFACE[word]}.`, ...base.notes],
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
  // Nomes comuns que terminam em -re e não são verbos (ERR-51: falsos positivos verbais).
  const IT_NOMINAL_EXCEPTIONS = new Set(['mare']);
  if (IT_NOMINAL_EXCEPTIONS.has(word)) {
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
  const m = word.match(/^(.*?)(are|ere|ire|rre)$/);
  if (m && m[1].length >= 1 && (m[2] !== 'rre' || Object.keys(STEM).some((k) => word.endsWith(k)))) {
    const [, stem, conj] = m;
    // Compostos com prefixo herdam o paradigma do verbo-base (intraprendere → prendere)
    const directSpec = STEM[word];
    const compoundBase = !directSpec && !ISC_VERBS.includes(word)
      ? Object.keys(STEM)
          .filter((k) => word.endsWith(k) && word.length > k.length)
          .sort((a, b) => b.length - a.length)[0]
      : undefined;
    const spec = directSpec ?? (compoundBase ? STEM[compoundBase] : undefined);
    if (spec) {
      const compPfx = compoundBase ? word.slice(0, word.length - compoundBase.length) : '';
      const adjSpec = compoundBase
        ? {
            ...spec,
            pres: spec.pres.map((p) => `${compPfx}${p}`),
            impStem: `${compPfx}${spec.impStem}`,
            pretStem: `${compPfx}${spec.pretStem}`,
            futStem: `${compPfx}${spec.futStem}`,
            subjStem: spec.subjStem ? `${compPfx}${spec.subjStem}` : undefined,
            imp2: spec.imp2 ? `${compPfx}${spec.imp2}` : undefined,
            part: `${compPfx}${spec.part}`,
            ger: spec.ger ? `${compPfx}${spec.ger}` : undefined,
          }
        : spec;
      return {
        lemma: word,
        kind: 'verb-irregular',
        stem,
        conj,
        tables: stemTables(word, adjSpec),
        notes: [
          compoundBase
            ? `Verbo irregular composto de ${compoundBase}.`
            : 'Verbo irregular de tema alternante.',
        ],
      };
    }
    return {
      lemma: word,
      kind: 'verb',
      stem,
      conj,
      tables: regularTables(word, stem, conj),
      notes: [
        (ISC_VERBS.includes(word) ? 'Verbo em -ire com infixo -isc- (finisco, finisci…). ' : '') +
          'Verbo regular.',
      ],
    };
  }
  if (word === 'gli') {
    return {
      lemma: 'gli',
      kind: 'pronoun',
      stem: 'gli',
      conj: '—',
      tables: [
        table(
          'Artigo e pronome clítico — gli',
          ['função', 'forma / uso', 'tradução'],
          [
            ['artigo masc. pl.', 'antes de vogal, s+consoante, z, gn, ps, y', 'os'],
            ['pronome clítico dativo', 'objeto indireto 3ª sg. masc. (antes de verbo)', 'lhe; a ele'],
          ],
          '«gli» é o artigo definido masculino plural antes de vogal, s impuro, z, gn, ps ou y (gli uomini, gli occhi) e também o pronome clítico dativo de 3ª pessoa singular masculina («gli disse» = disse-lhe).',
          'Pronome / Artigo',
        ),
      ],
      notes: [
        'Artigo masc. pl. antes de vogal, s+consoante, z, gn, ps, y («os»).',
        'Pronome clítico dativo 3ª sg. masc. («lhe; a ele»): gli disse = disse-lhe.',
      ],
    };
  }
  if (
    /^(il|lo|la|i|gli|le|un|uno|una|io|tu|lui|lei|esso|essa|noi|voi|loro|essi|esse|questo|quello|mio|tuo|suo|nostro|vostro|molto|tutto|ogni|alcuni|più|meno|bene|male|sì|si|no|e|o|ma|perché|se|che|chi|dove|quando|come|di|a|da|in|con|su|per|tra|fra|senza|non|mai|sempre|oggi|ieri|qui|qua|lì|là|davanti|indietro|sopra|sotto|dentro|fuori|subito|insieme)$/.test(
      word,
    ) ||
    (word.endsWith('mente') && word.length > 6)
  ) {
    return invariantResult({
      word,
      note: 'Palavra invariável (advérbio, artigo, pronome, preposição ou conjunção).',
      conj: '—',
    });
  }
  const n = nounTables(word);
  // Substantivos conhecidos que terminam em -e não são adjetivos ("carne"):
  // a tabela de adjetivo vinha primeiro e o painel abria a leitura errada.
  const FIXED_NOUNS = new Set<string>(FIXED_NOUNS_JSON);
  // QA1219-A11: nome com plural irregular (uomo → uomini) não é adjetivo —
  // a tabela «uomi/uoma/uome» era inventada.
  if (/[oe]$/.test(word) && word.length > 3 && !FIXED_NOUNS.has(word) && !IT_IRREG_PL[word]) {
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      conj: '—',
      tables: [...adjectiveTables(word), ...n.tables],
      notes: [...n.notes, 'Forma pode ser adjetivo ou substantivo.'],
    };
  }
  return { lemma: word, kind: 'noun', stem: word, conj: '—', tables: n.tables, notes: n.notes };
}

// ---- clíticos + índice forma→lema (irregulares: disse→dire, dimmelo→dire) ----
const IT_CLIT = IT_CLIT_JSON as unknown as string[];

/** Tira até 2 clíticos do fim + variante sem duplicação (dimmelo → dimmi). */
export function decliticizeIt(form: string): string[] {
  return stripTrailingClitics(form, { clitics: IT_CLIT, undoubled: true });
}

const italianIdx = lazyLemmaIndex([...Object.keys(FULL), ...Object.keys(STEM)], (l) =>
  analyzeItalianWord(l),
);
export const italianLemmaIndex = italianIdx;

const isItVerb = (k: string) => k === 'verb' || k === 'verb-irregular';

export function italianLemmaOfForm(form: string): string[] {
  const surfaces = decliticizeIt(form);
  const fromDict = surfaces
    .map((s) => verbLemma('it')?.[s.toLowerCase()])
    .filter((l): l is string => !!l && /(are|ere|ire)$/.test(l));
  return [
    ...new Set([...fromDict, ...lemmaOfForm(italianIdx(), analyzeItalianWord, isItVerb, surfaces)]),
  ];
}

/** Tabelas de nome e adjetivo para a palavra que o dicionário diz não ser verbo. */
export const nominalTables = {
  noun: (w: string) => nounTables(w).tables,
  adjective: (w: string) => adjectiveTables(w),
};
