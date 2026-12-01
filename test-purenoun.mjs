import { loadMorph } from './src/morphology/adapters.ts';
import { lookupInLang } from '../../bible-reader-web/src/lib/dictionary/loadDict.ts';

// We need to check if '말' is in the Korean dictionary as a noun
// The pureNounOf function uses lookupInLang

// First, let's see what the Korean dictionary has for '말'
// We need to load the dictionary
const dict = await lookupInLang('ko', '말');
console.log('lookupInLang(ko, 말):', JSON.stringify(dict, null, 2));

// Also check '믿da'
const dict2 = await lookupInLang('ko', '믿다');
console.log('lookupInLang(ko, 믿다):', JSON.stringify(dict2, null, 2));
