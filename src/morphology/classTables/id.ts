// Paradigmas das classes fechadas — id.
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
      caption: 'Tidak ada artikel (não há artigo)',
      head: ['Tipo', 'Nota'],
      rows: [
        ['Artigo definido', 'não existe em indonésio'],
        ['Artigo indefinido', 'não existe; usa-se "sebuah" quando necessário'],
      ],
      note: 'Como o russo e o coreano, o indonésio é uma língua sem artigo: a definitude vem do contexto ou de "itu".',
    },
  ],
  pronoun: [
    {
      caption: 'Kata ganti (pronomes)',
      head: ['Tipo', 'Singular', 'Plural'],
      rows: [
        ['Personais', 'saya/aku, kamu/Anda/engkau, dia/ia', 'kami/kita, kalian/mereka'],
        ['Possessivos', '-ku, -mu, -nya', '-kami, -mereka'],
        ['Demonstrativos', 'ini, itu', 'ini, itu'],
        ['Indefinidos / Quantificadores', 'semua, segala, setiap, sesuatu', 'semua, segala, masing-masing'],
      ],
    },
  ],
  preposition: [
    {
      caption: 'Kata depan (preposições)',
      head: ['Preposição', 'Significado'],
      rows: [
        ['di, ke', 'em, para (lugar)'],
        ['dari, daripada', 'de (origem)'],
        ['pada', 'em (tempo), sobre'],
        ['untuk, bagi', 'para'],
        ['dengan', 'com'],
        ['oleh', 'por (agente)'],
        ['tanpa', 'sem'],
        ['seperti, sebagai', 'como (comparação / na qualidade de)'],
        ['antara, sampai, sejak', 'entre, até, desde'],
      ],
    },
  ],
  conjunction: [
    {
      caption: 'Kata penghubung (conjunções)',
      head: ['Conjunção', 'Função'],
      rows: [
        ['dan, atau, tetapi', 'adição, alternativa, contraste'],
        ['karena, sebab', 'causa'],
        ['ketika, setelah, sebelum', 'tempo'],
        ['jika, meskipun, walaupun, sekalipun', 'condição, concessão ("se, ainda que, embora")'],
        ['agar, supaya', 'finalidade'],
        ['maka, sehingga', 'conclusão (jadi é verbo: “tornar-se”)'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'Bilangan (numerais)',
      head: ['Número', 'Cardinal'],
      rows: [
        ['1', 'satu'],
        ['2', 'dua'],
        ['3', 'tiga'],
        ['4', 'empat'],
        ['5', 'lima'],
        ['6', 'enam'],
        ['7', 'tujuh'],
        ['8', 'delapan'],
        ['9', 'sembilan'],
        ['10', 'sepuluh'],
      ],
      note: 'Os numerais cardinais são invariáveis: satu, dua, tiga não concordam com o substantivo.',
    },
  ],
};
