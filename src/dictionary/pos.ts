import { nucleoDaTag } from '../morphology/wordClasses';
import type { Lang } from '../i18n';
import { dominantPos } from '../morphology/resolve';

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

export const POS_LABELS: Record<Lang, Record<string, string>> = {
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

/**
 * Rótulos já localizados que o popup devolve como `pos` precisam voltar à tag
 * UD antes de serem comparados com `pos_counts`. Sem isto, `localizePos('PRON')`
 * produz "pronome" e o rótulo do popup acrescenta o `PRON` das contagens,
 * gerando "pronome / pronome" (ou "artigo / artigo" em zh).
 */
const LABEL_TO_POS: Record<string, string> = Object.create(null);
for (const table of Object.values(POS_LABELS)) {
  for (const [tag, label] of Object.entries(table)) {
    if (!label || label === '—') continue;
    for (const key of [label, label.toLowerCase()]) {
      if (!LABEL_TO_POS[key]) LABEL_TO_POS[key] = tag;
    }
  }
}

function fromLocalizedLabel(pos: string): string | undefined {
  return LABEL_TO_POS[pos] ?? LABEL_TO_POS[pos.toLowerCase()];
}

/**
 * Ordem de prioridade das classes lexicais quando o verbete traz uma tag
 * composta (ERR-73). Proclíticos/enclíticos (DET, CCONJ, ADP, PART) vêm por
 * último: em `DET+NOUN` o núcleo é o substantivo, em `CCONJ+VERB` é o verbo.
 */
const PRIMARY_TAG_RANK = [
  'VERB', 'AUX', 'NOUN', 'PROPN', 'ADJ', 'ADV', 'PRON', 'NUM',
  'ADP', 'CCONJ', 'SCONJ', 'DET', 'PART', 'INTJ', 'PUNCT', 'SYM', 'X',
];

/** Normaliza uma única tag (sem `+` nem `/`). */
function normalizePosPart(part: string): string | undefined {
  if (!part) return undefined;
  if (JA_POS_TO_UD[part]) return JA_POS_TO_UD[part];
  const localized = fromLocalizedLabel(part);
  if (localized) return localized;
  const head = part.split(/[-・,（(]/)[0]?.trim();
  if (!head) return part;
  return JA_POS_TO_UD[head] ?? fromLocalizedLabel(head) ?? head;
}

/**
 * Tag primária de um verbete. Alternativas ligadas por `/` são opções
 * declaradas à mão: vence a primeira (ex.: `ADP/ADV` → `ADP`). Dentro de
 * cada alternativa, morfemas ligados por `+` são clíticos e vence a classe
 * lexical de maior prioridade (ex.: `CCONJ+VERB` → `VERB`).
 */
export function primaryPosTag(pos?: string): string | undefined {
  if (!pos) return undefined;
  const trimmed = pos.trim();
  if (!trimmed) return undefined;
  const firstAlt = trimmed.split(/\s*\/\s*/)[0]?.trim() || trimmed;
  // לוֹ, لَهُ (ADP+PRON) é preposição; 빛이라 (NOUN+AUX) é nome.
  const nucleo = nucleoDaTag(firstAlt);
  if (nucleo) return nucleo;
  const parts = firstAlt.split(/\s*\+\s*/).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return normalizePosPart(firstAlt);
  const tags = parts.map(normalizePosPart).filter((t): t is string => Boolean(t));
  let best: string | undefined;
  let bestRank = Number.POSITIVE_INFINITY;
  for (const tag of tags) {
    const rank = PRIMARY_TAG_RANK.indexOf(tag.toUpperCase());
    if (rank >= 0 && rank < bestRank) {
      best = tag;
      bestRank = rank;
    }
  }
  return best ?? tags[0] ?? normalizePosPart(firstAlt);
}

export function normalizePos(pos?: string): string | undefined {
  return primaryPosTag(pos);
}

/**
 * Separa tags compostas em tags UD normalizadas. `+` une clíticos da mesma
 * palavra (`CCONJ+VERB`); `/` une opções escritas à mão (`CCONJ/ADV`).
 * A lógica (escolha de classe gramatical) usa `primaryPosTag`, que prioriza a
 * classe lexical; a exibição usa todas para mostrar as opções ao usuário.
 */
export function splitPosTags(pos?: string): string[] {
  if (!pos) return [];
  const seen = new Set<string>();
  return pos
    .trim()
    .split(/\s*[+/]\s*/)
    .map((tag) => normalizePos(tag))
    .filter((tag): tag is string => Boolean(tag))
    .filter((tag) => {
      if (seen.has(tag)) return false;
      seen.add(tag);
      return true;
    });
}

/** ERR-149: idiomas sem artigo — o DET do tagger é demonstrativo/quantificador. */
export const NO_ARTICLE_LANGS: ReadonlySet<string> = new Set(['la', 'ru', 'zh', 'ko', 'ja', 'id']);
const DETERMINER_LABEL: Record<string, string> = {
  pt: 'determinante',
  en: 'determiner',
  es: 'determinante',
  id: 'penentu',
};

export function localizePos(
  pos: string | undefined,
  appLang: Lang,
  studyLang?: string,
): string | undefined {
  const tags = splitPosTags(pos);
  if (!tags.length) return undefined;
  const table = POS_LABELS[appLang] ?? POS_LABELS.pt;
  const noArticle = !!studyLang && NO_ARTICLE_LANGS.has(studyLang);
  const labels = tags.map((tag) =>
    noArticle && /^DET$/i.test(tag)
      ? (DETERMINER_LABEL[appLang] ?? DETERMINER_LABEL.pt)
      : (table[tag] ?? table[tag.toUpperCase()] ?? tag),
  );
  // Duas tags distintas podem ter o mesmo rótulo na interface (ex.: DET e
  // ART em pt). Um único rótulo visível evita "artigo / artigo".
  return [...new Set(labels)].join(' / ');
}

/**
 * Classe primária do verbete.
 *
 * `pos_counts` agrega ocorrências da mesma palavra em contextos diferentes e
 * pode ter ruído do tagger (ποιέω = NOUN 89 / VERB 27; heavens = PROPN 2 /
 * NOUN 1). Quando o verbete traz um `pos` explícito, ELE manda: as contagens
 * só entram quando não há classe declarada. `dominantPos` continua sendo a
 * fonte authority para os casos sem `pos` (e para as correções curadas).
 */
export function entryPos(
  pos?: string | null,
  counts?: Record<string, number> | null,
): string | undefined {
  const primary = normalizePos(pos ?? undefined);
  return primary ?? dominantPos(counts, pos ?? undefined);
}

/**
 * `proper: true` do tagger não pode transformar um substantivo curado em nome
 * próprio (en/heavens tem pos=NOUN, contagens PROPN 2 / NOUN 1 e proper=true).
 * Só aceitamos a flag quando o verbete não declara outra classe ou quando a
 * classe declarada é PROPN.
 */
export function entryProper(pos?: string | null, proper?: boolean): boolean {
  if (!proper) return false;
  const primary = normalizePos(pos ?? undefined);
  return !primary || /^PROPN$/i.test(primary);
}
