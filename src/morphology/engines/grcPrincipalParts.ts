/**
 * Preverbos (verbos compostos) e temas principais (principal parts) para verbos
 * supletivos e de aoristo 2º / radical frequentes no Novo Testamento grego.
 *
 * Em vez de corrigir verbos isolados como `ἀναβαίνω` ou `ὁράω`, o motor compõe
 * preverbo + raiz automaticamente: qualquer composto (`καταβαίνω`, `ἐξέρχομαι`,
 * `παραλαμβάνω`, `ἐκβάλλω`, `ἀποθνῄσκω`, `προσφέρω`...) herda o aumento interno
 * correto (`ἀνέβαινον`, `ἀνέβη`, nunca `*ἠνάβαινον`) e os temas principais da
 * raiz simples.
 */

import { semProto } from '../semProto';
import PREVERB_RULES_JSON from '../../../tabelas/grc/preverbios.json';
import NON_COMPOUND_STEMS_JSON from '../../../tabelas/grc/radicais-nao-compostos.json';
import GRC_PRINCIPAL_PARTS_JSON from '../../../tabelas/grc/partes-principais.json';
import type { MorphTable } from '../morph-common';

const PERSONS = ['1ª sg', '2ª sg', '3ª sg', '1ª pl', '2ª pl', '3ª pl'];

function tbl(caption: string, rows: string[][], note?: string): MorphTable {
  return {
    caption,
    head: ['', ...PERSONS],
    rows,
    note,
    wordClass: 'verb',
  };
}

function stripGrcMarks(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036F]/g, '').normalize('NFC').toLowerCase();
}

function stripMedialBreathing(s: string): string {
  return s.normalize('NFD').replace(/[\u0313\u0314]/g, '').normalize('NFC');
}

function isGreekVowel(ch: string): boolean {
  return /^[αεηιοωυ]$/i.test(stripGrcMarks(ch));
}

export interface GreekPreverbSplit {
  /** Preverbo em forma plena para o lema / perfeito (ex.: `ἀνα`, `συν`, `ἐκ`). */
  preverb: string;
  /** Forma do preverbo antes do aumento vocálico (ex.: `ἀν`, `συν`, `ἐξ`, `κατ`). */
  beforeAugment: string;
  /** Raiz restante (mantendo eventuais diacríticos). */
  root: string;
}

interface PreverbRule {
  /** Prefixos possíveis sem diacríticos, do mais específico ao mais curto. */
  forms: string[];
  canonical: string;
  beforeVowel: string;
  elidesFinalVowel: boolean;
}

const PREVERB_RULES: PreverbRule[] = PREVERB_RULES_JSON as unknown as PreverbRule[];

// Verbos simples que começam pelas mesmas letras de um preverbo e não devem
// ser segmentados como compostos.
const NON_COMPOUND_STEMS = new Set<string>(NON_COMPOUND_STEMS_JSON);

/**
 * Separa um preverbo inicial (se houver) para aplicar aumento/reduplicação
 * internamente e herdar temas principais de verbos compostos.
 */
export function splitGreekPreverb(stemOrLemma: string): GreekPreverbSplit | null {
  const bare = stripGrcMarks(stemOrLemma);
  for (const nc of NON_COMPOUND_STEMS) {
    if (bare.startsWith(nc)) return null;
  }
  const chars = Array.from(stemOrLemma.normalize('NFC'));
  // Mapeia cada índice sem diacríticos para o índice em `chars`
  const bareChars: string[] = [];
  for (const ch of chars) {
    bareChars.push(stripGrcMarks(ch));
  }
  const bareJoined = bareChars.join('');

  for (const rule of PREVERB_RULES) {
    for (const form of rule.forms) {
      if (!bareJoined.startsWith(form)) continue;
      const rootLen = bareJoined.length - form.length;
      // ἀπο-λύ-ω: a raiz pode ter só duas letras quando o preverbo está inteiro.
      if (rootLen < (rule.elidesFinalVowel && form === stripGrcMarks(rule.canonical) ? 2 : 3)) continue;
      // Verifica se há coerência fonotática na fronteira:
      // forma curta sem vogal final (exceto ἐκ/ἐν/εἰσ/προσ/συν/ὑπερ/προ/περι)
      // só vale antes de vogal ou líquido/consoante assimilada.
      const rest = chars.slice(form.length).join('');
      const nextChar = rest[0] ?? '';
      if (
        rule.elidesFinalVowel &&
        form.length < stripGrcMarks(rule.canonical).length &&
        !isGreekVowel(nextChar)
      ) {
        continue;
      }
      // Evita cortar prefixo `προ` dentro de `προσ...` ou `πρασσ...`
      if (form === 'προ' && nextChar === 'σ') continue;
      // Para formas assimiladas (`συμ`, `ἐμ`, `ἐγ`), o preverbo pleno é `συν`/`ἐν`
      const origPrefix = chars.slice(0, form.length).join('');
      return {
        preverb: origPrefix.toLowerCase(),
        beforeAugment: rule.beforeVowel,
        root: rest,
      };
    }
  }
  return null;
}

function countPreverbVowels(preverb: string): number {
  const bare = stripGrcMarks(preverb);
  const matches = bare.match(/(αυ|ευ|ηυ|αι|ει|οι|υι|ου|[αεηιοωυ])/g);
  return matches ? matches.length : 0;
}

/**
 * Aplica aumento ou reduplicação respeitando verbos compostos (ἀναβαίνω → ἀνέβαιν-,
 * ἐκβάλλω → ἐξέβαλλ-, ἀναβέβηκ-).
 */
export function augmentWithPreverb(
  stem: string,
  simpleAugment: (s: string) => string,
  recessiveFn: (s: string, minSyl?: number) => string,
): string {
  const split = splitGreekPreverb(stem);
  if (!split) return simpleAugment(stem);
  const augRoot = stripMedialBreathing(simpleAugment(split.root));
  return recessiveFn(`${split.beforeAugment}${augRoot}`, countPreverbVowels(split.beforeAugment));
}

export function reduplicateWithPreverb(
  stem: string,
  simpleRedup: (s: string) => string,
): string {
  const split = splitGreekPreverb(stem);
  if (!split) return simpleRedup(stem);
  const redRoot = stripMedialBreathing(simpleRedup(split.root));
  return `${split.preverb}${redRoot}`;
}

export interface PrincipalPartSpec {
  /** Futuro 1ª sg (ex.: `ὄψομαι`, `βήσομαι`, `ἐλεύσομαι`). */
  fut: string;
  futDeponent?: boolean;
  /** Tema do aoristo 1ª sg completo (ex.: `εἶδον`, `ἔβην`, `ἦλθον`, `ἔλαβον`, `ἤνεγκα`, `ἔστειλα`). */
  aor: string;
  aorKind: '1st' | '2nd' | 'root-eta' | 'root-omega' | 'deponent-2nd';
  /** Particípio aoristo ativo/médio nom. sg. masc. (ex.: `ἰδών`, `ἐλθών`, `βάς`). */
  aorPart: string;
  /** Infinitivo aoristo ativo opcional (ex.: `λαβεῖν`). */
  aorInf?: string;
  /** Subjuntivo aoristo ativo (1ª sg .. 3ª pl) opcional (ex.: `λάβω`, ...). */
  aorSubj?: string[];
  /** Imperativo aoristo ativo (2ª sg, 3ª sg, 2ª pl, 3ª pl) opcional (ex.: `λάβε`, ...). */
  aorImp?: string[];
  /** Perfeito ativo (ou médio se depoente) 1ª sg (ex.: `ἑώρακα`, `βέβηκα`, `γέγονα`). */
  perf?: string;
  perfMp?: boolean;
  /** Aoristo passivo 1ª sg opcional (ex.: `ὤφθην`, `ἐχάρην`, `ἐστάλην`). */
  aorPass?: string;
  /** Futuro passivo 1ª sg opcional (ex.: `ὀφθήσομαι`, `κληθήσομαι`). */
  futPass?: string;
  /** Imperfeito 1ª sg opcional quando irregular (ex.: `ἑώρων`, `εἶχον`, `ἠρχόμην`). */
  impf?: string;
  /** Indica se a raiz é depoente no presente (`ἔρχομαι`, `γίνομαι`, `δύναμαι`). */
  presDeponent?: boolean;
  note: string;
}

export const GRC_PRINCIPAL_PARTS: Record<string, PrincipalPartSpec> = semProto(GRC_PRINCIPAL_PARTS_JSON) as unknown as Record<string, PrincipalPartSpec>;

function prefixForm(
  form: string,
  split: GreekPreverbSplit | null,
  isAugmented: boolean,
  recessiveFn: (s: string, minSyl?: number) => string,
): string {
  if (!split) return form;
  const clean = stripMedialBreathing(form);
  if (isAugmented || isGreekVowel(clean[0] ?? '')) {
    const joined = `${split.beforeAugment}${clean}`;
    return isAugmented
      ? recessiveFn(joined, countPreverbVowels(split.beforeAugment))
      : joined;
  }
  return `${split.preverb}${clean}`;
}

function stripGreekAccent(s: string): string {
  return s.normalize('NFD').replace(/[\u0300\u0301\u0342]/g, '').normalize('NFC');
}

function inflectFuture(fut1sg: string): string[] {
  if (fut1sg.endsWith('ομαι')) {
    const st = fut1sg.slice(0, -4);
    const stBare = stripGreekAccent(st);
    return [`${st}ομαι`, `${st}ῃ`, `${st}εται`, `${stBare}όμεθα`, `${st}εσθε`, `${st}ονται`];
  }
  if (fut1sg.endsWith('οῦμαι')) {
    const st = fut1sg.slice(0, -5);
    return [`${st}οῦμαι`, `${st}ῇ`, `${st}εῖται`, `${st}ούμεθα`, `${st}εῖσθε`, `${st}οῦνται`];
  }
  if (fut1sg.endsWith('ῶ')) {
    const st = fut1sg.slice(0, -1);
    return [`${st}ῶ`, `${st}εῖς`, `${st}εῖ`, `${st}οῦμεν`, `${st}εῖτε`, `${st}οῦσι(ν)`];
  }
  const st = fut1sg.slice(0, -1);
  return [`${st}ω`, `${st}εις`, `${st}ει`, `${st}ομεν`, `${st}ετε`, `${st}ουσι(ν)`];
}

function inflectAorist(
  aor1sg: string,
  kind: PrincipalPartSpec['aorKind'],
  recessiveFn: (s: string, minSyl?: number) => string,
): string[] {
  if (kind === '2nd') {
    const st = aor1sg.slice(0, -2); // εἶδον -> εἶδ
    return [
      recessiveFn(`${st}ον`),
      recessiveFn(`${st}ες`),
      recessiveFn(`${st}ε(ν)`),
      recessiveFn(`${st}ομεν`),
      recessiveFn(`${st}ετε`),
      recessiveFn(`${st}ον`),
    ];
  }
  if (kind === 'deponent-2nd') {
    const st = aor1sg.slice(0, -4); // ἐγενόμην -> ἐγεν
    return [
      recessiveFn(`${st}όμην`),
      recessiveFn(`${st}ου`),
      recessiveFn(`${st}ετο`),
      recessiveFn(`${st}όμεθα`),
      recessiveFn(`${st}εσθε`),
      recessiveFn(`${st}οντο`),
    ];
  }
  if (kind === 'root-eta') {
    const st = aor1sg.slice(0, -2); // ἔβην -> ἔβ / ἐχάρην -> ἐχάρ
    return [
      `${st}ην`,
      `${st}ης`,
      `${st}η`,
      `${st}ημεν`,
      `${st}ητε`,
      `${st}ησαν`,
    ];
  }
  if (kind === 'root-omega') {
    const st = aor1sg.slice(0, -2); // ἔγνων -> ἔγν
    return [
      `${st}ων`,
      `${st}ως`,
      `${st}ω`,
      `${st}ωμεν`,
      `${st}ωτε`,
      `${st}ωσαν`,
    ];
  }
  // 1st aorist (ἔστειλα, ἤνεγκα, ἐκάλεσα)
  const st = aor1sg.slice(0, -1);
  return [
    recessiveFn(`${st}α`),
    recessiveFn(`${st}ας`),
    recessiveFn(`${st}ε(ν)`),
    recessiveFn(`${st}αμεν`),
    recessiveFn(`${st}ατε`),
    recessiveFn(`${st}αν`),
  ];
}

function inflectPerfect(
  perf1sg: string,
  isMp: boolean,
  recessiveFn: (s: string, minSyl?: number) => string = (s) => s,
): string[] {
  // O perfeito finito tem acento recessivo: ἐλήλυθα → ἐληλύθαμεν, εἴρηκα → εἰρήκαμεν.
  const R = recessiveFn;
  if (isMp) {
    const st = perf1sg.slice(0, -3);
    return [R(`${st}μαι`), R(`${st}σαι`), R(`${st}ται`), R(`${st}μεθα`), R(`${st}σθε`), R(`${st}νται`)];
  }
  const st = perf1sg.slice(0, -1);
  return [R(`${st}α`), R(`${st}ας`), `${R(`${st}ε`)}(ν)`, R(`${st}αμεν`), R(`${st}ατε`), `${R(`${st}ασι`)}(ν)`];
}

function inflectAorPass(
  aorPass1sg: string,
  recessiveFn: (s: string, minSyl?: number) => string,
): string[] {
  const st = aorPass1sg.slice(0, -2); // ὤφθην -> ὤφθ
  return [
    recessiveFn(`${st}ην`),
    recessiveFn(`${st}ης`),
    recessiveFn(`${st}η`),
    recessiveFn(`${st}ημεν`),
    recessiveFn(`${st}ητε`),
    recessiveFn(`${st}ησαν`),
  ];
}

const BARE_PRINCIPAL_PARTS = new Map<string, PrincipalPartSpec>(
  Object.entries(GRC_PRINCIPAL_PARTS).map(([k, v]) => [stripGrcMarks(k), v]),
);

/**
 * Resolve o especificador de temas principais de um verbo simples ou composto
 * (ex.: `ἀναβαίνω` → `ἀνα` + `βαίνω`, `ἐξέρχομαι` → `ἐξ` + `ἔρχομαι`).
 */
export function resolvePrincipalParts(
  lemma: string,
): { spec: PrincipalPartSpec; split: GreekPreverbSplit | null } | null {
  const exact = GRC_PRINCIPAL_PARTS[lemma] ?? BARE_PRINCIPAL_PARTS.get(stripGrcMarks(lemma));
  if (exact) {
    return { spec: exact, split: null };
  }
  const split = splitGreekPreverb(lemma);
  if (!split) return null;
  const simpleSpec =
    GRC_PRINCIPAL_PARTS[split.root] ?? BARE_PRINCIPAL_PARTS.get(stripGrcMarks(split.root));
  if (!simpleSpec) return null;
  return { spec: simpleSpec, split };
}

/**
 * Constrói as tabelas reais de um verbo com temas principais irregulares/supletivos
 * (simples ou composto), preservando o presente (regular/contrato/depoente) e
 * substituindo futuro/aoristo/perfeito/particípio pelos temas principais autênticos.
 */
export function buildPrincipalPartTables(
  lemma: string,
  presentTables: MorphTable[],
  spec: PrincipalPartSpec,
  split: GreekPreverbSplit | null,
  recessiveFn: (s: string, minSyl?: number) => string,
): { tables: MorphTable[]; notes: string[] } {
  const tables: MorphTable[] = [];

  // Mantém Presente, Imperfeito (ou substitui se impf irregular), Subjuntivo pres. e Optativo pres.
  for (const t of presentTables) {
    if (
      t.caption.startsWith('Presente') ||
      t.caption.startsWith('Subjuntivo — presente') ||
      t.caption.startsWith('Optativo — presente')
    ) {
      tables.push({ ...t, wordClass: 'verb' });
    } else if (t.caption.startsWith('Imperfeito')) {
      if (spec.impf) {
        const impf1 = prefixForm(spec.impf, split, true, recessiveFn);
        const st = impf1.slice(0, spec.presDeponent ? -4 : -2);
        const row = spec.presDeponent
          ? ['médio-passivo', recessiveFn(`${st}όμην`), recessiveFn(`${st}ου`), recessiveFn(`${st}ετο`), recessiveFn(`${st}όμεθα`), recessiveFn(`${st}εσθε`), recessiveFn(`${st}οντο`)]
          : ['ativo', recessiveFn(`${st}ον`), recessiveFn(`${st}ες`), recessiveFn(`${st}ε(ν)`), recessiveFn(`${st}ομεν`), recessiveFn(`${st}ετε`), recessiveFn(`${st}ον`)];
        tables.push(tbl(t.caption, [row]));
      } else {
        tables.push({ ...t, wordClass: 'verb' });
      }
    }
  }

  // Futuro com tema principal real (+ passivo quando disponível)
  const futForms = inflectFuture(prefixForm(spec.fut, split, false, recessiveFn));
  const futRows: string[][] = [
    [spec.futDeponent ? 'médio' : 'ativo', ...futForms],
  ];
  if (spec.futPass) {
    futRows.push([
      'passivo',
      ...inflectFuture(prefixForm(spec.futPass, split, false, recessiveFn)),
    ]);
  }
  tables.push(tbl(`Futuro do indicativo — ${lemma}`, futRows));

  // Aoristo com tema principal real (e aumento interno no composto)
  const aorForms = inflectAorist(spec.aor, spec.aorKind, recessiveFn).map((f) =>
    prefixForm(f, split, true, recessiveFn),
  );
  const aorRows: string[][] = [
    [spec.aorKind === 'deponent-2nd' ? 'médio' : 'ativo', ...aorForms],
  ];
  if (spec.aorPass) {
    const passForms = inflectAorPass(spec.aorPass, recessiveFn).map((f) =>
      prefixForm(f, split, true, recessiveFn),
    );
    aorRows.push(['passivo', ...passForms]);
  }
  tables.push(tbl(`Aoristo do indicativo — ${lemma}`, aorRows));

  // Subjuntivo do aoristo (quando fornecido, ex.: λαμβάνω → λάβω)
  if (spec.aorSubj?.length) {
    tables.push(
      tbl(`Subjuntivo — aoristo — ${lemma}`, [
        ['ativo', ...spec.aorSubj.map((f) => prefixForm(f, split, false, recessiveFn))],
      ]),
    );
  }

  // Perfeito
  if (spec.perf) {
    const perf1 = prefixForm(spec.perf, split, false, recessiveFn);
    const perfForms = inflectPerfect(perf1, !!spec.perfMp, recessiveFn);
    tables.push(
      tbl(`Perfeito do indicativo — ${lemma}`, [
        [spec.perfMp ? 'médio-passivo' : 'ativo', ...perfForms],
      ]),
    );
  }

  // Imperativo, Infinitivos e Particípios do presente + aoristo real (ex.: ἰδών, ἐλθών)
  const presImp = presentTables.find((t) => t.caption.startsWith('Imperativo'));
  if (presImp) {
    // Depoente (ἔρχομαι, γίνομαι…): só existe o imperativo médio-passivo (ἔρχου), nunca *ἔρχε.
    const impRows = spec.presDeponent
      ? presImp.rows.filter((r) => r[0] !== 'pres. ativo').slice(0, 1)
      : [...presImp.rows.slice(0, 2)];
    if (spec.aorImp?.length) {
      impRows.push(['aor. ativo', ...spec.aorImp.map((f) => prefixForm(f, split, false, recessiveFn))]);
    }
    tables.push({ ...presImp, rows: impRows, wordClass: 'verb' });
  }
  const aorPartForm = prefixForm(spec.aorPart, split, false, recessiveFn);
  // Depoente: infinitivo/particípio do presente vêm da coluna médio (ἔρχεσθαι, ἐρχόμενος), nunca *ἔρχειν/*ἔρχων.
  const presCol = spec.presDeponent ? 2 : 1;
  const presInfRow = presentTables.find((t) => t.caption.startsWith('Infinitivos'))?.rows?.[0];
  const presPartRow = presentTables.find((t) => t.caption.startsWith('Particípios'))?.rows?.[0];
  const stemDep = lemma.replace(/ομαι$/, '');
  const presInf =
    presInfRow?.[presCol] ?? (spec.presDeponent ? recessiveFn(`${stemDep}εσθαι`) : `${lemma}`);
  const presPart =
    presPartRow?.[presCol] ??
    (spec.presDeponent ? recessiveFn(`${stemDep}όμενος`.normalize('NFD').replace(/[\u0301\u0300\u0342]/g, '').normalize('NFC')) : `${lemma}`);
  tables.push({
    caption: 'Particípios e infinitivos (temas principais)',
    head: ['tempo', 'infinitivo', 'particípio (m)'],
    rows: [
      ['presente', presInf, presPart],
      ['futuro', spec.futDeponent ? `${prefixForm(spec.fut.replace(/ομαι$/, 'εσθαι'), split, false, recessiveFn)}` : `${prefixForm(spec.fut.replace(/ῶ$/, 'εῖν').replace(/ω$/, 'ειν'), split, false, recessiveFn)}`, '—'],
      ['aoristo', spec.aorInf ? prefixForm(spec.aorInf, split, false, recessiveFn) : '—', aorPartForm],
    ],
    wordClass: 'verb',
  });

  return {
    tables,
    notes: [spec.note],
  };
}
