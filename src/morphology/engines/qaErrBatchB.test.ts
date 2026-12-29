import { describe, expect, it } from 'bun:test';
import { isFormColumn } from '../../grammar/forms';
import { glosaContextualDaCelula } from '../glosasCelulas';
import { analyzeArabicWord } from './ara';
import { analyzeGreekWord } from './grc';
import { analyzeHebrewWord, wiktionaryUrlHeb } from './heb';
import { analyzeIndonesianWord } from './ind';
import { analyzeJapaneseWord } from './jpn';
import { analyzeKoreanWord } from './kor';
import { analyzeChineseWord } from './zho';

describe('Batch B QA ERR regressions', () => {
  describe('GRC — ERR-760', () => {
    it('desambigua λύετε (Imperativo = "soltai" vs Presente = "soltais")', () => {
      expect(glosaContextualDaCelula('grc', 'λύω', 'Imperativo (2ª/3ª sg · 2ª/3ª pl)', 'λύετε')?.pt).toBe('soltai');
      expect(glosaContextualDaCelula('grc', 'λύω', 'Presente do indicativo', 'λύετε')?.pt).toBe('soltais');
      expect(glosaContextualDaCelula('grc', '', 'Imperativo (2ª/3ª sg · 2ª/3ª pl)', 'λύετε')?.pt).toBe('soltai');
      expect(glosaContextualDaCelula('grc', '', 'Presente do indicativo', 'λύετε')?.pt).toBe('soltais');
    });

    it('alinha artigos definidos na 3ª decl. neutra (-μα) com a 2ª decl. (λόγος)', () => {
      const pneuma = analyzeGreekWord('πνεῦμα');
      expect(pneuma.tables[0].rows[0]).toEqual(['nominativo', 'τὸ πνεῦμα', 'τὰ πνεύματα']);
      expect(pneuma.tables[0].rows[1]).toEqual(['genitivo', 'τοῦ πνεύματος', 'τῶν πνευμάτων']);
      expect(pneuma.tables[0].rows[2]).toEqual(['dativo', 'τῷ πνεύματι', 'τοῖς πνεύμασι(ν)']);
      expect(pneuma.tables[0].rows[3]).toEqual(['acusativo', 'τὸ πνεῦμα', 'τὰ πνεύματα']);
      expect(pneuma.tables[0].rows[4]).toEqual(['vocativo', 'πνεῦμα', 'πνεύματα']);
    });

    it('mantém entradas dos patches grc-1/grc-2 em glosas-celulas.json', () => {
      expect(glosaContextualDaCelula('grc', 'εἰμί', 'futuro', 'ἐσόμεθα')?.pt).toBe('seremos; estaremos');
      expect(glosaContextualDaCelula('grc', 'ἀγαπάω', 'presente', 'ἀγαπῶ')?.pt).toBe('amo');
      expect(glosaContextualDaCelula('grc', 'αὐτός', '*', 'αὐτή')?.pt).toContain('ela');
    });
  });

  describe('HEB — ERR-755', () => {
    it('remove niqqud dos links Wiktionary em wiktionaryUrlHeb', () => {
      const url = wiktionaryUrlHeb('תּוֹרָה');
      expect(decodeURIComponent(url)).toBe('https://en.wiktionary.org/wiki/תורה#Hebrew');
      expect(url).not.toMatch(/%D6|%D7%8/);
    });

    it('analisa תּוֹרָה com niqqud como substantivo (não cai em תור)', () => {
      const r = analyzeHebrewWord('תּוֹרָה');
      expect(r.lemma).toBe('תּוֹרָה');
      expect(r.kind).toBe('noun');
    });

    it('mantém entradas do patch heb em glosas-celulas.json', () => {
      expect(glosaContextualDaCelula('heb', 'דָּבָר', '*', 'דְּבָרֵנוּ')?.pt).toBe('nossa palavra');
      expect(glosaContextualDaCelula('heb', 'גָּדוֹל', '*', 'גְּדוֹלוֹת')?.pt).toContain('grandes');
      expect(glosaContextualDaCelula('heb', 'מֶלֶךְ', '*', 'מַלְכֵי')?.pt).toBe('reis de');
      expect(glosaContextualDaCelula('heb', 'מֶלֶךְ', '*', 'מְלָכֵינוּ')?.pt).toBe('nossos reis');
    });
  });

  describe('AR — ERR-829 / ERR-722', () => {
    it('بَارَكَ resolve como Forma III (raiz برك), não verbo oco بار', () => {
      const r = analyzeArabicWord('بَارَكَ');
      expect(r.lemma).toBe('بارك');
      expect(r.root).toBe('برك');
      expect(r.kind).toBe('verb-derived');
    });

    it('قَالَ preserva tashkeel no lema e destaca a célula no passado', () => {
      const r = analyzeArabicWord('قَالَ');
      expect(r.lemma).toBe('قَالَ');
      expect(r.root).toBe('قول');
      expect(r.tables[0].rows[0]).toContain('قَالَ');
    });

    it('دَعَا usa raiz دعو, lema vocalizado e inclui masdar دُعَاء', () => {
      const r = analyzeArabicWord('دَعَا');
      expect(r.lemma).toBe('دَعَا');
      expect(r.root).toBe('دعو');
      const impMasdar = r.tables[2];
      expect(impMasdar.rows).toContainEqual(['masdar (nome verbal)', 'دُعَاء']);
    });

    it('سَلَام não gera plurais regulares artificiais (سَلَامُونَ/سَلَامَة/سَلَامَات)', () => {
      const r = analyzeArabicWord('سَلَام');
      const flat = r.tables[0].rows.flat().join(' ');
      expect(flat).not.toContain('سَلَامُونَ');
      expect(flat).not.toContain('سَلَامَات');
      expect(flat).not.toContain('سَلَامَة');
    });

    it('mantém entradas do patch ar em glosas-celulas.json', () => {
      expect(glosaContextualDaCelula('ar', 'كَتَبَ', '*', 'كَتَبْتُمْ')?.pt).toBe('vós escrevestes');
      expect(glosaContextualDaCelula('ar', 'مَلَكَ', '*', 'أَمْلِكُ')?.pt).toBe('eu reino');
      expect(glosaContextualDaCelula('ar', 'مَلِك', '*', 'مُلُوك')?.pt).toBe('reis');
    });
  });

  describe('JA — ERR-806 / ERR-641', () => {
    it('来る não usa separador fullwidth ／ nas células', () => {
      const r = analyzeJapaneseWord('来る');
      expect(r).not.toBeNull();
      const cells = r!.tables.flatMap((t) => t.rows.flat());
      expect(cells.some((c) => c.includes('／'))).toBe(false);
      expect(cells).toContain('来られる / こられる');
      expect(cells).toContain('来て / きて');
    });

    it('創造された resolve para 創造する no motor', () => {
      const r = analyzeJapaneseWord('創造された');
      expect(r?.lemma).toBe('創造する');
      expect(r?.kind).toBe('verb-irregular');
    });
  });

  describe('KO — ERR-733', () => {
    it('부르 mantém nota de homônimo conectando Pur e 부르다', () => {
      const r = analyzeKoreanWord('부르');
      expect(r?.kind).toBe('word');
      expect(r?.notes.join(' ')).toContain('부르다');
      expect(r?.notes.join(' ')).toContain('Pur');
    });
  });

  describe('ZH — ERR-749', () => {
    it('在 tem glosa PT e wordClass preposition', () => {
      const r = analyzeChineseWord('在');
      expect(r?.wordClass).toBe('preposition');
      expect(r?.gloss).toContain('em');
      expect(r?.tables[0].wordClass).toBe('preposition');
    });
  });

  describe('ID — ERR-762 / ERR-656', () => {
    it('tabela de negação de tidak e bukan usa cabeçalho "forma" (reconhecido por isFormColumn) sem prefixo ★', () => {
      for (const w of ['tidak', 'bukan'] as const) {
        const r = analyzeIndonesianWord(w);
        const t = r?.tables[0];
        expect(t?.caption).toBe('Negação — tidak, bukan, belum, jangan');
        expect(t?.head[0]).toBe('forma');
        expect(isFormColumn(t?.head[0], 0)).toBe(true);
        expect(t?.rows.map((row) => row[0])).toEqual(['tidak', 'bukan', 'belum', 'jangan']);
      }
    });
  });
});
