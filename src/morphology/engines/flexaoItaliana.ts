/**
 * Plural dos nomes e adjetivos italianos. A escrita não mostra o acento, e é o
 * acento que decide entre -ci e -chi (medico/antico), -i e -ii (vizio/zio) e
 * -cie e -ce (farmacia/faccia): essas palavras vêm da tabela.
 */
import FLEXAO_JSON from '../../../tabelas/it/flexao-nominal.json';

const FLEXAO = Object.fromEntries(
  Object.entries(FLEXAO_JSON).map(([k, v]) => [k, new Set<string>(v)]),
) as Record<keyof typeof FLEXAO_JSON, Set<string>>;

/** Gentílicos bíblicos em -ita (moabita, amalechita), comuns de dois. */
const gentilico = (w: string) => w.length >= 6 && /(ch|[nbd])ita$/.test(w) && !FLEXAO.itaFeminino.has(w);

/** Gênero dos nomes em -a que não são femininos: m (profeta), c (collega, artista). */
export function generoEmA(word: string): 'm' | 'c' | null {
  const w = word.toLowerCase();
  if (FLEXAO.masculinosEmA.has(w)) return 'm';
  if (FLEXAO.comunsEmA.has(w)) return 'c';
  if (/[^v]ista$/.test(w) && w.length >= 6 && !/(conqu|prov|r?iconqu|inch)ista$/.test(w)) return 'c';
  return gentilico(w) ? 'c' : null;
}

export function pluralMascIt(word: string): string {
  const w = word.toLowerCase();
  const raiz = word.slice(0, -1);
  if (w.endsWith('a')) return /[cg]a$/.test(w) ? `${raiz}hi` : `${raiz}i`;
  if (w.endsWith('io')) return FLEXAO.ioTonico.has(w) ? `${raiz}i` : raiz;
  if (/[cg]o$/.test(w)) {
    const emCi = FLEXAO.coEmCi.has(w) || (/ico$/.test(w) && w.length > 4 && !FLEXAO.icoEmChi.has(w));
    return emCi ? `${raiz}i` : `${raiz}hi`;
  }
  return `${raiz}i`;
}

export function pluralFemIt(word: string): string {
  const w = word.toLowerCase();
  const raiz = word.slice(0, -1);
  if (/[cg]a$/.test(w)) return `${raiz}he`;
  // faccia → facce, mas camicia → camicie e farmacia → farmacie.
  if (/[^aeiou][cg]ia$/.test(w) && !FLEXAO.ciaTonico.has(w)) return `${word.slice(0, -2)}e`;
  return `${raiz}e`;
}

export function pluralIt(word: string): string {
  const w = word.toLowerCase();
  if (/[àèéìòù]$/.test(w) || /[^aeiou]$/.test(w) || FLEXAO.invariaveis.has(w) || FLEXAO.ieInvariavel.has(w)) return word;
  if (w.endsWith('a')) {
    const g = generoEmA(w);
    if (g === 'm') return pluralMascIt(word);
    if (g === 'c') return `${pluralMascIt(word)} / ${pluralFemIt(word)}`;
    return pluralFemIt(word);
  }
  if (w.endsWith('o')) return pluralMascIt(word);
  if (w.endsWith('e')) return `${word.slice(0, -1)}i`;
  return word;
}
