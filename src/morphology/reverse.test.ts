import { describe, it, expect } from 'bun:test';
import { reverseCandidates } from './reverse';

/**
 * Busca reversa: forma flexionada → lemas candidatos.
 *
 * O módulo só GERA candidatos; quem confere se a forma está nas tabelas do
 * motor é a tela. Cada língua tem sua própria lista de terminações, e há
 * regras específicas para hebraico, árabe, inglês e indonésio.
 *
 * A lista abaixo congela a saída de cada par (língua, forma) — é o que o
 * motor consome, então mudar a ordem ou o conjunto muda o resultado na tela.
 */

const CASOS: [lang: string, forma: string, esperado: string[]][] = [
  // espanhol
  ['es', 'ama', ['amar', 'amer', 'amir']],
  ['es', 'amamos', ['amar', 'amer', 'amir']],
  ['es', 'hablamos', ['hablar', 'habler', 'hablir']],
  ['es', 'hablar', ['habler', 'hablir']],
  ['es', 'vivir', ['vivar', 'viver']],
  ['es', 'comieron', []],
  // francês
  ['fr', 'parle', ['parler', 'parlir', 'parlre']],
  ['fr', 'parlions', ['parler', 'parlir', 'parlre', 'parlier', 'parliir', 'parlire']],
  ['fr', 'voulons', ['vouler', 'voulir', 'voulre']],
  ['fr', 'aller', ['allir', 'allre']],
  // italiano
  ['it', 'parla', ['parlare', 'parlere', 'parlire']],
  ['it', 'parliamo', ['parlare', 'parlere', 'parlire', 'parliamare', 'parliamere', 'parliamire']],
  ['it', 'andiamo', ['andare', 'andere', 'andire', 'andiamare', 'andiamere', 'andiamire']],
  // português
  ['pt', 'fala', ['falar', 'faler', 'falir']],
  ['pt', 'falamos', ['falar', 'faler', 'falir']],
  ['pt', 'cantou', ['cantar', 'canter', 'cantir']],
  ['pt', 'partiu', []],
  // latim
  ['la', 'loquitur', ['loquiare', 'loquiere', 'loquiire', 'loquituare', 'loquituere', 'loquituire']],
  ['la', 'loquimur', ['loquiare', 'loquiere', 'loquiire', 'loquimuare', 'loquimuere', 'loquimuire']],
  ['la', 'amamus', ['amaare', 'amaere', 'amaire', 'amamuare', 'amamuere', 'amamuire']],
  ['la', 'dico', ['dicare', 'dicere', 'dicire']],
  // alemão
  ['de', 'spricht', ['sprichen']],
  ['de', 'glaubt', ['glauben']],
  ['de', 'macht', ['machen']],
  ['de', 'gibt', ['giben']],
  ['de', 'sagte', ['sagen', 'sagten']],
  // grego
  ['grc', 'λόγον', ['λόγος', 'λόγα', 'λόγη', 'λόγμα', 'λόγοος', 'λόγοα', 'λόγοη', 'λόγομα', 'λόγω', 'λόγοω']],
  ['grc', 'λόγος', ['λόγα', 'λόγη', 'λόγμα', 'λόγοος', 'λόγοα', 'λόγοη', 'λόγομα', 'λόγοω']],
  ['grc', 'λόγου', ['λόγος', 'λόγα', 'λόγη', 'λόγμα', 'λόγοος', 'λόγοα', 'λόγοη', 'λόγομα', 'λόγω']],
  ['grc', 'ἀγαπῶ', []],
  // hebraico
  ['heb', 'שמע', ['מע']],
  ['heb', 'ויאמר', ['אמר', 'יאמר']],
  ['heb', 'בראשית', ['ראשית', 'ראשי', 'בראשי']],
  ['heb', 'הלכה', ['לכה', 'לכ', 'הלכ']],
  ['heb', 'אתה', ['את']],
  // russo
  ['ru', 'сказал', ['сказаить', 'сказаать', 'сказаять', 'сказаеть', 'сказать', 'сказати', 'сказачь']],
  ['ru', 'говорят', ["говорить", "говорать", "говорять", "говореть", "говорть", "говорти", "говорчь"]],
  ['ru', 'читаю', ['читаить', 'читаать', 'читаять', 'читаеть', 'читать', 'читати', 'читачь']],
  // árabe
  ['ar', 'كتب', []],
  ['ar', 'بالكتاب', ['الكتاب']],
  ['ar', 'والمسيح', ['المسيح']],
  ['ar', 'يكتبون', ['كتبون', 'كتب', 'كتبو', 'يكتب', 'يكتبو']],
  ['ar', 'تقول', ['قول']],
  // inglês
  ['en', 'loves', ['lov', 'love']],
  ['en', 'cries', ['cry']],
  ['en', 'flies', ['fly']],
  ['en', 'studies', ['study']],
  ['en', 'running', ['runn', 'runne', 'run']],
  ['en', 'wanted', ['want', 'wante']],
  ['en', 'hoped', ['hop', 'hope']],
  ['en', 'pass', []],
  ['en', 'church', []],
  ['en', 'go', []],
  // indonésio
  ['id', 'mencintai', ['mencinta', 'cinta', 'ncinta', 'mcinta', 'ngcinta', 'nycinta', 'ccinta', 'jcinta', 'tcinta', 'pcinta', 'scinta', 'kcinta', 'cintai', 'ncintai', 'mcintai']],
  ['id', 'kuberikan', ['kuberi', 'kuberik', 'berikan', 'ikan', 'rikan']],
  ['id', 'kata-kata', ['kata', 'katakata']],
  ['id', 'membaca', ['baca', 'nbaca', 'mbaca', 'ngbaca', 'nybaca', 'cbaca', 'jbaca', 'tbaca', 'pbaca', 'sbaca', 'kbaca']],
  ['id', 'berbicara', ['bicara', 'rbicara']],
  ['id', 'memakai', ['memaka', 'aka', 'naka', 'maka', 'ngaka', 'nyaka', 'caka', 'jaka', 'taka', 'paka', 'saka', 'kaka', 'akai', 'nakai', 'makai']],
  ['id', 'diajualkan', ['diajual', 'diajualk', 'ajual', 'ajualk', 'ajualkan']],
];

describe('reverseCandidates', () => {
  it.each(CASOS)('%s: %j → %j', (lang, forma, esperado) => {
    expect(reverseCandidates(lang, forma)).toEqual(esperado);
  });

  it('forma com menos de 2 letras não gera candidato', () => {
    expect(reverseCandidates('es', 'a')).toEqual([]);
    expect(reverseCandidates('en', 'a')).toEqual([]);
    expect(reverseCandidates('grc', 'α')).toEqual([]);
  });

  it('forma vazia não gera candidato', () => {
    expect(reverseCandidates('es', '')).toEqual([]);
    expect(reverseCandidates('he', '   ')).toEqual([]);
  });

  it('a forma é aparada antes do trabalho', () => {
    expect(reverseCandidates('es', '  ama  ')).toEqual(['amar', 'amer', 'amir']);
  });

  it('língua sem reverso devolve lista vazia', () => {
    expect(reverseCandidates('xx', 'ama')).toEqual([]);
    expect(reverseCandidates('zh', '说')).toEqual([]);
    expect(reverseCandidates('ja', '話します')).toEqual([]);
    expect(reverseCandidates('ko', '말합니다')).toEqual([]);
  });

  it('o próprio lema não aparece como candidato dele mesmo', () => {
    // "hablar" é candidato de "hablar" — e é descartado (o índice já tem).
    expect(reverseCandidates('es', 'hablar')).not.toContain('hablar');
    expect(reverseCandidates('fr', 'parler')).not.toContain('parler');
  });

  it('no máximo 15 candidatos por busca', () => {
    for (const lang of ['es', 'fr', 'it', 'pt', 'de', 'la', 'grc', 'heb', 'ru', 'en', 'id']) {
      const out = reverseCandidates(lang, 'a'.repeat(0) + 'abcdefghijklmnop');
      expect(out.length, lang).toBeLessThanOrEqual(15);
    }
  });
});
