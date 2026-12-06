// Paradigmas das classes fechadas — ar.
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
      caption: 'أداة التعريف (o artigo definido)',
      head: ['Tipo', 'Forma'],
      rows: [
        ['Artigo definido', 'الـ (al-)'],
        ['Artigo indefinido', 'não existe (usa-se tanwīn -un/-an/-in)'],
      ],
      note: 'O árabe tem um único artigo definido, al- (الـ), invariável em gênero e número; a indefinição é marcada pelo tanwīn.',
    },
  ],
  pronoun: [
    {
      caption: 'الضمائر (pronomes)',
      head: ['Pessoa', 'Pronome', 'Sufixo'],
      rows: [
        ['1ª', 'أَنَا', 'ـِي'],
        ['2ª masc.', 'أَنْتَ', 'ـكَ'],
        ['2ª fem.', 'أَنْتِ', 'ـكِ'],
        ['3ª masc.', 'هُوَ', 'ـهُ'],
        ['3ª fem.', 'هِيَ', 'ـهَا'],
      ],
      note: 'O possessivo é sufixo: كتابي (meu livro) = كتاب + ي.',
    },
    {
      caption: 'أسماء الإشارة (demonstrativos)',
      head: ['Tipo', 'Masculino', 'Feminino'],
      rows: [
        ['Perto (este, esta)', 'هَذَا', 'هَذِهِ'],
        ['Longe (aquele, aquela)', 'ذَلِكَ', 'تِلْكَ'],
      ],
    },
  ],
  preposition: [
    {
      caption: 'حروف الجر (preposições)',
      head: ['Preposição', 'Significado'],
      rows: [
        ['مِن', 'de, a partir de'],
        ['إِلَى', 'a, até'],
        ['فِي', 'em, dentro de'],
        ['عَلَى', 'sobre, em cima de'],
        ['بِـ', 'com, por meio de'],
        ['لِـ', 'para, de (posse)'],
        ['عَنْ', 'sobre, acerca de'],
        ['حَتَّى', 'até, até que'],
      ],
    },
  ],
  conjunction: [
    {
      caption: 'أدوات الربط (conjunções)',
      head: ['Conjunção', 'Função'],
      rows: [
        ['وَ', 'e'],
        ['أَوْ', 'ou'],
        ['بَلْ', 'mas (contraste)'],
        ['لِأَنَّ', 'porque'],
        ['إِذَا / إِنَّ', 'se, quando'],
        ['حَتَّى', 'até que, para que'],
        ['فَـ', 'então (consequência)'],
        ['لَمَّا', 'quando, já que'],
      ],
    },
  ],
  numeral: [
    {
      caption: 'الأرقام',
      head: ['Número', 'Cardinal'],
      rows: [
        ['1', 'واحد (wāḥid)'],
        ['2', 'اثنان (ithnān)'],
        ['3', 'ثلاثة (thalātha)'],
        ['4', 'أربعة (arbaʿa)'],
        ['5', 'خمسة (khamsa)'],
        ['6', 'ستة (sitta)'],
        ['7', 'سبعة (sabʿa)'],
        ['8', 'ثمانية (thamāniya)'],
        ['9', 'تسعة (tisʿa)'],
        ['10', 'عشرة (ʿashara)'],
      ],
      note: 'O sistema é decimal: de 3 a 10 a forma é a mesma nos três gêneros (em contraste com PT/ES).',
    },
  ],
};
