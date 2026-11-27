// Paradigmas das classes fechadas — ja.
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
      caption: '冠詞なし (não há artigo)',
      head: ['Tipo', 'Nota'],
      rows: [
        ['Artigo definido', 'não existe: nenhum substantivo pede "o/a"'],
        ['Artigo indefinido', 'não existe: nenhum substantivo pede "um/uma"'],
        [
          'O que ocupa o lugar',
          'は (wa), partícula de tópico — às vezes traduzida como "o", mas não é artigo',
        ],
        ['Marca de plural', 'não existe: quem faz o plural é o sufixo たち (私たち) ou ら (彼ら)'],
      ],
      note: 'O japonês não tem artigo; は marca o tópico da frase ("quanto a X"), não determinidade. O que o português traduz por "o" entra como pronome demonstrativo (これは, あの) ou como substantivo sem nada à frente (言葉 = palavra).',
    },
  ],
  pronoun: [
    {
      caption: '人称代名詞 (pronomes pessoais)',
      head: ['Pessoa', 'Neutro', 'Educado', 'Íntimo ou falado'],
      rows: [
        ['1ª pessoa — eu', '私 watashi', '僕 boku', '俺 ore (entre homens)'],
        ['2ª pessoa — tu, você', 'あなた anata', '君 kimi', 'おれ ore (homem para homem)'],
        [
          '3ª pessoa — ele, ela',
          '彼 kare (ele), 彼女 kanojo (ela)',
          'あのかた anokata',
          'あいつ aitsu',
        ],
      ],
      note: 'A escolha entre as colunas é registro, não estilo: 私 é o neutro que qualquer um usa, 僕 é o registro educado, 俺 é o falado entre homens. Em Marcos 14:70 o grupo ainda diz 皆 (minna, "todos") em vez de 私たち — ver lições 6 e 14.',
    },
    {
      caption: '集合代名詞 (pronomes coletivos: o "plural" do japonês)',
      head: ['Forma', 'Leitura', 'De qual pronome vem'],
      rows: [
        [
          '私たち / 私達',
          'watashitachi',
          '私 (a forma 私達 é a escrita tradicional, ainda muito usada)',
        ],
        ['僕たち', 'bokutachi', '僕'],
        ['俺たち', 'oretachi', '俺'],
        ['君たち', 'kimidachi', '君'],
        ['あなたたち', 'anatatachi', 'あなた'],
        ['彼ら', 'karera', '彼 — "aqueles"; a forma de texto é tão comum quanto a falada'],
        ['彼女たち', 'kanojotachi', '彼女'],
      ],
      note: 'O japonês não flexiona o substantivo em número: quem faz o plural é um sufixo colado ao pronome — たち para o grupo que inclui quem fala, ら para o grupo de fora. Ver lições 5 e 6.',
    },
    {
      caption: '指示代名詞 (demonstrativos e interrogativos)',
      head: ['Grupo', 'Coisas', 'Pessoas', 'Pergunta'],
      rows: [
        ['Perto de quem fala', 'これ kore, この kono', 'この人 kono hito', '—'],
        ['Perto de quem ouve', 'それ sore, その sono', 'その人 sono hito', '—'],
        ['Longe dos dois', 'あれ are, あの ano', 'あの人 ano hito', '—'],
        ['Lugares', 'ここ koko, そこ soko, あそこ asoko', '—', 'どこ doko'],
        [
          'Escolha entre os três',
          'どれ dore, どの dono (atributivo)',
          '誰 dare',
          'どちら dochira (qual dos dois)',
        ],
      ],
      note: 'Demonstrativo não é pronome pessoal: não tem pessoa nem número, tem distância em relação a quem fala e a quem ouve. Para perguntar um deles basta a partícula か no fim — 誰ですか (quem é?). Ver lição 6.',
    },
    {
      caption: '不定代名詞 (pronomes indeterminados)',
      head: ['Forma', 'Leitura', 'O que indica'],
      rows: [
        ['誰', 'dare', 'quem, alguém (pessoa)'],
        ['誰か', 'dareka', 'alguém, sem dizer quem'],
        ['何か', 'nanika', 'alguma coisa, sem dizer qual'],
        ['皆', 'minna', 'todos — coletivo sem pessoa própria'],
      ],
      note: 'A raiz é a mesma da pergunta: 誰 pergunta quem, 誰か responde "alguém". Num contexto negativo a mesma raiz vale para "ninguém": 誰も (ninguém), 誰もいません (não há ninguém).',
    },
  ],
  // Não há preposição em japonês: a tabela registra a ausência (é informação,
  // não falta) e diz onde a função mora — na partícula, logo abaixo.
  preposition: [
    {
      caption: '前置き詞なし (não há preposição)',
      head: ['Tipo', 'Nota'],
      rows: [
        [
          'Preposição',
          'não existe: nenhuma palavra vem antes do nome para dizer "em", "para", "de"',
        ],
        [
          'Onde a relação é marcada',
          'pela partícula (助詞), depois do nome: 日本語で, 東京から, 神を',
        ],
        [
          'O que o iniciante chama de preposição',
          'へ に の から — e todas são partículas, porque vêm depois do nome, não antes',
        ],
      ],
      note: 'Nada em japonês se coloca antes da palavra que ele modifica: a informação gramatical vem na partícula, colada depois do nome. É o oposto do português, e é o que faz a tradução automática falhar.',
    },
  ],
  particle: [
    {
      caption: '助詞 (partículas) — a peça central da gramática',
      head: ['Partícula', 'Leitura', 'Função', 'Exemplo'],
      rows: [
        ['は', 'wa', 'partícula de tópico: "quanto a"; e às vezes "mas"', '私は — quanto a mim'],
        ['が', 'ga', 'marcador de sujeito', '本が — o livro (é o sujeito)'],
        ['を', 'o', 'marcador de objeto direto', '本を — o livro (é o objeto)'],
        [
          'に',
          'ni',
          'destino, direção, hora em que acontece, intervalo',
          '学校に — para a escola; 9時に — às nove',
        ],
        [
          'で',
          'de',
          'lugar onde a ação acontece; meio; meio social',
          '家で — em casa; 日本語で — em japonês',
        ],
        ['へ', 'he', 'só direção, nunca lugar de ação', '家へ — para casa'],
        ['の', 'no', 'liga duas palavras: "de", no lugar do genitivo', '母の — da mãe'],
        ['も', 'mo', 'também; troca o は de tópico', '私も — eu também'],
        ['や', 'ya', 'lista elementos: "e" entre eles', '本や紙 — livros e papéis'],
        [
          'から',
          'kara',
          'origem, ponto de partida; com まで, "de … até"',
          '東京から — de Tóquio; 9時から — das nove',
        ],
        ['まで', 'made', 'fim de um intervalo; com から, "de … até"', '5時まで — até as cinco'],
        ['か', 'ka', 'partícula interrogativa, colada no fim da frase', '誰ですか — quem é?'],
        ['ね', 'ne', 'confirmação: "né?", "não é?"', 'そうですか — é, não é?'],
        ['よ', 'yo', 'contraste e informação nova: "olha que"', 'そうだよ — é mesmo'],
      ],
      note: 'A partícula vem depois da palavra que modifica: 東京から, nunca から東京. Nenhuma delas é preposição — a tabela de preposição registra essa ausência. O teste da lição 13 é o を: ponha-o depois do nome; se couber e fizer sentido, é objeto.',
    },
    {
      caption: '紛らわしい助詞の対 (os pares que o iniciante confunde)',
      head: ['Par', 'Diferença', 'Teste'],
      rows: [
        [
          'に (ni) e で (de)',
          'に aponta (destino, presença); で diz onde a ação acontece ou por meio de quê',
          '庭に + 居る = está no jardim; 庭で + 働く = trabalha no jardim',
        ],
        [
          'に (ni) e へ (he)',
          'に marca também presença e hora; へ é só direção',
          '庭に — está no jardim; 庭へ — vai para o jardim',
        ],
        [
          'から (kara) e まで (made)',
          'vêm sempre juntos na expressão de intervalo',
          '6時から10時まで — das seis às dez',
        ],
        [
          'は (wa) e が (ga)',
          'は comenta o assunto; が marca o sujeito gramatical e o que é novo na frase',
          '私は Christian — o assunto é o que eu sou; 私が 驚く — o sujeito é "eu", e é ele que surpreende',
        ],
        [
          'も (mo) e や (ya)',
          'mo troca o は (também); ya lista palavras (e)',
          '私も学生 — eu também sou estudante; 本や紙 — livros e papéis',
        ],
      ],
      note: 'O par que mais aparece na Bíblia é に / で, e o erro sai sempre no mesmo lugar: 家に 住んでいます (mora em casa) contra 家で 働いています (trabalha em casa). Ver lições 3, 9 e 17.',
    },
  ],
  conjunction: [
    {
      caption: '接続詞・接続助詞 (conjunções e partículas conjuntivas)',
      head: ['Forma', 'Leitura', 'Função', 'Exemplo'],
      rows: [
        [
          'と',
          'to',
          'e (ao ligar termos); se (depois de verbo na forma base)',
          '本とノート — livros e cadernos',
        ],
        ['または', 'mata wa', 'ou', '茶またはコーヒー — chá ou café'],
        [
          'だから',
          'dakara',
          'porque; portanto (conclusão)',
          '雨だから、帰る — está chovendo, então vou',
        ],
        [
          'ので',
          'node',
          'porque, com tom de constatação',
          '疲れたので休む — estou cansado, então descanso',
        ],
        [
          'のに',
          'no ni',
          'embora: o esperado não acontece',
          '若いのに勝った — jovem, e ainda assim venceu',
        ],
        [
          'けれど / けれども',
          'kedo / keredomo',
          'mas; também "embora"',
          '小さいけれど強い — pequeno, mas forte',
        ],
        [
          'ですが',
          'desu ga',
          'mas, na fala: a partícula が em sentido adversativo',
          '読みますが難しい — leio, mas é difícil',
        ],
        [
          'しかし',
          'shikashi',
          'mas, por extenso — registro escrito',
          '雨です。しかし出ます — está chovendo, mas eu saio',
        ],
        [
          'たら',
          'tara',
          'se, quando (condicional e temporal); a mais fácil',
          '雨が降ったら行く — se chover, eu vou',
        ],
        ['ば', 'ba', 'se, na forma mais formal e literária', '読めば分かる — se ler, entende'],
        [
          'なら',
          'nara',
          'se, ligado a uma expressão nominal',
          '学生なら若い — se for estudante, é jovem',
        ],
        [
          'とき',
          'toki',
          'quando (substantivo + verbo na forma base)',
          '着いたとき食べる — quando chego, como',
        ],
        [
          'から',
          'kara',
          'porque, como partícula conjuntiva: a mesma forma que marca origem',
          '雨だから出ない — porque está chovendo, não saio',
        ],
      ],
      note: 'O japonês liga as orações com partículas, não com preposição nem com verbo: o que liga é と (e), から (porque) ou ので. Nas traduções da Bíblia a densidade desses conectivos é alta, e é por isso que o texto japonês parece truncado — a conjunção vem no fim da oração anterior, não no começo da seguinte.',
    },
    {
      caption: '仮定 (os três "se", lado a lado)',
      head: ['Forma', 'Como se reconhece', 'O que acontece com o verbo anterior'],
      rows: [
        ['たら (tara)', 'frase inteira virada', 'fica na forma que não flexiona'],
        ['ば (ba)', 'colada a um verbo na forma base', 'fica na forma que não flexiona'],
        [
          'なら (nara)',
          'colada a uma expressão nominal',
          'é o verbo de nome: o "ser" fica de fora',
        ],
        ['と (to)', 'depois de um verbo na forma base', 'é hipótese indireta: "se eu for…"'],
        ['なければ (nakereba)', 'negação do verbo + ば', 'a negação é que flexiona'],
      ],
      note: 'O erro clássico é flexionar o verbo que vem antes do "se". Em japonês ele fica na forma base ou na forma que só acrescenta る, う ou む: 雨が降るなら行きます, nunca 雨が降りますなら. Ver lições 8 e 20.',
    },
  ],
  numeral: [
    {
      caption: '数 (numerais)',
      head: ['Número', 'Sino-japonês (com contador)', 'Nativo (itens soltos)', 'Ordinal'],
      rows: [
        ['1', '一 ichi', 'hitori', '第一 dai-ichi'],
        ['2', '二 ni', 'futa', '第二 dai-ni'],
        ['3', '三 san', 'mitsu', '第三 dai-san'],
        ['4', '四 shi, yon', 'yottsu', '第四 dai-shi, dai-yon'],
        ['5', '五 go', 'itsutsu', '第五 dai-go'],
        ['6', '六 roku', 'muttsu', '第六 dai-roku'],
        ['7', '七 shichi, nana', 'nanatsu', '第七 dai-shichi, dai-nana'],
        ['8', '八 hachi', 'yatsu', '第八 dai-hachi'],
        ['9', '九 ku, kyū', 'kokonotsu', '第九 dai-kyū'],
        ['10', '十 jū', 'tō', '第十 dai-jū'],
        ['100', '百 hyaku', '— (o nativo não passa de 9)', '第一百 dai-hyaku'],
        ['1000', '千 sen', '— (o nativo não passa de 9)', '第一千 dai-sen'],
      ],
      note: 'O numeral se escreve em kanji, e é o contador que revela a leitura: o mesmo 三 vale san com contador (三本, três livros) e mitsu sem contador (三つ, três coisas). O 一 é a exceção — não entra em quase nenhum contador: ninguém diz 一本人; as pessoas se contam com hito e futari. Ver lições 2 e 5.',
    },
    {
      caption: '万進法 (a escala a partir de dez)',
      head: ['Forma', 'Leitura', 'Valor', 'Exemplo de escrita'],
      rows: [
        ['十', 'jū', '10', '十三 — 13'],
        ['百', 'hyaku', '100', '三百 — 300'],
        ['千', 'sen', '1.000', '二千 — 2.000'],
        ['万', 'man', '10.000', '三万 — 30.000'],
        ['億', 'oku', '100.000.000', '一億 — 100.000.000'],
        ['兆', 'chō', '10¹²', '一兆 — um trilhão'],
      ],
      note: 'De dez para cima não há um nome por algarismo: há multiplicação. 二千三百 (2.300) é dois mil e trezentos, escrito somando os valores — não existe "e" nem palavra para "cem". Ver lições 2 e 17.',
    },
  ],
};
