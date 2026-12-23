// Conjugação russa por raiz: prefixo + verbo-base, classes produtivas (-овать,
// -нуть, -авать, -ить…) e reflexivos. Os irregulares ficam em
// tabelas/ru/raizes-verbais.json (1ª sg, 2ª sg, 3ª pl, passado masc., passado
// fem., imperativo) e as listas de exceção em tabelas/ru/classes-verbais.json.
import RAIZES_JSON from '../../../tabelas/ru/raizes-verbais.json';
import CLASSES from '../../../tabelas/ru/classes-verbais.json';

export interface ParadigmaRu {
  inf: string;
  pres: string[];
  past: string[];
  imp: string[];
  gerundio: string;
  perfectivo: boolean;
}

const RAIZES = new Map(Object.entries(RAIZES_JSON as Record<string, string>));
const PREFIXOS = [...CLASSES.prefixos].sort((a, b) => b.length - a.length);
const NAO_PREFIXADOS = new Set(CLASSES.naoPrefixados);
const VOGAL = /[аеёиоуыэюя]$/;

type Nucleo = Pick<ParadigmaRu, 'pres' | 'past' | 'imp'>;

const termina = (inf: string, lista: string[]): boolean => lista.some((x) => inf === x || inf.endsWith(x));
/** A palavra é a própria base ou prefixo + base (видеть, увидеть; não *невидеть). */
const deBase = (inf: string, lista: string[]): boolean =>
  lista.some((x) => inf === x || (inf.endsWith(x) && PREFIXOS.includes(inf.slice(0, -x.length))));

function pessoas(eu: string, tu: string, eles: string): string[] {
  const t = tu.slice(0, -2);
  return [eu, tu, `${t}т`, `${t}м`, `${t}те`, eles];
}

function passado(m: string, f: string): string[] {
  const t = f.slice(0, -1);
  return [m, f, `${t}о`, `${t}и`];
}

const imperativo = (sg: string): string[] => [sg, `${sg}те`];

/** Prefixo em consoante ganha о antes do tema reduzido: разбить → разобью. */
function prefixar(p: string, raiz: string, forma: string, infinitivo: boolean): string {
  let q = p;
  if (!infinitivo && /^(бить|вить|лить|пить|шить|тереть|жечь)$/.test(raiz) && !/[аеёиоуыюя]/.test(forma.slice(0, 2)) && /[бвдзст]$/.test(p)) q = `${p}о`;
  // разобрать → разберу, отозвать → отзову: a vogal de apoio some diante do tema cheio.
  if (!infinitivo && /^(брать|звать|гнать|драть)$/.test(raiz) && /^(разо|ото|подо|изо|обо|взо)$/.test(p)) q = p.slice(0, -1);
  const junto = q + forma;
  return p === 'вы' ? junto.replace(/ё/g, 'е') : junto;
}

function porRaiz(inf: string): Nucleo | undefined {
  const direta = RAIZES.get(inf);
  const tentar: Array<[string, string]> = direta ? [['', inf]] : [];
  if (!direta && !NAO_PREFIXADOS.has(inf))
    for (const p of PREFIXOS)
      if (inf.startsWith(p) && RAIZES.has(inf.slice(p.length))) {
        tentar.push([p, inf.slice(p.length)]);
        break;
      }
  if (!tentar.length) {
    // идти com prefixo: найти → найду, нашёл; прийти → приду, пришёл; выйти → вышел.
    const y = /^(.{1,7}?)йти$/.exec(inf)?.[1];
    if (!y) return undefined;
    const f = y === 'при' ? 'при' : `${y}й`;
    return {
      pres: pessoas(`${f}ду`, y === 'вы' ? `${f}дешь` : `${f}дёшь`, `${f}дут`),
      past: passado(y === 'вы' ? 'вышел' : `${y}шёл`, `${y}шла`),
      imp: imperativo(`${f}ди`),
    };
  }
  const [p, raiz] = tentar[0];
  const partes = RAIZES.get(raiz)!.split(' ');
  // дать, есть, хотеть, бежать: as seis pessoas por extenso.
  const seis = partes.length === 9 ? partes.slice(0, 6) : null;
  const [eu, tu, eles, m, f, imp] = seis ? [seis[0], seis[1], seis[5], ...partes.slice(6)] : partes;
  const pre = (x: string) => (p ? prefixar(p, raiz, x, false) : x);
  const preInf = (x: string) => (p ? prefixar(p, raiz, x, true) : x);
  const reflexiva = raiz.endsWith('ся');
  if (reflexiva) {
    const nu = (x: string) => x.replace(/(ся|сь)$/, '');
    return {
      pres: pessoas(pre(nu(eu)), pre(nu(tu)), pre(nu(eles))),
      past: passado(preInf(nu(m)), preInf(nu(f))),
      imp: imperativo(pre(nu(imp))),
    };
  }
  return { pres: seis ? seis.map(pre) : pessoas(pre(eu), pre(tu), pre(eles)), past: passado(preInf(m), raiz === 'жечь' ? pre(f) : preInf(f)), imp: imperativo(raiz === 'ехать' && p ? `${p}езжай` : pre(imp)) };
}

function regular(inf: string): Nucleo {
  const tema = inf.replace(/ть$/, '');
  const past = passado(`${tema}л`, `${tema}ла`);
  const primeira = (t: string): Nucleo => ({ pres: pessoas(`${t}ю`, `${t}ешь`, `${t}ют`), past, imp: imperativo(`${t}й`) });
  if (/нуть$/.test(inf)) {
    const t = inf.slice(0, -3);
    const e = termina(inf, CLASSES.nutTonico) ? 'ё' : 'е';
    const cai = termina(inf, CLASSES.nutPerdeSufixo);
    return {
      pres: pessoas(`${t}у`, `${t}${e}шь`, `${t}ут`),
      past: cai ? passado(t.slice(0, -1), `${t.slice(0, -1)}ла`) : past,
      imp: imperativo(termina(inf, CLASSES.imperativoEmMole) ? `${t}ь` : `${t}и`),
    };
  }
  // давать → даю, вставать → встаю, узнавать → узнаю; imperativo давай.
  if (/(да|ста|зна)вать$/.test(inf)) {
    const t = inf.slice(0, -4);
    return { pres: pessoas(`${t}ю`, `${t}ёшь`, `${t}ют`), past, imp: imperativo(`${t}вай`) };
  }
  const ova = /(о|е)вать$/.test(inf);
  if (
    ova &&
    !termina(inf, CLASSES.ovatEmAyu.map((x) => x.replace(/ся$/, ''))) &&
    (/овать$/.test(inf) || /[жчшщц]евать$/.test(inf) || termina(inf, CLASSES.evatEmUyu))
  ) {
    const t = inf.slice(0, -5);
    return primeira(`${t}${/евать$/.test(inf) && !/[жчшщц]$/.test(t) ? 'ю' : 'у'}`);
  }
  const segunda =
    /ить$/.test(inf) ||
    (deBase(inf, CLASSES.segundaEmEt) && !termina(inf, CLASSES.primeiraEmEt)) ||
    deBase(inf, CLASSES.segundaEmAt);
  if (!segunda) return primeira(tema);
  const t = tema.slice(0, -1);
  const chia = /[жчшщ]$/.test(t);
  let eu = `${t}${chia ? 'у' : 'ю'}`;
  if (/ст$/.test(t)) eu = `${t.slice(0, -2)}щу`;
  else if (/т$/.test(t)) eu = `${t.slice(0, -1)}${tViraShch(inf) ? 'щ' : 'ч'}у`;
  else if (/д$/.test(t)) eu = `${t.slice(0, -1)}жу`;
  else if (/с$/.test(t)) eu = `${t.slice(0, -1)}шу`;
  else if (/з$/.test(t)) eu = `${t.slice(0, -1)}жу`;
  else if (/[бпвмф]$/.test(t)) eu = `${t}лю`;
  const imp = VOGAL.test(t) ? `${t}й` : termina(inf, CLASSES.imperativoEmMole) ? `${t}ь` : `${t}и`;
  return { pres: pessoas(eu, `${t}ишь`, `${t}${chia ? 'ат' : 'ят'}`), past, imp: imperativo(imp) };
}

const tViraShch = (inf: string): boolean =>
  !termina(inf, CLASSES.tEmCh) && CLASSES.tEmShch.some((x) => (x.endsWith('ить') ? inf.endsWith(x) : inf.startsWith(x)));

/** Aspecto: prefixo costuma dar perfectivo, salvo as famílias imperfectivas (-ывать, -ять, ходить…). */
export function ehPerfectivo(infinitivo: string): boolean {
  const inf = infinitivo.replace(/(ся|сь)$/, '');
  const nus = (xs: string[]) => xs.map((x) => x.replace(/ся$/, ''));
  if (nus(CLASSES.imperfectivosComPrefixo).includes(inf)) return false;
  if (CLASSES.perfectivosSemPrefixo.includes(inf)) return true;
  if (/(ходить|водить|носить|возить)$/.test(inf)) return false;
  if (!PREFIXOS.some((p) => inf.startsWith(p) && inf.length > p.length + 3)) return false;
  if (nus(CLASSES.perfectivosEmAt).includes(inf)) return true;
  if (/(нуть|ить|еть|оть|ыть|сть|сти|зти|йти|чь)$/.test(inf)) return true;
  if (/[аяое]вать$/.test(inf) || /[ыи]вать$/.test(inf)) return false;
  return !!porRaiz(inf) || deBase(inf, CLASSES.segundaEmAt);
}

/** Verbo de raiz irregular (com ou sem prefixo). */
export const temRaizRu = (palavra: string): boolean =>
  !!(porRaiz(palavra) ?? porRaiz(palavra.replace(/(?<=[тч]ь)ся$|(?<=ти)сь$/, '')));

/** Infinitivo reconhecido: terminações claras ou raiz da tabela (сесть, беречь). */
export function ehInfinitivoRu(palavra: string): boolean {
  const inf = palavra.replace(/(?<=[тч]ь)ся$|(?<=ти)сь$/, '');
  if (inf !== palavra) return true;
  return /(ать|ять|еть|ить|уть|ыть|оть)$/.test(inf) || !!porRaiz(inf);
}

export function conjugarRu(palavra: string, nucleo?: Nucleo): ParadigmaRu {
  const inf = palavra.replace(/(?<=[тч]ь)ся$|(?<=ти)сь$/, '');
  const reflexivo = inf !== palavra;
  const n = nucleo ?? porRaiz(palavra) ?? porRaiz(inf) ?? regular(inf);
  const perfectivo = ehPerfectivo(palavra);
  const eles = n.pres[5];
  const tp = eles.slice(0, -2);
  const [m] = n.past;
  const gerundio = perfectivo
    ? /ти$/.test(inf)
      ? `${tp}я`
      : /л$/.test(m)
        ? `${m.slice(0, -1)}в${reflexivo ? 'ши' : ''}`
        : `${m}ши`
    : /авать$/.test(inf) && /(да|ста|зна)вать$/.test(inf)
      ? `${inf.slice(0, -2)}я`
      : /чь$/.test(inf) || !/[аеёиоуыюя]/.test(tp) || CLASSES.semGerundio.includes(inf)
        ? '—'
        : `${tp}${/[жчшщ]$/.test(tp) ? 'а' : 'я'}`;
  const r = (x: string): string => (!reflexivo || x === '—' ? x : VOGAL.test(x) ? `${x}сь` : `${x}ся`);
  return {
    inf: palavra,
    pres: n.pres.map(r),
    past: n.past.map(r),
    imp: n.imp.map(r),
    gerundio: r(gerundio),
    perfectivo,
  };
}
