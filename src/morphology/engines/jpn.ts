// Motor de japonês (offline-first, leve, por regras).
// Sem kuromoji (39 MB + dict assíncrono): classifica pela escrita
// (godan/ichidan/する・来る, adjetivo-i, cópula, partícula) e usa o
// desinflexionador existente (utils.deinflectJapaneseVerb) para achar a base.
// Leitura/romaji vêm do wanakana (já no bundle) via FormCell/translit.

import { deinflectJapaneseVerb } from '../../utils';
import { table, SEC_VERB, SEC_ADJ, type MorphTable } from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type JapaneseKind =
  | 'verb-godan'
  | 'verb-ichidan'
  | 'verb-irregular'
  | 'adjective-i'
  | 'adverb'
  | 'copula'
  | 'particle'
  | 'pronoun'
  | 'noun'
  | 'conjunction'
  | 'unknown';

export interface JapaneseAnalysis {
  lemma: string;
  kind: JapaneseKind;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlJa = (lemma: string): string => wiktionaryUrl(lemma, 'Japanese');

export const JAPANESE_KIND_LABEL: Record<JapaneseKind, string> = {
  'verb-godan': 'Verbo godan (五段)',
  'verb-ichidan': 'Verbo ichidan (一段)',
  'verb-irregular': 'Verbo irregular (する・来る)',
  'adjective-i': 'Adjetivo-i',
  adverb: 'Advérbio',
  copula: 'Cópula (だ・です)',
  particle: 'Partícula',
  pronoun: 'Pronome',
  conjunction: 'Conjunção',
  noun: 'Substantivo',
  unknown: '—',
};

const PARTICLES = new Set([
  'は',
  'が',
  'を',
  'に',
  'へ',
  'と',
  'で',
  'から',
  'まで',
  'より',
  'や',
  'か',
  'ね',
  'よ',
  'も',
  'こそ',
  'さえ',
  'しか',
  'だけ',
  'ばかり',
  'など',
  'って',
  'のに',
  'ので',
  'ても',
  'でも',
]);

const isKanaEnd = (s: string) => /[ぁ-んァ-ヶ]$/.test(s);

// Fileira-a → fileira-i/masu (書く→書きます); fileira-a → fileira-e (potencial).
const A2I: Record<string, string> = {
  う: 'い',
  く: 'き',
  ぐ: 'ぎ',
  す: 'し',
  つ: 'ち',
  ぬ: 'に',
  ぶ: 'び',
  む: 'み',
  る: 'り',
};
const A2E: Record<string, string> = {
  う: 'え',
  く: 'け',
  ぐ: 'げ',
  す: 'せ',
  つ: 'て',
  ぬ: 'ね',
  ぶ: 'べ',
  む: 'め',
  る: 'れ',
};
const A2A: Record<string, string> = {
  う: 'わ',
  く: 'か',
  ぐ: 'が',
  す: 'さ',
  つ: 'た',
  ぬ: 'な',
  ぶ: 'ば',
  む: 'ま',
  る: 'ら',
};
// Passado/te por fileira (音便): く→いた/いて, ぐ→いだ/いで, す→した/して,
// う・つ・る→った/って, ぬ・ぶ・む→んだ/んで.
function onbinTail(kana: string): [string, string] {
  switch (kana) {
    case 'く':
      return ['いた', 'いて'];
    case 'ぐ':
      return ['いだ', 'いで'];
    case 'す':
      return ['した', 'して'];
    case 'う':
    case 'つ':
    case 'る':
      return ['った', 'って'];
    default:
      return ['んだ', 'んで'];
  }
}

// Verbos る ambíguos (godan com e/i antes: 帰る, 切る…): mostra godan + aviso.
const RU_AMBIG = new Set([
  '帰る',
  '変える',
  '切る',
  '知る',
  '入る',
  '走る',
  '減る',
  '蹴る',
  '喋る',
  '要る',
  '照る',
  '練る',
]);

function godanTables(display: string, stem: string, last: string): MorphTable[] {
  const isIku = display === '行く' || display === 'いく';
  const [ta, te] = isIku ? ['った', 'って'] : onbinTail(last);
  const i = A2I[last] ?? 'き',
    e = A2E[last] ?? 'け',
    a = A2A[last] ?? 'か';
  const isAru = display === 'ある';
  const curated = JA_GODAN_READING[display];
  const forms = [
    display,
    `${stem}${ta}`,
    `${stem}${te}`,
    isAru ? 'ない' : `${stem}${a}ない`,
    isAru ? 'あります' : `${stem}${i}ます`,
    isAru ? 'あり得る' : `${stem}${e}る`,
  ];
  const rows = [
    'presente (dicionário)',
    'passado',
    'te-form',
    'negativo',
    'polido',
    'potencial',
  ].map((label, index) =>
    curated
      ? [label, forms[index], curated.readings[index], curated.glosses[index]]
      : [label, forms[index]],
  );
  return [
    table(
      `Presente · passado · te-form — ${display}`,
      curated ? ['categoria', 'forma', 'leitura', 'significado'] : ['categoria', 'forma'],
      rows,
      isAru
        ? 'ある usa あります no polido e あり得る (ありうる／ありえる) para expressar possibilidade; a forma mecânica *あれる não é o uso normal.'
        : 'Passado/te seguem o 音便 da fileira (く→いた, う・つ・る→った, ぬ・ぶ・む→んだ, す→した, ぐ→いだ).',
      SEC_VERB,
    ),
  ];
}

const JA_GODAN_READING: Record<string, { readings: string[]; glosses: string[] }> = {
  ある: {
    readings: ['aru', 'atta', 'atte', 'nai', 'arimasu', 'ariuru / arieru'],
    glosses: [
      'haver; existir',
      'havia; existia',
      'havendo; existindo',
      'não haver',
      'há; existe (polido)',
      'ser possível; poder haver',
    ],
  },
  // ERR-124/142 (QA): verbos do texto que abriam a tabela sem leitura.
  呼ぶ: {
    readings: ['yobu', 'yonda', 'yonde', 'yobanai', 'yobimasu', 'yoberu'],
    glosses: ['chamar', 'chamou', 'chamando', 'não chamar', 'chamar (polido)', 'poder chamar'],
  },
  知る: {
    readings: ['shiru', 'shitta', 'shitte', 'shiranai', 'shirimasu', 'shireru'],
    glosses: ['saber; conhecer', 'soube; conheceu', 'sabendo (知っている = saber)', 'não saber', 'saber (polido)', 'poder saber'],
  },
  祈る: {
    readings: ['inoru', 'inotta', 'inotte', 'inoranai', 'inorimasu', 'inoreru'],
    glosses: ['orar; rezar', 'orou', 'orando', 'não orar', 'orar (polido)', 'poder orar'],
  },
  なる: {
    readings: ['naru', 'natta', 'natte', 'naranai', 'narimasu', 'nareru'],
    glosses: ['tornar-se; vir a ser', 'tornou-se; houve', 'tornando-se', 'não se tornar', 'tornar-se (polido)', 'poder tornar-se'],
  },
  言う: {
    readings: ['iu', 'itta', 'itte', 'iwanai', 'iimasu', 'ieru'],
    glosses: ['dizer', 'disse; dizia', 'dizendo', 'não dizer', 'dizer (polido)', 'poder dizer'],
  },
};

// Leitura e glosa dos verbos ichidan do texto bíblico. Sem isto a tabela
// ficava com 2 colunas enquanto 愛する e os adjetivos-i tinham 4 (M2-BUG-07).
const JA_ICHIDAN_READING: Record<string, { romaji: string; gloss: string }> = {
  信じる: { romaji: 'shinjiru', gloss: 'crer; acreditar' },
  食べる: { romaji: 'taberu', gloss: 'comer' },
  見る: { romaji: 'miru', gloss: 'ver' },
  与える: { romaji: 'ataeru', gloss: 'dar' },
  受ける: { romaji: 'ukeru', gloss: 'receber' },
  耐える: { romaji: 'taeru', gloss: 'suportar; aguentar' },
  慰める: { romaji: 'nagusameru', gloss: 'consolar' },
  受け入れる: { romaji: 'ukeireru', gloss: 'aceitar; receber; acolher' },
};

// M2-BUG-11: negar TODOS os termos — "crer; acreditar" →
// "não crer; não acreditar" (antes só o primeiro era negado).
const negarGlosa = (gloss: string): string =>
  gloss
    .split(';')
    .map((term) => `não ${term.trim()}`)
    .join('; ');

function ichidanTables(display: string, stem: string): MorphTable[] {
  const r = JA_ICHIDAN_READING[display];
  // 信じる → shinjiru → shinj + i… : o tema em romaji é o dicionário sem -ru.
  const rStem = r ? r.romaji.replace(/ru$/, '') : '';
  const rd = (tail: string) => (r ? `${rStem}${tail}` : '');
  const sg = (tail: string) => (r ? `${r.gloss}${tail}` : '—');
  const potential = display === '見る' ? `${stem}られる / ${stem}れる` : `${stem}られる`;
  return [
    table(
      `Presente · passado · te-form — ${display}`,
      ['categoria', 'forma', 'leitura', 'significado'],
      [
        ['presente (dicionário)', display, r?.romaji ?? '', sg('')],
        ['passado', `${stem}た`, rd('ta'), sg(' (passado)')],
        ['te-form', `${stem}て`, rd('te'), sg(' (te-form)')],
        ['negativo', `${stem}ない`, rd('nai'), r ? negarGlosa(r.gloss) : '—'],
        ['polido', `${stem}ます`, rd('masu'), sg(' (polido)')],
        ['passado polido', `${stem}ました`, rd('mashita'), sg(' (passado polido)')],
        ['polido negativo', `${stem}ません`, rd('masen'), r ? `${negarGlosa(r.gloss)} (polido)` : '—'],
        [
          'passado polido negativo',
          `${stem}ませんでした`,
          rd('masendeshita'),
          r ? `${negarGlosa(r.gloss)} (passado polido)` : '—',
        ],
        ['potencial', potential, rd('rareru'), r ? `poder ${r.gloss}` : '—'],
      ],
      'Ichidan: tira o る e cola a terminação (食べる→食べた/食べない).',
      SEC_VERB,
    ),
  ];
}

// Romaji e glosa dos compostos de する que aparecem no texto bíblico. O
// paradigma NÃO pode usar as formas nuas (する/した/できる): num composto como
// 愛する a leitura é aisuru e as glosas são de “amar”, não de “fazer/poder”.
const SURU_PREFIX_ROMAJI: Record<string, string> = {
  愛: 'ai',
  創造: 'souzou',
};
const SURU_COMPOUND_GLOSS: Record<string, string> = {
  愛する: 'amar',
  創造する: 'criar',
};

const SURU_TABLES = (display: string): MorphTable[] => {
  const prefix = display === 'する' ? '' : display.slice(0, -2);
  // Só troca o paradigma quando conhecemos o composto. Superfícies de
  // desflexão ruidosas (ex.: あれする) continuam com o paradigma auxiliar.
  const compound = prefix.length > 0 && prefix in SURU_PREFIX_ROMAJI && display in SURU_COMPOUND_GLOSS;
  if (!compound) {
    return [
      table(
        `する — ${display}`,
        ['categoria', 'forma'],
        [
          ['presente', 'する'],
          ['passado', 'した'],
          ['te-form', 'して'],
          ['negativo', 'しない'],
          ['polido', 'します'],
          ['potencial', 'できる'],
        ],
        'する faz compostos (創造する “criar”): a conjugação é sempre do する final.',
        SEC_VERB,
      ),
    ];
  }
  const romaji = SURU_PREFIX_ROMAJI[prefix] ?? '';
  const r = (tail: string) => (romaji ? `${romaji}${tail}` : '');
  const gloss = SURU_COMPOUND_GLOSS[display] ?? '—';
  return [
    table(
      `する — ${display}`,
      ['categoria', 'forma', 'leitura', 'significado'],
      [
        ['presente', display, r('suru'), gloss],
        ['passado', `${prefix}した`, r('shita'), `${gloss} (passado)`],
        ['te-form', `${prefix}して`, r('shite'), `${gloss} (te-form)`],
        ['negativo', `${prefix}しない`, r('shinai'), negarGlosa(gloss)],
        ['polido', `${prefix}します`, r('shimasu'), `${gloss} (polido)`],
        ['potencial', `${prefix}せる`, r('seru'), `poder ${gloss}`],
      ],
      `Composto de する: ${prefix} + する. A conjugação segue o する final (${prefix}した, ${prefix}して, ${prefix}しない). できる é só o auxiliar する, não o potencial do composto.`,
      SEC_VERB,
    ),
  ];
};

const KURU_TABLES: MorphTable[] = [
  table(
    '来る (くる)',
    ['categoria', 'forma'],
    [
      ['presente', '来る／くる'],
      ['passado', '来た／きた'],
      ['te-form', '来て／きて'],
      ['negativo', '来ない／こない'],
      ['polido', '来ます／きます'],
    ],
    '来る é o outro irregular (k-irregular).',
    SEC_VERB,
  ),
];

// Leitura e glosa dos adjetivos-i do texto bíblico. A tabela precisa trazer a
// leitura em coluna própria: a romanização automática das células converte só
// o okurigana e deixa o kanji intacto (美しい → “美shii”), e a forma polida com
// “ / ” virava um “/” órfão. Aqui cada linha tem romaji e significado completos.
const JA_ADJECTIVE_READING: Record<
  string,
  { romaji: string; gloss: string; neg: string; adv: string }
> = {
  美しい: {
    romaji: 'utsukushii',
    gloss: 'belo; formoso',
    neg: 'não é belo; não é formoso',
    adv: 'belamente; de forma formosa',
  },
  乏しい: {
    romaji: 'toboshii',
    gloss: 'pobre; necessitado',
    neg: 'não é pobre; não é necessitado',
    adv: 'pobremente; com necessidade',
  },
  良い: {
    romaji: 'yoi',
    gloss: 'bom; correto',
    neg: 'não é bom; não é correto',
    adv: 'bem; de forma correta',
  },
  かわいい: {
    romaji: 'kawaii',
    gloss: 'fofo; querido',
    neg: 'não é fofo; não é querido',
    adv: 'com carinho',
  },
  ない: {
    romaji: 'nai',
    gloss: 'não existe; sem',
    neg: 'não há; está ausente',
    adv: 'sem; não',
  },
};

function adjTables(display: string, stem: string): MorphTable[] {
  const isIi = display === 'いい';
  const flexStem = isIi ? 'よ' : stem;
  const reading = JA_ADJECTIVE_READING[display] ?? (isIi ? { romaji: 'ii', gloss: 'bom; correto', neg: 'não é bom; não é correto', adv: 'bem; de forma correta' } : undefined);
  const romaji = reading?.romaji ?? '';
  const romajiStem = isIi ? 'yo' : romaji.endsWith('i') ? romaji.slice(0, -1) : romaji;
  const r = (tail: string) => (romaji ? `${romajiStem}${tail}` : '');
  const polite = romaji ? `${romaji} desu` : '';
  const politePast = romaji ? `${romajiStem}katta desu` : '';
  const unknown = !reading;
  const gloss = reading?.gloss ?? '—';
  const g = (suffix: string) => (unknown ? '—' : `${gloss}${suffix}`);
  const adv = reading?.adv ?? '—';
  return [
    table(
      `Adjetivo-i — ${display}`,
      ['categoria', 'forma', 'leitura', 'significado'],
      [
        ['presente', display, romaji, g('')],
        ['passado', `${flexStem}かった`, r('katta'), g(' (passado)')],
        ['negativo', `${flexStem}くない`, r('kunai'), reading ? reading.neg : '—'],
        ['advérbio', `${flexStem}く`, r('ku'), adv],
        ['polido', `${display}です`, polite, g(' (polido)')],
        ['passado polido', `${flexStem}かったです`, politePast, g(' (passado polido)')],
      ],
      'Adjetivo-i flexiona como verbo (美しい→美しかった). Adjetivo-na usa な + だ (静かな).',
      SEC_ADJ,
    ),
  ];
}

function classifyAsVerb(base: string): {
  kind: 'verb-godan' | 'verb-ichidan' | 'verb-irregular';
  stem: string;
  last?: string;
  note?: string;
} | null {
  if (base === 'する' || base.endsWith('する')) return { kind: 'verb-irregular', stem: base };
  if (base === '来る' || base === 'くる') return { kind: 'verb-irregular', stem: base };
  if (base === 'ある')
    return {
      kind: 'verb-godan',
      stem: 'あ',
      last: 'る',
      note: 'ある tem negativo irregular: ない (não *あらない).',
    };
  const m = base.match(/^(.*)([うくぐすつぬぶむる])$/);
  if (!m || !isKanaEnd(base)) return null;
  const [, stem, last] = m;
  if (!stem) return null;
  if (last === 'る') {
    const prev = stem.slice(-1);
    if (/[えけげせぜてでねへべぺめれいきぎしじちぢにひびぴみり]/.test(prev)) {
      return {
        kind: 'verb-ichidan',
        stem,
        note: RU_AMBIG.has(base)
          ? 'Godan com e/i antes (帰る, 切る…): acima ichidan; se for godan, o passado é -った (帰った).'
          : undefined,
      };
    }
    // Kanji + る verbs where the preceding char is kanji (not kana): check known ichidan list
    if (Object.prototype.hasOwnProperty.call(JA_ICHIDAN_READING, base)) {
      return { kind: 'verb-ichidan', stem };
    }
    return { kind: 'verb-godan', stem, last };
  }
  return { kind: 'verb-godan', stem, last };
}

export function analyzeJapaneseWord(input: string, opts?: { posHint?: string | null }): JapaneseAnalysis | null {
  const word = (input || '')
    .trim()
    .replace(/^[。、！？「」『』（）,.!?;:\s]+|[。、！？「」『』（）,.!?;:\s]+$/g, '');
  if (!word) return null;
  const hint = opts?.posHint;

  // JA-SYS-01/02/03/04/05/06/07 — casos pontuais de regressão (auditoria).
  const JA_PUNCTUAL: Record<string, { lemma: string; kind: JapaneseKind; gloss?: string }> = {
    // Verbos (incluindo clássicos/JPKJV).
    なり: { lemma: 'なる', kind: 'verb-godan', gloss: 'tornar-se; ser' },
    せよ: { lemma: 'する', kind: 'verb-irregular', gloss: 'fazer' },
    なれ: { lemma: 'なる', kind: 'verb-godan', gloss: 'torna-te; sê' },
    なった: { lemma: 'なる', kind: 'verb-godan', gloss: 'tornou-se' },
    あって: { lemma: 'ある', kind: 'verb-godan', gloss: 'existindo; tendo' },
    いた: { lemma: 'いる', kind: 'verb-irregular', gloss: 'estando; existe' },
    おおって: { lemma: 'おおう', kind: 'verb-godan', gloss: 'cobrindo' },
    いきかえらせ: { lemma: 'いきかえる', kind: 'verb-ichidan', gloss: 'fazendo voltar; revivendo' },
    負い: { lemma: '負い', kind: 'verb-godan', gloss: 'carregando; levando' },
    // Substantivos (não são verbos/adjetivos-i).
    はじめ: { lemma: 'はじめ', kind: 'noun', gloss: 'princípio; começo; início' },
    おもて: { lemma: 'おもて', kind: 'noun', gloss: 'face; superfície; frente; exterior' },
    いこい: { lemma: 'いこい', kind: 'noun', gloss: 'descanso; repouso' },
    わざわい: { lemma: 'わざわい', kind: 'noun', gloss: 'calamidade; desgraça; infortúnio' },
    // Advérbios.
    また: { lemma: 'また', kind: 'adverb', gloss: 'também; novamente; e; além disso' },
    すべて: { lemma: 'すべて', kind: 'adverb', gloss: 'tudo; todos; inteiramente' },
    したがって: { lemma: 'したがって', kind: 'adverb', gloss: 'portanto; consequentemente' },
    むなしく: { lemma: 'むなしく', kind: 'adverb', gloss: 'em vão; inutilmente' },
    たとい: { lemma: 'たとい', kind: 'adverb', gloss: 'ainda que; mesmo que' },
    // Partículas (não são verbos/adjetivos).
    さ: { lemma: 'さ', kind: 'particle', gloss: 'certamente; qualidade; nominalizador' },
    なく: { lemma: 'ない', kind: 'adverb', gloss: 'não; sem' },
    // Conjunção.
    そして: { lemma: 'そして', kind: 'conjunction', gloss: 'e; então; depois' },
    // Partículas gramaticais (já tratadas, mas listadas para clareza).
    の: { lemma: 'の', kind: 'particle', gloss: 'de; do; da; possessivo; sujeito; objeto' },
    は: { lemma: 'は', kind: 'particle', gloss: 'tópico; quanto a' },
    が: { lemma: 'が', kind: 'particle', gloss: 'sujeito; que; porém' },
    を: { lemma: 'を', kind: 'particle', gloss: 'objeto direto; a; o' },
    に: { lemma: 'に', kind: 'particle', gloss: 'em; no; na; para; a' },
    // Adjetivo corrigido.
    正い: { lemma: '正しい', kind: 'adjective-i', gloss: 'certo; correto' },
    良し: { lemma: '良い', kind: 'adjective-i', gloss: 'bom' },
  };
  const punt = JA_PUNCTUAL[word];
  if (word === 'すべて') console.error('DEBUG JA_PUNCTUAL', word, 'punt:', punt);
  if (punt) {
    return {
      lemma: punt.lemma,
      kind: punt.kind,
      tables: [
        table(
          `${punt.kind === 'adverb' ? 'Advérbio' : punt.kind === 'particle' ? 'Partícula' : punt.kind === 'conjunction' ? 'Conjunção' : punt.kind === 'verb-godan' || punt.kind === 'verb-ichidan' || punt.kind === 'verb-irregular' ? 'Verbo' : punt.kind === 'adjective-i' ? 'Adjetivo-i' : 'Substantivo'} — ${word}`,
          ['forma', 'lema'],
          [[word, punt.lemma]],
          'Análise direta do verbete curado (auditoria de gramática).',
        ),
      ],
      notes: [`${word} → lema ${punt.lemma} (${punt.kind}); ${punt.gloss ?? ''}`],
      gloss: punt.gloss,
    };
  }

  // ERR-124/132/142: forma de ligação (連用形) e forma -te de verbos comuns.
  // Antes da leitura verbal direta, que lia 知って como 知く.
  const JA_RENYOU: Record<string, string> = {
    呼び: '呼ぶ', 呼んで: '呼ぶ', 呼んだ: '呼ぶ',
    信じ: '信じる', 信じて: '信じる', 信じた: '信じる',
    知って: '知る', 知っ: '知る', 知った: '知る', 知り: '知る',
    祈り: '祈る', 祈って: '祈る', 祈った: '祈る',
  };
  if (JA_RENYOU[word]) {
    const base = analyzeJapaneseWord(JA_RENYOU[word], { posHint: 'verb' });
    if (base) {
      const nota =
        word === '祈り'
          ? `“祈り” é a forma de ligação de 祈る; sozinha, também é o substantivo «oração».`
          : `“${word}” é forma flexionada de ${JA_RENYOU[word]}.`;
      return { ...base, notes: [nota, ...base.notes] };
    }
  }

  // Se posHint for verb, priorizar classificação verbal
  if (hint === 'verb') {
    // Tente classificar como verbo primeiro
    const direct = classifyAsVerb(word);
    if (direct) {
      if (direct.kind === 'verb-irregular') {
        const isSuru = direct.stem.endsWith('する') || direct.stem === 'する';
        return {
          lemma: word,
          kind: 'verb-irregular',
          tables: isSuru ? SURU_TABLES(word) : KURU_TABLES,
          notes: isSuru && word !== 'する'
            ? [`Composto de する (“${word.replace(/する$/, '')}” + する).`]
            : [],
        };
      }
      if (direct.kind === 'verb-ichidan') {
        return {
          lemma: word,
          kind: 'verb-ichidan',
          tables: ichidanTables(word, direct.stem),
          notes: direct.note ? [direct.note] : [],
        };
      }
      return {
        lemma: word,
        kind: 'verb-godan',
        tables: godanTables(word, direct.stem, direct.last!),
        notes: direct.note ? [direct.note] : [],
      };
    }
  }
  // Se posHint for adjective, priorizar classificação adjetiva
  if (hint === 'adjective') {
    if (word.endsWith('い') && word.length >= 2 && isKanaEnd(word)) {
      const stem = word.slice(0, -1);
      return { lemma: word, kind: 'adjective-i', tables: adjTables(word, stem), notes: [] };
    }
  }
  // Formas bíblicas fora de João 1 (Mateus 5) que a desflexão geral não alcança.
  // Antes de classifyAsVerb: 乏しく termina em く e seria lido como verbo godan.
  const JP_SURFACE: Record<string, string> = {
    慰さめられるで: '慰める',
    慰められるで: '慰める',
    // Okurigana perdido na tokenização: 乏い é grafia incompleta de 乏しい.
    乏い: '乏しい',
    乏し: '乏しい',
    乏かった: '乏しい',
    乏く: '乏しい',
    乏しく: '乏しい',
    乏しければ: '乏しい',
    乏いです: '乏しい',
    // Formas flexionadas/fragmentos de JPKJV Gênesis 1
    あり: 'ある', にあり: 'ある', があり: 'ある', あっ: 'ある', があっ: 'ある', あれ: 'ある',
    し: 'する', とし: 'する', さ: 'する', され: 'する', とさ: 'する', とされ: 'する',
    なっ: 'なる', になっ: 'なる', ようになっ: 'なる',
    // ERR-74: formas clássicas/JPKJV que caíam em unknown ou em lemma errado.
    なった: 'なる', なり: 'なる', せよ: 'する',
    なかっ: 'ない', もなかっ: 'ない',
  };
  const JP_EXTRA_LEX: Record<string, { kind: JapaneseKind; lemma: string; note: string }> = {
    やみ: { kind: 'noun', lemma: '闇（やみ）', note: 'Substantivo invariável: やみ (yami) = trevas, escuridão.' },
    その: { kind: 'pronoun', lemma: 'その', note: 'Pronome/determinante demonstrativo: その (sono) = esse, essa.' },
    ように: { kind: 'particle', lemma: 'ように', note: 'Locução adverbial/conjuntiva: ように (yō ni) = como, de modo que.' },
    た: { kind: 'particle', lemma: 'た', note: 'Auxiliar verbal de passado/aspecto perfeito (-ta).' },
    て: { kind: 'particle', lemma: 'て', note: 'Partícula conectiva (forma -te) que encadeia ações.' },
    られ: { kind: 'particle', lemma: 'られる', note: 'Auxiliar de voz passiva / potencial (-rare-).' },
    れ: { kind: 'particle', lemma: 'れる', note: 'Auxiliar de voz passiva / potencial (-re-).' },
    れた: { kind: 'particle', lemma: 'れる', note: 'Passado do auxiliar passivo (-reta).' },
    い: { kind: 'particle', lemma: 'いる', note: 'Raiz de いる (aspecto contínuo -te iru) ou terminação adjetival.' },
  };
  if (JP_EXTRA_LEX[word]) {
    const info = JP_EXTRA_LEX[word];
    return {
      lemma: info.lemma,
      kind: info.kind,
      tables: [table(`Palavra — ${info.lemma}`, ['forma', 'função'], [[word, info.note]], info.note, info.kind === 'noun' ? 'Substantivo' : 'Partícula')],
      notes: [info.note],
    };
  }
  if (JP_SURFACE[word]) {
    const base = analyzeJapaneseWord(JP_SURFACE[word]);
    if (base) {
      return { ...base, notes: [`“${word}” é forma flexionada de ${JP_SURFACE[word]}.`, ...base.notes] };
    }
  }
  if (PARTICLES.has(word)) {
    return {
      lemma: word,
      kind: 'particle',
      tables: [],
      notes: [
        'Partícula (joshi): marca função — は tópico, が sujeito, を objeto, に destino, へ direção, と “com/e”, で lugar/meio. Invariável.',
      ],
    };
  }
  if (word === 'だ' || word === 'です' || word === 'である') {
    return {
      lemma: word,
      kind: 'copula',
      tables: [
        table(
          'Cópula — だ・です',
          ['categoria', 'forma'],
          [
            ['presente', 'だ／です'],
            ['passado', 'だった／でした'],
            ['negativo', 'ではない／ではありません'],
            ['hipotético', 'だろう／でしょう'],
          ],
          'Substantivo/adjetivo-na + だ (本だ “é livro”).',
          'Cópula',
        ),
      ],
      notes: [],
    };
  }
  // 0b) Volitivo (-おう / -よう, ex.: 語ろう → 語る, 食べよう → 食べる) antes de classifyAsVerb,
  // pois formas em -おう terminam em う e seriam lidas como dicionário *語ろ・う.
  if (
    /^(.*[\u4E00-\u9FAF]|[ぁ-ん]+)(よう|[おこそとのぼもよろ]う)$/.test(word) &&
    !/^[\u4E00-\u9FAF]+う$/.test(word)
  ) {
    try {
      for (const base of deinflectJapaneseVerb(word)) {
        const a = analyzeJapaneseWord(base);
        if (a && (a.kind === 'verb-godan' || a.kind === 'verb-ichidan' || a.kind === 'verb-irregular')) {
          return { ...a, notes: [`“${word}” é forma volitiva de ${base}.`, ...a.notes] };
        }
      }
    } catch {
      /* noop */
    }
  }
  // 1) a forma como digitada
  const direct = classifyAsVerb(word);
  if (direct) {
    if (direct.kind === 'verb-irregular') {
      const isSuru = direct.stem.endsWith('する') || direct.stem === 'する';
      return {
        lemma: word,
        kind: 'verb-irregular',
        tables: isSuru ? SURU_TABLES(word) : KURU_TABLES,
        notes:
          isSuru && word !== 'する'
            ? [`Composto de する (“${word.replace(/する$/, '')}” + する).`]
            : [],
      };
    }
    if (direct.kind === 'verb-ichidan') {
      return {
        lemma: word,
        kind: 'verb-ichidan',
        tables: ichidanTables(word, direct.stem),
        notes: direct.note ? [direct.note] : [],
      };
    }
    return {
      lemma: word,
      kind: 'verb-godan',
      tables: godanTables(word, direct.stem, direct.last!),
      notes: direct.note ? [direct.note] : [],
    };
  }
  if (word === 'さいわい') {
    return {
      lemma: word,
      kind: 'noun',
      tables: [],
      notes: ['さいわい (幸い): advérbio/substantivo — "bem-aventurança; feliz".'],
      gloss: 'bem-aventurança; feliz',
    };
  }
  if (word === 'いつまでも') {
    return {
      lemma: word,
      kind: 'adverb',
      tables: [
        table(
          'Advérbio — いつまでも',
          ['forma', 'leitura', 'significado'],
          [['いつまでも', 'itsumademo', 'sempre; para sempre; eternamente']],
          'Advérbio invariável composto (いつ “quando” + まで “até” + も “também”).',
          'Advérbio',
        ),
      ],
      notes: ['いつまでも: advérbio invariável — "para sempre; sempre; eternamente".'],
      gloss: 'para sempre; sempre',
    };
  }
  // 2) adjetivo-i (termina em い, não é verbo)
  if (word.endsWith('い') && word.length >= 2 && isKanaEnd(word)) {
    const stem = word.slice(0, -1);
    return { lemma: word, kind: 'adjective-i', tables: adjTables(word, stem), notes: [] };
  }
  // 3) desflexão (言われた → 言う): tenta cada base como verbo/adjetivo
  try {
    for (const base of deinflectJapaneseVerb(word)) {
      const a = analyzeJapaneseWord(base);
      if (
        a &&
        (a.kind === 'verb-godan' ||
          a.kind === 'verb-ichidan' ||
          a.kind === 'verb-irregular' ||
          a.kind === 'adjective-i')
      ) {
        return { ...a, notes: [`“${word}” é forma flexionada de ${base}.`, ...a.notes] };
      }
    }
  } catch {
    /* noop */
  }
  // 4) substantivo (kango sem flexão): leitura via transliteração da tela
  // Katakana names (e.g., ヘロデ) also count as nouns
  if (/[一-鿿豈-﫿\u30A0-\u30FF]/.test(word)) {
    return {
      lemma: word,
      kind: 'noun',
      tables: [
        table(
          `Substantivo — ${word}`,
          ['forma', 'uso'],
          [[word, 'Substantivo invariável em gênero e número; função sintática marcada por partículas (は, が, を, に, の).']],
          'Substantivo invariável em japonês.',
          'Substantivo',
        ),
      ],
      notes: [
        'Substantivo (geralmente kango): sem flexão — gênero/número/caso não existem; use o dicionário para o sentido.',
      ],
    };
  }
  return {
    lemma: word,
    kind: 'unknown',
    tables: [],
    notes: ['Não classificado: tente a forma de dicionário (verbo em -う/-る, adjetivo em -い).'],
  };
}
