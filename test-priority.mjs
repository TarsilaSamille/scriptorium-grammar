import { hasPriorityGloss, staticGloss } from '../bible-reader-web/src/lib/dictionary/staticGlosses.ts';

const formas = ['פְּנֵי', 'פנים', 'עֶרֶב', 'ערב'];
for (const f of formas) {
  const priority = hasPriorityGloss('heb', f);
  const gloss = staticGloss('heb', f, 'en');
  console.log(f, '-> priority:', priority, 'gloss:', gloss);
}
