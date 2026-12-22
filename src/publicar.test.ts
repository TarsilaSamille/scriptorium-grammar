import { expect, it } from 'bun:test';
import { proximaTag } from '../scripts/lib/publicar';

it('a versão nova segue a última do dia, sem confundir .9 com .10', () => {
  const dia = new Date(2026, 11, 22);
  expect(proximaTag([], dia)).toBe('v2026.12.22.1');
  expect(proximaTag(['v2026.12.22.9', 'v2026.12.22.10', 'v2026.12.21.40'], dia)).toBe('v2026.12.22.11');
});
