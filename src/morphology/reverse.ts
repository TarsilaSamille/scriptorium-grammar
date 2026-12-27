import { isKnownIndonesianRoot, menForm, penForm } from './engines/ind';
// Busca reversa: forma flexionada → lemas candidatos a verificar nas tabelas.
// Só gera candidatos; a verificação (candidato cujas tabelas contêm a forma)
// acontece no GrammarView via ANALYZERS. Limite ~15 candidatos por busca.

const RU_VOWEL_END = /[аяеиоуыэю]$/i;
const RU_VOWEL_START = /^[аяеиоуыэю]/i;
const LAT_VOWEL_END = /[aeiouy]$/i;
const LAT_VOWEL_START = /^[aeiou]/i;

function isImpossibleCandidate(lang: string, stem: string, inf: string): boolean {
  // Russo: tema terminado em vogal (сказа-) não recebe desinência iniciada por vogal (*сказаить, *сказаать)
  if (lang === 'ru' && RU_VOWEL_END.test(stem) && RU_VOWEL_START.test(inf)) return true;
  // Latim: evita colisões vocálicas impossíveis (*loquiare, *amaare, *loquituare)
  if (lang === 'la' && LAT_VOWEL_END.test(stem) && LAT_VOWEL_START.test(inf)) return true;
  // Francês: evita consoante+r + -re (*êtrre, *prendrre, *fairre)
  if (lang === 'fr' && /[bcdfghjklmnpqstvxz]r$/i.test(stem) && inf === 're') return true;
  return false;
}

const FR_KNOWN_IRREGULAR_RE = new Set([
  'être', 'faire', 'dire', 'prendre', 'mettre', 'croire', 'lire', 'écrire',
  'boire', 'vivre', 'suivre', 'naître', 'connaître',
]);

const sortedEndingsCache = new WeakMap<string[], string[]>();

function getSortedEndings(endings: string[]): string[] {
  let cached = sortedEndingsCache.get(endings);
  if (!cached) {
    cached = [...new Set(endings)].sort((a, b) => b.length - a.length);
    sortedEndingsCache.set(endings, cached);
  }
  return cached;
}

function candidatesFromEndings(
  form: string,
  endings: string[],
  infs: string[],
  minStem = 2,
  cap = 15,
  lang = '',
): string[] {
  const low = form.toLowerCase();
  const out: string[] = [];
  const seen = new Set<string>([low]);
  const sorted = getSortedEndings(endings);
  for (const e of sorted) {
    if (!e || !low.endsWith(e) || low.length - e.length < minStem) continue;
    const stem = form.slice(0, form.length - e.length);
    for (const inf of infs) {
      if (isImpossibleCandidate(lang, stem, inf)) continue;
      const c = stem + inf;
      if (!seen.has(c.toLowerCase())) {
        seen.add(c.toLowerCase());
        out.push(c);
      }
    }
    if (out.length >= cap) break;
  }
  return out;
}

const ES_END = [
  'amos',
  'áis',
  'emos',
  'éis',
  'imos',
  'ís',
  'abais',
  'íais',
  'asteis',
  'isteis',
  'ábamos',
  'íamos',
  'áramos',
  'iéramos',
  'aremos',
  'eremos',
  'iremos',
  'aréis',
  'eréis',
  'iréis',
  'arían',
  'erían',
  'irían',
  'ando',
  'iendo',
  'ado',
  'ido',
  'aré',
  'arás',
  'ará',
  'arán',
  'eré',
  'erás',
  'erá',
  'erán',
  'iré',
  'irás',
  'irá',
  'irán',
  'aría',
  'ería',
  'iría',
  'aba',
  'ía',
  'ara',
  'iera',
  'ase',
  'iese',
  'o',
  'as',
  'a',
  'e',
  'es',
  'en',
  'é',
  'ó',
  'í',
  'ió',
  'ad',
  'ed',
  'id',
  'ar',
  'er',
  'ir',
];

const FR_END = [
  'ions',
  'iez',
  'aient',
  'ons',
  'ez',
  'ent',
  'ais',
  'ait',
  'ai',
  'as',
  'a',
  'âmes',
  'âtes',
  'èrent',
  'is',
  'it',
  'îmes',
  'îtes',
  'irent',
  'ont',
  'e',
  'es',
  'ant',
  'é',
  'ée',
  'és',
  'i',
  'ie',
  'is',
  'u',
  'ue',
  'us',
  'er',
  'ir',
  're',
];

const IT_END = [
  'iamo',
  'iate',
  'ano',
  'ono',
  'ate',
  'ete',
  'ite',
  'evo',
  'ava',
  'evo',
  'ammo',
  'aste',
  'arono',
  'emmo',
  'este',
  'erono',
  'immo',
  'iste',
  'irono',
  'ai',
  'asti',
  'ò',
  'ei',
  'esti',
  'é',
  'emmo',
  'este',
  'ebbe',
  'erono',
  'a',
  'e',
  'i',
  'o',
  'ando',
  'endo',
  'ato',
  'uto',
  'ito',
  'are',
  'ere',
  'ire',
];

const PT_END = [
  'amos',
  'ais',
  'am',
  'emos',
  'eis',
  'em',
  'imos',
  'is',
  'astes',
  'estes',
  'ávamos',
  'íamos',
  'áramos',
  'êramos',
  'armos',
  'ermos',
  'irmos',
  'ando',
  'endo',
  'ado',
  'ido',
  'arei',
  'arás',
  'ará',
  'eria',
  'ava',
  'ia',
  'o',
  'as',
  'a',
  'e',
  'es',
  'ei',
  'ou',
  'eu',
  'i',
  'ar',
  'er',
  'ir',
];

const DE_END = ['est', 'st', 'en', 'n', 'e', 't', 'te', 'tet', 'ten', 'test', 'end'];

const LA_END = [
  'bamus',
  'batis',
  'bant',
  'bimus',
  'bitis',
  'bunt',
  'remus',
  'retis',
  'rent',
  'avit',
  'evit',
  'ivit',
  'bam',
  'bas',
  'bat',
  'bo',
  'bis',
  'bit',
  'mus',
  'tis',
  'ant',
  'ent',
  'unt',
  'mini',
  'ntur',
  'rem',
  'res',
  'ret',
  'or',
  'ris',
  'tur',
  'mur',
  'at',
  'et',
  'it',
  'as',
  'es',
  'is',
  'ns',
  'ntis',
  'tum',
  'nt',
  're',
  'o',
  's',
  't',
  'r',
];

// grego: verbais (+ω) e nominais (+ος/+α): dois passes
const GRC_VERB_END = [
  'ομεν',
  'ετε',
  'ουσι',
  'ομεθα',
  'εσθε',
  'ονται',
  'ομαι',
  'εται',
  'εσαι',
  'σθαι',
  'ειν',
  'ναι',
  'σας',
  'σαμεν',
  'σατε',
  'σαν',
  'θην',
  'θης',
  'θη',
  'εις',
  'ει',
  'ες',
  'ον',
  'ου',
  'ων',
  'ουσα',
  'εισα',
  'εν',
  'σα',
  'σε',
  'ω',
  'ς',
  'ν',
  'ι',
];
const GRC_NOUN_END = [
  'ου',
  'ῳ',
  'οι',
  'ους',
  'ων',
  'ην',
  'ης',
  'ας',
  'ατος',
  'ατι',
  'εως',
  'εων',
  'μα',
  'ματος',
  'ος',
  'ον',
  'α',
  'η',
  'ε',
  'υ',
  'ν',
  'ς',
];

const RU_END = [
  'ешь',
  'ет',
  'ем',
  'ете',
  'ют',
  'ишь',
  'ит',
  'им',
  'ите',
  'ят',
  'ла',
  'ло',
  'ли',
  'йте',
  'йте',
  'ю',
  'и',
  'л',
  'й',
  'ать',
  'ять',
  'еть',
  'ить',
  'ть',
  'ти',
  'чь',
];

const HEB_PRE = ['וה', 'וב', 'ול', 'וכ', 'ומ', 'וש', 'וי', 'ה', 'ו', 'ב', 'ל', 'כ', 'מ', 'ש'];
const HEB_SUF = [
  'נו',
  'כם',
  'תם',
  'ים',
  'ות',
  'תי',
  'יך',
  'יו',
  'יה',
  'ך',
  'י',
  'ו',
  'ה',
  'ת',
  'ן',
];

function hebrewCandidates(form: string): string[] {
  const bare = form.replace(/[\u0591-\u05C7]/g, '');
  if (bare.length < 2) return [];
  const FINAL_CH: Record<string, string> = { כ: 'ך', מ: 'ם', נ: 'נ', פ: 'ף', צ: 'ץ' };
  FINAL_CH['נ'] = 'ן';
  const out: string[] = [];
  const seen = new Set<string>([form, bare]);
  const allowFinalHeb = form !== bare;
  const push = (c: string) => {
    if (c.length >= 2 && !seen.has(c)) {
      seen.add(c);
      out.push(c);
    }
    if (allowFinalHeb && c.length === 3) {
      const last = c[2];
      const fin = FINAL_CH[last];
      if (fin && fin !== last) {
        const withFinal = c.slice(0, 2) + fin;
        if (!seen.has(withFinal)) {
          seen.add(withFinal);
          out.push(withFinal);
        }
      }
    }
  };
  for (const pre of HEB_PRE) {
    if (bare.startsWith(pre) && bare.length - pre.length >= 2) {
      const base = bare.slice(pre.length);
      push(base);
      for (const suf of HEB_SUF) {
        if (base.endsWith(suf) && base.length - suf.length >= 2)
          push(base.slice(0, base.length - suf.length));
      }
    }
  }
  for (const suf of HEB_SUF) {
    if (bare.endsWith(suf) && bare.length - suf.length >= 2)
      push(bare.slice(0, bare.length - suf.length));
  }
  return out.slice(0, 15);
}

function arabicCandidates(form: string): string[] {
  const letters = form.replace(/[^ء-غف-ي]/g, '');
  if (letters.length < 3) return [];
  const out: string[] = [];
  const seen = new Set<string>([letters]);
  const push = (c: string) => {
    if (c.length >= 3 && !seen.has(c)) {
      seen.add(c);
      out.push(c);
    }
  };
  // proclíticos: و ف ب ل ك س
  const procl = letters.replace(/^[وفبلكس]+/, '');
  push(procl);
  // prefixos do imperfeito أ ت ي ن (inclusive com sufixo de 2ª ordem)
  const stripSuf = (w: string) => {
    for (const suf of ['ون', 'ين', 'وا', 'ات', 'تم', 'تن', 'نا', 'ت', 'ن', 'ا', 'ي']) {
      if (w.endsWith(suf) && w.length - suf.length >= 3) push(w.slice(0, w.length - suf.length));
    }
  };
  if (/^[أتين]/.test(procl) && procl.length > 3) {
    const bare = procl.slice(1);
    push(bare);
    stripSuf(bare);
  }
  // sufixos: ت وما/وا/ون/ين/ن/ا/وا
  stripSuf(procl);
  return out.slice(0, 8);
}

function englishCandidates(form: string): string[] {
  const low = form.toLowerCase();
  const out: string[] = [];
  const seen = new Set<string>([low]);
  const push = (c: string) => {
    if (c && !seen.has(c)) {
      seen.add(c);
      out.push(c);
    }
  };
  if (low.endsWith('ies') && low.length > 4) push(low.slice(0, -3) + 'y');
  else if (low.endsWith('es') && low.length > 3) {
    push(low.slice(0, -2));
    push(low.slice(0, -1));
  } else if (low.endsWith('s') && low.length > 2 && !low.endsWith('ss')) push(low.slice(0, -1));
  if (low.endsWith('ing') && low.length > 5) {
    const st = low.slice(0, -3);
    push(st);
    push(st + 'e');
    if (/(.)\1$/.test(st)) push(st.slice(0, -1)); // running → run
  }
  if (low.endsWith('ed') && low.length > 4) {
    const st = low.slice(0, -2);
    push(st);
    push(st + 'e');
    if (low.endsWith('ied')) push(low.slice(0, -3) + 'y');
    if (low.endsWith('d') && low.length > 2) push(low.slice(0, -1));
  }
  return out.slice(0, 10);
}

function germanCandidates(form: string): string[] {
  const out = candidatesFromEndings(form, DE_END, ['en']);
  // particípio ge-…-t: getan → tun? (tange tun: getun não existe; ge + stem + t)
  if (/^ge/i.test(form) && /t$/i.test(form) && form.length > 4) {
    const mid = form.slice(2, -1);
    if (mid.length >= 2) out.push(`${mid}en`);
  }
  return out.slice(0, 15);
}

function indonesianCandidates(form: string): string[] {
  const w = form.toLowerCase();
  const out: string[] = [];
  const seen = new Set<string>([w]);
  const push = (c: string) => {
    if (c.length >= 3 && !seen.has(c)) {
      seen.add(c);
      out.push(c);
    }
  };
  // reduplicação plena primeiro (substantivo)
  if (w.includes('-')) {
    const parts = w.split('-').filter(Boolean);
    if (parts.length === 2 && parts[0] === parts[1]) push(parts[0]);
    for (const p of parts) push(p);
    push(w.replace(/-/g, ''));
  }
  // enclíticos e sufixos
  for (const c of [
    'nyalah',
    'nyamu',
    'nyaku',
    'lah',
    'kah',
    'pun',
    'nya',
    'ku',
    'mu',
    'kan',
    'an',
    'i',
  ]) {
    if (w.endsWith(c) && w.length - c.length >= 3) push(w.slice(0, -c.length));
  }
  // proclíticos ku-/kau- (agente: kuberikan)
  for (const c of ['kau', 'ku']) {
    if (w.startsWith(c) && w.length - c.length >= 4) push(w.slice(c.length));
  }
  // prefixos + reconstrução nasal (meng-/meny-/men-/mem-/peng-/pen-/pem-)
  const PRE = [
    'mempers',
    'memper',
    'mempel',
    'menger',
    'mengel',
    'menyal',
    'menyam',
    'menyan',
    'menyus',
    'menge',
    'meng',
    'meny',
    'men',
    'mem',
    'me',
    'berke',
    'berte',
    'ber',
    'bel',
    'be',
    'perke',
    'perte',
    'pel',
    'per',
    'peng',
    'peny',
    'pen',
    'pem',
    'pe',
    'terke',
    'ter',
    'di',
    'ke',
    'se',
  ];
  for (const base of [...out, w]) {
    for (const p of PRE) {
      if (!base.startsWith(p) || base.length - p.length < 3) continue;
      const stem = base.slice(p.length);
      push(stem);
      if (p === 'meny' || p === 'peny') {
        push('s' + stem);
        push('ny' + stem);
      }
      if (p === 'meng') push('k' + stem);
      if (p === 'men' || p === 'mem') {
        for (const n of ['n', 'm', 'ng', 'ny', 'c', 'j', 't', 'p', 's', 'k']) push(n + stem);
      }
      if (p === 'peng' || p === 'pen' || p === 'pem') {
        for (const n of ['k', 's', 't', 'p', 'c', 'j']) push(n + stem);
      }
      if (out.length >= 15) break;
    }
    if (out.length >= 15) break;
  }
  // ERR-117/128/141: quando há raiz conhecida (minta, terima, pergi, doa), as
  // raízes inventadas pelo corte de afixo (inta, ninta, perg, rgi, rdoa, firm)
  // saem. A própria palavra conhecida (terang, pergi) não gera candidatos.
  // Preferência: raiz conhecida cuja derivação regenera a palavra exata
  // (kuberikan = ku + beri + kan; meminta = meN + minta, não *mencinta).
  const wn = w.replace(/-/g, '');
  const PRE_R = (c: string) => [c, menForm(c), penForm(c), `di${c}`, `ber${c}`, `be${c}`, `ter${c}`, `ku${c}`, `kau${c}`, `per${c}`, `memper${c}`, `diper${c}`, `ke${c}`, `se${c}`];
  const SUF_R = ['', 'kan', 'i', 'an', 'lah', 'kah', 'pun', 'nya', 'ku', 'mu', 'kanlah', 'ilah', 'nyalah', 'kannya', 'inya', 'annya'];
  const regenerates = (c: string) => PRE_R(c).some((p) => SUF_R.some((x) => p + x === wn));
  const extra: string[] = [];
  // raiz dentro de proclítico + sufixo (kuberikan → beri) que o corte simples não gera
  for (const pc of ['kau', 'ku', 'di', 'ber', 'ter']) {
    if (!wn.startsWith(pc)) continue;
    const b = wn.slice(pc.length);
    for (const x of SUF_R) if (x && b.endsWith(x) && b.length - x.length >= 3) extra.push(b.slice(0, -x.length));
  }
  const pool = [...new Set([...out, ...extra])];
  const strong = pool.filter((c) => isKnownIndonesianRoot(c) && regenerates(c));
  if (strong.length) return strong.slice(0, 15);
  // Senão, a raiz restaurada tem de reaparecer na palavra (meminta ⊅ mencinta).
  const known = out.filter(
    (c) =>
      isKnownIndonesianRoot(c) &&
      (wn.includes(c) || w.includes(menForm(c)) || w.includes(penForm(c))),
  );
  if (known.length || isKnownIndonesianRoot(w)) return known.slice(0, 15);
  return out.slice(0, 15);
}


function japaneseCandidates(form: string): string[] {
  const out: string[] = [];
  const add = (c: string) => {
    if (c && c !== form && c.length >= 2 && !out.includes(c)) out.push(c);
  };
  const POLITE = ['ませんでした', 'ました', 'ません', 'ます', 'ている', 'ていた', 'ており', 'なかった', 'ない', 'られる', 'れる', 'れた', 'った', 'いた', 'した', 'んだ', 'て', 'た'];
  for (const suf of POLITE) {
    if (form.endsWith(suf) && form.length > suf.length) {
      const stem = form.slice(0, -suf.length);
      if (suf === 'した') add(stem + 'する');
      add(stem + 'る');
      add(stem + 'う');
      add(stem + 'く');
      add(stem + 'す');
      add(stem + 'つ');
      add(stem + 'む');
      add(stem + 'ぶ');
      add(stem + 'ぬ');
      add(stem + 'い');
      // Ren'yōkei godan → dictionary form (書き→書く, 話し→話す, 読み→読む)
      const last = stem.slice(-1);
      const base = stem.slice(0, -1);
      const RENYO: Record<string, string> = { き: 'く', ぎ: 'ぐ', し: 'す', ち: 'つ', に: 'ぬ', び: 'ぶ', み: 'む', り: 'る', い: 'う' };
      if (RENYO[last] && base.length >= 1) add(base + RENYO[last]);
    }
  }
  return out.slice(0, 15);
}

function koreanCandidates(form: string): string[] {
  const out: string[] = [];
  const add = (c: string) => {
    if (c && c !== form && c.length >= 1 && !out.includes(c)) out.push(c);
  };
  const PARTICLES = ['에서는', '에서도', '으로는', '에게는', '에서', '으로', '에게', '까지', '부터', '처럼', '보다', '하고', '은', '는', '이', '가', '을', '를', '에', '로', '와', '과', '도', '만', '의'];
  for (const part of PARTICLES) {
    if (form.endsWith(part) && form.length > part.length) {
      add(form.slice(0, -part.length));
    }
  }
  const VERB_END = ['하였습니다', '했습니다', '합니다', '합니다', '습니다', 'ㅂ니다', '았어요', '었어요', '였어요', '아요', '어요', '해요', '았다', '었다', '였다', '고', '면', '니', '서', '는'];
  for (const end of VERB_END) {
    if (form.endsWith(end) && form.length > end.length) {
      const stem = form.slice(0, -end.length);
      if (end.startsWith('하') || end.startsWith('합') || end.startsWith('했') || end.startsWith('해')) add(stem + '하다');
      add(stem + '다');
    }
  }
  return out.slice(0, 15);
}

function chineseCandidates(form: string): string[] {
  const out: string[] = [];
  const add = (c: string) => {
    if (c && c !== form && c.length >= 1 && !out.includes(c)) out.push(c);
  };
  for (const part of ['了', '着', '著', '過', '过', '們', '们', '的', '地', '得']) {
    if (form.endsWith(part) && form.length > part.length) {
      add(form.slice(0, -part.length));
    }
  }
  return out.slice(0, 15);
}

/** Candidatos a lema para a forma dada, ou [] se a língua não suporta reverso. */
export function reverseCandidates(lang: string, form: string): string[] {
  const f = form.trim();
  if (!f || f.length < 2) return [];
  switch (lang) {
    case 'es':
      return candidatesFromEndings(f, ES_END, ['ar', 'er', 'ir']);
    case 'fr':
      if (FR_KNOWN_IRREGULAR_RE.has(f.toLowerCase())) return [];
      return candidatesFromEndings(f, FR_END, ['er', 'ir', 're'], 2, 15, 'fr');
    case 'it':
      return /(are|ere|ire)$/i.test(f) ? [] : candidatesFromEndings(f, IT_END, ['are', 'ere', 'ire']);
    case 'pt':
      return candidatesFromEndings(f, PT_END, ['ar', 'er', 'ir']);
    case 'de':
      return germanCandidates(f);
    case 'la':
      return candidatesFromEndings(f, LA_END, ['are', 'ere', 'ire'], 2, 15, 'la');
    case 'grc': {
      const outs = [
        ...candidatesFromEndings(f, GRC_NOUN_END, ['ος', 'α', 'η', 'μα']),
        ...candidatesFromEndings(f, GRC_VERB_END, ['ω']),
      ];
      // Aumento do passado (ἐπίστευσαν ← πιστεύω): sem tirar o ἐ-, o reverso
      // gerava "ἐπίστευω" e nunca achava o lema. Tenta também sem o ἐ- inicial.
      const noAug = f.match(/^[ἐἑἠἡ](.+)$/s)?.[1];
      if (noAug && noAug.length >= 3) {
        outs.push(...candidatesFromEndings(noAug, GRC_VERB_END, ['ω']).slice(0, 6));
      }
      return outs.slice(0, 15);
    }
    case 'heb':
      return hebrewCandidates(f);
    case 'ru':
      return candidatesFromEndings(f, RU_END, ['ить', 'ать', 'ять', 'еть', 'ть', 'ти', 'чь'], 2, 15, 'ru');
    case 'ar':
      return arabicCandidates(f);
    case 'en':
      return englishCandidates(f);
    case 'id':
      return indonesianCandidates(f);
    case 'ja':
      return japaneseCandidates(f);
    case 'ko':
      return koreanCandidates(f);
    case 'zh':
      return chineseCandidates(f);
    default:
      return [];
  }
}
