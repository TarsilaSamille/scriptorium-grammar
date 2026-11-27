// Código extraído de Bible Reader Web (utils/asianText.ts), sem dependências de UI.
// Mantido idêntico para preservar o comportamento dos motores.

export const deinflectJapaneseVerb = (c: string): string[] => {
  const out: string[] = [];
  const push = (s: string) => {
    if (s && s !== c && !out.includes(s)) out.push(s);
  };
  if (/^[\s、。！？「」『』（）,.!?;:-]*$/.test(c)) return out;
  // Kana solto: forma direta (あった → ある; して → する).
  const STANDALONE: Record<string, string[]> = {
    あった: ['ある'],
    いった: ['いく', 'いう'],
    した: ['する'],
    して: ['する'],
    しない: ['する'],
    しなかった: ['する'],
    しよう: ['する'],
    すれば: ['する'],
    された: ['する'],
    される: ['する'],
    している: ['する'],
    していた: ['する'],
    きて: ['くる'],
    きた: ['くる'],
    こられた: ['くる'],
    おられた: ['おる', 'いる'],
    おられる: ['おる', 'いる'],
    おられ: ['おる', 'いる'],
    照す: ['照らす'],
    生れた: ['生まれる'],
  };
  if (STANDALONE[c]) for (const s of STANDALONE[c]) push(s);
  // する-compostos (創造された → 創造する).
  for (const [suf, rep] of [
    ['された', 'する'],
    ['される', 'する'],
    ['させる', 'する'],
    ['させた', 'する'],
    ['した', 'する'],
    ['して', 'する'],
    ['しない', 'する'],
    ['しなかった', 'する'],
    ['しよう', 'する'],
    ['すれば', 'する'],
  ] as [string, string][]) {
    if (c.endsWith(suf) && c.length > suf.length) {
      push(c.slice(0, -suf.length) + rep);
      push(c.slice(0, -suf.length));
    }
  }
  // godan fileira-a (言われた → 言う).
  const AROW: Record<string, string> = {
    わ: 'う',
    か: 'く',
    が: 'ぐ',
    さ: 'す',
    た: 'つ',
    な: 'ぬ',
    は: 'う',
    ま: 'む',
    や: 'う',
    ら: 'る',
    ば: 'ぶ',
  };
  const EROW: Record<string, string> = {
    え: 'う',
    け: 'く',
    げ: 'ぐ',
    せ: 'す',
    て: 'つ',
    ね: 'ぬ',
    め: 'む',
    れ: 'る',
    べ: 'ぶ',
  };
  for (const suf of [
    'われた',
    'われる',
    'わせる',
    'わせた',
    'わせ',
    'わない',
    'わなかった',
    'わず',
    'かれた',
    'かれる',
    'かせる',
    'かせた',
    'かせ',
    'かない',
    'かなかった',
    'かず',
    'がれた',
    'がれる',
    'がない',
    'がなかった',
    'がず',
    'された',
    'される',
    'させる',
    'させた',
    'させ',
    'さない',
    'さなかった',
    'さず',
    'たれた',
    'たれる',
    'たない',
    'たなかった',
    'たず',
    'なれた',
    'なれる',
    'なない',
    'ななかった',
    'まれた',
    'まれる',
    'まない',
    'まなかった',
    'まず',
    'られた',
    'られる',
    'らせた',
    'らせる',
    'らせ',
    'らない',
    'らなかった',
    'らず',
    'ばれた',
    'ばれる',
    'ばない',
    'ばなかった',
    'ばず',
  ]) {
    if (c.endsWith(suf) && c.length > suf.length) {
      const base = AROW[suf[0]];
      if (base) push(c.slice(0, -suf.length) + base);
    }
  }
  if (c.endsWith('ば') && c.length >= 3) {
    const base = EROW[c[c.length - 2]];
    if (base) push(c.slice(0, -2) + base);
  }
  // ichidan (食べられた → 食べる).
  for (const suf of [
    'させられた',
    'させられる',
    'させられ',
    'られた',
    'られる',
    'させる',
    'させた',
    'させ',
    'ます',
    'ました',
    'ません',
    'ましょう',
    'ない',
    'なかった',
    'られる',
    'れる',
    'せる',
    'れば',
    'ず',
  ]) {
    if (c.endsWith(suf) && c.length > suf.length) push(c.slice(0, -suf.length) + 'る');
  }
  // progressivo (おおっていた → おおう; 動いていた → 動く; 読んでいる → 読む; している → する).
  for (const suf of ['っている', 'っていた', 'っておられる', 'っておられた', 'っておられ']) {
    if (c.endsWith(suf) && c.length > suf.length) {
      const stem = c.slice(0, -suf.length);
      for (const b of ['く', 'う', 'つ', 'る']) push(stem + b);
    }
  }
  for (const suf of ['いている', 'いていた', 'いておられる', 'いておられた', 'いておられ']) {
    if (c.endsWith(suf) && c.length > suf.length) push(c.slice(0, -suf.length) + 'く');
  }
  for (const suf of ['いでいる', 'いでいた', 'いでおられる', 'いでおられた']) {
    if (c.endsWith(suf) && c.length > suf.length) push(c.slice(0, -suf.length) + 'ぐ');
  }
  for (const suf of ['んでいる', 'んでいた', 'んでおられる', 'んでおられた']) {
    if (c.endsWith(suf) && c.length > suf.length) {
      const stem = c.slice(0, -suf.length);
      for (const b of ['む', 'ぶ', 'ぬ']) push(stem + b);
    }
  }
  for (const suf of ['している', 'していた', 'しておられる', 'しておられた']) {
    if (c.endsWith(suf) && c.length > suf.length) {
      push(c.slice(0, -suf.length) + 'する');
      push(c.slice(0, -suf.length) + 'す');
    }
  }
  for (const suf of [
    'ている',
    'ていた',
    'てる',
    'てた',
    'でいる',
    'でいた',
    'ておられた',
    'ておられる',
    'ておられ',
    'ておる',
    'ており',
  ]) {
    if (c.endsWith(suf) && c.length > suf.length) push(c.slice(0, -suf.length) + 'る');
  }
  // passado/te (書いた → 書く, 言った → 言う, 死んだ → 死ぬ;
  // く primeiro: 行った → 行く antes de 行う).
  if (c.endsWith('いた') || c.endsWith('いて')) {
    push(c.slice(0, -2) + 'く');
  }
  if (c.endsWith('いだ') || c.endsWith('いで')) push(c.slice(0, -2) + 'ぐ');
  if (c.endsWith('した') || c.endsWith('して')) push(c.slice(0, -2) + 'す');
  for (const suf of ['った', 'って']) {
    if (c.endsWith(suf) && c.length > suf.length) {
      const stem = c.slice(0, -suf.length);
      for (const b of ['く', 'う', 'つ', 'る']) push(stem + b);
    }
  }
  for (const suf of ['んだ', 'んで']) {
    if (c.endsWith(suf) && c.length > suf.length) {
      const stem = c.slice(0, -suf.length);
      for (const b of ['む', 'ぶ', 'ぬ']) push(stem + b);
    }
  }
  // passado simples residual (来た → 来る; いた → いく/いる; 見て → 見る; 問うて → 問う).
  if ((c.endsWith('うた') || c.endsWith('うて')) && c.length >= 3) push(c.slice(0, -2) + 'う');
  if ((c.endsWith('た') || c.endsWith('て')) && c.length > 2) {
    push(c.slice(0, -1) + 'る');
  } else if (
    c.endsWith('て') &&
    c.length === 2 &&
    c !== 'して' &&
    c !== 'いて' &&
    c !== 'って' &&
    c !== 'んで' &&
    c !== 'いで'
  ) {
    push(c.slice(0, -1) + 'る');
  }
  if (c === 'いた' || c === 'いて') {
    push('いく');
    push('いる');
  }
  // volitivo (語ろう → 語る, 行こう → 行く, 食べよう → 食べる)
  if (c.endsWith('よう') && c.length > 2) push(c.slice(0, -2) + 'る');
  const OROW: Record<string, string> = {
    お: 'う',
    こ: 'く',
    ご: 'ぐ',
    そ: 'す',
    と: 'つ',
    の: 'ぬ',
    ぼ: 'ぶ',
    も: 'む',
    ろ: 'る',
  };
  if (c.endsWith('う') && c.length >= 3) {
    const oBase = OROW[c[c.length - 2]];
    if (oBase) push(c.slice(0, -2) + oBase);
  }
  // adjetivo (美しかった → 美しい; 形なく → ない).
  if (c.endsWith('かった') && c.length > 3) push(c.slice(0, -3) + 'い');
  if (c.endsWith('く') && c.length > 2) push(c.slice(0, -1) + 'い');
  return out;
};
const JA_PARTICLES_2 = [
  'から',
  'まで',
  'より',
  'だけ',
  'ほど',
  'ばかり',
  'など',
  'なら',
  'ても',
  'でも',
  'のに',
  'ので',
  'には',
  'では',
  'へは',
  'とは',
  'にも',
  'へも',
  'とも',
];

// Forma de lookup p/ segmento ruby ou kanji: kanji + okurigana seguinte
// (言 + われた = 言われた → desflexão acha 言う; 初 + め = 初め).
// Não junta partícula nem auxiliar solto (神 + は fica 神, não 神は).

export const transliterateKorean = (text: string): string => {
  const initial = [
    'g',
    'kk',
    'n',
    'd',
    'tt',
    'r',
    'm',
    'b',
    'pp',
    's',
    'ss',
    '',
    'j',
    'jj',
    'ch',
    'k',
    't',
    'p',
    'h',
  ];
  const medial = [
    'a',
    'ae',
    'ya',
    'yae',
    'eo',
    'e',
    'yeo',
    'ye',
    'o',
    'wa',
    'wae',
    'oe',
    'yo',
    'u',
    'wo',
    'we',
    'wi',
    'yu',
    'eu',
    'ui',
    'i',
  ];
  const final = [
    '',
    'g',
    'kk',
    'gs',
    'n',
    'nj',
    'nh',
    'd',
    'l',
    'lg',
    'lm',
    'lb',
    'ls',
    'lt',
    'lp',
    'lh',
    'm',
    'b',
    'bs',
    's',
    'ss',
    'ng',
    'j',
    'ch',
    'k',
    't',
    'p',
    'h',
  ];

  return text
    .split('')
    .map((char) => {
      const code = char.charCodeAt(0) - 44032;
      if (code < 0 || code > 11171) return char;

      const f = Math.floor(code / 588);
      const m = Math.floor((code % 588) / 28);
      const t = code % 28;

      return initial[f] + medial[m] + final[t];
    })
    .join('');
};
