// Paradigmas das classes fechadas — es.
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
      caption: 'Artículos definidos e indefinidos',
      head: ['Gênero / número', 'Definido', 'Indefinido'],
      rows: [
        ['Masculino singular', 'el', 'un'],
        ['Feminino singular', 'la', 'una'],
        ['Neutro', 'lo', '—'],
        ['Masculino plural', 'los', 'unos'],
        ['Feminino plural', 'las', 'unas'],
      ],
      note: 'El español tiene 8 formas, igual que el portugués: la diferencia está en el timbre, no en la estructura (más el artículo neutro lo).',
    },
  ],
  pronoun: [
    {
      caption: 'Pronombres',
      head: ['Tipo', 'Singular', 'Plural'],
      rows: [
        ['Personales', 'yo, tú, él/ella', 'nosotros, vosotros, ellos/ellas'],
        ['Posesivos', 'mío, tuyo, suyo', 'nuestros, vuestros, suyos'],
        ['Demonstrativos', 'este, ese, aquel', 'estos, esos, aquellos'],
      ],
    },
  ],
  preposition: [
    {
      caption: 'Preposiciones',
      head: ['Preposición', 'Ejemplo'],
      rows: [
        [
          'a, de, en, para, por, con, sin',
          'a Dios / de amor / en el mundo / para siempre / por la fe / con amor / sin duda',
        ],
        [
          'al (a + el), del (de + el)',
          'al monte / del cielo (contracciones obligatorias)',
        ],
        [
          'sobre, bajo, entre, hasta, desde',
          'sobre la mesa / bajo tierra / entre ellos / hasta el fin / desde hoy',
        ],
        ['hacia, ante, tras, contra', 'hacia Él / ante el juez / tras la puerta / contra el mundo'],
      ],
    },
  ],
  conjunction: [
    {
      caption: 'Conjunciones',
      head: ['Conjunción', 'Función'],
      rows: [
        ['y, o, pero', 'adición, elección, oposición'],
        ['como, según', 'comparación / modo'],
        ['porque, pues, ya que', 'causa'],
        ['cuando, mientras', 'tiempo'],
        ['si, aunque, salvo que', 'condición, concesión'],
        ['para que, a fin de que', 'finalidad'],
        ['por lo tanto, luego', 'conclusión'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'Numerales',
      head: ['Número', 'Cardinal', 'Ordinal'],
      rows: [
        ['1', 'uno', 'primero'],
        ['2', 'dos', 'segundo'],
        ['3', 'tres', 'tercero'],
        ['4', 'cuatro', 'cuarto'],
        ['5', 'cinco', 'quinto'],
        ['6', 'seis', 'sexto'],
        ['7', 'siete', 'sétimo'],
        ['8', 'ocho', 'octavo'],
        ['9', 'nueve', 'noveno'],
        ['10', 'diez', 'décimo'],
      ],
    },
  ],
};
