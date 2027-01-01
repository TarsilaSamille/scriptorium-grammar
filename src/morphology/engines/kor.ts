// Motor de coreano (offline-first, leve).
//
// O coreano é aglutinante sem flexão: a raiz não muda, e o que vem colado é que
// diz o caso, o tempo, a voz e a negação. Por isso "a gramática" de uma palavra
// aqui é a leitura romanizada, a contagem de sílabas (que decide a polidez) e o
// que a palavra faz numa frase — não um paradigma declinado como no latim.
//
// Mesmo desenho do motor chinês (zho.ts): nomes próprios frequentes com
// significado, e para o resto a decomposição em blocos (raiz + sufixos),
// usando o mesmo romanizador que a tela bilíngue já usa.

import { semProto } from '../semProto';
import KO_PUNCTUAL_JSON from '../../../tabelas/ko/palavras-fixas.json';
import KO_LEXICON_JSON from '../../../tabelas/ko/palavras-indivisiveis.json';
import KO_SURFACE_FORMS_JSON from '../../../tabelas/ko/formas-da-palavra.json';
import KO_ADJ_JSON from '../../../tabelas/ko/adjetivos.json';
import KO_COPULA_JSON from '../../../tabelas/ko/copula-honorifica.json';
import KO_VERBS_WITH_PARADIGM_JSON from '../../../tabelas/ko/verbos-com-paradigma.json';
import KOREAN_KIND_LABEL_JSON from '../../../tabelas/ko/rotulos.json';
import DESINENCIAS_JSON from '../../../tabelas/ko/desinencias.json';
import IRREGULARES_JSON from '../../../tabelas/ko/formas-verbais.json';
import PARTICULAS_JSON from '../../../tabelas/ko/particulas.json';
import KO_PROPER_JSON from '../../../tabelas/ko/nomes-proprios.json';
import KO_EXISTENTIAL_SURFACES_JSON from '../../../tabelas/ko/formas-existenciais.json';
import KO_IRREG_RAIZES_JSON from '../../../tabelas/ko/irregulares-raizes.json';
import KO_ADVERBS_JSON from '../../../tabelas/ko/adverbios.json';
import KO_DICT_LEMMA_JSON from '../../../tabelas/ko/lemas-dicionario.json';
import KO_DESINENCIAS_KRV_JSON from '../../../tabelas/ko/desinencias-krv.json';
import KO_NOMES_PARTICULAS_JSON from '../../../tabelas/ko/nomes-com-particulas.json';
import { transliterateKorean } from '../../utils';
import { table, type MorphTable } from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type KoreanKind =
  | 'word'
  | 'noun'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'proper'
  | 'verb'
  | 'particle'
  | 'unknown';

export interface KoreanAnalysis {
  lemma: string;
  kind: KoreanKind;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlKo = (lemma: string): string => wiktionaryUrl(lemma, 'Korean');

export const KOREAN_KIND_LABEL: Record<KoreanKind, string> = semProto(KOREAN_KIND_LABEL_JSON) as unknown as Record<KoreanKind, string>;

const isHangul = (ch: string) => /[가-힣ᄀ-ᇿ㄰-㆏]/.test(ch);
const isPunct = (ch: string) => /[\s.,!?¿¡'"“”‘’()[\]:;·…—-]/.test(ch);

/**
 * Cada bloco de hangul já é uma sílaba na escrita: 가나 são duas sílabas, ga e na.
 * Romanizar bloco a bloco é então exato, e é o que interessa aqui — a vogal final
 * da sílaba é o que faz o verbo ter voz baixa (아까우) ou aberta (가요).
 */
const romanizaPorBloco = (word: string): { bloco: string; leitura: string }[] =>
  Array.from(word)
    .filter(isHangul)
    .map((b) => ({ bloco: b, leitura: transliterateKorean(b) }));

/**
 * Desinências verbais do coreano, **da mais longa para a mais curta**: a busca
 * é por sufixo, e `습니다` casa dentro de `었습니다` — se `습니다` vier primeiro,
 * a raiz sai `읽었`, que ainda carrega o passado, e o aluno vê um verbo cuja raiz
 * não existe. Só entram aqui desinências verbais: partículas como 에 ou 은 são
 * sintaxe, não flexão, e ficam na lista de partículas.
 *
 * O que o quadro precisa mostrar é a polaridade da voz (받침) e o tempo — é o
 * que o aluno precisa prever para montar a frase.
 */
const DESINENCIAS: { sufixo: string; papel: string }[] = DESINENCIAS_JSON as unknown as { sufixo: string; papel: string }[];

/**
 * Formas que a regra não alcança. O passado narrativo de 하다 é irregular (했다,
 * sem sujeito explícito), e o mesmo acontece com o verbo ser. Numa busca por
 * sufixo, `했다` casaria com a desinência `다` e devolveria a raiz `했` — que
 * não é raiz de nada. Estas formas são mapeadas explicitamente: forma → lema.
 */
const IRREGULARES: Record<string, string> = semProto(IRREGULARES_JSON) as unknown as Record<string, string>;
// Partículas que funcionam como palavra inteira (clássicos da KRV). Ordenadas
// na consulta por comprimento decrescente, então partículas longas (예: 으로)
// vencem sobre curtas (예: 로).
//
// KO-SYS-04: substantivos posicionais (안, 밖, 위, 아래, …) e verbos (하다,
// 되da) foram REMOVIDOS deste mapa — eles são substantivos/verbos reais, não
// partículas, e partículas coreanas nunca ocorrem isoladas.
// KO-SYS-05: partículas essenciais da KRV adicionadas (의, 께서, 으로, …).
const PARTICULAS: Record<string, string> = semProto(PARTICULAS_JSON) as unknown as Record<string, string>;

// Nomes próprios frequentes (KJV em coreano): forma → [romanização, significado].
const KO_PROPER: Record<string, [string, string]> = semProto(KO_PROPER_JSON) as unknown as Record<string, [string, string]>;

/** Partículas que aparecem como palavra solta. */
const soParticula = (word: string): string | undefined => PARTICULAS[word];

/** Conjugação regular colada na raiz (coreano não muda a raiz). */
const KO_IRREG_RAIZES = semProto(KO_IRREG_RAIZES_JSON);
/** Raízes ㄷ e ㅅ que são irregulares (as demais com ㄷ/ㅅ conjugam regular: 받다, 웃다). */
const KO_IRREG_D = new Set<string>(KO_IRREG_RAIZES.d);
const KO_IRREG_S = new Set<string>(KO_IRREG_RAIZES.s);
/** Em 르, quase tudo dobra o ㄹ (불러); estes poucos só perdem o ㅡ (따라). */
const KO_REU_REGULAR = new Set<string>(KO_IRREG_RAIZES.reuRegular);
/** Em 르 com -러 a mais: 푸르다 → 푸르러; 이르다 “chegar” → 이르러. */
const KO_REU_REO = new Set<string>(KO_IRREG_RAIZES.reuReo);
/** Mesma escrita, dois verbos: 묻다 “perguntar” (물어) e “enterrar” (묻어). */
const KO_HOMOGRAFOS = KO_IRREG_RAIZES.homografos as Record<string, { irregular: string; outro: string }>;
/** Adjetivos com ㅂ regular; verbos com ㅂ irregular. */
const KO_B_REGULAR_ADJ = new Set<string>(KO_IRREG_RAIZES.bRegularAdj);
const KO_B_IRREG_VERB = new Set<string>(KO_IRREG_RAIZES.bIrregVerb);

/**
 * Formas da raiz irregular antes de vogal: polido (sem 요), passado (sem 다),
 * nominalização e tema do honorífico (-시-). null quando a raiz é regular.
 */
export function irregularCoreano(
  raiz: string,
  adjetivo: boolean,
): { polido: string; passado: string; nominal: string; temaHon: string } | null {
  const last = Array.from(raiz).at(-1) ?? '';
  const code = last.charCodeAt(0) - 44032;
  if (code < 0 || code > 11171) return null;
  const coda = code % 28;
  const semCoda = raiz.slice(0, -1) + String.fromCharCode(44032 + code - coda);
  const vogal = Math.floor((code % 588) / 28);
  const clara = vogal === 0 || vogal === 8;
  if (coda === 17) {
    const irregular = adjetivo ? !KO_B_REGULAR_ADJ.has(raiz) : KO_B_IRREG_VERB.has(raiz);
    if (!irregular) return null;
    const wa = raiz === '돕' || raiz === '곱';
    return {
      polido: `${semCoda}${wa ? '와' : '워'}`,
      passado: `${semCoda}${wa ? '왔' : '웠'}`,
      nominal: `${semCoda}움`,
      temaHon: `${semCoda}우`,
    };
  }
  if (coda === 7 && KO_IRREG_D.has(raiz)) {
    const comL = raiz.slice(0, -1) + String.fromCharCode(44032 + code - coda + 8);
    return {
      polido: `${comL}${clara ? '아' : '어'}`,
      passado: `${comL}${clara ? '았' : '었'}`,
      nominal: `${comL}음`,
      temaHon: `${comL}으`,
    };
  }
  if (coda === 19 && KO_IRREG_S.has(raiz)) {
    return {
      polido: `${semCoda}${clara ? '아' : '어'}`,
      passado: `${semCoda}${clara ? '았' : '었'}`,
      nominal: `${semCoda}음`,
      temaHon: `${semCoda}으`,
    };
  }
  if (last === '르' && adjetivo && KO_REU_REO.has(raiz)) {
    return { polido: `${raiz}러`, passado: `${raiz}렀`, nominal: `${raiz.slice(0, -1)}름`, temaHon: raiz };
  }
  if (last === '르' && raiz.length >= 2 && !KO_REU_REGULAR.has(raiz)) {
    const prev = raiz.charAt(raiz.length - 2);
    const prevCode = prev.charCodeAt(0) - 44032;
    if (prevCode >= 0 && prevCode <= 11171 && prevCode % 28 === 0) {
      const prevVowel = Math.floor((prevCode % 588) / 28);
      const prevClara = prevVowel === 0 || prevVowel === 8;
      const prevComL = raiz.slice(0, -2) + String.fromCharCode(44032 + prevCode + 8);
      return {
        polido: `${prevComL}${prevClara ? '라' : '러'}`,
        passado: `${prevComL}${prevClara ? '랐' : '렀'}`,
        nominal: `${raiz.slice(0, -1)}름`,
        temaHon: raiz,
      };
    }
  }
  const KO_IRREG_H = new Set(['그렇', '이렇', '저렇', '어떻', '노랗', '빨갛', '파랗', '하얗', '까맣']);
  if (adjetivo && coda === 27 && KO_IRREG_H.has(raiz)) {
    const ini = Math.floor(code / 588);
    const ae = String.fromCharCode(44032 + ini * 588 + 1 * 28);
    const aet = String.fromCharCode(44032 + ini * 588 + 1 * 28 + 20);
    const pre = raiz.slice(0, -1);
    return {
      polido: `${pre}${ae}`,
      passado: `${pre}${aet}`,
      nominal: `${semCoda}ㅁ`.replace(/러ㅁ$/, '럼').replace(/떠ㅁ$/, '떰'),
      temaHon: semCoda,
    };
  }
  return null;
}

let IRR_INDEX: Array<[string, string]> | null = null;
/** Lema de uma forma flexionada de verbo/adjetivo irregular conhecido, ou null. */
export function lemaIrregularCoreano(word: string): string | null {
  if (!IRR_INDEX) {
    const adjs = new Set<string>(KO_ADJ_JSON);
    const lemas = new Set<string>([...KO_ADJ_JSON, ...KO_VERBS_WITH_PARADIGM_JSON]);
    const idx: Array<[string, string]> = [];
    for (const lema of lemas) {
      const raiz = lema.slice(0, -1);
      const irr = irregularCoreano(raiz, adjs.has(lema));
      if (!irr) continue;
      // temas que só existem na forma irregular: 들어/들었/들으, 아름다워/아름다웠/아름다우, 불러/불렀
      const temas = raiz.endsWith('르')
        ? [irr.polido, irr.passado]
        : [irr.polido, irr.passado, irr.temaHon, irr.nominal];
      for (const t of new Set(temas)) idx.push([t, lema]);
      // adnominal: ㅂ → -운 (아름다운), ㄷ/ㅅ → -은 (들은, 지은)
      const ultimo = irr.temaHon.at(-1)!;
      if (ultimo === '우') idx.push([`${irr.temaHon.slice(0, -1)}운`, lema]);
    }
    idx.sort((a, b) => b[0].length - a[0].length);
    IRR_INDEX = idx;
  }
  // 나아가다 e 나아오다 são verbos próprios (avançar, aproximar-se), não formas de 낫다.
  if (/^나아[가오와왔갔]/.test(word)) return null;
  // ERR-1235: conjunções lexicalizadas derivadas de 그렇다 não devem ser mapeadas ao verbo/adjetivo.
  if (new Set(['그러므로', '그러니까', '그러나', '그런데', '그러면', '그러니', '그러기에', '그럼']).has(word)) return null;
  for (const [tema, lema] of IRR_INDEX) if (word.startsWith(tema)) return lema;
  return null;
}

// ERR-563: formas adnominais e o imperativo bíblico, para a forma pesquisada
// (믿는, 아름다운, 들으라) ter célula e destaque na tabela.
function comBatchim(silaba: string, jong: number): string {
  const c = silaba.charCodeAt(0) - 0xac00;
  return String.fromCharCode(0xac00 + c - (c % 28) + jong);
}
function atributivoVerbo(raiz: string): string {
  const ult = raiz.at(-1)!;
  const c = ult.charCodeAt(0) - 0xac00;
  if (c % 28 === 8) return `${raiz.slice(0, -1)}${comBatchim(ult, 0)}는`; // 살다 → 사는
  return `${raiz}는`;
}
function atributivoAdjetivo(raiz: string, temaHon: string): string {
  if (temaHon.endsWith('으')) return `${temaHon.slice(0, -1)}은`; // 작다 → 작은
  const ult = raiz.at(-1)!;
  const c = ult.charCodeAt(0) - 0xac00;
  if (c % 28 === 8) return `${raiz.slice(0, -1)}${comBatchim(ult, 4)}`; // 길다 → 긴
  const t = temaHon || raiz;
  return `${t.slice(0, -1)}${comBatchim(t.at(-1)!, 4)}`; // 크다 → 큰, 아름다우 → 아름다운
}

function conjugacaoCoreana(raiz: string, adjetivo: boolean, leitura?: 'irregular' | 'outro'): MorphTable {
  // Verbos/adjetivos em -하다 contraem 하 + desinência: 창조하+어요 → 창조해요,
  // 창조하+았다 → 창조했다, 창조하+음 → 창조함. A raiz "creativa" é 창조.
  const h = raiz.endsWith('하');
  const base = h ? raiz.slice(0, -1) : raiz;
  const last = Array.from(raiz).at(-1) ?? '';
  const code = last.charCodeAt(0) - 44032;
  const vowel = code >= 0 && code <= 11171 ? Math.floor((code % 588) / 28) : -1;
  const brightVowel = vowel === 0 || vowel === 8;
  const hasCoda = code >= 0 && code <= 11171 && code % 28 !== 0;
  const replaceLastSyllable = (targetVowel: number, final = 0) => {
    const initial = Math.floor(code / 588);
    return (
      raiz.slice(0, -1) +
      String.fromCharCode(44032 + initial * 588 + targetVowel * 28 + final)
    );
  };
  const appendFinalSsieut = (targetVowel: number) => replaceLastSyllable(targetVowel, 20);
  const prevCode = raiz.length > 1 ? raiz.charCodeAt(raiz.length - 2) - 44032 : -1;
  const prevVowel = prevCode >= 0 && prevCode <= 11171 ? Math.floor((prevCode % 588) / 28) : -1;
  const vogalSemEu = prevVowel === 0 || prevVowel === 8 ? 0 : 4;
  // ㅣ + 어 → ㅕ (여기다 → 여겨요), ㅐ + 어 → ㅐ (보내다 → 보내요), ㅚ + 어 → ㅙ (되다 → 돼요).
  const contrai = hasCoda ? null : vowel === 20 && (raiz.length > 1 || raiz === '치' || raiz === '지') ? 6 : vowel === 1 ? 1 : vowel === 11 ? 10 : null;
  let polido: string;
  if (h) {
    polido = `${base}해요`;
  } else if (hasCoda) {
    polido = `${raiz}${brightVowel ? '아요' : '어요'}`;
  } else if (vowel === 0 || vowel === 4) {
    polido = `${raiz}요`;
  } else if (vowel === 8) {
    polido = `${replaceLastSyllable(9)}요`;
  } else if (vowel === 13) {
    polido = `${replaceLastSyllable(14)}요`;
  } else if (vowel === 18) {
    // ㅡ cai antes de -어/-아: 크다 → 커요, 아프다 → 아파요.
    polido = `${replaceLastSyllable(vogalSemEu)}요`;
  } else if (contrai !== null) {
    polido = `${replaceLastSyllable(contrai)}요`;
  } else {
    polido = `${raiz}${brightVowel ? '아요' : '어요'}`;
  }
  const passado = h
    ? `${base}했다`
    : hasCoda
      ? `${raiz}${brightVowel ? '았다' : '었다'}`
      : vowel === 18
        ? `${appendFinalSsieut(vogalSemEu)}다`
        : vowel === 8
        ? `${appendFinalSsieut(9)}다`
        : vowel === 13
          ? `${appendFinalSsieut(14)}다`
          : vowel === 0 || vowel === 4
            ? `${appendFinalSsieut(vowel)}다`
            : contrai !== null
            ? `${appendFinalSsieut(contrai)}다`
            : `${raiz}${brightVowel ? '았다' : '었다'}`;
  // Tema terminado em vogal leva só ㅁ (보 → 봄, 가 → 감); em ㄹ, -ㅁ funde em ㄻ (알 → 앎, 살 → 삶); com outro 받침, -음 (먹음).
  const lastCode = raiz.charCodeAt(raiz.length - 1) - 0xac00;
  const openSyl = lastCode >= 0 && lastCode <= 11171 && lastCode % 28 === 0;
  const isRieul = lastCode >= 0 && lastCode <= 11171 && lastCode % 28 === 8;
  const nominal = h
    ? `${base}함`
    : openSyl
      ? `${raiz.slice(0, -1)}${String.fromCharCode(0xac00 + lastCode + 16)}`
      : isRieul
        ? `${raiz.slice(0, -1)}${String.fromCharCode(0xac00 + lastCode + 2)}`
        : `${raiz}음`;
  // ERR-284 (reteste 25/12): honorífico -시- (주시다, 주셨으니, 크신), comum
  // na Bíblia coreana (KRV) quando o sujeito é Deus.
  const temaHon = h
    ? `${base}하`
    : hasCoda && code % 28 === 8
      ? raiz.slice(0, -1) + String.fromCharCode(44032 + Math.floor(code / 28) * 28)
      : hasCoda
        ? `${raiz}으`
        : raiz;
  // ERR-318/379: irregulares ㅂ (아름답다 → 아름다워요), ㄷ (듣다 → 들어요) e
  // ㅅ (짓다 → 지어요). A raiz muda só antes de desinência que começa por vogal.
  const irr =
    leitura === 'outro'
      ? raiz.endsWith('르')
        ? { polido: `${raiz}러`, passado: `${raiz}렀`, nominal: `${raiz.slice(0, -1)}름`, temaHon: raiz }
        : null
      : irregularCoreano(raiz, adjetivo);
  const sentido = leitura ? ` (${KO_HOMOGRAFOS[raiz][leitura]})` : '';
  if (irr) {
    polido = `${irr.polido}요`;
  }
  const passadoFinal = irr ? `${irr.passado}다` : passado;
  const nominalFinal = irr ? irr.nominal : nominal;
  const temaHonFinal = irr ? irr.temaHon : temaHon;
  const honorificas: string[][] = [
    ['honorífico (presente)', `${temaHonFinal}시다`],
    ['honorífico (passado)', `${temaHonFinal}셨다`],
    ['honorífico conectivo (“pois…”)', `${temaHonFinal}시니`],
    ['honorífico conectivo bíblico (-시사)', `${temaHonFinal}시사`],
    ['honorífico passado conectivo', `${temaHonFinal}셨으니`],
    ['honorífico atributivo (“que…”)', `${temaHonFinal}신`],
  ];
  // ERR-434: nível formal 합쇼체 (-ㅂ니다/-습니다), o da Bíblia coreana.
  const ultimo = raiz.charCodeAt(raiz.length - 1) - 0xac00;
  const formal = h
    ? `${base}합니다`
    : ultimo % 28 === 0
      ? `${raiz.slice(0, -1)}${String.fromCharCode(0xac00 + ultimo + 17)}니다`
      : ultimo % 28 === 8
        ? `${raiz.slice(0, -1)}${String.fromCharCode(0xac00 + ultimo - 8 + 17)}니다`
        : `${raiz}습니다`;
  const formais: string[][] = [
    ['formal (합쇼체)', formal],
    ['passado formal', `${passadoFinal.replace(/다$/, '')}습니다`],
    ['honorífico formal', `${temaHonFinal}십니다`],
  ];
  return table(
    `Conjugação — ${raiz}다${sentido}`,
    ['tempo / modo', 'forma'],
    [
      ['presente (dicionário)', `${raiz}다`],
      ['presente polido', polido],
      // ERR-625: forma conectiva -아/-어 (불러, 걸어, 써), muito comum no texto.
      ['conectivo (-아/-어)', polido.replace(/요$/, '')],
      ...formais,
      ['passado', passadoFinal],
      ['futuro', `${raiz}겠다`],
      ['negativo', `${raiz}지 않다`],
      ...(adjetivo
        ? ([['advérbio', h ? `${base}하게` : `${raiz}게`], ['nominalização', nominalFinal], ['atributivo (-ㄴ/-은: “que é …”)', atributivoAdjetivo(raiz, temaHonFinal)]] as string[][])
        : ([['gerúndio', `${raiz}고`], ['nominalização', nominalFinal], ['atributivo presente (-는: “que …”)', atributivoVerbo(raiz)], ['imperativo bíblico (-라/-으라)', (raiz.charCodeAt(raiz.length - 1) - 0xac00) % 28 === 8 ? `${raiz}라` : `${temaHonFinal}라`]] as string[][])),
      ...honorificas,
    ],
    h
      ? `Em -하다, o 하 se contrai com a desinência: 해요, 했다, 함. O gerúndio ${base}하고 é verbal, não nominal.`
      : irr
        ? (Array.from(raiz).at(-1)!.charCodeAt(0) - 44032) % 28 === 17
          ? `Raiz irregular em ㅂ (ㅂ→우/오): antes de vogal, o ㅂ muda para 우 (ou 오 em 돕다/곱다): ${raiz}다 → ${irr.polido}요, ${irr.passado}다; antes de consoante fica igual (${raiz}고, ${raiz}지).`
          : raiz.endsWith('르') && irr.polido.startsWith(raiz)
            ? `Raiz irregular em 르 com -러: antes de -아/-어 entra 러 (${raiz}다 → ${irr.polido}요, ${irr.passado}다).`
          : raiz.endsWith('르')
            ? `Raiz irregular em 르 (르→ㄹㄹ): antes de -아/-어, o ㅡ cai e um ㄹ se dobra na sílaba anterior (${raiz}다 → ${irr.polido}요, ${irr.passado}다); antes de consoante fica igual (${raiz}고, ${raiz}지).`
            : (Array.from(raiz).at(-1)!.charCodeAt(0) - 44032) % 28 === 27
              ? `Adjetivo irregular em ㅎ: o ㅎ cai antes de -(으)ㄴ e -아/-어 funde-se em -애/-에 (${raiz}다 → ${irr.polido}요, ${irr.passado}다, ${atributivoAdjetivo(raiz, temaHonFinal)}).`
              : `Raiz irregular: antes de vogal, ${raiz} vira ${irr.temaHon.replace(/[으우]$/, '') || irr.temaHon} (${irr.polido}요, ${irr.passado}다); antes de consoante fica igual (${raiz}고, ${raiz}지).`
        : isRieul
          ? `Raiz terminada em ㄹ: o ㄹ cai antes de ㄴ/ㅂ/ㅅ (ex.: ${atributivoVerbo(raiz)}, ${formal}, ${temaHonFinal}시다) e funde com -ㅁ na nominalização (${nominalFinal}).`
          : (raiz.charCodeAt(raiz.length - 1) - 0xac00) % 28 === 0 && Math.floor((raiz.charCodeAt(raiz.length - 1) - 0xac00) / 28) % 21 === 18
          ? `Irregular em ㅡ: antes de -아/-어, o ㅡ da raiz cai (${raiz}다 → ${polido}, ${passadoFinal}); antes de consoante fica igual (${raiz}고, ${raiz}지).`
          : (raiz.charCodeAt(raiz.length - 1) - 0xac00) % 28 === 0
          ? `Quando a raiz termina em vogal, essa vogal se funde com a da desinência (${raiz} + 아요/어요 vira uma sílaba só no polido e no passado); antes de consoante, fica igual (${raiz}고, ${raiz}지).`
          : 'O coreano conjuga colando a desinência na raiz: depois de consoante final, a desinência começa por 아/어 (먹어요) ou 으 (먹으니).',
    adjetivo ? 'Adjetivo' : 'Verbo',
  );
}

const KO_EXISTENTIAL_SURFACES: Record<string, '있다' | '없다'> = semProto(KO_EXISTENTIAL_SURFACES_JSON) as unknown as Record<string, '있다' | '없다'>;

function existencialAnalysis(word: string, lemma: '있다' | '없다'): KoreanAnalysis {
  const isPositive = lemma === '있다';
  return {
    lemma,
    kind: 'verb',
    gloss: isPositive ? 'estar; existir; ter' : 'não existir; não haver; não ter',
    tables: [
      table(
        `Existência — ${lemma}`,
        ['tempo / modo', 'afirmativo', 'leitura', 'negativo', 'leitura'],
        [
          ['forma de dicionário', '있다', 'itda', '없다', 'eopda'],
          ['presente polido', '있어요', 'isseoyo', '없어요', 'eopseoyo'],
          ['passado', '있었다', 'isseotda', '없었다', 'eopseotda'],
          ['futuro / conjectura', '있겠다', 'itgetda', '없겠다', 'eopgetda'],
          ['formal (합쇼체)', '있습니다', 'itseumnida', '없습니다', 'eopseumnida'],
          ['passado formal', '있었습니다', 'isseotseumnida', '없었습니다', 'eopseotseumnida'],
          ['negação analítica', '있지 않다', 'itji anta', '—', '—'],
          ['honorífico (estar, pessoa)', '계시다', 'gyesida', '안 계시다', 'an gyesida'],
          ['honorífico formal', '계십니다', 'gyesimnida', '안 계십니다', 'an gyesimnida'],
        ],
        '있다 e 없다 formam o par lexical existir/não existir. Para negar 있다, 없다 é a forma usual; 있다 + 지 않다 também é possível. Quando o sujeito é uma pessoa respeitada (Deus), “estar” vira 계시다 (supletivo honorífico); “ter” continua 있으시다.',
        'Verbo',
      ),
    ],
    notes: [
      `${word}: verbo de existência${isPositive ? '' : ' negativo'}.`,
      '있다 = existir/estar/ter; 없다 = não existir/não haver/não ter.',
    ],
  };
}

const KO_COPULA_NOUNS = new Set<string>(KO_COPULA_JSON);
const KO_COPULA_ENDINGS: Record<string, string> = {
  시니라: 'declarativo bíblico (“é”)',
  시니이다: 'declarativo solene (“és/é”)',
  시니: 'conectivo (“é …, e/pois”)',
  시라: 'declarativo bíblico (“é”)',
  시요: 'enumerativo (“é …, e”)',
  시로다: 'exclamativo (“é mesmo …!”)',
  시도다: 'exclamativo (“é mesmo …!”)',
  시로소이다: 'declarativo solene (“é”)',
};

/**
 * ERR-245 (reteste 24/12): 목자시니 é o substantivo 목자 + cópula honorífica
 * -시니 (이다 com -시-). O fatiamento verbal inventava o verbo *목자다.
 */
function copulaHonorifica(word: string): KoreanAnalysis | null {
  for (const [fim, papel] of Object.entries(KO_COPULA_ENDINGS)) {
    if (!word.endsWith(fim)) continue;
    let nome = word.slice(0, -fim.length);
    let comI = false;
    if (nome.endsWith('이') && KO_COPULA_NOUNS.has(nome.slice(0, -1))) {
      nome = nome.slice(0, -1);
      comI = true;
    }
    if (!KO_COPULA_NOUNS.has(nome)) continue;
    const cop = `${comI ? '이' : ''}${fim}`;
    return {
      lemma: nome,
      kind: 'noun',
      tables: [
        table(
          `Substantivo + cópula — ${word}`,
          ['parte', 'forma', 'papel'],
          [
            ['substantivo', nome, 'não flexiona'],
            ['cópula honorífica', cop, `이다 + -시- (honorífico) · ${papel}`],
            ['forma no texto', word, ''],
          ],
          'A cópula 이다 (“ser”) cola no substantivo; depois de vogal o 이 cai (목자시니), depois de consoante fica (반석이시라).',
          // ERR-284 (reteste 24/12): a seção aparecia como "noun" no índice.
          'Substantivo',
        ),
      ],
      notes: [
        `Decomposição: ${nome} + ${cop} (cópula honorífica ${papel}).`,
        'O coreano não flexiona o substantivo: “ser” vem da cópula 이다 colada a ele.',
      ],
    };
  }
  return null;
}

function analyzeKoreanWordBase(input: string, opts?: { posHint?: string | null }): KoreanAnalysis | null {
  const word = (input || '').trim();
  if (!word) return null;
  const blocos = Array.from(word).filter((ch) => !isPunct(ch));
  if (!blocos.length) return null;

  const hangul = blocos.filter(isHangul);
  const romanizacao = hangul.length ? transliterateKorean(hangul.join('')) : '';

  const proper = KO_PROPER[word];
  if (proper) {
    const [leitura, gloss] = proper;
    return {
      lemma: word,
      kind: 'proper',
      gloss,
      tables: [
        table(
          `Nome próprio — ${word}`,
          ['campo', 'valor'],
          [
            ['leitura', leitura],
            ['significado', gloss],
            ['flexão', 'invariável (coreano não flexiona)'],
          ],
          'Nome próprio romanizado: sem gênero, número ou caso.',
          'Nome próprio',
        ),
        table(
          `Partículas — ${word}`,
          ['função', 'forma'],
          (() => {
            const b = temBatchim(word);
            return [
              ['sujeito (이/가)', `${word}${b ? '이' : '가'}`],
              ['tópico (은/는)', `${word}${b ? '은' : '는'}`],
              ['objeto (을/를)', `${word}${b ? '을' : '를'}`],
              ['dativo honorífico (께)', `${word}께`],
              ['posse (의)', `${word}의`],
            ];
          })(),
          'Em coreano, nomes próprios não flexionam: as funções sintáticas vêm das partículas pospostas (이/은/을 após consoante final; 가/는/를 após vogal).',
          'Partículas',
        ),
      ],
      notes: ['O coreano não flexiona — o que muda é a partícula que vem depois.'],
    };
  }

  if (!hangul.length) {
    return { lemma: word, kind: 'unknown', tables: [], notes: ['Sem hangul para analisar.'] };
  }

  const copula = copulaHonorifica(word);
  if (copula) return copula;

  const existentialLemma = KO_EXISTENTIAL_SURFACES[word];
  if (existentialLemma) return existencialAnalysis(word, existentialLemma);

  // ERR-150: futuro/conjectura bíblico 되리라 → 되다.
  if (word === '되리라') {
    const base = analyzeKoreanWord('되다', { posHint: 'verb' });
    if (base) {
      return {
        ...base,
        notes: ['“되리라” é forma bíblica futura/conjectural (-리라) de 되다.', ...(base.notes ?? [])],
      };
    }
  }

  // 이다 é cópula, não partícula de caso — 이/가 marca o sujeito.
  if (word === '이다' || /^(입니다|이라|이리라|이시니라|이심을|이로소이다)$/.test(word)) {
    const conjugacao = table(
      'Conjugação — 이다',
      ['tempo / modo', 'forma', 'leitura'],
      [
        ['presente (dicionário)', '이다', 'ida'],
        ['presente formal', '입니다', 'imnida'],
        ['passado', '이었다', 'ieotda'],
        ['futuro / conjectura', '이리라', 'irira'],
        ['negativo', '아니다', 'anida'],
        ['honorífico bíblico', '이시니라', 'isinira'],
        ['nominalização', '이심', 'isim'],
        ['declarativo bíblico', '이로소이다', 'irosoida'],
      ],
      '이다 liga sujeito e predicado ("하나님은 빛이시라"); não é partícula — 이/가 marca o sujeito. Os valores da tabela incluem romanização revista.',
      'Verbo',
    );
    return {
      lemma: '이다',
      kind: 'verb',
      gloss: 'ser (cópula)',
      tables: [conjugacao],
      notes: [
        word === '이다'
          ? '이다 (ida) é a cópula "ser": liga o sujeito ao predicado; não confundir com a partícula de sujeito 이/가.'
          : `Forma flexionada de 이다 (${word}). A cópula liga sujeito e predicado; 이/가 é a partícula de sujeito.`,
      ],
    };
  }

  // KO-SYS-04 / casos pontuais: análise verbal, adjetival, de advérbio e de
  // partículas isoladas ANTES do fatiamento genérico, para que '작은', '있는',
  // '이', '와' etc. não sejam lidos como Nome + partícula ou partícula solta.
  const KO_PUNCTUAL: Record<
    string,
    { lemma: string; kind: KoreanKind; gloss?: string; papel?: string }
  > = semProto(KO_PUNCTUAL_JSON) as unknown as Record<
    string,
    { lemma: string; kind: KoreanKind; gloss?: string; papel?: string }
  >;
  const exc = KO_PUNCTUAL[word];
  if (exc) {
    const extraNotes: string[] = [];
    if (word === '가지' && exc.kind === 'noun') {
      extraNotes.push('Homônimo verbal: 가지 também pode ser 가다 (“ir”) + -지 (conector negativo/enfático).');
    }
    if (word === '하시다') {
      extraNotes.push('Segmentação: 하- (raiz de 하다) + -시- (honorífico) + -다 (dicionário).');
    }
    const kindLabelPt: Record<string, string> = {
      proper: 'Nome próprio',
      adverb: 'Advérbio',
      particle: 'Partícula',
      verb: 'Verbo',
      adjective: 'Adjetivo',
      noun: 'Substantivo',
    };
    const labelPt = kindLabelPt[exc.kind] ?? 'Substantivo';
    return {
      lemma: exc.lemma,
      kind: exc.kind,
      gloss: exc.gloss,
      tables: [
        table(
          `${labelPt} — ${word}`,
          ['forma', 'lema', 'papel'],
          word === '하시다'
            ? [
                ['하-', '하다', 'raiz verbal'],
                ['-시-', '-시-', 'marcador honorífico'],
                ['-다', '-다', 'desinência de dicionário'],
              ]
            : [[word, exc.lemma, exc.papel ?? (exc.kind === 'proper' ? 'Nome próprio' : 'não flexiona')]],
          exc.papel ?? 'Forma conferida à mão.',
          labelPt,
        ),
      ],
      notes: [
        `${word} → lema ${exc.lemma} (${labelPt}); ${exc.gloss ?? ''}`,
        ...extraNotes,
        'O substantivo coreano não se flexiona: caso e papel vêm de partículas coladas.',
      ],
    };
  }

  // ERR-318/379: formas dos irregulares ㅂ/ㄷ/ㅅ/르 (아름다운, 들으시니, 지어, 불러) → lema.
  const irrLema = lemaIrregularCoreano(word);
  if (irrLema && irrLema !== word) {
    const adj = new Set<string>(KO_ADJ_JSON).has(irrLema);
    const analise = analyzeKoreanWord(irrLema, { posHint: adj ? 'adjective' : 'verb' });
    if (analise && analise.kind !== 'particle') {
      const raizIrr = irrLema.slice(0, -1);
      const lastCode = (Array.from(raizIrr).at(-1) ?? '').charCodeAt(0) - 44032;
      const regra =
        lastCode >= 0 && lastCode % 28 === 17
          ? 'ㅂ→우/오'
          : lastCode >= 0 && lastCode % 28 === 7
            ? 'ㄷ→ㄹ'
            : lastCode >= 0 && lastCode % 28 === 19
              ? 'ㅅ cai'
              : raizIrr.endsWith('르')
                ? '르→ㄹㄹ'
                : 'raiz irregular';
      const desinenciaNota = word.endsWith('운')
        ? ` (${regra} + adnominal -운: “que é …”)`
        : word.endsWith('은')
          ? ` (${regra} + adnominal -은: “que …”)`
          : word.endsWith('으라')
            ? ` (${regra} + imperativo -으라)`
            : ` (${regra}: muda antes de desinência que começa por vogal)`;
      return {
        ...analise,
        lemma: irrLema,
        notes: [
          `${word} → ${irrLema}${desinenciaNota}.`,
          ...(irrLema === '듣다' && (word === '들었다' || word === '들어')
            ? ['Homônimo: 들다 (“entrar; levantar; segurar”) também gera 들었다/들어 no passado/conectivo — confira o contexto.']
            : []),
          ...analise.notes,
        ],
      };
    }
  }

  // ERR-433: 보다 solto é o verbo “ver”; a partícula “do que” vem colada ao
  // nome (하나님보다), então a palavra isolada fica com o verbo e a nota.
  if (word === '보다' && !opts?.posHint) {
    const verbo = analyzeKoreanWord(word, { posHint: 'verb' });
    if (verbo && verbo.kind === 'verb') {
      return {
        ...verbo,
        gloss: verbo.gloss ?? 'ver; olhar',
        notes: [...verbo.notes, '보다 também é partícula comparativa (“do que”) quando vem colada a um nome: 하나님보다 “do que Deus”.'],
      };
    }
  }

  // Palavra solta que é partícula: mostrar a tabela toda, porque escolher a
  // partícula errada é o erro mais comum de quem está a começar.
  const part = soParticula(word);
  // 보다 = “ver” (verbo) ou “do que” (partícula): com POS verbal, é o verbo.
  if (part && !(opts?.posHint === 'verb' && word.endsWith('다') && word !== '하다')) {
    // PARTICULAS também serve de glossário para palavras cheias (하다, 있다,
    // 되다, 없다). Só as partículas de verdade recebem a classe "particle";
    // as outras continuam "Palavra (por bloco)", como no contrato Web×Mobile.
    const VERB_LIKE = new Set(['있다', '없다', '하다', '되다']);
    return {
      lemma: word,
      kind: VERB_LIKE.has(word) ? 'word' : 'particle',
      tables: [
        table(
          `Partícula — ${word}`,
          ['partícula', 'papel'],
          [[word, part]],
          'A escolha entre 을 e 를, entre 은 e 는 e entre 이 e 가 depende do último som da palavra anterior, não da partícula.',
          'Partícula',
        ),
      ],
      notes: [
        'A partícula se cola na palavra: o que vem antes nunca termina em espaço.',
        'A polaridade (은/는, 이/가, 을/를) segue o último som da palavra anterior.',
      ],
    };
  }
  const KO_ADVERBS: Record<string, string> = semProto(KO_ADVERBS_JSON) as unknown as Record<string, string>;
  if (KO_ADVERBS[word]) {
    return {
      lemma: word,
      kind: 'word',
      gloss: KO_ADVERBS[word],
      tables: [
        table(
          `Advérbio — ${word}`,
          ['bloco', 'romanização'],
          romanizaPorBloco(hangul.join('')).map((b) => [b.bloco, b.leitura]),
          'Advérbio invariável.',
          'Advérbio',
        ),
      ],
      notes: [`${word} (${romanizacao}): ${KO_ADVERBS[word]}.`],
    };
  }

  // ERR-227: desinências bíblicas (KRV) — 사랑하사 → 사랑하다, 이르시되 → 이르다, 말씀하시다 → 말씀하다.
  const KO_DESINENCIAS_KRV = [...(KO_DESINENCIAS_KRV_JSON as string[])].sort((a, b) => b.length - a.length);
  const krvPattern = KO_DESINENCIAS_KRV.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const krv = krvPattern ? word.match(new RegExp(`^(.+?)(${krvPattern})$`)) : null;
  if (krv && krv[1].length >= 1 && !KO_PROPER[krv[1]]) {
    const base = krv[2].startsWith('하') ? `${krv[1]}하다` : `${krv[1]}다`;
    const analise = analyzeKoreanWord(base, { posHint: 'verb' });
    if (analise && analise.kind !== 'particle') {
      const suf = krv[2].replace(/^하/, '');
      const isHon = /[시십셔셨]/.test(krv[2]);
      const segTable = table(
        `Blocos — ${word}`,
        ['parte', 'função'],
        [
          [base.slice(0, -1), `radical de ${base}`],
          [`-${suf}`, isHon ? 'desinência bíblica honorífica (-시-)' : 'desinência bíblica KRV'],
        ],
        'Segmentação da forma bíblica encontrada no texto.',
        'Blocos',
      );
      return {
        ...analise,
        lemma: base,
        kind: 'verb',
        tables: [...analise.tables, segTable],
        notes: [`${word} = ${base.slice(0, -1)} + -${suf} (${isHon ? 'com o -시- honorífico, usado quando o sujeito é Deus ou alguém respeitado' : 'desinência bíblica'}) → ${base}.`, ...analise.notes],
      };
    }
  }
  // ERR-284 (reteste 24/12): honoríficos KRV 주셨으니 (주다 + -시- + -었- +
  // -으니) e 크신 (크다 + -시- + -ㄴ adnominal) caíam só em blocos.
  const hon = word.match(/^(.+?)(셨으니|셨으매|셨나니|셨도다|셨으며|셨고|셨다|신)$/);
  const honBase = hon ? (hon[1] === '계' ? '계시다' : `${hon[1]}다`) : '';
  const honConhecido = (b: string) => new Set<string>(KO_ADJ_JSON).has(b) || /^(크다|주다|하다|계시다|오다|가다|보다|알다|살다|죽다|믿다|받다|사랑하다)$/.test(b);
  if (hon && hon[1].length >= 1 && !KO_PROPER[hon[1]] && (hon[2] !== '신' || honConhecido(honBase))) {
    const base = honBase;
    const analise = analyzeKoreanWord(base, { posHint: new Set<string>(KO_ADJ_JSON).has(base) ? 'adjective' : 'verb' });
    if (analise && analise.kind !== 'particle' && analise.kind !== 'proper') {
      const papel = hon[2] === '신' ? 'honorífico -시- + adnominal -ㄴ (“que é/que …”)' : 'honorífico -시- + passado -었-';
      return {
        ...analise,
        lemma: base,
        notes: [`${word} = ${base.slice(0, -1)} + -${hon[2]} (${papel}) → ${base}.`, ...analise.notes],
      };
    }
  }
  // ERR-227: -는 depois de consoante final é desinência adnominal do verbo
  // (믿는 = 믿다 + -는 “que crê”); o 는 de tópico só vem depois de vogal.
  if (word.length >= 2 && word.endsWith('는')) {
    const antes = word.charCodeAt(word.length - 2) - 0xac00;
    const temBatchim = antes >= 0 && antes < 11172 && antes % 28 !== 0;
    if (temBatchim && !KO_PROPER[word.slice(0, -1)]) {
      const base = `${word.slice(0, -1)}다`;
      const analise = analyzeKoreanWord(base, { posHint: 'verb' });
      if (analise && analise.kind !== 'particle') {
        return {
          ...analise,
          lemma: base,
          kind: 'verb',
          notes: [`${word} = ${base.slice(0, -1)} + -는 (desinência adnominal do presente: “que …”) → ${base}.`, ...analise.notes],
        };
      }
    }
  }
  // Nome + partícula no fim (학교에, 책을): é sintaxe, não flexão — mostrar a
  // divisão é mais útil que classificar como verbo.
  const KO_LEXICON = new Set<string>(KO_LEXICON_JSON);
  const KO_SURFACE_FORMS: Record<string, string[]> = semProto(KO_SURFACE_FORMS_JSON) as unknown as Record<string, string[]>;
  // Raízes do verbete que são só o tema: o lema exibido é a forma -다.
  const KO_DICT_LEMMA: Record<string, string> = semProto(KO_DICT_LEMMA_JSON) as unknown as Record<string, string>;
  if (KO_LEXICON.has(word)) {
    const forms = KO_SURFACE_FORMS[word] ?? [word];
    const lemma = KO_DICT_LEMMA[word] ?? word;
    const kind: KoreanKind =
      opts?.posHint === 'adjective' ? 'adjective' :
      opts?.posHint === 'verb' ? 'verb' :
      word === '푸르' ? 'adjective' : word === '인도' ? 'verb' : 'noun';
    // O verbete guarda só a raiz (푸르, 인도). Reanalisar a forma -다 traz a
    // conjugação para o índice, que antes mostrava apenas Formas e Blocos.
    const paradigm = KO_DICT_LEMMA[word] ? analyzeKoreanWord(lemma) : null;
    const conjugacao = paradigm?.tables.find((t) => t.caption.startsWith('Conjugação —'));
    return {
      lemma,
      kind,
      tables: [
        table(
          `Formas no texto — ${word}`,
          ['forma', 'papel'],
          forms.map((f) => [f, 'forma no texto']),
          'As formas flexionadas/derivadas são mantidas para a busca de ocorrências.',
          'Formas',
        ),
        ...(conjugacao ? [{ ...conjugacao, section: 'Conjugação' }] : []),
        table(
          `Blocos — ${word}`,
          ['bloco', 'romanização'],
          romanizaPorBloco(hangul.join('')).map((b) => [b.bloco, b.leitura]),
          'Cada bloco é uma sílaba.',
          'Blocos',
        ),
      ],
      notes: [
        `${word} (${transliterateKorean(word)}): ${
          kind === 'adjective' ? 'adjetivo' : kind === 'verb' ? 'verbo' : 'substantivo'
        }.`,
      ],
    };
  }
  // Verbos em -하다 (인도하다) caíam na porta de partícula: "하다" era lido
  // como "fazer" e a forma verbal ficava sem conjugação.
  // Forma bíblica honorífica: 인도하시는도다 → 인도하다.
  if (word.endsWith('하시는도다') && word.length > 5) {
    const base = `${word.slice(0, -5)}하다`;
    const analise = analyzeKoreanWord(base);
    if (analise)
      return {
        ...analise,
        notes: [`Forma flexionada de ${base}.`, ...analise.notes],
      };
  }
  // ERR-125: 보시기에 = 보다 + 시 (honorífico) + 기에 — o 에 final não é partícula de lugar.
  const sigie = word.match(/^(.+?)(?:시기에|기에)$/);
  if (sigie && sigie[1].length >= 1 && !KO_PROPER[sigie[1]]) {
    const base = `${sigie[1]}다`;
    const analise = analyzeKoreanWord(base, { posHint: 'verb' });
    if (analise)
      return {
        ...analise,
        lemma: base,
        kind: 'verb',
        notes: [`${word} = ${sigie[1]} + ${word.slice(sigie[1].length)} (honorífico -시- + -기에 “ao/porque”) → ${base}.`, ...analise.notes],
      };
  }
  // ERR-132: 영접하는/영접하신/영접하시는 (atributivo) → 영접하다.
  const haAttr = word.match(/^(.{2,})하(?:시는|신|는|던)$/);
  if (haAttr) {
    const base = `${haAttr[1]}하다`;
    const analise = analyzeKoreanWord(base);
    if (analise)
      return {
        ...analise,
        notes: [`Forma atributiva de ${base} (${word}).`, ...analise.notes],
      };
  }
  if ((word.endsWith('하고') || word.endsWith('하여')) && word.length >= 4) {
    const base = `${word.slice(0, -2)}하다`;
    const analise = analyzeKoreanWord(base);
    if (analise)
      return {
        ...analise,
        notes: [`Forma flexionada de ${base}.`, ...analise.notes],
      };
  }
  if (word === '서기') {
    const analise = analyzeKoreanWord('서다');
    if (analise) {
      return { ...analise, notes: ['Forma nominalizada (-기) de 서다.', ...analise.notes] };
    }
  }
  if (word === '악한' || word === '악하다') {
    const raiz = '악하';
    return {
      lemma: '악하다',
      kind: 'adjective',
      tables: [
        table(
          `Adjetivo — 악하다`,
          ['parte', 'forma', 'papel'],
          [
            ['forma no texto', word, word === '악한' ? 'atributivo (-ㄴ)' : 'dicionário'],
            ['raiz', raiz, 'tema adjetival'],
          ],
          'Adjetivos descritivos em -하다 formam o atributivo em -한 (악한 날 = dia mau).',
          'Adjetivo',
        ),
        conjugacaoCoreana(raiz, true),
      ],
      notes: ['악하다 (akada): adjetivo — "mau; maligno".'],
      gloss: 'mau; maligno',
    };
  }
  // X되다 é o verbo passivo de X하다 (기록되다 “ser escrito”), não nome + partícula.
  // 받되, 있으되, 이르시되: -(으)되 é terminação conectiva (“mas; embora”), não passivo.
  const antesDeDoe = word.slice(0, -2);
  const doeConectivo = word.endsWith('되다') && /^(받|찾|가|짓|지키|여짜오)$|으$|(?:^|[^게제중무표암])시$/.test(antesDeDoe) && antesDeDoe !== '';
  if (doeConectivo && opts?.posHint === 'verb') {
    const base = analyzeKoreanWord(`${antesDeDoe.replace(/(?:았|었|였|왔)?으$/, (m) => m.slice(0, -1))}다`, { posHint: 'verb' });
    if (base?.tables.length) return { ...base, notes: [`${antesDeDoe}되 = ${antesDeDoe} + -되: terminação conectiva (“mas; embora”).`, ...base.notes] };
  }
  const ehPassivo = opts?.posHint === 'verb' && word.endsWith('되다');
  if ((word.endsWith('하다') && word.length >= 3) || ehPassivo) {
    const raiz = word.slice(0, -1);
    return {
      lemma: word,
      kind: 'verb',
      tables: [
        table(
          `Verbo — ${word}`,
          ['parte', 'forma', 'papel'],
          [
            ['forma completa', word, 'ocorrência no texto'],
            ['raiz', raiz, 'tema verbal'],
          ],
          `Raiz ${raiz}; -다 é a desinência de dicionário.`,
          'Verbo',
        ),
        conjugacaoCoreana(raiz, false),
      ],
      notes: [
        ehPassivo
          ? word === '되다'
            ? '되다 (doeda): verbo “tornar-se, ser”; forma também o passivo dos verbos em -하다.'
            : `${word} (${transliterateKorean(word)}): verbo passivo de ${word.slice(0, -2)} + 되다 (ativo: ${word.slice(0, -2)}하다).`
          : `${word} (${transliterateKorean(word)}): verbo derivado de ${word.slice(0, -2)} + 하다.`,
      ],
    };
  }

  const particulaFinal = KO_LEXICON.has(word)
    ? undefined
    : Object.keys(PARTICULAS)
        .sort((a, b) => b.length - a.length)
        .find((p) => word.length > p.length && word.endsWith(p));
  if (particulaFinal) {
    const base = word.slice(0, word.length - particulaFinal.length);
    // Se o base está em PARTICULAS (substantivos de lugar), usar esse gloss
    const baseGloss = PARTICULAS[base] ? ` (${PARTICULAS[base]})` : '';
    // ERR-78: a whitelist de 9 palavras fazia 410+ nomes com partícula
    // retornarem a FORMA flexionada como lema. O lema é sempre a raiz
    // decodificada (ou o verbete curado), nunca a superfície + partícula.
    const canonical = KO_DICT_LEMMA[base] ?? base;
    const kind: KoreanKind =
      opts?.posHint === 'verb' ? 'verb' :
      opts?.posHint === 'adjective' ? 'adjective' :
      KO_PROPER[base] ? 'proper' :
      'noun';
    return {
      lemma: canonical,
      kind,
      tables: [
        table(
          `Nome + partícula — ${word}`,
          ['parte', 'forma', 'papel'],
          [
            ['forma completa', word, 'ocorrência no texto'],
            ['nome', base + baseGloss, 'não flexiona'],
            ['partícula', particulaFinal, PARTICULAS[particulaFinal]],
          ],
          'A partícula é sintaxe: ela diz o papel da palavra, não uma flexão dela.',
          'Nome + partícula',
        ),
        table(
          `Blocos — ${word}`,
          ['bloco', 'romanização'],
          romanizaPorBloco(hangul.join('')).map((b) => [b.bloco, b.leitura]),
          'Cada bloco é uma sílaba.',
          'Blocos',
        ),
      ],
      notes: [
        `${base} (${transliterateKorean(base)})${baseGloss} + ${particulaFinal}: ${PARTICULAS[particulaFinal]}.`,
        'O substantivo coreano não se flexiona: o caso e o papel vêm de partículas coladas.',
      ],
    };
  }

  // Irregular primeiro: a busca por sufixo pega `했다` como `다` + `했`.
  const irregular = IRREGULARES[word];
  if (irregular) {
    return {
      lemma: irregular,
      kind: 'verb',
      tables: [
        table(
          `Verbo irregular — ${word}`,
          ['forma', 'lema', 'nota'],
          [[word, irregular, 'passado narrativo irregular']],
          'Estas formas não saem por regra: é preciso saber de cor.',
          'Verbo irregular',
        ),
      ],
      notes: [
        `${word} vem de ${irregular} (${transliterateKorean(irregular)}).`,
        'A irregularidade aparece só em algumas formas; a forma de dicionário não muda.',
      ],
    };
  }

  // ERR-1240: formas flexionadas em -아서/-어서 (살아서 → 살다) e -게 (하얗게 → 하얗다)
  // quando o lema está cadastrado em adjetivos.json ou verbos-com-paradigma.json.
  {
    const KO_ADJ_SET = new Set<string>(KO_ADJ_JSON);
    const KO_VERBS_SET = new Set<string>(KO_VERBS_WITH_PARADIGM_JSON);
    const knownSuffixes: ReadonlyArray<[string, string]> = [
      ['아서', 'conectivo sequencial/causal (-아서: “e; porque”)'],
      ['어서', 'conectivo sequencial/causal (-어서: “e; porque”)'],
      ['게', 'adverbializante (-게: “de modo…”)'],
    ];
    for (const [suf, papel] of knownSuffixes) {
      if (word.endsWith(suf) && word.length > suf.length) {
        const stem = word.slice(0, word.length - suf.length);
        const lemmaCand = `${stem}다`;
        if (KO_ADJ_SET.has(lemmaCand) || KO_VERBS_SET.has(lemmaCand)) {
          const isAdj = KO_ADJ_SET.has(lemmaCand);
          const base = analyzeKoreanWord(lemmaCand, { posHint: isAdj ? 'adjective' : 'verb' });
          if (base && base.kind !== 'particle') {
            return {
              ...base,
              lemma: lemmaCand,
              notes: [
                `${word} → ${lemmaCand}: raiz ${stem}- + -${suf} (${papel}).`,
                ...base.notes,
              ],
            };
          }
        }
      }
    }
  }

  // Radical verbal: a desinência mais longa que fecha a palavra.
  const terminado = DESINENCIAS.find(
    (d) => word.endsWith(d.sufixo) && word.length > d.sufixo.length,
  );
  if (terminado) {
    let raiz = word.slice(0, word.length - terminado.sufixo.length);
    let sufixoExibido = terminado.sufixo;
    // 계시니라 = 계시다 + 니라: o "시" é parte do tema honorífico, não da
    // desinência. Remover "시니라" inteiro gerava o lema inexistente 계다.
    let papelExibido = terminado.papel;
    if (terminado.sufixo === '시니라' && !raiz.endsWith('하')) {
      raiz = `${raiz}시`;
      sufixoExibido = '니라';
      // ERR-335: o 시 já é do tema (계시다); a desinência é só -니라.
      papelExibido = 'declarativo bíblico';
    }
    // -ㄴ adjectival apaga a vogal do tema (푸르 + ㄴ → 푸른).
    if (terminado.sufixo === '른' && raiz.endsWith('푸')) raiz = `${raiz}르`;
    const lemmaFinal = `${raiz}다`;
    if (lemmaFinal === '있다' || lemmaFinal === '없다') {
      return existencialAnalysis(word, lemmaFinal);
    }
    // Adjetivos em -다 são "verbos descritivos" em coreano, mas o verbete
    // marca ADJ e o painel deve abrir a leitura adjetiva.
    const KO_ADJ = new Set<string>(KO_ADJ_JSON);
    // M2-BUG-07: 믿다 tem paradigma como 사랑하다. Não usar /다$/ genérico:
    // substantivos como 바다 virariam verbos com conjugação inexistente.
    const KO_VERBS_WITH_PARADIGM = new Set<string>(KO_VERBS_WITH_PARADIGM_JSON);
    const finalKind = opts?.posHint === 'adjective' ? 'adjective' : opts?.posHint === 'verb' ? 'verb' : (KO_ADJ.has(lemmaFinal) ? 'adjective' : 'verb');
    const secLabel = finalKind === 'adjective' ? 'Adjetivo' : 'Verbo';
    return {
      lemma: lemmaFinal,
      kind: finalKind,
      tables: [
        table(
          `${secLabel} — ${word}`,
          ['parte', 'forma', 'papel'],
          [
            ['forma completa', word, 'ocorrência no texto'],
            ['raiz', raiz, 'tema verbal/adjetival'],
          ],
          // A desinência era uma LINHA da tabela, e a coluna "forma" fazia o
          // motor extrair o sufixo nu (다) como palavra: achava o advérbio
          // homógrafo "tudo" e sujava contagem/glosa (M2-BUG-02).
          `A raiz é ${raiz} (${transliterateKorean(raiz)}); -${sufixoExibido} é desinência colada (${papelExibido}), não uma palavra à parte.`,
          secLabel,
        ),
        // Contrato Web×Mobile: só os lemas que o app usa com paradigma ganham
        // a tabela extra; os demais mantêm as 2 tabelas do contrato.
        // Com a classe do verbete, toda forma de dicionário (잡다, 씻다) tem conjugação.
        ...((terminado.sufixo === '다' && (opts?.posHint === 'verb' || opts?.posHint === 'adjective')) || KO_ADJ.has(lemmaFinal) || /하다$/.test(lemmaFinal) || KO_VERBS_WITH_PARADIGM.has(lemmaFinal)
          ? [
              finalKind === 'adjective' && (KO_ADJ.has(lemmaFinal) || opts?.posHint === 'adjective')
                ? { ...conjugacaoCoreana(raiz, true), wordClass: 'adjective' as const }
                : conjugacaoCoreana(raiz, false, KO_HOMOGRAFOS[raiz] ? 'irregular' : undefined),
              ...(finalKind === 'verb' && KO_HOMOGRAFOS[raiz] ? [conjugacaoCoreana(raiz, false, 'outro')] : []),
            ]
          : []),
        table(
          `Blocos — ${word}`,
          ['bloco', 'romanização'],
          romanizaPorBloco(hangul.join('')).map((b) => [b.bloco, b.leitura]),
          // ERR-284 (reteste 24/12): a vogal do bloco não define voz verbal.
          'Cada bloco é uma sílaba (consoante inicial + vogal + consoante final opcional).',
          'Blocos',
        ),
      ],
      notes: [
        `Raiz: ${raiz} — ${transliterateKorean(raiz)}. Desinência: ${sufixoExibido} (${papelExibido}).`,
        irregularCoreano(raiz, finalKind === 'adjective')
          ? 'Raiz irregular: antes de desinência que começa por vogal, a última consoante muda ou cai (veja a conjugação).'
          : 'O verbo coreano conjuga colando a desinência na raiz.',
      ],
    };
  }

  const silabas = romanizaPorBloco(hangul.join(''));
  const finalKind = opts?.posHint === 'adjective' ? 'adjective' : opts?.posHint === 'verb' ? 'verb' : 'word';
  return {
    lemma: word,
    kind: finalKind,
    tables: [
      table(
        `Blocos — ${word}`,
        ['bloco', 'romanização'],
        silabas.map((b) => [b.bloco, b.leitura]),
        'Toque num bloco para ver o dicionário (definição por forma).',
        'Blocos',
      ),
    ],
    notes: [
      `Leitura: ${romanizacao}.`,
      ...(word === '부르'
        ? ['Nota: “부르” pode ser um nome próprio/empréstimo (ex.: Pur) ou o radical irregular de 부르다 (“chamar; cantar”) — confira o contexto.']
        : []),
      'O substantivo coreano não se flexiona: o caso vai em partículas coladas na palavra.',
    ],
  };
}

/** Tem consoante final (batchim) a última sílaba? */
function temBatchim(w: string): boolean {
  const c = w.charCodeAt(w.length - 1) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 !== 0;
}
function batchimRieul(w: string): boolean {
  const c = w.charCodeAt(w.length - 1) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 === 8;
}

/**
 * ERR-379: substantivo sozinho (말씀, 하나님) ganha a tabela de partículas, para
 * a busca achar 말씀이/말씀을/말씀의 no texto.
 */
export function tabelaParticulasCoreanas(nome: string): MorphTable {
  const b = temBatchim(nome);
  const ro = b && !batchimRieul(nome) ? '으로' : '로';
  const rows: string[][] = [
    ['sujeito', nome + (b ? '이' : '가'), 'quem faz'],
    ['tópico', nome + (b ? '은' : '는'), 'quanto a…'],
    ['objeto', nome + (b ? '을' : '를'), 'o que recebe a ação'],
    ['posse', `${nome}의`, 'de…'],
    ['lugar / alvo', `${nome}에`, 'em, a'],
    ['pessoa alvo', `${nome}에게`, 'para alguém'],
    ['meio', nome + ro, 'por meio de'],
    ['companhia', nome + (b ? '과' : '와'), 'e, com'],
    ['também', `${nome}도`, 'também'],
  ];
  return table(
    `Partículas — ${nome}`,
    ['papel', 'forma', 'sentido'],
    rows,
    'O substantivo não muda: a partícula se cola nele. Depois de consoante final usa-se 이, 은, 을, 과, 으로; depois de vogal, 가, 는, 를, 와, 로.',
    'Partículas',
  );
}

// Lista fechada: 하나님, 사랑 e 하늘 estão no contrato Web × Mobile com 1 tabela só.
const KO_NOME_COM_PARTICULAS = new Set<string>(KO_NOMES_PARTICULAS_JSON as string[]);

export function analyzeKoreanWord(input: string, opts?: { posHint?: string | null }): KoreanAnalysis | null {
  const res = analyzeKoreanWordBase(input, opts);
  const word = (input || '').trim();
  if (
    res &&
    KO_NOME_COM_PARTICULAS.has(word) &&
    !KO_PROPER[word] &&
    (res.kind === 'word' || res.kind === 'noun' || res.kind === 'proper') &&
    !res.tables.some((t) => t.caption.startsWith('Partículas —'))
  ) {
    const blocos = res.tables.findIndex((t) => t.caption.startsWith('Blocos —'));
    const tables = [...res.tables];
    tables.splice(blocos >= 0 ? blocos : tables.length, 0, tabelaParticulasCoreanas(word));
    return { ...res, kind: res.kind === 'word' ? 'noun' : res.kind, tables };
  }
  return res;
}
