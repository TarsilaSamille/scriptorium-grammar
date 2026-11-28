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
  | 'noun'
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
  const [ta, te] = onbinTail(last);
  const i = A2I[last] ?? 'き',
    e = A2E[last] ?? 'け',
    a = A2A[last] ?? 'か';
  return [
    table(
      `Presente · passado · te-form — ${display}`,
      ['categoria', 'forma'],
      [
        ['presente (dicionário)', display],
        ['passado', `${stem}${ta}`],
        ['te-form', `${stem}${te}`],
        ['negativo', display === 'ある' ? 'ない' : `${stem}${a}ない`],
        ['polido', `${stem}${i}ます`],
        ['potencial', `${stem}${e}る`],
      ],
      'Passado/te seguem o 音便 da fileira (く→いた, う・つ・る→った, ぬ・ぶ・む→んだ, す→した, ぐ→いだ).',
      SEC_VERB,
    ),
  ];
}

function ichidanTables(display: string, stem: string): MorphTable[] {
  return [
    table(
      `Presente · passado · te-form — ${display}`,
      ['categoria', 'forma'],
      [
        ['presente (dicionário)', display],
        ['passado', `${stem}た`],
        ['te-form', `${stem}て`],
        ['negativo', `${stem}ない`],
        ['polido', `${stem}ます`],
        ['passado polido', `${stem}ました`],
        ['polido negativo', `${stem}ません`],
        ['passado polido negativo', `${stem}ませんでした`],
        ['potencial', `${stem}られる`],
      ],
      'Ichidan: tira o る e cola a terminação (食べる→食べた/食べない).',
      SEC_VERB,
    ),
  ];
}

const SURU_TABLES = (display: string): MorphTable[] => [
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

function adjTables(display: string, stem: string): MorphTable[] {
  return [
    table(
      `Adjetivo-i — ${display}`,
      ['categoria', 'forma'],
      [
        ['presente', display],
        ['passado', `${stem}かった`],
        ['negativo', `${stem}くない`],
        ['advérbio', `${stem}く`],
        ['polido', `${stem}いです / ${stem}かったです`],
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
    return { kind: 'verb-godan', stem, last };
  }
  return { kind: 'verb-godan', stem, last };
}

export function analyzeJapaneseWord(input: string): JapaneseAnalysis | null {
  const word = (input || '')
    .trim()
    .replace(/^[。、！？「」『』（）,.!?;:\s]+|[。、！？「」『』（）,.!?;:\s]+$/g, '');
  if (!word) return null;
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
  };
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
      tables: [],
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
