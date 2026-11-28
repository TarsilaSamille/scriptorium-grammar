// Paradigmas das classes fechadas — grc.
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
      caption: 'Artigo definido — declinação completa',
      head: ['Número / caso', 'Masc.', 'Fem.', 'Neutro'],
      rows: [
        ['Sg. nominativo', 'ὁ', 'ἡ', 'τό'],
        ['Sg. genitivo', 'τοῦ', 'τῆς', 'τοῦ'],
        ['Sg. dativo', 'τῷ', 'τῇ', 'τῷ'],
        ['Sg. acusativo', 'τόν', 'τήν', 'τό'],
        ['Pl. nominativo', 'οἱ', 'αἱ', 'τά'],
        ['Pl. genitivo', 'τῶν', 'τῶν', 'τῶν'],
        ['Pl. dativo', 'τοῖς', 'ταῖς', 'τοῖς'],
        ['Pl. acusativo', 'τούς', 'τάς', 'τά'],
      ],
      note: 'O artigo grego é uma palavra declinável completa: concorda com o substantivo em gênero, número e caso.',
    },
    {
      caption: 'Artigo indefinido (ou indefinido substantivo)',
      head: ['Padrão', 'Masc.', 'Fem.', 'Neutro'],
      rows: [
        ['Definido', 'ὁ', 'ἡ', 'τό'],
        ['Indefinido', 'τις', 'τις', 'τι'],
        ['Negativo (nenhum)', 'οὐδείς', 'οὐδεμία', 'οὐδέν'],
      ],
      note: 'O grego dispensa o artigo indefinido numa frase comum; τις é o pronome interrogativo e οὐδείς, a negação.',
    },
  ],
  pronoun: [
    {
      caption: 'Pronomes pessoais',
      head: ['Pessoa', 'Singular', 'Plural'],
      rows: [
        ['1ª', 'ἐγώ', 'ἡμεῖς'],
        ['2ª', 'σύ', 'ὑμεῖς'],
        ['3ª', 'αὐτός', 'αὐτοί'],
      ],
    },
    {
      caption: 'Adjetivos possessivos e genitivos pessoais',
      head: ['Forma', '1ª pessoa (meu)', '2ª pessoa (teu)', '3ª pessoa (dele/dela)'],
      rows: [
        ['Adj. masc. sg.', 'ἐμός', 'σός', '—'],
        ['Adj. fem. sg.', 'ἐμή', 'σή', '—'],
        ['Gen. pessoal sg.', 'μου', 'σου', 'αὐτοῦ / αὐτῆς'],
        ['Adj. masc. pl.', 'ἡμέτεροι', 'ὑμέτεροι', '—'],
        ['Adj. fem. pl.', 'ἡμέτεραι', 'ὑμέτεραι', '—'],
        ['Adj. neut. pl.', 'ἡμέτερα', 'ὑμέτερα', '—'],
        ['Gen. pessoal pl.', 'ἡμῶν', 'ὑμῶν', 'αὐτῶν'],
      ],
    },
    {
      caption: 'Pronomes demonstrativos, interrogativos e relativos',
      head: ['Tipo', 'Palavra', 'Uso'],
      rows: [
        ['Demonstrativo', 'οὗτος, αὕτη, τοῦτο', 'este (perto)'],
        ['Demonstrativo', 'ἐκεῖνος, ἐκείνη, ἐκεῖνο', 'aquele (longe)'],
        ['Interrogativo', 'τίς, τί', 'quem? o que?'],
        ['Relativo', 'ὅς, ἥ, ὅ', 'que, o qual'],
        ['Indefinido', 'τις, τι', 'algum, certo'],
      ],
    },
    {
      caption: 'Pronome negativo (οὐδείς, οὐδεμία, οὐδέν — nenhum, nada)',
      head: ['Caso', 'Masc.', 'Fem.', 'Neutro'],
      rows: [
        ['Nominativo', 'οὐδείς', 'οὐδεμία', 'οὐδέν'],
        ['Genitivo', 'οὐδενός', 'οὐδεμιᾶς', 'οὐδενός'],
        ['Dativo', 'οὐδενί', 'οὐδεμιᾷ', 'οὐδενί'],
        ['Acusativo', 'οὐδένα', 'οὐδεμίαν', 'οὐδέν'],
      ],
      note: 'Declina-se como εἷς, μία, ἕν (um/nenhum). Usado no indicativo e afirmações factuais; com subjuntivo/imperativo usa-se μηδείς.',
    },
  ],
  preposition: [
    {
      caption: 'Preposições e os casos que regem',
      head: ['Preposição', 'Significado', 'Caso regido'],
      rows: [
        ['ἐκ / ἐξ', 'de (origem)', 'Genitivo'],
        ['ἐν', 'em (lugar, tempo)', 'Dativo'],
        ['εἰς', 'em, para dentro de (direção)', 'Acusativo'],
        ['πρός / πρὸς', 'para; junto a; em direção a', 'Genitivo / Dativo / Acusativo'],
        ['ἐπί', 'sobre, em', 'Genitivo / Dativo / Acusativo'],
        ['μετά', 'com, depois de', 'Genitivo / Acusativo'],
        ['διά', 'através de, por meio de', 'Genitivo / Acusativo'],
        ['περί', 'sobre, em torno de', 'Genitivo / Acusativo'],
        ['κατά', 'contra, segundo, ao longo de', 'Genitivo / Acusativo'],
        ['παρά', 'ao lado de, de (fonte)', 'Dativo / Genitivo / Acusativo'],
        ['ὑπό', 'sob, por (agente)', 'Genitivo / Dativo'],
        ['σύν', 'com', 'Dativo'],
        ['ἀπό', 'de (separação)', 'Genitivo'],
      ],
      note: 'Em grego o caso é marcado na palavra, não na preposição: o que muda é o substantivo que vem depois.',
    },
  ],
  particle: [
    {
      caption: 'Partículas (negação, modalidade e ênfase)',
      head: ['Partícula', 'Função', 'Uso'],
      rows: [
        ['οὐ / οὐκ / οὐχ', 'negação factual', 'modo indicativo (οὐκ antes de espírito brando, οὐχ antes de áspero)'],
        ['μή', 'negação modal', 'subjuntivo, imperativo, infinitivo, particípio e perguntas com resposta "não"'],
        ['ἄν', 'contingência / eventualidade', 'com subjuntivo (ὅς ἄν = quem quer que) ou potencial/irreal'],
        ['μέν ... δέ', 'contraste / equilíbrio', 'por um lado ... por outro lado'],
        ['γε / δή', 'ênfase / precisão', 'de fato, certamente, ao menos'],
        ['νῦν', 'tempo / transição', 'agora, pois bem'],
      ],
      note: 'O grego distingue a negação de fato (οὐ) da negação de vontade, proibição ou condição (μή).',
    },
  ],
  conjunction: [
    {
      caption: 'Conjunções gregas mais usadas no Novo Testamento',
      head: ['Conjunção', 'Função'],
      rows: [
        ['καί', 'e (coordena/enunciação)'],
        ['ἀλλά', 'mas, porém'],
        ['δέ', 'e, mas (ênfase posicional)'],
        ['γάρ', 'porque, pois (explica)'],
        ['οὖν', 'portanto (conclui)'],
        ['ἀλλ᾽ ἢ', 'mas sim, ou antes'],
        ['εἰ', 'se (condicional)'],
        ['ὅτι', 'que (introduz oração)'],
        ['ὡς', 'como, que, quão'],
        ['διότι', 'porque (causa)'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'Números cardinais (1–10)',
      head: ['Número', 'Cardinal', 'Ordinal'],
      rows: [
        ['1', 'εἷς, μία, ἕν', 'πρῶτος, πρώτη, πρῶτον'],
        ['2', 'δύο', 'δεύτερος'],
        ['3', 'τρία', 'τρίτος'],
        ['4', 'τέσσαρα', 'τέταρτος'],
        ['5', 'πέντε', 'πέμπτος'],
        ['6', 'ἕξ', 'ἕκτος'],
        ['7', 'ἑπτά', 'ἕβδομος'],
        ['8', 'ὀκτώ', 'ὄγδοος'],
        ['9', 'ἐννέα', 'ἔνατος'],
        ['10', 'δέκα', 'δέκατος'],
      ],
    },
  ],
};
