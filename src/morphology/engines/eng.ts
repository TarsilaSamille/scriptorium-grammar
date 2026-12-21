// Motor local de morfologia do inglês (offline-first).
// Verbo: 12 tempos (simple/continuous/perfect × past/present/future),
// imperativo, infinitivo/gerúndio/particípio + irregulares frequentes
// (be, have, do, go, say...). Substantivo: plural. Adjetivo: comparação.
// Pronomes pessoais. Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
import { detectProperNoun } from '../properNouns';
import type { MorphAnalyzeOptions } from '../adapters';
import {
  table,
  properNounTable,
  nounNumberTable,
  invariantResult,
  NOTE_PROPER,
  HEAD6,
  SEC_NOUN,
  SEC_VERB,
  type MorphTable,
} from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type EnglishKind =
  | 'verb'
  | 'verb-irregular'
  | 'modal'
  | 'adverb'
  | 'noun'
  | 'adjective'
  | 'pronoun'
  | 'proper'
  | 'preposition'
  | 'conjunction'
  | 'unknown';

export interface EnglishAnalysis {
  lemma: string;
  kind: EnglishKind;
  stem: string;
  conj: string;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlEn = (lemma: string): string => wiktionaryUrl(lemma, 'English');

export const ENGLISH_KIND_LABEL: Record<EnglishKind, string> = {
  verb: 'Verbo (regular)',
  'verb-irregular': 'Verbo irregular',
  modal: 'Verbo modal',
  adverb: 'Advérbio',
  noun: 'Substantivo',
  adjective: 'Adjetivo',
  pronoun: 'Pronome',
  proper: 'Nome próprio',
  preposition: 'Preposição',
  conjunction: 'Conjunção',
  unknown: '—',
};



// Phrasal verbs frequentes na Bíblia (partícula muda o sentido).
const PHRASAL: Record<string, string> = {
  'go on': 'continuar',
  'go out': 'sair',
  'come back': 'voltar',
  'come to': 'chegar a',
  'put on': 'vestir',
  'put off': 'adiar',
  'take off': 'tirar, decolar',
  'take up': 'assumir',
  'bring up': 'criar, mencionar',
  'look after': 'cuidar',
  'look for': 'procurar',
  'run into': 'encontrar por acaso',
  'give up': 'desistir',
  'break down': 'quebrar, ruir',
  'carry out': 'executar',
  'point out': 'apontar',
  'find out': 'descobrir',
  'figure out': 'entender',
  'turn to': 'recorrer a',
  'call on': 'visitar, invocar',
  'pass away': 'falecer',
  'grow up': 'crescer',
  'wake up': 'acordar',
  'fall down': 'cair',
  'cast out': 'expulsar',
  'gather together': 'reunir',
};

// infinitivo → [passado, particípio]
const IRREG: Record<string, [string, string]> = {
  be: ['was/were', 'been'],
  have: ['had', 'had'],
  do: ['did', 'done'],
  go: ['went', 'gone'],
  say: ['said', 'said'],
  make: ['made', 'made'],
  take: ['took', 'taken'],
  come: ['came', 'come'],
  see: ['saw', 'seen'],
  know: ['knew', 'known'],
  get: ['got', 'got/gotten'],
  give: ['gave', 'given'],
  find: ['found', 'found'],
  think: ['thought', 'thought'],
  tell: ['told', 'told'],
  become: ['became', 'become'],
  show: ['showed', 'shown'],
  shine: ['shone', 'shone'],
  bear: ['bore', 'born'],
  beget: ['begat/begot', 'begotten/begot'],
  leave: ['left', 'left'],
  feel: ['felt', 'felt'],
  bring: ['brought', 'brought'],
  begin: ['began', 'begun'],
  keep: ['kept', 'kept'],
  hold: ['held', 'held'],
  write: ['wrote', 'written'],
  stand: ['stood', 'stood'],
  hear: ['heard', 'heard'],
  let: ['let', 'let'],
  mean: ['meant', 'meant'],
  set: ['set', 'set'],
  meet: ['met', 'met'],
  run: ['ran', 'run'],
  pay: ['paid', 'paid'],
  sit: ['sat', 'sat'],
  speak: ['spoke', 'spoken'],
  lie: ['lay', 'lain'],
  lead: ['led', 'led'],
  read: ['read', 'read'],
  grow: ['grew', 'grown'],
  lose: ['lost', 'lost'],
  fall: ['fell', 'fallen'],
  send: ['sent', 'sent'],
  build: ['built', 'built'],
  understand: ['understood', 'understood'],
  draw: ['drew', 'drawn'],
  break: ['broke', 'broken'],
  spend: ['spent', 'spent'],
  cut: ['cut', 'cut'],
  rise: ['rose', 'risen'],
  drive: ['drove', 'driven'],
  buy: ['bought', 'bought'],
  wear: ['wore', 'worn'],
  choose: ['chose', 'chosen'],
  seek: ['sought', 'sought'],
  // ERR-130: irregulares que caíam no regular (*forgived).
  forgive: ['forgave', 'forgiven'],
  forbid: ['forbade', 'forbidden'],
  forsake: ['forsook', 'forsaken'],
  arise: ['arose', 'arisen'],
  awake: ['awoke', 'awoken'],
  beat: ['beat', 'beaten'],
  bend: ['bent', 'bent'],
  bind: ['bound', 'bound'],
  bite: ['bit', 'bitten'],
  bleed: ['bled', 'bled'],
  blow: ['blew', 'blown'],
  breed: ['bred', 'bred'],
  cast: ['cast', 'cast'],
  catch: ['caught', 'caught'],
  cling: ['clung', 'clung'],
  cost: ['cost', 'cost'],
  creep: ['crept', 'crept'],
  deal: ['dealt', 'dealt'],
  dig: ['dug', 'dug'],
  drink: ['drank', 'drunk'],
  dwell: ['dwelt', 'dwelt'],
  eat: ['ate', 'eaten'],
  feed: ['fed', 'fed'],
  fight: ['fought', 'fought'],
  flee: ['fled', 'fled'],
  fling: ['flung', 'flung'],
  fly: ['flew', 'flown'],
  forget: ['forgot', 'forgotten'],
  freeze: ['froze', 'frozen'],
  grind: ['ground', 'ground'],
  hang: ['hung', 'hung'],
  hide: ['hid', 'hidden'],
  hit: ['hit', 'hit'],
  hurt: ['hurt', 'hurt'],
  kneel: ['knelt', 'knelt'],
  lay: ['laid', 'laid'],
  lend: ['lent', 'lent'],
  put: ['put', 'put'],
  rend: ['rent', 'rent'],
  ride: ['rode', 'ridden'],
  ring: ['rang', 'rung'],
  sell: ['sold', 'sold'],
  shake: ['shook', 'shaken'],
  shed: ['shed', 'shed'],
  shoot: ['shot', 'shot'],
  shut: ['shut', 'shut'],
  sing: ['sang', 'sung'],
  sink: ['sank', 'sunk'],
  slay: ['slew', 'slain'],
  sleep: ['slept', 'slept'],
  smite: ['smote', 'smitten'],
  sow: ['sowed', 'sown'],
  spread: ['spread', 'spread'],
  spring: ['sprang', 'sprung'],
  steal: ['stole', 'stolen'],
  strike: ['struck', 'struck'],
  strive: ['strove', 'striven'],
  swear: ['swore', 'sworn'],
  sweep: ['swept', 'swept'],
  swim: ['swam', 'swum'],
  teach: ['taught', 'taught'],
  tear: ['tore', 'torn'],
  throw: ['threw', 'thrown'],
  tread: ['trod', 'trodden'],
  wake: ['woke', 'woken'],
  weep: ['wept', 'wept'],
  win: ['won', 'won'],
  withdraw: ['withdrew', 'withdrawn'],
  withhold: ['withheld', 'withheld'],
  withstand: ['withstood', 'withstood'],
};

// Verbos regulares frequentes na Bíblia (forma base sem marca: o reverso só
// acha flexionadas; sem esta lista "believe" caía em substantivo).
const BASE_VERBS = new Set([
  'believe',
  'love',
  'live',
  'walk',
  'talk',
  'look',
  'call',
  'ask',
  'answer',
  'want',
  'need',
  'like',
  'hope',
  'fear',
  'trust',
  'obey',
  'serve',
  'follow',
  'help',
  'work',
  'rest',
  'wait',
  'watch',
  'stay',
  'turn',
  'return',
  'open',
  'close',
  'wash',
  'clean',
  'kill',
  'cry',
  'try',
  'carry',
  'marry',
  'study',
  'pray',
  'play',
  'save',
  'move',
  'use',
  'change',
  'judge',
  'prove',
  'show',
  'plant',
  'sow',
  'reap',
  'gather',
  'cover',
  'remember',
  'honor',
  'bless',
  'curse',
  'praise',
  'thank',
  'worship',
  'sin',
  'repent',
  'fast',
  'feast',
  'dream',
  'sleep',
  'die',
  'cook',
  'bake',
  'wash',
  'anoint',
  'bury',
  'mourn',
  'laugh',
  'dance',
  'shout',
  'whisper',
  'knock',
  'enter',
  'listen',
  'belong',
  'endure',
  'suffer',
  'stumble',
  'tremble',
  'boast',
  'warn',
  'comfort',
  'comprehend',
]);

// Mapa gerado dos verbetes POS-tagged: born→bear, was→be, etc. Substitui a
// manutenção manual de listas de irregulares — basta o dicionário saber que a
// palavra é VERB e qual é a sua root.
import { verbLemma, verbLemmaVersion } from '../verbLemmas';

// Formas irregulares que não são infinitivo (made → make). Sem este mapa a
// forma "made" caía no fallback e perdia a conjugação completa.
const IRREG_SURFACE_BASE: Record<string, string> = {
  made: 'make',
  born: 'bear',
  borne: 'bear',
  begat: 'beget',
  begot: 'beget',
  begotten: 'beget',
  begets: 'beget',
  begetting: 'beget',
  shone: 'shine',
  bore: 'bear',
  went: 'go',
  gone: 'go',
  done: 'do',
  had: 'have',
  said: 'say',
  took: 'take',
  taken: 'take',
  came: 'come',
  saw: 'see',
  seen: 'see',
  knew: 'know',
  known: 'know',
  gave: 'give',
  given: 'give',
  found: 'find',
  thought: 'think',
  told: 'tell',
  became: 'become',
  shown: 'show',
  left: 'leave',
  felt: 'feel',
  brought: 'bring',
  began: 'begin',
  begun: 'begin',
  kept: 'keep',
  held: 'hold',
  wrote: 'write',
  written: 'write',
  stood: 'stand',
  heard: 'hear',
  meant: 'mean',
  met: 'meet',
  ran: 'run',
  paid: 'pay',
  sat: 'sit',
  spoke: 'speak',
  spoken: 'speak',
  led: 'lead',
  grew: 'grow',
  grown: 'grow',
  lost: 'lose',
  fell: 'fall',
  fallen: 'fall',
  sent: 'send',
  built: 'build',
  understood: 'understand',
  drew: 'draw',
  drawn: 'draw',
  broke: 'break',
  broken: 'break',
  spent: 'spend',
  rose: 'rise',
  risen: 'rise',
  drove: 'drive',
  driven: 'drive',
  bought: 'buy',
  wore: 'wear',
  worn: 'wear',
  chose: 'choose',
  chosen: 'choose',
  sought: 'seek',
};

// Só aceita o mapa gerado quando a root é um infinitivo que o motor conhece:
// evita que rótulos ruidosos do dicionário criem lemas inexistentes.
// O mapa pode ser injetado DEPOIS da avaliação do módulo (bundle Android/web),
// então o derivado é memoizado pela versão do store de verb-lemmas.
let irregSurfaceCache: { version: number; map: Record<string, string> } | undefined;
function irregularSurface(): Record<string, string> {
  const version = verbLemmaVersion();
  if (!irregSurfaceCache || irregSurfaceCache.version !== version) {
    const map: Record<string, string> = { ...IRREG_SURFACE_BASE };
    for (const [surface, root] of Object.entries(verbLemma('en') ?? {})) {
      if (IRREG[root] && !map[surface]) map[surface] = root;
    }
    irregSurfaceCache = { version, map };
  }
  return irregSurfaceCache.map;
}

// Substantivos conhecidos por entrada léxica (NÃO fallback): palavras que o
// motor deve classificar mesmo sem marca morfológica. Fora daqui, forma
// desconhecida permanece "não analisada" — nunca vira substantivo automático.
const KNOWN_NOUNS = new Set([
  'house', 'home', 'book', 'word', 'man', 'woman', 'child', 'city', 'town',
  'village', 'land', 'country', 'earth', 'field', 'ground', 'floor', 'road',
  'street', 'gate', 'door', 'wall', 'window', 'table', 'chair', 'bed', 'room',
  'temple', 'altar', 'throne', 'kingdom', 'people', 'nation', 'family', 'father',
  'mother', 'son', 'daughter', 'brother', 'sister', 'wife', 'husband', 'friend',
  'enemy', 'servant', 'master', 'shepherd', 'prophet', 'priest', 'king', 'queen',
  'disciple', 'crowd', 'multitude', 'number', 'day', 'night', 'morning',
  'evening', 'year', 'month', 'week', 'hour', 'time', 'season', 'bread', 'water',
  'wine', 'oil', 'milk', 'honey', 'food', 'meal', 'feast', 'cup', 'bowl', 'dish',
  'seed', 'fruit', 'tree', 'root', 'branch', 'leaf', 'flower', 'vineyard',
  'farm', 'crop', 'harvest', 'sheep', 'ox', 'cow', 'horse', 'camel', 'dog',
  'bird', 'fish', 'beast', 'animal', 'lion', 'bear', 'wolf', 'serpent',
  'snake', 'dove', 'eagle', 'fowl', 'stone', 'rock', 'sand', 'dust', 'clay',
  'iron', 'gold', 'silver', 'brass', 'wood', 'fire', 'flame', 'smoke', 'cloud',
  'wind', 'rain', 'snow', 'storm', 'thunder', 'lightning', 'sky', 'heaven',
  'star', 'sun', 'moon', 'mountain', 'hill', 'valley', 'river', 'stream',
  'sea', 'ocean', 'shore', 'island', 'desert', 'wilderness', 'garden',
  'body', 'head', 'face', 'eye', 'ear', 'mouth', 'lip', 'tongue', 'tooth',
  'neck', 'shoulder', 'arm', 'hand', 'finger', 'knee', 'leg', 'foot', 'bone',
  'skin', 'heart', 'mind', 'soul', 'name', 'voice', 'word', 'speech', 'song',
  'prayer', 'law', 'command', 'covenant', 'promise', 'truth', 'lie', 'sin',
  'debt', 'gift', 'treasure', 'money', 'coin', 'price', 'work', 'task',
  'burden', 'rest', 'peace', 'war', 'battle', 'sword', 'shield', 'bow',
  'arrow', 'spear', 'garment', 'cloak', 'shoe', 'belt', 'crown', 'ring',
  'light', 'darkness', 'shadow', 'glass', 'mirror', 'key', 'lock', 'chain',
  'condemnation', 'condemnations',
]);

// Substantivo comum também (God is love): verbo primeiro, com aviso.
const DUAL_NOUN_VERB = new Set([
  'love',
  'walk',
  'call',
  'answer',
  'work',
  'rest',
  'hope',
  'fear',
  'dream',
  'sleep',
  'sin',
  'fast',
  'feast',
  'end',
  'use',
  'change',
]);

const STRESSED_FINAL_DOUBLE = new Set([
  'begin',
  'beget',
  'prefer',
  'refer',
  'occur',
  'permit',
  'commit',
  'submit',
  'admit',
  'omit',
  'compel',
  'rebel',
  'forbid',
  'forget',
  'regret',
  'control',
  'patrol',
  'fulfil',
  'equip',
]);

function countEnglishSyllables(word: string): number {
  const low = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!low) return 0;
  const groups = low.match(/[aeiouy]+/g);
  return groups ? groups.length : 1;
}

/**
 * Regra fonológica de dobramento da consoante final antes de -ed/-ing/-er/-est:
 * só dobra em monossílabos CVC (exceto w/x/y e dígrafos vocálicos ee/oo/ea/ou/ai/ie)
 * ou em dissílabos oxítonos conhecidos (begin → beginning, omit → omitted).
 * Dissílabos paroxítonos como `open` e `listen` NUNCA dobram (opened / listened).
 */
export function shouldDoubleFinalConsonant(base: string): boolean {
  const low = base.toLowerCase();
  if (low.length < 2) return false;
  if (/(ee|oo|ea|ou|ai|ie|ei|oa|au|oi|ui)[bcdfgjklmnpqrstvz]$/.test(low)) return false;
  if (!/[bcdfghjklmnpqrstvwxz][aeiou][bcdfgjklmnpqrstvz]$/.test(low)) return false;
  if (/(ll|ss|zz|[wxy])$/.test(low)) return false;
  if (STRESSED_FINAL_DOUBLE.has(low)) return true;
  return countEnglishSyllables(low) === 1;
}

function kjvEthOf(base: string): string {
  const low = base.toLowerCase();
  if (low === 'have') return 'hath';
  if (low === 'do') return 'doth';
  if (low === 'say') return 'saith';
  if (low === 'be') return 'is';
  if (low.endsWith('e')) return `${base}th`;
  if (/[^aeiou]y$/.test(low)) return `${base.slice(0, -1)}ieth`;
  // ERR-154: KJV dobra a consoante como em -ing (runneth, begetteth, sitteth).
  if (shouldDoubleFinalConsonant(base)) return `${base}${base.slice(-1)}eth`;
  return `${base}eth`;
}

function thirdSg(base: string): string {
  if (base.endsWith('zz')) return `${base}es`;
  if (base.endsWith('z')) return `${base}zes`;
  if (/(s|ch|sh|x|o)$/.test(base)) return base + 'es';
  if (/[^aeiou]y$/.test(base)) return base.slice(0, -1) + 'ies';
  return base + 's';
}

function pastOf(base: string): string {
  if (base.endsWith('e')) return base + 'd';
  if (/[^aeiou]y$/.test(base)) return base.slice(0, -1) + 'ied';
  if (shouldDoubleFinalConsonant(base)) return base + base.slice(-1) + 'ed';
  return base + 'ed';
}

function ingOf(base: string): string {
  if (base.endsWith('ie')) return base.slice(0, -2) + 'ying';
  if (base.endsWith('e') && base !== 'be') return base.slice(0, -1) + 'ing';
  if (shouldDoubleFinalConsonant(base)) return base + base.slice(-1) + 'ing';
  return base + 'ing';
}

// ---- Early Modern English (texto padrão da Bíblia: KJV) --------------------
// O analisador tratava -eth/-est como sufixo nominal e inventava "shineths".
// Aqui as formas arcaicas são lematizadas antes de qualquer heurística de
// substantivo, e os pronomes antigos entram na tabela ao lado dos modernos.
const KJV_ETH: Record<string, string> = {
  hath: 'have',
  doth: 'do',
  saith: 'say',
  shineth: 'shine',
  maketh: 'make',
  cometh: 'come',
  goeth: 'go',
  sayeth: 'say',
  believeth: 'believe',
  receiveth: 'receive',
  speaketh: 'speak',
  teacheth: 'teach',
  gathereth: 'gather',
  dwellleth: 'dwell',
  dwelleth: 'dwell',
  loveth: 'love',
  feareth: 'fear',
  hopeth: 'hope',
  calleth: 'call',
  asketh: 'ask',
  seeketh: 'seek',
  knocketh: 'knock',
  abideth: 'abide',
  blessed: 'bless',
};

const KJV_IRREGULAR: Record<string, string> = {
  art: 'be',
  wast: 'be',
  wert: 'be',
  were: 'be',
  hast: 'have',
  hadst: 'have',
  didst: 'do',
  spake: 'speak',
  brake: 'break',
  came: 'come',
  saw: 'see',
  knew: 'know',
  gave: 'give',
  took: 'take',
  wrote: 'write',
  rose: 'rise',
};

const KJV_PRONOUNS = new Set([
  'thou',
  'thee',
  'thy',
  'thine',
  'ye',
  'hast',
  'thyself',
]);

const MODALS = new Set([
  'can',
  'could',
  'may',
  'might',
  'must',
  'shall',
  'should',
  'will',
  'would',
  'ought',
]);

const ADVERBS = new Set([
  'not', 'very', 'too', 'also', 'now', 'then', 'today', 'always', 'never', 'often',
  'here', 'there', 'whence', 'thence', 'hence', 'whither', 'thither', 'hither',
  'carnally', 'perhaps',
]);

// Palavras invariáveis que terminam em -s sem ser 3ª pessoa nem plural: sem
// esta guarda a regra do -s inventava verbos ("this" → "thi", "always" → "alway").
const INVARIANT_FINAL_S = new Set(['this', 'always', 'perhaps']);

// Adjetivos básicos que caíam no fallback de substantivo ("true" → "trues") ou "Sem classe" ("wise").
const ADJECTIVES = new Set([
  'true',
  'good',
  'bad',
  'great',
  'small',
  'little',
  'old',
  'new',
  'young',
  'high',
  'low',
  'long',
  'short',
  'holy',
  'righteous',
  'wicked',
  'eternal',
  'living',
  'dead',
  'first',
  'last',
  'full',
  'empty',
  'blind',
  'deaf',
  'dumb',
  'lame',
  'sick',
  'whole',
  'clean',
  'unclean',
  'faithful',
  'merciful',
  'gracious',
  'wise',
  'foolish',
  'mighty',
  'humble',
  'pure',
  'worthy',
  'unworthy',
  'blessed',
  'cursed',
  'strong',
  'weak',
  'rich',
  'poor',
  'dark',
  'bright',
  'heavy',
  'deep',
  'wide',
  'narrow',
  'false',
  'evil',
  'just',
  'unjust',
  'glad',
  'sad',
  'angry',
  'afraid',
  'ashamed',
  'guilty',
  'innocent',
  'free',
  'naked',
  'hungry',
  'thirsty',
  'weary',
  'safe',
  'sweet',
  'bitter',
  'dry',
  'wet',
  'hot',
  'cold',
  'white',
  'black',
  'red',
  'golden',
  'meek',
  'gentle',
  'kind',
  'proud',
  'lowly',
  'bold',
  'straight',
  'crooked',
  'almighty',
  'everlasting',
  'alive',
  'silent',
  'secret',
  'open',
]);

const IRREG_PLURAL_TO_SINGULAR: Record<string, string> = {
  // ERR-76: plurais regulares que o sequestro verbal impedia de lematizar.
  waters: 'water',
  stars: 'star',
  men: 'man',
  women: 'woman',
  children: 'child',
  feet: 'foot',
  teeth: 'tooth',
  brethren: 'brother',
  oxen: 'ox',
  mice: 'mouse',
  geese: 'goose',
  wives: 'wife',
  lives: 'life',
  loaves: 'loaf',
  wolves: 'wolf',
  thieves: 'thief',
  calves: 'calf',
  knives: 'knife',
  leaves: 'leaf',
  selves: 'self',
  sheaves: 'sheaf',
  halves: 'half',
};

function modalTables(word: string): MorphTable[] {
  const past =
    word === 'may'
      ? 'might'
      : word === 'can'
        ? 'could'
        : word === 'shall'
          ? 'should'
          : word === 'will'
            ? 'would'
            : '—';
  return [
    table(
      `Verbo modal — ${word}`,
      ['categoria', 'forma'],
      [
        ['presente', word],
        ['passado', past],
        ['infinitivo', '— (modal defectivo: sem infinitivo próprio)'],
        ['negação', `${word} not`],
      ],
      'Modal exprime possibilidade, permissão, obrigação ou capacidade. Não toma -s na 3ª pessoa, não tem infinitivo com to e é seguido de verbo base.',
      SEC_VERB,
    ),
  ];
}

function adverbBaseOf(word: string): string | null {
  const low = word.toLowerCase();
  if (low === 'truly') return 'true';
  if (low === 'wholly') return 'whole';
  if (low === 'duly') return 'due';
  if (low.endsWith('ily') && low.length > 4) return `${low.slice(0, -3)}y`;
  if (low.endsWith('ically') && low.length > 7) return low.slice(0, -4);
  if ((low.endsWith('ably') || low.endsWith('ibly')) && low.length > 5) {
    return `${low.slice(0, -1)}e`;
  }
  if (low.endsWith('ly') && low.length > 4) return low.slice(0, -2);
  return null;
}

function adverbTables(word: string): MorphTable[] {
  const base = adverbBaseOf(word);
  return [
    table(
      `Advérbio — ${word}`,
      ['forma', 'função', 'exemplo'],
      [
        [
          word,
          word === 'not' ? 'negação' : 'modificador',
          word === 'not'
            ? 'he that believeth not — quem não crê'
            : base
              ? `${word} (derivado de ${base})`
              : word,
        ],
      ],
      'Advérbio: modifica verbo, adjetivo ou outro advérbio. Não flexiona.',
      'Advérbio',
    ),
  ];
}

function unanalyzedTable(word: string): MorphTable[] {
  return [
    table(
      'Forma não analisada',
      ['forma', 'situação'],
      [['' + word, 'sem classificação segura no léxico local — não gerar plural']],
      'Forma fora do léxico: nenhuma flexão foi inferida. Consulte o contexto do versículo.',
      'Sem classe',
    ),
  ];
}

function kjvPronounTables(): MorphTable[] {
  return [
    table(
      'Pronomes — inglês moderno e KJV',
      ['pessoa', 'sujeito', 'objeto', 'possessivo', 'KJV'],
      [
        ['1ª sg', 'I', 'me', 'my / mine', ''],
        ['2ª sg', 'you', 'you', 'your / yours', 'thou / thee / thy / thine'],
        ['3ª sg', 'he / she / it', 'him / her / it', 'his / her / its', ''],
        ['1ª pl', 'we', 'us', 'our / ours', ''],
        ['2ª pl', 'you', 'you', 'your / yours', 'ye'],
        ['3ª pl', 'they', 'them', 'their / theirs', ''],
      ],
      'Na KJV, thou é sujeito, thee objeto, thy possesivo antes do nome, thine predicativo; ye é o sujeito do plural.',
      'Pronome',
    ),
  ];
}

function analyzeKjv(word: string): EnglishAnalysis | null {
  if (KJV_ETH[word]) {
    const lemma = KJV_ETH[word];
    const [past, part] = IRREG[lemma] ?? [pastOf(lemma), pastOf(lemma)];
    return {
      lemma,
      kind: IRREG[lemma] ? 'verb-irregular' : 'verb',
      stem: lemma,
      conj: '—',
      tables: verbTables(lemma, lemma, past, part, !!IRREG[lemma]),
      notes: [`Forma da KJV: ${word} = ${lemma} (3ª pessoa do singular, desinência -eth).`],
    };
  }
  if (KJV_IRREGULAR[word] && KJV_IRREGULAR[word] !== word) {
    const lemma = KJV_IRREGULAR[word];
    if (lemma === 'be') {
      return {
        lemma: 'be',
        kind: 'verb-irregular',
        stem: 'be',
        conj: '—',
        tables: beTables(),
        notes: [`Forma arcaica da KJV: ${word} = be.`],
      };
    }
    const [past, part] = IRREG[lemma] ?? [pastOf(lemma), pastOf(lemma)];
    return {
      lemma,
      kind: 'verb-irregular',
      stem: lemma,
      conj: '—',
      tables: verbTables(lemma, lemma, past, part, true),
      notes: [`Forma arcaica da KJV: ${word} = ${lemma}.`],
    };
  }
  if (KJV_PRONOUNS.has(word)) {
    return {
      lemma: word,
      kind: 'pronoun',
      stem: word,
      conj: '—',
      tables: kjvPronounTables(),
      notes: ['Pronome arcaico da KJV.'],
    };
  }
  // -eth/-est produtivo: shine→shineth, believe→believeth, know→knowest.
  const kjvM = word.match(/^(.*?)(eth|est)$/);
  if (kjvM && word.length > 4 && kjvM[1].length >= 3) {
    const st = kjvM[1];
    for (const c of [st, st + 'e']) {
      if (IRREG[c] || BASE_VERBS.has(c) || ADJECTIVES.has(c)) {
        const [past, part] = IRREG[c] ?? [pastOf(c), pastOf(c)];
        return {
          lemma: c,
          kind: IRREG[c] ? 'verb-irregular' : 'verb',
          stem: c,
          conj: '—',
          tables: verbTables(c, c, past, part, !!IRREG[c]),
          notes: [
            `Forma da KJV: ${word} = ${c} (desinência arcaica -${kjvM[2]}).`,
          ],
        };
      }
    }
  }
  return null;
}

function beTables(): MorphTable[] {
  return [
    table(
      'Presente — be',
      HEAD6,
      [['ativo', 'am', 'art / are', 'is', 'are', 'are', 'are']],
      undefined,
      SEC_VERB,
    ),
    table(
      'Passado — be',
      HEAD6,
      [['ativo', 'was', 'wast / were', 'was', 'were', 'were', 'were']],
      undefined,
      SEC_VERB,
    ),
    table(
      'Tradução — be',
      ['pessoa', 'inglês', 'português'],
      [
        ['1ª sg', 'I am', 'eu sou'],
        ['2ª sg', 'thou art / you are', 'tu és / você é'],
        ['3ª sg', 'he is', 'ele é'],
        ['1ª pl', 'we are', 'nós somos'],
        ['2ª pl', 'ye/you are', 'vós/vocês sois/são'],
        ['3ª pl', 'they are', 'eles são'],
      ],
      'A 2ª pessoa do singular é "és" (thou art / you are), não "são".',
      SEC_VERB,
    ),
    table(
      'Formas nominais — be',
      ['categoria', 'forma'],
      [
        ['infinitivo', 'be'],
        ['gerúndio', 'being'],
        ['particípio', 'been'],
      ],
      'Auxiliar de continuous (is coming) e passiva (was written).',
      SEC_VERB,
    ),
  ];
}

function verbTables(
  display: string,
  base: string,
  past: string,
  part: string,
  irreg: boolean,
): MorphTable[] {
  const s3 = display === 'be' ? 'is' : thirdSg(base);
  const ing = display === 'be' ? 'being' : ingOf(base);
  const presS = ['', '', '', '', '', ''].map((_, i) => (i === 2 ? s3 : base));
  const pastS = ['', '', '', '', '', ''].map(() => past);
  const presCont = ['', '', '', '', '', ''].map(
    (_, i) => `${i === 0 ? 'am' : i === 2 ? 'is' : 'are'} ${ing}`,
  );
  const pastCont = ['', '', '', '', '', ''].map(
    (_, i) => `${i === 0 || i === 2 ? 'was' : 'were'} ${ing}`,
  );
  const presPerf = ['', '', '', '', '', ''].map((_, i) => `${i === 2 ? 'has' : 'have'} ${part}`);
  const pastPerf = ['', '', '', '', '', ''].map(() => `had ${part}`);
  const futPerf = ['', '', '', '', '', ''].map(() => `will have ${part}`);
  return [
    table(
      `Simple present / past — ${display}`,
      ['tempo', ...HEAD6.slice(1)],
      [
        ['presente', ...presS],
        ['passado', ...pastS],
      ],
      undefined,
      SEC_VERB,
    ),
    table(
      `Continuous — ${display}`,
      ['tempo', ...HEAD6.slice(1)],
      [
        ['pres. cont.', ...presCont],
        ['pass. cont.', ...pastCont],
      ],
      undefined,
      SEC_VERB,
    ),
    table(
      `Perfect — ${display}`,
      ['tempo', ...HEAD6.slice(1)],
      [
        ['pres. perf.', ...presPerf],
        ['pass. perf.', ...pastPerf],
        ['fut. perf.', ...futPerf],
      ],
      undefined,
      SEC_VERB,
    ),
    table(
      `Futuro · imperativo · nominais — ${display}`,
      ['categoria', 'forma'],
      [
        ['futuro', `will ${base} / going to ${base}`],
        ['imperativo', base],
        ['infinitivo', `to ${base}`],
        ['gerúndio', ing],
        ['particípio passado', part],
        ['3ª sg', s3],
        ['3ª sg (KJV)', kjvEthOf(base)],
      ],
      irreg ? 'Verbo irregular (passado/particípio próprios).' : 'Verbo regular (-ed, -ing).',
      SEC_VERB,
    ),
  ];
}

function nounTables(word: string): { tables: MorphTable[]; notes: string[] } {
  const low = word.toLowerCase();
  let plural = word + 's';
  if (/(s|x|z|ch|sh)$/.test(low)) plural = word + 'es';
  else if (/[^aeiou]y$/.test(low)) plural = word.slice(0, -1) + 'ies';
  else if (
    /(fe?)$/.test(low) &&
    ['knife', 'wife', 'life', 'leaf', 'loaf', 'thief', 'wolf', 'calf', 'half', 'shelf'].includes(
      low,
    )
  ) {
    plural = word.replace(/fe?$/, 'ves');
  } else if (low === 'man') plural = 'men';
  else if (low === 'woman') plural = 'women';
  else if (low === 'child') plural = 'children';
  else if (low === 'foot') plural = 'feet';
  else if (low === 'tooth') plural = 'teeth';
  else if (low === 'mouse') plural = 'mice';
  else if (low === 'ox') plural = 'oxen';
  return {
    tables: [
      nounNumberTable({
        word,
        plural,
        note: undefined,
        section: SEC_NOUN,
      }),
    ],
    notes: ['Plural: +s; -s/-x/-ch/-sh + -es; consoante+y → -ies; f→-ves (knife→knives).'],
  };
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  const irr: Record<string, [string, string]> = {
    good: ['better', 'best'],
    bad: ['worse', 'worst'],
    far: ['farther', 'farthest'],
    little: ['less', 'least'],
    much: ['more', 'most'],
    many: ['more', 'most'],
  };
  let comp: string;
  let sup: string;
  if (irr[low]) {
    // Irregulares (good/bad/far/little/much/many) têm forma sintética própria:
    // NUNCA aceitam o analítico *more good / *the most good.
    [comp, sup] = irr[low];
  } else if (low.endsWith('e')) {
    comp = word + 'r';
    sup = word + 'st';
  } else if (/[^aeiou]y$/.test(low)) {
    comp = word.slice(0, -1) + 'ier';
    sup = word.slice(0, -1) + 'iest';
  } else if (shouldDoubleFinalConsonant(low)) {
    comp = word + word.slice(-1) + 'er';
    sup = word + word.slice(-1) + 'est';
  } else {
    comp = word + 'er';
    sup = word + 'est';
  }
  return [
    table(
      `Adjetivo — ${word}`,
      ['grau', 'forma'],
      [
        ['positivo', word],
        ['comparativo', irr[low] ? comp : `${comp} / more ${word}`],
        ['superlativo', irr[low] ? `the ${sup}` : `the ${sup} / the most ${word}`],
      ],
      irr[low]
        ? 'Comparativo e superlativo irregulares: memorizar as formas.'
        : 'Monossílabos e dissílabos curtos: -er/-est; polissílabos: more/most.',
      'Adjetivo',
    ),
  ];
}

const PRONOUNS = ['I', 'you', 'he/she/it', 'we', 'you', 'they'];

function pronounTables(word: string): MorphTable[] {
  void word;
  return [
    table(
      'Pronomes pessoais',
      ['', 'sujeito', 'objeto', 'possessivo adj.', 'possessivo pron.', 'reflexivo'],
      [
        ['1ª sg', 'I', 'me', 'my', 'mine', 'myself'],
        ['2ª sg', 'you', 'you', 'your', 'yours', 'yourself'],
        [
          '3ª sg',
          'he/she/it',
          'him/her/it',
          'his/her/its',
          'his/hers/its',
          'himself/herself/itself',
        ],
        ['1ª pl', 'we', 'us', 'our', 'ours', 'ourselves'],
        ['2ª pl', 'you', 'you', 'your', 'yours', 'yourselves'],
        ['3ª pl', 'they', 'them', 'their', 'theirs', 'themselves'],
      ],
      undefined,
      'Pronome',
    ),
    table(
      'Demonstrativos · interrogativos',
      ['tipo', 'formas'],
      [
        ['demonstrativo', 'this/these (perto), that/those (longe)'],
        ['interrogativo', 'who, whom, whose, what, which'],
        ['relativo', 'who, which, that, whose'],
      ],
      undefined,
      'Pronome',
    ),
  ];
}

export function englishLemmaOfForm(form: string): string[] {
  const low = form.trim().toLowerCase();
  if (!low) return [];
  const out: string[] = [];
  const push = (l?: string) => {
    if (l && !out.includes(l)) out.push(l);
  };
  push(irregularSurface()[low]);
  push(KJV_ETH[low]);
  push(KJV_IRREGULAR[low]);
  const kjvM = low.match(/^(.*?)(eth|est)$/);
  if (kjvM && low.length > 4 && kjvM[1].length >= 3) {
    const st = kjvM[1];
    for (const c of [st + 'e', st]) {
      if (IRREG[c] || BASE_VERBS.has(c) || verbLemma('en')?.[low] === c) push(c);
    }
  }
  push(verbLemma('en')?.[low]);
  return out;
}

const EN_VES_PLURALS: Record<string, string> = {
  knives: 'knife', wives: 'wife', lives: 'life', wolves: 'wolf', leaves: 'leaf',
  loaves: 'loaf', thieves: 'thief', sheaves: 'sheaf', calves: 'calf', halves: 'half',
  selves: 'self', shelves: 'shelf',
};
const EN_IRREG_DEGREE: Record<string, string> = {
  better: 'good', best: 'good', worse: 'bad', worst: 'bad',
};

export function analyzeEnglishWord(input: string, opts?: MorphAnalyzeOptions): EnglishAnalysis | null {
  const word = input.trim().toLowerCase();
  if (!word) return null;
  if (word.includes(';')) {
    const first = word.split(';')[0]?.trim();
    if (first) return analyzeEnglishWord(first, opts);
  }
  const posHint = opts?.posHint ?? null;
    const KJV_ARCHAIC_MAP: Record<string, { lemma: string; note: string }> = {
    wrought: { lemma: 'work', note: 'Passado/particípio arcaico (KJV) de work (“operou, fez”).' },
    slew: { lemma: 'slay', note: 'Passado irregular de slay (“matou”).' },
    smote: { lemma: 'smite', note: 'Passado irregular de smite (“feriu, golpeou”).' },
    forsook: { lemma: 'forsake', note: 'Passado irregular de forsake (“abandonou”).' },
    beheld: { lemma: 'behold', note: 'Passado/particípio irregular de behold (“contemplou, viu”).' },
    spake: { lemma: 'speak', note: 'Passado arcaico (KJV) de speak (“falou”).' },
    brake: { lemma: 'break', note: 'Passado arcaico (KJV) de break (“quebrou, partiu”).' },
    begat: { lemma: 'beget', note: 'Passado arcaico (KJV) de beget (“gerou”).' },
    clave: { lemma: 'cleave', note: 'Passado arcaico (KJV) de cleave (“apegou-se / fendeu”).' },
    gat: { lemma: 'get', note: 'Passado arcaico (KJV) de get (“obteve”).' },
    sware: { lemma: 'swear', note: 'Passado arcaico (KJV) de swear (“jurou”).' },
    drave: { lemma: 'drive', note: 'Passado arcaico (KJV) de drive (“expulsou, conduziu”).' },
    shalt: { lemma: 'shall', note: '2ª sg. arcaica (thou shalt) do modal shall.' },
    wilt: { lemma: 'will', note: '2ª sg. arcaica (thou wilt) do modal will.' },
    wouldest: { lemma: 'will', note: '2ª sg. arcaica (thou wouldest) de will/would.' },
    shouldest: { lemma: 'shall', note: '2ª sg. arcaica (thou shouldest) de shall/should.' },
    couldest: { lemma: 'can', note: '2ª sg. arcaica (thou couldest) de can/could.' },
    mightest: { lemma: 'may', note: '2ª sg. arcaica (thou mightest) de may/might.' },
    doeth: { lemma: 'do', note: '3ª sg. arcaica (KJV) de do (“faz”).' },
    dost: { lemma: 'do', note: '2ª sg. arcaica (thou dost) de do (“fazes”).' },
    shew: { lemma: 'show', note: 'Grafia arcaica (KJV) de show (“mostrar”).' },
    shewed: { lemma: 'show', note: 'Passado arcaico (KJV) de show (“mostrou”).' },
    sheweth: { lemma: 'show', note: '3ª sg. arcaica (KJV) de show (“mostra”).' },
    sworn: { lemma: 'swear', note: 'Particípio passado irregular de swear (“jurado”).' },
    torn: { lemma: 'tear', note: 'Particípio passado irregular de tear (“rasgado”).' },
    worn: { lemma: 'wear', note: 'Particípio passado irregular de wear (“gasto, usado”).' },
    borne: { lemma: 'bear', note: 'Particípio passado irregular de bear (“carregado, suportado”).' },
    hewn: { lemma: 'hew', note: 'Particípio passado irregular de hew (“talhado, cortado”).' },
    slain: { lemma: 'slay', note: 'Particípio passado irregular de slay (“morto”).' },
    smitten: { lemma: 'smite', note: 'Particípio passado irregular de smite (“ferido”).' },
    forsaken: { lemma: 'forsake', note: 'Particípio passado irregular de forsake (“abandonado”).' },
    begotten: { lemma: 'beget', note: 'Particípio passado irregular de beget (“gerado”).' },
    fled: { lemma: 'flee', note: 'Passado/particípio irregular de flee (“fugiu, fugido”).' },
    forgiven: { lemma: 'forgive', note: 'Particípio passado irregular de forgive (“perdoado”).' },
    forgave: { lemma: 'forgive', note: 'Passado irregular de forgive (“perdoou”).' },
    hidden: { lemma: 'hide', note: 'Particípio passado irregular de hide (“escondido, oculto”).' },
    hid: { lemma: 'hide', note: 'Passado irregular de hide (“escondeu”).' },
    trod: { lemma: 'tread', note: 'Passado irregular de tread (“pisou”).' },
    trodden: { lemma: 'tread', note: 'Particípio passado irregular de tread (“pisado”).' },
    dwelt: { lemma: 'dwell', note: 'Passado/particípio irregular de dwell (“habitou, morou”).' },
    wept: { lemma: 'weep', note: 'Passado/particípio irregular de weep (“chorou”).' },
    slept: { lemma: 'sleep', note: 'Passado/particípio irregular de sleep (“dormiu”).' },
    kept: { lemma: 'keep', note: 'Passado/particípio irregular de keep (“guardou”).' },
    crept: { lemma: 'creep', note: 'Passado/particípio irregular de creep (“rastejou”).' },
    swept: { lemma: 'sweep', note: 'Passado/particípio irregular de sweep (“varreu”).' },
    knelt: { lemma: 'kneel', note: 'Passado/particípio irregular de kneel (“ajoelhou-se”).' },
    leapt: { lemma: 'leap', note: 'Passado/particípio irregular de leap (“saltou”).' },
    clad: { lemma: 'clothe', note: 'Passado/particípio arcaico de clothe (“vestido”).' },
    shod: { lemma: 'shoe', note: 'Passado/particípio irregular de shoe (“calçado”).' },
  };
  if (KJV_ARCHAIC_MAP[word]) {
    const info = KJV_ARCHAIC_MAP[word];
    const base = info.lemma !== word ? analyzeEnglishWord(info.lemma, { posHint: 'verb' }) : null;
    if (base && base.kind !== 'unknown') {
      return { ...base, notes: [info.note, ...base.notes] };
    }
    return {
      lemma: info.lemma,
      kind: 'verb-irregular',
      stem: info.lemma,
      conj: 'irregular',
      tables: [
        table(
          `Forma arcaica (KJV) — ${word} (${info.lemma})`,
          ['forma', 'lema', 'uso'],
          [[word, info.lemma, info.note]],
          info.note,
          'Verbo',
        ),
      ],
      notes: [info.note],
    };
  }
  if (!posHint && word.length >= 5 && (word.endsWith('est') || word.endsWith('st'))) {
    const cands = word.endsWith('est')
      ? [word.slice(0, -3), word.slice(0, -2)]
      : [word.slice(0, -2), word.slice(0, -1)];
    for (const c of cands) {
      if (c.length >= 3 && c !== word) {
        const base = analyzeEnglishWord(c, { posHint: 'verb' });
        if (base && base.kind === 'verb-irregular') {
          return {
            ...base,
            notes: [`“${word}” é 2ª pessoa singular arcaica (KJV) de ${base.lemma}.`, ...base.notes],
          };
        }
      }
    }
  }
  const EN_CORE_EXTRA: Record<string, { kind: 'noun' | 'verb' | 'adjective' | 'adverb' | 'proper'; plural?: string; gloss: string }> = {
    god: { kind: 'noun', plural: 'gods', gloss: 'Deus; deus' },
    hebrew: { kind: 'proper', gloss: 'hebraico; hebreu' },
    heb: { kind: 'proper', gloss: 'hebraico (código)' },
    form: { kind: 'noun', plural: 'forms', gloss: 'forma' },
    void: { kind: 'adjective', gloss: 'vazio; informe' },
    spirit: { kind: 'noun', plural: 'spirits', gloss: 'espírito; sopro' },
    firmament: { kind: 'noun', plural: 'firmaments', gloss: 'firmamento; expansão' },
    midst: { kind: 'noun', plural: 'midst', gloss: 'meio; centro' },
    expansion: { kind: 'noun', plural: 'expansions', gloss: 'expansão; firmamento' },
    place: { kind: 'noun', plural: 'places', gloss: 'lugar' },
    grass: { kind: 'noun', plural: 'grasses', gloss: 'relva; erva' },
    herb: { kind: 'noun', plural: 'herbs', gloss: 'erva; planta' },
    sign: { kind: 'noun', plural: 'signs', gloss: 'sinal' },
    rule: { kind: 'verb', gloss: 'governar; reger' },
    divide: { kind: 'verb', gloss: 'dividir; separar' },
    appear: { kind: 'verb', gloss: 'aparecer; surgir' },
    yield: { kind: 'verb', gloss: 'produzir; dar fruto' },
    tender: { kind: 'adjective', gloss: 'tenro; macio' },
    greater: { kind: 'adjective', gloss: 'maior (comparativo de great)' },
    less: { kind: 'adjective', gloss: 'menor; menos (comparativo de little)' },
    lesser: { kind: 'adjective', gloss: 'menor (comparativo arcaico)' },
    even: { kind: 'adverb', gloss: 'até mesmo; ainda' },
    so: { kind: 'adverb', gloss: 'assim; portanto' },
    together: { kind: 'adverb', gloss: 'junto; juntamente' },
    forth: { kind: 'adverb', gloss: 'adiante; para fora' },
    etc: { kind: 'adverb', gloss: 'etc. (abreviação)' },
  };
  if (!posHint && EN_CORE_EXTRA[word]) {
    const info = EN_CORE_EXTRA[word];
    if (info.kind === 'verb') {
      const v = analyzeEnglishWord(word, { posHint: 'verb' });
      if (v && v.kind !== 'unknown') return v;
    }
    if (info.kind === 'adjective') {
      const a = analyzeEnglishWord(word, { posHint: 'adjective' });
      if (a && a.kind !== 'unknown') return a;
    }
    if (info.kind === 'noun') {
      return {
        lemma: word,
        kind: 'noun',
        stem: word,
        conj: '—',
        tables: [table(`Substantivo — ${word}`, ['número', 'forma'], [['singular', word], ['plural', info.plural ?? `${word}s`]], info.gloss, SEC_NOUN)],
        notes: [info.gloss],
      };
    }
    return {
      lemma: word,
      kind: info.kind,
      stem: word,
      conj: '—',
      tables: [table(`${info.kind === 'proper' ? 'Nome próprio' : 'Advérbio'} — ${word}`, ['forma', 'valor'], [[word, info.gloss]], info.gloss, info.kind === 'proper' ? 'Nome próprio' : 'Advérbio')],
      notes: [info.gloss],
    };
  }
  if (!posHint && EN_VES_PLURALS[word]) {
    const _sg = EN_VES_PLURALS[word];
    return {
      lemma: _sg,
      kind: 'noun',
      stem: _sg,
      conj: '—',
      tables: [
        table(
          `Substantivo (plural irregular) — ${_sg}`,
          ['número', 'forma'],
          [
            ['singular', _sg],
            ['plural', word],
          ],
          `Plural irregular em -ves: ${_sg} → ${word}.`,
          SEC_NOUN,
        ),
      ],
      notes: [`“${word}” é o plural irregular de ${_sg}.`],
    };
  }
  if (!posHint && EN_IRREG_DEGREE[word]) {
    const _base = analyzeEnglishWord(EN_IRREG_DEGREE[word], { posHint: 'adjective' });
    if (_base) return { ..._base, notes: [`Grau irregular de ${EN_IRREG_DEGREE[word]}.`, ..._base.notes] };
  }
  // Nome próprio (Bethlehem = casa do pão, God): invariável, sem plural -s.
  // Sem gloss aqui: o gate universal completa no idioma do site.
  const proper = detectProperNoun(word);
  if (proper || posHint === 'proper') {
    const display = proper?.display ?? (opts?.surface || input.trim());
    const meaning = proper?.pt ?? display;
    return {
      lemma: display,
      kind: 'proper',
      stem: display,
      conj: '—',
      tables: [
        properNounTable({
          display,
          meaning,
          flexion: 'invariável',
          note: 'Nome próprio: sem plural nem conjugação.',
          section: 'Nome próprio',
        }),
      ],
      notes: [NOTE_PROPER],
    };
  }
  // Lema verbal do dicionário (forma → infinitivo): "created" tem verbete
  // create, mas a regra -ed reconstruía *creat. Consultar o mapa ANTES das
  // heurísticas garante o mesmo lema que o popup já usava via reverse.
  // O mapa local cobre o caso mesmo quando o host ainda não injetou o JSON
  // (bundle Android/primeiro render): o paradigma é o de create, não *creat.
  const EN_LOCAL_LEMMA: Record<string, string> = {
    created: 'create',
    createth: 'create',
  };
  const dictLemma = EN_LOCAL_LEMMA[word] ?? verbLemma('en')?.[word];
  const dictStemOk =
    dictLemma && dictLemma.length >= 3 && word.startsWith(dictLemma.slice(0, -1));
  if (dictStemOk) {
    const base = analyzeEnglishWord(dictLemma, opts);
    if (base && /verb/.test(base.kind)) {
      return {
        ...base,
        notes: [`Forma flexionada de ${dictLemma} (verbete do dicionário).`, ...base.notes],
      };
    }
  }
  // KJV: -eth/-est, pronomes e irregulares arcaicos antes de qualquer
  // heurística de substantivo (shineth não pode virar "shineths").
  const kjv = analyzeKjv(word);
  if (kjv) return kjv;
  // Phrasal verb (go on, put off…): o sentido está na partícula.
  if (word.includes(' ')) {
    const phr = PHRASAL[word];
    if (phr) {
      const head = word.split(' ')[0];
      const [past, part] = IRREG[head] ?? [pastOf(head), pastOf(head)];
      return {
        lemma: word,
        kind: IRREG[head] ? 'verb-irregular' : 'verb',
        stem: head,
        conj: '—',
        tables: verbTables(word, head, past, part, !!IRREG[head]),
        notes: [
          `Phrasal verb: ${head} + partícula — o sentido (“${phr}”) não é a soma das partes.`,
        ],
        gloss: phr,
      };
    }
    return null;
  }
  if (
    /^(i|you|he|she|it|we|they|me|him|her|us|them|my|mine|your|yours|his|hers|its|our|ours|their|theirs|myself|yourself|himself|herself|itself|ourselves|yourselves|themselves)$/.test(
      word,
    )
  ) {
    return {
      lemma: word,
      kind: 'pronoun',
      stem: word,
      conj: '—',
      tables: pronounTables(word),
      notes: [],
    };
  }
  if (word === 'be') {
    return {
      lemma: 'be',
      kind: 'verb-irregular',
      stem: 'be',
      conj: '—',
      tables: beTables(),
      notes: ['O verbo mais irregular do inglês.'],
    };
  }
  if (IRREG[word] && posHint !== 'noun') {
    const [past, part] = IRREG[word];
    // Homógrafos com leitura nominal (bear = urso / suportar): mantém as duas
    // tabelas para o painel oferecer as duas opções.
    const nounExtra = KNOWN_NOUNS.has(word) ? nounTables(word).tables : [];
    return {
      lemma: word,
      kind: 'verb-irregular',
      stem: word,
      conj: '—',
      tables: [...verbTables(word, word, past, part, true), ...nounExtra],
      notes: nounExtra.length
        ? ['Homógrafo: verbo irregular e substantivo comum — o contexto decide.']
        : [],
    };
  }
  const surfaceLemma = irregularSurface()[word];
  if (surfaceLemma) {
    const [past, part] = IRREG[surfaceLemma];
    return {
      lemma: surfaceLemma,
      kind: 'verb-irregular',
      stem: surfaceLemma,
      conj: '—',
      tables: verbTables(surfaceLemma, surfaceLemma, past, part, true),
      notes: [`Forma irregular de ${surfaceLemma}.`],
    };
  }
  // desfaz duplicação da regra CVC (stopp→stop, beginn→begin); mantém dupla
  // curta real (add) e dígrafos que nunca duplicam (ss/ll/zz/ee/oo: bless, fill, buzz)
  const undouble = (s: string) => (/(.)\1$/.test(s) ? s.slice(0, -1) : s);
  const deDouble = (s: string) => {
    const u = undouble(s);
    if (u === s || u.length < 3 || /[eolsz]$/.test(s)) return s;
    return u;
  };
const LEXICALIZED_ING_NOUNS = new Set([
  'beginning',
  'understanding',
  'offering',
  'blessing',
  'saying',
  'building',
  'dwelling',
  'teaching',
  'meaning',
  'feeling',
  'morning',
  'evening',
  'wedding',
  'clothing',
  'hearing',
  'meeting',
  'reading',
  'writing',
  'finding',
  'keeping',
  'standing',
]);

  // forma flexionada de irregular (-s/-es/-ed/-ing) → base do mapa
  if (LEXICALIZED_ING_NOUNS.has(word)) {
    const nt = nounTables(word);
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      conj: '—',
      tables: nt.tables,
      notes: ['Substantivo lexicalizado em -ing.', ...nt.notes],
    };
  }
  const baseM = word.match(/^(.*?)(ed|ing|es|s)$/);
  if (baseM) {
    const cand = baseM[1];
    const cand2 = word.endsWith('es') ? word.slice(0, -2) : cand;
    for (const c of [cand, deDouble(cand), cand2]) {
      if (IRREG[c]) {
        const [past, part] = IRREG[c];
        return {
          lemma: c,
          kind: 'verb-irregular',
          stem: c,
          conj: '—',
          tables: verbTables(c, c, past, part, true),
          notes: [`Forma flexionada de ${c}.`],
        };
      }
    }
  }
  if (/^(am|is|'s|are|was|were|been|being)$/.test(word)) {
    return {
      lemma: 'be',
      kind: 'verb-irregular',
      stem: 'be',
      conj: '—',
      tables: beTables(),
      notes: ['Forma flexionada de be.'],
    };
  }
  if (word === 'has') {
    const [past, part] = IRREG['have'];
    return {
      lemma: 'have',
      kind: 'verb-irregular',
      stem: 'have',
      conj: '—',
      tables: verbTables('have', 'have', past, part, true),
      notes: ['Forma flexionada de have.'],
    };
  }
  // Pronomes indefinidos e advérbios em -thing/-body/-one antes do sufixo verbal -ed/-ing
  if (/^(nothing|something|anything|everything|nobody|somebody|anybody|everybody|someone|anyone|everyone)$/.test(word)) {
    const nt = nounTables(word);
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      conj: '—',
      tables: nt.tables,
      notes: ['Pronome indefinido invariável (sem pluralização nem conjugação verbal).'],
    };
  }
  // Nomes comuns que caíam como verbos (ERR-51: falsos positivos verbais).
  // Deve ficar ANTES da detecção de flexão verbal (-ed/-ing/-s), senão "thing"
  // (e seu plural "things") vira verbo base ("th"/"thing") pelo sufixo -ing/-s.
  const EN_NOMINAL_EXCEPTIONS = new Set(['thing']);
  const enNominal = EN_NOMINAL_EXCEPTIONS.has(word)
    ? word
    : word.endsWith('s') && EN_NOMINAL_EXCEPTIONS.has(word.slice(0, -1))
      ? word.slice(0, -1)
      : null;
  if (enNominal) {
    const n = nounTables(enNominal);
    return {
      lemma: enNominal,
      kind: 'noun',
      stem: enNominal,
      conj: '—',
      tables: n.tables,
      notes: ['Common noun — nominal exception to avoid incorrect verb classification.', ...n.notes],
    };
  }
  // forma flexionada regular (-ed/-ing/-es/-s) → verbo base (autoverificado:
  // escolhe o candidato cuja conjugação regenera a forma digitada)
  const flexM = word.match(/^(.*?)(ed|ing)$/);
  if (flexM && word.length > 3 && flexM[1].length >= 2) {
    // -ied: cluster (marri-/dr-) → -y (marry/dry); CV simples (di-) → -ie (die)
    if (/[^aeiou]ied$/.test(word) && word.length > 4) {
      const u = word.slice(0, -3);
      const c = u.length > 2 || /[^aeiou]{2}/.test(u) ? u + 'y' : u + 'e';
      if (c.length > 2 && pastOf(c) === word) {
        return {
          lemma: c,
          kind: 'verb',
          stem: c,
          conj: '—',
          tables: verbTables(c, c, pastOf(c), pastOf(c), false),
          notes: [`Forma flexionada de ${c}.`],
        };
      }
    }
    const isIng = word.endsWith('ing');
    const st = flexM[1];
    // +e (silent-e) é provável após vogal, v, ou consoante silábica -Cl/-Cv/-Cb/-Cz/-Cg/-Cc (tinkle, tremble)
    const plusEFirst = /[aeiouv]$/.test(st) || /[^aeiou][lvbzgc]$/i.test(st);
    const ordered = [
      ...new Set(plusEFirst ? [st + 'e', deDouble(st), st] : [deDouble(st), st, st + 'e']),
    ];
    for (const c of ordered) {
      if (c.length < 2) continue;
      const regen = isIng ? ingOf(c) : pastOf(c);
      if (regen === word) {
        return {
          lemma: c,
          kind: 'verb',
          stem: c,
          conj: '—',
          tables: verbTables(c, c, pastOf(c), pastOf(c), false),
          notes: [`Forma flexionada de ${c}.`],
        };
      }
    }
  }
  const sM = word.match(/^(.*?)(es|s)$/);
  if (sM && word.length > 3 && !word.endsWith('ss') && !word.endsWith('us') && !INVARIANT_FINAL_S.has(word)) {
    // -ies: radical curto (li-) → -ie (lie); longo (cri-) → -y (cry)
    if (/[^aeiou]ies$/.test(word) && word.length > 4) {
      const u = word.slice(0, -3);
      for (const c of u.length > 2 ? [u + 'y', u + 'e'] : [u + 'e', u + 'y']) {
        if (thirdSg(c) === word) {
          return {
            lemma: c,
            kind: 'verb',
            stem: c,
            conj: '—',
            tables: verbTables(c, c, pastOf(c), pastOf(c), false),
            notes: [`Forma flexionada de ${c}.`],
          };
        }
      }
    }
    const stS = sM[1];
    const stE = word.slice(0, -2);
    // -es após sibilante (passes→pass) tenta o corte -es primeiro; senão -s;
    // -zzes: quiz→quizzes (radical >3) × buzz→buzzes (radical curto)
    const zzStem = word.endsWith('zzes')
      ? word.slice(0, -3).length > 3
        ? word.slice(0, -3)
        : word.slice(0, -2)
      : '';
    const stems = [
      ...(zzStem ? [zzStem] : []),
      ...(/(s|sh|ch|x|z|o)es$/.test(word) ? [stE, stS] : [stS, stE]),
    ];
    const tried = new Set<string>();
    for (const st of stems) {
      const plusEFirst = /[aeiouv]$/.test(st);
      const ordered = [
        ...new Set(plusEFirst ? [st + 'e', deDouble(st), st] : [deDouble(st), st, st + 'e']),
      ];
      for (const c of ordered) {
        if (c.length < 2 || tried.has(c)) continue;
        tried.add(c);
        if (thirdSg(c) === word) {
          return {
            lemma: c,
            kind: 'verb',
            stem: c,
            conj: '—',
            tables: verbTables(c, c, pastOf(c), pastOf(c), false),
            notes: [`Forma flexionada de ${c}.`],
          };
        }
      }
    }
  }
  // Verbos modais: "might believe" é modal + infinitivo, nunca substantivo.
  if (MODALS.has(word)) {
    return {
      lemma: word,
      kind: 'modal',
      stem: word,
      conj: '—',
      tables: modalTables(word),
      notes: ['Verbo modal: seguido de infinitivo sem "to".'],
    };
  }
  // Special case: "between" is a preposition, not a conjunction
  if (word === 'between') {
    return {
      lemma: word,
      kind: 'preposition',
      stem: word,
      conj: '—',
      tables: [
        table(
          `Preposição — ${word}`,
          ['forma', 'função'],
          [[word, 'preposição']],
          'Preposição invariável.',
          'Preposição',
        ),
      ],
      notes: [`${word}: preposição invariável.`],
    };
  }
  // Advérbios de classe fechada ou explícitos por POS: não admitem plural.
  if (ADVERBS.has(word) || posHint === 'adverb') {
    return {
      lemma: word,
      kind: 'adverb',
      stem: word,
      conj: '—',
      tables: adverbTables(word),
      notes: [`Advérbio invariável: ${word}.`],
    };
  }
  if (
    /^(the|a|an|this|that|these|those|and|or|but|because|if|when|while|until|unless|though|although|of|in|on|at|to|unto|for|with|by|from|upon|up|as|than|so|very|too|also|not|no|yes|here|there|now|then|today|always|never|often|all|both|each|every|any|some|such|what|which|who|how|where|why|whereof|whereby|wherein|wherefore|whereunto|wherewith|wherewithal|whereto|whereupon|whereon|whereinto|wheresoever|whereat|thereof|therein|thereby|thereunto|therewith|therefrom|thereon|thereupon|thereat|thereinto|thereout|thereabout|hereof|herein|hereby|hereunto|herewith|hereupon|hereon|hereafter|heretofore|whence|thence|hence|whither|thither|hither|lest|between)$/.test(
      word,
    )
  ) {
    return invariantResult({
      word,
      note: 'Palavra invariável (artigo, conjunção, preposição, advérbio).',
      conj: '—',
    });
  }
  // advérbio em -ly → advérbio invariável com base restaurada (verily → very, nunca *veri)
  // ERR-123: verbos em -ly (multiply, apply, reply) não são advérbios.
  const LY_VERBS = new Set(['multiply', 'apply', 'reply', 'supply', 'rely', 'ally', 'comply', 'imply', 'sully', 'bully', 'rally', 'tally', 'dally', 'fly']);
  if (word.endsWith('ly') && word.length > 4 && !LY_VERBS.has(word)) {
    const base = adverbBaseOf(word);
    return {
      lemma: word,
      kind: 'adverb',
      stem: base ?? word,
      conj: '—',
      tables: adverbTables(word),
      notes: [
        base
          ? `Advérbio derivado de ${base} (invariável).`
          : `Advérbio invariável em -ly: ${word}.`,
      ],
    };
  }
  // Dica lexical do dicionário (posHint): resolve qualquer adjetivo/verbo/substantivo
  // sem depender de listas manuais de João 1 (poor → poorer/poorest, open → opened).
  if (posHint === 'adjective') {
    return {
      lemma: word,
      kind: 'adjective',
      stem: word,
      conj: '—',
      tables: adjectiveTables(word),
      notes: ['Adjetivo: admite grau comparativo e superlativo.'],
    };
  }
  if (posHint === 'verb' || BASE_VERBS.has(word)) {
    const dual = DUAL_NOUN_VERB.has(word)
      ? ['Também substantivo comum (ex. “God is love”) — o contexto decide.']
      : [];
    return {
      lemma: word,
      kind: 'verb',
      stem: word,
      conj: '—',
      tables: verbTables(word, word, pastOf(word), pastOf(word), false),
      notes: [...dual, 'Verbo regular (forma base).'],
    };
  }
  if (IRREG_PLURAL_TO_SINGULAR[word]) {
    const sing = IRREG_PLURAL_TO_SINGULAR[word];
    const n = nounTables(sing);
    return {
      lemma: sing,
      kind: 'noun',
      stem: sing,
      conj: '—',
      tables: n.tables,
      notes: [`Forma plural irregular de ${sing}.`, ...n.notes],
    };
  }
  if (posHint === 'noun' || KNOWN_NOUNS.has(word)) {
    const n = nounTables(word);
    return { lemma: word, kind: 'noun', stem: word, conj: '—', tables: n.tables, notes: n.notes };
  }
  // heurística verbo × substantivo: -ate/-ify/-ize/-en/-ish → verbo
  if (/(ate|ify|ize|ise|en|ish)$/.test(word) && word.length > 4) {
    return {
      lemma: word,
      kind: 'verb',
      stem: word,
      conj: '—',
      tables: verbTables(word, word, pastOf(word), pastOf(word), false),
      notes: ['Verbo regular (sufixo verbal).'],
    };
  }
  // Adjetivos básicos: antes do fallback, para não virarem "trues".
  if (ADJECTIVES.has(word)) {
    return {
      lemma: word,
      kind: 'adjective',
      stem: word,
      conj: '—',
      tables: adjectiveTables(word),
      notes: ['Adjetivo: admite grau comparativo e superlativo.'],
    };
  }
  // Fallback SEGURO: forma desconhecida NÃO é substantivo por default.
  // Nada de plural +s inventado (shineths/trues/mights).
  return {
    lemma: word,
    kind: 'unknown',
    stem: word,
    conj: '—',
    tables: unanalyzedTable(word),
    notes: ['Sem classificação segura: o motor não infere classe nem plural.'],
  };
}

export { PRONOUNS };
