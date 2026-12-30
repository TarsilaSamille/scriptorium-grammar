import { describe, expect, it } from 'bun:test';
import { glosaContextualDaCelula } from '../glosasCelulas';
import { lookupParadigmaCompleto } from '../jsonOverrides';
import { ScriptoriumGrammar } from '../../runtime/bundleEntry';
import { analyzeHebrewWord } from './heb';

describe('QA Batch E — HEB ERR-930, ERR-931, ERR-932, ERR-933', () => {
  describe('ERR-930 — צדיק adjective + glosses for כתב', () => {
    it('analisa צַדִּיק como adjetivo com flexão completa', () => {
      const r = analyzeHebrewWord('צַדִּיק');
      expect(r.kind).toBe('adjective');
      expect(r.lemma).toBe('צַדִּיק');
      expect(r.root).toBe('צדק');
      expect(r.gloss).toContain('justo');
      const forms = r.tables[0].rows.map((row) => row[1]);
      expect(forms).toEqual(['צַדִּיק', 'צַדִּיקָה', 'צַדִּיקִים', 'צַדִּיקוֹת']);
    });

    it('mantém glosas contextuais de כָּתַב', () => {
      expect(glosaContextualDaCelula('heb', 'כָּתַב', '*', 'כִּתְּבוּ')?.pt).toBe('escreveram');
      expect(glosaContextualDaCelula('heb', 'כָּתַב', '*', 'כּוֹתֵב')?.pt).toContain('escrevendo');
      expect(glosaContextualDaCelula('heb', 'כָּתַב', '*', 'כּוֹתֶבֶת')?.pt).toContain('escrevendo');
      expect(glosaContextualDaCelula('heb', 'כָּתַב', '*', 'כּוֹתְבִים')?.pt).toContain('escrevendo');
      expect(glosaContextualDaCelula('heb', 'כָּתַב', '*', 'כּוֹתְבוֹת')?.pt).toContain('escrevendo');
    });
  });

  describe('ERR-931 — זָכַר vs זָכָר, בַּיִת, בֵּן', () => {
    it('resolve זָכַר (pataḥ) como verbo e זָכָר (qamats) como substantivo', () => {
      const verb = analyzeHebrewWord('זָכַר');
      expect(verb.kind).toBe('verb');
      expect(verb.root).toBe('זכר');
      expect(verb.tables.length).toBeGreaterThan(5);
      expect(verb.notes.join(' ')).toContain('זָכָר');

      const noun = analyzeHebrewWord('זָכָר');
      expect(noun.kind).toBe('noun');
      expect(noun.lemma).toBe('זָכָר');
      expect(noun.gloss).toBe('macho');
    });

    it('בַּיִת: não é "feminino em ־ֶת", usa construto בֵּית- no singular e בָּתַּי sem duplo niqqud no plural', () => {
      const r = analyzeHebrewWord('בַּיִת');
      expect(r.kind).toBe('noun');
      expect(r.lemma).toBe('בַּיִת');

      const infoRows = r.tables[0].rows;
      const cls = infoRows.find((row) => row[0] === 'classe')?.[1];
      const gen = infoRows.find((row) => row[0] === 'gênero')?.[1];
      expect(gen).toBe('masculino');
      expect(cls).not.toContain('feminino');

      const sgSuf = r.tables.find((t) => t.caption.includes('singular'))!;
      expect(sgSuf).toBeDefined();
      const sgForms = sgSuf.rows.map((row) => row[1]);
      expect(sgForms[0]).toBe('בֵּיתִי');
      expect(sgForms[1]).toBe('בֵּיתְךָ');
      expect(sgForms[3]).toBe('בֵּיתוֹ');
      expect(sgForms).not.toContain('בַּיִתִי');

      const plSuf = r.tables.find((t) => t.caption.includes('plural'))!;
      expect(plSuf).toBeDefined();
      const plForms = plSuf.rows.map((row) => row[1]);
      expect(plForms[0]).toBe('בָּתַּי');
      expect(plForms[0]).not.toBe('בָּתִַּי');
      expect(plForms[0]).not.toMatch(/\u05B4\u05BC?\u05B7/);
    });

    it('בֵּן: gera tabela de sufixos pronominais do singular (בְּנִי, בִּנְךָ, בְּנוֹ…)', () => {
      const r = analyzeHebrewWord('בֵּן');
      expect(r.kind).toBe('noun');
      const sgSuf = r.tables.find((t) => t.caption.includes('singular'));
      expect(sgSuf).toBeDefined();
      const sgForms = sgSuf!.rows.map((row) => row[1]);
      expect(sgForms).toEqual([
        'בְּנִי',
        'בִּנְךָ',
        'בְּנֵךְ',
        'בְּנוֹ',
        'בְּנָהּ',
        'בְּנֵנוּ',
        'בִּנְכֶם',
        'בִּנְכֶן',
        'בְּנָם',
        'בְּנָן',
      ]);
    });
  });

  describe('ERR-932 — glosas contextuais de בֵּן, שׁוּב, רָאָה, עִיר', () => {
    it('mantém as 10 glosas contextuais adicionadas', () => {
      expect(glosaContextualDaCelula('heb', 'בֵּן', '*', 'בָּנַיִךְ')?.pt).toBe('teus filhos (fem.)');
      expect(glosaContextualDaCelula('heb', 'בֵּן', '*', 'בָּנֵינוּ')?.pt).toBe('nossos filhos');
      expect(glosaContextualDaCelula('heb', 'בֵּן', '*', 'בְּנֵיכֶן')?.pt).toBe('vossos filhos (fem.)');
      expect(glosaContextualDaCelula('heb', 'בֵּן', '*', 'בְּנֵיהֶם')?.pt).toBe('seus filhos (deles)');
      expect(glosaContextualDaCelula('heb', 'בֵּן', '*', 'בְּנֵיהֶן')?.pt).toBe('seus filhos (delas)');
      expect(glosaContextualDaCelula('heb', 'שׁוּב', '*', 'שַׁבְתָּ')?.pt).toContain('voltaste');
      expect(glosaContextualDaCelula('heb', 'שׁוּב', '*', 'לָשׁוּב')?.pt).toContain('voltar');
      expect(glosaContextualDaCelula('heb', 'רָאָה', '*', 'וַיִּרְאוּ')?.pt).toBe('e viram');
      expect(glosaContextualDaCelula('heb', 'עִיר', '*', 'עָרַי')?.pt).toBe('minhas cidades');
      expect(glosaContextualDaCelula('heb', 'עִיר', '*', 'עָרֶיךָ')?.pt).toBe('tuas cidades');
    });
  });

  describe('ERR-933 — חָכְמָה, שׁוּב (ע״ו), רָאָה (ל״ה), יָדַע (פ״י), עִיר', () => {
    it('חָכְמָה preserva o substantivo feminino em -ָה com construto חָכְמַת', () => {
      const r = analyzeHebrewWord('חָכְמָה');
      expect(r.kind).toBe('noun');
      expect(r.lemma).toBe('חָכְמָה');
      expect(r.gloss).toBe('sabedoria');
      const cls = r.tables[0].rows.find((row) => row[0] === 'classe')?.[1];
      expect(cls).toBe('feminino em ־ָה');
      const sgRow = r.tables[1].rows.find((row) => row[0] === 'singular');
      expect(sgRow?.[2]).toBe('חָכְמַת');
    });

    it('שׁוּב (ע״ו): gera wayyiqtol e infinitivo Hif’il ocos (וַיָּשָׁב, לְהָשִׁיב, וַיָּשֶׁב)', () => {
      const r = analyzeHebrewWord('שׁוּב');
      expect(r.kind).toBe('verb');
      const wayy = r.tables.find((t) => t.caption.includes('Vav-consecutivo'))!;
      const paalWayy = wayy.rows.find((row) => row[0] === "Pa'al")!;
      const hifilWayy = wayy.rows.find((row) => row[0] === "Hif'il")!;
      expect(paalWayy[1]).toBe('וַיָּשָׁב');
      expect(paalWayy).not.toContain('וַיִּשְׁוֹב');
      expect(hifilWayy[1]).toBe('וַיָּשֶׁב');
      expect(hifilWayy).not.toContain('וַיַּשְׁוֵב');

      const hifilImp = r.tables.find((t) => t.caption.includes("Imperativo") && t.caption.includes("Hif'il"))!;
      const hifilInf = hifilImp.rows.find((row) => row[0] === 'infinitivo')!;
      expect(hifilInf[1]).toBe('לְהָשִׁיב');
      expect(hifilInf[1]).not.toBe('לְהַשְׁוִיב');
      expect(hifilInf[2]).toBe('הָשֵׁב');
    });

    it('רָאָה (ל״ה): elide ה final nos particípios derivados (נִרְאִים, מַרְאֶה)', () => {
      const r = analyzeHebrewWord('רָאָה');
      const nifalImp = r.tables.find((t) => t.caption.includes('Imperativo') && t.caption.includes("Nif'al"))!;
      const nifalPtc = nifalImp.rows.find((row) => row[0].startsWith('partic'))!;
      expect(nifalPtc.slice(1)).toEqual(['נִרְאֶה', 'נִרְאָה', 'נִרְאִים', 'נִרְאוֹת']);

      const hifilImp = r.tables.find((t) => t.caption.includes('Imperativo') && t.caption.includes("Hif'il"))!;
      const hifilPtc = hifilImp.rows.find((row) => row[0].startsWith('partic'))!;
      expect(hifilPtc.slice(1)).toEqual(['מַרְאֶה', 'מַרְאָה', 'מַרְאִים', 'מַרְאוֹת']);
    });

    it('יָדַע (פ״י / ל״ע): sem dagesh errôneo e com pataḥ furtivo em Hif’il/Huf’al (הוֹדִיעַ / הוּדַע)', () => {
      const r = analyzeHebrewWord('יָדַע');
      const hifilQatal = r.tables.find((t) => t.caption.includes('qatal') && t.caption.includes("Hif'il"))!;
      expect(hifilQatal.rows[0][1]).toBe('הוֹדִיעַ');
      expect(hifilQatal.rows[0][1]).not.toContain('דִּ');

      const hufalQatal = r.tables.find((t) => t.caption.includes('qatal') && t.caption.includes("Huf'al"))!;
      expect(hufalQatal.rows[0][1]).toBe('הוּדַע');
      expect(hufalQatal.rows[0][1]).not.toContain('דַּ');

      const hifilImp = r.tables.find((t) => t.caption.includes('Imperativo') && t.caption.includes("Hif'il"))!;
      const hifilInf = hifilImp.rows.find((row) => row[0] === 'infinitivo')!;
      expect(hifilInf[1]).toBe('לְהוֹדִיעַ');
      const hifilPtc = hifilImp.rows.find((row) => row[0].startsWith('partic'))!;
      expect(hifilPtc[1]).toBe('מוֹדִיעַ');
    });

    it('עִיר exibe construto plural עָרֵי em vez de —', () => {
      const r = analyzeHebrewWord('עִיר');
      const plRow = r.tables[1].rows.find((row) => row[0] === 'plural')!;
      expect(plRow[2]).toBe('עָרֵי');
    });
  });

  describe('ERR-935 — HEB plural suffixes preserve shin/sin dots and dagesh without double niqqud', () => {
    it('אִישׁ: gera todos os 10 sufixos do plural sem duplo niqqud', () => {
      const r = analyzeHebrewWord('אִישׁ');
      const plSuf = r.tables.find((t) => t.caption.includes('plural'))!;
      expect(plSuf).toBeDefined();
      const forms = plSuf.rows.map((row) => row[1]);
      expect(forms).toEqual([
        'אֲנָשַׁי',
        'אֲנָשֶׁיךָ',
        'אֲנָשַׁיִךְ',
        'אֲנָשָׁיו',
        'אֲנָשֶׁיהָ',
        'אֲנָשֵׁינוּ',
        'אֲנָשֵׁיכֶם',
        'אֲנָשֵׁיכֶן',
        'אֲנָשֵׁיהֶם',
        'אֲנָשֵׁיהֶן',
      ]);
      for (const f of forms) {
        expect(f.normalize('NFD')).not.toMatch(/\u05B4[\u05BC\u05C1\u05C2]*[\u05B0-\u05BB\u05C7]/);
      }
    });

    it('רֹאשׁ: gera todos os 10 sufixos do plural sem duplo niqqud', () => {
      const r = analyzeHebrewWord('רֹאשׁ');
      const plSuf = r.tables.find((t) => t.caption.includes('plural'))!;
      expect(plSuf).toBeDefined();
      const forms = plSuf.rows.map((row) => row[1]);
      expect(forms).toEqual([
        'רָאשַׁי',
        'רָאשֶׁיךָ',
        'רָאשַׁיִךְ',
        'רָאשָׁיו',
        'רָאשֶׁיהָ',
        'רָאשֵׁינוּ',
        'רָאשֵׁיכֶם',
        'רָאשֵׁיכֶן',
        'רָאשֵׁיהֶם',
        'רָאשֵׁיהֶן',
      ]);
      for (const f of forms) {
        expect(f.normalize('NFD')).not.toMatch(/\u05B4[\u05BC\u05C1\u05C2]*[\u05B0-\u05BB\u05C7]/);
      }
    });
  });

  describe('ERR-936 — KO paradigmas-completos para 하다 e 되다', () => {
    it.each([
      ['하다', 'Verbo — 하다', 'Conjugação — 하다', '해요'],
      ['되다', 'Verbo — 되다', 'Conjugação — 되다', '돼요'],
    ])('%s retorna paradigma completo de verbo', (word, cap1, cap2, polite) => {
      const ov = lookupParadigmaCompleto('ko', word);
      expect(ov).toBeDefined();
      expect(ov?.kindId).toBe('verb');
      expect(ov?.tables.map((t) => t.caption)).toEqual([cap1, cap2]);

      const res = JSON.parse(
        ScriptoriumGrammar.resolveGrammar(JSON.stringify({ query: word, lang: 'ko', appLanguage: 'pt' })),
      ) as { paradigm: { kindId?: string; tables: { caption: string; rows: string[][] }[] } | null };
      expect(res.paradigm).not.toBeNull();
      expect(res.paradigm?.tables[1]?.rows.find((r) => r[0] === 'presente polido')?.[1]).toBe(polite);
    });
  });

  describe('ERR-937 — LA paradigmas-completos para omnis, brevis, gravis, similis', () => {
    it.each([
      ['omnis', 'omne', 'omnia'],
      ['brevis', 'breve', 'brevia'],
      ['gravis', 'grave', 'gravia'],
      ['similis', 'simile', 'similia'],
    ])('%s retorna declinação completa de adjetivo de 2ª classe', (word, nSg, nPl) => {
      const ov = lookupParadigmaCompleto('la', word);
      expect(ov).toBeDefined();
      expect(ov?.kindId).toBe('adjective');
      expect(ov?.tables.length).toBe(1);

      const res = JSON.parse(
        ScriptoriumGrammar.resolveGrammar(JSON.stringify({ query: word, lang: 'la', appLanguage: 'pt' })),
      ) as { paradigm: { tables: { caption: string; rows: string[][] }[] } | null };
      expect(res.paradigm).not.toBeNull();
      const nomRow = res.paradigm?.tables[0]?.rows.find((r) => r[0] === 'nominativo');
      expect(nomRow?.[2]).toBe(nSg);
      expect(nomRow?.[4]).toBe(nPl);
    });
  });
});
