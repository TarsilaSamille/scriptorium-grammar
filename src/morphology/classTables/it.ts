// Paradigmas das classes fechadas — it.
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
      caption: 'Articoli',
      head: ['Genere / numero', 'Definito', 'Indefinito'],
      rows: [
        ['Maschile sing.', 'il / lo', 'un'],
        ['Femminile sing.', 'la', 'una'],
        ['Maschile plur.', 'i / gli', 'dei / degli'],
        ['Femminile plur.', 'le', 'delle'],
      ],
      note: 'O italiano usa il/lo e i/gli segundo o som inicial do substantivo: é o mesmo sistema do português com variante diante de s+consoante, z, gn, ps, y.',
    },
  ],
  pronoun: [
    {
      caption: 'Pronomi',
      head: ['Tipo', 'Singolare', 'Plurale'],
      rows: [
        ['Personali', 'io, tu, lui/lei, esso/essa', 'noi, voi, loro, essi/esse'],
        ['Possessivi', 'mio, tuo, suo', 'nostro, vostro, loro'],
        ['Dimostrativi', 'questo, quello', 'questi, quelli'],
        ['Indefiniti', 'molto, tutto, alcuno, nessuno', 'molti/molte, tutti/tutte, alcuni/alcune'],
      ],
    },
  ],
  preposition: [
    {
      caption: 'Preposizioni',
      head: ['Preposizione', 'Esempio'],
      rows: [
        ['a, di, da, in, per', 'a Dio / di fede / da Gesù / in Italia / per amore'],
        ['con, senza, su, tra, fra', 'con Dio / senza paura / sulla tavola / tra voi / fra noi'],
        ['secondo, davanti, presso, verso, durante', 'secondo la parola / davanti a Dio / verso casa'],
        ['fino a, da (da = da tempo)', 'fino a domani / da tre giorni'],
      ],
    },
  ],
  conjunction: [
    {
      caption: 'Congiunzioni',
      head: ['Congiunzione', 'Funzione'],
      rows: [
        ['e, o, ma', 'aggiunta, alternativa, opposizione'],
        ['perché, poiché, siccome', 'causa'],
        ['quando, mentre, finché', 'tempo'],
        ['se, benché, sebbene', 'condizione, concessione'],
        ['affinché, perché', 'scopo'],
        ['quindi, allora, per cui', 'conclusione'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'Numeri cardinali',
      head: ['Numero', 'Cardinale', 'Ordinale'],
      rows: [
        ['1', 'uno', 'primo'],
        ['2', 'due', 'secondo'],
        ['3', 'tre', 'terzo'],
        ['4', 'quattro', 'quarto'],
        ['5', 'cinque', 'quinto'],
        ['6', 'sei', 'sesto'],
        ['7', 'sette', 'settimo'],
        ['8', 'otto', 'ottavo'],
        ['9', 'nove', 'nono'],
        ['10', 'dieci', 'decimo'],
      ],
    },
  ],
};
