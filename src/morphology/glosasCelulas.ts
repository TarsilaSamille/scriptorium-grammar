/**
 * Glosas contextuais por lema + tabela/tempo/modo + célula, para evitar
 * vazamento de homógrafos em tabelas de conjugação/declinação.
 */
import GLOSAS_grc from '../../tabelas/grc/glosas-celulas.json';
import GLOSAS_heb from '../../tabelas/heb/glosas-celulas.json';
import GLOSAS_it from '../../tabelas/it/glosas-celulas.json';

export type GlosaCelula = { pt: string; en?: string };
export type MapaGlosasCelulas = Record<string, Record<string, Record<string, GlosaCelula>>>;

const GLOSAS_CELULAS: Record<string, MapaGlosasCelulas> = {
  grc: GLOSAS_grc,
  heb: GLOSAS_heb,
  it: GLOSAS_it,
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
