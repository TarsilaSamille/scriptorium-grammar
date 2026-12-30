/**
 * Gera src/morphology/__fixtures__/formas-atestadas.json: para os 250 lemas
 * com mais formas distintas de cada língua, as 8 formas mais comuns no texto.
 * O teste cobertura.test.ts confere quantas delas o motor gera.
 * Uso: bun scripts/gerar-formas-cobertura.ts <pasta public/data/dict do site>
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('informe a pasta dos dicionários (public/data/dict)');
const saida: Record<string, Record<string, string>> = {};
for (const lang of ['grc', 'la', 'de', 'en', 'es', 'fr', 'it', 'pt', 'ru']) {
  const lemas = new Map<string, Map<string, number>>();
  for (const f of readdirSync(join(dir, lang)).filter((x) => /^\d+\.json$/.test(x) && Number.parseInt(x, 10) <= 66)) {
    const d = JSON.parse(readFileSync(join(dir, lang, f), 'utf8')) as Record<string, { root?: string; pos?: string }>;
    for (const [forma, v] of Object.entries(d)) {
      if (!v.root || !/^(NOUN|VERB|ADJ)$/.test(v.pos ?? '') || /[\s'’-]/.test(forma) || /\s/.test(v.root)) continue;
      if (lang === 'ru' && /[a-z]/i.test(forma)) continue;
      const k = `${v.root}|${v.pos}`;
      const m = lemas.get(k) ?? new Map<string, number>();
      lemas.set(k, m.set(forma.toLowerCase(), (m.get(forma.toLowerCase()) ?? 0) + 1));
    }
  }
  const soma = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);
  saida[lang] = Object.fromEntries(
    [...lemas]
      .filter(([, m]) => m.size >= 2)
      .sort((a, b) => soma(b[1]) - soma(a[1]))
      .slice(0, 250)
      .map(([k, m]) => [k, [...m].sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x[0]).join(' ')]),
  );
}
const linhas = Object.entries(saida).map(
  ([l, m]) => `"${l}": {\n${Object.entries(m).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}`,
);
writeFileSync(join(import.meta.dir, '../src/morphology/__fixtures__/formas-atestadas.json'), `{\n${linhas.join(',\n')}\n}\n`);
