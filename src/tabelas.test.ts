import { describe, expect, it } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { formatarTabela } from '../scripts/lib/formatar-tabela';
import { caminhoDe, Conflito, corrigir, erroDeTipo, lerIndice, lerTabela, RAIZ, TABELAS, type Tipo } from '../scripts/lib/tabelas';

const indice = lerIndice();
const ops = Object.keys(indice);

describe('tabelas/', () => {
  it('todo arquivo está no índice e todo item do índice tem arquivo', () => {
    const arquivos = fs
      .readdirSync(TABELAS, { recursive: true })
      .map(String)
      .filter((f) => f.endsWith('.json') && f !== 'indice.json')
      .map((f) => f.replace(/\.json$/, ''));
    expect(arquivos.sort()).toEqual([...ops].sort());
  });

  it('todo valor tem o tipo que a engine espera', () => {
    expect(ops.map((op) => erroDeTipo(lerTabela(op), indice[op].tipo, op)).filter(Boolean)).toEqual([]);
  });

  it('todo arquivo está na formatação do comando (diff só mostra a correção)', () => {
    const fora = ops.filter((op) => fs.readFileSync(caminhoDe(op), 'utf8') !== `${formatarTabela(lerTabela(op))}\n`);
    expect(fora).toEqual([]);
  });

  it('toda tabela é importada pela engine indicada no índice', () => {
    const fora = ops.filter((op) => {
      const arq = path.join(RAIZ, 'src/morphology', indice[op].origem.split(':')[0]);
      return !fs.readFileSync(arq, 'utf8').includes(`tabelas/${op}.json`);
    });
    expect(fora).toEqual([]);
  });
});

describe('corrigir()', () => {
  const mapa: Tipo = { mapa: { campos: { pres: { lista: 'texto' }, part: 'texto', 'ger?': 'texto' } } };
  const dados = () => ({ poder: { pres: ['posso', 'podes'], part: 'podido' } }) as any;

  it('troca um campo e uma posição de lista', () => {
    const d = dados();
    corrigir(d, mapa, { op: 'x', chave: 'poder', campo: 'ger', valor: 'podendo' });
    corrigir(d, mapa, { op: 'x', chave: 'poder', campo: ['pres', 1], antes: 'podes', valor: 'PODES' });
    expect(d.poder).toEqual({ pres: ['posso', 'PODES'], part: 'podido', ger: 'podendo' });
  });

  it('devolve lista vazia se já está assim, mesmo com "antes" antigo', () => {
    expect(corrigir(dados(), mapa, { op: 'x', chave: 'poder', campo: 'part', antes: 'velho', valor: 'podido' })).toEqual([]);
  });

  it('"antes" diferente é conflito; campo ou tipo errado é erro', () => {
    expect(() => corrigir(dados(), mapa, { op: 'x', chave: 'poder', campo: 'part', antes: 'a', valor: 'b' })).toThrow(Conflito);
    expect(() => corrigir(dados(), mapa, { op: 'x', chave: 'poder', campo: 'prt', valor: 'b' })).toThrow('desconhecido');
    expect(() => corrigir(dados(), mapa, { op: 'x', chave: 'ir', valor: { part: 'ido' } })).toThrow('falta o campo "pres"');
  });

  it('sufixo novo entra antes dos mais curtos quando a lista é por tamanho', () => {
    const l = ['nyalah', 'lah', 'ku'];
    corrigir(l, { lista: 'texto' }, { op: 'x', adicionar: ['nyaku'] });
    expect(l).toEqual(['nyalah', 'nyaku', 'lah', 'ku']);
  });

  it('corrige célula e inclui linha num paradigma', () => {
    const t = { article: [{ caption: 'Artigos', head: ['g', 'def'], rows: [['m', 'o']] }] };
    const tipo: Tipo = { mapa: { lista: { campos: { caption: 'texto', head: { lista: 'texto' }, rows: { lista: { lista: 'texto' } } } } } };
    corrigir(t, tipo, { op: 'x', classe: 'article', tabela: 'Artigos', linha: 'm', coluna: 'def', antes: 'o', valor: 'O' });
    corrigir(t, tipo, { op: 'x', classe: 'article', tabela: 'Artigos', linha: 'f', valor: ['f', 'a'] });
    expect(t.article[0].rows).toEqual([['m', 'O'], ['f', 'a']]);
  });
});
