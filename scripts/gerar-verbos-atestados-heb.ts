/**
 * Gera tabelas/heb/verbos-atestados.json a partir do Open Scriptures Hebrew
 * Bible (texto WLC em domínio público, morfologia CC BY 4.0) e do léxico
 * HebrewStrong.xml (OpenScriptures).
 *
 *   npm pack morphhb && tar xzf morphhb-*.tgz
 *   bun scripts/gerar-verbos-atestados-heb.ts <pasta package/wlc> <HebrewStrong.xml>
 *
 * Para cada raiz: `b` são os binyanim que ocorrem no texto; `f` são as células
 * cuja forma atestada difere da que o modelo regular gera (chave binyan+tempo+linha).
 * Só entram formas sem sufixo, fora de pausa e sem maqqef, que alteram a vogal.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeHebrewVerbLemma, isWeakRoot } from '../src/morphology/engines/heb';
import { normalizaFormaHeb, semAtestadas } from '../src/morphology/engines/hebAtestados';
import { formatarTabela } from './lib/formatar-tabela';

const [wlc, strong] = process.argv.slice(2);
const FINAL: Record<string, string> = { כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' };
const lemaDe = new Map<string, string>();
for (const m of readFileSync(strong, 'utf8').matchAll(/<entry id="H(\d+)">\s*<w [^>]*>([^<]+)<\/w>/g)) lemaDe.set(m[1], m[2]);

/** Raiz: consoantes do lema, com o ponto do sin (נשׂא ≠ נשׁא). */
function raiz(lema: string): string {
  const s = lema.normalize('NFD').replace(/[^\u05D0-\u05EA\u05C2]/g, '');
  return s.replace(/[כמנפצ]$/, (c) => FINAL[c]).normalize('NFC');
}
const BINYAN: Record<string, string> = { q: "Pa'al", N: "Nif'al", p: "Pi'el", P: "Pu'al", h: "Hif'il", H: "Huf'al", t: "Hitpa'el" };
const PERFEITO = ['3ms', '3fs', '2ms', '2fs', '1cs', '3cp', '', '2mp', '2fp', '1cp'];
const IMPERFEITO: Record<string, number> = { '3ms': 0, '3fs': 1, '2ms': 1, '2fs': 2, '1cs': 3, '3mp': 4, '3fp': 5, '2mp': 6, '2fp': 7, '1cp': 8 };
const NARRATIVO: Record<string, number> = { '3ms': 0, '3fs': 1, '2ms': 1, '2fs': 2, '1cs': 3, '3mp': 4, '1cp': 5 };
const GN: Record<string, number> = { ms: 0, fs: 1, mp: 2, fp: 3 };

const binyanim = new Map<string, Map<string, number>>();
const formas = new Map<string, Map<string, Map<string, number>>>();
for (const arq of readdirSync(wlc).filter((f) => f.endsWith('.xml') && f !== 'VerseMap.xml')) {
  const xml = readFileSync(join(wlc, arq), 'utf8');
  for (const m of xml.matchAll(/<w ([^>]*)>([^<]*)<\/w>(\s*<seg type="x-(?:sof-pasuq|maqqef)">)?/g)) {
    if (/x-ketiv/.test(m[1])) continue;
    const morf = /morph="H([^"]+)"/.exec(m[1])?.[1].split('/');
    const lemas = /lemma="([^"]+)"/.exec(m[1])?.[1];
    if (!morf || !lemas) continue;
    const i = morf.findIndex((x) => /^V/.test(x));
    if (i < 0) continue;
    const num = /(\d+)[^\d/]*$/.exec(lemas)?.[1];
    const lema = num && lemaDe.get(num);
    if (!lema) continue;
    const r = raiz(lema);
    const cod = morf[i];
    const bs = binyanim.get(r) ?? new Map();
    binyanim.set(r, bs.set(cod[1], (bs.get(cod[1]) ?? 0) + 1));
    if (!BINYAN[cod[1]] || m[3] || /\u0591/.test(m[2]) || morf[i + 1]) continue;
    const partes = m[2].split('/').map((p) => p.normalize('NFD').replace(/[\u0591-\u05AF\u05BD\u05BF\u05C0\u05C3-\u05C6]/g, ''));
    let forma = partes[i];
    const tipo = cod[2];
    const resto = cod.slice(3);
    let chave = '';
    if (tipo === 'p' || tipo === 'q') {
      const k = PERFEITO.indexOf(resto);
      if (k >= 0) chave = `p${k}`;
    } else if (tipo === 'i') {
      if (resto in IMPERFEITO && !/ון$/.test(forma)) chave = `i${IMPERFEITO[resto]}`;
    } else if (tipo === 'w') {
      if (resto in NARRATIVO && !/ון$/.test(forma)) {
        chave = `w${NARRATIVO[resto]}`;
        forma = `${partes[i - 1] ?? ''}${forma}`;
      }
    } else if (tipo === 'v') {
      const k = GN[resto.slice(1)];
      if (k !== undefined) chave = `v${k}`;
    } else if (tipo === 'c') {
      if (/(^|\/)l\//.test(lemas) && morf[i - 1]?.startsWith('R')) {
        chave = 'c0';
        forma = `${partes[i - 1]}${forma}`;
      }
    } else if (tipo === 'a') chave = 'c1';
    else if ((tipo === 'r' || tipo === 's') && resto[2] === 'a') {
      const k = GN[resto.slice(0, 2)];
      if (k !== undefined) chave = `${tipo}${k}`;
    }
    if (!chave) continue;
    // O dagesh inicial depende da palavra de antes: volta ao da forma isolada.
    if (chave[0] !== 'w' && chave !== 'c0') {
      forma = forma.replace(/^([\u05D0-\u05EA])([\u05B0-\u05BB\u05C1\u05C2]*)\u05BC?/, (_x, c: string, v: string) => c + v + (/[בגדכפת]/.test(c) ? '\u05BC' : ''));
    }
    // נָתַתָּה é grafia plena rara de נָתַתָּ.
    if (chave === 'p2') forma = forma.replace(/(\u05EA[\u05BC\u05B8]+)\u05D4$/, '$1');
    forma = forma.normalize('NFC');
    const k = cod[1] + chave;
    const porRaiz = formas.get(r) ?? new Map();
    formas.set(r, porRaiz);
    const cont = porRaiz.get(k) ?? new Map();
    porRaiz.set(k, cont.set(forma, (cont.get(forma) ?? 0) + 1));
  }
}

const saida: Record<string, { b: string; f?: Record<string, string> }> = {};
let trocas = 0;
for (const [r, bs] of [...binyanim].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const b = [...bs].filter(([k]) => BINYAN[k]).sort((x, y) => 'qNpPhHt'.indexOf(x[0]) - 'qNpPhHt'.indexOf(y[0])).map((x) => x[0]).join('');
  if (r.replace(/\u05C2/g, '').length !== 3 || !b) continue;
  const gerado = semAtestadas(() => analyzeHebrewVerbLemma(r));
  const f: Record<string, string> = {};
  const fraca = isWeakRoot(r.replace(/\u05C2/g, ''));
  for (const [k, cont] of formas.get(r) ?? []) {
    const total = new Map<string, { n: number; melhor: string; nm: number }>();
    for (const [forma, n] of cont) {
      const c = normalizaFormaHeb(forma);
      const t = total.get(c) ?? { n: 0, melhor: forma, nm: 0 };
      t.n += n;
      if (n > t.nm) Object.assign(t, { melhor: forma, nm: n });
      total.set(c, t);
    }
    const [, t] = [...total].sort((x, y) => y[1].n - x[1].n)[0];
    // Em raiz forte ou só gutural, uma ocorrência isolada costuma ser anomalia (תְּאֵהֲבוּ).
    if ((!fraca || fraca === 'guttural') && t.n < 2) continue;
    const atual = gerado && celula(gerado.tables, k);
    if (atual == null) continue;
    // O modelo basta quando a forma dele também é corrente no texto (אָהַב ao lado de אָהֵב).
    if (atual.split(/\s*\/\s*/).some((x) => (total.get(normalizaFormaHeb(x))?.n ?? 0) * 2 >= t.n)) continue;
    // הוֹדַע é variante de הוּדַע: fica a forma das gramáticas.
    if (k[0] === 'H' && total.has(normalizaFormaHeb(atual.replace(/^הוּ/, 'הוֹ')))) continue;
    f[k] = t.melhor;
    trocas++;
  }
  saida[r] = Object.keys(f).length ? { b, f } : { b };
}

function celula(tables: { caption?: string; rows: string[][] }[], k: string): string | null {
  const nome = BINYAN[k[0]];
  const n = Number(k.slice(2));
  const acha = (re: RegExp) => tables.find((t) => re.test(t.caption ?? '') && (t.caption ?? '').includes(nome));
  if (k[1] === 'p') return acha(/^Passado/)?.rows[n]?.[1] ?? null;
  if (k[1] === 'i') return acha(/^Futuro/)?.rows[n]?.[1] ?? null;
  if (k[1] === 'w') return tables.find((t) => /^Vav/.test(t.caption ?? ''))?.rows.find((x) => x[0] === nome)?.[n + 1] ?? null;
  const t = acha(/^Imperativo/);
  const linha = { v: /^imperativo/, c: /^infinitivo/, r: /^particípio( ativo)?\s*$/, s: /^particípio passivo/ }[k[1] as 'v'];
  return t?.rows.find((x) => linha.test(x[0]))?.[n + 1] ?? null;
}

writeFileSync(join(import.meta.dir, '../tabelas/heb/verbos-atestados.json'), formatarTabela(saida));
console.log(Object.keys(saida).length, 'raízes,', trocas, 'células corrigidas');
