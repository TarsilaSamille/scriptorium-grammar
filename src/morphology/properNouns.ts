// Nomes próprios bíblicos — trava anti-conjugação.
// Problema: o motor local chuta classe pela terminação ("belem" → "bel"+"em"
// virava candidato a "belar/beler/belir" e mostrava conjugação; "Belém" virava
// substantivo comum com plural "Beléms"). Nome próprio não flexiona: mostra
// no máximo o significado ("casa do pão") + link de dicionário.
// Funciona para qualquer tradução (gazetteer multilíngue normalizado), mesmo
// sem modelo POS baixado.

import RAW_PROPER_NOUNS_JSON from '../../tabelas/comum/nomes-proprios.json';
import { normWithoutMarks } from '../utils/diacritics';

export interface ProperEntry {
  /** Nome canônico para exibição */
  display: string;
  /** Significado / glosa curta (pt) */
  pt: string;
  /** Significado / glosa curta (en) */
  en: string;
}

function norm(s: string): string {
  return normWithoutMarks(s).trim();
}

// Lista curada: pessoas, lugares, povos. Chave = forma normalizada; variantes
// (com/sem acento, pt/en/es) apontam para a mesma entrada.
export const RAW_PROPER_NOUNS: Array<
  [forms: string[], pt: string, en: string, display: string]
> = RAW_PROPER_NOUNS_JSON as unknown as Array<
  [forms: string[], pt: string, en: string, display: string]
>;

const MAP = new Map<string, ProperEntry>();

export function rebuildProperNounIndex(): void {
  MAP.clear();
  for (const [forms, pt, en, display] of RAW_PROPER_NOUNS) {
    if (!display) continue;
    for (const f of forms) {
      const k = norm(f);
      if (k && !MAP.has(k)) MAP.set(k, { display, pt, en });
    }
  }
}

rebuildProperNounIndex();

/** Verdadeiro se a palavra é nome próprio bíblico conhecido (qualquer língua).
 *  Tenta também sem o artigo ال- árabe (المسيح → مسيح). */
export function detectProperNoun(word: string): ProperEntry | null {
  const k = norm(word);
  if (!k) return null;
  const hit = MAP.get(k);
  if (hit) return hit;
  if (k.startsWith('ال') && k.length > 4) return MAP.get(k.slice(2)) ?? null;
  if (/^[وفبل]ال/.test(k) && k.length > 5) return MAP.get(k.slice(3)) ?? null;
  // ERR-99: preposição/conjunção de uma letra colada ao nome (بموسى = "por
  // meio de Moisés"). Sem isto, o ب saía e موسى caía no dicionário comum
  // ("navalha").
  if (/^[وفبلك][^ا]/.test(k) && k.length >= 4) return MAP.get(k.slice(1)) ?? null;
  return null;
}

/** Glosa do nome próprio no idioma do site. */
export function properGloss(word: string, appLang: string): string | null {
  const e = detectProperNoun(word);
  if (!e) return null;
  return appLang === 'en' ? e.en : e.pt;
}
