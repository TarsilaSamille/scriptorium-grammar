// wordClasses.ts — taxonomia de classes de palavras.
//
// Critério (chave de tudo aqui): a classe é ABERTA quando a língua cria
// vocábulos novos nela continuamente (substantivo, verbo, adjetivo,
// advérbio) e FECHADA quando o conjunto é praticamente fixo (artigo,
// pronome, preposição, conjunção, numeral). Uma classe fechada tem um
// número pequeno e contável de membros — é isso que permite exibi-la como
// tabela completa, enquanto uma classe aberta só pode ser mostrada por
// exemplos e paradigmas.
//
// Ver docs/planos/CLASSES-DE-PALAVRAS.md para o passo a passo completo.

import type { LangTab } from './adapters';

export type WordClassId =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'article'
  | 'determiner'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'numeral'
  | 'particle'
  | 'interjection';

/** Grupo da lista em que a classe aparece: classes abertas e fechadas. */
export type ClassGroup = 'aberta' | 'fechada';

export interface WordClassDef {
  id: WordClassId;
  group: ClassGroup;
  /** Rótulo do grupo ("Classes Abertas" / "Classes Fechadas") já traduzido. */
  groupLabel: { pt: string; en: string; es: string };
  label: { pt: string; en: string; es: string };
  /** Uma linha explicando o critério aplicado a esta classe. */
  criterion: { pt: string; en: string; es: string };
}

export const WORD_CLASSES: WordClassDef[] = [
  {
    id: 'noun',
    group: 'aberta',
    groupLabel: { pt: 'Classes Abertas', en: 'Open Classes', es: 'Clases Abiertas' },
    label: { pt: 'Substantivo', en: 'Noun', es: 'Sustantivo' },
    criterion: {
      pt: 'Número ilimitado de palavras: a língua cria substantivo novo quando precisa nomear algo novo.',
      en: 'Unlimited in number: the language creates new nouns whenever something new needs naming.',
      es: 'Número ilimitado: la lengua crea sustantivos nuevos cuando algo nuevo necesita nombre.',
    },
  },
  {
    id: 'verb',
    group: 'aberta',
    groupLabel: { pt: 'Classes Abertas', en: 'Open Classes', es: 'Clases Abiertas' },
    label: { pt: 'Verbo', en: 'Verb', es: 'Verbo' },
    criterion: {
      pt: 'Número ilimitado: verbos novos nascem de verbos antigos (pôr > supor) ou são cunhados de uma vez (deletar).',
      en: 'Unlimited: new verbs grow out of old ones, or are coined outright.',
      es: 'Número ilimitado: los verbos nuevos nacen de los antiguos o se acuñan.',
    },
  },
  {
    id: 'adjective',
    group: 'aberta',
    groupLabel: { pt: 'Classes Abertas', en: 'Open Classes', es: 'Clases Abiertas' },
    label: { pt: 'Adjetivo', en: 'Adjective', es: 'Adjetivo' },
    criterion: {
      pt: 'Número ilimitado: qualifica o substantivo, então acompanha qualquer substantivo novo.',
      en: 'Unlimited: it qualifies nouns, so it follows every new noun into use.',
      es: 'Número ilimitado: cualifica al sustantivo, así que acompaña a cada sustantivo nuevo.',
    },
  },
  {
    id: 'adverb',
    group: 'aberta',
    groupLabel: { pt: 'Classes Abertas', en: 'Open Classes', es: 'Clases Abiertas' },
    label: { pt: 'Advérbio', en: 'Adverb', es: 'Adverbio' },
    criterion: {
      pt: 'Número ilimitado: em português e espanhol marca-se pelo sufixo -mente, o que mostra que a classe é produtiva.',
      en: 'Unlimited: the -ly suffix in English (and -mente in PT/ES) shows the class is productive.',
      es: 'Número ilimitado: el sufijo -mente muestra que la clase es productiva.',
    },
  },
  {
    id: 'article',
    group: 'fechada',
    groupLabel: { pt: 'Classes Fechadas', en: 'Closed Classes', es: 'Clases Cerradas' },
    label: { pt: 'Artigo', en: 'Article', es: 'Artículo' },
    criterion: {
      pt: 'Poucos membros, fixos: marca a determinidade do substantivo.',
      en: 'A few fixed members: it marks whether the noun is determinate.',
      es: 'Pocos miembros fijos: marca la determinación del sustantivo.',
    },
  },
  {
    id: 'determiner',
    group: 'fechada',
    groupLabel: { pt: 'Classes Fechadas', en: 'Closed Classes', es: 'Clases Cerradas' },
    label: { pt: 'Determinante', en: 'Determiner', es: 'Determinante' },
    criterion: {
      pt: 'Poucos membros, fixos: vem antes do substantivo, não muda de forma e diz qual ou quanto (este, cada, todo).',
      en: 'A few fixed members: it stands before the noun, never changes form and says which or how much (this, each, all).',
      es: 'Pocos miembros fijos: va antes del sustantivo, no cambia de forma y dice cuál o cuánto (este, cada, todo).',
    },
  },
  {
    id: 'pronoun',
    group: 'fechada',
    groupLabel: { pt: 'Classes Fechadas', en: 'Closed Classes', es: 'Clases Cerradas' },
    label: { pt: 'Pronome', en: 'Pronoun', es: 'Pronombre' },
    criterion: {
      pt: 'Poucos membros, fixos: substitui um termo já citado.',
      en: 'A few fixed members: it stands in for something already mentioned.',
      es: 'Pocos miembros fijos: sustituye algo ya mencionado.',
    },
  },
  {
    id: 'preposition',
    group: 'fechada',
    groupLabel: { pt: 'Classes Fechadas', en: 'Closed Classes', es: 'Clases Cerradas' },
    label: { pt: 'Preposição', en: 'Preposition', es: 'Preposición' },
    criterion: {
      pt: 'Poucos membros, fixos: liga termos e marca a relação entre eles.',
      en: 'A few fixed members: it links terms and marks the relation between them.',
      es: 'Pocos miembros fijos: liga términos y marca la relación entre ellos.',
    },
  },
  {
    id: 'conjunction',
    group: 'fechada',
    groupLabel: { pt: 'Classes Fechadas', en: 'Closed Classes', es: 'Clases Cerradas' },
    label: { pt: 'Conjunção', en: 'Conjunction', es: 'Conjunción' },
    criterion: {
      pt: 'Poucos membros, fixos: liga orações inteiras (e, mas, porque).',
      en: 'A few fixed members: it links whole clauses (and, but, because).',
      es: 'Pocos miembros fijos: liga oraciones enteras (y, pero, porque).',
    },
  },
  {
    id: 'numeral',
    group: 'fechada',
    groupLabel: { pt: 'Classes Fechadas', en: 'Closed Classes', es: 'Clases Cerradas' },
    label: { pt: 'Numeral', en: 'Numeral', es: 'Numeral' },
    criterion: {
      pt: 'Poucos membros, fixos: nomeia quantidades; pode ainda ser aberto quando a língua compõe numerais como "cento e um".',
      en: 'A few fixed members: it names quantities, though languages keep composing "one hundred and one".',
      es: 'Pocos miembros fijos: nombra cantidades; aun así se componen "ciento uno".',
    },
  },
  {
    id: 'particle',
    group: 'fechada',
    groupLabel: { pt: 'Classes Fechadas', en: 'Closed Classes', es: 'Clases Cerradas' },
    label: { pt: 'Partícula', en: 'Particle', es: 'Partícula' },
    criterion: {
      pt: 'Poucos membros, fixos: liga-se ao verbo ou ao substantivo e marca aspecto, caso ou a atitude da fala (的, 了, 著, 過, 嗎; は, が, を; 은, 는, 이).',
      en: 'A few fixed members: it attaches to a verb or noun and marks aspect, case or the speaker’s stance (的, 了, 著, 過, 嗎; は, が, を; 은, 는, 이).',
      es: 'Pocos miembros fijos: se une al verbo o al sustantivo y marca aspecto, caso o la actitud del hablante (的, 了, 著, 過, 嗎).',
    },
  },
  {
    id: 'interjection',
    group: 'fechada',
    groupLabel: { pt: 'Classes Fechadas', en: 'Closed Classes', es: 'Clases Cerradas' },
    label: { pt: 'Interjeição', en: 'Interjection', es: 'Interjección' },
    criterion: {
      pt: 'Palavra solta, que não muda de forma: exprime um chamado, uma resposta ou uma emoção (amém, eis, sim).',
      en: 'A standalone word that never changes form: it voices a call, an answer or an emotion (amen, behold, yes).',
      es: 'Palabra suelta que no cambia de forma: expresa una llamada, una respuesta o una emoción (amén, he aquí, sí).',
    },
  },
];

export const classById = (id: WordClassId, lang?: string): WordClassDef => {
  const found = WORD_CLASSES.find((c) => c.id === id) ?? WORD_CLASSES[0];
  if (found.id === 'preposition' && lang) {
    if (lang === 'grc' || lang === 'la') {
      return {
        ...found,
        criterion: {
          pt: 'Poucos membros, fixos: liga termos e marca a relação entre eles (em grego e latim, o caso regido).',
          en: 'A few fixed members: it links terms and marks the relation (in Greek and Latin, the governed case).',
          es: 'Pocos miembros fijos: liga términos y marca la relación (en griego y latín, el caso regido).',
        },
      };
    }
    if (lang === 'de' || lang === 'ru' || lang === 'ar') {
      return {
        ...found,
        criterion: {
          pt: 'Poucos membros, fixos: liga termos e rege o caso do substantivo ou pronome seguinte.',
          en: 'A few fixed members: it links terms and governs the case of the following noun or pronoun.',
          es: 'Pocos miembros fijos: liga términos y rige el caso del término siguiente.',
        },
      };
    }
  }
  if (found.id === 'particle') {
    const zhExamples = '(的, 了, 著, 過, 嗎)';
    if (lang === 'ja') {
      const jaExamples = '(は, が, を, に, で, の)';
      return {
        ...found,
        criterion: {
          pt: found.criterion.pt.replace(zhExamples, jaExamples),
          en: found.criterion.en.replace(zhExamples, jaExamples),
          es: found.criterion.es.replace(zhExamples, jaExamples),
        },
      };
    }
    if (lang === 'ko') {
      const koExamples = '(은, 는, 이, 가, 을, 를)';
      return {
        ...found,
        criterion: {
          pt: found.criterion.pt.replace(zhExamples, koExamples),
          en: found.criterion.en.replace(zhExamples, koExamples),
          es: found.criterion.es.replace(zhExamples, koExamples),
        },
      };
    }
    if (lang !== 'zh') {
      const stripZh = /\s*\(的[^)]*\)/;
      return {
        ...found,
        criterion: {
          pt: found.criterion.pt.replace(stripZh, ''),
          en: found.criterion.en.replace(stripZh, ''),
          es: found.criterion.es.replace(stripZh, ''),
        },
      };
    }
  }
  return found;
};

/**
 * A classe de uma etiqueta de dicionário ("masc. noun", "verb", "préposition").
 *
 * A etiqueta vem do verbete, na língua do dicionário: o grego e o guarani
 * escrevem em português ("verbo", "sustantivo"), o hebraico e o alemão em
 * inglês ("masc. noun", "prep."). A lista de etiquetas abaixo cobre as duas
 * línguas — e a ORDEM importa: "adverb" contém "verb", e "advérbio" contém
 * "verbo", então o advérbio é conferido antes do verbo.
 *
 * Etiqueta que não é classe ("form", "root דבר", "past", "nome próprio") não
 * devolve nada: o verbo tem nome próprio, mas nome próprio não é uma das
 * classes da lista.
 */
const TAG_CLASSES: [RegExp, WordClassId][] = [
  // Tags UD (Stanza/spaCy) precisam de regex própria: `\bconj\b` não casa
  // CCONJ/SCONJ, e DET não contém "article".
  [/^(CCONJ|SCONJ)$/i, 'conjunction'],
  [/^DET$/i, 'article'],
  [/^(determin|penentu)/i, 'determiner'],
  [/adjective|adjetiv|\badj\b|\badj\./i, 'adjective'],
  [/article|\bart\b|\bart\./i, 'article'],
  [/pronoun|pronom|\bpron\b|\bpron\./i, 'pronoun'],
  [/preposition|preposi|\bprep\b|\bprep\.|\badp\b/i, 'preposition'],
  [/particle|part[ií]cul|\bpart\.|\bpart\b/i, 'particle'],
  [/interje|\bintj\b|\binterj\b|kata seru|^感動詞$/i, 'interjection'],
  [/conjunction|conjun[cç][aã]o|\bconj\b|\bconj\./i, 'conjunction'],
  [/numeral|\bnum\b|\bnum\./i, 'numeral'],
  [/adverb|adv[eé]?rbi|\badv\b|\badv\./i, 'adverb'],
  [/noun|substantiv|sustantiv|^名詞$/i, 'noun'],
  [/verb|verbo|^助動詞$/i, 'verb'],
  [/aux|^助动词$/i, 'verb'],
];

/** Ordem das classes na escolha do núcleo de uma tag composta (ERR-73). */
const CLASS_RANK: (WordClassId | 'proper')[] = [
  'verb', 'noun', 'proper', 'adjective', 'adverb', 'pronoun',
  'numeral', 'preposition', 'conjunction', 'article', 'determiner', 'particle', 'interjection',
];

/** Classe de um único morfema da tag (já sem `+` nem `/`). */
function classFromMorpheme(t: string): WordClassId | 'proper' | null {
  if (!t) return null;
  // Nome próprio não é uma das classes da lista — mas "nome próprio" contém
  // "próprio", e o substantivo ("substantivo próprio") também não.
  if (isProperTag(t) || /^(PROPN|固有名詞)$/i.test(t)) return 'proper';
  for (const [re, id] of TAG_CLASSES) {
    if (re.test(t)) return id;
  }
  return null;
}

/** Tags compostas em que a parte de maior prioridade não é o núcleo da palavra. */
export function nucleoDaTag(tag: string): string | null {
  const alt = tag.split('/')[0].trim();
  if (/^(CCONJ\+)?ADP\+PRON$/i.test(alt)) return 'ADP';
  // O "e" prefixado (וְאֶת, وَأَيُّ) não é a classe da palavra.
  const semE = alt.match(/^CCONJ\+(PART|DET|ADP|PRON|NUM)$/i);
  if (semE) return semE[1].toUpperCase();
  const m = alt.match(/^(NOUN|PROPN)\+AUX$/i);
  return m ? m[1].toUpperCase() : null;
}

/**
 * Dica lexical para o analisador a partir de uma tag UD composta.
 *
 * ERR-73: `DET+NOUN`, `CCONJ+VERB`, `ADP+DET+NOUN` e `PROPN+ADP` não podem ser
 * resolvidas pelo primeiro morfema — o proclítico é só sintaxe. Escolhe a
 * classe lexical de maior prioridade (VERB > AUX > NOUN > PROPN > ADJ > ADV >
 * PRON > NUM > ADP/CCONJ/DET/PART) e conserva `proper` para nome próprio.
 */
export function posHintFromTag(tag: string | null | undefined): WordClassId | 'proper' | null {
  const t = String(tag ?? '').trim();
  if (!t) return null;
  // Preposição com sufixo (לוֹ, لَهُ) é preposição; nome + cópula coreana (빛이라) é nome.
  const nucleo = nucleoDaTag(t);
  if (nucleo) return classFromMorpheme(nucleo);
  const morphemes = t
    .split(/[+/]/)
    .map((m) => m.trim())
    .filter(Boolean)
    .map(classFromMorpheme)
    .filter((c): c is WordClassId | 'proper' => Boolean(c));
  if (!morphemes.length) return null;
  return morphemes.reduce((best, c) =>
    CLASS_RANK.indexOf(c) < CLASS_RANK.indexOf(best) ? c : best,
  );
}

/** A classe da etiqueta, ou null quando a etiqueta não nomeia uma classe. */
export const classFromTag = (tag: string): WordClassId | null => {
  const hint = posHintFromTag(tag);
  return hint === 'proper' ? null : hint;
};

/**
 * A etiqueta diz que a palavra é nome próprio?
 *
 * Nome próprio não é uma das classes da lista (a língua não cria nomes
 * próprios novos), mas o motor precisa saber: "Ἰησοῦς" termina em -ος e
 * sairia como substantivo, com a declinação de um substantivo comum.
 */
export const isProperTag = (tag: string): boolean =>
  /pr[oó]prio|proper/i.test(String(tag ?? '').trim());

export const classesOfGroup = (group: ClassGroup): WordClassDef[] =>
  WORD_CLASSES.filter((c) => c.group === group);

export const OPEN_CLASSES = classesOfGroup('aberta');
export const CLOSED_CLASSES = classesOfGroup('fechada');

/** As classes fechadas — as que têm tabela completa. */
export const CLOSED_CLASS_IDS: WordClassId[] = CLOSED_CLASSES.map((c) => c.id);

/** A classe é fechada (tem tabela) ou aberta (só exemplo)? */
export const isClosedClass = (id: WordClassId | null | undefined): boolean =>
  !!id && CLOSED_CLASS_IDS.includes(id);

/**
 * Línguas em que o DET do verbete que não é artigo sai como Determinante
 * (관형사, kata penentu; possessivos e quantificadores em en/es/fr).
 * Nas demais (de, it, pt…), DET fora dos artigos é pronome.
 */
export const DETERMINER_LANGS: ReadonlySet<string> = new Set([
  'ko', 'ja', 'id', 'en', 'es', 'fr',
]);

/** Línguas em que o ordinal é adjetivo quando o verbete diz (es `primero`, de `dritte`). */
export const ORDINAL_ADJETIVO: ReadonlySet<string> = new Set(['en', 'es', 'de']);

/** Rótulo da classe no idioma da interface (pt/en; es cai para pt). */
export const classLabel = (id: WordClassId, appLang: string): string =>
  classById(id).label[appLang === 'en' ? 'en' : 'pt'];

/** Título do grupo no idioma da interface. */
export const groupLabel = (group: ClassGroup, appLang: string): string =>
  classesOfGroup(group)[0].groupLabel[appLang === 'en' ? 'en' : 'pt'];

/** Todas as línguas da barra de abas — a lista de classes vale para todas. */
export const CLASSES_FOR_ALL_LANGS: LangTab[] = [
  'grc',
  'heb',
  'de',
  'la',
  'es',
  'fr',
  'it',
  'pt',
  'ru',
  'ar',
  'en',
  'id',
  'zh',
  'ja',
  'ko',
];
