// Gera data/*.json a partir das constantes TS versionadas.
// O CI/build roda isto antes de empacotar o release de dados (sem código JS no OTA).

import { CLOSED_TABLES } from '../src/morphology/classTables';
import { RAW_PROPER_NOUNS } from '../src/morphology/properNouns';
import { POS_CORRECTIONS } from '../src/morphology/resolve';
import { RAW as GLOSS_RAW } from '../src/morphology/gloss/glossTable';
import { RAW_GOVERNMENT } from '../src/morphology/government';
import { PRIORITY_GLOSS } from '../src/morphology/gloss/priorityGloss';

const out = new URL('../data/', import.meta.url);
await import('node:fs/promises').then((fs) => fs.mkdir(out, { recursive: true }));

// `data/verb-lemmas/` NÃO entra aqui: é derivado dos dicionários e pertence ao
// gerador `bible-reader-web/scripts/build-verb-lemmas.mjs`, que o escreve em
// `public/data/verb-lemmas/` (web) e `grammar-core/data/verb-lemmas/` (motor).
// Este export só cobre as constantes TS versionadas no repositório do motor.
const files: Array<[string, unknown]> = [
  ['class-tables.json', CLOSED_TABLES],
  ['proper-nouns.json', RAW_PROPER_NOUNS],
  ['pos-corrections.json', POS_CORRECTIONS],
  ['gloss-overrides.json', GLOSS_RAW],
  ['priority-gloss.json', PRIORITY_GLOSS],
  ['government.json', RAW_GOVERNMENT],
];

for (const [name, value] of files) {
  const json = JSON.stringify(value);
  await Bun.write(new URL(name, out), json);
  console.log(`${name}: ${json.length} bytes`);
}
