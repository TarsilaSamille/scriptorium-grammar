import type { Lang } from '../i18n';

/**
 * Normaliza tags de classe gramatical (especialmente as etiquetas UniDic/IPADIC
 * do dicionário japonês, como `名詞`, `動詞`, `形容詞`) para tags universais
 * (Universal Dependencies) ou traduz para o idioma da interface (`pt`, `en`,
 * `es`, `id`).
 */
const JA_POS_TO_UD: Record<string, string> = {
  名詞: 'NOUN',
  固有名詞: 'PROPN',
  代名詞: 'PRON',
  動詞: 'VERB',
  形容詞: 'ADJ',
  形状詞: 'ADJ',
  形容動詞: 'ADJ',
  副詞: 'ADV',
  助詞: 'PART',
  接続詞: 'CCONJ',
  助動詞: 'AUX',
  感動詞: 'INTJ',
  連体詞: 'DET',
  接頭辞: 'PART',
  接頭詞: 'PART',
  接尾辞: 'PART',
  数詞: 'NUM',
  前置詞: 'ADP',
  記号: 'PUNCT',
  補助記号: 'PUNCT',
};

const POS_LABELS: Record<Lang, Record<string, string>> = {
  pt: {
    NOUN: 'substantivo',
    VERB: 'verbo',
    ADJ: 'adjetivo',
    ADV: 'advérbio',
    PROPN: 'nome próprio',
    ADP: 'preposição',
    CCONJ: 'conjunção',
    SCONJ: 'conjunção',
    DET: 'artigo',
    PRON: 'pronome',
    AUX: 'auxiliar',
    NUM: 'numeral',
    PART: 'partícula',
    INTJ: 'interjeição',
    PUNCT: 'pontuação',
    SYM: 'símbolo',
    X: '—',
  },
  en: {
    NOUN: 'noun',
    VERB: 'verb',
    ADJ: 'adjective',
    ADV: 'adverb',
    PROPN: 'proper noun',
    ADP: 'preposition',
    CCONJ: 'conjunction',
    SCONJ: 'conjunction',
    DET: 'article',
    PRON: 'pronoun',
    AUX: 'auxiliary',
    NUM: 'numeral',
    PART: 'particle',
    INTJ: 'interjection',
    PUNCT: 'punctuation',
    SYM: 'symbol',
    X: '—',
  },
  es: {
    NOUN: 'sustantivo',
    VERB: 'verbo',
    ADJ: 'adjetivo',
    ADV: 'adverbio',
    PROPN: 'nombre propio',
    ADP: 'preposición',
    CCONJ: 'conjunción',
    SCONJ: 'conjunción',
    DET: 'artículo',
    PRON: 'pronombre',
    AUX: 'auxiliar',
    NUM: 'numeral',
    PART: 'partícula',
    INTJ: 'interjección',
    PUNCT: 'puntuación',
    SYM: 'símbolo',
    X: '—',
  },
  id: {
    NOUN: 'kata benda',
    VERB: 'kata kerja',
    ADJ: 'kata sifat',
    ADV: 'kata keterangan',
    PROPN: 'nama diri',
    ADP: 'preposisi',
    CCONJ: 'konjungsi',
    SCONJ: 'konjungsi',
    DET: 'artikel',
    PRON: 'kata ganti',
    AUX: 'kata bantu',
    NUM: 'bilangan',
    PART: 'partikel',
    INTJ: 'kata seru',
    PUNCT: 'tanda baca',
    SYM: 'simbol',
    X: '—',
  },
};

export function normalizePos(pos?: string): string | undefined {
  if (!pos) return undefined;
  const trimmed = pos.trim();
  if (!trimmed) return undefined;
  if (JA_POS_TO_UD[trimmed]) return JA_POS_TO_UD[trimmed];
  const head = trimmed.split(/[-・/+,（(]/)[0]?.trim();
  if (head) return JA_POS_TO_UD[head] ?? head;
  return trimmed;
}

/**
 * Separa tags compostas em tags UD normalizadas. `+` une clíticos da mesma
 * palavra (`CCONJ+VERB`); `/` une opções escritas à mão (`CCONJ/ADV`).
 * A lógica (escolha de classe gramatical) usa só a primeira via `normalizePos`;
 * a exibição usa todas para mostrar as opções ao usuário.
 */
export function splitPosTags(pos?: string): string[] {
  if (!pos) return [];
  return pos
    .trim()
    .split(/\s*[+/]\s*/)
    .map((tag) => normalizePos(tag))
    .filter((tag): tag is string => Boolean(tag));
}

export function localizePos(pos: string | undefined, appLang: Lang): string | undefined {
  const tags = splitPosTags(pos);
  if (!tags.length) return undefined;
  const table = POS_LABELS[appLang] ?? POS_LABELS.pt;
  return tags.map((tag) => table[tag] ?? table[tag.toUpperCase()] ?? tag).join(' / ');
}
