import { describe, it, expect } from 'bun:test';
import {
  closedClassFor,
  closedClassOf,
  isClosedClassWord,
  membrosDaClasse,
} from './closedClassDetect';
import { closedTables } from './classTables';

const SIMP_TRAD: Record<string, string> = { 万:'萬',与:'與',两:'兩',个:'個',为:'為',么:'麼',亿:'億',仅:'僅',从:'從',们:'們',儿:'兒',关:'關',况:'況',几:'幾',则:'則',别:'別',后:'後',国:'國',对:'對',尽:'盡',师:'師',并:'並',当:'當',据:'據',数:'數',无:'無',时:'時',样:'樣',气:'氣',没:'沒',着:'著',称:'稱',见:'見',论:'論',词:'詞',语:'語',谁:'誰',还:'還',这:'這',连:'連',钉:'釘',问:'問',虽:'雖',里:'裡',于:'於',给:'給',让:'讓',过:'過',吗:'嗎' };
const paraTradicional = (s: string): string => Array.from(s.replace('尽管', '儘管'), (c) => SIMP_TRAD[c] ?? c).join('');

/**
 * Os membros de zh, classe por classe — a mesma lista que closedClassDetect.ts
 * usa. Serve de espelho: se uma palavra entrar no fonte e não entrar aqui, o
 * teste abaixo denuncia que a tabela não a ensina.
 */
const MEMBROS_ZH = {
  pronoun: [
    '我',
    '你',
    '您',
    '他',
    '她',
    '它',
    '我们',
    '你们',
    '他们',
    '咱们',
    '这',
    '那',
    '这里',
    '那里',
    '这些',
    '那些',
    '谁',
    '什么',
    '哪里',
    '哪儿',
    '怎么',
    '几',
    '多少',
    '自己',
    '别人',
    '大家',
  ],
  preposition: [
    '在',
    '从',
    '到',
    '对',
    '跟',
    '向',
    '往',
    '由',
    '按',
    '依',
    '据',
    '除',
    '为',
    '比',
    '朝',
    '关于',
  ],
  conjunction: [
    '和',
    '或',
    '还是',
    '但',
    '但是',
    '可是',
    '而',
    '而且',
    '因为',
    '所以',
    '如果',
    '虽然',
    '尽管',
    '即使',
    '只要',
    '除非',
    '无论',
    '既然',
    '为了',
    '以便',
    '不仅',
    '然后',
  ],
  numeral: [
    '零',
    '一',
    '二',
    '两',
    '三',
    '四',
    '五',
    '六',
    '七',
    '八',
    '九',
    '十',
    '百',
    '千',
    '万',
    '亿',
    '第一',
    '第二',
    '第三',
    '第十',
  ],
  particle: ['的', '了', '着', '過', '得', '嗎', '呢', '吧', '们', '把', '被'],
} as const;

/** Todos os membros que o app reconhece como classe fechada em japonês. */
const MEMBROS_JA = [
  // pronome: pessoais
  '私',
  '僕',
  '俺',
  '君',
  'あなた',
  '彼',
  '彼女',
  // pronome: coletivos
  '私たち',
  '私達',
  '僕たち',
  '俺たち',
  '君たち',
  'あなたたち',
  '彼ら',
  '彼女たち',
  // pronome: demonstrativos e interrogativos
  'これ',
  'それ',
  'あれ',
  'どれ',
  'この',
  'その',
  'あの',
  'どの',
  'どちら',
  'ここ',
  'そこ',
  'あそこ',
  'どこ',
  '誰',
  '何か',
  '誰か',
  // partícula
  'は',
  'が',
  'を',
  'に',
  'で',
  'へ',
  'の',
  'も',
  'や',
  'から',
  'まで',
  'か',
  'ね',
  'よ',
  // conjunção
  'と',
  'なら',
  'ば',
  'たら',
  'ので',
  'のに',
  'とき',
  'けれど',
  'しかし',
  'だから',
  'ですが',
  'または',
  // numeral
  '一',
  '二',
  '三',
  '四',
  '五',
  '六',
  '七',
  '八',
  '九',
  '十',
  '百',
  '千',
  '万',
  '億',
  '兆',
];

describe('detecção de classe fechada', () => {
  it('reconhece o artigo de cada língua representative', () => {
    expect(closedClassOf('grc', 'ὁ')).toBe('article');
    // O latim não tem artigo: ille, illa, illud são pronomes (ERR-149).
    expect(closedClassOf('la', 'illud')).toBe('pronoun');
    expect(closedClassOf('pt', 'os')).toBe('article');
    expect(closedClassOf('en', 'the')).toBe('article');
    expect(closedClassOf('es', 'las')).toBe('article');
    expect(closedClassOf('fr', 'les')).toBe('article');
    expect(closedClassOf('de', 'das')).toBe('article');
  });

  it('reconhece pronome, preposição, conjunção e numeral', () => {
    expect(closedClassOf('grc', 'ἐγώ')).toBe('pronoun');
    expect(closedClassOf('grc', 'ἐν')).toBe('preposition');
    expect(closedClassOf('grc', 'γάρ')).toBe('conjunction');
    expect(closedClassOf('grc', 'τρία')).toBe('numeral');
    expect(closedClassOf('la', 'sine')).toBe('preposition');
    expect(closedClassOf('pt', 'embora')).toBe('conjunction');
    expect(closedClassOf('en', 'through')).toBe('preposition');
    expect(closedClassOf('en', 'therefore')).toBe('conjunction');
    expect(closedClassOf('en', 'seventh')).toBe('numeral');
    expect(closedClassOf('ru', 'потому')).toBe('conjunction');
    expect(closedClassOf('ar', 'واحد')).toBe('numeral');
    expect(closedClassOf('ko', '하지만')).toBe('conjunction');
    expect(closedClassOf('zh', '因为')).toBe('conjunction');
    expect(closedClassOf('ja', 'だから')).toBe('conjunction');
  });

  it('ignora acentos, maiúsculas, pontuação e a forma entre chaves', () => {
    expect(closedClassOf('pt', 'PARA')).toBe('preposition');
    expect(closedClassOf('pt', 'porque,')).toBe('conjunction');
    expect(closedClassOf('fr', 'À')).toBe('preposition');
    expect(closedClassOf('es', '{los}')).toBe('article');
    expect(closedClassOf('de', 'Über')).toBe('preposition');
  });

  it('hebraico e árabe comparam sem niqqud nem harakat', () => {
    expect(closedClassOf('heb', 'הָעוֹלָם'.slice(0, 1))).toBe('article');
    // ERR-265 (reteste 24/12): לִי/לָהֶם são לְ + sufixo (preposição), não pronome.
    expect(closedClassOf('heb', 'לִי')).toBeNull();
    expect(closedClassOf('ar', 'مِن')).toBe('preposition');
    expect(closedClassOf('ar', 'إِلَى')).toBe('preposition');
  });

  it('reconhece o numeral hebraico 8 (שְׁמוֹנֶה / שמונה / שמנה)', () => {
    expect(closedClassFor('heb', 'שְׁמוֹנֶה')).toBe('numeral');
    expect(closedClassFor('heb', 'שמונה')).toBe('numeral');
    expect(closedClassFor('heb', 'שמנה')).toBe('numeral');
  });

  it('zh: as cinco classes fechadas clássicas', () => {
    // pronome
    expect(closedClassOf('zh', '我')).toBe('pronoun');
    expect(closedClassOf('zh', '他们')).toBe('pronoun');
    expect(closedClassOf('zh', '这')).toBe('pronoun');
    expect(closedClassOf('zh', '谁')).toBe('pronoun');
    // preposição — zài é preposição de lugar; 把/被 NÃO são
    expect(closedClassOf('zh', '在')).toBe('preposition');
    expect(closedClassOf('zh', '从')).toBe('preposition');
    expect(closedClassOf('zh', '关于')).toBe('preposition');
    // conjunção
    expect(closedClassOf('zh', '因为')).toBe('conjunction');
    expect(closedClassOf('zh', '虽然')).toBe('conjunction');
    expect(closedClassOf('zh', '但是')).toBe('conjunction');
    // numeral
    expect(closedClassOf('zh', '三')).toBe('numeral');
    expect(closedClassOf('zh', '百')).toBe('numeral');
    expect(closedClassOf('zh', '第三')).toBe('numeral');
    // partícula
    expect(closedClassOf('zh', '的')).toBe('particle');
    expect(closedClassOf('zh', '了')).toBe('particle');
    expect(closedClassOf('zh', '着')).toBe('particle');
    expect(closedClassOf('zh', '過')).toBe('particle');
    expect(closedClassOf('zh', '得')).toBe('particle');
    // ERR-124: 地 sozinho é o substantivo «terra»; a partícula -地 só aparece em compostos.
    expect(closedClassOf('zh', '地')).toBeNull();
    expect(closedClassOf('zh', '嗎')).toBe('particle');
    expect(closedClassOf('zh', '呢')).toBe('particle');
    expect(closedClassOf('zh', '吧')).toBe('particle');
    expect(closedClassOf('zh', '们')).toBe('particle');
    // 把/被 são marcadores: classe partícula, nunca preposição
    expect(closedClassOf('zh', '把')).toBe('particle');
    expect(closedClassOf('zh', '被')).toBe('particle');
  });

  it('zh: artigo é slot vazio e devolve null', () => {
    expect(closedClassOf('zh', '这')).not.toBe('article');
    expect(isClosedClassWord('zh', '爱')).toBe(false);
  });

  it('zh: classes abertas devolvem null', () => {
    expect(closedClassOf('zh', '道')).toBeNull(); // substantivo
    expect(closedClassOf('zh', '爱')).toBeNull(); // verbo
    expect(closedClassOf('zh', '善')).toBeNull(); // adjetivo
    expect(closedClassOf('zh', '很')).toBeNull(); // advérbio
    expect(closedClassOf('zh', '是')).toBeNull(); // verbo ser, não conjunção
    expect(closedClassOf('zh', '不')).toBeNull(); // advérbio de negação
    expect(closedClassOf('zh', '当')).toBeNull(); // verbo "ocupar", não conjunção
    expect(closedClassOf('zh', '给')).toBeNull(); // verbo dar
  });

  it('zh: todo membro da lista aparece na tabela da sua classe', () => {
    // Se a lista tem uma palavra que a tabela não ensina, quem clica nela cai
    // numa classe vazia. Este é o teste que amarra closedClassDetect.ts e
    // classTables/index.ts.
    for (const klass of ['pronoun', 'preposition', 'conjunction', 'numeral', 'particle'] as const) {
      const texto = closedTables('zh', klass)
        .flatMap((t) => [t.caption, t.head.join(' '), ...t.rows.flat(), t.note ?? ''])
        .join(' ');
      for (const forma of MEMBROS_ZH[klass]) {
        expect(closedClassOf('zh', forma), forma).toBe(klass);
        // ERR-254 (reteste 24/12): as tabelas são em chinês tradicional (o da
        // CUV); a forma simplificada da lista vale pela tradicional.
        expect(texto, `${forma} não aparece na tabela de ${klass}`).toContain(paraTradicional(forma));
      }
    }
    for (const klass of [
      'article',
      'pronoun',
      'preposition',
      'conjunction',
      'numeral',
      'particle',
    ] as const) {
      expect(closedTables('zh', klass).length, `zh/${klass}`).toBeGreaterThan(0);
    }
  });

  it('palavra de classe aberta devolve null (o motor cuida dela)', () => {
    expect(closedClassOf('grc', 'λόγος')).toBeNull();
    expect(closedClassOf('grc', 'ἀγαπάω')).toBeNull();
    expect(closedClassOf('pt', 'palavra')).toBeNull();
    expect(closedClassOf('pt', 'amar')).toBeNull();
    expect(isClosedClassWord('en', 'love')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// COREANO — casos próprios. O coreano não tem artigo, não tem preposição (tem
// partícula posposta) e tem dois sistemas numéricos; a lista de membros e a
// tabela precisam refletir os três.
describe('coreano: classes fechadas', () => {
  it('NÃO reconhece 他们, que é chinês e estava na lista de pronomes', () => {
    expect(closedClassOf('ko', '他们')).toBeNull();
    expect(isClosedClassWord('ko', '他们')).toBe(false);
  });

  it('separa os subgrupos de pronome: pessoal, demonstrativo, interrogativo', () => {
    for (const w of ['나', '너', '그', '우리', '저희', '내', '전']) {
      expect(closedClassOf('ko', w), w).toBe('pronoun');
    }
    for (const w of ['이거', '그거', '저것', '이쪽', '그때']) {
      expect(closedClassOf('ko', w), w).toBe('pronoun');
    }
    for (const w of ['누구', '무엇', '어디', '언제', '왜', '어떻게', '얼마']) {
      expect(closedClassOf('ko', w), w).toBe('pronoun');
    }
    // 저 é pronome E demonstrativo: a ambiguidade é do coreano, não da lista.
    expect(closedClassOf('ko', '저')).toBe('pronoun');
  });

  it('trata 은/는, 이/가, 을/를, 에, 에서, 로/으로 como partícula, e não preposição', () => {
    // O coreano NÃO tem preposição: o que marca função é a partícula (조사),
    // que vem depois do nome. A classe "preposição" do coreano é slot vazio.
    for (const w of ['은', '는', '이', '가', '을', '를']) {
      expect(closedClassOf('ko', w), w).toBe('particle');
    }
    for (const w of ['에', '에서', '에게', '한테', '와', '과', '까지', '부터', '로', '으로']) {
      expect(closedClassOf('ko', w), w).toBe('particle');
    }
    // 도 e 만 se somam a outra partícula e nunca aparecem sozinhos.
    expect(closedClassOf('ko', '도')).toBe('particle');
    expect(closedClassOf('ko', '만')).toBe('particle');
    // e nada disso é preposição
    for (const w of ['에', '에서', '의', '까지']) {
      expect(closedClassOf('ko', w), w).not.toBe('preposition');
    }
  });

  it('이 e 만 são partícula antes de serem numeral: a ordem de verificação decide', () => {
    // 이 é "dois" e é a partícula de sujeito ao mesmo tempo; 만 é "dez mil" e é a
    // partícula de "só". Como a partícula é testada antes da numeral, o app abre
    // a tabela de partículas — que é a leitura certa no texto.
    expect(closedClassOf('ko', '이')).toBe('particle');
    expect(closedClassOf('ko', '만')).toBe('particle');
  });

  it('reconhece conjunção independente e recusa a partícula colada (는데)', () => {
    for (const w of ['그리고', '그러나', '하지만', '그런데', '그러니까', '그러면', '또는']) {
      expect(closedClassOf('ko', w), w).toBe('conjunction');
    }
    // 는데 nunca aparece sozinho na escrita: é 은/는 colada a um final de verbo.
    expect(closedClassOf('ko', '는데')).toBeNull();
    // 자 saiu da lista: hoje é conectivo fixo de texto escrito, não conjunção
    // autônoma; e 자 solo não é palavra.
    expect(closedClassOf('ko', '자')).toBeNull();
    expect(closedClassOf('ko', '러고')).toBeNull();
  });

  it('reconhece numeral nos dois sistemas, sem misturar', () => {
    for (const w of ['일', '삼', '육', '십', '백', '천', '억']) {
      expect(closedClassOf('ko', w), w).toBe('numeral');
    }
    for (const w of ['하나', '둘', '셋', '넷', '다섯', '열']) {
      expect(closedClassOf('ko', w), w).toBe('numeral');
    }
    for (const w of ['첫째', '둘째', '셋째', '넷째', '열째']) {
      expect(closedClassOf('ko', w), w).toBe('numeral');
    }
  });

  it('palavra de classe aberta devolve null', () => {
    for (const w of ['학생', '말', '사랑', '책', '하나님', '예수', '읽다', '좋다', '매우']) {
      expect(closedClassOf('ko', w), w).toBeNull();
    }
    expect(isClosedClassWord('ko', '말')).toBe(false);
    expect(isClosedClassWord('ko', '사랑하다')).toBe(false);
  });

  it('todo membro da lista do coreano aparece na tabela da sua classe', () => {
    // O teste que amarra closedClassDetect.ts e classTables/index.ts: se uma partícula,
    // um pronome, uma conjunção ou um numeral entrar na lista e não entrar na
    // tabela, quem clicar na palavra cai numa classe vazia.
    const CLASSES = ['pronoun', 'particle', 'conjunction', 'numeral'] as const;
    for (const klass of CLASSES) {
      const texto = closedTables('ko', klass)
        .flatMap((t) => [t.caption, t.head.join(' '), ...t.rows.flat(), t.note ?? ''])
        .join(' ');
      expect(texto.length, `ko/${klass} sem tabela`).toBeGreaterThan(0);
      for (const forma of membrosDaClasse('ko', klass)) {
        // 이 ("dois") e 만 ("dez mil") são homógrafos de partículas: a partícula
        // vence, e é nelas que a coluna da tabela precisa aparecer.
        if (closedClassOf('ko', forma) !== klass) continue;
        expect(texto, `${forma} não aparece na tabela de ${klass}`).toContain(forma);
      }
    }
  });

  it('o coreano registra a ausência de artigo e de preposição em vez de devolver vazio', () => {
    for (const klass of ['article', 'preposition'] as const) {
      const tabelas = closedTables('ko', klass);
      expect(tabelas.length, `ko/${klass}`).toBe(1);
      expect(tabelas[0].rows.some((r) => r.join(' ').includes('não existe'))).toBe(true);
    }
  });
});

describe('japonês', () => {
  it('não reconhece 우리 — é coreano, não japonês', () => {
    expect(closedClassOf('ja', '우리')).toBeNull();
    expect(closedClassOf('ja', '저')).toBeNull();
    // a mesma palavra continua viva na lista coreana
    expect(closedClassOf('ko', '우리')).toBe('pronoun');
  });

  it('separa os três subgrupos de pronome, sem duplicar superfície', () => {
    // pessoais
    for (const w of ['私', '僕', '俺', '君', 'あなた', '彼', '彼女']) {
      expect(closedClassOf('ja', w), w).toBe('pronoun');
    }
    // coletivos (o "plural" do japonês)
    for (const w of ['僕たち', '彼ら', '私たち', '私達']) {
      expect(closedClassOf('ja', w), w).toBe('pronoun');
    }
    // demonstrativos
    for (const w of ['これ', 'それ', 'あれ', 'どれ', '誰']) {
      expect(closedClassOf('ja', w), w).toBe('pronoun');
    }
  });

  it('partícula é partícula, e não preposição', () => {
    // o japonês não tem preposição: a lista de preposição é vazia
    for (const w of ['から', 'まで', 'に', 'で', 'へ', 'の', 'を', 'は', 'が']) {
      expect(closedClassOf('ja', w), w).not.toBe('preposition');
    }
    for (const w of [
      'は',
      'が',
      'を',
      'に',
      'で',
      'へ',
      'の',
      'も',
      'や',
      'から',
      'まで',
      'か',
      'ね',
      'よ',
    ]) {
      expect(closedClassOf('ja', w), w).toBe('particle');
    }
  });

  it('partículas conjuntivas são conjunção, não partícula', () => {
    for (const w of [
      'と',
      'なら',
      'ば',
      'たら',
      'ので',
      'のに',
      'とき',
      'けれど',
      'しかし',
      'だから',
      'ですが',
      'または',
    ]) {
      expect(closedClassOf('ja', w), w).toBe('conjunction');
    }
  });

  it('numeral japonês é em kanji — a leitura em hiragana não é membro', () => {
    for (const w of [
      '一',
      '二',
      '三',
      '四',
      '五',
      '六',
      '七',
      '八',
      '九',
      '十',
      '百',
      '千',
      '万',
      '億',
      '兆',
    ]) {
      expect(closedClassOf('ja', w), w).toBe('numeral');
    }
    // に era numeral por engano: é partícula. さん e ichi são só leitura.
    expect(closedClassOf('ja', 'に')).toBe('particle');
    expect(closedClassOf('ja', 'さん')).toBeNull();
    expect(closedClassOf('ja', 'いち')).toBeNull();
  });

  it('palavra de classe aberta em japonês devolve null', () => {
    expect(closedClassOf('ja', '言葉')).toBeNull(); // substantivo
    expect(closedClassOf('ja', '食べる')).toBeNull(); // verbo
    expect(closedClassOf('ja', '愛する')).toBeNull(); // verbo
    expect(closedClassOf('ja', '良い')).toBeNull(); // adjetivo
    expect(closedClassOf('ja', 'とても')).toBeNull(); // advérbio
    expect(closedClassOf('ja', 'です')).toBeNull(); // desu, verbo de ser
    expect(closedClassOf('ja', 'ない')).toBeNull(); // nai, negação
    expect(closedClassOf('ja', 'ます')).toBeNull(); // masu, auxiliar
    expect(isClosedClassWord('ja', '主')).toBe(false); // ideograma isolado
  });

  it('a lista de membros e a tabela dizem o mesmo (nenhum membro sem tabela)', () => {
    for (const klass of ['article', 'pronoun', 'particle', 'conjunction', 'numeral'] as const) {
      const texto = closedTables('ja', klass)
        .flatMap((t) => [t.caption, t.head.join(' '), ...t.rows.flat(), t.note ?? ''])
        .join(' ');
      for (const forma of MEMBROS_JA) {
        if (closedClassOf('ja', forma) !== klass) continue; // a forma é de outra classe
        expect(texto, `${forma} não aparece na tabela de ${klass}`).toContain(forma);
      }
    }
    // todas as classes fechadas têm tabela no japonês, inclusive as que não existem lá
    for (const klass of [
      'article',
      'pronoun',
      'preposition',
      'particle',
      'conjunction',
      'numeral',
    ] as const) {
      expect(closedTables('ja', klass).length, klass).toBeGreaterThan(0);
    }
  });

  /**
   * A classe fechada que a tela de gramática abre: pela lista de membros ou
   * pela etiqueta do verbete.
   *
   * A etiqueta entra quando a palavra não está na lista de membros, e ela
   * MANDA sobre o motor de morfologia — o motor não conhece o sistema fixo
   * das classes fechadas ("αὐτός" sai como substantivo, pela terminação em
   * -ος, e um pronome não se declina).
   */
  it('a etiqueta do verbete define a classe fechada quando a lista não tem a palavra', () => {
    expect(closedClassFor('grc', 'αυτος', 'pronoun')).toBe('pronoun');
    expect(closedClassFor('grc', 'δια', 'preposition')).toBe('preposition');
    // A lista de membros vem primeiro: ela é a lista oficial da classe.
    expect(closedClassFor('grc', 'ὁ', 'pronoun')).toBe('article');
  });

  it('a etiqueta de uma classe aberta não abre tabela de classe', () => {
    expect(closedClassFor('grc', 'λόγος', 'noun')).toBeNull();
    expect(closedClassFor('grc', 'ἀγαπάω', 'verb')).toBeNull();
    expect(closedClassFor('grc', 'λόγος', null)).toBeNull();
  });
});
