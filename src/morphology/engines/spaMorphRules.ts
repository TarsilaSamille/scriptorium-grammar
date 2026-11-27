/**
 * Regras produtivas de alternância ortográfica e ditongação do espanhol.
 *
 * Centraliza as transformações fonético-ortográficas regulares da grafia espanhola
 * (z→c, c→qu, g→gu, gu→gü, c→zc/z, g→j, gu→g, -uir→-uy-, ió→yó) e o catálogo
 * tipado de verbos com mudança vocálica (e>ie, o>ue, e>i, e>ie/i, o>ue/u, u>ue).
 */

export type EsStemChangeKind = 'e>ie' | 'o>ue' | 'e>i' | 'e>ie/i' | 'o>ue/u' | 'u>ue';

export const ES_STEM_CHANGE: Record<string, EsStemChangeKind> = {
  // e -> ie (-ar, -er)
  acertar: 'e>ie',
  alentar: 'e>ie',
  apretar: 'e>ie',
  arrendar: 'e>ie',
  ascender: 'e>ie',
  asentar: 'e>ie',
  atender: 'e>ie',
  atravesar: 'e>ie',
  calentar: 'e>ie',
  cegar: 'e>ie',
  cerrar: 'e>ie',
  comenzar: 'e>ie',
  confesar: 'e>ie',
  contender: 'e>ie',
  defender: 'e>ie',
  descender: 'e>ie',
  despertar: 'e>ie',
  desterrar: 'e>ie',
  empezar: 'e>ie',
  encender: 'e>ie',
  encerrar: 'e>ie',
  encomendar: 'e>ie',
  entender: 'e>ie',
  enterrar: 'e>ie',
  extender: 'e>ie',
  gobernar: 'e>ie',
  manifestar: 'e>ie',
  negar: 'e>ie',
  pensar: 'e>ie',
  perder: 'e>ie',
  quebrar: 'e>ie',
  querer: 'e>ie',
  recomendar: 'e>ie',
  segar: 'e>ie',
  sembrar: 'e>ie',
  sentar: 'e>ie',
  sosegar: 'e>ie',
  temblar: 'e>ie',
  tender: 'e>ie',
  tentar: 'e>ie',
  tropezar: 'e>ie',
  adquirir: 'e>ie',
  discernir: 'e>ie',
  // e -> ie (presente sg/3pl) e e -> i (pretérito 3ª / subjuntivo 1pl/2pl)
  advertir: 'e>ie/i',
  arrepentir: 'e>ie/i',
  consentir: 'e>ie/i',
  convertir: 'e>ie/i',
  divertir: 'e>ie/i',
  herir: 'e>ie/i',
  hervir: 'e>ie/i',
  mentir: 'e>ie/i',
  preferir: 'e>ie/i',
  referir: 'e>ie/i',
  requerir: 'e>ie/i',
  sentir: 'e>ie/i',
  // o -> ue (-ar, -er)
  acordar: 'o>ue',
  acostar: 'o>ue',
  almorzar: 'o>ue',
  apostar: 'o>ue',
  avergonzar: 'o>ue',
  colgar: 'o>ue',
  consolar: 'o>ue',
  contar: 'o>ue',
  costar: 'o>ue',
  demostrar: 'o>ue',
  devolver: 'o>ue',
  doler: 'o>ue',
  encontrar: 'o>ue',
  envolver: 'o>ue',
  forzar: 'o>ue',
  llover: 'o>ue',
  morder: 'o>ue',
  mostrar: 'o>ue',
  mover: 'o>ue',
  oler: 'o>ue',
  poder: 'o>ue',
  probar: 'o>ue',
  recordar: 'o>ue',
  renovar: 'o>ue',
  resolver: 'o>ue',
  absolver: 'o>ue',
  rogar: 'o>ue',
  soltar: 'o>ue',
  sonar: 'o>ue',
  soñar: 'o>ue',
  volar: 'o>ue',
  volver: 'o>ue',
  // o -> ue / o -> u
  dormir: 'o>ue/u',
  morir: 'o>ue/u',
  // e -> i (-ir)
  ceñir: 'e>i',
  concebir: 'e>i',
  conseguir: 'e>i',
  corregir: 'e>i',
  despedir: 'e>i',
  elegir: 'e>i',
  freír: 'e>i',
  gemir: 'e>i',
  impedir: 'e>i',
  medir: 'e>i',
  pedir: 'e>i',
  perseguir: 'e>i',
  regir: 'e>i',
  reír: 'e>i',
  rendir: 'e>i',
  reñir: 'e>i',
  repetir: 'e>i',
  seguir: 'e>i',
  servir: 'e>i',
  sonreír: 'e>i',
  vestir: 'e>i',
  // u -> ue
  jugar: 'u>ue',
};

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
    return [replaceLastChar(stem, 'o', 'ue'), stem];
  }
  if (kind === 'o>ue/u') {
    return [replaceLastChar(stem, 'o', 'ue'), replaceLastChar(stem, 'o', 'u')];
  }
  if (kind === 'e>i') {
    const iStem = replaceLastChar(stem, 'e', 'i');
    return [iStem, iStem];
  }
  // u>ue (jugar)
  return [replaceLastChar(stem, 'u', 'ue'), stem];
}

const C_ZCO_EXCLUDED = new Set(['hacer', 'decir', 'mecer', 'cocer', 'torcer']);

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
