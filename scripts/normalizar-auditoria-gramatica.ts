#!/usr/bin/env bun
/**
 * Converte os relatórios de auditoria da Gramática (correcoes-gramatica-<lang>.json,
 * gerados por IA na pasta do Drive) num JSON de correções APLICÁVEIS, no formato
 * único que `apply-correcoes-gramatica.ts` consome.
 *
 * Por que existe: cada relatório veio com um esquema diferente (systemic_fixes,
 * systemic_groups, systemic_errors, systemic_error_groups; expected_pos,
 * true_pos; "lemma=", "lema=", "Lema '...'"), e o resultado esperado vem em
 * prosa. Este script acha os itens por palavra em qualquer um desses formatos e
 * tira deles só o que dá para aplicar sem escrever código:
 *
 *   pos    a classe esperada difere da atual  -> POS_CORRECTIONS (resolve.ts)
 *   lemma  o lema esperado difere do atual    -> `root` do verbete no bible-data
 *
 * O resto (tabelas, plural, notas, segmentação) precisa de mudança no motor e é
 * só contado em `codigo`.
 *
 * Os relatórios podem estar errados. Por isso cada correção é conferida contra
 * o dicionário (bible-data/dict/<lang>) e vai para `revisar` quando:
 *   - a classe esperada não aparece entre as classes do verbete;
 *   - a mesma palavra recebeu classes esperadas diferentes em versículos
 *     diferentes (uma POS_CORRECTION vale para todos os contextos);
 *   - o lema esperado não existe como verbete nem como `root` no dicionário.
 *
 * Uso:
 *   bun run scripts/normalizar-auditoria-gramatica.ts <relatorio.json|pasta> [...] \
 *     --dict <bible-data/dict> --out <pasta-saida>
 */
import fs from 'node:fs';
import path from 'node:path';

type Item = {
  word: string;
  verses: string[];
  expectedPos?: string; // UD
  currentPos?: string; // UD
  expectedLemma?: string;
  currentLemma?: string;
  expectedRaw: string;
  currentRaw: string;
};

export const SCHEMA = 'scriptorium-grammar-fixes/1';

/** Rótulos de classe (pt, kindId do motor, UD) -> UD. */
const CLASS_TO_UD: Array<[RegExp, string]> = [
  [/^(nome pr[óo]prio|propn|proper)/i, 'PROPN'],
  [/^(substantivo|noun|nome)\b/i, 'NOUN'],
  [/^(verbo|verb|aux|auxiliar)/i, 'VERB'],
  [/^(adjetivo|adjective|adj)\b/i, 'ADJ'],
  [/^(adv[ée]rbio|adverb|adv)\b/i, 'ADV'],
  [/^(pronome|pronoun|pron)\b/i, 'PRON'],
  [/^(preposi[çc][ãa]o|posposi[çc][ãa]o|preposition|postposition|adp)\b/i, 'ADP'],
  [/^(conjun[çc][ãa]o subordinativa|sconj)\b/i, 'SCONJ'],
  [/^(conjun[çc][ãa]o|conjunction|cconj)\b/i, 'CCONJ'],
  [/^(numeral|num)\b/i, 'NUM'],
  [/^(interjei[çc][ãa]o|interjection|intj)\b/i, 'INTJ'],
  [/^(artigo|article|determinante|determiner|det)\b/i, 'DET'],
  [/^(part[íi]cula|particle|part)\b/i, 'PART'],
];

export function toUD(label?: string | null): string | undefined {
  const s = String(label ?? '').trim();
  if (!s) return undefined;
  // "Contração/Elisão", "VERB+ADP": composto -> não aplicável automaticamente.
  if (/[+/]/.test(s) && !/^[A-Z]+$/.test(s)) return undefined;
  for (const [re, ud] of CLASS_TO_UD) if (re.test(s)) return ud;
  return undefined;
}

/** Classe dentro de um texto de saída ("kindLabel='Advérbio'", "kind=preposition (...)", "classe='Verbo ...'"). */
function classIn(text: string): string | undefined {
  // Texto que já começa pela classe ("Verbo lematizado schaffen", "Advérbio 'mane'").
  const lead = text.match(/^\s*([A-Za-zÀ-ú]+)/)?.[1];
  const leadUd = lead && /^(verbo|substantivo|adjetivo|adv[ée]rbio|pronome|preposi[çc][ãa]o|conjun[çc][ãa]o|numeral|interjei[çc][ãa]o|artigo|part[íi]cula)$/i.test(lead)
    ? toUD(lead) : undefined;
  const pats = [
    /kindLabel\s*=\s*[`'"]?([^`'",;|)]+)/i,
    /\bclass(?:e)?\s*[=:]?\s*[`'"]([^`'",;|)]+)/i,
    /\bclass(?:e)?\s*=\s*['"]?([^'",;|)]+)/i,
    /\bkind(?:Id)?\s*=\s*['"]?([a-z-]+)/i,
    /\bwordClass\s*=\s*['"]?([a-z-]+)/i,
  ];
  for (const re of pats) {
    const m = text.match(re);
    if (m) {
      const raw = m[1].trim().replace(/^(verb|noun)-.*/, '$1');
      const ud = toUD(raw);
      if (ud) return ud;
    }
  }
  return leadUd;
}

/** Lema dentro de um texto ("lemma='abençoar'", "lema=מֶלֶךְ", "Lema 'dividere'"). */
function lemmaIn(text: string): string | undefined {
  const m =
    text.match(/\blem(?:m)?a\s*[=:]\s*[`'"]?([^`'"\s;,|()]+)/i) ??
    text.match(/\blem(?:m)?a\s+[`'"]([^`'"]+)[`'"]/i) ??
    text.match(/\blematizad[oa]\s+[`'"]?([^`'"\s;,|()]+)/i) ??
    // "Verbo conjugado (fero)": lema entre parênteses logo após a classe
    text.match(/^\s*(?:verbo|substantivo|adjetivo|pronome|adv[ée]rbio)[^()]{0,30}\(([^()\s,;]+)\)/i) ??
    // "Lema correto `dar`", "lema inventado `dadar`": um adjetivo antes do lema citado
    text.match(/\blem(?:m)?a\s+[a-zà-ú]+\s+[`'"]([^`'"]+)[`'"]/i) ??
    text.match(/\blem(?:m)?a\s+([^\s;,|()`'"]+)/i);
  const v = m?.[1]?.trim();
  if (!v || /^(none|null|—|-)$/i.test(v)) return undefined;
  // Palavras da prosa do relatório que não são lema.
  if (/^(correto|correta|inventado|inventada|esperado|esperada|errado|errada|de|do|da|é|e|o|a|não|nao|igual|vazio|ausente|único|unico)$/i.test(v)) return undefined;
  if (!/\p{L}/u.test(v)) return undefined;
  return v.normalize('NFC');
}

function versesOf(o: Record<string, unknown>): string[] {
  const v = o.verses ?? o.verse ?? o.reference;
  const lista = Array.isArray(v) ? v.map(String) : v ? [String(v)] : [];
  // es/en trazem só o número do versículo; o capítulo vem em outro campo.
  const cap = typeof o.chapter === 'string' ? o.chapter : '';
  return lista.map((x) => (cap && /^\d+$/.test(x) ? `${cap}:${x}` : x));
}

/** Acha, em qualquer formato, os objetos que descrevem uma palavra com saída atual x esperada. */
export function itemsOf(report: unknown): Item[] {
  const out: Item[] = [];
  const seen = new Set<string>();
  const walk = (o: unknown) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    const r = o as Record<string, unknown>;
    if (typeof r.word === 'string' && typeof r.expected_output === 'string') {
      const expectedRaw = r.expected_output;
      const currentRaw = String(r.current_output ?? '');
      const verses = versesOf(r);
      const key = `${r.word}\u0000${verses.join(',')}\u0000${expectedRaw}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({
          word: r.word.normalize('NFC'),
          verses,
          expectedPos: toUD(String(r.expected_pos ?? r.true_pos ?? '')) ?? classIn(expectedRaw),
          currentPos: classIn(currentRaw),
          expectedLemma: lemmaIn(expectedRaw),
          currentLemma: lemmaIn(currentRaw),
          expectedRaw,
          currentRaw,
        });
      }
    }
    for (const v of Object.values(r)) walk(v);
  };
  walk(report);
  return out;
}

export function langOf(report: any, file: string): string | undefined {
  return (
    report?.language ??
    report?.meta?.language ??
    path.basename(file).match(/correcoes-gramatica-([a-z]+)\.json$/i)?.[1]
  )?.toLowerCase();
}

type DictInfo = {
  pos: Map<string, Set<string>>;
  /** classe dominante: a 1ª etiqueta do verbete, a mais comum entre os livros */
  main: Map<string, string>;
  roots: Set<string>;
  rootOf: Map<string, Set<string>>;
};

export function loadDict(dictRoot: string | undefined, lang: string): DictInfo | null {
  if (!dictRoot) return null;
  const dir = path.join(dictRoot, lang);
  if (!fs.existsSync(dir)) return null;
  const pos = new Map<string, Set<string>>();
  const roots = new Set<string>();
  const rootOf = new Map<string, Set<string>>();
  const firstCount = new Map<string, Map<string, number>>();
  for (const f of fs.readdirSync(dir).filter((f) => /^\d+\.json$/.test(f))) {
    let d: Record<string, any>;
    try {
      d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    } catch {
      continue;
    }
    for (const [k, v] of Object.entries(d)) {
      const nk = k.normalize('NFC').toLowerCase();
      if (!pos.has(nk)) pos.set(nk, new Set());
      const tags = String(v?.pos ?? '').split(/[+/]/).map((t) => t.trim().toUpperCase()).filter(Boolean);
      for (const t of tags) pos.get(nk)!.add(t);
      if (tags[0]) {
        if (!firstCount.has(nk)) firstCount.set(nk, new Map());
        const m = firstCount.get(nk)!;
        m.set(tags[0], (m.get(tags[0]) ?? 0) + 1);
      }
      if (!rootOf.has(nk)) rootOf.set(nk, new Set());
      for (const r of String(v?.root ?? '').split(/[;/]/)) {
        const nr = r.trim().normalize('NFC').toLowerCase();
        if (!nr) continue;
        roots.add(nr);
        rootOf.get(nk)!.add(nr);
      }
    }
  }
  const main = new Map<string, string>();
  for (const [k, m] of firstCount) main.set(k, [...m].sort((a, b) => b[1] - a[1])[0][0]);
  return { pos, main, roots, rootOf };
}

export type Fix = {
  op: 'pos' | 'lemma';
  aviso?: string;
  word: string;
  pos?: string;
  lemma?: string;
  verses: string[];
  antes: string;
  motivo: string;
  conferencia: string[];
};

export function normalize(report: unknown, file: string, dict: DictInfo | null) {
  const lang = langOf(report, file);
  const items = itemsOf(report);
  const aplicar: Fix[] = [];
  const revisar: Fix[] = [];
  let codigo = 0;

  // Classe esperada por palavra, juntando todos os versículos.
  const posPorPalavra = new Map<string, Set<string>>();
  for (const it of items) {
    if (!it.expectedPos) continue;
    const k = it.word.toLowerCase();
    if (!posPorPalavra.has(k)) posPorPalavra.set(k, new Set());
    posPorPalavra.get(k)!.add(it.expectedPos);
  }

  const feitos = new Set<string>();
  for (const it of items) {
    let gerou = false;
    const k = it.word.toLowerCase();
    const classes = dict?.pos.get(k);

    if (it.expectedPos && it.currentPos && it.expectedPos !== it.currentPos && !feitos.has(`pos:${k}`)) {
      feitos.add(`pos:${k}`);
      // Verbete já diz só essa classe: o dado está certo e quem erra é o
      // motor (fallback). Uma POS_CORRECTION não mudaria nada -> fica em `codigo`.
      const soEssa = classes && classes.size === 1 && classes.has(it.expectedPos);
      if (!soEssa) {
        gerou = true;
        const fix: Fix = {
          op: 'pos', word: it.word, pos: it.expectedPos, verses: it.verses,
          antes: it.currentRaw, motivo: it.expectedRaw, conferencia: [],
        };
        if (posPorPalavra.get(k)!.size > 1) {
          fix.conferencia.push(`classes esperadas diferentes por versículo: ${[...posPorPalavra.get(k)!].join(', ')}`);
        }
        if (!dict) fix.conferencia.push('sem dicionário para conferir');
        else if (!classes) fix.conferencia.push('palavra não está no dicionário');
        else if (!classes.has(it.expectedPos) && !(it.expectedPos === 'VERB' && classes.has('AUX'))) {
          fix.conferencia.push(`dicionário só tem ${[...classes].join('/')}`);
        }
        // Uma POS_CORRECTION vale para todos os contextos da palavra. Só é segura
        // quando a classe esperada é a principal do verbete; se for uma classe
        // secundária (ex.: en "will" NOUN, "that" SCONJ), forçá-la estragaria
        // os outros versículos -> revisar.
        const principal = dict?.main.get(k);
        if (!fix.conferencia.length && classes && classes.size > 1 && principal && principal !== it.expectedPos) {
          fix.conferencia.push(
            `${it.expectedPos} é classe secundária do verbete (${[...classes].join('/')}, principal ${principal}); forçar valeria para todos os contextos`,
          );
        }
        (fix.conferencia.length ? revisar : aplicar).push(fix);
      }
    }

    if (
      it.expectedLemma && it.currentLemma &&
      it.expectedLemma.toLowerCase() !== it.currentLemma.toLowerCase() &&
      !feitos.has(`lemma:${k}`)
    ) {
      feitos.add(`lemma:${k}`);
      // O verbete já tem esse lema como root: dado certo, motor errado -> `codigo`.
      const jaTem = dict?.rootOf.get(k)?.has(it.expectedLemma.toLowerCase());
      if (!jaTem) {
        gerou = true;
        const fix: Fix = {
          op: 'lemma', word: it.word, lemma: it.expectedLemma, verses: it.verses,
          antes: it.currentRaw, motivo: it.expectedRaw, conferencia: [],
        };
        const l = it.expectedLemma.toLowerCase();
        if (!dict) fix.conferencia.push('sem dicionário para conferir');
        else if (!classes) fix.conferencia.push('palavra não está no dicionário (o apply criaria verbete sem glosa)');
        else if (!dict.pos.has(l) && !dict.roots.has(l)) fix.conferencia.push('lema esperado não existe no dicionário');
        (fix.conferencia.length ? revisar : aplicar).push(fix);
      }
    }

    if (!gerou) codigo++;
  }

  return {
    schema: SCHEMA,
    lang,
    fonte: path.basename(file),
    gerado_em: new Date().toISOString(),
    itens_lidos: items.length,
    aplicar,
    revisar,
    codigo,
  };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const val = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
  const dictRoot = val('--dict');
  const outDir = val('--out') ?? '.';
  const alvos = args.filter((a, i) => !a.startsWith('--') && !['--dict', '--out'].includes(args[i - 1]));
  const files: string[] = [];
  for (const a of alvos) {
    if (fs.statSync(a).isDirectory()) {
      for (const f of fs.readdirSync(a)) if (/^correcoes-gramatica-[a-z]+\.json$/i.test(f)) files.push(path.join(a, f));
    } else files.push(a);
  }
  fs.mkdirSync(outDir, { recursive: true });
  for (const file of files.sort()) {
    const report = JSON.parse(fs.readFileSync(file, 'utf8'));
    const lang = langOf(report, file);
    if (!lang) {
      console.warn(`${path.basename(file)}: idioma não identificado, pulado`);
      continue;
    }
    const res = normalize(report, file, loadDict(dictRoot, lang));
    const dest = path.join(outDir, `correcoes-gramatica-aplicaveis-${lang}.json`);
    fs.writeFileSync(dest, `${JSON.stringify(res, null, 2)}\n`);
    const n = (op: string, l: Fix[]) => l.filter((f) => f.op === op).length;
    console.log(
      `${lang}: ${res.itens_lidos} itens -> aplicar ${n('pos', res.aplicar)} POS + ${n('lemma', res.aplicar)} lemas; ` +
        `revisar ${n('pos', res.revisar)} POS + ${n('lemma', res.revisar)} lemas; ${res.codigo} precisam de código`,
    );
  }
}
