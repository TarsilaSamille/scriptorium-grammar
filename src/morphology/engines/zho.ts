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
  創造: 'verb',
  创造: 'verb',
  好: 'adjective',
  這是: 'pronoun',
  这是: 'pronoun',
  的: 'particle',
  // ERR-75: segmentos do Intl.Segmenter('zh') que não batem com chaves do
  // dicionário e precisam de classe curada.
  起初: 'adverb',
  為甚麼: 'pronoun',
  为什么: 'pronoun',
  // ERR-124/142 (QA): classe no cabeçalho.
  有福: 'adjective',
  必得: 'verb',
  祈禱: 'verb',
  祈祷: 'verb',
  了: 'particle',
  著: 'particle',
  着: 'particle',
};

// Leituras curadas: o pinyin-pro escolhe hào (verbo "gostar") para 好 em
// contextos onde o texto bíblico usa hǎo (adjetivo "bom").
const ZH_READING: Record<string, string> = {
  好: 'hǎo',
  創造: 'chuàng zào',
  创造: 'chuàng zào',
  這是: 'zhè shì',
  这是: 'zhè shì',
  的: 'de',
  // ERR-75: polifônicos da CUV — leitura contextual, não a padrão do pinyin-pro.
  為甚麼: 'wèi shén me',
  为什么: 'wèi shén me',
  了: 'le',
  著: 'zhe',
};

/** Glosas curadas para segmentos que o fallback de dicionário não alcança. */
const ZH_GLoss: Record<string, string> = {
  起初: 'no princípio; primeiramente',
  為甚麼: 'por quê?',
  为什么: 'por quê?',
  地: 'terra; chão (também partícula adverbial -地)',
  有福: 'bem-aventurado; feliz',
  必得: 'certamente obterá; receberá',
  祈禱: 'orar; oração',
  祈祷: 'orar; oração',
  了: 'partícula de aspecto perfectivo (le)',
  著: 'partícula de aspecto durativo (zhe)',
};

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
          'Nome próprio transliterado: sem gênero, número ou caso.',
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
    ...(resolvedWc ? { wordClass: resolvedWc } : {}),
    tables: [resolvedWc ? { ...charTable, wordClass: resolvedWc } : charTable],
    gloss: ZH_GLoss[word],
    notes: [
      `Leitura: ${ZH_READING[word] ?? han.map(reading).join(' ')}.`,
      'Chinês não flexiona: tempo/aspecto vão em partículas (了, 過, 在) e o sentido, nos caracteres.',
    ],
  };
}
