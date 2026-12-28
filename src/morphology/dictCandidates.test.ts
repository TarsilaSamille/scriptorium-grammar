import { describe, expect, it } from 'bun:test';
import { dictCandidates, hebrewRootCandidates } from './dictCandidates';

describe('hebrewRootCandidates', () => {
  it('does not strip non-prefix consonants or invalid prefix vowels down to 2 letters', () => {
    expect(hebrewRootCandidates('אֶמְצָא')).not.toContain('צא');
    expect(hebrewRootCandidates('אֶמְצָא')).toContain('אֶמְצָא');

    expect(hebrewRootCandidates('מָצָאתָ')).not.toContain('את');
    expect(hebrewRootCandidates('מָצָאתָ')).toContain('מָצָאתָ');

    expect(hebrewRootCandidates('כְּלִי')).not.toContain('לי');
    expect(hebrewRootCandidates('כְּלִי')).toContain('כְּלִי');

    expect(hebrewRootCandidates('חֶרֶב')).not.toContain('רב');
    expect(hebrewRootCandidates('חֶרֶב')).toContain('חֶרֶב');
  });

  it('strips valid Hebrew prefixes when vowel and remaining length rules hold', () => {
    expect(hebrewRootCandidates('הַדָּם')).toContain('דָּם');
    expect(hebrewRootCandidates('בְּרֵאשִׁית')).toContain('רֵאשִׁית');
    expect(hebrewRootCandidates('וּמִן')).toContain('מִן');
  });

  it('is exposed consistently through dictCandidates', () => {
    expect(dictCandidates('heb', 'אֶמְצָא')).toEqual(hebrewRootCandidates('אֶמְצָא'));
    expect(dictCandidates('he', 'בְּרֵאשִׁית')).toContain('רֵאשִׁית');
  });
});
