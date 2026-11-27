// Paradigmas das classes fechadas — en.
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
      caption: 'Articles: definite and indefinite',
      head: ['Artigo', 'Forma', 'Uso'],
      rows: [
        ['definido', 'the', 'o / a / os / as — coisa conhecida: the Word'],
        ['indefinido', 'a', 'um / uma — antes de som consoante: a man'],
        ['indefinido', 'an', 'um / uma — antes de som vocálico: an angel'],
      ],
      note: 'O inglês tem um artigo definido (the) e um indefinido (a/an). Use an antes de som vocálico: an hour, an angel; a antes de som consoante: a man, a university.',
    },
  ],
  pronoun: [
    {
      caption: 'Personal pronouns',
      head: ['Person', 'Subject', 'Object', 'Possessive'],
      rows: [
        ['1st', 'I', 'me', 'my / mine'],
        ['2nd', 'you', 'you', 'your / yours'],
        ['2nd (KJV)', 'thou / ye', 'thee / you', 'thy / thine'],
        ['3rd', 'he / she / it', 'him / her / it', 'his / her / its'],
        ['plural', 'we / they', 'us / them', 'our / their'],
      ],
    },
    {
      caption: 'Demonstrative and relative pronouns',
      head: ['Type', 'Word'],
      rows: [
        ['Demonstrative', 'this, that, these, those'],
        ['Relative', 'who, whom, whose, which, that'],
        ['Indefinite', 'some, any, one, everyone, nothing, none'],
      ],
    },
  ],
  preposition: [
    {
      caption: 'Common English prepositions',
      head: ['Preposition', 'Meaning'],
      rows: [
        ['of / in / on / at', 'of God / in a room / on the table / at the door'],
        ['to / unto / from', 'to God / unto you / from God'],
        ['with / without', 'with faith / without hope'],
        ['by / for', 'by faith / for us'],
        ['through / during', 'through the Word / during the year'],
      ],
    },
  ],
  conjunction: [
    {
      caption: 'Conjunctions',
      head: ['Conjunction', 'Function'],
      rows: [
        ['and / or / but', 'addition, choice, opposition'],
        ['because / since / for', 'cause'],
        ['when / while / until', 'time'],
        ['if / unless / though', 'condition, concession'],
        ['so / therefore', 'conclusion'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'Cardinal and ordinal numerals (1–10)',
      head: ['Number', 'Cardinal', 'Ordinal'],
      rows: [
        ['1', 'one', 'first'],
        ['2', 'two', 'second'],
        ['3', 'three', 'third'],
        ['4', 'four', 'fourth'],
        ['5', 'five', 'fifth'],
        ['6', 'six', 'sixth'],
        ['7', 'seven', 'seventh'],
        ['8', 'eight', 'eighth'],
        ['9', 'nine', 'ninth'],
        ['10', 'ten', 'tenth'],
      ],
    },
  ],
};
