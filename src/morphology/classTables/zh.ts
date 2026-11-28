// Paradigmas das classes fechadas — zh.
//
// Cortado de classTables/index.ts: um arquivo por lingua, para que "como esta
// lingua conjuga o artigo definido" abra um arquivo so. A chave e a CLASSE.
//
// Ver docs/planos/CLASSES-DE-PALAVRAS.md.

import type { FlatTable } from '../analysis';
import type { WordClassId } from '../wordClasses';

export const TABLES: Partial<Record<WordClassId, FlatTable[]>> = {
  article: [
    {
      caption: '没有冠词 (não há artigo)',
      head: ['Tipo', 'Nota'],
      rows: [
        ['Artigo definido', 'não existe'],
        ['Artigo indefinido', 'não existe'],
      ],
      note: 'O chinês não tem artigo; a classe "artigo" é um slot vazio — a língua está no lado mais aberto do espectro.',
    },
  ],
  pronoun: [
    {
      caption: '人称代词 (pronomes pessoais)',
      head: ['Pessoa', 'Singular', 'Plural'],
      rows: [
        ['1ª', '我 wǒ', '我们 / 我們 wǒmen'],
        ['2ª', '你 nǐ', '你们 / 你們 nǐmen'],
        ['2ª (polido)', '您 nín', '—'],
        ['2ª (incl.)', '咱 zán', '咱们 / 咱們 zánmen'],
        ['3ª', '他 tā / 她 tā / 它 tā', '他们 / 他們 tāmen / 她们 / 它们'],
        ['Reflexivo', '自己 zìjǐ', '—'],
        ['Indefinido (outro)', '别人 / 別人 biéren / 凡事 fánshì', '大家 dàjiā'],
      ],
      note: 'O plural não é uma palavra nova: é o pronome + a partícula 们/們. Os três pronomes de 3ª pessoa (tā: 他, 她, 它) têm o mesmo som na fala, mas grafias diferentes na escrita.',
    },
    {
      caption: '指示代词与疑问代词 (demonstrativos e interrogativos)',
      head: ['Tipo', 'Perto', 'Longe'],
      rows: [
        ['Demonstrativo (pronome)', '这 zhè / 这里 zhèlǐ', '那 nà / 那里 nàlǐ'],
        ['Demonstrativo (plural)', '这些 zhèxiē', '那些 nàxiē'],
        ['Interrogativo (pessoa)', '谁 shuí', '谁 shuí'],
        ['Interrogativo (coisa)', '什么 shénme', '什么 shénme'],
        ['Interrogativo (lugar)', '哪里 / 哪儿 nǎlǐ', '哪里 / 哪儿 nǎlǐ'],
        ['Interrogativo (modo)', '怎么 / 怎样 zěnme', '怎么 / 怎样 zěnme'],
        ['Interrogativo (quantidade)', '几 jǐ / 多少 duōshao', '几 jǐ / 多少 duōshao'],
      ],
      note: 'O Mandarin não inverte a ordem para perguntar: 疑问代词 fica no mesmo lugar do termo que substitui, e a interrogação é marcada por 吗, 呢 ou pelo tom.',
    },
  ],
  preposition: [
    {
      caption: '介词 (preposições)',
      head: ['Preposição', 'Uso', 'Exemplo'],
      rows: [
        ['在 zài', 'em, no lugar de', '在耶路撒冷 em Jerusalém'],
        ['从 cóng', 'de, a partir de', '从…到… de…até'],
        ['到 dào', 'até, para', '到城门 até o portão'],
        ['对 duì', 'para, em relação a', '对神 para com Deus'],
        ['跟 gēn', 'com', '跟他一起 com ele'],
        ['向 xiàng', 'em direção a', '向东方 — para o leste'],
        ['往 wǎng', 'em direção a', '往城里 para a cidade'],
        ['由 yóu', 'por (agente), por (meio)', '由他所造 — por ele criado'],
        ['按 àn', 'conforme, de acordo com', '按律法 conforme a lei'],
        ['依 yī / 据 jù', 'conforme, segundo', '据圣经 segundo a Escritura'],
        ['比 bǐ', 'que (comparação)', '比…更大 maior que'],
        ['除 chú', 'exceto, além de', '除了耶稣 além de Jesus'],
        ['朝 cháo', 'em direção a (pessoa)', '朝他 toque — em direção a ele'],
        ['为 wèi', 'por, em prol de', '为他舍己 — por ele'],
        ['关于 guānyú / 对于 duìyú', 'acerca de, a respeito de', '关于律法 acerca da lei'],
      ],
      note: 'Atenção: 把 (bǎ) e 被 (bèi) NÃO estão aqui — são marcadores de construção (ver Partícula), não preposições. Também não são partículas aspectuais: não marcam aspecto.',
    },
  ],
  conjunction: [
    {
      caption: '连词 (conjunções)',
      head: ['Conjunção', 'Função', 'Par (/ omissão)'],
      rows: [
        ['和 hé / 与 yǔ', 'e', '—'],
        ['或 huò / 或者 huòzhě', 'ou', '—'],
        ['还是 háishi', 'ou (na dúvida)', '—'],
        ['但 dàn / 但是 dànshì / 可是 kěshì', 'mas', '—'],
        ['而 ér / 而且 érqiě / 并且 bìngqiě', 'e (adição), também', '—'],
        ['因为 yīnwèi', 'porque', '…所以 suǒyǐ'],
        ['由于 yóuyú', 'por causa de', '—'],
        ['所以 suǒyǐ / 因此 yīncǐ / 那么 nàme', 'portanto, então', '—'],
        ['如果 rúguǒ / 要是 yàoshi', 'se', '—'],
        ['虽然 / 雖然 suīrán / 尽管 / 儘管 jǐnguǎn', 'embora', '…但是 dànshì'],
        ['即使 jíshǐ', 'mesmo que', '—'],
        ['只要 zhǐyào', 'desde que, basta', '就 jiù'],
        ['除非 chúfēi', 'a menos que', '—'],
        ['无论 wúlùn / 不管 bùguǎn', 'seja qual for', '都 dōu'],
        ['既然 jìrán', 'já que, uma vez que', '—'],
        ['为了 wèile / 以便 yǐbiàn / 以免 yǐmiǎn', 'para que, a fim de que, para que não', '—'],
        ['不仅 bùjǐn / 不但 bùdàn', 'não só, mas também', '还 hái'],
        ['与其 yǔqí', 'em vez de (comparando opções)', '不如 bùrú'],
        ['然后 ránhòu', 'depois, em seguida', '—'],
        ['不然 bùrán / 否则 fǒuzé', 'caso contrário', '—'],
        ['况且 kuàngqiě', 'aliás, e ainda mais', '—'],
        ['甚至 shènzhì', 'até mesmo', '—'],
      ],
      note: 'As conjunções do Mandarin são quase todas DOIS itens: porque…portanto, embora…mas, se…então. A segunda metade (而且, 但是, 所以, 就) às vezes fica de fora, e é a omissão que dá a leveza da escrita.',
    },
    {
      caption: '当 dāng: verbo ou conjunção?',
      head: ['Leitura', 'Exemplo', 'Nota'],
      rows: [
        ['Verbo', '当老师 (dāng lǎoshī)', 'ser, ocupar o cargo de'],
        ['Preposição/locução', '当…的时候', 'quando, no momento em que'],
      ],
      note: '当 sozinho é verbo ("ocupar, servir de"). Só vira conjunção dentro da locução 当…的时候; por isso ele não entra na lista de membros da classe conjunção.',
    },
  ],
  numeral: [
    {
      caption: '数词 (numerais)',
      head: ['Número', 'Cardinal', 'Ordinal'],
      rows: [
        ['0', '零 líng', '—'],
        ['1', '一 yī', '第一 dì-yī'],
        ['2', '二 èr / 两 liǎng', '第二 dì-èr'],
        ['3', '三 sān', '第三 dì-sān'],
        ['4', '四 sì', '第四'],
        ['5', '五 wǔ', '第五'],
        ['6', '六 liù', '第六'],
        ['7', '七 qī', '第七'],
        ['8', '八 bā', '第八'],
        ['9', '九 jiǔ', '第九'],
        ['10', '十 shí', '第十'],
        ['100', '百 bǎi', '第一百'],
        ['1.000', '千 qiān', '第一千'],
        ['10.000', '万 wàn', '第一万'],
        ['100.000.000', '亿 yì', '第一亿'],
      ],
      note: 'Sistema decimal posicional: um é o mesmo em 1 (一), 10 (十一) e 1000 (一千). O ordinal é sempre 第 + cardinal — não há palavra nova paraordinal.',
    },
    {
      caption: '两 liǎng: o "dois" do classifier',
      head: ['Forma', 'Quando', 'Exemplo'],
      rows: [
        ['两 liǎng', 'diante de um classifier', '两个人 duas pessoas'],
        ['二 èr', 'em número abstrato, data, fração', '二月 fevereiro, 二分之一 metade'],
      ],
      note: 'A forma 两 não flexiona. O numeral 二 é que muda de pronúncia: èr no isolamento, ér antes de um classifier.',
    },
  ],
  particle: [
    {
      caption: '結構助詞 (partículas estruturais)',
      head: ['Partícula', 'Função', 'Exemplo'],
      rows: [
        ['的 de', 'atributo, posse, nominalização', '我的書 o meu livro'],
        ['地 de', 'adverbial (marca o advérbio)', '慢慢地走 devagar'],
        ['得 de', 'complemento (grau, resultado, direção)', '跑得快 corre rápido'],
        ['了 le', 'aspecto: situação concluída / mudança', '吃了 comeu'],
        [
          '着 zhe',
          'aspecto durativo / progressivo',
          '看着…看着 de longe em longe — enquanto se olha',
        ],
        ['過 / 过 guò', 'aspecto: experiência anterior', '去過 já esteve'],
      ],
      note: 'O verbo mandarim não flexiona: o ASPECTO é inteiro feito de partícula. 著, 過 e 得 não são preposições nem advérbios — não têm forma própria.',
    },
    {
      caption: '语气助词 (partículas de atitude)',
      head: ['Partícula', 'Atitude', 'Exemplo'],
      rows: [
        ['吗 ma', 'pergunta neutral', '你来吗? você vem?'],
        ['呢 ne', 'pergunta retórica, antecipação', '你呢? e você?'],
        ['吧 ba', 'sugestão, possibilidade, suposição', '走吧! vamos!'],
        ['啊 a', 'emoção, ênfase na fala', '真好啊! que bom!'],
        ['嘛 ma', 'certeza do que se sabe', '他是老师嘛 — ele é professor, claro'],
      ],
      note: 'A pergunta do Mandarin não inverte nada: mantém a ordem da afirmação e acrescenta a partícula no fim (é a lição 21).',
    },
    {
      caption: '其他助词 (outras partículas)',
      head: ['Partícula', 'Função', 'Exemplo'],
      rows: [
        ['们 men', 'plural (só em pronomes)', '我们 nós'],
        ['所 suǒ', 'nominalizador', '所见 o que se vê'],
        ['之 zhī', 'posse literary, objeto (literário)', '神之国 o reino de Deus'],
        ['把 bǎ', 'marcador: objeto vai para antes do verbo', '把书放下 — larga o livro'],
        ['被 bèi', 'marcador: passivo', '被钉十字架 foi crucificado'],
      ],
      note: '把 e 被 são MARCADORES, não preposições: não indicam relação de sentido por si, só dislocam o objeto (把) ou marcam o paciente (被). Por isso vivem aqui.',
    },
  ],
};
