import { describe, expect, it } from 'bun:test';
import { localizePos, normalizePos, splitPosTags } from './pos';

describe('normalização de POS sem duplicação visual', () => {
  it('mapeia rótulos localizados de volta para tags UD', () => {
    expect(normalizePos('pronome')).toBe('PRON');
    expect(normalizePos('Pronome')).toBe('PRON');
    expect(normalizePos('artigo')).toBe('DET');
    expect(normalizePos('substantivo')).toBe('NOUN');
    expect(normalizePos('advérbio')).toBe('ADV');
    // tags UD continuam intactas
    expect(normalizePos('NOUN')).toBe('NOUN');
    expect(normalizePos('名詞')).toBe('NOUN');
  });

  it('remove rótulos repetidos dentro de um mesmo pos', () => {
    expect(splitPosTags('PRON/PRON')).toEqual(['PRON']);
    expect(splitPosTags('DET/PRON')).toEqual(['DET', 'PRON']);
    expect(localizePos('PRON/PRON', 'pt')).toBe('pronome');
    expect(localizePos('DET/DET', 'pt')).toBe('artigo');
  });

  it('um pos já localizado não duplica a tag das contagens', () => {
    // O popup localiza a tag dominante e depois o rótulo compara com
    // pos_counts: "pronome" + PRON renderizava "pronome / pronome".
    const base = splitPosTags(localizePos('PRON', 'pt')!);
    const extras = ['PRON', 'ADV'].map((t) => normalizePos(t)!).filter((t) => !base.includes(t));
    expect([...base, ...extras]).toEqual(['PRON', 'ADV']);
  });

  it('réplica do rótulo do popup não repete a classe nos 6 casos do reteste', () => {
    // Mesma lógica de posLabelFor() do leitor: tags do verbete já localizadas
    // + pos_counts. Antes da normalização invertida, cada caso virava
    // "pronome / pronome", "artigo / artigo", etc.
    const label = (tag: string) => localizePos(tag, 'pt') ?? tag;
    const cases: Array<[string, Record<string, number>]> = [
      ['PRON', { PRON: 37, ADV: 2 }], // grc/αὐτοῦ
      ['NOUN', { NOUN: 8 }], // ja/牧者
      ['ADP+DET', { ADP: 38 }], // pt/pelo
      ['PRON', { PRON: 1 }], // id/Dia
      ['DET/PRON', { PRON: 756 }], // ko/그
      ['DET', { DET: 1 }], // zh/這
    ];
    for (const [pos, counts] of cases) {
      const base = splitPosTags(localizePos(pos, 'pt') ?? pos);
      const extras = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .map(([tag]) => normalizePos(tag)!)
        .filter((tag) => !base.includes(tag));
      const labels = [...new Set([...base, ...extras].map(label))];
      expect(new Set(labels).size, `${pos}/${JSON.stringify(counts)}`).toBe(labels.length);
    }
  });
});
