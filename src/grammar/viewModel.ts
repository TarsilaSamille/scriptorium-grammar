// ViewModel único da tela de Gramática: garante que cabeçalho, chips, tabelas,
// notas e lista de ocorrências leiam a MESMA `activeClass` e as MESMAS `rawTables`.

import { classeDoHomografo } from '../morphology/homografos';
import type { FlatTable, NormAnalysis } from '../morphology/analysis';
import type { LangTab } from '../morphology/adapters';
import { closedTables } from '../morphology/classTables';
import { closedClassFor, closedClassOf } from '../morphology/closedClassDetect';
import {
  correctedPos,
  explicitTagToClass,
  kindToClass,
  resolvedClass,
  tagToClass,
} from '../morphology/resolve';
import { localizePos } from '../dictionary/pos';
import { classById, classLabel, isClosedClass, type WordClassId } from '../morphology/wordClasses';
import { lemaDaFormaFechada } from '../morphology/formasFechadas';
import type { Lang } from '../i18n';

export interface PosChipOption {
  tag: string;
  label: string;
  count: number;
  wordClass: WordClassId | 'proper' | null;
  active: boolean;
}

export interface GrammarViewModelInput {
  tab: LangTab;
  lemma: string;
  initialLemma?: string;
  initialForm?: string;
  /** Lema do verbete do dicionário; no hebraico é ele que vai no título. */
  dictLemma?: string;
  analysis: NormAnalysis | null;
  initialWordClass?: WordClassId | null;
  initialProper?: boolean;
  initialPosCounts?: Record<string, number>;
  selectedPos: string | null;
  manualKlass: WordClassId | null;
  appLang: string;
  properLabel: string;
  trText: (s: string, appLang: string) => string;
}

export interface GrammarViewModel {
  activeClass: WordClassId | 'proper' | null;
  isClosed: boolean;
  rawTables: FlatTable[];
  kindLabel: string;
  displayLemma: string | undefined;
  notes: string[];
  posChips: PosChipOption[];
  effectiveClassForForms: WordClassId | null;
}

const NON_LEXICAL_TAGS = new Set(['PUNCT', 'SYM', 'X', 'SPACE']);

/**
 * Filtra ruído estatístico de `pos_counts` (pontuação, erros residuais < 2% do
 * tagger quando a classe principal tem >= 20 ocorrências, e ruído nominal em
 * palavras inequívocas de classe fechada como `ye`).
 */
export function filterPosCounts(
  tab: LangTab,
  lemma: string,
  posCounts?: Record<string, number>,
): Array<[string, number]> {
  if (!posCounts) return [];
  const lexical = Object.entries(posCounts)
    .filter(([tag, n]) => n > 0 && !NON_LEXICAL_TAGS.has(tag.toUpperCase()))
    .sort((a, b) => b[1] - a[1]);
  if (lexical.length <= 1) return lexical;

  const total = lexical.reduce((acc, [, n]) => acc + n, 0);
  const topCount = lexical[0][1];
  const strongClosed = closedClassOf(tab, lemma);
  const topTagClass = tagToClass(tab, lexical[0][0], lemma);

  const corrected = correctedPos(tab, lemma);
  const correctedClass = corrected ? tagToClass(tab, corrected, lemma) : null;
  const kept = lexical.filter(([tag, n], idx) => {
    if (idx === 0) return true;
    // Ruído residual do tagger (< 2% do total quando a tag dominante é forte)
    if (topCount >= 20 && n / total < 0.02) return false;
    // Mesmo quando a contagem dominante é baixa, uma classe com menos de 10%
    // (ou menos de 3 ocorrências) é erro de tagger, não leitura alternativa.
    if (n < Math.max(3, topCount * 0.1)) return false;
    // Palavra de classe fechada inequívoca: descarta ruído nominal/PROPN do tagger
    if (strongClosed && strongClosed === topTagClass) {
      const upper = tag.toUpperCase();
      if (upper === 'NOUN' || upper === 'PROPN') return false;
    }
    // Quando sabemos a classe correta (correção de POS), só ela sobrevive:
    // évita chips espúrios como "Verbo (82) | Pronome (8)" em ἦν.
    if (correctedClass && tagToClass(tab, tag, lemma) !== correctedClass) return false;
    return true;
  });
  // Duas leituras no máximo: o tagger nunca é fonte de 5–7 classes.
  return kept.slice(0, 2);
}

/** Lema de palavra fechada: a lista da língua, ou a própria palavra (nunca um verbo parecido). */
function lemaFechado(tab: LangTab, lemma: string, forma?: string, doMotor?: string): string {
  const daLista = lemaDaFormaFechada(tab, forma ?? lemma) ?? lemaDaFormaFechada(tab, lemma);
  if (daLista) return daLista;
  const semMarcas = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return doMotor && semMarcas(doMotor) === semMarcas(lemma) ? doMotor : lemma;
}

/**
 * O leitor hebraico manda a palavra como está no texto (וְעַל, פָּנָיַ), e o motor
 * não separa todo prefixo e sufixo. O verbete já traz o lema com vogais (עַל, פָּנִים).
 * Se a raiz do verbete vier sem vogais (אור), serve a base que o motor achou (אוֹר),
 * desde que as consoantes sejam as mesmas. Raiz com mais de uma palavra não serve.
 */
function lemaVocalizadoDoVerbete(
  tab: LangTab,
  dictLemma: string | undefined,
  analysis: NormAnalysis | null,
): string | undefined {
  const lema = dictLemma?.trim();
  // Árabe: o motor tira as vogais para analisar (قَالَ → قال); se é a mesma
  // palavra, o título mostra o lema vocalizado do verbete.
  if (tab === 'ar' && lema && /^[\u0621-\u0652\u0670\u0671]+$/.test(lema) && /[\u064B-\u0652]/.test(lema)) {
    const semVogais = (s: string) => s.replace(/[\u064B-\u0652\u0670]/g, '').replace(/[أإآٱ]/g, 'ا');
    return analysis?.lemma && semVogais(analysis.lemma) === semVogais(lema) ? lema : undefined;
  }
  if (tab !== 'heb' || !lema || !/^[\u0591-\u05F4]+$/.test(lema)) return undefined;
  if (/[\u05B0-\u05BC\u05C7]/.test(lema)) return lema;
  const consoantes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '');
  let base: string | undefined;
  if (analysis) {
    outer: for (const t of analysis.tables) {
      for (const r of t.rows) {
        if (r[0] === 'base') {
          base = r[1];
          break outer;
        }
      }
    }
  }
  return base && consoantes(base) === consoantes(lema) ? base : undefined;
}

/** O verbo latino é citado pelo infinitivo, que o motor já põe no título das tabelas. */
function infinitivoLatino(tab: LangTab, activeClass: string | null, tables: FlatTable[]): string | undefined {
  if (tab !== 'la' || activeClass !== 'verb') return undefined;
  const inf = tables[0]?.caption?.match(/ — (\S+)$/)?.[1];
  return inf && /(re|ri|i|se)$/.test(inf) ? inf : undefined;
}

function tableMatchesClass(t: FlatTable, klass: WordClassId): boolean {
  if (t.wordClass) return t.wordClass === klass;
  const sec = t.section ?? '';
  const cap = t.caption ?? '';
  if (klass === 'noun') return sec.startsWith('Substantivo') || cap.startsWith('Declinação');
  if (klass === 'verb') {
    return (
      sec.startsWith('Verbo') ||
      sec === 'Indicativo' ||
      sec === 'Condicional' ||
      sec === 'Subjuntivo' ||
      sec.startsWith('Imperativo') ||
      /^(Presente|Pretérito|Imperfeito|Futuro|Condicional|Aoristo|Perfeito|Mais-que-perfeito|Conjuntivo|Subjuntivo|Optativo|Imperativo|Particípio|Infinitivo|Simple|Continuous|Perfect|Verbo)/.test(
        cap,
      )
    );
  }
  if (klass === 'adjective') return sec.startsWith('Adjetivo') || cap.startsWith('Adjetivo');
  if (klass === 'adverb') return sec.startsWith('Advérbio') || cap.startsWith('Advérbio');
  return true;
}

const INVARIANT_CLASSES = new Set<WordClassId>([
  'adverb',
  'preposition',
  'conjunction',
  'particle',
  'interjection',
  'article',
  'determiner',
  'pronoun',
  'numeral',
]);

function buildInvariantTable(
  lemma: string,
  klass: WordClassId,
  appLang: string,
  tab?: LangTab,
): FlatTable[] {
  const isInvariant =
    INVARIANT_CLASSES.has(klass) || ((tab === 'ja' || tab === 'zh') && klass === 'noun');
  const note =
    (tab === 'ja' || tab === 'zh') && klass === 'noun'
      ? appLang === 'en'
        ? 'Invariant noun (no gender, number, or case inflection).'
        : 'Substantivo invariável (sem flexão de gênero, número ou caso).'
      : isInvariant
        ? 'Classe reconhecida pelo verbete: palavra invariável nesta acepção.'
        : appLang === 'en'
          ? 'Inflected or unlemmatized form — check Wiktionary for the full paradigm.'
          : 'Forma flexionada sem lematização automática — consulte o Wiktionary para o paradigma completo.';
  return [
    {
      caption: `Palavra — ${lemma}`,
      head: ['palavra', 'forma'],
      rows: [['palavra', lemma]],
      note,
      section: classLabel(klass, appLang),
      wordClass: klass,
    },
  ];
}

export function buildGrammarViewModel(input: GrammarViewModelInput): GrammarViewModel {
  const {
    tab,
    lemma,
    initialLemma,
    analysis,
    initialProper,
    initialPosCounts,
    selectedPos,
    manualKlass,
    appLang,
    properLabel,
    trText,
  } = input;
  // A classe corrigida da forma vale mais que a etiqueta do leitor (es `todos`: DET → ADJ).
  const formaLida = input.initialForm || lemma;
  const corrigida = correctedPos(tab, formaLida);
  const initialWordClass =
    (corrigida ? tagToClass(tab, corrigida, formaLida) : null) ?? input.initialWordClass;

  const engineClass = kindToClass(analysis?.kindId);
  const targetSurface = analysis?.lemma ?? lemma;

  // 1. Uma única `activeClass` decide cabeçalho, tabelas, notas e ocorrências.
  let activeClass: WordClassId | 'proper' | null = null;
  if (selectedPos) {
    activeClass =
      explicitTagToClass(tab, selectedPos) ?? tagToClass(tab, selectedPos, lemma);
  } else if (manualKlass) {
    activeClass = manualKlass;
  } else if (
    analysis?.kindId === 'proper' ||
    initialProper ||
    (correctedPos(tab, input.initialForm || lemma) === 'PROPN' &&
      // ERR-203 (reteste 24/12): "dios" minúsculo buscado na Gramática é o
      // substantivo comum (plural dioses); a correção PROPN vale para "Dios".
      !(engineClass === 'noun' && /^(es|pt|fr|it|en|la)$/.test(tab) && /^\p{Ll}/u.test((input.initialForm || lemma).trim())))
  ) {
    activeClass = 'proper';
  } else if (engineClass === 'verb' && (!initialWordClass || !isClosedClass(initialWordClass))) {
    activeClass = 'verb';
  } else {
    const homografo = classeDoHomografo(tab, input.initialForm || lemma);
    // Correção de classe explícita (ru `да`: partícula) vale mais que a lista fechada.
    const daCorrecao = corrigida && isClosedClass(initialWordClass) ? initialWordClass : null;
    const closed = homografo ?? daCorrecao ?? closedClassFor(tab, lemma, initialWordClass ?? undefined, input.initialForm);
    if (closed) {
      activeClass = closed;
    } else {
      activeClass = resolvedClass(
        tab,
        targetSurface,
        initialWordClass ?? undefined,
        initialProper,
        engineClass,
        input.initialForm,
      );
    }
  }

  const isClosed = Boolean(activeClass && activeClass !== 'proper' && isClosedClass(activeClass));

  // 2. Seleção determinística de tabelas
  let rawTables: FlatTable[] = [];
  if (activeClass === 'proper') {
    rawTables = (analysis?.tables ?? []).filter(
      (t) => !t.wordClass || t.wordClass === 'proper',
    );
    if (!rawTables.length) rawTables = analysis?.tables ?? [];
  } else if (isClosed && activeClass) {
    const dedicatedClosedTables =
      analysis?.tables?.length && analysis.kindId !== 'unknown'
        ? analysis.tables.filter(
            (t) =>
              !/^Caracteres\b/.test(t.caption ?? '') &&
              (t.wordClass === activeClass ||
                (activeClass === 'determiner' && t.wordClass === 'pronoun') ||
                (tab === 'ru' &&
                  activeClass === 'pronoun' &&
                  t.wordClass === 'adjective' &&
                  /^Adjetivo\s*[—–-]\s*котор/i.test(t.caption ?? ''))),
          )
        : [];
    const charTables = (analysis?.tables ?? []).filter(
      (t) => /^Caracteres\b/.test(t.caption ?? '') && !dedicatedClosedTables.includes(t),
    );
    // ERR-133: a tabela da contração (nele = em + ele, au = à + le) é a
    // explicação da própria palavra; vem antes da tabela geral da classe.
    const contractionTables = (analysis?.tables ?? []).filter(
      (t) => /^Contração\b/.test(t.caption ?? '') && !dedicatedClosedTables.includes(t),
    );
    if (dedicatedClosedTables.length > 0) {
      rawTables = [...contractionTables, ...dedicatedClosedTables];
    } else {
      const daClasse = closedTables(tab, activeClass);
      // A tabela dos possessivos e demonstrativos fica junto da dos pronomes.
      const closed =
        activeClass === 'determiner' && !daClasse.length && closedClassOf(tab, formaLida) === 'pronoun'
          ? closedTables(tab, 'pronoun')
          : daClasse;
      // ERR-148: sem tabela própria da classe, a palavra invariável caía nas
      // tabelas de flexão do motor (plural, conjugação) — ~2.150 casos nos 15
      // idiomas. Agora mostra a ficha de palavra invariável.
      // ERR-211: preserva o bloco "Caracteres — ..." junto à tabela da classe fechada (ZH).
      rawTables = closed.length
        ? [...contractionTables, ...closed, ...charTables]
        : [...contractionTables, ...buildInvariantTable(targetSurface, activeClass, appLang, tab)];
    }
  } else if (analysis?.tables?.length) {
    if (activeClass) {
      const byClass = analysis.tables.filter((t) => tableMatchesClass(t, activeClass));
      if (byClass.length > 0) {
        rawTables = byClass;
      } else if (engineClass === null || engineClass !== activeClass) {
        rawTables = buildInvariantTable(targetSurface, activeClass, appLang, tab);
      } else {
        rawTables = analysis.tables;
      }
    } else {
      rawTables = analysis.tables;
    }
  } else if (activeClass) {
    rawTables = buildInvariantTable(targetSurface, activeClass, appLang, tab);
  }

  // 3. Rótulo de classe consistente com `activeClass`
  const baseLabel = analysis ? trText(analysis.kindLabel, appLang) : '';
  let kindLabel = baseLabel;
  if (activeClass === 'proper') {
    kindLabel = analysis?.kindId === 'proper' && baseLabel && baseLabel !== '—' ? baseLabel : properLabel;
  } else if (activeClass) {
    if (
      (activeClass === 'verb' && engineClass === 'verb' && baseLabel && baseLabel !== '—') ||
      // ERR-254 (reteste 24/12): 個 mostrava SUBSTANTIVO; o rótulo do motor diz
      // "Classificador (量詞)".
      (activeClass === 'noun' && analysis?.kindId === 'classifier' && baseLabel)
    ) {
      kindLabel = baseLabel;
    } else {
      kindLabel = classLabel(activeClass, appLang);
    }
  }

  // 4. Lema de exibição (nomes próprios preservam a forma do texto bíblico)
  const displayLemma =
    analysis?.kindId === 'proper' || activeClass === 'proper'
      ? lemaVocalizadoDoVerbete(tab, tab === 'heb' ? input.dictLemma : undefined, null) || initialLemma || analysis?.lemma || lemma
      : infinitivoLatino(tab, activeClass, rawTables) ??
        passadoArabeVocalizado(tab, analysis, rawTables) ??
        lemaVocalizadoDoVerbete(tab, input.dictLemma, analysis) ??
        (isClosed
        ? lemaFechado(tab, lemma, input.initialForm, analysis?.lemma)
        : analysis?.lemma);

  // 5. Notas coerentes (nunca contraditórias com a classe resolvida nem citando
  // leituras removidas pelo filtro)
  const tableClasses = new Set(rawTables.map((t) => t.wordClass).filter(Boolean));
  let notes: string[] = [];
  if (isClosed && activeClass && activeClass !== 'proper') {
    const crit = classById(activeClass, tab)?.criterion[appLang === 'en' ? 'en' : 'pt'];
    notes = crit ? [crit] : [];
  } else {
    notes = (analysis?.notes ?? []).filter((n) => {
      if (activeClass && /^(Sem classificação segura|Classe não identificada)/i.test(n)) return false;
      if (
        rawTables.length > 0 &&
        tableClasses.size <= 1 &&
        /(ambas as leituras|as duas leituras|duas leituras)/i.test(n)
      ) {
        return false;
      }
      if (rawTables.length === 0 && /veja a tabela da classe/i.test(n)) return false;
      return true;
    });
  }

  // 6. Chips de POS livres de ruído, deduplicados por classe traduzida e sincronizados com `activeClass`
  const filteredPos = filterPosCounts(tab, lemma, initialPosCounts);
  const dedupedChips: Array<{
    tag: string;
    label: string;
    count: number;
    wordClass: WordClassId | 'proper' | null;
    bucketKey: string;
  }> = [];
  for (const [tag, count] of filteredPos) {
    const wc = explicitTagToClass(tab, tag) ?? tagToClass(tab, tag, lemma);
    const capProper = properLabel
      ? properLabel.charAt(0).toUpperCase() + properLabel.slice(1)
      : properLabel;
    const label =
      wc === 'proper'
        ? capProper
        : wc
          ? classLabel(wc, appLang)
          : (localizePos(tag, (appLang === 'en' || appLang === 'es' || appLang === 'id' ? appLang : 'pt') as Lang) ?? tag);
    const labelKey = label.trim().toLowerCase();
    const bucketKey = wc ?? labelKey;
    // Duas tags diferentes podem renderizar o MESMO rótulo (ex.: `DET` e uma
    // tag já localizada "artigo" sem classe mapeada). O chip é visual: dedupe
    // pelo texto exibido para não aparecer "artigo | artigo" na Gramática.
    const existing = dedupedChips.find(
      (c) => c.bucketKey === bucketKey || c.label.trim().toLowerCase() === labelKey,
    );
    if (existing) {
      existing.count += count;
      if (!existing.wordClass && wc) {
        existing.wordClass = wc;
        existing.bucketKey = bucketKey;
      }
    } else {
      dedupedChips.push({ tag, label, count, wordClass: wc, bucketKey });
    }
  }
  const selectedWc = selectedPos ? (explicitTagToClass(tab, selectedPos) ?? tagToClass(tab, selectedPos, lemma)) : null;
  const hasPosCorrection =
    Boolean(correctedPos(tab, lemma)) ||
    Boolean(input.initialForm && correctedPos(tab, input.initialForm));
  const posChips: PosChipOption[] =
    !hasPosCorrection && dedupedChips.length > 1
      ? dedupedChips.map(({ tag, label, count, wordClass }) => ({
          tag,
          label,
          count,
          wordClass,
          active: selectedPos
            ? selectedPos === tag || (selectedWc !== null && wordClass === selectedWc)
            : activeClass !== null && wordClass === activeClass,
        }))
      : [];

  const effectiveClassForForms: WordClassId | null =
    activeClass && activeClass !== 'proper' ? activeClass : null;

  return {
    activeClass,
    isClosed,
    rawTables,
    kindLabel,
    displayLemma,
    notes,
    posChips,
    effectiveClassForForms,
  };
}

/**
 * ERR-331: o verbo árabe derivado (II–X) tem lema nu (أرسل) e a tela mostrava
 * "أرسل / arsl". O cabeçalho usa o passado 3sg m vocalizado da própria tabela.
 */
function passadoArabeVocalizado(
  tab: string,
  analysis: { lemma?: string; kindId?: string } | null | undefined,
  tables: { rows: string[][] }[],
): string | undefined {
  if (tab !== 'ar' || !analysis?.lemma || /[\u064B-\u0652]/.test(analysis.lemma)) return undefined;
  if (analysis.kindId !== 'verb-derived') return undefined;
  for (const t of tables) {
    for (const r of t.rows) {
      if (/^passado 3sg m/.test(r[0] ?? '') && r[1] && /[\u064B-\u0652]/.test(r[1])) return r[1];
    }
  }
  return undefined;
}
