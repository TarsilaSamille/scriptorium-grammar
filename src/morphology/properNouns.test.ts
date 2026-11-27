import { describe, it, expect } from 'bun:test';
import { detectProperNoun, properGloss } from './properNouns';

/**
 * Trava anti-conjugação: o nome próprio não flexiona.
 *
 * O motor local chuta a classe pela terminação ("belem" → "bel"+"em" virava
 * candidato a "belar"). A lista curada abaixo trava o nome: no máximo o
 * significado + link de dicionário.
 *
 * A normalização (`norm`, privado) tira acento, caixa e espaços, e tenta
 * também o artigo árabe ال (المسيح → مسيح).
 */

describe('detectProperNoun', () => {
  it.each([
    ['Belém', 'Belém', 'casa do pão', 'house of bread'],
    ['belém', 'Belém', 'casa do pão', 'house of bread'],
    ['belem', 'Belém', 'casa do pão', 'house of bread'],
    ['BETHLEHEM', 'Belém', 'casa do pão', 'house of bread'],
    ['Bethlehem', 'Belém', 'casa do pão', 'house of bread'],
    ['bethléem', 'Belém', 'casa do pão', 'house of bread'],
    ['betlemme', 'Belém', 'casa do pão', 'house of bread'],
    ['вифлеем', 'Belém', 'casa do pão', 'house of bread'],
    ['Jerusalém', 'Jerusalém', 'cidade da paz', 'city of peace'],
    ['jerusalem', 'Jerusalém', 'cidade da paz', 'city of peace'],
    ['Иерусалим', 'Jerusalém', 'cidade da paz', 'city of peace'],
    ['Jesus', 'Jesus', 'Javé salva', 'Yahweh saves'],
    ['jesus', 'Jesus', 'Javé salva', 'Yahweh saves'],
    ['JESUS', 'Jesus', 'Javé salva', 'Yahweh saves'],
    ['Yeshua', 'Jesus', 'Javé salva', 'Yahweh saves'],
    ['يسوع', 'Jesus', 'Javé salva', 'Yahweh saves'],
    ['Cristo', 'Cristo', 'o Ungido', 'the Anointed'],
    ['christus', 'Cristo', 'o Ungido', 'the Anointed'],
    ['مسيح', 'Cristo', 'o Ungido', 'the Anointed'],
    ['Maria', 'Maria', 'nome próprio (heb. Miryam)', 'proper name (heb. Miryam)'],
    ['MARIA', 'Maria', 'nome próprio (heb. Miryam)', 'proper name (heb. Miryam)'],
    ['maría', 'Maria', 'nome próprio (heb. Miryam)', 'proper name (heb. Miryam)'],
    ['Moisés', 'Moisés', 'tirado das águas', 'drawn from the waters'],
    ['moises', 'Moisés', 'tirado das águas', 'drawn from the waters'],
    ['Abraão', 'Abraão', 'pai de multidão', 'father of multitude'],
    ['Davi', 'Davi', 'amado', 'beloved'],
    ['DAVID', 'Davi', 'amado', 'beloved'],
    ['Salomão', 'Salomão', 'pacífico', 'peaceful'],
    ['Israel', 'Israel', 'Deus prevalece', 'God prevails'],
    ['Judá', 'Judá', 'louvor', 'praise'],
    ['Egito', 'Egito', 'terra dos coptas', 'land of the Copts'],
    ['Roma', 'Roma', 'Roma', 'Rome'],
    ['ROMA', 'Roma', 'Roma', 'Rome'],
    ['Babilônia', 'Babilônia', 'porta de Deus', 'gate of God'],
    ['Nazaré', 'Nazaré', 'rebento, broto', 'sprout, branch'],
    ['Galileia', 'Galileia', 'região, distrito', 'region, district'],
    ['Jordão', 'Jordão', 'o que desce', 'the descender'],
    ['Sinai', 'Sinai', 'nome próprio (monte)', 'proper name (mount)'],
    ['Paulo', 'Paulo', 'pequeno', 'small'],
    ['pablo', 'Paulo', 'pequeno', 'small'],
    ['Pedro', 'Pedro', 'pedra, rocha', 'stone, rock'],
    ['pierre', 'Pedro', 'pedra, rocha', 'stone, rock'],
    ['João', 'João', 'Javé é gracioso', 'Yahweh is gracious'],
    ['jean', 'João', 'Javé é gracioso', 'Yahweh is gracious'],
    ['Mateus', 'Mateus', 'dom de Javé', 'gift of Yahweh'],
    ['Marcos', 'Marcos', 'nome próprio (lat. Marcus)', 'proper name (lat. Marcus)'],
    ['Lucas', 'Lucas', 'luminoso', 'luminous'],
    ['Tiago', 'Tiago', 'o suplantador (cf. Jacó)', 'the supplanter (cf. Jacob)'],
    ['Judas', 'Judas', 'louvor', 'praise'],
    ['José', 'José', 'que Javé acrescente', 'may Yahweh add'],
    ['Jacó', 'Jacó', 'suplantador', 'supplanter'],
    ['Isaque', 'Isaque', 'riso', 'laughter'],
    ['Sara', 'Sara', 'princesa', 'princess'],
    ['Rebeca', 'Rebeca', 'laço, cativeiro (incerto)', 'snare (uncertain)'],
    ['Esaú', 'Esaú', 'peludo', 'hairy'],
    ['Josué', 'Josué', 'Javé salva', 'Yahweh saves'],
    ['Calebe', 'Calebe', 'cão (servo fiel)', 'dog (faithful servant)'],
    ['Rute', 'Rute', 'amizade', 'friendship'],
    ['Ester', 'Ester', 'estrela', 'star'],
    ['Daniel', 'Daniel', 'Deus é meu juiz', 'God is my judge'],
    ['Ezequiel', 'Ezequiel', 'Deus fortalece', 'God strengthens'],
    ['Isaías', 'Isaías', 'Javé salva', 'Yahweh saves'],
    ['Jeremias', 'Jeremias', 'Javé exalta', 'Yahweh exalts'],
    ['Samuel', 'Samuel', 'ouvido por Deus', 'heard by God'],
    ['Saul', 'Saul', 'pedido', 'asked for'],
    ['saúl', 'Saul', 'pedido', 'asked for'],
    ['Elias', 'Elias', 'meu Deus é Javé', 'my God is Yahweh'],
    ['Eliseu', 'Eliseu', 'Deus é salvação', 'God is salvation'],
    ['Noé', 'Noé', 'descanso', 'rest'],
    ['Adão', 'Adão', 'homem, terra', 'man, ground'],
    ['Eva', 'Eva', 'vida', 'life'],
    ['Caim', 'Caim', 'adquirido', 'acquired'],
    ['Abel', 'Abel', 'sopro, vapor', 'breath, vapor'],
    ['Enoque', 'Enoque', 'dedicado', 'dedicated'],
    ['Matusalém', 'Matusalém', 'homem do dardo (incerto)', 'man of the dart (uncertain)'],
    ['Sem', 'Sem', 'nome, renome', 'name, renown'],
    ['Cam', 'Cam', 'quente', 'hot'],
    ['Jafé', 'Jafé', 'expansão', 'expansion'],
    ['Labão', 'Labão', 'branco', 'white'],
    ['Benjamim', 'Benjamim', 'filho da direita', 'son of the right hand'],
    ['Efraim', 'Efraim', 'frutífero', 'fruitful'],
    ['Manassés', 'Manassés', 'esquecimento', 'forgetfulness'],
  ])('reconhece %j como %j', (palavra, display, pt, en) => {
    const e = detectProperNoun(palavra);
    expect(e).not.toBeNull();
    expect(e!.display).toBe(display);
    expect(e!.pt).toBe(pt);
    expect(e!.en).toBe(en);
  });

  it.each(['amor', 'casa', 'Casa', 'CASA', 'paz', 'rei', 'rubens', 'Isael', 'petro', 'xyz'])(
    'palavra comum %j não é nome próprio',
    (palavra) => {
      expect(detectProperNoun(palavra)).toBeNull();
    },
  );

  it('palavra vazia não é nome próprio', () => {
    expect(detectProperNoun('')).toBeNull();
  });

  it('ignora espaços em volta', () => {
    expect(detectProperNoun('  Belém  ')?.display).toBe('Belém');
  });

  it('tira o artigo árabe ال (المسيح → مسيح)', () => {
    expect(detectProperNoun('المسيح')?.display).toBe('Cristo');
  });

  it('tira o artigo árabe com proclítico (و/ف/ب + ال)', () => {
    expect(detectProperNoun('والمسيح')?.display).toBe('Cristo');
    expect(detectProperNoun('فالمسيح')?.display).toBe('Cristo');
    expect(detectProperNoun('بالمسيح')?.display).toBe('Cristo');
  });

  it('o proclítico só vale com uma letra: ل + ال não é ARTICLE duplo', () => {
    // "للمسيح" tem ل + ل — o padrão aceito é [وفبل] seguido de ال.
    expect(detectProperNoun('للمسيح')).toBeNull();
  });

  it('o artigo só conta acima de 4 letras', () => {
    // "المسي" tem 5 letras: passa do corte, mas não há "مسي" no mapa.
    expect(detectProperNoun('المسي')).toBeNull();
  });

  it('nome de uma palavra só, capitalizado, é reconhecido', () => {
    expect(detectProperNoun('Roma')?.display).toBe('Roma');
    expect(detectProperNoun('Sinai')?.display).toBe('Sinai');
  });

  it('tudo em caixa alta também é reconhecido', () => {
    expect(detectProperNoun('JESUS')?.display).toBe('Jesus');
    expect(detectProperNoun('BETHLEHEM')?.display).toBe('Belém');
  });

  it('palavra que também é comum entra na lista mesmo assim (quirque do "sem")', () => {
    // "sem" (português) é o nome de Sem, filho de Noé: a lista trava a palavra.
    expect(detectProperNoun('sem')?.display).toBe('Sem');
  });
});

describe('properGloss', () => {
  it('devolve a glosa em português', () => {
    expect(properGloss('Belém', 'pt')).toBe('casa do pão');
  });

  it('devolve a glosa em inglês', () => {
    expect(properGloss('Belém', 'en')).toBe('house of bread');
  });

  it('qualquer outro idioma da interface cai no português', () => {
    expect(properGloss('Belém', 'es')).toBe('casa do pão');
    expect(properGloss('Belém', 'xx')).toBe('casa do pão');
  });

  it('nome desconhecido devolve null', () => {
    expect(properGloss('xyz', 'pt')).toBeNull();
    expect(properGloss('', 'en')).toBeNull();
  });

  it('usa a mesma detecção de detectProperNoun', () => {
    expect(properGloss('المسيح', 'en')).toBe('the Anointed');
  });
});
