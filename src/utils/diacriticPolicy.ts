import ZH_TRAD_TO_SIMP_JSON from '../../tabelas/zh/tradicional-simplificado.json';
/**
 * Política única de preservação e normalização de diacríticos por idioma.
 *
 * Antes, quatro módulos diferentes (`closedClassDetect`, `useFormSearchIndex`,
 * `GrammarParadigmTable`, `forms`) removiam acentos e espíritos com regras
 * distintas, causando colisões como εἷς ≡ εἰς, βασιλεία ≡ βασιλείᾳ,
 * sento ≡ sentó e God ≡ god (contagem dobrada).
 */

const EDGE_PUNCT_RE = /^[.,;:!?"'’“”()\[\]{}·;]+|[.,;:!?"'’“”()\[\]{}·;]+$/g;

// Inclui latinos acentuados, grego monotônico (\u0370-\u03FF), grego politônico (\u1F00-\u1FFF),
// niqqud hebraico (\u0591-\u05C7) e harakat árabe (\u064B-\u065F).
const DISTINCTIVE_MARKS_RE =
  /[\u00C0-\u024F\u0370-\u03FF\u1F00-\u1FFF\u0591-\u05C7\u064B-\u065F]/;

const LATIN_ACCENT_SENSITIVE_LANGS = new Set([
  'es',
  'pt',
  'fr',
  'it',
  'de',
  'la',
  'en',
  'id',
]);

/**
 * Normaliza o acento grave grego (`\u0300`) para agudo (`\u0301`) em contexto de
 * comparação de superfície, preservando integralmente espíritos (`\u0313`/`\u0314`),
 * circunflexo (`\u0342`), posição do acento e iota subscrito (`\u0345`).
 */
const NON_ASCII_RE = /[^\x00-\x7F]/;

export function foldGreekGrave(word: string): string {
  return NON_ASCII_RE.test(word)
    ? word.normalize('NFD').replace(/\u0300/g, '\u0301').normalize('NFC')
    : word;
}

/**
 * Chave canônica de superfície sensível a diacríticos distintivos.
 * - Grego (`grc`): NFC + minúsculas + grave→agudo (εἷς ≠ εἰς, βασιλεία ≠ βασιλείᾳ, ἐμὸς ≡ ἐμός).
 * - Línguas latinas (`es`, `pt`, `fr`, `it`, `de`, `la`, `en`, `id`): NFC + minúsculas (sento ≠ sentó, el ≠ él).
 * - Hebraico / árabe / demais: NFC + minúsculas.
 */
/** Tira mácron e breve do latim (ā ĕ → a e), mantendo æ/œ. */
export function foldLatinQuantity(word: string): string {
  return NON_ASCII_RE.test(word)
    ? word.normalize('NFD').replace(/[\u0304\u0306]/g, '').normalize('NFC')
    : word;
}

export function canonicalSurfaceKey(lang: string, word: string): string {
  const cleaned = word.normalize('NFC').trim().replace(EDGE_PUNCT_RE, '').trim();
  if (!cleaned) return '';
  const low = cleaned.toLowerCase();
  if (lang === 'grc') return foldGreekGrave(low);
  if (lang === 'ar') return foldArabicCellToken(low);
  // ERR-428: mácron e breve são só didáticos; a Vulgata não os escreve
  // (terrā = terra, bonā = bona).
  if (lang === 'la') return foldLatinQuantity(low);
  return low;
}

/** Chave para contagem: preserva harakat árabes para separar homógrafos vocálicos. */
export function surfaceOccurrenceKey(lang: string, word: string): string {
  const cleaned = word.normalize('NFC').trim().replace(EDGE_PUNCT_RE, '').trim();
  return lang === 'ar' ? cleaned.toLowerCase() : canonicalSurfaceKey(lang, word);
}

/**
 * Informa se a palavra carrega marcas diacríticas relevantes para desambiguação
 * (incluindo grego monotônico como `ί` em `βασιλεία` ou politônico em `εἷς`).
 */
export function hasDistinctiveMarks(lang: string, word: string): boolean {
  if (!NON_ASCII_RE.test(word)) return false;
  if (lang === 'grc') {
    return /[\u0300-\u036F]/.test(word.normalize('NFD'));
  }
  if (lang === 'la') return DISTINCTIVE_MARKS_RE.test(foldLatinQuantity(word.normalize('NFC')));
  return DISTINCTIVE_MARKS_RE.test(word.normalize('NFC'));
}

/**
 * Nomes próprios só devem emitir variante sem marcas (`bare`) quando o texto
 * corrido do corpus omite vocalização (`heb`, `ar`). Em escritas latinas ou
 * gregas, emitir `[cleanLemma, bare]` duplicava contagens (`God` + `god`,
 * `Jerusalén` + `jerusalen`).
 */
export function shouldEmitBareProperVariant(lang: string): boolean {
  return lang === 'heb' || lang === 'ar' || lang === 'grc';
}

/** Idiomas CJK cujas células de tabela trazem romanização/pinyin após a forma nativa. */
const CJK_ROMANIZED_CELL_RE = /^([\u3040-\u30FF\u3400-\u9FFF\uF900-\uFAFF々〆ヶー]+)(?:\s+.*)?$/;

const ZH_TRAD_TO_SIMP: Record<string, string> = ZH_TRAD_TO_SIMP_JSON as unknown as Record<string, string>;

export function foldCjkCellToken(lang: string, token: string): string {
  const cleaned = token.trim();
  if (lang !== 'zh' && lang !== 'ja') return cleaned;
  const head = CJK_ROMANIZED_CELL_RE.exec(cleaned)?.[1] ?? cleaned;
  if (lang !== 'zh') return head;
  return Array.from(head, (ch) => ZH_TRAD_TO_SIMP[ch] ?? ch).join('');
}

const ARABIC_MARKS_RE = /[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06DF-\u06ED]/g;

/** Remove harakat/tatweel SEM confundir as terminações -ون e -ين. */
export function foldArabicCellToken(token: string): string {
  return token.normalize('NFC').replace(ARABIC_MARKS_RE, '').normalize('NFC');
}

/** Chave comparável de célula de tabela (remove pinyin/romaji à direita no CJK, dobra Trad↔Simp no chinês e harakat no árabe). */
export function cellTokenCompareKey(lang: string, token: string): string {
  if (lang === 'zh' || lang === 'ja') {
    const folded = foldCjkCellToken(lang, token);
    if (folded) return folded;
  }
  if (lang === 'ar') return canonicalSurfaceKey(lang, foldArabicCellToken(token));
  return canonicalSurfaceKey(lang, token);
}

/**
 * Idiomas em que a busca e a contagem de ocorrências em células de paradigma
 * devem respeitar a superfície exata (sensível a acentos/espíritos).
 */
export function isAccentSensitiveCountLang(lang: string): boolean {
  return lang === 'grc' || LATIN_ACCENT_SENSITIVE_LANGS.has(lang);
}

/**
 * Dobra marcas cantilacionais/dagesh (exceto shuruq) do hebraico mantendo
 * todas as vogais (niqqud) e pontos shin/sin para comparar células de paradigma.
 */
export function foldHebrewNiqqudCompare(s: string): string {
  return s
    .normalize('NFC')
    .replace(/[\u0591-\u05AF\u05BD\u05BF\u05BE\u05C0\u05C3]/g, '')
    .replace(/\u05B9\u05D5/g, 'ו\u05B9')
    .replace(/\u05C7/g, '\u05B8')
    .replace(/(?<!ו)\u05BC/g, '');
}
