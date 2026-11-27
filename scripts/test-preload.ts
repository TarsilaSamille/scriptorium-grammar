// Preload dos testes Bun: instala todos os verb-lemmas em data/verb-lemmas/.
// Mantém os goldens idênticos ao antigo módulo TS embutido (mesmos dados).

import { readFileSync, readdirSync } from 'node:fs';
import { installVerbLemmas } from '../src/morphology/verbLemmas';

const dir = new URL('../data/verb-lemmas/', import.meta.url);
const payload: Record<string, Record<string, string>> = {};
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const lang = file.slice(0, -'.json'.length);
  payload[lang] = JSON.parse(readFileSync(new URL(file, dir), 'utf8')) as Record<string, string>;
}

if (Object.keys(payload).length === 0) {
  throw new Error('data/verb-lemmas/ vazio — rode o gerador de verb-lemmas');
}
installVerbLemmas(payload);
