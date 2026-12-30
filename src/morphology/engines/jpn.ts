// Motor de japonês (offline-first, leve, por regras).
// Sem kuromoji (39 MB + dict assíncrono): classifica pela escrita
// (godan/ichidan/する・来る, adjetivo-i, cópula, partícula) e usa o
// desinflexionador existente (utils.deinflectJapaneseVerb) para achar a base.
// Leitura/romaji vêm do wanakana (já no bundle) via FormCell/translit.

import { semProto } from '../semProto';
import JA_PUNCTUAL_JSON from '../../../tabelas/ja/palavras-fixas.json';
import JA_RENYOU_JSON from '../../../tabelas/ja/formas-de-ligacao.json';
import JP_SURFACE_JSON from '../../../tabelas/ja/formas-verbais.json';
import JP_EXTRA_LEX_JSON from '../../../tabelas/ja/palavras-extra.json';
import JAPANESE_KIND_LABEL_JSON from '../../../tabelas/ja/rotulos.json';
import PARTICLES_JSON from '../../../tabelas/ja/particulas.json';
import RU_AMBIG_JSON from '../../../tabelas/ja/verbos-godan-em-ru.json';
import JA_GODAN_READING_JSON from '../../../tabelas/ja/leituras-godan.json';
import JA_ICHIDAN_READING_JSON from '../../../tabelas/ja/leituras-ichidan.json';
import SURU_PREFIX_ROMAJI_JSON from '../../../tabelas/ja/suru-romaji.json';
import SURU_COMPOUND_GLOSS_JSON from '../../../tabelas/ja/suru-glosas.json';
import KURU_TABLES_JSON from '../../../tabelas/ja/verbo-kuru.json';
import JA_ADJECTIVE_READING_JSON from '../../../tabelas/ja/leituras-adjetivos.json';
import { deinflectJapaneseVerb } from '../../utils';
import { table, SEC_VERB, SEC_ADJ, type MorphTable } from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type JapaneseKind =
  | 'verb-godan'
  | 'verb-ichidan'
  | 'verb-irregular'
  | 'adjective-i'
  | 'adjective-na'
  | 'adverb'
  | 'copula'
  | 'particle'
  | 'determiner'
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

export const JAPANESE_KIND_LABEL: Record<JapaneseKind, string> = semProto(JAPANESE_KIND_LABEL_JSON) as unknown as Record<JapaneseKind, string>;

const PARTICLES = new Set<string>(PARTICLES_JSON);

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

const A2O: Record<string, string> = {
  う: 'お', く: 'こ', ぐ: 'ご', す: 'そ', つ: 'と', ぬ: 'の', ぶ: 'ぼ', む: 'も', る: 'ろ',
};

/** Formas além das básicas: ligação, imperativo, condicional, passivo, causativo… */
function outrasFormas(
  display: string,
  linhas: Array<[string, string]>,
  note = 'O passivo e o causativo conjugam-se como verbos ichidan (-れる, -せる → -れた, -せた).',
): MorphTable {
  return table(
    `Outras formas — ${display}`,
    ['categoria', 'forma'],
    linhas,
    note,
    SEC_VERB,
  );
}

// Verbos る ambíguos (godan com e/i antes: 帰る, 切る…): mostra godan + aviso.
// Godan em -eru/-iru escritos em kana (はいる→はいった), que pela vogal pareceriam ichidan.
const GODAN_ER_IR =
  /^(?:はいる|はしる|しる|まいる|かぎる|ののしる|あざける|しげる|まじる|混じる|交じる|みなぎる|ちぎる|にぎる|うらぎる|さえぎる|くつがえる|(?:いき|生き|よみ|ひるが|たち|立ち)かえる|よみがえる|ひるがえる)$/;

const RU_AMBIG = new Set<string>(RU_AMBIG_JSON);

function godanTables(display: string, stem: string, last: string): MorphTable[] {
  // Vale também para os compostos: 出て行く → 出て行った.
  const isIku = /(行く|往く|^いく|ていく)$/.test(display);
  // 問う, 請う, 乞う guardam o う: 問うた, 問うて (não *問った).
  const isUta = /[問請乞]う$/.test(display);
  // Honoríficos em -aru: 連用形 em い (くださいます) e imperativo igual a ela (ください).
  const isHonor = /(くださる|下さる|なさる|いらっしゃる|おっしゃる|ござる)$/.test(display);
  const [ta, te] = isIku ? ['った', 'って'] : isUta ? ['うた', 'うて'] : onbinTail(last);
  const i = isHonor ? 'い' : A2I[last] ?? 'き',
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
        : isUta
          ? 'Exceção de 音便: 問う, 請う e 乞う mantêm o う: 問うた／問うて (e não *問った).'
          : isHonor
          ? 'Verbo honorífico: a forma de ligação é em い, não り (くださいます, ください).'
        : isIku
          ? 'Exceção de 音便: 行く → いった／いって (e não *いいた／*いいて). Regra geral: く→いた, う・つ・る→った, ぬ・ぶ・む→んだ, す→した, ぐ→いだ.'
          : 'Passado/te seguem o 音便 da fileira (く→いた, う・つ・る→った, ぬ・ぶ・む→んだ, す→した, ぐ→いだ).',
      SEC_VERB,
    ),
    outrasFormas(display, [
      ['forma de ligação (連用形)', `${stem}${i}`],
      ['passado polido', `${stem}${i}ました`],
      ['negativo polido', `${stem}${i}ません`],
      ['passado negativo', isAru ? 'なかった' : `${stem}${a}なかった`],
      ['negativo literário', isAru ? 'あらず' : `${stem}${a}ず`],
      ['imperativo', isHonor ? `${stem}い` : `${stem}${e}`],
      ['volitivo', `${stem}${A2O[last] ?? 'こ'}う`],
      ['condicional -ば', `${stem}${e}ば`],
      ['condicional -たら', `${stem}${ta}ら`],
      // ある não tem passivo nem causativo.
      ...(isAru
        ? []
        : ([
            ['passivo', `${stem}${a}れる`],
            ['passivo passado', `${stem}${a}れた`],
            ['causativo', `${stem}${a}せる`],
            ['desiderativo', `${stem}${i}たい`],
          ] as Array<[string, string]>)),
    ]),
  ];
}

const JA_GODAN_READING: Record<string, { readings: string[]; glosses: string[] }> = semProto(JA_GODAN_READING_JSON) as unknown as Record<string, { readings: string[]; glosses: string[] }>;

// Leitura e glosa dos verbos ichidan do texto bíblico. Sem isto a tabela
// ficava com 2 colunas enquanto 愛する e os adjetivos-i tinham 4 (M2-BUG-07).
const JA_ICHIDAN_READING: Record<string, { romaji: string; gloss: string }> = semProto(JA_ICHIDAN_READING_JSON) as unknown as Record<string, { romaji: string; gloss: string }>;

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
        // ERR-544: 見れる (forma coloquial) também tem leitura.
        ['potencial', potential, display === '見る' && r ? `${rd('rareru')} / ${rd('reru')}` : rd('rareru'), r ? `poder ${r.gloss}` : '—'],
      ],
      'Ichidan: tira o る e cola a terminação (食べる→食べた/食べない).',
      SEC_VERB,
    ),
    outrasFormas(display, [
      ['forma de ligação (連用形)', stem],
      ['passado negativo', `${stem}なかった`],
      ['negativo literário', `${stem}ず`],
      ['imperativo', `${stem}ろ / ${stem}よ`],
      ['volitivo', `${stem}よう`],
      ['condicional -ば', `${stem}れば`],
      ['condicional -たら', `${stem}たら`],
      ['passivo', `${stem}られる`],
      ['causativo', `${stem}させる`],
      ['desiderativo', `${stem}たい`],
    ], 'O passivo e o causativo conjugam-se como verbos ichidan (-られる, -させる → -られた, -させた).'),
  ];
}

// Romaji e glosa dos compostos de する que aparecem no texto bíblico. O
// paradigma NÃO pode usar as formas nuas (する/した/できる): num composto como
// 愛する a leitura é aisuru e as glosas são de “amar”, não de “fazer/poder”.
const SURU_PREFIX_ROMAJI: Record<string, string> = semProto(SURU_PREFIX_ROMAJI_JSON) as unknown as Record<string, string>;
const SURU_COMPOUND_GLOSS: Record<string, string> = semProto(SURU_COMPOUND_GLOSS_JSON) as unknown as Record<string, string>;

const suruOutras = (display: string): MorphTable => {
  const isBase = display === 'する';
  const p = isBase ? '' : display.slice(0, -2);
  const romaji = isBase ? '' : (SURU_PREFIX_ROMAJI[p] ?? '');
  const hasReading = isBase || (p.length > 0 && p in SURU_PREFIX_ROMAJI && display in SURU_COMPOUND_GLOSS);
  const r = (tail: string) => (isBase ? tail : romaji ? `${romaji}${tail}` : '—');
  const g = isBase ? 'fazer' : (SURU_COMPOUND_GLOSS[display] ?? '—');
  const gs = (f: (x: string) => string) => (hasReading ? f(g) : '—');
  return table(
    `Outras formas — ${display}`,
    ['categoria', 'forma', 'leitura', 'significado'],
    [
      ['forma de ligação (連用形)', `${p}し`, r('shi'), gs((x) => `${x} (ligação)`)],
      ['passado polido', `${p}しました`, r('shimashita'), gs((x) => `${x} (passado polido)`)],
      ['negativo polido', `${p}しません`, r('shimasen'), gs((x) => negarGlosa(x) + ' (polido)')],
      ['passado negativo', `${p}しなかった`, r('shinakatta'), gs((x) => `não ${x} (passado)`)],
      ['negativo literário', `${p}せず`, r('sezu'), gs((x) => `sem ${x} (literário)`)],
      // ERR-641: o romaji não entra na célula da forma (a busca casava ∅).
      ['imperativo', `${p}しろ / ${p}せよ`, hasReading ? `${r('shiro')} / ${r('seyo')}` : '—', gs((x) => `${x}! (imperativo)`)],
      ['volitivo', `${p}しよう`, r('shiyou'), gs((x) => `vamos ${x}`)],
      ['condicional -ば', `${p}すれば`, r('sureba'), gs((x) => `se ${x}`)],
      ['condicional -たら', `${p}したら`, r('shitara'), gs((x) => `quando/se ${x}`)],
      // ERR-248 (reteste 24/12): 創造された (Gn 1) é passivo/honorífico
      // passado; a linha faltava e a forma do texto ficava sem destaque.
      ['passivo / honorífico (-される)', `${p}される`, r('sareru'), gs((x) => `ser ${({ amar: 'amado', criar: 'criado', fazer: 'feito' } as Record<string, string>)[x] ?? x} / honorífico`)],
      ['passivo / honorífico passado (-された)', `${p}された`, r('sareta'), gs((x) => `foi ${({ amar: 'amado', criar: 'criado', fazer: 'feito' } as Record<string, string>)[x] ?? x} / honorífico (passado)`)],
      ['causativo', `${p}させる`, r('saseru'), gs((x) => `fazer ${x}`)],
      ['desiderativo', `${p}したい`, r('shitai'), gs((x) => `querer ${x}`)],
    ],
    'Outras formas frequentes no texto — o destaque marca a que aparece no versículo.',
    SEC_VERB,
  );
};

const SURU_TABLES = (display: string): MorphTable[] => {
  const prefix = display === 'する' ? '' : display.slice(0, -2);
  // Só troca o paradigma quando conhecemos o composto. Superfícies de
  // desflexão ruidosas (ex.: あれする) continuam com o paradigma auxiliar.
  const compound = prefix.length > 0 && prefix in SURU_PREFIX_ROMAJI && display in SURU_COMPOUND_GLOSS;
  if (!compound) {
    return [
      table(
        display === 'する' ? 'する' : `する — ${display}`,
        // ERR-641: leitura e significado em colunas, como nos outros verbos.
        ['categoria', 'forma', 'leitura', 'significado'],
        [
          ['presente', 'する', 'suru', 'fazer'],
          ['passado', 'した', 'shita', 'fez'],
          ['te-form', 'して', 'shite', 'fazendo (forma -te)'],
          ['negativo', 'しない', 'shinai', 'não fazer'],
          ['polido', 'します', 'shimasu', 'fazer (polido)'],
          ['potencial', 'できる', 'dekiru', 'poder fazer'],
        ],
        'する faz compostos (創造する “criar”): a conjugação é sempre do する final.',
        SEC_VERB,
      ),
      suruOutras('する'),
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
        // ERR-364: composto de dois kanji faz o potencial com できる (創造できる).
        Array.from(prefix).length >= 2
          ? ['potencial', `${prefix}できる`, r('dekiru'), `poder ${gloss}`]
          : ['potencial', `${prefix}せる`, r('seru'), `poder ${gloss}`],
      ],
      Array.from(prefix).length >= 2
        ? `Composto de する: ${prefix} + する. A conjugação segue o する final (${prefix}した, ${prefix}して, ${prefix}しない). O potencial de composto de dois kanji é com できる: ${prefix}できる.`
        : `Composto de する: ${prefix} + する. A conjugação segue o する final (${prefix}した, ${prefix}して, ${prefix}しない). Com um kanji, o potencial é ${prefix}せる; できる é só o auxiliar する, não o potencial do composto.`,
      SEC_VERB,
    ),
    suruOutras(display),
  ];
};

const KURU_TABLES: MorphTable[] = KURU_TABLES_JSON as unknown as MorphTable[];

// Leitura e glosa dos adjetivos-i do texto bíblico. A tabela precisa trazer a
// leitura em coluna própria: a romanização automática das células converte só
// o okurigana e deixa o kanji intacto (美しい → “美shii”), e a forma polida com
// “ / ” virava um “/” órfão. Aqui cada linha tem romaji e significado completos.
const JA_ADJECTIVE_READING: Record<
  string,
  { romaji: string; gloss: string; neg: string; adv: string }
> = semProto(JA_ADJECTIVE_READING_JSON) as unknown as Record<
  string,
  { romaji: string; gloss: string; neg: string; adv: string }
>;

/** Leitura dos adjetivos-na mais comuns na Bíblia (o radical, sem な). */
const NA_ADJ: Record<string, [string, string]> = {
  静か: ['shizuka', 'quieto; calmo; tranquilo'],
  豊か: ['yutaka', 'rico; abundante'],
  確か: ['tashika', 'certo; seguro'],
  明らか: ['akiraka', 'claro; evidente'],
  穏やか: ['odayaka', 'sereno; manso'],
  安らか: ['yasuraka', 'em paz; tranquilo'],
  清らか: ['kiyoraka', 'puro; limpo'],
  愚か: ['oroka', 'tolo; insensato'],
  聖: ['sei', 'santo; sagrado'],
};
const NA_ADJ_READING: Record<string, string> = Object.fromEntries(Object.entries(NA_ADJ).map(([k, v]) => [k, v[0]]));

function naAdjTables(stem: string, display: string): MorphTable[] {
  const r = NA_ADJ_READING[stem] ?? '';
  const rd = (tail: string) => (r ? `${r}${tail}` : '');
  if (display.endsWith('なる')) {
    return [
      table(
        `Adjetivo-na (forma literária) — ${display}`,
        ['categoria', 'forma', 'leitura'],
        [
          ['atributivo literário', display, rd(' naru')],
        ],
        'なる é o atributivo literário (聖なる神 = o Deus santo), comum no texto bíblico.',
        SEC_ADJ,
      ),
    ];
  }
  // ERR-544: coluna de significado, como no adjetivo-i (大きい).
  const g = NA_ADJ[stem]?.[1].split(';')[0].trim() ?? '';
  const sg = (f: (x: string) => string) => (g ? f(g) : '—');
  return [
    table(
      `Adjetivo-na — ${stem}`,
      ['categoria', 'forma', 'leitura', 'significado'],
      [
        ['forma de dicionário', stem, r, sg((x) => x)],
        ['predicado (だ)', `${stem}だ`, rd(' da'), sg((x) => `é ${x}`)],
        ['atributivo (な)', `${stem}な`, rd(' na'), sg((x) => `${x} (antes do nome)`)],
        ['negativo', `${stem}ではない`, rd(' de wa nai'), sg((x) => `não é ${x}`)],
        ['passado', `${stem}だった`, rd(' datta'), sg((x) => `era ${x}`)],
        ['passado negativo', `${stem}ではなかった`, rd(' de wa nakatta'), sg((x) => `não era ${x}`)],
        ['advérbio (に)', `${stem}に`, rd(' ni'), sg((x) => `de modo ${x}`)],
        ['polido', `${stem}です`, rd(' desu'), sg((x) => `é ${x} (polido)`)],
      ],
      'Adjetivo-na: o radical (静か) recebe な antes do nome (静かな夜) e だ/です no predicado.',
      SEC_ADJ,
    ),
  ];
}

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
      display === '良い'
        ? 'Adjetivo-i irregular: também ocorre na variante coloquial いい (ii), com as mesmas formas flexionadas no radical よ (よかった, よくない, よく).'
        : 'Adjetivo-i flexiona como verbo (美しい→美しかった). Adjetivo-na usa な + だ (静かな).',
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
    if (GODAN_ER_IR.test(base)) return { kind: 'verb-godan', stem, last };
    if (/[えけげせぜてでねへべぺめれいきぎしじちぢにひびぴみり]/.test(prev)) {
      return {
        kind: 'verb-ichidan',
        stem,
        note: RU_AMBIG.has(base)
          ? 'Godan com e/i antes (帰る, 切る…): acima ichidan; se for godan, o passado é -った (帰った).'
          : undefined,
      };
    }
    // 進み出る, 心得る, 顧みる…: composto de um ichidan de um kanji só.
    if (stem.length > 1 && /[出得見着寝似]/.test(prev)) return { kind: 'verb-ichidan', stem };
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
  const JA_PUNCTUAL: Record<string, { lemma: string; kind: JapaneseKind; gloss?: string }> = semProto(JA_PUNCTUAL_JSON) as unknown as Record<string, { lemma: string; kind: JapaneseKind; gloss?: string }>;
  const punt = JA_PUNCTUAL[word];
  if (punt) {
    // Forma de verbo ou adjetivo-i: a tabela útil é a do lema inteiro, não a linha forma → lema.
    if (punt.kind.startsWith('verb-') && punt.lemma !== word) {
      const base = analyzeJapaneseWord(punt.lemma, { posHint: 'verb' });
      if (base?.kind.startsWith('verb-'))
        return { ...base, notes: [`“${word}” é forma flexionada de ${punt.lemma}.`, ...base.notes], gloss: punt.gloss };
    }
    if (punt.kind === 'adjective-i' && punt.lemma !== word) {
      const base = analyzeJapaneseWord(punt.lemma, { posHint: 'adjective' });
      if (base?.kind === 'adjective-i')
        return { ...base, notes: [`“${word}” é forma flexionada de ${punt.lemma}.`, ...base.notes], gloss: punt.gloss };
    }
    return {
      lemma: punt.lemma,
      kind: punt.kind,
      tables: [
        table(
          `${punt.kind === 'adverb' ? 'Advérbio' : punt.kind === 'particle' ? 'Partícula' : punt.kind === 'conjunction' ? 'Conjunção' : punt.kind === 'verb-godan' || punt.kind === 'verb-ichidan' || punt.kind === 'verb-irregular' ? 'Verbo' : punt.kind === 'adjective-i' ? 'Adjetivo-i' : 'Substantivo'} — ${word}`,
          ['forma', 'lema'],
          [[word, punt.lemma]],
          undefined,
        ),
      ],
      notes: [`${word} → lema ${punt.lemma} (${punt.kind}); ${punt.gloss ?? ''}`],
      gloss: punt.gloss,
    };
  }

  // ERR-124/132/142: forma de ligação (連用形) e forma -te de verbos comuns.
  // Antes da leitura verbal direta, que lia 知って como 知く.
  const JA_RENYOU: Record<string, string> = semProto(JA_RENYOU_JSON) as unknown as Record<string, string>;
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
          ...(SURU_COMPOUND_GLOSS[word] ? { gloss: SURU_COMPOUND_GLOSS[word] } : {}),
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
      return {
      lemma: word,
      kind: 'adjective-i',
      tables: adjTables(word, stem),
      notes: word === '良い' ? ['Variante coloquial: いい (ii) — usa as mesmas formas flexionadas com radical よ (よかった, よくない, よく).'] : [],
    };
    }
    // ERR-294 (reteste 25/12): adjetivo-na (静か) e o atributivo literário em
    // なる (聖なる) não são verbos nem palavras sem flexão.
    const naStem = /^[\u4E00-\u9FFF]+[ぁ-ん]*なる$/.test(word) ? word.slice(0, -2) : /[\u4E00-\u9FFF]/.test(word) && !/[いうくすつぬふむゆるぐぶ]$/.test(word) ? word.replace(/[なだ]$/, '') : '';
    if (naStem) {
      const gloss = NA_ADJ[naStem]?.[1];
      return { lemma: word, kind: 'adjective-na', tables: naAdjTables(naStem, word), notes: [], ...(gloss ? { gloss } : {}) };
    }
  }
  // ERR-544: adjetivos-na conhecidos (静か, 静かな, 静かだ, 静かに...) mesmo sem posHint.
  if (hint !== 'verb' && hint !== 'noun') {
    const naCand = word.replace(/[なだに]$/, '');
    if (NA_ADJ[naCand]) {
      const gloss = NA_ADJ[naCand][1];
      return {
        lemma: naCand,
        kind: 'adjective-na',
        tables: naAdjTables(naCand, word),
        notes: [`Adjetivo-na (${naCand}): usa な antes do substantivo e だ/です no predicado.`],
        gloss,
      };
    }
  }
  // Formas bíblicas fora de João 1 (Mateus 5) que a desflexão geral não alcança.
  // Antes de classifyAsVerb: 乏しく termina em く e seria lido como verbo godan.
  const JP_SURFACE: Record<string, string> = semProto(JP_SURFACE_JSON) as unknown as Record<string, string>;
  const JP_EXTRA_LEX: Record<string, { kind: JapaneseKind; lemma: string; note: string }> = semProto(JP_EXTRA_LEX_JSON) as unknown as Record<string, { kind: JapaneseKind; lemma: string; note: string }>;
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
            ['presente', 'だ / です'],
            ['passado', 'だった / でした'],
            ['negativo', 'ではない / ではありません'],
            ['hipotético', 'だろう / でしょう'],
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
        ...(SURU_COMPOUND_GLOSS[word] ? { gloss: SURU_COMPOUND_GLOSS[word] } : {}),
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
    return {
      lemma: word,
      kind: 'adjective-i',
      tables: adjTables(word, stem),
      notes: word === '良い' ? ['Variante coloquial: いい (ii) — usa as mesmas formas flexionadas com radical よ (よかった, よくない, よく).'] : [],
    };
  }
  // 得た, 出なかった, 着よ: ichidan de um kanji só (o tema é o próprio kanji).
  const curto = word.match(/^([\u4E00-\u9FAF])(?:た|て|ない|なかった|ます|ました|ません|ず|よ|ろ|よう|れば|たら|られる|させる|たい)$/);
  if (curto && Object.prototype.hasOwnProperty.call(JA_ICHIDAN_READING, `${curto[1]}る`)) {
    const base = analyzeJapaneseWord(`${curto[1]}る`, { posHint: 'verb' });
    if (base) return { ...base, notes: [`“${word}” é forma flexionada de ${curto[1]}る.`, ...base.notes] };
  }
  // Forma clássica/literária 言いて (de 言う): evita que a desflexão invente 言く.
  if (word === '言いて') {
    const base = analyzeJapaneseWord('言う', { posHint: 'verb' });
    if (base) return { ...base, notes: ['“言いて” é forma clássica/literária (連用形 + て) de 言う.', ...base.notes] };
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
