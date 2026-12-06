// Paradigmas das classes fechadas — heb.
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
      caption: 'ה"א הידיעה (o artigo definido)',
      head: ['Tipo', 'Forma', 'Significado'],
      rows: [
        ['Artigo definido (ha-yedi’ah)', 'הַ־ (ha-)', 'o, a, os, as'],
        ['Substantivo definido (artigo prefixado)', 'הַדָּבָר', 'a palavra / a coisa'],
      ],
      note: 'O artigo hebraico é o prefixo הַ־ (ha-), invariável em gênero e número. Em cadeia construta (“X de Y”), o artigo vai só no 2º termo (בֵּית הַמֶּלֶךְ “a casa do rei”); em termos coordenados com וְ, cada um recebe o seu (הַבַּיִת וְהַשָּׁעָר “a casa e o portão”).',
    },
  ],
  pronoun: [
    {
      caption: 'Pronomes pessoais',
      head: ['Pessoa', 'Sufixo (posse)', 'Pronome (poss./sufixo)'],
      rows: [
        ['1ª', 'ִי', 'אֲנִי / אֲנֹכִי (aní/anokhi)'],
        ['2ª masc.', 'ךָ', 'אַתָּה (atá)'],
        ['2ª fem.', 'ךְ', 'אַתְּ (at)'],
        ['3ª masc.', 'וֹ', 'הוּא (hú)'],
        ['3ª fem.', 'הּ', 'הִיא (hí)'],
      ],
      note: 'O pronome possessivo é um sufixo: בֵּיתִי (minha casa) = בֵּית + י.',
    },
  ],
  preposition: [
    {
      caption: 'Preposições de uma letra',
      head: ['Preposição', 'Significado'],
      rows: [
        ['בְּ', 'em, dentro de, com'],
        ['לְ', 'para, a'],
        ['מִן', 'de, a partir de'],
        ['בְּ + לְ', 'de (deslocamento)'],
        ['עַל', 'sobre'],
        ['אֶל', 'a, até'],
        ['עִם', 'com'],
        ['כְּ', 'como, conforme'],
        ['אֵת', 'com; a — marcador de objeto direto (não é o pronome אַתְּ)'],
      ],
      note: 'As preposições hebraicas mais frequentes têm uma letra só: por isso uma classe fechada em hebraico cabe numa linha.',
    },
  ],
  particle: [
    {
      caption: 'Advérbios e partículas invariáveis',
      head: ['Partícula', 'Sentido'],
      rows: [
        ['גַּם', 'também'],
        ['אַף', 'também, até'],
        ['אָז', 'então'],
        ['לָכֵן', 'portanto'],
        ['אָכֵן', 'verdadeiramente'],
        ['אוּלַי', 'talvez'],
        ['עוֹד', 'ainda'],
        ['רַק', 'só, apenas'],
      ],
      note: 'Partículas e advérbios não flexionam: recebem só nota, sem tabela de casos.',
    },
  ],
  conjunction: [
    {
      caption: 'Conjunções',
      head: ['Conjunção', 'Função'],
      rows: [
        ['וְ (waw)', 'e — a conjunção mais comum do hebraico'],
        ['כִּי', 'porque'],
        ['אִם, כְּאִלּוּ', 'se, como se'],
        ['אַךְ, אֲבָל, וְאַךְ', 'mas, porém (עִם־ im é preposição: “com”)'],
        ['לְמָעַן, כְּדֵי', 'para que'],
        ['אֲנַא, אִם־כֵּן', 'agora, então'],
      ],
      note: 'Em prosa, a conjunção copulativa vira apenas a letra waw (ו), que é uma conjunção.',
    },
  ],
  numeral: [
    {
      caption: 'Números',
      head: ['Número', 'Cardinal (masc./fem.)', 'Observação'],
      rows: [
        ['1', 'אֶחָד / אַחַת', 'feminino diferente'],
        ['2', 'שְׁנַיִם / שְׁתַּיִם', 'dual próprio'],
        ['3', 'שָׁלוֹשׁ', ''],
        ['4', 'אַרְבָּע', ''],
        ['5', 'חָמֵשׁ', ''],
        ['10', 'עֶשֶׂר', 'base para 11–19 e 20+'],
        ['100', 'מֵאָה', 'base para todos os maiores'],
      ],
      note: 'O hebraico tem dual, que o português e o grego não têm: dois = שְׁנַיִם (masc.) / שְׁתַּיִם (fem.).',
    },
  ],
};
