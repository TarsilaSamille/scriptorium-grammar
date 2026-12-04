// Regência verbal: preposição/caso que o verbo rege (para os mais frequentes).
// Chave: lema normalizado (sem acentos, minúsculo). Exibido no idioma do site.

import { normWithoutMarks } from '../utils/diacritics';

type Gov = { pt: string; en: string };

export const RAW_GOVERNMENT: Record<string, Record<string, Gov>> = {
  grc: {
    πιστευω: { pt: '+ dativo (crer em) / εἰς + acusativo', en: '+ dative / εἰς + accusative' },
    ἀκουω: {
      pt: '+ genitivo (ouvir de) / + acusativo (ouvir algo)',
      en: '+ genitive / + accusative',
    },
    ὁραω: { pt: '+ acusativo', en: '+ accusative' },
    λεγω: { pt: '+ dativo (dizer a) / πρός + acusativo', en: '+ dative / πρός + accusative' },
    διδωμι: { pt: '+ dativo (dar a) + acusativo (algo)', en: '+ dative + accusative' },
    ἐρχομαι: { pt: 'εἰς / πρός + acusativo (vir a)', en: 'εἰς / πρός + accusative' },
    πορευομαι: { pt: 'εἰς + acusativo', en: 'εἰς + accusative' },
    ἁπτομαι: { pt: '+ genitivo (tocar em)', en: '+ genitive' },
    ἀγαπαω: { pt: '+ acusativo', en: '+ accusative' },
    εὐχαριστεω: { pt: '+ dativo (agradecer a)', en: '+ dative' },
    ποιέω: { pt: '+ acusativo', en: '+ accusative' },
    δύναμαι: { pt: '+ infinitivo', en: '+ infinitive' },
    οἶδα: { pt: '+ acusativo / + infinitivo', en: '+ accusative / + infinitive' },
    γίνομαι: { pt: '+ nominativo (predicativo)', en: '+ nominative' },
    ἔχω: { pt: '+ acusativo', en: '+ accusative' },
    // πρός regia três casos: genitivo (direção/movimento), dativo (junto a)
    // e acusativo (direção/pessoa). A tabela só trazia o acusativo.
    προς: {
      pt: '+ genitivo (movimento) / + dativo (junto a) / + acusativo (direção, pessoa)',
      en: '+ genitive (motion) / + dative (near) / + accusative (direction, person)',
    },
  },
  la: {
    credere: { pt: '+ dativo (crer em)', en: '+ dative' },
    audire: { pt: '+ acusativo', en: '+ accusative' },
    videre: { pt: '+ acusativo', en: '+ accusative' },
    dicere: { pt: '+ dativo (dizer a)', en: '+ dative' },
    dare: { pt: '+ dativo + acusativo (dar algo a alguém)', en: '+ dative + accusative' },
    venire: { pt: 'ad / in + acusativo', en: 'ad / in + accusative' },
    uti: { pt: '+ ablativo', en: '+ ablative' },
    frui: { pt: '+ ablativo', en: '+ ablative' },
    meminisse: { pt: '+ genitivo', en: '+ genitive' },
    parcere: { pt: '+ dativo (poupar alguém)', en: '+ dative' },
    facere: { pt: '+ acusativo', en: '+ accusative' },
    posse: { pt: '+ infinitivo', en: '+ infinitive' },
    scire: { pt: '+ acusativo', en: '+ accusative' },
    velle: { pt: '+ infinitivo', en: '+ infinitive' },
    loqui: { pt: 'cum + ablativo / de + ablativo', en: 'cum + ablative / de + ablative' },
  },
  de: {
    glauben: { pt: 'an + acusativo (crer em)', en: 'an + accusative' },
    hören: { pt: '+ acusativo', en: '+ accusative' },
    sehen: { pt: '+ acusativo', en: '+ accusative' },
    sagen: { pt: '+ dativo (dizer a)', en: '+ dative' },
    geben: { pt: '+ dativo + acusativo', en: '+ dative + accusative' },
    helfen: { pt: '+ dativo (ajudar alguém)', en: '+ dative' },
    danken: { pt: '+ dativo (agradecer a)', en: '+ dative' },
    denken: { pt: 'an + acusativo (pensar em)', en: 'an + accusative' },
    warten: { pt: 'auf + acusativo (esperar por)', en: 'auf + accusative' },
    'sich freuen': { pt: 'über + acusativo / auf + acusativo', en: 'über / auf + accusative' },
    machen: { pt: '+ acusativo', en: '+ accusative' },
    können: { pt: '+ infinitivo (sem zu)', en: '+ bare infinitive' },
    wissen: { pt: '+ acusativo / von + dativo', en: '+ accusative / von + dative' },
    wollen: { pt: '+ infinitivo (sem zu)', en: '+ bare infinitive' },
  },
  es: {
    creer: { pt: 'en (crer em)', en: 'en' },
    oír: { pt: 'transitivo direto', en: 'direct transitive' },
    ver: { pt: 'transitivo direto (+ a pessoal)', en: 'direct transitive (+ personal a)' },
    decir: { pt: 'a (dizer a alguém)', en: 'a' },
    dar: { pt: 'a (dar algo a alguém)', en: 'a' },
    ir: { pt: 'a / en (ir a)', en: 'a / en' },
    acordarse: { pt: 'de (lembrar-se de)', en: 'de' },
    hacer: { pt: 'transitivo direto', en: 'direct transitive' },
    poder: { pt: '+ infinitivo', en: '+ infinitive' },
    saber: { pt: '+ infinitivo', en: '+ infinitive' },
    hablar: { pt: 'de / con (falar de/com)', en: 'de / con' },
    querer: { pt: '+ infinitivo', en: '+ infinitive' },
  },
  fr: {
    croire: { pt: 'en / à (crer em)', en: 'en / à' },
    entendre: { pt: 'transitivo direto', en: 'direct transitive' },
    voir: { pt: 'transitivo direto', en: 'direct transitive' },
    dire: { pt: 'à (dire à quelqu’un)', en: 'à' },
    donner: { pt: 'à (donner qc à qn)', en: 'à' },
    aller: { pt: 'à / en', en: 'à / en' },
    'se souvenir': { pt: 'de (lembrar-se de)', en: 'de' },
    faire: { pt: '+ infinitif', en: '+ infinitive' },
    pouvoir: { pt: '+ infinitif', en: '+ infinitive' },
    savoir: { pt: '+ infinitif', en: '+ infinitive' },
    parler: { pt: 'de / à', en: 'de / à' },
    vouloir: { pt: '+ infinitif', en: '+ infinitive' },
  },
  it: {
    credere: { pt: 'in / a (crer em)', en: 'in / a' },
    udire: { pt: 'transitivo direto', en: 'direct transitive' },
    vedere: { pt: 'transitivo direto', en: 'direct transitive' },
    dire: { pt: 'a (dire a qualcuno)', en: 'a' },
    dare: { pt: 'a (dare qc a qn)', en: 'a' },
    andare: { pt: 'a / in', en: 'a / in' },
    ricordarsi: { pt: 'di (lembrar-se de)', en: 'di' },
    fare: { pt: '+ infinito', en: '+ infinitive' },
    potere: { pt: '+ infinito', en: '+ infinitive' },
    sapere: { pt: '+ infinito', en: '+ infinitive' },
    parlare: { pt: 'di / con', en: 'di / con' },
    volere: { pt: '+ infinito', en: '+ infinitive' },
  },
  pt: {
    crer: { pt: 'em (crer em)', en: 'em' },
    ouvir: { pt: 'transitivo direto', en: 'direct transitive' },
    ver: { pt: 'transitivo direto', en: 'direct transitive' },
    dizer: { pt: 'a (dizer a alguém)', en: 'a' },
    dar: { pt: 'a (dar algo a alguém)', en: 'a' },
    ir: { pt: 'a / para (ir a)', en: 'a / para' },
    'lembrar-se': { pt: 'de (lembrar-se de)', en: 'de' },
    assistir: { pt: 'a (presenciar) / direto (ajudar)', en: 'a / direct' },
    fazer: { pt: '+ infinitivo', en: '+ infinitive' },
    poder: { pt: '+ infinitivo', en: '+ infinitive' },
    saber: { pt: '+ infinitivo', en: '+ infinitive' },
    falar: { pt: 'de / com / sobre', en: 'de / com / sobre' },
    querer: { pt: '+ infinitivo', en: '+ infinitive' },
  },
  en: {
    believe: { pt: 'in (believe in)', en: 'in' },
    hear: { pt: 'transitivo direto', en: 'direct transitive' },
    see: { pt: 'transitivo direto', en: 'direct transitive' },
    say: { pt: 'to (say to someone)', en: 'to' },
    give: { pt: 'to (give sth to so)', en: 'to' },
    go: { pt: 'to', en: 'to' },
    listen: { pt: 'to (listen to)', en: 'to' },
    wait: { pt: 'for (wait for)', en: 'for' },
    depend: { pt: 'on / upon', en: 'on / upon' },
    make: { pt: '+ objeto', en: '+ object' },
    know: { pt: '+ objeto', en: '+ object' },
    want: { pt: '+ to-infinitivo', en: '+ to-infinitive' },
    speak: { pt: 'to / with', en: 'to / with' },
  },
  ru: {
    верить: { pt: 'в + acusativo (crer em)', en: 'в + accusative' },
    видеть: { pt: '+ acusativo', en: '+ accusative' },
    слышать: { pt: '+ acusativo', en: '+ accusative' },
    сказать: { pt: '+ dativo (dizer a)', en: '+ dative' },
    дать: { pt: '+ dativo + acusativo', en: '+ dative + accusative' },
    идти: { pt: 'в / на + acusativo', en: 'в / на + accusative' },
    бояться: { pt: '+ genitivo (ter medo de)', en: '+ genitive' },
    ждать: { pt: '+ genitivo / acusativo (esperar)', en: '+ genitive / accusative' },
    делать: { pt: '+ acusativo', en: '+ accusative' },
    мочь: { pt: '+ infinitivo', en: '+ infinitive' },
    знать: { pt: '+ acusativo', en: '+ accusative' },
    хотеть: { pt: '+ infinitivo / + genitivo', en: '+ infinitive / + genitive' },
    говорить: {
      pt: 'о + prepositivo / с + instrumental',
      en: 'о + prepositional / с + instrumental',
    },
  },
  heb: {
    שמע: { pt: 'בְּ / לְ (ouvir, obedecer)', en: 'בְּ / לְ' },
    ראה: { pt: 'אֶת + acusativo (ver algo)', en: 'אֶת + accusative' },
    אמר: { pt: 'לְ (dizer a) / אֶל', en: 'לְ / אֶל' },
    הלך: { pt: 'בְּ / אֶל (andar por/a)', en: 'בְּ / אֶל' },
    בוא: { pt: 'אֶל / בְּ (vir a/em)', en: 'אֶל / בְּ' },
    אהב: { pt: 'אֶת + acusativo (amar alguém)', en: 'אֶת + accusative' },
    עשה: { pt: '+ acusativo (אֶת)', en: '+ accusative' },
    ידע: { pt: '+ acusativo / כִּי', en: '+ accusative' },
    יכול: { pt: 'לְ + infinitivo', en: 'לְ + infinitive' },
    נתן: { pt: 'לְ + acusativo', en: 'לְ + accusative' },
    היה: { pt: 'frase nominal (predicativo)', en: 'nominal sentence' },
  },
  ar: {
    آمن: { pt: 'بِ (crer em)', en: 'بِ' },
    قال: { pt: 'لِ (dizer a)', en: 'لِ' },
    ذهب: { pt: 'إلى (ir a)', en: 'إلى' },
    سمع: { pt: 'transitivo direto', en: 'direct transitive' },
    رأى: { pt: 'transitivo direto', en: 'direct transitive' },
    فعل: { pt: 'transitivo direto', en: 'direct transitive' },
    علم: { pt: '+ acusativo / أَنَّ', en: '+ accusative' },
    قدر: { pt: 'عَلَى', en: 'عَلَى' },
    أعطى: { pt: '+ acusativo + لِ', en: '+ accusative + لِ' },
    كان: { pt: 'frase nominal', en: 'nominal sentence' },
  },
  id: {
    percaya: { pt: '+ kepada (crer em)', en: '+ kepada' },
    takut: { pt: '+ akan (temer algo)', en: '+ akan' },
    harap: { pt: '+ akan (esperar algo)', en: '+ akan' },
    kasih: { pt: '+ akan (amar alguém)', en: '+ akan' },
    memberi: { pt: '+ kepada (dar a alguém)', en: '+ kepada' },
    berkata: { pt: '+ kepada (dizer a)', en: '+ kepada' },
    datang: { pt: 'ke / kepada (vir a)', en: 'ke / kepada' },
    pergi: { pt: 'ke (ir a)', en: 'ke' },
    berdoa: { pt: '+ kepada (orar a)', en: '+ kepada' },
    berseru: { pt: '+ kepada (clamar a)', en: '+ kepada' },
    tinggal: { pt: 'di (morar em)', en: 'di' },
    duduk: { pt: 'di (assentar-se em)', en: 'di' },
  },
  ja: {
    信じる: { pt: 'を (crer em alguém/algo)', en: 'を (believe in)' },
    愛する: { pt: 'を (amar alguém/algo)', en: 'を (love)' },
    見る: { pt: 'を (ver algo)', en: 'を (see)' },
    聞く: { pt: 'を / に (ouvir algo / perguntar a)', en: 'を / に (hear / ask)' },
    言う: { pt: 'に + と (dizer a alguém que…)', en: 'に + と (say to … that)' },
    行く: { pt: 'へ / に (ir para)', en: 'へ / に (go to)' },
    来る: { pt: 'へ / に (vir a)', en: 'へ / に (come to)' },
    与える: { pt: 'に + を (dar algo a alguém)', en: 'に + を (give sth to sb)' },
    祈る: { pt: 'に (orar a)', en: 'に (pray to)' },
    従う: { pt: 'に (seguir / obedecer a)', en: 'に (follow / obey)' },
    恐れる: { pt: 'を (temer)', en: 'を (fear)' },
    知る: { pt: 'を (conhecer / saber)', en: 'を (know)' },
  },
  ko: {
    믿다: { pt: '을/를 (crer em)', en: '을/를 (believe in)' },
    사랑하다: { pt: '을/를 (amar)', en: '을/를 (love)' },
    보다: { pt: '을/를 (ver)', en: '을/를 (see)' },
    듣다: { pt: '을/를 (ouvir)', en: '을/를 (hear)' },
    말하다: { pt: '에게 + 을/를 (dizer a alguém)', en: '에게 + 을/를 (say to)' },
    가다: { pt: '에 / 으로 (ir para)', en: '에 / 으로 (go to)' },
    오다: { pt: '에 / 으로 (vir para)', en: '에 / 으로 (come to)' },
    주다: { pt: '에게 + 을/를 (dar algo a alguém)', en: '에게 + 을/를 (give sth to sb)' },
    기도하다: { pt: '에게 / 을/를 위해 (orar a / por)', en: '에게 / 을/를 위해 (pray to / for)' },
    따르다: { pt: '을/를 (seguir)', en: '을/를 (follow)' },
    두려워하다: { pt: '을/를 (temer)', en: '을/를 (fear)' },
    알다: { pt: '을/를 (saber / conhecer)', en: '을/를 (know)' },
  },
  zh: {
    信: { pt: 'objeto direto / 於 (crer em)', en: 'direct object / 於 (believe in)' },
    愛: { pt: 'objeto direto (amar)', en: 'direct object (love)' },
    看: { pt: 'objeto direto / 見 (ver)', en: 'direct object / 見 (see)' },
    聽: { pt: 'objeto direto / 從 (ouvir / obedecer)', en: 'direct object / 從 (hear / obey)' },
    說: { pt: '對 + pessoa (dizer a)', en: '對 + person (say to)' },
    去: { pt: '到 / 往 (ir para)', en: '到 / 往 (go to)' },
    來: { pt: '到 (vir a)', en: '到 (come to)' },
    賜: { pt: '給 + pessoa + objeto (conceder a)', en: '給 + person + object (grant to)' },
    禱告: { pt: '向 + pessoa (orar a)', en: '向 + person (pray to)' },
    跟從: { pt: 'objeto direto (seguir)', en: 'direct object (follow)' },
    敬畏: { pt: 'objeto direto (temer / reverenciar)', en: 'direct object (fear / revere)' },
    知道: { pt: 'objeto direto / oração (saber)', en: 'direct object / clause (know)' },
  },
};

function normKey(s: string): string {
  return normWithoutMarks(s);
}

const NORMED: Record<string, Map<string, Gov>> = {};

export function rebuildGovernmentIndex(): void {
  for (const key of Object.keys(NORMED)) delete NORMED[key];
  for (const [lang, map] of Object.entries(RAW_GOVERNMENT)) {
    const m = new Map<string, Gov>();
    for (const [k, v] of Object.entries(map)) m.set(normKey(k), v);
    NORMED[lang] = m;
  }
}

rebuildGovernmentIndex();

/** Regência do lema no idioma do site, ou null. */
export function lemmaGovern(lang: string, lemma: string, appLang: string): string | null {
  const g = NORMED[lang]?.get(normKey(lemma));
  if (!g) return null;
  return appLang === 'en' ? g.en : g.pt;
}
