// Motor local de morfologia do inglês (offline-first).
// Verbo: 12 tempos (simple/continuous/perfect × past/present/future),
// imperativo, infinitivo/gerúndio/particípio + irregulares frequentes
// (be, have, do, go, say...). Substantivo: plural. Adjetivo: comparação.
// Pronomes pessoais. Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
import { semProto } from '../semProto';
import EN_COMPARACAO_IRREGULAR_JSON from '../../../tabelas/en/comparacao-irregular.json';
import KJV_ARCHAIC_MAP_JSON from '../../../tabelas/en/formas-arcaicas.json';
import EN_CORE_EXTRA_JSON from '../../../tabelas/en/palavras-fixas.json';
import ED_DO_TEMA_JSON from '../../../tabelas/en/ed-do-tema.json';
import LEXICALIZED_ING_NOUNS_JSON from '../../../tabelas/en/substantivos-em-ing.json';
import LY_VERBS_JSON from '../../../tabelas/en/verbos-em-ly.json';
import ENGLISH_KIND_LABEL_JSON from '../../../tabelas/en/rotulos.json';
import PHRASAL_JSON from '../../../tabelas/en/phrasal-verbs.json';
import IRREG_JSON from '../../../tabelas/en/verbos-irregulares.json';
import NOME_E_VERBO_JSON from '../../../tabelas/en/nome-e-verbo.json';
import BASE_VERBS_JSON from '../../../tabelas/en/verbos.json';
import IRREG_SURFACE_BASE_JSON from '../../../tabelas/en/formas-verbais.json';
import KNOWN_NOUNS_JSON from '../../../tabelas/en/substantivos.json';
import DUAL_NOUN_VERB_JSON from '../../../tabelas/en/substantivo-ou-verbo.json';
import STRESSED_FINAL_DOUBLE_JSON from '../../../tabelas/en/verbos-dobram-consoante.json';
import PASSADO_ARCAICO_JSON from '../../../tabelas/en/passado-arcaico.json';
import KJV_ETH_JSON from '../../../tabelas/en/kjv-formas-eth.json';
import KJV_IRREGULAR_JSON from '../../../tabelas/en/kjv-formas-irregulares.json';
import KJV_PRONOUNS_JSON from '../../../tabelas/en/kjv-pronomes.json';
import MODALS_JSON from '../../../tabelas/en/verbos-modais.json';
import ADVERBS_JSON from '../../../tabelas/en/adverbios.json';
import INVARIANT_FINAL_S_JSON from '../../../tabelas/en/invariaveis-em-s.json';
import ADJECTIVES_JSON from '../../../tabelas/en/adjetivos.json';
import IRREG_PLURAL_TO_SINGULAR_JSON from '../../../tabelas/en/plurais.json';
import SO_PLURAL_JSON from '../../../tabelas/en/so-plural.json';
import EN_VES_PLURALS_JSON from '../../../tabelas/en/plurais-ves.json';
import EN_IRREG_DEGREE_JSON from '../../../tabelas/en/graus-irregulares.json';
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

export const ENGLISH_KIND_LABEL: Record<EnglishKind, string> = semProto(ENGLISH_KIND_LABEL_JSON) as unknown as Record<EnglishKind, string>;



// Phrasal verbs frequentes na Bíblia (partícula muda o sentido).
const PHRASAL: Record<string, string> = semProto(PHRASAL_JSON) as unknown as Record<string, string>;

// infinitivo → [passado, particípio]
const IRREG: Record<string, [string, string]> = semProto(IRREG_JSON) as unknown as Record<string, [string, string]>;

// Verbos regulares frequentes na Bíblia (forma base sem marca: o reverso só
// acha flexionadas; sem esta lista "believe" caía em substantivo).
const BASE_VERBS = new Set<string>(BASE_VERBS_JSON);
const NOME_E_VERBO = new Set<string>(NOME_E_VERBO_JSON);

// Mapa gerado dos verbetes POS-tagged: born→bear, was→be, etc. Substitui a
// manutenção manual de listas de irregulares — basta o dicionário saber que a
// palavra é VERB e qual é a sua root.
import { verbLemma, verbLemmaVersion } from '../verbLemmas';

// Formas irregulares que não são infinitivo (made → make). Sem este mapa a
// forma "made" caía no fallback e perdia a conjugação completa.
const IRREG_SURFACE_BASE: Record<string, string> = semProto(IRREG_SURFACE_BASE_JSON) as unknown as Record<string, string>;

// Só aceita o mapa gerado quando a root é um infinitivo que o motor conhece:
// evita que rótulos ruidosos do dicionário criem lemas inexistentes.
// O mapa pode ser injetado DEPOIS da avaliação do módulo (bundle Android/web),
// então o derivado é memoizado pela versão do store de verb-lemmas.
let irregSurfaceCache: { version: number; map: Record<string, string> } | undefined;
function irregularSurface(): Record<string, string> {
  const version = verbLemmaVersion();
  if (!irregSurfaceCache || irregSurfaceCache.version !== version) {
    const map: Record<string, string> = semProto({ ...IRREG_SURFACE_BASE });
    for (const [surface, root] of Object.entries(verbLemma('en') ?? {})) {
      // be tem tabela própria (am/art/is…), montada mais adiante: não é um irregular comum.
      if (root !== 'be' && !BASE_VERBS.has(surface) && IRREG[root] && !map[surface]) map[surface] = root;
    }
    irregSurfaceCache = { version, map };
  }
  return irregSurfaceCache.map;
}

// Substantivos conhecidos por entrada léxica (NÃO fallback): palavras que o
// motor deve classificar mesmo sem marca morfológica. Fora daqui, forma
// desconhecida permanece "não analisada" — nunca vira substantivo automático.
const KNOWN_NOUNS = new Set<string>(KNOWN_NOUNS_JSON);

// Substantivo comum também (God is love): verbo primeiro, com aviso.
const DUAL_NOUN_VERB = new Set<string>(DUAL_NOUN_VERB_JSON);

const STRESSED_FINAL_DOUBLE = new Set<string>(STRESSED_FINAL_DOUBLE_JSON);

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

/** thou + presente: speakest, criest, runnest. */
function kjvEstOf(base: string): string {
  if (/^(have|do)$/.test(base)) return base === 'have' ? 'hast' : 'doest / dost';
  if (/^(shall|will)$/.test(base)) return base === 'shall' ? 'shalt' : 'wilt';
  if (base.endsWith('e')) return `${base}st`;
  if (/[^aeiou]y$/.test(base)) return `${base.slice(0, -1)}iest`;
  return shouldDoubleFinalConsonant(base) ? `${base}${base.slice(-1)}est` : `${base}est`;
}

/** thou + passado: walkedst, madest, camest, saidst. */
function kjvPastEstOf(past: string): string {
  if (/(ed|aid|did|had)$/.test(past) && !/^(bled|bred|fed|led|shed|wed|fled|sped)$/.test(past)) return `${past}st`;
  return past.endsWith('e') ? `${past}st` : `${past}est`;
}

// Passados e particípios que a KJV usa ao lado dos de hoje (spake, gat, holpen).
const ARCAICO: Record<string, { past?: string[]; part?: string[]; outras?: string[] }> = semProto(PASSADO_ARCAICO_JSON);

function linhasKjv(base: string, past: string): string[][] {
  const a = Object.hasOwn(ARCAICO, base) ? ARCAICO[base] : {};
  const passados = [...new Set([...past.split('/'), ...(a.past ?? [])])];
  const linhas = [
    ['2ª sg (KJV)', kjvEstOf(base)],
    ['2ª sg passado (KJV)', [...new Set(passados.map(kjvPastEstOf))].join(' / ')],
  ];
  const antigos = [...new Set([...(a.past ?? []), ...(a.part ?? []), ...(a.outras ?? [])])];
  const rotuloAntigo = a.past?.length && !a.part?.length && !a.outras?.length
    ? 'passado (KJV)'
    : 'passado / formas (KJV)';
  if (antigos.length) linhas.push([rotuloAntigo, antigos.join(' / ')]);
  return linhas;
}

function thirdSg(base: string): string {
  if (base === 'have') return 'has';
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
  // see → seeing, hoe → hoeing, dye → dyeing, singe → singeing: o -e não cai.
  if (/(ee|oe|ye)$/.test(base) || base === 'singe') return base + 'ing';
  if (base.endsWith('e') && base !== 'be') return base.slice(0, -1) + 'ing';
  if (shouldDoubleFinalConsonant(base)) return base + base.slice(-1) + 'ing';
  return base + 'ing';
}

// ---- Early Modern English (texto padrão da Bíblia: KJV) --------------------
// O analisador tratava -eth/-est como sufixo nominal e inventava "shineths".
// Aqui as formas arcaicas são lematizadas antes de qualquer heurística de
// substantivo, e os pronomes antigos entram na tabela ao lado dos modernos.
const KJV_ETH: Record<string, string> = semProto(KJV_ETH_JSON) as unknown as Record<string, string>;

const KJV_IRREGULAR: Record<string, string> = semProto(KJV_IRREGULAR_JSON) as unknown as Record<string, string>;

const KJV_PRONOUNS = new Set<string>(KJV_PRONOUNS_JSON);

const MODALS = new Set<string>(MODALS_JSON);

const ADVERBS = new Set<string>(ADVERBS_JSON);

// Palavras invariáveis que terminam em -s sem ser 3ª pessoa nem plural: sem
// esta guarda a regra do -s inventava verbos ("this" → "thi", "always" → "alway").
const INVARIANT_FINAL_S = new Set<string>(INVARIANT_FINAL_S_JSON);

// Adjetivos básicos que caíam no fallback de substantivo ("true" → "trues") ou "Sem classe" ("wise").
const ADJECTIVES = new Set<string>(ADJECTIVES_JSON);

const IRREG_PLURAL_TO_SINGULAR: Record<string, string> = semProto(IRREG_PLURAL_TO_SINGULAR_JSON) as unknown as Record<string, string>;

// Plurais arcaicos da KJV ao lado do plural moderno.
const EN_ARCHAIC_PLURAL: Record<string, string> = { brother: 'brethren', cow: 'kine' };

// ERR-255 (reteste 24/12): formas de 2ª sg da KJV (thou shalt, thou wilt…).
const EN_MODAL_THOU: Record<string, [string, string]> = {
  shall: ['shalt', 'shouldest / shouldst'],
  will: ['wilt', 'wouldest / wouldst'],
  can: ['canst', 'couldest / couldst'],
  may: ['mayest / mayst', 'mightest / mightst'],
  must: ['must', '—'],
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
        ...(EN_MODAL_THOU[word] && EN_MODAL_THOU[word][0] !== word
          ? [
              ['presente 2ª sg (thou, KJV)', EN_MODAL_THOU[word][0]],
              ['passado 2ª sg (thou, KJV)', EN_MODAL_THOU[word][1]],
            ]
          : []),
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
      'Na KJV, thou é sujeito, thee objeto, thy possessivo antes de consoante, thine antes de vogal/h ou predicativo; ye é o sujeito do plural.',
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
    // rideth: ride antes de rid (que daria riddeth).
    for (const c of IRREG[st + 'e'] ? [st + 'e', st] : [st, st + 'e']) {
      // ERR-340: greatest/highest são superlativos do adjetivo, não verbo -est.
      if (kjvM[2] === 'est' && ADJECTIVES.has(c) && !IRREG[c] && !BASE_VERBS.has(c)) {
        return {
          lemma: c,
          kind: 'adjective',
          stem: c,
          conj: '—',
          tables: adjectiveTables(c),
          notes: [`${word}: superlativo de ${c} (the ${word}).`],
        };
      }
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

/** lie “deitar” (lay, lain) e lie “mentir” (lied, lied) são dois verbos. */
function verbTables(display: string, base: string, past: string, part: string, irreg: boolean): MorphTable[] {
  if (base !== 'lie') return verbTablesDe(display, base, past, part, irreg);
  return [
    ...verbTablesDe('lie (deitar-se, jazer)', 'lie', 'lay', 'lain', true),
    ...verbTablesDe('lie (mentir)', 'lie', 'lied', 'lied', false).slice(0, 1),
  ];
}

function verbTablesDe(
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
        ...linhasKjv(base, past),
      ],
      irreg ? 'Verbo irregular (passado/particípio próprios).' : 'Verbo regular (-ed, -ing).',
      SEC_VERB,
    ),
  ];
}

function nounTables(word: string): { tables: MorphTable[]; notes: string[] } {
  const low = word.toLowerCase();
  const IRREG_PL: Record<string, string> = {
    man: 'men',
    woman: 'women',
    child: 'children',
    foot: 'feet',
    tooth: 'teeth',
    mouse: 'mice',
    ox: 'oxen',
    sheep: 'sheep',
    fish: 'fish',
    deer: 'deer',
    species: 'species',
  };
  let plural = word + 's';
  if (IRREG_PL[low]) plural = IRREG_PL[low];
  else if (/(s|x|z|ch|sh)$/.test(low)) plural = word + 'es';
  else if (/[^aeiou]y$/.test(low)) plural = word.slice(0, -1) + 'ies';
  else if (
    /(fe?)$/.test(low) &&
    ['knife', 'wife', 'life', 'leaf', 'loaf', 'thief', 'wolf', 'calf', 'half', 'shelf'].includes(
      low,
    )
  ) {
    plural = word.replace(/fe?$/, 'ves');
  }
  const numberTable = nounNumberTable({ word, plural, note: undefined, section: SEC_NOUN });
  // ERR-255 (reteste 24/12): a KJV usa o plural arcaico "brethren" (~560×);
  // sem a linha, a forma ficava sem destaque e fora da contagem de brother.
  const archaicPl = EN_ARCHAIC_PLURAL[low];
  if (archaicPl) numberTable.rows.push(['plural (arcaico, KJV)', archaicPl]);
  return {
    tables: [numberTable],
    notes: ['Plural: +s; -s/-x/-ch/-sh + -es; consoante+y → -ies; f→-ves (knife→knives).'],
  };
}

function adjectiveTables(word: string): MorphTable[] {
  const low = word.toLowerCase();
  const irr: Record<string, [string, string]> = semProto(EN_COMPARACAO_IRREGULAR_JSON) as unknown as Record<string, [string, string]>;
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
  // ERR-340: monossílabo (great, high, small) só tem -er/-est; *more great não existe.
  const silabas = (low.match(/[aeiouy]+/g) ?? []).length - (/[^aeiou]e$/.test(low) ? 1 : 0);
  const soSintetico = irr[low] || silabas <= 1;
  return [
    table(
      `Adjetivo — ${word}`,
      ['grau', 'forma'],
      [
        ['positivo', word],
        ['comparativo', soSintetico ? comp : `${comp} / more ${word}`],
        ['superlativo', soSintetico ? `the ${sup}` : `the ${sup} / the most ${word}`],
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

const SO_PLURAL = new Set<string>(SO_PLURAL_JSON);

/** words → word, enemies → enemy; nome próprio e plural sem singular ficam como estão. */
function singularRegular(input: string): string | null {
  const w = input.trim();
  if (w !== w.toLowerCase() || !/^[a-z]{4,}$/.test(w) || SO_PLURAL.has(w)) return null;
  if (EN_VES_PLURALS[w]) return EN_VES_PLURALS[w];
  if (!w.endsWith('s') || /(ss|us|is|as|os)$/.test(w)) return null;
  if (/ies$/.test(w) && w.length > 4) return w.slice(0, -3) + 'y';
  if (/(ss|x|z|ch|sh)es$/.test(w)) return w.slice(0, -2);
  return w.slice(0, -1);
}

const EN_VES_PLURALS: Record<string, string> = semProto(EN_VES_PLURALS_JSON) as unknown as Record<string, string>;
const EN_IRREG_DEGREE: Record<string, string> = semProto(EN_IRREG_DEGREE_JSON) as unknown as Record<string, string>;

export function analyzeEnglishWord(input: string, opts?: MorphAnalyzeOptions): EnglishAnalysis | null {
  const word = input.trim().toLowerCase();
  if (!word) return null;
  if (word.includes(';')) {
    const first = word.split(';')[0]?.trim();
    if (first) return analyzeEnglishWord(first, opts);
  }
  const theSup = word.match(/^the\s+([a-z]+)$/);
  if (theSup && (Object.hasOwn(EN_IRREG_DEGREE, theSup[1]) || theSup[1].endsWith('est'))) {
    const sup = analyzeEnglishWord(theSup[1], opts);
    if (sup && sup.kind !== 'unknown') {
      return {
        ...sup,
        gloss: sup.lemma === 'good' ? 'o melhor' : sup.gloss,
        notes: [`Superlativo com artigo definido (“${word}” → ${sup.lemma}).`, ...sup.notes],
      };
    }
  }
  if (word === 'cannot' || word === "can't" || word === 'can’t') {
    return {
      lemma: 'can',
      kind: 'verb-irregular',
      stem: 'can',
      conj: 'modal (contração)',
      tables: [
        table(
          'Verbo modal — can (contração negativa)',
          ['forma', 'construção', 'passado / condicional'],
          [['cannot / can’t', 'can + not', 'could not / couldn’t']],
          'Contração negativa do verbo modal "can" (can + not). Nunca é verbo regular (*cannots, *cannoted, *cannoting).',
          SEC_VERB,
        ),
      ],
      notes: ['Contração modal: can + not.'],
    };
  }
  const possM = word.match(/^([a-z]+)['’]s$/);
  if (possM && possM[1].length >= 2) {
    const baseWord = possM[1];
    const baseRes = analyzeEnglishWord(baseWord, { posHint: 'noun' });
    if (baseRes) {
      return {
        ...baseRes,
        notes: [`Forma possessiva de “${baseWord}” (-’s).`, ...baseRes.notes],
      };
    }
  }
  const posHint = opts?.posHint ?? null;
    const KJV_ARCHAIC_MAP: Record<string, { lemma: string; note: string }> = semProto(KJV_ARCHAIC_MAP_JSON) as unknown as Record<string, { lemma: string; note: string }>;
  const singular = posHint === 'noun' ? singularRegular(input) : null;
  if (singular) {
    const n = nounTables(singular);
    return { lemma: singular, kind: 'noun', stem: singular, conj: '—', tables: n.tables, notes: n.notes };
  }
  if (Object.hasOwn(KJV_ARCHAIC_MAP, word)) {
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
  const EN_CORE_EXTRA: Record<string, { kind: 'noun' | 'verb' | 'adjective' | 'adverb' | 'proper'; plural?: string; gloss: string }> = semProto(EN_CORE_EXTRA_JSON) as unknown as Record<string, { kind: 'noun' | 'verb' | 'adjective' | 'adverb' | 'proper'; plural?: string; gloss: string }>;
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
  const dictLemma = BASE_VERBS.has(word) ? undefined : EN_LOCAL_LEMMA[word] ?? verbLemma('en')?.[word];
  const dictStemOk =
    dictLemma && dictLemma !== word && dictLemma.length >= 3 && word.startsWith(dictLemma.slice(0, -1));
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
    if (word === 'going to') {
      const [past, part] = IRREG.go;
      return {
        lemma: 'go',
        kind: 'verb-irregular',
        stem: 'go',
        conj: '—',
        tables: verbTables('go', 'go', past, part, true),
        notes: [
          'Construção perifrástica de futuro imediato / intenção: be going to + infinitivo (do verbo irregular go).',
        ],
        gloss: 'ir (futuro próximo: be going to)',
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
const ED_DO_TEMA = new Set<string>(ED_DO_TEMA_JSON);
const LEXICALIZED_ING_NOUNS = new Set<string>(LEXICALIZED_ING_NOUNS_JSON);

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
  // plead, proceed, sing: verbo da lista não é forma de *plea/*procee.
  // indeed, seed, naked: o -ed é da própria palavra.
  const ehVerboBase = (BASE_VERBS.has(word) && posHint !== 'noun') || ED_DO_TEMA.has(word) || ((posHint === 'adjective' || posHint === 'noun' || posHint === 'adverb') && /ed$/.test(word));
  const baseM = ehVerboBase ? null : word.match(/^(.*?)(ed|ing|es|s)$/);
  if (baseM) {
    const cand = baseM[1];
    const cand2 = word.endsWith('es') ? word.slice(0, -2) : cand;
    for (const c of [cand + 'e', cand, deDouble(cand), cand2]) {
      if (c === cand + 'e' && baseM[2] !== 'ing') continue;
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
  const flexM = ehVerboBase ? null : word.match(/^(.*?)(ed|ing)$/);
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
  const LY_VERBS = new Set<string>(LY_VERBS_JSON);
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
  // water, crown, rule: sem indicação da frase, a palavra solta é o substantivo.
  if (posHint === 'verb' || (!posHint && BASE_VERBS.has(word) && !NOME_E_VERBO.has(word))) {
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
