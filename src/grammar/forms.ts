// Derivacao das formas flexionadas de um lema, e a cor de uma secao de tabela.
//
// `generateForms` monta a lista de formas que a busca por forma flexionada vai
// procurar no texto; `sectionHue` da a cada secao ("Indicativo", "Subjuntivo")
// uma matiz estavel, para que o mesmo rotulo seja sempre a mesma cor.

import { analyzeWithProperGate, type MorphAdapter } from '../morphology/adapters';
import type { FlatTable } from '../morphology/analysis';
import { ALL_TABS } from './tabs';
import type { LangTab } from '../morphology/adapters';
import { normWithoutMarksNoArabic } from '../utils/diacritics';
import {
  hasDistinctiveMarks,
  surfaceOccurrenceKey,
  shouldEmitBareProperVariant,
} from '../utils/diacriticPolicy';
import { closedClassFor } from '../morphology/closedClassDetect';
import { closedTables } from '../morphology/classTables';
import { dominantPos } from '../morphology/resolve';
import { semProto } from '../morphology/semProto';
import type { WordClassId } from '../morphology/wordClasses';

const JA_VARIANTS: Record<string, string[]> = semProto({
  さいわい: ['幸い'],
  幸い: ['さいわい'],
  乏しい: ['乏い', '乏し'],
  창조하다: ['창조하시니라', '창조하고', '창조해요', '창조했다'],
});

// Coreano: o sufixo nu da linha "desinência" (다) virava forma pesquisável e o advérbio
// homógrafo roubava a contagem de 믿다 (M2-BUG-02). Para o verbo, só as
// formas verbais atestadas entram — 믿음 "fé" é outro lema. Para a cópula
// 이다, o dicionário não tem a forma nua; as afixadas aparecem em João 1:1.
const KO_VARIANTS: Record<string, string[]> = semProto({
  믿다: [
    '믿지', '믿는', '믿고', '믿어', '믿게', '믿으니', '믿으며', '믿을',
    '믿으라', '믿나이다', '믿느냐', '믿으므로', '믿던', '믿은',
  ],
  이다: ['이라', '이리라', '이시니라', '이심을', '이로소이다'],
});

export function sectionHue(section: string): number {
  let h = 0;
  for (const ch of section) h = (h * 31 + ch.codePointAt(0)!) % 360;
  return h;
}

// Auxiliares que aparecem dentro de células explicativas de paradigma, mas
// não devem virar "forma" na busca de ocorrências.
const AUXILIARY_FORMS = new Set([
  'the', 'a', 'an', 'more', 'most', 'will', 'going', 'to', 'have', 'has', 'had',
  'shall', 'would', 'should', 'can', 'may', 'must', 'did', 'do', 'does', 'been',
  'being', 'not', 'e', 'o', 'a', 'de', 'del', 'la', 'el',
  // Coreano: "창조하지 않다"/"좋지 않다" — 않다 é o auxiliar de negação, não
  // a forma pesquisável (gerava "않다 5/14 ocorrências" no subcabeçalho).
  '않다', '아니다',
  // KO: "믿음" é o substantivo "fé" (outro lema) e "믿" é raiz crua.
  '믿음', '믿',
]);

export const NON_FORM_HEAD_RE =
  /^(nota|notes?|significado|meaning|bedeutung|значение|fun[cç][aã]o|funci[oó]n|funzione|fonction|function|funktion|функция|uso|caso\s+regido|observa[cç][aã]o|leitura|romaniza[cç][aã]o|pinyin|exemplos?|esempio|ejemplo|exemple|atitude|quando|diferen[cç]a|teste|valor|papel|o que |de qual |como se |par \()/i;

export const FORM_COL0_HEAD_RE =
  /^(forma|caractere|car[aá]cter|character|preposi[cç][aã]o|preposition|pr[aä]position|preposizione|preposici[oó]n|pr[eé]position|предлог|conjun[cç][aã]o|conjunction|konjunktion|congiunzione|conjunci[oó]n|conjonction|союз|part[ií]cula|desin[eê]ncia)$/i;

export const SCRIPT_RE: Partial<Record<LangTab, RegExp>> = {
  grc: /[\u0370-\u03FF\u1F00-\u1FFF]/,
  heb: /[\u0590-\u05FF]/,
  ar: /[\u0600-\u06FF]/,
  ru: /[\u0400-\u04FF]/,
  zh: /[\u4E00-\u9FFF]/,
  ja: /[\u3040-\u30FF\u4E00-\u9FFF]/,
  ko: /[\uAC00-\uD7AF]/,
};

export function isFormColumn(headLabel: string | undefined, colIdx: number): boolean {
  const h = (headLabel ?? '').trim();
  if (colIdx === 0) return FORM_COL0_HEAD_RE.test(h);
  return !NON_FORM_HEAD_RE.test(h);
}

/**
 * Extrai as formas pesquisáveis a partir de uma lista de tabelas já resolvida,
 * evitando duplicatas por caixa/diacrítico (ex.: God + god, Jerusalén + jerusalen).
 */
const GREEK_ACCENT_MARKS = /[\u0300\u0301\u0342]/g;

function stripGreekAccent(s: string): string {
  return s.normalize('NFD').replace(GREEK_ACCENT_MARKS, '').normalize('NFC');
}

/** Expande formas de citação de particípio grego (nom. sg. m.) nas formas declinadas comuns. */
export function expandGreekParticipleCell(citationForm: string): string[] {
  const f = citationForm.trim();
  const out = [f];
  if (f.endsWith('ῶν')) {
    const s = stripGreekAccent(f.slice(0, -2));
    out.push(`${s}ῶσα`, `${s}ῶντος`, `${s}ῶντι`, `${s}ῶσαν`, `${s}ῶντα`, `${s}ῶντες`, `${s}ώντων`, `${s}ῶντας`, `${s}ῶσιν`, `${s}ῶσι`, `${s}ώσης`);
  } else if (f.endsWith('ων') && f.length > 3) {
    const s = f.slice(0, -2);
    const bare = stripGreekAccent(s);
    out.push(
      `${s}ουσα`, `${s}ον`, `${s}οντος`, `${s}οντι`, `${s}οντα`, `${s}οντες`, `${s}οντας`,
      `${bare}όντων`, `${s}ουσιν`, `${s}ουσι`, `${bare}ούσης`, `${bare}ούσῃ`, `${bare}ούσαν`,
    );
  } else if (f.endsWith('σας')) {
    const s = f.slice(0, -3);
    const bare = stripGreekAccent(s);
    out.push(`${s}σασα`, `${s}σαν`, `${s}σαντος`, `${s}σαντι`, `${s}σαντα`, `${s}σαντες`, `${bare}σάντων`, `${s}σασαν`, `${s}σασιν`, `${s}σασι`);
  } else if (f.endsWith('κώς')) {
    const s = stripGreekAccent(f.slice(0, -3));
    out.push(`${s}κυῖα`, `${s}κυίας`, `${s}κυῖαν`, `${s}κός`, `${s}κότος`, `${s}κότι`, `${s}κότα`, `${s}κότες`, `${s}κότων`, `${s}κότας`, `${s}κόσι`, `${s}κόσιν`);
  } else if (f.endsWith('μενος')) {
    const s = f.slice(0, -5);
    out.push(`${s}μένη`, `${s}μενον`, `${s}μένου`, `${s}μένης`, `${s}μένον`, `${s}μένοι`, `${s}μένων`, `${s}μένα`, `${s}μένοις`, `${s}μένους`, `${s}μένας`);
  } else if (f.endsWith('θείς')) {
    const s = stripGreekAccent(f.slice(0, -4));
    out.push(`${s}θεῖσα`, `${s}θέν`, `${s}θέντος`, `${s}θέντα`, `${s}θέντες`, `${s}θέντων`, `${s}θέντι`, `${s}θεῖσαν`);
  }
  return [...new Set(out)];
}

const DE_SEPARAVEL_FINAL = /\s(auf|aus|an|ab|ein|mit|nach|vor|zu|zurück|weg|her|hin|fort|dar|nieder|um|los|heim|empor|herab|heraus|hinab|hinaus|hinauf|herauf|herein|hinein|davon|vorüber|wieder)$/i;

export function generateFormsFromTables(
  tables: FlatTable[],
  lemma: string,
  tab: LangTab,
  opts?: { isProper?: boolean; isClosed?: boolean; isVerb?: boolean },
): string[] {
  const cleanLemma = lemma.split(/[;,]/)[0]?.trim() || lemma.trim();
  const hasPointedArabicForms =
    tab === 'ar' &&
    opts?.isVerb &&
    tables.some((t) => t.rows.some((row) => row.some((cell) => hasDistinctiveMarks('ar', cell))));
  const seenKeys = new Set<string>();
  const forms: string[] = [];
  const addForm = (rawTok: string) => {
    const tok = rawTok.trim();
    if (!tok || tok === '-' || tok === '—') return;
    // KO: "믿음" (substantivo fé) e a raiz crua "믿" não são formas do verbo.
    if (tab === 'ko' && (tok === '믿음' || tok === '믿')) return;
    // ERR-227: a partícula solta (이 de 빛이) não é forma da palavra: contá-la
    // trazia os versículos do demonstrativo 이 ("este").
    if (tab === 'ko' && tok !== cleanLemma && /^(이|가|을|를|은|는|의|에|도|와|과|로|으로|에서|께서)$/.test(tok)) return;
    // Reduplicação plena do indonésio (kasih-kasih, raja-raja): desde o
    // reteste de 24/12 (ERR-221) o índice guarda a palavra com hífen inteira,
    // e a busca a procura como chave única (sem herdar a contagem da raiz).
    const key = surfaceOccurrenceKey(tab, tok) || tok.toLowerCase();
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    forms.push(tok);
    // ERR-221: o texto escreve o possessivo de Deus com hífen (firman-Nya,
    // kasih-Mu): a célula firmannya também procura essa grafia.
    const cl = tab === 'id' ? tok.match(/^([a-z]{3,})(nya|ku|mu)$/) : null;
    // Só quando a base é o próprio lema (firman + nya), não palavras que terminam assim.
    if (cl && cl[1] === cleanLemma.toLowerCase()) {
      const hif = `${cl[1]}-${cl[2] === 'nya' ? 'Nya' : cl[2] === 'ku' ? 'Ku' : 'Mu'}`;
      const k2 = surfaceOccurrenceKey(tab, hif);
      if (!seenKeys.has(k2)) {
        seenKeys.add(k2);
        forms.push(hif);
      }
    }
  };

  if (cleanLemma && !(hasPointedArabicForms && !hasDistinctiveMarks('ar', cleanLemma))) {
    addForm(cleanLemma);
  }
  for (const v of JA_VARIANTS[cleanLemma] ?? []) addForm(v);
  for (const v of KO_VARIANTS[cleanLemma] ?? []) addForm(v);

  // ERR-287 (reteste 24/12): no russo o nome próprio declina (Бога, Богу,
  // Иисуса): a tabela de casos também conta, senão só o nominativo tinha número.
  // ERR-674: no alemão, latim e grego o mesmo vale (Gott → Gottes, Götter).
  const properDeclines =
    ['ru', 'de', 'la', 'grc'].includes(tab) &&
    tables.some((t) => t.rows.length > 1 && !/^Nome próprio/i.test(t.caption ?? ''));
  if (opts?.isProper && !properDeclines) {
    if (shouldEmitBareProperVariant(tab) && cleanLemma) {
      const bare = normWithoutMarksNoArabic(cleanLemma);
      if (bare !== cleanLemma) addForm(bare);
    }
    return forms;
  }

  const closed = Boolean(opts?.isClosed);
  const scriptRe = SCRIPT_RE[tab];
  for (const t of tables) {
    // ERR-354: tabela de padrões com exemplos de OUTRAS palavras (بَاب nos
    // plurais quebrados de قَلْب) não é flexão do lema: não entra na busca.
    if (/\(padrões\)|padrão|exemplos?\b/i.test(t.caption) && t.head.some((h) => /exemplo|padrão/i.test(h))) continue;
    for (const row of t.rows) {
      for (let j = 0; j < row.length; j++) {
        if (!isFormColumn(t.head[j], j)) continue;
        const raw = row[j];
        if (!raw || raw === '-' || raw === '—' || raw.includes('·') || /\bTEMA\b/.test(raw)) {
          continue;
        }
        // Alternativas em uma mesma célula (des Anfangs/es) não são uma forma
        // só: separar evita contar 3982 ocorrências da raiz inteira.
        const parts = raw.split(/[,/／]/).flatMap((part) => {
          const optionalSuffix = part.match(/\(([^()]*)\)$/);
          if (optionalSuffix && optionalSuffix[1] && !/\s/.test(optionalSuffix[1])) {
            const base = part.slice(0, optionalSuffix.index);
            return [base, `${base}${optionalSuffix[1]}`];
          }
          return [part.replace(/\([^)]*\)/g, '')];
        });
        for (const p of parts) {
          let tok = p.trim();
          if (!closed && parts.length > 1 && tok.length < (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(tok) ? 2 : 3)) continue;
          // ERR-674: no alemão, tempo composto ("bin … gewesen") e verbo
          // separável ("stehe auf") contam pela frase inteira (todas as
          // palavras no mesmo versículo), não só pela última palavra.
          if (!closed && tab === 'de' && /\s/.test(tok) && (/…/.test(tok) || DE_SEPARAVEL_FINAL.test(tok))) {
            addForm(tok);
            continue;
          }
          if (!closed && /\s/.test(tok)) {
            const words = tok
              .split(/\s+/)
              .map((w) => w.replace(/^[^\p{L}\p{M}]+|[^\p{L}\p{M}]+$/gu, ''))
              .filter((w) => w && !AUXILIARY_FORMS.has(w.toLowerCase()));
            tok = words[words.length - 1] ?? '';
          }
          if (!tok || tok === '-' || tok === '—') continue;
          if (closed && /\s/.test(tok)) {
            if (scriptRe) {
              const head = tok.split(/\s+/)[0] ?? '';
              if (!head || !scriptRe.test(head)) continue;
              tok = head;
            } else {
              // Expressão fechada multi-palavra (fr: "de la") é uma forma
              // válida: descartá-la deixava o partitivo feminino sem contagem.
              addForm(tok);
              continue;
            }
          }
          if (closed && scriptRe && !scriptRe.test(tok)) continue;
          addForm(tok);
          if (tab === 'grc' && /partic[ií]p/i.test(`${t.caption} ${t.section ?? ''}`)) {
            for (const inflected of expandGreekParticipleCell(tok)) addForm(inflected);
          }
        }
      }
    }
  }
  return forms;
}

// Gera todas as formas flexionadas a partir da análise morfológica
export function generateForms(
  adapter: MorphAdapter,
  lemma: string,
  appLang: string,
  stem?: string,
  tab?: LangTab,
  wordClass?: WordClassId | null,
): string[] {
  const cleanLemma = lemma.split(/[;,]/)[0]?.trim() || lemma.trim();
  const langTab = tab ?? 'grc';
  // A forma reduzida não tem entrada própria no índice de ocorrências: buscar
  // pela raiz devolveria contagem emprestada (kasih-kasih ← kasih, 481x).
  if (langTab === 'id' && /^(.+)-\1$/.test(cleanLemma.toLowerCase())) return [];
  try {
    const a = analyzeWithProperGate(
      adapter,
      cleanLemma,
      wordClass ? { stem: stem || undefined, posHint: wordClass } : stem || undefined,
      appLang,
    );
    if (a && (a.kindId === 'proper' || a.kindId === 'proper-noun')) {
      return generateFormsFromTables([], cleanLemma, langTab, { isProper: true });
    }
    const closed = wordClass ?? closedClassFor(langTab, cleanLemma);
    // Tabela dedicada do motor (derselbe, هذَا…) vence a lista genérica da
    // classe: senão o total agrega todos os pronomes da língua.
    const dedicated =
      closed && a?.tables?.length && a.kindId !== 'unknown'
        ? a.tables.filter((t) => t.wordClass === closed)
        : [];
    const tables = closed
      ? dedicated.length > 0
        ? dedicated
        : closedTables(langTab, closed)
      : (a?.tables ?? []);
    return generateFormsFromTables(tables, cleanLemma, langTab, {
      isProper: false,
      isClosed: Boolean(closed),
      isVerb: a?.kindId === 'verb',
    });
  } catch {
    return cleanLemma ? [cleanLemma] : [];
  }
}

const ALL_TABS_SET = new Set<string>(ALL_TABS);

export function toTab(lang: string | undefined): LangTab {
  return lang && ALL_TABS_SET.has(lang) ? (lang as LangTab) : 'grc';
}

export interface HomographDictEntry {
  pos?: string;
  pos_counts?: Record<string, number>;
  root?: string;
}

/**
 * Formas que o dicionário classifica só como ADJ/NOUN/PROPN não são formas do
 * paradigma verbal (ex.: es/falto e es/faltas não poluem faltar).
 */
export function filterVerbHomographForms(
  forms: string[],
  lemma: string,
  isVerb: boolean,
  lookupEntry: (form: string) => HomographDictEntry | null | undefined,
): string[] {
  const wanted = lemma.trim().toLowerCase();
  if (!isVerb) {
    // ERR-218: no paradigma de um nome (ἀγάπη), a forma que o dicionário dá
    // como verbo de outro lema (ἀγαπῶν ← ἀγαπάω) não conta: seus versículos
    // são do particípio, não do substantivo.
    return forms.filter((f) => {
      if (f.trim().toLowerCase() === wanted) return true;
      const entry = lookupEntry(f);
      if (!entry || typeof entry !== 'object') return true;
      const pos = typeof entry.pos === 'string' ? entry.pos : '';
      // "AUX/VERB" (ru начал ← начать) também é verbo de outro lema (ERR-287).
      if (!/(^|\/)VERB(\/|$)/i.test(pos)) return true;
      const root = typeof entry.root === 'string' ? entry.root.trim() : '';
      if (!root || root.includes(';')) return true;
      return root.normalize('NFC').toLowerCase() === wanted.normalize('NFC');
    });
  }
  return forms.filter((f) => {
    if (f.trim().toLowerCase() === wanted) return true;
    const entry = lookupEntry(f);
    if (!entry || typeof entry !== 'object') return true;
    const pos = dominantPos(
      entry.pos_counts,
      typeof entry.pos === 'string' ? entry.pos : undefined,
    );
    if (!/^(NOUN|ADJ|PROPN)$/i.test(pos ?? '')) return true;
    // Se pos_counts comprova predominância nominal esmagadora (ex.: es/amo
    // "senhor/mestre" ou ar/ذَهَب "ouro" com NOUN >> VERB), exclui o homógrafo
    // da lista de ocorrências verbais mesmo quando há leituras secundárias.
    if (entry.pos_counts) {
      const nounCount =
        (entry.pos_counts.NOUN ?? 0) +
        (entry.pos_counts.PROPN ?? 0) +
        (entry.pos_counts.ADJ ?? 0);
      const verbCount = (entry.pos_counts.VERB ?? 0) + (entry.pos_counts.AUX ?? 0);
      if (nounCount >= 10 && nounCount >= verbCount * 3) return false;
    }
    if (typeof entry.pos === 'string' && /VERB/i.test(entry.pos)) return true;
    const root = typeof entry.root === 'string' ? entry.root : '';
    if (!root || root.includes(';')) return true;
    return root.trim().toLowerCase() === wanted;
  });
}
