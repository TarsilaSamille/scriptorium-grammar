import { describe, it, expect } from 'bun:test';
import { lemmaGovern } from './government';

/**
 * Regência verbal: a preposição/caso que o verbo rege.
 *
 * A chave é o lema normalizado (sem acento, minúsculo) e a saída é no idioma
 * da interface (pt/en; qualquer outro idioma cai em pt).
 *
 * A lista abaixo é a cópia congelada do dado do módulo — cada verbete, nas
 * 12 línguas, com a regência em português e em inglês.
 */

const REGENCIA: [lang: string, lemma: string, pt: string, en: string][] = [
  ['grc', 'πιστευω', "+ dativo (crer em) / εἰς + acusativo", "+ dative / εἰς + accusative"],
  ['grc', 'ἀκουω', "+ genitivo (ouvir de) / + acusativo (ouvir algo)", "+ genitive / + accusative"],
  ['grc', 'ὁραω', "+ acusativo", "+ accusative"],
  ['grc', 'λεγω', "+ dativo (dizer a) / πρός + acusativo", "+ dative / πρός + accusative"],
  ['grc', 'διδωμι', "+ dativo (dar a) + acusativo (algo)", "+ dative + accusative"],
  ['grc', 'ἐρχομαι', "εἰς / πρός + acusativo (vir a)", "εἰς / πρός + accusative"],
  ['grc', 'πορευομαι', "εἰς + acusativo", "εἰς + accusative"],
  ['grc', 'ἁπτομαι', "+ genitivo (tocar em)", "+ genitive"],
  ['grc', 'ἀγαπαω', "+ acusativo", "+ accusative"],
  ['grc', 'εὐχαριστεω', "+ dativo (agradecer a)", "+ dative"],
  ['grc', 'ποιέω', "+ acusativo", "+ accusative"],
  ['grc', 'δύναμαι', "+ infinitivo", "+ infinitive"],
  ['grc', 'οἶδα', "+ acusativo / + infinitivo", "+ accusative / + infinitive"],
  ['grc', 'γίνομαι', "+ nominativo (predicativo)", "+ nominative"],
  ['grc', 'ἔχω', "+ acusativo", "+ accusative"],
  ['la', 'credere', "+ dativo (crer em)", "+ dative"],
  ['la', 'audire', "+ acusativo", "+ accusative"],
  ['la', 'videre', "+ acusativo", "+ accusative"],
  ['la', 'dicere', "+ dativo (dizer a)", "+ dative"],
  ['la', 'dare', "+ dativo + acusativo (dar algo a alguém)", "+ dative + accusative"],
  ['la', 'venire', "ad / in + acusativo", "ad / in + accusative"],
  ['la', 'uti', "+ ablativo", "+ ablative"],
  ['la', 'frui', "+ ablativo", "+ ablative"],
  ['la', 'meminisse', "+ genitivo", "+ genitive"],
  ['la', 'parcere', "+ dativo (poupar alguém)", "+ dative"],
  ['la', 'facere', "+ acusativo", "+ accusative"],
  ['la', 'posse', "+ infinitivo", "+ infinitive"],
  ['la', 'scire', "+ acusativo", "+ accusative"],
  ['la', 'velle', "+ infinitivo", "+ infinitive"],
  ['la', 'loqui', "cum + ablativo / de + ablativo", "cum + ablative / de + ablative"],
  ['de', 'glauben', "an + acusativo (crer em)", "an + accusative"],
  ['de', 'hören', "+ acusativo", "+ accusative"],
  ['de', 'sehen', "+ acusativo", "+ accusative"],
  ['de', 'sagen', "+ dativo (dizer a)", "+ dative"],
  ['de', 'geben', "+ dativo + acusativo", "+ dative + accusative"],
  ['de', 'helfen', "+ dativo (ajudar alguém)", "+ dative"],
  ['de', 'danken', "+ dativo (agradecer a)", "+ dative"],
  ['de', 'denken', "an + acusativo (pensar em)", "an + accusative"],
  ['de', 'warten', "auf + acusativo (esperar por)", "auf + accusative"],
  ['de', 'sich freuen', "über + acusativo / auf + acusativo", "über / auf + accusative"],
  ['de', 'machen', "+ acusativo", "+ accusative"],
  ['de', 'können', "+ infinitivo (sem zu)", "+ bare infinitive"],
  ['de', 'wissen', "+ acusativo / von + dativo", "+ accusative / von + dative"],
  ['de', 'wollen', "+ infinitivo (sem zu)", "+ bare infinitive"],
  ['es', 'creer', "en (crer em)", "en"],
  ['es', 'oír', "transitivo direto", "direct transitive"],
  ['es', 'ver', "transitivo direto (+ a pessoal)", "direct transitive (+ personal a)"],
  ['es', 'decir', "a (dizer a alguém)", "a"],
  ['es', 'dar', "a (dar algo a alguém)", "a"],
  ['es', 'ir', "a / en (ir a)", "a / en"],
  ['es', 'acordarse', "de (lembrar-se de)", "de"],
  ['es', 'hacer', "transitivo direto", "direct transitive"],
  ['es', 'poder', "+ infinitivo", "+ infinitive"],
  ['es', 'saber', "+ infinitivo", "+ infinitive"],
  ['es', 'hablar', "de / con (falar de/com)", "de / con"],
  ['es', 'querer', "+ infinitivo", "+ infinitive"],
  ['fr', 'croire', "en / à (crer em)", "en / à"],
  ['fr', 'entendre', "transitivo direto", "direct transitive"],
  ['fr', 'voir', "transitivo direto", "direct transitive"],
  ['fr', 'dire', "à (dire à quelqu’un)", "à"],
  ['fr', 'donner', "à (donner qc à qn)", "à"],
  ['fr', 'aller', "à / en", "à / en"],
  ['fr', 'se souvenir', "de (lembrar-se de)", "de"],
  ['fr', 'faire', "+ infinitivo", "+ infinitive"],
  ['fr', 'pouvoir', "+ infinitivo", "+ infinitive"],
  ['fr', 'savoir', "+ infinitivo", "+ infinitive"],
  ['fr', 'parler', "de / à", "de / à"],
  ['fr', 'vouloir', "+ infinitivo", "+ infinitive"],
  ['it', 'credere', "in / a (crer em)", "in / a"],
  ['it', 'udire', "transitivo direto", "direct transitive"],
  ['it', 'vedere', "transitivo direto", "direct transitive"],
  ['it', 'dire', "a (dire a qualcuno)", "a"],
  ['it', 'dare', "a (dare qc a qn)", "a"],
  ['it', 'andare', "a / in", "a / in"],
  ['it', 'ricordarsi', "di (lembrar-se de)", "di"],
  ['it', 'fare', "+ infinito", "+ infinitive"],
  ['it', 'potere', "+ infinito", "+ infinitive"],
  ['it', 'sapere', "+ infinito", "+ infinitive"],
  ['it', 'parlare', "di / con", "di / con"],
  ['it', 'volere', "+ infinito", "+ infinitive"],
  ['pt', 'crer', "em (crer em)", "em"],
  ['pt', 'ouvir', "transitivo direto", "direct transitive"],
  ['pt', 'ver', "transitivo direto", "direct transitive"],
  ['pt', 'dizer', "a (dizer a alguém)", "a"],
  ['pt', 'dar', "a (dar algo a alguém)", "a"],
  ['pt', 'ir', "a / para (ir a)", "a / para"],
  ['pt', 'lembrar-se', "de (lembrar-se de)", "de"],
  ['pt', 'assistir', "a (presenciar) / direto (ajudar)", "a / direct"],
  ['pt', 'fazer', "+ infinitivo", "+ infinitive"],
  ['pt', 'poder', "+ infinitivo", "+ infinitive"],
  ['pt', 'saber', "+ infinitivo", "+ infinitive"],
  ['pt', 'falar', "de / com / sobre", "de / com / sobre"],
  ['pt', 'querer', "+ infinitivo", "+ infinitive"],
  ['en', 'believe', "in (believe in)", "in"],
  ['en', 'hear', "transitivo direto", "direct transitive"],
  ['en', 'see', "transitivo direto", "direct transitive"],
  ['en', 'say', "to (say to someone)", "to"],
  ['en', 'give', "to (give sth to so)", "to"],
  ['en', 'go', "to", "to"],
  ['en', 'listen', "to (listen to)", "to"],
  ['en', 'wait', "for (wait for)", "for"],
  ['en', 'depend', "on / upon", "on / upon"],
  ['en', 'make', "+ objeto", "+ object"],
  ['en', 'know', "+ objeto", "+ object"],
  ['en', 'want', "+ to-infinitivo", "+ to-infinitive"],
  ['en', 'speak', "to / with", "to / with"],
  ['ru', 'верить', "в + acusativo (crer em)", "в + accusative"],
  ['ru', 'видеть', "+ acusativo", "+ accusative"],
  ['ru', 'слышать', "+ acusativo", "+ accusative"],
  ['ru', 'сказать', "+ dativo (dizer a)", "+ dative"],
  ['ru', 'дать', "+ dativo + acusativo", "+ dative + accusative"],
  ['ru', 'идти', "в / на + acusativo", "в / на + accusative"],
  ['ru', 'бояться', "+ genitivo (ter medo de)", "+ genitive"],
  ['ru', 'ждать', "+ genitivo / acusativo (esperar)", "+ genitive / accusative"],
  ['ru', 'делать', "+ acusativo", "+ accusative"],
  ['ru', 'мочь', "+ infinitivo", "+ infinitive"],
  ['ru', 'знать', "+ acusativo", "+ accusative"],
  ['ru', 'хотеть', "+ infinitivo / + genitivo", "+ infinitive / + genitive"],
  ['ru', 'говорить', "о + prepositivo / с + instrumental", "о + prepositional / с + instrumental"],
  ['heb', 'שמע', "בְּ / לְ (ouvir, obedecer)", "בְּ / לְ"],
  ['heb', 'ראה', "אֶת + acusativo (ver algo)", "אֶת + accusative"],
  ['heb', 'אמר', "לְ (dizer a) / אֶל", "לְ / אֶל"],
  ['heb', 'הלך', "בְּ / אֶל (andar por/a)", "בְּ / אֶל"],
  ['heb', 'בוא', "אֶל / בְּ (vir a/em)", "אֶל / בְּ"],
  ['heb', 'אהב', "אֶת + acusativo (amar alguém)", "אֶת + accusative"],
  ['heb', 'עשה', "+ acusativo (אֶת)", "+ accusative"],
  ['heb', 'ידע', "+ acusativo / כִּי", "+ accusative"],
  ['heb', 'יכול', "לְ + infinitivo", "לְ + infinitive"],
  ['heb', 'נתן', "לְ + acusativo", "לְ + accusative"],
  ['heb', 'היה', "frase nominal (predicativo)", "nominal sentence"],
  ['ar', 'آمن', "بِ (crer em)", "بِ"],
  ['ar', 'قال', "لِ (dizer a)", "لِ"],
  ['ar', 'ذهب', "إلى (ir a)", "إلى"],
  ['ar', 'سمع', "transitivo direto", "direct transitive"],
  ['ar', 'رأى', "transitivo direto", "direct transitive"],
  ['ar', 'فعل', "transitivo direto", "direct transitive"],
  ['ar', 'علم', "+ acusativo / أَنَّ", "+ accusative"],
  ['ar', 'قدر', "عَلَى", "عَلَى"],
  ['ar', 'أعطى', "+ acusativo + لِ", "+ accusative + لِ"],
  ['ar', 'كان', "frase nominal", "nominal sentence"],
  ['id', 'percaya', "+ kepada (crer em)", "+ kepada"],
  ['id', 'takut', "+ akan (temer algo)", "+ akan"],
  ['id', 'harap', "+ akan (esperar algo)", "+ akan"],
  ['id', 'kasih', "objeto direto, com -i (mengasihi Yusuf = amar José)", "direct object, with -i"],
  ['id', 'memberi', "+ kepada (dar a alguém)", "+ kepada"],
  ['id', 'berkata', "+ kepada (dizer a)", "+ kepada"],
  ['id', 'datang', "ke / kepada (vir a)", "ke / kepada"],
  ['id', 'pergi', "ke (ir a)", "ke"],
  ['id', 'berdoa', "+ kepada (orar a)", "+ kepada"],
  ['id', 'berseru', "+ kepada (clamar a)", "+ kepada"],
  ['id', 'tinggal', "di (morar em)", "di"],
  ['id', 'duduk', "di (assentar-se em)", "di"],
];

describe('lemmaGovern', () => {
  it.each(REGENCIA)('%s/%s tem regência', (lang, lemma, pt, en) => {
    expect(lemmaGovern(lang, lemma, 'pt')).toBe(pt);
    expect(lemmaGovern(lang, lemma, 'en')).toBe(en);
  });

  it('a chave é normalizada: acento e caixa não mudam o resultado', () => {
    expect(lemmaGovern('de', 'HÖREN', 'pt')).toBe(lemmaGovern('de', 'hören', 'pt'));
    expect(lemmaGovern('grc', 'ΠΙΣΤΕΥΩ', 'pt')).toBe(lemmaGovern('grc', 'πιστευω', 'pt'));
    expect(lemmaGovern('la', 'dáre', 'pt')).toBe(lemmaGovern('la', 'dare', 'pt'));
  });

  it('tira o niqqud do hebraico e o tashkeel do árabe', () => {
    expect(lemmaGovern('heb', 'שָׁמַע', 'pt')).toBe(lemmaGovern('heb', 'שמע', 'pt'));
    expect(lemmaGovern('ar', 'قَال', 'pt')).toBe(lemmaGovern('ar', 'قال', 'pt'));
  });

  it('lema com espaço ("sich freuen") funciona', () => {
    expect(lemmaGovern('de', 'sich freuen', 'pt')).toBe('über + acusativo / auf + acusativo');
    expect(lemmaGovern('fr', 'se souvenir', 'pt')).toBe('de (lembrar-se de)');
    expect(lemmaGovern('pt', 'lembrar-se', 'pt')).toBe('de (lembrar-se de)');
  });

  it('idioma sem regência cadastrada devolve null', () => {
    expect(lemmaGovern('xx', 'amar', 'pt')).toBeNull();
    expect(lemmaGovern('grc', 'inexistente', 'pt')).toBeNull();
    expect(lemmaGovern('grc', '', 'pt')).toBeNull();
  });

  it('a interface em inglês devolve a coluna en', () => {
    expect(lemmaGovern('grc', 'λεγω', 'en')).toBe('+ dative / πρός + accusative');
    expect(lemmaGovern('grc', 'λεγω', 'pt')).toBe('+ dativo (dizer a) / πρός + acusativo');
  });

  it('qualquer outro idioma da interface cai no português', () => {
    expect(lemmaGovern('grc', 'λεγω', 'es')).toBe(lemmaGovern('grc', 'λεγω', 'pt'));
    expect(lemmaGovern('grc', 'λεγω', 'xx')).toBe(lemmaGovern('grc', 'λεγω', 'pt'));
  });

  it('cobre as 12 línguas com regência', () => {
    const linguas = [...new Set(REGENCIA.map((r) => r[0]))].sort();
    expect(linguas).toEqual(['ar', 'de', 'en', 'es', 'fr', 'grc', 'heb', 'id', 'it', 'la', 'pt', 'ru']);
  });
});
