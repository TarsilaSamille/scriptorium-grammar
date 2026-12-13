// Motor local de morfologia do russo (offline-first).
// Verbo: presente/futuro (1ª/2ª conjugação), passado (gênero), imperativo,
// infinitivo; aspecto (prefixos perfectivos) + irregulares (быть, мочь, идти,
// есть, дать...). Substantivo: 3 declinações × 6 casos. Adjetivo: duro/mole.
// Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
import { detectProperNoun } from '../properNouns';
import { lazyLemmaIndex, lemmaOfForm } from '../fullIndex';
import {
  table,
  properNounTable,
  invariantResult,
  NOTE_PROPER,
  HEAD6,
  SEC_VERB,
  SEC_NOUN,
  SEC_ADJ,
  type MorphTable,
} from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type RussianKind =
  | 'verb'
  | 'verb-irregular'
  | 'noun'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'particle'
  | 'numeral'
  | 'proper'
  | 'unknown';

export interface RussianAnalysis {
  lemma: string;
  kind: RussianKind;
  stem: string;
  conj: string;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlRu = (lemma: string): string => wiktionaryUrl(lemma, 'Russian');

export const RUSSIAN_KIND_LABEL: Record<RussianKind, string> = {
  verb: 'Verbo (conjugação)',
  'verb-irregular': 'Verbo irregular',
  noun: 'Substantivo (declinação)',
  adjective: 'Adjetivo',
  adverb: 'Advérbio',
  pronoun: 'Pronome',
  preposition: 'Preposição',
  conjunction: 'Conjunção',
  particle: 'Partícula',
  numeral: 'Numeral',
  proper: 'Nome próprio',
  unknown: '—',
};

const CASES = ['nominativo', 'genitivo', 'dativo', 'acusativo', 'instrumental', 'preposicional'];

// Regra ortográfica: depois de г/к/х, ж/ч/ш/щ, ц → -и (não -ы); -я/-ю→-а/-у.
function yi(stem: string): string {
  return /[гкхжчшщц]$/.test(stem) ? 'и' : 'ы';
}

interface FullIrreg {
  label: string;
  pres: string[];
  fut?: string[];
  past: string[];
  imperative: string[];
  inf: string;
  notes: string[];
}

const FULL: Record<string, FullIrreg> = {
  быть: {
    label: 'ser, estar, existir',
    pres: ['—', '—', 'есть', '—', '—', 'суть'],
    fut: ['буду', 'будешь', 'будет', 'будем', 'будете', 'будут'],
    past: ['был', 'была', 'было', 'были', 'были', 'были'],
    imperative: ['будь', 'будьте'],
    inf: 'быть',
    notes: [
      'Presente quase não se usa (frase nominal: он дома). Futuro sintético: буду, будешь, будет, будем, будете, будут.',
    ],
  },
  начать: {
    label: 'começar, principiar (perfectivo)',
    // Presente morfológico de perfectivo = futuro: начну, начнёшь…
    // A conjugação regular geraria *начаю (tema нача-), que não existe.
    pres: ['начну', 'начнёшь', 'начнёт', 'начнём', 'начнёте', 'начнут'],
    past: ['начал', 'начала', 'начало', 'начали', 'начали', 'начали'],
    imperative: ['начни', 'начните'],
    inf: 'начать',
    notes: [
      'Perfectivo: só passado + futuro sintético (начну, начнёшь…). Imperfeito correspondente: начинать.',
      'O particípio/passado "начало" (começo) é homógrafo do verbo — aqui é a forma verbal "começou".',
    ],
  },
  мочь: {
    label: 'poder',
    pres: ['могу', 'можешь', 'может', 'можем', 'можете', 'могут'],
    past: ['мог', 'могла', 'могло', 'могли', 'могли', 'могли'],
    imperative: ['—', '—'],
    inf: 'мочь',
    notes: ['Alternância г→ж (могу/можешь). Sem imperativo.'],
  },
  идти: {
    label: 'ir (a pé, unidirecional)',
    pres: ['иду', 'идёшь', 'идёт', 'идём', 'идёте', 'идут'],
    past: ['шёл', 'шла', 'шло', 'шли', 'шли', 'шли'],
    imperative: ['иди', 'идите'],
    inf: 'идти',
    notes: ['идти (numa direção) × ходить (vai-e-vem). Passado supletivo шёл.'],
  },
  есть: {
    label: 'comer',
    pres: ['ем', 'ешь', 'ест', 'едим', 'едите', 'едят'],
    past: ['ел', 'ела', 'ело', 'ели', 'ели', 'ели'],
    imperative: ['ешь', 'ешьте'],
    inf: 'есть',
    notes: [],
  },
  дать: {
    label: 'dar (perfectivo)',
    pres: ['дам', 'дашь', 'даст', 'дадим', 'дадите', 'дадут'],
    past: ['дал', 'дала', 'дало', 'дали', 'дали', 'дали'],
    imperative: ['дай', 'дайте'],
    inf: 'дать',
    notes: ['Perfectivo; imperfeito correspondente: давать.'],
  },
  хотеть: {
    label: 'querer (conjugação mista)',
    pres: ['хочу', 'хочешь', 'хочет', 'хотим', 'хотите', 'хотят'],
    past: ['хотел', 'хотела', 'хотело', 'хотели', 'хотели', 'хотели'],
    imperative: ['хоти', 'хотите'],
    inf: 'хотеть',
    notes: ['Mista: singular 1ª conjugação, plural 2ª.'],
  },
  взять: {
    label: 'tomar (perfectivo)',
    pres: ['возьму', 'возьмёшь', 'возьмёт', 'возьмём', 'возьмёте', 'возьмут'],
    past: ['взял', 'взяла', 'взяло', 'взяли', 'взяли', 'взяли'],
    imperative: ['возьми', 'возьмите'],
    inf: 'взять',
    notes: ['Perfectivo; imperfeito: брать.'],
  },
  ходить: {
    label: 'andar (multidirecional)',
    pres: ['хожу', 'ходишь', 'ходит', 'ходим', 'ходите', 'ходят'],
    past: ['ходил', 'ходила', 'ходило', 'ходили', 'ходили', 'ходили'],
    imperative: ['ходи', 'ходите'],
    inf: 'ходить',
    notes: ['Multidirecional (vai-e-vem) × идти (numa direção). Alternância д→жд (хожу).'],
  },
  ехать: {
    label: 'ir (de veículo, unidirecional)',
    pres: ['еду', 'едешь', 'едет', 'едем', 'едете', 'едут'],
    past: ['ехал', 'ехала', 'ехало', 'ехали', 'ехали', 'ехали'],
    imperative: ['езжай', 'езжайте'],
    inf: 'ехать',
    notes: ['Unidirecional × ездить (multidirecional). Imperativo supletivo езжай.'],
  },
};

// Pares aspectuais (imperfeito ↔ perfectivo): o russo quase sempre anda em par.
const ASPECT_PAIRS: Record<string, string> = {
  читать: 'прочитать',
  писать: 'написать',
  делать: 'сделать',
  говорить: 'сказать',
  думать: 'подумать',
  строить: 'построить',
  готовить: 'приготовить',
  учить: 'выучить',
  работать: 'поработать',
  жить: 'прожить',
  просить: 'попросить',
  отвечать: 'ответить',
  спрашивать: 'спросить',
  давать: 'дать',
  брать: 'взять',
  дарить: 'подарить',
  помогать: 'помочь',
  искать: 'найти',
  слушать: 'послушать',
  смотреть: 'посмотреть',
  звать: 'позвать',
  мыть: 'помыть',
  варить: 'сварить',
  печь: 'испечь',
};
// Glosas PT de verbos regulares comuns que não estão em FULL (irregulares).
const RU_GLOSS: Record<string, string> = {
  верить: 'crer, acreditar, confiar',
  мерить: 'medir',
  говорить: 'falar, dizer',
  читать: 'ler',
  писать: 'escrever',
  делать: 'fazer',
  думать: 'pensar',
  видеть: 'ver',
  знать: 'saber',
  понимать: 'entender',
};
// Verbos de movimento: unidirecional × multidirecional.
const MOTION_NOTES: Record<string, string> = {
  идти: 'Unidirecional (a pé, agora) × ходить (hábito, vai-e-vem).',
  ходить: 'Multidirecional × идти (numa direção, agora).',
  ехать: 'Unidirecional (de veículo) × ездить (hábito).',
  лететь: 'Voar (numa direção) × летать (hábito).',
  плыть: 'Nadar/navegar (numa direção) × плавать (hábito).',
  нести: 'Levar (a pé, numa direção) × носить (hábito).',
  вести: 'Conduzir (numa direção) × водить (hábito).',
  везти: 'Transportar (numa direção) × возить (hábito).',
};

/** Nota de par aspectual/movimento para o cartão do verbo. */
export function russianPairNote(lemma: string): string | null {
  if (ASPECT_PAIRS[lemma])
    return `Par aspectual: ${lemma} (imperf.) ↔ ${ASPECT_PAIRS[lemma]} (perf.).`;
  const pf = Object.keys(ASPECT_PAIRS).find((k) => ASPECT_PAIRS[k] === lemma);
  if (pf) return `Par aspectual: ${pf} (imperf.) ↔ ${lemma} (perf.).`;
  if (MOTION_NOTES[lemma]) return MOTION_NOTES[lemma];
  return null;
}

function fullTables(display: string, s: FullIrreg): MorphTable[] {
  const presFutRows = s.fut
    ? [
        ['presente', ...s.pres],
        ['futuro', ...s.fut],
      ]
    : [['forma', ...s.pres]];
  return [
    table(`Presente/futuro — ${display}`, HEAD6, presFutRows, undefined, SEC_VERB),
    table(
      `Passado — ${display}`,
      ['', 'masc.', 'fem.', 'neutro', 'plural'],
      [['forma', s.past[0], s.past[1], s.past[2], s.past[3]]],
      'Passado concorda em gênero/número, não em pessoa.',
      SEC_VERB,
    ),
    table(
      `Imperativo · infinitivo — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo', s.imperative.join(' / ')],
        ['infinitivo', s.inf],
      ],
      undefined,
      SEC_VERB,
    ),
  ];
}

// 1ª conjugação: -ать/-ять/-еть; 2ª: -ить (+ exceções).
const SECOND_EXC = [
  'смотреть',
  'видеть',
  'ненавидеть',
  'обидеть',
  'терпеть',
  'вертеть',
  'зависеть',
  'дышать',
  'слышать',
  'держать',
  'гнать',
];
const FIRST_EXC = ['брить', 'стелить'];

function conjOf(inf: string): 1 | 2 {
  if (FIRST_EXC.includes(inf)) return 1;
  if (inf.endsWith('ить')) return 2;
  if (SECOND_EXC.includes(inf)) return 2;
  return 1;
}

function verbTables(display: string, inf: string): { tables: MorphTable[]; notes: string[] } {
  const conj = conjOf(inf);
  // Tema do passado mantém a vogal (говори-л); tema do presente a perde nos
  // -ить/-еть/-ать de 2ª (говор-ю, смотр-ят) — antes gerava "говориит".
  const pastStem = inf.replace(/ть$/, '');
  const presStem = conj === 2 ? inf.replace(/(ить|еть|ать)$/, '') : pastStem;
  const stem = presStem;
  const notes = [`${conj}ª conjugação (${conj === 1 ? '-ать/-ять/-еть' : '-ить'}).`];
  let pres: string[];
  if (conj === 1) {
    const e = ['ю', 'ешь', 'ет', 'ем', 'ете', 'ют'];
    pres = e.map((en) => stem + en);
    if (/[гк]$/.test(stem)) {
      pres[1] = stem + 'ешь';
    }
  } else {
    // Regra ortográfica russa: após sibilante (ж, ч, ш, щ), 2ª conjugação usa -у/-ат em vez de -ю/-ят.
    const hush = /[жчшщ]$/.test(stem);
    const e = hush ? ['у', 'ишь', 'ит', 'им', 'ите', 'ат'] : ['ю', 'ишь', 'ит', 'им', 'ите', 'ят'];
    pres = e.map((en, i) => {
      // Mutação т→ч na 1ª sg: светить → свечу (nunca *светю).
      if (i === 0 && !hush && /[тд]$/.test(stem)) {
        return `${stem.slice(0, -1)}${stem.endsWith('т') ? 'ч' : 'ж'}у`;
      }
      return stem + en;
    });
  }
  const past = [`${pastStem}л`, `${pastStem}ла`, `${pastStem}ло`, `${pastStem}ли`];
  // imperativo: 2ª conj → -и; 1ª → -й após vogal, -и após consoante (exceções à parte)
  const IMP_FIX: Record<string, string> = {
    писа: 'пиши',
    каза: 'кажи',
    пляса: 'пляши',
    чеса: 'чеши',
    реза: 'режь',
  };
  // M2-BUG-05: a regra mecânica -ишь → -и dava *вери; o imperativo de
  // -ерить é -ерь (верить → верь/верьте, мерить → мерь).
  const IMP_FIX_2: Record<string, string> = { вер: 'верь', мер: 'мерь' };
  const p1 = pres[1];
  let impSg: string;
  if (IMP_FIX_2[stem]) impSg = IMP_FIX_2[stem];
  else if (p1.endsWith('ишь')) impSg = p1.slice(0, -3) + 'и';
  else if (p1.endsWith('ёшь')) impSg = p1.slice(0, -3) + 'й';
  else if (p1.endsWith('ешь')) {
    const b = inf.replace(/ть$/, '');
    impSg = IMP_FIX[b] ?? (/[аеёиоуыэюя]$/.test(b) ? p1.slice(0, -3) + 'й' : p1.slice(0, -3) + 'и');
  } else impSg = p1;
  const imperative = [`${impSg}`, `${impSg}те`];
  // Prefixos como в-, вы-, вз- existem, mas verbos como верить / видеть /
  // велить NÃO são prefixados: são imperfectivos simples (o в- é parte da raiz).
  // Sem esta exceção eles ganhavam o título errado "Presente (= futuro)".
  const IMPERFECTIVE_PREFIX_LOOKALIKES = new Set(['верить', 'видеть', 'велить', 'вещать', 'вляться']);
  const perfective =
    /^(по|про|с|на|за|при|у|в|вы|пере|до|о|от|под|раз|воз|ис|пре)/.test(inf) &&
    !IMPERFECTIVE_PREFIX_LOOKALIKES.has(inf);
  if (perfective)
    notes.push(
      'Com prefixo perfectivo: só passado + futuro (presente morfológico = futuro: я прочитаю). Sem presente.',
    );
  else notes.push('Imperfectivo: presente + futuro composto (буду читать) + passado.');
  return {
    tables: [
      table(
        `Presente${perfective ? ' (= futuro)' : ''} — ${display}`,
        HEAD6,
        [['forma', ...pres]],
        undefined,
        SEC_VERB,
      ),
      table(
        `Passado — ${display}`,
        ['', 'masc.', 'fem.', 'neutro', 'plural'],
        [['forma', ...past]],
        'Passado = tema + -л/-ла/-ло/-ли.',
        SEC_VERB,
      ),
      table(
        `Imperativo · infinitivo — ${display}`,
        ['categoria', 'forma'],
        [
          ['imperativo', imperative.join(' / ')],
          ['infinitivo', display],
        ],
        undefined,
        SEC_VERB,
      ),
    ],
    notes,
  };
}

function nounTables(word: string): { tables: MorphTable[]; notes: string[]; gender: string } {
  const low = word.toLowerCase();
  const tables: MorphTable[] = [];
  const notes: string[] = [];
  let gender = '';
  if (/[ая]$/.test(low)) {
    gender = 'feminino, 1ª declinação';
    const hard = low.endsWith('а');
    const st = word.slice(0, -1);
    const pl = (s: string) => (hard ? s + yi(s) : s + 'и');
    tables.push(
      table(
        `Substantivo fem. -а/-я — ${word}`,
        ['caso', 'singular', 'plural'],
        [
          [CASES[0], word, pl(st)],
          [CASES[1], st + (hard ? yi(st) : 'и'), st.replace(/й$/, 'е') + ''],
          [CASES[2], st + 'е', st + 'ам'],
          [CASES[3], `${word} (inan.)`, pl(st)],
          [CASES[4], st + (hard ? 'ой' : 'ей'), st + 'ами'],
          [CASES[5], st + 'е', st + 'ах'],
        ],
        'Acusativo = nominativo (inanimado) ou genitivo (animado).',
        SEC_NOUN,
      ),
    );
    notes.push('1ª declinação: femininos em -а/-я (книга, земля).');
  } else if (/ие$/.test(low)) {
    gender = 'neutro, 2ª declinação';
    const st = word.slice(0, -1); // заканчивается на -и
    const base = word.slice(0, -2); // основа без -ие
    tables.push(
      table(
        `Substantivo neutro — ${word}`,
        ['caso', 'singular', 'plural'],
        [
          [CASES[0], word, st + 'я'],
          [CASES[1], st + 'я', base + 'ий'],
          [CASES[2], st + 'ю', st + 'ям'],
          [CASES[3], word, st + 'я'],
          [CASES[4], st + 'ем', st + 'ями'],
          [CASES[5], st + 'и', st + 'ях'],
        ],
        undefined,
        SEC_NOUN,
      ),
    );
    notes.push('Neutros em -ие (искушение, слово Божие).');
  } else if (/[оёе]$/.test(low)) {
    gender = 'neutro, 2ª declinação';
    const st = word.slice(0, -1);
    const soft = low.endsWith('е');
    tables.push(
      table(
        `Substantivo neutro — ${word}`,
        ['caso', 'singular', 'plural'],
        [
          [CASES[0], word, st + (soft ? 'я' : 'а')],
          [CASES[1], st + (soft ? 'я' : 'а'), st + (soft ? 'ей' : '')],
          [CASES[2], st + (soft ? 'ю' : 'у'), st + (soft ? 'ям' : 'ам')],
          [CASES[3], word, st + (soft ? 'я' : 'а')],
          [CASES[4], st + (soft ? 'ем' : 'ом'), st + (soft ? 'ями' : 'ами')],
          [CASES[5], st + 'е', st + (soft ? 'ях' : 'ах')],
        ],
        undefined,
        SEC_NOUN,
      ),
    );
    notes.push('Neutros em -о/-е (слово, поле).');
  } else if (low.endsWith('ь')) {
    gender = 'masc./fem. em -ь (ver dicionário)';
    const st = word.slice(0, -1);
    tables.push(
      table(
        `Substantivo em -ь — ${word}`,
        ['caso', 'masc. (день)', 'fem. (ночь)'],
        [
          [CASES[0], word, word],
          [CASES[1], st + 'я', st + 'и'],
          [CASES[2], st + 'ю', st + 'и'],
          [CASES[3], word, word],
          [CASES[4], st + 'ем', st + 'ью'],
          [CASES[5], st + 'е', st + 'и'],
        ],
        'Masc. segue день; fem. segue ночь.',
        SEC_NOUN,
      ),
    );
    notes.push('-ь pode ser masculino (день) ou feminino (ночь) — ver dicionário.');
  } else {
    gender = 'masculino, 2ª declinação';
    const st = word;
    tables.push(
      table(
        `Substantivo masc. — ${word}`,
        ['caso', 'singular', 'plural'],
        [
          [CASES[0], word, st + yi(st)],
          [CASES[1], st + 'а', st + 'ов'],
          [CASES[2], st + 'у', st + 'ам'],
          [CASES[3], `${word} (inan.)`, st + yi(st)],
          [CASES[4], st + 'ом', st + 'ами'],
          [CASES[5], st + 'е', st + 'ах'],
        ],
        'Acusativo = nominativo (inanimado) ou genitivo (animado).',
        SEC_NOUN,
      ),
    );
    notes.push('2ª declinação masculina: consoante (стол, закон).');
  }
  return { tables, notes, gender };
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  const m = low.match(/^(.*?)(ый|ой|ий)$/);
  const st = m ? word.slice(0, -2) : word;
  const soft = m ? m[2] === 'ий' : /[жчшщ]$/.test(st);
  const end = (h: string, s: string) => st + (soft ? s : h);
  return [
    table(
      `Adjetivo — ${word}`,
      ['caso', 'masc.', 'fem.', 'neutro', 'plural'],
      [
        [CASES[0], word, end('ая', 'яя'), end('ое', 'ее'), end('ые', 'ие')],
        [CASES[1], end('ого', 'его'), end('ой', 'ей'), end('ого', 'его'), end('ых', 'их')],
        [CASES[2], end('ому', 'ему'), end('ой', 'ей'), end('ому', 'ему'), end('ым', 'им')],
        [CASES[3], `${word} (inan.)`, end('ую', 'юю'), end('ое', 'ее'), end('ые', 'ие')],
        [CASES[4], end('ым', 'им'), end('ой', 'ей'), end('ым', 'им'), end('ыми', 'ими')],
        [CASES[5], end('ом', 'ем'), end('ой', 'ей'), end('ом', 'ем'), end('ых', 'их')],
      ],
      'Duro (-ый) × mole (-ий, após sibilante). Comparativo: -ее (новее); superlativo самый + adjetivo.',
      SEC_ADJ,
    ),
  ];
}

export function analyzeRussianWord(input: string, opts?: { posHint?: string | null }): RussianAnalysis | null {
  const word = input.trim().toLowerCase();
  if (!word || !/^[а-яё\-]+$/i.test(word)) return null;
  const hint = opts?.posHint ?? null;

  // RU-SYS-03 / RU-SYS-06: classes fechadas com kind específico (não unknown).
  const RU_FECHADO: Record<string, RussianKind> = {
    'не': 'particle', 'ни': 'particle', 'бы': 'particle', 'ли': 'particle',
    'как': 'conjunction', 'чтобы': 'conjunction', 'если': 'conjunction', 'когда': 'conjunction',
    'где': 'adverb', 'там': 'adverb', 'здесь': 'adverb', 'сейчас': 'adverb', 'вчера': 'adverb',
    'сегодня': 'adverb', 'завтра': 'adverb', 'уже': 'adverb', 'ещё': 'adverb', 'очень': 'adverb',
    'его': 'pronoun', 'ее': 'pronoun', 'их': 'pronoun', 'что': 'pronoun', 'вам': 'pronoun', 'всех': 'pronoun',
    'своему': 'pronoun', 'мой': 'pronoun', 'твой': 'pronoun', 'наш': 'pronoun', 'ваш': 'pronoun',
    'себя': 'pronoun', 'мне': 'pronoun', 'тебе': 'pronoun', 'себе': 'pronoun',
    'я': 'pronoun', 'ты': 'pronoun', 'он': 'pronoun', 'она': 'pronoun', 'оно': 'pronoun',
    'мы': 'pronoun', 'вы': 'pronoun', 'они': 'pronoun',
    'в': 'preposition', 'на': 'preposition', 'из': 'preposition', 'с': 'preposition',
    'по': 'preposition', 'за': 'preposition', 'у': 'preposition', 'к': 'preposition',
    'от': 'preposition', 'о': 'preposition', 'об': 'preposition', 'для': 'preposition',
    'со': 'preposition', 'во': 'preposition', 'ко': 'preposition', 'ради': 'preposition',
    'один': 'numeral', 'два': 'numeral',
  };
  if (RU_FECHADO[word] && (!hint || RU_FECHADO[word] === hint)) {
    return invariantResult({
      word,
      note: 'Palavra fechada (classe funcional russa).',
      conj: '—',
      kind: RU_FECHADO[word],
    });
  }

  // RU-SYS-08: pronomes/advérbios com hífen enclítico (что-нибудь, Он-то,
  // что-то, кто-то, 어디-то). Separar o núcleo da partícula (-то/-либо/-нибудь/-кое-).
  const HYPHEN_PART = ['то', 'либо', 'нибудь', 'кое'];
  if (word.includes('-') && word.length > 2) {
    const partes = word.split('-');
    const nucleo = partes[0];
    const part = partes.slice(1).join('-');
    const ehParticula = HYPHEN_PART.includes(part);
    if (ehParticula || nucleo.length >= 2) {
      const base = analyzeRussianWord(nucleo, { posHint: hint === 'pronoun' ? 'pronoun' : null });
      if (base && (base.kind === 'pronoun' || base.kind === 'adverb' || base.kind === 'noun')) {
        return {
          ...base,
          lemma: word,
          notes: [`${nucleo} + -${part} (partícula enclítica)`, ...(base.notes ?? [])],
        };
      }
    }
  }

  // Formas flexionadas que caíam no fallback de substantivo (светит → *светит
  // com plural inventado): o lema é o infinitivo, não a superfície.
  const RU_SURFACE: Record<string, string> = {
    светит: 'светить',
    светил: 'светить',
    светили: 'светить',
    свечу: 'светить',
    // ERR-74/ERR-76: forma verbal e casos oblíquos que geravam lemas inexistentes.
    отделил: 'отделить',
    землю: 'земля',
    водою: 'вода',
  };
  if (RU_SURFACE[word]) {
    const base = analyzeRussianWord(RU_SURFACE[word]);
    if (base?.tables.length)
      return { ...base, notes: [`Forma flexionada de ${RU_SURFACE[word]}.`, ...base.notes] };
  }
  // RU-SYS-01: formas verbais presentes/futuro/gerúndio/imperativo que não
  // batem no padrão de infinitivo -ть.
  const RU_VERB_FORMS: Record<string, string> = {
    отделяет: 'отделить',
    отделят: 'отделить',
    отделяю: 'отделить',
    носился: 'носиться',
    пойду: 'пойти',
    иду: 'идти',
    идет: 'идти',
    идут: 'идти',
    говоря: 'говорить',
    говорит: 'говорить',
    говорим: 'говорить',
    сказав: 'сказать',
    сделав: 'сделать',
  };
  if (RU_VERB_FORMS[word]) {
    const base = analyzeRussianWord(RU_VERB_FORMS[word]);
    if (base?.tables.length)
      return { ...base, notes: [`Forma flexionada de ${RU_VERB_FORMS[word]}.`, ...base.notes] };
  }
  // Nome próprio (Вифлеем): invariável.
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
          meaning: proper.pt,
          flexion: 'invariável',
          note: 'Nome próprio: sem declinação.',
          section: SEC_NOUN,
        }),
      ],
      notes: [NOTE_PROPER],
    };
  }
  if (FULL[word]) {
    const pair = russianPairNote(word);
    return {
      lemma: word,
      kind: 'verb-irregular',
      stem: word,
      conj: '—',
      tables: fullTables(word, FULL[word]),
      notes: [...FULL[word].notes, ...(pair ? [pair] : [])],
    };
  }
  const RU_MUTATION_SURFACE: Record<string, string> = {
    вижу: 'видеть',
    люблю: 'любить',
    прошу: 'просить',
    хожу: 'ходить',
    пишу: 'писать',
    сижу: 'сидеть',
    ношу: 'носить',
    вожу: 'водить',
    молюсь: 'молиться',
  };
  if (RU_MUTATION_SURFACE[word]) {
    const base = analyzeRussianWord(RU_MUTATION_SURFACE[word]);
    if (base) {
      return {
        ...base,
        notes: [`“${word}” é 1ª sg. com alternância consonantal de ${RU_MUTATION_SURFACE[word]}.`, ...base.notes],
      };
    }
  }
  if (word === 'дети') {
    return {
      lemma: 'дети',
      kind: 'noun',
      stem: 'дет',
      conj: '—',
      tables: [
        table(
          'Substantivo plural — дети (crianças)',
          ['caso', 'plural'],
          [
            ['nominativo', 'дети'],
            ['genitivo', 'детей'],
            ['dativo', 'детям'],
            ['acusativo', 'детей'],
            ['instrumental', 'детьми'],
            ['preposicional', 'о детях'],
          ],
          'Plural supletivo de ребёнок (“criança”). Não é verbo em -ти.',
          SEC_NOUN,
        ),
      ],
      notes: ['Plural supletivo de ребёнок (“criança”).'],
      gloss: 'crianças; filhos',
    };
  }
  if (word === 'человек' || word === 'люди') {
    return {
      lemma: 'человек',
      kind: 'noun',
      stem: 'человек',
      conj: '—',
      tables: [
        table(
          'Substantivo — человек / люди (supletivo)',
          ['caso', 'singular', 'plural'],
          [
            ['nominativo', 'человек', 'люди'],
            ['genitivo', 'человека', 'людей'],
            ['dativo', 'человеку', 'людям'],
            ['acusativo', 'человека', 'людей'],
            ['instrumental', 'человеком', 'людьми'],
            ['preposicional', 'о человеке', 'о людях'],
          ],
          'Plural supletivo irregular: человек (sg.) → люди (pl.).',
          SEC_NOUN,
        ),
      ],
      notes: ['Substantivo com plural supletivo: человек → люди.'],
      gloss: 'pessoa; ser humano',
    };
  }
  // Nomes comuns que caíam como verbos (ERR-51: falsos positivos verbais).
  // Deve ficar ANTES da detecção de infinitivo em -ать, senão "мать" e
  // "дочь" (substantivos) são classificados como verbos pelo sufixo -ать.
  const RU_NOMINAL_EXCEPTIONS = new Set(['мать', 'дочь']);
  if (RU_NOMINAL_EXCEPTIONS.has(word)) {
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
  if (/^(.*?)(ать|ять|еть|ить|ти|чь|сти)$/.test(word)) {
    const v = verbTables(word, word);
    const pair = russianPairNote(word);
    return {
      lemma: word,
      kind: 'verb',
      stem: word.replace(/ть$/, ''),
      conj: `${conjOf(word)}ª`,
      tables: v.tables,
      notes: [...v.notes, ...(pair ? [pair] : [])],
      gloss: RU_GLOSS[word] ?? undefined,
    };
  }
  // ERR-76: "его" é pronome, não substantivo neutro *его/ега.
  if (word === 'его') {
    return invariantResult({
      word,
      note: 'Pronome pessoal (3ª pessoa, acusativo/genitivo) — invariável.',
      conj: '—',
      kind: 'pronoun',
    });
  }
  if (
    /^(и|ибо|не|ни|а|но|да|же|ли|бы|ведь|вот|вон|это|как|что|где|когда|куда|откуда|почему|потому|очень|тоже|также|просто|можно|нельзя|надо|здесь|тут|там|туда|сюда|домой|вчера|сегодня|завтра|теперь|сейчас|уже|ещё|пока|если|чтобы|потому|поэтому|однако|зато|или|либо|то|этот|тот|мой|твой|наш|ваш|свой|весь|всякий|каждый|самый|такой|столько|сколько|меня|тебя|себя|мне|тебе|себе|его|я|ты|он|она|оно|мы|вы|они|в|на|из|с|по|за|у|к|от|о|об|для|через|чрез|между|над|под|без|около|после|до)$/.test(
      word,
    )
  ) {
    return invariantResult({
      word,
      note: 'Palavra invariável ou pronome (declinação pronominal à parte).',
      conj: '—',
    });
  }
  // Formas flexionadas de verbos irregulares em FULL (ex.: было, был, была, были → быть)
  if (/^(был|была|было|были|буду|будешь|будет|будем|будете|будут|есть|суть)$/.test(word)) {
    const base = analyzeRussianWord('быть');
    if (base) {
      return {
        ...base,
        notes: ['Forma flexionada de быть.', ...base.notes],
      };
    }
  }
  const adjM = word.match(/^(.*?)(ый|ой|ий|ая|яя|ое|ее|ые|ие|ую)$/);
    if (adjM && word.length > 4) {
      const end = adjM[2];
      const normEnd =
        ['ый', 'ой', 'ые', 'ая', 'ое'].includes(end)
          ? 'ый'
          : ['ий', 'ие', 'яя', 'ее'].includes(end)
            ? 'ий'
            : end;
      return {
        lemma: word,
        kind: 'adjective',
        stem: word,
        conj: '—',
        tables: adjectiveTables(adjM[1] + normEnd),
        notes: ['Adjetivo longo (declinável); curto é predicativo (нов, Нова).'],
      };
    }
    // RU-SYS-07: com posHint='noun', não sequestrar substantivos como verbos pelo
    // sufixo de passado -л/-ла/-ло/-ли (светила, жезл, земли).
    if (hint === 'noun' && /^(.*?)(л|ла|ло|ли)$/.test(word) && word.length >= 4) {
      const n = nounTables(word);
      return {
        lemma: word,
        kind: 'noun',
        stem: word,
        conj: '—',
        tables: n.tables,
        notes: [...n.notes, `Substantivo (posHint=noun): ${word}`],
      };
    }
    // Formas do passado de verbos regulares (ex.: начало → начать, читал → читать)
    // Passado: stem + л/ла/ло/ли; stem = infinitivo sem -ть
    const pastVerbMatch = word.match(/^(.*?)(л|ла|ло|ли)$/);
    if (pastVerbMatch && pastVerbMatch[1].length >= 2) {
      const stem = pastVerbMatch[1];
      // Tentar infinitivos em -ать, -ить, -еть, -уть, -оть, -ыть, -ять, -ти, -чь, -сти
      // Evitar duplicação de vogal temática (ex.: нача + ать → *начаать)
      for (const ending of ['ать', 'ить', 'еть', 'уть', 'оть', 'ыть', 'ять', 'ти', 'чь', 'сти']) {
        const thematicVowel = ending[0]; // 'а', 'и', 'е', 'у', 'о', 'ы', 'я'
        const infinitive = stem.endsWith(thematicVowel) ? stem + 'ть' : stem + ending;
        const base = analyzeRussianWord(infinitive);
        if (base && (base.kind === 'verb' || base.kind === 'verb-irregular')) {
          return {
            ...base,
            notes: [`Forma do passado (${word}) de ${infinitive}.`, ...base.notes],
          };
        }
      }
    }
    // Formas do imperativo plural (-айте/-яйте/-ейте/-уйте/-ите, ex.: принимайте → принимать)
    const impMatch = word.match(/^(.*?)(айте|яйте|ейте|уйте|ите|ьте)$/);
    if (impMatch && impMatch[1].length >= 2) {
      const [, impStem, impEnd] = impMatch;
      const candidates =
        impEnd === 'уйте'
          ? [`${impStem}овать`, `${impStem}евать`, `${impStem}уть`]
          : impEnd.endsWith('йте')
            ? [`${impStem}${impEnd[0]}ть`]
            : [`${impStem}ить`, `${impStem}ать`, `${impStem}еть`, `${impStem}ти`];
      for (const infinitive of candidates) {
        const base = analyzeRussianWord(infinitive);
        if (base && (base.kind === 'verb' || base.kind === 'verb-irregular')) {
          return {
            ...base,
            notes: [`Forma do imperativo (${word}) de ${infinitive}.`, ...base.notes],
          };
        }
      }
    }
function reflexivizeRuToken(tok: string): string {
  const t = tok.trim();
  if (!t || t === '—' || t === '-') return t;
  if (/(?:ся|сь)$/i.test(t)) return t;
  return /[аеёиоуыэюя]$/i.test(t) ? `${t}сь` : `${t}ся`;
}

function reflexivizeRuForm(cell: string): string {
  const c = cell.trim();
  if (!c || c === '—' || c === '-') return c;
  if (c.includes(' / ')) {
    return c.split(' / ').map(reflexivizeRuForm).join(' / ');
  }
  const sp = c.split(/\s+/);
  if (sp.length > 1) {
    const last = sp[sp.length - 1];
    return [...sp.slice(0, -1), reflexivizeRuToken(last)].join(' ');
  }
  return reflexivizeRuToken(c);
}

function reflexivizeRuTables(tables: MorphTable[], baseInf: string, reflInf: string): MorphTable[] {
  return tables.map((t) => ({
    ...t,
    caption: t.caption.replace(baseInf, reflInf),
    rows: t.rows.map((row) =>
      row.map((cell, idx) => (idx === 0 ? cell : reflexivizeRuForm(cell))),
    ),
  }));
}

  // Voz reflexiva (-ся/-сь): sem isto "утешатся" caía no fallback nominal
  // em -я e gerava *утешитьси / *утешитьсах.
  const reflRules: Array<[RegExp, (s: string) => string]> = [
    [/аться$/, (s) => `${s}ать`],
    [/иться$/, (s) => `${s}ить`],
    [/атся$/, (s) => `${s}ить`],
    [/ится$/, (s) => `${s}ить`],
    [/ешься$/, (s) => `${s}ать`],
    [/ишься$/, (s) => `${s}ить`],
    [/ся$/, (s) => `${s}ть`],
    [/сь$/, (s) => `${s}ть`],
  ];
  for (const [re, makeInf] of reflRules) {
    const m = word.match(re);
    if (!m || m.index === undefined || m.index < 2) continue;
    const infinitive = makeInf(word.slice(0, m.index));
    const base = analyzeRussianWord(infinitive);
    if (base && (base.kind === 'verb' || base.kind === 'verb-irregular')) {
      const reflInf = `${infinitive}ся`;
      return {
        ...base,
        lemma: reflInf,
        tables: reflexivizeRuTables(base.tables, infinitive, reflInf),
        notes: [`Forma reflexiva (-ся/-сь) de ${reflInf} (base ${infinitive}).`, ...base.notes],
      };
    }
  }

  // Neutros verbais/abstratos em -ие no gen. sg. ou nom./ac. pl. (-ия): искушения → искушение
  if (/(?:е|а|я|о|у|ь)ния$|тия$/.test(word) && word.length > 4) {
    const sg = `${word.slice(0, -1)}е`;
    const n = nounTables(sg);
    return {
      lemma: sg,
      kind: 'noun',
      stem: sg,
      conj: '—',
      tables: n.tables,
      notes: [`Forma flexionada (gen. sg. ou plural) de ${sg}.`, ...n.notes, `Gênero: ${n.gender}.`],
    };
  }
  const n = nounTables(word);
  return {
    lemma: word,
    kind: 'noun',
    stem: word,
    conj: '—',
    tables: n.tables,
    notes: [...n.notes, `Gênero: ${n.gender}.`],
  };
}

const isRuVerb = (k: string) => k === 'verb' || k === 'verb-irregular';

/** Índice forma→lema (шёл→идти, дал→дать, хочет→хотеть). */
const russianIdx = lazyLemmaIndex(Object.keys(FULL), (l) => analyzeRussianWord(l));
export const russianLemmaIndex = russianIdx;

export function russianLemmaOfForm(form: string): string[] {
  const surfaces = [form.toLowerCase()];
  return lemmaOfForm(russianIdx(), analyzeRussianWord, isRuVerb, surfaces);
}
