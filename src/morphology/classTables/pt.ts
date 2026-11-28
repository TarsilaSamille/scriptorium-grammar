// Paradigmas das classes fechadas — pt.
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
      caption: 'Artigos — definição por gênero e número',
      head: ['Gênero / número', 'Definido', 'Indefinido'],
      rows: [
        ['Masculino singular', 'o', 'um'],
        ['Feminino singular', 'a', 'uma'],
        ['Masculino plural', 'os', 'uns'],
        ['Feminino plural', 'as', 'umas'],
      ],
      note: 'Português tem 4 definidos + 4 indefinidos = 8 itens, um sistema completo e fixo.',
    },
  ],
  pronoun: [
    {
      caption: 'Pronomes pessoais',
      head: ['Pessoa', 'Singular', 'Plural'],
      rows: [
        ['1ª', 'eu', 'nós'],
        ['2ª', 'tu', 'vós'],
        ['3ª', 'ele, ela', 'eles, elas'],
      ],
    },
    {
      caption: 'Pronomes oblíquos tônicos',
      head: ['Pessoa', 'Forma', 'Uso'],
      rows: [
        ['1ª sg.', 'mim, comigo', 'depois de preposição: comigo, para mim'],
        ['2ª sg.', 'ti, contigo', 'contigo, para ti'],
        ['3ª sg.', 'ele, ela, consigo', 'consigo (reflexivo)'],
        ['1ª pl.', 'nós, conosco', 'conosco'],
        ['2ª pl.', 'vós, convosco', 'convosco'],
        ['3ª pl.', 'eles, elas', 'para eles/elas'],
      ],
      note: '“comigo” é contração de com + mim: pronome oblíquo tônico, não substantivo (não tem plural *comigos).',
    },
    {
      caption: 'Pronomes possessivos e demonstrativos',
      head: ['Tipo', 'Singular', 'Plural'],
      rows: [
        ['Possessivo (1ª)', 'meu, minha', 'meus, minhas'],
        ['Possessivo (2ª)', 'teu, tua', 'teus, tuas'],
        ['Possessivo (3ª)', 'seu, sua', 'seus, suas'],
        ['Demonstrativo', 'este, esta, esse, aquela', 'estes, estas, esses, aquelas'],
      ],
    },
  ],
  preposition: [
    {
      caption: 'Preposições principais',
      head: ['Preposição', 'Exemplo'],
      rows: [
        ['a, de, para, por', 'vou a São Paulo / venho de casa / para / por você'],
        ['em, sobre, sob', 'em casa / sobre a mesa / sob a mesa'],
        ['entre, até, ante, perante', 'entre nós / até amanhã / perante o juiz'],
        ['com, sem, contra, desde', 'com você / sem medo / desde já'],
        ['conforme, segundo, durante, mediante', 'segundo a Escritura / conforme a promessa'],
        ['trás, após, mediante', 'trás da porta / após o dia / mediante a graça'],
      ],
    },
  ],
  conjunction: [
    {
      caption: 'Conjunções',
      head: ['Conjunção', 'Exemplo', 'Função'],
      rows: [
        ['e, nem', 'vim e vi', 'adição / oposição'],
        ['ou', 'gosto ou não?', 'alternância'],
        ['mas', 'pequeno, mas forte', 'oposição'],
        ['pois', 'não foi, pois faltou', 'explicação'],
        ['porque', 'vim porque chorei', 'causa'],
        [
          'quando, como, se',
          'quando cheguei / como sei / se vier',
          'tempo / comparação / condição',
        ],
        ['embora, ainda que', 'embora cansado', 'concessão'],
        ['para que, a fim de que', 'para que veja', 'finalidade'],
        ['Portanto, pois, logo', 'portanto, vou', 'conclusão'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'Numerais cardinais',
      head: ['Número', 'Cardinal'],
      rows: [
        ['1', 'um, uma'],
        ['2', 'dois, duas'],
        ['3', 'três'],
        ['4', 'quatro'],
        ['5', 'cinco'],
        ['6', 'seis'],
        ['7', 'sete'],
        ['8', 'oito'],
        ['9', 'nove'],
        ['10', 'dez'],
      ],
    },
  ],
};
