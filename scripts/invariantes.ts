#!/usr/bin/env bun
/**
 * Invariantes por idioma do motor de gramática. Roda o motor real em cada
 * palavra do corpus (src/morphology/__fixtures__/engines-corpus.json, mais as
 * palavras passadas na linha de comando) e lista o que fere as regras:
 *
 *   ar  — forma de tabela sem tashkeel quando a palavra buscada tem vogais
 *   heb — forma de tabela sem niqqud, ou com dois sinais de vogal na mesma letra
 *   todos — tabela de formas em que nenhuma célula é a palavra buscada (sem destaque)
 *   todos — palavra-chave conhecida com a classe errada (CLASSES_ESPERADAS)
 *
 *   bun scripts/invariantes.ts [--lang ar] [--json] [palavra ...]
 * Sai com código 1 quando há violação nas palavras-chave (usado no teste).
 */
import corpus from '../src/morphology/__fixtures__/engines-corpus.json';
import { loadMorphSync } from '../src/morphology/adaptersSync';
import type { LangTab } from '../src/morphology/adapters';

export const CLASSES_ESPERADAS: Record<string, Record<string, string>> = {
  ar: { 'مُؤْمِن': 'noun', 'كِتَاب': 'noun', 'مَلِك': 'noun', 'عَلَيْهِ': 'preposition', 'كَتَبَ': 'verb', 'عَلَّمَ': 'verb-derived' },
  it: { sia: 'verb-irregular', della: 'preposition', degli: 'preposition' },
  es: { del: 'preposition', al: 'preposition', y: 'conjunction' },
  ru: { 'верующих': 'adjective', 'святой': 'adjective' },
  heb: { 'אֲנִי': 'pronoun', 'קָדוֹשׁ': 'adjective' },
  pt: { pois: 'conjunction' },
  fr: { en: 'preposition' },
  la: { fidei: 'noun', terrā: 'noun' },
  en: { wherefore: 'adverb' },
  ko: { '가요': 'verb', '말씀': 'noun' },
};

const AR_VOGAIS = /[\u064B-\u0652]/;
const AR_LETRAS = /[\u0621-\u064A]/;
const HEB_LETRAS = /[\u05D0-\u05EA]/;
const HEB_VOGAIS = /[\u05B0-\u05BB\u05C7]|\u05D5\u05BC/;
const HEB_EMPILHADO = /[\u05B0-\u05BB\u05C7][\u05BC\u05C1\u05C2]?[\u05B0-\u05BB\u05C7]/;
// Colunas que não são formas (rótulos, glosa, transliteração).
const NAO_FORMA = /^(|caso|pessoa|número|gênero|forma no texto|campo|valor|sentido|significado|uso|exemplo|transliteração|leitura|papel|tipo|parte|componente|função|glosa|tradução|nota|observação)$/i;

export interface Violacao {
  lang: string;
  palavra: string;
  regra: string;
  detalhe: string;
}

const tokens = (cell: string) => cell.split(/\s*[,/·;]\s*|\s+ou\s+/).map((t) => t.trim()).filter(Boolean);

export function verificar(lang: LangTab, palavra: string): Violacao[] {
  const out: Violacao[] = [];
  const r = loadMorphSync(lang).analyze(palavra);
  if (!r) return out;
  const esperada = CLASSES_ESPERADAS[lang]?.[palavra];
  if (esperada && r.kindId !== esperada) {
    out.push({ lang, palavra, regra: 'classe', detalhe: `esperado ${esperada}, veio ${r.kindId}` });
  }
  const vocalizada = lang === 'ar' ? AR_VOGAIS.test(palavra) : lang === 'heb' ? HEB_VOGAIS.test(palavra) : false;
  for (const t of r.tables) {
    t.rows.forEach((row) =>
      row.forEach((cell, c) => {
        if (c === 0 || !cell || NAO_FORMA.test((t.head[c] ?? '').trim())) return;
        for (const tok of tokens(cell)) {
          if (lang === 'ar' && vocalizada && AR_LETRAS.test(tok) && tok.replace(/[^\u0621-\u064A]/g, '').length >= 3 && !AR_VOGAIS.test(tok)) {
            out.push({ lang, palavra, regra: 'ar-sem-vogais', detalhe: `${t.caption}: ${tok}` });
          }
          if (lang === 'heb' && vocalizada && HEB_LETRAS.test(tok) && tok.replace(/[^\u05D0-\u05EA]/g, '').length >= 2) {
            if (!HEB_VOGAIS.test(tok)) out.push({ lang, palavra, regra: 'heb-sem-niqqud', detalhe: `${t.caption}: ${tok}` });
            else if (HEB_EMPILHADO.test(tok.normalize('NFD'))) out.push({ lang, palavra, regra: 'heb-niqqud-empilhado', detalhe: `${t.caption}: ${tok}` });
          }
        }
      }),
    );
  }
  return out;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const so = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : undefined;
  const json = args.includes('--json');
  const extras = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--lang');
  const todas: Violacao[] = [];
  for (const [lang, palavras] of Object.entries(corpus as Record<string, string[]>)) {
    if (so && lang !== so) continue;
    const lista = [...new Set([...palavras, ...Object.keys(CLASSES_ESPERADAS[lang] ?? {}), ...(so ? extras : [])])];
    for (const p of lista) todas.push(...verificar(lang as LangTab, p));
  }
  if (json) console.log(JSON.stringify(todas, null, 2));
  else {
    const porRegra = new Map<string, Violacao[]>();
    for (const v of todas) porRegra.set(`${v.lang}/${v.regra}`, [...(porRegra.get(`${v.lang}/${v.regra}`) ?? []), v]);
    for (const [k, vs] of porRegra) {
      console.log(`\n${k}: ${vs.length}`);
      for (const v of vs.slice(0, 15)) console.log(`  ${v.palavra} — ${v.detalhe}`);
    }
    console.log(`\nTotal: ${todas.length}`);
  }
  process.exit(todas.some((v) => v.regra === 'classe') ? 1 : 0);
}
