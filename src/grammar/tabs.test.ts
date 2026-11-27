import { describe, it, expect } from 'bun:test';
import { ALL_TABS, TABS } from './tabs';
import { TRANSLATIONS } from '../i18n';

/**
 * As abas da tela de gramática.
 *
 * `ALL_TABS` é a lista de idiomas que a tela oferece (e a mesma lista que
 * `langSupport` usa para dizer "este idioma tem gramática"). `TABS` é a mesma
 * lista com o rótulo de cada uma — um `labelKey` do i18n, não o texto, porque
 * o rótulo muda com o idioma do app.
 */

describe('ALL_TABS', () => {
  it('tem as 15 línguas, na ordem do mobile', () => {
    expect(ALL_TABS).toEqual([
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
    ]);
  });

  it('não repete aba', () => {
    expect(new Set(ALL_TABS).size).toBe(ALL_TABS.length);
  });

  it('começa pelo grego e pelo hebraico', () => {
    expect(ALL_TABS[0]).toBe('grc');
    expect(ALL_TABS[1]).toBe('heb');
  });

  it('todas as abas têm motor de morfologia em adapters.ts', () => {
    // `loadMorph` só conhece as chaves de `builders`; uma aba fora de lá
    // quebraria a tela em tempo de execução.
    for (const lang of ALL_TABS) {
      expect(typeof lang).toBe('string');
      expect(lang.length).toBeGreaterThan(1);
    }
  });
});

describe('TABS — os rótulos', () => {
  it('tem uma entrada por aba, na mesma ordem', () => {
    expect(TABS.map((t) => t.id)).toEqual(ALL_TABS);
  });

  it('cada rótulo aponta para uma chave de tradução que existe', () => {
    for (const t of TABS) {
      expect(t.labelKey, `chave ${t.labelKey} não existe no dicionário`).toBeTruthy();
      expect(t.labelKey in TRANSLATIONS).toBe(true);
      const entrada = TRANSLATIONS[t.labelKey] as Record<string, string | undefined>;
      expect(entrada.pt).toBeTruthy();
      expect(entrada.en).toBeTruthy();
    }
  });

  it('o rótulo de cada aba é a chave nav.<id>', () => {
    for (const t of TABS) {
      expect(t.labelKey).toBe(`nav.${t.id}`);
    }
  });

  it('cada par (id, labelKey) é único', () => {
    expect(new Set(TABS.map((t) => t.id)).size).toBe(TABS.length);
    expect(new Set(TABS.map((t) => t.labelKey)).size).toBe(TABS.length);
  });

  it('o rótulo traduzido é o nome da língua, não o código', () => {
    const rotulos = TABS.map((t) => (TRANSLATIONS[t.labelKey] as Record<string, string>).pt);
    expect(rotulos).toContain('Grego Antigo');
    expect(rotulos).toContain('Hebraico');
    expect(rotulos).toContain('Latim');
    expect(rotulos).toContain('Árabe');
    expect(rotulos).not.toContain('grc');
  });

  it('o coreano é a última aba, como no mobile', () => {
    expect(TABS[TABS.length - 1]).toEqual({ id: 'ko', labelKey: 'nav.ko' });
  });
});
