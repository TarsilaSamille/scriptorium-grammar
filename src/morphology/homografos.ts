/**
 * Forma exata do texto → classe, quando a lista de palavras fechadas (que ignora
 * vogais e sinais) confunde duas palavras: עֹשֶׁר "riqueza" × עֶשֶׂר "dez".
 */
import type { WordClassId } from './wordClasses';
import HOMOGRAFOS_ar from '../../tabelas/ar/homografos-classe.json';
import HOMOGRAFOS_heb from '../../tabelas/heb/homografos-classe.json';
import HOMOGRAFOS_ja from '../../tabelas/ja/homografos-classe.json';
import HOMOGRAFOS_ko from '../../tabelas/ko/homografos-classe.json';
import HOMOGRAFOS_la from '../../tabelas/la/homografos-classe.json';

const HOMOGRAFOS: Record<string, Record<string, string>> = {
  ar: HOMOGRAFOS_ar,
  heb: HOMOGRAFOS_heb,
  ja: HOMOGRAFOS_ja,
  ko: HOMOGRAFOS_ko,
  la: HOMOGRAFOS_la,
};

export function classeDoHomografo(lang: string, forma?: string | null): WordClassId | null {
  const mapa = HOMOGRAFOS[lang];
  if (!mapa || !forma) return null;
  const f = forma.trim().normalize('NFC');
  for (const [k, v] of Object.entries(mapa)) if (k.normalize('NFC') === f) return v as WordClassId;
  return null;
}
