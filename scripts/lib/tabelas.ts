// Leitura, validação e correção dos arquivos de `tabelas/`.
// Usado pelo comando de correções, pelo quick-fix e pelo teste das tabelas.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatarTabela } from './formatar-tabela';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const TABELAS = path.join(RAIZ, 'tabelas');

export type Tipo =
  | string
  | { mapa: Tipo }
  | { lista: Tipo }
  | { conjunto: Tipo }
  | { tupla: Tipo[]; minimo?: number }
  | { um: string[] }
  | { alternativas: Tipo[] }
  | { campos: Record<string, Tipo> };

export type Indice = Record<string, { descricao: string; origem: string; tipo: Tipo }>;

export const lerIndice = (): Indice =>
  JSON.parse(fs.readFileSync(path.join(TABELAS, 'indice.json'), 'utf8'));

export const caminhoDe = (op: string): string => path.join(TABELAS, `${op}.json`);
export const lerTabela = (op: string): any => JSON.parse(fs.readFileSync(caminhoDe(op), 'utf8'));
export const gravarTabela = (op: string, dados: unknown): void =>
  fs.writeFileSync(caminhoDe(op), `${formatarTabela(dados)}\n`);

/** Primeiro problema de tipo encontrado, ou null se o valor serve. */
export function erroDeTipo(valor: any, tipo: Tipo, onde = 'valor'): string | null {
  if (typeof tipo === 'string') {
    const certo = { texto: 'string', numero: 'number', booleano: 'boolean' }[tipo];
    if (tipo === 'nulo') return valor === null ? null : `${onde}: esperava null`;
    return !certo || typeof valor === certo ? null : `${onde}: esperava ${tipo}, veio ${JSON.stringify(valor)}`;
  }
  if ('um' in tipo) {
    return tipo.um.includes(valor) ? null : `${onde}: "${valor}" não é um de ${tipo.um.join(', ')}`;
  }
  if ('alternativas' in tipo) {
    return tipo.alternativas.some((t) => !erroDeTipo(valor, t)) ? null : `${onde}: formato não aceito`;
  }
  if ('tupla' in tipo) {
    const min = tipo.minimo ?? tipo.tupla.length;
    if (!Array.isArray(valor) || valor.length < min || valor.length > tipo.tupla.length) {
      return `${onde}: esperava lista com ${tipo.tupla.length} itens`;
    }
    return primeiro(valor.map((v, i) => () => erroDeTipo(v, tipo.tupla[i], `${onde}[${i}]`)));
  }
  if ('lista' in tipo || 'conjunto' in tipo) {
    const item = 'lista' in tipo ? tipo.lista : tipo.conjunto;
    if (!Array.isArray(valor)) return `${onde}: esperava lista`;
    return primeiro(valor.map((v, i) => () => erroDeTipo(v, item, `${onde}[${i}]`)));
  }
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return `${onde}: esperava objeto`;
  if ('mapa' in tipo) {
    return primeiro(Object.entries(valor).map(([k, v]) => () => erroDeTipo(v, tipo.mapa, `${onde}.${k}`)));
  }
  for (const k of Object.keys(valor)) {
    if (!tipoDoCampo(tipo, k)) return `${onde}: campo desconhecido "${k}" (existem: ${nomesDosCampos(tipo).join(', ')})`;
  }
  for (const k of Object.keys(tipo.campos)) {
    if (!k.endsWith('?') && !(k in valor)) return `${onde}: falta o campo "${k}"`;
  }
  return primeiro(Object.entries(valor).map(([k, v]) => () => erroDeTipo(v, tipoDoCampo(tipo, k)!, `${onde}.${k}`)));
}

const primeiro = (testes: Array<() => string | null>): string | null => {
  for (const t of testes) {
    const e = t();
    if (e) return e;
  }
  return null;
};
const nomesDosCampos = (t: { campos: Record<string, Tipo> }) => Object.keys(t.campos).map((k) => k.replace(/\?$/, ''));
const tipoDoCampo = (t: { campos: Record<string, Tipo> }, k: string): Tipo | undefined =>
  Object.hasOwn(t.campos, k) ? t.campos[k] : t.campos[`${k}?`];

const igual = (a: unknown, b: unknown): boolean => Bun.deepEquals(a, b);

// --- correções ---------------------------------------------------------------

export type Correcao = {
  op: string;
  chave?: string;
  campo?: string | Array<string | number>;
  valor?: unknown;
  antes?: unknown;
  adicionar?: unknown[];
  remover?: unknown[];
  classe?: string;
  tabela?: string;
  linha?: string;
  coluna?: string;
  nota?: string;
  testar?: string[];
};

export type Mudanca = { onde: string; antes: unknown; depois: unknown };
export class Conflito extends Error {}

const texto = (s: unknown) => (typeof s === 'string' ? s.normalize('NFC') : s);
const nfc = (v: any): any =>
  Array.isArray(v)
    ? v.map(nfc)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.entries(v).map(([k, x]) => [texto(k), nfc(x)]))
      : texto(v);

/** O texto que identifica um item de lista: ele mesmo, o 1º campo ou as formas do 1º campo. */
const identifica = (item: any, chave: string): boolean => {
  const id = item && typeof item === 'object' ? Object.values(item)[0] : item;
  return Array.isArray(id) ? id.includes(chave) : id === chave;
};

/**
 * Aplica uma correção em `dados` (muda o objeto) e devolve o que mudou.
 * Lista vazia = já estava assim. Lança Conflito se `antes` não bate.
 */
export function corrigir(dados: any, tipo: Tipo, entrada: Correcao): Mudanca[] {
  const c = nfc(entrada) as Correcao;
  if (c.adicionar || c.remover) return corrigirLista(dados, tipo, c);
  if (!('valor' in c)) throw new Error('falta "valor" (ou "adicionar"/"remover")');
  if (c.tabela) return corrigirCelula(dados, tipo, c);
  const partes = [c.classe, c.chave, ...(Array.isArray(c.campo) ? c.campo : [c.campo])].filter(
    (p): p is string | number => p !== undefined,
  );
  if (!partes.length) throw new Error('falta "chave"');
  return definir(dados, tipo, partes, c);
}

function definir(dados: any, tipo: Tipo, partes: Array<string | number>, c: Correcao): Mudanca[] {
  let alvo = dados;
  let t: Tipo = tipo;
  let onde = '';
  const feitas: Mudanca[] = [];
  partes.forEach((parte, i) => {
    const ultimo = i === partes.length - 1;
    onde += `${onde ? '.' : ''}${parte}`;
    let chave: string | number = parte;
    if (Array.isArray(alvo)) {
      if (typeof parte === 'string') {
        const n = alvo.findIndex((x: unknown) => identifica(x, parte));
        if (n < 0) throw new Error(`"${parte}" não está na lista (use "adicionar")`);
        chave = n;
      } else if (parte < 0 || parte >= alvo.length) throw new Error(`posição ${parte} não existe em ${onde}`);
      t = typeof t === 'object' && 'tupla' in t ? t.tupla[chave as number] : (t as any).lista ?? (t as any).conjunto;
    } else {
      const sub = typeof t === 'object' ? ('mapa' in t ? t.mapa : 'campos' in t ? tipoDoCampo(t, String(parte)) : undefined) : undefined;
      if (!sub) throw new Error(`campo desconhecido "${parte}"`);
      t = sub;
    }
    if (!ultimo) {
      const proximo = Array.isArray(alvo) || Object.hasOwn(alvo, chave) ? alvo[chave] : undefined;
      if (proximo === undefined || typeof proximo !== 'object') throw new Error(`"${onde}" não existe na tabela`);
      alvo = proximo;
      return;
    }
    const atual = Array.isArray(alvo) || Object.hasOwn(alvo, chave) ? alvo[chave] : undefined;
    trocar(atual, c, t, onde, (v) => {
      alvo[chave] = v;
    });
    if (!igual(atual, c.valor)) feitas.push({ onde, antes: atual, depois: c.valor });
  });
  return feitas;
}

function trocar(atual: unknown, c: Correcao, tipo: Tipo, onde: string, gravar: (v: unknown) => void): void {
  if (igual(atual, c.valor)) return;
  if ('antes' in c && !igual(atual ?? null, c.antes)) {
    throw new Conflito(`${onde}: hoje é ${JSON.stringify(atual ?? null)}, a correção esperava ${JSON.stringify(c.antes)}`);
  }
  const erro = erroDeTipo(c.valor, tipo);
  if (erro) throw new Error(erro);
  gravar(c.valor);
}

function corrigirLista(dados: any, tipo: Tipo, c: Correcao): Mudanca[] {
  let alvo = dados;
  let t: Tipo | undefined = tipo;
  for (const p of [c.classe, c.chave, ...(Array.isArray(c.campo) ? c.campo : [c.campo])]) {
    if (p === undefined) continue;
    t = typeof t === 'object' ? ('mapa' in t ? t.mapa : 'campos' in t ? tipoDoCampo(t, String(p)) : undefined) : undefined;
    if (!t || !Object.hasOwn(alvo, p)) throw new Error(`"${p}" não existe na tabela`);
    alvo = alvo[p];
  }
  const feitas: Mudanca[] = [];
  const nome = [c.classe, c.chave].filter(Boolean).join('.') || 'lista';
  if (!Array.isArray(alvo)) {
    // Mapa: "remover" apaga chaves; para incluir, use chave + valor.
    if (c.adicionar) throw new Error('esta tabela é chave -> valor: use "chave" e "valor" para incluir');
    for (const k of c.remover as string[]) {
      if (!Object.hasOwn(alvo, k)) continue;
      feitas.push({ onde: k, antes: alvo[k], depois: undefined });
      delete alvo[k];
    }
    return feitas;
  }
  const item: Tipo = (t as any).conjunto ?? (t as any).lista;
  for (const v of c.adicionar ?? []) {
    const erro = erroDeTipo(v, item, 'adicionar');
    if (erro) throw new Error(erro);
  }
  for (const v of c.remover ?? []) {
    const n = alvo.findIndex((x: unknown) => (typeof v === 'string' ? identifica(x, v) : igual(x, v)));
    if (n < 0) continue;
    feitas.push({ onde: nome, antes: alvo[n], depois: undefined });
    alvo.splice(n, 1);
  }
  for (const v of c.adicionar ?? []) {
    if (alvo.some((x: unknown) => igual(x, v))) continue;
    alvo.splice(posicao(alvo, v, 'lista' in (t as object)), 0, v);
    feitas.push({ onde: nome, antes: undefined, depois: v });
  }
  return feitas;
}

/**
 * Prefixos, sufixos e desinências são testados na ordem da lista, o mais longo
 * primeiro. Se a lista já está assim, o item novo entra no lugar dele.
 */
function posicao(lista: unknown[], novo: unknown, ordenada: boolean): number {
  const tam = (x: any): number => {
    const s = x && typeof x === 'object' ? Object.values(x)[0] : x;
    return typeof s === 'string' ? s.length : -1;
  };
  if (!ordenada || tam(novo) < 0 || lista.some((x, i) => i > 0 && tam(x) > tam(lista[i - 1]))) return lista.length;
  const n = lista.findIndex((x) => tam(x) < tam(novo));
  return n < 0 ? lista.length : n;
}

/** Célula de um paradigma: tabela (título) + linha (1ª coluna) + coluna (cabeçalho). */
function corrigirCelula(dados: any, tipo: Tipo, c: Correcao): Mudanca[] {
  const base = c.classe ? dados[c.classe] : c.chave !== undefined ? dados[c.chave] : dados;
  const lista = Array.isArray(base) ? base : base?.tables;
  if (!Array.isArray(lista)) throw new Error(`"${c.classe ?? c.chave ?? ''}" não tem tabelas`);
  const tab = lista.find((x: any) => x?.caption === c.tabela);
  if (!tab) throw new Error(`tabela "${c.tabela}" não existe (há: ${lista.map((x: any) => x.caption).join(' | ')})`);
  const onde = [c.classe ?? c.chave, c.tabela, c.linha, c.coluna].filter(Boolean).join(' > ');
  if (c.linha === undefined) throw new Error('falta "linha"');
  const i = tab.rows.findIndex((r: string[]) => r[0] === c.linha);
  let atual: unknown;
  let gravar: (v: any) => void;
  let esperado: Tipo;
  if (c.coluna !== undefined) {
    const col = tab.head.indexOf(c.coluna);
    if (col < 0) throw new Error(`coluna "${c.coluna}" não existe (há: ${tab.head.join(' | ')})`);
    if (i < 0) throw new Error(`linha "${c.linha}" não existe (há: ${tab.rows.map((r: string[]) => r[0]).join(' | ')})`);
    atual = tab.rows[i][col];
    gravar = (v) => (tab.rows[i][col] = v);
    esperado = 'texto';
  } else {
    // Sem coluna, `valor` é a linha inteira (inclui linha nova).
    if (!Array.isArray(c.valor) || c.valor.length !== tab.head.length) {
      throw new Error(`"valor" tem que ser a linha inteira, com ${tab.head.length} colunas`);
    }
    atual = i < 0 ? undefined : tab.rows[i];
    gravar = (v) => (i < 0 ? tab.rows.push(v) : (tab.rows[i] = v));
    esperado = { lista: 'texto' };
  }
  if (igual(atual, c.valor)) return [];
  trocar(atual, c, esperado, onde, gravar);
  return [{ onde, antes: atual, depois: c.valor }];
}

/** Registra em NOTAS.md o porquê de uma entrada. */
export function anotar(op: string, onde: string, nota: string): void {
  const [lang, nome] = op.split('/');
  const arq = path.join(TABELAS, lang, 'NOTAS.md');
  let md = fs.existsSync(arq)
    ? fs.readFileSync(arq, 'utf8')
    : `# Notas das tabelas (${lang})\n\nPor que certas entradas são como são. JSON não aceita comentário, então eles ficam aqui.\n`;
  const linha = `- \`${onde}\`: ${nota}\n`;
  if (md.includes(linha)) return;
  const titulo = `\n## ${nome}\n\n`;
  const ini = md.indexOf(titulo);
  if (ini < 0) md += titulo + linha;
  else {
    const fim = md.indexOf('\n\n## ', ini + titulo.length);
    const corte = fim < 0 ? md.length : fim + 1;
    md = md.slice(0, corte) + linha + md.slice(corte);
  }
  fs.writeFileSync(arq, md);
}
