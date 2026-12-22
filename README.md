# scriptorium-grammar

Motor morfológico **único** do Scriptorium, em TypeScript puro (sem React/DOM/fetch).
Consumido por:

- `bible-reader-web` — importa os módulos ES por idioma (1 chunk por língua, sem regressão de PageSpeed);
- `bible-app-mobile` — executa `dist/grammar-engine.bundle.js` via QuickJS, embutido no APK/AAB em tempo de build.

## Estrutura

- `src/morphology/` — 15 motores + tabelas de classe, adapters, resolve, i18n de tabelas.
- `tabelas/<idioma>/*.json` — os dados da gramática (verbos irregulares, plurais, listas…), um arquivo por assunto; índice em `tabelas/indice.json`.
- `docs/FORMATO-CORRECOES-GRAMATICA.md` — como escrever e aplicar uma correção.
- `src/grammar/` — `viewModel`, `forms`, `tabs` (a UI em si fica nos apps).
- `src/morphology/adaptersSync.ts` — versão síncrona dos adapters (imports estáticos) para o bundle.
- `src/runtime/bundleEntry.ts` — API global `ScriptoriumGrammar` para o QuickJS.
- `src/dataOverlay.ts` — aplicação de overlays de dados puros.
- `data/*.json` — dados versionados, publicados por tag/release (OTA apenas de dados).

## Comandos

```bash
bun install
bun run typecheck
bun test
bun run build:bundle && bun run check:bundle
bun run export:data
```

`check:bundle` executa o bundle em `vm.runInNewContext` sem `window`, `document`,
`fetch` ou `localStorage` — se qualquer um aparecer, o contrato falha.

## API do bundle

```ts
globalThis.ScriptoriumGrammar = {
  version: string,
  resolveGrammar(inputJson: string): string,
  reverseLemmas(lang: string, query: string): string,
  translateTables(tablesJson: string, appLang: string): string,
  applyDataOverlay(overlayJson: string): string[],
};
```

## Releases de dados

Tags `vYYYY.MM.DD.XX` disparam `.github/workflows/release-grammar-data.yml`, que
publica `grammar-data.zip` + `checksums.json`. **Nenhum `.js` vai no OTA.**

## Notas

- `extMorph.ts` (Perseus), `gloss/mymemory.ts` e `gloss/wiktionary.ts` ficam na
  camada de UI/infra de cada app: são os únicos lugares com rede/localStorage.
- `printGrammar.ts` (impressão via `window.open`) também fica no Web.
- Os testes de snapshot dourados (`morphGolden`, `lemmaFormGolden`,
  `tableI18nGolden`) continuam no `bible-reader-web`, consumindo o motor via
  re-exports; aqui rodam as suítes puras (761 testes).
