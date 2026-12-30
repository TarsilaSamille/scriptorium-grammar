// Latim: genitivo e tema da 3ª declinação, 4ª declinação e adjetivos que fogem
// de bonus/fortis. Fatos por palavra em tabelas/la/genitivos-terceira.json;
// aqui só as regras de terminação (-tas → -tatis, -io → -ionis…).

import DADOS from '../../../tabelas/la/genitivos-terceira.json';
import { semProto } from '../semProto';

/** Grafia sem ligadura e com i por j: hæreditas = haereditas, judex = iudex. */
export const chaveLa = (w: string): string =>
  w.toLowerCase().replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/j/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const GEN = semProto(DADOS.genitivos) as unknown as Record<string, string>;
const NEUTROS = new Set<string>(DADOS.neutros);
const TEMA_I = new Set<string>(DADOS.temaEmI);
const SEM_I = new Set<string>(DADOS.semTemaEmI);
const GEN_ADJ = semProto(DADOS.adjetivos) as unknown as Record<string, string>;
const ADJ_ER = semProto(DADOS.adjetivosEmEr) as unknown as Record<string, string>;
const ER_QUE_CAI = new Set<string>(DADOS.erQueCai);
const COM_GRAUS = new Set<string>(DADOS.comGraus);

export interface Terceira {
  /** Tema com a grafia do lema (hæred-). */
  tema: string;
  neutro: boolean;
  /** Genitivo plural em -ium. */
  temaI: boolean;
}

/** Genitivo por regra de terminação; null quando nenhuma regra é segura. */
function genitivoRegular(k: string): string | null {
  const troca = (n: number, fim: string) => k.slice(0, k.length - n) + fim;
  if (/tas$/.test(k)) return troca(3, 'tatis');
  if (/tudo$/.test(k)) return troca(1, 'inis');
  if (/[aiu]go$/.test(k)) return troca(1, 'inis');
  if (/do$/.test(k) && k.length > 5) return troca(1, 'inis');
  // Outros em -o só pela tabela: populo, auro e vero são formas da 2ª declinação.
  if (/io$/.test(k)) return `${k}nis`;
  if (/men$/.test(k)) return troca(2, 'inis');
  if (/(or)$/.test(k)) return `${k}is`;
  if (/(ns)$/.test(k)) return troca(1, 'tis');
  if (/(rs)$/.test(k)) return troca(1, 'tis');
  if (/trix$/.test(k)) return troca(1, 'cis');
  if (/ex$/.test(k) && k.length > 4) return troca(2, 'icis');
  if (/(al|ar)$/.test(k)) return `${k}is`;
  if (/(ile|are|ale|ure)$/.test(k)) return troca(1, 'is');
  if (/is$/.test(k)) return k;
  if (/es$/.test(k)) return troca(2, 'is');
  if (/ur$/.test(k)) return `${k}is`;
  if (/ma$/.test(k) && NEUTROS.has(k)) return `${k}tis`;
  return null;
}

/** Devolve ao tema a ligadura e o j do lema: foedus/fœdus → fœder-. */
function comGrafiaDe(lema: string, tema: string): string {
  let t = tema;
  if (/æ/i.test(lema)) t = t.replace('ae', 'æ');
  if (/œ/i.test(lema)) t = t.replace('oe', 'œ');
  if (/j/i.test(lema)) {
    const i = lema.toLowerCase().replace(/[æœ]/g, 'x').indexOf('j');
    const antes = lema.slice(0, i).toLowerCase();
    if (t.startsWith(`${antes}i`)) t = `${antes}j${t.slice(antes.length + 1)}`;
  }
  return /^[A-ZÆŒ]/.test(lema) ? t[0].toUpperCase() + t.slice(1) : t;
}

/** O nominativo está na tabela de genitivos (não é palpite de terminação). */
export const temGenitivoConhecido = (w: string): boolean => Object.hasOwn(GEN, chaveLa(w));

/** Formas oblíquas dos genitivos conhecidos → nominativo (lapidem → lapis). */
let obliquas: Record<string, string> | null = null;
export function nominativoDaObliqua(forma: string): string | undefined {
  if (!obliquas) {
    const idx: Record<string, string> = semProto({});
    for (const [nom, gen] of Object.entries(GEN)) {
      const t = gen.slice(0, -2);
      for (const f of NEUTROS.has(nom) ? ['is', 'i', 'e', 'a', 'um', 'ibus'] : ['is', 'i', 'em', 'e', 'es', 'um', 'ibus']) {
        const w = t + f;
        if (w.length >= 4 && !GEN[w] && !idx[w]) idx[w] = nom;
      }
    }
    obliquas = idx;
  }
  return obliquas[chaveLa(forma)];
}

/** populo → populus, regno → regnum: dativo/ablativo da 2ª, quando `conhece` o nominativo. */
export function nominativoDaSegunda(k: string, conhece: (w: string) => boolean): string | undefined {
  if (!/[^i]o$/.test(k) || GEN[k]) return undefined;
  return [`${k.slice(0, -1)}us`, `${k.slice(0, -1)}um`].find(conhece);
}

export function terceira(lema: string): Terceira | null {
  const k = chaveLa(lema);
  const gen = GEN[k] ?? genitivoRegular(k);
  if (!gen || !gen.endsWith('is')) return null;
  const neutro = NEUTROS.has(k) || /men$/.test(k) || /(ile|are|ale)$/.test(k) && !GEN[k];
  const base = gen.slice(0, -2);
  const temaI =
    TEMA_I.has(k) ||
    (!SEM_I.has(k) && (/(ns|rs|bs)$/.test(k) || (/(is|es)$/.test(k) && gen.length === k.length) || (neutro && /(e|al|ar)$/.test(k))));
  return { tema: comGrafiaDe(lema, base), neutro, temaI };
}

/** Segunda declinação em -er: ager → agr-, puer → puer-. */
export function temaEmEr(lema: string): string {
  return ER_QUE_CAI.has(chaveLa(lema)) ? `${lema.slice(0, -2)}r` : lema;
}

export type AdjLa =
  | { tipo: 'er12'; tema: string } // miser, pulcher
  | { tipo: 'er3'; tema: string } // acer, acris, acre
  | { tipo: 'uma'; tema: string; consonantal: boolean }; // felix, vetus

/** Adjetivos que não seguem bonus nem fortis. */
export function adjetivoEspecial(lema: string): AdjLa | null {
  const k = chaveLa(lema);
  if (ADJ_ER[k]) return { tipo: ADJ_ER[k] === '3' ? 'er3' : 'er12', tema: ADJ_ER[k] === 'cai' || (ADJ_ER[k] === '3' && k !== 'celer') ? `${lema.slice(0, -2)}r` : lema };
  let gen = GEN_ADJ[k] ?? null;
  if (!gen && /ns$/.test(k)) gen = `${k.slice(0, -1)}tis`;
  if (!gen && /plex$/.test(k)) gen = `${k.slice(0, -2)}icis`;
  if (!gen && /[aio]x$/.test(k)) gen = `${k.slice(0, -1)}cis`;
  if (!gen) return null;
  return { tipo: 'uma', tema: comGrafiaDe(lema, gen.slice(0, -2)), consonantal: DADOS.adjetivosConsonantais.includes(k) };
}

/** Comparativo e superlativo regulares, só para adjetivos em que são usados. */
export function grausRegulares(lema: string, tema: string): { comp: string; sup: string } | null {
  const k = chaveLa(lema);
  if (!COM_GRAUS.has(k)) return null;
  if (/er$/.test(k)) return { comp: `${tema}ior`, sup: `${lema}rimus` };
  if (/^(facilis|difficilis|similis|dissimilis|gracilis|humilis)$/.test(k)) return { comp: `${tema}ior`, sup: `${tema}limus` };
  return { comp: `${tema}ior`, sup: `${tema}issimus` };
}
