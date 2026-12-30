// Motor de chinês (offline-first, leve).
// Sem segmentador pesado: analisa por caractere (pinyin via pinyin-pro, que
// já vai no bundle principal) + nomes próprios frequentes com significado.
// As definições por forma vêm do dicionário offline (FormCell), como nas
// outras línguas — aqui entra a leitura (pinyin) e a quebra por caractere.

import { semProto } from '../semProto';
import ZH_CLASS_MAP_JSON from '../../../tabelas/zh/classe-por-palavra.json';
import ZH_READING_JSON from '../../../tabelas/zh/leituras.json';
import ZH_GLoss_JSON from '../../../tabelas/zh/glosas-motor.json';
import CHINESE_KIND_LABEL_JSON from '../../../tabelas/zh/rotulos.json';
import ZH_PROPER_JSON from '../../../tabelas/zh/nomes-proprios.json';
import ZH_CLASSIFIERS_JSON from '../../../tabelas/zh/classificadores.json';
import ZH_COMPOSTOS_JSON from '../../../tabelas/zh/compostos.json';
import ZH_CLASSES_FECHADAS_JSON from '../../../tabelas/zh/classes-fechadas.json';
import { pinyin } from 'pinyin-pro';
const ZH_CLASSIFIERS = semProto(ZH_CLASSIFIERS_JSON);
export const ZH_COMPOSTOS: ReadonlySet<string> = new Set<string>(ZH_COMPOSTOS_JSON as string[]);
import { table, type MorphTable } from '../morph-common';
import type { WordClassId } from '../wordClasses';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type ChineseKind = 'word' | 'classifier' | 'proper' | 'unknown';

const ZH_CLASS_MAP: Record<string, WordClassId> = semProto(ZH_CLASS_MAP_JSON) as unknown as Record<string, WordClassId>;

// Leituras curadas: o pinyin-pro escolhe hào (verbo "gostar") para 好 em
// contextos onde o texto bíblico usa hǎo (adjetivo "bom").
const ZH_READING: Record<string, string> = semProto(ZH_READING_JSON) as unknown as Record<string, string>;

/** Glosas curadas para segmentos que o fallback de dicionário não alcança. */
const ZH_GLoss: Record<string, string> = semProto(ZH_GLoss_JSON) as unknown as Record<string, string>;

export interface ChineseAnalysis {
  lemma: string;
  kind: ChineseKind;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
  /** Classe curada (起初 advérbio, 祈禱 verbo) para o cabeçalho. */
  wordClass?: WordClassId;
}

export const wiktionaryUrlZh = (lemma: string): string => wiktionaryUrl(lemma, 'Chinese');

export const CHINESE_KIND_LABEL: Record<ChineseKind, string> = semProto(CHINESE_KIND_LABEL_JSON) as unknown as Record<ChineseKind, string>;

const isHan = (ch: string) => /[一-鿿豈-﫿]/.test(ch);
const isPunct = (ch: string) => /[\s、。！？「」『』（），．·…—–!?,.;:'"()[\]]/.test(ch);

// Nomes próprios frequentes (CUV): forma → [pinyin, significado].
const ZH_PROPER: Record<string, [string, string]> = semProto(ZH_PROPER_JSON) as unknown as Record<string, [string, string]>;

function py(ch: string): string {
  // Nunca devolver o próprio hanzi como translit: a leitura tem de vir do
  // pinyin/dicionário. Overrides de partículas (著 → zhe) também ficam no JSON.
  try {
    return pinyin(ch, { toneType: 'symbol' }) || '';
  } catch {
    return '';
  }
}

export function analyzeChineseWord(
  input: string,
  opts?: { posHint?: WordClassId | 'proper' | null },
): ChineseAnalysis | null {
  const word = (input || '').trim();
  if (!word) return null;
  const chars = Array.from(word).filter((ch) => !isPunct(ch));
  if (!chars.length) return null;
  const proper = ZH_PROPER[word] ?? ZH_PROPER[chars.join('')];
  if (proper) {
    const [reading, gloss] = proper;
    return {
      lemma: word,
      kind: 'proper',
      gloss,
      tables: [
        table(
          `Nome próprio — ${word}`,
          ['campo', 'valor'],
          [
            ['leitura', reading],
            ['significado', gloss],
            ['flexão', 'invariável (chinês não flexiona)'],
          ],
          word === '上帝'
            ? 'Termo chinês nativo para Deus: sem gênero, número ou caso.'
            : 'Nome próprio transliterado: sem gênero, número ou caso.',
          'Nome próprio',
        ),
      ],
      notes: ['Chinês não tem flexão — a gramática aqui é leitura (pinyin) + significado.'],
    };
  }
  const han = chars.filter(isHan);
  if (!han.length) {
    return { lemma: word, kind: 'unknown', tables: [], notes: ['Sem hanzi para analisar.'] };
  }
  const reading = (s: string) => ZH_READING[s] ?? py(s);
  // ERR-152: o verbete marcado como nome próprio (posHint 'proper') era
  // descartado e o nome caía como palavra comum caractere a caractere.
  if (opts?.posHint === 'proper') {
    const r = ZH_READING[word] ?? han.map(reading).join(' ');
    return {
      lemma: word,
      kind: 'proper',
      tables: [
        table(
          `Nome próprio — ${word}`,
          ['campo', 'valor'],
          [
            ['leitura', r],
            ['flexão', 'invariável (chinês não flexiona)'],
          ],
          word === '上帝'
            ? 'Termo chinês nativo para Deus: sem gênero, número ou caso.'
            : 'Nome próprio transliterado: sem gênero, número ou caso.',
          'Nome próprio',
        ),
      ],
      notes: ['Chinês não tem flexão — a gramática aqui é leitura (pinyin) + significado.'],
    };
  }
  const rows = han.map((ch) => [ch, reading(ch)]);
  // A palavra composta também precisa ser uma célula: é o que veio do popup
  // do leitor (initialForm) e o que as ocorrências contam (ex.: 雖然, 凡事).
  if (word.length > 1) rows.unshift([word, ZH_READING[word] ?? han.map(reading).join(' ')]);
  const resolvedWc =
    opts?.posHint ? opts.posHint : (ZH_CLASS_MAP[word] ?? ZH_CLASS_MAP[han.join('')]);
  const charTable = table(
    `Caracteres — ${word}`,
    ['caractere', 'pinyin'],
    rows,
    'Toque num caractere para ver o dicionário (definição por forma).',
    'Caracteres',
  );
  // ERR-254 (reteste 24/12): 個 é classificador (量詞), não partícula; a
  // tela mostrava as três tabelas de partículas sem 個 nelas.
  const clf = (ZH_CLASSIFIERS as Record<string, { pinyin: string; uso: string; exemplo: string } | undefined>)[word];
  const clfTables = clf
    ? [
        table(
          `量詞 (classificador) — ${word}`,
          ['campo', 'valor'],
          [
            ['leitura', clf.pinyin],
            ['uso', clf.uso],
            ['exemplo', clf.exemplo],
          ],
          'Entre o número (ou 這/那) e o substantivo vai um classificador: 一個人, 這本書. Não é partícula nem tem flexão.',
          'Classificador',
        ),
      ]
    : [];
  const prepData = (ZH_CLASSES_FECHADAS_JSON as Record<string, Array<{ caption: string; head: string[]; rows: string[][]; note?: string }>>).preposition;
  const prepTables =
    resolvedWc === 'preposition' && Array.isArray(prepData)
      ? prepData.map((t) => ({ ...table(t.caption, t.head, t.rows, t.note, 'Preposição'), wordClass: resolvedWc }))
      : [];
  return {
    lemma: word,
    kind: clf ? 'classifier' : 'word',
    ...(resolvedWc ? { wordClass: resolvedWc } : {}),
    tables: [...clfTables, ...prepTables, resolvedWc ? { ...charTable, wordClass: resolvedWc } : charTable],
    gloss: ZH_GLoss[word],
    notes: [
      `Leitura: ${ZH_READING[word] ?? han.map(reading).join(' ')}.`,
      'Chinês não flexiona: tempo/aspecto vão em partículas (了, 過, 在) e o sentido, nos caracteres.',
    ],
  };
}
