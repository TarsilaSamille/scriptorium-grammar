import { hasPriorityGloss, staticGloss, glossInLanguage } from '../bible-reader-web/src/lib/dictionary/staticGlosses.ts';

const formas = ['פְּנֵי', 'פנים', 'עֶרֶב', 'ערב', 'פָּנִים', 'פָּנִ֣ים', 'פָּנִ֔ים', 'עֶ֫רֶב'];
for (const f of formas) {
  const priority = hasPriorityGloss('heb', f);
  const gloss = staticGloss('heb', f, 'en');
  const filtered = glossInLanguage(gloss ?? '', 'en');
  console.log(f, '-> priority:', priority, 'gloss:', gloss, 'filtered:', filtered);
}
