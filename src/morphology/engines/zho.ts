// Motor de chinês (offline-first, leve).
// Sem segmentador pesado: analisa por caractere (pinyin via pinyin-pro, que
// já vai no bundle principal) + nomes próprios frequentes com significado.
// As definições por forma vêm do dicionário offline (FormCell), como nas
// outras línguas — aqui entra a leitura (pinyin) e a quebra por caractere.

import { pinyin } from 'pinyin-pro';
import { table, type MorphTable } from '../morph-common';
import type { WordClassId } from '../wordClasses';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

export type ChineseKind = 'word' | 'proper' | 'unknown';

const ZH_CLASS_MAP: Record<string, WordClassId> = {
  說: 'verb',
  说: 'verb',
  沒有: 'verb',
  没有: 'verb',
  算不得: 'verb',
  凡事: 'pronoun',
  如今: 'adverb',
  雖然: 'conjunction',
  虽然: 'conjunction',
  若是: 'conjunction',
};

export interface ChineseAnalysis {
  lemma: string;
  kind: ChineseKind;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
}

export const wiktionaryUrlZh = (lemma: string): string => wiktionaryUrl(lemma, 'Chinese');

export const CHINESE_KIND_LABEL: Record<ChineseKind, string> = {
  word: 'Palavra (por caractere)',
  proper: 'Nome próprio',
  unknown: '—',
};

const isHan = (ch: string) => /[一-鿿豈-﫿]/.test(ch);
const isPunct = (ch: string) => /[\s、。！？「」『』（），．·…—–!?,.;:'"()[\]]/.test(ch);

// Nomes próprios frequentes (CUV): forma → [pinyin, significado].
const ZH_PROPER: Record<string, [string, string]> = {
  耶稣: ['Yēsū', 'Jesus'],
  耶穌: ['Yēsū', 'Jesus'],
  基督: ['Jīdū', 'Cristo (o Ungido)'],
  上帝: ['Shàngdì', 'Deus'],
  耶和华: ['Yēhéhuá', 'o SENHOR (Javé)'],
  耶和華: ['Yēhéhuá', 'o SENHOR (Javé)'],
  以色列: ['Yǐsèliè', 'Israel'],
  摩西: ['Móxī', 'Moisés'],
  大卫: ['Dàwèi', 'Davi'],
  大衛: ['Dàwèi', 'Davi'],
  亚伯拉罕: ['Yàbólāhǎn', 'Abraão'],
  亞伯拉罕: ['Yàbólāhǎn', 'Abraão'],
  保罗: ['Bǎoluó', 'Paulo'],
  保羅: ['Bǎoluó', 'Paulo'],
  彼得: ['Bǐdé', 'Pedro'],
  约翰: ['Yuēhàn', 'João'],
  約翰: ['Yuēhàn', 'João'],
  马利亚: ['Mǎlìyà', 'Maria'],
  馬利亞: ['Mǎlìyà', 'Maria'],
  耶路撒冷: ['Yēlùsǎlěng', 'Jerusalém'],
  伯利恒: ['Bólìhéng', 'Belém (“casa do pão”)'],
  伯利恆: ['Bólìhéng', 'Belém (“casa do pão”)'],
  埃及: ['Āijí', 'Egito'],
  巴比伦: ['Bābǐlún', 'Babilônia'],
  巴比倫: ['Bābǐlún', 'Babilônia'],
  约瑟: ['Yuēsè', 'José'],
  約瑟: ['Yuēsè', 'José'],
  雅各: ['Yǎgè', 'Jacó'],
  以撒: ['Yǐsǎ', 'Isaque'],
  撒拉: ['Sǎlā', 'Sara'],
  挪亚: ['Nuóyà', 'Noé'],
  挪亞: ['Nuóyà', 'Noé'],
  亚当: ['Yàdāng', 'Adão'],
  亞當: ['Yàdāng', 'Adão'],
  夏娃: ['Xiàwá', 'Eva'],
  该隐: ['Gāiyǐn', 'Caim'],
  該隱: ['Gāiyǐn', 'Caim'],
  亚伯: ['Yàbó', 'Abel'],
  亞伯: ['Yàbó', 'Abel'],
};

function py(ch: string): string {
  if (ch === '著') return 'zhe';
  try {
    return pinyin(ch, { toneType: 'symbol' }) || ch;
  } catch {
    return ch;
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
          'Nome próprio transliterado: sem gênero, número ou caso.',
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
  const rows = han.map((ch) => [ch, py(ch)]);
  // A palavra composta também precisa ser uma célula: é o que veio do popup
  // do leitor (initialForm) e o que as ocorrências contam (ex.: 雖然, 凡事).
  if (word.length > 1) rows.unshift([word, han.map(py).join(' ')]);
  const resolvedWc =
    opts?.posHint && opts.posHint !== 'proper'
      ? opts.posHint
      : (ZH_CLASS_MAP[word] ?? ZH_CLASS_MAP[han.join('')]);
  const charTable = table(
    `Caracteres — ${word}`,
    ['caractere', 'pinyin'],
    rows,
    'Toque num caractere para ver o dicionário (definição por forma).',
    'Caracteres',
  );
  return {
    lemma: word,
    kind: 'word',
    tables: [resolvedWc ? { ...charTable, wordClass: resolvedWc } : charTable],
    notes: [
      `Leitura: ${han.map(py).join(' ')}.`,
      'Chinês não flexiona: tempo/aspecto vão em partículas (了, 过, 在) e o sentido, nos caracteres.',
    ],
  };
}
