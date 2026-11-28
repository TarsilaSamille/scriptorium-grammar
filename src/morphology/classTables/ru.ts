// Paradigmas das classes fechadas — ru.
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
      caption: 'Артикль (russo: não tem)',
      head: ['Tipo', 'Nota'],
      rows: [
        ['Artigo indefinido', 'não existe no russo'],
        ['Artigo definido', 'não existe no russo'],
      ],
      note: 'O russo é uma das línguas que não tem artigo: a ausência do artigo é o item "vazio" da classe fechada — um contraexemplo útil.',
    },
  ],
  pronoun: [
    {
      caption: 'Pronomes',
      head: ['Tipo', 'Singular', 'Plural'],
      rows: [
        ['Pessoais', 'я, ты, он/она/оно', 'мы, вы, они'],
        ['Possessivos', 'мой, твой, его', 'наш, ваш, их'],
        ['Demonstrativos', 'этот, тот', 'эти, те'],
        ['Interrogativo — pessoa', 'кто, кого, кому, кем, о ком', '—'],
        ['Interrogativo — coisa', 'что, чего, чему, чем, о чём', '—'],
      ],
    },
    {
      caption: 'Declinação — он / она / оно / они',
      head: ['Caso', 'Masculino', 'Feminino', 'Neutro', 'Plural'],
      rows: [
        ['Nominativo', 'он', 'она', 'оно', 'они'],
        ['Genitivo', 'его (него)', 'её (неё)', 'его (него)', 'их (них)'],
        ['Dativo', 'ему (нему)', 'ей (ней)', 'ему (нему)', 'им (ним)'],
        ['Acusativo', 'его (него)', 'её (неё)', 'его (него)', 'их (них)'],
        ['Instrumental', 'им (ним)', 'ей (ней)', 'им (ним)', 'ими (ними)'],
        ['Preposicional', 'о нём', 'о ней', 'о нём', 'о них'],
      ],
      note: 'Depois de preposição, as formas de 3ª pessoa ganham н-: у него, к ней, с ним, о нём.',
    },
  ],
  preposition: [
    {
      caption: 'Preposições e casos regidos',
      head: ['Preposição', 'Significado', 'Caso regido'],
      rows: [
        ['в, на', 'em, para (lugar / direção)', 'Prepositivo / Acusativo'],
        ['без, у, от, из, до, для, около', 'sem, junto a, de, até, para, perto', 'Genitivo'],
        ['с', 'com / desde', 'Instrumental / Genitivo'],
        ['к, по', 'em direção a, por', 'Dativo'],
        ['о, об', 'sobre, acerca de', 'Prepositivo'],
        ['через, чрез, за, над, под, между', 'através de, além de, sobre, sob, entre', 'Acusativo / Instrumental'],
      ],
    },
  ],
  conjunction: [
    {
      caption: 'Conjunções',
      head: ['Conjunção', 'Função'],
      rows: [
        ['и, а, но, или', 'adição, contraste, escolha'],
        ['потому что, так как', 'causa'],
        ['когда, пока, после того как', 'tempo'],
        ['если, хотя, если бы', 'condição, concessão'],
        ['чтобы', 'finalidade'],
        ['поэтому, следовательно', 'conclusão'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'Числительные',
      head: ['Число', 'Количественное', 'Порядковое'],
      rows: [
        ['1', 'один', 'первый'],
        ['2', 'два', 'второй'],
        ['3', 'три', 'третий'],
        ['4', 'четыре', 'четвёртый'],
        ['5', 'пять', 'пятый'],
        ['6', 'шесть', 'шестой'],
        ['7', 'семь', 'седьмой'],
        ['8', 'восемь', 'восьмой'],
        ['9', 'девять', 'девятый'],
        ['10', 'десять', 'десятый'],
      ],
    },
  ],
};
