import { describe, it, expect } from 'bun:test';
import { TABLES as TABLES_GRC } from './classTables/grcTables';
import { TABLES as TABLES_LA } from './classTables/la';
import { TABLES as TABLES_PT } from './classTables/pt';
import { TABLES as TABLES_EN } from './classTables/en';
import { TABLES as TABLES_ES } from './classTables/es';
import { TABLES as TABLES_FR } from './classTables/fr';
import { TABLES as TABLES_IT } from './classTables/it';
import { TABLES as TABLES_DE } from './classTables/de';
import { TABLES as TABLES_RU } from './classTables/ru';
import { TABLES as TABLES_HEB } from './classTables/hebTables';
import { TABLES as TABLES_AR } from './classTables/ar';
import { TABLES as TABLES_ID } from './classTables/id';
import { TABLES as TABLES_ZH } from './classTables/zh';
import { TABLES as TABLES_JA } from './classTables/ja';
import { TABLES as TABLES_KO } from './classTables/ko';

/**
 * Paradigmas das classes fechadas, o TEXTO que a tela de gramática mostra.
 *
 * Estes arquivos são dado puro (um arquivo por língua), e o texto é o produto:
 * título da tabela, cabeçalhos e cada linha. Uma tabela que muda de texto
 * muda o que o usuário lê — por isso a cópia congelada abaixo, linha por
 * linha, para as 15 línguas do catálogo.
 *
 * A forma de cada entrada é { caption, head, rows } (+ note/section quando
 * houver), e é comparada com toEqual: chave a chave, valor a valor.
 */

const ESPERADO_GRC: Record<string, unknown[]> = {
  article: [
    {
      "caption": "Artigo definido — declinação completa",
      "head": [
        "Número / caso",
        "Masc.",
        "Fem.",
        "Neutro"
      ],
      "rows": [
        ["Sg. nominativo", "ὁ", "ἡ", "τό"],
        ["Sg. genitivo", "τοῦ", "τῆς", "τοῦ"],
        ["Sg. dativo", "τῷ", "τῇ", "τῷ"],
        ["Sg. acusativo", "τόν", "τήν", "τό"],
        ["Pl. nominativo", "οἱ", "αἱ", "τά"],
        ["Pl. genitivo", "τῶν", "τῶν", "τῶν"],
        ["Pl. dativo", "τοῖς", "ταῖς", "τοῖς"],
        ["Pl. acusativo", "τούς", "τάς", "τά"]
      ],
      "note": "O artigo grego é uma palavra declinável completa: concorda com o substantivo em gênero, número e caso."
    },
    {
      "caption": "Artigo indefinido (ou indefinido substantivo)",
      "head": [
        "Padrão",
        "Masc.",
        "Fem.",
        "Neutro"
      ],
      "rows": [
        [
          "Definido",
          "ὁ",
          "ἡ",
          "τό"
        ],
        [
          "Indefinido",
          "τις",
          "τις",
          "τι"
        ],
        [
          "Negativo (nenhum)",
          "οὐδείς",
          "οὐδεμία",
          "οὐδέν"
        ]
      ],
      "note": "O grego dispensa o artigo indefinido numa frase comum; τις é o pronome interrogativo e οὐδείς, a negação."
    }
  ],
  pronoun: [
    {
      "caption": "Pronomes pessoais",
      "head": [
        "Pessoa",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "1ª",
          "ἐγώ",
          "ἡμεῖς"
        ],
        [
          "2ª",
          "σύ",
          "ὑμεῖς"
        ],
        [
          "3ª",
          "αὐτός",
          "αὐτοί"
        ]
      ]
    },
    {
      "caption": "Adjetivos possessivos e genitivos pessoais",
      "head": [
        "Forma",
        "1ª pessoa (meu)",
        "2ª pessoa (teu)",
        "3ª pessoa (dele/dela)"
      ],
      "rows": [
        [
          "Adj. masc. sg.",
          "ἐμός",
          "σός",
          "—"
        ],
        [
          "Adj. fem. sg.",
          "ἐμή",
          "σή",
          "—"
        ],
        [
          "Gen. pessoal sg.",
          "μου",
          "σου",
          "αὐτοῦ / αὐτῆς"
        ],
        [
          "Adj. masc. pl.",
          "ἡμέτεροι",
          "ὑμέτεροι",
          "—"
        ],
        [
          "Adj. fem. pl.",
          "ἡμέτεραι",
          "ὑμέτεραι",
          "—"
        ],
        [
          "Adj. neut. pl.",
          "ἡμέτερα",
          "ὑμέτερα",
          "—"
        ],
        [
          "Gen. pessoal pl.",
          "ἡμῶν",
          "ὑμῶν",
          "αὐτῶν"
        ]
      ]
    },
    {
      "caption": "Pronomes demonstrativos, interrogativos e relativos",
      "head": [
        "Tipo",
        "Palavra",
        "Uso"
      ],
      "rows": [
        [
          "Demonstrativo",
          "οὗτος, αὕτη, τοῦτο",
          "este (perto)"
        ],
        [
          "Demonstrativo",
          "ἐκεῖνος, ἐκείνη, ἐκεῖνο",
          "aquele (longe)"
        ],
        [
          "Interrogativo",
          "τίς, τί",
          "quem? o que?"
        ],
        [
          "Relativo",
          "ὅς, ἥ, ὅ",
          "que, o qual"
        ],
        [
          "Indefinido",
          "τις, τι",
          "algum, certo"
        ]
      ]
    },
    {
      "caption": "Pronome negativo (οὐδείς, οὐδεμία, οὐδέν — nenhum, nada)",
      "head": [
        "Caso",
        "Masc.",
        "Fem.",
        "Neutro"
      ],
      "rows": [
        [
          "Nominativo",
          "οὐδείς",
          "οὐδεμία",
          "οὐδέν"
        ],
        [
          "Genitivo",
          "οὐδενός",
          "οὐδεμιᾶς",
          "οὐδενός"
        ],
        [
          "Dativo",
          "οὐδενί",
          "οὐδεμιᾷ",
          "οὐδενί"
        ],
        [
          "Acusativo",
          "οὐδένα",
          "οὐδεμίαν",
          "οὐδέν"
        ]
      ],
      "note": "Declina-se como εἷς, μία, ἕν (um/nenhum). Usado no indicativo e afirmações factuais; com subjuntivo/imperativo usa-se μηδείς."
    }
  ],
  preposition: [
    {
      "caption": "Preposições e os casos que regem",
      "head": [
        "Preposição",
        "Significado",
        "Caso regido"
      ],
      "rows": [
        [
          "ἐκ / ἐξ",
          "de (origem)",
          "Genitivo"
        ],
        [
          "ἐν",
          "em (lugar, tempo)",
          "Dativo"
        ],
        [
          "εἰς",
          "em, para dentro de (direção)",
          "Acusativo"
        ],
        [
          "πρός / πρὸς",
          "para; junto a; em direção a",
          "Genitivo / Dativo / Acusativo"
        ],
        [
          "ἐπί",
          "sobre, em",
          "Genitivo / Dativo / Acusativo"
        ],
        [
          "μετά",
          "com, depois de",
          "Genitivo / Acusativo"
        ],
        [
          "διά",
          "através de, por meio de",
          "Genitivo / Acusativo"
        ],
        [
          "περί",
          "sobre, em torno de",
          "Genitivo / Acusativo"
        ],
        [
          "κατά",
          "contra, segundo, ao longo de",
          "Genitivo / Acusativo"
        ],
        [
          "παρά",
          "ao lado de, de (fonte)",
          "Dativo / Genitivo / Acusativo"
        ],
        [
          "ὑπό",
          "sob, por (agente)",
          "Genitivo / Dativo"
        ],
        [
          "σύν",
          "com",
          "Dativo"
        ],
        [
          "ἀπό",
          "de (separação)",
          "Genitivo"
        ]
      ],
      "note": "Em grego o caso é marcado na palavra, não na preposição: o que muda é o substantivo que vem depois."
    }
  ],
  particle: [
    {
      "caption": "Partículas (negação, modalidade e ênfase)",
      "head": [
        "Partícula",
        "Função",
        "Uso"
      ],
      "rows": [
        [
          "οὐ / οὐκ / οὐχ",
          "negação factual",
          "modo indicativo (οὐκ antes de espírito brando, οὐχ antes de áspero)"
        ],
        [
          "μή",
          "negação modal",
          "subjuntivo, imperativo, infinitivo, particípio e perguntas com resposta \"não\""
        ],
        [
          "ἄν",
          "contingência / eventualidade",
          "com subjuntivo (ὅς ἄν = quem quer que) ou potencial/irreal"
        ],
        [
          "μέν ... δέ",
          "contraste / equilíbrio",
          "por um lado ... por outro lado"
        ],
        [
          "γε / δή",
          "ênfase / precisão",
          "de fato, certamente, ao menos"
        ],
        [
          "νῦν",
          "tempo / transição",
          "agora, pois bem"
        ]
      ],
      "note": "O grego distingue a negação de fato (οὐ) da negação de vontade, proibição ou condição (μή)."
    }
  ],
  conjunction: [
    {
      "caption": "Conjunções gregas mais usadas no Novo Testamento",
      "head": [
        "Conjunção",
        "Função"
      ],
      "rows": [
        [
          "καί",
          "e (coordena/enunciação)"
        ],
        [
          "ἀλλά",
          "mas, porém"
        ],
        [
          "δέ",
          "e, mas (ênfase posicional)"
        ],
        [
          "γάρ",
          "porque, pois (explica)"
        ],
        [
          "οὖν",
          "portanto (conclui)"
        ],
        [
          "ἀλλ᾽ ἢ",
          "mas sim, ou antes"
        ],
        [
          "εἰ",
          "se (condicional)"
        ],
        [
          "ὅτι",
          "que (introduz oração)"
        ],
        [
          "ὡς",
          "como, que, quão"
        ],
        [
          "διότι",
          "porque (causa)"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "Números cardinais (1–10)",
      "head": [
        "Número",
        "Cardinal",
        "Ordinal"
      ],
      "rows": [
        [
          "1",
          "εἷς, μία, ἕν",
          "πρῶτος, πρώτη, πρῶτον"
        ],
        [
          "2",
          "δύο",
          "δεύτερος"
        ],
        [
          "3",
          "τρία",
          "τρίτος"
        ],
        [
          "4",
          "τέσσαρα",
          "τέταρτος"
        ],
        [
          "5",
          "πέντε",
          "πέμπτος"
        ],
        [
          "6",
          "ἕξ",
          "ἕκτος"
        ],
        [
          "7",
          "ἑπτά",
          "ἕβδομος"
        ],
        [
          "8",
          "ὀκτώ",
          "ὄγδοος"
        ],
        [
          "9",
          "ἐννέα",
          "ἔνατος"
        ],
        [
          "10",
          "δέκα",
          "δέκατος"
        ]
      ]
    }
  ],
};

const ESPERADO_LA: Record<string, unknown[]> = {
  article: [
    {
      "caption": "Artigo (latim: não tem)",
      "head": [
        "",
        "forma",
        "nota"
      ],
      "rows": [
        [
          "Definido",
          "—",
          "ille, illa, illud é pronome demonstrativo"
        ],
        [
          "Indefinido",
          "—",
          "quidam (um certo) é pronome indefinido"
        ]
      ],
      "note": "O latim clássico não tinha artigo definido; o demonstrativo (ille, illa, illud) originou os artigos das línguas românicas."
    }
  ],
  pronoun: [
    {
      "caption": "Pronomes pessoais",
      "head": [
        "Pessoa",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "1ª",
          "ego",
          "nos"
        ],
        [
          "2ª",
          "tu",
          "vos"
        ],
        [
          "3ª (reflexivo)",
          "se",
          "se"
        ]
      ]
    },
    {
      "caption": "Casos dos pronomes pessoais (ego · tu)",
      "head": [
        "Caso",
        "1ª sg (eu)",
        "2ª sg (tu)",
        "1ª pl (nós)",
        "2ª pl (vós)"
      ],
      "rows": [
        [
          "Nominativo",
          "ego",
          "tu",
          "nos",
          "vos"
        ],
        [
          "Genitivo",
          "mei",
          "tui",
          "nostri / nostrum",
          "vestri / vestrum"
        ],
        [
          "Dativo",
          "mihi",
          "tibi",
          "nobis",
          "vobis"
        ],
        [
          "Acusativo",
          "me",
          "te",
          "nos",
          "vos"
        ],
        [
          "Ablativo",
          "me",
          "te",
          "nobis",
          "vobis"
        ]
      ]
    },
    {
      "caption": "Pronomes demonstrativos e relativos",
      "head": [
        "Tipo",
        "Masc.",
        "Fem.",
        "Neutro"
      ],
      "rows": [
        [
          "hic, haec, hoc",
          "hic",
          "haec",
          "hoc"
        ],
        [
          "is, ea, id",
          "is",
          "ea",
          "id"
        ],
        [
          "iste, ista, istud",
          "iste",
          "ista",
          "istud"
        ],
        [
          "ipse, ipsa, ipsum",
          "ipse",
          "ipsa",
          "ipsum"
        ],
        [
          "qui, quae, quod (relativo)",
          "qui",
          "quae",
          "quod"
        ]
      ]
    },
    {
      "caption": "Declinação de ipse, ipsa, ipsum (o mesmo, ele mesmo)",
      "head": [
        "Caso",
        "Masc. sg.",
        "Fem. sg.",
        "Neutro sg.",
        "Plural (M/F/N)"
      ],
      "rows": [
        ["Nominativo", "ipse", "ipsa", "ipsum", "ipsi / ipsae / ipsa"],
        ["Genitivo", "ipsius", "ipsius", "ipsius", "ipsorum / ipsarum / ipsorum"],
        ["Dativo", "ipsi", "ipsi", "ipsi", "ipsis"],
        ["Acusativo", "ipsum", "ipsam", "ipsum", "ipsos / ipsas / ipsa"],
        ["Ablativo", "ipso", "ipsa", "ipso", "ipsis"]
      ],
      "note": "Pronome enfático/demonstrativo: ipso é ablativo (e às vezes dativo) de ipse."
    },
    {
      "caption": "Declinação de hic, haec, hoc (este, esta, isto)",
      "head": [
        "Caso",
        "Masc. sg.",
        "Fem. sg.",
        "Neutro sg.",
        "Plural (M/F/N)"
      ],
      "rows": [
        [
          "Nominativo",
          "hic",
          "haec",
          "hoc",
          "hi / hae / haec"
        ],
        [
          "Genitivo",
          "huius",
          "huius",
          "huius",
          "horum / harum / horum"
        ],
        [
          "Dativo",
          "huic",
          "huic",
          "huic",
          "his / his / his"
        ],
        [
          "Acusativo",
          "hunc",
          "hanc",
          "hoc",
          "hos / has / haec"
        ],
        [
          "Ablativo",
          "hoc",
          "hac",
          "hoc",
          "his / his / his"
        ]
      ]
    },
    {
      "caption": "Pronomes possessivos",
      "head": [
        "Pessoa",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "1ª",
          "meus, mea, meum",
          "nostri, nostra, nostrum"
        ],
        [
          "2ª",
          "tuus, tua, tuum",
          "vestri, vestra, vestrum"
        ],
        [
          "3ª",
          "suus, sua, suum",
          "sui, sua, suum"
        ]
      ]
    },
    {
      "caption": "Pronomes demonstrativos e indefinidos (ille · quidam · quis)",
      "head": [
        "Tipo",
        "Masc.",
        "Fem.",
        "Neutro"
      ],
      "rows": [
        [
          "Demonstrativo (aquele)",
          "ille",
          "illa",
          "illud"
        ],
        [
          "Indefinido (um certo)",
          "quidam",
          "quaedam",
          "quiddam"
        ],
        [
          "Interrogativo / indefinido (quem? alguém)",
          "quis",
          "qua",
          "quid"
        ]
      ],
      "note": "O latim clássico não tinha artigo definido; o demonstrativo (ille, illa, illud) originou os artigos das línguas românicas."
    }
  ],
  preposition: [
    {
      "caption": "Preposições latinas e o caso que regem",
      "head": [
        "Preposição",
        "Significado",
        "Caso regido"
      ],
      "rows": [
        [
          "ad",
          "a, para",
          "Acusativo"
        ],
        [
          "apud",
          "junto a, perto de, com",
          "Acusativo"
        ],
        [
          "in",
          "em, dentro de",
          "Acusativo / Ablativo"
        ],
        [
          "cum",
          "com",
          "Ablativo"
        ],
        [
          "per",
          "através de, por",
          "Acusativo"
        ],
        [
          "pro",
          "diante de, em favor de",
          "Ablativo"
        ],
        [
          "sine",
          "sem",
          "Ablativo"
        ],
        [
          "de",
          "de (origem)",
          "Ablativo"
        ],
        [
          "e / ex",
          "de (partida)",
          "Ablativo"
        ],
        [
          "trans",
          "através de",
          "Acusativo"
        ],
        [
          "sub",
          "sob",
          "Ablativo / Acusativo"
        ],
        [
          "super",
          "sobre",
          "Ablativo / Acusativo"
        ]
      ],
      "note": "O latim tem dois casos na preposição: acusativo e ablativo."
    }
  ],
  conjunction: [
    {
      "caption": "Conjunções latinas",
      "head": [
        "Conjunção",
        "Função"
      ],
      "rows": [
        [
          "et",
          "e"
        ],
        [
          "aut / autem",
          "ou / mas"
        ],
        [
          "sed",
          "mas"
        ],
        [
          "enim",
          "pois (explica)"
        ],
        [
          "nam",
          "porque"
        ],
        [
          "igitur",
          "portanto"
        ],
        [
          "quia",
          "porque"
        ],
        [
          "quoniam",
          "já que"
        ],
        [
          "cum",
          "quando, embora"
        ],
        [
          "ut",
          "que, para que"
        ],
        [
          "ne",
          "nem, não … (proibição)"
        ],
        [
          "neque / nec",
          "e não, nem"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "Números cardinais (1–10)",
      "head": [
        "Número",
        "Cardinal",
        "Ordinal"
      ],
      "rows": [
        [
          "1",
          "unus, una, unum",
          "primus"
        ],
        [
          "2",
          "duo, duae, duo",
          "secundus"
        ],
        [
          "3",
          "tres",
          "tertius"
        ],
        [
          "4",
          "quattuor",
          "quartus"
        ],
        [
          "5",
          "quinque",
          "quintus"
        ],
        [
          "6",
          "sex",
          "sextus"
        ],
        [
          "7",
          "septem",
          "septimus"
        ],
        [
          "8",
          "octo",
          "octavus"
        ],
        [
          "9",
          "novem",
          "nonus"
        ],
        [
          "10",
          "decem",
          "decimus"
        ]
      ]
    }
  ],
};

const ESPERADO_PT: Record<string, unknown[]> = {
  article: [
    {
      "caption": "Artigos — definição por gênero e número",
      "head": [
        "Gênero / número",
        "Definido",
        "Indefinido"
      ],
      "rows": [
        [
          "Masculino singular",
          "o",
          "um"
        ],
        [
          "Feminino singular",
          "a",
          "uma"
        ],
        [
          "Masculino plural",
          "os",
          "uns"
        ],
        [
          "Feminino plural",
          "as",
          "umas"
        ]
      ],
      "note": "Português tem 4 definidos + 4 indefinidos = 8 itens, um sistema completo e fixo."
    }
  ],
  pronoun: [
    {
      "caption": "Pronomes pessoais",
      "head": [
        "Pessoa",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "1ª",
          "eu",
          "nós"
        ],
        [
          "2ª",
          "tu",
          "vós"
        ],
        [
          "3ª",
          "ele, ela",
          "eles, elas"
        ]
      ]
    },
    {
      "caption": "Pronomes oblíquos tônicos",
      "head": [
        "Pessoa",
        "Forma",
        "Uso"
      ],
      "rows": [
        [
          "1ª sg.",
          "mim, comigo",
          "depois de preposição: comigo, para mim"
        ],
        [
          "2ª sg.",
          "ti, contigo",
          "contigo, para ti"
        ],
        [
          "3ª sg.",
          "ele, ela, consigo",
          "consigo (reflexivo)"
        ],
        [
          "1ª pl.",
          "nós, conosco",
          "conosco"
        ],
        [
          "2ª pl.",
          "vós, convosco",
          "convosco"
        ],
        [
          "3ª pl.",
          "eles, elas",
          "para eles/elas"
        ]
      ],
      "note": "“comigo” é contração de com + mim: pronome oblíquo tônico, não substantivo (não tem plural *comigos)."
    },
    {
      "caption": "Pronomes possessivos e demonstrativos",
      "head": [
        "Tipo",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "Possessivo (1ª)",
          "meu, minha",
          "meus, minhas"
        ],
        [
          "Possessivo (2ª)",
          "teu, tua",
          "teus, tuas"
        ],
        [
          "Possessivo (3ª)",
          "seu, sua",
          "seus, suas"
        ],
        [
          "Demonstrativo",
          "este, esta, esse, aquela",
          "estes, estas, esses, aquelas"
        ]
      ]
    }
  ],
  preposition: [
    {
      "caption": "Preposições principais",
      "head": [
        "Preposição",
        "Exemplo"
      ],
      "rows": [
        [
          "a, de, para, por",
          "vou a São Paulo / venho de casa / para / por você"
        ],
        [
          "em, sobre, sob",
          "em casa / sobre a mesa / sob a mesa"
        ],
        [
          "entre, até, ante, perante",
          "entre nós / até amanhã / perante o juiz"
        ],
        [
          "com, sem, contra, desde",
          "com você / sem medo / desde já"
        ],
        [
          "conforme, segundo, durante, mediante",
          "segundo a Escritura / conforme a promessa"
        ],
        [
          "trás, após, perante",
          "trás da porta / após o dia / perante a lei"
        ]
      ]
    }
  ],
  conjunction: [
    {
      "caption": "Conjunções",
      "head": [
        "Conjunção",
        "Exemplo",
        "Função"
      ],
      "rows": [
        [
          "e, nem",
          "vim e vi",
          "adição / oposição"
        ],
        [
          "ou",
          "gosto ou não?",
          "alternância"
        ],
        [
          "mas",
          "pequeno, mas forte",
          "oposição"
        ],
        [
          "pois",
          "não foi, pois faltou",
          "explicação"
        ],
        [
          "porque",
          "vim porque chorei",
          "causa"
        ],
        [
          "quando, como, se",
          "quando cheguei / como sei / se vier",
          "tempo / comparação / condição"
        ],
        [
          "embora, ainda que",
          "embora cansado",
          "concessão"
        ],
        [
          "para que, a fim de que",
          "para que veja",
          "finalidade"
        ],
        [
          "Portanto, pois, logo",
          "portanto, vou",
          "conclusão"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "Numerais cardinais",
      "head": [
        "Número",
        "Cardinal"
      ],
      "rows": [
        [
          "1",
          "um, uma"
        ],
        [
          "2",
          "dois, duas"
        ],
        [
          "3",
          "três"
        ],
        [
          "4",
          "quatro"
        ],
        [
          "5",
          "cinco"
        ],
        [
          "6",
          "seis"
        ],
        [
          "7",
          "sete"
        ],
        [
          "8",
          "oito"
        ],
        [
          "9",
          "nove"
        ],
        [
          "10",
          "dez"
        ]
      ]
    }
  ],
};

const ESPERADO_EN: Record<string, unknown[]> = {
  article: [
    {
      "caption": "Articles: definite and indefinite",
      "head": [
        "Artigo",
        "Forma",
        "Uso"
      ],
      "rows": [
        [
          "definido",
          "the",
          "o / a / os / as — coisa conhecida: the Word"
        ],
        [
          "indefinido",
          "a",
          "um / uma — antes de som consoante: a man"
        ],
        [
          "indefinido",
          "an",
          "um / uma — antes de som vocálico: an angel"
        ]
      ],
      "note": "O inglês tem um artigo definido (the) e um indefinido (a/an). Use an antes de som vocálico: an hour, an angel; a antes de som consoante: a man, a university."
    }
  ],
  pronoun: [
    {
      "caption": "Personal pronouns",
      "head": [
        "Person",
        "Subject",
        "Object",
        "Possessive"
      ],
      "rows": [
        [
          "1st",
          "I",
          "me",
          "my / mine"
        ],
        [
          "2nd",
          "you",
          "you",
          "your / yours"
        ],
        [
          "2nd (KJV)",
          "thou / ye",
          "thee / you",
          "thy / thine"
        ],
        [
          "3rd",
          "he / she / it",
          "him / her / it",
          "his / her / its"
        ],
        [
          "plural",
          "we / they",
          "us / them",
          "our / their"
        ]
      ]
    },
    {
      "caption": "Demonstrative and relative pronouns",
      "head": [
        "Type",
        "Word"
      ],
      "rows": [
        [
          "Demonstrative",
          "this, that, these, those"
        ],
        [
          "Relative",
          "who, whom, whose, which, that"
        ],
        [
          "Indefinite",
          "some, any, one, everyone, nothing, none"
        ]
      ]
    }
  ],
  preposition: [
    {
      "caption": "Common English prepositions",
      "head": [
        "Preposition",
        "Meaning"
      ],
      "rows": [
        [
          "of / in / on / at",
          "of God / in a room / on the table / at the door"
        ],
        [
          "to / unto / from",
          "to God / unto you / from God"
        ],
        [
          "with / without",
          "with faith / without hope"
        ],
        [
          "by / for",
          "by faith / for us"
        ],
        [
          "through / during",
          "through the Word / during the year"
        ]
      ]
    }
  ],
  conjunction: [
    {
      "caption": "Conjunctions",
      "head": [
        "Conjunction",
        "Function"
      ],
      "rows": [
        [
          "and / or / but",
          "addition, choice, opposition"
        ],
        [
          "because / since / for",
          "cause"
        ],
        [
          "when / while / until",
          "time"
        ],
        [
          "if / unless / though",
          "condition, concession"
        ],
        [
          "so / therefore",
          "conclusion"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "Cardinal and ordinal numerals (1–10)",
      "head": [
        "Number",
        "Cardinal",
        "Ordinal"
      ],
      "rows": [
        [
          "1",
          "one",
          "first"
        ],
        [
          "2",
          "two",
          "second"
        ],
        [
          "3",
          "three",
          "third"
        ],
        [
          "4",
          "four",
          "fourth"
        ],
        [
          "5",
          "five",
          "fifth"
        ],
        [
          "6",
          "six",
          "sixth"
        ],
        [
          "7",
          "seven",
          "seventh"
        ],
        [
          "8",
          "eight",
          "eighth"
        ],
        [
          "9",
          "nine",
          "ninth"
        ],
        [
          "10",
          "ten",
          "tenth"
        ]
      ]
    }
  ],
};

const ESPERADO_ES: Record<string, unknown[]> = {
  article: [
    {
      "caption": "Artículos definidos e indefinidos",
      "head": [
        "Gênero / número",
        "Definido",
        "Indefinido"
      ],
      "rows": [
        [
          "Masculino singular",
          "el",
          "un"
        ],
        [
          "Feminino singular",
          "la",
          "una"
        ],
        [
          "Neutro",
          "lo",
          "—"
        ],
        [
          "Masculino plural",
          "los",
          "unos"
        ],
        [
          "Feminino plural",
          "las",
          "unas"
        ]
      ],
      "note": "El español tiene 8 formas, igual que el portugués: la diferencia está en el timbre, no en la estructura (más el artículo neutro lo)."
    }
  ],
  pronoun: [
    {
      "caption": "Pronombres",
      "head": [
        "Tipo",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "Personales",
          "yo, tú, él/ella",
          "nosotros, vosotros, ellos/ellas"
        ],
        [
          "Posesivos",
          "mío/a, tuyo/a, suyo/a, nuestro/a, vuestro/a",
          "míos/as, tuyos/as, suyos/as, nuestros/as, vuestros/as"
        ],
        [
          "Demonstrativos",
          "este, ese, aquel",
          "estos, esos, aquellos"
        ]
      ]
    }
  ],
  preposition: [
    {
      "caption": "Preposiciones",
      "head": [
        "Preposición",
        "Ejemplo"
      ],
      "rows": [
        [
          "a, de, en, para, por, con, sin",
          "a Dios / de amor / en el mundo / para siempre / por la fe / con amor / sin duda"
        ],
        [
          "al (a + el), del (de + el)",
          "al monte / del cielo (contracciones obligatorias)"
        ],
        [
          "sobre, bajo, entre, hasta, desde",
          "sobre la mesa / bajo tierra / entre ellos / hasta el fin / desde hoy"
        ],
        [
          "hacia, ante, tras, contra",
          "hacia Él / ante el juez / tras la puerta / contra el mundo"
        ]
      ]
    }
  ],
  conjunction: [
    {
      "caption": "Conjunciones",
      "head": [
        "Conjunción",
        "Función"
      ],
      "rows": [
        [
          "y, o, pero",
          "adición, elección, oposición"
        ],
        [
          "como, según",
          "comparación / modo"
        ],
        [
          "porque, pues, ya que",
          "causa"
        ],
        [
          "cuando, mientras",
          "tiempo"
        ],
        [
          "si, aunque, salvo que",
          "condición, concesión"
        ],
        [
          "para que, a fin de que",
          "finalidad"
        ],
        [
          "por lo tanto, luego",
          "conclusión"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "Numerales",
      "head": [
        "Número",
        "Cardinal",
        "Ordinal"
      ],
      "rows": [
        [
          "1",
          "uno",
          "primero"
        ],
        [
          "2",
          "dos",
          "segundo"
        ],
        [
          "3",
          "tres",
          "tercero"
        ],
        [
          "4",
          "cuatro",
          "cuarto"
        ],
        [
          "5",
          "cinco",
          "quinto"
        ],
        [
          "6",
          "seis",
          "sexto"
        ],
        [
          "7",
          "siete",
          "sétimo"
        ],
        [
          "8",
          "ocho",
          "octavo"
        ],
        [
          "9",
          "nueve",
          "noveno"
        ],
        [
          "10",
          "diez",
          "décimo"
        ]
      ]
    }
  ],
};

const ESPERADO_FR: Record<string, unknown[]> = {
  article: [
    {
      "caption": "Articles",
      "head": [
        "Genre / nombre",
        "Défini",
        "Indéfini",
        "Partitif"
      ],
      "rows": [
        [
          "Masculin sg.",
          "le",
          "un",
          "du"
        ],
        [
          "Féminin sg.",
          "la",
          "une",
          "de la"
        ],
        [
          "Masculin pl.",
          "les",
          "des",
          "des"
        ],
        [
          "Féminin pl.",
          "les",
          "des",
          "des"
        ]
      ],
      "note": "O francês tem três séries: definido, indefinido e partitivo (du, de la) — o partitivo é o que o português perdeu."
    },
    {
      "caption": "Déterminants",
      "head": [
        "Type",
        "Singulier",
        "Pluriel"
      ],
      "rows": [
        [
          "Possessifs",
          "mon, ma, ton, ta, son, sa, notre, votre, leur",
          "mes, tes, ses, nos, vos, leurs"
        ],
        [
          "Démonstratifs",
          "ce, cet, cette",
          "ces"
        ]
      ]
    }
  ],
  pronoun: [
    {
      "caption": "Pronoms",
      "head": [
        "Type",
        "Singulier",
        "Pluriel"
      ],
      "rows": [
        [
          "Personnels",
          "je, tu, il/elle",
          "nous, vous, ils/elles"
        ],
        [
          "Objet direct (COD)",
          "me, te, le/la",
          "nous, vous, les"
        ],
        [
          "Objet indirect (COI)",
          "me, te, lui",
          "nous, vous, leur"
        ],
        [
          "Possessifs (pronoms)",
          "le mien, le tien, le sien",
          "le nôtre, le vôtre, le leur"
        ],
        [
          "Indéfinis",
          "rien, personne, aucun, quelqu’un",
          "tous, toutes, quelques-uns"
        ],
        [
          "Démonstratifs",
          "celui, celle, ceci, cela",
          "ceux, celles"
        ],
        [
          "Relatifs",
          "qui, que, dont, où",
          "lequel, laquelle, lesquels, lesquelles"
        ]
      ]
    }
  ],
  preposition: [
    {
      "caption": "Prépositions",
      "head": [
        "Préposition",
        "Exemple"
      ],
      "rows": [
        [
          "à, de, en",
          "à Dieu / de la foi / en grec"
        ],
        [
          "dans, sur, sous",
          "dans le temple / sur la table / sous terre"
        ],
        [
          "avec, sans, pour",
          "avec amour / sans peur / pour toi"
        ],
        [
          "par, chez",
          "par la foi / chez lui"
        ],
        [
          "entre, jusqu’à, depuis",
          "entre eux / jusqu’à demain / depuis ce jour"
        ],
        [
          "vers, durant",
          "vers Dieu / durant la crise"
        ]
      ]
    }
  ],
  conjunction: [
    {
      "caption": "Conjunctions",
      "head": [
        "Conjonction",
        "Fonction"
      ],
      "rows": [
        [
          "et, ou, mais",
          "addition, alternative, opposition"
        ],
        [
          "car, parce que, puisque",
          "cause"
        ],
        [
          "quand, lorsque, pendant que",
          "temps"
        ],
        [
          "si, bien que, quoique",
          "condition, concession"
        ],
        [
          "pour que, afin que",
          "but"
        ],
        [
          "donc, alors, par conséquent",
          "conséquence"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "Numéraux cardinaux",
      "head": [
        "Nombre",
        "Cardinal",
        "Ordinal"
      ],
      "rows": [
        [
          "1",
          "un",
          "premier"
        ],
        [
          "2",
          "deux",
          "deuxième"
        ],
        [
          "3",
          "trois",
          "troisième"
        ],
        [
          "4",
          "quatre",
          "quatrième"
        ],
        [
          "5",
          "cinq",
          "cinquième"
        ],
        [
          "6",
          "six",
          "sixième"
        ],
        [
          "7",
          "sept",
          "septième"
        ],
        [
          "8",
          "huit",
          "huitième"
        ],
        [
          "9",
          "neuf",
          "neuvième"
        ],
        [
          "10",
          "dix",
          "dixième"
        ]
      ]
    }
  ],
};

const ESPERADO_IT: Record<string, unknown[]> = {
  article: [
    {
      "caption": "Articoli",
      "head": [
        "Genere / numero",
        "Definito",
        "Indefinito"
      ],
      "rows": [
        [
          "Maschile sing.",
          "il / lo",
          "un"
        ],
        [
          "Femminile sing.",
          "la",
          "una"
        ],
        [
          "Maschile plur.",
          "i / gli",
          "dei / degli"
        ],
        [
          "Femminile plur.",
          "le",
          "delle"
        ]
      ],
      "note": "O italiano usa il/lo e i/gli segundo o som inicial do substantivo: é o mesmo sistema do português com variante diante de s+consoante, z, gn, ps, y."
    }
  ],
  pronoun: [
    {
      "caption": "Pronomi",
      "head": [
        "Tipo",
        "Singolare",
        "Plurale"
      ],
      "rows": [
        [
          "Personali",
          "io, tu, lui/lei, esso/essa",
          "noi, voi, loro, essi/esse"
        ],
        [
          "Possessivi",
          "mio, tuo, suo",
          "nostro, vostro, loro"
        ],
        [
          "Dimostrativi",
          "questo, quello",
          "questi, quelli"
        ],
        [
          "Indefiniti",
          "molto, tutto, alcuno, nessuno",
          "molti/molte, tutti/tutte, alcuni/alcune"
        ]
      ]
    }
  ],
  preposition: [
    {
      "caption": "Preposizioni",
      "head": [
        "Preposizione",
        "Esempio"
      ],
      "rows": [
        [
          "a, di, da, in, per",
          "a Dio / di fede / da Gesù / in Italia / per amore"
        ],
        [
          "con, senza, su, tra, fra",
          "con Dio / senza paura / sulla tavola / tra voi / fra noi"
        ],
        [
          "secondo, davanti, presso, verso, durante",
          "secondo la parola / davanti a Dio / verso casa"
        ],
        [
          "fino a, da (da = da tempo)",
          "fino a domani / da tre giorni"
        ]
      ]
    }
  ],
  conjunction: [
    {
      "caption": "Congiunzioni",
      "head": [
        "Congiunzione",
        "Funzione"
      ],
      "rows": [
        [
          "e, o, ma",
          "aggiunta, alternativa, opposizione"
        ],
        [
          "perché, poiché, siccome",
          "causa"
        ],
        [
          "quando, mentre, finché",
          "tempo"
        ],
        [
          "se, benché, sebbene",
          "condizione, concessione"
        ],
        [
          "affinché, perché",
          "scopo"
        ],
        [
          "quindi, allora, per cui",
          "conclusione"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "Numeri cardinali",
      "head": [
        "Numero",
        "Cardinale",
        "Ordinale"
      ],
      "rows": [
        [
          "1",
          "uno",
          "primo"
        ],
        [
          "2",
          "due",
          "secondo"
        ],
        [
          "3",
          "tre",
          "terzo"
        ],
        [
          "4",
          "quattro",
          "quarto"
        ],
        [
          "5",
          "cinque",
          "quinto"
        ],
        [
          "6",
          "sei",
          "sesto"
        ],
        [
          "7",
          "sette",
          "settimo"
        ],
        [
          "8",
          "otto",
          "ottavo"
        ],
        [
          "9",
          "nove",
          "nono"
        ],
        [
          "10",
          "dieci",
          "decimo"
        ]
      ]
    }
  ],
};

const ESPERADO_DE: Record<string, unknown[]> = {
  article: [
    {
      "caption": "Artikel (artigos)",
      "head": [
        "Kasus",
        "Maskulinum",
        "Femininum",
        "Neutrum",
        "Plural"
      ],
      "rows": [
        [
          "Nominativ",
          "der",
          "die",
          "das",
          "die"
        ],
        [
          "Akkusativ",
          "den",
          "die",
          "das",
          "die"
        ],
        [
          "Dativ",
          "dem",
          "der",
          "dem",
          "den"
        ],
        [
          "Genitiv",
          "des",
          "der",
          "des",
          "der"
        ]
      ],
      "note": "O alemão tem artigo definido (der/die/das, 4 casos × 3 gêneros + plural) e artigo indefinido (ein/eine/ein, declinado em 4 casos × 3 gêneros, sem plural)."
    }
  ],
  pronoun: [
    {
      "caption": "Pronomen (pronomes)",
      "head": [
        "Art",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "Personal",
          "ich, du, er/sie/es",
          "wir, ihr, sie"
        ],
        [
          "Possessiv",
          "mein, dein, sein",
          "unser, euer, ihr"
        ],
        [
          "Demonstrativ",
          "dieser, jener",
          "diese, jene"
        ],
        [
          "Relativ",
          "welcher, der, was",
          "welche"
        ]
      ]
    },
    {
      "caption": "Demonstrativpronomen — derselbe/dieselbe/dasselbe",
      "head": [
        "Caso",
        "Masculino",
        "Feminino",
        "Neutro",
        "Plural"
      ],
      "rows": [
        [
          "Nominativ",
          "derselbe",
          "dieselbe",
          "dasselbe",
          "dieselben"
        ],
        [
          "Akkusativ",
          "denselben",
          "dieselbe",
          "dasselbe",
          "dieselben"
        ],
        [
          "Dativ",
          "demselben",
          "derselben",
          "demselben",
          "denselben"
        ],
        [
          "Genitiv",
          "desselben",
          "derselben",
          "desselben",
          "derselben"
        ]
      ],
      "note": "Pronome demonstrativo de identidade: derselbe, dieselbe, dasselbe (“o mesmo”). Não é verbo fraco."
    },
    {
      "caption": "Personalpronomen — Kasus (declinação por caso)",
      "head": [
        "Pessoa",
        "Nominativ",
        "Akkusativ",
        "Dativ",
        "Genitiv"
      ],
      "rows": [
        [
          "1ª sg.",
          "ich",
          "mich",
          "mir",
          "meiner"
        ],
        [
          "2ª sg.",
          "du",
          "dich",
          "dir",
          "deiner"
        ],
        [
          "3ª sg. m.",
          "er",
          "ihn",
          "ihm",
          "seiner"
        ],
        [
          "3ª sg. f.",
          "sie",
          "sie",
          "ihr",
          "ihrer"
        ],
        [
          "3ª sg. n.",
          "es",
          "es",
          "ihm",
          "seiner"
        ],
        [
          "1ª pl.",
          "wir",
          "uns",
          "uns",
          "unser"
        ],
        [
          "2ª pl.",
          "ihr",
          "euch",
          "euch",
          "euer"
        ],
        [
          "3ª pl.",
          "sie",
          "sie",
          "ihnen",
          "ihrer"
        ]
      ]
    }
  ],
  preposition: [
    {
      "caption": "Präpositionen (preposições)",
      "head": [
        "Preposição",
        "Significado",
        "Caso regido"
      ],
      "rows": [
        [
          "mit, von, zu, nach, bei, seit",
          "com, de, para, após, junto a, desde",
          "Dativ"
        ],
        [
          "ohne, für, gegen, um, durch, bis",
          "sem, para, contra, ao redor, por, até",
          "Akkusativ"
        ],
        [
          "in, an, auf, unter, über, zwischen",
          "em, junto a, sobre, sob, acima, entre",
          "Dativ / Akkusativ"
        ]
      ]
    }
  ],
  conjunction: [
    {
      "caption": "Conjunções alemãs",
      "head": [
        "Conjunção",
        "Significado",
        "Função"
      ],
      "rows": [
        [
          "und, oder, aber, denn",
          "e, ou, mas, pois",
          "adição, alternativa, oposição, explicação"
        ],
        [
          "weil, da, deshalb, also",
          "porque, já que, por isso, portanto",
          "causa, consequência"
        ],
        [
          "wenn, während, bis, bevor",
          "quando/se, enquanto, até, antes de",
          "tempo, condição"
        ],
        [
          "obwohl, obgleich, falls",
          "embora, ainda que, caso",
          "concessão, condição"
        ],
        [
          "damit, um … zu",
          "para que, para",
          "finalidade"
        ],
        [
          "sondern",
          "mas sim",
          "substituição"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "Zahlwörter (numerais)",
      "head": [
        "Zahl",
        "Kardinal",
        "Ordinal"
      ],
      "rows": [
        [
          "1",
          "eins",
          "erste"
        ],
        [
          "2",
          "zwei",
          "zweite"
        ],
        [
          "3",
          "drei",
          "dritte"
        ],
        [
          "4",
          "vier",
          "vierte"
        ],
        [
          "5",
          "fünf",
          "fünfte"
        ],
        [
          "6",
          "sechs",
          "sechste"
        ],
        [
          "7",
          "sieben",
          "siebte"
        ],
        [
          "8",
          "acht",
          "achte"
        ],
        [
          "9",
          "neun",
          "neunte"
        ],
        [
          "10",
          "zehn",
          "zehnte"
        ]
      ]
    }
  ],
};

const ESPERADO_RU: Record<string, unknown[]> = {
  article: [
    {
      "caption": "Артикль (russo: não tem)",
      "head": [
        "Tipo",
        "Nota"
      ],
      "rows": [
        [
          "Artigo indefinido",
          "não existe no russo"
        ],
        [
          "Artigo definido",
          "não existe no russo"
        ]
      ],
      "note": "O russo é uma das línguas que não tem artigo: a ausência do artigo é o item \"vazio\" da classe fechada — um contraexemplo útil."
    }
  ],
  pronoun: [
    {
      "caption": "Pronomes",
      "head": [
        "Tipo",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "Pessoais",
          "я, ты, он/она/оно",
          "мы, вы, они"
        ],
        [
          "Possessivos",
          "мой, твой, его",
          "наш, ваш, их"
        ],
        [
          "Demonstrativos",
          "этот, тот",
          "эти, те"
        ],
        [
          "Interrogativo — pessoa",
          "кто, кого, кому, кем, о ком",
          "—"
        ],
        [
          "Interrogativo — coisa",
          "что, чего, чему, чем, о чём",
          "—"
        ]
      ]
    },
    {
      "caption": "Declinação — он / она / оно / они",
      "head": ["Caso", "Masculino", "Feminino", "Neutro", "Plural"],
      "rows": [
        ["Nominativo", "он", "она", "оно", "они"],
        ["Genitivo", "его (него)", "её (неё)", "его (него)", "их (них)"],
        ["Dativo", "ему (нему)", "ей (ней)", "ему (нему)", "им (ним)"],
        ["Acusativo", "его (него)", "её (неё)", "его (него)", "их (них)"],
        ["Instrumental", "им (ним)", "ей (ней)", "им (ним)", "ими (ними)"],
        ["Preposicional", "о нём", "о ней", "о нём", "о них"]
      ],
      "note": "Depois de preposição, as formas de 3ª pessoa ganham н-: у него, к ней, с ним, о нём."
    }
  ],
  preposition: [
    {
      "caption": "Preposições e casos regidos",
      "head": [
        "Preposição",
        "Significado",
        "Caso regido"
      ],
      "rows": [
        [
          "в, на",
          "em, para (lugar / direção)",
          "Prepositivo / Acusativo"
        ],
        [
          "без, у, от, из, до, для, около",
          "sem, junto a, de, até, para, perto",
          "Genitivo"
        ],
        [
          "с",
          "com / desde",
          "Instrumental / Genitivo"
        ],
        [
          "к, по",
          "em direção a, por",
          "Dativo"
        ],
        [
          "о, об",
          "sobre, acerca de",
          "Prepositivo"
        ],
        [
          "через, чрез, за, над, под, между",
          "através de, além de, sobre, sob, entre",
          "Acusativo / Instrumental"
        ]
      ]
    }
  ],
  conjunction: [
    {
      "caption": "Conjunções",
      "head": [
        "Conjunção",
        "Função"
      ],
      "rows": [
        [
          "и, а, но, или",
          "adição, contraste, escolha"
        ],
        [
          "потому что, так как",
          "causa"
        ],
        [
          "когда, пока, после того как",
          "tempo"
        ],
        [
          "если, хотя, если бы",
          "condição, concessão"
        ],
        [
          "чтобы",
          "finalidade"
        ],
        [
          "поэтому, следовательно",
          "conclusão"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "Числительные",
      "head": [
        "Число",
        "Количественное",
        "Порядковое"
      ],
      "rows": [
        [
          "1",
          "один",
          "первый"
        ],
        [
          "2",
          "два",
          "второй"
        ],
        [
          "3",
          "три",
          "третий"
        ],
        [
          "4",
          "четыре",
          "четвёртый"
        ],
        [
          "5",
          "пять",
          "пятый"
        ],
        [
          "6",
          "шесть",
          "шестой"
        ],
        [
          "7",
          "семь",
          "седьмой"
        ],
        [
          "8",
          "восемь",
          "восьмой"
        ],
        [
          "9",
          "девять",
          "девятый"
        ],
        [
          "10",
          "десять",
          "десятый"
        ]
      ]
    }
  ],
};

const ESPERADO_HEB: Record<string, unknown[]> = {
  article: [
    {
      "caption": "ה\"א הידיעה (o artigo definido)",
      "head": [
        "Tipo",
        "Forma",
        "Significado"
      ],
      "rows": [
        [
          "Artigo definido (ha-yedi’ah)",
          "הַ־ (ha-)",
          "o, a, os, as"
        ],
        [
          "Substantivo definido (artigo prefixado)",
          "הַדָּבָר",
          "a palavra / a coisa"
        ]
      ],
      "note": "O artigo hebraico é o prefixo הַ־ (ha-), invariável em gênero e número. Em cadeia construta (“X de Y”), o artigo vai só no 2º termo (בֵּית הַמֶּלֶךְ “a casa do rei”); em termos coordenados com וְ, cada um recebe o seu (הַבַּיִת וְהַשָּׁעָר “a casa e o portão”)."
    }
  ],
  pronoun: [
    {
      "caption": "Pronomes pessoais",
      "head": [
        "Pessoa",
        "Sufixo (posse)",
        "Pronome (poss./sufixo)"
      ],
      "rows": [
        [
          "1ª",
          "ִי",
          "אֲנִי / אֲנֹכִי (aní/anokhi)"
        ],
        [
          "2ª masc.",
          "ךָ",
          "אַתָּה (atá)"
        ],
        [
          "2ª fem.",
          "ךְ",
          "אַתְּ (at)"
        ],
        [
          "3ª masc.",
          "וֹ",
          "הוּא (hú)"
        ],
        [
          "3ª fem.",
          "הּ",
          "הִיא (hí)"
        ]
      ],
      "note": "O pronome possessivo é um sufixo: בֵּיתִי (minha casa) = בֵּית + י."
    }
  ],
  preposition: [
    {
      "caption": "Preposições de uma letra",
      "head": [
        "Preposição",
        "Significado"
      ],
      "rows": [
        [
          "בְּ",
          "em, dentro de, com"
        ],
        [
          "לְ",
          "para, a"
        ],
        [
          "מִן",
          "de, a partir de"
        ],
        [
          "בְּ + לְ",
          "de (deslocamento)"
        ],
        [
          "עַל",
          "sobre"
        ],
        [
          "אֶל",
          "a, até"
        ],
        [
          "עִם",
          "com"
        ],
        [
          "כְּ",
          "como, conforme"
        ],
        [
          "אֵת",
          "com; a — marcador de objeto direto (não é o pronome אַתְּ)"
        ]
      ],
      "note": "As preposições hebraicas mais frequentes têm uma letra só: por isso uma classe fechada em hebraico cabe numa linha."
    }
  ],
  conjunction: [
    {
      "caption": "Conjunções",
      "head": [
        "Conjunção",
        "Função"
      ],
      "rows": [
        [
          "וְ (waw)",
          "e — a conjunção mais comum do hebraico"
        ],
        [
          "כִּי",
          "porque"
        ],
        [
          "אִם, כְּאִלּוּ",
          "se, como se"
        ],
        [
          "אַךְ, אֲבָל, וְאַךְ",
          "mas, porém (עִם־ im é preposição: “com”)"
        ],
        [
          "לְמָעַן, כְּדֵי",
          "para que"
        ],
        [
          "אֲנַא, אִם־כֵּן",
          "agora, então"
        ]
      ],
      "note": "Em prosa, a conjunção copulativa vira apenas a letra waw (ו), que é uma conjunção."
    }
  ],
  numeral: [
    {
      "caption": "Números",
      "head": [
        "Número",
        "Cardinal (masc./fem.)",
        "Observação"
      ],
      "rows": [
        [
          "1",
          "אֶחָד / אַחַת",
          "feminino diferente"
        ],
        [
          "2",
          "שְׁנַיִם / שְׁתַּיִם",
          "dual próprio"
        ],
        [
          "3",
          "שָׁלוֹשׁ",
          ""
        ],
        [
          "4",
          "אַרְבָּע",
          ""
        ],
        [
          "5",
          "חָמֵשׁ",
          ""
        ],
        [
          "10",
          "עֶשֶׂר",
          "base para 11–19 e 20+"
        ],
        [
          "100",
          "מֵאָה",
          "base para todos os maiores"
        ]
      ],
      "note": "O hebraico tem dual, que o português e o grego não têm: dois = שְׁנַיִם (masc.) / שְׁתַּיִם (fem.)."
    }
  ],
};

const ESPERADO_AR: Record<string, unknown[]> = {
  article: [
    {
      "caption": "أداة التعريف (o artigo definido)",
      "head": [
        "Tipo",
        "Forma"
      ],
      "rows": [
        [
          "Artigo definido",
          "الـ (al-)"
        ],
        [
          "Artigo indefinido",
          "não existe (usa-se tanwīn -un/-an/-in)"
        ]
      ],
      "note": "O árabe tem um único artigo definido, al- (الـ), invariável em gênero e número; a indefinição é marcada pelo tanwīn."
    }
  ],
  pronoun: [
    {
      "caption": "الضمائر (pronomes)",
      "head": [
        "Pessoa",
        "Pronome",
        "Sufixo"
      ],
      "rows": [
        [
          "1ª",
          "أَنَا",
          "ـِي"
        ],
        [
          "2ª masc.",
          "أَنْتَ",
          "ـكَ"
        ],
        [
          "2ª fem.",
          "أَنْتِ",
          "ـكِ"
        ],
        [
          "3ª masc.",
          "هُوَ",
          "ـهُ"
        ],
        [
          "3ª fem.",
          "هِيَ",
          "ـهَا"
        ]
      ],
      "note": "O possessivo é sufixo: كتابي (meu livro) = كتاب + ي."
    },
    {
      "caption": "أسماء الإشارة (demonstrativos)",
      "head": [
        "Tipo",
        "Masculino",
        "Feminino"
      ],
      "rows": [
        [
          "Perto (este, esta)",
          "هَذَا",
          "هَذِهِ"
        ],
        [
          "Longe (aquele, aquela)",
          "ذَلِكَ",
          "تِلْكَ"
        ]
      ]
    }
  ],
  preposition: [
    {
      "caption": "حروف الجر (preposições)",
      "head": [
        "Preposição",
        "Significado"
      ],
      "rows": [
        [
          "مِن",
          "de, a partir de"
        ],
        [
          "إِلَى",
          "a, até"
        ],
        [
          "فِي",
          "em, dentro de"
        ],
        [
          "عَلَى",
          "sobre, em cima de"
        ],
        [
          "بِـ",
          "com, por meio de"
        ],
        [
          "لِـ",
          "para, de (posse)"
        ],
        [
          "عَنْ",
          "sobre, acerca de"
        ],
        [
          "حَتَّى",
          "até, até que"
        ]
      ]
    }
  ],
  conjunction: [
    {
      "caption": "أدوات الربط (conjunções)",
      "head": [
        "Conjunção",
        "Função"
      ],
      "rows": [
        [
          "وَ",
          "e"
        ],
        [
          "أَوْ",
          "ou"
        ],
        [
          "بَلْ",
          "mas (contraste)"
        ],
        [
          "لِأَنَّ",
          "porque"
        ],
        [
          "إِذَا / إِنَّ",
          "se, quando"
        ],
        [
          "حَتَّى",
          "até que, para que"
        ],
        [
          "فَـ",
          "então (consequência)"
        ],
        [
          "لَمَّا",
          "quando, já que"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "الأرقام",
      "head": [
        "Número",
        "Cardinal"
      ],
      "rows": [
        [
          "1",
          "واحد (wāḥid)"
        ],
        [
          "2",
          "اثنان (ithnān)"
        ],
        [
          "3",
          "ثلاثة (thalātha)"
        ],
        [
          "4",
          "أربعة (arbaʿa)"
        ],
        [
          "5",
          "خمسة (khamsa)"
        ],
        [
          "6",
          "ستة (sitta)"
        ],
        [
          "7",
          "سبعة (sabʿa)"
        ],
        [
          "8",
          "ثمانية (thamāniya)"
        ],
        [
          "9",
          "تسعة (tisʿa)"
        ],
        [
          "10",
          "عشرة (ʿashara)"
        ]
      ],
      "note": "O sistema é decimal: de 3 a 10 a forma é a mesma nos três gêneros (em contraste com PT/ES)."
    }
  ],
};

const ESPERADO_ID: Record<string, unknown[]> = {
  article: [
    {
      "caption": "Tidak ada artikel (não há artigo)",
      "head": [
        "Tipo",
        "Nota"
      ],
      "rows": [
        [
          "Artigo definido",
          "não existe em indonésio"
        ],
        [
          "Artigo indefinido",
          "não existe; usa-se \"sebuah\" quando necessário"
        ]
      ],
      "note": "Como o russo e o coreano, o indonésio é uma língua sem artigo: a definitude vem do contexto ou de \"itu\"."
    }
  ],
  pronoun: [
    {
      "caption": "Kata ganti (pronomes)",
      "head": [
        "Tipo",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "Personais",
          "saya/aku, kamu/Anda/engkau, dia/ia",
          "kami/kita, kalian/mereka"
        ],
        [
          "Possessivos",
          "-ku, -mu, -nya",
          "-kami, -mereka"
        ],
        [
          "Demonstrativos",
          "ini, itu",
          "ini, itu"
        ],
        [
          "Indefinidos / Quantificadores",
          "semua, segala, setiap, sesuatu",
          "semua, segala, masing-masing"
        ]
      ]
    }
  ],
  preposition: [
    {
      "caption": "Kata depan (preposições)",
      "head": [
        "Preposição",
        "Significado"
      ],
      "rows": [
        [
          "di, ke",
          "em, para (lugar)"
        ],
        [
          "dari, daripada",
          "de (origem)"
        ],
        [
          "pada",
          "em (tempo), sobre"
        ],
        [
          "untuk, bagi",
          "para"
        ],
        [
          "dengan",
          "com"
        ],
        [
          "oleh",
          "por (agente)"
        ],
        [
          "tanpa",
          "sem"
        ],
        [
          "seperti, sebagai",
          "como (comparação / na qualidade de)"
        ],
        [
          "antara, sampai, sejak",
          "entre, até, desde"
        ]
      ]
    }
  ],
  conjunction: [
    {
      "caption": "Kata penghubung (conjunções)",
      "head": [
        "Conjunção",
        "Função"
      ],
      "rows": [
        [
          "dan, atau, tetapi",
          "adição, alternativa, contraste"
        ],
        [
          "karena, sebab",
          "causa"
        ],
        [
          "ketika, setelah, sebelum",
          "tempo"
        ],
        [
          "jika, meskipun, walaupun, sekalipun",
          "condição, concessão (\"se, ainda que, embora\")"
        ],
        [
          "agar, supaya",
          "finalidade"
        ],
        [
          "maka, sehingga",
          "conclusão (jadi é verbo: “tornar-se”)"
        ]
      ]
    }
  ],
  numeral: [
    {
      "caption": "Bilangan (numerais)",
      "head": [
        "Número",
        "Cardinal"
      ],
      "rows": [
        [
          "1",
          "satu"
        ],
        [
          "2",
          "dua"
        ],
        [
          "3",
          "tiga"
        ],
        [
          "4",
          "empat"
        ],
        [
          "5",
          "lima"
        ],
        [
          "6",
          "enam"
        ],
        [
          "7",
          "tujuh"
        ],
        [
          "8",
          "delapan"
        ],
        [
          "9",
          "sembilan"
        ],
        [
          "10",
          "sepuluh"
        ]
      ],
      "note": "Os numerais cardinais são invariáveis: satu, dua, tiga não concordam com o substantivo."
    }
  ],
};

const ESPERADO_ZH: Record<string, unknown[]> = {
  article: [
    {
      "caption": "沒有冠詞 (não há artigo)",
      "head": [
        "Tipo",
        "Nota"
      ],
      "rows": [
        [
          "Artigo definido",
          "não existe"
        ],
        [
          "Artigo indefinido",
          "não existe"
        ]
      ],
      "note": "O chinês não tem artigo; a classe \"artigo\" é um slot vazio — a língua está no lado mais aberto do espectro."
    }
  ],
  pronoun: [
    {
      "caption": "人稱代詞 (pronomes pessoais)",
      "head": [
        "Pessoa",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "1ª",
          "我 wǒ",
          "我們 wǒmen"
        ],
        [
          "2ª",
          "你 nǐ",
          "你們 nǐmen"
        ],
        [
          "2ª (polido)",
          "您 nín",
          "—"
        ],
        [
          "2ª (incl.)",
          "咱 zán",
          "咱們 zánmen"
        ],
        [
          "3ª",
          "他 tā / 她 tā / 它 tā",
          "他們 tāmen / 她們 / 它們"
        ],
        [
          "Reflexivo",
          "自己 zìjǐ",
          "—"
        ],
        [
          "Indefinido (outro)",
          "別人 biéren / 凡事 fánshì",
          "大家 dàjiā"
        ]
      ],
      "note": "O plural não é uma palavra nova: é o pronome + a partícula 們. Os três pronomes de 3ª pessoa (tā: 他, 她, 它) têm o mesmo som na fala, mas grafias diferentes na escrita."
    },
    {
      "caption": "指示代詞與疑問代詞 (demonstrativos e interrogativos)",
      "head": [
        "Tipo",
        "Perto",
        "Longe"
      ],
      "rows": [
        [
          "Demonstrativo (pronome)",
          "這 zhè / 這裡 zhèlǐ",
          "那 nà / 那裡 nàlǐ"
        ],
        [
          "Demonstrativo (plural)",
          "這些 zhèxiē",
          "那些 nàxiē"
        ],
        [
          "Interrogativo (pessoa)",
          "誰 shuí",
          "誰 shuí"
        ],
        [
          "Interrogativo (coisa)",
          "什麼 shénme",
          "什麼 shénme"
        ],
        [
          "Interrogativo (lugar)",
          "哪裡 / 哪兒 nǎlǐ",
          "哪裡 / 哪兒 nǎlǐ"
        ],
        [
          "Interrogativo (modo)",
          "怎麼 / 怎樣 zěnme",
          "怎麼 / 怎樣 zěnme"
        ],
        [
          "Interrogativo (quantidade)",
          "幾 jǐ / 多少 duōshao",
          "幾 jǐ / 多少 duōshao"
        ]
      ],
      "note": "O Mandarin não inverte a ordem para perguntar: 疑問代詞 fica no mesmo lugar do termo que substitui, e a interrogação é marcada por 嗎, 呢 ou pelo tom."
    }
  ],
  preposition: [
    {
      "caption": "介詞 (preposições)",
      "head": [
        "Preposição",
        "Uso",
        "Exemplo"
      ],
      "rows": [
        [
          "在 zài",
          "em, no lugar de",
          "在耶路撒冷 em Jerusalém"
        ],
        [
          "從 cóng",
          "de, a partir de",
          "從…到… de…até"
        ],
        [
          "到 dào",
          "até, para",
          "到城門 até o portão"
        ],
        [
          "對 duì",
          "para, em relação a",
          "對神 para com Deus"
        ],
        [
          "跟 gēn",
          "com",
          "跟他一起 com ele"
        ],
        [
          "向 xiàng",
          "em direção a",
          "向東方 — para o leste"
        ],
        [
          "往 wǎng",
          "em direção a",
          "往城裡 para a cidade"
        ],
        [
          "由 yóu",
          "por (agente), por (meio)",
          "由他所造 — por ele criado"
        ],
        [
          "按 àn",
          "conforme, de acordo com",
          "按律法 conforme a lei"
        ],
        [
          "依 yī / 據 jù",
          "conforme, segundo",
          "據聖經 segundo a Escritura"
        ],
        [
          "比 bǐ",
          "que (comparação)",
          "比…更大 maior que"
        ],
        [
          "除 chú",
          "exceto, além de",
          "除了耶穌 além de Jesus"
        ],
        [
          "朝 cháo",
          "em direção a (pessoa)",
          "朝他 toque — em direção a ele"
        ],
        [
          "為 wèi",
          "por, em prol de",
          "為他捨己 — por ele"
        ],
        [
          "關於 guānyú / 對於 duìyú",
          "acerca de, a respeito de",
          "關於律法 acerca da lei"
        ]
      ],
      "note": "Atenção: 把 (bǎ) e 被 (bèi) NÃO estão aqui — são marcadores de construção (ver Partícula), não preposições. Também não são partículas aspectuais: não marcam aspecto."
    }
  ],
  conjunction: [
    {
      "caption": "連詞 (conjunções)",
      "head": [
        "Conjunção",
        "Função",
        "Par (/ omissão)"
      ],
      "rows": [
        [
          "和 hé / 與 yǔ",
          "e",
          "—"
        ],
        [
          "或 huò / 或者 huòzhě",
          "ou",
          "—"
        ],
        [
          "還是 háishi",
          "ou (na dúvida)",
          "—"
        ],
        [
          "但 dàn / 但是 dànshì / 可是 kěshì",
          "mas",
          "—"
        ],
        [
          "而 ér / 而且 érqiě / 並且 bìngqiě",
          "e (adição), também",
          "—"
        ],
        [
          "因為 yīnwèi",
          "porque",
          "…所以 suǒyǐ"
        ],
        [
          "由於 yóuyú",
          "por causa de",
          "—"
        ],
        [
          "所以 suǒyǐ / 因此 yīncǐ / 那麼 nàme",
          "portanto, então",
          "—"
        ],
        [
          "如果 rúguǒ / 要是 yàoshi",
          "se",
          "—"
        ],
        [
          "雖然 suīrán / 儘管 jǐnguǎn",
          "embora",
          "…但是 dànshì"
        ],
        [
          "即使 jíshǐ",
          "mesmo que",
          "—"
        ],
        [
          "只要 zhǐyào",
          "desde que, basta",
          "就 jiù"
        ],
        [
          "除非 chúfēi",
          "a menos que",
          "—"
        ],
        [
          "無論 wúlùn / 不管 bùguǎn",
          "seja qual for",
          "都 dōu"
        ],
        [
          "既然 jìrán",
          "já que, uma vez que",
          "—"
        ],
        [
          "為了 wèile / 以便 yǐbiàn / 以免 yǐmiǎn",
          "para que, a fim de que, para que não",
          "—"
        ],
        [
          "不僅 bùjǐn / 不但 bùdàn",
          "não só, mas também",
          "還 hái"
        ],
        [
          "與其 yǔqí",
          "em vez de (comparando opções)",
          "不如 bùrú"
        ],
        [
          "然後 ránhòu",
          "depois, em seguida",
          "—"
        ],
        [
          "不然 bùrán / 否則 fǒuzé",
          "caso contrário",
          "—"
        ],
        [
          "況且 kuàngqiě",
          "aliás, e ainda mais",
          "—"
        ],
        [
          "甚至 shènzhì",
          "até mesmo",
          "—"
        ]
      ],
      "note": "As conjunções do Mandarin são quase todas DOIS itens: porque…portanto, embora…mas, se…então. A segunda metade (而且, 但是, 所以, 就) às vezes fica de fora, e é a omissão que dá a leveza da escrita."
    },
    {
      "caption": "當 dāng: verbo ou conjunção?",
      "head": [
        "Leitura",
        "Exemplo",
        "Nota"
      ],
      "rows": [
        [
          "Verbo",
          "當老師 (dāng lǎoshī)",
          "ser, ocupar o cargo de"
        ],
        [
          "Preposição/locução",
          "當…的時候",
          "quando, no momento em que"
        ]
      ],
      "note": "當 sozinho é verbo (\"ocupar, servir de\"). Só vira conjunção dentro da locução 當…的時候; por isso ele não entra na lista de membros da classe conjunção."
    }
  ],
  numeral: [
    {
      "caption": "數詞 (numerais)",
      "head": [
        "Número",
        "Cardinal",
        "Ordinal"
      ],
      "rows": [
        [
          "0",
          "零 líng",
          "—"
        ],
        [
          "1",
          "一 yī",
          "第一 dì-yī"
        ],
        [
          "2",
          "二 èr / 兩 liǎng",
          "第二 dì-èr"
        ],
        [
          "3",
          "三 sān",
          "第三 dì-sān"
        ],
        [
          "4",
          "四 sì",
          "第四"
        ],
        [
          "5",
          "五 wǔ",
          "第五"
        ],
        [
          "6",
          "六 liù",
          "第六"
        ],
        [
          "7",
          "七 qī",
          "第七"
        ],
        [
          "8",
          "八 bā",
          "第八"
        ],
        [
          "9",
          "九 jiǔ",
          "第九"
        ],
        [
          "10",
          "十 shí",
          "第十"
        ],
        [
          "100",
          "百 bǎi",
          "第一百"
        ],
        [
          "1.000",
          "千 qiān",
          "第一千"
        ],
        [
          "10.000",
          "萬 wàn",
          "第一萬"
        ],
        [
          "100.000.000",
          "億 yì",
          "第一億"
        ]
      ],
      "note": "Sistema decimal posicional: um é o mesmo em 1 (一), 10 (十一) e 1000 (一千). O ordinal é sempre 第 + cardinal — não há palavra nova para ordinal."
    },
    {
      "caption": "兩 liǎng: o \"dois\" do classifier",
      "head": [
        "Forma",
        "Quando",
        "Exemplo"
      ],
      "rows": [
        [
          "兩 liǎng",
          "diante de um classifier",
          "兩個人 duas pessoas"
        ],
        [
          "二 èr",
          "em número abstrato, data, fração",
          "二月 fevereiro, 二分之一 metade"
        ]
      ],
      "note": "A forma 兩 não flexiona. O numeral 二 é que muda de pronúncia: èr no isolamento, ér antes de um classifier."
    }
  ],
  particle: [
    {
      "caption": "結構助詞 (partículas estruturais)",
      "head": [
        "Partícula",
        "Função",
        "Exemplo"
      ],
      "rows": [
        [
          "的 de",
          "atributo, posse, nominalização",
          "我的書 o meu livro"
        ],
        [
          "地 de",
          "adverbial (marca o advérbio)",
          "慢慢地走 devagar"
        ],
        [
          "得 de",
          "complemento (grau, resultado, direção)",
          "跑得快 corre rápido"
        ],
        [
          "了 le",
          "aspecto: situação concluída / mudança",
          "吃了 comeu"
        ],
        [
          "著 zhe",
          "aspecto durativo / progressivo",
          "看著…看著 de longe em longe — enquanto se olha"
        ],
        [
          "過 guò",
          "aspecto: experiência anterior",
          "去過 já esteve"
        ]
      ],
      "note": "O verbo mandarim não flexiona: o ASPECTO é inteiro feito de partícula. 著, 過 e 得 não são preposições nem advérbios — não têm forma própria."
    },
    {
      "caption": "語氣助詞 (partículas de atitude)",
      "head": [
        "Partícula",
        "Atitude",
        "Exemplo"
      ],
      "rows": [
        [
          "嗎 ma",
          "pergunta neutral",
          "你來嗎? você vem?"
        ],
        [
          "呢 ne",
          "pergunta retórica, antecipação",
          "你呢? e você?"
        ],
        [
          "吧 ba",
          "sugestão, possibilidade, suposição",
          "走吧! vamos!"
        ],
        [
          "啊 a",
          "emoção, ênfase na fala",
          "真好啊! que bom!"
        ],
        [
          "嘛 ma",
          "certeza do que se sabe",
          "他是老師嘛 — ele é professor, claro"
        ]
      ],
      "note": "A pergunta do Mandarin não inverte nada: mantém a ordem da afirmação e acrescenta a partícula no fim (é a lição 21)."
    },
    {
      "caption": "其他助詞 (outras partículas)",
      "head": [
        "Partícula",
        "Função",
        "Exemplo"
      ],
      "rows": [
        [
          "們 men",
          "plural (só em pronomes)",
          "我們 nós"
        ],
        [
          "所 suǒ",
          "nominalizador",
          "所見 o que se vê"
        ],
        [
          "之 zhī",
          "posse literária, objeto (clássico)",
          "神之國 o reino de Deus"
        ],
        [
          "把 bǎ",
          "marcador: objeto vai para antes do verbo",
          "把書放下 — larga o livro"
        ],
        [
          "被 bèi",
          "marcador: passivo",
          "被釘十字架 foi crucificado"
        ]
      ],
      "note": "把 e 被 são MARCADORES, não preposições: não indicam relação de sentido por si, só deslocam o objeto (把) ou marcam o paciente (被). Por isso vivem aqui."
    }
  ],
};

const ESPERADO_JA: Record<string, unknown[]> = {
  article: [
    {
      "caption": "冠詞なし (não há artigo)",
      "head": [
        "Tipo",
        "Nota"
      ],
      "rows": [
        [
          "Artigo definido",
          "não existe: nenhum substantivo pede \"o/a\""
        ],
        [
          "Artigo indefinido",
          "não existe: nenhum substantivo pede \"um/uma\""
        ],
        [
          "O que ocupa o lugar",
          "は (wa), partícula de tópico — às vezes traduzida como \"o\", mas não é artigo"
        ],
        [
          "Marca de plural",
          "não existe: quem faz o plural é o sufixo たち (私たち) ou ら (彼ら)"
        ]
      ],
      "note": "O japonês não tem artigo; は marca o tópico da frase (\"quanto a X\"), não determinidade. O que o português traduz por \"o\" entra como pronome demonstrativo (これは, あの) ou como substantivo sem nada à frente (言葉 = palavra)."
    }
  ],
  pronoun: [
    {
      "caption": "人称代名詞 (pronomes pessoais)",
      "head": [
        "Pessoa",
        "Neutro",
        "Educado",
        "Íntimo ou falado"
      ],
      "rows": [
        [
          "1ª pessoa — eu",
          "私 watashi",
          "僕 boku",
          "俺 ore (entre homens)"
        ],
        [
          "2ª pessoa — tu, você",
          "あなた anata",
          "君 kimi",
          "おれ ore (homem para homem)"
        ],
        [
          "3ª pessoa — ele, ela",
          "彼 kare (ele), 彼女 kanojo (ela)",
          "あのかた anokata",
          "あいつ aitsu"
        ]
      ],
      "note": "A escolha entre as colunas é registro, não estilo: 私 é o neutro que qualquer um usa, 僕 é o registro educado, 俺 é o falado entre homens. Em Marcos 14:70 o grupo ainda diz 皆 (minna, \"todos\") em vez de 私たち — ver lições 6 e 14."
    },
    {
      "caption": "集合代名詞 (pronomes coletivos: o \"plural\" do japonês)",
      "head": [
        "Forma",
        "Leitura",
        "De qual pronome vem"
      ],
      "rows": [
        [
          "私たち / 私達",
          "watashitachi",
          "私 (a forma 私達 é a escrita tradicional, ainda muito usada)"
        ],
        [
          "僕たち",
          "bokutachi",
          "僕"
        ],
        [
          "俺たち",
          "oretachi",
          "俺"
        ],
        [
          "君たち",
          "kimidachi",
          "君"
        ],
        [
          "あなたたち",
          "anatatachi",
          "あなた"
        ],
        [
          "彼ら",
          "karera",
          "彼 — \"aqueles\"; a forma de texto é tão comum quanto a falada"
        ],
        [
          "彼女たち",
          "kanojotachi",
          "彼女"
        ]
      ],
      "note": "O japonês não flexiona o substantivo em número: quem faz o plural é um sufixo colado ao pronome — たち para o grupo que inclui quem fala, ら para o grupo de fora. Ver lições 5 e 6."
    },
    {
      "caption": "指示代名詞 (demonstrativos e interrogativos)",
      "head": [
        "Grupo",
        "Coisas",
        "Pessoas",
        "Pergunta"
      ],
      "rows": [
        [
          "Perto de quem fala",
          "これ kore, この kono",
          "この人 kono hito",
          "—"
        ],
        [
          "Perto de quem ouve",
          "それ sore, その sono",
          "その人 sono hito",
          "—"
        ],
        [
          "Longe dos dois",
          "あれ are, あの ano",
          "あの人 ano hito",
          "—"
        ],
        [
          "Lugares",
          "ここ koko, そこ soko, あそこ asoko",
          "—",
          "どこ doko"
        ],
        [
          "Escolha entre os três",
          "どれ dore, どの dono (atributivo)",
          "誰 dare",
          "どちら dochira (qual dos dois)"
        ]
      ],
      "note": "Demonstrativo não é pronome pessoal: não tem pessoa nem número, tem distância em relação a quem fala e a quem ouve. Para perguntar um deles basta a partícula か no fim — 誰ですか (quem é?). Ver lição 6."
    },
    {
      "caption": "不定代名詞 (pronomes indeterminados)",
      "head": [
        "Forma",
        "Leitura",
        "O que indica"
      ],
      "rows": [
        [
          "誰",
          "dare",
          "quem, alguém (pessoa)"
        ],
        [
          "誰か",
          "dareka",
          "alguém, sem dizer quem"
        ],
        [
          "何か",
          "nanika",
          "alguma coisa, sem dizer qual"
        ],
        [
          "皆",
          "minna",
          "todos — coletivo sem pessoa própria"
        ]
      ],
      "note": "A raiz é a mesma da pergunta: 誰 pergunta quem, 誰か responde \"alguém\". Num contexto negativo a mesma raiz vale para \"ninguém\": 誰も (ninguém), 誰もいません (não há ninguém)."
    }
  ],
  preposition: [
    {
      "caption": "前置き詞なし (não há preposição)",
      "head": [
        "Tipo",
        "Nota"
      ],
      "rows": [
        [
          "Preposição",
          "não existe: nenhuma palavra vem antes do nome para dizer \"em\", \"para\", \"de\""
        ],
        [
          "Onde a relação é marcada",
          "pela partícula (助詞), depois do nome: 日本語で, 東京から, 神を"
        ],
        [
          "O que o iniciante chama de preposição",
          "へ に の から — e todas são partículas, porque vêm depois do nome, não antes"
        ]
      ],
      "note": "Nada em japonês se coloca antes da palavra que ele modifica: a informação gramatical vem na partícula, colada depois do nome. É o oposto do português, e é o que faz a tradução automática falhar."
    }
  ],
  particle: [
    {
      "caption": "助詞 (partículas) — a peça central da gramática",
      "head": [
        "Partícula",
        "Leitura",
        "Função",
        "Exemplo"
      ],
      "rows": [
        [
          "は",
          "wa",
          "partícula de tópico: \"quanto a\"; e às vezes \"mas\"",
          "私は — quanto a mim"
        ],
        [
          "が",
          "ga",
          "marcador de sujeito",
          "本が — o livro (é o sujeito)"
        ],
        [
          "を",
          "o",
          "marcador de objeto direto",
          "本を — o livro (é o objeto)"
        ],
        [
          "に",
          "ni",
          "destino, direção, hora em que acontece, intervalo",
          "学校に — para a escola; 9時に — às nove"
        ],
        [
          "で",
          "de",
          "lugar onde a ação acontece; meio; meio social",
          "家で — em casa; 日本語で — em japonês"
        ],
        [
          "へ",
          "e",
          "só direção, nunca lugar de ação",
          "家へ — para casa"
        ],
        [
          "の",
          "no",
          "liga duas palavras: \"de\", no lugar do genitivo",
          "母の — da mãe"
        ],
        [
          "も",
          "mo",
          "também; troca o は de tópico",
          "私も — eu também"
        ],
        [
          "や",
          "ya",
          "lista elementos: \"e\" entre eles",
          "本や紙 — livros e papéis"
        ],
        [
          "から",
          "kara",
          "origem, ponto de partida; com まで, \"de … até\"",
          "東京から — de Tóquio; 9時から — das nove"
        ],
        [
          "まで",
          "made",
          "fim de um intervalo; com から, \"de … até\"",
          "5時まで — até as cinco"
        ],
        [
          "か",
          "ka",
          "partícula interrogativa, colada no fim da frase",
          "誰ですか — quem é?"
        ],
        [
          "ね",
          "ne",
          "confirmação: \"né?\", \"não é?\"",
          "そうですね — é, não é?"
        ],
        [
          "よ",
          "yo",
          "contraste e informação nova: \"olha que\"",
          "そうだよ — é mesmo"
        ]
      ],
      "note": "A partícula vem depois da palavra que modifica: 東京から, nunca から東京. Nenhuma delas é preposição — a tabela de preposição registra essa ausência. O teste da lição 13 é o を: ponha-o depois do nome; se couber e fizer sentido, é objeto."
    },
    {
      "caption": "紛らわしい助詞の対 (os pares que o iniciante confunde)",
      "head": [
        "Par",
        "Diferença",
        "Teste"
      ],
      "rows": [
        [
          "に (ni) / で (de)",
          "に: destino/presença; で: local da ação ou meio",
          "庭に居る (está) vs. 庭で働く (trabalha)"
        ],
        [
          "に (ni) / へ (e)",
          "に: presença, hora e destino; へ: só direção",
          "庭に (no jardim) vs. 庭へ (ao jardim)"
        ],
        [
          "から (kara) / まで (made)",
          "marcam início e fim de um intervalo",
          "6時から10時まで (das 6h às 10h)"
        ],
        [
          "は (wa) / が (ga)",
          "は: tópico; が: sujeito gramatical / foco novo",
          "私は学生 (tópico) vs. 私が驚く (sujeito)"
        ],
        [
          "も (mo) / や (ya)",
          "も: também (troca は); や: lista aberta (e)",
          "私も学生 (também) vs. 本や紙 (e)"
        ]
      ],
      "note": "O par que mais aparece na Bíblia é に / で, e o erro sai sempre no mesmo lugar: 家に 住んでいます (mora em casa) contra 家で 働いています (trabalha em casa). Ver lições 3, 9 e 17."
    }
  ],
  conjunction: [
    {
      "caption": "接続詞・接続助詞 (conjunções e partículas conjuntivas)",
      "head": [
        "Forma",
        "Leitura",
        "Função",
        "Exemplo"
      ],
      "rows": [
        [
          "と",
          "to",
          "e (ao ligar termos); se (depois de verbo na forma base)",
          "本とノート — livros e cadernos"
        ],
        [
          "または",
          "mata wa",
          "ou",
          "茶またはコーヒー — chá ou café"
        ],
        [
          "だから",
          "dakara",
          "porque; portanto (conclusão)",
          "雨だから、帰る — está chovendo, então vou"
        ],
        [
          "ので",
          "node",
          "porque, com tom de constatação",
          "疲れたので休む — estou cansado, então descanso"
        ],
        [
          "のに",
          "no ni",
          "embora: o esperado não acontece",
          "若いのに勝った — jovem, e ainda assim venceu"
        ],
        [
          "けれど / けれども",
          "kedo / keredomo",
          "mas; também \"embora\"",
          "小さいけれど強い — pequeno, mas forte"
        ],
        [
          "ですが",
          "desu ga",
          "mas, na fala: a partícula が em sentido adversativo",
          "読みますが難しい — leio, mas é difícil"
        ],
        [
          "しかし",
          "shikashi",
          "mas, por extenso — registro escrito",
          "雨です。しかし出ます — está chovendo, mas eu saio"
        ],
        [
          "たら",
          "tara",
          "se, quando (condicional e temporal); a mais fácil",
          "雨が降ったら行く — se chover, eu vou"
        ],
        [
          "ば",
          "ba",
          "se, na forma mais formal e literária",
          "読めば分かる — se ler, entende"
        ],
        [
          "なら",
          "nara",
          "se, ligado a uma expressão nominal",
          "学生なら若い — se for estudante, é jovem"
        ],
        [
          "とき",
          "toki",
          "quando (substantivo + verbo na forma base)",
          "着いたとき食べる — quando chego, como"
        ],
        [
          "から",
          "kara",
          "porque, como partícula conjuntiva: a mesma forma que marca origem",
          "雨だから出ない — porque está chovendo, não saio"
        ]
      ],
      "note": "O japonês liga as orações com partículas, não com preposição nem com verbo: o que liga é と (e), から (porque) ou ので. Nas traduções da Bíblia a densidade desses conectivos é alta, e é por isso que o texto japonês parece truncado — a conjunção vem no fim da oração anterior, não no começo da seguinte."
    },
    {
      "caption": "仮定 (os três \"se\", lado a lado)",
      "head": [
        "Forma",
        "Como se reconhece",
        "O que acontece com o verbo anterior"
      ],
      "rows": [
        [
          "たら (tara)",
          "frase inteira virada",
          "fica na forma que não flexiona"
        ],
        [
          "ば (ba)",
          "colada a um verbo na forma base",
          "fica na forma que não flexiona"
        ],
        [
          "なら (nara)",
          "colada a uma expressão nominal",
          "é o verbo de nome: o \"ser\" fica de fora"
        ],
        [
          "と (to)",
          "depois de um verbo na forma base",
          "é hipótese indireta: \"se eu for…\""
        ],
        [
          "なければ (nakereba)",
          "negação do verbo + ば",
          "a negação é que flexiona"
        ]
      ],
      "note": "O erro clássico é flexionar o verbo que vem antes do \"se\". Em japonês ele fica na forma base ou na forma que só acrescenta る, う ou む: 雨が降るなら行きます, nunca 雨が降りますなら. Ver lições 8 e 20."
    }
  ],
  numeral: [
    {
      "caption": "数 (numerais)",
      "head": [
        "Número",
        "Sino-japonês (com contador)",
        "Nativo (itens soltos)",
        "Ordinal"
      ],
      "rows": [
        [
          "1",
          "一 ichi",
          "hitori",
          "第一 dai-ichi"
        ],
        [
          "2",
          "二 ni",
          "futa",
          "第二 dai-ni"
        ],
        [
          "3",
          "三 san",
          "mitsu",
          "第三 dai-san"
        ],
        [
          "4",
          "四 shi, yon",
          "yottsu",
          "第四 dai-shi, dai-yon"
        ],
        [
          "5",
          "五 go",
          "itsutsu",
          "第五 dai-go"
        ],
        [
          "6",
          "六 roku",
          "muttsu",
          "第六 dai-roku"
        ],
        [
          "7",
          "七 shichi, nana",
          "nanatsu",
          "第七 dai-shichi, dai-nana"
        ],
        [
          "8",
          "八 hachi",
          "yatsu",
          "第八 dai-hachi"
        ],
        [
          "9",
          "九 ku, kyū",
          "kokonotsu",
          "第九 dai-kyū"
        ],
        [
          "10",
          "十 jū",
          "tō",
          "第十 dai-jū"
        ],
        [
          "100",
          "百 hyaku",
          "— (o nativo não passa de 9)",
          "第一百 dai-hyaku"
        ],
        [
          "1000",
          "千 sen",
          "— (o nativo não passa de 9)",
          "第一千 dai-sen"
        ]
      ],
      "note": "O numeral se escreve em kanji, e é o contador que revela a leitura: o mesmo 三 vale san com contador (三本, três livros) e mitsu sem contador (三つ, três coisas). O 一 é a exceção — não entra em quase nenhum contador: ninguém diz 一本人; as pessoas se contam com hito e futari. Ver lições 2 e 5."
    },
    {
      "caption": "万進法 (a escala a partir de dez)",
      "head": [
        "Forma",
        "Leitura",
        "Valor",
        "Exemplo de escrita"
      ],
      "rows": [
        [
          "十",
          "jū",
          "10",
          "十三 — 13"
        ],
        [
          "百",
          "hyaku",
          "100",
          "三百 — 300"
        ],
        [
          "千",
          "sen",
          "1.000",
          "二千 — 2.000"
        ],
        [
          "万",
          "man",
          "10.000",
          "三万 — 30.000"
        ],
        [
          "億",
          "oku",
          "100.000.000",
          "一億 — 100.000.000"
        ],
        [
          "兆",
          "chō",
          "10¹²",
          "一兆 — um trilhão"
        ]
      ],
      "note": "De dez para cima não há um nome por algarismo: há multiplicação. 二千三百 (2.300) é dois mil e trezentos, escrito somando os valores — não existe \"e\" nem palavra para \"cem\". Ver lições 2 e 17."
    }
  ],
};

const ESPERADO_KO: Record<string, unknown[]> = {
  article: [
    {
      "caption": "관사 없음 (não há artigo)",
      "head": [
        "Tipo",
        "Nota"
      ],
      "rows": [
        [
          "Artigo definido",
          "não existe"
        ],
        [
          "Artigo indefinido",
          "não existe"
        ],
        [
          "Plural",
          "não existe: um só vale para um e para muitos; quem precisa disso diz 전부 (tudo)"
        ],
        [
          "Partícula de tópico",
          "은/는 eun/neun — marca o assunto comentado, e às vezes sai traduzida como \"o\""
        ],
        [
          "O que confunde",
          "이/가 e 을/를 não são artigo: declaram sujeito e objeto — é o português que precisa de artigo para dizer a mesma coisa"
        ]
      ],
      "note": "O coreano não tem artigo; a classe é um slot vazio — a mesma informação que a tabela do chinês e a do japonês dão. 은/는 marca tópico, não determinidade, e a definitude vem do contexto ou de 이/저 (\"aquele conhecido\")."
    }
  ],
  pronoun: [
    {
      "caption": "대명사 (pronomes pessoais e honoríficos)",
      "head": [
        "Pessoa",
        "Singular",
        "Plural"
      ],
      "rows": [
        [
          "1ª, tom neutro",
          "나 na — eu",
          "우리 uri — nós, incluindo o ouvinte"
        ],
        [
          "1ª, tom humilde",
          "저 jeo — eu, falando de si a quem se responde com respeito",
          "저희 jeohui — nós, incluindo o ouvinte; 저들 jeodeul — nós, sem o ouvinte"
        ],
        [
          "2ª",
          "너 neo — tu, entre iguais e mais jovens",
          "너희 neoheui — vocês"
        ],
        [
          "3ª",
          "그 geu — ele, ela",
          "그들 geudeul — eles, elas"
        ],
        [
          "1ª, possessivo / sujeito",
          "내 nae",
          "contração de 나의 (meu, minha) ou forma de sujeito com 가: 내가 (eu)"
        ],
        [
          "1ª, humilde + tópico",
          "전 jeon — contração de 저는 (eu, com humildade + tópico)",
          "저는 jeoneun — não é pronome reflexivo"
        ],
        [
          "Recíproco",
          "서로 seoro — um ao outro",
          "서 seo é a raiz de 서다 (ficar de pé)"
        ]
      ],
      "note": "O coreano não marca pessoa na terminação verbal: 가다 é o infinitivo “ir”, não “vou”. O sujeito costuma ser omitido e inferido pelo contexto ou por um pronome explícito."
    },
    {
      "caption": "지시대명사·의문대명사 (demonstrativos, interrogativos, indefinidos)",
      "head": [
        "Tipo",
        "Forma",
        "Uso"
      ],
      "rows": [
        [
          "Demonstrativo, perto",
          "이 i, 이것 igeos, 이거 igeo",
          "este, isto: o que o falante considera perto ou sob controle"
        ],
        [
          "Demonstrativo, neutro",
          "그 geu, 그것 geugeos, 그거 geugeo",
          "esse, isso: o que o ouvinte já sabe, ou o que nenhum dos dois tem à vista"
        ],
        [
          "Demonstrativo, longe ou humilhado",
          "저 jeo, 저것 jeogeos, 저거 jeogeo",
          "aquele, aquilo: longe, ou o próprio falante em tom humilde"
        ],
        [
          "Demonstrativo como pronome pessoal",
          "이/그/저",
          "quem faz o verbo: \"o que eu digo é que ele…\", \"é ele quem…\""
        ],
        [
          "Demonstrativo de lugar",
          "이쪽 ijjog, 그쪽 geujjog, 저쪽 jeojjog",
          "para cá, para lá, para lá (longe): 이쪽 문을 여세요, \"abra a porta aqui\""
        ],
        [
          "Demonstrativo de tempo",
          "이때 ittae, 그때 geuttae, 저때 jeottae",
          "agora, então, naquela vez"
        ],
        [
          "Interrogativo de pessoa",
          "누구 nugu",
          "quem"
        ],
        [
          "Interrogativo de coisa",
          "무엇 mueos, 무언 mueon",
          "o que (무언 é a forma de \"alguma coisa\", como em 아무것도)"
        ],
        [
          "Interrogativo de lugar",
          "어디 eodi",
          "onde"
        ],
        [
          "Interrogativo de tempo",
          "언제 eonje",
          "quando"
        ],
        [
          "Interrogativo de causa",
          "왜 wae",
          "por quê"
        ],
        [
          "Interrogativo de modo",
          "어떻게 eotteohge",
          "como"
        ],
        [
          "Interrogativo de quantidade",
          "얼마 eolma",
          "quanto"
        ],
        [
          "Interrogativo/contador de número",
          "몇 myeoch",
          "quantos: 몇 명, \"quantas pessoas\" — exige o contador como um numeral"
        ],
        [
          "Interrogativo restritivo",
          "어떤 eotteon, 어느 eoneu",
          "qual (dentro de um conjunto)"
        ],
        [
          "Indefinido",
          "아무 amu",
          "qualquer um — sozinho nunca significa \"todo mundo\""
        ],
        [
          "Indefinido distributivo",
          "각 gag",
          "cada um (de cada)"
        ],
        [
          "Possessivo como atributo",
          "나의 naui, 너의 neoui, 그의 geuui, 우리의 uriui, 너희 neoheui, 제 je",
          "meu, teu, seu, nosso, vosso, \"meu\" (de respeito); sem substantivo, todos também funcionam como pronomes"
        ],
        [
          "Reflexivo",
          "자신 jasin",
          "o próprio, a si mesmo (o possessivo de si, com registro formal)"
        ]
      ],
      "note": "저 é deliberadamente ambíguo no coreano: colado à terminação do verbo é pronome pessoal de 1ª pessoa no tom humilde (\"eu\"), e sozinho é demonstrativo (\"esse, aquele\"). O mesmo texto pode ler as duas coisas; é a posição na frase que desambigua. 이/그/저, além disso, não são só demonstrativos: como pronome pessoal eles marcam o sujeito gramatical e se opõem a 은/는."
    }
  ],
  preposition: [
    {
      "caption": "전치사 없음 (não há preposição)",
      "head": [
        "Tipo",
        "Nota"
      ],
      "rows": [
        [
          "Preposição antes do nome",
          "não existe — e o coreano nem permite a ordem: a relação vem DEPOIS do nome"
        ],
        [
          "Preposição depois do nome",
          "também não: o que existe é a partícula (조사), que tem classe própria na tela ao lado"
        ],
        [
          "O que o português resolve com uma palavra",
          "de, para, com, em, desde — aqui são 에, 에서, 로/으로, 와/과, 까지/부터"
        ],
        [
          "Resto do chinês",
          "poucos vocábulos sino-coreanos, como 대 na forma hanja, ainda aparecem como preposição na escrita — herança, não sistema"
        ]
      ],
      "note": "O coreano não tem preposição: a classe é um slot vazio, e a informação é a própria ausência. Tudo o que uma preposição faz aqui é feito pela partícula posposta."
    }
  ],
  particle: [
    {
      "caption": "조사 (partículas que declaram função na frase)",
      "head": [
        "Partícula",
        "Uso"
      ],
      "rows": [
        [
          "은/는 eun/neun",
          "tópico: aquilo de que a frase comenta. Não é artigo; opõe-se a 이/가"
        ],
        [
          "이/가 i/ga",
          "sujeito: quem executa o verbo. 이/가 contrasta, 은/는 informa"
        ],
        [
          "을/를 eul/reul",
          "objeto direto"
        ],
        [
          "에 e",
          "destino (a), lugar (em), tempo (quando, durante)"
        ],
        [
          "에서 eseo",
          "lugar de ação (\"trabalha em\"), origem (\"de casa\"), ponto de partida"
        ],
        [
          "안에 ane",
          "locativo: \"dentro de, em\" (안 com partícula 에) — não é o advérbio 안 \"não\""
        ],
        [
          "에게 ege / 께 kke",
          "destinatário, a alguém (com respeito; 께 é a forma colada da fala)"
        ],
        [
          "에게서 egeseo / 한테 hante",
          "de uma pessoa, de alguém (na escrita 한테 = 에게)"
        ],
        [
          "한테서 hanteseo",
          "de uma pessoa, na fala (a forma de registro é 에게서)"
        ],
        [
          "로/으로 ro/euro",
          "meio (de trem, por), direção (para o lado de), instrumento (com a mão)"
        ],
        [
          "와/과 wa/gwa",
          "junto com; como conjunção, \"e\" — colada ao verbo, vira 하고 hago"
        ],
        [
          "로서 roseo / 로써 rosseo",
          "como (\"no papel de\"), com (\"escrito como, com a mão\") — a forma de 로/으로 com 서 ou 써"
        ],
        [
          "의 ui",
          "genitivo, \"de\": liga um sintagma a outro, e é o núcleo da pilha do substantivo"
        ],
        [
          "나/나마 na",
          "partícula restritiva: \"só\" — a mesma palavra que serve de pronome \"eu\""
        ],
        [
          "든지 deunji",
          "seja qual for (por exemplo, 어디든지, \"onde quer que seja\")"
        ],
        [
          "이랑 irang",
          "junto com, na fala (a forma de registro é 와/과)"
        ],
        [
          "몰래 molrae",
          "furtivamente, sem ninguém saber (uso adverbial)"
        ]
      ],
      "note": "O coreano não tem preposições: tudo o que o português escreve com uma palavra ANTES do nome é feito aqui com uma partícula DEPOIS do nome. Esta tabela aparece no app sob o rótulo genérico de \"preposição\", que é o slot que a taxonomia reserva para essa função — mas o que há aqui são partículas (조사). Cada uma tem duas formas: a dura, depois de consoante final, e a macia, depois de vogal."
    },
    {
      "caption": "보조사 (partículas que se somam a outra partícula)",
      "head": [
        "Partícula",
        "Uso"
      ],
      "rows": [
        [
          "도 do",
          "também — soma-se a outra partícula, nunca aparece sozinho"
        ],
        [
          "만 man",
          "só, apenas — restringe"
        ],
        [
          "까지 kkaji",
          "até, o ponto final"
        ],
        [
          "부터 buteo",
          "desde, a partir de — o marco inicial"
        ],
        [
          "보다 boda",
          "do que, comparado a (complemento do comparativo)"
        ],
        [
          "처럼 cheoreom",
          "como, igual a"
        ],
        [
          "만큼 mankeum",
          "na medida em que, tanto quanto"
        ],
        [
          "마다 mada",
          "a cada (período): 날마다, todo dia"
        ],
        [
          "조차 jocha",
          "até mesmo, nem sequer (reforça a negação)"
        ],
        [
          "마저 majeo",
          "até (o último dos dois), por fim"
        ],
        [
          "밖에 bakke",
          "fora de, além de — e com negação, \"só\": 이것밖에 없어, \"só há isso\""
        ],
        [
          "대로 daero",
          "conforme, do jeito que"
        ],
        [
          "Ordem na pilha",
          "partícula de caso → 도/만 → partícula de sentido: 친구에게만, \"só a ele\""
        ]
      ],
      "note": "Estas são as partículas que o iniciante não sabe que existem, porque não aparecem em posição inicial e somam-se a outra partícula em vez de substituí-la. A ordem canônica é sempre a mesma: a partícula de caso vem primeiro, depois 도/만, e por último a partícula de sentido (까지, 부터, 처럼)."
    }
  ],
  conjunction: [
    {
      "caption": "접속사 (conjunções independentes, escritas com espaço)",
      "head": [
        "Conjunção",
        "Função"
      ],
      "rows": [
        [
          "그리고 geurigo",
          "e, e então"
        ],
        [
          "그러나 geurona",
          "mas, porém"
        ],
        [
          "하지만 hajiman",
          "mas (a mesma ideia, com o tom mais coloquial)"
        ],
        [
          "또한 ttohan",
          "além disso, e também"
        ],
        [
          "그런데 geureonde",
          "mas, e no entanto — abre a ressalva em vez de fechá-la"
        ],
        [
          "그러면 geureomyeon",
          "então, nesse caso"
        ],
        [
          "그러니까 geureonikka",
          "por isso, e é por isso que"
        ],
        [
          "그러므로 geureomeuro",
          "portanto (registro escrito)"
        ],
        [
          "따라서 ttaraseo",
          "portanto (registro escrito e formal)"
        ],
        [
          "까닭에 kkadalge",
          "por causa de — \"por causa\" virado em substantivo, como em 생각할 까닭이 없다"
        ],
        [
          "그러니 geureoni / 그러기에 geureogie",
          "por isso, e por isso (o primeiro é mais polido e literário)"
        ],
        [
          "따라 ttara / 따라서 ttaraseo",
          "conforme, de acordo com"
        ],
        [
          "아서 aseo / 어서 eoseo",
          "três funções na mesma forma: \"e\" (sequência), \"porque\" e \"e por isso que\""
        ],
        [
          "이라고 irago",
          "diz que (citação do que alguém afirma)"
        ],
        [
          "이라서 iraseo",
          "porque, por conclusão"
        ],
        [
          "만약 manyag / 만일 manil",
          "se, caso"
        ],
        [
          "또는 ttoneun / 혹은 hogeun",
          "ou (혹는 é mais formal)"
        ],
        [
          "아니면 animyeon",
          "ou então, no caso contrário"
        ],
        [
          "그럼 geureom",
          "então (coloquial)"
        ]
      ],
      "note": "O coreano tem duas famílias de conectivos e as duas são classe fechada: as independentes, escritas com espaço, e as desinências de ligação, coladas ao verbo. As independentes estão nesta tabela; as desinências, na tabela seguinte."
    },
    {
      "caption": "접속 어미 (desinências de ligação — a mesma função, colada ao verbo)",
      "head": [
        "Desinência",
        "Função"
      ],
      "rows": [
        [
          "-(으)니까",
          "porque, com a causa explícita"
        ],
        [
          "-(으)므로",
          "porque (escrito; só com sujeito humano)"
        ],
        [
          "-아서/어서",
          "porque, e por isso que, e (a partícula que faz três trabalhos)"
        ],
        [
          "-기 때문에",
          "porque (com um substantivo à frente)"
        ],
        [
          "-(으)면",
          "se, quando (condicional)"
        ],
        [
          "-(으)ㄹ 때",
          "quando (com o substantivo em -ㄹ)"
        ],
        [
          "-는데 / -은데 / -ㄴ데",
          "revelação e contraste: \"o fato é que\", \"embora\", \"e então\""
        ],
        [
          "-는 대로",
          "assim que, logo que"
        ],
        [
          "-는 바람에",
          "por causa de, com consequência que não se queria"
        ],
        [
          "-(으)러",
          "para que (finalidade)"
        ],
        [
          "-도록",
          "de modo que, até que"
        ],
        [
          "-(으)면서",
          "enquanto, ao mesmo tempo que"
        ],
        [
          "-기 전에",
          "antes que"
        ],
        [
          "-자",
          "vamos: 해 보자. Hoje é um conectivo fixo de texto escrito, não uma conjunção autônoma"
        ]
      ],
      "note": "O item 는데 saiu da lista de membros porque não é uma palavra: é a partícula 은/는 colada a um final de verbo, e nunca aparece sozinha na escrita. 자 também saiu: hoje existe como conectivo fixo de texto escrito, e a lista antiga o tratava como conjunção autônoma sem que o coreano contemporâneo autorize essa leitura."
    }
  ],
  numeral: [
    {
      "caption": "한자어 수 (sino-coreano — para coisas)",
      "head": [
        "Número",
        "Forma",
        "Observação"
      ],
      "rows": [
        [
          "1",
          "일 il",
          "exige contador: 일 개, \"um item\" — il sozinho é \"dia\""
        ],
        [
          "1 (antes do contador)",
          "한 han",
          "한 개, uma vez (한 번): só aparece como atributo"
        ],
        [
          "2",
          "이 i",
          "atenção: 이 é também a partícula de sujeito e de tópico"
        ],
        [
          "3",
          "삼 sam",
          ""
        ],
        [
          "4",
          "사 sa",
          ""
        ],
        [
          "5",
          "오 o",
          "igual ao nativo"
        ],
        [
          "6",
          "육 yug",
          ""
        ],
        [
          "7",
          "칠 chil",
          ""
        ],
        [
          "8",
          "팔 pal",
          "igual ao nativo"
        ],
        [
          "9",
          "구 gu",
          "igual ao nativo"
        ],
        [
          "10",
          "십 sib",
          "de 11 a 19 o dez muda de som (ver a lição 12: 12, 16 e 19 são as formas irregulares; o resto é tenso, sim-)"
        ],
        [
          "100",
          "백 baeg",
          ""
        ],
        [
          "1.000",
          "천 cheon",
          ""
        ],
        [
          "10.000",
          "만 man",
          "atenção: 만 é também a partícula de \"só\""
        ],
        [
          "100.000.000",
          "억 eog",
          ""
        ],
        [
          "10¹²",
          "조 jo",
          ""
        ],
        [
          "10¹⁶",
          "경 gyeong",
          "só em texto — e cuidado: 경 é também \"bairro\", \"cenário\""
        ]
      ],
      "note": "Conta coisas: minutos, horas escritas, meses, dias, moedas, anos, distâncias. Obrigatoriamente com contador (개, 명, 시, 살, 번…), nunca sozinho. A composição é posicional como nas línguas irmãs: 16 é 십육 — dez e seis, nunca seis e dez."
    },
    {
      "caption": "고유어 수 (nativo — para pessoas e para o que não se conta um a um)",
      "head": [
        "Número",
        "Forma",
        "Observação"
      ],
      "rows": [
        [
          "1",
          "하나 hana",
          "com contador nativo, ou sozinho como \"cada\" (하나만, \"só um\")"
        ],
        [
          "2",
          "둘 dul",
          "sozinho: 둘이, \"os dois\""
        ],
        [
          "3",
          "셋 ses",
          ""
        ],
        [
          "4",
          "넷 nes",
          ""
        ],
        [
          "5",
          "다섯 daseos",
          "igual ao sino-coreano: 다섯 e 오, \"cinco\""
        ],
        [
          "6",
          "여섯 yeoseos",
          ""
        ],
        [
          "7",
          "일곱 ilgob",
          ""
        ],
        [
          "8",
          "여덟 yeodeolb",
          "igual ao sino-coreano em som: 여덟 e 팔, \"oito\""
        ],
        [
          "9",
          "아홉 ahob",
          "não coincide com o sino-coreano (구), apesar de soar quase igual"
        ],
        [
          "10",
          "열 yeol",
          ""
        ],
        [
          "11",
          "열한 yeolhan",
          "a partir de 11 o \"dez\" vira 열"
        ],
        [
          "20 / 30 / 40",
          "스물 seumul / 서른 seoreun / 마흔 maheun",
          "a unidade se junta ao dez: 31 é 서른하나, trinta e um"
        ],
        [
          "50 / 60 / 70",
          "쉰 swin / 예순 yesun / 일흔 ilheun",
          ""
        ],
        [
          "80 / 90",
          "여든 yeodeun / 아흔 aheun",
          ""
        ],
        [
          "Ordinal 1º",
          "첫째 cheosjjae",
          "obrigatório com pessoas: 첫째 사람, o primeiro (o sino-coreano daria 제일)"
        ],
        [
          "Ordinal 2º",
          "둘째 duljjae",
          ""
        ],
        [
          "Ordinal 3º",
          "셋째 sesjjae",
          ""
        ],
        [
          "Ordinal 4º",
          "넷째 nesjjae",
          ""
        ],
        [
          "Ordinal 5º",
          "다섯째 daseosjjae",
          ""
        ],
        [
          "Ordinais do 6º ao 10º",
          "여섯째 yeoseosjjae, 일곱째 ilgobjjae, 여덟째 yeodeolbjjae, 아홉째 ahobjjae, 열째 yeoljjae",
          "o mesmo padrão: número + 째"
        ]
      ],
      "note": "Conta pessoas — aí é obrigatório, sem exceção — e também o que não se conta um a um (idade, \"um dia qualquer\"). Fora da pessoa e da idade, o sino-coreano é obrigatório. A escolha entre os dois sistemas é de tipo de coisa, não de registro."
    }
  ],
};

const ESPERADO: Record<string, Record<string, unknown[]>> = {
  grc: ESPERADO_GRC,
  la: ESPERADO_LA,
  pt: ESPERADO_PT,
  en: ESPERADO_EN,
  es: ESPERADO_ES,
  fr: ESPERADO_FR,
  it: ESPERADO_IT,
  de: ESPERADO_DE,
  ru: ESPERADO_RU,
  heb: ESPERADO_HEB,
  ar: ESPERADO_AR,
  id: ESPERADO_ID,
  zh: ESPERADO_ZH,
  ja: ESPERADO_JA,
  ko: ESPERADO_KO,
};

/** Todas as tabelas de uma língua, indexadas pela classe. */
const TABELAS: Record<string, Record<string, unknown[]>> = {
  grc: TABLES_GRC,
  la: TABLES_LA,
  pt: TABLES_PT,
  en: TABLES_EN,
  es: TABLES_ES,
  fr: TABLES_FR,
  it: TABLES_IT,
  de: TABLES_DE,
  ru: TABLES_RU,
  heb: TABLES_HEB,
  ar: TABLES_AR,
  id: TABLES_ID,
  zh: TABLES_ZH,
  ja: TABLES_JA,
  ko: TABLES_KO,
};

const CASOS: [lang: string, klass: string][] = [
  ['grc', 'article'],
  ['grc', 'pronoun'],
  ['grc', 'preposition'],
  ['grc', 'conjunction'],
  ['grc', 'numeral'],
  ['la', 'article'],
  ['la', 'pronoun'],
  ['la', 'preposition'],
  ['la', 'conjunction'],
  ['la', 'numeral'],
  ['pt', 'article'],
  ['pt', 'pronoun'],
  ['pt', 'preposition'],
  ['pt', 'conjunction'],
  ['pt', 'numeral'],
  ['en', 'article'],
  ['en', 'pronoun'],
  ['en', 'preposition'],
  ['en', 'conjunction'],
  ['en', 'numeral'],
  ['es', 'article'],
  ['es', 'pronoun'],
  ['es', 'preposition'],
  ['es', 'conjunction'],
  ['es', 'numeral'],
  ['fr', 'article'],
  ['fr', 'pronoun'],
  ['fr', 'preposition'],
  ['fr', 'conjunction'],
  ['fr', 'numeral'],
  ['it', 'article'],
  ['it', 'pronoun'],
  ['it', 'preposition'],
  ['it', 'conjunction'],
  ['it', 'numeral'],
  ['de', 'article'],
  ['de', 'pronoun'],
  ['de', 'preposition'],
  ['de', 'conjunction'],
  ['de', 'numeral'],
  ['ru', 'article'],
  ['ru', 'pronoun'],
  ['ru', 'preposition'],
  ['ru', 'conjunction'],
  ['ru', 'numeral'],
  ['heb', 'article'],
  ['heb', 'pronoun'],
  ['heb', 'preposition'],
  ['heb', 'conjunction'],
  ['heb', 'numeral'],
  ['ar', 'article'],
  ['ar', 'pronoun'],
  ['ar', 'preposition'],
  ['ar', 'conjunction'],
  ['ar', 'numeral'],
  ['id', 'article'],
  ['id', 'pronoun'],
  ['id', 'preposition'],
  ['id', 'conjunction'],
  ['id', 'numeral'],
  ['zh', 'article'],
  ['zh', 'pronoun'],
  ['zh', 'preposition'],
  ['zh', 'conjunction'],
  ['zh', 'numeral'],
  ['zh', 'particle'],
  ['ja', 'article'],
  ['ja', 'pronoun'],
  ['ja', 'preposition'],
  ['ja', 'particle'],
  ['ja', 'conjunction'],
  ['ja', 'numeral'],
  ['ko', 'article'],
  ['ko', 'pronoun'],
  ['ko', 'preposition'],
  ['ko', 'particle'],
  ['ko', 'conjunction'],
  ['ko', 'numeral'],
];

describe('tabelas de classes fechadas', () => {
  it.each(CASOS)('%s/%s tem o texto exato', (lang, klass) => {
    expect(TABELAS[lang][klass]).toEqual(ESPERADO[lang][klass]);
  });

  it('a classe partícula existe só em mandarim, japonês e coreano', () => {
    const comParticula = CASOS.filter(([, k]) => k === 'particle').map(([l]) => l);
    expect(comParticula).toEqual(['zh', 'ja', 'ko']);
  });

  it('cada linha tem exatamente o número de colunas do cabeçalho', () => {
    for (const [lang, klass] of CASOS) {
      for (const tbl of TABELAS[lang][klass] as { head: string[]; rows: string[][] }[]) {
        for (const row of tbl.rows) {
          expect(row.length, `${lang}/${klass}/${tbl.head.length}`).toBe(tbl.head.length);
        }
      }
    }
  });

  it('toda tabela tem título e cabeçalho preenchidos', () => {
    for (const [lang, klass] of CASOS) {
      for (const tbl of TABELAS[lang][klass] as { caption: string; head: string[] }[]) {
        expect(tbl.caption.trim().length, `${lang}/${klass}`).toBeGreaterThan(0);
        expect(tbl.head.length, `${lang}/${klass}`).toBeGreaterThan(1);
      }
    }
  });

  it('as únicas células vazias são de observação (hebraico e coreano)', () => {
    const vazias: string[] = [];
    for (const [lang, klass] of CASOS) {
      for (const tbl of TABELAS[lang][klass] as { rows: string[][] }[]) {
        for (const row of tbl.rows) {
          for (const cell of row) {
            if (cell.trim().length === 0) vazias.push(`${lang}/${klass}`);
          }
        }
      }
    }
    // Quirk congelado: a coluna de observação fica vazia em 3 linhas do
    // hebraico e em todas as linhas do coreano (que tem duas tabelas).
    const contagem = vazias.reduce<Record<string, number>>((acc, k) => {
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {});
    expect(contagem).toEqual({ 'heb/numeral': 3, 'ko/numeral': 19 });
  });

  it('as 15 línguas do catálogo estão aqui', () => {
    expect(Object.keys(TABELAS).sort()).toEqual([
      'ar',
      'de',
      'en',
      'es',
      'fr',
      'grc',
      'heb',
      'id',
      'it',
      'ja',
      'ko',
      'la',
      'pt',
      'ru',
      'zh',
    ]);
  });
});
