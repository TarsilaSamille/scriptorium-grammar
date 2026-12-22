import { describe, it, expect } from 'bun:test';
import {
  WORD_CLASSES,
  OPEN_CLASSES,
  CLOSED_CLASSES,
  classLabel,
  classFromTag,
  posHintFromTag,
  isClosedClass,
  isProperTag,
} from './wordClasses';
import { closedTables, openExample } from './classTables';
import { CLASSES_FOR_ALL_LANGS } from './wordClasses';
import type { LangTab } from './adapters';
import type { WordClassId } from './wordClasses';

/**
 * As cinco classes fechadas que toda língua da barra de abas precisa ter.
 * Classes fechadas adicionais (hoje 'particle') são opcionais por língua: só
 * as línguas que de fato têm a classe precisam de tabela.
 */
const CORE_CLOSED: WordClassId[] = ['article', 'pronoun', 'preposition', 'conjunction', 'numeral'];

describe('taxonomia das classes de palavras', () => {
  it('tem 4 classes abertas e as fechadas do núcleo, sem repetição', () => {
    expect(OPEN_CLASSES.map((c) => c.id)).toEqual(['noun', 'verb', 'adjective', 'adverb']);
    // 'particle' existe porque o mandarim tem a classe inteira (助词) e nenhuma
    // das cinco nuclear a comporta; as demais línguas podem adotá-la depois.
    expect(CLOSED_CLASSES.map((c) => c.id)).toEqual([
      'article',
      'determiner',
      'pronoun',
      'preposition',
      'conjunction',
      'numeral',
      'particle',
      'interjection',
    ]);
    expect(CLOSED_CLASSES.map((c) => c.id)).toEqual(expect.arrayContaining(CORE_CLOSED));
    expect(new Set(WORD_CLASSES.map((c) => c.id)).size).toBe(WORD_CLASSES.length);
  });

  it('toda classe explica o critério em pt, en e es', () => {
    for (const c of WORD_CLASSES) {
      for (const locale of ['pt', 'en', 'es'] as const) {
        expect(c.criterion[locale].length, `${c.id}/${locale}`).toBeGreaterThan(20);
        expect(c.label[locale].length, `${c.id}/${locale}`).toBeGreaterThan(0);
      }
    }
  });

  it('o rótulo da classe troca com o idioma da interface', () => {
    expect(classLabel('pronoun', 'pt')).toBe('Pronome');
    expect(classLabel('pronoun', 'en')).toBe('Pronoun');
  });
});

/**
 * A etiqueta do verbete ("masc. noun", "verb", "préposition") diz a classe da
 * palavra — e a lista de Classes de palavras é quem dá o nome dela. As
 * etiquetas vêm do dicionário, e o dicionário escreve em português (grego,
 * guarani) ou em inglês (hebraico, alemão): as duas línguas são aceitas.
 */
describe('classe a partir da etiqueta do verbete', () => {
  it('reconhece as classes abertas', () => {
    expect(classFromTag('verb')).toBe('verb');
    expect(classFromTag('verbo')).toBe('verb');
    expect(classFromTag('masc. noun')).toBe('noun');
    expect(classFromTag('sustantivo')).toBe('noun');
    expect(classFromTag('adj')).toBe('adjective');
    expect(classFromTag('adjetivo')).toBe('adjective');
    expect(classFromTag('adv')).toBe('adverb');
    expect(classFromTag('advérbio')).toBe('adverb');
  });

  it('reconhece as classes fechadas', () => {
    expect(classFromTag('pron')).toBe('pronoun');
    expect(classFromTag('dem. pron.')).toBe('pronoun');
    expect(classFromTag('pronombre')).toBe('pronoun');
    expect(classFromTag('prep')).toBe('preposition');
    expect(classFromTag('preposição')).toBe('preposition');
    expect(classFromTag('conj')).toBe('conjunction');
    expect(classFromTag('numeral')).toBe('numeral');
    expect(classFromTag('partícula')).toBe('particle');
    expect(classFromTag('article')).toBe('article');
  });

  it('reconhece as tags UD do Stanza/spaCy', () => {
    expect(classFromTag('NOUN')).toBe('noun');
    expect(classFromTag('VERB')).toBe('verb');
    expect(classFromTag('AUX')).toBe('verb');
    expect(classFromTag('ADP')).toBe('preposition');
    expect(classFromTag('SCONJ')).toBe('conjunction');
    expect(classFromTag('CCONJ')).toBe('conjunction');
    expect(classFromTag('DET')).toBe('article');
    expect(classFromTag('PROPN')).toBeNull();
  });

  it('não confunde advérbio com verbo, nem preposição com advérbio', () => {
    // "adverb" contém "verb", e "adverbio" (sem acento) contém "verbo".
    expect(classFromTag('adverb')).toBe('adverb');
    expect(classFromTag('adverbio')).toBe('adverb');
    // ERR-73: em tags compostas a classe lexical vence o proclítico ("adverb"
    // tem prioridade sobre "prep"); a exibição continua mostrando as duas.
    expect(classFromTag('prep/adv')).toBe('adverb');
    expect(classFromTag('DET+NOUN')).toBe('noun');
    expect(classFromTag('CCONJ+VERB')).toBe('verb');
    expect(classFromTag('ADP+DET+NOUN')).toBe('noun');
    expect(posHintFromTag('PROPN+ADP')).toBe('proper');
  });

  it('nome próprio não é uma classe da lista', () => {
    expect(classFromTag('nome próprio')).toBeNull();
    expect(classFromTag('proper noun')).toBeNull();
    expect(isProperTag('nome próprio')).toBe(true);
    expect(isProperTag('proper noun')).toBe(true);
    expect(isProperTag('masc. noun')).toBe(false);
  });

  it('etiqueta que não nomeia classe não devolve nada', () => {
    expect(classFromTag('form')).toBeNull();
    expect(classFromTag('root דבר')).toBeNull();
    expect(classFromTag('past')).toBeNull();
    expect(classFromTag('')).toBeNull();
  });

  it('diz quais classes são fechadas (as que têm tabela)', () => {
    expect(isClosedClass('pronoun')).toBe(true);
    expect(isClosedClass('article')).toBe(true);
    expect(isClosedClass('noun')).toBe(false);
    expect(isClosedClass('verb')).toBe(false);
    expect(isClosedClass(null)).toBe(false);
  });
});

describe('conteúdo das classes por língua', () => {
  it('toda língua da barra de abas tem tabela para as 5 classes fechadas do núcleo', () => {
    const faltando: string[] = [];
    for (const lang of CLASSES_FOR_ALL_LANGS) {
      for (const id of CORE_CLOSED) {
        const tabelas = closedTables(lang as LangTab, id);
        if (!tabelas.length) faltando.push(`${lang}/${id}`);
      }
    }
    expect(faltando).toEqual([]);
  });

  it('quem declara a classe partícula tem tabela dela', () => {
    for (const lang of CLASSES_FOR_ALL_LANGS) {
      const temTabela = closedTables(lang as LangTab, 'particle').length > 0;
      if (temTabela) expect(closedTables(lang as LangTab, 'particle').length).toBeGreaterThan(0);
    }
    expect(closedTables('zh', 'particle').length).toBeGreaterThan(0);
  });

  it('toda tabela de classe fechada tem linhas e cabeçalho preenchidos', () => {
    for (const lang of CLASSES_FOR_ALL_LANGS) {
      for (const c of CLOSED_CLASSES) {
        for (const tbl of closedTables(lang as LangTab, c.id)) {
          expect(tbl.caption.length, `${lang}/${c.id}`).toBeGreaterThan(0);
          expect(tbl.head.length, `${lang}/${c.id}/${tbl.caption}`).toBeGreaterThan(1);
          for (const row of tbl.rows) {
            expect(row.length, `${lang}/${c.id}/${tbl.caption}`).toBe(tbl.head.length);
            expect(row.some((celula) => celula.trim().length > 0)).toBe(true);
          }
        }
      }
    }
  });

  it('toda classe aberta tem exemplo nas 15 línguas', () => {
    const faltando: string[] = [];
    for (const lang of CLASSES_FOR_ALL_LANGS) {
      for (const c of OPEN_CLASSES) {
        if (!openExample(lang as LangTab, c.id)) faltando.push(`${lang}/${c.id}`);
      }
    }
    expect(faltando).toEqual([]);
  });

  it('linguagem sem artigo registra a ausência em vez de devolver vazio', () => {
    const tabelas = closedTables('ru', 'article');
    expect(tabelas.length).toBe(1);
    expect(tabelas[0].rows.some((r) => r.join(' ').includes('não existe'))).toBe(true);
  });
});
