import { describe, expect, it } from 'bun:test';
import { loadMorphSync } from './adaptersSync';
import { analyzeWithProperGate } from './adapterFactories';
import { closedClassFor } from './closedClassDetect';
import { lemaDaFormaFechada } from './formasFechadas';
import { classeDoHomografo } from './homografos';
import { tagToClass } from './resolve';
import { nucleoDaTag } from './wordClasses';

/** Erros das auditorias de gramática do Drive (dez/2026): [língua, lema, classe do dicionário, forma, lema esperado, classe]. */
const CASOS: Array<[string, string, string, string, string, string]> = [
  ['en', 'words', 'noun', 'words', 'word', 'noun'],
  ['en', 'enemies', 'noun', 'enemies', 'enemy', 'noun'],
  ['en', 'riches', 'noun', 'riches', 'riches', 'noun'],
  ['en', 'everlasting', 'adjective', 'everlasting', 'everlasting', 'adjective'],
  ['fr', 'lumière', 'noun', 'lumière', 'lumière', 'noun'],
  ['fr', 'étendue', 'noun', 'étendue', 'étendue', 'noun'],
  ['es', 'constructor', 'noun', 'constructor', 'constructor', 'noun'],
  ['de', 'offenbaren', 'verb', 'offenbart', 'offenbaren', 'verb'],
  ['de', 'Ziehet', 'verb', 'Ziehet', 'ziehen', 'verb'],
  ['de', 'finster', 'adjective', 'finster', 'finster', 'adjective'],
  ['ru', 'речь', 'noun', 'речь', 'речь', 'noun'],
  ['ru', 'спастись', 'verb', 'спастись', 'спастись', 'verb'],
  ['id', 'binasa', 'noun', 'kebinasaan', 'binasa', 'noun'],
  ['id', 'terbit', 'verb', 'terbit', 'terbit', 'verb'],
  ['ja', '必ず', 'adverb', '必ず', '必ず', 'adverb'],
  ['ko', '함께', 'adverb', '함께', '함께', 'adverb'],
  ['grc', 'δεῖ', 'verb', 'δεῖ', 'δεῖ', 'verb'],
];

describe('correções de gramática do Drive', () => {
  for (const [lang, lema, dica, forma, esperado, classe] of CASOS) {
    it(`${lang} ${forma} (${dica}) → ${esperado}`, () => {
      const a = analyzeWithProperGate(loadMorphSync(lang as never), lema, { posHint: dica as never, surface: forma }, 'pt');
      expect(a?.lemma).toBe(esperado);
      expect(String(a?.kindId).startsWith(classe)).toBe(true);
    });
  }

  it('a lista de palavras fechadas só vale para a forma do texto', () => {
    expect(closedClassFor('id', 'bagi', 'verb', 'membagikan')).toBeNull();
    expect(closedClassFor('grc', 'οὕτως', 'adverb')).toBeNull();
    expect(closedClassFor('la', 'illud')).toBe('pronoun');
  });

  it('formas de pronome e artigo mostram o lema', () => {
    expect(lemaDaFormaFechada('grc', 'τὸν')).toBe('ὁ');
    expect(lemaDaFormaFechada('ko', '나의')).toBe('나');
    expect(lemaDaFormaFechada('fr', 'constructor')).toBeUndefined();
  });

  it('vogais separam os homógrafos', () => {
    expect(classeDoHomografo('heb', 'עֹשֶׁר')).toBe('noun');
    expect(classeDoHomografo('ar', 'مَنْ')).toBe('pronoun');
    expect(classeDoHomografo('ar', 'مِنْ')).toBeNull();
  });

  it('preposição + pronome conta como preposição', () => {
    expect(nucleoDaTag('ADP+PRON')).toBe('ADP');
  });

  it('DET só é artigo quando está na lista de artigos', () => {
    for (const [l, w] of [['en', 'the'], ['pt', 'uma'], ['fr', 'la'], ['de', 'das'], ['grc', 'τὰ']]) expect(tagToClass(l, 'DET', w)).toBe('article');
    for (const [l, w] of [['en', 'every'], ['pt', 'todo'], ['fr', 'chaque'], ['de', 'jeder'], ['it', 'ogni']]) expect(tagToClass(l, 'DET', w)).toBe('pronoun');
    // Coreano, japonês e indonésio têm classe própria para o determinante.
    for (const [l, w] of [['ko', '모든'], ['ko', '각'], ['ja', 'あらゆる'], ['ja', 'この'], ['id', 'setiap']]) expect(tagToClass(l, 'DET', w)).toBe('determiner');
    for (const [l, w] of [['ko', '그'], ['id', 'semua'], ['ru', 'всякого'], ['zh', '各']]) expect(tagToClass(l, 'DET', w)).toBe('pronoun');
    expect(tagToClass('es', 'DET', 'todos')).toBe('adjective');
  });
});
