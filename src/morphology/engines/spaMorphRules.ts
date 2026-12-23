/**
 * Regras produtivas de alternância ortográfica e ditongação do espanhol.
 *
 * Centraliza as transformações fonético-ortográficas regulares da grafia espanhola
 * (z→c, c→qu, g→gu, gu→gü, c→zc/z, g→j, gu→g, -uir→-uy-, ió→yó) e o catálogo
 * tipado de verbos com mudança vocálica (e>ie, o>ue, e>i, e>ie/i, o>ue/u, u>ue).
 */

import { semProto } from '../semProto';
import ES_STEM_CHANGE_JSON from '../../../tabelas/es/verbos-alternancia.json';
import C_ZCO_EXCLUDED_JSON from '../../../tabelas/es/verbos-sem-zco.json';
export type EsStemChangeKind = 'e>ie' | 'o>ue' | 'e>i' | 'e>ie/i' | 'o>ue/u' | 'u>ue' | 'í/ú';

export const ES_STEM_CHANGE: Record<string, EsStemChangeKind> = semProto(ES_STEM_CHANGE_JSON) as unknown as Record<string, EsStemChangeKind>;

function replaceLastChar(s: string, target: string, repl: string): string {
  const idx = s.lastIndexOf(target);
  if (idx < 0) return s;
  return s.slice(0, idx) + repl + s.slice(idx + target.length);
}

/**
 * Calcula os temas de presente (sg + 3pl) e de pretérito (3ª + subj 1/2pl)
 * para um verbo com alternância vocálica.
 */
export function computeStemChangePair(infinitive: string, kind: EsStemChangeKind): [string, string] {
  const stem = infinitive.slice(0, -2);
  if (infinitive === 'oler') return ['huel', 'ol'];
  if (infinitive === 'adquirir') return ['adquier', 'adquir'];
  if (infinitive === 'reír' || infinitive === 'sonreír' || infinitive === 'freír') {
    const base = stem.replace(/e$/, 'i');
    const acc = stem.replace(/e$/, 'í');
    return [acc, base];
  }
  if (kind === 'e>ie') {
    return [replaceLastChar(stem, 'e', 'ie'), stem];
  }
  if (kind === 'e>ie/i') {
    return [replaceLastChar(stem, 'e', 'ie'), replaceLastChar(stem, 'e', 'i')];
  }
  if (kind === 'o>ue') {
    // degollar, avergonzar: g antes de ue leva trema (degüello).
    if (/go[^aeiou]+$/.test(stem)) return [stem.replace(/go([^aeiou]+)$/, 'güe$1'), stem];
    return [replaceLastChar(stem, 'o', 'ue'), stem];
  }
  if (kind === 'o>ue/u') {
    return [replaceLastChar(stem, 'o', 'ue'), replaceLastChar(stem, 'o', 'u')];
  }
  if (kind === 'e>i') {
    const iStem = replaceLastChar(stem, 'e', 'i');
    return [iStem, iStem];
  }
  // enviar → envío, reunir → reúno, prohibir → prohíbo: hiato com acento.
  if (kind === 'í/ú') return [stem.replace(/([iu])([^aeiouáéíóú]*)$/, (_, v: string, c: string) => (v === 'i' ? 'í' : 'ú') + c), stem];
  // u>ue (jugar)
  return [replaceLastChar(stem, 'u', 'ue'), stem];
}

const C_ZCO_EXCLUDED = new Set<string>(C_ZCO_EXCLUDED_JSON);

/**
 * Aplica alternâncias ortográficas produtivas do espanhol ao combinar radical + desinência:
 * - -ar antes de e/é: z→c (gozar→goce), c→qu (buscar→busque), g→gu (llegar→llegue), gu→gü
 * - -er/-ir antes de a/o: vogal+c→zc (conocer→conozco), consoante+c→z (vencer→venzo),
 *   g→j (elegir→elijo), gu→g (seguir→sigo)
 * - -uir (não -guir/-quir) antes de a/e/o: insere y (huir→huyo)
 * - tema terminado em vogal (leer, creer, caer, oír, huir): ió→yó, ieron→yeron, iendo→yendo, iera→yera, iese→yese
 */
export function applyEsOrtho(
  infinitive: string,
  stem: string,
  conj: string,
  ending: string,
): string {
  const first = ending[0] ?? '';
  let s = stem;

  if (conj === 'ar' && (first === 'e' || first === 'é')) {
    if (s.endsWith('gu')) s = `${s.slice(0, -2)}gü`;
    else if (s.endsWith('z')) s = `${s.slice(0, -1)}c`;
    else if (s.endsWith('c')) s = `${s.slice(0, -1)}qu`;
    else if (s.endsWith('g')) s = `${s.slice(0, -1)}gu`;
    return s + ending;
  }

  if ((conj === 'er' || conj === 'ir') && (first === 'a' || first === 'á' || first === 'o' || first === 'ó')) {
    if (s.endsWith('gu')) {
      s = `${s.slice(0, -2)}g`;
    } else if (s.endsWith('g')) {
      s = `${s.slice(0, -1)}j`;
    } else if (s.endsWith('c')) {
      const before = s[s.length - 2] ?? '';
      if (/[aeiouáéíóú]/.test(before) && !C_ZCO_EXCLUDED.has(infinitive)) {
        s = `${s.slice(0, -1)}zc`;
      } else {
        s = `${s.slice(0, -1)}z`;
      }
    }
  }

  if (conj === 'ir' && infinitive.endsWith('uir') && !/(g|q)uir$/.test(infinitive)) {
    if (/^(o|e|es|en|a|as|amos|áis|an)$/.test(ending)) {
      return `${s}y${ending}`;
    }
  }

  if (/[aeoáéóu]$/.test(s) && /^(ió|ieron|iendo|iera|ieras|iéramos|ierais|ieran|iese|ieses|iésemos|ieseis|iesen)$/.test(ending)) {
    if (!/(g|q)u$/.test(s)) {
      return `${s}y${ending.slice(1)}`;
    }
  }

  return s + ending;
}
