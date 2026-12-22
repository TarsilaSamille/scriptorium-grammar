// closedClassDetect.ts — a qual classe fechada uma palavra pertence.
//
// Usado pela tela de gramática: quando a pessoa procura (ou clica num exemplo)
// uma palavra que é artigo, pronome, preposição, conjunção ou numeral, o
// motor de morfologia devolve "palavra invariável" e nenhuma tabela. Aqui a
// palavra é classificada e a tela abre direto a tabela da classe — é o mesmo
// caminho de clicar no botão da classe.
//
// A lista de membros é deliberadamente curta e explícita: uma classe fechada é
// justamente um sistema com poucos membros. A normalização é minúscula + NFC,
// e para hebraico/árabe removemos os sinais diacríticos (niqqud, harakat),
// porque o popover do leitor entrega a forma vocalizada.
//
// Ver docs/planos/CLASSES-DE-PALAVRAS.md.

import { classeDoHomografo } from './homografos';
import MEMBROS_JSON_grc from '../../tabelas/grc/classes-fechadas-membros.json';
import MEMBROS_JSON_la from '../../tabelas/la/classes-fechadas-membros.json';
import MEMBROS_JSON_heb from '../../tabelas/heb/classes-fechadas-membros.json';
import MEMBROS_JSON_ar from '../../tabelas/ar/classes-fechadas-membros.json';
import MEMBROS_JSON_de from '../../tabelas/de/classes-fechadas-membros.json';
import MEMBROS_JSON_en from '../../tabelas/en/classes-fechadas-membros.json';
import MEMBROS_JSON_es from '../../tabelas/es/classes-fechadas-membros.json';
import MEMBROS_JSON_fr from '../../tabelas/fr/classes-fechadas-membros.json';
import MEMBROS_JSON_it from '../../tabelas/it/classes-fechadas-membros.json';
import MEMBROS_JSON_id from '../../tabelas/id/classes-fechadas-membros.json';
import MEMBROS_JSON_pt from '../../tabelas/pt/classes-fechadas-membros.json';
import MEMBROS_JSON_ru from '../../tabelas/ru/classes-fechadas-membros.json';
import MEMBROS_JSON_zh from '../../tabelas/zh/classes-fechadas-membros.json';
import MEMBROS_JSON_ja from '../../tabelas/ja/classes-fechadas-membros.json';
import MEMBROS_JSON_ko from '../../tabelas/ko/classes-fechadas-membros.json';
import type { LangTab } from './adapters';
import type { WordClassId } from './wordClasses';
import { DETERMINER_LANGS, isClosedClass, ORDINAL_ADJETIVO } from './wordClasses';
import { canonicalSurfaceKey, hasDistinctiveMarks } from '../utils/diacriticPolicy';

type Membros = Partial<Record<WordClassId, string>>;

// As listas ficam em `tabelas/<idioma>/classes-fechadas-membros.json`.
const juntar = (membros: Partial<Record<string, string[]>>): Membros =>
  Object.fromEntries(Object.entries(membros).map(([classe, formas]) => [classe, formas!.join(' ')]));

const MEMBROS: Partial<Record<LangTab, Membros>> = {
  grc: juntar(MEMBROS_JSON_grc),
  la: juntar(MEMBROS_JSON_la),
  heb: juntar(MEMBROS_JSON_heb),
  ar: juntar(MEMBROS_JSON_ar),
  de: juntar(MEMBROS_JSON_de),
  en: juntar(MEMBROS_JSON_en),
  es: juntar(MEMBROS_JSON_es),
  fr: juntar(MEMBROS_JSON_fr),
  it: juntar(MEMBROS_JSON_it),
  id: juntar(MEMBROS_JSON_id),
  pt: juntar(MEMBROS_JSON_pt),
  ru: juntar(MEMBROS_JSON_ru),
  zh: juntar(MEMBROS_JSON_zh),
  ja: juntar(MEMBROS_JSON_ja),
  ko: juntar(MEMBROS_JSON_ko),
};

const LATIN_ACCENT_SENSITIVE = new Set<LangTab>([
  'es',
  'fr',
  'pt',
  'it',
  'de',
  'la',
  'en',
  'id',
]);

/** Remove acentos em grc e sinais hebraicos/arábicos; preserva acentos nas línguas latinas (él != el, é != e). */
const normalizar = (s: string, lang?: LangTab): string => {
  const base = s.normalize('NFC').toLowerCase();
  const stripped =
    lang && LATIN_ACCENT_SENSITIVE.has(lang)
      ? base
      : base
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .replace(/[\u0591-\u05C7\u064B-\u0655\u0670\u06D6-\u06ED]/g, '');
  return stripped.replace(/[.,;:!?"'’“”()]/g, '').trim();
};

const cache = new Map<string, Set<string>>();
const grcExactCache = new Map<string, Set<string>>();

const tabela = (lang: LangTab, klass: WordClassId): Set<string> => {
  const chave = `${lang}/${klass}`;
  let set = cache.get(chave);
  if (!set) {
    set = new Set(
      normalizar(MEMBROS[lang]?.[klass] ?? '', lang)
        .split(/\s+/)
        .filter(Boolean),
    );
    cache.set(chave, set);
  }
  return set;
};

const tabelaGrcExact = (klass: WordClassId): Set<string> => {
  let set = grcExactCache.get(klass);
  if (!set) {
    set = new Set(
      (MEMBROS.grc?.[klass] ?? '')
        .split(/\s+/)
        .map((t) => canonicalSurfaceKey('grc', t))
        .filter(Boolean),
    );
    grcExactCache.set(klass, set);
  }
  return set;
};

/**
 * Os membros que a lista de closedClassDetect.ts declara para esta classe, já
 * normalizados. Os testes usam isto para conferir que a TABELA ensina todo
 * membro: se uma palavra entrar na lista e não entrar na tabela, quem clica nela
 * cai numa classe vazia.
 */
export const membrosDaClasse = (lang: LangTab, klass: WordClassId): string[] =>
  // NFC de volta: a busca interna normaliza em NFD (o que decompõe o hangul em
  // jamos) para poder comparar com o popover do leitor, mas quem consome esta
  // lista — o teste, e qualquer tela — precisa da sílaba como está escrita.
  [...tabela(lang, klass)].map((forma) => forma.normalize('NFC'));

const ORDEM_CLASSES: WordClassId[] = [
  'article',
  'determiner',
  'pronoun',
  'preposition',
  'particle',
  'conjunction',
  'numeral',
];

/**
 * A qual classe fechada a palavra pertence, nesta língua.
 * Devolve null se for substantivo, verbo, adjetivo, advérbio — ou se a forma
 * não estiver na lista (neste caso a tela segue o caminho normal da análise).
 */
export const closedClassOf = (lang: LangTab, word: string): WordClassId | null => {
  const cleanEdge = word.replace(/^\{|\}$/g, '').trim();
  if (lang === 'grc' && hasDistinctiveMarks('grc', cleanEdge)) {
    const canon = canonicalSurfaceKey('grc', cleanEdge);
    if (canon) {
      for (const klass of ORDEM_CLASSES) {
        if (tabelaGrcExact(klass).has(canon)) return klass;
      }
      // Com espíritos/acentos explícitos (ex.: εἷς vs εἰς, οὐ vs οὗ), não
      // cair no bare-strip para evitar colisões entre classes distintas.
      return null;
    }
  }
  if (lang === 'heb') {
    const cleanHeb = cleanEdge
      .normalize('NFC')
      .replace(/[.,;:!?"'’“”(){}\[\]־]/g, '')
      .trim();
    if (/^א[ֵֶ]ת$/.test(cleanHeb)) return 'preposition';
    if (/^אַתְּ?$/.test(cleanHeb)) return 'pronoun';
  }
  const forma = normalizar(cleanEdge, lang);
  if (!forma) return null;
  const limpo = forma.replace(/^\{|\}$/g, '');
  // 'particle' antes de 'numeral': em coreano 이 (dois) e 만 (dez mil) são as mesmas
  // palavras que as partículas de sujeito e de "só", e a leitura de partícula é a
  // que vale no texto.
  for (const klass of ORDEM_CLASSES) {
    if (tabela(lang, klass).has(limpo)) return klass;
  }
  return null;
};

/** A palavra pertence a alguma classe fechada? */
export const isClosedClassWord = (lang: LangTab, word: string): boolean =>
  closedClassOf(lang, word) !== null;

/**
 * A classe FECHADA da palavra: pela lista de membros da classe, ou pela
 * etiqueta do verbete.
 *
 * A lista de membros é o caminho normal. A etiqueta do verbete entra quando a
 * palavra não está na lista — e ela manda sobre o motor de morfologia, que
 * desconhece o sistema fixo das classes fechadas ("αὐτός" sai como
 * substantivo, pela terminação em -ος, e um pronome não se declina).
 *
 * A etiqueta de uma classe ABERTA (substantivo, verbo) não devolve nada
 * aqui: essas não têm tabela, e quem as resolve é o motor.
 */
export const closedClassFor = (
  lang: LangTab,
  word: string,
  fromTag?: WordClassId | null,
  /** Forma do texto, quando `word` é o lema do verbete. */
  surface?: string,
): WordClassId | null => {
  const homografo = classeDoHomografo(lang, surface ?? word);
  if (homografo) return isClosedClass(homografo) ? homografo : null;
  // A lista descreve a palavra solta (bagi, oleh, 이). Se o que está no texto é
  // outra forma (membagikan, 이를) e o verbete diz a classe, vale o verbete.
  if (fromTag && surface && normalizar(surface, lang) !== normalizar(word, lang) && !closedClassOf(lang, surface)) {
    if (!isClosedClass(fromTag)) return null;
    const doLema = closedClassOf(lang, word);
    if (!doLema || doLema === 'particle' || doLema === 'preposition') return fromTag;
  }
  // Um VERBO irregular (ex.: alemão "sein") não é classe fechada, mesmo que
  // a forma esteja na lista de pronomes — o motor decide essa homografia.
  if (fromTag === 'verb') return null;
  // ERR-124: 地 é partícula adverbial (-地) ou o substantivo “terra”; quando o
  // verbete diz NOUN (天地, 遍地), vale o substantivo.
  // Sozinho, sem etiqueta de partícula, 地 é quase sempre “terra” no texto
  // bíblico (Gn 1:1-2): o cartão abria como Partícula com glosa “terra”.
  if (lang === 'zh' && fromTag !== 'particle' && word.trim() === '地') return null;
  // אֵת (marcador de objeto direto) é preposição, não pronome — a raiz sem
  // niqqud את colide com o pronome אתּ/את, e a etiqueta do verbete não deve
  // sobrepor a distinção pontuada.
  if (lang === 'heb' && /^א[ֵֶ]ת$/.test(word.normalize('NFC'))) return 'preposition';
  // Grego com marcas explícitas: match canônico exato (εἷς → numeral, ὁ → artigo,
  // μή → partícula) vence etiqueta corrompida do verbete.
  if (lang === 'grc' && hasDistinctiveMarks('grc', word)) {
    const canon = canonicalSurfaceKey('grc', word);
    if (canon) {
      for (const klass of ORDEM_CLASSES) {
        if (!tabelaGrcExact(klass).has(canon)) continue;
        return klass === 'conjunction' && fromTag === 'adverb' ? null : klass;
      }
    }
  }
  const daLista = closedClassOf(lang, word);
  // alors, luego, οὕτως, 또한: a tabela de conjunções também ensina advérbios de ligação.
  if (daLista === 'conjunction' && fromTag === 'adverb') return null;
  if (daLista === 'numeral' && fromTag === 'adjective' && ORDINAL_ADJETIVO.has(lang)) return null;
  if (daLista === 'pronoun' && fromTag === 'determiner') return fromTag;
  if (daLista) {
    // Se o verbete ou o usuário escolheu explicitamente uma classe fechada e a
    // palavra também pertence a essa classe (ex.: "for" = conjunção/preposição,
    // "uno" = pronome/numeral, "segundo" = preposição), respeita fromTag.
    if (fromTag && isClosedClass(fromTag) && fromTag !== daLista) {
      const forma = normalizar(word.replace(/^\{|\}$/g, ''), lang);
      if (tabela(lang, fromTag).has(forma) || daLista === 'numeral') {
        return fromTag;
      }
    }
    return daLista;
  }
  // A etiqueta entra quando a palavra não está na lista. A lista de artigos é
  // completa: DET fora dela (all, todo, chaque) é pronome.
  if (fromTag === 'article' && DETERMINER_LANGS.has(lang)) return 'determiner';
  if (fromTag === 'article' && lang !== 'ar' && lang !== 'heb') return lang === 'grc' ? null : 'pronoun';
  if (fromTag && isClosedClass(fromTag)) return fromTag;
  return null;
};
