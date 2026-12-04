import { describe, expect, it } from 'bun:test';
import { loadMorph } from './adapters';

describe('heb: כתב Pa’al/Nif’al pointing', () => {
  it('generates canonical dagesh marks in imperatives, qatal, and participles', async () => {
    const heb = await loadMorph('heb');
    const analysis = heb.analyze('כתב');
    expect(analysis?.gloss).toBe('escrever');

    const paalPast = analysis?.tables.find((t) => t.caption.startsWith('Passado (qatal) — Pa'));
    expect(paalPast?.rows[0][1]).toBe('כָּתַב');
    expect(paalPast?.rows[1][1]).toBe('כָּתְבָה');
    expect(paalPast?.rows[5][1]).toBe('כָּתְבוּ');
    expect(paalPast?.rows[7][1]).toBe('כְּתַבְתֶּם');

    const nifalPast = analysis?.tables.find((t) => t.caption.startsWith('Passado (qatal) — Nif'));
    expect(nifalPast?.rows[0][1]).toBe('נִכְתַּב');
    expect(nifalPast?.rows[5][1]).toBe('נִכְתְּבוּ');

    const paalForms = analysis?.tables.find((t) =>
      t.caption.startsWith('Imperativo · infinitivo · particípio — Pa'),
    );
    const paalImperative = paalForms?.rows.find((row) => row[0] === 'imperativo');
    expect(paalImperative?.slice(1)).toEqual(['כְּתֹב', 'כִּתְבִי', 'כִּתְבוּ', 'כְּתֹבְנָה']);
    expect(paalForms?.rows.find((row) => row[0] === 'particípio ativo')?.slice(1)).toEqual([
      'כּוֹתֵב',
      'כּוֹתֶבֶת',
      'כּוֹתְבִים',
      'כּוֹתְבוֹת',
    ]);
    expect(paalForms?.rows.find((row) => row[0] === 'particípio passivo')?.slice(1)).toEqual([
      'כָּתוּב',
      'כְּתוּבָה',
      'כְּתוּבִים',
      'כְּתוּבוֹת',
    ]);

    const nifalForms = analysis?.tables.find((t) =>
      t.caption.startsWith('Imperativo · infinitivo · particípio — Nif'),
    );
    const nifalImperative = nifalForms?.rows.find((row) => row[0] === 'imperativo');
    expect(nifalImperative?.slice(1)).toEqual(['הִכָּתֵב', 'הִכָּתְבִי', 'הִכָּתְבוּ', 'הִכָּתֵבְנָה']);
    expect(nifalForms?.rows.find((row) => row[0].startsWith('particípio'))?.slice(1)).toEqual([
      'נִכְתָּב',
      'נִכְתֶּבֶת',
      'נִכְתָּבִים',
      'נִכְתָּבוֹת',
    ]);
  });
});
