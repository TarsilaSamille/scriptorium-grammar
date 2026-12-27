// Código extraído de Bible Reader Web (utils/asianText.ts), sem dependências de UI.
// Mantido idêntico para preservar o comportamento dos motores.

import { semProto } from '../morphology/semProto';

/**
 * Bases possíveis de um tema em -った/-って, a mais provável primeiro:
 * 行った → 行く, 言った → 言う, 立った → 立つ, 立ち上がった → 立ち上がる.
 */
const basesDeTta = (stem: string): string[] => {
  const ordem = /(?:行|いっ?)$/.test(stem)
    ? ['く', 'う', 'つ', 'る']
    : /(?:[言云買会合思笑歌救従習願洗払扱養争誘奪負失追疑祝酔問舞縫慕戦迷違伴償覆]|向か|味わ|おこな|行な|うしな|ともな|もら|なら|はら|うた|たたか|したが|ねが|おお)$/.test(stem)
      ? ['う', 'る', 'つ', 'く']
      : /(?:[立持待打勝育放断保]|も|ま|う)$/.test(stem)
        ? ['つ', 'る', 'う', 'く']
        : ['る', 'う', 'つ', 'く'];
  return ordem.map((b) => stem + b);
};

// Kana solto: forma direta (あった → ある; して → する).
const JP_STANDALONE: Record<string, string[]> = semProto({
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
  来た: ['来る'],
  照す: ['照らす'],
  生れた: ['生まれる'],
});

export const deinflectJapaneseVerb = (c: string): string[] => {
  const out: string[] = [];
  const push = (s: string) => {
    if (s && s !== c && !out.includes(s)) out.push(s);
  };
  if (/^[\s、。！？「」『』（）,.!?;:-]*$/.test(c)) return out;
  const standalone = JP_STANDALONE[c];
  if (standalone) for (const s of standalone) push(s);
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
      for (const b of basesDeTta(c.slice(0, -suf.length))) push(b);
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
      for (const b of basesDeTta(c.slice(0, -suf.length))) push(b);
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
  // Adjetivo 乏しい tem okurigana -し-: 乏かった/乏く não restauram 乏い.
  if (/^乏/.test(c)) push('乏しい');
  return out;
};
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

  void final;
  // Romanização Revista com as mudanças de som que a leitura exige (ERR-125):
  // 좋았더라 → joatdeora (ㅎ cai antes de vogal, ㅆ neutraliza em t), 좋다 →
  // jota (ㅎ aspira a seguinte), 있나니 → innani (nasalização), 별로 → byeollo.
  const NEUTRAL = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  const LIAISON = ['', 'g', 'kk', 'ks', 'n', 'nj', 'n', 'd', 'r', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'r', 'm', 'b', 'bs', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', ''];
  const chars = Array.from(text);
  const syl = chars.map((char) => {
    const code = char.charCodeAt(0) - 44032;
    if (char.length !== 1 || code < 0 || code > 11171) return null;
    return { f: Math.floor(code / 588), m: Math.floor((code % 588) / 28), t: code % 28 };
  });
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const c = syl[i];
    if (!c) {
      out += chars[i];
      continue;
    }
    const prev = i > 0 ? syl[i - 1] : null;
    const next = i + 1 < chars.length ? syl[i + 1] : null;
    // inicial (pode ter sido absorvida pela sílaba anterior)
    let ini = initial[c.f];
    if (prev && prev.t) {
      if (c.f === 11 && prev.t !== 21) ini = ''; // ligação: a final anterior já virou a inicial
      else if (prev.t === 27 || prev.t === 6 || prev.t === 15) {
        // ㅎ/ㄶ/ㅀ final aspira ㄱ/ㄷ/ㅂ/ㅈ seguinte (않다 → anta, 좋다 → jota)
        if (c.f === 0) ini = 'k';
        else if (c.f === 3) ini = 't';
        else if (c.f === 7) ini = 'p';
        else if (c.f === 12) ini = 'ch';
      }
      if (c.f === 5 && (NEUTRAL[prev.t] === 'l' || NEUTRAL[prev.t] === 'n')) ini = 'l';
    }
    let fin = '';
    if (c.t) {
      if (next && next.f === 11 && c.t !== 21) fin = LIAISON[c.t];
      else if (next && (c.t === 27) && (next.f === 0 || next.f === 3 || next.f === 7 || next.f === 12)) fin = '';
      else if (next && (c.t === 6 || c.t === 15) && (next.f === 0 || next.f === 3 || next.f === 7 || next.f === 12)) fin = NEUTRAL[c.t];
      else if (next && (next.f === 2 || next.f === 6)) {
        // nasalização antes de ㄴ/ㅁ: k→ng, t→n, p→m
        const n = NEUTRAL[c.t];
        fin = n === 'k' ? 'ng' : n === 't' ? 'n' : n === 'p' ? 'm' : n;
      } else if (next && next.f === 5 && NEUTRAL[c.t] === 'n') fin = 'l';
      else fin = NEUTRAL[c.t];
    }
    out += ini + medial[c.m] + fin;
  }
  return out;
};
