#!/usr/bin/env bun
/**
 * Quick-fix CLI para correções gramaticais e lexicais do Scriptorium.
 *
 * Exemplos:
 *   bun run quick-fix --pos en/there=ADV
 *   bun run quick-fix --gloss "en/wise=sábio|wise"
 *   bun run quick-fix --translit "ar/كلمة=kalimatun"
 *   bun run quick-fix --dict fr/1/créa --en "created; made" --pt "criou" --root créer --pos VERB
 *   bun run quick-fix --audit-leaks
 *   bun run quick-fix --build
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORKSPACE = path.resolve(ROOT, '..');
const RESOLVE_PATH = path.join(ROOT, 'src/morphology/resolve.ts');
const CURATED_PATH = path.join(ROOT, 'data/curated-glosses.json');
const GLOSS_TABLE_PATH = path.join(ROOT, 'src/morphology/gloss/glossTable.ts');
const DICT_ROOT = path.join(WORKSPACE, 'bible-reader-web/public/data/dict');

const VALID_UD_TAGS = new Set([
  'NOUN',
  'VERB',
  'ADJ',
  'ADV',
  'PRON',
  'DET',
  'ADP',
  'CCONJ',
  'SCONJ',
  'PART',
  'NUM',
  'INTJ',
  'AUX',
  'PROPN',
]);

function escapeSingleQuoted(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitLangWord(spec: string): [string, string] {
  const slash = spec.indexOf('/');
  if (slash <= 0 || slash === spec.length - 1) {
    throw new Error(`Formato esperado <lang>/<word>, recebido: ${spec}`);
  }
  return [spec.slice(0, slash), spec.slice(slash + 1)];
}

/** Atualiza ou insere uma entrada em POS_CORRECTIONS no resolve.ts. */
function applyPosFix(expr: string): void {
  const eq = expr.indexOf('=');
  if (eq <= 0) throw new Error(`Use --pos <lang/word>=<UD_TAG> (ex: en/there=ADV). Recebido: ${expr}`);
  const key = expr.slice(0, eq).trim();
  const tag = expr.slice(eq + 1).trim().toUpperCase();
  splitLangWord(key);
  if (!VALID_UD_TAGS.has(tag)) {
    throw new Error(`Tag UD inválida "${tag}". Válidas: ${[...VALID_UD_TAGS].join(', ')}`);
  }

  let src = fs.readFileSync(RESOLVE_PATH, 'utf8');
  const escapedKey = escapeSingleQuoted(key);
  const existingRe = new RegExp(`(['"])${escapeRegex(escapedKey)}\\1:\\s*['"][A-Z]+['"],?`);

  if (existingRe.test(src)) {
    src = src.replace(existingRe, `'${escapedKey}': '${tag}',`);
    console.log(`[pos] atualizado ${key} -> ${tag} em resolve.ts`);
  } else {
    const marker = 'export const POS_CORRECTIONS: Record<string, string> = {';
    const start = src.indexOf(marker);
    if (start < 0) throw new Error('POS_CORRECTIONS não encontrado em resolve.ts');
    const close = src.indexOf('\n};', start);
    if (close < 0) throw new Error('Fechamento de POS_CORRECTIONS não encontrado em resolve.ts');
    const insertion = `\n  '${escapedKey}': '${tag}',`;
    src = src.slice(0, close) + insertion + src.slice(close);
    console.log(`[pos] inserido ${key} -> ${tag} em resolve.ts`);
  }

  fs.writeFileSync(RESOLVE_PATH, src, 'utf8');
}

/** Atualiza data/curated-glosses.json (staticGloss) e glossTable.ts. */
function applyGlossFix(expr: string): void {
  const eq = expr.indexOf('=');
  if (eq <= 0) throw new Error(`Use --gloss "<lang/word>=<pt>|<en>[|<es>|<id>]". Recebido: ${expr}`);
  const key = expr.slice(0, eq).trim();
  const [lang, word] = splitLangWord(key);
  const parts = expr.slice(eq + 1).split('|').map((p) => p.trim());
  const [pt, en, es, id] = parts;
  if (!pt || !en) {
    throw new Error(`--gloss requer ao menos pt|en. Recebido: ${expr}`);
  }

  const curated = JSON.parse(fs.readFileSync(CURATED_PATH, 'utf8'));
  curated.staticGloss[lang] ??= {};
  const nextEntry: Record<string, string> = {
    ...(curated.staticGloss[lang][word] ?? {}),
    pt,
    en,
  };
  if (es) nextEntry.es = es;
  if (id) nextEntry.id = id;
  curated.staticGloss[lang][word] = nextEntry;
  fs.writeFileSync(CURATED_PATH, JSON.stringify(curated, null, 2) + '\n', 'utf8');
  console.log(`[gloss] curated-glosses.json: ${lang}/${word} -> pt="${pt}" | en="${en}"`);

  let gt = fs.readFileSync(GLOSS_TABLE_PATH, 'utf8');
  const escapedWord = escapeSingleQuoted(word);
  const blockStartRe = new RegExp(`(^|\\n)(\\s{2}${escapeRegex(lang)}:\\s*\\{)`, 'm');
  const match = blockStartRe.exec(gt);
  if (!match) {
    console.log(`[gloss] aviso: bloco "${lang}:" não encontrado em glossTable.ts; atualizado apenas curated-glosses.json`);
    return;
  }

  const blockStart = match.index + match[1].length + match[2].length;
  const blockEnd = gt.indexOf('\n  },', blockStart);
  if (blockEnd < 0) throw new Error(`Fim do bloco ${lang} não encontrado em glossTable.ts`);

  const entryStr = `{ pt: '${escapeSingleQuoted(pt)}', en: '${escapeSingleQuoted(en)}' }`;
  const blockBody = gt.slice(blockStart, blockEnd);
  const wordKeyRe = new RegExp(`(['"]?)${escapeRegex(escapedWord)}\\1:\\s*\\{[^}]*\\},?`);
  const formattedKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(word) ? word : `'${escapedWord}'`;

  let nextBody: string;
  if (wordKeyRe.test(blockBody)) {
    nextBody = blockBody.replace(wordKeyRe, `${formattedKey}: ${entryStr},`);
  } else {
    nextBody = `${blockBody}\n    ${formattedKey}: ${entryStr},`;
  }
  gt = gt.slice(0, blockStart) + nextBody + gt.slice(blockEnd);
  fs.writeFileSync(GLOSS_TABLE_PATH, gt, 'utf8');
  console.log(`[gloss] glossTable.ts: ${lang}/${word} atualizado`);
}

/** Atualiza staticTranslit[lang][word] em data/curated-glosses.json. */
function applyTranslitFix(expr: string): void {
  const eq = expr.indexOf('=');
  if (eq <= 0) throw new Error(`Use --translit "<lang/word>=<translit>". Recebido: ${expr}`);
  const [lang, word] = splitLangWord(expr.slice(0, eq).trim());
  const val = expr.slice(eq + 1).trim();
  if (!val) throw new Error('Valor de transliteração vazio.');

  const curated = JSON.parse(fs.readFileSync(CURATED_PATH, 'utf8'));
  curated.staticTranslit ??= {};
  curated.staticTranslit[lang] ??= {};
  curated.staticTranslit[lang][word] = val;
  fs.writeFileSync(CURATED_PATH, JSON.stringify(curated, null, 2) + '\n', 'utf8');
  console.log(`[translit] curated-glosses.json: ${lang}/${word} -> "${val}"`);
}

/** Atualiza um verbete em bible-reader-web/public/data/dict/<lang>/<book>.json. */
function applyDictFix(
  spec: string,
  fields: Record<string, string | undefined>,
): void {
  const parts = spec.split('/');
  if (parts.length !== 3) {
    throw new Error(`Use --dict <lang>/<book>/<word> (ex: fr/1/créa). Recebido: ${spec}`);
  }
  const [lang, bookRaw, word] = parts;
  const bookFile = bookRaw.endsWith('.json') ? bookRaw : `${bookRaw}.json`;
  const dictPath = path.join(DICT_ROOT, lang, bookFile);
  if (!fs.existsSync(dictPath)) {
    throw new Error(`Arquivo de dicionário não encontrado: ${dictPath}`);
  }

  const rawText = fs.readFileSync(dictPath, 'utf8');
  const indent = rawText.includes('\n  ') ? 2 : 0;
  const data = JSON.parse(rawText) as Record<string, Record<string, unknown>>;
  if (!data[word]) {
    throw new Error(`Verbete "${word}" não encontrado em ${dictPath}`);
  }

  for (const [k, v] of Object.entries(fields)) {
    if (v !== undefined) data[word][k] = v;
  }

  const out = indent ? JSON.stringify(data, null, indent) + '\n' : JSON.stringify(data);
  fs.writeFileSync(dictPath, out, 'utf8');
  console.log(`[dict] ${lang}/${bookFile}["${word}"] atualizado: ${JSON.stringify(data[word])}`);
}

/** Procura vazamento de português em campos `.en` dos dicionários e curadorias. */
function auditLeaks(): number {
  const ptLeakRe =
    /(;\s*para\s+|\bele\b|\bsubstantivo\b|\badvérbio\b|\bpronome\b|\bconjunção\b|\bpreposição\b|\bpartícula\b|\bcriou\b|\bamou\b|\bhaja\b|\bnao\b|\bnão\b|article\s*\+\s*noun\s+fs)/i;
  let hits = 0;

  if (fs.existsSync(CURATED_PATH)) {
    const curated = JSON.parse(fs.readFileSync(CURATED_PATH, 'utf8'));
    for (const [lang, entries] of Object.entries<Record<string, { en?: string }>>(curated.staticGloss ?? {})) {
      for (const [w, g] of Object.entries(entries)) {
        if (g.en && ptLeakRe.test(g.en)) {
          console.log(`[LEAK curated] ${lang}/${w}: en="${g.en}"`);
          hits++;
        }
      }
    }
  }

  if (fs.existsSync(DICT_ROOT)) {
    for (const lang of fs.readdirSync(DICT_ROOT).sort()) {
      const langDir = path.join(DICT_ROOT, lang);
      if (!fs.statSync(langDir).isDirectory()) continue;
      for (const file of fs.readdirSync(langDir).sort()) {
        if (!file.endsWith('.json')) continue;
        const raw = fs.readFileSync(path.join(langDir, file), 'utf8');
        let parsed: Record<string, Record<string, unknown>>;
        try {
          parsed = JSON.parse(raw);
        } catch {
          continue;
        }
        for (const [w, entry] of Object.entries(parsed)) {
          if (!entry || typeof entry !== 'object') continue;
          const defVal = typeof entry.en === 'string' ? entry.en : typeof entry.def === 'string' ? entry.def : '';
          if (defVal && ptLeakRe.test(defVal)) {
            console.log(`[LEAK dict] ${lang}/${file} -> "${w}": "${defVal}"`);
            hits++;
          }
        }
      }
    }
  }

  console.log(`\n[audit-leaks] Total de suspeitas encontradas: ${hits}`);
  return hits;
}

function runBuildPipeline(): void {
  const cmds = [
    'bun run export:data',
    'bun run scripts/build-curated-glosses.ts',
    'bun run build:bundle',
    'bun run check:bundle',
    'bun run typecheck',
    'bun test',
  ];
  for (const cmd of cmds) {
    console.log(`\n$ ${cmd}`);
    execSync(cmd, { cwd: ROOT, stdio: 'inherit' });
  }
}

function printHelp(): void {
  console.log(`Uso: bun run quick-fix [opções]

Opções:
  --pos <lang/word=TAG>       Define tag UD em src/morphology/resolve.ts (ex: en/there=ADV)
  --gloss <lang/word=pt|en>   Atualiza staticGloss (curated-glosses.json) e glossTable.ts
  --translit <lang/word=val>  Atualiza staticTranslit em data/curated-glosses.json
  --dict <lang/book/word>     Edita entrada em bible-reader-web/public/data/dict/
    --en <val> --pt <val> --es <val> --id <val> --root <val> --pos <val> --translit <val>
  --audit-leaks               Lista suspeitas de PT ou tags morfológicas em campos .en
  --build                     Roda export:data, build-curated-glosses, bundle, check, typecheck e test
  --help                      Exibe esta ajuda`);
}

function main(): void {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes('--help') || argv.includes('-h')) {
    printHelp();
    return;
  }

  const posFixes: string[] = [];
  const glossFixes: string[] = [];
  const translitFixes: string[] = [];
  let dictTarget: string | undefined;
  const dictFields: Record<string, string | undefined> = {};
  let shouldAudit = false;
  let shouldBuild = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Falta argumento após ${arg}`);
      return argv[++i];
    };
    switch (arg) {
      case '--pos':
        if (dictTarget && !argv[i + 1]?.includes('=')) {
          dictFields.pos = next();
        } else {
          posFixes.push(next());
        }
        break;
      case '--gloss':
        glossFixes.push(next());
        break;
      case '--translit':
        if (dictTarget && !argv[i + 1]?.includes('=')) {
          dictFields.translit = next();
        } else {
          translitFixes.push(next());
        }
        break;
      case '--dict':
        dictTarget = next();
        break;
      case '--en':
        dictFields.en = next();
        break;
      case '--pt':
        dictFields.pt = next();
        break;
      case '--es':
        dictFields.es = next();
        break;
      case '--id':
        dictFields.id = next();
        break;
      case '--root':
        dictFields.root = next();
        break;
      case '--audit-leaks':
        shouldAudit = true;
        break;
      case '--build':
        shouldBuild = true;
        break;
      default:
        throw new Error(`Flag desconhecida: ${arg}`);
    }
  }

  for (const p of posFixes) applyPosFix(p);
  for (const g of glossFixes) applyGlossFix(g);
  for (const t of translitFixes) applyTranslitFix(t);
  if (dictTarget) applyDictFix(dictTarget, dictFields);
  if (shouldAudit) auditLeaks();
  if (shouldBuild) runBuildPipeline();
}

main();
