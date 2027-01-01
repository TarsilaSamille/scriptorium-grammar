// Motor local de morfologia do russo (offline-first).
// Verbo: presente/futuro (1ª/2ª conjugação), passado (gênero), imperativo,
// infinitivo; aspecto (prefixos perfectivos) + irregulares (быть, мочь, идти,
// есть, дать...). Substantivo: 3 declinações × 6 casos. Adjetivo: duro/mole.
// Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
import { semProto } from '../semProto';
import RU_GEN_PL_JSON from '../../../tabelas/ru/genitivo-plural.json';
import RU_FECHADO_JSON from '../../../tabelas/ru/classes-fechadas-formas.json';
import RU_SURFACE_JSON from '../../../tabelas/ru/formas-de-luz.json';
import RU_VERB_FORMS_JSON from '../../../tabelas/ru/formas-verbais.json';
import RU_MUTATION_SURFACE_JSON from '../../../tabelas/ru/formas-com-mutacao.json';
import RU_COMPOUND_JSON from '../../../tabelas/ru/verbos-compostos.json';
import { tabelasDoComposto } from './compostos';
import { conjugarRu, ehInfinitivoRu, temRaizRu } from './rusVerbo';
import RUSSIAN_KIND_LABEL_JSON from '../../../tabelas/ru/rotulos.json';
import FULL_JSON from '../../../tabelas/ru/verbos-irregulares.json';
import RU_YTI_JSON from '../../../tabelas/ru/verbos-yti.json';
import ASPECT_PAIRS_JSON from '../../../tabelas/ru/pares-aspecto.json';
import RU_GLOSS_JSON from '../../../tabelas/ru/glosas-motor.json';
import MOTION_NOTES_JSON from '../../../tabelas/ru/verbos-movimento.json';
import RU_IRREG_NOUNS_JSON from '../../../tabelas/ru/substantivos-irregulares.json';
import RU_MASC_JSON from '../../../tabelas/ru/substantivos-masculinos.json';
import RU_SHORT_ADJ_JSON from '../../../tabelas/ru/adjetivos-forma-curta.json';
import RU_MASC_MOLE_JSON from '../../../tabelas/ru/masculinos-em-mole.json';
const RU_MASC_MOLE = new Set<string>(RU_MASC_MOLE_JSON.lista);
const RU_MOLE_TEMAS: Record<string, string> = semProto(RU_MASC_MOLE_JSON.temas) as unknown as Record<string, string>;
const RU_MOLE_PLURAIS: Record<string, string[]> = semProto(RU_MASC_MOLE_JSON.plurais) as unknown as Record<string, string[]>;
const RU_MOLE_TONICO = new Set<string>(RU_MASC_MOLE_JSON.instrumentalTonico);
const RU_MOLE_ANIMADO = new Set<string>(RU_MASC_MOLE_JSON.animados);
/** Em -ь, são masculinos os da lista e os agentes em -тель (учитель, житель). */
const ehMascMole = (low: string): boolean => low.endsWith('ь') && (RU_MASC_MOLE.has(low) || /[аеиы]тель$/.test(low) && low !== 'обитель' && low !== 'добродетель');
import { verbLemma } from '../verbLemmas';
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

export const RUSSIAN_KIND_LABEL: Record<RussianKind, string> = semProto(RUSSIAN_KIND_LABEL_JSON) as unknown as Record<RussianKind, string>;

const CASES = ['nominativo', 'genitivo', 'dativo', 'acusativo', 'instrumental', 'preposicional'];

// Regra ortográfica: depois de г/к/х, ж/ч/ш/щ → -и (não -ы). Depois de ц a
// terminação nominal é sempre -ы (отцы, овцы, птицы).
function yi(stem: string): string {
  return /[гкхжчшщ]$/.test(stem) ? 'и' : 'ы';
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

const FULL: Record<string, FullIrreg> = semProto(FULL_JSON) as unknown as Record<string, FullIrreg>;

// ERR-121/139: verbos de tema alternante que a regra -ать gerava errado
// (*сказаю, *назваю, *стаю, *пошёать). Gerados por família.
function addFull(inf: string, label: string, pres: string[], past: string[], imp: string[], note: string): void {
  if (!FULL[inf]) FULL[inf] = { label, pres, past, imperative: imp, inf, notes: [note] };
}
// -йти (идти com prefixo): пойти → пойду / пошёл / пойди.
const RU_YTI: Array<[string, string, string]> = RU_YTI_JSON as unknown as Array<[string, string, string]>;
for (const [inf, ps, pp] of RU_YTI) {
  const p = inf === 'прийти' ? 'при' : ps; // приду (sem й)
  const sh = inf === 'выйти' ? 'вышел' : `${pp}шёл`;
  addFull(
    inf,
    'ir/vir (perfectivo de идти com prefixo)',
    [`${p}ду`, `${p}дёшь`, `${p}дёт`, `${p}дём`, `${p}дёте`, `${p}дут`].map((f) => (inf === 'выйти' ? f.replace('ё', 'е') : f)),
    [sh, `${pp}шла`, `${pp}шло`, `${pp}шли`, `${pp}шли`, `${pp}шли`],
    [`${p}ди`, `${p}дите`],
    'Perfectivo de movimento: futuro sintético (приду) e passado supletivo em -шёл.',
  );
}
// -звать: зову, назову, позову…
for (const pre of ['', 'на', 'по', 'при', 'со', 'вы', 'от', 'про']) {
  const inf = `${pre}звать`;
  const st = `${pre}зов`;
  addFull(
    inf,
    pre ? 'chamar, nomear (perfectivo)' : 'chamar',
    [`${st}у`, `${st}ёшь`, `${st}ёт`, `${st}ём`, `${st}ёте`, `${st}ут`].map((f) => (pre === 'вы' ? f.replace('ё', 'е') : f)),
    [`${pre}звал`, `${pre}звала`, `${pre}звало`, `${pre}звали`, `${pre}звали`, `${pre}звали`],
    [`${st}и`, `${st}ите`],
    'Tema do presente зов- (зову, назову); passado do infinitivo (назвал).',
  );
}
// -казать: скажу, покажу, расскажу…
for (const pre of ['с', 'по', 'рас', 'при', 'на', 'от', 'до', 'у', 'пред']) {
  const st = `${pre}каж`;
  addFull(
    `${pre}казать`,
    'dizer/mostrar (perfectivo)',
    [`${st}у`, `${st}ешь`, `${st}ет`, `${st}ем`, `${st}ете`, `${st}ут`],
    [`${pre}казал`, `${pre}казала`, `${pre}казало`, `${pre}казали`, `${pre}казали`, `${pre}казали`],
    [`${st}и`, `${st}ите`],
    'Alternância з→ж em todo o presente/futuro (скажу, скажешь).',
  );
}
// стать e compostos: стану / встану / восстану.
for (const pre of ['', 'в', 'вос', 'пере', 'на', 'до', 'от']) {
  const st = `${pre}стан`;
  addFull(
    `${pre}стать`,
    pre ? 'levantar-se/tornar-se (perfectivo)' : 'tornar-se; pôr-se (perfectivo)',
    [`${st}у`, `${st}ешь`, `${st}ет`, `${st}ем`, `${st}ете`, `${st}ут`],
    [`${pre}стал`, `${pre}стала`, `${pre}стало`, `${pre}стали`, `${pre}стали`, `${pre}стали`],
    [`${st}ь`, `${st}ьте`],
    'Tema do futuro стан- (стану, станешь); imperativo стань.',
  );
}
// писать e compostos: пишу, напишу.
for (const pre of ['', 'на', 'за', 'пере', 'под', 'вы', 'о']) {
  const st = `${pre}пиш`;
  addFull(
    `${pre}писать`,
    'escrever',
    [`${st}у`, `${st}ешь`, `${st}ет`, `${st}ем`, `${st}ете`, `${st}ут`],
    [`${pre}писал`, `${pre}писала`, `${pre}писало`, `${pre}писали`, `${pre}писали`, `${pre}писали`],
    [`${st}и`, `${st}ите`],
    'Alternância с→ш (пишу, пишешь).',
  );
}

// Pares aspectuais (imperfeito ↔ perfectivo): o russo quase sempre anda em par.
const ASPECT_PAIRS: Record<string, string> = semProto(ASPECT_PAIRS_JSON) as unknown as Record<string, string>;
// Glosas PT de verbos regulares comuns que não estão em FULL (irregulares).
const RU_GLOSS: Record<string, string> = semProto(RU_GLOSS_JSON) as unknown as Record<string, string>;
// Verbos de movimento: unidirecional × multidirecional.
const MOTION_NOTES: Record<string, string> = semProto(MOTION_NOTES_JSON) as unknown as Record<string, string>;

let aspectPairsReverse: Map<string, string> | null = null;

/** Nota de par aspectual/movimento para o cartão do verbo. */
export function russianPairNote(lemma: string): string | null {
  if (ASPECT_PAIRS[lemma])
    return `Par aspectual: ${lemma} (imperf.) ↔ ${ASPECT_PAIRS[lemma]} (perf.).`;
  if (!aspectPairsReverse) {
    aspectPairsReverse = new Map();
    for (const k of Object.keys(ASPECT_PAIRS)) {
      const v = ASPECT_PAIRS[k];
      if (!aspectPairsReverse.has(v)) aspectPairsReverse.set(v, k);
    }
  }
  const pf = aspectPairsReverse.get(lemma);
  if (pf) return `Par aspectual: ${pf} (imperf.) ↔ ${lemma} (perf.).`;
  if (MOTION_NOTES[lemma]) return MOTION_NOTES[lemma];
  return null;
}

const linhaGerundio = (g: string): string[][] => (g === '—' ? [] : [['gerúndio', g]]);

function gerundioDe(s: FullIrreg): string {
  if (s.inf === 'быть') return 'будучи';
  const nu = (x: string): string => (/(ся|сь)$/.test(s.inf) ? x.replace(/(ся|сь)$/, '') : x);
  return conjugarRu(s.inf, { pres: s.pres.map(nu), past: s.past.map(nu), imp: s.imperative.map(nu) }).gerundio;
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
        ...linhaGerundio(gerundioDe(s)),
      ],
      undefined,
      SEC_VERB,
    ),
  ];
}

/** 2ª conjugação = 2ª pessoa em -ишь. */
const conjOf = (inf: string): 1 | 2 => (/ишь(ся)?$/.test(conjugarRu(inf).pres[1]) ? 2 : 1);

// Verbo prefixado -> verbo-base (пожить -> жить).
const COMPOUND: Record<string, string> = semProto(RU_COMPOUND_JSON) as unknown as Record<string, string>;

function verbTables(display: string, inf: string): { tables: MorphTable[]; notes: string[] } {
  const conj = conjOf(inf);
  const notes = [`${conj}ª conjugação (${conj === 1 ? '-ешь, -ут/-ют' : '-ишь, -ат/-ят'}).`];
  const v = conjugarRu(inf);
  const { pres, past, imp: imperative, perfectivo: perfective } = v;
  if (perfective)
    notes.push(
      'Com prefixo perfectivo: só passado + futuro (presente morfológico = futuro: я прочитаю). Sem presente.',
    );
  else notes.push('Imperfectivo: presente + futuro composto (буду читать) + passado.');
  const partPresAtivo = (() => {
    if (perfective || !pres[5]) return '';
    const refl = /(ся|сь)$/.test(inf);
    const base = refl ? pres[5].replace(/(ся|сь)$/, '') : pres[5];
    if (!base.endsWith('т')) return '';
    return `${base.slice(0, -1)}щий${refl ? 'ся' : ''}`;
  })();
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
          ...linhaGerundio(v.gerundio),
          ...(partPresAtivo ? [['particípio pres. ativo', partPresAtivo]] : []),
        ],
        undefined,
        SEC_VERB,
      ),
    ],
    notes,
  };
}

/** Masculinos em consoante: animados (acusativo = genitivo), vogal móvel (отец → отца) e plurais próprios. */
const RU_ANIMADOS = new Set<string>(RU_MASC_JSON.animados);
/** Tema em ц ou sibilante com terminação tônica: отцом, отцов; os demais têm -ем/-ев (старцем, старцев). */
const RU_TONICOS = new Set<string>(RU_MASC_JSON.terminacaoTonica);
const RU_TEMAS: Record<string, string> = semProto(RU_MASC_JSON.temas) as unknown as Record<string, string>;
const RU_PLURAIS: Record<string, string[]> = semProto(RU_MASC_JSON.plurais) as unknown as Record<string, string[]>;

/** Genitivo plural com vogal móvel em neutros (сердце → сердец). */
const RU_NEUTRO_GEN_PL: Record<string, string> = { сердце: 'сердец', солнце: 'солнц', полотенце: 'полотенец', блюдце: 'блюдец', кольцо: 'колец', яйцо: 'яиц', окно: 'окон', письмо: 'писем', число: 'чисел', село: 'сёл', весло: 'вёсел', ребро: 'рёбер', зерно: 'зёрен', стекло: 'стёкол', дно: 'днищ' };

const RU_FEM_ANIMADOS = new Set([
  'жена', 'женщина', 'дева', 'девица', 'девушка', 'сестра', 'рабыня', 'раба', 'вдова', 'блудница', 'служанка',
  'царица', 'госпожа', 'пророчица', 'невеста', 'невестка', 'свекровь', 'тёща', 'бабушка', 'мама', 'тётя',
  'овца', 'птица', 'рыба', 'змея', 'собака', 'свинья', 'корова', 'лошадь', 'ослица', 'голубица', 'горлица',
  'саранча', 'пчела', 'муха', 'лисица', 'львица', 'телица', 'юница', 'кобылица', 'верблюдица', 'сирота',
  'судья', 'слуга', 'старейшина', 'юноша', 'мужчина', 'пророк', 'левит',
]);

/** Femininos com terminação tônica: instrumental душой, овцой, землёй. */
const RU_FEM_TONICOS = new Set(['душа', 'овца', 'свеча', 'межа', 'лапша', 'парча', 'саранча', 'каланча', 'земля', 'судья', 'семья', 'змея', 'скамья', 'свинья', 'статья', 'заря', 'броня', 'стезя', 'ноздря', 'клешня', 'родня', 'простыня', 'полынья', 'ладья', 'западня', 'тля', 'швея', 'колея', 'чешуя', 'струя']);

/** Genitivo plural em -Ø dos femininos, com a vogal móvel quando o tema termina em consoante + к. */
function femGenPl(st: string, hard: boolean): string {
  if (hard) {
    const k = /^(.*)([бвгдзлмнпрстфжчшщйь])к$/.exec(st);
    if (!k) return st;
    if (/[йь]/.test(k[2])) return `${k[1]}ек`;
    return `${k[1]}${k[2]}${/[жчшщ]/.test(k[2]) ? 'е' : 'о'}к`;
  }
  if (st.endsWith('и')) return `${st.slice(0, -1)}ий`; // Мария → Марий, молния → молний
  if (st.endsWith('ь')) return `${st.slice(0, -1)}ий`; // гостья → гостий, пророчья
  if (/[аеоуэыюя]$/.test(st)) return `${st}й`; // змея → змей, шея → шей
  return `${st}ь`;
}

/** Substantivos masculinos em -й: иудей → иудея, край → края, ручей → ручья. */
const RU_J_MOVEL = new Set(['ручей', 'муравей', 'воробей', 'соловей', 'улей', 'репей']);
function mascJotTable(word: string): MorphTable {
  const low = word.toLowerCase();
  const st = RU_J_MOVEL.has(low) ? `${word.slice(0, -2)}ь` : word.slice(0, -1);
  const animado = RU_ANIMADOS.has(low) || (/(?:ей|ий)$/.test(low) && !/^(ручей|улей|репей|елей|трофей|музей|жребий|алюминий|критерий)$/.test(low)) || low === 'змей';
  const e = low === 'ручей' || low === 'муравей' || low === 'воробей' || low === 'соловей' || low === 'репей' ? 'ё' : 'е';
  const nomPl = `${st}и`;
  const genPl = `${st}${e}в`;
  const pl = RU_PLURAIS[low] ?? [nomPl, genPl, `${st}ям`, animado ? genPl : nomPl, `${st}ями`, `${st}ях`];
  return table(
    `Substantivo masc. — ${word}`,
    ['caso', 'singular', 'plural'],
    [
      [CASES[0], word, pl[0]],
      [CASES[1], `${st}я`, pl[1]],
      [CASES[2], `${st}ю`, pl[2]],
      [CASES[3], animado ? `${st}я` : word, pl[3]],
      [CASES[4], `${st}${e}м`, pl[4]],
      [CASES[5], `${st}${low.endsWith('ий') ? 'и' : 'е'}`, pl[5]],
    ],
    animado ? 'Substantivo animado: o acusativo é igual ao genitivo.' : 'Inanimado: o acusativo é igual ao nominativo.',
    SEC_NOUN,
  );
}

/** Masculinos em -ь: день → дня, царь → царя, учитель → учителя. */
function mascMoleTable(word: string): MorphTable {
  const low = word.toLowerCase();
  const tema = RU_MOLE_TEMAS[low];
  const st = tema ? word[0] + tema.slice(1) : word.slice(0, -1);
  const animado = RU_MOLE_ANIMADO.has(low) || low.endsWith('тель');
  const nomPl = `${st}и`;
  const genPl = `${st}ей`;
  const pl = RU_MOLE_PLURAIS[low] ?? RU_PLURAIS[low] ?? [nomPl, genPl, `${st}ям`, animado ? genPl : nomPl, `${st}ями`, `${st}ях`];
  return table(
    `Substantivo masc. em -ь — ${word}`,
    ['caso', 'singular', 'plural'],
    [
      [CASES[0], word, pl[0]],
      [CASES[1], `${st}я`, pl[1]],
      [CASES[2], `${st}ю`, pl[2]],
      [CASES[3], animado ? `${st}я` : word, pl[3]],
      [CASES[4], `${st}${RU_MOLE_TONICO.has(low) ? 'ём' : 'ем'}`, pl[4]],
      [CASES[5], `${st}е`, pl[5]],
    ],
    `${animado ? 'Substantivo animado: o acusativo é igual ao genitivo.' : 'Inanimado: o acusativo é igual ao nominativo.'}${tema && tema !== low.slice(0, -1) ? ' A vogal do nominativo cai nos outros casos.' : ''}`,
    SEC_NOUN,
  );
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
    // ERR-121/GRAM-76: acusativo sg. -у/-ю (тьму, землю); tema mole -ям/-ями/-ях;
    // gen. pl. com vogal móvel nos casos conhecidos (земель).
    const RU_GEN_PL: Record<string, string> = semProto(RU_GEN_PL_JSON) as unknown as Record<string, string>;
    const genPl = RU_GEN_PL[low] ?? femGenPl(st, hard);
    // Tema em sibilante ou ц com terminação átona: пищей, птицей (mas душой, овцой).
    const instr = hard && !(/[жчшщц]$/.test(st) && !RU_FEM_TONICOS.has(low)) ? 'о' : 'е';
    // Tônico e mole: землёй, судьёй, семьёй.
    const instrMole = !hard && RU_FEM_TONICOS.has(low) ? 'ё' : 'е';
    const vInstr = hard ? instr : instrMole;
    tables.push(
      table(
        `Substantivo fem. -а/-я — ${word}`,
        ['caso', 'singular', 'plural'],
        [
          [CASES[0], word, pl(st)],
          [CASES[1], st + (hard ? yi(st) : 'и'), genPl],
          [CASES[2], st + (low.endsWith('ия') ? 'и' : 'е'), st + (hard ? 'ам' : 'ям')],
          // ERR-667: no plural, acusativo = nominativo (inanimado: земли) ou
          // genitivo (animado: жён, рабынь); só os animados levam as duas.
          [CASES[3], st + (hard ? 'у' : 'ю'), RU_FEM_ANIMADOS.has(low) || RU_ANIMADOS.has(low) ? genPl : pl(st)],
          [CASES[4], `${st}${vInstr}й / ${st}${vInstr}ю`, st + (hard ? 'ами' : 'ями')],
          [CASES[5], st + (low.endsWith('ия') ? 'и' : 'е'), st + (hard ? 'ах' : 'ях')],
        ],
        'Acusativo sg. em -у/-ю; no plural = nominativo (inanimado) ou genitivo (animado). Instrumental arcaico -ою/-ею (водою).',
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
  } else if (/ь[её]$/.test(low)) {
    gender = 'neutro, 2ª declinação';
    const st = word.slice(0, -1);
    const e = low.endsWith('ё') ? 'ё' : 'е';
    const genPl = low === 'копьё' || low === 'копье' ? 'копий' : low === 'ружьё' || low === 'ружье' ? 'ружей' : low === 'платье' ? 'платьев' : `${st.slice(0, -1)}ий`;
    tables.push(
      table(
        `Substantivo neutro — ${word}`,
        ['caso', 'singular', 'plural'],
        [
          [CASES[0], word, st + 'я'],
          [CASES[1], st + 'я', genPl],
          [CASES[2], st + 'ю', st + 'ям'],
          [CASES[3], word, st + 'я'],
          [CASES[4], `${st}${e}м`, st + 'ями'],
          [CASES[5], st + 'е', st + 'ях'],
        ],
        undefined,
        SEC_NOUN,
      ),
    );
    notes.push('Neutros em -ье/-ьё (копьё, жильё).');
  } else if (/[оёе]$/.test(low)) {
    gender = 'neutro, 2ª declinação';
    const st = word.slice(0, -1);
    // ERR-370: -е depois de ц/ж/ш/щ/ч é ortografia, não tema mole:
    // сердце → сердца, сердцу, сердцами (não сердця, сердцю).
    const sibilante = /[цжшщч]е$/.test(low);
    const soft = low.endsWith('е') && !sibilante;
    tables.push(
      table(
        `Substantivo neutro — ${word}`,
        ['caso', 'singular', 'plural'],
        [
          [CASES[0], word, st + (soft ? 'я' : 'а')],
          [CASES[1], st + (soft ? 'я' : 'а'), RU_NEUTRO_GEN_PL[low] ?? st + (soft ? 'ей' : '')],
          [CASES[2], st + (soft ? 'ю' : 'у'), st + (soft ? 'ям' : 'ам')],
          [CASES[3], word, st + (soft ? 'я' : 'а')],
          [CASES[4], st + (soft || sibilante ? 'ем' : 'ом'), st + (soft ? 'ями' : 'ами')],
          [CASES[5], st + 'е', st + (soft ? 'ях' : 'ах')],
        ],
        undefined,
        SEC_NOUN,
      ),
    );
    notes.push('Neutros em -о/-е (слово, поле).');
  } else if (ehMascMole(low)) {
    gender = 'masculino, 2ª declinação';
    tables.push(mascMoleTable(word));
    notes.push('2ª declinação masculina em -ь (день, царь, учитель).');
  } else if (low.endsWith('ь')) {
    // ERR-537: -сть/-ть/-чь/-шь são femininos (благодать, радость, ночь):
    // tabela com singular e plural, em vez das colunas “masc. / fem.”.
    gender = 'feminino, 3ª declinação';
    const st = word.slice(0, -1);
    const sib = /[чшжщ]$/.test(st);
    tables.push(
      table(
        `Substantivo fem. em -ь — ${word}`,
        ['caso', 'singular', 'plural'],
        [
          [CASES[0], word, st + 'и'],
          [CASES[1], st + 'и', st + 'ей'],
          [CASES[2], st + 'и', st + (sib ? 'ам' : 'ям')],
          [CASES[3], word, st + 'и'],
          [CASES[4], st + 'ью', st + (sib ? 'ами' : 'ями')],
          [CASES[5], st + 'и', st + (sib ? 'ах' : 'ях')],
        ],
        'Feminino da 3ª declinação (como ночь): genitivo, dativo e preposicional singular em -и; instrumental em -ью.',
        SEC_NOUN,
      ),
    );
  } else if (low.endsWith('й')) {
    gender = 'masculino, 2ª declinação';
    tables.push(mascJotTable(word));
    notes.push('2ª declinação masculina em -й (край, иудей).');
  } else {
    gender = 'masculino, 2ª declinação';
    const st = RU_TEMAS[low] ?? word;
    const animado = RU_ANIMADOS.has(low) || low === 'друг' || /[ая]нин$/.test(low);
    const conhecido = animado || /[ая]нин$/.test(low) || Object.hasOwn(RU_TEMAS, low) || Object.hasOwn(RU_PLURAIS, low);
    // Após ц o plural é -ы (отцы); genitivo plural -ей após sibilante (мужей).
    const nomPl = st + yi(st);
    const atono = /[цжчшщ]$/.test(st) && !RU_TONICOS.has(low);
    const genPl = st + (/[жчшщ]$/.test(st) ? 'ей' : atono ? 'ев' : 'ов');
    // Povos e habitantes em -анин/-янин: египтянин → египтяне, египтян.
    const povo = /[ая]нин$/.test(low) ? st.slice(0, -2) : '';
    const pl = RU_PLURAIS[low] ?? (povo ? [`${povo}е`, povo, `${povo}ам`, povo, `${povo}ами`, `${povo}ах`] : undefined) ?? [nomPl, genPl, `${st}ам`, animado ? genPl : nomPl, `${st}ами`, `${st}ах`];
    // ERR-420: sem rótulos colados na forma (quebravam busca e glosa); a nota explica.
    const acSg = animado ? `${st}а` : word;
    tables.push(
      table(
        `Substantivo masc. — ${word}`,
        ['caso', 'singular', 'plural'],
        [
          [CASES[0], word, pl[0]],
          [CASES[1], `${st}а`, pl[1]],
          [CASES[2], `${st}у`, pl[2]],
          [CASES[3], acSg, conhecido ? pl[3] : pl[0]],
          [CASES[4], st + (atono ? 'ем' : 'ом'), pl[4]],
          [CASES[5], `${st}е`, pl[5]],
        ],
        animado
          ? 'Substantivo animado: o acusativo é igual ao genitivo.'
          : 'Acusativo = nominativo (inanimado); com ser animado, = genitivo.',
        SEC_NOUN,
      ),
    );
    notes.push('2ª declinação masculina: consoante (стол, закон).');
  }
  return { tables, notes, gender };
}

/** Adjetivos com -ой tônico no masculino (não viram -ый). */
const RU_ADJ_OI = new Set(['святой', 'другой', 'золотой', 'молодой', 'живой', 'большой', 'дорогой', 'простой', 'слепой', 'немой', 'глухой', 'нагой', 'сухой', 'чужой', 'родной', 'злой', 'седой', 'худой', 'крутой', 'густой', 'пустой', 'святой', 'земной', 'иной', 'второй', 'мирской', 'людской', 'морской', 'мужской', 'лесной', 'полевой', 'дневной', 'ночной', 'боевой', 'роковой', 'голубой', 'прямой', 'тупой', 'косой', 'хромой']);

/** Adjetivos possessivos com -ь- móvel (божий → божья, божьего) e третий. */
const RU_ADJ_POSS = new Set(['божий', 'третий', 'вражий', 'человечий', 'волчий', 'лисий', 'птичий', 'овечий', 'козий', 'медвежий', 'верблюжий', 'коровий', 'рыбий', 'помещичий', 'пастуший', 'отрочий', 'вдовий', 'ястребий', 'вороний']);

function possessivoRu(word: string): MorphTable[] | null {
  const low = word.toLowerCase();
  const head = ['caso', 'masc.', 'fem.', 'neutro', 'plural'];
  const cap = `Adjetivo — ${word}`;
  if (RU_ADJ_POSS.has(low)) {
    const s = word.slice(0, -2);
    const j = `${s}ь`;
    // Божий tem, na Bíblia Sinodal, as formas eslavas em -и- (Божия, Божию, Божиим).
    const sl = (end: string) => (low === 'божий' ? ` / ${s}и${end}` : '');
    return [
      table(
        cap,
        head,
        [
          [CASES[0], word, `${j}я${sl('я')}`, `${j}е${sl('е')}`, `${j}и${sl('и')}`],
          [CASES[1], `${j}его${sl('его')}${low === 'божий' ? ` / ${s}ия` : ''}`, `${j}ей${sl('ей')}`, `${j}его${sl('его')}${low === 'божий' ? ` / ${s}ия` : ''}`, `${j}их${sl('их')}`],
          [CASES[2], `${j}ему${sl('ему')}${low === 'божий' ? ` / ${s}ию` : ''}`, `${j}ей${sl('ей')}`, `${j}ему${sl('ему')}${low === 'божий' ? ` / ${s}ию` : ''}`, `${j}им${sl('им')}`],
          [CASES[3], `${word} / ${j}его`, `${j}ю${sl('ю')}`, `${j}е${sl('е')}`, `${j}и / ${j}их${sl('и')}`],
          [CASES[4], `${j}им${sl('им')}`, `${j}ей${sl('ей')}${low === 'божий' ? ` / ${s}иею` : ''}`, `${j}им${sl('им')}`, `${j}ими${sl('ими')}`],
          [CASES[5], `${j}ем${sl('ем')}`, `${j}ей${sl('ей')}`, `${j}ем${sl('ем')}`, `${j}их${sl('их')}`],
        ],
        low === 'божий'
          ? 'Adjetivo possessivo: fora do nominativo masculino entra -ь- (Божья, Божьего). As segundas formas (Божия, Божию) são eslavas e dominam na Bíblia Sinodal.'
          : 'Fora do nominativo masculino entra -ь-: третья, третьего; não segue o modelo de синий.',
        SEC_ADJ,
      ),
    ];
  }
  if (low === 'господень') {
    const s = word.slice(0, -3) + 'н';
    return [
      table(
        cap,
        head,
        [
          [CASES[0], word, `${s}я`, `${s}е`, `${s}и`],
          [CASES[1], `${s}я / ${s}его`, `${s}ей`, `${s}я / ${s}его`, `${s}их`],
          [CASES[2], `${s}ю / ${s}ему`, `${s}ей`, `${s}ю / ${s}ему`, `${s}им`],
          [CASES[3], `${word} / ${s}я / ${s}его`, `${s}ю`, `${s}е`, `${s}и / ${s}их`],
          [CASES[4], `${s}им`, `${s}ей / ${s}ею`, `${s}им`, `${s}ими`],
          [CASES[5], `${s}ем`, `${s}ей`, `${s}ем`, `${s}их`],
        ],
        'Adjetivo possessivo de Господь: a vogal -е- cai fora do nominativo masculino (Господня, Господне).',
        SEC_ADJ,
      ),
    ];
  }
  if (/(?:ов|ев|ёв|ин|ын)$/.test(low)) {
    return [
      table(
        cap,
        head,
        [
          [CASES[0], word, `${word}а`, `${word}о`, `${word}ы`],
          [CASES[1], `${word}а / ${word}ого`, `${word}ой`, `${word}а / ${word}ого`, `${word}ых`],
          [CASES[2], `${word}у / ${word}ому`, `${word}ой`, `${word}у / ${word}ому`, `${word}ым`],
          [CASES[3], `${word} / ${word}а / ${word}ого`, `${word}у`, `${word}о`, `${word}ы / ${word}ых`],
          [CASES[4], `${word}ым`, `${word}ой / ${word}ою`, `${word}ым`, `${word}ыми`],
          [CASES[5], `${word}ом`, `${word}ой`, `${word}ом`, `${word}ых`],
        ],
        'Adjetivo possessivo de pessoa (-ов, -ев, -ин): nominativo e acusativo com terminações curtas (Христова, Христову), os outros casos como adjetivo longo.',
        SEC_ADJ,
      ),
    ];
  }
  return null;
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  const poss = possessivoRu(word);
  if (poss) return poss;
  const m = low.match(/^(.*?)(ый|ой|ий)$/);
  const st = m ? word.slice(0, -2) : word;
  // ой após г/к/х/ж/ш/ч/щ forma o plural em -ие (другие, большие).
  // -кий/-гий/-хий (великий) declina como duro, só com ы → и.
  const velarIi = m?.[2] === 'ий' && /[гкх]$/.test(st);
  const soft = velarIi ? false : m ? m[2] === 'ий' : /[жчшщ]$/.test(st);
  const velarOuSib = velarIi || (m?.[2] === 'ой' && /[гкхжшчщ]$/.test(st));
  // Depois de ж/ш/ч/щ e г/к/х o -ий não é mole de verdade: o feminino é -ая/-ую
  // (сеющая, сеющую, великая), não *сеющяя / *сеющюю.
  const sibOuVelar = soft && /[жчшщ]$/.test(st);
  const end = (h: string, s: string) =>
    st +
    (soft
      ? sibOuVelar && (s === 'яя' || s === 'юю')
        ? h
        : s
      : velarOuSib && /^ы/.test(h)
        ? h.replace(/^ы/, 'и')
        : h);
  return [
    table(
      `Adjetivo — ${word}`,
      ['caso', 'masc.', 'fem.', 'neutro', 'plural'],
      [
        [CASES[0], word, end('ая', 'яя'), end('ое', 'ее'), end('ые', 'ие')],
        [CASES[1], end('ого', 'его'), end('ой', 'ей'), end('ого', 'его'), end('ых', 'их')],
        [CASES[2], end('ому', 'ему'), end('ой', 'ей'), end('ому', 'ему'), end('ым', 'им')],
        [CASES[3], `${word} / ${end('ого', 'его')}`, end('ую', 'юю'), end('ое', 'ее'), `${end('ые', 'ие')} / ${end('ых', 'их')}`],
        [CASES[4], end('ым', 'им'), `${end('ой', 'ей')} / ${end('ою', 'ею')}`, end('ым', 'им'), end('ыми', 'ими')],
        [CASES[5], end('ом', 'ем'), end('ой', 'ей'), end('ом', 'ем'), end('ых', 'их')],
      ],
      'Acusativo masc. e plural: igual ao nominativo (inanimado) ou ao genitivo (animado). Duro (-ый) × mole (-ий, após sibilante). Comparativo: -ее (новее); superlativo самый + adjetivo.',
      SEC_ADJ,
    ),
    ...shortAdjectiveTable(word),
  ];
}

// ERR-250 (reteste 24/12): ao abrir o lema (блаженный) a tela perdia a linha
// das formas curtas, e "блаженны" ficava sem destaque. A linha vem junto com
// a declinação sempre que o adjetivo é da lista curada ou termina em -нный.
function shortAdjectiveTable(word: string): MorphTable[] {
  const low = word.toLowerCase();
  if (!/(ый|ий|ой)$/.test(low)) return [];
  if (!RU_SHORT_ADJ_LIST.has(low) && !/нный$/.test(low)) return [];
  const st = word.slice(0, -2);
  const masc = RU_SHORT_MASC[low] ?? (/нн$/.test(st) ? st.slice(0, -1) : /[бвгдзклмпрстфхцчшщ]н$/.test(st) ? `${st.slice(0, -1)}ен` : st);
  return [
    table(
      `Adjetivo (forma curta) — ${word}`,
      ['forma', 'masc.', 'fem.', 'neutro', 'plural'],
      [['curta', masc, `${st}а`, /[жчшщц]$/.test(st) ? `${st}е` : `${st}о`, /[жчшщгкх]$/.test(st) || /ий$/.test(low) ? `${st}и` : `${st}ы`]],
      'Forma curta: só predicativa (Блаженны нищие = bem-aventurados os pobres).',
      SEC_ADJ,
    ),
  ];
}
const RU_SHORT_MASC: Record<string, string> = semProto(RU_SHORT_ADJ_JSON.masculinos) as unknown as Record<string, string>;
const RU_SHORT_ADJ_LIST = new Set<string>(RU_SHORT_ADJ_JSON.lista);

// ERR-121/131/139: substantivos de declinação irregular.
const RU_IRREG_NOUNS: Record<string, { sg: string[]; pl: string[]; note: string; gloss?: string }> = semProto(RU_IRREG_NOUNS_JSON) as unknown as Record<string, { sg: string[]; pl: string[]; note: string; gloss?: string }>;
// Forma repetida em duas palavras (дети: ребёнок e дитя) fica com a primeira.
const RU_IRREG_NOUN_OF: Record<string, string> = Object.fromEntries(
  Object.entries(RU_IRREG_NOUNS).reverse().flatMap(([lemma, s]) =>
    [...s.sg, ...s.pl].flatMap((f) => f.split(/\s*\(|\)/)[0].trim()).filter(Boolean).map((f) => [f, lemma]),
  ),
);
let ruFullIdx: Record<string, string> | null = null;
function ruFullFormIndex(): Record<string, string> {
  if (ruFullIdx) return ruFullIdx;
  const idx: Record<string, string> = semProto({});
  for (const [inf, f] of Object.entries(FULL)) {
    for (const form of [...f.pres, ...(f.fut ?? []), ...f.past, ...f.imperative]) {
      if (form && form !== '—' && !idx[form]) idx[form] = inf;
    }
  }
  ruFullIdx = idx;
  return idx;
}
const RU_SHORT_ADJ = new Set<string>(RU_SHORT_ADJ_JSON.lista);

export function analyzeRussianWord(input: string, opts?: { posHint?: string | null }): RussianAnalysis | null {
  const word = input.trim().toLowerCase();
  if (!word || !/^[а-яё\-]+$/i.test(word)) return null;
  const hint = opts?.posHint ?? null;

  // ERR-537: particípio substantivado (верующих “dos que creem”) declina como
  // adjetivo: volta ao masculino singular (верующий), não vira substantivo.
  {
    const pm = /^(.+(?:ующ|ющ|ащ|ящ|вш|ш))(их|ими|им|ему|его|ей|ая|ую|ое|ые|ой|ом)$/.exec(word);
    if (pm && hint !== 'verb' && pm[1].length >= 4 && /(?:ующ|ющ|ащ|ящ|вш)$/.test(pm[1])) {
      const lema = `${pm[1]}ий`;
      const base = analyzeRussianWord(lema, { posHint: 'adjective' });
      if (base && base.kind === 'adjective') {
        return { ...base, notes: [`${word}: particípio usado como adjetivo ou substantivo (“os que…”), declinado como ${lema}.`, ...(base.notes ?? [])] };
      }
    }
  }

  // ERR-321: Господь é masculino animado irregular, com vocativo Господи.
  if (/^господ(ь|а|у|ом|е|и)$/.test(word) && hint !== 'verb') {
    return {
      lemma: 'господь',
      kind: 'noun',
      stem: word,
      conj: '—',
      tables: [
        table(
          'Substantivo masc. — Господь',
          ['caso', 'singular'],
          [
            [CASES[0], 'Господь'],
            [CASES[1], 'Господа'],
            [CASES[2], 'Господу'],
            [CASES[3], 'Господа'],
            [CASES[4], 'Господом'],
            [CASES[5], 'Господе'],
            ['vocativo', 'Господи'],
          ],
          'Masculino animado e irregular: o tema perde o -ь (Господа, Господу) e guarda o vocativo antigo Господи.',
          SEC_NOUN,
        ),
      ],
      notes: [word === 'господи' ? 'Господи é o vocativo antigo de Господь («ó Senhor»).' : 'Господь «o Senhor»: masculino animado, só singular.', 'Gênero: masculino.'],
    };
  }

  // ERR-175: genitivo/acusativo animado "бога" nunca deve cair na declinação
  // feminina em -а/-я (бога/боги/боге). Resolve direto para "бог".
  // ERR-1247: vocativo bíblico eslavônico "боже" nunca deve cair na declinação
  // neutra em -о/-е (божа/бож/божу). Resolve direto para "бог" com nota e linha de vocativo.
  if ((word === 'бога' || word === 'боже') && hint !== 'verb') {
    const base = analyzeRussianWord('бог', { posHint: 'noun' });
    if (base) {
      const tables =
        word === 'боже'
          ? base.tables.map((t, i) =>
              i === 0 ? { ...t, rows: [...t.rows, ['vocativo', 'Боже', '—']] } : t,
            )
          : base.tables;
      return {
        ...base,
        tables,
        notes: [
          word === 'боже'
            ? 'Боже é o vocativo bíblico (eslavonismo) de Бог («ó Deus»): masculino, 2ª declinação.'
            : 'Forma flexionada (genitivo/acusativo singular) de бог.',
          ...(base.notes ?? []),
        ],
      };
    }
  }

  // ERR-738: pronome pessoal de 1ª pessoa (я) com declinação completa nos 6 casos.
  if (/^(я|меня|мне|мной|мною)$/.test(word) && (!hint || hint === 'pronoun')) {
    return {
      lemma: 'я',
      kind: 'pronoun',
      stem: 'я',
      conj: '—',
      gloss: 'eu',
      tables: [
        {
          ...table(
            'Declinação — я (eu)',
            ['Caso', 'Singular'],
            [
              ['Nominativo', 'я'],
              ['Genitivo', 'меня'],
              ['Dativo', 'мне'],
              ['Acusativo', 'меня'],
              ['Instrumental', 'мной / мною'],
              ['Preposicional', '(обо) мне'],
            ],
            'Pronome pessoal de 1ª pessoa do singular. Antes de мне no preposicional usa-se обо (обо мне).',
          ),
          wordClass: 'pronoun' as const,
        },
      ],
      notes: ['Pronome pessoal de 1ª pessoa do singular (declinação nos 6 casos).'],
    };
  }

  // RU-SYS-03 / RU-SYS-06: classes fechadas com kind específico (não unknown).
  const RU_FECHADO: Record<string, RussianKind> = semProto(RU_FECHADO_JSON) as unknown as Record<string, RussianKind>;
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
  const RU_SURFACE: Record<string, string> = semProto(RU_SURFACE_JSON) as unknown as Record<string, string>;
  const irrN = Object.hasOwn(RU_IRREG_NOUNS, word) ? word : RU_IRREG_NOUN_OF[word];
  if (irrN && hint !== 'verb') {
    const spec = RU_IRREG_NOUNS[irrN];
    return {
      lemma: irrN,
      kind: 'noun',
      stem: irrN,
      conj: '—',
      tables: [
        table(
          `Substantivo — ${irrN} (declinação irregular)`,
          ['caso', 'singular', 'plural'],
          CASES.map((c, i) => [c, spec.sg[i], spec.pl[i]]),
          spec.note,
          SEC_NOUN,
        ),
      ],
      notes: [spec.note, ...(irrN !== word ? [`Forma flexionada de ${irrN}.`] : [])],
      ...(spec.gloss ? { gloss: spec.gloss } : {}),
    };
  }
  // Adjetivo curto (блаженны → блаженный): predicativo, sem declinação.
  const shortAdj = word.match(/^(.{3,}?(?:енн|ан|ен|н))(ы|а|о)?$/);
  if (shortAdj && RU_SHORT_ADJ.has(shortAdj[1] + 'ый')) {
    const lemma = shortAdj[1] + 'ый';
    return {
      lemma,
      kind: 'adjective',
      stem: shortAdj[1],
      conj: '—',
      tables: adjectiveTables(lemma),
      notes: [`Forma curta de ${lemma}.`],
    };
  }
  if (RU_SURFACE[word]) {
    const base = analyzeRussianWord(RU_SURFACE[word]);
    if (base?.tables.length)
      return { ...base, notes: [`Forma flexionada de ${RU_SURFACE[word]}.`, ...base.notes] };
  }
  // RU-SYS-01: formas verbais presentes/futuro/gerúndio/imperativo que não
  // batem no padrão de infinitivo -ть.
  const RU_VERB_FORMS: Record<string, string> = semProto(RU_VERB_FORMS_JSON) as unknown as Record<string, string>;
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
  // речь, пасть, печь também são substantivos: a frase decide.
  const nomeEmT = hint === 'noun' && /^(речь|пасть|пропасть|напасть|печь|течь)$/.test(word);
  if (FULL[word] && !nomeEmT) {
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
  const RU_MUTATION_SURFACE: Record<string, string> = semProto(RU_MUTATION_SURFACE_JSON) as unknown as Record<string, string>;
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
  const RU_NOMINAL_EXCEPTIONS = new Set(['мать', 'дочь', 'благодать', 'смерть', 'радость', 'власть', 'страсть', 'часть', 'честь', 'милость', 'мудрость', 'крепость', 'святость']);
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
  // ERR-537/776: preposicional singular neutro em -е (Слове → слово) e gen. sg. / nom.-acus. pl. (Слова → слово).
  const RU_NEUTER_PREP_E: Record<string, string> = {
    слове: 'слово',
    слова: 'слово',
    деле: 'дело',
    теле: 'тело',
    небе: 'небо',
    царстве: 'царство',
    начале: 'начало',
  };
  if (hint !== 'verb' && RU_NEUTER_PREP_E[word]) {
    const lema = RU_NEUTER_PREP_E[word];
    const n = nounTables(lema);
    const casoNote =
      word === 'слова'
        ? `${word} → ${lema} (genitivo singular ou nom./acus. plural, 2ª declinação neutra).`
        : `${word} → ${lema} (preposicional singular, 2ª declinação neutra).`;
    return {
      lemma: lema,
      kind: 'noun',
      stem: lema.slice(0, -1),
      conj: '—',
      tables: n.tables,
      notes: [casoNote, ...n.notes, `Gênero: ${n.gender}.`],
    };
  }
  if (COMPOUND[word] && !temRaizRu(word)) {
    const b = analyzeRussianWord(COMPOUND[word]);
    if (b?.tables.length) {
      const pair = russianPairNote(word);
      return {
        ...b,
        lemma: word,
        stem: word.replace(/ть$/, ''),
        tables: tabelasDoComposto(b.tables, COMPOUND[word], word),
        notes: [`Conjuga como ${COMPOUND[word]}, com prefixo perfectivo: presente morfológico = futuro.`, ...(pair ? [pair] : [])],
        gloss: RU_GLOSS[word] ?? undefined,
      };
    }
  }
  if (
    hint !== 'noun' &&
    (/(ать|ять|еть|ить|ти|нуть|ться|тись|чься)$/.test(word) || (/чь$/.test(word) && temRaizRu(word)) || (hint === 'verb' && ehInfinitivoRu(word)))
  ) {
    const v = verbTables(word, word);
    const pair = russianPairNote(word);
    return {
      lemma: word,
      kind: temRaizRu(word) ? 'verb-irregular' : 'verb',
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
  // ERR-383: neutros em -ние/-тие/-ствие (спасение, царствие, житие) são
  // substantivos; antes caíam no adjetivo pelo final -ие.
  if (hint !== 'adj' && hint !== 'adjective' && /(?:[аеяиё]ни|ти|ви)е$/.test(word.toLowerCase()) && word.length > 4) {
    const n = nounTables(word);
    return { lemma: word, kind: 'noun', stem: word, conj: '—', tables: n.tables, notes: [...n.notes, `Gênero: ${n.gender}.`] };
  }
  // Casos oblíquos de adjetivo tônico conhecido (святого, святым → святой).
  const oblOi = word.toLowerCase().match(/^(.*?)(ого|ому|ыми|ими|ых|их|ым|им|ом)$/);
  if (oblOi && RU_ADJ_OI.has(`${oblOi[1]}ой`) && hint !== 'noun') {
    const lema = `${word.slice(0, oblOi[1].length)}ой`;
    return {
      lemma: lema,
      kind: 'adjective',
      stem: word,
      conj: '—',
      tables: adjectiveTables(lema),
      notes: [`${word} → ${lema} (adjetivo com -ой tônico).`],
    };
  }
  if (hint === 'adjective' && possessivoRu(word)) {
    const L = /^(божий|третий|господень)$/.test(word) ? word : word[0].toUpperCase() + word.slice(1);
    return { lemma: L, kind: 'adjective', stem: word, conj: '—', tables: adjectiveTables(L), notes: ['Adjetivo possessivo.'] };
  }
  const adjM = hint === 'noun' && /[ие]й$/.test(word) ? null : word.match(/^(.*?)(ый|ой|ий|ая|яя|ое|ее|ые|ие|ую)$/);
    if (adjM && word.length > 4) {
      const end = adjM[2];
      // ERR-370/439: adjetivo tônico em -ой (святой, другой) fica -ой no lema.
      const tonico = ['ой', 'ые', 'ая', 'ое', 'ую', 'ие'].includes(end) && RU_ADJ_OI.has(`${adjM[1].toLowerCase()}ой`);
      const normEnd = tonico
        ? 'ой'
        : ['ый', 'ой', 'ые', 'ая', 'ое'].includes(end)
          ? 'ый'
          : ['ий', 'ие', 'яя', 'ее'].includes(end)
            ? 'ий'
            : end;
      const extraAdjNotes =
        word === 'верующий'
          ? ['Particípio presente ativo do verbo веровать (“crer”), usado como adjetivo ou substantivo (“crente; o que crê”).']
          : [];
      const extraAdjTables =
        word === 'верующий' ? verbTables('веровать', 'веровать').tables : [];
      return {
        lemma: tonico ? `${adjM[1]}ой` : word,
        kind: 'adjective',
        stem: word,
        conj: '—',
        tables: [...extraAdjTables, ...adjectiveTables(adjM[1] + normEnd)],
        notes: [...extraAdjNotes, 'Adjetivo longo (declinável); curto é predicativo (нов, нова).'],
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
        notes: n.notes,
      };
    }
    // ERR-121/139: forma de um verbo de tema alternante (пошёл → пойти,
    // скажу → сказать) ou do mapa do corpus vence a regra mecânica do -л.
    const fullOf = ruFullFormIndex()[word];
    const corpusInf = verbLemma('ru')?.[word];
    const naoVerbo = (!!hint && hint !== 'verb') || (!hint && /^(мою|моем|сей|сею|реки|рой|нежели)$/.test(word));
    const viaLemma = naoVerbo ? undefined : fullOf ?? (corpusInf && corpusInf !== word ? corpusInf : undefined);
    if (viaLemma) {
      const base = analyzeRussianWord(viaLemma);
      if (base && (base.kind === 'verb' || base.kind === 'verb-irregular')) {
        return { ...base, notes: [`Forma flexionada de ${viaLemma}.`, ...base.notes] };
      }
    }
    // Formas do passado de verbos regulares (ex.: начало → начать, читал → читать)
    // Passado: stem + л/ла/ло/ли; stem = infinitivo sem -ть
    const pastVerbMatch = word.match(/^(.*?)(л|ла|ло|ли)$/);
    if (pastVerbMatch && pastVerbMatch[1].length >= 2 && word !== 'нежели') {
      const stem = pastVerbMatch[1];
      // Tentar infinitivos em -ать, -ить, -еть, -уть, -оть, -ыть, -ять, -ти, -чь, -сти
      // Evitar duplicação de vogal temática (ex.: нача + ать → *начаать)
      // ERR-250 (reteste 24/12): сотвори-л ia para *сотвориать (a 1ª tentativa
      // colava -ать no tema que já termina em vogal). Tema em vogal → só -ть.
      const endsInVowel = /[аеиоуыя]$/.test(stem);
      const endings = endsInVowel ? ['ть'] : ['ать', 'ить', 'еть', 'уть', 'оть', 'ыть', 'ять', 'ти', 'чь', 'сти'];
      for (const ending of endings) {
        const infinitive = stem + ending;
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
    [/тись$/, (s) => `${s}ти`],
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
      const reflInf = `${infinitive}${infinitive.endsWith('ти') ? 'сь' : 'ся'}`;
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
const russianIdx = lazyLemmaIndex([...Object.keys(FULL), ...Object.keys(COMPOUND)], (l) => analyzeRussianWord(l));
export const russianLemmaIndex = russianIdx;

export function russianLemmaOfForm(form: string): string[] {
  const surfaces = [form.toLowerCase()];
  return lemmaOfForm(russianIdx(), analyzeRussianWord, isRuVerb, surfaces);
}

/** Tabelas de nome e adjetivo para a palavra que o dicionário diz não ser verbo. */
export const nominalTables = {
  noun: (w: string) => nounTables(w).tables,
  adjective: (w: string) => adjectiveTables(w),
};
