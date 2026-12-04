// Adapters síncronos dos motores de morfologia (imports estáticos para QuickJS).
// Delegam a construção real a `adapterFactories.ts` para paridade absoluta com `adapters.ts`.

import * as grc from './engines/grc';
import * as heb from './engines/heb';
import * as deu from './engines/deu';
import * as lat from './engines/lat';
import * as spa from './engines/spa';
import * as fra from './engines/fra';
import * as ita from './engines/ita';
import * as por from './engines/por';
import * as rus from './engines/rus';
import * as ara from './engines/ara';
import * as eng from './engines/eng';
import * as ind from './engines/ind';
import * as zho from './engines/zho';
import * as jpn from './engines/jpn';
import * as kor from './engines/kor';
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

const SYNC_BUILDERS: Record<LangTab, () => MorphAdapter> = {
  grc: () => ADAPTER_FACTORIES.grc(grc),
  heb: () => ADAPTER_FACTORIES.heb(heb),
  de: () => ADAPTER_FACTORIES.de(deu),
  la: () => ADAPTER_FACTORIES.la(lat),
  es: () => ADAPTER_FACTORIES.es(spa),
  fr: () => ADAPTER_FACTORIES.fr(fra),
  it: () => ADAPTER_FACTORIES.it(ita),
  pt: () => ADAPTER_FACTORIES.pt(por),
  ru: () => ADAPTER_FACTORIES.ru(rus),
  ar: () => ADAPTER_FACTORIES.ar(ara),
  en: () => ADAPTER_FACTORIES.en(eng),
  id: () => ADAPTER_FACTORIES.id(ind),
  zh: () => ADAPTER_FACTORIES.zh(zho),
  ja: () => ADAPTER_FACTORIES.ja(jpn),
  ko: () => ADAPTER_FACTORIES.ko(kor),
};

const syncCache = new Map<LangTab, MorphAdapter>();

export function loadMorphSync(lang: LangTab): MorphAdapter {
  let adapter = syncCache.get(lang);
  if (!adapter) {
    adapter = wrapWithLruCache(SYNC_BUILDERS[lang](), lang);
    syncCache.set(lang, adapter);
  }
  return adapter;
}
