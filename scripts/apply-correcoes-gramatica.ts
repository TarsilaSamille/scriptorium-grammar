#!/usr/bin/env bun
/**
 * Aplica de uma vez os JSONs de correção da gramática (pasta correcoes-gramatica
 * do Drive) em `tabelas/`. Formato: docs/FORMATO-CORRECOES-GRAMATICA.md.
 *
 *   bun run apply-correcoes-gramatica <arquivo.json|pasta> [...]
 *     --dry-run            só mostra o antes e o depois
 *     --no-publish         grava e testa, mas não publica nem esvazia os JSONs
 *     --so-publicar        sem JSONs: publica o que já está na main (ou termina
 *                          uma publicação que parou no meio)
 *     --sem-apps           publica a gramática, mas deixa web e mobile para o
 *                          apply-correcoes do dicionário levar num envio só
 *     --dicionario <pasta> onde gravar as correções de POS/lema, que são do
 *                          dicionário (padrão: correcoes-dicionario ao lado do 1º alvo)
 *     --dict <pasta>       bible-data/dict, para achar os livros de cada palavra
 *     --sem-testes         não roda `bun test` no fim (só com --no-publish)
 *
 * Grava em tabelas/, regenera data/ e o bundle, testa e publica: main, tag e
 * release da gramática e os submódulos do web e do mobile (lib/publicar.ts).
 * Com correção recusada, em conflito ou teste falhando, nada é publicado.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';
import { impedimento, prepararVersao, publicar } from './lib/publicar';
import { anotar, Conflito, corrigir, erroDeTipo, gravarTabela, lerIndice, lerTabela, RAIZ, type Correcao } from './lib/tabelas';

const UD = new Set(['NOUN', 'VERB', 'ADJ', 'ADV', 'PRON', 'DET', 'ADP', 'CCONJ', 'SCONJ', 'PART', 'NUM', 'INTJ', 'AUX', 'PROPN']);
const ESQUEMAS = ['scriptorium-grammar-fixes/1', 'scriptorium-grammar-fixes/2'];

const args = process.argv.slice(2);
const comValor = ['--dicionario', '--dict'];
const opcao = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
const dryRun = args.includes('--dry-run');
const soPublicar = args.includes('--so-publicar');
const semPublicar = dryRun || args.includes('--no-publish');
const alvos = args.filter((a, i) => !a.startsWith('--') && !comValor.includes(args[i - 1]));
const conhecidas = new Set(['--dry-run', '--no-publish', '--so-publicar', '--sem-apps', '--sem-testes', ...comValor]);
const estranha = args.find((a) => a.startsWith('--') && !conhecidas.has(a));
if (estranha) sair(`Opção desconhecida: ${estranha}`);

function sair(msg: string): never {
  console.error(msg);
  process.exit(2);
}

const arquivos: string[] = [];
for (const a of alvos) {
  if (!fs.existsSync(a)) sair(`Não existe: ${a}`);
  if (fs.statSync(a).isDirectory()) {
    for (const f of fs.readdirSync(a).sort()) if (/\.json$/i.test(f) && !/^EXEMPLO/i.test(f)) arquivos.push(path.join(a, f));
  } else arquivos.push(a);
}
if (soPublicar ? arquivos.length : !arquivos.length) {
  sair(soPublicar ? '--so-publicar não recebe JSONs.' : 'Informe um ou mais JSONs de correção, ou a pasta deles.');
}
if (args.includes('--sem-testes') && !semPublicar) sair('--sem-testes só vale com --no-publish: não publico sem testar.');
if (!semPublicar) {
  const motivo = impedimento();
  if (motivo === 'ATUALIZADO') {
    // As tabelas e este programa mudaram em disco: recomeça com a versão nova.
    const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit' });
    process.exit(r.status ?? 1);
  }
  if (motivo) sair(`Não dá para publicar: ${motivo}\nNada foi gravado. Use --no-publish para só aplicar aqui.`);
}

const indice = lerIndice();
const tabelas = new Map<string, any>();
const mudadas = new Set<string>();
const erros: string[] = [];
const conflitos: string[] = [];
const notas: Array<[string, string, string]> = [];
const testar = new Map<string, Set<string>>();
const dicionario = new Map<string, Record<string, Record<string, unknown>>>();
const cacheLivros = new Map<string, Map<string, number[]>>();
let iguais = 0;
let feitas = 0;

const curto = (v: unknown) => {
  const s = v === undefined ? '(não existia)' : typeof v === 'string' ? v : JSON.stringify(v);
  return s.length > 160 ? `${s.slice(0, 157)}...` : s;
};

for (const arq of arquivos) {
  const nome = path.basename(arq);
  let lote: any;
  try {
    lote = JSON.parse(fs.readFileSync(arq, 'utf8'));
  } catch (e) {
    erros.push(`${nome}: JSON inválido (${(e as Error).message})`);
    continue;
  }
  if (!ESQUEMAS.includes(lote.schema) || typeof lote.lang !== 'string' || !Array.isArray(lote.aplicar)) {
    erros.push(`${nome}: formato não reconhecido (precisa de schema "${ESQUEMAS[1]}", lang e aplicar[])`);
    continue;
  }
  console.log(`\n${nome} (${lote.aplicar.length} correções)`);
  lote.aplicar.forEach((c: Correcao & Record<string, any>, i: number) => {
    const rotulo = `${nome} #${i + 1} ${c?.op ?? '?'} ${c?.chave ?? c?.word ?? c?.classe ?? ''}`.trim();
    if (c?.op === 'pos' || c?.op === 'lemma') return paraDicionario(lote.lang, c, rotulo);
    const op = String(c?.op ?? '').includes('/') ? c.op : `${lote.lang}/${c?.op}`;
    if (!Object.hasOwn(indice, op)) {
      erros.push(`${rotulo}: a tabela ${op} não existe (veja tabelas/indice.json)`);
      return;
    }
    if (op.endsWith('/classes-corrigidas') && !c.remover) {
      erros.push(`${rotulo}: classe da palavra se corrige no dicionário (use op "pos")`);
      return;
    }
    if (!tabelas.has(op)) tabelas.set(op, lerTabela(op));
    try {
      // Trabalha numa cópia: uma correção recusada no meio não deixa resto.
      const copia = structuredClone(tabelas.get(op));
      const mud = corrigir(copia, indice[op].tipo, c);
      if (!mud.length) {
        iguais++;
        return;
      }
      const erro = erroDeTipo(copia, indice[op].tipo, op);
      if (erro) throw new Error(erro);
      tabelas.set(op, copia);
      mudadas.add(op);
      feitas++;
      for (const m of mud) console.log(`  ${op} ${m.onde}: ${curto(m.antes)} -> ${m.depois === undefined ? '(removido)' : curto(m.depois)}`);
      if (c.nota) notas.push([op, String(c.chave ?? c.classe ?? (c.adicionar ?? c.remover ?? []).join(', ')), c.nota]);
      for (const p of c.testar ?? []) {
        if (!testar.has(lote.lang)) testar.set(lote.lang, new Set());
        testar.get(lote.lang)!.add(p);
      }
    } catch (e) {
      (e instanceof Conflito ? conflitos : erros).push(`${rotulo}: ${(e as Error).message}`);
    }
  });
}

function paraDicionario(lang: string, c: Record<string, any>, rotulo: string): void {
  const palavra = String(c.word ?? c.chave ?? '').normalize('NFC').trim();
  const valor = String((c.op === 'pos' ? c.pos : c.lemma) ?? c.valor ?? '').normalize('NFC').trim();
  if (!palavra || !valor) return void erros.push(`${rotulo}: falta a palavra ou o valor`);
  if (c.op === 'pos' && !valor.split(/[+/]/).every((t) => UD.has(t))) return void erros.push(`${rotulo}: POS inválido "${valor}"`);
  const livros = c.livros ?? livrosDe(lang, palavra);
  if (!livros?.length) {
    return void erros.push(`${rotulo}: não achei em que livros a palavra aparece (informe "livros" ou --dict)`);
  }
  if (!dicionario.has(lang)) dicionario.set(lang, {});
  const d = dicionario.get(lang)!;
  d[palavra] = { ...(d[palavra] ?? {}), [c.op === 'pos' ? 'pos' : 'root']: valor, livros };
}

function livrosDe(lang: string, palavra: string): number[] | undefined {
  if (!cacheLivros.has(lang)) {
    const m = new Map<string, number[]>();
    const dir = [opcao('--dict'), path.join(RAIZ, '../scriptorium/public/data/dict'), path.join(RAIZ, '../bible-data/dict')]
      .filter((d): d is string => !!d)
      .map((d) => path.join(d, lang))
      .find((d) => fs.existsSync(d));
    for (const f of dir ? fs.readdirSync(dir) : []) {
      const n = f.match(/^(\d+)\.json$/)?.[1];
      if (!n || +n > 66) continue;
      for (const k of Object.keys(JSON.parse(fs.readFileSync(path.join(dir!, f), 'utf8')))) {
        const nk = k.normalize('NFC');
        if (m.has(nk)) m.get(nk)!.push(+n);
        else m.set(nk, [+n]);
      }
    }
    cacheLivros.set(lang, m);
  }
  return cacheLivros.get(lang)!.get(palavra)?.sort((a, b) => a - b);
}

// --- resumo ------------------------------------------------------------------
console.log(`\n${feitas} aplicadas, ${iguais} já estavam assim, ${conflitos.length} em conflito, ${erros.length} recusadas.`);
for (const c of conflitos) console.log(`  conflito  ${c}`);
for (const e of erros) console.error(`  recusada  ${e}`);
const nDic = [...dicionario.values()].reduce((n, d) => n + Object.keys(d).length, 0);
const saidaDic = opcao('--dicionario') ?? path.join(path.dirname(path.resolve(alvos[0] ?? '.')), 'correcoes-dicionario');
if (nDic) console.log(`${nDic} de classe/lema são do dicionário -> ${saidaDic}${dryRun ? ' (não gravado)' : ''}`);

if (dryRun) {
  console.log('\n--dry-run: nada foi gravado.');
  process.exit(erros.length || conflitos.length ? 1 : 0);
}

for (const [lang, novas] of dicionario) {
  fs.mkdirSync(saidaDic, { recursive: true });
  const arq = path.join(saidaDic, `correcao-bible-data-${lang}.json`);
  const atual = fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, 'utf8')) : {};
  for (const [p, v] of Object.entries(novas)) atual[p] = { ...(atual[p] ?? {}), ...v };
  fs.writeFileSync(arq, `${JSON.stringify(atual, null, 2)}\n`);
}

let falhou = erros.length + conflitos.length > 0;
const antes = mudadas.size ? consultar() : {};
for (const op of mudadas) gravarTabela(op, tabelas.get(op));
for (const [op, onde, nota] of notas) anotar(op, onde, nota);
if (mudadas.size) console.log(`\nGravado em ${mudadas.size} tabela(s). Regenerando data/ e bundle...`);
const vaiPublicar = !semPublicar && !falhou;
const tag = vaiPublicar ? prepararVersao() : '';
if (mudadas.size || vaiPublicar) {
  if (!rodar(['run', 'sync'])) falhou = true;
  for (const [k, v] of Object.entries(consultar())) if (mudadas.size) console.log(`\n${k}\n  antes:  ${antes[k]}\n  depois: ${v}`);
  if (!args.includes('--sem-testes')) {
    if (mudadas.size && !rodar(['test', '--update-snapshots', 'src/morphology/enginesGolden.test.ts'])) falhou = true;
    if (!falhou && !(rodar(['run', 'typecheck']) && rodar(['test']))) {
      falhou = true;
      console.error('\nOs testes falharam. Para desfazer: git checkout -- tabelas data dist package.json src/morphology/__snapshots__');
    }
  }
}
if (falhou) {
  if (!semPublicar) console.error('\nNADA FOI PUBLICADO: resolva o que foi recusado ou falhou acima e rode de novo.');
  process.exit(1);
}
if (!vaiPublicar) {
  console.log('\n--no-publish: aplicado só nesta pasta. Nada foi publicado e os JSONs não foram esvaziados.');
  process.exit(0);
}

console.log(`\n=== PUBLICANDO ${tag} ===`);
const falhas = publicar(tag, [...new Set([...mudadas].map((op) => op.split('/')[0]))].join(', '), args.includes('--sem-apps'));
if (falhas.length) {
  console.error(`\n=== FALHAS NA PUBLICAÇÃO ===\n${falhas.map((f) => `- ${f}`).join('\n')}`);
  console.error('Os JSONs NÃO foram esvaziados. Para continuar de onde parou, rode o mesmo comando de novo.');
  process.exit(1);
}
for (const arq of arquivos) {
  const lote = JSON.parse(fs.readFileSync(arq, 'utf8'));
  fs.writeFileSync(arq, `${JSON.stringify({ ...lote, aplicar: [] }, null, 2)}\n`);
  console.log(`${path.basename(arq)} -> esvaziado`);
}
if (nDic) console.log(`\nFalta publicar ${nDic} correção(ões) do dicionário: estão em ${saidaDic}; use mise run apply-correcoes.`);
console.log(`\n=== CONCLUÍDO COM SUCESSO: gramática ${tag} ===`);
process.exit(0);

function rodar(a: string[]): boolean {
  const r = spawnSync(process.execPath, a, { cwd: RAIZ, encoding: 'utf8' });
  if (r.status !== 0) console.error(`${r.stdout}\n${r.stderr}`.slice(-6000));
  else console.log(`bun ${a.join(' ')}: ok`);
  return r.status === 0;
}

/** O que o motor responde hoje para as palavras do campo "testar". */
function consultar(): Record<string, string> {
  const res: Record<string, string> = {};
  if (!testar.size) return res;
  const sb: any = {};
  runInNewContext(fs.readFileSync(path.join(RAIZ, 'dist/grammar-engine.bundle.js'), 'utf8'), sb);
  for (const [lang, palavras] of testar) {
    const vl = path.join(RAIZ, `data/verb-lemmas/${lang}.json`);
    if (fs.existsSync(vl)) sb.ScriptoriumGrammar.installVerbLemmas(JSON.stringify({ [lang]: JSON.parse(fs.readFileSync(vl, 'utf8')) }));
    for (const p of palavras) {
      const a = JSON.parse(sb.ScriptoriumGrammar.analyze(lang, p, '{}') || 'null');
      const t = a?.tables?.[0];
      res[`${lang}/${p}`] = a ? `${a.lemma} · ${a.kindLabel}${t ? ` · ${t.caption}: ${t.rows.map((r: string[]) => r.join(' ')).join(' / ')}` : ''}`.slice(0, 220) : '(sem análise)';
    }
  }
  return res;
}
