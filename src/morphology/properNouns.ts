// Nomes próprios bíblicos — trava anti-conjugação.
// Problema: o motor local chuta classe pela terminação ("belem" → "bel"+"em"
// virava candidato a "belar/beler/belir" e mostrava conjugação; "Belém" virava
// substantivo comum com plural "Beléms"). Nome próprio não flexiona: mostra
// no máximo o significado ("casa do pão") + link de dicionário.
// Funciona para qualquer tradução (gazetteer multilíngue normalizado), mesmo
// sem modelo POS baixado.

import { normWithoutMarks } from '../utils/diacritics';

export interface ProperEntry {
  /** Nome canônico para exibição */
  display: string;
  /** Significado / glosa curta (pt) */
  pt: string;
  /** Significado / glosa curta (en) */
  en: string;
}

function norm(s: string): string {
  return normWithoutMarks(s).trim();
}

// Lista curada: pessoas, lugares, povos. Chave = forma normalizada; variantes
// (com/sem acento, pt/en/es) apontam para a mesma entrada.
export const RAW_PROPER_NOUNS: Array<
  [forms: string[], pt: string, en: string, display: string]
> = [
  [
    ['belém', 'belem', 'bethlehem', 'belen', 'betlemme', 'bethléem', 'вифлеем'],
    'casa do pão',
    'house of bread',
    'Belém',
  ],
  [
    ['jerusalém', 'jerusalem', 'jerusalen', 'gerusalemme', 'jérusalem', 'ierusalem', 'иерусалим'],
    'cidade da paz',
    'city of peace',
    'Jerusalém',
  ],
  [['jesus', 'yeshua', 'iesus', 'иисус', 'يسوع'], 'Javé salva', 'Yahweh saves', 'Jesus'],
  [
    ['cristo', 'christ', 'christus', 'christo', 'христос', 'مسيح'],
    'o Ungido',
    'the Anointed',
    'Cristo',
  ],
  [
    ['maria', 'mary', 'maría', 'marie', 'мария', 'مريم'],
    'nome próprio (heb. Miryam)',
    'proper name (heb. Miryam)',
    'Maria',
  ],
  [
    ['moisés', 'moises', 'moses', 'moïse', 'mosè', 'моисей', 'موسى'],
    'tirado das águas',
    'drawn from the waters',
    'Moisés',
  ],
  [
    ['abraão', 'abraao', 'abraham', 'abrahán', 'авраам', 'إبراهيم'],
    'pai de multidão',
    'father of multitude',
    'Abraão',
  ],
  [['davi', 'david', 'давид', 'داود'], 'amado', 'beloved', 'Davi'],
  [
    ['salomão', 'salomao', 'solomon', 'salomón', 'соломон', 'سليمان'],
    'pacífico',
    'peaceful',
    'Salomão',
  ],
  [['israel', 'израиль', 'إسرائيل'], 'Deus prevalece', 'God prevails', 'Israel'],
  [['judá', 'juda', 'judah', 'يهوذا'], 'louvor', 'praise', 'Judá'],
  [
    ['egito', 'egipto', 'egypt', 'egipto', 'egitto', 'égypte', 'مصر'],
    'terra dos coptas',
    'land of the Copts',
    'Egito',
  ],
  [['roma', 'rome'], 'Roma', 'Rome', 'Roma'],
  [
    ['babilônia', 'babilonia', 'babylon', 'babilonia', 'babylone', 'بابل'],
    'porta de Deus',
    'gate of God',
    'Babilônia',
  ],
  [
    ['nazaré', 'nazare', 'nazareth', 'nazaret', 'الناصرة'],
    'rebento, broto',
    'sprout, branch',
    'Nazaré',
  ],
  [
    ['galileia', 'galileia', 'galilee', 'galilea', 'galilée', 'الجليل'],
    'região, distrito',
    'region, district',
    'Galileia',
  ],
  [
    ['jordão', 'jordao', 'jordan', 'jordán', 'giordano', 'الأردن'],
    'o que desce',
    'the descender',
    'Jordão',
  ],
  [['sinai'], 'nome próprio (monte)', 'proper name (mount)', 'Sinai'],
  [['paulo', 'pablo', 'paul', 'paolo', 'paulus', 'павел'], 'pequeno', 'small', 'Paulo'],
  [
    ['pedro', 'peter', 'pierre', 'pietro', 'petrus', 'пётр', 'петр'],
    'pedra, rocha',
    'stone, rock',
    'Pedro',
  ],
  [
    [
      'joão', 'joao', 'john', 'juan', 'jean', 'giovanni', 'ioannes', 'иоанн',
      'Ἰωάννης', 'ιωάννης', 'ιωαννης',
    ],
    'Javé é gracioso',
    'Yahweh is gracious',
    'João',
  ],
  [['mateus', 'mateo', 'matthew', 'matthieu', 'matteo'], 'dom de Javé', 'gift of Yahweh', 'Mateus'],
  [
    ['marcos', 'marcos', 'mark', 'marc', 'marco'],
    'nome próprio (lat. Marcus)',
    'proper name (lat. Marcus)',
    'Marcos',
  ],
  [['lucas', 'luke', 'luc', 'luca'], 'luminoso', 'luminous', 'Lucas'],
  [
    ['tiago', 'santiago', 'james', 'jacques', 'giacomo'],
    'o suplantador (cf. Jacó)',
    'the supplanter (cf. Jacob)',
    'Tiago',
  ],
  [['judas', 'judas'], 'louvor', 'praise', 'Judas'],
  [['josé', 'jose', 'joseph', 'يوسف'], 'que Javé acrescente', 'may Yahweh add', 'José'],
  [['jacó', 'jaco', 'jacob', 'jacob', 'يعقوب'], 'suplantador', 'supplanter', 'Jacó'],
  [['isaque', 'isaac', 'isaac', 'إسحاق'], 'riso', 'laughter', 'Isaque'],
  [['sara', 'sarah', 'sara', 'سارة'], 'princesa', 'princess', 'Sara'],
  [['rebeca', 'rebecca'], 'laço, cativeiro (incerto)', 'snare (uncertain)', 'Rebeca'],
  [['esaú', 'esau', 'esaú'], 'peludo', 'hairy', 'Esaú'],
  [['josué', 'josue', 'joshua', 'josué', 'giosuè'], 'Javé salva', 'Yahweh saves', 'Josué'],
  [['calebe', 'caleb'], 'cão (servo fiel)', 'dog (faithful servant)', 'Calebe'],
  [['rute', 'rut', 'ruth'], 'amizade', 'friendship', 'Rute'],
  [['ester', 'esther'], 'estrela', 'star', 'Ester'],
  [['daniel'], 'Deus é meu juiz', 'God is my judge', 'Daniel'],
  [['ezequiel', 'ezequiel', 'ezekiel'], 'Deus fortalece', 'God strengthens', 'Ezequiel'],
  [['isaías', 'isaias', 'isaiah', 'isaías'], 'Javé salva', 'Yahweh saves', 'Isaías'],
  [['jeremias', 'jeremiah', 'jeremías'], 'Javé exalta', 'Yahweh exalts', 'Jeremias'],
  [['samuel', 'صموئيل'], 'ouvido por Deus', 'heard by God', 'Samuel'],
  [['saul', 'saúl', 'شاول'], 'pedido', 'asked for', 'Saul'],
  [
    ['elias', 'elías', 'elijah', 'élie', 'elia', 'إيليا'],
    'meu Deus é Javé',
    'my God is Yahweh',
    'Elias',
  ],
  [['eliseu', 'eliseo', 'elisha', 'أليشع'], 'Deus é salvação', 'God is salvation', 'Eliseu'],
  [['noé', 'noe', 'noah', 'noé', 'نوح'], 'descanso', 'rest', 'Noé'],
  [['adão', 'adao', 'adam', 'adán', 'آدم'], 'homem, terra', 'man, ground', 'Adão'],
  [['eva', 'eve', 'حواء'], 'vida', 'life', 'Eva'],
  [['caim', 'cain', 'caín', 'قايين'], 'adquirido', 'acquired', 'Caim'],
  [['abel', 'هابيل'], 'sopro, vapor', 'breath, vapor', 'Abel'],
  [['enoc', 'enoque', 'enoch'], 'dedicado', 'dedicated', 'Enoque'],
  [
    ['matusalém', 'matusalem', 'methuselah'],
    'homem do dardo (incerto)',
    'man of the dart (uncertain)',
    'Matusalém',
  ],
  [['sem', 'shem'], 'nome, renome', 'name, renown', 'Sem'],
  [['cam', 'ham'], 'quente', 'hot', 'Cam'],
  [['jafé', 'jafe', 'japheth'], 'expansão', 'expansion', 'Jafé'],
  [['labão', 'laban', 'labán'], 'branco', 'white', 'Labão'],
  [['benjamim', 'benjamin', 'benjamín'], 'filho da direita', 'son of the right hand', 'Benjamim'],
  [['efraim', 'ephraim', 'efraín'], 'frutífero', 'fruitful', 'Efraim'],
  [['manassés', 'manasses', 'manasseh'], 'esquecimento', 'forgetfulness', 'Manassés'],
];

const MAP = new Map<string, ProperEntry>();

export function rebuildProperNounIndex(): void {
  MAP.clear();
  for (const [forms, pt, en, display] of RAW_PROPER_NOUNS) {
    if (!display) continue;
    for (const f of forms) {
      const k = norm(f);
      if (k && !MAP.has(k)) MAP.set(k, { display, pt, en });
    }
  }
}

rebuildProperNounIndex();

/** Verdadeiro se a palavra é nome próprio bíblico conhecido (qualquer língua).
 *  Tenta também sem o artigo ال- árabe (المسيح → مسيح). */
export function detectProperNoun(word: string): ProperEntry | null {
  const k = norm(word);
  if (!k) return null;
  const hit = MAP.get(k);
  if (hit) return hit;
  if (k.startsWith('ال') && k.length > 4) return MAP.get(k.slice(2)) ?? null;
  if (/^[وفبل]ال/.test(k) && k.length > 5) return MAP.get(k.slice(3)) ?? null;
  // ERR-99: preposição/conjunção de uma letra colada ao nome (بموسى = "por
  // meio de Moisés"). Sem isto, o ب saía e موسى caía no dicionário comum
  // ("navalha").
  if (/^[وفبلك][^ا]/.test(k) && k.length >= 4) return MAP.get(k.slice(1)) ?? null;
  return null;
}

/** Glosa do nome próprio no idioma do site. */
export function properGloss(word: string, appLang: string): string | null {
  const e = detectProperNoun(word);
  if (!e) return null;
  return appLang === 'en' ? e.en : e.pt;
}
