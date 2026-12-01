import { glossInLanguage, staticGloss, hasPriorityGloss } from '../bible-reader-web/src/lib/dictionary/staticGlosses.ts';

// Testar as formas exatas do WLC
const formas = ['פְּנֵי', 'פנים', 'עֶרֶב', 'ערב'];
for (const f of formas) {
  const gloss = staticGloss('heb', f, 'en');
  const priority = hasPriorityGloss('heb', f);
  const filtered = glossInLanguage(gloss ?? '', 'en');
  console.log(f, '->', { gloss, priority, filtered });
}
