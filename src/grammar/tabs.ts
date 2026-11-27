// As linguas que a tela de gramatica oferece, e o rotulo de cada uma.
//
// Sao quinze, na ordem em que o mobile lista. `labelKey` aponta para uma chave
// do i18n — o rotulo muda com o idioma do app, o id nao.

import type { LangTab } from '../morphology/adapters';
import type { TranslationKey } from '../i18n';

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

export const TABS: { id: LangTab; labelKey: TranslationKey }[] = [
  { id: 'grc', labelKey: 'nav.grc' as TranslationKey },
  { id: 'heb', labelKey: 'nav.heb' as TranslationKey },
  { id: 'de', labelKey: 'nav.de' as TranslationKey },
  { id: 'la', labelKey: 'nav.la' as TranslationKey },
  { id: 'es', labelKey: 'nav.es' as TranslationKey },
  { id: 'fr', labelKey: 'nav.fr' as TranslationKey },
  { id: 'it', labelKey: 'nav.it' as TranslationKey },
  { id: 'pt', labelKey: 'nav.pt' as TranslationKey },
  { id: 'ru', labelKey: 'nav.ru' as TranslationKey },
  { id: 'ar', labelKey: 'nav.ar' as TranslationKey },
  { id: 'en', labelKey: 'nav.en' as TranslationKey },
  { id: 'id', labelKey: 'nav.id' as TranslationKey },
  { id: 'zh', labelKey: 'nav.zh' as TranslationKey },
  { id: 'ja', labelKey: 'nav.ja' as TranslationKey },
  { id: 'ko', labelKey: 'nav.ko' as TranslationKey },
];
