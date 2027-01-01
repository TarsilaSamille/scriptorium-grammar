import { describe, expect, test } from 'bun:test';
import { glosaContextualDaCelula } from '../glosasCelulas';
import { analyzeFrenchWord, frenchLemmaOfForm } from './fra';
import { analyzeLatinWord, latinLemmaOfForm } from './lat';
import { analyzeEnglishWord } from './eng';
import { analyzeGermanWord } from './deu';
import { analyzeRussianWord } from './rus';
import frRegencia from '../../../tabelas/fr/regencia.json';
import frClosed from '../../../tabelas/fr/classes-fechadas.json';
import frGlosas from '../../../tabelas/fr/glosas.json';
import esGlosas from '../../../tabelas/es/glosas.json';
import esIrreg from '../../../tabelas/es/verbos-irregulares.json';
import itGlosas from '../../../tabelas/it/glosas.json';
import deClosed from '../../../tabelas/de/classes-fechadas.json';
import ruNotas from '../../../tabelas/ru/notas-homografos.json';

describe('QA Batch A (FR, ES, IT, LA, EN, DE, RU)', () => {
  test('FR ERR-711 & ERR-823: contextual cell glosses', () => {
    expect(glosaContextualDaCelula('fr', 'aller', 'Subjuntivo', 'allions')?.pt).toBe('vamos');
    expect(glosaContextualDaCelula('fr', 'aller', 'Subjuntivo', 'alliez')?.pt).toBe('vades');
    expect(glosaContextualDaCelula('fr', 'aller', 'Imperfeito', 'allions')?.pt).toBe('íamos');
    expect(glosaContextualDaCelula('fr', 'venir', 'Imperfeito', 'veniez')?.pt).toBe('vínheis; vinham');
    expect(glosaContextualDaCelula('fr', 'venir', 'Subjuntivo', 'venions')?.pt).toBe('venhamos');
    expect(glosaContextualDaCelula('fr', 'venir', 'Subjuntivo', 'viennent')?.pt).toBe('venham');
    expect(glosaContextualDaCelula('fr', 'meilleur', 'Adjetivo', 'meilleures')?.pt).toContain('melhores');
    expect((frGlosas as Record<string, { pt: string }>).aux?.pt).toBe('aos; às');

    expect(glosaContextualDaCelula('fr', 'savoir', 'Subjuntivo', 'sache')?.pt).toBe('saiba');
    expect(glosaContextualDaCelula('fr', 'savoir', 'Imperativo', 'sache')?.pt).toBe('sabe; saiba');
    expect(glosaContextualDaCelula('fr', 'savoir', 'Imperativo · formas nominais', 'su')?.pt).toBe('sabido');
    expect(glosaContextualDaCelula('fr', 'savoir', 'Condicional', 'saurions')?.pt).toBe('saberíamos');

    expect(glosaContextualDaCelula('fr', 'devoir', 'Passado simples', 'durent')?.pt).toBe('deveram');
    expect(glosaContextualDaCelula('fr', 'devoir', 'Subjuntivo', 'devions')?.pt).toBe('devamos');
    expect(glosaContextualDaCelula('fr', 'devoir', 'Subjuntivo', 'deviez')?.pt).toBe('devais; devam');
    expect(glosaContextualDaCelula('fr', 'devoir', 'Subjuntivo', 'doivent')?.pt).toBe('devam');
    expect(glosaContextualDaCelula('fr', 'devoir', 'Imperativo', 'dois')?.pt).toBe('deve');

    expect(glosaContextualDaCelula('fr', 'prendre', 'Presente', 'prends')?.pt).toBe('tomo; tomas');
    expect(glosaContextualDaCelula('fr', 'prendre', 'Imperativo', 'prends')?.pt).toBe('toma');
    expect(glosaContextualDaCelula('fr', 'prendre', 'Passado simples', 'pris')?.pt).toBe('tomei; tomaste');
    expect(glosaContextualDaCelula('fr', 'prendre', 'Subjuntivo', 'prenions')?.pt).toBe('tomemos');
    expect(glosaContextualDaCelula('fr', 'prendre', 'Subjuntivo', 'preniez')?.pt).toBe('tomeis; tomem');
    expect(glosaContextualDaCelula('fr', 'prendre', 'Subjuntivo', 'prennent')?.pt).toBe('tomem');

    expect(glosaContextualDaCelula('fr', 'connaître', 'Presente', 'connais')?.pt).toBe('conheço; conheces');
    expect(glosaContextualDaCelula('fr', 'connaître', 'Imperativo', 'connais')?.pt).toBe('conhece');
    expect(glosaContextualDaCelula('fr', 'connaître', 'Passado simples', 'connus')?.pt).toBe('conheci; conheceste');
    expect(glosaContextualDaCelula('fr', 'connaître', 'Subjuntivo', 'connaissions')?.pt).toBe('conheçamos');
    expect(glosaContextualDaCelula('fr', 'connaître', 'Subjuntivo', 'connaissiez')?.pt).toBe('conheçais; conheçam');
    expect(glosaContextualDaCelula('fr', 'connaître', 'Subjuntivo', 'connaissent')?.pt).toBe('conheçam');
  });

  test('FR ERR-824 & ERR-712: celui pronoun, regencia PT, Pronomes PT, alliez', () => {
    const celui = analyzeFrenchWord('celui');
    expect(celui?.kind).toBe('pronoun');
    expect(celui?.lemma).toBe('celui');
    expect(celui?.gloss).toBe('aquele; este; o que');
    expect((frRegencia as Record<string, { pt: string }>).savoir?.pt).toBe('+ infinitivo');
    expect(frClosed.pronoun[0]?.caption).toBe('Pronomes');
    expect(frClosed.pronoun[0]?.head).toEqual(['Tipo', 'Singular', 'Plural']);
    expect(frenchLemmaOfForm('alliez')).toContain('aller');
  });

  test('ES ERR-812: haber note & hecho gloss', () => {
    expect((esIrreg as Record<string, { notes: string[] }>).haber.notes.join(' ')).not.toContain('he amado');
    expect(glosaContextualDaCelula('es', 'hacer', 'Particípio', 'hecho')?.pt).toBe('feito');
    expect((esGlosas as Record<string, { pt: string }>).hecho?.pt).toBe('feito');
  });

  test('IT ERR-816: diceste Cong. Imp. & di\' gloss', () => {
    expect(glosaContextualDaCelula('it', 'dire', 'Cong. Imp.', 'diceste')?.pt).toBe('dissésseis');
    expect(glosaContextualDaCelula('it', 'dire', 'Imperativo', "di'")?.pt).toBe('diz!; dize!');
    expect((itGlosas as Record<string, { pt: string }>)["di'"]?.pt).toContain('imperativo de dire');
  });

  test('LA ERR-732: latinLemmaOfForm(optimum) -> bonus', () => {
    expect(latinLemmaOfForm('optimum')).toEqual(['bonus']);
    expect(glosaContextualDaCelula('la', 'bonus', '*', 'optimum')?.pt).toBe('ótimo; o melhor');
    expect(analyzeLatinWord('optimus')?.lemma).toBe('bonus');
  });

  test('EN ERR-693: analyzeEnglishWord(the best) & saith/the best glosses', () => {
    const res = analyzeEnglishWord('the best');
    expect(res).not.toBeNull();
    expect(res?.lemma).toBe('good');
    expect(res?.gloss).toBe('o melhor');
    expect(glosaContextualDaCelula('en', 'say', '*', 'saith')?.pt).toContain('diz');
    expect(glosaContextualDaCelula('en', 'good', '*', 'the best')?.pt).toBe('o melhor');
  });

  test('DE ERR-777, ERR-743, ERR-674, ERR-635', () => {
    // ERR-635: case-sensitive nouns
    expect(analyzeGermanWord('Gebet').kind).toBe('noun');
    expect(analyzeGermanWord('Gaben').kind).toBe('noun');
    expect(analyzeGermanWord('Sprachen').kind).toBe('noun');
    // ERR-674: separable verb forms + sein glosses
    expect(analyzeGermanWord('stehe auf').lemma).toBe('aufstehen');
    expect(analyzeGermanWord('stand auf').lemma).toBe('aufstehen');
    expect(glosaContextualDaCelula('de', 'sein', 'Presente', 'bin')?.pt).toBe('sou; estou');
    // ERR-743: no Demonstrativpronomen in generic pronoun table, liebe verb, Konj. II glosses
    expect(deClosed.pronoun.some((t) => t.caption.includes('Demonstrativpronomen') && !t.caption.includes('derselbe'))).toBe(false);
    expect(analyzeGermanWord('liebe').lemma).toBe('lieben');
    expect(analyzeGermanWord('Liebe').kind).toBe('noun');
    expect(glosaContextualDaCelula('de', 'gehen', 'Conjuntivo', 'ginge')?.pt).toContain('fosse');
    expect(glosaContextualDaCelula('de', 'lieben', 'Conjuntivo', 'liebte')?.pt).toContain('amasse');
    // ERR-777: homograph verb glosses + conjunction comma split
    expect(glosaContextualDaCelula('de', 'sprechen', 'Pretérito', 'sprach', 'ich')?.pt).toBe('falei; falava');
    expect(glosaContextualDaCelula('de', 'sprechen', 'Pretérito', 'sprach', 'er/sie/es')?.pt).toBe('falou; falava');
    expect(glosaContextualDaCelula('de', 'geben', 'Pretérito', 'gab', 'ich')?.pt).toBe('dei; dava');
    expect(deClosed.conjunction[0]?.rows.some((r) => r[0] === 'denn')).toBe(true);
    expect(deClosed.conjunction[0]?.rows.some((r) => r[0].includes(','))).toBe(false);
  });

  test('RU ERR-776 & ERR-738', () => {
    expect(glosaContextualDaCelula('ru', '', '', 'молитесь')?.pt).toBe('orais; ora; orai');
    expect(analyzeRussianWord('молитесь')?.lemma).toBe('молиться');
    expect((ruNotas as Record<string, string[]>).есть?.join(' ')).toContain('быть');
    expect((ruNotas as Record<string, string[]>).есть?.join(' ')).toContain('comer');
    expect(analyzeRussianWord('есть')?.notes.join(' ')).toContain('быть');
    expect(analyzeRussianWord('есть')?.notes.join(' ')).toContain('comer');
  });
});
