// Motor local de morfologia do árabe (offline-first).
// Verbo I forma sã: passado (الماضي), presente (المضارع مرفوع), imperativo,
// nomes verbais; raiz trilítera extraída do lema. Fracas/geminadas marcadas.
// Substantivo: masc./fem., singular/dual/plural. Pronomes pessoais.
// Mesma interface MorphTable[] dos demais motores.
// Fonte ao vivo: Wiktionary (sem chave).
import { semProto } from '../semProto';
import DERIVED_GLOSS_JSON from '../../../tabelas/ar/glosas-derivados.json';
import CINCO_NOMES_JSON from '../../../tabelas/ar/cinco-nomes.json';
import NOMES_COM_PLURAL_JSON from '../../../tabelas/ar/nomes-com-plural.json';
import AR_BILITERAL_JSON from '../../../tabelas/ar/palavras-fixas.json';
import AR_ADVERB_JSON from '../../../tabelas/ar/adverbios.json';
import HOLLOW_IMP_MAP_JSON from '../../../tabelas/ar/imperativos-concavos.json';
import ADJECTIVE_LEX_JSON from '../../../tabelas/ar/adjetivos.json';
import ARABIC_KIND_LABEL_JSON from '../../../tabelas/ar/rotulos.json';
import AJWAF_YA_JSON from '../../../tabelas/ar/verbos-concavos-ya.json';
import NAQIS_JSON from '../../../tabelas/ar/verbos-final-fraco.json';
import BROKEN_SINGULAR_JSON from '../../../tabelas/ar/plurais.json';
import PARTICLES_JSON from '../../../tabelas/ar/particulas.json';
import PROCLITICS_JSON from '../../../tabelas/ar/procliticos.json';
import MASDAR_I_JSON from '../../../tabelas/ar/masdar-forma-1.json';
import AR_PREP_SUFIXO_JSON from '../../../tabelas/ar/preposicoes-com-sufixo.json';
import AR_GLOSAS_JSON from '../../../tabelas/ar/glosas.json';
import { detectProperNoun } from '../properNouns';
import { directSurfaceLemmas } from '../fullIndex';
import { table, properNounTable, NOTE_PROPER, type MorphTable } from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
import { TABLES as AR_CLOSED } from '../classTables/ar';
export type { MorphTable } from '../morph-common';

export type ArabicKind =
  | 'verb'
  | 'verb-weak'
  | 'verb-derived'
  | 'noun'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'particle'
  | 'proper'
  | 'unknown';

export interface ArabicAnalysis {
  lemma: string;
  kind: ArabicKind;
  stem: string;
  root: string;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlAr = (lemma: string): string => wiktionaryUrl(lemma, 'Arabic');

export const ARABIC_KIND_LABEL: Record<ArabicKind, string> = semProto(ARABIC_KIND_LABEL_JSON) as unknown as Record<ArabicKind, string>;

const HEAD10 = [
  '',
  '1ª sg',
  '2ª sg m',
  '2ª sg f',
  '3ª sg m',
  '3ª sg f',
  '1ª pl',
  '2ª pl m',
  '2ª pl f',
  '3ª pl m',
  '3ª pl f',
];

const SEC_VERB = 'Verbo (تصريف الأفعال)';
const SEC_NOUN = 'Substantivo (الأسماء)';

const DIACR = /[ً-ٰٟ]/g;
const ALEF = /[أإآٱ]/g;

// Tipos de verbos fracos
type WeakType =
  | 'sound'
  | 'hamza-first'
  | 'hamza-middle'
  | 'hamza-last'
  | 'ajwaf'
  | 'naqis'
  | 'lafeef'
  | 'mudaaf';

function detectWeakType(letters: string): WeakType {
  // Remove hamzas para análise da raiz
  const noHamza = letters.replace(/[أإآٱ]/g, 'ا');
  const hasHamzaFirst = /^[أإآٱ]/.test(letters);
  const hasHamzaMiddle = /.[أإآٱ]/.test(letters);
  const hasHamzaLast = /[أإآٱ]$/.test(letters);
  const hasHamza = hasHamzaFirst || hasHamzaMiddle || hasHamzaLast;

  // Meio e fim fracos (روى, نوى, قوي): conjuga como final fraco.
  if (/^.[وي][ىي]$/.test(noHamza)) return 'naqis';
  // Ajwaf: middle radical é و/ي (ex.: قول→قال، بيع→باع)
  if (noHamza.length >= 3 && /[وي]/.test(noHamza[1])) return 'ajwaf';
  // Naqis: last radical é و/ي/ى (ex.: دعو→دعا، رمي→رمى)
  if (noHamza.length >= 3 && /[ويى]$/.test(noHamza)) return 'naqis';
  // Lafeef: dois fracos
  if ((noHamza.match(/[وي]/g) || []).length >= 2) return 'lafeef';
  // Mudaaf: geminada — shadda expande (مدّ→مدد) p/ comparar
  const expanded = noHamza.replace(/(.)ّ/g, '$1$1');
  if (expanded.length >= 3 && expanded[1] === expanded[2]) return 'mudaaf';
  // Hamza nas posições (last antes de middle: قرأ é hamza-last, não middle)
  if (hasHamzaFirst) return 'hamza-first';
  if (hasHamzaLast) return 'hamza-last';
  if (hasHamzaMiddle) return 'hamza-middle';
  // ا medial/final sem hamza = hollow de و/ي (قال، دعا)
  if (!hasHamza && noHamza.length === 3 && noHamza[1] === 'ا') return 'ajwaf';
  if (!hasHamza && noHamza.length >= 3 && noHamza.endsWith('ا')) return 'naqis';

  return 'sound';
}

/** Vogal média do passado e do presente da I forma, por raiz (عَلِمَ يَعْلَمُ). */
const VOGAIS_FORMA_I: Record<string, [string, string]> = {
  'علم': ['ِ', 'َ'],
  'سمع': ['ِ', 'َ'],
  'عمل': ['ِ', 'َ'],
  'شرب': ['ِ', 'َ'],
  'فرح': ['ِ', 'َ'],
  'رحم': ['ِ', 'َ'],
  'حمد': ['ِ', 'َ'],
  'ركب': ['ِ', 'َ'],
  'لبس': ['ِ', 'َ'],
  'فهم': ['ِ', 'َ'],
  'حزن': ['ِ', 'َ'],
  'شهد': ['ِ', 'َ'],
  'حفظ': ['ِ', 'َ'],
  'فتح': ['َ', 'َ'],
  'جعل': ['َ', 'َ'],
  'منع': ['َ', 'َ'],
  'خلق': ['َ', 'ُ'],
  'كتب': ['َ', 'ُ'],
  'نصر': ['َ', 'ُ'],
  'حكم': ['َ', 'ُ'],
  'دخل': ['َ', 'ُ'],
  'خرج': ['َ', 'ُ'],
  'قتل': ['َ', 'ُ'],
  'عبد': ['َ', 'ُ'],
  'ذكر': ['َ', 'ُ'],
  'شكر': ['َ', 'ُ'],
  'سجد': ['َ', 'ُ'],
  'كفر': ['َ', 'ُ'],
  'صدق': ['َ', 'ُ'],
  'غفر': ['َ', 'ِ'],
  'ضرب': ['َ', 'ِ'],
  'جلس': ['َ', 'ِ'],
  'عرف': ['َ', 'ِ'],
  'رجع': ['َ', 'ِ'],
  'نزل': ['َ', 'ِ'],
  'صبر': ['َ', 'ِ'],
  'كذب': ['َ', 'ِ'],
  'قدر': ['َ', 'ِ'],
  'ملك': ['َ', 'ِ'],
  'ظلم': ['َ', 'ِ'],
  'حمل': ['َ', 'ِ'],
  'كبر': ['ُ', 'ُ'],
  'قرب': ['ُ', 'ُ'],
  'حسن': ['ُ', 'ُ'],
  'بعد': ['ُ', 'ُ'],
};

function verbTables(
  display: string,
  r1: string,
  r2: string,
  r3: string,
  weak: boolean,
  weakType: WeakType = 'sound',
): MorphTable[] {
  // Gera tabelas conforme o tipo de verbo fraco
  switch (weakType) {
    case 'hamza-first': // ex.: أخذ، أمر، أكل - hamza como primeiro radical
      return verbTablesHamzaFirst(display);
    case 'ajwaf': { // ex.: قال، كان، باع - médio fraco (و/ي)
      // ERR-129: o ا de جاء/سار/باع esconde um ي medial (جِئْتُ, يَجِيءُ).
      const r3n = r3.replace(/[أإآ]/g, 'ء');
      const mid = r2 === 'ا' && AJWAF_YA.has(`${r1}${r3n}`) ? 'ي' : r2 === 'ا' ? 'و' : r2;
      return verbTablesAjwaf(display, r1, mid, r3n).map((t) => ({
        ...t,
        rows: t.rows.map((r) => r.map((c, i) => (i === 0 ? c : arabicHamzaSeat(c)))),
      }));
    }
    case 'naqis': // ex.: دعا، رمى - final fraco (و/ي)
      return verbTablesNaqis(display, r1, r2);
    case 'mudaaf': // ex.: مدّ، ردّ - geminada
      return verbTablesMudaaf(display, r1, r2);
    case 'hamza-middle': // ex.: سأل - hamza no meio
    case 'hamza-last': {
      // ex.: قرأ - hamza no fim. A hamza puxa fatha no presente (يَقْرَأُ, يَسْأَلُ).
      const h = /^([ء-ي])([ء-ي])([ء-ي])$/.exec(display);
      if (!h) return verbTablesSound(display, r1, r2, r3, weak);
      return verbTablesSound(display, h[1], h[2], h[3], false, ['\u064E', '\u064E']).map((t) => ({
        ...t,
        rows: t.rows.map((l) => l.map((c, i) => (i === 0 ? c : cadeiraDaHamza(c)))),
      }));
    }
    case 'lafeef': // dois fracos
    default: {
      // Verbo regular (são). ERR-299/375: a classe vocálica da I forma é do
      // verbo (عَلِمَ يَعْلَمُ, ضَرَبَ يَضْرِبُ, كَتَبَ يَكْتُبُ), não sempre a/u.
      const vogais = VOGAIS_FORMA_I[`${r1}${r2}${r3}`];
      return vogais
        ? verbTablesSound(display, r1, r2, r3, weak, [vogais[0], vogais[1]])
        : verbTablesSound(display, r1, r2, r3, weak);
    }
  }
}

/** Masdar conhecido da I forma, quando foge de فَعْل. */
const MASDAR_I: Record<string, string> = semProto(MASDAR_I_JSON) as unknown as Record<string, string>;
const AR_PREP_SUFIXO: Record<string, [string, string]> = semProto(AR_PREP_SUFIXO_JSON) as unknown as Record<string, [string, string]>;

function verbTablesSound(
  display: string,
  r1: string,
  r2: string,
  r3: string,
  weak: boolean,
  /** Vogais do verbete: [média do passado, média do presente]. Sem elas, o esquema a/u. */
  vogais: [string, string] = ['\u064E', '\u064F'],
): MorphTable[] {
  const [VP, VI] = vogais;
  const F = 'َ',
    D = 'ُ',
    I = 'ِ',
    S = 'ْ';
  const pastStem = `${r1}${F}${r2}${VP}${r3}${F}`;
  const past = [
    `${r1}${F}${r2}${VP}${r3}${S}ت${D}`,
    `${r1}${F}${r2}${VP}${r3}${S}ت${F}`,
    `${r1}${F}${r2}${VP}${r3}${S}ت${I}`,
    pastStem,
    `${r1}${F}${r2}${VP}${r3}${F}ت${S}`,
    `${r1}${F}${r2}${VP}${r3}${S}ن${F}ا`,
    `${r1}${F}${r2}${VP}${r3}${S}ت${D}م${S}`,
    `${r1}${F}${r2}${VP}${r3}${S}ت${D}نّ${F}`,
    `${r1}${F}${r2}${VP}${r3}${D}وا`,
    `${r1}${F}${r2}${VP}${r3}${S}ن${F}`,
  ];
  // Verbo de و inicial (مثال): o و cai no presente e no imperativo (وَضَعَ → يَضَعُ).
  const caiWaw = r1 === 'و' && (VI !== D || VP !== F);
  const presInner = `${caiWaw ? '' : `${r1}${S}`}${r2}${VI}${r3}`;
  const impBase = caiWaw ? presInner : `ا${VI === D ? D : I}${presInner}`;
  const pres = [
    `أ${F}${presInner}${D}`,
    `ت${F}${presInner}${D}`,
    `ت${F}${presInner}${I}ينَ`,
    `ي${F}${presInner}${D}`,
    `ت${F}${presInner}${D}`,
    `ن${F}${presInner}${D}`,
    `ت${F}${presInner}${D}ونَ`,
    `ت${F}${presInner}${S}ن${F}`,
    `ي${F}${presInner}${D}ونَ`,
    `ي${F}${presInner}${S}ن${F}`,
  ];
  const imperative = [
    `${impBase}${S}`,
    `${impBase}${I}ي`,
    `${impBase}${D}وا`,
    `${impBase}${S}ن${F}`,
  ];
  // ERR-501: o masdar da I forma não tem molde único (عِلْم, عَمَل, خُرُوج).
  const masdar = MASDAR_I[`${r1}${r2}${r3}`] ?? `${r1}${F}${r2}${S}${r3}`;
  return [
    table(
      `Passado (الماضي) — ${display}`,
      HEAD10,
      [['ativo', ...past]],
      `Sufixos após o tema ${VP === I ? 'فَعِلَ' : VP === D ? 'فَعُلَ' : 'فَعَلَ'}: -تُ، -تَ، -تِ، ـَ، -َتْ، -نَا، -تُمْ، -تُنَّ، -وا، -نَ.`,
      SEC_VERB,
    ),
    table(
      `Presente (المضارع) — ${display}`,
      HEAD10,
      [['ativo', ...pres]],
      `Prefixos أ/ت/ي/ن + tema ${VI === D ? 'يَفْعُلُ' : VI === I ? 'يَفْعِلُ' : 'يَفْعَلُ'}; 2ª fsg e plurais masculinos levam -نَ (نون الرفع).`,
      SEC_VERB,
    ),
    table(
      `Imperativo · masdar — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo 2ª m', imperative[0]],
        ['imperativo 2ª f', imperative[1]],
        ['imperativo 2ª pl m', imperative[2]],
        ['imperativo 2ª pl f', imperative[3]],
        ['masdar (nome verbal)', masdar],
        ['particípio ativo', `${r1}${F}ا${r2}${I}${r3}`],
        ['particípio passivo', `م${F}${r1}${S}${r2}${D}و${r3}`],
      ],
      weak
        ? 'Raiz fraca/geminada: formas reais alternam (قال/يقول، مدّ/يمدّ) — acima o esquema são.'
        : `Futuro: سَـ ou سوف + presente (سَ${pres[3]}). Negação do passado: لَمْ + presente jussivo.`,
      SEC_VERB,
    ),
  ];
}

// ذهب (dhahaba = ir) é trilítero são, mas conjuga no padrão فَعَلَ/يَفْعَلُ
// (com fatha na segunda radical) e tem masdar فَعَال: يَذْهَبُ / اِذْهَبْ /
// ذَهَاب. O esquema genérico يَفْعُلُ / اُذْهُبْ / ذَهْب estava errado para
// esta raiz — era o que a QA via como "vocalização com damma".
function verbTablesDhahab(display: string, r1: string, r2: string, r3: string): MorphTable[] {
  const F = 'َ',
    D = 'ُ',
    I = 'ِ',
    S = 'ْ';
  const pastStem = `${r1}${F}${r2}${F}${r3}${F}`;
  const past = [
    `${r1}${F}${r2}${F}${r3}${S}ت${D}`,
    `${r1}${F}${r2}${F}${r3}${S}ت${F}`,
    `${r1}${F}${r2}${F}${r3}${S}ت${I}`,
    pastStem,
    `${r1}${F}${r2}${F}${r3}${F}ت${S}`,
    `${r1}${F}${r2}${F}${r3}${S}ن${F}ا`,
    `${r1}${F}${r2}${F}${r3}${S}ت${D}م${S}`,
    `${r1}${F}${r2}${F}${r3}${S}ت${D}نّ${F}`,
    `${r1}${F}${r2}${F}${r3}${D}وا`,
    `${r1}${F}${r2}${F}${r3}${S}ن${F}`,
  ];
  const pastPassive = [
    `${r1}${D}${r2}${I}${r3}${S}ت${D}`,
    `${r1}${D}${r2}${I}${r3}${S}ت${F}`,
    `${r1}${D}${r2}${I}${r3}${S}ت${I}`,
    `${r1}${D}${r2}${I}${r3}${F}`,
    `${r1}${D}${r2}${I}${r3}${F}ت${S}`,
    `${r1}${D}${r2}${I}${r3}${S}ن${F}ا`,
    `${r1}${D}${r2}${I}${r3}${S}ت${D}م${S}`,
    `${r1}${D}${r2}${I}${r3}${S}ت${D}نّ${F}`,
    `${r1}${D}${r2}${I}${r3}${D}وا`,
    `${r1}${D}${r2}${I}${r3}${S}ن${F}`,
  ];
  const presInner = `${r1}${S}${r2}${F}${r3}`;
  const pres = [
    `أ${F}${presInner}${D}`,
    `ت${F}${presInner}${D}`,
    `ت${F}${presInner}${I}ينَ`,
    `ي${F}${presInner}${D}`,
    `ت${F}${presInner}${D}`,
    `ن${F}${presInner}${D}`,
    `ت${F}${presInner}${D}ونَ`,
    `ت${F}${presInner}${S}ن${F}`,
    `ي${F}${presInner}${D}ونَ`,
    `ي${F}${presInner}${S}ن${F}`,
  ];
  const presPassive = [
    `أ${D}${r1}${S}${r2}${F}${r3}${D}`,
    `ت${D}${r1}${S}${r2}${F}${r3}${D}`,
    `ت${D}${r1}${S}${r2}${F}${r3}${I}ينَ`,
    `ي${D}${r1}${S}${r2}${F}${r3}${D}`,
    `ت${D}${r1}${S}${r2}${F}${r3}${D}`,
    `ن${D}${r1}${S}${r2}${F}${r3}${D}`,
    `ت${D}${r1}${S}${r2}${F}${r3}${D}ونَ`,
    `ت${D}${r1}${S}${r2}${F}${r3}${S}ن${F}`,
    `ي${D}${r1}${S}${r2}${F}${r3}${D}ونَ`,
    `ي${D}${r1}${S}${r2}${F}${r3}${S}ن${F}`,
  ];
  const imperative = [
    `ا${I}${r1}${S}${r2}${F}${r3}${S}`,
    `ا${I}${r1}${S}${r2}${F}${r3}${I}ي`,
    `ا${I}${r1}${S}${r2}${F}${r3}${D}وا`,
    `ا${I}${r1}${S}${r2}${F}${r3}${S}ن${F}`,
  ];
  return [
    table(
      `Passado (الماضي) — ${display}`,
      HEAD10,
      [
        ['ativo', ...past],
        ['passivo', ...pastPassive],
      ],
      'Sufixos após o tema فَعَلَ: -تُ، -تَ، -تِ، ـَ، -َتْ، -نَا، -تُمْ، -تُنَّ، -وا، -نَ.',
      SEC_VERB,
    ),
    table(
      `Presente (المضارع) — ${display}`,
      HEAD10,
      [
        ['ativo', ...pres],
        ['passivo', ...presPassive],
      ],
      'Ativo: يَفْعَلُ / أَذْهَبُ. Passivo: يُفْعَلُ / أُذْهَبُ, com vocalização distinta da voz ativa.',
      SEC_VERB,
    ),
    table(
      `Imperativo · masdar — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo 2ª m', imperative[0]],
        ['imperativo 2ª f', imperative[1]],
        ['imperativo 2ª pl m', imperative[2]],
        ['imperativo 2ª pl f', imperative[3]],
        ['masdar (nome verbal)', `${r1}${F}${r2}${F}ا${r3}`],
        ['particípio ativo', `${r1}${F}ا${r2}${I}${r3}`],
        ['particípio passivo', `م${F}${r1}${S}${r2}${D}و${r3}`],
      ],
      'Imperativo com همزة كسرة (اِذْهَبْ) e masdar على وزن فَعَال (ذَهَاب).',
      SEC_VERB,
    ),
  ];
}

/** Hamza inicial: vogal média do passado e do presente. Sem entrada: فَعَلَ / يَفْعُلُ (أَخَذَ, يَأْخُذُ). */
const HAMZA_INICIAL: Record<string, { vogais: [string, string]; masdar?: string }> = {
  أمن: { vogais: ['ِ', 'َ'] },
  أذن: { vogais: ['ِ', 'َ'], masdar: 'إِذْن' },
  أثم: { vogais: ['ِ', 'َ'], masdar: 'إِثْم' },
  ألم: { vogais: ['ِ', 'َ'], masdar: 'أَلَم' },
  أسف: { vogais: ['ِ', 'َ'], masdar: 'أَسَف' },
  ألف: { vogais: ['ِ', 'َ'], masdar: 'أُلْفَة' },
  أنس: { vogais: ['ِ', 'َ'], masdar: 'أُنْس' },
  أسر: { vogais: ['َ', 'ِ'] },
};
/** Só estes três perdem a hamza no imperativo (خُذْ, كُلْ, مُرْ). */
const IMPERATIVO_CURTO = new Set(['أخذ', 'أكل', 'أمر']);

function verbTablesHamzaFirst(display: string): MorphTable[] {
  const clean = display.replace(/[أإآٱ]/g, '').replace(DIACR, '');
  const r2 = clean[0] || 'خ';
  const r3 = clean[1] || 'ذ';
  const F = 'َ', D = 'ُ', I = 'ِ', S = 'ْ';
  const raiz = `أ${r2}${r3}`;
  const { vogais: [vp, vi], masdar } = HAMZA_INICIAL[raiz] ?? { vogais: [F, D] as [string, string], masdar: undefined };
  const p = `أ${F}${r2}${vp}${r3}`; // أَخَذ
  // r3 = ن/ت funde com o sufixo: أَمِنَّا
  const suf = (c: string, resto: string) => (r3 === c ? `${p}ّ${resto}` : `${p}${S}${c}${resto}`);
  const past = [
    suf('ت', D), suf('ت', F), suf('ت', I), `${p}${F}`, `${p}${F}ت${S}`,
    suf('ن', `${F}ا`), suf('ت', `${D}م${S}`), suf('ت', `${D}نّ${F}`), `${p}${D}وا`, suf('ن', F),
  ];
  const q = (pre: string) => `${pre}${F}أ${S}${r2}${vi}${r3}`; // يَأْخُذ
  const fem = (pre: string) => (r3 === 'ن' ? `${q(pre)}ّ${F}` : `${q(pre)}${S}ن${F}`);
  const pres = [
    `آ${r2}${vi}${r3}${D}`, `${q('ت')}${D}`, `${q('ت')}${I}ين${F}`, `${q('ي')}${D}`, `${q('ت')}${D}`,
    `${q('ن')}${D}`, `${q('ت')}${D}ون${F}`, fem('ت'), `${q('ي')}${D}ون${F}`, fem('ي'),
  ];
  const curto = IMPERATIVO_CURTO.has(raiz);
  const imp = curto ? `${r2}${D}${r3}` : vi === D ? `اُؤ${S}${r2}${vi}${r3}` : `اِئ${S}${r2}${vi}${r3}`;
  return [
    table(
      `Passado (الماضي) — ${display}`,
      HEAD10,
      [['ativo', ...past]],
      'Verbo com hamza no primeiro radical: no passado a hamza fica no início.',
      SEC_VERB,
    ),
    table(
      `Presente (المضارع) — ${display}`,
      HEAD10,
      [['ativo', ...pres]],
      `Presente: a hamza vem depois do prefixo (${q('ي')}${D}); na 1ª sg, أَأْ vira آ (${pres[0]}).`,
      SEC_VERB,
    ),
    table(
      `Imperativo · masdar — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo 2ª m', `${imp}${S}`],
        ['imperativo 2ª f', `${imp}${I}ي`],
        ['imperativo 2ª pl m', `${imp}${D}وا`],
        ['masdar (nome verbal)', masdar ?? `أ${F}${r2}${S}${r3}`],
        ['particípio ativo', `آ${r2}${I}${r3}`],
        ['particípio passivo', `م${F}أ${S}${r2}${D}و${r3}`],
      ],
      curto ? 'No imperativo este verbo perde a hamza.' : 'No imperativo a hamza do radical fica sobre uma vogal de apoio.',
      SEC_VERB,
    ),
  ];
}

// Ocos de ي medial (ي no presente: يَجِيءُ, يَسِيرُ, يَبِيعُ). Chave = 1ª+3ª radical.
const AJWAF_YA = new Set<string>(AJWAF_YA_JSON);

// Final fraco (1ª+2ª radical): iya = نَسِيَ/يَنْسَى; a = سَعَى/يَسْعَى. Os demais: دَعَا/يَدْعُو e رَمَى/يَرْمِي.
const NAQIS_IYA = new Set<string>(NAQIS_JSON.iya);
const NAQIS_A = new Set<string>(NAQIS_JSON.a);
/** نسي, بقي, رضي: o lema termina em ي, não em ى. */
export const ehNaqisIya = (raiz: string): boolean => raiz.length === 3 && raiz[2] === 'ي' && NAQIS_IYA.has(raiz.slice(0, 2));

/** Cadeira da hamza nas formas geradas: ِءْ → ِئْ (جِئْتُ), يءِ/يءُ + sufixo → يئ (جِيئِي, يَجِيئُونَ). */
function arabicHamzaSeat(form: string): string {
  return form
    .replace(/ائِء$/, 'اءٍ')
    .replace(/َءْ/g, 'َأْ')
    .replace(/ِء/g, 'ِئ')
    .replace(/يء([ُِ])(?=[^\s])/g, 'يئ$1');
}

const AR_SURFACE_LEMMA: Record<
  string,
  { lemma: string; analyzeAs: string; root: string; note: string; pos?: string }
> = (() => {
  const out: Record<string, { lemma: string; analyzeAs: string; root: string; note: string; pos?: string }> = semProto({});
  const add = (forms: string[], lemma: string, analyzeAs: string, root: string, note: string, pos?: string) => {
    for (const f of forms) out[f] = { lemma, analyzeAs, root, note: note.replace('{f}', f), ...(pos ? { pos } : {}) };
  };
  add(['كانت', 'كانوا', 'كنت', 'كنا', 'يكون', 'تكون', 'نكون', 'أكون', 'يكونون', 'يكن', 'تكن', 'كن', 'كنتم', 'كنتن', 'كونوا', 'كوني', 'أكن', 'نكن', 'يكونوا', 'تكونوا', 'تكونين', 'تكونون'], 'كان', 'كَانَ', 'كون',
    '{f} → كَانَ (raiz ك-و-ن, verbo oco).', 'verb');
  add(['يقول', 'تقول', 'نقول', 'أقول', 'يقولون', 'قالت', 'قالوا', 'قلت', 'قلنا', 'قلتم', 'تقولون', 'قولوا'], 'قال', 'قَالَ', 'قول',
    '{f} → قَالَ (raiz ق-و-ل, verbo oco).', 'verb');
  add(['يجيء', 'يجيئ', 'تجيء', 'أجيء', 'جئت', 'جئنا', 'جاءت', 'جاءوا', 'جاؤوا'], 'جاء', 'جَاءَ', 'جيء',
    '{f} → جَاءَ (raiz ج-ي-ء: oco de ي + hamza final).', 'verb');
  add(['يؤمن', 'تؤمن', 'نؤمن', 'أؤمن', 'يؤمنون', 'تؤمنون', 'آمن', 'آمنوا', 'آمنت', 'آمنا', 'آمنتم', 'آمنوا', 'يؤمنوا', 'تؤمنوا', 'تؤمني', 'تؤمنين'], 'آمن', 'آمَنَ', 'أمن',
    '{f} → آمَنَ (Forma IV أَفْعَلَ da raiz ء-م-ن, “crer”).', 'verb');
  add(['أعطى', 'أعطاهم', 'أعطاه', 'أعطاها', 'أعطاني', 'يعطي', 'يعطيهم', 'أعطيت', 'أعطوا'], 'أعطى', 'أَعْطَى', 'عطو',
    '{f} → أَعْطَى (Forma IV da raiz ع-ط-و, “dar”); -هُمْ/-هُ = pronome objeto.', 'verb');
  add(['نهارا', 'نهار'], 'نهار', 'نَهَار', 'نهر', '{f} → نَهَار (“dia”); -ًا = tanwin acusativo.', 'noun');
  add(['قلوب', 'القلوب', 'قلوبهم', 'قلوبكم'], 'قلب', 'قَلْب', 'قلب', '{f} → قَلْب (“coração”), plural quebrado قُلُوب.', 'noun');
  add(['السماوات', 'سماوات', 'السموات'], 'سماء', 'سَمَاء', 'سمو', '{f} → سَمَاء (“céu”), plural سَمَاوَات.', 'noun');
  add(['العالم'], 'عالم', 'عَالَم', 'علم', '{f} → عَالَم (“mundo”), ال + substantivo.', 'noun');
  add(['طوبى'], 'طوبى', 'طُوبَى', 'طيب', '{f}: substantivo “bem-aventurança” (طُوبَى لِـ “bem-aventurado”).', 'noun');
  return out;
})();

/** Cadeira da hamza no meio e no fim: بَدْء, بَادِئ, تَبْدَئِينَ, بَدَؤُوا, مَسْؤُول. */
function cadeiraDaHamza(form: string): string {
  return form
    .replace(/ِأ/g, 'ِئ')
    .replace(/أِ/g, 'ئِ')
    .replace(/وأ$/, 'وء')
    .replace(/ْأ$/, 'ْء')
    .replace(/أُو/g, 'ؤُو');
}

/** Ocos com ا no presente (خَافَ, يَخَافُ, خِفْتُ): chave = 1ª+3ª radical → masdar e particípio passivo. */
const AJWAF_A: Record<string, [string, string]> = {
  خف: ['خَوْف', 'مَخُوف'],
  نم: ['نَوْم', '—'],
  نل: ['نَيْل', 'مَنِيل'],
  هب: ['هَيْبَة', 'مَهِيب'],
  غر: ['غَيْرَة', '—'],
  شء: ['مَشِيئَة', '—'],
  كد: ['كَوْد', '—'],
  زل: ['زَوَال', '—'],
};

function verbTablesAjwaf(display: string, r1: string, r2: string, r3: string): MorphTable[] {
  // Verbo أجوف (médio fraco و/ي): قال/كون → كَانَ/يَكُونُ/كُنْتُ; باع/بيع → بَاعَ/يَبِيعُ/بِعْتُ
  const F = 'َ',
    D = 'ُ',
    I = 'ِ',
    S = 'ْ';
  const isYa = r2 === 'ي';
  const tipoA = AJWAF_A[`${r1}${r3}`];
  const V = isYa || tipoA ? I : D;
  const L = tipoA ? 'ا' : isYa ? 'ي' : 'و';
  /** Vogal do presente e do imperativo: يَخَافُ, يَبِيعُ, يَكُونُ. */
  const P = tipoA ? F : V;
  const past = [
    `${r1}${V}${r3}${S}ت${D}`, // 1sg كُنْتُ
    `${r1}${V}${r3}${S}ت${F}`, // 2ms كُنْتَ
    `${r1}${V}${r3}${S}ت${I}`, // 2fs كُنْتِ
    `${r1}${F}ا${r3}${F}`, // 3ms كَانَ
    `${r1}${F}ا${r3}${F}ت${S}`, // 3fs كَانَتْ
    r3 === 'ن' ? `${r1}${V}نّ${F}ا` : `${r1}${V}${r3}${S}ن${F}ا`, // 1pl كُنَّا
    `${r1}${V}${r3}${S}ت${D}م${S}`, // 2mp كُنْتُمْ
    `${r1}${V}${r3}${S}ت${D}نّ${F}`, // 2fp كُنْتُنَّ → kuntunna (antes: كُنْتُنْ → kuntun)
    `${r1}${F}ا${r3}${D}وا`, // 3mp كَانُوا
    r3 === 'ن' ? `${r1}${V}نّ${F}` : `${r1}${V}${r3}${S}ن${F}`, // 3fp كُنَّ
  ];
  // Presente: يَكُونُ / يَبِيعُ (vogal longa و/ي no tema; encurta em 2fp/3fp)
  const pres = [
    `أ${F}${r1}${P}${L}${r3}${D}`,
    `ت${F}${r1}${P}${L}${r3}${D}`,
    `ت${F}${r1}${P}${L}${r3}${I}ين${F}`,
    `ي${F}${r1}${P}${L}${r3}${D}`,
    `ت${F}${r1}${P}${L}${r3}${D}`,
    `ن${F}${r1}${P}${L}${r3}${D}`,
    `ت${F}${r1}${P}${L}${r3}${D}ون${F}`,
    `ت${F}${r1}${P}${r3}${S}ن${F}`,
    `ي${F}${r1}${P}${L}${r3}${D}ون${F}`,
    `ي${F}${r1}${P}${r3}${S}ن${F}`,
  ];
  const imperative = [
    `${r1}${P}${r3}${S}`,
    `${r1}${P}${L}${r3}${I}ي`,
    `${r1}${P}${L}${r3}${D}وا`,
    r3 === 'ن' ? `${r1}${P}نّ${F}` : `${r1}${P}${r3}${S}ن${F}`,
  ];
  const masdar = tipoA ? tipoA[0] : isYa && r3 === 'ء' ? `م${F}${r1}${I}ي${r3}` : `${r1}${F}${L}${S}${r3}`;
  return [
    table(
      `Passado (الماضي) — ${display}`,
      HEAD10,
      [['ativo', ...past]],
      `Verbo أجوف (médio و/ي): o radical médio aparece como ا longa na 3ª pessoa (${past[3]}) e cai diante de sufixo consonantal (${past[0]}).`,
      SEC_VERB,
    ),
    table(
      `Presente (المضارع) — ${display}`,
      HEAD10,
      [['ativo', ...pres]],
      `Presente: ${tipoA ? 'يَفْعَلُ' : isYa ? 'يَفْعِلُ' : 'يَفْعُلُ'} → ${pres[3]} (médio vira ${L} longa).`,
      SEC_VERB,
    ),
    table(
      `Imperativo · masdar — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo 2ª m', imperative[0]],
        ['imperativo 2ª f', imperative[1]],
        ['imperativo 2ª pl m', imperative[2]],
        ['imperativo 2ª pl f', imperative[3]],
        ['masdar (nome verbal)', masdar],
        ['particípio ativo', `${r1}${F}ائ${I}${r3}`],
        ['particípio passivo', tipoA ? tipoA[1] : `م${F}${r1}${V}${L}${r3}`],
      ],
      'Verbo أجوف — radical médio fraco (و/ي).',
      SEC_VERB,
    ),
  ];
}

function verbTablesRaA(display: string): MorphTable[] {
  const past = [
    'رَأَيْتُ',
    'رَأَيْتَ',
    'رَأَيْتِ',
    'رَأَى',
    'رَأَتْ',
    'رَأَيْنَا',
    'رَأَيْتُمْ',
    'رَأَيْتُنَّ',
    'رَأَوْا',
    'رَأَيْنَ',
  ];
  const pres = [
    'أَرَى',
    'تَرَى',
    'تَرَيْنَ',
    'يَرَى',
    'تَرَى',
    'نَرَى',
    'تَرَوْنَ',
    'تَرَيْنَ',
    'يَرَوْنَ',
    'يَرَيْنَ',
  ];
  return [
    table(
      `Passado (الماضي) — ${display}`,
      HEAD10,
      [['ativo', ...past]],
      'Verbo ناقص مهْموز العين (رَأَى): mantém أ no passado (رَأَيْتُ) e cai a hamza no presente/imperativo.',
      SEC_VERB,
    ),
    table(
      `Presente (المضارع) — ${display}`,
      HEAD10,
      [['ativo', ...pres]],
      'A hamza medial cai no presente (أَرَى / يَرَى).',
      SEC_VERB,
    ),
    table(
      `Imperativo · masdar — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo 2ª m', 'رَ'],
        ['imperativo 2ª f', 'رَيْ'],
        ['imperativo 2ª pl m', 'رَوْا'],
        ['masdar (nome verbal)', 'رُؤْيَة'],
        ['particípio ativo', 'رَاءٍ'],
        ['particípio passivo', 'مَرْئِيّ'],
      ],
      'Verbo irregular frequente رَأَى (ver).',
      SEC_VERB,
    ),
  ];
}

/** Final fraco: دعا (و), رمى (ي), سعى (ي com presente em -ā) e نسي (فَعِلَ). */
function verbTablesNaqis(display: string, r1: string, r2: string): MorphTable[] {
  if (r1 === 'ر' && (r2 === 'أ' || r2 === 'ا')) return verbTablesRaA(display);
  const [F, D, I, S] = ['َ', 'ُ', 'ِ', 'ْ'];
  const k1 = display.startsWith('أ') ? 'أ' : r1;
  const chave = `${k1}${r2}`;
  const iya = NAQIS_IYA.has(chave);
  const waw = !iya && /[او]$/.test(display);
  const emA = iya || NAQIS_A.has(chave);
  const a = `${k1}${F}${r2}`;
  const L = waw ? 'و' : 'ي';
  const longo = iya ? `${a}${I}ي` : `${a}${F}${L}${S}`;
  const past = [
    `${longo}ت${D}`,
    `${longo}ت${F}`,
    `${longo}ت${I}`,
    iya ? `${a}${I}ي${F}` : `${a}${F}${waw ? 'ا' : 'ى'}`,
    iya ? `${a}${I}ي${F}ت${S}` : `${a}${F}ت${S}`,
    `${longo}ن${F}ا`,
    `${longo}ت${D}م${S}`,
    `${longo}ت${D}ن${Sh}${F}`,
    iya ? `${a}${D}وا` : `${a}${F}و${S}ا`,
    `${longo}ن${F}`,
  ];
  // Com و inicial (وَفَى) o و cai no presente: يَفِي.
  const tema = `${k1 === 'و' && !emA ? '' : `${k1}${S}`}${r2}`;
  const sg = emA ? `${F}ى` : waw ? `${D}و` : `${I}ي`;
  const fem = emA ? `${F}ي${S}ن${F}` : `${I}ين${F}`;
  const masc = emA ? `${F}و${S}ن${F}` : `${D}ون${F}`;
  const plFem = emA ? fem : waw ? `${D}ون${F}` : `${I}ين${F}`;
  const pres = [
    `أ${F}${tema}${sg}`,
    `ت${F}${tema}${sg}`,
    `ت${F}${tema}${fem}`,
    `ي${F}${tema}${sg}`,
    `ت${F}${tema}${sg}`,
    `ن${F}${tema}${sg}`,
    `ت${F}${tema}${masc}`,
    `ت${F}${tema}${plFem}`,
    `ي${F}${tema}${masc}`,
    `ي${F}${tema}${plFem}`,
  ].map((f) => f.replace(`أ${F}أ${S}`, 'آ'));
  const semAlif = k1 === 'و' && !emA;
  const imp = `${semAlif ? '' : `ا${waw ? D : I}`}${tema.replace('أ', 'ئ')}`;
  const masdarNaqis = MASDAR_I[`${k1}${r2}${waw ? 'و' : 'ي'}`];
  return [
    table(
      `Passado (الماضي) — ${display}`,
      HEAD10,
      [['ativo', ...past]],
      'Verbo ناقص (final و/ي): o radical fraco some ou vira vogal longa (دَعَا، رَمَى، نَسِيَ).',
      SEC_VERB,
    ),
    table(
      `Presente (المضارع) — ${display}`,
      HEAD10,
      [['ativo', ...pres]],
      'O radical final aparece como vogal longa (يَدْعُو، يَرْمِي، يَنْسَى).',
      SEC_VERB,
    ),
    table(
      `Imperativo · masdar — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo 2ª m', `${imp}${emA ? F : waw ? D : I}`],
        ['imperativo 2ª f', emA ? `${imp}${F}ي${S}` : `${imp}${I}ي`],
        ['imperativo 2ª pl m', emA ? `${imp}${F}و${S}ا` : `${imp}${D}وا`],
        ...(masdarNaqis ? [['masdar (nome verbal)', masdarNaqis] as [string, string]] : []),
        ['particípio ativo', `${k1}${F}ا${r2}ٍ`.replace(`أ${F}ا`, 'آ')],
        ['particípio passivo', `م${F}${k1}${S}${r2}${waw ? `${D}و` : `${I}ي`}${Sh}`],
      ],
      'Verbo ناقص — radical final fraco (و/ي).',
      SEC_VERB,
    ),
  ];
}

/** Presente dos geminados: a vogal não sai da raiz; sem estar aqui, é u (يَمُدُّ). */
const MUDAAF_I = new Set(['رف', 'ضل', 'قل', 'تم', 'فر', 'خف', 'صح', 'حن', 'ذل', 'جف', 'عف', 'كل', 'دب']);
const MUDAAF_A = new Set(['مس', 'ظل', 'ود', 'مل', 'عض']);

function verbTablesMudaaf(display: string, r1: string, r2: string): MorphTable[] {
  // Verbo مضاعف (geminado): مَدَّ، رَدَّ. A shadda só se desfaz antes de
  // desinência que começa por consoante (مَدَدْتُ, يَمْدُدْنَ).
  const chave = `${r1}${r2}`;
  const v = MUDAAF_I.has(chave) ? 'ِ' : MUDAAF_A.has(chave) ? 'َ' : 'ُ';
  const junto = `${r1}َ${r2}ّ`;
  const solto = `${r1}َ${r2}${v === 'َ' ? 'ِ' : 'َ'}${r2}ْ`;
  const past = [
    `${solto}تُ`,
    `${solto}تَ`,
    `${solto}تِ`,
    `${junto}َ`,
    `${junto}َتْ`,
    `${solto}نَا`,
    `${solto}تُمْ`,
    `${solto}تُنَّ`,
    `${junto}ُوا`,
    `${solto}نَ`,
  ];
  const tema = `${r1}${v}${r2}ّ`;
  const temaSolto = `${r1}ْ${r2}${v}${r2}ْنَ`;
  const pres = [
    `أَ${tema}ُ`,
    `تَ${tema}ُ`,
    `تَ${tema}ِينَ`,
    `يَ${tema}ُ`,
    `تَ${tema}ُ`,
    `نَ${tema}ُ`,
    `تَ${tema}ُونَ`,
    `تَ${temaSolto}`,
    `يَ${tema}ُونَ`,
    `يَ${temaSolto}`,
  ];
  return [
    table(
      `Passado (الماضي) — ${display}`,
      HEAD10,
      [['ativo', ...past]],
      'Verbo مُضَاعَف (geminado): radical médio e final idênticos (مَدَّ، رَدَّ).',
      SEC_VERB,
    ),
    table(
      `Presente (المضارع) — ${display}`,
      HEAD10,
      [['ativo', ...pres]],
      'Presente com shadda no radical duplicado (يَمُدُّ); ela se desfaz no feminino plural (يَمْدُدْنَ).',
      SEC_VERB,
    ),
    table(
      `Imperativo · masdar — ${display}`,
      ['categoria', 'forma'],
      [
        ['imperativo 2ª m', `${tema}َ`],
        ['imperativo 2ª f', `${tema}ِي`],
        ['imperativo 2ª pl m', `${tema}ُوا`],
        ['masdar (nome verbal)', `${junto}`],
        ['particípio ativo', `${r1}َا${r2}ّ`],
        ['particípio passivo', `مَ${r1}ْ${r2}ُو${r2}`],
      ],
      'Verbo مُضَاعَف — radical médio = final.',
      SEC_VERB,
    ),
  ];
}


/**
 * Plural são (-ون) só para gente e adjetivos: nisba em -ي (يَهُودِيّ), particípios
 * com م (مُؤْمِن) e profissões فَعَّال. Nos outros nomes o plural é quebrado, e *جبلون não existe.
 */
function aceitaPluralSao(display: string, base: string): boolean {
  if (/ي$/.test(base) && base.length > 3) return true;
  if (/^مُ/.test(display) || /^.َ.(?:َّ|َّ)ا.$/.test(display)) return true;
  return false;
}

const NOMES_COM_PLURAL: Record<string, [string, string]> = semProto(NOMES_COM_PLURAL_JSON) as unknown as Record<string, [string, string]>;

/**
 * ERR-243 (reteste 24/12): o dual de أَرْض saía sem tashkeel (أرضان / أرضين,
 * "arḍan / arḍyn"). Com o lema vocalizado, o dual leva -َانِ / -َيْنِ
 * (أَرْضَانِ / أَرْضَيْنِ = arḍāni / arḍayni).
 */
function dualVocalizado(display: string, base: string): string {
  const semCaso = display
    .replace(/ًا$/, '')
    .replace(/[ًٌٍَُِ]+$/, '')
    .trim();
  const temVogais = /[َُِْ]/.test(semCaso);
  if (!temVogais) return [`${base.replace(/ة$/, 'ت')}ان`, `${base.replace(/ة$/, 'ت')}ين`].join(' / ');
  const tema = semCaso.replace(/^ال/, '').replace(/ة$/, 'ت');
  return `${tema}َانِ / ${tema}َيْنِ`;
}

/** ERR-407: singular com as vogais do lema (كِتَاب, não كتاب), sem caso nem artigo. */
function singularVocalizado(display: string, base: string): string {
  const semCaso = display.replace(/ًا$/, '').replace(/[ًٌٍَُِ]+$/, '').trim().replace(/^ال/, '');
  return /[َُِْ]/.test(semCaso) ? semCaso : base;
}

const CINCO_NOMES: Record<string, [string, string, string, string]> = semProto(CINCO_NOMES_JSON) as unknown as Record<string, [string, string, string, string]>;

/** أنبياء → نبي: o lema do dicionário às vezes já é o plural. */
const SINGULAR_DO_PLURAL = new Map(
  Object.entries(NOMES_COM_PLURAL).flatMap(([sg, [, pl]]) =>
    pl
      .split(' / ')
      .map((p) => [p.replace(/[\u064B-\u0652\u0670]/g, ''), sg] as const)
      .filter(([p]) => p.length > 2),
  ),
);

function nounTables(display: string, letters: string, adjetivo = false): { tables: MorphTable[]; notes: string[] } {
  // ERR-76: o tanwin alif (ـًا) é uma só marca de caso — remover só o
  // fathatan deixava um alif órfão e gerava dual *نهاراان / *نهاراين.
  const raw = display.replace(/ًا/g, '').replace(/[ً-ٰٟ]/g, '').trim();
  const base = raw.startsWith('ال') && raw.length > 3 ? raw.slice(2) : raw;
  const endsTaMarbuta = base.endsWith('ة');
  const isFem = endsTaMarbuta || (/[هت]$/.test(letters) && letters.length > 2);
  const dual = (s: string) => [`${s}ان`, `${s}ين`];
  const sing = BROKEN_SINGULAR[letters];
  // أرض, نفس, نار: femininos sem ة e com plural próprio (*أرضون não existe).
  const doPlural = NOMES_COM_PLURAL[base] ? undefined : SINGULAR_DO_PLURAL.get(base);
  const real = NOMES_COM_PLURAL[doPlural ?? base];
  const rows: string[][] = real
    ? [[real[0] === 'f' ? 'feminino' : 'masculino', ...(doPlural ? [doPlural, `${doPlural}ان / ${doPlural}ين`] : [singularVocalizado(display, base), dualVocalizado(display, base)]), real[1]]]
    : endsTaMarbuta
    ? (() => {
        if (base === 'كلمة' || letters === 'كلم') {
          return [['feminino', 'كَلِمَةٌ', 'كَلِمَتَانِ / كَلِمَتَيْنِ', 'كَلِمَاتٌ']];
        }
        // ERR-508: com o lema vocalizado (نَقَاوَة), dual e plural com vogais.
        const v = singularVocalizado(display, base);
        if (v !== base && v.endsWith('ة')) {
          const t = v.slice(0, -1).replace(/\u064E$/, '');
          return [['feminino', v, `${t}َتَانِ / ${t}َتَيْنِ`, `${t}َاتٌ`]];
        }
        const stem = base.slice(0, -1);
        return [['feminino', base, `${stem}تان / ${stem}تين`, `${stem}ات`]];
      })()
    : !adjetivo && !aceitaPluralSao(display, base)
    ? [['—', singularVocalizado(display, base), dualVocalizado(display, base), '—']]
    : [
        // As alternativas nom./obl. viram linhas distintas: o QA confirmou
        // que agrupá-las numa só célula impedia a contagem e o destaque
        // individual de كثيرون e كثيرين.
        ...(() => {
          // ERR-508: com o lema vocalizado (رَحِيم), as formas saem com vogais
          // (رَحِيمُونَ, رَحِيمَةٌ); sem vogais no lema, ficam sem.
          const v = singularVocalizado(display, base);
          if (v !== base) {
            return [
              ['masculino (nom.)', v, `${v}َانِ / ${v}َيْنِ`, `${v}ُونَ`],
              ['masculino (obl.)', v, `${v}َانِ / ${v}َيْنِ`, `${v}ِينَ`],
              base === 'كلمة' || letters === 'كلم'
                ? ['feminino', 'كَلِمَةٌ', 'كَلِمَتَانِ / كَلِمَتَيْنِ', 'كَلِمَاتٌ']
                : ['feminino', `${v}َة`, `${v}َتَانِ / ${v}َتَيْنِ`, `${v}َات`],
            ];
          }
          return [
            ['masculino (nom.)', base, dual(base).join(' / '), `${base}ون`],
            ['masculino (obl.)', base, dual(base).join(' / '), `${base}ين`],
            base === 'كلمة' || letters === 'كلم'
              ? ['feminino', 'كَلِمَةٌ', 'كَلِمَتَانِ / كَلِمَتَيْنِ', 'كَلِمَاتٌ']
              : ['feminino', `${base}ة`, `${base}تان / ${base}تين`, `${base}ات`],
          ];
        })(),
      ];
  const tables = [
    table(
      `Substantivo — ${display}`,
      ['gênero', 'singular', 'dual (nom./obl.)', 'plural'],
      rows,
      real
        ? `Palavra ${real[0] === 'f' ? 'feminina' : 'masculina'}; o plural é próprio dela: ${real[1]}.`
        : rows[0][0] === '—'
          ? 'O plural deste nome não está na nossa lista. A maioria dos nomes como este tem plural quebrado (veja os padrões abaixo): confira no dicionário.'
          : `Palavra ${isFem ? 'feminina (provável)' : 'masculina (provável)'} pelo final. Dual sempre -ان/-ين; plural são masculino -ون/-ين, feminino -ات.`,
      SEC_NOUN,
    ),
    ...(letters === 'سلام' || letters === 'سلم'
      ? []
      : [
          table(
            'Plurais quebrados (padrões) — جَمْع التَّكْسِير',
            ['padrão', 'exemplo', 'singular'],
            [
              ['أَفْعِلَاء', 'أَنْبِيَاء (profetas)', 'نَبِيّ'],
              ['فُعَلَاء', 'رُؤَسَاء (chefes)', 'رَئِيس'],
              ['فُعُل', 'كُتُب (livros) · رُسُل (mensageiros)', 'كِتَاب · رَسُول'],
              ['أَفْعَال', 'أَبْوَاب (portas)', 'بَاب'],
              ['فُعُول', 'مُلُوك (reis)', 'مَلِك'],
              ['مَفَاعِل', 'مَسَاجِد (mesquitas)', 'مَسْجِد'],
              ['فِعْلَان', 'إِخْوَان (irmãos)', 'أَخ'],
            ],
            'O plural quebrado muda o esqueleto (não é sufixo): decore o par singular↔plural. Abaixo, os frequentes bíblicos.',
            SEC_NOUN,
          ),
        ]),
  ];
  const notes = [
    'Casos (إعراب) marcam-se pela vogal final: ḍamma (u) = nominativo, fatha (a) = acusativo, kasra (i) = genitivo.',
    ...(letters === 'كلم'
      ? [
          'Translit. com vogais curtas: kalimatun (nom.) / kalimatan (ac.) / kalimatin (gen.); dual kalimatāni; pl. kalimātun.',
        ]
      : []),
    ...(sing ? [`Plural quebrado de ${sing} — pesquise o singular para o paradigma cheio.`] : []),
  ];
  return { tables, notes };
}

// Plurais quebrados frequentes (plural → singular).
const BROKEN_SINGULAR: Record<string, string> = semProto(BROKEN_SINGULAR_JSON) as unknown as Record<string, string>;

function pronounTables(): MorphTable[] {
  return [
    table(
      'Pronomes pessoais (الضَّمَائِر)',
      ['pessoa', 'independente', 'sufixo (-i/-ka…)'],
      [
        ['1ª sg', 'أَنَا', 'ـِي / ـنِي'],
        ['2ª sg m', 'أَنْتَ', 'ـكَ'],
        ['2ª sg f', 'أَنْتِ', 'ـكِ'],
        ['3ª sg m', 'هُوَ', 'ـهُ'],
        ['3ª sg f', 'هِيَ', 'ـهَا'],
        ['1ª pl', 'نَحْنُ', 'ـنَا'],
        ['2ª pl m', 'أَنْتُمْ', 'ـكُمْ'],
        ['2ª pl f', 'أَنْتُنَّ', 'ـكُنَّ'],
        ['3ª pl m', 'هُمْ', 'ـهُمْ'],
        ['3ª pl f', 'هُنَّ', 'ـهُنَّ'],
      ],
      'Sufixos indicam posse/objeto (كِتَابِي meu livro).',
      'Pronome',
    ),
  ];
}

const PARTICLES = PARTICLES_JSON as unknown as string[];

function cleanLetters(w: string): string {
  return w
    .replace(DIACR, '')
    .replace(ALEF, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^ء-غف-ي]/g, '');
}

const PROCLITICS = PROCLITICS_JSON as unknown as string[];

function stripProclitics(letters: string): string {
  // Prefixo futuro سَـ só ocorre antes de verbo no presente (سَيَكْتُبُ), nunca em palavras como سلام.
  if (letters.startsWith('س') && /^س[يتنأ]/.test(letters) && letters.length >= 5) {
    return letters.slice(1);
  }
  for (const p of PROCLITICS) {
    if (letters.startsWith(p) && letters.length - p.length >= 3) return letters.slice(p.length);
  }
  return letters;
}

// ---- formas derivadas II–X: detecção pelo esqueleto + paradigma resumido ----
const F = 'َ',
  D = 'ُ',
  I = 'ِ',
  S = 'ْ';
const Sh = 'ّ';

interface DerivedInfo {
  n: string;
  name: string;
  sense: string;
  /** r1, r2, r3 → [passado 3sg m, presente 3sg m, imperativo 2sg m, masdar, particípio ativo] */
  build: (r1: string, r2: string, r3: string) => [string, string, string, string, string];
}

const isWeakFinal = (c: string) => c === 'و' || c === 'ي' || c === 'ى';
const isWeakMid = (c: string) => c === 'و' || c === 'ي' || c === 'ا';

const DERIVED: DerivedInfo[] = [
  {
    n: 'II',
    name: 'فَعَّلَ',
    sense: 'intensivo ou causativo da I (علَّم “ensinar” ← علم “saber”)',
    build: (r1, r2, r3) => {
      const m = r2 === 'ا' ? 'و' : r2;
      if (isWeakFinal(r3)) {
        return [
          `${r1}${F}${m}${Sh}${F}ى`,
          `ي${D}${r1}${F}${m}${Sh}${I}ي`,
          `${r1}${F}${m}${Sh}${I}`,
          `ت${F}${r1}${S}${m}${I}ي${F}ة`,
          `م${D}${r1}${F}${m}${Sh}ٍ`,
        ];
      }
      return [
        `${r1}${F}${m}${Sh}${F}${r3}${F}`,
        `ي${D}${r1}${F}${m}${Sh}${I}${r3}${D}`,
        `${r1}${F}${m}${Sh}${I}${r3}${S}`,
        `ت${F}${r1}${S}${m}${I}ي${r3}`,
        `م${D}${r1}${F}${m}${Sh}${I}${r3}`,
      ];
    },
  },
  {
    n: 'III',
    name: 'فَاعَلَ',
    sense: 'reciprocidade ou tentativa (قاتَل “combater” ← قتل “matar”)',
    build: (r1, r2, r3) => {
      const m = r2 === 'ا' ? 'و' : r2;
      if (isWeakFinal(r3)) {
        return [
          `${r1}${F}ا${m}${F}ى`,
          `ي${D}${r1}${F}ا${m}${I}ي`,
          `${r1}${F}ا${m}${I}`,
          `م${D}${r1}${F}ا${m}${F}اة`,
          `م${D}${r1}${F}ا${m}ٍ`,
        ];
      }
      return [
        `${r1}${F}ا${m}${F}${r3}${F}`,
        `ي${D}${r1}${F}ا${m}${I}${r3}${D}`,
        `${r1}${F}ا${m}${I}${r3}${S}`,
        `م${D}${r1}${F}ا${m}${F}${r3}${F}ة`,
        `م${D}${r1}${F}ا${m}${I}${r3}`,
      ];
    },
  },
  {
    n: 'IV',
    name: 'أَفْعَلَ',
    sense: 'causativo da I (أَسْلَم “entregar” ← سلم “estar a salvo”)',
    build: (r1, r2, r3) => {
      const isHamzaFirst = r1 === 'أ' || r1 === 'ء' || r1 === 'إ' || r1 === 'آ';
      if (isHamzaFirst && isWeakFinal(r3)) {
        return [
          `آ${r2}${F}ى`,
          `ي${D}ؤ${S}${r2}${I}ي`,
          `آ${r2}${I}`,
          `إ${I}ي${r2}${F}اء`,
          `م${D}ؤ${S}${r2}ٍ`,
        ];
      }
      if (isHamzaFirst) {
        return [
          `آ${r2}${F}${r3}${F}`,
          `ي${D}ؤ${S}${r2}${I}${r3}${D}`,
          `آ${r2}${I}${r3}${S}`,
          `إ${I}ي${r2}${F}ا${r3}`,
          `م${D}ؤ${S}${r2}${I}${r3}`,
        ];
      }
      if (isWeakFinal(r3)) {
        return [
          `أ${F}${r1}${S}${r2}${F}ى`,
          `ي${D}${r1}${S}${r2}${I}ي`,
          `أ${F}${r1}${S}${r2}${I}`,
          `إ${I}${r1}${S}${r2}${F}اء`,
          `م${D}${r1}${S}${r2}ٍ`,
        ];
      }
      if (isWeakMid(r2)) {
        return [
          `أ${F}${r1}${F}ا${r3}${F}`,
          `ي${D}${r1}${I}ي${r3}${D}`,
          `أ${F}${r1}${I}${r3}${S}`,
          `إ${I}${r1}${F}ا${r3}${F}ة`,
          `م${D}${r1}${I}ي${r3}`,
        ];
      }
      return [
        `أ${F}${r1}${S}${r2}${F}${r3}${F}`,
        `ي${D}${r1}${S}${r2}${I}${r3}${D}`,
        `أ${F}${r1}${S}${r2}${I}${r3}${S}`,
        `إ${I}${r1}${S}${r2}${F}ا${r3}`,
        `م${D}${r1}${S}${r2}${I}${r3}`,
      ];
    },
  },
  {
    n: 'V',
    name: 'تَفَعَّلَ',
    sense: 'reflexivo da II (تَكَلَّم “falar” ← كلم)',
    build: (r1, r2, r3) => {
      const m = r2 === 'ا' ? 'و' : r2;
      if (isWeakFinal(r3)) {
        return [
          `ت${F}${r1}${F}${m}${Sh}${F}ى`,
          `ي${F}ت${F}${r1}${F}${m}${Sh}${F}ى`,
          `ت${F}${r1}${F}${m}${Sh}${F}`,
          `ت${F}${r1}${F}${m}${Sh}ٍ`,
          `م${D}ت${F}${r1}${F}${m}${Sh}ٍ`,
        ];
      }
      return [
        `ت${F}${r1}${F}${m}${Sh}${F}${r3}${F}`,
        `ي${F}ت${F}${r1}${F}${m}${Sh}${F}${r3}${D}`,
        `ت${F}${r1}${F}${m}${Sh}${F}${r3}${S}`,
        `ت${F}${r1}${F}${m}${Sh}${D}${r3}`,
        `م${D}ت${F}${r1}${F}${m}${Sh}${I}${r3}`,
      ];
    },
  },
  {
    n: 'VI',
    name: 'تَفَاعَلَ',
    sense: 'recíproco (تَسَاءَل “perguntar-se” ← سأل)',
    build: (r1, r2, r3) => {
      const m = r2 === 'ا' ? 'و' : r2;
      if (isWeakFinal(r3)) {
        return [
          `ت${F}${r1}${F}ا${m}${F}ى`,
          `ي${F}ت${F}${r1}${F}ا${m}${F}ى`,
          `ت${F}${r1}${F}ا${m}${F}`,
          `ت${F}${r1}${F}ا${m}ٍ`,
          `م${D}ت${F}${r1}${F}ا${m}ٍ`,
        ];
      }
      return [
        `ت${F}${r1}${F}ا${m}${F}${r3}${F}`,
        `ي${F}ت${F}${r1}${F}ا${m}${F}${r3}${D}`,
        `ت${F}${r1}${F}ا${m}${F}${r3}${S}`,
        `ت${F}${r1}${F}ا${m}${D}${r3}`,
        `م${D}ت${F}${r1}${F}ا${m}${I}${r3}`,
      ];
    },
  },
  {
    n: 'VII',
    name: 'اِنْفَعَلَ',
    sense: 'passivo/reflexivo (اِنْكَسَرَ “quebrar-se” ← كسر)',
    build: (r1, r2, r3) => {
      if (isWeakFinal(r3)) {
        return [
          `ا${I}ن${S}${r1}${F}${r2}${F}ى`,
          `ي${F}ن${S}${r1}${F}${r2}${I}ي`,
          `ا${I}ن${S}${r1}${F}${r2}${I}`,
          `ا${I}ن${S}${r1}${I}${r2}${F}اء`,
          `م${D}ن${S}${r1}${F}${r2}ٍ`,
        ];
      }
      if (isWeakMid(r2)) {
        return [
          `ا${I}ن${S}${r1}${F}ا${r3}${F}`,
          `ي${F}ن${S}${r1}${F}ا${r3}${D}`,
          `ا${I}ن${S}${r1}${F}${r3}${S}`,
          `ا${I}ن${S}${r1}${I}ي${F}ا${r3}`,
          `م${D}ن${S}${r1}${F}ا${r3}`,
        ];
      }
      return [
        `ا${I}ن${S}${r1}${F}${r2}${F}${r3}${F}`,
        `ي${F}ن${S}${r1}${F}${r2}${I}${r3}${D}`,
        `ا${I}ن${S}${r1}${F}${r2}${I}${r3}${S}`,
        `ا${I}ن${S}${r1}${I}${r2}${F}ا${r3}`,
        `م${D}ن${S}${r1}${F}${r2}${I}${r3}`,
      ];
    },
  },
  {
    n: 'VIII',
    name: 'اِفْتَعَلَ',
    sense: 'reflexivo (اِجْتَمَعَ “reunir-se” ← جمع)',
    build: (r1, r2, r3) => {
      if (r1 === 'و' && !isWeakMid(r2) && !isWeakFinal(r3)) {
        return [
          `ا${I}ت${Sh}${F}${r2}${F}${r3}${F}`,
          `ي${F}ت${Sh}${F}${r2}${I}${r3}${D}`,
          `ا${I}ت${Sh}${F}${r2}${I}${r3}${S}`,
          `ا${I}ت${Sh}${I}${r2}${F}ا${r3}`,
          `م${D}ت${Sh}${F}${r2}${I}${r3}`,
        ];
      }
      if (isWeakFinal(r3)) {
        return [
          `ا${I}${r1}${S}ت${F}${r2}${F}ى`,
          `ي${F}${r1}${S}ت${F}${r2}${I}ي`,
          `ا${I}${r1}${S}ت${F}${r2}${I}`,
          `ا${I}${r1}${S}ت${I}${r2}${F}اء`,
          `م${D}${r1}${S}ت${F}${r2}ٍ`,
        ];
      }
      if (isWeakMid(r2)) {
        return [
          `ا${I}${r1}${S}ت${F}ا${r3}${F}`,
          `ي${F}${r1}${S}ت${F}ا${r3}${D}`,
          `ا${I}${r1}${S}ت${F}${r3}${S}`,
          `ا${I}${r1}${S}ت${I}ي${F}ا${r3}`,
          `م${D}${r1}${S}ت${F}ا${r3}`,
        ];
      }
      return [
        `ا${I}${r1}${S}ت${F}${r2}${F}${r3}${F}`,
        `ي${F}${r1}${S}ت${F}${r2}${I}${r3}${D}`,
        `ا${I}${r1}${S}ت${F}${r2}${I}${r3}${S}`,
        `ا${I}${r1}${S}ت${I}${r2}${F}ا${r3}`,
        `م${D}${r1}${S}ت${F}${r2}${I}${r3}`,
      ];
    },
  },
  {
    n: 'X',
    name: 'اِسْتَفْعَلَ',
    sense: 'pedido/procura (اِسْتَغْفَرَ “pedir perdão” ← غفر)',
    build: (r1, r2, r3) => {
      if (isWeakFinal(r3)) {
        return [
          `ا${I}س${S}ت${F}${r1}${S}${r2}${F}ى`,
          `ي${F}س${S}ت${F}${r1}${S}${r2}${I}ي`,
          `ا${I}س${S}ت${F}${r1}${S}${r2}${I}`,
          `ا${I}س${S}ت${I}${r1}${S}${r2}${F}اء`,
          `م${D}س${S}ت${F}${r1}${S}${r2}ٍ`,
        ];
      }
      if (isWeakMid(r2)) {
        return [
          `ا${I}س${S}ت${F}${r1}${F}ا${r3}${F}`,
          `ي${F}س${S}ت${F}${r1}${I}ي${r3}${D}`,
          `ا${I}س${S}ت${F}${r1}${I}${r3}${S}`,
          `ا${I}س${S}ت${I}${r1}${F}ا${r3}${F}ة`,
          `م${D}س${S}ت${F}${r1}${I}ي${r3}`,
        ];
      }
      return [
        `ا${I}س${S}ت${F}${r1}${S}${r2}${F}${r3}${F}`,
        `ي${F}س${S}ت${F}${r1}${S}${r2}${I}${r3}${D}`,
        `ا${I}س${S}ت${F}${r1}${S}${r2}${I}${r3}${S}`,
        `ا${I}س${S}ت${I}${r1}${S}${r2}${F}ا${r3}`,
        `م${D}س${S}ت${F}${r1}${S}${r2}${I}${r3}`,
      ];
    },
  },
];

/** Detecta forma derivada no núcleo (sem proclíticos). Retorna a forma + raiz.
 *  Trabalha no esqueleto VOCALIZADO (hamza e shadda preservados): sem eles,
 *  علّم vira علم e أسلم vira اسلم — e a forma se perde. */
function detectDerived(
  letters: string,
  vow: string,
): { info: DerivedInfo; root: [string, string, string] } | null {
  const sk = Array.from(vow).filter((ch) => /[ء-غف-يّ]/.test(ch));
  const normA = (ch: string) => ch.replace(/[أإآٱ]/g, 'ا');
  let core = sk;
  if (/^[يتنأ]/.test(core.join('')) && core.length >= 5) core = core.slice(1);
  const L = core.filter((ch) => ch !== 'ّ');
  const hasSh = sk.includes('ّ');
  const idx = { II: 0, III: 1, IV: 2, V: 3, VI: 4, VII: 5, VIII: 6, X: 7 };
  // X: است + 3 (استغفر)
  if (L.slice(0, 3).join('') === 'است' && L.length === 6) {
    return { info: DERIVED[idx.X], root: [L[3], L[4], L[5]] };
  }
  // VII: ان + 3 (انكسر)
  if (L.slice(0, 2).join('') === 'ان' && L.length === 5) {
    return { info: DERIVED[idx.VII], root: [L[2], L[3], L[4]] };
  }
  // VIII: ا _ ت (افتتح)
  if (L.length === 5 && normA(L[0]) === 'ا' && L[2] === 'ت') {
    return { info: DERIVED[idx.VIII], root: [L[1], L[3], L[4]] };
  }
  // VI: ت _ ا (تقاتل)
  if (L.length === 5 && L[0] === 'ت' && normA(L[2]) === 'ا') {
    return { info: DERIVED[idx.VI], root: [L[1], L[3], L[4]] };
  }
  // V: ت + shadda (تكلّم) — L sem a shadda tem 4 letras
  if (hasSh && L.length === 4 && L[0] === 'ت') {
    return { info: DERIVED[idx.V], root: [L[1], L[2], L[3]] };
  }
  // II: shadda (علّم) — L sem a shadda tem 3 letras
  if (hasSh && L.length === 3) {
    return { info: DERIVED[idx.II], root: [L[0], L[1], L[2]] };
  }
  // IV no presente (يُعْوِزُ ← عوز): prefixo ي + 3 consoantes, sem shadda.
  if (/^يُ/.test(vow) && !hasSh && L.length === 4) {
    return { info: DERIVED[idx.IV], root: [L[1], L[2], L[3]] };
  }
  // Padrão nominal فاعل (رَاعِي "pastor") também tem C+ا+C+C: não é Forma III.
  const NOMINAL_FA3IL = new Set(['راعي', 'قاضي', 'صانع', 'عابد', 'كاتب', 'خالق']);
  if (NOMINAL_FA3IL.has(letters.replace(/ّ/g, ''))) return null;
  // III: C + ا (كاتب) — exige alif sem hamza no 2º radical (رَأَيْتُ é Forma I رأى, não III ريت).
  if (L.length === 4 && L[1] === 'ا' && sk[1] !== 'أ' && sk[1] !== 'إ' && sk[1] !== 'آ') {
    return { info: DERIVED[idx.III], root: [L[0], L[2], L[3]] };
  }
  // IV: أ + 3 (أسلم) ou آ + 2 (آمن)
  const sj = sk.join('');
  if (/^[أ]/.test(sj) && L.length === 4) {
    return { info: DERIVED[idx.IV], root: [L[1], L[2], L[3]] };
  }
  if (sj.startsWith('آ') && L.length === 3) {
    return { info: DERIVED[idx.IV], root: ['أ', L[1], L[2]] };
  }
  return null;
}

/**
 * Verbete vocalizado (passado 3ª sg m): a vocalização completa diz a forma sem
 * ambiguidade. Cobre o que o esqueleto de letras confunde: a V lida como II
 * (تَوَقَّعَ), as geminadas (أَحَبَّ, اِهْتَمَّ, اِسْتَحَقَّ) e a VIII com ت assimilado
 * (اِصْطَلَحَ, اِتَّكَلَ).
 */
function derivadaDoVerbete(
  word: string,
): { info: DerivedInfo; root: [string, string, string]; formas: [string, string, string, string, string] } | null {
  // shadda antes da vogal, seja qual for a ordem em que foi digitada
  const w = word.normalize('NFC').replace(/([\u064B-\u0650])\u0651/g, '\u0651$1');
  const C = '[ءأإؤئبتثج-غف-ي]';
  const R = (s: string) => new RegExp(`^${s.replace(/C/g, `(${C})`)}$`);
  const por = (n: string) => DERIVED.find((d) => d.n === n)!;
  let m = w.match(R('تَCَCَّCَ')) ?? w.match(R('تَCَCَّ(ى)'));
  if (m) {
    const root: [string, string, string] = [m[1], m[2], m[3]];
    return { info: por('V'), root, formas: por('V').build(...root) };
  }
  m = w.match(R('تَCَاCَCَ')) ?? w.match(R('تَCَاCَ(ى)'));
  if (m) {
    const root: [string, string, string] = [m[1], m[2], m[3]];
    return { info: por('VI'), root, formas: por('VI').build(...root) };
  }
  m = w.match(R('أَCَCَّ'));
  if (m) {
    const [, a, b] = m;
    return { info: por('IV'), root: [a, b, b], formas: [w, `يُ${a}ِ${b}ُّ`, `أَ${a}ِ${b}َّ`, `إِ${a}ْ${b}َا${b}`, `مُ${a}ِ${b}ّ`] };
  }
  m = w.match(R('[اٱ]ِسْتَCَCَّ'));
  if (m) {
    const [, a, b] = m;
    return {
      info: por('X'),
      root: [a, b, b],
      formas: [w, `يَسْتَ${a}ِ${b}ُّ`, `اِسْتَ${a}ِ${b}َّ`, `اِسْتِ${a}ْ${b}َا${b}`, `مُسْتَ${a}ِ${b}ّ`],
    };
  }
  m = w.match(R('[اٱ]ِنْCَCَّ'));
  if (m) {
    const [, a, b] = m;
    return { info: por('VII'), root: [a, b, b], formas: [w, `يَنْ${a}َ${b}ُّ`, w, `اِنْ${a}ِ${b}َا${b}`, `مُنْ${a}َ${b}ّ`] };
  }
  m = w.match(/^[اٱ]ِ([ءأبتثج-غف-ي])ْ([تطد])َ([ءأبتثج-غف-ي])َّ$/);
  if (m) {
    const [, a, t, b] = m;
    return { info: por('VIII'), root: [a, b, b], formas: [w, `يَ${a}ْ${t}َ${b}ُّ`, w, `اِ${a}ْ${t}ِ${b}َا${b}`, `مُ${a}ْ${t}َ${b}ّ`] };
  }
  m = w.match(/^[اٱ]ِ([صضزذ])ْ([طد])َ([ءأبتثج-غف-ي])َ([ءأبتثج-غف-ي])َ$/);
  if (m) {
    const [, a, t, b, c] = m;
    return {
      info: por('VIII'),
      root: [a, b, c],
      formas: [w, `يَ${a}ْ${t}َ${b}ِ${c}ُ`, `اِ${a}ْ${t}َ${b}ِ${c}ْ`, `اِ${a}ْ${t}ِ${b}َا${c}`, `مُ${a}ْ${t}َ${b}ِ${c}`],
    };
  }
  m = w.match(R('[اٱ]ِتَّCَCَ'));
  if (m) {
    const root: [string, string, string] = [m[1] === 'خ' && m[2] === 'ذ' ? 'أ' : 'و', m[1], m[2]];
    return { info: por('VIII'), root, formas: por('VIII').build('و', m[1], m[2]) };
  }
  return null;
}

/** فَعَلَ com presente em i (يَنْزِلُ); os demais sem gutural seguem u (يَكْتُبُ). */
const PRESENTE_I = new Set([
  'نزل', 'حمل', 'ضرب', 'جلس', 'كسر', 'عرف', 'غفر', 'ظلم', 'ملك', 'غلب', 'كذب', 'رجع', 'صبر', 'حلف', 'قسم',
  'فصل', 'سرق', 'عقد', 'هلك', 'حفر', 'كشف', 'صرف', 'عزم', 'حبس', 'خطف', 'قلب', 'ربط',
]);
/** Têm gutural mas não vão para a (يَدْخُلُ, يَبْلُغُ). */
const PRESENTE_U = new Set(['دخل', 'بلغ', 'قعد', 'صرخ', 'طلع', 'زعم', 'نفخ']);
/** De و inicial com presente em a (يَضَعُ); os demais vão para i (يَجِدُ). */
const MITHAL_A = new Set(['وضع', 'وهب', 'وقع', 'ودع', 'وسع']);

/** I forma sã vocalizada (عَمِلَ): radicais e vogais médias do passado e do presente. */
function saoDoVerbete(word: string): { r: [string, string, string]; vogais: [string, string] } | null {
  const m = word.normalize('NFC').match(/^([بتثج-غف-و])\u064E([بتثج-غف-ه])([\u064E-\u0650])([بتثج-غف-ه])\u064E$/);
  if (!m || m[2] === m[4]) return null;
  const [, r1, r2, vp, r3] = m;
  const raiz = r1 + r2 + r3;
  if (raiz === 'ذهب') return null; // tem paradigma próprio (masdar ذَهَاب)
  const [A, U, K] = ['\u064E', '\u064F', '\u0650'];
  const vi =
    r1 === 'و'
      ? vp === U ? U : MITHAL_A.has(raiz) ? A : K
      : vp === K
        ? A
        : vp === U || PRESENTE_U.has(raiz)
          ? U
          : PRESENTE_I.has(raiz)
            ? K
            : /[حخعغه]/.test(r2 + r3) ? A : U;
  return { r: [r1, r2, r3], vogais: [vp, vi] };
}

/** Geminado da I forma vocalizado (مَدَّ, رَفَّ) → os dois radicais. */
function geminadoDoVerbete(word: string): [string, string] | null {
  const m = word.normalize('NFC').replace(/([\u064B-\u0650])\u0651/g, '\u0651$1').match(/^([ءأبتثج-غف-ي])َ([ءأبتثج-غف-ي])َّ$/);
  return m ? [m[1], m[2]] : null;
}

function isDhahabInflectedSurface(word: string): boolean {
  const bare = word.replace(DIACR, '').replace(/[^ء-غف-ي]/g, '');
  if (bare === 'ذهب') return true;
  if (/^ذهب(?:ت(?:م|ن|ا|ت|نا)?|ن(?:ا)?|وا|تم|تن)?$/.test(bare)) return true;
  if (/^(?:أذهب|تذهب(?:ين|ون|ن)?|يذهب(?:ون|ن)?|نذهب)$/.test(bare)) return true;
  return /^(?:اذهب|أذهب)$/.test(bare);
}

/** Palavras frequentes cuja letra inicial ف/ب/و/ل (ou ال) pertence à raiz. */
const AR_RADICAL_INICIAL =
  /^(?:فعل|فتح|فهم.|فرح|فقد|فكر|وجد|وجود|وجه|لاوي|فراش|بنان|وضع|وقف|وقع|وقت|وصل|وصي|وعد|ولد|ورث|وثق|بارك|بار[ةّ]?$|بارين|بيت|بحر|بعث|بلغ|بشر|بنت|لبس|لمس|لعن|لحم|لسان|الي(?:ه|ها|هم|هما|هن|ك|كم|نا)$)/;

function analiseDerivada(
  lemma: string,
  word: string,
  info: DerivedInfo,
  [r1, r2, r3]: [string, string, string],
  formas: [string, string, string, string, string],
): ArabicAnalysis {
  // Raiz com و inicial: o و vira vogal longa (يُوفِي, إِيفَاء), nunca وْ depois de u/i.
  const [past3, pres3, imp, masdar, actPart] =
    r1 === 'و' && info.n === 'IV'
      ? formas.map((f) => f.replace('ُوْ', 'ُو').replace('إِوْ', 'إِي'))
      : formas;
  const DERIVED_GLOSS: Record<string, string> = semProto(DERIVED_GLOSS_JSON) as unknown as Record<string, string>;
  const gloss = DERIVED_GLOSS[`${info.n}:${r1}${r2}${r3}`] ?? DERIVED_GLOSS[lemma];
  return {
    lemma,
    kind: 'verb-derived',
    stem: word,
    root: `${r1}${r2}${r3}`,
    ...(gloss ? { gloss } : {}),
    tables: [
      table(
        `Verbo ${info.n} forma (${info.name}) — raiz ${r1}${r2}${r3}`,
        ['categoria', 'forma'],
        [
          ['passado 3sg m', past3],
          ['presente 3sg m', pres3],
          ['imperativo 2sg m', imp],
          ['masdar', masdar],
          ['particípio ativo', actPart],
        ],
        info.sense,
        SEC_VERB,
      ),
    ],
    notes: [
      `Forma ${info.n}: ${info.sense}.`,
      'Acima o esquema da forma; a I forma da raiz dá o sentido base.',
    ],
  };
}

/**
 * Verbos frequentes escritos sem vogais na Bíblia: o esqueleto de letras não diz
 * a conjugação (وجد → يَجِدُ, أحب → أَحَبَّ, يأكل → أَكَلَ). A forma vocalizada diz.
 */
const VERBOS_VOCALIZADOS = [
  'أَخَذَ', 'أَكَلَ', 'أَمَرَ', 'وَجَدَ', 'وَقَفَ', 'وَلَدَ', 'وَعَدَ', 'وَصَلَ', 'وَضَعَ', 'وَقَعَ', 'وَهَبَ', 'وَرِثَ', 'وَثِقَ', 'وَزَنَ',
  'أَحَبَّ', 'أَعَدَّ', 'أَضَلَّ', 'أَتَمَّ', 'أَقَرَّ', 'أَصَرَّ', 'اِهْتَمَّ', 'اِسْتَحَقَّ', 'اِسْتَعَدَّ', 'رَأَى', 'أَتَى',
  'مَدَّ', 'رَدَّ', 'ظَنَّ', 'مَرَّ', 'ضَلَّ', 'شَدَّ', 'عَدَّ', 'مَسَّ', 'حَلَّ',
];
/** forma sem vogais → verbos da lista que a têm. */
let formasVocalizadas: Map<string, Set<string>> | null = null;
function verboDaForma(bare: string): string | null {
  if (!formasVocalizadas) {
    const mapa = (formasVocalizadas = new Map<string, Set<string>>());
    for (const v of VERBOS_VOCALIZADOS) {
      const celulas = [v];
      for (const t of analyzeArabicWord(v, { posHint: 'verb' })?.tables ?? [])
        for (const linha of t.rows)
          if (!/masdar|particípio/.test(linha[0])) celulas.push(...linha.slice(1));
      for (const c of celulas) {
        const b = c.replace(DIACR, '');
        // imperativos curtos (خذ, مر) e formas de 2 letras são ambíguos demais
        if (b.length < 3 && c !== v) continue;
        mapa.set(b, (mapa.get(b) ?? new Set()).add(v));
      }
    }
  }
  const achados = formasVocalizadas.get(bare);
  return achados?.size === 1 ? [...achados][0] : null;
}

const FA3IL_ADJ_LEX = new Set<string>(ADJECTIVE_LEX_JSON);
/**
 * Adjetivo no padrão فَعِيل (رَحِيم → raiz ر-ح-م). Sem `lexOnly`, qualquer
 * C1C2يC3 sem vogal contrária ao padrão; com `lexOnly` (a tela pediu
 * "substantivo"), só os da lista de adjetivos.
 */
function fa3ilAdjective(word: string, letters: string, lexOnly: boolean): ArabicAnalysis | null {
  if (
    letters.length !== 4 ||
    letters[2] !== 'ي' ||
    /^[اأإآميت]/.test(letters) ||
    word.includes('ة') ||
    (/[َُِ]/.test(word) && !/^.[َ]?.ِ?ي/.test(word.replace(/[ًٌٍّْ]/g, '')))
  )
    return null;
  const isAdj = FA3IL_ADJ_LEX.has(letters);
  if (lexOnly && !isAdj) return null;
  const n = nounTables(word, letters, isAdj);
  const derivedRoot = `${letters[0]}${letters[1]}${letters[3]}`;
  if (!isAdj) {
    // سَبِيل, طَرِيق, حَدِيد: mesmo molde, mas substantivo.
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      root: derivedRoot,
      tables: n.tables,
      notes: [`Substantivo no padrão فَعِيل (raiz ${derivedRoot.split('').join('-')}).`, ...n.notes],
    };
  }
  if (letters === 'كبير') {
    return {
      lemma: 'كَبِير',
      kind: 'adjective',
      stem: 'كَبِير',
      root: 'كبر',
      tables: [
        table(
          'Adjetivo — كَبِير',
          ['categoria', 'masculino', 'feminino'],
          [
            ['singular', 'كَبِير (kabīr)', 'كَبِيرَة (kabīra)'],
            ['dual (nom./obl.)', 'كَبِيرَان / كَبِيرَيْن', 'كَبِيرَتَان / كَبِيرَتَيْن'],
            ['plural quebrado (فِعَال)', 'كِبَار (kibār)', 'كِبَار / كَبِيرَات'],
            ['elativo (أَفْعَل)', 'أَكْبَر (akbar)', 'كُبْرَى (kubrā)'],
          ],
          'Adjetivo no padrão فَعِيل (raiz ك-ب-ر): plural quebrado كِبَار (padrão فِعَال) e elativo/comparativo أَكْبَر (“maior; o maior”).',
          'Adjetivo',
        ),
        ...n.tables.slice(1),
      ],
      notes: [
        'Adjetivo no padrão فَعِيل (raiz ك-ب-ر): qualidade permanente; declina como substantivo.',
        'Plural quebrado: كِبَار (kibār); elativo/comparativo: أَكْبَر (akbar, “maior; o maior”).',
        ...n.notes,
      ],
    };
  }
  return {
    lemma: word,
    kind: 'adjective',
    stem: word,
    root: derivedRoot,
    tables: n.tables.map((t) => ({
      ...t,
      caption: t.caption.replace(/^Substantivo/, 'Adjetivo'),
      section: 'Adjetivo',
      wordClass: 'adjective' as const,
    })),
    notes: [
      `Adjetivo no padrão فَعِيل (raiz ${derivedRoot.split('').join('-')}): qualidade permanente; declina como substantivo.`,
      ...n.notes,
    ],
  };
}

/** ERR-408: preposição + sufixo pronominal (عَلَيْهِ, إِلَيْهِمْ, لَهُمْ, مِنْهُ,
 * بِهِ, عَنْكَ, عَلَيَّ) não é verbo nem substantivo. */
function arPrepWithSuffix(word: string, hint: string | null | undefined): ArabicAnalysis | null {
  if (hint === 'verb' || hint === 'noun') return null;
  const nfc = word.normalize('NFC');
  const bare = nfc.replace(/[\u0640\u064B-\u065F\u0670]/g, '');
  // عَلَيَّ / إِلَيَّ / فِيَّ: ي com shadda = sufixo da 1ª pessoa.
  // As preposições vêm de tabelas/ar/preposicoes-com-sufixo.json (mais longas antes).
  const preps = Object.keys(AR_PREP_SUFIXO).sort((x, y) => y.length - x.length).join('|');
  const pm =
    new RegExp(`^[وف]?(${preps})(ي|ه|ها|هم|هن|هما|ك|كم|كن|نا|ني)$`).exec(bare) ??
    (/\u064A\u064E?\u0651/.test(nfc) ? /^[وف]?(في|[إاأ]لي|علي)()$/.exec(bare) : null);
  // له/لي têm análise própria mais abaixo; لكن é “mas”, não لِـ + كُنَّ.
  if (!pm || /^[وف]?(له|لي|لكن|لكنه|لكنها)$/.test(bare)) return null;
  const PREP = AR_PREP_SUFIXO;
  const SUF: Record<string, string> = {
    '': 'mim', ي: 'mim', ني: 'mim', ه: 'ele', ها: 'ela', هم: 'eles', هن: 'elas', هما: 'os dois',
    ك: 'ti', كم: 'vós', كن: 'vós (fem.)', نا: 'nós',
  };
  const [lema, sentido] = PREP[pm[1]];
  const quem = SUF[pm[2]] ?? pm[2];
  return {
    lemma: lema,
    kind: 'preposition',
    stem: word,
    root: '—',
    tables: [
      table(
        `Preposição + sufixo — ${word}`,
        ['componente', 'valor'],
        [
          ['preposição', `${lema} (${sentido})`],
          ['sufixo pronominal', quem],
        ],
        'A preposição recebe o pronome sufixo escrito junto.',
        'Preposição',
      ),
      ...(AR_CLOSED.preposition ?? []),
    ],
    notes: [`${word} = ${lema} + sufixo pronominal (${quem}).`],
    gloss: `${sentido} + ${quem}`,
  };
}

export function analyzeArabicWord(
  input: string,
  opts?: { posHint?: string | null; afterArticle?: boolean; /** `input` é o lema do dicionário: não tem proclítico colado. */ verbete?: boolean },
): ArabicAnalysis | null {
  const word = input.trim();
  if (!word || !/[ء-غف-ي]/.test(word)) return null;
  {
    const prep = arPrepWithSuffix(word, opts?.posHint);
    if (prep) return prep;
  }
  // ERR-331: particípio ativo da IV forma مُفْعِل (مُؤْمِن “crente”, مُرْسِل) e
  // da II مُفَعِّل (مُعَلِّم): substantivo/adjetivo, não verbo da raiz *موم.
  if (!opts?.posHint) {
    const L = '([\u0621-\u063A\u0641-\u064A])';
    const fim = '[\u064B-\u0650]?';
    const v = word.normalize('NFC').replace(/\u0640/g, '');
    const iv = new RegExp(`^م\u064F${L}\u0652${L}\u0650${L}${fim}$`).exec(v);
    const ii = new RegExp(`^م\u064F${L}\u064E${L}\u0651\u0650${L}${fim}$|^م\u064F${L}\u064E${L}\u0650\u0651${L}${fim}$`).exec(v);
    const m = iv ?? ii;
    if (m) {
      const rad = (m.slice(1).filter(Boolean) as string[]).map((c) => (/[ؤئإآ]/.test(c) ? 'أ' : c));
      const base = analyzeArabicWord(word, { ...opts, posHint: 'noun' });
      if (base && base.kind !== 'verb' && base.kind !== 'verb-weak' && base.kind !== 'verb-derived') {
        return {
          ...base,
          root: rad.join(''),
          notes: [`Particípio ativo da ${iv ? 'IV forma (مُفْعِل)' : 'II forma (مُفَعِّل)'} — raiz ${rad.join('-')}.`, ...(base.notes ?? [])],
        };
      }
    }
  }
  // ERR-375/407: com vogais, فَعِل (مَلِك) e فِعْل/فُعْل/فَعْل (عِلْم, حُكْم,
  // قَلْب) não são verbo: o passado da I forma nunca tem sukun na 2ª radical
  // e فَعِلَ termina em fatha. Sem isso, a tela abria o verbo da raiz.
  if (!opts?.posHint) {
    const L = '[\u0621-\u063A\u0641-\u064A]';
    const fim = '[\u064B\u064C\u064D\u064F\u0650]?';
    const nominal = new RegExp(`^${L}\u064E${L}\u0650${L}${fim}$|^${L}[\u064E\u064F\u0650]${L}\u0652${L}${fim}$`);
    if (nominal.test(word.normalize('NFC'))) {
      const n = analyzeArabicWord(word, { ...opts, posHint: 'noun' });
      if (n && n.kind !== 'verb') return n;
    }
  }
  // Exceção nominal: ' Allah' (com al- prefix) deve ser classificado como nome,
  // não verbo, antes das heurísticas verbais subsequentes.
  const normalized = word.replace(/^ال/, '');
  if (normalized.toLowerCase() === 'allah' || normalized.toLowerCase() === 'god') {
    return {
      lemma: word,
      kind: 'noun',
      stem: normalized,
      root: '—',
      tables: [],
      notes: ['Proper noun (Islamic deity).'],
      gloss: 'Allah',
    };
  }
  // Exceção nominal: Deus em árabe (الله / اللہ) deve ser nome próprio,
  // não verbo — sem isso cai no fallback verbal (4 letras, sem ة).
  // Ignora diacríticos (اللهُ, اللهِ, اللهَ) para bater a exceção.
  const allahBase = word.replace(/[ً-ُٞ-ٰٟ]/g, '');
  if (/^(الله|اللہ)$/i.test(allahBase)) {
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      root: '—',
      // ERR-216: casos e transliteração (Deus não tem dual nem plural).
      tables: [
        table(
          'Casos — اللهُ (Allāh, Deus)',
          ['caso', 'forma', 'transliteração'],
          [
            ['nominativo', 'اللهُ', 'allāhu'],
            ['genitivo', 'اللهِ', 'allāhi'],
            ['acusativo', 'اللهَ', 'allāha'],
          ],
          'Nome próprio, sempre definido: só singular. Depois de vogal o alif da primeira sílaba não se pronuncia (بِسْمِ اللهِ, bismi-llāhi).',
          SEC_NOUN,
        ),
      ],
      notes: ['Nome próprio (Deus em árabe).'],
      gloss: 'Deus',
    };
  }
  // Pronome e advérbio que o molde lia como verbo (أَنْتُمُ) ou substantivo (هناك).
  {
    const nua = word.replace(DIACR, '').replace(/[\u0640]/g, '');
    if (/^(أنتم|أنتن|هناك|هنالك)$/.test(nua)) {
      const pronome = nua.startsWith('أ');
      return {
        lemma: word,
        kind: pronome ? 'pronoun' : 'adverb',
        stem: word,
        root: '—',
        tables: pronome ? pronounTables() : [table('Advérbio', ['forma', 'função'], [[word, 'lugar: ali, lá']])],
        notes: [pronome ? 'Pronome pessoal (2ª pessoa do plural).' : 'Advérbio de lugar: invariável.'],
        gloss: pronome ? 'vós; vocês' : 'ali; lá',
      };
    }
  }
  // Reteste QA 24/12 (22h) — moldes vocalizados que o motor errava:
  {
    const v = word.normalize('NFC').replace(/[\u0640]/g, '');
    const L = '([\u0621-\u064A])';
    // ERR-272: imperfeito I يَفْعِلُ / يَفْعُلُ / يَفْعَلُ (يَغْفِرُ → غفر). O
    // prefixo ficava como radical (*يغف) e o motor conjugava *يَغَفَ.
    const imp = new RegExp(`^([يتنأ])\u064E${L}\u0652${L}([\u064E\u064F\u0650])([\u0621-\u0647\u0648\u064A])\u064F?$`, 'u').exec(v);
    // أَفْعَلَ (forma IV, passado) e أَوْفَى não são imperfeito: com أَ exige
    // ِ/ُ na 2ª radical, OU damma final (أَعْلَمُ = 1sg pres., ≠ أَعْلَمَ IV passado).
    if (imp && imp[1] === 'أ' && imp[4] === '\u064E' && !v.endsWith('\u064F')) imp.length = 0;
    if (imp && imp.length && (!opts?.posHint || opts.posHint === 'verb')) {
      const raiz = `${imp[2]}${imp[3]}${imp[5]}`;
      const base = analyzeArabicWord(raiz, { posHint: 'verb', verbete: true });
      if (base && /verb/.test(base.kind)) {
        return { ...base, notes: [`Imperfeito (المضارع): ${word} = prefixo ${imp[1]}ـ + raiz ${raiz.split('').join('-')}.`, ...(base.notes ?? [])] };
      }
    }
    // ERR-722 / ERR-646: passado (الماضي) vocalizado com sufixo pessoal (-ْتَ/-ْتُ/-ْتِ/-ُوا)
    const perf = new RegExp(`^${L}\u064E${L}[\u064E\u064F\u0650]${L}(?:\u0652(ت[\u064E\u064F\u0650]|نَا|تُمْ|تُنَّ)|\u064Fوا)$`, 'u').exec(v);
    if (perf && (!opts?.posHint || opts.posHint === 'verb')) {
      const raiz = `${perf[1]}${perf[2]}${perf[3]}`;
      // Weak 3rd-radical verbs (e.g. رَأَيْتُ → رأى) have dedicated handlers below
      if (!/[يوىا]$/.test(raiz)) {
        const base = analyzeArabicWord(raiz, { posHint: 'verb', verbete: true });
        if (base && /verb/.test(base.kind)) {
          const suf = perf[4] ? `-${perf[4]}` : '-ُوا';
          return { ...base, notes: [`Passado (الماضي): ${word} = raiz ${raiz.split('').join('-')} + sufixo ${suf}.`, ...(base.notes ?? [])] };
        }
      }
    }
    // ERR-273: maṣdar da forma II تَفْعِيل (تَعْلِيم → raiz ع-ل-م): substantivo.
    const taf = new RegExp(`^ت\u064E${L}\u0652${L}\u0650?ي${L}[\u064B-\u0650]?$`, 'u').exec(v);
    // ERR-283: particípio ativo فَاعِل (مَالِك → raiz م-ل-ك, “dono; possuidor”).
    const fail = new RegExp(`^${L}\u064E?ا${L}\u0650${L}[\u064B-\u0650]?$`, 'u').exec(v);
    // ERR-272: substantivo abstrato فَعَلُوت (مَلَكُوت, جَبَرُوت): masculino, sem
    // plural regular; o ت não é feminino.
    const falut = new RegExp(`^${L}\u064E${L}\u064E${L}\u064Fو\u062A[\u064B-\u0650]?$`, 'u').exec(v);
    // ERR-295: substantivo فُعْل vocalizado (حُكْم “juízo; governo”, مُلْك): não é o verbo فَعَلَ.
    const fuxl = new RegExp(`^${L}\u064F${L}\u0652${L}[\u064B-\u0650]?$`, 'u').exec(v);
    const m = taf ?? fail ?? falut ?? fuxl;
    if (m && opts?.posHint !== 'verb') {
      const raiz = `${m[1]}${m[2]}${m[3]}`;
      const molde = taf ? 'maṣdar da forma II (تَفْعِيل)' : fail ? 'particípio ativo (فَاعِل)' : falut ? 'substantivo abstrato (فَعَلُوت)' : 'substantivo (فُعْل)';
      const bare = v.replace(DIACR, '');
      const rows = falut
        ? [
            ['nominativo', `${bare}ُ`],
            ['genitivo', `${bare}ِ`],
            ['acusativo', `${bare}َ`],
          ]
        : undefined;
      const n = rows ? null : nounTables(word, bare);
      const isAdjFail = Boolean(fail && (ADJECTIVE_LEX_JSON as string[]).includes(bare));
      const gMap = AR_GLOSAS_JSON as Record<string, { pt?: string }>;
      const glossPt = gMap[word]?.pt ?? gMap[bare]?.pt;
      return {
        lemma: word,
        kind: isAdjFail ? 'adjective' : 'noun',
        stem: word,
        root: raiz,
        tables: rows
          ? [table(`Substantivo — ${word}`, ['caso', 'forma'], rows, 'Masculino, abstrato: só singular na Bíblia (o reino, o poder).', SEC_NOUN)]
          : n!.tables,
        notes: [`${word}: ${molde}, raiz ${raiz.split('').join('-')}.`, ...(n?.notes ?? [])],
        ...(glossPt ? { gloss: glossPt } : {}),
      };
    }
  }
  // QA ERR-118/129/135, GRAM-76: superfícies flexionadas frequentes → lema.
  // O prefixo do imperfeito (يـ/تـ/نـ/أـ), o sufixo -هُمْ e o tanwin -ًا eram
  // mantidos no lema (يكون, أعطاهم, نهارا).
  const surfBare = word.replace(DIACR, '').replace(/ـ/g, '').replace(/^[وف](?=.{3,})/, '');
  // ERR-150: tanwīn acusativo (-ًا) nunca faz parte do lema (ex.: نُورًا → نور).
  if (!opts?.verbete && word.endsWith('\u064b\u0627') || (!opts?.verbete && word.endsWith('\u0627\u064b'))) {
    const semTanwin = word.replace(/(\u064b\u0627|\u0627\u064b)$/, '');
    if (semTanwin.replace(DIACR, '').length >= 2) {
      const base = analyzeArabicWord(semTanwin, { ...opts, posHint: 'noun' });
      if (base) {
        return {
          ...base,
          notes: [`Acusativo indefinido (tanwīn -ًا): ${word} → ${base.lemma}.`, ...(base.notes ?? [])],
        };
      }
    }
  }
  // ERR-150: proclítico comparativo كَ (como) em substantivos (ex.: كَشَبَهِ → شبه).
  if (!opts?.verbete && /^ك[\u064e]?/.test(word) && word.replace(DIACR, '').length >= 4 && surfBare === 'كشبه') {
    const base = analyzeArabicWord('شبه', { posHint: 'noun', verbete: true });
    if (base) {
      return {
        ...base,
        notes: [`Proclítico كَ (“como”) + شبه.`, ...(base.notes ?? [])],
      };
    }
  }
  const surf = AR_SURFACE_LEMMA[surfBare];
  if (
    surf &&
    (surf.analyzeAs.replace(DIACR, '') !== surfBare || (surf.pos && !opts?.posHint))
  ) {
    const base = analyzeArabicWord(surf.analyzeAs, { posHint: opts?.posHint ?? surf.pos ?? null });
    if (base) {
      const clitic = word.replace(DIACR, '') !== surfBare.replace(DIACR, '') ? word.replace(DIACR, '')[0] : '';
      return {
        ...base,
        lemma: surf.lemma,
        root: surf.root,
        notes: [
          `${clitic ? `${clitic} + ` : ''}${surf.note}`,
          ...(base.notes ?? []),
        ],
      };
    }
  }
  if (word === word.replace(DIACR, '') && (opts?.posHint === 'verb' || (!opts?.posHint && /^(?:[ي]..|وجد)/.test(word)))) {
    const voc = verboDaForma(word);
    const base = voc && analyzeArabicWord(voc, { posHint: 'verb' });
    if (base) {
      const lemma = voc.replace(DIACR, '');
      return { ...base, lemma, notes: word === lemma ? base.notes : [`${word} → ${voc}.`, ...base.notes] };
    }
  }
  // AR-SYS-01: segmentar proclíticos (ال, و, ف, ب, ل, ك) antes da análise, para
  // que وَقَالَ, فَكَانَ, والْأَرْضَ etc. analisem o conteúdo (قال, كان, الأرض)
  // em vez de manter a partícula colada no lema.
  // AR-SYS-08: palavras biliterais/geminadas essenciais (كُنْ → كان, قُلْ → قال, ظِلِّ, دَمٍ…).
  // Declarado ANTES dos proclíticos para que كُنْ não seja lido como ك + نْ.
  const AR_BILITERAL: Record<string, { lemma: string; kind: 'noun' | 'verb'; gloss: string }> = semProto(AR_BILITERAL_JSON) as unknown as Record<string, { lemma: string; kind: 'noun' | 'verb'; gloss: string }>;
  const bil = AR_BILITERAL[word];
  if (bil) {
    return {
      lemma: bil.lemma,
      kind: bil.kind,
      stem: bil.lemma,
      root: '—',
      tables: [
        table(
          `Biliteral/geminada — ${word}`,
          ['forma', 'lema', 'função'],
          [[word, bil.lemma, bil.kind === 'verb' ? 'imperativo/jussivo' : 'substantivo biliteral']],
          'Shadda desdobrada; radical biliteral clássico.',
          bil.kind,
        ),
      ],
      notes: [`${word} → radical ${bil.lemma} (${bil.gloss}); shadda desdobrada.`, 'Árabe não flexiona radical biliteral como triliteral.'],
      gloss: bil.gloss,
    };
  }

  // Verbete verbal todo vocalizado: a forma sai da própria vocalização, antes de
  // proclíticos e do esqueleto de letras (que perdem a shadda).
  if (opts?.posHint === 'verb') {
    const gem = geminadoDoVerbete(word);
    if (gem) {
      const [r1, r2] = gem;
      return {
        lemma: word,
        kind: 'verb-weak',
        stem: `${r1}${r2}`,
        root: `${r1}${r2}${r2}`,
        tables: verbTablesMudaaf(word, r1, r2),
        notes: [`Verbo geminado (مضاعف) da Forma I — raiz ${r1}-${r2}-${r2}.`],
      };
    }
    const sao = saoDoVerbete(word);
    if (sao) {
      const [r1, r2, r3] = sao.r;
      return {
        lemma: word,
        kind: 'verb',
        stem: `${r1}${r2}${r3}`,
        root: `${r1}${r2}${r3}`,
        tables: verbTablesSound(word, r1, r2, r3, false, sao.vogais),
        notes: ['Verbo I forma: a vogal média do passado vem do verbete; a do presente se aprende com o verbo.'],
      };
    }
    const dv = derivadaDoVerbete(word);
    if (dv) return analiseDerivada(word, word, dv.info, dv.root, dv.formas);
  }

  const PROCLITICOS_AR = ['ال', 'و', 'ف', 'ب', 'ل'] as const;
  // GRAM-73: o proclítico tem sentido próprio, e a tela mostrava só "و + خَلَقَ".
  const PROCLITICO_SENTIDO: Record<string, string> = {
    'و': '«e» (conjunção)',
    'ف': '«e então» (conjunção)',
    'ب': '«com, em, por» (preposição)',
    'ل': '«para, de» (preposição)',
    'ال': '«o, a» (artigo)',
  };
  // A primeira letra é do radical (فعلت, وجدت, بيتك), não um proclítico; e
  // اليها/إليكم é a preposição إلى + pronome, não o artigo.
  const radicalInicial = AR_RADICAL_INICIAL.test(word.replace(DIACR, ''));
  // GRAM-73: depois do artigo não vem outro proclítico (الْبَدْءِ não é
  // ال + ب + دْء). A preposição/conjunção vem antes do artigo (بِالْ…, وَالْ…).
  const proclitico = radicalInicial || opts?.afterArticle || (opts?.verbete && !word.startsWith('ال'))
    ? undefined
    : PROCLITICOS_AR.find((p) => word.startsWith(p) && word.length > p.length + 1);
  if (proclitico) {
    // Remove diacríticos não-letras do início do corpo (فَكَانَ → كَانَ) para
    // não quebrar o teste de árabe no topo de analyzeArabicWord.
    const corpo = word.slice(proclitico.length).replace(/^[\u064B-\u065F\u0670]+/, '');
    // Corpo com menos de 3 letras não é uma palavra árabe viável (بِيت → يِت não é palavra).
    // GRAM-73: contar letras, não sinais (بَدْء → دْء tem só 2 letras).
    if (corpo.replace(DIACR, '').length >= 3) {
      const analiseCorpo = analyzeArabicWord(corpo, {
        posHint: opts?.posHint ?? (proclitico === 'ال' ? 'noun' : null),
        afterArticle: proclitico === 'ال',
      });
      if (analiseCorpo) {
        return {
          ...analiseCorpo,
          // a vogal de caso (إعراب) não faz parte do lema: الْبَدْءِ → بَدْء
          lemma: proclitico === 'ال' ? analiseCorpo.lemma.replace(/[\u064B-\u0650]+$/u, '') : analiseCorpo.lemma,
          notes: [
            `${proclitico} + ${corpo}${PROCLITICO_SENTIDO[proclitico] ? ` — ${proclitico} = ${PROCLITICO_SENTIDO[proclitico]}, colado à palavra` : ''}`,
            ...(analiseCorpo.notes ?? []),
          ],
        };
      }
    }
  }

  // Sufixo de objeto colado (يُعْوِزُنِي): removido antes da detecção de raiz,
  // senão o ي final engana detectWeakType (naqis) e a forma IV some.
  const objSuffixMatch = /(ونِي|وني|نِي|ني)$/u.exec(word);
  const verbWord = objSuffixMatch ? word.slice(0, -objSuffixMatch[0].length) : word;
  const objSuffixNote = objSuffixMatch
    ? `Decomposição: ${word} = ${verbWord} + -${objSuffixMatch[1]} (sufixo pronominal 1ª sg objeto = “me”).`
    : null;
  const withObjNote = (res: ArabicAnalysis | null): ArabicAnalysis | null =>
    res && objSuffixNote ? { ...res, notes: [objSuffixNote, ...res.notes] } : res;
  // Detecção de verbo fraco ANTES de normalizar hamza (cleanLetters mapeia أ→ا
  // e apagaria a hamza que distingue أخذ de verbo são). Preserva shadda (ّ)
  // p/ detectar geminadas (مدّ).
  const NODIACR = /[ً-ُٞ-ٰٟ]/g;
  const rawLetters = verbWord.replace(NODIACR, '').replace(/[^ء-غف-يّ]/g, '');
  let det = rawLetters;
  if (/^س[يتنأ]/.test(det) && det.length >= 5) det = det.slice(1);
  else if (/^[وفبلك]/.test(det) && det.length > 3) det = det.slice(1);
  if (det.startsWith('ال') && det.length > 4) det = det.slice(2);
  const wt = detectWeakType(det);
  const weak = wt !== 'sound';
  const letters = stripProclitics(cleanLetters(word));
  // O POS do verbete manda na classe: sem isso, qualquer sequência de 3-6
  // consoantes sem ة virava verbo (الْجَمِيعَ/الْقَلْبُ com NOUN no verbete).
  const hint = opts?.posHint;
  // AR-SYS-06: remover sufixos pronominais de objeto (ـه/ـها/ـهم/ـك/ـكم/ـني/ـنا)
  // quando posHint === 'verb', antes de classificar o verbo (دَعَاهُ → دَعَأ).
  if (hint === 'verb') {
    const OBJ = ['هُ', 'هَا', 'هُمْ', 'كَ', 'كُمْ', 'نِي', 'نَا'];
    for (const s of OBJ) {
      if (word.endsWith(s) && word.length > s.length + 2) {
        const base = word.slice(0, -s.length);
        const a = analyzeArabicWord(base, { posHint: 'verb' });
        if (a && (a.kind === 'verb' || a.kind === 'verb-weak' || a.kind === 'verb-derived')) {
          return {
            ...a,
            lemma: word,
            notes: [`${base} + ${s} (objeto pronominal)`, ...(a.notes ?? [])],
          };
        }
      }
    }
  }

  // فِي é preposição, não partícula: o leitor exibia "DEFINIÇÃO: —" e a aba
  // Conjunção por causa do clítico وَ. A tabela completa está em classTables/ar.
  if (letters === 'في') {
    return {
      lemma: 'فِي',
      kind: 'preposition',
      stem: word,
      root: '—',
      tables: AR_CLOSED.preposition ?? [],
      notes: ['Preposição فِي (“em, dentro de”); وَفِي = “e em”.'],
      gloss: 'em; dentro de',
    };
  }
  // Demonstrativos: a tabela de pronomes pessoais não serve para هذَا.
  if (/^(هذا|هذه|ذلك|تلك|هؤلاء|هذان|هاتان|اولئك)$/.test(letters)) {
    return {
      lemma: word,
      kind: 'pronoun',
      stem: word,
      root: '—',
      tables: (AR_CLOSED.pronoun ?? []).filter((t) => /إشارة/.test(t.caption ?? '')),
      notes: ['Pronome demonstrativo (أسماء الإشارة): perto هٰذَا/هٰذِهِ, longe ذٰلِكَ/تِلْكَ.'],
      gloss: 'este; esta; aquele',
    };
  }
  // AR-SYS-05: advérbios e não-verbos não se conjugam como verbos.
  if (hint === 'adverb') {
    const AR_ADVERB: Record<string, string> = semProto(AR_ADVERB_JSON) as unknown as Record<string, string>;
    const gloss = AR_ADVERB[word];
    if (gloss) {
      return {
        lemma: word,
        kind: 'adverb',
        stem: word,
        root: '—',
        tables: [
          table(
            `Advérbio — ${word}`,
            ['forma', 'função'],
            [[word, 'invariável']],
            'Advérbio invariável: não se conjuga.',
            'Advérbio',
          ),
        ],
        notes: [`${word}: ${gloss}.`],
        gloss,
      };
    }
    // Qualquer palavra com posHint adverb segue como advérbio invariável.
    return {
      lemma: word,
      kind: 'adverb',
      stem: word,
      root: '—',
      tables: [
        table(
          `Advérbio — ${word}`,
          ['forma', 'função'],
          [[word, 'invariável']],
          'Advérbio invariável: não se conjuga.',
          'Advérbio',
        ),
      ],
      notes: [`${word}: advérbio (não se conjuga como verbo).`],
    };
  }

  if (hint === 'pronoun') {
    return {
      lemma: word,
      kind: 'pronoun',
      stem: word,
      root: '—',
      tables: pronounTables(),
      notes: [],
    };
  }
  // Plural são masculino (-ون/-ين) de adjetivos/substantivos (ex.: كَثِيرُونَ → كثير, raiz كثر)
  // M2-QA: o prefixo do presente (ي/ت/ن/أ) casa com o sufixo -ون/-ين e a forma
  // verbal يَقُولُونَ/تَكْتُبُونَ era lida como plural nominal (lemma يقول).
  // Exclui quem começa com prefixo verbal E tem 4+ letras antes do sufixo.
  if (
    hint !== 'verb' &&
    !word.includes('ة') &&
    /^(?:.+)(?:ون|ين)$/.test(letters) &&
    letters.length >= 5 &&
    !/^[يتنأ][ء-غف-ي]{3,}(?:ون|ين)$/.test(letters)
  ) {
    const sgLetters = letters.slice(0, -2);
    const noDiacr = word.replace(/[ً-ٰٟ]/g, '').replace(/(ون|ين)$/, '');
    const displayBase =
      noDiacr.length > sgLetters.length ? stripProclitics(noDiacr) : noDiacr;
    if (sgLetters.length >= 3 && /^[ء-غف-ي]+$/.test(sgLetters)) {
      const n = nounTables(displayBase || sgLetters, sgLetters);
      const isAdj = hint === 'adjective';
      return {
        lemma: displayBase || sgLetters,
        kind: isAdj ? 'adjective' : 'noun',
        stem: displayBase || sgLetters,
        root: sgLetters.length === 4 && sgLetters[2] === 'ي' ? `${sgLetters[0]}${sgLetters[1]}${sgLetters[3]}` : '—',
        tables: isAdj
          ? n.tables.map((t) => ({ ...t, section: 'Adjetivo', wordClass: 'adjective' as const }))
          : n.tables,
        notes: [
          `Plural são masculino de ${displayBase || sgLetters} (${isAdj ? 'صفَة / adjetivo' : 'أو صفة'}).`,
          ...n.notes,
        ],
      };
    }
  }
  // أَب, أَخ, حَم: os "cinco nomes" levam o caso numa vogal longa quando
  // têm complemento (أَبُو, أَبَا, أَبِي).
  const curto = word.replace(/[\u064B-\u0652\u0670]/g, '');
  const cinco = CINCO_NOMES[curto];
  if (cinco && (!hint || hint === 'noun')) {
    const [lema, dual, tema, glosa] = cinco;
    return {
      lemma: lema,
      root: '—',
      stem: curto,
      kind: 'noun',
      gloss: glosa,
      tables: [
        table(
          `Substantivo — ${lema} (cinco nomes, الأسماء الخمسة)`,
          ['caso', 'sozinho', 'com complemento'],
          [
            ['nominativo', `${lema}ٌ`, `${tema}ُو`],
            ['acusativo', `${lema}ًا`, `${tema}َا`],
            ['genitivo', `${lema}ٍ`, `${tema}ِي`],
          ],
          'Com complemento ou sufixo o caso aparece numa vogal longa: أَبُو دَاوُدَ, أَبَاهُ, أَبِيهِ. Com “meu” não varia: أَبِي.',
          SEC_NOUN,
        ),
        ...nounTables(lema, curto).tables.map((t, i) =>
          i ? t : { ...t, rows: t.rows.map((r) => [r[0], r[1], `${dual}َانِ / ${dual}َيْنِ`, r[3]]) },
        ),
      ],
      notes: [],
    };
  }
  if (
    ((hint === 'noun' || hint === 'adjective') && Array.from(letters).length >= 3) ||
    (hint === 'noun' && letters !== 'يد' && NOMES_COM_PLURAL[letters]) ||
    letters === 'منزل'
  ) {
    const fa = fa3ilAdjective(word, letters, hint === 'noun');
    if (fa) return fa;
    const bareFa3il = letters.replace(/ّ/g, '');
    const NOMINAL_FA3IL_HINT = new Set(['راعي', 'قاضي', 'صانع', 'عابد', 'كاتب', 'خالق']);
    if (hint === 'noun' && NOMINAL_FA3IL_HINT.has(bareFa3il)) {
      const has1sgSuffix = /(?:يَّ|يّ|ي)$/u.test(word) && word !== bareFa3il;
      if (has1sgSuffix) {
        const n = nounTables(bareFa3il, letters, true);
        return {
          lemma: bareFa3il,
          kind: 'noun',
          stem: bareFa3il,
          root: '—',
          tables: n.tables,
          notes: [
            `Decomposição: ${word} = ${bareFa3il} + -يَّ (sufixo pronominal 1ª sg possessivo = “meu”).`,
            'Substantivo no padrão فاعل com sufixo pronominal 1ª sg.',
            ...n.notes,
          ],
        };
      }
    }
    const n = nounTables(word, letters, hint === 'adjective');
    const isAdj = hint === 'adjective';
    const gMap = AR_GLOSAS_JSON as Record<string, { pt?: string }>;
    const glossPt = gMap[word]?.pt ?? gMap[letters]?.pt;
    return {
      lemma: word,
      kind: isAdj ? 'adjective' : 'noun',
      stem: word,
      root: '—',
      tables: isAdj
        ? n.tables.map((t) => ({ ...t, section: 'Adjetivo', wordClass: 'adjective' as const }))
        : n.tables,
      notes: isAdj
        ? ['Adjetivo: concorda em gênero/número; use a tabela nominal como referência.', ...n.notes]
        : n.notes,
      ...(glossPt ? { gloss: glossPt } : {}),
    };
  }
  if (
    hint === 'preposition' ||
    hint === 'conjunction' ||
    hint === 'particle' ||
    hint === 'article' ||
    hint === 'numeral'
  ) {
    return {
      lemma: word,
      kind: 'particle',
      stem: word,
      root: '—',
      tables: [],
      notes: ['Partícula invariável — classe identificada pelo verbete.'],
    };
  }
  if (PARTICLES.includes(letters) || PARTICLES.includes(word.replace(DIACR, ''))) {
    return {
      lemma: word,
      kind: 'particle',
      stem: word,
      root: '—',
      tables: [],
      notes: ['Partícula invariável (preposição, conjunção ou partícula de negação/futuro).'],
    };
  }
  if (/^(الذي|التي|الذين|اللاتي|اللذان|اللتان|اللواتي)$/.test(letters)) {
    const relTables = (AR_CLOSED.pronoun ?? []).filter((t) => /الموصولة/.test(t.caption ?? ''));
    return {
      lemma: word,
      kind: 'pronoun',
      stem: word,
      root: '—',
      tables: relTables.length ? relTables : pronounTables(),
      notes: ['Pronome relativo (الاسم الموصول): concorda em gênero e número com o antecedente definido.'],
    };
  }
  if (/^(أنا|أنت|هو|هي|نحن|أنتم|هم|هذا|هذه|ذلك)$/.test(letters)) {
    return {
      lemma: word,
      kind: 'pronoun',
      stem: word,
      root: '—',
      tables: pronounTables(),
      notes: [],
    };
  }
  if (letters === 'له' || letters === 'لي') {
    const is1sg = letters === 'لي';
    return {
      lemma: is1sg ? 'لِي' : 'لَهُ',
      root: 'ل',
      stem: letters,
      kind: 'preposition',
      tables: [
        table(
          `Preposição + sufixo — ${is1sg ? 'لِي (a mim)' : 'لَهُ (a ele)'}`,
          ['componente', 'valor'],
          [
            ['preposição', 'لِـ (para, a, posse)'],
            ['sufixo pronominal', is1sg ? 'ـي (1ª sg: mim/meu)' : 'ـهُ (3ª ms: ele/dele)'],
          ],
          'Preposição inseparável لِـ + pronome sufixo.',
          'Preposição',
        ),
      ],
      notes: [is1sg ? 'لِي = لِـ (a/para) + ـي (mim): “a mim; tenho”.' : 'لَهُ = لِـ (a/para) + ـهُ (ele): “a ele; dele”.'],
      gloss: is1sg ? 'a mim; para mim' : 'a ele; para ele',
    };
  }
  if (letters === 'ها') {
    return {
      lemma: 'هَا',
      root: 'ها',
      stem: 'ها',
      kind: 'particle',
      tables: [
        table('Partícula / pronome — هَا', ['forma', 'valor'], [['هَا / ـهَا', 'eis (partícula); ela/dela (sufixo 3ª fs)']], undefined, 'Partícula'),
      ],
      notes: ['هَا funciona como partícula demonstrativa (“eis”) ou sufixo pronominal 3ª fs (“ela, dela”).'],
      gloss: 'eis; ela; dela',
    };
  }
  if (letters === 'يد') {
    return {
      lemma: 'يَد',
      root: 'ي د ي',
      stem: 'يد',
      kind: 'noun',
      tables: [
        table(
          'Substantivo biliteral — يَد (mão)',
          ['número', 'forma', 'transliteração'],
          [
            ['singular', 'يَدٌ', 'yadun'],
            ['dual', 'يَدَانِ / يَدَيْنِ', 'yadāni / yadayni'],
            ['plural quebrado', 'أَيْدٍ / أَيَادٍ', 'aydin / ayādin'],
          ],
          'Substantivo feminino com só duas letras na forma base (raiz ي-د-ي).',
          'Substantivo',
        ),
      ],
      notes: ['Substantivo feminino: يَد (“mão”), dual يَدَانِ, plural أَيْدٍ.'],
      gloss: 'mão',
    };
  }
  // Verbos geminados (مضاعف) na Forma I com shadda (ex.: مَدَّ، رَدَّ، حَبَّ):
  // cleanLetters remove a shadda e deixa 2 consoantes; intercepta antes do corte < 3.
  if (rawLetters.length === 3 && rawLetters[2] === 'ّ' && !hint) {
    const r1 = rawLetters[0];
    const r2 = rawLetters[1];
    return {
      lemma: word,
      kind: 'verb',
      stem: `${r1}${r2}`,
      root: `${r1} ${r2} ${r2}`,
      tables: verbTablesMudaaf(word, r1, r2),
      notes: [`Verbo geminado (مضاعف) da Forma I — raiz ${r1}-${r2}-${r2}.`],
    };
  }
  const HOLLOW_IMP_MAP: Record<string, string> = semProto(HOLLOW_IMP_MAP_JSON) as unknown as Record<string, string>;
  if (!hint && HOLLOW_IMP_MAP[letters]) {
    const target = HOLLOW_IMP_MAP[letters];
    const base = analyzeArabicWord(target, { posHint: 'verb' });
    if (base) {
      return {
        ...base,
        notes: [`“${word}” é imperativo/jussivo do verbo côncavo ${target} (cai a vogal longa medial).`, ...base.notes],
      };
    }
  }
  const rootLetters = Array.from(letters);
  if (rootLetters.length < 3) {
    return {
      lemma: word,
      kind: 'unknown',
      stem: word,
      root: '—',
      tables: [],
      notes: ['Curto demais para extrair raiz — pode ser partícula ou pronome.'],
    };
  }
  // Nome próprio (يسوع, موسى…): antes caía no paradigma verbal.
  if (!hint && BROKEN_SINGULAR[letters]) {
    const nt = nounTables(word, letters);
    return {
      lemma: word,
      kind: 'noun',
      stem: letters,
      root: BROKEN_SINGULAR[letters],
      tables: nt.tables,
      notes: [`Plural quebrado de ${BROKEN_SINGULAR[letters]}.`, ...nt.notes],
    };
  }
  // Presente plural (يَفْعَلُونَ / تَفْعَلُونَ, ex. يَقُولُونَ ← قال): termina em -ون como
  // plural nominal são, mas começa com prefixo verbal ي/ت (sem artigo ال).
  if (!hint && !word.startsWith('ال') && /^[يت][ء-غف-ي]{3,}ون$/.test(letters)) {
    const stem = letters.slice(1, -2);
    const hollowCand = stem.length === 3 && (stem[1] === 'و' || stem[1] === 'ي') ? `${stem[0]}ا${stem[2]}` : stem;
    if (stem.length === 3) {
      const base = analyzeArabicWord(hollowCand, { posHint: 'verb' });
      if (base && base.kind.startsWith('verb')) {
        return {
          ...base,
          notes: [`“${word}” é presente plural (${letters[0]}ـ…ون) de ${hollowCand}.`, ...base.notes],
        };
      }
    }
  }
  // Particípio passivo Forma I (اسم مفعول — padrão مفعول, ex. مَكْتُوبٌ, مَعْلُومٌ, مَحْبُوبٌ)
  if (!hint && letters.length === 5 && letters[0] === 'م' && letters[3] === 'و') {
    const nt = nounTables(word, letters, true);
    const gMap = AR_GLOSAS_JSON as Record<string, { pt?: string }>;
    const glossPt = gMap[word]?.pt ?? gMap[letters]?.pt;
    return {
      lemma: word,
      kind: 'adjective',
      stem: letters,
      root: `${letters[1]} ${letters[2]} ${letters[4]}`,
      tables: nt.tables,
      notes: [`Particípio passivo (اسم مفعول — padrão مَفْعُول) da raiz ${letters[1]}-${letters[2]}-${letters[4]}.`, ...nt.notes],
      ...(glossPt ? { gloss: glossPt } : {}),
    };
  }
  const properAr = detectProperNoun(stripProclitics(letters)) ?? detectProperNoun(word);
  if (properAr) {
    return {
      lemma: properAr.display,
      kind: 'proper',
      stem: properAr.display,
      root: '—',
      tables: [
        properNounTable({
          display: properAr.display,
          meaning: properAr.pt,
          flexion: 'invariável',
          note: 'Nome próprio: sem paradigma verbal.',
          section: SEC_NOUN,
        }),
      ],
      notes: [NOTE_PROPER],
    };
  }
  // Raiz côncava ض-و-ء (ضوء): a regra mecânica da Forma IV lia a mater ي como
  // 2º radical e gerava *أَضْيَءَ / *يُضْيِءُ. Paradigma fixo, com o alif longo.
  if (letters === 'يضيء' || letters === 'أضاء') {
    return {
      lemma: 'أَضَاءَ',
      kind: 'verb-derived',
      stem: 'أضاء',
      root: 'ضوء',
      tables: [
        table(
          'Verbo IV forma (أَفْعَلَ) — raiz ض-و-ء (ضوء)',
          ['categoria', 'forma'],
          [
            ['passado 3sg m', 'أَضَاءَ'],
            ['passado 3sg f', 'أَضَاءَتْ'],
            ['presente 3sg m', 'يُضِيءُ'],
            ['presente 3sg f', 'تُضِيءُ'],
            ['imperativo 2sg m', 'أَضِئْ'],
            ['masdar', 'إِضَاءَةٌ'],
            ['particípio ativo', 'مُضِيءٌ'],
          ],
          'Forma IV causativa de raiz côncava: o و do meio vira ا longa no passado (أَضَاءَ) e ي longo no presente (يُضِيءُ).',
          SEC_VERB,
        ),
      ],
      notes: ['Raiz ض-و-ء (ضوء): أضاءَ / يُضِيءُ — não *أضيءَ.'],
      gloss: 'iluminar; dar luz',
    };
  }
  // ذهب é um homógrafo verdadeiro: ouro com POS nominal; verbo com forma
  // vocalizada ou com hint verbal. Reconhecer a forma antes das heurísticas
  // derivadas evita colapsar harakat e reclassificar ذَهَبْتُ, أَذْهَبُ etc.
  if (
    hint !== 'noun' &&
    hint !== 'adjective' &&
    isDhahabInflectedSurface(word)
  ) {
    const display = word.replace(DIACR, '');
    return {
      lemma: 'ذهب',
      kind: 'verb',
      stem: display,
      root: 'ذهب',
      tables: verbTablesDhahab(display, 'ذ', 'ه', 'ب'),
      notes: ['Verbo I forma: ذَهَبَ / يَذْهَبُ / اِذْهَبْ / ذَهَاب.'],
      gloss: 'ir',
    };
  }
  // Formas derivadas II–X antes da I (علّم não é I forma de علم).
  // Ta marbuta (ة) é estritamente nominal/adjetival (ex.: قِصَّةٍ): nunca derivação verbal.
  const derived = word.includes('ة') ? null : detectDerived(letters, verbWord);
  if (derived) {
    const derivedForms = derived.info.build(...derived.root);
    const derivedLemma = derived.info.n === 'II' ? derivedForms[0] : word.replace(DIACR, '');
    return withObjNote(analiseDerivada(
      derivedLemma,
      word,
      derived.info,
      derived.root,
      derivedForms,
    ));
  }
  // Extrai raiz baseada no tipo (wt detectado com hamza preservada)
  let r = [
    rootLetters[0],
    rootLetters[1] ?? rootLetters[0],
    rootLetters[2] ?? rootLetters[1] ?? rootLetters[0],
  ];
  if (wt === 'hamza-first') {
    const clean = word
      .replace(/[أإآٱ]/g, '')
      .replace(DIACR, '')
      .replace(/[^ء-غف-ي]/g, '');
    const hamza = rawLetters[0] || 'أ';
    r = [hamza, clean[0] || 'خ', clean[1] || 'ذ'];
  } else if (wt === 'ajwaf') {
    r = [rootLetters[0], rootLetters[1], rootLetters[2] ?? rootLetters[1]];
  } else if (wt === 'naqis') {
    r = [rootLetters[0], rootLetters[1], rootLetters[2] ?? rootLetters[1]];
  } else if (wt === 'mudaaf') {
    r = [rootLetters[0], rootLetters[1], rootLetters[1]];
  }
  // Passado naqis/hamzado com sufixo 1ª/2ª pessoa (-تُ/-تَ/-تِ/-تُمْ/-نَا): ex. رَأَيْتُ → رَأَى (رأي)
  if (/^[ء-غف-ي]+$/.test(letters) && /(يت|يتم|يتن|ينا)$/.test(letters) && letters.length >= 4) {
    const stemBase = letters.slice(0, letters.endsWith('يتم') || letters.endsWith('يتن') || letters.endsWith('ينا') ? -3 : -2);
    if (stemBase.length === 2) {
      const r1 = rawLetters[0] === 'أ' || stemBase[0] === 'ا' ? rawLetters[0] : stemBase[0];
      const r2 = rawLetters[1] === 'أ' ? 'أ' : stemBase[1];
      const displayNaqis = `${r1}${r2}ى`;
      return {
        lemma: displayNaqis,
        kind: 'verb-weak',
        stem: displayNaqis,
        root: `${r1}${r2}ي`,
        tables: verbTables(displayNaqis, r1, r2, 'ي', true, 'naqis'),
        notes: [`Forma flexionada de ${displayNaqis} (verbo I forma, raiz ${r1}-${r2}-ي).`],
      };
    }
  }
  // Nomes no padrão فاعل com sufixo 1ª sg (رَاعِيَّ): não são forma III.
  const NOMINAL_FA3IL_TOP = new Set(['راعي', 'قاضي', 'صانع', 'عابد', 'كاتب', 'خالق']);
  if (NOMINAL_FA3IL_TOP.has(letters.replace(/ّ/g, ''))) {
    const baseWord = letters.replace(/ّ/g, '');
    const n = nounTables(baseWord, letters);
    const has1sgSuffix = /(?:يَّ|يّ|ي)$/u.test(word) && word !== baseWord;
    return {
      lemma: baseWord,
      kind: 'noun',
      stem: baseWord,
      root: '—',
      tables: n.tables,
      notes: [
        ...(has1sgSuffix
          ? [`Decomposição: ${word} = ${baseWord} + -يَّ (sufixo pronominal 1ª sg possessivo = “meu”).`]
          : []),
        'Substantivo no padrão فاعل' + (has1sgSuffix ? ' com sufixo pronominal 1ª sg.' : '.'),
        ...n.notes,
      ],
    };
  }
  // ERR-257 (reteste 24/12): o padrão فَعِيل (رَحِيم, حَكِيم, عَظِيم) é
  // adjetivo/substantivo de raiz C1 C2 C3; o motor cortava o م final como
  // sufixo e inventava o verbo *رحي.
  {
    const fa = fa3ilAdjective(word, letters, false);
    if (fa) return fa;
  }
  // Adjetivos em padrões consonantais (خُضْرٍ "verdes") caíam no fallback
  // verbal por terem 3 consoantes e nenhuma ة.
  const ADJECTIVE_LEX = new Set<string>(ADJECTIVE_LEX_JSON);
  if (ADJECTIVE_LEX.has(letters)) {
    const n = nounTables(word, letters, true);
    return {
      lemma: word,
      kind: 'noun',
      stem: word,
      root: '—',
      tables: n.tables,
      notes: [
        'Adjetivo: concorda em gênero/número com o substantivo; use a tabela nominal como referência.',
        ...n.notes,
      ],
    };
  }
  // Padrão nominal فَعَال/فِعَال/فُعَال (C1 C2 ا C3, ex.: سلام، كتاب، كلام): substantivo com raiz trilítera C1 C2 C3.
  if (
    letters.length === 4 &&
    !word.includes('ة') &&
    letters[0] !== 'ا' &&
    letters[2] === 'ا' &&
    !/[ويىة]$/.test(letters)
  ) {
    const COMMON_FI3AL_LEMMAS: Record<string, string> = {
      كتاب: 'كِتَاب',
      سلام: 'سَلَام',
      كلام: 'كَلَام',
    };
    const n = nounTables(word, letters);
    const derivedRoot = `${letters[0]}${letters[1]}${letters[3]}`;
    const lemma = word !== letters ? word : (COMMON_FI3AL_LEMMAS[letters] ?? word);
    return {
      lemma,
      kind: 'noun',
      stem: word,
      root: derivedRoot,
      tables: n.tables,
      notes: [`Substantivo no padrão nominal (raiz ${derivedRoot}).`, ...n.notes],
    };
  }
  // M2-QA: masdar da Forma IV no padrão إِفْعَال (إ + C1 C2 ا C3, ex.: إِسْلام،
  // إِكْرام، إِهْلال). Não é verbo: é o nome verbal causativo, com raiz
  // trilítera C1 C2 C3 que preserva o alif do padrão (إِسْلام → س ل ا م,
  // exibida س ل م). Sem esta regra a palavra caía no fallback verbal e
  // mostrava raiz "إسل".
  if (
    letters.length === 5 &&
    !word.includes('ة') &&
    letters[0] === 'ا' &&
    letters[3] === 'ا' &&
    !/[ويى]$/.test(letters)
  ) {
    const n = nounTables(word, letters);
    const derivedRoot = `${letters[1]}${letters[2]}${letters[4]}`;
    return {
      lemma: word.replace(DIACR, ''),
      kind: 'noun',
      stem: word,
      root: derivedRoot,
      tables: n.tables,
      notes: [`Masdar (nome verbal) no padrão إِفْعَال — raiz ${derivedRoot}.`, ...n.notes],
    };
  }
  // Demais trilitéis entram como verbos regulares para exibir Passado,
  // Presente e Imperativo vocalizados no painel de gramática.
  if (/^[ء-غف-ي]{3,}$/.test(letters) && letters.length <= 6 && !word.includes('ة')) {
    const display = word.replace(DIACR, '');
    // Oco (كان, قال, جاء): o ا é a forma de superfície do radical و/ي.
    const r3n = (r[2] ?? '').replace(/[أإآ]/g, 'ء');
    const rootStr =
      wt === 'ajwaf' && r[1] === 'ا'
        ? `${r[0]}${AJWAF_YA.has(`${r[0]}${r3n}`) ? 'ي' : 'و'}${r3n}`
        : wt === 'naqis' && /[اى]$/.test(r[2] ?? '')
          ? `${r[0]}${r[1]}${r[2] === 'ا' && !NAQIS_IYA.has(`${r[0]}${r[1]}`) ? 'و' : 'ي'}`
          : r.filter(Boolean).join('');
    const rootKey = `${r[0]}${r[1] ?? ''}${r[2] ?? ''}`;
    const vInfo = !weak && r.length >= 3 ? VOGAIS_FORMA_I[rootKey] : undefined;
    const vocalizedLemma =
      vInfo && r.length >= 3 && display === rootKey
        ? `${r[0]}\u064E${r[1]}${vInfo[0]}${r[2]}\u064E`
        : wt === 'ajwaf' && r[1] === 'ا' && display === rootKey
          ? `${r[0]}\u064Eا${r[2]}\u064E`
          : wt === 'naqis' && r.length >= 3 && display === rootKey && !NAQIS_IYA.has(`${r[0]}${r[1]}`)
            ? `${r[0]}\u064E${r[1]}\u064E${r[2]}`
            : display;
    return {
      lemma: vocalizedLemma,
      kind: weak ? 'verb-weak' : 'verb',
      stem: display,
      root: rootStr,
      tables: verbTables(vocalizedLemma, r[0], r[1] || r[0], r[2] || r[1] || r[0], weak, wt),
      notes: weak
        ? [
            wt === 'ajwaf'
              ? 'Verbo oco (أجوف — raiz média و/ي): formas reais alternam (ex.: قَالَ / يَقُولُ، قُلْتُ) — acima o esquema vocalizado.'
              : 'Raiz fraca/geminada: formas reais alternam (قال/يقول، مدّ/يمدّ) — acima o esquema são.',
          ]
        : [
            (() => {
              const v = VOGAIS_FORMA_I[rootKey];
              const p = v?.[0] === '\u0650' ? 'فَعِلَ' : v?.[0] === '\u064F' ? 'فَعُلَ' : 'فَعَلَ';
              const i = !v || v[1] === '\u064F' ? 'يَفْعُلُ' : v[1] === '\u0650' ? 'يَفْعِلُ' : 'يَفْعَلُ';
              return `Verbo I forma, raiz sã (${p} / ${i}).`;
            })(),
            ...(rootKey === 'ملك'
              ? ['Alternância nominal: com vogais مَلِك = substantivo “rei” (plural مُلُوك).']
              : []),
          ],
    };
  }
  const n = nounTables(word, letters);
  const gMap = AR_GLOSAS_JSON as Record<string, { pt?: string }>;
  const glossPt = gMap[word]?.pt ?? gMap[letters]?.pt;
  return {
    lemma: word,
    kind: 'noun',
    stem: word,
    root: '—',
    tables: [...n.tables, ...pronounTables().slice(0, 0)],
    notes: n.notes,
    ...(glossPt ? { gloss: glossPt } : {}),
  };
}

const isArVerb = (k: string) => k === 'verb' || k === 'verb-weak' || k === 'verb-derived';

/** Superfícies: sem proclíticos e sem prefixo do presente (يعلّم → علّم). */
export function arabicLemmaOfForm(form: string): string[] {
  const base = form.replace(DIACR, '');
  // Ta marbuta (ة) é estritamente nominal/adjetival — nunca gera lema verbal.
  if (base.includes('ة')) return [];
  // Preposição + pronome (فيها, إليها, بها) não vem de verbo.
  if (/^[وف]?(?:في|[إا]لي|علي|لدي|ب|ل|من|عن|مع)(?:ه|ها|هم|هن|هما|ك|كم|نا)$/.test(base)) return [];
  const surfaces = new Set<string>();
  surfaces.add(base);
  const letters = cleanLetters(base);
  const stripped = stripProclitics(letters);
  surfaces.add(stripped);
  if (/^[يتنأ]/.test(stripped) && stripped.length >= 5) surfaces.add(stripped.slice(1));
  if (/^[يتنأ]/.test(letters) && letters.length >= 5) surfaces.add(letters.slice(1));
  return directSurfaceLemmas(analyzeArabicWord, isArVerb, [...surfaces]);
}
