// As linguas que a tela de gramatica oferece, e o rotulo de cada uma.
//
// Sao quinze, na ordem em que o mobile lista. `labelKey` aponta para uma chave
// do i18n — o rotulo muda com o idioma do app, o id nao.

import type { LangTab } from '../morphology/adapters';

export const ALL_TABS: LangTab[] = [
  'grc',
  'heb',
  'de',
  'la',
  'es',
  'fr',
  'it',
  'pt',
  'ru',
  'ar',
  'en',
  'id',
  'zh',
  'ja',
  'ko',
];

export const TABS: { id: LangTab; labelKey: `nav.${LangTab}` }[] = [
  { id: 'grc', labelKey: 'nav.grc' },
  { id: 'heb', labelKey: 'nav.heb' },
  { id: 'de', labelKey: 'nav.de' },
  { id: 'la', labelKey: 'nav.la' },
  { id: 'es', labelKey: 'nav.es' },
  { id: 'fr', labelKey: 'nav.fr' },
  { id: 'it', labelKey: 'nav.it' },
  { id: 'pt', labelKey: 'nav.pt' },
  { id: 'ru', labelKey: 'nav.ru' },
  { id: 'ar', labelKey: 'nav.ar' },
  { id: 'en', labelKey: 'nav.en' },
  { id: 'id', labelKey: 'nav.id' },
  { id: 'zh', labelKey: 'nav.zh' },
  { id: 'ja', labelKey: 'nav.ja' },
  { id: 'ko', labelKey: 'nav.ko' },
];
