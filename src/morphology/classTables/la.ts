// Paradigmas das classes fechadas — la.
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
      caption: 'Artigos',
      head: ['Tipo', 'Masc.', 'Fem.', 'Neutro'],
      rows: [
        ['Definido', 'ille', 'illa', 'illud'],
        ['Indefinido (adjetivo)', 'quidam', 'quaedam', 'quiddam'],
        ['Indefinido (substantivo)', 'quis', 'qua', 'quid'],
      ],
      note: 'O latim clássico não tinha artigo definido; o demonstrativo (ille, illa, illud) originou os artigos das línguas românicas.',
    },
  ],
  pronoun: [
    {
      caption: 'Pronomes pessoais',
      head: ['Pessoa', 'Singular', 'Plural'],
      rows: [
        ['1ª', 'ego', 'nos'],
        ['2ª', 'tu', 'vos'],
        ['3ª (reflexivo)', 'se', 'se'],
      ],
    },
    {
      caption: 'Casos dos pronomes pessoais (ego · tu)',
      head: ['Caso', '1ª sg (eu)', '2ª sg (tu)', '1ª pl (nós)', '2ª pl (vós)'],
      rows: [
        ['Nominativo', 'ego', 'tu', 'nos', 'vos'],
        ['Genitivo', 'mei', 'tui', 'nostri / nostrum', 'vestri / vestrum'],
        ['Dativo', 'mihi', 'tibi', 'nobis', 'vobis'],
        ['Acusativo', 'me', 'te', 'nos', 'vos'],
        ['Ablativo', 'me', 'te', 'nobis', 'vobis'],
      ],
    },
    {
      caption: 'Pronomes demonstrativos e relativos',
      head: ['Tipo', 'Masc.', 'Fem.', 'Neutro'],
      rows: [
        ['hic, haec, hoc', 'hic', 'haec', 'hoc'],
        ['is, ea, id', 'is', 'ea', 'id'],
        ['iste, ista, istud', 'iste', 'ista', 'istud'],
        ['ipse, ipsa, ipsum', 'ipse', 'ipsa', 'ipsum'],
        ['qui, quae, quod (relativo)', 'qui', 'quae', 'quod'],
      ],
    },
    {
      caption: 'Declinação de ipse, ipsa, ipsum (o mesmo, ele mesmo)',
      head: ['Caso', 'Masc. sg.', 'Fem. sg.', 'Neutro sg.', 'Plural (M/F/N)'],
      rows: [
        ['Nominativo', 'ipse', 'ipsa', 'ipsum', 'ipsi / ipsae / ipsa'],
        ['Genitivo', 'ipsius', 'ipsius', 'ipsius', 'ipsorum / ipsarum / ipsorum'],
        ['Dativo', 'ipsi', 'ipsi', 'ipsi', 'ipsis'],
        ['Acusativo', 'ipsum', 'ipsam', 'ipsum', 'ipsos / ipsas / ipsa'],
        ['Ablativo', 'ipso', 'ipsa', 'ipso', 'ipsis'],
      ],
      note: 'Pronome enfático/demonstrativo: ipso é ablativo (e às vezes dativo) de ipse.',
    },
    {
      caption: 'Declinação de hic, haec, hoc (este, esta, isto)',
      head: ['Caso', 'Masc. sg.', 'Fem. sg.', 'Neutro sg.', 'Plural (M/F/N)'],
      rows: [
        ['Nominativo', 'hic', 'haec', 'hoc', 'hi / hae / haec'],
        ['Genitivo', 'huius', 'huius', 'huius', 'horum / harum / horum'],
        ['Dativo', 'huic', 'huic', 'huic', 'his / his / his'],
        ['Acusativo', 'hunc', 'hanc', 'hoc', 'hos / has / haec'],
        ['Ablativo', 'hoc', 'hac', 'hoc', 'his / his / his'],
      ],
    },
    {
      caption: 'Pronomes possessivos',
      head: ['Pessoa', 'Singular', 'Plural'],
      rows: [
        ['1ª', 'meus, mea, meum', 'nostri, nostra, nostrum'],
        ['2ª', 'tuus, tua, tuum', 'vestri, vestra, vestrum'],
        ['3ª', 'suus, sua, suum', 'sui, sua, suum'],
      ],
    },
  ],
  preposition: [
    {
      caption: 'Preposições latinas e o caso que regem',
      head: ['Preposição', 'Significado', 'Caso regido'],
      rows: [
        ['ad', 'a, para', 'Acusativo'],
        ['apud', 'junto a, perto de, com', 'Acusativo'],
        ['in', 'em, dentro de', 'Acusativo / Ablativo'],
        ['cum', 'com', 'Ablativo'],
        ['per', 'através de, por', 'Acusativo'],
        ['pro', 'diante de, em favor de', 'Ablativo'],
        ['sine', 'sem', 'Ablativo'],
        ['de', 'de (origem)', 'Ablativo'],
        ['e / ex', 'de (partida)', 'Ablativo'],
        ['trans', 'através de', 'Acusativo'],
        ['sub', 'sob', 'Ablativo / Acusativo'],
        ['super', 'sobre', 'Ablativo / Acusativo'],
      ],
      note: 'O latim tem dois casos na preposição: acusativo e ablativo.',
    },
  ],
  conjunction: [
    {
      caption: 'Conjunções latinas',
      head: ['Conjunção', 'Função'],
      rows: [
        ['et', 'e'],
        ['aut / autem', 'ou / mas'],
        ['sed', 'mas'],
        ['enim', 'pois (explica)'],
        ['nam', 'porque'],
        ['igitur', 'portanto'],
        ['quia', 'porque'],
        ['quoniam', 'já que'],
        ['cum', 'quando, embora'],
        ['ut', 'que, para que'],
        ['ne', 'nem, não … (proibição)'],
        ['neque / nec', 'e não, nem'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'Números cardinais (1–10)',
      head: ['Número', 'Cardinal', 'Ordinal'],
      rows: [
        ['1', 'unus, una, unum', 'primus'],
        ['2', 'duo, duae, duo', 'secundus'],
        ['3', 'tres', 'tertius'],
        ['4', 'quattuor', 'quartus'],
        ['5', 'quinque', 'quintus'],
        ['6', 'sex', 'sextus'],
        ['7', 'septem', 'septimus'],
        ['8', 'octo', 'octavus'],
        ['9', 'novem', 'nonus'],
        ['10', 'decem', 'decimus'],
      ],
    },
  ],
};
