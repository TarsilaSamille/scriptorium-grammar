// Motor local de morfologia do português (offline-first).
// Verbo: presente, pretérito perfeito, imperfeito, futuro do presente,
// futuro do pretérito (condicional), subjuntivo (presente, imperfeito, futuro),
// imperativo, infinitivo/gerúndio/particípio.
// -ar/-er/-ir regulares + irregulares (ser, estar, ir, ter, haver, fazer,
// dizer, poder...). Substantivo: gênero + plural. Adjetivo: flexão + grau.
// Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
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

export const PORTUGUESE_KIND_LABEL: Record<PortugueseKind, string> = {
  verb: 'Verbo (conjugação regular)',
  'verb-irregular': 'Verbo irregular',
  noun: 'Substantivo',
  adjective: 'Adjetivo',
  adverb: 'Advérbio',
  pronoun: 'Pronome',
  preposition: 'Preposição (contração)',
  proper: 'Nome próprio',
  unknown: '—',
};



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

const FULL: Record<string, FullIrreg> = {
  ser: {
    label: 'ser (essência)',
    pres: ['sou', 'és', 'é', 'somos', 'sois', 'são'],
    pret: ['fui', 'foste', 'foi', 'fomos', 'fostes', 'foram'],
    imp: ['era', 'eras', 'era', 'éramos', 'éreis', 'eram'],
    fut: ['serei', 'serás', 'será', 'seremos', 'sereis', 'serão'],
    cond: ['seria', 'serias', 'seria', 'seríamos', 'seríeis', 'seriam'],
    subj: ['seja', 'sejas', 'seja', 'sejamos', 'sejais', 'sejam'],
    impSubj: ['fosse', 'fosses', 'fosse', 'fôssemos', 'fôsseis', 'fossem'],
    futSubj: ['for', 'fores', 'for', 'formos', 'fordes', 'forem'],
    imperative: ['sê', 'seja', 'sejamos', 'sede', 'sejam'],
    ger: 'sendo',
    part: 'sido',
    notes: ['Pretérito e imperfeito do subjuntivo de ser e ir são idênticos (fui, fosse).'],
  },
  estar: {
    label: 'estar (estado, localização)',
    pres: ['estou', 'estás', 'está', 'estamos', 'estais', 'estão'],
    pret: ['estive', 'estiveste', 'esteve', 'estivemos', 'estivestes', 'estiveram'],
    imp: ['estava', 'estavas', 'estava', 'estávamos', 'estáveis', 'estavam'],
    fut: ['estarei', 'estarás', 'estará', 'estaremos', 'estareis', 'estarão'],
    cond: ['estaria', 'estarias', 'estaria', 'estaríamos', 'estaríeis', 'estariam'],
    subj: ['esteja', 'estejas', 'esteja', 'estejamos', 'estejais', 'estejam'],
    impSubj: ['estivesse', 'estivesses', 'estivesse', 'estivéssemos', 'estivésseis', 'estivessem'],
    futSubj: ['estiver', 'estiveres', 'estiver', 'estivermos', 'estiverdes', 'estiverem'],
    imperative: ['está', 'esteja', 'estejamos', 'estai', 'estejam'],
    ger: 'estando',
    part: 'estado',
    notes: [],
  },
  ir: {
    label: 'ir (movimento)',
    pres: ['vou', 'vais', 'vai', 'vamos', 'ides', 'vão'],
    pret: ['fui', 'foste', 'foi', 'fomos', 'fostes', 'foram'],
    imp: ['ia', 'ias', 'ia', 'íamos', 'íeis', 'iam'],
    fut: ['irei', 'irás', 'irá', 'iremos', 'ireis', 'irão'],
    cond: ['iria', 'irias', 'iria', 'iríamos', 'iríeis', 'iriam'],
    subj: ['vá', 'vás', 'vá', 'vamos', 'vades', 'vão'],
    impSubj: ['fosse', 'fosses', 'fosse', 'fôssemos', 'fôsseis', 'fossem'],
    futSubj: ['for', 'fores', 'for', 'formos', 'fordes', 'forem'],
    imperative: ['vai', 'vá', 'vamos', 'ide', 'vão'],
    ger: 'indo',
    part: 'ido',
    notes: ['Supletivo (vou/ia/fui).'],
  },
  ter: {
    label: 'ter (posse + auxiliar)',
    pres: ['tenho', 'tens', 'tem', 'temos', 'tendes', 'têm'],
    pret: ['tive', 'tiveste', 'teve', 'tivemos', 'tivestes', 'tiveram'],
    imp: ['tinha', 'tinhas', 'tinha', 'tínhamos', 'tínheis', 'tinham'],
    fut: ['terei', 'terás', 'terá', 'teremos', 'tereis', 'terão'],
    cond: ['teria', 'terias', 'teria', 'teríamos', 'teríeis', 'teriam'],
    subj: ['tenha', 'tenhas', 'tenha', 'tenhamos', 'tenhais', 'tenham'],
    impSubj: ['tivesse', 'tivesses', 'tivesse', 'tivéssemos', 'tivésseis', 'tivessem'],
    futSubj: ['tiver', 'tiveres', 'tiver', 'tivermos', 'tiverdes', 'tiverem'],
    imperative: ['tem', 'tenha', 'tenhamos', 'tende', 'tenham'],
    ger: 'tendo',
    part: 'tido',
    notes: ['Auxiliar dos perfeitos (tenho amado).'],
  },
  haver: {
    label: 'haver (auxiliar + existencial há)',
    pres: ['hei', 'hás', 'há', 'havemos', 'haveis', 'hão'],
    pret: ['houve', 'houveste', 'houve', 'houvemos', 'houvestes', 'houveram'],
    imp: ['havia', 'havias', 'havia', 'havíamos', 'havíeis', 'haviam'],
    fut: ['haverei', 'haverás', 'haverá', 'haveremos', 'havereis', 'haverão'],
    cond: ['haveria', 'haverias', 'haveria', 'haveríamos', 'haveríeis', 'haveriam'],
    subj: ['haja', 'hajas', 'haja', 'hajamos', 'hajais', 'hajam'],
    impSubj: ['houvesse', 'houvesses', 'houvesse', 'houvéssemos', 'houvésseis', 'houvessem'],
    futSubj: ['houver', 'houveres', 'houver', 'houvermos', 'houverdes', 'houverem'],
    imperative: ['há', 'haja', 'hajamos', 'havei', 'hajam'],
    ger: 'havendo',
    part: 'havido',
    notes: ['Existencial invariável: há, havia, houve, haverá.'],
  },
  fazer: {
    label: 'fazer',
    pres: ['faço', 'fazes', 'faz', 'fazemos', 'fazeis', 'fazem'],
    pret: ['fiz', 'fizeste', 'fez', 'fizemos', 'fizestes', 'fizeram'],
    imp: ['fazia', 'fazias', 'fazia', 'fazíamos', 'fazíeis', 'faziam'],
    fut: ['farei', 'farás', 'fará', 'faremos', 'fareis', 'farão'],
    cond: ['faria', 'farias', 'faria', 'faríamos', 'faríeis', 'fariam'],
    subj: ['faça', 'faças', 'faça', 'façamos', 'façais', 'façam'],
    impSubj: ['fizesse', 'fizesses', 'fizesse', 'fizéssemos', 'fizésseis', 'fizessem'],
    futSubj: ['fizer', 'fizeres', 'fizer', 'fizermos', 'fizerdes', 'fizerem'],
    imperative: ['faz', 'faça', 'façamos', 'fazei', 'façam'],
    ger: 'fazendo',
    part: 'feito',
    notes: [],
  },
  dizer: {
    label: 'dizer',
    pres: ['digo', 'dizes', 'diz', 'dizemos', 'dizeis', 'dizem'],
    pret: ['disse', 'disseste', 'disse', 'dissemos', 'dissestes', 'disseram'],
    imp: ['dizia', 'dizias', 'dizia', 'dizíamos', 'dizíeis', 'diziam'],
    fut: ['direi', 'dirás', 'dirá', 'diremos', 'direis', 'dirão'],
    cond: ['diria', 'dirias', 'diria', 'diríamos', 'diríeis', 'diriam'],
    subj: ['diga', 'digas', 'diga', 'digamos', 'digais', 'digam'],
    impSubj: ['dissesse', 'dissesses', 'dissesse', 'disséssemos', 'dissésseis', 'dissessem'],
    futSubj: ['disser', 'disseres', 'disser', 'dissermos', 'disserdes', 'disserem'],
    imperative: ['diz', 'diga', 'digamos', 'dizei', 'digam'],
    ger: 'dizendo',
    part: 'dito',
    notes: [],
  },
  dar: {
    label: 'dar',
    pres: ['dou', 'dás', 'dá', 'damos', 'dais', 'dão'],
    pret: ['dei', 'deste', 'deu', 'demos', 'destes', 'deram'],
    imp: ['dava', 'davas', 'dava', 'dávamos', 'dáveis', 'davam'],
    fut: ['darei', 'darás', 'dará', 'daremos', 'dareis', 'darão'],
    cond: ['daria', 'darias', 'daria', 'daríamos', 'daríeis', 'dariam'],
    subj: ['dê', 'dês', 'dê', 'demos', 'deis', 'deem'],
    impSubj: ['desse', 'desses', 'desse', 'déssemos', 'désseis', 'dessem'],
    futSubj: ['der', 'deres', 'der', 'dermos', 'derdes', 'derem'],
    imperative: ['dá', 'dê', 'demos', 'dai', 'deem'],
    ger: 'dando',
    part: 'dado',
    notes: [],
  },
  vir: {
    label: 'vir (movimento, cf. ir)',
    pres: ['venho', 'vens', 'vem', 'vimos', 'vindes', 'vêm'],
    pret: ['vim', 'vieste', 'veio', 'viemos', 'viestes', 'vieram'],
    imp: ['vinha', 'vinhas', 'vinha', 'vínhamos', 'vínheis', 'vinham'],
    fut: ['virei', 'virás', 'virá', 'viremos', 'vireis', 'virão'],
    cond: ['viria', 'virias', 'viria', 'viríamos', 'viríeis', 'viriam'],
    subj: ['venha', 'venhas', 'venha', 'venhamos', 'venhais', 'venham'],
    impSubj: ['viesse', 'viesses', 'viesse', 'viéssemos', 'viésseis', 'viessem'],
    futSubj: ['vier', 'vieres', 'vier', 'viermos', 'vierdes', 'vierem'],
    imperative: ['vem', 'venha', 'venhamos', 'vinde', 'venham'],
    ger: 'vindo',
    part: 'vindo',
    notes: [],
  },
};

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
    pres: base.pres.map(P),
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

const STEM: Record<string, StemSpec> = {
  poder: {
    pres: ['posso', 'podes', 'pode', 'podemos', 'podeis', 'podem'],
    pret: ['pude', 'pudeste', 'pôde', 'pudemos', 'pudestes', 'puderam'],
    pretStem: 'pud',
    strongPret: true,
    futStem: 'poder',
    subjStem: 'poss',
    part: 'podido',
  },
  saber: {
    pres: ['sei', 'sabes', 'sabe', 'sabemos', 'sabeis', 'sabem'],
    pretStem: 'soub',
    strongPret: true,
    futStem: 'saber',
    subjStem: 'saib',
    part: 'sabido',
  },
  querer: {
    pres: ['quero', 'queres', 'quer', 'queremos', 'quereis', 'querem'],
    pret: ['quis', 'quiseste', 'quis', 'quisemos', 'quisestes', 'quiseram'],
    pretStem: 'quis',
    strongPret: true,
    futStem: 'querer',
    subjStem: 'queir',
    part: 'querido',
  },
  pôr: {
    pres: ['ponho', 'pões', 'põe', 'pomos', 'pondes', 'põem'],
    pret: ['pus', 'puseste', 'pôs', 'pusemos', 'pusestes', 'puseram'],
    imp: ['punha', 'punhas', 'punha', 'púnhamos', 'púnheis', 'punham'],
    pretStem: 'pus',
    strongPret: true,
    futStem: 'por',
    subjStem: 'ponh',
    part: 'posto',
    ger: 'pondo',
  },
  ver: {
    pres: ['vejo', 'vês', 'vê', 'vemos', 'vedes', 'veem'],
    pret: ['vi', 'viste', 'viu', 'vimos', 'vistes', 'viram'],
    pretStem: 'v',
    futStem: 'ver',
    subjStem: 'vej',
    impSubj: ['visse', 'visses', 'visse', 'víssemos', 'vísseis', 'vissem'],
    part: 'visto',
  },
  ler: {
    pres: ['leio', 'lês', 'lê', 'lemos', 'ledes', 'leem'],
    pretStem: 'l',
    futStem: 'ler',
    subjStem: 'lei',
    part: 'lido',
  },
  crer: {
    pres: ['creio', 'crês', 'crê', 'cremos', 'credes', 'creem'],
    pretStem: 'cr',
    futStem: 'crer',
    subjStem: 'crei',
    part: 'crido',
  },
  caber: {
    pres: ['caibo', 'cabes', 'cabe', 'cabemos', 'cabeis', 'cabem'],
    pretStem: 'coub',
    strongPret: true,
    futStem: 'caber',
    subjStem: 'caib',
    part: 'cabido',
  },
  rir: {
    pres: ['rio', 'ris', 'ri', 'rimos', 'rides', 'riem'],
    pretStem: 'r',
    futStem: 'rir',
    subjStem: 'ri',
    part: 'rido',
  },
  sorrir: {
    pres: ['sorrio', 'sorris', 'sorri', 'sorrimos', 'sorrides', 'sorriem'],
    pretStem: 'sorr',
    futStem: 'sorrir',
    subjStem: 'sorri',
    part: 'sorrido',
  },
  cair: {
    pres: ['caio', 'cais', 'cai', 'caímos', 'caís', 'caem'],
    pret: ['caí', 'caíste', 'caiu', 'caímos', 'caístes', 'caíram'],
    imp: ['caía', 'caías', 'caía', 'caíamos', 'caíeis', 'caíam'],
    pretStem: 'ca',
    futStem: 'cair',
    subjStem: 'cai',
    impSubjStem: 'caís',
    part: 'caído',
  },
  sair: {
    pres: ['saio', 'sais', 'sai', 'saímos', 'saís', 'saem'],
    pret: ['saí', 'saíste', 'saiu', 'saímos', 'saístes', 'saíram'],
    imp: ['saía', 'saías', 'saía', 'saíamos', 'saíeis', 'saíam'],
    pretStem: 'sa',
    futStem: 'sair',
    subjStem: 'sai',
    impSubjStem: 'saís',
    part: 'saído',
  },
  atrair: {
    pres: ['atraio', 'atrais', 'atrai', 'atraímos', 'atraís', 'atraem'],
    pret: ['atraí', 'atraíste', 'atraiu', 'atraímos', 'atraístes', 'atraíram'],
    imp: ['atraía', 'atraías', 'atraía', 'atraíamos', 'atraíeis', 'atraíam'],
    pretStem: 'atra',
    futStem: 'atrair',
    subjStem: 'atrai',
    impSubjStem: 'atraís',
    part: 'atraído',
  },
  distrair: {
    pres: ['distraio', 'distrais', 'distrai', 'distraímos', 'distraís', 'distraem'],
    pret: ['distraí', 'distraíste', 'distraiu', 'distraímos', 'distraístes', 'distraíram'],
    imp: ['distraía', 'distraías', 'distraía', 'distraíamos', 'distraíeis', 'distraíam'],
    pretStem: 'distra',
    futStem: 'distrair',
    subjStem: 'distrai',
    impSubjStem: 'distraís',
    part: 'distraído',
  },
  sentir: {
    pres: ['sinto', 'sentes', 'sente', 'sentimos', 'sentis', 'sentem'],
    pretStem: 'sent',
    futStem: 'sentir',
    subjStem: 'sint',
    part: 'sentido',
  },
  mentir: {
    pres: ['minto', 'mentes', 'mente', 'mentimos', 'mentis', 'mentem'],
    pretStem: 'ment',
    futStem: 'mentir',
    subjStem: 'mint',
    part: 'mentido',
  },
  servir: {
    pres: ['sirvo', 'serves', 'serve', 'servimos', 'servis', 'servem'],
    pretStem: 'serv',
    futStem: 'servir',
    subjStem: 'sirv',
    part: 'servido',
  },
  seguir: {
    pres: ['sigo', 'segues', 'segue', 'seguimos', 'seguis', 'seguem'],
    pretStem: 'seg',
    futStem: 'seguir',
    subjStem: 'sig',
    part: 'seguido',
  },
  vestir: {
    pres: ['visto', 'vestes', 'veste', 'vestimos', 'vestis', 'vestem'],
    pretStem: 'vest',
    futStem: 'vestir',
    subjStem: 'vist',
    part: 'vestido',
  },
  ferir: {
    pres: ['firo', 'feres', 'fere', 'ferimos', 'feris', 'ferem'],
    pretStem: 'fer',
    futStem: 'ferir',
    subjStem: 'fir',
    part: 'ferido',
  },
  preferir: {
    pres: ['prefiro', 'preferes', 'prefere', 'preferimos', 'preferis', 'preferem'],
    pretStem: 'prefer',
    futStem: 'preferir',
    subjStem: 'prefir',
    part: 'preferido',
  },
  conseguir: {
    pres: ['consigo', 'consegues', 'consegue', 'conseguimos', 'conseguis', 'conseguem'],
    pretStem: 'conseg',
    futStem: 'conseguir',
    subjStem: 'consig',
    part: 'conseguido',
  },
  repetir: {
    pres: ['repito', 'repetes', 'repete', 'repetimos', 'repetis', 'repetem'],
    pretStem: 'repet',
    futStem: 'repetir',
    subjStem: 'repit',
    part: 'repetido',
  },
  despir: {
    pres: ['dispo', 'despes', 'despe', 'despimos', 'despis', 'despem'],
    pretStem: 'desp',
    futStem: 'despir',
    subjStem: 'disp',
    part: 'despido',
  },
  competir: {
    pres: ['compito', 'competes', 'compete', 'competimos', 'competis', 'competem'],
    pretStem: 'compet',
    futStem: 'competir',
    subjStem: 'compit',
    part: 'competido',
  },
  fingir: {
    pres: ['finjo', 'finges', 'finge', 'fingimos', 'fingis', 'fingem'],
    pretStem: 'fing',
    futStem: 'fingir',
    subjStem: 'finj',
    part: 'fingido',
  },
  exigir: {
    pres: ['exijo', 'exiges', 'exige', 'exigimos', 'exigis', 'exigem'],
    pretStem: 'exig',
    futStem: 'exigir',
    subjStem: 'exij',
    part: 'exigido',
  },
  corrigir: {
    pres: ['corrijo', 'corriges', 'corrige', 'corrigimos', 'corrigis', 'corrigem'],
    pretStem: 'corrig',
    futStem: 'corrigir',
    subjStem: 'corrij',
    part: 'corrigido',
  },
  compor: {
    pres: ['componho', 'compões', 'compõe', 'compomos', 'compondes', 'compõem'],
    pret: ['compus', 'compuseste', 'compôs', 'compusemos', 'compusestes', 'compuseram'],
    imp: ['compunha', 'compunhas', 'compunha', 'compúnhamos', 'compúnheis', 'compunham'],
    pretStem: 'compus',
    strongPret: true,
    futStem: 'compor',
    subjStem: 'componh',
    part: 'composto',
    ger: 'compondo',
  },
  dispor: {
    pres: ['disponho', 'dispões', 'dispõe', 'dispomos', 'dispondes', 'dispõem'],
    pret: ['dispus', 'dispuseste', 'dispôs', 'dispusemos', 'dispusestes', 'dispuseram'],
    imp: ['dispunha', 'dispunhas', 'dispunha', 'dispúnhamos', 'dispúnheis', 'dispunham'],
    pretStem: 'dispus',
    strongPret: true,
    futStem: 'dispor',
    subjStem: 'disponh',
    part: 'disposto',
    ger: 'dispondo',
  },
  propor: {
    pres: ['proponho', 'propões', 'propõe', 'propomos', 'propondes', 'propõem'],
    pret: ['propus', 'propuseste', 'propôs', 'propusemos', 'propusestes', 'propuseram'],
    imp: ['propunha', 'propunhas', 'propunha', 'propúnhamos', 'propúnheis', 'propunham'],
    pretStem: 'propus',
    strongPret: true,
    futStem: 'propor',
    subjStem: 'proponh',
    part: 'proposto',
    ger: 'propondo',
  },
  supor: {
    pres: ['suponho', 'supões', 'supõe', 'supomos', 'supondes', 'supõem'],
    pret: ['supus', 'supuseste', 'supôs', 'supusemos', 'supusestes', 'supuseram'],
    imp: ['supunha', 'supunhas', 'supunha', 'supúnhamos', 'supúnheis', 'supunham'],
    pretStem: 'supus',
    strongPret: true,
    futStem: 'supor',
    subjStem: 'suponh',
    part: 'suposto',
    ger: 'supondo',
  },
  repor: {
    pres: ['reponho', 'repões', 'repõe', 'repomos', 'repondes', 'repõem'],
    pret: ['repus', 'repuseste', 'repôs', 'repusemos', 'repusestes', 'repuseram'],
    imp: ['repunha', 'repunhas', 'repunha', 'repúnhamos', 'repúnheis', 'repunham'],
    pretStem: 'repus',
    strongPret: true,
    futStem: 'repor',
    subjStem: 'reponh',
    part: 'reposto',
    ger: 'repondo',
  },
  rever: {
    pres: ['revejo', 'revês', 'revê', 'revemos', 'revedes', 'reveem'],
    pret: ['revi', 'reviste', 'reviu', 'revimos', 'revistes', 'reviram'],
    pretStem: 'rev',
    futStem: 'rever',
    subjStem: 'revej',
    impSubj: ['revisse', 'revisses', 'revisse', 'revíssemos', 'revísseis', 'revissem'],
    part: 'revisto',
  },
  prever: {
    pres: ['prevejo', 'prevês', 'prevê', 'prevemos', 'prevedes', 'preveem'],
    pret: ['previ', 'previste', 'previu', 'previmos', 'previstes', 'previram'],
    pretStem: 'prev',
    futStem: 'prever',
    subjStem: 'prevej',
    impSubj: ['previsse', 'previsses', 'previsse', 'prevíssemos', 'prevísseis', 'previssem'],
    part: 'previsto',
  },
  reler: {
    pres: ['releio', 'relês', 'relê', 'relemos', 'reledes', 'releem'],
    pretStem: 'rel',
    futStem: 'reler',
    subjStem: 'relei',
    part: 'relido',
  },
  descrer: {
    pres: ['descreio', 'descrês', 'descrê', 'descremos', 'descredes', 'descreem'],
    pretStem: 'descr',
    futStem: 'descrer',
    subjStem: 'descrei',
    part: 'descrido',
  },
  requerer: {
    pres: ['requeiro', 'requeres', 'requer', 'requeremos', 'requereis', 'requerem'],
    pretStem: 'requer',
    futStem: 'requerer',
    subjStem: 'requeir',
    part: 'requerido',
  },
  impedir: {
    pres: ['impeço', 'impedes', 'impede', 'impedimos', 'impedis', 'impedem'],
    pretStem: 'imped',
    futStem: 'impedir',
    subjStem: 'impeç',
    part: 'impedido',
  },
  despedir: {
    pres: ['despeço', 'despedes', 'despede', 'despedimos', 'despedis', 'despedem'],
    pretStem: 'desped',
    futStem: 'despedir',
    subjStem: 'despeç',
    part: 'despedido',
  },
  expedir: {
    pres: ['expeço', 'expedes', 'expede', 'expedimos', 'expedis', 'expedem'],
    pretStem: 'exped',
    futStem: 'expedir',
    subjStem: 'expeç',
    part: 'expedido',
  },
  trazer: {
    pres: ['trago', 'trazes', 'traz', 'trazemos', 'trazeis', 'trazem'],
    pretStem: 'troux',
    strongPret: true,
    // ERR-138: futuro/condicional contraídos (trarei/traria, nunca *trazerei).
    futStem: 'trar',
    subjStem: 'trag',
    part: 'trazido',
  },
  pedir: {
    pres: ['peço', 'pedes', 'pede', 'pedimos', 'pedis', 'pedem'],
    pretStem: 'ped',
    futStem: 'pedir',
    subjStem: 'peç',
    part: 'pedido',
  },
  ouvir: {
    pres: ['ouço', 'ouves', 'ouve', 'ouvimos', 'ouvis', 'ouvem'],
    pretStem: 'ouv',
    futStem: 'ouvir',
    subjStem: 'ouç',
    part: 'ouvido',
  },
  dormir: {
    pres: ['durmo', 'dormes', 'dorme', 'dormimos', 'dormis', 'dormem'],
    pretStem: 'dorm',
    futStem: 'dormir',
    subjStem: 'durm',
    part: 'dormido',
  },
  subir: {
    pres: ['subo', 'sobes', 'sobe', 'subimos', 'subis', 'sobem'],
    pretStem: 'sub',
    futStem: 'subir',
    subjStem: 'sub',
    part: 'subido',
  },
  fugir: {
    pres: ['fujo', 'foges', 'foge', 'fugimos', 'fugis', 'fogem'],
    pretStem: 'fug',
    futStem: 'fugir',
    subjStem: 'fuj',
    part: 'fugido',
  },
  medir: {
    pres: ['meço', 'medes', 'mede', 'medimos', 'medis', 'medem'],
    pretStem: 'med',
    futStem: 'medir',
    subjStem: 'meç',
    part: 'medido',
  },
  perder: {
    pres: ['perco', 'perdes', 'perde', 'perdemos', 'perdeis', 'perdem'],
    pretStem: 'perd',
    futStem: 'perder',
    subjStem: 'perc',
    part: 'perdido',
  },
  valer: {
    pres: ['valho', 'vales', 'vale', 'valemos', 'valeis', 'valem'],
    pretStem: 'val',
    futStem: 'valer',
    subjStem: 'valh',
    part: 'valido',
  },
};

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
    isEnd.map((en) => (isBase === stem ? adjStem(isBase, display, conj, en[0]) : isBase) + en);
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
      : fsEnd!.map((en) => (fsBase === stem ? adjStem(fsBase, display, conj, en[0]) : fsBase) + en);
  const gerund = spec.ger ?? adjStem(stem, display, conj, 'a') + (conj === 'ar' ? 'ando' : conj === 'ir' ? 'indo' : 'endo');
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
        ['imperativo', `${spec.pres[1].replace(/s$/, '')} / ${spec.pres[4].replace(/s$/, '')}`],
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
    if (vowel === 'a' && last === 'g' && low.endsWith('ger')) return stem.slice(0, -1) + 'j'; // eleja
    return stem;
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
  const pres = presEnd.map((en) => A(stem, en));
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
  const subj = ['a', 'as', 'a', 'amos', 'ais', 'am'].map((en) =>
    A(stem, en === 'a' ? sv : sv + en.slice(1)),
  );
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
        ['imperativo', `${pres[1].replace(/s$/, '')} / ${pres[4].replace(/s$/, '')}`],
        ['infinitivo', display],
        ['gerúndio', A(stem, conj === 'ar' ? 'ando' : conj === 'ir' ? 'indo' : 'endo')],
        ['particípio', participleDisplay(display, A(stem, conj === 'ar' ? 'ado' : 'ido'))],
      ],
      'Perfeitos com ter/haver + particípio.',
      SEC_IMP,
    ),
  ];
}

function nounTables(word: string): { tables: MorphTable[]; notes: string[] } {
  const low = word.toLowerCase();
  let gender = 'masculino / feminino (ver dicionário)';
  if (/(o|or|ês|l|m|ão|éu|eu)$/.test(low)) gender = 'masculino (provável)';
  if (/(a|ade|ice|ção|são|gem|tude|ia)$/.test(low)) gender = 'feminino (provável)';
  let plural = word + 's';
  const irregPl = Object.keys(PT_NOUN_PL).find((k) => PT_NOUN_PL[k] === low);
  if (irregPl) plural = irregPl;
  else if (/[aeiou]s$/.test(low)) plural = word;
  // -ção/-são já são sufixos de formação de substantivo: o plural é só -ões
  // (condenação → condenações, visão → visões), não a tríplice opção de -ão.
  else if (/(ção|são)$/.test(low)) plural = `${word.slice(0, -2)}ões`;
  else if (low.endsWith('ão'))
    plural = `${word.slice(0, -2)}ãos/${word.slice(0, -2)}ães/${word.slice(0, -2)}ões`;
  else if (low.endsWith('m')) plural = word.slice(0, -1) + 'ns';
  else if (low.endsWith('l')) plural = word.slice(0, -1) + 'is';
  else if (/r$|z$/.test(low)) plural = word + 'es';
  return {
    tables: [
      nounNumberTable({
        word,
        plural,
        note: `Gênero: ${gender}.`,
        section: SEC_NOUN,
      }),
    ],
    notes: ['Plural: -s; -m→-ns, -l→-is, -r/-z→-es; -ão→-ãos/-ães/-ões.'],
  };
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  let masc = word,
    fem = word;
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
  if (low.endsWith('o')) fem = word.slice(0, -1) + 'a';
  else if (low.endsWith('ês') || low.endsWith('or') || low.endsWith('u') || low.endsWith('ão'))
    fem = word + 'a';
  const mpl = masc.endsWith('o')
    ? masc.slice(0, -1) + 'os'
    : masc.endsWith('l')
      ? masc.slice(0, -1) + 'is'
      : masc + 's';
  const fpl = fem.endsWith('a')
    ? fem.slice(0, -1) + 'as'
    : fem.endsWith('l')
      ? fem.slice(0, -1) + 'is'
      : fem + 's';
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
const PT_SURFACE_LEMMA: Record<string, string> = {
  andamos: 'andar',
  andava: 'andar',
  andavam: 'andar',
  andai: 'andar',
  anda: 'andar',
  andado: 'andar',
  // ERR-74/ERR-76: formas de altíssima frequência que caíam em substantivo.
  é: 'ser',
  águas: 'água',
};

// Plurais de adjetivo em -e terminados em -es (verdejantes → verdejante).
// Sem isto o motor inventava o substantivo *verdejantes → *verdejantess.
const PT_ADJ_SURFACE: Record<string, string> = {
  verdejantes: 'verdejante',
  delicados: 'delicado',
  delicadas: 'delicada',
  boas: 'bom',
  boa: 'bom',
  bons: 'bom',
  má: 'mau',
  maus: 'mau',
  más: 'mau',
  'bem-aventurados': 'bem-aventurado',
  'bem-aventuradas': 'bem-aventurado',
  'bem-aventurada': 'bem-aventurado',
};

// ERR-130/138/GRAM-76: plurais nominais irregulares ou com acento.
const PT_NOUN_PL: Record<string, string> = {
  mãos: 'mão', pães: 'pão', cães: 'cão', capitães: 'capitão', alemães: 'alemão',
  irmãos: 'irmão', cristãos: 'cristão', órfãos: 'órfão', grãos: 'grão',
  céus: 'céu', homens: 'homem', países: 'país', deuses: 'deus', reis: 'rei',
  leis: 'lei', bois: 'boi', males: 'mal', méis: 'mel', fiéis: 'fiel',
  ovelhas: 'ovelha', luzes: 'luz', vozes: 'voz', cruzes: 'cruz', pazes: 'paz',
};
// Plurale tantum: só existem no plural (as trevas).
const PT_PL_TANTUM = new Set(['trevas', 'núpcias', 'férias', 'exéquias', 'parabéns', 'arredores', 'fezes']);
// Singulares terminados em -s (não são plurais).
const PT_SG_S = new Set([
  'lápis', 'ônibus', 'vírus', 'pires', 'tênis', 'cais', 'país', 'deus', 'jesus',
  'mês', 'português', 'inglês', 'francês', 'freguês', 'marquês', 'gás', 'ás',
  'atlas', 'óculos', 'simples', 'através', 'após', 'atrás', 'depois', 'pois',
  'mais', 'menos', 'três', 'seis', 'nós', 'vós', 'lilás', 'retrós', 'arrás',
]);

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
const PT_CONTRACTIONS: Record<string, string> = {
  no: 'em + o', na: 'em + a', nas: 'em + as',
  num: 'em + um', numa: 'em + uma',
  nele: 'em + ele', nela: 'em + ela', neles: 'em + eles', nelas: 'em + elas',
  nisto: 'em + isto', nisso: 'em + isso', naquilo: 'em + aquilo',
  neste: 'em + este', nesta: 'em + esta', nesse: 'em + esse', nessa: 'em + essa',
  naquele: 'em + aquele', naquela: 'em + aquela',
  do: 'de + o', da: 'de + a', dos: 'de + os', das: 'de + as',
  dele: 'de + ele', dela: 'de + ela', deles: 'de + eles', delas: 'de + elas',
  disto: 'de + isto', disso: 'de + isso', daquilo: 'de + aquilo',
  deste: 'de + este', desta: 'de + esta', desse: 'de + esse', dessa: 'de + essa',
  daquele: 'de + aquele', daquela: 'de + aquela', dum: 'de + um', duma: 'de + uma',
  ao: 'a + o', aos: 'a + os', à: 'a + a', às: 'a + as', àquele: 'a + aquele',
  àquela: 'a + aquela', àquilo: 'a + aquilo',
  pelo: 'por (per) + o', pela: 'por (per) + a', pelos: 'por (per) + os', pelas: 'por (per) + as',
};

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

const PT_IRREG_SURFACE: Record<string, string> = {
  fui: 'ir', foste: 'ir', foi: 'ir', fomos: 'ir', foram: 'ir',
  fiz: 'fazer', fizeste: 'fazer', fez: 'fazer', fizemos: 'fazer', fizeram: 'fazer',
  disse: 'dizer', disseste: 'dizer', dissemos: 'dizer', disseram: 'dizer',
  vim: 'vir', vieste: 'vir', veio: 'vir', viemos: 'vir', vieram: 'vir',
  dei: 'dar', deste: 'dar', deu: 'dar', demos: 'dar', deram: 'dar',
  tive: 'ter', teve: 'ter', tiveram: 'ter',
  pus: 'pôr', pôs: 'pôr', puseram: 'pôr',
  pude: 'poder', pôde: 'poder', puderam: 'poder',
  quis: 'querer', quiseram: 'querer',
  soube: 'saber', souberam: 'saber',
  trouxe: 'trazer', trouxeram: 'trazer',
  vi: 'ver', viu: 'ver', viram: 'ver',
};

export function analyzePortugueseWord(
  input: string,
  opts?: { posHint?: string | null },
): PortugueseAnalysis | null {
  const word = input.trim().toLowerCase();
  if (!word) return null;

  // PT-SYS-01/03/07/10 — casos pontuais de regressão (auditoria).
  const PT_PUNCTUAL: Record<string, { lemma: string; kind: PortugueseKind; gloss?: string }> = {
    // Verbos irregulares/forma imperativa/particípio (ERR-74/PT-SYS-03).
    vinde: { lemma: 'vir', kind: 'verb-irregular', gloss: 'vir' },
    dada: { lemma: 'dar', kind: 'verb-irregular', gloss: 'dar' },
    entregue: { lemma: 'entregar', kind: 'verb-irregular', gloss: 'entregar' },
    apareça: { lemma: 'aparecer', kind: 'verb-irregular', gloss: 'aparecer' },
    resplandeça: { lemma: 'resplandecer', kind: 'verb-irregular', gloss: 'resplandecer' },
    unges: { lemma: 'ungir', kind: 'verb-irregular', gloss: 'ungir' },
    perseguiram: { lemma: 'perseguir', kind: 'verb-irregular', gloss: 'perseguir' },
    // Pronomes/determinantes que caíam como verbos.
    qualquer: { lemma: 'qualquer', kind: 'pronoun', gloss: 'qualquer; quaisquer' },
    // Substantivos terminados em -ar/-er/-ir que não são verbos (PT-SYS-08).
    lugar: { lemma: 'lugar', kind: 'noun', gloss: 'lugar; lugar' },
    luminar: { lemma: 'luminar', kind: 'noun', gloss: 'luminar; luminária' },
    altar: { lemma: 'altar', kind: 'noun', gloss: 'altar' },
  };
  const punt = PT_PUNCTUAL[word];
  if (punt) {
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
  if (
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
  if (adjProductive && word.length > 3) {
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
const PART2: Record<string, string> = {
  aceitar: 'aceite',
  entregar: 'entregue',
  ganhar: 'ganho',
  gastar: 'gasto',
  pagar: 'pago',
  pegar: 'pego',
  limpar: 'limpo',
  salvar: 'salvo',
  soltar: 'solto',
  prender: 'preso',
  suspender: 'suspenso',
  eleger: 'eleito',
  emergir: 'emerso',
  imergir: 'imerso',
  tingir: 'tinto',
};

/** Exibição do particípio com a forma curta quando existir. */
export function participleDisplay(display: string, regular: string): string {
  const short = PART2[display];
  return short && short !== regular ? `${regular} / ${short}` : regular;
}

// ---- ênclise/mesóclise + índice forma→lema (irregulares) ----
const PT_CLIT = new Set([
  'me',
  'te',
  'se',
  'nos',
  'vos',
  'lhe',
  'lhes',
  'o',
  'a',
  'os',
  'as',
  'lo',
  'la',
  'los',
  'las',
  'no',
  'na',
  'nos',
  'nas',
  'mo',
  'ma',
  'mos',
  'mas',
  'to',
  'ta',
  'tos',
  'tas',
  'lho',
  'lha',
  'lhos',
  'lhas',
]);
const PT_MESO_END = new Set([
  'ei',
  'ás',
  'á',
  'emos',
  'eis',
  'ão',
  'ia',
  'ias',
  'íamos',
  'íeis',
  'iam',
]);

/** Formas verbais candidatas a partir de forma com hífen (amá-lo → amá…, fortalecei-vos → fortalecer). */
export function decliticizePt(form: string): string[] {
  const low = form.toLowerCase();
  if (!low.includes('-')) return [low];
  const parts = low.split('-').filter(Boolean);
  const head = parts[0];
  const out: string[] = [];
  // Imperativo 2ª pl / finito com enclítico (fortalecei-vos → fortalecer, louvai-o → louvar, servi-lo → servir)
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
const portugueseIdx = lazyLemmaIndex([...Object.keys(FULL), ...Object.keys(STEM)], (l) =>
  analyzePortugueseWord(l),
);
export const portugueseLemmaIndex = portugueseIdx;

/** Lemas para uma forma (com ou sem clítico): índice + infinitivo VERIFICADO nas tabelas.
 *  A verificação (forma aparece nas tabelas do lema) impede verbos inventados
 *  na hora (dir, diriar, fortaleceir): só entra quem regenera a forma. */
export function portugueseLemmaOfForm(form: string): string[] {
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
function analyzePtClitic(word: string): PortugueseAnalysis | null {
  const clitics = word.split('-').slice(1).join('-');
  for (const lemma of portugueseLemmaOfForm(word)) {
    const a = analyzePortugueseWord(lemma);
    if (a && (a.kind === 'verb' || a.kind === 'verb-irregular')) {
      return { ...a, notes: [`${word} = ${a.lemma} + pronome (${clitics}).`, ...a.notes] };
    }
  }
  return null;
}
