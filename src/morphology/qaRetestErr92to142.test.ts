// Reteste ERR-92..142 (v1.4.251): congela as correções de POS aplicadas
// durante o rebase em prod. Cada entrada abaixo era um erro aberto no
// quadro de QA; a classe agora vem da correção lexical explícita.

import { describe, expect, it } from 'bun:test';
import { correctedPos, resolvedClass } from './resolve';

const POS_CASES: Array<[string, string, string]> = [
  ['fr', 'étais', 'VERB'], ['fr', 'était', 'VERB'], ['fr', 'créa', 'VERB'],
  ['fr', 'appela', 'VERB'], ['fr', 'seront', 'VERB'], ['fr', 'venins', 'VERB'],
  ['fr', 'vinrent', 'VERB'], ['fr', 'vus', 'VERB'], ['fr', 'prirent', 'VERB'],
  ['fr', 'heureux', 'ADJ'], ['fr', 'eaux', 'NOUN'],
  ['it', 'creò', 'VERB'], ['it', 'occhi', 'NOUN'], ['it', 'uomini', 'NOUN'],
  ['de', 'nannte', 'VERB'], ['de', 'selig', 'ADJ'], ['de', 'Finsternis', 'NOUN'],
  ['de', 'Bücher', 'NOUN'], ['de', 'vergib', 'VERB'],
  ['pt', 'fosse', 'VERB'], ['pt', 'homens', 'NOUN'], ['pt', 'céus', 'NOUN'],
  ['pt', 'boas', 'ADJ'], ['pt', 'bem-aventurados', 'ADJ'],
  ['es', 'hay', 'VERB'], ['es', 'cielos', 'NOUN'], ['es', 'hombres', 'NOUN'],
  ['es', 'luces', 'NOUN'], ['es', 'peces', 'NOUN'], ['es', 'leyes', 'NOUN'],
  ['es', 'bienaventurados', 'ADJ'], ['es', 'sées', 'VERB'],
  ['en', 'multiply', 'VERB'], ['en', 'forgive', 'VERB'], ['en', 'forgived', 'VERB'],
  ['grc', 'ἐποίησεν', 'VERB'], ['grc', 'ἐκάλεσεν', 'VERB'],
  ['grc', 'θεοῦ', 'NOUN'], ['grc', 'τῇ', 'DET'], ['grc', 'τέκνα', 'NOUN'],
  ['grc', 'πόλεως', 'NOUN'], ['grc', 'μακάριοι', 'ADJ'], ['grc', 'ἔρχομαι', 'VERB'],
  ['ko', '기도', 'NOUN'], ['ko', '보시기에', 'VERB'], ['ko', '영접하는', 'VERB'],
  ['ko', '계시니라', 'VERB'], ['ko', '있나니', 'VERB'], ['ko', '것임이요', 'NOUN'],
  ['id', 'terang', 'ADJ'], ['id', 'datang', 'VERB'], ['id', 'pergi', 'VERB'],
  ['id', 'Firman', 'NOUN'], ['id', 'menciptakan', 'VERB'], ['id', 'berfirman', 'VERB'],
  ['ar', 'الْعَالَمُ', 'NOUN'], ['ar', 'طُوبَى', 'NOUN'], ['ar', 'قُلُوبِ', 'NOUN'],
  ['heb', 'יְהוָה', 'PROPN'], ['heb', 'בָּנִים', 'NOUN'], ['heb', 'אָנֹכִי', 'PRON'],
];

describe('reteste ERR-92..142 — POS corrigido no rebase em prod', () => {
  it('todas as formas do quadro de QA têm POS explícito', () => {
    for (const [lang, word, expected] of POS_CASES) {
      expect(correctedPos(lang, word), `${lang}/${word}`).toBe(expected);
    }
  });

  it('resolvedClass honra a correção (tag do dicionário não a desfaz)', () => {
    expect(resolvedClass('fr', 'était', 'NOUN')).toBe('verb');
    expect(resolvedClass('fr', 'heureux', 'NOUN')).toBe('adjective');
    expect(resolvedClass('es', 'hombres', 'PROPN')).toBe('noun');
    expect(resolvedClass('en', 'multiply', 'ADV')).toBe('verb');
    expect(resolvedClass('en', 'forgive', 'NOUN')).toBe('verb');
  });

  it('listas lexicais estáveis não regredem', () => {
    expect(correctedPos('es', 'hay')).toBe('VERB');
    expect(correctedPos('hr', 'x')).toBeUndefined();
  });
});
