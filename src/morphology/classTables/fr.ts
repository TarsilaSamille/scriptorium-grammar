// Paradigmas das classes fechadas — fr.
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
      caption: 'Articles',
      head: ['Genre / nombre', 'Défini', 'Indéfini', 'Partitif'],
      rows: [
        ['Masculin sg.', 'le', 'un', 'du'],
        ['Féminin sg.', 'la', 'une', 'de la'],
        ['Masculin pl.', 'les', 'des', 'de(s)'],
        ['Féminin pl.', 'les', 'des', 'de(s)'],
      ],
      note: 'O francês tem três séries: definido, indefinido e partitivo (du, de la) — o partitivo é o que o português perdeu.',
    },
    {
      caption: 'Déterminants',
      head: ['Type', 'Singulier', 'Pluriel'],
      rows: [
        ['Possessifs', 'mon, ma, ton, ta, son, sa', 'mes, tes, ses, nos, vos, leurs'],
        ['Démonstratifs', 'ce, cet, cette', 'ces'],
      ],
    },
  ],
  pronoun: [
    {
      caption: 'Pronoms',
      head: ['Type', 'Singulier', 'Pluriel'],
      rows: [
        ['Personnels', 'je, tu, il/elle', 'nous, vous, ils/elles'],
        ['Indéfinis', 'rien, personne, aucun, quelqu’un', 'tous, toutes, quelques-uns'],
        ['Démonstratifs', 'celui, celle, ceci, cela', 'ceux, celles'],
        ['Relatifs', 'qui, que, dont, où', 'lequel, laquelle, lesquels, lesquelles'],
      ],
    },
  ],
  preposition: [
    {
      caption: 'Prépositions',
      head: ['Préposition', 'Exemple'],
      rows: [
        ['à, de, en', 'à Dieu / de la foi / en grec'],
        ['dans, sur, sous', 'dans le temple / sur la table / sous terre'],
        ['avec, sans, pour', 'avec amour / sans peur / pour toi'],
        ['par, chez', 'par la foi / chez lui'],
        ['entre, jusqu\u2019à, depuis', 'entre eux / jusqu\u2019à demain / depuis ce jour'],
        ['vers, durant', 'vers Dieu / durant la crise'],
      ],
    },
  ],
  conjunction: [
    {
      caption: 'Conjunctions',
      head: ['Conjonction', 'Fonction'],
      rows: [
        ['et, ou, mais', 'addition, alternative, opposition'],
        ['car, parce que, puisque', 'cause'],
        ['quand, lorsque, pendant que', 'temps'],
        ['si, bien que, quoique', 'condition, concession'],
        ['pour que, afin que', 'but'],
        ['donc, alors, par conséquent', 'conséquence'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'Numéraux cardinaux',
      head: ['Nombre', 'Cardinal', 'Ordinal'],
      rows: [
        ['1', 'un', 'premier'],
        ['2', 'deux', 'deuxième'],
        ['3', 'trois', 'troisième'],
        ['4', 'quatre', 'quatrième'],
        ['5', 'cinq', 'cinquième'],
        ['6', 'six', 'sixième'],
        ['7', 'sept', 'septième'],
        ['8', 'huit', 'huitième'],
        ['9', 'neuf', 'neuvième'],
        ['10', 'dix', 'dixième'],
      ],
    },
  ],
};
