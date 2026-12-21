// Paradigmas das classes fechadas — de.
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
      caption: 'Artikel (artigos)',
      head: ['Kasus', 'Maskulinum', 'Femininum', 'Neutrum', 'Plural'],
      rows: [
        ['Nominativ', 'der', 'die', 'das', 'die'],
        ['Akkusativ', 'den', 'die', 'das', 'die'],
        ['Dativ', 'dem', 'der', 'dem', 'den'],
        ['Genitiv', 'des', 'der', 'des', 'der'],
      ],
      note: 'O alemão tem artigo definido (der/die/das, 4 casos × 3 gêneros + plural) e artigo indefinido (ein/eine/ein, declinado em 4 casos × 3 gêneros, sem plural).',
    },
  ],
  pronoun: [
    {
      caption: 'Pronomen (pronomes)',
      head: ['Art', 'Singular', 'Plural'],
      rows: [
        ['Personal', 'ich, du, er/sie/es', 'wir, ihr, sie'],
        ['Possessiv', 'mein, dein, sein', 'unser, euer, ihr'],
        ['Demonstrativ', 'dieser, jener', 'diese, jene'],
        ['Relativ', 'welcher, der, was', 'welche'],
      ],
    },
    {
      caption: 'Demonstrativpronomen — derselbe/dieselbe/dasselbe',
      head: ['Caso', 'Masculino', 'Feminino', 'Neutro', 'Plural'],
      rows: [
        ['Nominativ', 'derselbe', 'dieselbe', 'dasselbe', 'dieselben'],
        ['Akkusativ', 'denselben', 'dieselbe', 'dasselbe', 'dieselben'],
        ['Dativ', 'demselben', 'derselben', 'demselben', 'denselben'],
        ['Genitiv', 'desselben', 'derselben', 'desselben', 'derselben'],
      ],
      note: 'Pronome demonstrativo de identidade: derselbe, dieselbe, dasselbe (“o mesmo”). Não é verbo fraco.',
    },
    {
      caption: 'Personalpronomen — Kasus (declinação por caso)',
      head: ['Pessoa', 'Nominativ', 'Akkusativ', 'Dativ', 'Genitiv'],
      rows: [
        ['1ª sg.', 'ich', 'mich', 'mir', 'meiner'],
        ['2ª sg.', 'du', 'dich', 'dir', 'deiner'],
        ['3ª sg. m.', 'er', 'ihn', 'ihm', 'seiner'],
        ['3ª sg. f.', 'sie', 'sie', 'ihr', 'ihrer'],
        ['3ª sg. n.', 'es', 'es', 'ihm', 'seiner'],
        ['1ª pl.', 'wir', 'uns', 'uns', 'unser'],
        ['2ª pl.', 'ihr', 'euch', 'euch', 'euer'],
        ['3ª pl.', 'sie', 'sie', 'ihnen', 'ihrer'],
      ],
    },
  ],
  preposition: [
    {
      caption: 'Präpositionen (preposições)',
      head: ['Preposição', 'Significado', 'Caso regido'],
      rows: [
        ['mit, von, zu, nach, bei, seit', 'com, de, para, após, junto a, desde', 'Dativ'],
        ['ohne, für, gegen, um, durch, bis', 'sem, para, contra, ao redor, por, até', 'Akkusativ'],
        ['in, an, auf, unter, über, zwischen', 'em, junto a, sobre, sob, acima, entre', 'Dativ / Akkusativ'],
      ],
    },
  ],
  conjunction: [
    {
      // ERR-115: título só no idioma da interface (era bilíngue).
      caption: 'Conjunções alemãs',
      head: ['Conjunção', 'Significado', 'Função'],
      rows: [
        ['und, oder, aber, denn', 'e, ou, mas, pois', 'adição, alternativa, oposição, explicação'],
        ['weil, da, deshalb, also', 'porque, já que, por isso, portanto', 'causa, consequência'],
        ['wenn, während, bis, bevor', 'quando/se, enquanto, até, antes de', 'tempo, condição'],
        ['obwohl, obgleich, falls', 'embora, ainda que, caso', 'concessão, condição'],
        ['damit, um … zu', 'para que, para', 'finalidade'],
        ['sondern', 'mas sim', 'substituição'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'Zahlwörter (numerais)',
      head: ['Zahl', 'Kardinal', 'Ordinal'],
      rows: [
        ['1', 'eins', 'erste'],
        ['2', 'zwei', 'zweite'],
        ['3', 'drei', 'dritte'],
        ['4', 'vier', 'vierte'],
        ['5', 'fünf', 'fünfte'],
        ['6', 'sechs', 'sechste'],
        ['7', 'sieben', 'siebte'],
        ['8', 'acht', 'achte'],
        ['9', 'neun', 'neunte'],
        ['10', 'zehn', 'zehnte'],
      ],
    },
  ],
};
