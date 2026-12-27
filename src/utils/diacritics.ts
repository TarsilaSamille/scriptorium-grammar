/**
 * Tira as marcas combinantes — o que faz "λόγος" virar "λογος" e "שָׁלוֹם"
 * virar "שלום" — para que duas grafias da mesma palavra casem.
 *
 * A lista de marcas aparecia escrita à mão em seis lugares, e em DUAS
 * variantes que não são a mesma coisa:
 *
 * - A primeira inclui o intervalo árabe (harakat e tatweel, U+0640–U+065F,
 *   U+0670 e os diacríticos 조합). É a que os motores de morfologia usam:
 *   o lema árabe precisa perder a vocalização para casar com a forma do
 *   texto, que não a tem.
 * - A segunda NÃO inclui o árabe. É a que `lib/grammar/forms.ts` e o quadro
 *   de paradigma usam: lá a forma hebraica é comparada com o lema ANALÍTICO,
 *   que tem niqqud mas não tem vocalização — tirar o árabe junto apagaria
 *   informação que a tabela precisa mostrar.
 *
 * Misturar as duas não é um detalhe: muda o lema que a tela mostra.
 */

// As marcas combinantes e os sinais de pontuação não-latinhos, COM o
// intervalo árabe.
const MARKS = /[̀-ͯ᪰-᫿᷀-᷿⃐-⃿֑-ׇـً-ٰٟ]/g;

// O mesmo, SEM o intervalo árabe.
const MARKS_NO_ARABIC = /[̀-ͯ᪰-᫿᷀-᷿⃐-⃿֑-ׇ]/g;

const NON_ASCII = /[^\x00-\x7F]/;

/**
 * NFD → tira as marcas → NFC → minúsculas.
 *
 * Usada por `morphology/properNouns` e `morphology/government`, que
 * normalizam a partir da forma já decomposta.
 */
export const normWithoutMarks = (s: string): string =>
  NON_ASCII.test(s) ? s.normalize('NFD').replace(MARKS, '').normalize('NFC').toLowerCase() : s.toLowerCase();

/**
 * NFC → NFD → tira as marcas → NFC → minúsculas.
 *
 * Usada por `morphology/fullIndex` e `morphology/morphologyLookup`. A
 * normalização NFC antes do NFD importa: ela reordena as marcas combinantes
 * antes de elas serem removidas, e a ordem delas é o que decide se o
 * resultado recombina igual ao original.
 */
export const bareKey = (s: string): string =>
  NON_ASCII.test(s)
    ? s.normalize('NFC').normalize('NFD').replace(MARKS, '').normalize('NFC').toLowerCase()
    : s.toLowerCase();

/**
 * NFD → tira as marcas (sem o árabe) → NFC.
 *
 * Sem minúsculas: `lib/grammar/forms.ts` compara o lema analítico com a
 * forma do texto, e as duas diferem também pela caixa.
 */
export const normWithoutMarksNoArabic = (s: string): string =>
  NON_ASCII.test(s) ? s.normalize('NFD').replace(MARKS_NO_ARABIC, '').normalize('NFC') : s;

/**
 * NFC → NFD → tira as marcas (sem o árabe) → NFC → minúsculas.
 *
 * A variante do quadro de paradigma, que compara a forma buscada com a
 * que está na tabela.
 */
export const bareKeyNoArabic = (s: string): string =>
  NON_ASCII.test(s)
    ? s.normalize('NFC').normalize('NFD').replace(MARKS_NO_ARABIC, '').normalize('NFC').toLowerCase()
    : s.toLowerCase();
