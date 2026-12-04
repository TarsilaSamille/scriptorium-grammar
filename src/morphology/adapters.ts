// Adapters lazy dos motores de morfologia (um chunk por língua).
// Delegam a construção real a `adapterFactories.ts` para evitar drift com `adaptersSync.ts`.

import {
  ADAPTER_FACTORIES,
  wrapWithLruCache,
  type LangTab,
  type MorphAdapter,
} from './adapterFactories';

export {
  analyzeWithProperGate,
  splitCompoundLemma,
  type LangTab,
  type MorphAdapter,
  type MorphAnalyzeOptions,
} from './adapterFactories';

const LOADERS: Record<LangTab, () => Promise<MorphAdapter>> = {
  grc: async () => ADAPTER_FACTORIES.grc(await import('./engines/grc')),
  heb: async () => ADAPTER_FACTORIES.heb(await import('./engines/heb')),
  de: async () => ADAPTER_FACTORIES.de(await import('./engines/deu')),
  la: async () => ADAPTER_FACTORIES.la(await import('./engines/lat')),
  es: async () => ADAPTER_FACTORIES.es(await import('./engines/spa')),
  fr: async () => ADAPTER_FACTORIES.fr(await import('./engines/fra')),
  it: async () => ADAPTER_FACTORIES.it(await import('./engines/ita')),
  pt: async () => ADAPTER_FACTORIES.pt(await import('./engines/por')),
  ru: async () => ADAPTER_FACTORIES.ru(await import('./engines/rus')),
  ar: async () => ADAPTER_FACTORIES.ar(await import('./engines/ara')),
  en: async () => ADAPTER_FACTORIES.en(await import('./engines/eng')),
  id: async () => ADAPTER_FACTORIES.id(await import('./engines/ind')),
  zh: async () => ADAPTER_FACTORIES.zh(await import('./engines/zho')),
  ja: async () => ADAPTER_FACTORIES.ja(await import('./engines/jpn')),
  ko: async () => ADAPTER_FACTORIES.ko(await import('./engines/kor')),
};

const cache = new Map<LangTab, Promise<MorphAdapter>>();

/** Descarta o cache de um motor (usado pelo botão "tentar de novo" da tela). */
export function clearMorphCache(lang: LangTab): void {
  cache.delete(lang);
}

export function loadMorph(lang: LangTab): Promise<MorphAdapter> {
  let p = cache.get(lang);
  if (!p) {
    p = LOADERS[lang]()
      .then((adapter) => wrapWithLruCache(adapter, lang))
      .catch((err) => {
        cache.delete(lang);
        throw err;
      });
    cache.set(lang, p);
  }
  return p;
}
