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
import { semProtoDeep } from './semProto';

export type GlosaCelula = { pt: string; en?: string };
export type MapaGlosasCelulas = Record<string, Record<string, Record<string, GlosaCelula>>>;

const GLOSAS_CELULAS: Record<string, MapaGlosasCelulas> = semProtoDeep({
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
});

function lookupInMap(mapa: Record<string, GlosaCelula> | undefined, f: string, col: string): GlosaCelula | null {
  if (!mapa) return null;
  if (col && mapa[`${f}|${col}`]) return mapa[`${f}|${col}`];
  if (mapa[f]) return mapa[f];
  if (f.includes('ё')) {
    const fNoYo = f.replace(/ё/g, 'е');
    if (col && mapa[`${fNoYo}|${col}`]) return mapa[`${fNoYo}|${col}`];
    if (mapa[fNoYo]) return mapa[fNoYo];
  }
  return null;
}

export function glosaContextualDaCelula(
  lang: string,
  lemma: string,
  secao: string,
  forma: string,
  colHeader?: string,
): GlosaCelula | null {
  const porIdioma = GLOSAS_CELULAS[lang];
  if (!porIdioma) return null;
  const f = forma.trim().normalize('NFC');
  const lem = lemma.trim().normalize('NFC');
  const sec = secao.trim();
  const col = (colHeader ?? '').trim();

  if (lem) {
    const porLema = porIdioma[lem];
    if (porLema) {
      const exata = lookupInMap(porLema[sec], f, col);
      if (exata) return exata;
      for (const [k, mapa] of Object.entries(porLema)) {
        if (sec && k !== '*' && sec.toLowerCase().includes(k.toLowerCase())) {
          const hit = lookupInMap(mapa, f, col);
          if (hit) return hit;
        }
      }
      const wildSec = lookupInMap(porLema['*'], f, col);
      if (wildSec) return wildSec;
      for (const mapa of Object.values(porLema)) {
        const hit = lookupInMap(mapa, f, col);
        if (hit) return hit;
      }
    }
  }

  // Fallback wildcard por seção / global (`*`)
  const coringa = porIdioma['*'];
  if (coringa) {
    if (sec) {
      const hit = lookupInMap(coringa[sec], f, col);
      if (hit) return hit;
    }
    for (const [k, mapa] of Object.entries(coringa)) {
      if (sec && k !== '*' && sec.toLowerCase().includes(k.toLowerCase())) {
        const hit = lookupInMap(mapa, f, col);
        if (hit) return hit;
      }
    }
    const wildSec = lookupInMap(coringa['*'], f, col);
    if (wildSec) return wildSec;
    for (const mapa of Object.values(coringa)) {
      const hit = lookupInMap(mapa, f, col);
      if (hit) return hit;
    }
  }

  // Sem lema informado: procura correspondência exata NFC em qualquer lema do idioma
  if (!lem) {
    for (const porLema of Object.values(porIdioma)) {
      if (sec) {
        const hit = lookupInMap(porLema[sec], f, col);
        if (hit) return hit;
      }
      for (const [k, mapa] of Object.entries(porLema)) {
        if (sec && k !== '*' && sec.toLowerCase().includes(k.toLowerCase())) {
          const hit = lookupInMap(mapa, f, col);
          if (hit) return hit;
        }
      }
    }
    for (const porLema of Object.values(porIdioma)) {
      for (const mapa of Object.values(porLema)) {
        const hit = lookupInMap(mapa, f, col);
        if (hit) return hit;
      }
    }
  }

  return null;
}
