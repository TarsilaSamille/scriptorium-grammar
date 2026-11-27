// Tipos e rótulos mínimos de i18n compartilhados com o motor (sem React/Provider).
export type Lang = 'pt' | 'en' | 'es' | 'id';
export type TranslationKey = string;

/** Rótulos das abas — espelham src/lib/i18n/translations.ts do Bible Reader Web. */
export const TRANSLATIONS: Record<string, Record<Lang, string>> = {
  'nav.grc': { pt: 'Grego Antigo', en: 'Ancient Greek', es: 'Griego antiguo', id: 'Yunani Kuno' },
  'nav.heb': { pt: 'Hebraico', en: 'Hebrew', es: 'Hebreo', id: 'Ibrani' },
  'nav.de': { pt: 'Alemão', en: 'German', es: 'Alemán', id: 'Jerman' },
  'nav.la': { pt: 'Latim', en: 'Latin', es: 'Latín', id: 'Latin' },
  'nav.es': { pt: 'Espanhol', en: 'Spanish', es: 'Español', id: 'Spanyol' },
  'nav.fr': { pt: 'Francês', en: 'French', es: 'Francés', id: 'Prancis' },
  'nav.it': { pt: 'Italiano', en: 'Italian', es: 'Italiano', id: 'Italia' },
  'nav.pt': { pt: 'Português', en: 'Portuguese', es: 'Portugués', id: 'Portugis' },
  'nav.ru': { pt: 'Russo', en: 'Russian', es: 'Ruso', id: 'Rusia' },
  'nav.ar': { pt: 'Árabe', en: 'Arabic', es: 'Árabe', id: 'Arab' },
  'nav.en': { pt: 'Inglês', en: 'English', es: 'Inglés', id: 'Inggris' },
  'nav.id': { pt: 'Indonésio', en: 'Indonesian', es: 'Indonesio', id: 'Indonesia' },
  'nav.zh': { pt: 'Chinês', en: 'Chinese', es: 'Chino', id: 'Mandarin' },
  'nav.ja': { pt: 'Japonês', en: 'Japanese', es: 'Japonés', id: 'Jepang' },
  'nav.ko': { pt: 'Coreano', en: 'Korean', es: 'Coreano', id: 'Korea' },
};
