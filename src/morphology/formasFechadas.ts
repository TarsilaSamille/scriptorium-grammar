// Lema das formas de artigo, pronome e outras palavras fechadas (τοῦ → ὁ, меня → я).
// O motor não declina essas classes: sem a lista, o lema mostrado era a própria forma.
import FORMAS_ar from '../../tabelas/ar/formas-fechadas.json';
import FORMAS_ko from '../../tabelas/ko/formas-fechadas.json';
import FORMAS_de from '../../tabelas/de/formas-fechadas.json';
import FORMAS_en from '../../tabelas/en/formas-fechadas.json';
import FORMAS_es from '../../tabelas/es/formas-fechadas.json';
import FORMAS_fr from '../../tabelas/fr/formas-fechadas.json';
import FORMAS_grc from '../../tabelas/grc/formas-fechadas.json';
import FORMAS_it from '../../tabelas/it/formas-fechadas.json';
import FORMAS_la from '../../tabelas/la/formas-fechadas.json';
import FORMAS_pt from '../../tabelas/pt/formas-fechadas.json';
import FORMAS_ru from '../../tabelas/ru/formas-fechadas.json';

const FORMAS: Record<string, Record<string, string>> = {
  ar: FORMAS_ar,
  ko: FORMAS_ko,
  de: FORMAS_de,
  en: FORMAS_en,
  es: FORMAS_es,
  fr: FORMAS_fr,
  grc: FORMAS_grc,
  it: FORMAS_it,
  la: FORMAS_la,
  pt: FORMAS_pt,
  ru: FORMAS_ru,
};

export function lemaDaFormaFechada(lang: string, forma: string): string | undefined {
  const nfd = forma.normalize('NFD').toLowerCase();
  // No meio da frase o grego troca o acento agudo pelo grave (τὸν = τόν).
  const chave = (lang === 'grc' ? nfd.replace(/\u0300/g, '\u0301') : nfd).normalize('NFC');
  const mapa = FORMAS[lang];
  return mapa && Object.prototype.hasOwnProperty.call(mapa, chave) ? mapa[chave] : undefined;
}
