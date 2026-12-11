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

import { transliterateKorean } from '../../utils';
import { table, type MorphTable } from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type KoreanKind = 'word' | 'noun' | 'adjective' | 'proper' | 'verb' | 'particle' | 'unknown';

export interface KoreanAnalysis {
  lemma: string;
  kind: KoreanKind;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlKo = (lemma: string): string => wiktionaryUrl(lemma, 'Korean');

export const KOREAN_KIND_LABEL: Record<KoreanKind, string> = {
  word: 'Palavra (por bloco)',
  noun: 'Substantivo',
  adjective: 'Adjetivo',
  verb: 'Verbo (raiz + desinência)',
  particle: 'Partícula',
  proper: 'Nome próprio',
  unknown: '—',
};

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
const DESINENCIAS: { sufixo: string; papel: string }[] = [
  { sufixo: '하시는도다', papel: 'honorífico + declarativo bíblico (인도하시는도다)' },
  { sufixo: '는도다', papel: 'declarativo bíblico/arcaico' },
  { sufixo: '시니라', papel: 'honorífico + declarativo bíblico (창조하시니라)' },
  { sufixo: '시니', papel: 'honorífico + conclusivo (목자시니)' },
  { sufixo: '았더라', papel: 'passado narrativo bíblico (좋았더라)' },
  { sufixo: '었더라', papel: 'passado narrativo bíblico (있었더라)' },
  { sufixo: '함이', papel: 'nominalizador -함 + sujeito (부족함이)' },
  { sufixo: '았습니다', papel: 'passado + declarativo formal (voz alta)' },
  { sufixo: '었습니다', papel: 'passado + declarativo formal (voz alta)' },
  { sufixo: '했습니다', papel: 'passado + declarativo formal (voz alta)' },
  { sufixo: '하셨다', papel: 'passado narrativo (honorifico)' },
  { sufixo: '습니다', papel: 'declarativo formal (voz alta)' },
  { sufixo: 'ㅂ니다', papel: 'declarativo informal (voz alta)' },
  { sufixo: '했다', papel: 'passado narrativo' },
  { sufixo: '였다', papel: 'passado narrativo' },
  { sufixo: '었다', papel: 'passado narrativo' },
  { sufixo: '겠다', papel: 'futuro / conjectura' },
  { sufixo: '니라', papel: 'declarativo bíblico/arcaico' },
  { sufixo: '아요', papel: 'declarativo informal (voz aberta)' },
  { sufixo: '어요', papel: 'declarativo informal (voz contracta)' },
  { sufixo: '으라', papel: 'imperativo bíblico/formal (-으라)' },
  { sufixo: '지만', papel: 'concessiva "mas"' },
  { sufixo: '고', papel: 'conjunção "e então"' },
  { sufixo: '른', papel: 'adjetivo atributivo -ㄴ (푸르 → 푸른)' },
  { sufixo: '다', papel: 'forma de dicionário (plain form)' },
];

/**
 * Formas que a regra não alcança. O passado narrativo de 하다 é irregular (했다,
 * sem sujeito explícito), e o mesmo acontece com o verbo ser. Numa busca por
 * sufixo, `했다` casaria com a desinência `다` e devolveria a raiz `했` — que
 * não é raiz de nada. Estas formas são mapeadas explicitamente: forma → lema.
 */
const IRREGULARES: Record<string, string> = {
  했다: '하다',
  였다: '하다',
  됐다: '되다',
  되었다: '되다',
  갔다: '가다',
  왔다: '오다',
  았다: '있다',
  없었다: '없다',
  보았다: '보다',
  알았다: '알다',
  들었다: '듣다',
  들어요: '듣다',
  도와요: '돕다',
  도왔다: '돕다',
  아름다워요: '아름답다',
  사니: '살다',
  삽니다: '살다',
  지어요: '짓다',
  지었다: '짓다',
  불러요: '부르다',
  불렀다: '부르다',
  그래요: '그렇다',
  그랬다: '그렇다',
  말했다: '말하다',
  잘했다: '잘하다',
};
// Partículas que funcionam como palavra inteira.
const PARTICULAS: Record<string, string> = {
  은: 'tópico após consoante',
  는: 'tópico após vogal',
  이: 'sujeito após consoante',
  가: 'sujeito',
  을: 'objeto',
  를: 'objeto',
  에: 'lugar/direção',
  에서: 'origem/lugar de',
  로: 'meio/direção',
  와: 'com (vogal)',
  과: 'com (consoante)',
  도: 'também',
  만: 'só',
  부터: 'desde',
  까지: 'até',
  에게: 'a (pessoa)',
  한테: 'a (coloquial)',
  에게서: 'de (pessoa)',
  보다: 'do que (comparação)',
  처럼: 'como',
  하다: 'fazer',
  되다: 'ser / tornar-se',
  // Substantivos frequentes que tomam partículas (para desambiguação no popup)
  안: 'dentro; interior',
  밖: 'fora; exterior',
  위: 'em cima; acima',
  아래: 'embaixo; abaixo',
  앞: 'frente; diante',
  뒤: 'atrás; detrás',
  옆: 'lado; ao lado',
  사이: 'entre; intervalo',
  속: 'dentro; interior',
  곁: 'perto; ao lado',
  근처: 'perto; vizinhança',
  때: 'tempo; ocasião',
  곳: 'lugar; lugar',
  쪽: 'lado; direção',
};

// Nomes próprios frequentes (KJV em coreano): forma → [romanização, significado].
const KO_PROPER: Record<string, [string, string]> = {
  예수: ['Yesu', 'Jesus'],
  그리스도: ['Geurisodo', 'Cristo'],
  하나님: ['Hananim', 'Deus'],
  여호와: ['Yeohoa', 'o SENHOR (Javé)'],
  이스라엘: ['Yiseurael', 'Israel'],
  모세: ['Mose', 'Moisés'],
  다윗: ['Dawit', 'Davi'],
  아브라함: ['Abureham', 'Abraão'],
  바울: ['Baul', 'Paulo'],
  베드로: ['Bedeuro', 'Pedro'],
  요한: ['Yohan', 'João'],
  마리아: ['Maria', 'Maria'],
  예루살렘: ['Yeurusareom', 'Jerusalém'],
  베들레헴: ['Bedeureheom', 'Belém'],
  애굽: ['Aegup', 'Egito'],
  바벨론: ['Babeollon', 'Babilônia'],
  요셉: ['Yoseop', 'José'],
  야곱: ['Yagop', 'Jacó'],
  이삭: ['Isaka', 'Isaque'],
  사라: ['Sara', 'Sara'],
  노아: ['Noa', 'Noé'],
  아담: ['Adam', 'Adão'],
  하와: ['Hawa', 'Eva'],
  가인: ['Gain', 'Caim'],
  아벨: ['Abel', 'Abel'],
};

/** Partículas que aparecem como palavra solta. */
const soParticula = (word: string): string | undefined => PARTICULAS[word];

/** Conjugação regular colada na raiz (coreano não muda a raiz). */
function conjugacaoCoreana(raiz: string, adjetivo: boolean): MorphTable {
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
  } else {
    polido = `${raiz}${brightVowel ? '아요' : '어요'}`;
  }
  const passado = h
    ? `${base}했다`
    : hasCoda
      ? `${raiz}${brightVowel ? '았다' : '었다'}`
      : vowel === 8
        ? `${appendFinalSsieut(9)}다`
        : vowel === 13
          ? `${appendFinalSsieut(14)}다`
          : vowel === 0 || vowel === 4
            ? `${appendFinalSsieut(vowel)}다`
            : `${raiz}${brightVowel ? '았다' : '었다'}`;
  const nominal = h ? `${base}함` : `${raiz}음`;
  return table(
    `Conjugação — ${raiz}다`,
    ['tempo / modo', 'forma'],
    [
      ['presente (dicionário)', `${raiz}다`],
      ['presente polido', polido],
      ['passado', passado],
      ['futuro', `${raiz}겠다`],
      ['negativo', `${raiz}지 않다`],
      ...(adjetivo
        ? ([['advérbio', h ? `${base}하게` : `${raiz}게`], ['nominalização', nominal]] as string[][])
        : ([['gerúndio', `${raiz}고`], ['nominalização', nominal]] as string[][])),
    ],
    h
      ? `Em -하다, o 하 se contrai com a desinência: 해요, 했다, 함. O gerúndio ${base}하고 é verbal, não nominal.`
      : 'O coreano conjuga colando a desinência na raiz, sem alterar as sílabas.',
    'Verbo',
  );
}

const KO_EXISTENTIAL_SURFACES: Record<string, '있다' | '없다'> = {
  있다: '있다',
  없다: '없다',
  있어요: '있다',
  없어요: '없다',
  있었다: '있다',
  없었다: '없다',
  있었어요: '있다',
  없었어요: '없다',
  있겠다: '있다',
  없겠다: '없다',
  있고: '있다',
  없고: '없다',
  '있지 않다': '있다',
  있지않다: '있다',
};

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
          ['negação analítica', '있지 않다', 'itji anta', '—', '—'],
        ],
        '있다 e 없다 formam o par lexical existir/não existir. Para negar 있다, 없다 é a forma usual; 있다 + 지 않다 também é possível. A tabela reúne as formas uma só vez.',
        'Verbo',
      ),
    ],
    notes: [
      `${word}: verbo de existência${isPositive ? '' : ' negativo'}.`,
      '있다 = existir/estar/ter; 없다 = não existir/não haver/não ter.',
    ],
  };
}

export function analyzeKoreanWord(input: string, opts?: { posHint?: string | null }): KoreanAnalysis | null {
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
      ],
      notes: ['O coreano não flexiona — o que muda é a partícula que vem depois.'],
    };
  }

  if (!hangul.length) {
    return { lemma: word, kind: 'unknown', tables: [], notes: ['Sem hangul para analisar.'] };
  }

  const existentialLemma = KO_EXISTENTIAL_SURFACES[word];
  if (existentialLemma) return existencialAnalysis(word, existentialLemma);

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

  // Palavra solta que é partícula: mostrar a tabela toda, porque escolher a
  // partícula errada é o erro mais comum de quem está a começar.
  const part = soParticula(word);
  if (part) {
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
  const KO_ADVERBS: Record<string, string> = {
    능히: 'capazmente; bem; com poder (advérbio)',
  };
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

  // Nome + partícula no fim (학교에, 책을): é sintaxe, não flexão — mostrar a
  // divisão é mais útil que classificar como verbo.
  const KO_LEXICON = new Set(['목자', '부족', '푸르', '인도', '안에', '하나님', '예수', '성령', '말']);
  const KO_SURFACE_FORMS: Record<string, string[]> = {
    목자: ['목자', '목자시니'],
    부족: ['부족', '부족함이'],
    // O verbete guarda a raiz sem -다; a forma de dicionário tem de aparecer
    // na tabela, senão o painel mostra só "푸르" e o aluno não vê 푸르다.
    푸르: ['푸르다', '푸르', '푸른'],
    인도: ['인도하다', '인도', '인도하시는도다'],
    안에: ['안에'],
    하나님이: ['하나님', '하나님이'],
    말: ['말', '말이', '말은', '말을', '말로', '말에'],
  };
  // Raízes do verbete que são só o tema: o lema exibido é a forma -다.
  const KO_DICT_LEMMA: Record<string, string> = { 푸르: '푸르다', 인도: '인도하다' };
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
  if (word.endsWith('하다') && word.length >= 3) {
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
      notes: [`${word} (${transliterateKorean(word)}): verbo derivado de ${word.slice(0, -2)} + 하다.`],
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
    const canonical = KO_DICT_LEMMA[base] ?? (KO_LEXICON.has(base) ? base : word);
    return {
      lemma: canonical,
      kind: 'word',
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
        'Coreano não flexiona: o caso e o papel vêm de partículas coladas.',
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
        'Irregularidade aqui é da forma, não da raiz: a raiz continua igual.',
      ],
    };
  }

  // Radical verbal: a desinência mais longa que fecha a palavra.
  const terminado = DESINENCIAS.find(
    (d) => word.endsWith(d.sufixo) && word.length > d.sufixo.length,
  );
  if (terminado) {
    let raiz = word.slice(0, word.length - terminado.sufixo.length);
    // 계시니라 = 계시다 + 니라: o "시" é parte do tema honorífico, não da
    // desinência. Remover "시니라" inteiro gerava o lema inexistente 계다.
    if (terminado.sufixo === '시니라' && !raiz.endsWith('하')) raiz = `${raiz}시`;
    // -ㄴ adjectival apaga a vogal do tema (푸르 + ㄴ → 푸른).
    if (terminado.sufixo === '른' && raiz.endsWith('푸')) raiz = `${raiz}르`;
    const lemmaFinal = `${raiz}다`;
    if (lemmaFinal === '있다' || lemmaFinal === '없다') {
      return existencialAnalysis(word, lemmaFinal);
    }
    // Adjetivos em -다 são "verbos descritivos" em coreano, mas o verbete
    // marca ADJ e o painel deve abrir a leitura adjetiva.
    const KO_ADJ = new Set(['푸르다', '아름답다', '착하다', '좋다']);
    // M2-BUG-07: 믿다 tem paradigma como 사랑하다. Não usar /다$/ genérico:
    // substantivos como 바다 virariam verbos com conjugação inexistente.
    const KO_VERBS_WITH_PARADIGM = new Set(['입다', '믿다']);
    const finalKind = opts?.posHint === 'adjective' ? 'adjective' : opts?.posHint === 'verb' ? 'verb' : (KO_ADJ.has(lemmaFinal) ? 'adjective' : 'verb');
    return {
      lemma: lemmaFinal,
      kind: finalKind,
      tables: [
        table(
          `Verbo — ${word}`,
          ['parte', 'forma', 'papel'],
          [
            ['forma completa', word, 'ocorrência no texto'],
            ['raiz', raiz, 'não flexiona'],
          ],
          // A desinência era uma LINHA da tabela, e a coluna "forma" fazia o
          // motor extrair o sufixo nu (다) como palavra: achava o advérbio
          // homógrafo "tudo" e sujava contagem/glosa (M2-BUG-02).
          `A raiz é ${raiz} (${transliterateKorean(raiz)}); -${terminado.sufixo} é desinência colada (${terminado.papel}), não uma palavra à parte.`,
          'Verbo',
        ),
        // Contrato Web×Mobile: só os lemas que o app usa com paradigma ganham
        // a tabela extra; os demais mantêm as 2 tabelas do contrato.
        ...(KO_ADJ.has(lemmaFinal) || /하다$/.test(lemmaFinal) || KO_VERBS_WITH_PARADIGM.has(lemmaFinal)
          ? [
              KO_ADJ.has(lemmaFinal)
                ? { ...conjugacaoCoreana(raiz, true), wordClass: 'adjective' as const }
                : conjugacaoCoreana(raiz, false),
            ]
          : []),
        table(
          `Blocos — ${word}`,
          ['bloco', 'romanização'],
          romanizaPorBloco(hangul.join('')).map((b) => [b.bloco, b.leitura]),
          'Cada bloco é uma sílaba. A vogal final define a pronúncia e a voz do verbo.',
          'Blocos',
        ),
      ],
      notes: [
        `Raiz: ${raiz} — ${transliterateKorean(raiz)}. Desinência: ${terminado.sufixo} (${terminado.papel}).`,
        'O verbo coreano conjuga colando: não muda a raiz, acresce-se a desinência.',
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
      'Coreano não flexiona: tempo e caso vão em partículas coladas na palavra.',
    ],
  };
}
