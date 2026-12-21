#!/usr/bin/env bun
/**
 * "apply corrections" da Gramática: aplica um JSON de correções no formato
 * `scriptorium-grammar-fixes/1` (gerado por normalizar-auditoria-gramatica.ts,
 * ou escrito à mão/por IA direto nesse formato).
 *
 *   {
 *     "schema": "scriptorium-grammar-fixes/1",
 *     "lang": "pt",
 *     "aplicar": [
 *       { "op": "pos",   "word": "ainda",    "pos": "ADV" },
 *       { "op": "lemma", "word": "abençoou", "lemma": "abençoar" }
 *     ]
 *   }
 *
 * - op "pos":   grava `'<lang>/<palavra>': '<UD>'` em POS_CORRECTIONS
 *               (src/morphology/resolve.ts) e regenera data/ + bundle (`bun run sync`).
 * - op "lemma": o lema vem do `root` do verbete no bible-data; o script escreve
 *               `<--lemma-out>/correcao-bible-data-<lang>.json` com { palavra: { root } }
 *               para o apply-correcoes do bible-data aplicar (e o build-verb-lemmas
 *               do web regenerar os mapas).
 *
 * Só a lista `aplicar` é usada; `revisar` fica para uma pessoa olhar.
 * Depois de gravar, confere cada POS com `correctedPos()` (o mesmo que o app usa).
 *
 * Uso:
 *   bun run scripts/apply-correcoes-gramatica.ts <arquivo.json|pasta> [...] \
 *     [--lemma-out <pasta>] [--dry-run] [--no-sync] [--force]
 *
 * Uma chave que já existe em POS_CORRECTIONS com outra classe foi curada à mão e
 * não é trocada (vai para "conflito"), a menos que se passe --force.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RESOLVE_PATH = path.join(ROOT, 'src/morphology/resolve.ts');
const UD = new Set(['NOUN', 'VERB', 'ADJ', 'ADV', 'PRON', 'DET', 'ADP', 'CCONJ', 'SCONJ', 'PART', 'NUM', 'INTJ', 'AUX', 'PROPN']);
const MARK = '  // --- apply-correcoes-gramatica (gerado; edite pelo JSON de correções) ---';

type Fix = { op: string; word: string; pos?: string; lemma?: string };
type Lote = { schema?: string; lang?: string; aplicar?: Fix[] };

const args = process.argv.slice(2);
const val = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
const dryRun = args.includes('--dry-run');
const noSync = args.includes('--no-sync');
const force = args.includes('--force');
const conflitos: string[] = [];
const lemmaOut = val('--lemma-out');
const alvos = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--lemma-out');

const files: string[] = [];
for (const a of alvos) {
  if (fs.statSync(a).isDirectory()) {
    for (const f of fs.readdirSync(a)) if (/\.json$/i.test(f)) files.push(path.join(a, f));
  } else files.push(a);
}
if (!files.length) {
  console.error('Informe um ou mais JSONs de correção (scriptorium-grammar-fixes/1).');
  process.exit(2);
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const posAplicar = new Map<string, string>(); // chave -> UD
const lemmas = new Map<string, Record<string, { root: string }>>(); // lang -> entradas
const erros: string[] = [];

for (const file of files.sort()) {
  let lote: Lote;
  try {
    lote = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    erros.push(`${path.basename(file)}: JSON inválido (${(e as Error).message})`);
    continue;
  }
  if (lote.schema !== 'scriptorium-grammar-fixes/1' || !lote.lang || !Array.isArray(lote.aplicar)) {
    erros.push(`${path.basename(file)}: formato não reconhecido (esperado schema scriptorium-grammar-fixes/1 com lang e aplicar[])`);
    continue;
  }
  for (const f of lote.aplicar) {
    const word = String(f.word ?? '').normalize('NFC').trim();
    if (!word) { erros.push(`${lote.lang}: entrada sem word`); continue; }
    if (f.op === 'pos') {
      const tag = String(f.pos ?? '').toUpperCase();
      if (!UD.has(tag)) { erros.push(`${lote.lang}/${word}: POS inválido "${f.pos}"`); continue; }
      // Mesma chave que correctedPos() procura: NFC + apóstrofo reto.
      posAplicar.set(`${lote.lang}/${word.toLowerCase().replace(/[\u2018\u2019\u02BC]/g, "'")}`, tag);
    } else if (f.op === 'lemma') {
      const lemma = String(f.lemma ?? '').normalize('NFC').trim();
      if (!lemma) { erros.push(`${lote.lang}/${word}: lemma vazio`); continue; }
      if (!lemmas.has(lote.lang)) lemmas.set(lote.lang, {});
      lemmas.get(lote.lang)![word] = { root: lemma };
    } else {
      erros.push(`${lote.lang}/${word}: op desconhecida "${f.op}"`);
    }
  }
}

// --- POS_CORRECTIONS ---------------------------------------------------------
let src = fs.readFileSync(RESOLVE_PATH, 'utf8');
const start = src.indexOf('export const POS_CORRECTIONS: Record<string, string> = {');
if (start < 0) throw new Error('POS_CORRECTIONS não encontrado em resolve.ts');
const close = src.indexOf('\n};', start);
let corpo = src.slice(start, close);
let novas = 0, mudadas = 0, iguais = 0;
const linhasNovas: string[] = [];
for (const [key, tag] of [...posAplicar].sort(([a], [b]) => a.localeCompare(b))) {
  const re = new RegExp(`(['"])${esc(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\1:\\s*['"]([A-Z]+)['"],?`);
  const m = corpo.match(re);
  if (m) {
    if (m[2] === tag) { iguais++; continue; }
    // Entrada que já existia foi curada à mão: não sobrescrever sem --force.
    if (!force) {
      conflitos.push(`${key}: já é ${m[2]} em POS_CORRECTIONS, o lote pede ${tag} (mantido; use --force)`);
      continue;
    }
    corpo = corpo.replace(re, `'${esc(key)}': '${tag}',`);
    mudadas++;
    console.log(`[pos] ${key}: ${m[2]} -> ${tag}`);
  } else {
    linhasNovas.push(`  '${esc(key)}': '${tag}',`);
    novas++;
  }
}
if (linhasNovas.length) {
  if (!corpo.includes(MARK)) corpo += `\n${MARK}`;
  corpo += `\n${linhasNovas.join('\n')}`;
}
console.log(`POS_CORRECTIONS: ${novas} novas, ${mudadas} alteradas, ${iguais} já estavam iguais, ${conflitos.length} em conflito.`);
for (const c of conflitos) console.log(`  conflito: ${c}`);
for (const c of conflitos) posAplicar.delete(c.split(':')[0]);

// --- lemas -> arquivos para o apply-correcoes do bible-data -------------------
let totalLemas = 0;
for (const [lang, entradas] of lemmas) {
  totalLemas += Object.keys(entradas).length;
  if (lemmaOut && !dryRun) {
    fs.mkdirSync(lemmaOut, { recursive: true });
    fs.writeFileSync(path.join(lemmaOut, `correcao-bible-data-${lang}.json`), `${JSON.stringify(entradas, null, 2)}\n`);
  }
}
console.log(
  `Lemas: ${totalLemas} em ${lemmas.size} idioma(s)` +
    (lemmaOut ? (dryRun ? ' (dry-run: nada gravado)' : ` -> ${lemmaOut}/correcao-bible-data-<lang>.json`) : ' (use --lemma-out para gravar)'),
);

if (erros.length) {
  console.error(`\n${erros.length} entrada(s) ignorada(s):`);
  for (const e of erros.slice(0, 30)) console.error(`  - ${e}`);
}

if (dryRun) {
  console.log('\n--dry-run: resolve.ts não foi alterado.');
  process.exit(erros.length ? 1 : 0);
}

src = src.slice(0, start) + corpo + src.slice(close);
fs.writeFileSync(RESOLVE_PATH, src, 'utf8');

// --- conferência: o mesmo correctedPos() que o app usa ------------------------
const { correctedPos } = await import(`${RESOLVE_PATH}?t=${Date.now()}`);
let falhas = 0;
for (const [key, tag] of posAplicar) {
  const [lang, ...w] = key.split('/');
  const got = correctedPos(lang, w.join('/'));
  if (got !== tag) {
    falhas++;
    console.error(`  conferência falhou: ${key} esperado ${tag}, veio ${got}`);
  }
}
console.log(`Conferência: ${posAplicar.size - falhas}/${posAplicar.size} POS respondem como esperado.`);

if (!noSync) {
  console.log('\nRegenerando data/ e bundle (bun run sync)...');
  execSync('bun run sync', { cwd: ROOT, stdio: 'inherit' });
}
process.exit(falhas ? 1 : 0);
