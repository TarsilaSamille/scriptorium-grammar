// Paradigmas das classes fechadas — ko.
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
      caption: '관사 없음 (não há artigo)',
      head: ['Tipo', 'Nota'],
      rows: [
        ['Artigo definido', 'não existe'],
        ['Artigo indefinido', 'não existe'],
        [
          'Plural',
          'não existe: um só vale para um e para muitos; quem precisa disso diz 전부 (tudo)',
        ],
        [
          'Partícula de tópico',
          '은/는 eun/neun — marca o assunto comentado, e às vezes sai traduzida como "o"',
        ],
        [
          'O que confunde',
          '이/가 e 을/를 não são artigo: declaram sujeito e objeto — é o português que precisa de artigo para dizer a mesma coisa',
        ],
      ],
      note: 'O coreano não tem artigo; a classe é um slot vazio — a mesma informação que a tabela do chinês e a do japonês dão. 은/는 marca tópico, não determinidade, e a definitude vem do contexto ou de 이/저 ("aquele conhecido").',
    },
  ],
  pronoun: [
    {
      caption: '대명사 (pronomes pessoais e honoríficos)',
      head: ['Pessoa', 'Singular', 'Plural'],
      rows: [
        ['1ª, tom neutro', '나 na — eu', '우리 uri — nós, incluindo o ouvinte'],
        [
          '1ª, tom humilde',
          '저 jeo — eu, falando de si a quem se responde com respeito',
          '저희 jeohui — nós, incluindo o ouvinte; 저들 jeodeul — nós, sem o ouvinte',
        ],
        ['2ª', '너 neo — tu, entre iguais e mais jovens', '너희 neoheui — vocês'],
        ['3ª', '그 geu — ele, ela', '그들 geudeul — eles, elas'],
        [
          '1ª, possessivo / sujeito',
          '내 nae',
          'contração de 나의 (meu, minha) ou forma de sujeito com 가: 내가 (eu)',
        ],
        [
          '1ª, humilde + tópico',
          '전 jeon — contração de 저는 (eu, com humildade + tópico)',
          '저는 jeoneun — não é pronome reflexivo',
        ],
        ['Recíproco', '서로 seoro — um ao outro', '서 seo é a raiz de 서다 (ficar de pé)'],
      ],
      note: 'O coreano não marca pessoa na terminação verbal: 가다 é o infinitivo “ir”, não “vou”. O sujeito costuma ser omitido e inferido pelo contexto ou por um pronome explícito.',
    },
    {
      caption: '지시대명사·의문대명사 (demonstrativos, interrogativos, indefinidos)',
      head: ['Tipo', 'Forma', 'Uso'],
      rows: [
        [
          'Demonstrativo, perto',
          '이 i, 이것 igeos, 이거 igeo',
          'este, isto: o que o falante considera perto ou sob controle',
        ],
        [
          'Demonstrativo, neutro',
          '그 geu, 그것 geugeos, 그거 geugeo',
          'esse, isso: o que o ouvinte já sabe, ou o que nenhum dos dois tem à vista',
        ],
        [
          'Demonstrativo, longe ou humilhado',
          '저 jeo, 저것 jeogeos, 저거 jeogeo',
          'aquele, aquilo: longe, ou o próprio falante em tom humilde',
        ],
        [
          'Demonstrativo como pronome pessoal',
          '이/그/저',
          'quem faz o verbo: "o que eu digo é que ele…", "é ele quem…"',
        ],
        [
          'Demonstrativo de lugar',
          '이쪽 ijjog, 그쪽 geujjog, 저쪽 jeojjog',
          'para cá, para lá, para lá (longe): 이쪽 문을 여세요, "abra a porta aqui"',
        ],
        [
          'Demonstrativo de tempo',
          '이때 ittae, 그때 geuttae, 저때 jeottae',
          'agora, então, naquela vez',
        ],
        ['Interrogativo de pessoa', '누구 nugu', 'quem'],
        [
          'Interrogativo de coisa',
          '무엇 mueos, 무언 mueon',
          'o que (무언 é a forma de "alguma coisa", como em 아무것도)',
        ],
        ['Interrogativo de lugar', '어디 eodi', 'onde'],
        ['Interrogativo de tempo', '언제 eonje', 'quando'],
        ['Interrogativo de causa', '왜 wae', 'por quê'],
        ['Interrogativo de modo', '어떻게 eotteohge', 'como'],
        ['Interrogativo de quantidade', '얼마 eolma', 'quanto'],
        [
          'Interrogativo/contador de número',
          '몇 myeoch',
          'quantos: 몇 명, "quantas pessoas" — exige o contador como um numeral',
        ],
        ['Interrogativo restritivo', '어떤 eotteon, 어느 eoneu', 'qual (dentro de um conjunto)'],
        ['Indefinido', '아무 amu', 'qualquer um — sozinho nunca significa "todo mundo"'],
        ['Indefinido distributivo', '각 gag', 'cada um (de cada)'],
        [
          'Possessivo como atributo',
          '나의 naui, 너의 neoui, 그의 geoui, 우리의 uouri, 너희 neoheui, 제 je',
          'meu, teu, seu, nosso, vosso, "meu" (de respeito); sem substantivo, todos também funcionam como pronomes',
        ],
        [
          'Reflexivo',
          '자신 jasin',
          'o próprio, a si mesmo (o possessivo de si, com registro formal)',
        ],
      ],
      note: '저 é deliberadamente ambíguo no coreano: colado à terminação do verbo é pronome pessoal de 1ª pessoa no tom humilde ("eu"), e sozinho é demonstrativo ("esse, aquele"). O mesmo texto pode ler as duas coisas; é a posição na frase que desambigua. 이/그/저, além disso, não são só demonstrativos: como pronome pessoal eles marcam o sujeito gramatical e se opõem a 은/는.',
    },
  ],
  preposition: [
    {
      caption: '전치사 없음 (não há preposição)',
      head: ['Tipo', 'Nota'],
      rows: [
        [
          'Preposição antes do nome',
          'não existe — e o coreano nem permite a ordem: a relação vem DEPOIS do nome',
        ],
        [
          'Preposição depois do nome',
          'também não: o que existe é a partícula (조사), que tem classe própria na tela ao lado',
        ],
        [
          'O que o português resolve com uma palavra',
          'de, para, com, em, desde — aqui são 에, 에서, 로/으로, 와/과, 까지/부터',
        ],
        [
          'Resto do chinês',
          'poucos vocábulos sino-coreanos, como 대 na forma hanja, ainda aparecem como preposição na escrita — herança, não sistema',
        ],
      ],
      note: 'O coreano não tem preposição: a classe é um slot vazio, e a informação é a própria ausência. Tudo o que uma preposição faz aqui é feito pela partícula posposta.',
    },
  ],
  particle: [
    {
      caption: '조사 (partículas que declaram função na frase)',
      head: ['Partícula', 'Uso'],
      rows: [
        ['은/는 eun/neun', 'tópico: aquilo de que a frase comenta. Não é artigo; opõe-se a 이/가'],
        ['이다/입니다 ida/imnida', 'cópula "ser/estar": liga o sujeito ao predicado (이로소이다, 이시니라)'],
        ['이/가 i/ga', 'sujeito: quem executa o verbo. 이/가 contrasta, 은/는 informa'],
        ['을/를 eul/reul', 'objeto direto'],
        ['에 e', 'destino (a), lugar (em), tempo (quando, durante)'],
        ['에서 eseo', 'lugar de ação ("trabalha em"), origem ("de casa"), ponto de partida'],
        ['안에 ane', 'locativo: "dentro de, em" (안 com partícula 에) — não é o advérbio 안 "não"'],
        ['에게 ege / 께 kke', 'destinatário, a alguém (com respeito; 께 é a forma colada da fala)'],
        ['에게서 egeseo / 한테 hante', 'de uma pessoa, de alguém (na escrita 한테 = 에게)'],
        ['한테서 hanteseo', 'de uma pessoa, na fala (a forma de registro é 에게서)'],
        [
          '로/으로 ro/euro',
          'meio (de trem, por), direção (para o lado de), instrumento (com a mão)',
        ],
        ['와/과 wa/gwa', 'junto com; como conjunção, "e" — colada ao verbo, vira 하고 hago'],
        [
          '로서 roseo / 로써 rosseo',
          'como ("no papel de"), com ("escrito como, com a mão") — a forma de 로/으로 com 서 ou 써',
        ],
        ['의 ui', 'genitivo, "de": liga um sintagma a outro, e é o núcleo da pilha do substantivo'],
        ['나/나마 na', 'partícula restritiva: "só" — a mesma palavra que serve de pronome "eu"'],
        ['든지 deunji', 'seja qual for (por exemplo, 어디든지, "onde quer que seja")'],
        ['이랑 irang', 'junto com, na fala (a forma de registro é 와/과)'],
        ['몰래 molrae', 'as furtivamente, sem ninguém saber'],
      ],
      note: 'O coreano não tem preposições: tudo o que o português escreve com uma palavra ANTES do nome é feito aqui com uma partícula DEPOIS do nome. Esta tabela aparece no app sob o rótulo genérico de "preposição", que é o slot que a taxonomia reserva para essa função — mas o que há aqui são partículas (조사). Cada uma tem duas formas: a dura, depois de consoante final, e a macia, depois de vogal.',
    },
    {
      caption: '보조사 (partículas que se somam a outra partícula)',
      head: ['Partícula', 'Uso'],
      rows: [
        ['도 do', 'também — soma-se a outra partícula, nunca aparece sozinho'],
        ['만 man', 'só, apenas — restringe'],
        ['까지 kkaji', 'até, o ponto final'],
        ['부터 buteo', 'desde, a partir de — o marco inicial'],
        ['보다 boda', 'do que, comparado a (complemento do comparativo)'],
        ['처럼 cheoreom', 'como, igual a'],
        ['만큼 mankeum', 'na medida em que, tanto quanto'],
        ['마다 mada', 'a cada (período): 날마다, todo dia'],
        ['조차 jocha', 'até mesmo, nem sequer (reforça a negação)'],
        ['마저 majeo', 'até (o último dos dois), por fim'],
        ['밖에 bakke', 'fora de, além de — e com negação, "só": 없밖에, "só isso"'],
        ['대로 daero', 'conforme, do jeito que'],
        [
          'Ordem na pilha',
          'partícula de caso → 도/만 → partícula de sentido: 친구에게만, "só a ele"',
        ],
      ],
      note: 'Estas são as partículas que o iniciante não sabe que existem, porque não aparecem em posição inicial e somam-se a outra partícula em vez de substituí-la. A ordem canônica é sempre a mesma: a partícula de caso vem primeiro, depois 도/만, e por último a partícula de sentido (까지, 부터, 처럼).',
    },
  ],
  conjunction: [
    {
      caption: '접속사 (conjunções independentes, escritas com espaço)',
      head: ['Conjunção', 'Função'],
      rows: [
        ['그리고 geurigo', 'e, e então'],
        ['그러나 geurona', 'mas, porém'],
        ['하지만 hajiman', 'mas (a mesma ideia, com o tom mais coloquial)'],
        ['또한 ttohan', 'além disso, e também'],
        ['그런데 geureonde', 'mas, e no entanto — abre a ressalva em vez de fechá-la'],
        ['그러면 geureomyeon', 'então, nesse caso'],
        ['그러니까 geureonikka', 'por isso, e é por isso que'],
        ['그러므로 geureomeuro', 'portanto (registro escrito)'],
        ['따라서 ttaraseo', 'portanto (registro escrito e formal)'],
        [
          '까닭에 kkadalge',
          'por causa de — "por causa" virado em substantivo, como em 생각할 까닭이 없다',
        ],
        [
          '그러니 geureoni / 그러기에 geureogie',
          'por isso, e por isso (o primeiro é mais polido e literário)',
        ],
        ['따라 ttara / 따라서 ttaraseo', 'conforme, de acordo com'],
        [
          '아서 aseo / 어서 eoseo',
          'três funções na mesma forma: "e" (sequência), "porque" e "e por isso que"',
        ],
        ['이라고 irago', 'diz que (citação do que alguém afirma)'],
        ['이라서 iraseo', 'porque, por conclusão'],
        ['만약 manyag / 만일 manil', 'se, caso'],
        ['또는 ttoneun / 혹은 hogeun', 'ou (혹는 é mais formal)'],
        ['아니면 animyeon', 'ou então, no caso contrário'],
        ['그럼 geureom', 'então (coloquial)'],
      ],
      note: 'O coreano tem duas famílias de conectivos e as duas são classe fechada: as independentes, escritas com espaço, e as desinências de ligação, coladas ao verbo. As independentes estão nesta tabela; as desinências, na tabela seguinte.',
    },
    {
      caption: '접속 어미 (desinências de ligação — a mesma função, colada ao verbo)',
      head: ['Desinência', 'Função'],
      rows: [
        ['-(으)니까', 'porque, com a causa explícita'],
        ['-(으)므로', 'porque (escrito; só com sujeito humano)'],
        ['-아서/어서', 'porque, e por isso que, e (a partícula que faz três trabalhos)'],
        ['-기 때문에', 'porque (com um substantivo à frente)'],
        ['-(으)면', 'se, quando (condicional)'],
        ['-(으)ㄹ 때', 'quando (com o substantivo em -ㄹ)'],
        ['-는데 / -은데 / -ㄴ데', 'revelação e contraste: "o fato é que", "embora", "e então"'],
        ['-는 대로', 'assim que, logo que'],
        ['-는 바람에', 'por causa de, com consequência que não se queria'],
        ['-(으)러', 'para que (finalidade)'],
        ['-도록', 'de modo que, até que'],
        ['-(으)면서', 'enquanto, ao mesmo tempo que'],
        ['-기 전에', 'antes que'],
        [
          '-자',
          'vamos: 해 보자. Hoje é um conectivo fixo de texto escrito, não uma conjunção autônoma',
        ],
      ],
      note: 'O item 는데 saiu da lista de membros porque não é uma palavra: é a partícula 은/는 colada a um final de verbo, e nunca aparece sozinha na escrita. 자 também saiu: hoje existe como conectivo fixo de texto escrito, e a lista antiga o tratava como conjunção autônoma sem que o coreano contemporâneo autorize essa leitura.',
    },
  ],
  numeral: [
    {
      caption: '한자어 수 (sino-coreano — para coisas)',
      head: ['Número', 'Forma', 'Observação'],
      rows: [
        ['1', '일 il', 'exige contador: 일 개, "um item" — il sozinho é "dia"'],
        ['1 (antes do contador)', '한 han', '한 개, uma vez (한 번): só aparece como atributo'],
        ['2', '이 i', 'atenção: 이 é também a partícula de sujeito e de tópico'],
        ['3', '삼 sam', ''],
        ['4', '사 sa', ''],
        ['5', '오 o', 'igual ao nativo'],
        ['6', '육 yug', ''],
        ['7', '칠 chil', ''],
        ['8', '팔 pal', 'igual ao nativo'],
        ['9', '구 gu', 'igual ao nativo'],
        [
          '10',
          '십 sib',
          'de 11 a 19 o dez muda de som (ver a lição 12: 12, 16 e 19 são as formas irregulares; o resto é tenso, sim-)',
        ],
        ['100', '백 baeg', ''],
        ['1.000', '천 cheon', ''],
        ['10.000', '만 man', 'atenção: 만 é também a partícula de "só"'],
        ['100.000.000', '억 eog', ''],
        ['10¹²', '조 jo', ''],
        ['10¹⁶', '경 gyeong', 'só em texto — e cuidado: 경 é também "bairro", "cenário"'],
      ],
      note: 'Conta coisas: minutos, horas escritas, meses, dias, moedas, anos, distâncias. Obrigatoriamente com contador (개, 명, 시, 살, 번…), nunca sozinho. A composição é posicional como nas línguas irmãs: 16 é 십육 — dez e seis, nunca seis e dez.',
    },
    {
      caption: '고유어 수 (nativo — para pessoas e para o que não se conta um a um)',
      head: ['Número', 'Forma', 'Observação'],
      rows: [
        ['1', '하나 hana', 'com contador nativo, ou sozinho como "cada" (하나만, "só um")'],
        ['2', '둘 dul', 'sozinho: 둘이, "os dois"'],
        ['3', '셋 ses', ''],
        ['4', '넷 nes', ''],
        ['5', '다섯 daseos', 'igual ao sino-coreano: 다섯 e 오, "cinco"'],
        ['6', '여섯 yeoseos', ''],
        ['7', '일곱 ilgob', ''],
        ['8', '여덟 yeodeolb', 'igual ao sino-coreano em som: 여덟 e 팔, "oito"'],
        ['9', '아홉 ahob', 'não coincide com o sino-coreano (구), apesar de soar quase igual'],
        ['10', '열 yeol', ''],
        ['11', '열한 yeolhan', 'a partir de 11 o "dez" vira 열'],
        [
          '20 / 30 / 40',
          '스물 seumul / 서른 seoreun / 마흔 maheun',
          'a unidade se junta ao dez: 31 é 서른하나, trinta e um',
        ],
        ['50 / 60 / 70', '쉰 swin / 예순 yesun / 일흔 ilheun', ''],
        ['80 / 90', '여든 yeodeun / 아흔 aheun', ''],
        [
          'Ordinal 1º',
          '첫째 cheosjjae',
          'obrigatório com pessoas: 첫째 사람, o primeiro (o sino-coreano daria 제일)',
        ],
        ['Ordinal 2º', '둘째 duljjae', ''],
        ['Ordinal 3º', '셋째 sesjjae', ''],
        ['Ordinal 4º', '넷째 nesjjae', ''],
        ['Ordinal 5º', '다섯째 daseosjjae', ''],
        [
          'Ordinais do 6º ao 10º',
          '여섯째 yeoseosjjae, 일곱째 ilgobjjae, 여덟째 yeodeolbjjae, 아홉째 ahobjjae, 열째 yeoljjae',
          'o mesmo padrão: número + 째',
        ],
      ],
      note: 'Conta pessoas — aí é obrigatório, sem exceção — e também o que não se conta um a um (idade, "um dia qualquer"). Fora da pessoa e da idade, o sino-coreano é obrigatório. A escolha entre os dois sistemas é de tipo de coisa, não de registro.',
    },
  ],
};
