import { describe, expect, it } from 'bun:test';
import { analyzeHebrewWord } from './engines/heb';

const cells = (w: string) => new Set(analyzeHebrewWord(w).tables.flatMap((t) => t.rows.flatMap((r) => r.slice(1))));

describe('verbos pe-gutural', () => {
  it('אמר: pe-aleph quiescente', () => {
    const c = cells('אמר');
    for (const f of ['יֹאמַר', 'תֹּאמַר', 'אֹמַר', 'יֹאמְרוּ', 'נֹאמַר', 'וַיֹּאמֶר', 'וַיֹּאמְרוּ', 'וָאֹמַר', 'לֵאמֹר', 'אֱמֹר', 'נֶאֱמַר', 'יֵאָמֵר', 'אֲמַרְתֶּם']) {
      expect(c.has(f), f).toBe(true);
    }
    expect(c.has('יִאְמֹר')).toBe(false);
  });

  it('עמד: sheva composto e vogal do prefixo', () => {
    const c = cells('עמד');
    for (const f of ['יַעֲמֹד', 'יַעַמְדוּ', 'אֶעֱמֹד', 'וַיַּעֲמֹד', 'וָאֶעֱמֹד', 'נֶעֱמַד', 'יֵעָמֵד', 'הֶעֱמִיד', 'יַעֲמִיד', 'הַעֲמֵד', 'הָעֳמַד']) {
      expect(c.has(f), f).toBe(true);
    }
  });

  it('היה continua com hireq e sheva mudo', () => {
    const c = cells('היה');
    expect(c.has('לִהְיוֹת')).toBe(true);
  });
});
