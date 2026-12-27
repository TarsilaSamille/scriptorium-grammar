// Fonte única versionada das glosas "de segurança" e dos compostos CUV.
//
//   bun scripts/build-curated-glosses.ts --bootstrap [--force]
//     Migração ÚNICA: lê as fontes legadas (web staticGlosses.ts/cjkSegment.ts
//     e mobile GrammarGloss.kt/VerseTextTokenizer.kt), faz a união
//     determinística e grava data/curated-glosses.json (schemaVersion 1).
//     Depois da migração as fontes legadas viram loaders; use apenas o modo
//     padrão abaixo. --force substitui o JSON canônico existente.
//
//   bun scripts/build-curated-glosses.ts
//     Valida o JSON canônico e regenera a cópia estática consumida pelo web
//     (bible-reader-web/src/lib/dictionary/curated-glosses.generated.json).
//     O mobile lê o JSON canônico direto em scripts/gen_grammar_data.py.

import fsSync from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// typescript 7 (nativo) não expõe mais a API do compilador em JS; a 5.9 entra só para ler AST.
import ts from 'typescript-api';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIBLINGS = path.resolve(ROOT, '..');
// Quando este script roda dentro do submódulo grammar-core (bible-reader-web),
// o irmão de ROOT é o próprio web — não um diretório bible-reader-web aninhado.
const WEB_CANDIDATES = [
  path.join(SIBLINGS, 'bible-reader-web'),
  path.resolve(ROOT, '..'),
];
const WEB =
  WEB_CANDIDATES.find((dir) => fsSync.existsSync(path.join(dir, 'src/lib/dictionary'))) ??
  WEB_CANDIDATES[0];
const MOBILE = path.join(SIBLINGS, 'bible-app-mobile');
const CANONICAL = path.join(ROOT, 'data/curated-glosses.json');
const WEB_GENERATED = path.join(WEB, 'src/lib/dictionary/curated-glosses.generated.json');

const SCHEMA_VERSION = 1;
const mergeNotes: string[] = [];

type Gloss = { pt: string; en: string; es?: string; id?: string };
type StaticGlosses = Record<string, Record<string, Gloss>>;
type PriorityEntry = { pt: string; en: string };
type MobilePriority = Record<string, Record<string, PriorityEntry>>;
type CuratedEntries = Record<string, Array<{ lemma: string; translit: string; word: string }>>;

interface CuratedData {
  schemaVersion: number;
  staticGloss: StaticGlosses;
  priorityKeys: string[];
  staticTranslit: Record<string, Record<string, string>> | Record<string, string>;
  zhRadicalNames: Record<string, Gloss>;
  curatedLexEntries: CuratedEntries;
  mobilePriorityGloss: MobilePriority;
  zhCompounds: string[];
}

function note(key: string, where: string): void {
  mergeNotes.push(`${where}: entrada duplicada mesclada (${key})`);
}

/** Adiciona preservando a primeira posição; chaves repetidas são mescladas. */
function putOrdered<T>(target: Record<string, T>, key: string, value: T): void {
  if (Object.prototype.hasOwnProperty.call(target, key)) {
    note(key, 'putOrdered');
    target[key] = value;
    return;
  }
  target[key] = value;
}

// ---------------------------------------------------------------------------
// TypeScript AST -> valores JSON (ignora comentários, resolve STATIC_GLOSS).
// ---------------------------------------------------------------------------

function tsSource(file: string): ts.SourceFile {
  return ts.createSourceFile(file, readFileSync(file), ts.ScriptTarget.Latest, true);
}

function readFileSync(file: string): string {
  // Sincronismo apenas no bootstrap; mantém as funções de avaliação simples.
  return fsSync.readFileSync(file, 'utf8');
}

function findVarInitializer(source: ts.SourceFile, name: string): ts.Expression {
  for (const stmt of source.statements) {
    if (!ts.isVariableStatement(stmt)) continue;
    for (const decl of stmt.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && decl.name.text === name && decl.initializer) {
        return decl.initializer;
      }
    }
  }
  throw new Error(`${source.fileName}: variável ${name} não encontrada`);
}

type EvalContext = Record<string, unknown>;

function propertyName(node: ts.PropertyName): string {
  if (ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node)) {
    return node.text;
  }
  throw new Error(`nome de propriedade não suportado: ${node.getText()}`);
}

function evalTs(node: ts.Expression, ctx: EvalContext = {}): unknown {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isParenthesizedExpression(node) || ts.isNonNullExpression(node) || ts.isAsExpression(node)) {
    return evalTs(node.expression, ctx);
  }
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) {
    return -(evalTs(node.operand, ctx) as number);
  }
  if (ts.isIdentifier(node)) {
    if (Object.prototype.hasOwnProperty.call(ctx, node.text)) return ctx[node.text];
    throw new Error(`identificador não resolvido: ${node.text}`);
  }
  if (ts.isObjectLiteralExpression(node)) {
    const out: Record<string, unknown> = {};
    for (const prop of node.properties) {
      if (!ts.isPropertyAssignment(prop)) {
        throw new Error(`propriedade não suportada: ${prop.getText()}`);
      }
      putOrdered(out, propertyName(prop.name), evalTs(prop.initializer, ctx));
    }
    return out;
  }
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.map((el) => evalTs(el as ts.Expression, ctx));
  }
  if (ts.isPropertyAccessExpression(node)) {
    const obj = evalTs(node.expression, ctx) as Record<string, unknown>;
    return obj[node.name.text];
  }
  if (ts.isElementAccessExpression(node)) {
    const obj = evalTs(node.expression, ctx) as Record<string, unknown>;
    const key = String(evalTs(node.argumentExpression!, ctx));
    return obj[key];
  }
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    return String(evalTs(node.left, ctx)) + String(evalTs(node.right, ctx));
  }
  if (ts.isCallExpression(node)) {
    // Só o encadeamento usado em cjkSegment.ts: .split(/\s+/).filter(Boolean).
    if (ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      if (method === 'filter') return (evalTs(node.expression.expression, ctx) as string[]).filter(Boolean);
      if (method === 'split') {
        const str = String(evalTs(node.expression.expression, ctx));
        return str.split(/\s+/);
      }
    }
    throw new Error(`chamada não suportada: ${node.getText()}`);
  }
  if (ts.isNewExpression(node)) {
    if (ts.isIdentifier(node.expression) && node.expression.text === 'Set' && node.arguments?.[0]) {
      return evalTs(node.arguments[0], ctx);
    }
    throw new Error(`construtor não suportado: ${node.getText()}`);
  }
  throw new Error(`expressão não suportada: ${node.getText()}`);
}

// ---------------------------------------------------------------------------
// Kotlin -> valores JSON (somente os dois literais que importam).
// ---------------------------------------------------------------------------

function ktUnescape(s: string): string {
  return s
    .replace(/\\u([0-9A-Fa-f]{4})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\\$/g, '$')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

function kotlinBlock(text: string, marker: string): string {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.includes(marker));
  if (start < 0) throw new Error(`marcador Kotlin não encontrado: ${marker}`);
  const out: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\s*\)\s*$/.test(line)) break;
    out.push(line);
  }
  return out.join('\n');
}

function parseMobilePriority(text: string): MobilePriority {
  const out: MobilePriority = {};
  let lang = '';
  for (const line of kotlinBlock(text, 'private val PRIORITY_GLOSS_RAW').split(/\r?\n/)) {
    const header = /^\s*"([^"]+)"\s+to\s+mapOf\(\s*$/.exec(line);
    if (header) {
      lang = header[1];
      out[lang] = {};
      continue;
    }
    const entry = /^\s*"((?:[^"\\]|\\.)*)"\s+to\s+Pair\("((?:[^"\\]|\\.)*)"\s*,\s*"((?:[^"\\]|\\.)*)"\)\s*,?\s*$/.exec(line);
    if (entry) {
      if (!lang) throw new Error(` entrada sem idioma: ${line}`);
      out[lang][ktUnescape(entry[1])] = { pt: ktUnescape(entry[2]), en: ktUnescape(entry[3]) };
    }
  }
  return out;
}

function parseMobileCompounds(text: string): string[] {
  const out: string[] = [];
  const re = /"((?:[^"\\]|\\.)*)"/g;
  for (const line of kotlinBlock(text, 'private val ZH_COMPOUND_WORDS').split(/\r?\n/)) {
    for (const m of line.matchAll(re)) out.push(ktUnescape(m[1]));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Bootstrap: união das fontes legadas -> JSON canônico.
// ---------------------------------------------------------------------------

async function bootstrap(): Promise<CuratedData> {
  const glossPath = path.join(WEB, 'src/lib/dictionary/staticGlosses.ts');
  const segmentPath = path.join(WEB, 'src/lib/utils/cjkSegment.ts');
  const priorityPath = path.join(MOBILE, 'core/morphology/src/main/kotlin/com/example/data/morphology/GrammarGloss.kt');
  const tokenizerPath = path.join(MOBILE, 'app/src/main/java/com/example/data/repository/VerseTextTokenizer.kt');

  const glossText = await readFile(glossPath, 'utf8');
  if (glossText.includes('curated-glosses.generated.json')) {
    throw new Error(
      'As fontes legadas já foram migradas para o JSON canônico; edite data/curated-glosses.json.',
    );
  }
  const glossSrc = tsSource(glossPath);
  const staticGloss = evalTs(findVarInitializer(glossSrc, 'STATIC_GLOSS')) as StaticGlosses;
  const zhRadicalNames = evalTs(findVarInitializer(glossSrc, 'ZH_RADICAL_NAMES')) as Record<string, Gloss>;
  const priorityList = evalTs(findVarInitializer(glossSrc, 'PRIORITY')) as string[];
  const staticTranslit = evalTs(findVarInitializer(glossSrc, 'STATIC_TRANSIT')) as Record<string, string>;
  const curatedRaw = evalTs(findVarInitializer(glossSrc, 'CURATED'), { STATIC_GLOSS: staticGloss }) as Record<string, Array<[string, string, Gloss]>>;

  // PRIORITY é um Set: preserva a ordem da primeira ocorrência e mescla repetidas.
  const priorityKeys: string[] = [];
  const seenPriority = new Set<string>();
  for (const key of priorityList) {
    if (seenPriority.has(key)) {
      note(key, 'priorityKeys');
      continue;
    }
    seenPriority.add(key);
    priorityKeys.push(key);
  }

  const curatedLexEntries: CuratedEntries = {};
  for (const [lang, rows] of Object.entries(curatedRaw)) {
    curatedLexEntries[lang] = rows.map(([lemma, translit, gloss]) => ({
      lemma,
      translit,
      word: findWordByGloss(staticGloss[lang] ?? {}, gloss, lemma),
    }));
  }

  const zhSource = tsSource(segmentPath);
  const webCompounds = (evalTs(findVarInitializer(zhSource, 'ZH_WORDS')) as string[]).filter(Boolean);
  const mobileCompounds = parseMobileCompounds(await readFile(tokenizerPath, 'utf8'));
  const mobilePriorityGloss = parseMobilePriority(await readFile(priorityPath, 'utf8'));

  // União: ordem do web primeiro, depois as entradas só do mobile.
  const zhCompounds: string[] = [];
  const seenCompounds = new Set<string>();
  for (const word of [...webCompounds, ...mobileCompounds]) {
    if (seenCompounds.has(word)) {
      note(word, 'zhCompounds');
      continue;
    }
    seenCompounds.add(word);
    zhCompounds.push(word);
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    staticGloss,
    priorityKeys,
    staticTranslit,
    zhRadicalNames,
    curatedLexEntries,
    mobilePriorityGloss,
    zhCompounds,
  };
}

/** O CURATED TS referencia o objeto de glosa; guardamos a palavra canônica. */
function findWordByGloss(map: Record<string, Gloss>, gloss: Gloss, lemma: string): string {
  const exact = Object.entries(map).find(([, g]) => g === gloss);
  if (exact) return exact[0];
  const byValue = Object.entries(map).find(([, g]) => JSON.stringify(g) === JSON.stringify(gloss));
  if (byValue) return byValue[0];
  if (Object.prototype.hasOwnProperty.call(map, lemma)) return lemma;
  throw new Error(`glosa de CURATED sem palavra correspondente: ${lemma}`);
}

// ---------------------------------------------------------------------------
// Validação + saídas.
// ---------------------------------------------------------------------------

function validate(data: CuratedData): void {
  if (data.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`schemaVersion esperado ${SCHEMA_VERSION}, encontrado ${data.schemaVersion}`);
  }
  const required: Array<keyof CuratedData> = [
    'staticGloss',
    'priorityKeys',
    'staticTranslit',
    'zhRadicalNames',
    'curatedLexEntries',
    'mobilePriorityGloss',
    'zhCompounds',
  ];
  for (const key of required) {
    const value = data[key];
    if (typeof value !== 'object' || value === null || Object.keys(value).length === 0) {
      throw new Error(`seção vazia ou ausente: ${String(key)}`);
    }
  }
  if (new Set(data.zhCompounds).size !== data.zhCompounds.length) {
    throw new Error('zhCompounds contém duplicatas');
  }
  const priority = new Set(data.priorityKeys);
  if (priority.size !== data.priorityKeys.length) throw new Error('priorityKeys contém duplicatas');
  for (const [lang, words] of Object.entries(data.staticGloss)) {
    for (const [word, gloss] of Object.entries(words)) {
      if (!gloss.pt || !gloss.en) throw new Error(`glosa incompleta: ${lang}/${word}`);
      if (!priority.has(`${lang}/${word}`) && !priority.has(`${lang}/${word.toLowerCase()}`)) {
        // Nem toda glosa estática precisa ser prioritária (ex.: formas raras do grc).
        continue;
      }
    }
  }
  for (const [lang, words] of Object.entries(data.curatedLexEntries)) {
    for (const entry of words) {
      if (!data.staticGloss[lang]?.[entry.word]) {
        throw new Error(`CURATED sem glosa: ${lang}/${entry.word}`);
      }
    }
  }
  for (const word of ['藉著', '同在', '凡事', '沒有', '算不得']) {
    if (!data.zhCompounds.includes(word)) throw new Error(`composto CUV ausente: ${word}`);
  }
}

function webCopy(data: CuratedData): Record<string, unknown> {
  // O CURATED do web é uma tripla [lema, translit, glosa]; a glosa é
  // reconstruída a partir da referência à entrada de STATIC_GLOSS.
  const curated: Record<string, Array<[string, string, Gloss]>> = {};
  for (const [lang, rows] of Object.entries(data.curatedLexEntries)) {
    curated[lang] = rows.map((entry) => {
      const gloss = data.staticGloss[lang]?.[entry.word];
      if (!gloss) throw new Error(`CURATED sem glosa: ${lang}/${entry.word}`);
      return [entry.lemma, entry.translit, gloss];
    });
  }
  // O mobilePriorityGloss viaja na cópia para os testes de paridade, mas o
  // runtime web não o consome (a glosa prioritária do web vem do STATIC_GLOSS).
  return {
    schemaVersion: data.schemaVersion,
    source: 'scriptorium-grammar/data/curated-glosses.json',
    staticGloss: data.staticGloss,
    priorityKeys: data.priorityKeys,
    staticTranslit: data.staticTranslit,
    zhRadicalNames: data.zhRadicalNames,
    curatedLexEntries: curated,
    mobilePriorityGloss: data.mobilePriorityGloss,
    zhCompounds: data.zhCompounds,
  };
}

async function main(): Promise<void> {
  const bootstrapMode = process.argv.includes('--bootstrap');
  let data: CuratedData;
  if (bootstrapMode) {
    const canonicalExists = fsSync.existsSync(CANONICAL);
    if (canonicalExists && !process.argv.includes('--force')) {
      throw new Error(`${CANONICAL} já existe; use --force para re-bootstrapar das fontes legadas`);
    }
    data = await bootstrap();
    await writeFile(CANONICAL, `${JSON.stringify(data, null, 2)}\n`);
    console.log(
      `curated-glosses.json: static=${Object.values(data.staticGloss).reduce((n, m) => n + Object.keys(m).length, 0)} ` +
        `priority=${data.priorityKeys.length} translit=${Object.keys(data.staticTranslit).length} ` +
        `radicals=${Object.keys(data.zhRadicalNames).length} curated=${Object.values(data.curatedLexEntries).reduce((n, a) => n + a.length, 0)} ` +
        `mobilePriority=${Object.values(data.mobilePriorityGloss).reduce((n, m) => n + Object.keys(m).length, 0)} ` +
        `compounds=${data.zhCompounds.length}`,
    );
  } else {
    data = JSON.parse(await readFile(CANONICAL, 'utf8')) as CuratedData;
    const compostosPath = path.join(ROOT, 'tabelas/zh/compostos.json');
    if (fsSync.existsSync(compostosPath)) {
      const compostos = JSON.parse(await readFile(compostosPath, 'utf8')) as string[];
      const seen = new Set(data.zhCompounds);
      let added = 0;
      for (const w of compostos) {
        if (w && !seen.has(w)) {
          seen.add(w);
          data.zhCompounds.push(w);
          added++;
        }
      }
      if (added > 0) {
        await writeFile(CANONICAL, `${JSON.stringify(data, null, 2)}\n`);
        console.log(`curated-glosses.json: +${added} composto(s) de tabelas/zh/compostos.json`);
      }
    }
  }
  validate(data);
  if (fsSync.existsSync(path.dirname(WEB_GENERATED))) {
    await writeFile(WEB_GENERATED, `${JSON.stringify(webCopy(data), null, 2)}\n`);
    console.log(`web copy: ${WEB_GENERATED}`);
  } else {
    console.log(`web copy skipped (diretório ausente): ${WEB_GENERATED}`);
  }
  if (mergeNotes.length) {
    console.log(`mesclagens determinísticas (${mergeNotes.length}):`);
    for (const line of mergeNotes) console.log(`  ${line}`);
  }
}

await main();
