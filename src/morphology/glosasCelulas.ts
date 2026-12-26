/**
 * Glosas contextuais por lema + tabela/tempo/modo + célula, para evitar
 * vazamento de homógrafos em tabelas de conjugação/declinação.
 */
import GLOSAS_ar from '../../tabelas/ar/glosas-celulas.json';
import GLOSAS_de from '../../tabelas/de/glosas-celulas.json';
import GLOSAS_en from '../../tabelas/en/glosas-celulas.json';
import GLOSAS_es from '../../tabelas/es/glosas-celulas.json';
import GLOSAS_fr from '../../tabelas/fr/glosas-celulas.json';
import GLOSAS_grc from '../../tabelas/grc/glosas-celulas.json';
import GLOSAS_heb from '../../tabelas/heb/glosas-celulas.json';
import GLOSAS_id from '../../tabelas/id/glosas-celulas.json';
import GLOSAS_it from '../../tabelas/it/glosas-celulas.json';
import GLOSAS_ja from '../../tabelas/ja/glosas-celulas.json';
import GLOSAS_ko from '../../tabelas/ko/glosas-celulas.json';
import GLOSAS_la from '../../tabelas/la/glosas-celulas.json';
import GLOSAS_pt from '../../tabelas/pt/glosas-celulas.json';
import GLOSAS_ru from '../../tabelas/ru/glosas-celulas.json';
import GLOSAS_zh from '../../tabelas/zh/glosas-celulas.json';

export type GlosaCelula = { pt: string; en?: string };
export type MapaGlosasCelulas = Record<string, Record<string, Record<string, GlosaCelula>>>;

const GLOSAS_CELULAS: Record<string, MapaGlosasCelulas> = {
  ar: GLOSAS_ar,
  de: GLOSAS_de,
  en: GLOSAS_en,
  es: GLOSAS_es,
  fr: GLOSAS_fr,
  grc: GLOSAS_grc,
  heb: GLOSAS_heb,
  id: GLOSAS_id,
  it: GLOSAS_it,
  ja: GLOSAS_ja,
  ko: GLOSAS_ko,
  la: GLOSAS_la,
  pt: GLOSAS_pt,
  ru: GLOSAS_ru,
  zh: GLOSAS_zh,
};

export function glosaContextualDaCelula(
  lang: string,
  lemma: string,
  secao: string,
  forma: string,
): GlosaCelula | null {
  const porLema = GLOSAS_CELULAS[lang]?.[lemma];
  if (!porLema) return null;
  const f = forma.trim().normalize('NFC');
  const exata = porLema[secao]?.[f];
  if (exata) return exata;
  for (const mapa of Object.values(porLema)) {
    if (mapa[f]) return mapa[f];
  }
  return null;
}
