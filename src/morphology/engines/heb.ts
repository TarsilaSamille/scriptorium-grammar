// Motor local de morfologia do hebraico (offline-first).
// Gera os 7 binyanim a partir da raiz trilítera (shoresh), no padrão das
// gramáticas (Gesenius/Weingreen): passado (qatal), futuro (yiqtol),
// imperativo, infinitivo e particípio, + substantivo (gênero/número,
// estado construto e sufixos pronominais).
// Formas REGULARES (raiz forte); guturais e raízes fracas (ע״ו, ע״י,
// ל״ה, פ״נ) sofrem ajustes — indicados nas notas, tabela completa no Wiktionary.
// Fonte de referência/enriquecimento ao vivo: Wiktionary (sem chave).
// Mesma interface MorphTable[] do módulo grego (grc.ts).

import { semProto } from '../semProto';
import { classeDoHomografo } from '../homografos';
import HEB_PUNCTUAL_JSON from '../../../tabelas/heb/palavras-fixas.json';
import NOUN_LEXICON_FOR_VOW from '../../../tabelas/heb/substantivos.json';
import PREP_SUFFIX_JSON from '../../../tabelas/heb/preposicoes-sufixos.json';
import HEB_SURFACE_TO_LEMMA_JSON from '../../../tabelas/heb/formas-nominais.json';
import HEB_SURFACE_CLITICS_JSON from '../../../tabelas/heb/formas-com-prefixo.json';
import CORE_HEB_VERBS_JSON from '../../../tabelas/heb/verbos-basicos.json';
import HEB_KIND_LABEL_JSON from '../../../tabelas/heb/rotulos.json';
import { aplicaAtestadas } from './hebAtestados';
import ROOT_GLOSS_JSON from '../../../tabelas/heb/raizes.json';
import ARC_DEMONSTRATIVE_FORMS_JSON from '../../../tabelas/heb/aramaico-demonstrativos.json';
import PREFIXES_JSON from '../../../tabelas/heb/prefixos.json';
import SUFFIXES_JSON from '../../../tabelas/heb/sufixos.json';
import QAL_A_THEME_JSON from '../../../tabelas/heb/qal-tema-a.json';
import WAYY_IRREGULAR_JSON from '../../../tabelas/heb/wayyiqtol-irregular.json';
import PE_WAW_JSON from '../../../tabelas/heb/verbos-pe-waw.json';
import PE_WAW_WAYY_JSON from '../../../tabelas/heb/verbos-pe-waw-wayyiqtol.json';
import PE_ALEPH_QUIESCENT_JSON from '../../../tabelas/heb/verbos-pe-alef.json';
import SIN_ROOTS_JSON from '../../../tabelas/heb/raizes-com-sin.json';
import HEB_ADJ_JSON from '../../../tabelas/heb/adjetivos.json';
import HEB_PRON_PESSOAIS_JSON from '../../../tabelas/heb/pronomes-pessoais.json';
import HEB_ALIASES_JSON from '../../../tabelas/heb/aliases-lema.json';
export type HebrewKind = 'verb' | 'noun' | 'adjective' | 'adverb' | 'pronoun' | 'preposition' | 'conjunction' | 'particle' | 'proper' | 'unknown';

export interface HebrewAnalysis {
  lemma: string;
  root: string;
  kind: HebrewKind;
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
  titleExtra?: string;
  /** Nome próprio com raiz verbal (ex. יוסף ← יסף): a UI mostra botão "Conjugar raiz". */
  rootAction?: { label: string; lemma: string } | null;
}

export const wiktionaryUrlHeb = (lemma: string): string =>
  wiktionaryUrl(lemma.replace(/[\u0591-\u05C7]/g, ''), 'Hebrew');

export const HEB_KIND_LABEL: Record<HebrewKind, string> = semProto(HEB_KIND_LABEL_JSON) as unknown as Record<HebrewKind, string>;

import {
  stripProclitics as stripHebClitics,
  looksVerbal,
  analyzeHebrewNoun,
  lookupNoun,
  DUAL_NOUN_FIRST,
  EXTRA_VERB_ROOTS,
  consOf as hebConsOf,
  medial as hebMedial,
  lookupParticle,
  lookupHebrewProper,
} from './heb-noun';
import { table, type MorphTable } from '../morph-common';
import { wiktionaryUrl } from '../wiktionaryUrl';
export type { MorphTable } from '../morph-common';

// Glossário PT de raízes VERBAIS frequentes no texto bíblico.
const ROOT_GLOSS: Record<string, string> = semProto(ROOT_GLOSS_JSON) as unknown as Record<string, string>;

const HEB_LETTERS = 'אבגדהוזחטיכךלמםנןסעפףצץקרשתךףןםץ';
const NIQQUD = /[ְֱֲֳִֵֶַָֹֺֻּֽֿׁׂ]/g;
const CANTILLATION = /[֑-֮]/g;


// ERR-151: demonstrativos do aramaico bíblico (Dn, Ed). A tabela geral de
// pronomes do hebraico era a de pronomes pessoais.
const ARC_DEMONSTRATIVE_FORMS = new Set<string>(ARC_DEMONSTRATIVE_FORMS_JSON);
function arcDemonstrativeTable(): MorphTable {
  return table(
    'Pronome demonstrativo aramaico',
    ['', 'masculino', 'feminino'],
    [
      ['este / esta (sg.)', 'דְּנָה', 'דָּא'],
      ['estes / estas (pl.)', 'אִלֵּין', 'אִלֵּין'],
      ['aquele / aquela (sg.)', 'דֵּךְ / דִּכֵּן', 'דָּךְ'],
    ],
    'Aramaico bíblico (Daniel, Esdras). Em hebraico: זֶה, זֹאת, אֵלֶּה.',
    'Pronome',
  );
}

export function stripNiqqud(s: string): string {
  return s.replace(NIQQUD, '').replace(CANTILLATION, '').replace(/׀/g, '').trim();
}

export function consonants(s: string): string {
  return Array.from(stripNiqqud(s))
    .filter((ch) => HEB_LETTERS.includes(ch))
    .join('');
}

function finalToMedial(ch: string): string {
  return { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' }[ch] ?? ch;
}

// Prefixos comuns (conjunção, artigo, preposições, futuro/participio) e
// sufixos (pronominais, número, modo) removidos para achar a raiz.
const PREFIXES = PREFIXES_JSON as unknown as string[];
const SUFFIXES = SUFFIXES_JSON as unknown as string[];

/** Heurística de extração da raiz trilítera a partir de qualquer forma.
 *  Gera candidatos (0–2 prefixos × 0–1 sufixo) e prefere o que resulta numa
 *  raiz verbal atestada (VERB_SET) com o menor nº de cortes. Sem isso, "כתבו"
 *  virava raiz "תבו" (arrancava o כ da raiz) e "דברים" virava "רימ". */
export function extractRoot(input: string): string {
  const c0 = consonants(input).split('').map(finalToMedial).join('');
  if (!c0) return '';
  // Sufixos em forma medial (o texto sem niqqud usa מ/ן; a lista tem ם/ן finais)
  const sufs = [...new Set(SUFFIXES.map((s) => Array.from(s).map(finalToMedial).join('')))].sort(
    (a, b) => b.length - a.length,
  );
  const cands = new Map<string, number>();
  const push = (core: string, cost: number) => {
    if (core.length >= 2 && (!cands.has(core) || cands.get(core)! > cost)) cands.set(core, cost);
  };
  push(c0, 0);
  for (const p of PREFIXES) {
    if (c0.length > 3 && c0.startsWith(p)) {
      const r1 = c0.slice(p.length);
      push(r1, 1);
      for (const p2 of PREFIXES) {
        if (r1.length > 3 && r1.startsWith(p2)) push(r1.slice(p2.length), 2);
      }
    }
  }
  const finals: Array<[number, string]> = [];
  const lamedCandidates: Array<[number, string]> = [];
  for (const [core, cost] of cands) {
    // Hif'il/Huf'al de verbos pe-nun (פ״נ): הִגִּיד → הגיד → נגד (assimilação do נ).
    if (core.length === 4 && /^[הימתא]/.test(core[0]) && core[2] === 'י') {
      const peNunCand = `נ${core[1]}${core[3]}`;
      if (VERB_SET.has(peNunCand)) finals.push([cost, peNunCand]);
    }
    // Mater י/ו interno no Hifil/Qal (הֶאֱמִין → אמינ → אמן) antes de cortar sufixo ן/נ
    if (core.length === 4 && /[יו]/.test(core.slice(1, 3))) {
      const noMaterCore = `${core[0]}${core.slice(1, 3).replace(/[יו]/g, '')}${core[3]}`;
      if (noMaterCore.length === 3) finals.push([cost, noMaterCore]);
    }
    let f = core;
    for (const s of sufs) {
      if (f.length > 3 && f.endsWith(s)) {
        f = f.slice(0, -s.length);
        break;
      }
    }
    if (f.length > 3) {
      // Depois de remover o sufixo, tentar também remover o prefixo (יַנְחֵנִי
      // → נחני → נח), antes de cortar as três consoantes finais.
      for (const p of PREFIXES) {
        if (f.length > 3 && f.startsWith(p)) {
          const inner = f.slice(p.length);
          finals.push([cost + 1, inner]);
          // Mater י/ו interno no Hifil/Qal (הֶאֱמִין → אמין → אמן)
          if (inner.length === 4 && /[יו]/.test(inner.slice(1, 3))) {
            const noMater = `${inner[0]}${inner.slice(1, 3).replace(/[יו]/g, '')}${inner[3]}`;
            if (noMater.length === 3) finals.push([cost + 1, noMater]);
          }
        }
      }
      if (f.length === 4 && /[יו]/.test(f.slice(1, 3))) {
        const noMater = `${f[0]}${f.slice(1, 3).replace(/[יו]/g, '')}${f[3]}`;
        if (noMater.length === 3) finals.push([cost + 1, noMater]);
      }
      f = f.slice(-3);
    }
    if (f.length === 3) finals.push([cost, f]);
    else if (f.length === 2) lamedCandidates.push([cost, f]);
  }
  finals.sort((a, b) => a[0] - b[0]);
  const toFinal = (s: string) =>
    s.replace(/[כמנפצ]$/, (c) => ({ כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' })[c] ?? c);
  // Lamed-he (נִגְלָתָה → נגלת → גלת / גל → גלה): testa 2 letras + ה quando 3 letras não casam em VERB_SET
  for (const [, f] of finals) {
    if (VERB_SET.has(f)) return f;
    const fin = toFinal(f);
    if (VERB_SET.has(fin)) return fin;
  }
  const nifalLamedHe = finals.find(([, f]) => f.endsWith('ת') && VERB_SET.has(`${f.slice(0, 2)}ה`));
  if (nifalLamedHe) return `${nifalLamedHe[1].slice(0, 2)}ה`;
  // Lamed-he elide o ה diante de sufixo (נח→נחה): tentar a raiz completa.
  const lamedHe = [...finals, ...lamedCandidates].find(([, f]) => VERB_SET.has(`${f}ה`));
  if (lamedHe) return `${lamedHe[1]}ה`;
  if (finals.length) return toFinal(finals[0][1]);
  return toFinal(c0.length === 3 ? c0 : c0.slice(-3));
}

export function isWeakRoot(r: string): string | null {
  if (r.length !== 3) return null;
  const [a, b, c] = Array.from(r);
  // ל״ה vem primeiro: em היה e חיה a letra do meio é consoante, não vogal.
  if (c === 'ה') return 'lamed-he (ל״ה)';
  if (b === 'ו' || b === 'י') return 'oca (ע״ו/ע״י)';
  if (c === 'א') return 'lamed-aleph (ל״א)';
  if (a === 'נ' || a === 'י') return 'pe-nun/yod (פ״נ/פ״י)';
  if (a === b || b === c) return 'geminada (ע״ע)';
  const gutturals = 'אהחער';
  if (gutturals.includes(b) || gutturals.includes(c)) return 'guttural';
  return null;
}

type R3 = [string, string, string];

const BEGADKEFAT = new Set('בגדכפת');
const NIFAL_DAGESH_EXEMPT = new Set('אהחער');

function qalDagesh(rootInitial: string): string {
  return BEGADKEFAT.has(rootInitial) ? 'ּ' : '';
}

function nifalDagesh(middleRadical: string): string {
  return NIFAL_DAGESH_EXEMPT.has(middleRadical) ? '' : 'ּ';
}

interface BinyanDef {
  id: string;
  name: string;
  latin: string;
  sense: string;
}

const BINYANIM: BinyanDef[] = [
  { id: 'paal', name: 'פָּעַל', latin: "Pa'al", sense: 'simples, ativo' },
  { id: 'nifal', name: 'נִפְעַל', latin: "Nif'al", sense: 'simples, passivo/reflexivo' },
  { id: 'piel', name: 'פִּעֵל', latin: "Pi'el", sense: 'intensivo, ativo' },
  { id: 'pual', name: 'פֻּעַל', latin: "Pu'al", sense: 'intensivo, passivo' },
  { id: 'hifil', name: 'הִפְעִיל', latin: "Hif'il", sense: 'causativo, ativo' },
  { id: 'hufal', name: 'הֻפְעַל', latin: "Huf'al", sense: 'causativo, passivo' },
  { id: 'hitpael', name: 'הִתְפַּעֵל', latin: "Hitpa'el", sense: 'reflexivo/recíproco' },
];

const PAST_PERSONS = [
  '3ª ms ele',
  '3ª fs ela',
  '2ª ms tu (m)',
  '2ª fs tu (f)',
  '1ª sg eu',
  '3ª mpl eles',
  '3ª fpl elas',
  '2ª mpl vós (m)',
  '2ª fpl vós (f)',
  '1ª pl nós',
];
const FUT_PERSONS = [
  '3ª ms ele',
  '3ª fs / 2ª ms ela·tu',
  '2ª fs tu (f)',
  '1ª sg eu',
  '3ª mpl eles',
  '3ª fpl elas',
  '2ª mpl vós (m)',
  '2ª fpl vós (f)',
  '1ª pl nós',
];

// ---- passado (qatal): 10 formas por binyan ----
function pastForms(b: string, [a, c2, c3]: R3): string[] {
  const qalMark = qalDagesh(a);
  const nifalMark = nifalDagesh(c2);
  // Lamed-he (ל״ה, c3 === 'ה'): 3fs em -תָה (הָיְתָה, não *הָיְהָה), 3cp em -וּ (הָיוּ),
  // sufixos consonantais em -י- (הָיִיתָ / נִהְיֵיתָ).
  // Raízes ocas (ע״ו / ע״י, ex. קום, בוא, שים): qatal Pa’al monossilábico (קָם, קָמָה, קַמְתָּ)
  // e Hif’il com י longo (הֵקִים, הֵקִימָה).
  if ((c2 === 'ו' || c2 === 'י') && c3 !== 'ה' && b === 'paal') {
    return [
      `${a}ָ${c3}`,
      `${a}ָ${c3}ָה`,
      `${a}ַ${c3}ְתָּ`,
      `${a}ַ${c3}ְתְּ`,
      `${a}ַ${c3}ְתִּי`,
      `${a}ָ${c3}וּ`,
      `${a}ָ${c3}וּ`,
      `${a}ַ${c3}ְתֶּם`,
      `${a}ַ${c3}ְתֶּן`,
      `${a}ַ${c3}ְנוּ`,
    ];
  }
  if ((c2 === 'ו' || c2 === 'י') && c3 !== 'ה' && b === 'hifil') {
    return [
      `הֵ${a}ִי${c3}`,
      `הֵ${a}ִי${c3}ָה`,
      `הֲ${a}ִי${c3}וֹתָ`,
      `הֲ${a}ִי${c3}וֹת`,
      `הֲ${a}ִי${c3}וֹתִי`,
      `הֵ${a}ִי${c3}וּ`,
      `הֵ${a}ִי${c3}וּ`,
      `הֲ${a}ִי${c3}וֹתֶם`,
      `הֲ${a}ִי${c3}וֹתֶן`,
      `הֲ${a}ִי${c3}וֹנוּ`,
    ];
  }
  // Raízes Pe-Nun (פ״נ, ex. נפל, נגש): assimilação do נ inicial em Nif’al e Hif’il (הִפִּיל).
  if (a === 'נ' && b === 'hifil') {
    return [
      `הִ${c2}ִּי${c3}`,
      `הִ${c2}ִּי${c3}ָה`,
      `הִ${c2}ַּ${c3}ְתָּ`,
      `הִ${c2}ַּ${c3}ְתְּ`,
      `הִ${c2}ַּ${c3}ְתִּי`,
      `הִ${c2}ִּי${c3}וּ`,
      `הִ${c2}ִּי${c3}וּ`,
      `הִ${c2}ַּ${c3}ְתֶּם`,
      `הִ${c2}ַּ${c3}ְתֶּן`,
      `הִ${c2}ַּ${c3}ְנוּ`,
    ];
  }
  if (c3 === 'ה') {
    switch (b) {
      case 'paal':
        return [
          `${a}ָ${qalMark}${c2}ָה`,
          `${a}ָ${qalMark}${c2}ְתָה`,
          `${a}ָ${qalMark}${c2}ִיתָ`,
          `${a}ָ${qalMark}${c2}ִית`,
          `${a}ָ${qalMark}${c2}ִיתִי`,
          `${a}ָ${qalMark}${c2}וּ`,
          `${a}ָ${qalMark}${c2}וּ`,
          `${a}ְ${qalMark}${c2}ִיתֶם`,
          `${a}ְ${qalMark}${c2}ִיתֶן`,
          `${a}ָ${qalMark}${c2}ִינוּ`,
        ];
      case 'nifal':
        return [
          `נִ${a}ְ${c2}ָה`,
          `נִ${a}ְ${c2}ְתָה`,
          `נִ${a}ְ${c2}ֵיתָ`,
          `נִ${a}ְ${c2}ֵית`,
          `נִ${a}ְ${c2}ֵיתִי`,
          `נִ${a}ְ${c2}וּ`,
          `נִ${a}ְ${c2}וּ`,
          `נִ${a}ְ${c2}ֵיתֶם`,
          `נִ${a}ְ${c2}ֵיתֶן`,
          `נִ${a}ְ${c2}ֵינוּ`,
        ];
      case 'piel':
        return [
          `${a}ִ${c2}ָּה`,
          `${a}ִ${c2}ְּתָה`,
          `${a}ִ${c2}ִּיתָ`,
          `${a}ִ${c2}ִּית`,
          `${a}ִ${c2}ִּיתִי`,
          `${a}ִ${c2}ּוּ`,
          `${a}ִ${c2}ּוּ`,
          `${a}ִ${c2}ִּיתֶם`,
          `${a}ִ${c2}ִּיתֶן`,
          `${a}ִ${c2}ִּינוּ`,
        ];
      case 'pual':
        return [
          `${a}ֻ${c2}ָּה`,
          `${a}ֻ${c2}ְּתָה`,
          `${a}ֻ${c2}ֵּיתָ`,
          `${a}ֻ${c2}ֵּית`,
          `${a}ֻ${c2}ֵּיתִי`,
          `${a}ֻ${c2}ּוּ`,
          `${a}ֻ${c2}ּוּ`,
          `${a}ֻ${c2}ֵּיתֶם`,
          `${a}ֻ${c2}ֵּיתֶן`,
          `${a}ֻ${c2}ֵּינוּ`,
        ];
      case 'hifil':
        return [
          `הִ${a}ְ${c2}ָה`,
          `הִ${a}ְ${c2}ְתָה`,
          `הִ${a}ְ${c2}ֵיתָ`,
          `הִ${a}ְ${c2}ֵית`,
          `הִ${a}ְ${c2}ֵיתִי`,
          `הִ${a}ְ${c2}וּ`,
          `הִ${a}ְ${c2}וּ`,
          `הִ${a}ְ${c2}ֵיתֶם`,
          `הִ${a}ְ${c2}ֵיתֶן`,
          `הִ${a}ְ${c2}ֵינוּ`,
        ];
      case 'hufal':
        return [
          `הָ${a}ְ${c2}ָה`,
          `הָ${a}ְ${c2}ְתָה`,
          `הָ${a}ְ${c2}ֵיתָ`,
          `הָ${a}ְ${c2}ֵית`,
          `הָ${a}ְ${c2}ֵיתִי`,
          `הָ${a}ְ${c2}וּ`,
          `הָ${a}ְ${c2}וּ`,
          `הָ${a}ְ${c2}ֵיתֶם`,
          `הָ${a}ְ${c2}ֵיתֶן`,
          `הָ${a}ְ${c2}ֵינוּ`,
        ];
      default:
        return [
          `הִתְ${a}ַ${c2}ָּה`,
          `הִתְ${a}ַ${c2}ְּתָה`,
          `הִתְ${a}ַ${c2}ִּיתָ`,
          `הִתְ${a}ַ${c2}ִּית`,
          `הִתְ${a}ַ${c2}ִּיתִי`,
          `הִתְ${a}ַ${c2}ּוּ`,
          `הִתְ${a}ַ${c2}ּוּ`,
          `הִתְ${a}ַ${c2}ִּיתֶם`,
          `הִתְ${a}ַ${c2}ִּיתֶן`,
          `הִתְ${a}ַ${c2}ִּינוּ`,
        ];
    }
  }
  switch (b) {
    case 'paal':
      return [
        `${a}ָ${qalMark}${c2}ַ${c3}`,
        `${a}ָ${qalMark}${c2}ְ${c3}ָה`,
        `${a}ָ${qalMark}${c2}ַ${c3}ְתָּ`,
        `${a}ָ${qalMark}${c2}ַ${c3}ְתְּ`,
        `${a}ָ${qalMark}${c2}ַ${c3}ְתִּי`,
        `${a}ָ${qalMark}${c2}ְ${c3}וּ`,
        `${a}ָ${qalMark}${c2}ְ${c3}וּ`,
        `${a}ְ${qalMark}${c2}ַ${c3}ְתֶּם`,
        `${a}ְ${qalMark}${c2}ַ${c3}ְתֶּן`,
        `${a}ָ${qalMark}${c2}ַ${c3}ְנוּ`,
      ];
    case 'nifal':
      return [
        `נִ${a}ְ${c2}ַ${nifalMark}${c3}`,
        `נִ${a}ְ${c2}ְ${nifalMark}${c3}ָה`,
        `נִ${a}ְ${c2}ַ${nifalMark}${c3}ְתָּ`,
        `נִ${a}ְ${c2}ַ${nifalMark}${c3}ְתְּ`,
        `נִ${a}ְ${c2}ַ${nifalMark}${c3}ְתִּי`,
        `נִ${a}ְ${c2}ְ${nifalMark}${c3}וּ`,
        `נִ${a}ְ${c2}ְ${nifalMark}${c3}וּ`,
        `נִ${a}ְ${c2}ַ${nifalMark}${c3}ְתֶּם`,
        `נִ${a}ְ${c2}ַ${nifalMark}${c3}ְתֶּן`,
        `נִ${a}ְ${c2}ַ${nifalMark}${c3}ְנוּ`,
      ];
    case 'piel':
      return [
        `${a}ִ${c2}ֵּ${c3}`,
        `${a}ִ${c2}ְּ${c3}ָה`,
        `${a}ִ${c2}ַּ${c3}ְתָּ`,
        `${a}ִ${c2}ַּ${c3}ְתְּ`,
        `${a}ִ${c2}ַּ${c3}ְתִּי`,
        `${a}ִ${c2}ְּ${c3}וּ`,
        `${a}ִ${c2}ְּ${c3}וּ`,
        `${a}ִ${c2}ַּ${c3}ְתֶּם`,
        `${a}ִ${c2}ַּ${c3}ְתֶּן`,
        `${a}ִ${c2}ַּ${c3}ְנוּ`,
      ];
    case 'pual':
      return [
        `${a}ֻ${c2}ַּ${c3}`,
        `${a}ֻ${c2}ְּ${c3}ָה`,
        `${a}ֻ${c2}ַּ${c3}ְתָּ`,
        `${a}ֻ${c2}ַּ${c3}ְתְּ`,
        `${a}ֻ${c2}ַּ${c3}ְתִּי`,
        `${a}ֻ${c2}ְּ${c3}וּ`,
        `${a}ֻ${c2}ְּ${c3}וּ`,
        `${a}ֻ${c2}ַּ${c3}ְתֶּם`,
        `${a}ֻ${c2}ַּ${c3}ְתֶּן`,
        `${a}ֻ${c2}ַּ${c3}ְנוּ`,
      ];
    case 'hifil':
      return [
        `הִ${a}ְ${c2}ִּ${c3}`,
        `הִ${a}ְ${c2}ִּ${c3}ָה`,
        `הִ${a}ְ${c2}ַּ${c3}ְתָּ`,
        `הִ${a}ְ${c2}ַּ${c3}ְתְּ`,
        `הִ${a}ְ${c2}ַּ${c3}ְתִּי`,
        `הִ${a}ְ${c2}ִּ${c3}וּ`,
        `הִ${a}ְ${c2}ִּ${c3}וּ`,
        `הִ${a}ְ${c2}ַּ${c3}ְתֶּם`,
        `הִ${a}ְ${c2}ַּ${c3}ְתֶּן`,
        `הִ${a}ְ${c2}ַּ${c3}ְנוּ`,
      ];
    case 'hufal':
      return [
        `הָ${a}ְ${c2}ַּ${c3}`,
        `הָ${a}ְ${c2}ְּ${c3}ָה`,
        `הָ${a}ְ${c2}ַּ${c3}ְתָּ`,
        `הָ${a}ְ${c2}ַּ${c3}ְתְּ`,
        `הָ${a}ְ${c2}ַּ${c3}ְתִּי`,
        `הָ${a}ְ${c2}ְּ${c3}וּ`,
        `הָ${a}ְ${c2}ְּ${c3}וּ`,
        `הָ${a}ְ${c2}ַּ${c3}ְתֶּם`,
        `הָ${a}ְ${c2}ַּ${c3}ְתֶּן`,
        `הָ${a}ְ${c2}ַּ${c3}ְנוּ`,
      ];
    default:
      return [
        `הִתְ${a}ַ${c2}ֵּ${c3}`,
        `הִתְ${a}ַ${c2}ְּ${c3}ָה`,
        `הִתְ${a}ַ${c2}ַּ${c3}ְתָּ`,
        `הִתְ${a}ַ${c2}ַּ${c3}ְתְּ`,
        `הִתְ${a}ַ${c2}ַּ${c3}ְתִּי`,
        `הִתְ${a}ַ${c2}ְּ${c3}וּ`,
        `הִתְ${a}ַ${c2}ְּ${c3}וּ`,
        `הִתְ${a}ַ${c2}ַּ${c3}ְתֶּם`,
        `הִתְ${a}ַ${c2}ַּ${c3}ְתֶּן`,
        `הִתְ${a}ַ${c2}ַּ${c3}ְנוּ`,
      ];
  }
}

// Lamed-gutural (3ª radical ∈ אהחע): a vogal temática abre para patah,
// porque gutural não leva holem/tsere (שמע → יִשְׁמַע, não *יִשְׁמֹע).
// Lamed-he (ה final) é caso à parte: a vogal vira segol (ֶ) e o ה cai/silencia.
const isLamedGuttural = (c3: string) => 'אהחע'.includes(c3);
const isLamedHe = (c3: string) => c3 === 'ה';

// Estativos de tema "a" no Pa'al (QA 20/12): o futuro e o imperativo levam
// patah, não holem (אהב → יֶאֱהַב, אֱהַב; גדל → יִגְדַּל; למד → יִלְמַד;
// חזק → יֶחֱזַק). Antes saía יֶאֱהֹב, יִגְדֹּל, יַחְזֹק.
const QAL_A_THEME = new Set<string>(QAL_A_THEME_JSON);
const isQalATheme = ([a, c2, c3]: R3) => QAL_A_THEME.has(`${a}${c2}${finalToMedial(c3)}`);

// ---- futuro (yiqtol): tema por binyan (reusado pelo vav-consecutivo) ----
function futStem(b: string, [a, c2, c3]: R3): string {
  const lg = isLamedGuttural(c3) || (b === 'paal' && isQalATheme([a, c2, c3]));
  const lh = isLamedHe(c3);
  const py = a === 'י'; // pe-yod (פ״י)
  const pn = a === 'נ'; // pe-nun (פ״נ)
  const pylh = py && lh; // pe-yod + lamed-he (ex.: היה)
  switch (b) {
    case 'paal':
      return pylh
        ? `ְ${c2}ֶ` // pe-yod + lamed-he: drop yod, segol (יִהְיֶה)
        : lh
        ? `${a}ְ${c2}ֶ` // lamed-he: segol, he final silencioso (יִהְיֶה)
        : pn && !isLamedGuttural(c2)
        ? `${c2}ֹּ${c3}` // pe-nun: assimilação do נ em c2 (יִפֹּל)
        : lg
        ? `${a}ְ${c2}${qalDagesh(c2)}ַ${c3}`
        : `${a}ְ${c2}${qalDagesh(c2)}ֹ${c3}`;
    case 'nifal':
      return lh
        ? `${a}ָּ${c2}ֶ`
        : lg
        ? `${a}ָּ${c2}ַ${c3}`
        : `${a}ָּ${c2}ֵ${c3}`;
    case 'piel':
      return lh
        ? `${a}ַ${c2}ֶּ`
        : lg
        ? `${a}ַ${c2}ַּ${c3}`
        : `${a}ַ${c2}ֵּ${c3}`;
    case 'pual':
      return `${a}ֻ${c2}ַּ${c3}`;
    case 'hifil':
      return pn && !isLamedGuttural(c2) ? `${c2}ִּי${c3}` : `${a}ְ${c2}ִּ${c3}`;
    case 'hufal':
      return `${a}ְ${c2}ַּ${c3}`;
    default:
      return `תְ${a}${qalDagesh(a)}ַ${c2}ֵּ${c3}`; // hitpael (o ת já vem no tema)
  }
}

/**
 * QA 20/12: com terminação vocálica (2ª fs -ִי, plurais -וּ) a vogal do tema
 * cai para shewa (תִּכְתְּבִי, יִכְתְּבוּ, תְּכַתְּבִי); o Hif'il guarda o ִי
 * (תַּכְתִּיבִי). Antes saía תִּכְתֹבִי / יִכְתֹבוּ.
 */
function reduceStem(b: string, st: string): string {
  if (b === 'hifil') return st;
  return st.normalize('NFD').replace(/[\u05B5\u05B9\u05B7](\u05BC?)([\u05D0-\u05EA])$/, '\u05B0$1$2').normalize('NFC');
}

/** 3ª/2ª fpl: tema + ְנָה (תִּכְתֹּבְנָה, תִּכָּתַבְנָה, תַּכְתֵּבְנָה). */
function fplStem(b: string, st: string): string {
  const f = st.normalize('NFD');
  if (b === 'nifal') return f.replace(/\u05B5([\u05D0-\u05EA])$/, '\u05B7$1').normalize('NFC');
  if (b === 'hifil') return f.replace(/\u05B4(\u05BC?)([\u05D0-\u05EA])$/, '\u05B5$1$2').replace(/\u05B4(\u05BC?)\u05D9([\u05D0-\u05EA])$/, '\u05B5$1$2').normalize('NFC');
  return st;
}

/**
 * ל״ה (III-he): tema do yiqtol SEM a vogal final — a terminação traz a vogal
 * (יִבְנֶה, תִּבְנִי, יִבְנוּ, תִּבְנֶינָה). Antes o gerador devolvia יִבְןֶ.
 */
function lamedHeBase(b: string, [a, c2]: R3): string {
  // gutural (e ר) não leva dagesh forte: יְרַאֶה, não יְרַאֶּה
  const dg = 'אהחער'.includes(c2) ? '' : 'ּ';
  switch (b) {
    case 'nifal':
      return `${a}ָּ${c2}`;
    case 'piel':
      return `${a}ַ${c2}${dg}`;
    case 'pual':
      return `${a}ֻ${c2}${dg}`;
    case 'hitpael':
      return `תְ${a}${qalDagesh(a)}ַ${c2}${dg}`;
    default:
      return `${a}ְ${c2}`; // paal, hifil, hufal
  }
}

// Prefixos do vav-consecutivo (wayyiqtol) por binyan: [3ms י, 2ms/3fs ת, 1sg א, 1pl נ]
const WAYY_PREFIX: Record<string, [string, string, string, string]> = {
  paal: ['יִּ', 'תִּ', 'אֶ', 'נִּ'],
  nifal: ['יִּ', 'תִּ', 'אֶ', 'נִּ'],
  piel: ['יְ', 'תְּ', 'אֲ', 'נְ'],
  pual: ['יְ', 'תְּ', 'אֲ', 'נְ'],
  hifil: ['יַּ', 'תַּ', 'אַ', 'נַּ'],
  hufal: ['יָּ', 'תָּ', 'אָ', 'נָּ'],
  hitpael: ['יִּ', 'תִּ', 'אֶ', 'נִּ'],
};

/** Passado narrativo (wayyiqtol): וַ + prefixo geminado + tema do futuro. */
// Wayyiqtol irregular dos dois verbos mais frequentes da narrativa (QA 19/12/2026):
// וַיְהִי (היה, ~750× no AT) e וַיֵּלֶךְ (הלך). O gerador regular produzia
// formas truncadas (וַיִּהְיֶ, וַתִּהְיִֶי) e a de verbo forte (וַיִּהְלֹךְ).
const WAYY_IRREGULAR: Record<string, string[]> = semProto(WAYY_IRREGULAR_JSON) as unknown as Record<string, string[]>;

function wayyiqtolRow(b: string, r3: R3): string[] {
  const key = r3.join('').replace(/ך/g, 'כ').replace(/כ$/, 'ך');
  if (b === 'paal' && WAYY_IRREGULAR[key]) return WAYY_IRREGULAR[key];
  // Raízes ocas (ע״ו / ע״י, ex. שׁוּב, קוּם, שִׂים): wayyiqtol Pa’al (וַיָּשָׁב / וַיָּשֶׂם) e Hif’il (וַיָּשֶׁב).
  const [a, c2, c3] = r3;
  if ((c2 === 'ו' || c2 === 'י') && c3 !== 'ה') {
    if (b === 'paal') {
      const shortV = c2 === 'י' ? 'ֶ' : 'ָ';
      const longV = c2 === 'י' ? 'ִי' : 'וּ';
      return [
        `וַיָּ${a}${shortV}${c3}`,
        `וַתָּ${a}${shortV}${c3}`,
        `וַתָּ${a}${longV}${c3}ִי`,
        `וָאָ${a}${longV}${c3}`,
        `וַיָּ${a}${longV}${c3}וּ`,
        `וַנָּ${a}${shortV}${c3}`,
      ];
    }
    if (b === 'hifil') {
      return [
        `וַיָּ${a}ֶ${c3}`,
        `וַתָּ${a}ֶ${c3}`,
        `וַתָּ${a}ִי${c3}ִי`,
        `וָאָ${a}ֵ${c3}`,
        `וַיָּ${a}ִי${c3}וּ`,
        `וַנָּ${a}ֶ${c3}`,
      ];
    }
  }
  const full = futStem(b, r3);
  const st = b === 'hitpael' ? full.slice(2) : full; // hitpael: o prefixo traz o próprio ת
  const [y, t, , n1] = WAYY_PREFIX[b];
  // Hitpa'el: o ת do binyan vem em todas as pessoas (וַתִּתְכַּתֵּב), não só na 3ª ms.
  const ht = b === 'hitpael' ? 'תְ' : '';
  const vav = `וַ${y}${ht}`;
  const tpre = `וַ${t}${ht}`;
  const npre = `וַ${n1}${ht}`;
  const aVav =
    (b === 'piel' || b === 'pual' ? 'וָאֲ' : b === 'hifil' ? 'וָאַ' : b === 'hufal' ? 'וָאָ' : 'וָאֶ') + ht;
  // ל״ה (III-he): forma longa com ה no singular (וַיִּבְנֶה, atestada);
  // 2fs/plural com a vogal da terminação. Vale para todos os binyanim.
  if (r3[2] === 'ה') {
    const base0 = lamedHeBase(b, r3);
    const base = b === 'hitpael' ? base0.slice(2) : base0;
    return [
      `${vav}${base}ֶה`,
      `${tpre}${base}ֶה`,
      `${tpre}${base}ִי`,
      `${aVav}${base}ֶה`,
      `${vav}${base}וּ`,
      `${npre}${base}ֶה`,
    ];
  }
  const red = reduceStem(b, st);
  return [
    `${vav}${st}`,
    `${tpre}${st}`,
    `${tpre}${red}ִי`,
    `${aVav}${st}`,
    `${vav}${red}וּ`,
    `${npre}${st}`,
  ];
}

// ---- futuro (yiqtol): 9 formas por binyan ----
function futForms(b: string, [a, c2, c3]: R3): string[] {
  // Was (הָיָה) é pe-yod + lamed-he: o futuro regular gerava formas truncadas
  // (יִהְיֶ, אֶהְיֶ) que, sem niqqud, colidiam com o jussivo יְהִי e com o
  // homógrafo נְהִי ("pranto"). Formas canônicas do yiqtol de היה:
  if (b === 'paal' && `${a}${c2}${c3}` === 'היה') {
    return [
      'יִהְיֶה', // 3ª ms
      'תִּהְיֶה', // 3ª fs / 2ª ms
      'תִּהְיִי', // 2ª fs
      'אֶהְיֶה', // 1ª sg
      'יִהְיוּ', // 3ª mpl
      'תִּהְיֶינָה', // 3ª fpl
      'תִּהְיוּ', // 2ª mpl
      'תִּהְיֶינָה', // 2ª fpl
      'נִהְיֶה', // 1ª pl
    ];
  }
  // Raízes ocas (ע״ו / ע״י, ex. קום, בוא, שים): yiqtol Pa’al (יָקוּם / יָשִׂים) e Hif’il (יָקִים).
  if ((c2 === 'ו' || c2 === 'י') && c3 !== 'ה' && (b === 'paal' || b === 'hifil')) {
    const v = b === 'hifil' || c2 === 'י' ? 'ִי' : 'וּ';
    return [
      `יָ${a}${v}${c3}`,
      `תָּ${a}${v}${c3}`,
      `תָּ${a}${v}${c3}ִי`,
      `אָ${a}${v}${c3}`,
      `יָ${a}${v}${c3}וּ`,
      `תָּ${a}${v}${c3}ְנָה`,
      `תָּ${a}${v}${c3}וּ`,
      `תָּ${a}${v}${c3}ְנָה`,
      `נָ${a}${v}${c3}`,
    ];
  }
  const st = futStem(b, [a, c2, c3]);
  const preOf: Record<string, [string, string, string, string]> = {
    // [3ms יִ, 2ms/3fs תִּ, 1sg אֶ, 1pl נִ]
    paal: ['יִ', 'תִּ', 'אֶ', 'נִ'],
    nifal: ['יִ', 'תִּ', 'אֶ', 'נִ'],
    piel: ['יְ', 'תְּ', 'אֲ', 'נְ'],
    pual: ['יְ', 'תְּ', 'אֲ', 'נְ'],
    hifil: ['יַ', 'תַּ', 'אַ', 'נַ'],
    hufal: ['יָ', 'תָּ', 'אָ', 'נָ'],
    hitpael: ['יִ', 'תִּ', 'אֶ', 'נִ'],
  };
  const [p3, p2, p1, p1p] = preOf[b];
  // ל״ה (III-he): יִבְנֶה, תִּבְנִי, יִבְנוּ, תִּבְנֶינָה (todos os binyanim).
  if (c3 === 'ה') {
    const base = lamedHeBase(b, [a, c2, c3]);
    return [
      `${p3}${base}ֶה`,
      `${p2}${base}ֶה`,
      `${p2}${base}ִי`,
      `${p1}${base}ֶה`,
      `${p3}${base}וּ`,
      `${p2}${base}ֶינָה`,
      `${p2}${base}וּ`,
      `${p2}${base}ֶינָה`,
      `${p1p}${base}ֶה`,
    ];
  }
  // 2ª fs e plurais reduzem a vogal do tema; 3ª/2ª fpl levam -ְנָה.
  const red = reduceStem(b, st);
  // ל״א (III-aleph): o א fica quiescente e a vogal vira segol (תִּקְרֶאנָה).
  const fpl =
    c3 === 'א'
      ? `${st.normalize('NFD').replace(/[\u05B4\u05B5\u05B7\u05B9](\u05BC?)\u05D9?\u05D0$/, '\u05B6$1\u05D0').normalize('NFC')}נָה`
      : `${fplStem(b, st)}ְנָה`;
  return [
    `${p3}${st}`,
    `${p2}${st}`,
    `${p2}${red}ִי`,
    `${p1}${st}`,
    `${p3}${red}וּ`,
    `${p2}${fpl}`,
    `${p2}${red}וּ`,
    `${p2}${fpl}`,
    `${p1p}${st}`,
  ];
}

// ---- imperativo, infinitivo, particípio por binyan ----
function imperatives(b: string, [a, c2, c3]: R3): string[][] {
  const lg = isLamedGuttural(c3) || (b === 'paal' && isQalATheme([a, c2, c3]));
  const lh = isLamedHe(c3);
  const qalMark = qalDagesh(a);
  if ((c2 === 'ו' || c2 === 'י') && c3 !== 'ה' && b === 'paal') {
    const v = c2 === 'י' ? 'ִי' : 'וּ';
    return [
      ['2ª ms', `${a}${v}${c3}`],
      ['2ª fs', `${a}${v}${c3}ִי`],
      ['2ª mpl', `${a}${v}${c3}וּ`],
      ['2ª fpl', `${a}ֹ${c3}ְנָה`],
    ];
  }
  if ((c2 === 'ו' || c2 === 'י') && c3 !== 'ה' && b === 'hifil') {
    return [
      ['2ª ms', `הָ${a}ֵ${c3}`],
      ['2ª fs', `הָ${a}ִי${c3}ִי`],
      ['2ª mpl', `הָ${a}ִי${c3}וּ`],
      ['2ª fpl', `הָ${a}ֵ${c3}ְנָה`],
    ];
  }
  if (a === 'נ' && !isLamedGuttural(c2) && b === 'hifil') {
    return [
      ['2ª ms', `הַ${c2}ֵּ${c3}`],
      ['2ª fs', `הַ${c2}ִּי${c3}ִי`],
      ['2ª mpl', `הַ${c2}ִּי${c3}וּ`],
      ['2ª fpl', `הַ${c2}ֵּ${c3}ְנָה`],
    ];
  }
  const T: Record<string, [string, string, string, string]> = {
    paal: [
      lh ? `${a}ְ${qalMark}${c2}ֶ` : lg ? `${a}ְ${qalMark}${c2}ַ${c3}` : `${a}ְ${qalMark}${c2}ֹ${c3}`,
      `${a}ִ${qalMark}${c2}ְ${c3}ִי`,
      `${a}ִ${qalMark}${c2}ְ${c3}וּ`,
      lh ? `${a}ְ${qalMark}${c2}ֶנָה` : lg ? `${a}ְ${qalMark}${c2}ַ${c3}ְנָה` : `${a}ְ${qalMark}${c2}ֹ${c3}ְנָה`,
    ],
    nifal: [
      lh ? `הִ${a}ָּ${c2}ֶ` : lg ? `הִ${a}ָּ${c2}ַ${c3}` : `הִ${a}ָּ${c2}ֵ${c3}`,
      `הִ${a}ָּ${c2}ְ${c3}ִי`,
      `הִ${a}ָּ${c2}ְ${c3}וּ`,
      lh ? `הִ${a}ָּ${c2}ֶנָה` : lg ? `הִ${a}ָּ${c2}ַ${c3}ְנָה` : `הִ${a}ָּ${c2}ֵ${c3}ְנָה`,
    ],
    piel: [
      lh ? `${a}ַ${c2}ֶּ` : lg ? `${a}ַ${c2}ַּ${c3}` : `${a}ַ${c2}ֵּ${c3}`,
      `${a}ַ${c2}ְּ${c3}ִי`,
      `${a}ַ${c2}ְּ${c3}וּ`,
      lh ? `${a}ַ${c2}ֶּנָה` : lg ? `${a}ַ${c2}ַּ${c3}ְנָה` : `${a}ַ${c2}ֵּ${c3}ְנָה`,
    ],
    pual: ['—', '—', '—', '—'],
    hifil: [
      lh ? `הַ${a}ְ${c2}ֶ` : lg ? `הַ${a}ְ${c2}ַ${c3}` : `הַ${a}ְ${c2}ֵ${c3}`,
      `הַ${a}ְ${c2}ִ${c3}ִי`,
      `הַ${a}ְ${c2}ִ${c3}וּ`,
      lh ? `הַ${a}ְ${c2}ֶנָה` : lg ? `הַ${a}ְ${c2}ַ${c3}ְנָה` : `הַ${a}ְ${c2}ֵ${c3}ְנָה`,
    ],
    hufal: ['—', '—', '—', '—'],
    hitpael: [`הִתְ${a}ַ${c2}ֵּ${c3}`, `הִתְ${a}ַ${c2}ְּ${c3}ִי`, `הִתְ${a}ַ${c2}ְּ${c3}וּ`, `הִתְ${a}ַ${c2}ֵּ${c3}ְנָה`],
  };
  // Lamed-he (ל״ה): ms em -ֵה (עֲשֵׂה, הֱיֵה, גַּלֵּה), fs -ִי, mpl -וּ, fpl -ֶינָה.
  // A regra geral somava o ה como 3ª radical (הִיְהִי, *גַּלְּהִי).
  if (lh) {
    const pre: Record<string, string | null> = {
      paal: `${a}ְ${qalMark}${c2}`,
      nifal: `הִ${a}ָּ${c2}`,
      piel: `${a}ַ${c2}ּ`,
      hifil: `הַ${a}ְ${c2}`,
      hitpael: `הִתְ${a}ַ${c2}ּ`,
    };
    const st = pre[b];
    if (st) {
      return [
        ['ms', `${st}ֵה`],
        ['fs', `${st}ִי`],
        ['mpl', `${st}וּ`],
        ['fpl', `${st}ֶינָה`],
      ];
    }
  }
  const [ms, fs, mpl, fpl] = T[b];
  return [
    ['ms', ms],
    ['fs', fs],
    ['mpl', mpl],
    ['fpl', fpl],
  ];
}

function infinitives(b: string, [a, c2, c3]: R3): [string, string] {
  const lg = isLamedGuttural(c3);
  const lh = isLamedHe(c3);
  if ((c2 === 'ו' || c2 === 'י') && c3 !== 'ה') {
    if (b === 'paal') {
      const v = c2 === 'י' ? 'ִי' : 'וּ';
      return [`לָ${a}${v}${c3}`, `${a}וֹ${c3}`];
    }
    if (b === 'hifil') {
      return [`לְהָ${a}ִי${c3}`, `הָ${a}ֵ${c3}`];
    }
  }
  if (lh) {
    // לִהְיוֹת, לַעֲשׂוֹת, לְגַלּוֹת, לְהַגְלוֹת, לְהִגָּלוֹת (construto em -וֹת).
    const cons: Record<string, [string, string]> = {
      paal: [`לִ${a}ְ${c2}וֹת`, `${a}ָ${c2}ֹה`],
      nifal: [`לְהִ${a}ָּ${c2}וֹת`, `הִ${a}ָּ${c2}ֵה`],
      piel: [`לְ${a}ַ${c2}ּוֹת`, `${a}ַ${c2}ֵּה`],
      hifil: [`לְהַ${a}ְ${c2}וֹת`, `הַ${a}ְ${c2}ֵה`],
      hitpael: [`לְהִתְ${a}ַ${c2}ּוֹת`, `הִתְ${a}ַ${c2}ֵּה`],
    };
    if (cons[b]) return cons[b];
  }
  switch (b) {
    case 'paal': {
      const furtive = c3 === 'ע' || c3 === 'ח';
      return [
        lh
          ? `לִ${a}ְ${c2}ֶ`
          : furtive
            ? `לִ${a}ְ${c2}ֹ${c3}ַ`
            : c3 === 'א'
              ? `לִ${a}ְ${c2}ֹ${c3}`
              : lg
                ? `לִ${a}ְ${c2}ַ${c3}`
                : `לִ${a}ְ${c2}ֹ${c3}`,
        lh ? `${a}ָ${c2}ֶה` : furtive ? `${a}ָ${c2}ֹ${c3}ַ` : `${a}ָ${c2}ֹ${c3}`,
      ];
    }
    case 'nifal':
      return [`לְהִ${a}ָּ${c2}ֵ${c3}`, lh ? `הִ${a}ָּ${c2}ֶה` : `הִ${a}ָּ${c2}ֹ${c3}`];
    case 'piel':
      return [lh ? `לְ${a}ַ${c2}ֶּ` : `לְ${a}ַ${c2}ֵּ${c3}`, lh ? `${a}ַ${c2}ֶּה` : `${a}ַ${c2}ֵּ${c3}`];
    case 'pual':
      return ['— (passivo sem infinitivo próprio)', '—'];
    case 'hifil':
      return [lh ? `לְהַ${a}ְ${c2}ִּ${c3}` : `לְהַ${a}ְ${c2}ִּי${c3}`, lh ? `הַ${a}ְ${c2}ֶ` : lg ? `הַ${a}ְ${c2}ַ${c3}` : `הַ${a}ְ${c2}ֵ${c3}`];
    case 'hufal':
      return ['— (passivo sem infinitivo próprio)', '—'];
    default:
      return [`לְהִתְ${a}ַ${c2}ֵּ${c3}`, `הִתְ${a}ַ${c2}ֵּ${c3}`];
  }
}

function participles(b: string, [a, c2, c3]: R3): string[][] {
  const qalMark = qalDagesh(a);
  const nifalMark = nifalDagesh(c2);
  if (c3 === 'ה') {
    const dg = 'אהחער'.includes(c2) ? '' : '\u05BC';
    switch (b) {
      case 'paal':
        return [
          [
            `${a}${qalMark}וֹ${c2}ֶה`,
            `${a}${qalMark}וֹ${c2}ָה`,
            `${a}${qalMark}וֹ${c2}ִים`,
            `${a}${qalMark}וֹ${c2}וֹת`,
          ],
          [
            `${a}ָ${qalMark}${c2}וּי`,
            `${a}ְ${qalMark}${c2}וּיָה`,
            `${a}ְ${qalMark}${c2}וּיִים`,
            `${a}ְ${qalMark}${c2}וּיוֹת`,
          ],
        ];
      case 'nifal':
        return [[`נִ${a}ְ${c2}ֶה`, `נִ${a}ְ${c2}ָה`, `נִ${a}ְ${c2}ִים`, `נִ${a}ְ${c2}וֹת`]];
      case 'piel':
        return [[`מְ${a}ַ${c2}${dg}ֶה`, `מְ${a}ַ${c2}${dg}ָה`, `מְ${a}ַ${c2}${dg}ִים`, `מְ${a}ַ${c2}${dg}וֹת`]];
      case 'pual':
        return [[`מְ${a}ֻ${c2}${dg}ֶה`, `מְ${a}ֻ${c2}${dg}ָה`, `מְ${a}ֻ${c2}${dg}ִים`, `מְ${a}ֻ${c2}${dg}וֹת`]];
      case 'hifil':
        return [[`מַ${a}ְ${c2}ֶה`, `מַ${a}ְ${c2}ָה`, `מַ${a}ְ${c2}ִים`, `מַ${a}ְ${c2}וֹת`]];
      case 'hufal':
        return [[`מָ${a}ְ${c2}ֶה`, `מָ${a}ְ${c2}ָה`, `מָ${a}ְ${c2}ִים`, `מָ${a}ְ${c2}וֹת`]];
      default:
        return [[`מִתְ${a}ַ${c2}${dg}ֶה`, `מִתְ${a}ַ${c2}${dg}ָה`, `מִתְ${a}ַ${c2}${dg}ִים`, `מִתְ${a}ַ${c2}${dg}וֹת`]];
    }
  }
  if ((c2 === 'ו' || c2 === 'י') && c3 !== 'ה' && b === 'paal') {
    return [
      [`${a}ָ${c3}`, `${a}ָ${c3}ָה`, `${a}ָ${c3}ִים`, `${a}ָ${c3}וֹת`],
      [`${a}וּ${c3}`, `${a}וּ${c3}ָה`, `${a}וּ${c3}ִים`, `${a}וּ${c3}וֹת`],
    ];
  }
  if ((c2 === 'ו' || c2 === 'י') && c3 !== 'ה' && b === 'hifil') {
    return [[`מֵ${a}ִי${c3}`, `מֵ${a}ִי${c3}ָה`, `מֵ${a}ִי${c3}ִים`, `מֵ${a}ִי${c3}וֹת`]];
  }
  if (a === 'נ' && !isLamedGuttural(c2) && b === 'hifil') {
    return [[`מַ${c2}ִּי${c3}`, `מַ${c2}ִּי${c3}ָה`, `מַ${c2}ִּי${c3}ִים`, `מַ${c2}ִּי${c3}וֹת`]];
  }
  switch (b) {
    case 'paal': {
      const furt = c3 === 'ע' || c3 === 'ח' ? 'ַ' : '';
      return [
        [
          `${a}${qalMark}וֹ${c2}ֵ${c3}${furt}`,
          `${a}${qalMark}וֹ${c2}ֶ${c3}ֶת`,
          `${a}${qalMark}וֹ${c2}ְ${c3}ִים`,
          `${a}${qalMark}וֹ${c2}ְ${c3}וֹת`,
        ],
        [
          `${a}ָ${qalMark}${c2}וּ${c3}${furt}`,
          `${a}ְ${qalMark}${c2}וּ${c3}ָה`,
          `${a}ְ${qalMark}${c2}וּ${c3}ִים`,
          `${a}ְ${qalMark}${c2}וּ${c3}וֹת`,
        ],
      ];
    }
    case 'nifal':
      return [[
        `נִ${a}ְ${c2}ָ${nifalMark}${c3}`,
        `נִ${a}ְ${c2}ֶ${nifalMark}${c3}ֶת`,
        `נִ${a}ְ${c2}ָ${nifalMark}${c3}ִים`,
        `נִ${a}ְ${c2}ָ${nifalMark}${c3}וֹת`,
      ]];
    case 'piel':
      return [[`מְ${a}ַ${c2}ֵּ${c3}`, `מְ${a}ַ${c2}ֶּ${c3}ֶת`, `מְ${a}ַ${c2}ְּ${c3}ִים`, `מְ${a}ַ${c2}ְּ${c3}וֹת`]];
    case 'pual':
      return [[`מְ${a}ֻ${c2}ָּ${c3}`, `מְ${a}ֻ${c2}ֶּ${c3}ֶת`, `מְ${a}ֻ${c2}ָּ${c3}ִים`, `מְ${a}ֻ${c2}ָּ${c3}וֹת`]];
    case 'hifil':
      return [[`מַ${a}ְ${c2}ִּ${c3}`, `מַ${a}ְ${c2}ִּ${c3}ָה`, `מַ${a}ְ${c2}ִּ${c3}ִים`, `מַ${a}ְ${c2}ִּ${c3}וֹת`]];
    case 'hufal':
      return [[`מָ${a}ְ${c2}ָּ${c3}`, `מָ${a}ְ${c2}ֶּ${c3}ֶת`, `מָ${a}ְ${c2}ָּ${c3}ִים`, `מָ${a}ְ${c2}ָּ${c3}וֹת`]];
    default:
      return [
        [`מִתְ${a}ַ${c2}ֵּ${c3}`, `מִתְ${a}ַ${c2}ֶּ${c3}ֶת`, `מִתְ${a}ַ${c2}ְּ${c3}ִים`, `מִתְ${a}ַ${c2}ְּ${c3}וֹת`],
      ];
  }
}

function personTable(
  caption: string,
  persons: string[],
  forms: string[],
  note?: string,
  section?: string,
): MorphTable {
  return {
    caption,
    head: ['pessoa', 'forma'],
    rows: persons.map((p, i) => [p, forms[i] ?? '—']),
    note,
    section,
  };
}

const VERB_SET: Set<string> = new Set([...Object.keys(ROOT_GLOSS), ...EXTRA_VERB_ROOTS]);
// Raízes verbais extraídas dos verbetes POS-tagged: servem para RECONHECER
// um verbo, mas não para ESCOLHER a raiz (o dicionário tem ruído: נהי vs היה).
import { verbLemma, verbLemmaVersion } from '../verbLemmas';
// Memoizado pela versão do store: o JSON pode chegar depois do módulo ser avaliado.
let verbSetExtCache: { version: number; set: Set<string> } | undefined;
function verbSetExt(): Set<string> {
  const version = verbLemmaVersion();
  if (!verbSetExtCache || verbSetExtCache.version !== version) {
    const set = new Set<string>();
    for (const root of Object.values(verbLemma('heb') ?? {})) {
      const c = consonants(root);
      if (c.length >= 2 && c.length <= 4) set.add(c);
    }
    verbSetExtCache = { version, set };
  }
  return verbSetExtCache.set;
}

/** Sufixos de substantivos irregulares, na ordem das linhas da tabela (1ª sg … 3ª fpl). */
const SUFIXOS_IRREGULARES: Record<string, { sg: string[]; pl: string[] }> = {
  // “Pai”, “irmão” e “boca” guardam o yod do construto antes do sufixo (אָבִי, אָחִיךָ, פִּיו).
  [String('אָב').normalize('NFC')]: {
    sg: ['אָבִי', 'אָבִיךָ', 'אָבִיךְ', 'אָבִיו', 'אָבִיהָ', 'אָבִינוּ', 'אֲבִיכֶם', 'אֲבִיכֶן', 'אֲבִיהֶם', 'אֲבִיהֶן'],
    pl: [],
  },
  [String('אָח').normalize('NFC')]: {
    sg: ['אָחִי', 'אָחִיךָ', 'אָחִיךְ', 'אָחִיו', 'אָחִיהָ', 'אָחִינוּ', 'אֲחִיכֶם', 'אֲחִיכֶן', 'אֲחִיהֶם', 'אֲחִיהֶן'],
    pl: [],
  },
  [String('פֶּה').normalize('NFC')]: {
    sg: ['פִּי', 'פִּיךָ', 'פִּיךְ', 'פִּיו', 'פִּיהָ', 'פִּינוּ', 'פִּיכֶם', 'פִּיכֶן', 'פִּיהֶם', 'פִּיהֶן'],
    pl: [],
  },
  [String('אִשָּׁה').normalize('NFC')]: {
    sg: ['אִשְׁתִּי', 'אִשְׁתְּךָ', 'אִשְׁתֵּךְ', 'אִשְׁתּוֹ', 'אִשְׁתָּהּ', 'אִשְׁתֵּנוּ', 'אִשְׁתְּכֶם', 'אִשְׁתְּכֶן', 'אִשְׁתָּם', 'אִשְׁתָּן'],
    pl: ['נָשַׁי', 'נָשֶׁיךָ', 'נָשַׁיִךְ', 'נָשָׁיו', 'נָשֶׁיהָ', 'נָשֵׁינוּ', 'נְשֵׁיכֶם', 'נְשֵׁיכֶן', 'נְשֵׁיהֶם', 'נְשֵׁיהֶן'],
  },
};

function nounResult(eff: string, display?: string): HebrewAnalysis {
  const n = analyzeHebrewNoun(eff);
  if (!n) {
    return {
      lemma: display ?? eff,
      root: '',
      kind: 'unknown',
      tables: [],
      notes: ['Não reconheci como substantivo nem como verbo. Tente a forma base.'],
    };
  }
  // ERR-134: plural/forma com clítico que casa com o léxico (בָּנִים, בנ,
  // לְעוֹלָם) mostra o lema do dicionário (בֵּן, עוֹלָם), não a forma crua.
  // Com proclítico (בְּרֵאשִׁית, לְעוֹלָם) a forma do texto continua como lema
  // (contrato Web × Mobile); a tabela "A palavra" já mostra לְ + עוֹלָם.
  const lexLemma = stripHebClitics(eff).clitics.length ? undefined : n.entry?.v;
  const lemaFinal = lexLemma ?? display ?? eff;
  let tabelas =
    display && display !== eff
      ? n.tables.map((t) =>
          t.caption === 'A palavra'
            ? { ...t, rows: t.rows.map((r) => (r[0] === 'forma no texto' ? [r[0], display] : r)) }
            : t,
        )
      : n.tables;
  // ERR-297 (reteste 25/12): אִשָּׁה é irregular: com sufixo o tema é אִשְׁתּ־
  // (אִשְׁתִּי “minha mulher”) e o plural, נָשׁ־/נְשֵׁי־ (נָשַׁי “minhas mulheres”).
  const irreg = SUFIXOS_IRREGULARES[lemaFinal.normalize('NFC')];
  if (irreg) {
    if (!tabelas.some((t) => /^Sufixos pronominais — singular/.test(t.caption))) {
      const PESSOAS = ['1ª sg (meu)', '2ª ms (teu)', '2ª fs (tua)', '3ª ms (dele)', '3ª fs (dela)', '1ª pl (nosso)', '2ª mpl (vosso)', '2ª fpl (vossa)', '3ª mpl (deles)', '3ª fpl (delas)'];
      const onde = tabelas.findIndex((t) => /^Absoluto/.test(t.caption)) + 1;
      tabelas = [
        ...tabelas.slice(0, onde),
        table('Sufixos pronominais — singular (“minha palavra”…)', ['pessoa', 'forma'], PESSOAS.map((p, i) => [p, irreg.sg[i]]), undefined, tabelas[onde - 1]?.section),
        ...tabelas.slice(onde),
      ];
    }
    tabelas = tabelas.map((t) =>
      /^Sufixos pronominais — singular/.test(t.caption)
        ? { ...t, rows: t.rows.map((r, i) => (irreg.sg[i] ? [r[0], irreg.sg[i]] : r)) }
        : /^Sufixos pronominais — plural/.test(t.caption)
          ? { ...t, rows: t.rows.map((r, i) => (irreg.pl[i] ? [r[0], irreg.pl[i]] : r)) }
          : t,
    );
  }
  // ERR-404: אֱלֹהִים é plural de majestade: construto אֱלֹהֵי e sufixos de
  // plural (אֱלֹהַי, אֱלֹהֶיךָ, אֱלֹהָיו, אֱלֹהֵינוּ), não "singular tantum".
  if (lemaFinal.normalize('NFC') === 'אֱלֹהִים'.normalize('NFC')) {
    const PESSOAS = ['1ª sg (meu)', '2ª ms (teu)', '2ª fs (tua)', '3ª ms (dele)', '3ª fs (dela)', '1ª pl (nosso)', '2ª mpl (vosso)', '2ª fpl (vossa)', '3ª mpl (deles)', '3ª fpl (delas)'];
    const FORMAS = ['אֱלֹהַי', 'אֱלֹהֶיךָ', 'אֱלֹהַיִךְ', 'אֱלֹהָיו', 'אֱלֹהֶיהָ', 'אֱלֹהֵינוּ', 'אֱלֹהֵיכֶם', 'אֱלֹהֵיכֶן', 'אֱלֹהֵיהֶם', 'אֱלֹהֵיהֶן'];
    tabelas = [
      ...tabelas
        .filter((t) => !/^Sufixos pronominais/.test(t.caption))
        .map((t) =>
          t.caption === 'A palavra'
            ? { ...t, rows: t.rows.map((r) => (r[0] === 'número' ? [r[0], 'plural de majestade (sentido singular)'] : r)) }
            : /^Absoluto/.test(t.caption)
              ? { ...t, rows: [['plural (majestade)', 'אֱלֹהִים', 'אֱלֹהֵי', 'הָאֱלֹהִים']] }
              : t,
        ),
      {
        caption: 'Sufixos pronominais — plural (“meu Deus”, “teu Deus”…)',
        head: ['pessoa', 'forma'],
        rows: PESSOAS.map((p, i) => [p, FORMAS[i]]),
        note: 'Como é plural na forma, os sufixos são os do plural: אֱלֹהַי “meu Deus”, אֱלֹהֵינוּ “nosso Deus”.',
        section: tabelas.find((t) => /^Sufixos pronominais/.test(t.caption))?.section ?? tabelas.find((t) => /^Absoluto/.test(t.caption))?.section,
      },
    ];
  }
  return {
    lemma: lemaFinal,
    root: '',
    kind: 'noun',
    // ERR-267: a ficha mostrava a forma já cortada (עינ) em "forma no texto".
    tables: tabelas,
    notes: n.notes,
    gloss: n.gloss,
    titleExtra: n.titleExtra,
  };
}

/** Substantivo com possível 2ª leitura de particípio (מדבר = "deserto" ou
 *  "falando" de דבר): mantém o substantivo e oferece o botão da raiz.
 *  Sem niqqud o singular é ambíguo por natureza — o plural (מדברים) já
 *  decide sozinho pelo looksVerbal. */
function nounWithDual(display: string, eff: string, bare: string): HebrewAnalysis {
  const n = nounResult(eff, display);
  if (n.kind === 'noun' && bare.startsWith('מ') && bare.length >= 4) {
    const core = bare.slice(1).replace(/(ימ|ות)$/, '');
    // VERB_SET usa finais (שכן); o bare é medial (שכנ) — tenta os dois.
    const finals = (s: string) =>
      s.replace(
        /[כמנפצ]$/,
        (c) => (({ כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' }) as Record<string, string>)[c],
      );
    const cands = new Set<string>();
    for (const c of [core, core.slice(0, 3), core.slice(-3)]) {
      cands.add(c);
      cands.add(finals(c));
    }
    const cand = [...cands].find((c) => VERB_SET.has(c));
    if (cand) {
      n.notes.push(
        `Duas leituras: substantivo acima ou particípio de ${cand} (“${ROOT_GLOSS[cand] ?? 'ver paradigma'}”) — o contexto decide.`,
      );
      n.rootAction = { label: cand, lemma: cand };
    }
  }
  return n;
}

/** Tira plural/dual nominal (ים-/ות-) para conferir o singular no léxico. */
function stripNominalPlural(medialCons: string): string | null {
  if (medialCons.length >= 5 && medialCons.endsWith('ימ')) return medialCons.slice(0, -2);
  if (medialCons.length >= 5 && medialCons.endsWith('ות')) return medialCons.slice(0, -2);
  return null;
}

// ERR-134: letras finais (ך ם ן ף ץ) só no fim da palavra. A geração por
// concatenação produzia הָלְךָה, הָלַךְתָּ e um הָלַך final sem a forma sofit.
const FINAL_TO_MEDIAL: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
const MEDIAL_TO_FINAL: Record<string, string> = { כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' };
export function fixHebrewFinalLetters(text: string): string {
  return text.replace(/[\u05D0-\u05EA\u0591-\u05C7]+/g, (word) => {
    const chars = Array.from(word);
    let last = -1;
    for (let i = chars.length - 1; i >= 0; i--) {
      if (/[\u05D0-\u05EA]/.test(chars[i])) {
        last = i;
        break;
      }
    }
    if (last < 0) return word;
    for (let i = 0; i < last; i++) {
      const m = FINAL_TO_MEDIAL[chars[i]];
      if (m) chars[i] = m;
    }
    const f = MEDIAL_TO_FINAL[chars[last]];
    // Só converte a última letra quando a palavra está vocalizada (forma gerada);
    // consoantes cruas (raízes "הלכ") ficam como vieram.
    if (f && /[\u05B0-\u05BC]/.test(word)) chars[last] = f;
    if (chars[last] === 'ך' && last === chars.length - 1 && /[\u05B0-\u05BC]/.test(word)) {
      chars.push('\u05B0');
    }
    // Gutural inicial não leva shva simples: הְלַכְתֶּם → הֲלַכְתֶּם.
    if (/^[אהחע]\u05B0/.test(chars.join(''))) chars.splice(1, 1, '\u05B2');
    // לִעְשׂוֹת → לַעֲשׂוֹת (ע após prefixo pede hataf-patah).
    return chars.join('').replace(/^לִעְ/, 'לַעֲ');
  });
}

/**
 * QA 20/12 (Tarsila): verbos פ״ו (pe-waw originais: ישב, ירד, ילד, יצא, ידע)
 * perdem o yod no futuro, no imperativo e no infinitivo construto
 * (יֵשֵׁב, שֵׁב, לָשֶׁבֶת). O gerador regular dava יִיְשֹׁב.
 */
const PE_WAW: Record<string, { fut: string[]; imp: string[]; inf: [string, string] }> = semProto(PE_WAW_JSON) as unknown as Record<string, { fut: string[]; imp: string[]; inf: [string, string] }>;

const PE_WAW_WAYY: Record<string, string[]> = semProto(PE_WAW_WAYY_JSON) as unknown as Record<string, string[]>;

/**
 * Tabelas de verbo פ״י: Pa'al dos pe-waw (acima), Nif'al com ו no lugar do
 * yod (נוֹשַׁב, יִוָּשֵׁב, הִוָּשֵׁב) e futuro Pa'al dos estativos com
 * hireq-yod (יִירַשׁ). Antes: נִיְשַׁב, יִיָּשֵׁב, יִיְרַשׁ.
 */
function peYodTables(t: MorphTable, root: string): MorphTable {
  const pw = PE_WAW[root];
  const caption = t.caption ?? '';
  const nfc = (x: string) => x.normalize('NFC');
  if (/Pa'al/.test(caption) && pw) {
    if (/^Futuro/.test(caption)) return { ...t, rows: t.rows.map((r, i) => (pw.fut[i] ? [r[0], pw.fut[i]] : r)) };
    if (/^Imperativo/.test(caption)) {
      return {
        ...t,
        rows: t.rows.map((r) =>
          r[0] === 'imperativo'
            ? ['imperativo', ...pw.imp]
            : r[0] === 'infinitivo'
              ? ['infinitivo', pw.inf[0], pw.inf[1], r[3] ?? '', r[4] ?? '']
              : r,
        ),
      };
    }
  }
  if (/Pa'al/.test(caption) && !pw && /^Futuro/.test(caption)) {
    // יִיְרַשׁ → יִירַשׁ (yod quiescente com hireq)
    return { ...t, rows: t.rows.map((r) => r.map((c, i) => (i === 0 ? c : nfc(c.normalize('NFD').replace(/^([יתאנ][\u05B4\u05B6]\u05BC?)\u05D9\u05B0/, '$1\u05D9'))))) };
  }
  if (/Nif'al/.test(caption)) {
    return {
      ...t,
      rows: t.rows.map((r) =>
        r.map((c, i) => {
          if (i === 0 || !c || c === '—') return c;
          let f = c.normalize('NFD');
          // qatal / particípio: נִיְשַׁב → נוֹשַׁב
          f = f.replace(/^\u05E0\u05B4\u05D9\u05B0([\u05D0-\u05EA])([\u0591-\u05C7]*)/, (_m, c, marks: string) => `\u05E0\u05D5\u05B9${c}${marks.replace(/\u05BC/g, '')}`);
          // futuro / imperativo / infinitivo: יִיָּשֵׁב → יִוָּשֵׁב, הִיָּשֵׁב → הִוָּשֵׁב
          f = f.replace(/^((?:\u05DC\u05B0)?[יתאנה][\u05B4\u05B6]\u05BC?)\u05D9(\u05B8\u05BC|\u05BC\u05B8)/, '$1\u05D5\u05B8\u05BC');
          return nfc(f);
        }),
      ),
    };
  }
  if (/Vav-consecutivo/.test(caption) || /Vav-consecutivo/.test(t.section ?? '')) {
    return {
      ...t,
      rows: t.rows.map((r) => {
        if (r[0] === "Pa'al" && PE_WAW_WAYY[root]) return [r[0], ...PE_WAW_WAYY[root]];
        if (r[0] === "Nif'al")
          return r.map((c, i) =>
            i === 0 ? c : nfc(c.normalize('NFD').replace(/^(\u05D5[\u05B7\u05B8][יתאנ][\u05B4\u05B6]\u05BC?)\u05D9(\u05B8\u05BC|\u05BC\u05B8)/, '$1\u05D5\u05B8\u05BC')),
          );
        return r;
      }),
    };
  }
  return t;
}

/**
 * Verbos pe-gutural (1º radical א ה ח ע). O modelo aplicava o esquema forte
 * e deixava o gutural com sheva simples: יִעְמֹד, נִעְמַד, הִעְמִיד, יִאְמֹר.
 * O gutural pede sheva composto e muda a vogal do prefixo: יַעֲמֹד, נֶעֱמַד,
 * הֶעֱמִיד, יֵעָמֵד (sem dagesh, com alongamento compensatório).
 * אמר/אכל/אבד são pe-aleph quiescentes: יֹאמַר, וַיֹּאמֶר, לֵאמֹר.
 */
const PE_ALEPH_QUIESCENT = new Set<string>(PE_ALEPH_QUIESCENT_JSON);
const HATEPH_SEGOL = '\u05B1';
const HATEPH_PATACH = '\u05B2';
const HATEPH_QAMETS = '\u05B3';
const SEGOL = '\u05B6';
const PATACH = '\u05B7';
const TSERE = '\u05B5';

type GutBinyan = 'qal' | 'nifal' | 'hifil' | 'hufal' | null;

function gutBinyanOf(label: string): GutBinyan {
  if (/Pa'al/.test(label)) return 'qal';
  if (/Nif'al/.test(label)) return 'nifal';
  if (/Hif'il/.test(label)) return 'hifil';
  if (/Huf'al/.test(label)) return 'hufal';
  return null;
}

function fixPeGutturalForm(form: string, g: string, bin: GutBinyan, qatal: boolean, aTheme = false): string {
  if (!form || form === '—' || !bin) return form;
  const f = form.normalize('NFD');
  const nfc = (x: string) => x.normalize('NFC');
  const fullFor = (h: string) => (h === HATEPH_SEGOL ? SEGOL : h === HATEPH_QAMETS ? '\u05B8' : PATACH);
  // prefixo (com vav-consecutivo opcional) + gutural com sheva + consoante seguinte
  const re = new RegExp(
    `^((?:\\u05D5[\\u05B7\\u05B8]\\u05BC?)?(?:\\u05DC\\u05B0)?)([\\u05D0-\\u05EA])([\\u05B0-\\u05BB]*)(\\u05BC?)${g}\\u05B0([\\u05D0-\\u05EA])([\\u0591-\\u05C7]*)`,
  );
  if (bin === 'nifal' && !qatal) {
    // יִעָּמֵד → יֵעָמֵד, הִעָּמֵד → הֵעָמֵד
    const reNif = new RegExp(`^((?:\\u05D5[\\u05B7\\u05B8]\\u05BC?)?(?:\\u05DC\\u05B0)?)([\\u05D0-\\u05EA])[\\u05B4\\u05B6](\\u05BC?)${g}\\u05B8\\u05BC`);
    return nfc(f.replace(reNif, (_m, pre: string, p: string, dg: string) => `${pre}${p}${TSERE}${dg}${g}\u05B8`));
  }
  const m = f.match(re);
  if (!m) {
    // imperativo/infinitivo do Pa'al começam no próprio gutural: אֲמֹר → אֱמֹר
    // (só o imperativo, de tema ֹ; אֲמַרְתֶּם e אֲמוּרָה já estão certos)
    if (bin === 'qal' && g === 'א') {
      // estativo de tema "a": אֲהַב → אֱהַב; אִהְבִי → אֶהֱבִי, אִהְבוּ → אֶהֱבוּ
      if (aTheme) {
        return nfc(
          f
            .replace(/^\u05D0\u05B2(?=[\u05D0-\u05EA]\u05BC?\u05B7)/, `\u05D0${HATEPH_SEGOL}`)
            .replace(/^\u05D0\u05B4([\u05D0-\u05EA])\u05B0([\u05D0-\u05EA])(\u05B4\u05D9|\u05D5\u05BC)$/, `\u05D0${SEGOL}$1${HATEPH_SEGOL}$2$3`),
        );
      }
      return nfc(f.replace(/^\u05D0\u05B2(?=[\u05D0-\u05EA]\u05B9)/, `\u05D0${HATEPH_SEGOL}`));
    }
    return form;
  }
  const [whole, pre, p, vowels, dg, next, nextMarks] = m;
  let pv: string;
  let hateph: string;
  if (bin === 'qal') {
    if (p === 'ל') {
      pv = g === 'א' ? SEGOL : PATACH;
      hateph = g === 'א' ? HATEPH_SEGOL : HATEPH_PATACH;
    } else if (p === 'א') {
      pv = SEGOL;
      hateph = HATEPH_SEGOL;
    } else if (g === 'א' || (aTheme && g !== 'ע')) {
      // estativos de tema "a": יֶאֱהַב, יֶחֱזַק (não יַחְזַק)
      pv = SEGOL;
      hateph = HATEPH_SEGOL;
    } else {
      pv = PATACH;
      hateph = g === 'ח' ? '\u05B0' : HATEPH_PATACH;
    }
  } else if (bin === 'nifal') {
    pv = SEGOL;
    hateph = HATEPH_SEGOL;
  } else if (bin === 'hifil') {
    if (qatal && p === 'ה') {
      pv = SEGOL;
      hateph = HATEPH_SEGOL;
    } else {
      pv = vowels.includes('\u05B7') ? PATACH : vowels || PATACH;
      hateph = HATEPH_PATACH;
    }
  } else {
    pv = vowels || '\u05B8';
    hateph = HATEPH_QAMETS;
  }
  // Sheva composto antes de sheva vira vogal plena: יַעֲמֹד, mas יַעַמְדוּ.
  if (hateph !== '\u05B0' && /\u05B0/.test(nextMarks)) hateph = fullFor(hateph);
  const rebuilt = `${pre}${p}${pv}${dg}${g}${hateph}${next}${nextMarks}`;
  return nfc(f.replace(whole, rebuilt));
}

function peAlephQuiescentFut(root: string): string[] {
  const [, c2, c3f] = Array.from(root);
  const c3 = finalToMedial(c3f);
  const fin = (x: string) => fixHebrewFinalLetters(x);
  const base = (p: string) => `${p}\u05B9\u05D0${c2}`; // יֹא + c2
  const a = (p: string) => fin(`${base(p)}${PATACH}${c3}`);
  const voc = (p: string, suf: string) => `${base(p)}\u05B0${c3}${suf}`;
  const fpl = (p: string) => `${base(p)}${PATACH}${c3}\u05B0\u05E0\u05B8\u05D4`;
  return [
    a('\u05D9'),
    a('\u05EA\u05BC'),
    voc('\u05EA\u05BC', '\u05B4\u05D9'),
    fin(`\u05D0\u05B9${c2}${PATACH}${c3}`),
    voc('\u05D9', '\u05D5\u05BC'),
    fpl('\u05EA\u05BC'),
    voc('\u05EA\u05BC', '\u05D5\u05BC'),
    fpl('\u05EA\u05BC'),
    a('\u05E0'),
  ].map((x) => x.normalize('NFC'));
}

function peGutturalTables(t: MorphTable, root: string): MorphTable {
  const g = root[0];
  const caption = `${t.caption ?? ''}`;
  const quiescent = PE_ALEPH_QUIESCENT.has(root);
  const aTheme = QAL_A_THEME.has(root);
  const [, c2, c3f] = Array.from(root);
  if (/Vav-consecutivo/.test(caption) || /Vav-consecutivo/.test(t.section ?? '')) {
    return {
      ...t,
      rows: t.rows.map((r) => {
        if (quiescent && r[0] === "Pa'al") {
          const fut = peAlephQuiescentFut(root);
          const theme = root === 'אמר' ? SEGOL : PATACH;
          const c3 = finalToMedial(c3f);
          const short = (p: string) => fixHebrewFinalLetters(`\u05D5${PATACH}${p}\u05BC\u05B9\u05D0${c2}${theme}${c3}`).normalize('NFC');
          return [
            r[0],
            short('\u05D9'),
            short('\u05EA'),
            `\u05D5${PATACH}${fut[2]}`.normalize('NFC'),
            `\u05D5\u05B8${fut[3]}`.normalize('NFC'),
            `\u05D5${PATACH}\u05D9\u05BC${fut[4].normalize('NFD').slice(1)}`.normalize('NFC'),
            short('\u05E0'),
          ];
        }
        const bin = gutBinyanOf(r[0]);
        const out = r.map((c, i) => (i === 0 ? c : fixPeGutturalForm(c, g, bin, false, aTheme && bin === 'qal')));
        // אהב: 1ª sg narrativa וָאֹהַב (Ml 1,2), com o א quiescente
        if (root === 'אהב' && bin === 'qal') out[4] = 'וָאֹהַב';
        return out;
      }),
    };
  }
  const bin = gutBinyanOf(caption);
  if (!bin) return t;
  if (quiescent && bin === 'qal' && /^Futuro/.test(caption)) {
    const fut = peAlephQuiescentFut(root);
    return { ...t, rows: t.rows.map((r, i) => (fut[i] ? [r[0], fut[i]] : r)) };
  }
  return {
    ...t,
    rows: t.rows.map((r) => {
      const isPart = /particípio/.test(r[0]);
      const rowQatal = /^Passado/.test(caption) || (bin === 'nifal' && isPart);
      if (quiescent && bin === 'qal' && r[0] === 'infinitivo') {
        const c3 = finalToMedial(c3f);
        const cons =
          root === 'אמר'
            ? `\u05DC\u05B5\u05D0\u05DE\u05B9\u05E8`
            : fixHebrewFinalLetters(`\u05DC${SEGOL}\u05D0${HATEPH_SEGOL}${c2}\u05B9${c3}`);
        return ['infinitivo', cons.normalize('NFC'), ...r.slice(2)];
      }
      return r.map((c, i) => {
        if (i === 0) return c;
        if (r[0] === 'infinitivo' && i >= 3) return c;
        return fixPeGutturalForm(c, g, bin, rowQatal, aTheme && bin === 'qal' && !rowQatal);
      });
    }),
  };
}

function halakPaal(t: MorphTable): MorphTable {
  if (!/Pa'al/.test(t.caption)) return t;
  if (/^Futuro/.test(t.caption)) {
    const forms = ['יֵלֵךְ', 'תֵּלֵךְ', 'תֵּלְכִי', 'אֵלֵךְ', 'יֵלְכוּ', 'תֵּלַכְנָה', 'תֵּלְכוּ', 'תֵּלַכְנָה', 'נֵלֵךְ'];
    return { ...t, rows: t.rows.map((r, i) => (forms[i] ? [r[0], forms[i]] : r)) };
  }
  if (/^Imperativo/.test(t.caption)) {
    return {
      ...t,
      rows: t.rows.map((r) =>
        r[0] === 'imperativo'
          ? ['imperativo', 'לֵךְ', 'לְכִי', 'לְכוּ', 'לֵכְנָה']
          : r[0] === 'infinitivo'
            ? ['infinitivo', 'לָלֶכֶת', 'הָלוֹךְ', r[3] ?? '', r[4] ?? '']
            : r,
      ),
    };
  }
  return t;
}

/**
 * QA1219-A8: Hif'il/Huf'al. O modelo punha dagesh no 2º radical mesmo fora
 * das begadkefat (הִהְלִּךְ) e esquecia o yod do Hif'il (הִכְתִּב → הִכְתִּיב).
 * Verbos pe-yod/pe-waw e הלך usam o tema com וֹ/וּ (הוֹשִׁיב, הוֹלִיךְ, הוּשַׁב).
 */
function fixHifilForm(form: string, binyan: 'hifil' | 'hufal', peYod: boolean, wayy: boolean, lamedHe = false): string {
  if (!form || form === '—') return form;
  let f = form.normalize('NFD');
  // 1) dagesh lene só em בגדכפת depois de shewa
  f = f.replace(/\u05B0([\u05D0-\u05EA])([\u05B0-\u05BB]?)\u05BC/g, (m, c, v) =>
    /[בגדכפת]/.test(c) ? m : `\u05B0${c}${v}`,
  );
  if (binyan === 'hifil' && !lamedHe) {
    // 2) yod do Hif'il: C2 com hireq seguido do 3º radical
    // (não quando o yod já está lá: הִכְתַּבְתִּי não vira הִכְתַּבְתִּיי)
    f = f.replace(/\u05B0([\u05D0-\u05EA])\u05B4(\u05BC?)([\u05D0-\u05D8\u05DA-\u05EA])/g, '\u05B0$1\u05B4$2\u05D9$3');
    // 3) wayyiqtol sem terminação: tsere curto (וַיַּכְתֵּב)
    if (wayy) f = f.replace(/\u05B4(\u05BC?)\u05D9([\u05D0-\u05EA]\u05B0?)$/, '\u05B5$1$2');
  }
  if (peYod) {
    const v = binyan === 'hifil' ? '\u05D5\u05B9' : '\u05D5\u05BC';
    // Ao substituir הִידְ / הָידְ por הוֹד / הוּד, a sílaba abre e o dagesh lene
    // em C2 (בגדכפת) não cabe mais (הוֹדִיעַ / הוּדַע, nunca הוֹדִּיעַ / הוּדַּע).
    f = f.replace(
      /([הימתאנ])([\u05B4\u05B7\u05B8])(\u05BC?)[\u05D9\u05D4]\u05B0([\u05D0-\u05EA])([\u05B0-\u05BB]?)\u05BC/g,
      `$1$3${v}$4$5`,
    );
    f = f.replace(/([הימתאנ])([\u05B4\u05B7\u05B8])(\u05BC?)[\u05D9\u05D4]\u05B0/, (_m, p, _vv, dg) => `${p}${dg}${v}`);
    // Remove também dagesh lene que tenha ficado após וֹ/וּ (ex. מוֹדִּיע → מוֹדִיע, הוּדַּע → הוּדַע).
    f = f.replace(/(\u05D5[\u05B9\u05BC])([\u05D0-\u05EA])([\u05B0-\u05BB]?)\u05BC/g, '$1$2$3');
  }
  // Pataḥ furtivo em ע/ח final após vogal alta/longa (הוֹדִיעַ, לְהוֹדִיעַ, מוֹדִיעַ, וַיּוֹדֵעַ).
  if (binyan === 'hifil' && !lamedHe) {
    f = f.replace(/(\u05B4\u05D9|\u05B5)([עח])$/, '$1$2\u05B7');
  }
  return f.normalize('NFC');
}

/** Raízes comuns em que ש é sin (שׂ); nas demais, o ש do verbo é shin. */
const SIN_ROOTS = new Set<string>(SIN_ROOTS_JSON);

/**
 * QA 20/12 (Tarsila): o ponto do shin/sin some porque o verbo é montado das
 * consoantes (הוֹשִיב, נִשְמַר); e o dagesh lene só cabe em בגדכפת depois de
 * shewa (נִהְלַּךְ → נִהְלַךְ). Vale para todos os binyanim.
 */
function fixVerbPointing(form: string, sin: boolean): string {
  if (!form || form === '—') return form;
  let f = form.normalize('NFD');
  f = f.replace(/\u05B0([\u05D0-\u05EA])([\u05B0-\u05BB]?)\u05BC/g, (m, c, v) =>
    /[בגדכפת]/.test(c) ? m : `\u05B0${c}${v}`,
  );
  f = f.replace(/\u05E9(?![\u0591-\u05C7]*[\u05C1\u05C2])/g, `\u05E9${sin ? '\u05C2' : '\u05C1'}`);
  return f.normalize('NFC');
}

export function analyzeHebrewWord(raw: string): HebrewAnalysis {
  // ERR-193: וָאֱהִי é 1ª sg vav-consecutivo (wayyiqtol) de היה, nunca substantivo.
  const nfc = (raw || '').normalize('NFC').trim();
  if (nfc === 'וָאֱהִי' || nfc === 'וָאֶהִי') {
    const base = finishHebrewVerb(analyzeHebrewWordImpl('היה'));
    return {
      ...base,
      notes: [`“${nfc}” é 1ª pessoa do singular do vav-consecutivo (wayyiqtol) de הָיָה (“e eu fui / estive”).`, ...base.notes],
    };
  }
  // ERR-1209: aliases declarativos (ex.: הושיע/הוֹשִׁיעַ → ישע) também valem
  // quando analyzeHebrewWord/lemmaOfForm são chamados diretamente.
  const HEB_ALIASES = semProto(HEB_ALIASES_JSON) as unknown as Record<string, { lema: string; pos?: string; nota?: string }>;
  const alias = HEB_ALIASES[nfc] ?? HEB_ALIASES[stripNiqqud(nfc)];
  if (alias?.lema && alias.lema !== nfc && alias.pos === 'VERB') {
    const base = finishHebrewVerb(analyzeHebrewWordImpl(alias.lema));
    if (base.kind.startsWith('verb')) {
      return {
        ...base,
        notes: alias.nota ? [`“${nfc}”: ${alias.nota}`, ...base.notes] : base.notes,
      };
    }
  }
  return finishHebrewVerb(analyzeHebrewWordImpl(raw));
}

/**
 * QA1219-A7: paradigma verbal de um lema que, sozinho, parece nome
 * (הָגָה, רָחַף terminam como femininos em ־ָה). Usado quando a busca já
 * escolheu a classe verbal pela forma do texto (יֶהְגֶּה, מְרַחֶפֶת).
 */
export function isKnownHebrewVerbRoot(lemma: string): boolean {
  const root = consonants(stripNiqqud(lemma));
  return root.length === 3 && (VERB_SET.has(root) || verbSetExt().has(root));
}

export function analyzeHebrewVerbLemma(lemma: string): HebrewAnalysis | null {
  const root = consonants(stripNiqqud(lemma));
  if (root.length !== 3) return null;
  const a = verbResult(lemma, root);
  if (!a.kind.startsWith('verb') || !a.tables.length) return null;
  return finishHebrewVerb(a);
}

function finishHebrewVerb(a: HebrewAnalysis): HebrewAnalysis {
  if (!a.kind.startsWith('verb')) return a;
  // הלך segue o modelo pe-yod no futuro/imperativo/infinitivo (יֵלֵךְ, לֵךְ, לָלֶכֶת).
  const rootCons = consonants(a.root || a.lemma).replace(/ך$/, 'כ');
  const isHalak = rootCons === 'הלכ';
  const peYod = isHalak || /^[יו]/.test(rootCons);
  const lemmaNfd = (a.lemma || '').normalize('NFD');
  const sinRoot = /\u05C2/.test(lemmaNfd) || (!/\u05C1/.test(lemmaNfd) && SIN_ROOTS.has(rootCons.replace(/[ךםןףץ]$/, (m) => ({ ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' })[m] as string)));
  const binOf = (t: MorphTable, rowLabel: string): 'hifil' | 'hufal' | null => {
    const s = `${t.caption ?? ''} ${t.section ?? ''}`;
    if (/Hif'il/.test(rowLabel) || (/Hif'il/.test(s) && !/Huf'al/.test(s))) return 'hifil';
    if (/Huf'al/.test(rowLabel) || /Huf'al/.test(s)) return 'hufal';
    return null;
  };
  // היה/חיה mantêm hireq + sheva mudo: יִהְיֶה, יִחְיֶה, לִהְיוֹת.
  const peGut = !isHalak && /^[אהחע]/.test(rootCons) && rootCons.length === 3 && rootCons !== 'היה' && rootCons !== 'חיה';
  const fixed: HebrewAnalysis = {
    ...a,
    tables: (isHalak
      ? a.tables.map(halakPaal)
      : /^י/.test(rootCons)
        ? a.tables.map((t) => peYodTables(t, rootCons))
        : rootCons === 'לקח'
          ? a.tables.map((t) => (/Nif'al/.test(t.caption ?? '') ? t : peYodTables(t, rootCons)))
        : a.tables
    ).map((t) => ({
      ...t,
      rows: t.rows.map((r) => {
        const rowBin = /^(Hif'il|Huf'al)$/.test(r[0]) ? binOf(t, r[0]) : binOf(t, '');
        const wayy = /^(Hif'il|Huf'al)$/.test(r[0]);
        return r.map((c, i) =>
          i === 0
            ? c
            : fixHebrewFinalLetters(
                fixVerbPointing(
                  rowBin ? fixHifilForm(c, rowBin, peYod, wayy, /ה$/.test(rootCons)) : c,
                  sinRoot,
                ),
              ),
        );
      }),
    })),
  };
  const regular = peGut ? fixed.tables.map((t) => peGutturalTables(t, rootCons)) : fixed.tables;
  const raiz = rootCons.replace(/[כמנפצ]$/, (c) => MEDIAL_TO_FINAL[c]);
  const { tables, nota } = aplicaAtestadas(regular, raiz, sinRoot);
  const QATAL_3MS_CITATION = new Set(['שמר', 'אמר', 'ברא']);
  const qatalTable =
    tables.find((t) => /^Passado \(qatal\) — Pa'al/.test(t.caption)) ??
    tables.find((t) => /^Passado \(qatal\)/.test(t.caption));
  const qatal3ms = qatalTable?.rows.find((r) => /^3ª ms/.test(r[0]))?.[1];
  const lemma =
    QATAL_3MS_CITATION.has(raiz) &&
    qatal3ms &&
    qatal3ms !== '—' &&
    stripNiqqud(a.lemma) === stripNiqqud(qatal3ms)
      ? qatal3ms
      : fixed.lemma;
  return { ...fixed, lemma, tables, notes: nota ? [nota, ...fixed.notes] : fixed.notes };
}

let nounByVowCache: Map<string, string> | null = null;
/** Substantivos do léxico pela forma vocalizada (sem cantilação). */
function NOUN_BY_VOWELED(): Map<string, string> {
  if (nounByVowCache) return nounByVowCache;
  const m = new Map<string, string>();
  for (const e of Object.values(NOUN_LEXICON_FOR_VOW as Record<string, { v?: string }>)) {
    if (e?.v) m.set(e.v.normalize('NFC').replace(/[\u0591-\u05AF\u05BD\u05C0\u05C3\u05C6]/g, ''), e.v);
  }
  nounByVowCache = m;
  return m;
}

function analyzeHebrewWordImpl(raw: string): HebrewAnalysis {
  const input = (raw || '').replace(/[\u05C3\u05BE]+$/g, '').trim();
  if (!input) return { lemma: '', root: '', kind: 'unknown', tables: [], notes: [] };

  // HEB-SYS-01/02/03/04/05/06/07 — casos pontuais de regressão (auditoria).
  // Resolvidos diretamente antes das heurísticas gerais.
  const HEB_PUNCTUAL: Record<string, { lemma: string; kind: HebrewKind; gloss?: string; root?: string }> = semProto(HEB_PUNCTUAL_JSON) as unknown as Record<string, { lemma: string; kind: HebrewKind; gloss?: string; root?: string }>;
  // QA1219-A7 (Sl 1, Gn 1:2): formas flexionadas que ficavam como lema de si
  // mesmas. Redireciona ao lema e mantém o paradigma dele.
  const HEB_SURFACE_TO_LEMMA: Record<string, [string, string]> = semProto(HEB_SURFACE_TO_LEMMA_JSON) as unknown as Record<string, [string, string]>;
  const HEB_SURFACE_CLITICS: Record<string, string> = semProto(HEB_SURFACE_CLITICS_JSON) as unknown as Record<string, string>;
  const pointedIn = input.normalize('NFC').replace(/[\u0591-\u05AF\u05BD\u05C0\u05C3\u05C6]/g, '');
  const redir = HEB_SURFACE_TO_LEMMA[pointedIn];
  if (redir && redir[0] !== pointedIn) {
    const base = analyzeHebrewWordImpl(redir[0]);
    if (base.lemma) {
      // QA1219-A7: a ficha "A palavra" mostrava a forma de dicionário e
      // "clíticos: —" para בַּעֲצַת. Ela descreve a forma do texto.
      const clitics = HEB_SURFACE_CLITICS[pointedIn];
      const tables = base.tables.map((t) =>
        t.caption === 'A palavra'
          ? {
              ...t,
              rows: t.rows.map((r) =>
                r[0] === 'forma no texto'
                  ? [r[0], pointedIn]
                  : r[0] === 'clíticos' && clitics
                    ? [r[0], clitics]
                    : r,
              ),
            }
          : t,
      );
      return { ...base, tables, notes: [`${pointedIn} = ${redir[0]}: ${redir[1]}.`, ...base.notes] };
    }
  }
  // ERR-273 (reteste 24/12): com niqqud, a forma exata de um substantivo do
  // léxico (אַהֲבָה “amor”) decide antes da raiz verbal (אָהֲבָה “ela amou”).
  const nounByVow = NOUN_BY_VOWELED().get(pointedIn);
  if (nounByVow && /[\u05B0-\u05BB]/.test(pointedIn)) {
    const a = nounResult(nounByVow, input);
    if (a.kind === 'noun') return a;
  }
  // ERR-329/392: Pi'el qatal (דִּבֵּר, דִּבֶּר, בִּקֵּשׁ) — hireq na 1ª radical e
  // dagesh forte na 2ª — é verbo, mesmo quando o consonantal é também um
  // substantivo do léxico (דָּבָר).
  const sinPontos = pointedIn.replace(/[\u05C1\u05C2]/g, '');
  const piel = sinPontos.match(/^([\u05D0-\u05EA])(?:\u05BC?\u05B4|\u05B4\u05BC?)([\u05D0-\u05EA])(?:\u05BC[\u05B5\u05B6\u05B7]|[\u05B5\u05B6\u05B7]\u05BC)([\u05D0-\u05EA])$/);
  if (piel) {
    const raiz = `${piel[1]}${piel[2]}${finalToMedial(piel[3])}`;
    if (VERB_SET.has(raiz) || VERB_SET.has(`${piel[1]}${piel[2]}${piel[3]}`)) {
      const v = verbResult(pointedIn, VERB_SET.has(raiz) ? raiz : `${piel[1]}${piel[2]}${piel[3]}`);
      if (v.kind === 'verb') return { ...v, notes: [`${pointedIn}: Pi‘el, passado 3ª ms (dagesh forte na 2ª radical).`, ...v.notes] };
    }
  }
  // ERR-329: aramaico no estado enfático (מַלְכָּא “o rei”): o -ָא final é o
  // artigo posposto, não o aleph de uma raiz (não existe ל-כ-א).
  // Com sin (אֶשָּׂא “levantarei”, de נשא) não é o aramaico אֶשָּׁא “o fogo”.
  if (/[\u05D0-\u05EA](?:\u05BC?\u05B8|\u05B8\u05BC)\u05D0$/.test(sinPontos) && !/\u05C2/.test(pointedIn)) {
    const cons = consonants(sinPontos.replace(/(?:\u05BC?\u05B8|\u05B8\u05BC)\u05D0$/, ''));
    const conhecido = analyzeHebrewNoun(cons);
    if (cons.length >= 2 && conhecido?.entry) {
      const n = nounResult(cons, pointedIn);
      if (n.kind === 'noun') {
        return {
          ...n,
          notes: [`${pointedIn}: aramaico, estado enfático de ${conhecido.entry.v ?? cons} — o -ָא final equivale ao artigo (“o/a”).`, ...n.notes],
        };
      }
    }
  }
  const punt = HEB_PUNCTUAL[input];
  if (punt) {
    const PUNT_LABEL: Record<string, string> = {
      proper: 'Nome próprio',
      pronoun: 'Pronome',
      adverb: 'Advérbio',
      particle: 'Partícula',
      verb: 'Verbo',
      conjunction: 'Conjunção',
      adjective: 'Adjetivo',
      preposition: 'Preposição',
    };
    const puntLabel = PUNT_LABEL[punt.kind] ?? 'Substantivo';
    // A forma flexionada (וַיְהִי, יֶהְגֶּה, מְרַחֶפֶת) mostra também a conjugação
    // do verbo, e o vav que vem colado nela.
    const doLema =
      punt.kind === 'verb' && punt.lemma !== input
        ? (punt.root?.length === 3 ? verbResult(punt.lemma, punt.root) : analyzeHebrewWordImpl(punt.lemma)).tables.filter((t) => /qatal|yiqtol|Pa'al|Imperativo/i.test(t.caption))
        : [];
    const comVav = punt.kind === 'verb' && /^ו[\u05B0-\u05BC]/.test(input);
    // ERR-213: אֵת é partícula; mostra a transliteração e as formas que ela toma.
    if (punt.lemma === 'אֵת') {
      return {
        lemma: punt.lemma,
        kind: 'particle',
        root: punt.root ?? '',
        tables: [
          table(
            `Partícula — ${input}`,
            ['forma', 'transliteração', 'uso'],
            [
              ['אֵת', 'ʾet', 'marca o objeto direto definido (não se traduz)'],
              ['אֶת־', 'ʾet-', 'a mesma partícula ligada por maqaf à palavra seguinte'],
              ['אֹתוֹ', 'ʾoto', 'com sufixo pronominal: “o, a ele”'],
            ],
            'Partícula invariável: não tem gênero, número nem casos. A mesma grafia também é a preposição “com” (com sufixo: אִתּוֹ, “com ele”). Não confundir com o pronome אַתְּ (tu, fem.).',
            'Partícula',
          ),
        ],
        notes: [`${input} → partícula do objeto direto (ʾet).`],
        gloss: punt.gloss,
      };
    }
    // ERR-450: pronome pessoal abre a tabela dos pronomes (sem a “raiz” אני,
    // que contava as mesmas ocorrências duas vezes e saía transliterada “ny”).
    const PRON_PESSOAIS: string[][] = HEB_PRON_PESSOAIS_JSON as string[][];
    const ehPessoal = punt.kind === 'pronoun' && PRON_PESSOAIS.some((r) => r[1].split(' / ').some((f) => hebConsOf(f) === hebConsOf(punt.lemma)));
    if (ehPessoal) {
      return {
        lemma: punt.lemma,
        kind: punt.kind,
        root: '',
        tables: [
          table(
            'Pronomes pessoais',
            ['pessoa', 'forma', 'sentido'],
            PRON_PESSOAIS,
            'Pronome independente (sujeito). Como objeto ou posse, o pronome vira sufixo: לִי “para mim”, דְּבָרִי “minha palavra”.',
            puntLabel,
          ),
          ...doLema,
        ],
        notes: [`${input} → pronome pessoal ${punt.lemma} (${punt.gloss ?? ''}).`],
        gloss: punt.gloss,
      };
    }
    return {
      lemma: punt.lemma,
      kind: punt.kind,
      root: punt.root ?? '',
      tables: [
        table(
          `${puntLabel} — ${input}`,
          ['forma', 'lema', 'raiz'],
          [
            [input, punt.lemma, punt.root ?? '—'],
            ...(comVav ? [['clítico', 'וַ “e” (sequência da narrativa)', '—']] : []),
          ],
          `${puntLabel}: análise conferida à mão.`,
          // ERR-151: a seção aparecia em inglês ("conjunction").
          puntLabel,
        ),
        ...(ARC_DEMONSTRATIVE_FORMS.has(punt.lemma) ? [arcDemonstrativeTable()] : []),
        // ERR-265 (reteste 24/12): לָהֶם = לְ + sufixo; mostra a preposição com
        // todos os sufixos, para a forma ter onde ser destacada.
        ...((PREP_SUFFIX_JSON as Record<string, string[][]>)[punt.lemma]
          ? [
              table(
                `Preposição com sufixo — ${punt.lemma}`,
                ['pessoa', 'forma', 'sentido'],
                (PREP_SUFFIX_JSON as Record<string, string[][]>)[punt.lemma],
                'A preposição inseparável recebe os sufixos pronominais: לִי “para mim”, לָהֶם “para eles”.',
                'Preposição',
              ),
            ]
          : []),
        ...doLema,
      ],
      notes: [
        `${input} → lema ${punt.lemma} (${punt.kind}); ${punt.gloss ?? ''}`,
        'O hebreu bíblico não flexiona substantivos/adjetivos da mesma forma que verbos.',
      ],
      gloss: punt.gloss,
    };
  }

  // Adjetivos frequentemente tratados como substantivo "fora do léxico": טוֹב
  // tem flexão regular de gênero/número e não pode cair na tabela genérica.
  const HEB_ADJ: Record<string, { forms: string[][]; gloss: string; root?: string }> = semProto(
    HEB_ADJ_JSON,
  ) as unknown as Record<string, { forms: string[][]; gloss: string; root?: string }>;
  const adjCons = hebConsOf(input);
  const inputNfc = input.normalize('NFC');
  const hasAdjVowel = /[\u05B0-\u05BB\u05C7]/.test(inputNfc);
  // Também as formas flexionadas (קְדוֹשִׁים → קָדוֹשׁ), sem sequestrar o
  // verbo estativo homógrafo (גדל sem niqqud / גָּדַל vs adjetivo גָּדוֹל).
  const adjKey = Object.keys(HEB_ADJ).find((k) => {
    const entry = HEB_ADJ[k];
    if (hasAdjVowel) return entry.forms.some((f) => f[1].normalize('NFC') === inputNfc);
    if (entry.root && entry.root === adjCons) return false;
    return k === adjCons || entry.forms.some((f) => hebConsOf(f[1]) === adjCons);
  });
  if (adjKey && HEB_ADJ[adjKey]) {
    const { forms, gloss } = HEB_ADJ[adjKey];
    return {
      lemma: forms[0][1],
      root: HEB_ADJ[adjKey].root ?? adjKey,
      kind: 'adjective',
      tables: [
        {
          caption: `Adjetivo — ${forms[0][1]} (${gloss.split(';')[0]})`,
          section: 'Adjetivo',
          wordClass: 'adjective',
          head: ['gênero / número', 'forma'],
          rows: forms,
          note: 'Adjetivo qualificativo: concorda em gênero e número com o substantivo.',
        },
      ],
      notes: [`Significado base: ${gloss}.`],
      gloss,
    };
  }
  // Cadeia de construto (דבר־יהוה "a palavra do SENHOR"): analisa o 1º termo
  // e anota a cadeia — antes os dois termos grudavam numa "raiz" fantasma.
  const chain = input.split('־').filter(Boolean);
  const effInput = chain.length > 1 && chain[0].length >= 2 ? chain[0] : input;
  const chainNote =
    chain.length > 1 && chain[0].length >= 2
      ? `Cadeia de construto (“${chain.join(' de ')}”): abaixo, o 1º termo.`
      : null;
  // Células que misturam hebraico e português quebram a ordem bidi. Isolar o
  // segmento RTL mantém o clítico junto da sua explicação. Em לָרָקִיעַ o
  // clítico real no texto é לָ (lamed + qamats), não o lamed genérico לְ.
  const rtl = (s: string) => `\u2067${s}\u2069`;
  const fixMixed = (a: HebrewAnalysis): HebrewAnalysis => {
    if (input !== 'הַשָּׁמַיִם' && input !== 'לָרָקִיעַ') return a;
    return {
      ...a,
      tables: a.tables.map((t) => ({
        ...t,
        rows: t.rows.map((row) =>
          row.map((cell, i) =>
            i === 1 && /^[\u0590-\u05FF]+\s*\(=/.test(cell)
              ? `${rtl(input === 'לָרָקִיעַ' ? 'לָ' : 'הַ')} (= ${input === 'לָרָקִיעַ' ? 'para + artigo' : 'o/a + artigo assimilado'})`
              : cell,
          ),
        ),
      })),
    };
  };
  const withChain = (a: HebrewAnalysis): HebrewAnalysis => {
    if (chainNote) a.notes.unshift(chainNote);
    // O popup de לָרָקִיעַ omitia a preposição לְ: o clítico foi removido para
    // achar a base e nunca mais aparecia na nota.
    const { base: clBase, clitics: cls } = stripHebClitics(effInput);
    if (cls.length) {
      a.notes.unshift(
        input === 'לָרָקִיעַ'
          ? `“לָרָקִיעַ” = לָ (preposição לְ + artigo) + רָקִיעַ (substantivo: firmamento).`
          : `“${input}” = ${cls.join(' + ')} + ${clBase} (palavra base).`,
      );
    }
    if (input === 'לָרָקִיעַ') {
      a.titleExtra = 'לָ (preposição) + רָקִיעַ · substantivo masculino · “firmamento”';
    }
    return fixMixed(a);
  };
  // Substantivo primeiro: tira clíticos, confere léxico e morfologia verbal.
  // (Antes, הארץ caía no gerador verbal e "conjugava" ארץ — um verbo que não existe.)
  const fullBare = hebMedial(hebConsOf(effInput));
  // ERR-74: הָיְתָה é qatal 3ª sg f. de היה, não substantivo.
  if (fullBare === 'היתה') return withChain(verbResult(input, 'היה'));
  if (fullBare === 'הלכ') return withChain(verbResult(input, 'הלך'));
  if (fullBare === 'נתנ') return withChain(verbResult(input, 'נתן'));
  if (fullBare === 'קומ') return withChain(verbResult(input, 'קום'));
  if (fullBare === 'נפל') return withChain(verbResult(input, 'נפל'));
  const { base } = stripHebClitics(effInput);
  const bare = hebMedial(hebConsOf(base));
  // כֻּלָּנוּ = כֹּל ("todos") + sufixo 1ª pl "-נוּ" ("todos nós"), nunca o topônimo Calno nem *הַכֻּלָּנוּ
  if (bare === 'כלנו' || hebMedial(hebConsOf(effInput)) === 'כלנו') {
    const a = nounResult('כֹּל', 'כֹּל');
    a.gloss = 'todos nós; todo, cada';
    a.notes.unshift(`“${input}” = כֹּל + sufixo pronominal 1ª pl (“todos nós”).`);
    return withChain(a);
  }
  // ERR-76: אָנֹכִי é pronome pessoal (1ª sg), não substantivo — a raiz
  // consonantal אנכי não deve abrir um paradigma nominal inventado.
  if (hebConsOf(input) === 'אנכי') {
    return {
      lemma: 'אָנֹכִי',
      root: '',
      kind: 'pronoun',
      tables: [
        {
          caption: 'Pronome pessoal — אָנֹכִי',
          section: 'Pronome',
          wordClass: 'pronoun',
          head: ['forma', 'pessoa', 'valor'],
          rows: [
            ['אָנֹכִי', '1ª singular', 'eu'],
            ['אֲנִי', '1ª singular (alternativa)', 'eu'],
          ],
          note: 'Invariável: o hebraico bíblico alterna אָנֹכִי e אֲנִי para “eu”.',
        },
      ],
      notes: ['אָנֹכִי = eu; pronome pessoal independente, sem flexão.'],
      gloss: 'eu',
    };
  }
  // אֲשֶׁר é partícula relativa com valor de pronome ("que, o/a qual"):
  // tabela própria, não a genérica de pronomes pessoais nem só uma nota.
  if (hebConsOf(input) === 'אשר' || hebConsOf(bare) === 'אשר') {
    return {
      lemma: 'אֲשֶׁר',
      root: '',
      kind: 'pronoun',
      tables: [
        {
          caption: 'Partícula relativa — אֲשֶׁר',
          section: 'Pronome',
          wordClass: 'pronoun',
          head: ['forma', 'valor', 'exemplo'],
          rows: [
            ['אֲשֶׁר', 'que; o/a qual; quem', 'הָאִישׁ אֲשֶׁר בָּרָא — o homem que criou'],
            ['שֶׁ־ (alternativa)', 'que (ligado ao verbo)', 'הַסֵּפֶר שֶׁקָּרָאתִי'],
          ],
          note: 'Invariável: não tem gênero, número nem flexão; liga a oração relativa ao antecedente.',
        },
      ],
      notes: ['אֲשֶׁר = que, o/a qual; partícula relativa com valor pronominal.'],
      gloss: 'que; o qual; quem',
    };
  }
  const part = lookupParticle(bare);
  const prepMap = PREP_SUFFIX_JSON as Record<string, string[][]>;
  if (part) {
    const pKind: HebrewKind =
      bare === 'על' || bare === 'בינ' || bare === 'אל' || bare === 'מנ' || bare === 'עמ'
        ? 'preposition'
        : bare === 'כי' || bare === 'אמ'
          ? 'conjunction'
          : 'particle';
    const prepKey =
      pKind === 'preposition'
        ? Object.keys(prepMap).find((k) => k === pointedIn || k === input || hebMedial(hebConsOf(k)) === bare)
        : undefined;
    return {
      lemma: input,
      root: '',
      kind: pKind,
      tables: prepKey
        ? [
            table(
              `Preposição com sufixo — ${prepKey}`,
              ['pessoa', 'forma', 'significado'],
              prepMap[prepKey],
              undefined,
              'Preposição com sufixo',
            ),
          ]
        : [],
      notes: [`${input} = ${part}. Palavra invariável: não flexiona.`],
    };
  }
  const inputHasNiqqud = /[\u05B0-\u05BB]/.test(pointedIn);
  for (const [prepKey, rows] of Object.entries(prepMap)) {
    const hit = rows.find(
      ([, form]) => form === pointedIn || (!inputHasNiqqud && hebConsOf(form) === hebConsOf(pointedIn)),
    );
    if (hit) {
      return {
        lemma: prepKey,
        root: '',
        kind: 'preposition',
        tables: [
          table(
            `Preposição com sufixo — ${prepKey}`,
            ['pessoa', 'forma', 'significado'],
            rows,
            undefined,
            'Preposição com sufixo',
          ),
        ],
        notes: [`${input} = ${prepKey} + sufixo pronominal (${hit[0]}: “${hit[2]}”).`],
        gloss: hit[2],
      };
    }
  }
  // Sufixo pronominal 1ª sg colado (רֹעִי ← רֹעֶה + י). Vem ANTES da decisão
  // verbal: com as raízes do dicionário em VERB_SET, רע passou a "parecer" verbo.
  // Qatal 1ª sg. (-תִּי, ex. הָלַכְתִּי ← הלך, כָּתַבְתִּי ← כתב): vem antes do sufixo
  // possessivo nominal -י para não classificar verbos no passado como substantivo.
  if (bare.endsWith('תי') && bare.length >= 5) {
    const stem3 = bare.slice(0, -2);
    const medToFinal: Record<string, string> = { כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' };
    const last = stem3.slice(-1);
    const candFinal = medToFinal[last] ? stem3.slice(0, -1) + medToFinal[last] : stem3;
    // M2-QA: VERB_SET cobre ROOT_GLOSS + EXTRA_VERB_ROOTS (הלך, כתב…), mas
    // verbSetExt() só lê o store verbLemma (dicionário do corpus). Consultar
    // só o store fazia הָלַכְתִּי cair como substantivo: הלך não está lá.
    const vset = new Set([...VERB_SET, ...verbSetExt()]);
    if (stem3.length === 3 && (vset.has(stem3) || vset.has(candFinal))) {
      return withChain(verbResult(input, candFinal));
    }
  }
  if (bare.endsWith('י') && bare.length >= 3) {
    const stem = bare.slice(0, -1);
    for (const cand of [stem, `${stem}ה`]) {
      if (lookupNoun(cand)) {
        const a = nounResult(cand, input);
        // -ֵי (tsere + yod) é o plural construto (בְּנֵי “filhos de”), não “meu”
        // (בְּנִי, com hireq).
        const nfd = input.normalize('NFD').replace(/[\u0591-\u05AF]/g, '');
        const construto = /\u05B5\u05D9$/.test(nfd) || /\u05B5[\u05BC]?\u05D9$/.test(nfd);
        a.notes.unshift(
          construto
            ? `“${input}” = plural construto de ${a.lemma} (“os … de”).`
            : `“${input}” = ${cand} + sufixo pronominal 1ª sg (“meu”).`,
        );
        return withChain(a);
      }
    }
  }
  // ERR-608: sufixos pronominais nominais 3ª ms (-וֹ, ex. דְּבָרוֹ → דָּבָר),
  // 3ª fs (-ָהּ), 1ª pl (-ֵנוּ) quando o radical é substantivo conhecido.
  const nomSufs: Array<[string, string]> = [
    ['נו', '1ª pl (“nosso”)'],
    ['ו', '3ª ms (“dele”)'],
    ['ה', '3ª fs (“dela”)'],
  ];
  if (!lookupNoun(bare)) {
    for (const [suf, label] of nomSufs) {
      if (bare.endsWith(suf) && bare.length >= suf.length + 3) {
        const stem = bare.slice(0, -suf.length);
        if (lookupNoun(stem) && !CORE_HEB_VERBS_JSON.includes(bare)) {
          const a = nounResult(stem, input);
          a.notes.unshift(`“${input}” = ${stem} + sufixo pronominal ${label}.`);
          return withChain(a);
        }
      }
    }
  }
  const verbal = looksVerbal(base, new Set([...VERB_SET, ...verbSetExt()]));
  // Nome próprio (משה, מצרים…): só identificação + significado, nunca binyanim.
  // Mas a RAIZ importa (é ela que dá o sentido: יוסף ← יסף "acrescentar") —
  // vai no cartão com ação "Conjugar raiz", sem gerar paradigma aqui.
  const proper = lookupHebrewProper(bare);
  if (proper) {
    // Colisão genuína: o nome É a raiz (לבן = Labão / "ser branco"). Mostra as
    // duas leituras em vez de prender numa só (e sem isso o botão "Conjugar
    // raiz" voltaria para o mesmo cartão, em loop).
    if (proper.root && bare === proper.root) {
      return withChain(
        verbResult(input, proper.root, {
          display: proper.v,
          gloss: proper.gloss,
          note: proper.note,
        }),
      );
    }
    const rootGloss = proper.root ? ROOT_GLOSS[proper.root] : undefined;
    const rootRow: string[][] = proper.root
      ? [
          ['forma no texto', input],
          ['significado', proper.gloss],
          ['raiz verbal', `${proper.root} (“${rootGloss ?? 'ver paradigma'}”)`],
          ['flexão', 'invariável — o nome não conjuga'],
        ]
      : [
          ['forma no texto', input],
          ['significado', proper.gloss],
          ['flexão', 'invariável — não conjuga'],
        ];
    return withChain({
      lemma: proper.v,
      root: proper.root ?? '',
      kind: 'proper',
      tables: [
        {
          caption: `Nome próprio — ${proper.v}`,
          head: ['campo', 'valor'],
          rows: rootRow,
          note: 'Nome próprio: sem plural nem binyanim.',
          section: proper.v,
        },
      ],
      notes: proper.note
        ? [proper.note]
        : ['Nome próprio bíblico: mostra no máximo o significado.'],
      gloss: proper.gloss,
      titleExtra: `${proper.v} · nome próprio`,
      rootAction: proper.root ? { label: proper.root, lemma: proper.root } : null,
    });
  }
  // Plural de substantivo conhecido ("דברים"→דבר, "ספרים"→ספר): mostra o
  // paradigma do SINGULAR (com a linha de plural, que casa sem niqqud) +
  // nota da forma do texto. Antes caía no gerador verbal ("רימ") ou em
  // paradigma inferido.
  const plStrip = stripNominalPlural(bare);
  if (plStrip && !verbal) {
    const singulars = [
      plStrip,
      `${plStrip}ה`,
      `${plStrip}וה`,
      `${plStrip}ת`,
      ...(plStrip.length >= 3 ? [`${plStrip.slice(0, -1)}ו${plStrip.slice(-1)}`] : []),
    ];
    const s = singulars.find((x) => lookupNoun(x));
    if (s) {
      const a = nounResult(s, input);
      a.notes.unshift(`“${input}” = plural de ${s} — abaixo o paradigma do singular.`);
      return withChain(a);
    }
  }
  // ERR-266/265 (reteste 24/12): `bare` vem com letras mediais (ברכ, רחפ) e
  // as raízes estão com a final (ברך, רחף); sem converter, בֵּרַךְ e רָחַף
  // caíam como substantivo segolado.
  const comFinal = (x: string) => x.replace(/[כמנפצ]$/, (c) => ({ כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' })[c] ?? c);
  const temRaiz = (x: string) => VERB_SET.has(x) || VERB_SET.has(comFinal(x));
  const verbRootHit = temRaiz(bare) || temRaiz(bare.slice(-3)) || temRaiz(bare.slice(0, 3));
  // ERR-931: homógrafos apontados (ex. זָכַר verbo Qal “lembrar” vs. זָכָר substantivo “macho”).
  const homographClass = classeDoHomografo('heb', pointedIn);
  if (homographClass === 'verb') {
    const rootH = extractRoot(effInput);
    const resH = withChain(verbResult(input, rootH));
    if (pointedIn.normalize('NFC') === 'זָכַר') {
      resH.notes.unshift(
        '“זָכַר” (com pataḥ na 2ª sílaba) é o verbo Qal “lembrar” — não confundir com o substantivo זָכָר (“macho”, com qamats) nem זֵכֶר (“memorial”).',
      );
    }
    return resH;
  }
  if (homographClass === 'noun' && lookupNoun(bare)) {
    return withChain(nounWithDual(input, effInput, bare));
  }
  // Raízes verbais bíblicas nucleares (הלך, נתן, בוא) não devem ser sequestradas por substantivo homógrafo raro.
  const CORE_HEB_VERBS = new Set<string>(CORE_HEB_VERBS_JSON);
  if (lookupNoun(bare) && !verbal && !CORE_HEB_VERBS.has(bare)) return withChain(nounWithDual(input, effInput, bare));
  if (!verbal && (DUAL_NOUN_FIRST.has(bare) || DUAL_NOUN_FIRST.has(bare.slice(-3))))
    return withChain(nounWithDual(input, effInput, bare));
  if (!verbal && !verbRootHit) return withChain(nounWithDual(input, effInput, bare));
  // Segolado (CֶCֶC: בֶּרֶךְ “joelho”, מֶלֶךְ) é substantivo mesmo quando as
  // consoantes coincidem com uma raiz verbal (ברך “abençoar”).
  if (!verbal && /^[א-ת][\u05BC\u05C1\u05C2]*\u05B6[א-ת][\u05BC]?\u05B6/u.test(effInput.normalize('NFC')))
    return withChain(nounWithDual(input, effInput, bare));
  const root = extractRoot(effInput);
  const result = withChain(verbResult(input, root));
  // בָּרְאָה (3ª fs) é flexão de בָּרָא (lamed-aleph), não o verbo ראה ("ver").
  // Sem isto o popup herdava a glosa "vendo; que vê; vidente" do homógrafo.
  if (input === 'בָּרְאָה' || input === 'בראה') {
    return {
      ...result,
      lemma: 'בָּרָא',
      gloss: 'criou (ela); criar',
      notes: ['“בָּרְאָה” = 3ª pessoa do singular feminino do passado de בָּרָא (criar).', ...result.notes],
    };
  }
  return result;
}

/** Gera o paradigma verbal dos 7 binyanim para uma raiz. Se `properAlso` vier
 *  preenchido (colisão nome↔raiz, ex. לבן = Labão / "ser branco"), o cartão do
 *  nome vem PRIMEIRO e o paradigma depois, com nota de desambiguação. */
/**
 * Tira o dagesh forte da 2ª radical gutural/ר nas formas intensivas. Com
 * א/ע/ר a vogal curta da 1ª radical alonga (ִ→ֵ, ַ→ָ, ֻ→ֹ); com ח/ה a
 * duplicação é só virtual e a vogal fica.
 */
function degeminateMiddle(form: string, c1: string, c2: string): string {
  const LONG: Record<string, string> = { '\u05B4': '\u05B5', '\u05B7': '\u05B8', '\u05BB': '\u05B9' };
  const re = new RegExp(
    `(${c1}[\u05BC\u05C1\u05C2]*)([\u05B4\u05B7\u05BB])(${c2})([\u05B0-\u05BB]?)\u05BC([\u05B0-\u05BB]?)`,
    'gu',
  );
  return form.replace(
    re,
    (_m, a: string, v: string, b: string, v1: string, v2: string) =>
      `${a}${/[אער]/.test(c2) ? LONG[v] : v}${b}${v1}${v2}`,
  );
}

/**
 * ERR-297 (reteste 25/12): raiz ל״א (בָּרָא). O א final é quiescente: a vogal
 * antes dele alonga (Pa'al בָּרָא, não בָּרַא) e, antes de sufixo, o א perde o
 * shewa e o ת seguinte perde o dagesh (בָּרָאתָ, בָּרָאתִי). Fora do Pa'al a
 * vogal é tsere (נִבְרֵאתָ, בֵּרֵאתָ); o 3ª ms do Nif'al é qamets (נִבְרָא).
 */
function lamedAleph(form: string, binyan: string, qatal3ms: boolean): string {
  const qal = /pa'?al|פָּעַל/i.test(binyan);
  const nifal = /nif'?al|נִפְעַל/i.test(binyan);
  const vogalFinal = qal || (nifal && qatal3ms) ? '\u05B8' : '\u05B5';
  const vogalSufixo = qal ? '\u05B8' : '\u05B5';
  return form
    .replace(/\u05B7\u05D0\u05B0?\u05EA([\u05B0-\u05BB]?)\u05BC?([\u05B0-\u05BB]?)/gu, `${vogalSufixo}\u05D0\u05EA$1$2`)
    .replace(/\u05B7\u05D0\u05B0?(\u05E0)/gu, `${vogalSufixo}\u05D0$1`)
    .replace(/\u05B7\u05D0$/u, `${vogalFinal}\u05D0`);
}

function finalForm(ch: string): string {
  return ({ כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' } as Record<string, string>)[ch] ?? ch;
}

function verbResult(
  input: string,
  root: string,
  properAlso?: {
    display: string;
    gloss: string;
    note?: string;
  } | null,
): HebrewAnalysis {
  const notes: string[] = [];
  if (root.length !== 3) {
    return {
      lemma: input,
      root,
      kind: 'unknown',
      tables: [],
      notes: [
        'Não identifiquei uma raiz trilítera (ex.: כתב, ברא, שמע). Tente a forma base sem prefixos.',
      ],
    };
  }
  const r3: R3 = [root[0], root[1], root[2]];
  const tables: MorphTable[] = [];
  const gloss = ROOT_GLOSS[root];
  if (properAlso) {
    tables.push({
      caption: `Nome próprio — ${properAlso.display}`,
      head: ['campo', 'valor'],
      rows: [
        ['forma no texto', input],
        ['significado', properAlso.gloss],
        ['flexão', 'invariável como nome'],
      ],
      note: 'Duas leituras: nome próprio OU verbo abaixo — o contexto decide.',
      section: properAlso.display,
    });
    notes.push(
      `“${input}” pode ser o nome ${properAlso.display} (“${properAlso.gloss}”) ou a raiz ${root} (“${gloss ?? 'ver paradigma'}”). Abaixo, o paradigma da raiz.`,
      ...(properAlso.note ? [properAlso.note] : []),
    );
  }
  if (gloss) notes.push(`Raiz ${root[0]}-${root[1]}-${({ כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' } as Record<string, string>)[root[2]] ?? root[2]} • “${gloss}”.`);
  if (root === 'שמר') {
    notes.push(
      "Atenção às formas: Pa'al/Qal imperativo mpl שִׁמְרוּ (shimru, sem dagesh no מ) ≠ Pi'el qatal 3ª pl שִׁמְּרוּ (shimmeru, com dagesh forte no מ). Wayyiqtol 3ª ms וַיִּשְׁמֹר translitera-se vayyishmor (holam defectivo no מ).",
    );
  }
  // Aviso de raiz fraca: o gerador é regular (raiz forte) — guturais, ocas,
  // lamed-he etc. mudam as formas. Antes esse aviso nem aparecia (isWeakRoot
  // existia mas nunca era chamado) e a tabela errada passava por certa.
  const weak = isWeakRoot(root);
  if (weak) {
    notes.unshift(
      /lamed-aleph/.test(weak)
        ? `Raiz ${weak}: o aleph final é quiescente — בָּרָא / בָּרְאָה (não *בָּרָה). Confira o Wiktionary para as vogais completas.`
        : root[0] === 'נ' && /pe-nun/.test(weak)
          ? `Raiz pe-nun (פ״נ): o נ inicial se assimila à consoante seguinte, que ganha dagesh (הִגִּיד, יַגִּיד, não *הִנְגִּיד). Confira o Wiktionary para as vogais completas.`
          : `Raiz ${weak}: as formas que ocorrem na Bíblia estão como no texto; as demais seguem o modelo regular, que essa classe às vezes altera. Confira o Wiktionary.`,
    );
  }

  for (const b of BINYANIM) {
    const sec = `${b.latin} ${b.name}`;
    const past = pastForms(b.id, r3);
    const fut = futForms(b.id, r3);
    const imp = imperatives(b.id, r3);
    const [infC, infA] = infinitives(b.id, r3);
    const parts = participles(b.id, r3);
    tables.push(
      personTable(
        `Passado (qatal) — ${b.latin} ${b.name} · ${b.sense}`,
        PAST_PERSONS,
        past,
        undefined,
        sec,
      ),
    );
    tables.push(
      personTable(
        `Futuro (yiqtol) — ${b.latin} ${b.name}`,
        FUT_PERSONS,
        fut,
        b.id === 'paal' ? '2ª/3ª fpl clássica em נָה; no hebraico moderno usa-se וּ.' : undefined,
        sec,
      ),
    );
    tables.push({
      caption: `Imperativo · infinitivo · particípio — ${b.latin} ${b.name}`,
      head: ['categoria', 'ms', 'fs', 'mpl', 'fpl'],
      rows: [
        ['imperativo', imp[0][1], imp[1][1], imp[2][1], imp[3][1]],
        ['infinitivo', infC, infA, 'construto · absoluto', ''],
        ...parts.map((p, i) => [
          `particípio ${parts.length > 1 ? (i === 0 ? 'ativo' : 'passivo') : ''}`,
          ...p,
        ]),
      ],
      note:
        b.id === 'pual' || b.id === 'hufal'
          ? 'Voz passiva: sem imperativo nem infinitivo próprios.'
          : undefined,
      section: sec,
    });
  }

  // ERR-265 (reteste 24/12): Pi'el/Pu'al/Hitpa'el dobram a 2ª radical com
  // dagesh forte, mas gutural e ר não recebem dagesh: ח/ה ficam sem ele
  // (מְרַחֶפֶת), e א/ע/ר alongam a vogal anterior (בֵּרַךְ, בֹּרַךְ, מְבָרֵךְ).
  // A 1ª radical begadkefat no início da palavra leva dagesh lene (בִּקֵּשׁ,
  // בֵּרַךְ): o modelo do Pi'el/Pu'al saía "בִרֵּךְ".
  for (let i = 0; i < tables.length; i++) {
    const t = tables[i];
    if (!/^Passado \(qatal\) — (Pi'el|Pu'al)/.test(t.caption)) continue;
    tables[i] = {
      ...t,
      rows: t.rows.map((r) => r.map((c, j) => (j === 0 ? c : c.replace(/^([בגדכפת])(?=[\u05B0-\u05BB])/u, '$1\u05BC')))),
    };
  }
  if (/[אהחער]/.test(r3[1])) {
    const intensivo = /Pi'el|Pu'al|Hitpa'el/;
    const degem = (form: string) => degeminateMiddle(form, r3[0], r3[1]);
    for (let i = 0; i < tables.length; i++) {
      const t = tables[i];
      if (!intensivo.test(t.caption) && !intensivo.test(t.section ?? '')) continue;
      tables[i] = { ...t, rows: t.rows.map((r) => r.map((c, j) => (j === 0 ? c : degem(c)))) };
    }
  }

  // ERR-267 (reteste 24/12): נתן assimila o נ final antes de consoante
  // (נָתַתִּי, não נָתַנְתִּי) e faz o yiqtol com tsere (יִתֵּן “yitten”).
  if (root === 'נתן') {
    const NATAN: Record<string, string[]> = {
      qatal: ['נָתַן', 'נָתְנָה', 'נָתַתָּ', 'נָתַתְּ', 'נָתַתִּי', 'נָתְנוּ', 'נָתְנוּ', 'נְתַתֶּם', 'נְתַתֶּן', 'נָתַנּוּ'],
      yiqtol: ['יִתֵּן', 'תִּתֵּן', 'תִּתְּנִי', 'אֶתֵּן', 'יִתְּנוּ', 'תִּתֵּנָּה', 'תִּתְּנוּ', 'תִּתֵּנָּה', 'נִתֵּן'],
    };
    for (let i = 0; i < tables.length; i++) {
      const t = tables[i];
      const key = /^Passado \(qatal\) — Pa'al/.test(t.caption) ? 'qatal' : /^Futuro \(yiqtol\) — Pa'al/.test(t.caption) ? 'yiqtol' : '';
      if (key) tables[i] = { ...t, rows: t.rows.map((r, j) => [r[0], NATAN[key][j] ?? r[1]]) };
      else if (/^Imperativo · infinitivo · particípio — Pa'al/.test(t.caption)) {
        tables[i] = {
          ...t,
          rows: t.rows.map((r) =>
            r[0] === 'imperativo' ? ['imperativo', 'תֵּן', 'תְּנִי', 'תְּנוּ', 'תֵּנָּה'] : r[0] === 'infinitivo' ? ['infinitivo', 'לָתֵת', 'נָתוֹן', r[3], r[4]] : r,
          ),
        };
      }
    }
  }
  // Raiz oca (ע״ו: קום, שוב, בוא): infinitivo לָקוּם / קוֹם e sem particípio
  // passivo (a linha repetia o imperativo קוּם).
  if (r3[1] === 'ו') {
    for (let i = 0; i < tables.length; i++) {
      const t = tables[i];
      if (!/^Imperativo · infinitivo · particípio — Pa'al/.test(t.caption)) continue;
      tables[i] = {
        ...t,
        rows: t.rows.map((r) =>
          r[0] === 'infinitivo'
            ? ['infinitivo', `לָ${r3[0]}וּ${finalForm(r3[2])}`, `${r3[0]}וֹ${finalForm(r3[2])}`, r[3], r[4]]
            : /particípio passivo/.test(r[0])
              ? [r[0], '—', '—', '—', '—']
              : r,
        ),
      };
    }
  }

  // ERR-267 (reteste 24/12): o jussivo curto de היה/חיה (יְהִי אוֹר “haja
  // luz”) não aparecia em tabela nenhuma.
  const JUSSIVO: Record<string, string[][]> = {
    היה: [['3ª ms', 'יְהִי', 'haja; seja'], ['3ª fs', 'תְּהִי', 'haja; seja (f)']],
    חיה: [['3ª ms', 'יְחִי', 'viva']],
  };
  if (JUSSIVO[root]) {
    tables.push({
      caption: `Jussivo (yiqtol curto) — Pa'al פָּעַל`,
      head: ['pessoa', 'forma', 'sentido'],
      rows: JUSSIVO[root],
      note: 'O jussivo é o yiqtol encurtado que exprime desejo ou ordem na 3ª pessoa (יְהִי אוֹר “haja luz”).',
      section: `Pa'al פָּעַל`,
    });
  }

  // Vav-consecutivo: o passado NARRATIVO da Bíblia (wayyiqtol = “e…”)
  tables.push({
    caption: 'Vav-consecutivo (wayyiqtol) — o passado narrativo · וַיִּכְתֹּב “e escreveu”',
    head: ['binyan', 'ele', 'ela / tu', 'tu (f)', 'eu', 'eles', 'nós'],
    rows: BINYANIM.map((b) => [
      `${b.latin}`,
      ...wayyiqtolRow(b.id, r3).map((c) =>
        /[אהחער]/.test(r3[1]) && /^(piel|pual|hitpael)$/.test(b.id) ? degeminateMiddle(c, r3[0], r3[1]) : c,
      ),
    ]),
    note: 'Wayyiqtol conta a história (“e foi, e disse, e fez”). O reverso (wəqatal = וְ + passado: וְכָתַבְתָּ “e escreverás”) projeta o futuro. Raízes fracas encurtam a forma (ל״ה perde o ה: וַיַּרְא ← ראה).',
    section: 'Vav-consecutivo',
  });

  // ERR-297: פ״נ assimila o נ quando ele fecha sílaba (נִנְתַּן → נִתַּן,
  // הִנְגִּיד → הִגִּיד, יִנְפֹּל → יִפֹּל): o נ cai e a letra seguinte dobra.
  if (r3[0] === 'נ') {
    const assim = (c: string) =>
      c.normalize('NFD').replace(/^([\u05D5\u05DC]\u05B0?[\u05B0-\u05BB\u05BC]*)?([\u05D9\u05EA\u05D0\u05E0\u05D4\u05DE]\u05BC?[\u05B4\u05B7\u05B5\u05B8\u05B6]\u05BC?)\u05E0\u05B0([\u05D0-\u05EA])([\u05B0-\u05BC]*)/u, (_m, vav: string | undefined, pre: string, c2: string, marcas: string) =>
        /[אהחער]/.test(c2) ? _m : `${vav ?? ''}${pre}${c2}${marcas.replace(/\u05BC/g, '')}\u05BC`,
      ).normalize('NFC');
    // Huf'al de פ״נ usa qubbuts depois da assimilação (הֻגַּד, הֻתַּן), não qamats.
    const hufal = (c: string) =>
      c.normalize('NFD').replace(/([\u05D9\u05EA\u05D0\u05E0\u05D4\u05DE])\u05B8(\u05BC?)(?=[\u05D0-\u05EA][\u05B0-\u05BB]*\u05BC)/u, '$1\u05BB$2').normalize('NFC');
    for (const t of tables) {
      const tHuf = /Huf'al/.test(`${t.caption} ${t.section ?? ''}`);
      t.rows = t.rows.map((row) =>
        row.map((cell, i) => {
          if (i === 0 || !/[\u05D0-\u05EA]/.test(cell)) return cell;
          const f = assim(cell);
          return tHuf || row[0] === "Huf'al" ? hufal(f) : f;
        }),
      );
    }
  }
  // נתן: o 3º נ também assimila diante do ת do sufixo (נָתַתָּ, נָתַתִּי).
  if (['נתנ', 'נתן'].includes(r3.join(''))) {
    for (const t of tables) {
      t.rows = t.rows.map((row) =>
        row.map((cell, i) =>
          i === 0 ? cell : cell.normalize('NFD').replace(/(?<=[\u05D0-\u05EA][\u05B1-\u05BC]+)[\u05E0\u05DF]\u05B0\u05EA([\u05B0-\u05BC]*)/gu, (_m, mk: string) => `\u05EA${mk.replace(/\u05BC/g, '')}\u05BC`).normalize('NFC'),
        ),
      );
    }
  }
  if (r3[2] === 'א') {
    for (const t of tables) {
      const binyan = `${t.section ?? ''} ${t.caption}`;
      const passado = /qatal/i.test(t.caption);
      const wayyiqtol = /wayyiqtol/i.test(t.caption);
      t.rows = t.rows.map((row) =>
        row.map((cell, i) => {
          if (i === 0 || !/[\u05D0-\u05EA]/.test(cell)) return cell;
          const b = wayyiqtol ? row[0] : binyan;
          return lamedAleph(cell, b, passado && /3ª ms|ele/.test(row[0] ?? ''));
        }),
      );
    }
  }

  return {
    lemma: properAlso ? properAlso.display : input,
    root,
    kind: properAlso ? 'proper' : 'verb',
    tables,
    notes,
    gloss,
    titleExtra: properAlso ? `${properAlso.display} · nome ou raiz ${root}` : undefined,
  };
}
