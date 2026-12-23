import { describe, expect, it } from 'bun:test';
import { loadMorph, type LangTab } from '../adapters';

// ERR-154: formas do texto bíblico que têm de estar na tabela do verbo.
const CASOS: [LangTab, string, string[], string[]][] = [
  ['pt', 'falar', ['falara', 'faláramos', 'falares', 'falada', 'faladas'], []],
  ['pt', 'fazer', ['fizera', 'fizéreis', 'fazeres', 'feitas'], []],
  ['pt', 'sair', ['saíra', 'saíres', 'saírem', 'sairmos'], []],
  ['pt', 'pôr', ['pusera', 'pores', 'porem', 'postas'], []],
  ['pt', 'aprazer', ['aprouve', 'aprouver'], ['aprazeu']],
  ['es', 'hablar', ['hablare', 'habláremos', 'hablaren'], []],
  ['es', 'venir', ['viniere', 'viniéremos'], []],
  ['es', 'enviar', ['envía', 'envíen', 'enviamos', 'enviemos'], ['envia', 'envien']],
  ['es', 'reunir', ['reúne', 'reúnan', 'reunimos'], ['reune']],
  ['es', 'convertir', ['convirtió', 'convirtieron', 'convertimos'], ['convertió', 'convertieron']],
  ['es', 'apacentar', ['apacienta', 'apacentamos'], ['apacenta']],
  ['es', 'oír', ['oíd', 'oída', 'oyere'], ['oid']],
  ['fr', 'livrer', ['livrée', 'livrés', 'livrât', 'livrassent'], []],
  ['fr', 'détruire', ['détruite', 'détruits'], []],
  ['fr', 'régner', ['règne', 'règnent', 'régnera'], ['régne', 'régnent']],
  ['fr', 'pécher', ['pèche', 'péchons'], ['péche']],
  ['fr', 'payer', ['paie', 'paye', 'paiera', 'paierais'], []],
  ['fr', 'croître', ['croissez', 'croissent', 'crût'], ['croîtons']],
  ['fr', 'paître', ['paissent', 'paissait'], ['paîtent']],
  ['it', 'dare', ['dar'], []],
  ['it', 'credere', ['credette', 'credettero', 'creder'], []],
  ['it', 'udire', ['udrà', 'udirà'], []],
  ['it', 'morire', ['morrà'], []],
  ['it', 'compiere', ['compì', 'compirà'], ['compierà']],
  ['it', 'rallegrarsi', ['rallegrarono', 'rallegravano'], ['rallegrarsii']],
  ['it', 'soccombere', ['soccombe', 'soccomberà'], ['soccombevo e']],
  ['en', 'speak', ['spake', 'speakest', 'spakest'], []],
  ['en', 'know', ['knowest', 'knewest'], []],
  ['en', 'walk', ['walkest', 'walkedst'], []],
  ['en', 'say', ['saidst', 'sayest'], []],
  ['en', 'get', ['gat'], []],
  ['en', 'show', ['shew', 'shewed', 'sheweth'], []],
  ['en', 'plead', ['pleaded', 'pleadeth'], []],
  ['en', 'render', ['rendered', 'rendering'], ['rent']],
];

describe('formas derivadas nas tabelas de verbo', () => {
  for (const [lang, verbo, sim, nao] of CASOS)
    it(`${lang}: ${verbo}`, async () => {
      const m = await loadMorph(lang);
      const formas = new Set(m.analyze(verbo, { posHint: 'verb' })?.tables.flatMap((t) => t.rows.flat().flatMap((c) => c.split(' / '))));
      for (const f of sim) expect([...formas]).toContain(f);
      for (const f of nao) expect([...formas]).not.toContain(f);
    });
});
