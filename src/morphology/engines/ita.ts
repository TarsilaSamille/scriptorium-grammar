// Motor local de morfologia do italiano (offline-first).
// Verbo: presente, imperfetto, passato remoto, futuro, condizionale,
// congiuntivo (presente + imperfetto), imperativo, infinito/gerundio/participio.
// -are/-ere/-ire (com infixo -isc-) + irregulares (essere, avere, andare, fare,
// dire, stare, dare...). Substantivo: gênero + plural. Adjetivo: flexão + grau.
// Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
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

export const ITALIAN_KIND_LABEL: Record<ItalianKind, string> = {
  verb: 'Verbo (conjugação regular)',
  'verb-irregular': 'Verbo irregular',
  noun: 'Substantivo',
  adjective: 'Adjetivo',
  pronoun: 'Pronome',
  adverb: 'Advérbio',
  preposition: 'Preposição',
  conjunction: 'Conjunção',
  unknown: '—',
};


// O italiano nomeia o modo "Subjuntivo (congiuntivo)": é o mesmo modo, com o
// nome que o italiano usa. Fica local porque o texto NÃO é o do português.
const SEC_SUBJ = 'Subjuntivo (congiuntivo)';

// Verbos em -ire com infixo -isc- (finire, capire, preferire...)
const ISC_VERBS = [
  'finire',
  'capire',
  'preferire',
  'costruire',
  'ubbidire',
  'spedire',
  'pulire',
  'unire',
  'restituire',
  'sostituire',
  'colpire',
  'nutrire',
  'agire',
  'fallire',
  'garantire',
  'gwarire',
];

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

const FULL: Record<string, FullIrreg> = {
  essere: {
    label: 'ser, estar (auxiliar)',
    pres: ['sono', 'sei', 'è', 'siamo', 'siete', 'sono'],
    imp: ['ero', 'eri', 'era', 'eravamo', 'eravate', 'erano'],
    pret: ['fui', 'fosti', 'fu', 'fummo', 'foste', 'furono'],
    fut: ['sarò', 'sarai', 'sarà', 'saremo', 'sarete', 'saranno'],
    cond: ['sarei', 'saresti', 'sarebbe', 'saremmo', 'sareste', 'sarebbero'],
    subj: ['sia', 'sia', 'sia', 'siamo', 'siate', 'siano'],
    impSubj: ['fossi', 'fossi', 'fosse', 'fossimo', 'foste', 'fossero'],
    imperative: ['sii', 'siate'],
    ger: 'essendo',
    part: 'stato',
    notes: ['Auxiliar com particípio concordado (è venuta).'],
  },
  avere: {
    label: 'ter (auxiliar)',
    pres: ['ho', 'hai', 'ha', 'abbiamo', 'avete', 'hanno'],
    imp: ['avevo', 'avevi', 'aveva', 'avevamo', 'avevate', 'avevano'],
    pret: ['ebbi', 'avesti', 'ebbe', 'avemmo', 'aveste', 'ebbero'],
    fut: ['avrò', 'avrai', 'avrà', 'avremo', 'avrete', 'avranno'],
    cond: ['avrei', 'avresti', 'avrebbe', 'avremmo', 'avreste', 'avrebbero'],
    subj: ['abbia', 'abbia', 'abbia', 'abbiamo', 'abbiate', 'abbiano'],
    impSubj: ['avessi', 'avessi', 'avesse', 'avessimo', 'aveste', 'avessero'],
    imperative: ['abbi', 'abbiate'],
    ger: 'avendo',
    part: 'avuto',
    notes: ['Auxiliar da maioria dos verbos (ho creduto).'],
  },
  andare: {
    label: 'ir',
    pres: ['vado', 'vai', 'va', 'andiamo', 'andate', 'vanno'],
    imp: ['andavo', 'andavi', 'andava', 'andavamo', 'andavate', 'andavano'],
    pret: ['andai', 'andasti', 'andò', 'andammo', 'andaste', 'andarono'],
    fut: ['andrò', 'andrai', 'andrà', 'andremo', 'andrete', 'andranno'],
    cond: ['andrei', 'andresti', 'andrebbe', 'andremmo', 'andreste', 'andrebbero'],
    subj: ['vada', 'vada', 'vada', 'andiamo', 'andiate', 'vadano'],
    impSubj: ['andassi', 'andassi', 'andasse', 'andassimo', 'andaste', 'andassero'],
    imperative: ['va’', 'andate'],
    ger: 'andando',
    part: 'andato',
    notes: ['Supletivo (vado/andiamo/andrò).'],
  },
  fare: {
    label: 'fazer',
    pres: ['faccio', 'fai', 'fa', 'facciamo', 'fate', 'fanno'],
    imp: ['facevo', 'facevi', 'faceva', 'facevamo', 'facevate', 'facevano'],
    pret: ['feci', 'facesti', 'fece', 'facemmo', 'faceste', 'fecero'],
    fut: ['farò', 'farai', 'farà', 'faremo', 'farete', 'faranno'],
    cond: ['farei', 'faresti', 'farebbe', 'faremmo', 'fareste', 'farebbero'],
    subj: ['faccia', 'faccia', 'faccia', 'facciamo', 'facciate', 'facciano'],
    impSubj: ['facessi', 'facessi', 'facesse', 'facessimo', 'faceste', 'facessero'],
    imperative: ['fa’', 'fate'],
    ger: 'facendo',
    part: 'fatto',
    notes: [],
  },
  dire: {
    label: 'dizer',
    pres: ['dico', 'dici', 'dice', 'diciamo', 'dite', 'dicono'],
    imp: ['dicevo', 'dicevi', 'diceva', 'dicevamo', 'dicevate', 'dicevano'],
    pret: ['dissi', 'dicesti', 'disse', 'dicemmo', 'diceste', 'dissero'],
    fut: ['dirò', 'dirai', 'dirà', 'diremo', 'direte', 'diranno'],
    cond: ['direi', 'diresti', 'direbbe', 'diremmo', 'direste', 'direbbero'],
    subj: ['dica', 'dica', 'dica', 'diciamo', 'diciate', 'dicano'],
    impSubj: ['dicessi', 'dicessi', 'dicesse', 'dicessimo', 'diceste', 'dicessero'],
    imperative: ['di’', 'dite'],
    ger: 'dicendo',
    part: 'detto',
    notes: [],
  },
  stare: {
    label: 'estar, ficar',
    pres: ['sto', 'stai', 'sta', 'stiamo', 'state', 'stanno'],
    imp: ['stavo', 'stavi', 'stava', 'stavamo', 'stavate', 'stavano'],
    pret: ['stetti', 'stesti', 'stette', 'stemmo', 'steste', 'stettero'],
    fut: ['starò', 'starai', 'starà', 'staremo', 'starete', 'staranno'],
    cond: ['starei', 'staresti', 'starebbe', 'staremmo', 'stareste', 'starebbero'],
    subj: ['stia', 'stia', 'stia', 'stiamo', 'stiate', 'stiano'],
    impSubj: ['stessi', 'stessi', 'stesse', 'stessimo', 'steste', 'stessero'],
    imperative: ['sta’', 'state'],
    ger: 'stando',
    part: 'stato',
    notes: ['Progressivo: stare + gerúndio (sto leggendo).'],
  },
  dare: {
    label: 'dar',
    pres: ['do', 'dai', 'dà', 'diamo', 'date', 'danno'],
    imp: ['davo', 'davi', 'dava', 'davamo', 'davate', 'davano'],
    pret: ['diedi', 'desti', 'diede', 'demmo', 'deste', 'diedero'],
    fut: ['darò', 'darai', 'darà', 'daremo', 'darete', 'daranno'],
    cond: ['darei', 'daresti', 'darebbe', 'daremmo', 'dareste', 'darebbero'],
    subj: ['dia', 'dia', 'dia', 'diamo', 'diate', 'diano'],
    impSubj: ['dessi', 'dessi', 'desse', 'dessimo', 'deste', 'dessero'],
    imperative: ['da’', 'date'],
    ger: 'dando',
    part: 'dato',
    notes: [],
  },
};

interface StemSpec {
  pres: string[];
  impStem: string;
  pretStem: string;
  futStem: string;
  subjStem?: string;
  imp2?: string;
  part: string;
  ger?: string;
}

const STEM: Record<string, StemSpec> = {
  potere: {
    pres: ['posso', 'puoi', 'può', 'possiamo', 'potete', 'possono'],
    impStem: 'potev',
    pretStem: 'pot',
    futStem: 'potr',
    subjStem: 'poss',
    part: 'potuto',
  },
  sapere: {
    pres: ['so', 'sai', 'sa', 'sappiamo', 'sapete', 'sanno'],
    impStem: 'sapev',
    pretStem: 'sepp',
    futStem: 'sapr',
    subjStem: 'sappi',
    imp2: 'sappi',
    part: 'saputo',
  },
  volere: {
    pres: ['voglio', 'vuoi', 'vuole', 'vogliamo', 'volete', 'vogliono'],
    impStem: 'volev',
    pretStem: 'voll',
    futStem: 'vorr',
    subjStem: 'vogli',
    imp2: 'vogli',
    part: 'voluto',
  },
  dovere: {
    pres: ['devo', 'devi', 'deve', 'dobbiamo', 'dovete', 'devono'],
    impStem: 'dovev',
    pretStem: 'dov',
    futStem: 'dovr',
    subjStem: 'debb',
    part: 'dovuto',
  },
  venire: {
    pres: ['vengo', 'vieni', 'viene', 'veniamo', 'venite', 'vengono'],
    impStem: 'veniv',
    pretStem: 'venn',
    futStem: 'verr',
    subjStem: 'veng',
    part: 'venuto',
  },
  rimanere: {
    pres: ['rimango', 'rimani', 'rimane', 'rimaniamo', 'rimanete', 'rimangono'],
    impStem: 'rimanev',
    pretStem: 'rimas',
    futStem: 'rimarr',
    subjStem: 'rimang',
    part: 'rimasto',
  },
  bere: {
    pres: ['bevo', 'bevi', 'beve', 'beviamo', 'bevete', 'bevono'],
    impStem: 'bevev',
    pretStem: 'bevv',
    futStem: 'berr',
    subjStem: 'bev',
    part: 'bevuto',
  },
  piacere: {
    pres: ['piaccio', 'piaci', 'piace', 'piacciamo', 'piacete', 'piacciono'],
    impStem: 'piacev',
    pretStem: 'piacqu',
    futStem: 'piacer',
    subjStem: 'piacci',
    part: 'piaciuto',
  },
  leggere: {
    pres: ['leggo', 'leggi', 'legge', 'leggiamo', 'leggete', 'leggono'],
    impStem: 'leggev',
    pretStem: 'less',
    futStem: 'legger',
    subjStem: 'legg',
    part: 'letto',
  },
  scrivere: {
    pres: ['scrivo', 'scrivi', 'scrive', 'scriviamo', 'scrivete', 'scrivono'],
    impStem: 'scrivev',
    pretStem: 'scriss',
    futStem: 'scriver',
    subjStem: 'scriv',
    part: 'scritto',
  },
  vedere: {
    pres: ['vedo', 'vedi', 'vede', 'vediamo', 'vedete', 'vedono'],
    impStem: 'vedev',
    pretStem: 'vid',
    futStem: 'vedr',
    subjStem: 'ved',
    part: 'visto',
  },
  chiedere: {
    pres: ['chiedo', 'chiedi', 'chiede', 'chiediamo', 'chiedete', 'chiedono'],
    impStem: 'chiedev',
    pretStem: 'chies',
    futStem: 'chieder',
    subjStem: 'chied',
    part: 'chiesto',
  },
  chiudere: {
    pres: ['chiudo', 'chiudi', 'chiude', 'chiudiamo', 'chiudete', 'chiudono'],
    impStem: 'chiudev',
    pretStem: 'chius',
    futStem: 'chiuder',
    subjStem: 'chiud',
    part: 'chiuso',
  },
  prendere: {
    pres: ['prendo', 'prendi', 'prende', 'prendiamo', 'prendete', 'prendono'],
    impStem: 'prendev',
    pretStem: 'pres',
    futStem: 'prender',
    subjStem: 'prend',
    part: 'preso',
  },
  mettere: {
    pres: ['metto', 'metti', 'mette', 'mettiamo', 'mettete', 'mettono'],
    impStem: 'mettev',
    pretStem: 'mis',
    futStem: 'metter',
    subjStem: 'mett',
    part: 'messo',
  },
  rispondere: {
    pres: ['rispondo', 'rispondi', 'risponde', 'rispondiamo', 'rispondete', 'rispondono'],
    impStem: 'rispondev',
    pretStem: 'rispos',
    futStem: 'risponder',
    subjStem: 'rispond',
    part: 'risposto',
  },
  conoscere: {
    pres: ['conosco', 'conosci', 'conosce', 'conosciamo', 'conoscete', 'conoscono'],
    impStem: 'conoscev',
    pretStem: 'conobb',
    futStem: 'conoscer',
    subjStem: 'conosc',
    part: 'conosciuto',
  },
  nascere: {
    pres: ['nasco', 'nasci', 'nasce', 'nasciamo', 'nascete', 'nascono'],
    impStem: 'nascev',
    pretStem: 'nacqu',
    futStem: 'nascer',
    subjStem: 'nasc',
    part: 'nato',
  },
  morire: {
    pres: ['muoio', 'muori', 'muore', 'moriamo', 'morite', 'muoiono'],
    impStem: 'moriv',
    pretStem: 'mor',
    futStem: 'morir',
    subjStem: 'muoi',
    part: 'morto',
  },
  uscire: {
    pres: ['esco', 'esci', 'esce', 'usciamo', 'uscite', 'escono'],
    impStem: 'usciv',
    pretStem: 'usc',
    futStem: 'uscir',
    subjStem: 'esc',
    part: 'uscito',
  },
  salire: {
    pres: ['salgo', 'sali', 'sale', 'saliamo', 'salite', 'salgono'],
    impStem: 'saliv',
    pretStem: 'sal',
    futStem: 'salir',
    subjStem: 'salg',
    part: 'salito',
  },
};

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
  const conjV = /ire$/.test(display) ? 'i' : /are$/.test(display) ? 'a' : 'e';
  const weak = display.slice(0, -3);
  const pret =
    spec.pretStem === weak
      ? conjV === 'i'
        ? ['ii', 'isti', 'ì', 'immo', 'iste', 'irono'].map((en) => weak + en)
        : ['ei', 'esti', 'é', 'emmo', 'este', 'erono'].map((en) => weak + en)
      : [
          spec.pretStem + 'i',
          weak + conjV + 'sti',
          spec.pretStem + 'e',
          weak + conjV + 'mmo',
          weak + conjV + 'ste',
          spec.pretStem + 'ero',
        ];
  const fut = ['ò', 'ai', 'à', 'emo', 'ete', 'anno'].map((en) => spec.futStem + en);
  const cond = ['ei', 'esti', 'ebbe', 'emmo', 'este', 'ebbero'].map((en) => spec.futStem + en);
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
        : ['ei', 'esti', 'é', 'emmo', 'este', 'erono'].map((en) => stem + en);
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
        ['gerundio', stem + 'ando'],
        ['participio', part],
      ],
      'Perfeitos com avere/essere + particípio.',
      SEC_IMP,
    ),
  ];
}

// ERR-123/132/137: plurais irregulares e plurale tantum (uomini, occhi,
// dita, mani, tenebre) — o gerador genérico inventava uomi/occhii/dite/manii.
const IT_IRREG_PL: Record<string, string> = {
  uomo: 'uomini', mano: 'mani', dito: 'dita', braccio: 'braccia', uovo: 'uova',
  osso: 'ossa', labbro: 'labbra', ginocchio: 'ginocchia', lenzuolo: 'lenzuola',
  paio: 'paia', centinaio: 'centinaia', migliaio: 'migliaia', bue: 'buoi',
  dio: 'dèi', tempio: 'templi', amico: 'amici', nemico: 'nemici', greco: 'greci',
  medico: 'medici', porco: 'porci',
};
const IT_PLURALE_TANTUM = new Set(['tenebre', 'nozze', 'forbici', 'occhiali', 'viscere', 'esequie']);
const IT_SG_OF_PL: Record<string, string> = {
  ...Object.fromEntries(Object.entries(IT_IRREG_PL).map(([sg, pl]) => [pl, sg])),
  occhi: 'occhio', figli: 'figlio', cieli: 'cielo', acque: 'acqua', angeli: 'angelo',
  discepoli: 'discepolo', popoli: 'popolo', peccati: 'peccato', figliuoli: 'figliuolo',
  giorni: 'giorno', anni: 'anno', piedi: 'piede', pani: 'pane', pesci: 'pesce',
  frutti: 'frutto', alberi: 'albero', fratelli: 'fratello', padri: 'padre',
  madri: 'madre', re: 're', parole: 'parola', opere: 'opera', cose: 'cosa',
  terre: 'terra', acqua: 'acqua', stelle: 'stella', luci: 'luce',
};
const IT_ADJ_PL: Record<string, string> = {
  beati: 'beato', beate: 'beato', santi: 'santo', sante: 'santo', buoni: 'buono',
  buone: 'buono', grandi: 'grande', poveri: 'povero', povere: 'povero',
  mansueti: 'mansueto', misericordiosi: 'misericordioso', puri: 'puro',
};

function nounTables(word: string): { tables: MorphTable[]; notes: string[] } {
  const low = word.toLowerCase();
  // Substantivos femininos conhecidos que terminam em -e (sem sufixo feminino
  // óbvio): o padrão genérico não os classifica, então abriam o gênero
  // "masculino / feminino (ver dicionário)". luz (la luce) é o caso reportado.
  const FEM_NOUNS_E = new Set(['luce', 'fede', 'croce', 'notte', 'pace', 'morte', 'vita', 'carne', 'chiave', 'nave']);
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
  const mpl = ms.endsWith('o')
    ? ms.slice(0, -1) + 'i'
    : ms.endsWith('e')
      ? ms.slice(0, -1) + 'i'
      : ms + 'i';
  const fpl = fs.endsWith('a')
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

export function analyzeItalianWord(input: string): ItalianAnalysis | null {
  const word = input.trim().toLowerCase();
  if (!word) return null;

  // IT-SYS-01/03/05/06/07/08/09 — casos pontuais de regressão (auditoria).
  const IT_PUNCTUAL: Record<string, { lemma: string; kind: ItalianKind; gloss?: string }> = {
    // Verbos (incluindo enclíticos e particípios).
    è: { lemma: 'essere', kind: 'verb-irregular', gloss: 'ser' },
    sei: { lemma: 'essere', kind: 'verb-irregular', gloss: 'ser' },
    moltiplicatevi: { lemma: 'moltiplicarsi', kind: 'verb-irregular', gloss: 'multiplicar-se' },
    rendetevela: { lemma: 'rendere', kind: 'verb-irregular', gloss: 'dar' },
    piacerci: { lemma: 'piacere', kind: 'verb-irregular', gloss: 'agradar' },
    produsse: { lemma: 'produrre', kind: 'verb-irregular', gloss: 'produzir' },
    appaia: { lemma: 'apparire', kind: 'verb-irregular', gloss: 'aparecer' },
    stati: { lemma: 'essere', kind: 'verb-irregular', gloss: 'ser' },
    // Substantivos/adjetivos terminados em -are/-ere que não são verbos.
    familiare: { lemma: 'familiare', kind: 'adjective', gloss: 'familiar' },
    candeliere: { lemma: 'candeliere', kind: 'noun', gloss: 'candelabro' },
    opere: { lemma: 'opera', kind: 'noun', gloss: 'obra' },
    altare: { lemma: 'altare', kind: 'noun', gloss: 'altar' },
    // Preposições articuladas.
    nel: { lemma: 'in', kind: 'preposition', gloss: 'em; no' },
    "dell'": { lemma: 'di', kind: 'preposition', gloss: 'de; do' },
    // Classes fechadas.
    non: { lemma: 'non', kind: 'adverb', gloss: 'não' },
    più: { lemma: 'più', kind: 'adverb', gloss: 'mais; mais ainda' },
    gwarire: { lemma: 'guarire', kind: 'noun', gloss: 'curar' },
  };
  // Preposições articuladas (nel = in + il).
  const IT_CONTRACTIONS: Record<string, [string, string]> = {
    nel: ['in + il', 'no; em o'], nella: ['in + la', 'na'], nei: ['in + i', 'nos'], negli: ['in + gli', 'nos'], nelle: ['in + le', 'nas'], nello: ['in + lo', 'no'],
    del: ['di + il', 'do'], della: ['di + la', 'da'], dei: ['di + i', 'dos'], degli: ['di + gli', 'dos'], delle: ['di + le', 'das'], dello: ['di + lo', 'do'],
    al: ['a + il', 'ao'], alla: ['a + la', 'à'], ai: ['a + i', 'aos'], agli: ['a + gli', 'aos'], alle: ['a + le', 'às'], allo: ['a + lo', 'ao'],
    dal: ['da + il', 'do; desde o'], dalla: ['da + la', 'da; desde a'], dai: ['da + i', 'dos'], dagli: ['da + gli', 'dos'], dalle: ['da + le', 'das'],
    sul: ['su + il', 'sobre o'], sulla: ['su + la', 'sobre a'], sui: ['su + i', 'sobre os'], sugli: ['su + gli', 'sobre os'], sulle: ['su + le', 'sobre as'],
  };
  if (IT_CONTRACTIONS[word]) {
    const [parts, gl] = IT_CONTRACTIONS[word];
    return {
      lemma: word,
      kind: 'preposition',
      stem: word,
      tables: [
        table(
          `Contração — ${word}`,
          ['forma', 'decomposição'],
          [[word, parts]],
          'Preposição articulada (preposição + artigo definido).',
          'Preposição',
        ),
      ],
      notes: [`Contração: ${word} = ${parts}.`],
      gloss: gl,
      conj: '—',
    };
  }
  const punt = IT_PUNCTUAL[word];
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
  const IT_SURFACE: Record<string, string> = {
    temerei: 'temere', temereo: 'temere',
    disse: 'dire', dissero: 'dire', dissi: 'dire',
    fece: 'fare', fecero: 'fare', feci: 'fare',
    venne: 'venire', vennero: 'venire', venni: 'venire',
    vide: 'vedere', videro: 'vedere', vidi: 'vedere',
    diede: 'dare', diedero: 'dare', diedi: 'dare',
    prese: 'prendere', presero: 'prendere',
    andò: 'andare', andarono: 'andare',
    // ERR-74/ERR-76: cópula e plurais irregulares que caíam em substantivo.
    è: 'essere', cieli: 'cielo', acque: 'acqua',
  };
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
  const m = word.match(/^(.*?)(are|ere|ire)$/);
  if (m && m[1].length >= 1) {
    const [, stem, conj] = m;
    // Compostos com prefixo herdam o paradigma do verbo-base (intraprendere → prendere)
    const directSpec = STEM[word];
    const compoundBase = !directSpec
      ? Object.keys(STEM).find((k) => word.endsWith(k) && word.length > k.length + 1)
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
  const FIXED_NOUNS = new Set(['carne', 'morte', 'vita', 'luce', 'fede', 'pane']);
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
const IT_CLIT = ['mi', 'ti', 'si', 'ci', 'vi', 'ne', 'lo', 'la', 'li', 'le', 'gli'];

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
