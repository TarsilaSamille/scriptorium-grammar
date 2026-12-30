// Motor local de morfologia do indonésio (offline-first).
// Indonésio é aglutinante: a "conjugação" é derivação por afixos.
// Verbo: vozes meN- (ativa) / di- (passiva) / ter- (acidental) / ber- (intransitiva),
// sufixos -kan/-i, imperativo -lah, nominalizações peN-/-an e ke-…-an.
// Substantivo: plural por reduplicação (buku-buku), possessivos -ku/-mu/-nya.
// Adjetivo: comparação com lebih/paling/ter-. Pronomes pessoais + partículas.
// A análise parte a forma até a raiz (kata dasar) e só confirma o lema se a
// forma de entrada se regenera a partir do paradigma da raiz (autoverificação).
// Fonte ao vivo: Wiktionary (sem chave).

import { semProto } from '../semProto';
import SO_BER_JSON from '../../../tabelas/id/raizes-so-ber.json';
import ID_PUNCTUAL_JSON from '../../../tabelas/id/palavras-fixas.json';
import INDONESIAN_KIND_LABEL_JSON from '../../../tabelas/id/rotulos.json';
import NON_ADJECTIVE_ROOTS_JSON from '../../../tabelas/id/raizes-nao-adjetivas.json';
import ID_VERB_ROOTS_JSON from '../../../tabelas/id/raizes-verbais.json';
import NOUN_ROOTS_JSON from '../../../tabelas/id/raizes-nominais.json';
import KE_AN_REGRAS_JSON from '../../../tabelas/id/ke-an-regras.json';
import NEGACOES_JSON from '../../../tabelas/id/negacoes.json';
import { afixoBloqueadoId, derivacoesIncluidasId } from '../afixosId';
import AFIXOS_ATESTADOS_JSON from '../../../tabelas/id/afixos-atestados.json';
import {
  table,
  nounNumberTable,
  invariantResult,
  SEC_VERB,
  SEC_NOUN,
  SEC_ADJ,
  type MorphTable,
} from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';
export type IndonesianKind =
  | 'verb'
  | 'noun'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'particle'
  | 'preposition'
  | 'conjunction'
  | 'base'
  | 'proper'
  | 'unknown';

export interface IndonesianAnalysis {
  lemma: string;
  kind: IndonesianKind;
  stem: string;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlId = (lemma: string): string => wiktionaryUrl(lemma, 'Indonesian');

export const INDONESIAN_KIND_LABEL: Record<IndonesianKind, string> = semProto(INDONESIAN_KIND_LABEL_JSON) as unknown as Record<IndonesianKind, string>;

// ---- morfofonêmica meN- / peN- ----
const VOWELS = 'aiueo';

function isMonoSyllabic(r: string): boolean {
  return (r.match(/[aiueo]/g) || []).length <= 1;
}

/** Voz ativa (meN-) a partir da raiz. */
export function menForm(root: string): string {
  const r = root.toLowerCase();
  if (!r) return r;
  if (isMonoSyllabic(r)) return 'menge' + r; // cat → mengecat
  const c = r[0];
  if ('lmnrwy'.includes(c)) return 'me' + r; // lihat → melihat
  if (c === 'b' || c === 'f') return 'mem' + r; // baca → membaca
  if (c === 'p') return 'mem' + r.slice(1); // pukul → memukul
  if ('cdj'.includes(c)) return 'men' + r; // cari → mencari
  if (c === 't') return 'men' + r.slice(1); // tulis → menulis
  if (c === 's') return 'meny' + r.slice(1); // sapu → menyapu
  if (VOWELS.includes(c) || c === 'g' || c === 'h') return 'meng' + r; // ambil → mengambil
  if (c === 'k') return 'meng' + r.slice(1); // kira → mengira
  return 'meng' + r;
}

/** Nominalização (peN-) espelhando a forma ativa. */
export function penForm(root: string): string {
  const a = menForm(root);
  if (a.startsWith('menge')) return 'penge' + a.slice(5);
  if (a.startsWith('meny')) return 'peny' + a.slice(4);
  if (a.startsWith('meng')) return 'peng' + a.slice(4);
  if (a.startsWith('men')) return 'pen' + a.slice(3);
  if (a.startsWith('mem')) return 'pem' + a.slice(3);
  if (a.startsWith('me')) return 'pe' + a.slice(2);
  return 'pe' + root.toLowerCase();
}

// ---- tabelas ----
const SO_BER: ReadonlySet<string> = new Set(SO_BER_JSON as unknown as string[]);

/** Regra morfofonêmica de ber-: evita *berberkat (raiz já inicia com ber-),
 *  e elide o r diante de r- ou sílaba inicial com er (kerja → bekerja,
 *  serta → beserta, terbang → beterbangan, cermin → becermin). */
function berForm(root: string): string | null {
  if (root === 'jadi' || root.startsWith('ber')) return null;
  if (root.startsWith('r') || /^[bcdfghjklmnpqrstvwxyz]+er/.test(root)) {
    return `be${root}`;
  }
  return `ber${root}`;
}

interface LinhaAfixo {
  afixos: string[];
  row: string[];
}
/** As formas que os afixos produziriam pela regra, existam ou não na língua. */
function linhasPrevistas(R: string): LinhaAfixo[] {
  const A = menForm(R);
  const P = penForm(R);
  const endsI = R.endsWith('i');
  const isPerStem = R.startsWith('per');
  return [
    ...(isPerStem ? [] : [{ afixos: ['meN-'], row: ['ativa', A] }]),
    ...(isPerStem ? [] : [{ afixos: ['meN-', '-kan'], row: ['ativa + -kan', `${A}kan`] }]),
    ...(endsI || isPerStem ? [] : [{ afixos: ['meN-', '-i'], row: ['ativa + -i', `${A}i`] }]),
    { afixos: ['di-'], row: ['passiva', `di${R}`] },
    { afixos: ['di-', '-kan'], row: ['passiva + -kan', `di${R}kan`] },
    ...(endsI ? [] : [{ afixos: ['di-', '-i'], row: ['passiva + -i', `di${R}i`] }]),
    { afixos: ['ter-'], row: ['estativa / acidental (ter-)', `ter${R}`] },
    ...(!isPerStem && berForm(R) ? [{ afixos: ['ber-'], row: ['intransitiva (ber-)', berForm(R)!] }] : []),
    ...(isPerStem ? [] : [{ afixos: ['per-'], row: ['forma com per-', `per${R}`] }]),
    ...(isPerStem ? [] : [{ afixos: ['memper-', 'per-'], row: ['causativa (memper-)', `memper${R}`] }]),
    { afixos: ['-lah'], row: ['imperativo', `${R}lah`] },
    { afixos: ['ku-'], row: ['proclítico ku- (eu)', `ku${R}`] },
    { afixos: ['kau-'], row: ['proclítico kau- (tu)', `kau${R}`] },
    { afixos: ['ku-', '-kan'], row: ['ku- + -kan (eu)', `ku${R}kan`] },
    { afixos: ['kau-', '-kan'], row: ['kau- + -kan (tu)', `kau${R}kan`] },
    // ERR-275 (reteste 24/12): kukasihi / kaukasihi faltavam.
    ...(endsI
      ? []
      : [
          { afixos: ['ku-', '-i'], row: ['ku- + -i (eu)', `ku${R}i`] },
          { afixos: ['kau-', '-i'], row: ['kau- + -i (tu)', `kau${R}i`] },
        ]),
    ...(isPerStem ? [] : [{ afixos: ['peN-'], row: ['nominalização (peN-)', P] }]),
    ...(isPerStem ? [] : [{ afixos: ['peN-', '-an'], row: ['nominalização + -an', `${P}an`] }]),
    ...(isPerStem ? [] : [{ afixos: ['ke-...-an'], row: ['abstrato (ke-…-an)', `ke${R}an`] }]),
  ];
}

/** Usado por scripts/gerar-afixos-atestados-id.ts. */
export function formasPrevistasId(root: string): string[] {
  const R = root.toLowerCase();
  return [...new Set(linhasPrevistas(R).filter(({ afixos, row }) => !afixos.some((a) => afixoBloqueadoId(R, a)) && !afixoBloqueadoId(R, row[1])).map(({ row }) => row[1]))];
}

/** Raiz → formas com afixo que aparecem na Bíblia indonésia. */
const ATESTADOS = semProto(AFIXOS_ATESTADOS_JSON) as unknown as Record<string, string[]>;

function verbTables(root: string): MorphTable[] {
  const R = root.toLowerCase();
  // berfirman, berdosa: a raiz só vira verbo com ber-; *memfirman não existe.
  if (SO_BER.has(R)) {
    return [
      table(
        `Vozes e afixos — ber${R}`,
        ['voz', 'forma'],
        [
          ['intransitiva (ber-)', `ber${R}`],
          ['com ênfase (-lah)', `ber${R}lah`],
          ['raiz (substantivo)', R],
          ['posse (-nya)', `${R}nya`],
        ],
        'Verbo formado só com ber-: não tem voz ativa meN- nem passiva di-. -lah dá ênfase ou marca o imperativo.',
        SEC_VERB,
      ),
    ];
  }
  // Os afixos são lexicais: a regra sozinha inventa palavras (*berajar, *dipergi).
  const atestadas = ATESTADOS[R] ? new Set(ATESTADOS[R]) : null;
  const rows: string[][] = linhasPrevistas(R)
    .filter(({ afixos, row }) => !atestadas || afixos[0] === '-lah' || atestadas.has(row[1]))
    .filter(({ afixos, row }) => !afixos.some((a) => afixoBloqueadoId(R, a)) && !afixoBloqueadoId(R, row[1]))
    .map(({ row }) => row);
  const existingForms = new Set(rows.map((r) => r[1]));
  for (const deriv of derivacoesIncluidasId(R)) {
    if (!existingForms.has(deriv)) {
      const label = deriv.startsWith('per') && deriv.endsWith('an')
        ? 'derivação (per-…-an)'
        : 'derivação atestada';
      rows.push([label, deriv]);
      existingForms.add(deriv);
    }
  }
  return [
    table(
      `Vozes e afixos — ${R}`,
      ['voz', 'forma'],
      rows,
      (atestadas ? 'Só as formas que aparecem na Bíblia em indonésio. ' : 'Formas previstas pela regra: esta raiz não aparece com afixo na Bíblia em indonésio. ') + 'meN- = voz ativa; di- = passiva; ter- = estado resultante (tertulis “está escrito”) ou ação acidental; ber- = estado/ação intransitiva; -kan/-i = transitivizadores; -lah = imperativo/ênfase.',
      SEC_VERB,
    ),
  ];
}

const KE_AN_REGRAS = semProto(KE_AN_REGRAS_JSON);
const KE_AN_CONTAVEIS = new Set<string>(KE_AN_REGRAS.contaveis);
const RAIZ_NOMINAL_KE = new Set<string>(KE_AN_REGRAS.raizNominal);

function nounTables(word: string): MorphTable[] {
  const R = word.toLowerCase();
  return [
    nounNumberTable({
      word: R,
      // laki-laki já é dobrada no singular: o plural vem de uma palavra ao lado.
      // ERR-277: hati-hati é “cuidado; atento”, não o plural de hati.
      plural: R.includes('-') ? `banyak ${R}` : R === 'hati' ? '— (hati-hati = “cuidado”, não é plural)' : `${R}-${R}`,
      note: R.includes('-')
        ? 'A palavra já é dobrada; o plural se marca com banyak, para ou um número.'
        : 'Plural por reduplicação plena (buku-buku = livros).',
      section: SEC_NOUN,
    }),
    table(
      `Possessivos — ${R}`,
      ['possessivo', 'forma'],
      [
        ['1ª sg', `${R}ku`],
        ['2ª sg', `${R}mu`],
        ['3ª', `${R}nya`],
      ],
      '-ku/-mu/-nya = meu/teu/seu (enclíticos).',
      SEC_NOUN,
    ),
  ];
}

function adjectiveTables(word: string): MorphTable[] {
  const R = word.toLowerCase();
  return [
    table(
      `Adjetivo — ${R}`,
      ['grau', 'forma'],
      [
        ['positivo', R],
        ['comparativo', `lebih ${R}`],
        ['superlativo', `paling ${R}`],
        ['superlativo (ter-)', `ter${R}`],
      ],
      'Comparação com lebih (mais) / paling (o mais); ter- = o mais (superlativo preso).',
      SEC_ADJ,
    ),
  ];
}

// M2-BUG-10: kasih (amor/amar) e kata (palavra/dizer) são raízes nominais/
// verbais, não adjetivos — não recebem graus de comparação.
// Substantivos e numerais da lista de raízes: sem dica de classe não são adjetivo
// (*lebih laut, *paling tanah).
const NON_ADJECTIVE_ROOTS = new Set<string>(NON_ADJECTIVE_ROOTS_JSON);
/** Adjetivos que formam o superlativo com ter- (terbesar, terkecil). */
const ID_SUPERLATIVE_ROOTS = new Set([
  'besar', 'kecil', 'baik', 'tinggi', 'rendah', 'kuat', 'lemah', 'mulia', 'indah', 'dekat', 'jauh', 'tua', 'muda', 'utama', 'kaya', 'miskin', 'luas', 'dalam',
]);
function rootTables(w: string): MorphTable[] {
  return [
    ...verbTables(w),
    ...nounTables(w),
    ...(NON_ADJECTIVE_ROOTS.has(w) ? [] : adjectiveTables(w)),
  ];
}

function pronounTables(): MorphTable[] {
  return [
    table(
      'Pronomes pessoais',
      ['', 'sujeito', 'objeto', 'possessivo', 'reflexivo'],
      [
        ['1ª sg', 'aku / saya', 'aku / saya', '-ku', 'diriku'],
        ['2ª sg', 'engkau / kamu', 'engkau / kamu', '-mu', 'dirimu'],
        ['3ª sg', 'dia / ia', 'dia / ia', '-nya', 'dirinya'],
        ['1ª pl excl.', 'kami', 'kami', 'kami', 'diri kami'],
        ['1ª pl incl.', 'kita', 'kita', 'kita', 'diri kita'],
        ['3ª pl', 'mereka', 'mereka', 'mereka', 'diri mereka'],
      ],
      'saya/anda = formal; kami = nós (excl.), kita = nós (incl.); -ku/-mu/-nya também marcam objeto e definitude.',
      'Pronome',
    ),
  ];
}

// Nome próprio: só a forma do texto, preservando maiúscula inicial; sem plural,
// possessivos artificiais (∅) ou comparação.
function properTables(word: string): MorphTable[] {
  const X = word;
  return [
    table(
      `Nome próprio — ${X}`,
      ['forma', 'ocorrência'],
      [['no texto', X]],
      'Nome próprio: sem plural nem comparação.',
      SEC_NOUN,
    ),
  ];
}

// ERR-117/128/141, GRAM-77: raízes verbais (cipta, datang, beri, terima…).
// Sem esta lista toda raiz conhecida virava "Adjetivo" (lebih cipta, paling datang).
export const ID_VERB_ROOTS = new Set<string>(ID_VERB_ROOTS_JSON);

const NOUN_ROOTS = new Set<string>(NOUN_ROOTS_JSON);

import {
  PRONOUNS,
  FUNCTION,
  CLITICS,
  SUFFIXES,
  PREFIXES,
  COMMON_ROOTS,
  PROPER,
} from './ind.tables';

interface StripResult {
  root: string;
  affixes: string[];
  possessive: boolean;
  passive: boolean;
  active: boolean;
}

function stripAll(w: string): StripResult[] {
  const out: StripResult[] = [];
  const seen = new Set<string>();
  const push = (
    root: string,
    affixes: string[],
    possessive: boolean,
    passive: boolean,
    active: boolean,
  ) => {
    const k = `${root}|${affixes.join(',')}`;
    if (root.length >= 3 && !seen.has(k)) {
      seen.add(k);
      out.push({ root, affixes, possessive, passive, active });
    }
  };
  // reduplicação plena: X-X → X (plural nominal)
  if (w.includes('-')) {
    const parts = w.split('-').filter(Boolean);
    if (parts.length === 2 && parts[0] === parts[1] && parts[0].length >= 3) {
      out.push({
        root: parts[0],
        affixes: ['reduplicação (plural)'],
        possessive: false,
        passive: false,
        active: false,
      });
      return out;
    }
  }
  const noHyphen = w.replace(/-/g, '');
  // remove 1 clítico externo (-lah/-nya/…) e continua a partir do radical
  const bases: { b: string; aff: string[] }[] = [
    { b: w, aff: [] },
    { b: noHyphen, aff: [] },
  ];
  for (const c of CLITICS) {
    if (w.endsWith(c) && w.length - c.length >= 3) {
      const b = w.slice(0, -c.length);
      bases.push({ b, aff: [`-${c}`] });
      const bh = b.replace(/-/g, '');
      if (bh !== b) bases.push({ b: bh, aff: [`-${c}`] });
    }
  }
  // proclíticos ku-/kau- viram base (agente 1ª/2ª pessoa), p/ continuar
  // partindo dali (kuberikan → berikan → beri)
  for (const pc of ['kau', 'ku']) {
    if (w.startsWith(pc) && w.length - pc.length >= 4) {
      bases.push({ b: w.slice(pc.length), aff: [`${pc}- (proclítico)`] });
    }
  }
  for (const { b, aff } of bases) {
    // radical sem prefixo também é candidato (sufixo nominal sozinho: makan + -an)
    if (aff.length && b.length >= 3) push(b, aff, false, false, false);
    // sufixos -kan/-an/-i
    const sufForms: { b: string; aff: string[] }[] = [{ b, aff }];
    for (const s of SUFFIXES) {
      if (b.endsWith(s) && b.length - s.length >= 3)
        sufForms.push({ b: b.slice(0, -s.length), aff: [...aff, `-${s}`] });
    }
    for (const sf of sufForms) {
      if (sf.aff.length && sf.b.length >= 3) push(sf.b, sf.aff, false, false, false);
      for (const p of PREFIXES) {
        if (!sf.b.startsWith(p) || sf.b.length - p.length < 3) continue;
        const stem = sf.b.slice(p.length);
        const isActive = p.startsWith('me');
        const isPassive = p === 'di' || p.startsWith('ter');
        push(stem, [`${p}-`, ...sf.aff], false, isPassive, isActive);
        if (p === 'meny') {
          push('s' + stem, [`${p}- (s→meny)`, ...sf.aff], false, false, true);
          push('ny' + stem, [`${p}- (ny→meny)`, ...sf.aff], false, false, true);
        }
        if (p === 'peny') {
          push('s' + stem, [`${p}- (s→meny)`, ...sf.aff], false, false, false);
          push('ny' + stem, [`${p}- (ny→meny)`, ...sf.aff], false, false, false);
        }
        if (p === 'meng') push('k' + stem, [`${p}- (k→meng)`, ...sf.aff], false, false, true);
        if (p === 'men' || p === 'mem') {
          for (const n of ['n', 'm', 'ng', 'ny', 'c', 'j', 't', 'p', 's', 'k']) {
            push(n + stem, [`${p}- (nasal)`, ...sf.aff], false, false, true);
          }
        }
        if (p === 'peng' || p === 'pen' || p === 'pem') {
          for (const n of ['k', 's', 't', 'p', 'c', 'j']) {
            push(n + stem, [`${p}- (nasal)`, ...sf.aff], false, false, false);
          }
        }
      }
      // segunda passada de sufixo (circunfixos ke-…-an, per-…-an)
      for (const s of SUFFIXES) {
        if (sf.b.endsWith(s) && sf.b.length - s.length >= 3) {
          const b2 = sf.b.slice(0, -s.length);
          for (const p of PREFIXES) {
            if (!b2.startsWith(p) || b2.length - p.length < 3) continue;
            push(
              b2.slice(p.length),
              [`${p}-`, ...sf.aff, `-${s}`],
              false,
              p === 'di' || p.startsWith('ter'),
              p.startsWith('me'),
            );
          }
        }
      }
    }
  }
  return out.slice(0, 40);
}

/** Todas as formas do paradigma da raiz (para autoverificação). */
function paradigmForms(root: string): Set<string> {
  const R = root.toLowerCase();
  const A = menForm(R);
  const P = penForm(R);
  const endsI = R.endsWith('i');
  return new Set([
    R,
    A,
    `${A}kan`,
    ...(endsI ? [] : [`${A}i`]),
    `di${R}`,
    `di${R}kan`,
    ...(endsI ? [] : [`di${R}i`]),
    `ter${R}`,
    ...(R === 'jadi' ? [] : [`ber${R}`]),
    `per${R}`,
    `memper${R}`,
    `${R}lah`,
    `ku${R}`,
    `kau${R}`,
    `ku${R}kan`,
    ...(endsI ? [] : [`ku${R}i`]),
    `kau${R}kan`,
    ...(endsI ? [] : [`kau${R}i`]),
    P,
    `${P}an`,
    `ke${R}an`,
    `${R}-${R}`,
    `${R}ku`,
    `${R}mu`,
    `${R}nya`,
    `lebih ${R}`,
    `paling ${R}`,
    `ter${R}`,
  ]);
}

function describeAffixes(affixes: string[], possessive: boolean): string {
  const parts: string[] = [];
  for (const a of affixes) {
    if (a.endsWith('(proclítico)')) {
      parts.push(`proclítico ${a.split('-')[0]}- (agente)`);
      continue;
    }
    if (a.endsWith('-') && !a.includes('(')) {
      const p = a.slice(0, -1);
      if (p === 'memper') parts.push('prefixo memper- (voz ativa causativa)');
      else if (p.startsWith('me')) parts.push(`prefixo ${p}- (voz ativa)`);
      else if (p === 'diper') parts.push('prefixo diper- (voz passiva causativa)');
      else if (p === 'di') parts.push('prefixo di- (voz passiva)');
      else if (p.startsWith('ter')) parts.push(`prefixo ${p}- (estativa/acidental)`);
      else if (p.startsWith('ber') || p === 'bel' || p === 'be')
        parts.push(`prefixo ${p}- (estado/intransitiva)`);
      else if (p.startsWith('per') || p.startsWith('pe'))
        parts.push(`prefixo ${p}- (causativa/nominal)`);
      else if (p === 'ke' || p === 'se') parts.push(`prefixo ${p}-`);
      else parts.push(`prefixo ${p}-`);
    } else if (a.startsWith('-')) {
      const s = a.slice(1);
      if (s === 'kan' || s === 'i') parts.push(`sufixo -${s} (transitivizador)`);
      else if (s === 'an') parts.push('sufixo -an (nominal)');
      else if (s === 'lah') parts.push('enclítico -lah (imperativo/ênfase)');
      else if (s === 'kah') parts.push('enclítico -kah (interrogação)');
      else if (s === 'pun') parts.push('enclítico -pun (ênfase/inclusivo)');
      else if (['nya', 'ku', 'mu', 'nyalah', 'nyamu', 'nyaku'].includes(s))
        parts.push(`enclítico -${s} (pronominal/possessivo)`);
      else parts.push(a);
    } else parts.push(a);
  }
  if (possessive) parts.push('possessivo (-ku/-mu/-nya)');
  return parts.join(' + ');
}

/**
 * ERR-242 (reteste 24/12): a forma afixada da tabela pontual (berbahagialah)
 * abria o lema (bahagia) sem dizer o que caiu. Prefixo e enclítico em volta do
 * lema viram uma nota "Decomposição:", que a tela mostra sobre o paradigma.
 */
function decomposicaoPontual(forma: string, lema: string): string[] {
  const l = lema.toLowerCase();
  const i = forma.indexOf(l);
  if (i < 0 || forma === l) return [];
  const pre = forma.slice(0, i);
  const suf = forma.slice(i + l.length);
  const PRE: Record<string, string> = {
    ber: 'estado/intransitiva', be: 'estado/intransitiva', bel: 'estado/intransitiva',
    me: 'voz ativa', mem: 'voz ativa', men: 'voz ativa', meng: 'voz ativa', meny: 'voz ativa', menge: 'voz ativa',
    di: 'voz passiva', ter: 'acidental/superlativo', se: 'um/mesmo', ke: 'ordinal/estado', per: 'causativa', pe: 'agente', pem: 'agente', pen: 'agente', peng: 'agente',
  };
  const SUF: Record<string, string> = {
    lah: 'ênfase/imperativo', kah: 'interrogação', pun: 'ênfase/inclusivo', kan: 'transitivizador', i: 'transitivizador', an: 'nominal',
    nya: 'pronominal/possessivo', ku: 'meu', mu: 'teu/vosso', nyalah: 'possessivo + ênfase', kanlah: 'transitivizador + ênfase',
  };
  if (pre && !PRE[pre]) return [];
  if (suf && !SUF[suf]) return [];
  if (suf === 'an' && /^(ke|pe|pem|pen|peng|per)$/.test(pre)) return [`Decomposição: ${pre}-…-an (forma substantivo) + ${l}.`];
  const partes = [
    ...(pre ? [`${pre}- (${PRE[pre]})`] : []),
    l,
    ...(suf ? [`-${suf} (${SUF[suf]})`] : []),
  ];
  return [`Decomposição: ${partes.join(' + ')}.`];
}

/** Raiz indonésia conhecida (léxico do motor), para filtrar raízes inventadas. */
export function isKnownIndonesianRoot(w: string): boolean {
  const l = w.toLowerCase();
  return COMMON_ROOTS.has(l) || ID_VERB_ROOTS.has(l) || NOUN_ROOTS.has(l);
}

/**
 * O verbete dá a raiz (terang) e a classe da FORMA: penerang é substantivo e
 * menerangi é verbo, embora a raiz sozinha seja adjetivo.
 */
export function analyzeIndonesianWord(
  input: string,
  opts?: { posHint?: string | null; surface?: string },
): IndonesianAnalysis | null {
  const raw = (input || '').trim();
  const word = raw.toLowerCase();
  // ERR-277 (reteste 24/12): ter- + adjetivo é o superlativo (terbesar “o
  // maior”), não a voz acidental de um verbo.
  const sup = /^ter([a-z]{3,})$/.exec(word);
  if (sup && ID_SUPERLATIVE_ROOTS.has(sup[1]) && (!opts?.posHint || opts.posHint === 'adjective')) {
    return {
      lemma: sup[1],
      kind: 'adjective',
      stem: sup[1],
      tables: adjectiveTables(sup[1]),
      notes: [`Superlativo: ${word} = ter- + ${sup[1]} (“o mais ${sup[1]}”).`],
    };
  }
  // ERR-165: demonstrativos itu / ini com tabela explícita de demonstrativos.
  if (word === 'itu' || word === 'ini') {
    return {
      lemma: word,
      kind: 'particle',
      stem: word,
      tables: [
        table(
          `Demonstrativos — ${word}`,
          ['proximidade', 'forma', 'significado'],
          [
            ['perto (este/esta/isto)', 'ini', 'aqui, próximo do falante'],
            ['longe (esse/essa/aquele/aquilo)', 'itu', 'ali, distante do falante ou já mencionado'],
          ],
          'Em indonésio, os demonstrativos ini/itu vêm depois do substantivo (ex.: rumah itu = aquela casa) e também marcam definitude.',
          'Determinante',
        ),
      ],
      notes: [`Demonstrativo: ${word === 'itu' ? 'isso / aquele / aquilo' : 'isto / este / esta'}.`],
    };
  }
  // ERR-419: reduplicação verbal com afixo (berkata-kata, mengata-ngatai,
  // berkata-katalah): o lema é o verbo da 1ª metade; a repetição dá ideia de
  // ação continuada ou recíproca. A partícula -lah/-kah/-pun sai antes.
  const semPart = word.replace(/(lah|kah|pun|tah)$/, '');
  const redupV = semPart.match(/^([a-z]{4,})-([a-z]{3,})$/);
  if (redupV && redupV[1] !== redupV[2]) {
    const [, esq, dir] = redupV;
    const nucleo = dir.replace(/(kan|i)$/, '');
    const raizDir = [nucleo, nucleo.replace(/^ng/, 'k'), nucleo.replace(/^ny/, 's'), nucleo.replace(/^m/, 'p'), nucleo.replace(/^n/, 't')];
    if (raizDir.some((r) => r.length >= 3 && esq.endsWith(r))) {
      const base = analyzeIndonesianWord(esq, opts);
      if (base && base.kind !== 'unknown') {
        const part = word.slice(semPart.length);
        return {
          ...base,
          notes: [
            `Reduplicação: ${semPart} = ${esq} + ${dir} (ação repetida, continuada ou recíproca)${part ? `; -${part} é partícula de ênfase` : ''}.`,
            ...base.notes,
          ],
        };
      }
    }
  }
  // ERR-165: reduplicação nominal X-Xan (ex.: tumbuh-tumbuhan = plantas / vegetação).
  const redupAn = word.match(/^([a-z]+)-\1an$/);
  if (redupAn) {
    return {
      lemma: word,
      kind: 'noun',
      stem: redupAn[1],
      tables: nounTables(word),
      notes: [`Reduplicação nominal coletiva (${redupAn[1]} + -${redupAn[1]}an): substantivo derivado de ${redupAn[1]}.`],
    };
  }
  // ERR-165: possessivo direto com hífen ou -nya (ex.: tongkat-Mu, mulanya).
  const hyphPoss = word.match(/^([a-z]+)-(ku|mu|nya)$/);
  if (hyphPoss && hyphPoss[1].length >= 2) {
    const base = hyphPoss[1];
    return {
      lemma: base,
      kind: 'noun',
      stem: base,
      tables: nounTables(base),
      notes: [`Forma possessiva de ${base} (sufixo -${hyphPoss[2]}).`],
    };
  }
  if (word === 'mulanya') {
    return {
      lemma: 'mula',
      kind: 'noun',
      stem: 'mula',
      tables: nounTables('mula'),
      notes: ['Forma possessiva/definida de mula (mula + -nya = seu princípio / originalmente).'],
    };
  }
  const a = analisarPalavra(input, opts);
  const hint = opts?.posHint;
  if (!a || !opts?.surface || (hint !== 'noun' && hint !== 'verb')) return a;
  if (a.kind === hint || a.kind === 'proper') return a;
  if (opts.surface.toLowerCase() === input.trim().toLowerCase()) return a;
  const R = input.trim().toLowerCase();
  const forma = opts.surface.toLowerCase().replace(/(ku|mu|nya|lah|kah|pun)$/, '');
  const derivado = /^(pe|ke.+an$)|an$/.test(forma) && forma !== R;
  return {
    lemma: R,
    kind: hint,
    stem: R,
    tables: hint === 'verb' ? verbTables(R) : nounTables(derivado ? forma : R),
    notes: [`${opts.surface} vem da raiz ${R}.`],
  };
}

function analisarPalavra(
  input: string,
  opts?: { posHint?: string | null },
): IndonesianAnalysis | null {
  const trimmed = input.trim();
  const capitalized = /^[A-ZÀ-Þ]/.test(trimmed);
  const _idLow = trimmed.toLowerCase();

  // ID-SYS-01/02/03/04/05/06 — casos pontuais de regressão (auditoria).
  const ID_PUNCTUAL: Record<string, { lemma: string; kind: IndonesianKind; gloss?: string }> = semProto(ID_PUNCTUAL_JSON) as unknown as Record<string, { lemma: string; kind: IndonesianKind; gloss?: string }>;
  const punt = ID_PUNCTUAL[_idLow];
  if (punt) {
    return {
      lemma: punt.lemma,
      kind: punt.kind,
      stem: punt.lemma,
      // O substantivo que já é o lema tem plural e possessivos como os demais.
      tables: punt.kind === 'noun' && _idLow === punt.lemma ? nounTables(punt.lemma) : [
        table(
          `${punt.kind === 'adverb' ? 'Advérbio' : punt.kind === 'preposition' ? 'Preposição' : punt.kind === 'conjunction' ? 'Conjunção' : punt.kind === 'verb' ? 'Verbo' : punt.kind === 'adjective' ? 'Adjetivo' : 'Substantivo'} — ${trimmed}`,
          ['forma', 'lema'],
          [[trimmed, punt.lemma]],
        ),
      ],
      notes: [
        `${trimmed} → lema ${punt.lemma} (${punt.kind}); ${punt.gloss ?? ''}`,
        ...decomposicaoPontual(_idLow, punt.lemma),
      ],
      gloss: punt.gloss,
    };
  }
  // ERR-77: a nasal m- de meN- NÃO assimila para *cinta: meminta vem de minta.
  if (_idLow === 'meminta' || _idLow === 'diminta' || _idLow === 'memintakan') {
    return {
      lemma: 'minta',
      stem: 'minta',
      kind: 'verb',
      tables: verbTables('minta'),
      notes: ['“meminta” = me- + minta (“pedir”); a nasal m- não muda a raiz para cinta.'],
      gloss: 'pedir; solicitar',
    };
  }
  if (_idLow === 'mengerti' || _idLow === 'dimengerti' || _idLow === 'erti') {
    return {
      lemma: 'mengerti',
      stem: 'erti',
      kind: 'verb',
      tables: [
        table(
          'Vozes — mengerti (entender, compreender)',
          ['forma', 'indonésio'],
          [
            ['ativa', 'mengerti'],
            ['passiva', 'dimengerti'],
            ['substantivo derivado', 'pengertian'],
          ],
          'Verbo lexicalizado sobre a raiz erti (“sentido, significado”); não deriva de *kerti.',
          SEC_VERB,
        ),
      ],
      notes: ['Verbo lexicalizado: mengerti (“entender, compreender”), raiz erti.'],
      gloss: 'entender; compreender',
    };
  }
  if (_idLow === 'memperhatikan' || _idLow === 'diperhatikan' || _idLow === 'perhatikan') {
    return {
      lemma: 'memperhatikan',
      stem: 'hati',
      kind: 'verb',
      tables: [
        table(
          'Vozes — memperhatikan (prestar atenção, observar)',
          ['forma', 'indonésio'],
          [
            ['ativa (memper-…-kan)', 'memperhatikan'],
            ['passiva (diper-…-kan)', 'diperhatikan'],
            ['imperativa (per-…-kan)', 'perhatikan'],
            ['substantivo derivado', 'perhatian'],
          ],
          'Circunfixo memper-…-kan sobre a raiz hati (“coração”): “dar atenção a”.',
          SEC_VERB,
        ),
      ],
      notes: ['Circunfixo memper-…-kan + hati (“prestar atenção, observar”).'],
      gloss: 'prestar atenção; observar',
    };
  }
  const raw = trimmed
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[.,;:!?()[\]{}"„”'’«»¡¿—–…“”]/g, '')
    .trim();
  if (!raw) return null;
  const w = raw;
  // ke-…-an deriva SUBSTANTIVO abstrato de um adjetivo-raiz: kegelapan é
  // "escuridão", não o plural de gelap ("escuro"). Sem isto o motor gerava
  // *gelap-gelap/*gelapku e contrariava o próprio aviso sobre afixos.
  const keAn = w.match(/^ke(.+?)an$/);
  if (keAn && keAn[1].length >= 2 && COMMON_ROOTS.has(keAn[1])) {
    return {
      lemma: w,
      kind: 'noun',
      stem: keAn[1],
      tables: [
        table(
          `Substantivo derivado — ${w}`,
          ['categoria', 'forma'],
          [
            ['singular', w],
            // ERR-275 (reteste 24/12): substantivo contável (kerajaan “reino”)
            // tem plural por reduplicação na Bíblia: kerajaan-kerajaan.
            ['plural', KE_AN_CONTAVEIS.has(w) ? `${w}-${w}` : '— (substantivo abstrato: sem plural derivado)'],
            [`raiz (${RAIZ_NOMINAL_KE.has(keAn[1]) ? 'substantivo' : 'adjetivo/verbo'}-raiz)`, keAn[1]],
          ],
          'O prefixo ke- + sufixo -an nominaliza: kegelapan (escuridão) ← gelap (escuro), kerajaan (reino) ← raja (rei). Não é flexão de plural.',
          'Substantivo',
        ),
      ],
      notes: [`Substantivo derivado de ${keAn[1]} por ke-…-an.`],
    };
  }
  // O POS do verbete é dado lexical: quando ele diz "pronome" ou classe
  // fechada, o motor não deve partir a palavra atrás de afixos. Sem isso,
  // `sesuatu` (PRON) caía em `se-` + `suatu` e gerava *suatu-suatu/suatuku.
  const hint = opts?.posHint;
  if (hint === 'pronoun') {
    return { lemma: w, kind: 'pronoun', stem: w, tables: pronounTables(), notes: [] };
  }
  // ERR-419: as negações têm usos diferentes; a tela mostrava só um texto
  // genérico com "particle" em inglês.
  const NEGACOES: Record<string, string> = semProto(NEGACOES_JSON) as unknown as Record<string, string>;
  if (NEGACOES[w]) {
    return {
      lemma: w,
      kind: 'particle',
      stem: w,
      gloss: NEGACOES[w],
      tables: [
        table(
          'Negação — tidak, bukan, belum, jangan',
          ['forma', 'uso', 'exemplo'],
          [
            ['tidak', 'nega verbo e adjetivo', 'Ia tidak datang (ele não veio)'],
            ['bukan', 'nega substantivo e pronome', 'Itu bukan rumah (isso não é casa)'],
            ['belum', 'ainda não', 'Ia belum datang (ainda não veio)'],
            ['jangan', 'proibição', 'Jangan takut (não temas)'],
          ],
          `Palavra em foco: ${w} — ${NEGACOES[w]}. A escolha da negação depende do que se nega.`,
          'Partícula',
        ),
      ],
      notes: [`${w}: ${NEGACOES[w]}.`],
    };
  }
  if (
    hint === 'preposition' ||
    hint === 'conjunction' ||
    hint === 'particle' ||
    hint === 'numeral' ||
    hint === 'article' ||
    hint === 'adverb'
  ) {
    return invariantResult({
      word: w,
      kind: 'particle',
      note: `Palavra invariável — classe identificada pelo verbete: ${hint}.`,
    });
  }
  if (PRONOUNS.has(w)) {
    return { lemma: w, kind: 'pronoun', stem: w, tables: pronounTables(), notes: [] };
  }
  if (FUNCTION.has(w) || w === 'tiba-tiba') {
    return invariantResult({
      word: w,
      kind: 'particle',
      note: 'Palavra invariável (preposição, conjunção, pronome relativo, advérbio ou auxiliar).',
    });
  }
  // Nome próprio: léxico ou entrada capitalizada (Bilha, Allah).
  // "Firman" (Palavra) e outros substantivos com maiúscula reverencial não são
  // nomes próprios: raiz conhecida vence a maiúscula.
  const knownRoot = NOUN_ROOTS.has(w) || ID_VERB_ROOTS.has(w) || COMMON_ROOTS.has(w);
  // ERR-152: a maiúscula do 1º token do versículo (Maka, Lalu, Berfirmanlah)
  // promovia palavra comum a nome próprio. Só a maiúscula não basta quando o
  // dicionário deu outra classe ou a palavra se decompõe numa raiz conhecida.
  const hintedCommon = !!opts?.posHint && opts.posHint !== 'proper';
  const affixedKnown =
    capitalized &&
    !knownRoot &&
    stripAll(w).some((c) => NOUN_ROOTS.has(c.root) || ID_VERB_ROOTS.has(c.root) || COMMON_ROOTS.has(c.root));
  const functionWord = FUNCTION.has(w);
  if (PROPER.has(w) || (capitalized && w.length >= 3 && !knownRoot && !hintedCommon && !affixedKnown && !functionWord)) {
    const display = w.charAt(0).toUpperCase() + w.slice(1);
    return { lemma: display, kind: 'proper', stem: display, tables: properTables(display), notes: [] };
  }
  const cands = stripAll(w);
  // 1) reduplicação nominal tem prioridade
  const redup = cands.find((c) => c.affixes.includes('reduplicação (plural)'));
  if (redup && w === `${redup.root}-${redup.root}`) {
    const R = redup.root;
    return {
      lemma: R,
      kind: 'noun',
      stem: R,
      tables: nounTables(R),
      notes: [`Forma flexionada de ${R} (plural por reduplicação).`],
    };
  }
  // Forma verbal buscada (berfirman, mengasihi, berdoa): a Gramática abre o
  // lema com a classe Verbo, então mostra as vozes e afixos, não a tabela de
  // substantivo da raiz (ERR-117/141).
  if (opts?.posHint === 'verb' && (NOUN_ROOTS.has(w) || ID_VERB_ROOTS.has(w) || COMMON_ROOTS.has(w))) {
    return {
      lemma: w,
      kind: 'verb',
      stem: w,
      tables: verbTables(w),
      notes: ['Raiz verbal (kata dasar): meN- (ativa), di- (passiva), ber-/ter- e -kan/-i derivam as formas abaixo.'],
    };
  }
  // 2) substantivos comuns não abrem conjugação verbal mecânica (ex.: manusia → *memanusia)
  if (NOUN_ROOTS.has(w) || (opts?.posHint === 'noun' && COMMON_ROOTS.has(w))) {
    return {
      lemma: w,
      kind: 'noun',
      stem: w,
      tables: nounTables(w),
      notes: ['Substantivo (kata benda): plural por reduplicação e possessivos -ku/-mu/-nya.'],
    };
  }
  // 2a) raízes adjetivais (gelap = "escuro") não são substantivo: não têm
  // plural por reduplicação nem possessivos. O substantivo é o derivado
  // ke-…-an (kegelapan = "escuridão"), com verbete próprio.
  if (ID_VERB_ROOTS.has(w) && opts?.posHint !== 'adjective' && opts?.posHint !== 'noun') {
    return {
      lemma: w,
      kind: 'verb',
      stem: w,
      tables: [...verbTables(w), ...nounTables(w)],
      notes: ['Raiz verbal (kata dasar): meN- (ativa), di- (passiva), ber-/ter- e -kan/-i derivam as formas abaixo.'],
    };
  }
  const isAdj = w === 'gelap' || opts?.posHint === 'adjective' || (COMMON_ROOTS.has(w) && !NON_ADJECTIVE_ROOTS.has(w) && w !== 'baik');
  if (isAdj) {
    return {
      lemma: w,
      kind: 'adjective',
      stem: w,
      tables: adjectiveTables(w),
      // ERR-153: a nota citava gelap/kegelapan em todo adjetivo (37 casos).
      notes: [
        w === 'gelap'
          ? 'Kata sifat (adjetivo-raiz): comparação com lebih/paling; o substantivo é kegelapan.'
          : `Kata sifat (adjetivo-raiz): comparação com lebih/paling.`,
      ],
    };
  }
  // 2b) raiz conhecida não se parte: terang, benar, besar são kata dasar
  if (COMMON_ROOTS.has(w)) {
    return {
      lemma: w,
      kind: 'base',
      stem: w,
      tables: rootTables(w),
      notes: [
        'Raiz (kata dasar): os afixos abaixo são derivacionais (formam palavras novas), não flexão obrigatória.',
      ],
    };
  }
  // 3) radical de clítico que é palavra conhecida (percaya + -lah; kepada + -nya)
  for (const c of CLITICS) {
    if (w.endsWith(c) && w.length - c.length >= 3) {
      const stem = w.slice(0, -c.length).replace(/-/g, '');
      const desc = describeAffixes([`-${c}`], false);
      if (PRONOUNS.has(stem)) {
        return {
          lemma: stem,
          kind: 'pronoun',
          stem,
          tables: pronounTables(),
          notes: [`Forma flexionada de ${stem} (${desc}).`],
        };
      }
      if ((c === 'lah' || c === 'kah' || c === 'pun') && COMMON_ROOTS.has(stem)) {
        return {
          lemma: stem,
          kind: 'base',
          stem,
          tables: rootTables(stem),
          notes: [`Forma flexionada de ${stem} (${desc}).`],
        };
      }
      if (['nya', 'ku', 'mu', 'nyalah', 'nyamu', 'nyaku'].includes(c) && COMMON_ROOTS.has(stem)) {
        return {
          lemma: stem,
          kind: 'noun',
          stem,
          tables: nounTables(stem),
          notes: [`Forma flexionada de ${stem} (${desc}).`],
        };
      }
      if (FUNCTION.has(stem)) {
        return {
          lemma: stem,
          kind: 'particle',
          stem,
          tables: [],
          notes: [`Forma flexionada de ${stem} (${desc}).`],
        };
      }
    }
  }
  // 4) candidatos com scoring: (regenera + raiz conhecida) > (raiz conhecida) > (só regenera);
  //    dentro do nível: mais afixos primeiro, depois raiz com consoante restaurada (kata > atakan)
  interface Scored {
    c: (typeof cands)[number];
    tier: number;
    depth: number;
    restored: boolean;
  }
  const scored: Scored[] = [];
  for (const c of cands) {
    if (c.affixes.includes('reduplicação (plural)')) continue;
    const inSet = COMMON_ROOTS.has(c.root);
    const regen = paradigmForms(c.root).has(w) || paradigmForms(c.root).has(w.replace(/-/g, ''));
    if (!inSet && !regen) continue;
    const restored =
      /^(k|s|t|p|ng|ny|m|n|c|j)[aiueo]/.test(c.root) &&
      c.affixes.some((a) => /nasal|meny|meng/.test(a));
    scored.push({ c, tier: inSet && regen ? 0 : inSet ? 1 : 2, depth: c.affixes.length, restored });
  }
  scored.sort(
    (a, b) => a.tier - b.tier || b.depth - a.depth || Number(b.restored) - Number(a.restored),
  );
  // sufixo nominal sozinho (-an/-ku/-mu/-nya sobre raiz conhecida) → substantivo
  const sufOnly = scored.find(
    (s) =>
      s.c.affixes.length === 1 &&
      /^-(an|nya|ku|mu|nyalah|nyamu|nyaku)$/.test(s.c.affixes[0]) &&
      COMMON_ROOTS.has(s.c.root),
  );
  if (sufOnly) {
    const R = sufOnly.c.root;
    const desc = describeAffixes(sufOnly.c.affixes, false);
    return {
      lemma: R,
      kind: 'noun',
      stem: R,
      tables: nounTables(R),
      notes: [`Forma flexionada de ${R} (${desc}).`],
    };
  }
  const best = scored[0];
  if (best) {
    const R = best.c.root;
    const desc = describeAffixes(best.c.affixes, best.c.possessive);
    const barePoss =
      best.c.affixes.length === 1 && /^-((nya|ku|mu|nyalah|nyamu|nyaku))$/.test(best.c.affixes[0]);
    if (barePoss || (best.c.possessive && !best.c.active && !best.c.passive)) {
      return {
        lemma: R,
        kind: 'noun',
        stem: R,
        tables: nounTables(R),
        notes: [`Forma flexionada de ${R}${desc ? ` (${desc})` : ''}.`],
      };
    }
    // funcional flexionada só com clítico/sufixo (kepadanya, darinya) → partícula;
    // com prefixo (menyertai, penyertaan) a análise nominal/verbal vence
    const hasPrefix = best.c.affixes.some((a) => !a.startsWith('-'));
    if (FUNCTION.has(R) && !hasPrefix) {
      return {
        lemma: R,
        kind: 'particle',
        stem: R,
        tables: [],
        notes: [`Forma flexionada de ${R}${desc ? ` (${desc})` : ''}.`],
      };
    }
    // prefixo nominal sem marca verbal (per-/pe-/ke-…-an) → substantivo;
    // proclítico agente (ku-/kau-) indica verbo, nunca nominal
    const firstAff = best.c.affixes[0] || '';
    const hasProclitic = best.c.affixes.some((a) => a.includes('proclítico'));
    const nominalPre = /^(pe|per|pel|peng|pen|peny|pem|perke|perte|ke|se)-/.test(
      firstAff.replace(/\s*\(.*\)$/, ''),
    );
    if (nominalPre && !best.c.active && !best.c.passive && !hasProclitic) {
      return {
        lemma: R,
        kind: 'noun',
        stem: R,
        tables: nounTables(R),
        notes: [`Forma flexionada de ${R}${desc ? ` (${desc})` : ''}.`],
      };
    }
    return {
      lemma: R,
      kind: 'verb',
      stem: R,
      tables: [...verbTables(R), ...nounTables(R)],
      notes: [`Forma flexionada de ${R}${desc ? ` (${desc})` : ''}.`],
    };
  }
  // 5) raiz nua (kata dasar) fora do léxico: só os afixos derivacionais.
  //    ERR-153: antes despejava verbo + substantivo + adjetivo (4 tabelas)
  //    para qualquer palavra desconhecida, inclusive partículas.
  if (!w.includes(' ') && w.length >= 2) {
    return {
      lemma: w,
      kind: 'base',
      stem: w,
      tables: verbTables(w),
      notes: [
        'Raiz (kata dasar): os afixos abaixo são derivacionais (formam palavras novas), não flexão obrigatória.',
      ],
    };
  }
  return null;
}
