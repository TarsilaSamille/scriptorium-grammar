// Gera tabelas/id/afixos-atestados.json: para cada raiz verbal, as formas com
// afixo que de fato aparecem na Bíblia indonésia. Os afixos são lexicais
// (berajar não existe, belajar sim), então a regra sozinha inventa palavras.
// Uso: bun scripts/gerar-afixos-atestados-id.ts <pasta public/data/dict/id do site>
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { formasPrevistasId } from '../src/morphology/engines/ind';
import RAIZES from '../tabelas/id/raizes.json';
import VERBAIS from '../tabelas/id/raizes-verbais.json';
import NOMINAIS from '../tabelas/id/raizes-nominais.json';

const dir = process.argv[2];
if (!dir) throw new Error('informe a pasta do dicionário indonésio');
const texto = new Set<string>();
const raizes = new Set<string>([...RAIZES, ...VERBAIS, ...NOMINAIS]);
for (const f of readdirSync(dir).filter((x) => /^\d+\.json$/.test(x))) {
  const d = JSON.parse(readFileSync(join(dir, f), 'utf8')) as Record<string, { root?: string; pos?: string }>;
  for (const [k, v] of Object.entries(d)) {
    const w = k.toLowerCase();
    texto.add(w);
    texto.add(w.replace(/(nyalah|nya|ku|mu|lah|kah|pun)$/, ''));
    if (v.pos === 'VERB' && v.root && /^[a-z]{3,}$/.test(v.root)) raizes.add(v.root);
  }
}
const out: Record<string, string[]> = {};
for (const r of [...raizes].sort()) {
  const formas = formasPrevistasId(r).filter((f) => f !== r && texto.has(f));
  if (formas.length) out[r] = formas;
}
writeFileSync(new URL('../tabelas/id/afixos-atestados.json', import.meta.url), JSON.stringify(out));
console.log(`${Object.keys(out).length} raízes, ${Object.values(out).flat().length} formas`);
