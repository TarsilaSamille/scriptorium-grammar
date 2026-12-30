// Verbos gregos a partir das partes principais: futuro, aoristo, perfeito e
// passivo reais (κηρύξω, ἀπέστειλα, ἐκλήθην), verbos em -μι e compostos com
// preverbo (ἀφίημι, ἀνίστημι). Os fatos por verbo ficam em tabelas/grc.

import TEMAS_JSON from '../../../tabelas/grc/verbos-temas.json';
import EM_MI_JSON from '../../../tabelas/grc/verbos-em-mi.json';
import type { MorphTable } from '../morph-common';
import { semProto } from '../semProto';

export interface Temas {
  impf?: string;
  fut?: string;
  aor?: string;
  /** Tema do aoristo sem aumento e sem acento: κηρυξ, ἐλθ, στειλ. */
  aorTema?: string;
  perf?: string;
  perfMp?: string;
  aorPass?: string;
  passTema?: string;
}

interface EmMi {
  glosa?: string;
  nota?: string;
  presInd?: string[];
  presMp?: string[];
  impf?: string[];
  impfMp?: string[];
  presSubj?: string[];
  presSubjMp?: string[];
  presImp?: string[];
  presImpMp?: string[];
  presInf?: string[];
  presPart?: string[];
  fut?: string;
  futMed?: string;
  aor1?: string;
  aor1Tema?: string;
  aorAct?: string[];
  aorMed?: string[];
  aorMedTema?: string;
  aorSubj?: string[];
  aorImp?: string[];
  aorInf?: string[];
  aorPart?: string[];
  perf?: string;
  perfPart?: string[];
  perfInf?: string[];
  perfMp?: string;
  perfMpForms?: string[];
  aorPass?: string;
  passTema?: string;
}

type Recessivo = (s: string, minSyl?: number) => string;

const TEMAS = semProto(TEMAS_JSON) as unknown as Record<string, Temas>;
const EM_MI = semProto(EM_MI_JSON) as unknown as Record<string, EmMi>;

const nfd = (s: string) => s.normalize('NFD');
const nfc = (s: string) => s.normalize('NFC');
const nu = (s: string) => nfd(s).replace(/[\u0300-\u036f]/g, '').toLowerCase();
const semAcento = (s: string) => nfc(nfd(s).replace(/[\u0300\u0301\u0342]/g, ''));
const semEspirito = (s: string) => nfc(nfd(s).replace(/[\u0313\u0314]/g, ''));
const VOGAIS = /(αυ|ευ|ηυ|αι|ει|οι|υι|ου|[αεηιοωυ])/g;
const nVogais = (s: string) => (nu(s).match(VOGAIS) ?? []).length;

// ---- preverbos --------------------------------------------------------------
// [antes de consoante, antes de vogal, antes de espírito áspero]
const PREV: Array<[string, string, string]> = [
  ['ἀπο', 'ἀπ', 'ἀφ'], ['κατα', 'κατ', 'καθ'], ['μετα', 'μετ', 'μεθ'], ['ἐπι', 'ἐπ', 'ἐφ'], ['ὑπο', 'ὑπ', 'ὑφ'],
  ['παρα', 'παρ', 'παρ'], ['ἀνα', 'ἀν', 'ἀν'], ['δια', 'δι', 'δι'], ['ἀντι', 'ἀντ', 'ἀνθ'], ['ἐκ', 'ἐξ', 'ἐξ'],
  ['ἐν', 'ἐν', 'ἐν'], ['συν', 'συν', 'συν'], ['εἰσ', 'εἰσ', 'εἰσ'], ['προσ', 'προσ', 'προσ'], ['προ', 'προ', 'προ'],
  ['περι', 'περι', 'περι'], ['ὑπερ', 'ὑπερ', 'ὑπερ'],
];

function junta(prevs: number[], forma: string): string {
  let out = forma;
  for (let k = prevs.length - 1; k >= 0; k--) {
    const [c, v, h] = PREV[prevs[k]];
    const d = nfd(out);
    const ini = nu(out)[0] ?? '';
    const aspero = /^[^\u0300-\u036f]?[αεηιοωυΑΕΗΙΟΩΥ]?[\u0300-\u0313\u0315-\u036f]*[ιυ]?[\u0300-\u0313\u0315-\u036f]*\u0314/.test(d) && /[αεηιοωυ]/.test(ini);
    let p = /[αεηιοωυ]/.test(ini) ? (aspero ? h : v) : c;
    if (/[νΝ]$/.test(p) && (c === 'ἐν' || c === 'συν')) {
      if (/[πβφμψ]/.test(ini)) p = p.slice(0, -1) + 'μ';
      else if (/[κγχξ]/.test(ini)) p = p.slice(0, -1) + 'γ';
      else if (ini === 'λ') p = p.slice(0, -1) + 'λ';
      else if (c === 'συν' && /[σζ]/.test(ini)) p = ini === 'σ' && /^στ|^σχ|^σπ|^σκ/.test(nu(out)) ? 'συ' : p.slice(0, -1) + (ini === 'σ' ? 'σ' : '');
    }
    // ῥ dobra depois de vogal: διά + ῥήγνυμι → διαρρήγνυμι.
    out = p + (ini === 'ρ' && /[αεηιοωυ]$/.test(nu(p)) ? 'ρ' : '') + semEspirito(out);
  }
  return nfc(out);
}

const INDICE_NU = new Map<string, string>();
for (const l of [...Object.keys(EM_MI), ...Object.keys(TEMAS)]) if (!INDICE_NU.has(nu(l))) INDICE_NU.set(nu(l), l);

/** Acha o verbo simples de um composto: ἐξαποστέλλω → [ἐκ, ἀπό] + στέλλω. */
function separa(lemma: string, prof = 0): { prevs: number[]; raiz: string } | null {
  const b = nu(lemma);
  // εἰμί (ser) e εἶμι (ir) só diferem no acento; πάρειμι e ἄπειμι são de εἰμί.
  if (nfc(lemma) === 'εἰμί' || b === 'παρειμι' || b === 'απειμι') return null;
  const direto = INDICE_NU.get(b);
  if (direto) return { prevs: [], raiz: direto };
  if (prof >= 2) return null;
  for (let i = 0; i < PREV.length; i++) {
    const formas = new Set(PREV[i].map(nu));
    if (i === 10) for (const x of ['εμ', 'εγ', 'ελ']) formas.add(x);
    if (i === 11) for (const x of ['συμ', 'συγ', 'συλ', 'συσ', 'συ']) formas.add(x);
    for (const f of [...formas].sort((x, y) => y.length - x.length)) {
      if (!b.startsWith(f) || b.length - f.length < 3) continue;
      const resto = separa(b.slice(f.length).replace(/^ρρ/, 'ρ'), prof + 1);
      if (!resto) continue;
      const prevs = [i, ...resto.prevs];
      // Confere a montagem inteira, senão ἐν+έχω engoliria palavras parecidas.
      const montado = nu(junta(prevs, resto.raiz));
      if (montado === b || montado.replace(/^(συν|εν)/, '') === b.replace(/^(συν|εν)/, '')) return { prevs, raiz: resto.raiz };
    }
  }
  return null;
}

// ---- acentos ----------------------------------------------------------------
/** Agudo (ou circunflexo, se longa antes de breve) na penúltima. */
function penultima(R: Recessivo, forma: string, ultimaLonga = false, longUI = false): string {
  const s = semAcento(forma);
  const n = nVogais(s);
  if (n < 2) return R(s);
  const r = R(s, n - 2);
  if (ultimaLonga || !/[αι][ιυ]?$|[^ω]$/.test(s)) return r;
  if (longUI) {
    const d = nfd(r);
    const i = d.lastIndexOf('\u0301');
    if (i > 0 && /[ιυ]/.test(d.slice(0, i).replace(/[\u0300-\u036f]+$/, '').slice(-1))) return nfc(d.slice(0, i) + '\u0342' + d.slice(i + 1));
  }
  return r;
}
/** Acento agudo na penúltima mesmo com última que a regra comum trata como breve (-ας, -αν do particípio têm α longo). */
function agudoPenultima(R: Recessivo, tema: string, fim: string): string {
  const r = penultima(R, `${semAcento(tema)}ων`, true);
  return nfc(r.slice(0, -2) + fim);
}

// ---- terminações ------------------------------------------------------------
const P6 = ['1ª sg', '2ª sg', '3ª sg', '1ª pl', '2ª pl', '3ª pl'];
const tab = (caption: string, rows: string[][], note?: string): MorphTable => ({ caption, head: ['', ...P6], rows, note, wordClass: 'verb' }) as MorphTable;

function futuro(f1: string): string[] {
  const b = semAcento(f1);
  if (/οῦμαι$/.test(f1)) {
    const s = b.slice(0, -5);
    return ['οῦμαι', 'ῇ', 'εῖται', 'ούμεθα', 'εῖσθε', 'οῦνται'].map((e) => s + e);
  }
  if (/ῶ$/.test(f1)) {
    const s = b.slice(0, -1);
    return ['ῶ', 'εῖς', 'εῖ', 'οῦμεν', 'εῖτε', 'οῦσι(ν)'].map((e) => s + e);
  }
  if (/ομαι$/.test(f1)) {
    const s = f1.slice(0, -4);
    const sb = b.slice(0, -4);
    return [`${s}ομαι`, `${s}ῃ`, `${s}εται`, `${sb}όμεθα`, `${s}εσθε`, `${s}ονται`];
  }
  const s = f1.slice(0, -1);
  return ['ω', 'εις', 'ει', 'ομεν', 'ετε', 'ουσι(ν)'].map((e) => s + e);
}
const futInf = (f1: string): string =>
  /οῦμαι$/.test(f1) ? semAcento(f1).slice(0, -5) + 'εῖσθαι' : /ῶ$/.test(f1) ? semAcento(f1).slice(0, -1) + 'εῖν' : /ομαι$/.test(f1) ? f1.slice(0, -4) + 'εσθαι' : f1.slice(0, -1) + 'ειν';
const futPart = (f1: string): string =>
  /οῦμαι$/.test(f1) ? semAcento(f1).slice(0, -5) + 'ούμενος' : /ῶ$/.test(f1) ? semAcento(f1).slice(0, -1) + 'ῶν' : /ομαι$/.test(f1) ? semAcento(f1).slice(0, -4) + 'όμενος' : f1.slice(0, -1) + 'ων';

function perfeitoMp(p1: string, R: Recessivo, m: number): string[] {
  const s = semAcento(p1).slice(0, -3);
  const c = s.slice(-1);
  const per = (fim: string) => `${nfc(semAcento(s))}${fim}`;
  const plural = (ptc: string) => `${ptc} εἰσί(ν)`;
  const T = s.slice(0, -1);
  if (c === 'μ') return [R(p1, m), R(`${T}ψαι`, m), R(`${T}πται`, m), R(`${s}μεθα`, m), R(`${T}φθε`, m), plural(per('μένοι'))];
  if (c === 'γ') return [R(p1, m), R(`${T}ξαι`, m), R(`${T}κται`, m), R(`${s}μεθα`, m), R(`${T}χθε`, m), plural(per('μένοι'))];
  if (c === 'σ') return [R(p1, m), R(`${T}σαι`, m), R(`${s}ται`, m), R(`${s}μεθα`, m), R(`${s}θε`, m), plural(per('μένοι'))];
  if (c === 'λ' || c === 'ρ') return [R(p1, m), R(`${s}σαι`, m), R(`${s}ται`, m), R(`${s}μεθα`, m), R(`${s}θε`, m), plural(per('μένοι'))];
  return ['μαι', 'σαι', 'ται', 'μεθα', 'σθε', 'νται'].map((e) => R(s + e, m));
}
function perfMpInf(p1: string, R: Recessivo): string {
  const s = semAcento(p1).slice(0, -3);
  const T = s.slice(0, -1);
  const c = s.slice(-1);
  const f = c === 'μ' ? `${T}φθαι` : c === 'γ' ? `${T}χθαι` : c === 'σ' || c === 'λ' || c === 'ρ' ? `${s}θαι` : `${s}σθαι`;
  return penultima(R, f);
}

// ---- participios declinados -------------------------------------------------
const CASOS = ['nominativo', 'genitivo', 'dativo', 'acusativo'];
const HEAD_ADJ = ['', 'masc sg', 'fem sg', 'neutro sg', 'masc pl', 'fem pl', 'neutro pl'];
const SECAO_PART = 'Particípios declinados';

/** Declina o particípio pelo nominativo masculino: λέγων, λύσας, λυθείς, λελυκώς, λυόμενος, δούς. */
export function declinaParticipio(rotulo: string, nom: string, R: Recessivo): MorphTable | null {
  const b = semAcento(nom);
  const d = nfd(nom);
  const oxitono = /[\u0301][ςν]$/.test(nfc(d).normalize('NFD')) || /[άέήίόύώ][ςν]$/.test(nom.normalize('NFC').replace(/[\u1f71]/g, 'ά').replace(/ώ/g, 'ώ').replace(/ύ/g, 'ύ').replace(/ό/g, 'ό').replace(/ά/g, 'ά').replace(/έ/g, 'έ').replace(/ί/g, 'ί').replace(/ή/g, 'ή'));
  let rows: string[][];
  const linha = (m: string[], f: string[], n: string[], mp: string[], fp: string[], np: string[]) => CASOS.map((c, i) => [c, m[i], f[i], n[i], mp[i], fp[i], np[i]]);
  // Acento: tema tônico (oxítono) fica na sílaba do tema; senão recua até o limite.
  const terceira = (T: string, sig: string, fem: string, neu: string) => {
    // T = tema em -ντ/-οτ sem acento; sig = dativo plural; fem = nominativo feminino sem acento
    const at = (f: string, n: number) => R(f, n);
    const nt = nVogais(T);
    const pos = oxitono ? nt - 1 : nVogais(nu(nom).replace(/(ων|ας)$/, '')) - 1; // sílaba tônica fixa
    const p = Math.max(0, pos);
    const mg = at(`${T}ος`, p);
    const genPl = R(`${T}ων`, p);
    const f0 = oxitono ? penultima(R, fem) : at(fem, p);
    const fs = fem.slice(0, -1);
    const nf = nVogais(fs);
    const fo = R(`${fs}ης`, nf - 1);
    return linha(
      [nom, mg, at(`${T}ι`, p), at(`${T}α`, p)],
      [f0, fo, `${fo.slice(0, -2)}ῃ`, nfc(`${f0}ν`)],
      [neu, mg, at(`${T}ι`, p), neu],
      [at(`${T}ες`, p), genPl, `${at(sig, oxitono ? nVogais(sig) - 2 : p)}(ν)`, nfc(at(`${T}ας`, p))],
      [at(`${fs}αι`, oxitono ? nf - 1 : p), `${semAcento(fs)}ῶν`, nfc(R(`${fs}ης`, nf - 1).slice(0, -2) + 'αις'), nfc(R(`${fs}ης`, nf - 1).slice(0, -2) + 'ας')],
      [at(`${T}α`, p), genPl, `${at(sig, oxitono ? nVogais(sig) - 2 : p)}(ν)`, at(`${T}α`, p)],
    );
  };
  if (/μενος$/.test(b)) {
    const s = b.slice(0, -2);
    const n = nVogais(s);
    const tonicaNoMe = /μένος$/.test(nfc(nom).replace(/έ/g, 'έ'));
    const curto = (f: string) => (tonicaNoMe ? R(f, n - 1) : R(f));
    const longo = (f: string) => R(f, n - 1);
    const L = (e: string) => longo(`${s}ης`).slice(0, -2) + e;
    rows = linha(
      [nom, L('ου'), L('ῳ'), curto(`${s}ον`)],
      [L('η'), L('ης'), L('ῃ'), L('ην')],
      [curto(`${s}ον`), L('ου'), L('ῳ'), curto(`${s}ον`)],
      [curto(`${s}οι`), L('ων'), L('οις'), L('ους')],
      [curto(`${s}αι`), L('ων'), L('αις'), L('ας')],
      [curto(`${s}α`), L('ων'), L('οις'), curto(`${s}α`)],
    ).map((r) => r.map((x) => nfc(x)));
  } else if (/ῶν$/.test(nom)) {
    // Contratos: ἀγαπῶν (ῶντος, ῶσα) × ποιῶν (οῦντος, οῦσα).
    const s = b.slice(0, -2);
    const alfa = /α$/.test(rotulo);
    const v = alfa ? 'ῶ' : 'οῦ';
    const vl = alfa ? 'ώ' : 'ού';
    rows = linha(
      [nom, `${s}${v}ντος`, `${s}${v}ντι`, `${s}${v}ντα`],
      [`${s}${v}σα`, `${s}${vl}σης`, `${s}${vl}σῃ`, `${s}${v}σαν`],
      [`${s}${alfa ? 'ῶν' : 'οῦν'}`, `${s}${v}ντος`, `${s}${v}ντι`, `${s}${alfa ? 'ῶν' : 'οῦν'}`],
      [`${s}${v}ντες`, `${s}${vl}ντων`, `${s}${v}σι(ν)`, `${s}${v}ντας`],
      [`${s}${v}σαι`, `${s}${alfa ? 'ω' : 'ου'}σῶν`, `${s}${vl}σαις`, `${s}${vl}σας`],
      [`${s}${v}ντα`, `${s}${vl}ντων`, `${s}${v}σι(ν)`, `${s}${v}ντα`],
    );
    rotulo = rotulo.replace(/ [αεο]$/, '');
  } else if (/ων$/.test(b)) {
    const s = b.slice(0, -2);
    const neu = oxitono ? nfc(`${s}όν`) : R(`${s}ον`, Math.max(0, nVogais(s) - 1));
    rows = terceira(`${s}οντ`, `${s}ουσι`, `${s}ουσα`, neu);
  } else if (/ας$/.test(b)) {
    const s = b.slice(0, -2);
    // α longo no neutro tônico: στάν, mas λῦσαν.
    const neu = oxitono ? nfc(`${s}άν`) : R(`${s}αν`, Math.max(0, nVogais(s) - 1));
    rows = terceira(`${s}αντ`, `${s}ασι`, `${s}ασα`, neu);
    // στάς: α longo antes de σ (στᾶσα, στᾶσι).
    if (oxitono) rows = rows.map((r) => r.map((x) => nfc(x).replace(/ά(σα|σαν|σαι|σι\(ν\))$/, 'ᾶ$1')));
  } else if (/εις$/.test(b)) {
    const s = b.slice(0, -3);
    rows = terceira(`${s}εντ`, `${s}εισι`, `${s}εισα`, nfc(`${s}έν`));
  } else if (/ους$/.test(b)) {
    const s = b.slice(0, -3);
    rows = terceira(`${s}οντ`, `${s}ουσι`, `${s}ουσα`, nfc(`${s}όν`));
  } else if (/υς$/.test(b)) {
    const s = b.slice(0, -2);
    // δεικνύς: υ longo antes de σ, com circunflexo quando a final é breve (δεικνῦσα, δεικνῦσι).
    rows = terceira(`${s}υντ`, `${s}υσι`, `${s}υσα`, nfc(`${s}ύν`)).map((r) => r.map((x) => nfc(x).replace(/ύ(σα|σαν|σαι|σι\(ν\))$/, 'ῦ$1')));
  } else if (/ως$/.test(b)) {
    const s = b.slice(0, -2);
    if (/ἑστ$|εστ$/.test(s)) {
      rows = linha(
        [nom, `${s}ῶτος`, `${s}ῶτι`, `${s}ῶτα`],
        [`${s}ῶσα`, `${s}ώσης`, `${s}ώσῃ`, `${s}ῶσαν`],
        [`${s}ός`, `${s}ῶτος`, `${s}ῶτι`, `${s}ός`],
        [`${s}ῶτες`, `${s}ώτων`, `${s}ῶσι(ν)`, `${s}ῶτας`],
        [`${s}ῶσαι`, `${s}ωσῶν`, `${s}ώσαις`, `${s}ώσας`],
        [`${s}ῶτα`, `${s}ώτων`, `${s}ῶσι(ν)`, `${s}ῶτα`],
      );
    } else {
      rows = linha(
        [nom, `${s}ότος`, `${s}ότι`, `${s}ότα`],
        [`${s}υῖα`, `${s}υίας`, `${s}υίᾳ`, `${s}υῖαν`],
        [`${s}ός`, `${s}ότος`, `${s}ότι`, `${s}ός`],
        [`${s}ότες`, `${s}ότων`, `${s}όσι(ν)`, `${s}ότας`],
        [`${s}υῖαι`, `${s}υιῶν`, `${s}υίαις`, `${s}υίας`],
        [`${s}ότα`, `${s}ότων`, `${s}όσι(ν)`, `${s}ότα`],
      );
    }
  } else return null;
  return {
    caption: `Particípio ${rotulo} — ${nom}`,
    head: HEAD_ADJ,
    rows: rows.map((r) => r.map((c) => nfc(c))),
    section: SECAO_PART,
    wordClass: 'verb',
  } as MorphTable;
}

/** Tabelas declinadas de todos os particípios que aparecem nas tabelas do verbo. */
export function participiosDeclinados(lemma: string, tables: MorphTable[], R: Recessivo): MorphTable[] {
  const out: MorphTable[] = [];
  const vistos = new Set<string>();
  const cv = /άω$|άομαι$/.test(nfc(lemma).replace(/ά/g, 'ά')) ? ' α' : ' ε';
  for (const t of tables) {
    if (!t.caption.startsWith('Particípios')) continue;
    const vozes = t.head.slice(1).map((h) => h.replace(/\s*\(.*\)/, ''));
    for (const row of t.rows)
      row.slice(1).forEach((c, i) => {
        if (/infinitivo/.test(t.head[i + 1]) || !c || c === '—') return;
        for (const f of c.split(' / ')) {
          if (vistos.has(f) || (row[0] === 'futuro' && i > 0)) continue;
          vistos.add(f);
          const voz = vozes[i] === 'particípio' ? '' : ` ${row[0] === 'presente' || row[0] === 'perfeito' ? (i ? 'médio-passivo' : 'ativo') : vozes[i]}`;
          const d = declinaParticipio(`${row[0]}${voz}${/ῶν$/.test(f) && row[0] === 'presente' ? cv : ''}`, f, R);
          if (d) out.push(d);
        }
      });
  }
  return out;
}

// ---- montagem ---------------------------------------------------------------
const kinda = (c?: string[]) => !!c?.some(Boolean);

/** Verbo líquido (-λλω, -αίνω, -ύνω, -είρω) sem entrada própria: temas pela regra. */
function temasLiquidos(lemma: string): Temas | null {
  const m = /^(.*?)(αιν|υν|ειρ|ειν|ιν|ελλ|αλλ|ιλλ)(ω|ομαι)$/.exec(semAcento(lemma));
  if (!m || nVogais(m[1]) < 1 && m[1].length < 1) return null;
  const [, r, v] = m;
  const curto: Record<string, string> = { αιν: 'αν', υν: 'υν', ειρ: 'ερ', ειν: 'εν', ιν: 'ιν', ελλ: 'ελ', αλλ: 'αλ', ιλλ: 'ιλ' };
  const longo: Record<string, string> = { αιν: 'αν', υν: 'υν', ειρ: 'ειρ', ειν: 'ειν', ιν: 'ιν', ελλ: 'ειλ', αλλ: 'αλ', ιλλ: 'ιλ' };
  const dep = m[3] === 'ομαι';
  return { fut: `${r}${curto[v]}${dep ? 'οῦμαι' : 'ῶ'}`, aorTema: `${r}${longo[v]}`, aor: dep ? 'άμην' : 'α', passTema: `${r}${curto[v]}θ` };
}

/** πάρειμι e ἄπειμι: as formas de εἰμί com o preverbo; só o presente recua o acento. */
export function compostoDeEimi(lemma: string, eimi: MorphTable[], R: Recessivo): MorphTable[] | null {
  const pre = { παρειμι: 5, απειμι: 0 }[nu(lemma)];
  if (pre === undefined) return null;
  return eimi.map((t) => ({
    ...t,
    caption: t.caption.replace(/ser\/estar|ser|εἰμί/g, lemma).replace('ὤν', junta([pre], 'ὤν')),
    rows: t.rows.map((r) => [
      r[0],
      ...r.slice(1).map((c) => c.split(' / ').map((f) => (f === '—' || !f ? f : comNu(f, (x) => (t.caption.startsWith('Presente') || /^(ἴσθι|ἔστω|ἔστε|ἔστωσαν)$/.test(x) ? R(junta([pre], x)) : junta([pre], x))))).join(' / ')),
    ]),
  }));
}

export interface VerboPorTemas {
  tables: MorphTable[];
  notes: string[];
  kind: 'verb-irregular' | 'verb-deponent' | null;
}

const NOTA_COMPOSTO = (prevs: number[], raiz: string) => (prevs.length ? [`Composto: ${prevs.map((i) => `${PREV[i][0]}-`).join(' + ')} + ${raiz}. O aumento entra entre o preverbo e a raiz.`] : []);

function linhasPassivo(aug: string, tema: string, R: Recessivo, m: number) {
  const a = semAcento(aug).slice(0, -2);
  const t = semAcento(tema);
  return {
    ind: ['ην', 'ης', 'η', 'ημεν', 'ητε', 'ησαν'].map((e) => R(a + e, m)),
    subj: ['ῶ', 'ῇς', 'ῇ', 'ῶμεν', 'ῆτε', 'ῶσι(ν)'].map((e) => t + e),
    imp: [R(`${t}ητι`), `${t}ήτω`, R(`${t}ητε`), `${t}ήτωσαν / ${t}έντων`],
    inf: `${t}ῆναι`,
    part: `${t}είς`,
    fut: `${t}ήσομαι`,
  };
}

/** Tabelas de um verbo em -μι ou atemático (simples ou composto). */
export function verboEmMi(lemma: string, R: Recessivo): VerboPorTemas | null {
  const sep = separa(lemma);
  if (!sep || !EM_MI[sep.raiz]) return null;
  const { prevs, raiz } = sep;
  const v = EM_MI[raiz];
  const J = (f: string) => (f ? junta(prevs, f) : '');
  const mAug = prevs.length ? (f: string) => nVogais(junta(prevs, f)) - nVogais(f) : () => 0;
  // Pretérito composto: o acento não passa do aumento. Presente e imperativo recuam para o preverbo.
  const aug = (f: string) => (prevs.length ? comNu(f, (x) => R(junta(prevs, x), mAug(x))) : f);
  // Imperativo composto recua até a última sílaba do preverbo: ἀνάστηθι, ἄφες, mas ἀπόδος.
  const imp = (f: string) => {
    if (!prevs.length) return f;
    const j = junta(prevs, f);
    return nVogais(f) === 1 ? R(j, nVogais(j) - 2) : R(j, Math.max(0, nVogais(j) - nVogais(f) - 1));
  };
  const fin = (f: string) => (prevs.length && nVogais(f) <= 2 && !/νυς$/.test(nu(f).replace(/σ$/, 'ς')) && !/[\u0342]/.test(nfd(f)) ? comNu(f, (x) => R(junta(prevs, x))) : J(f));
  const g = v.glosa ? ` — ${lemma}` : '';
  const T: MorphTable[] = [];
  const duas = (a?: string[], b?: string[], f: (x: string) => string = J) => [
    ...(kinda(a) ? [['ativo', ...a!.map(f)]] : []),
    ...(kinda(b) ? [['médio-passivo', ...b!.map(f)]] : []),
  ];
  T.push(tab(`Presente do indicativo${g}`, duas(v.presInd, v.presMp, fin)));
  if (v.impf || v.impfMp) T.push(tab(`Imperfeito do indicativo${g}`, duas(v.impf, v.impfMp, aug)));
  if (v.presSubj || v.presSubjMp) T.push(tab(`Subjuntivo — presente${g}`, duas(v.presSubj, v.presSubjMp)));
  const pass = v.aorPass && v.passTema ? linhasPassivo(junta(prevs, v.aorPass), junta(prevs, v.passTema), R, mAug(v.aorPass)) : null;
  const f1 = v.fut ? J(v.fut) : '';
  if (f1) {
    const med = v.futMed ? J(v.futMed) : /ω$/.test(f1) ? `${f1.slice(0, -1)}ομαι` : '';
    T.push(
      tab(`Futuro do indicativo${g}`, [
        [/μαι$/.test(f1) ? 'médio' : 'ativo', ...futuro(f1)],
        ...(med ? [['médio', ...futuro(med)]] : []),
        ...(pass ? [['passivo', ...futuro(pass.fut)]] : []),
      ]),
    );
  }
  const a1 = v.aor1 && v.aor1Tema ? aoristoSigmatico(junta(prevs, v.aor1), junta(prevs, v.aor1Tema), R, mAug(v.aor1)) : null;
  const aRows: string[][] = [];
  if (a1) aRows.push([v.aorAct ? 'ativo (1º)' : 'ativo', ...a1.ind]);
  if (v.aorAct) aRows.push([a1 ? 'ativo (2º)' : 'ativo', ...v.aorAct.map(aug)]);
  if (v.aorMed) aRows.push(['médio', ...v.aorMed.map(aug)]);
  if (pass) aRows.push(['passivo', ...pass.ind]);
  if (aRows.length) T.push(tab(`Aoristo do indicativo${g}`, aRows, v.nota));
  const a2m = v.aorMedTema ? aoristoSegundo('', junta(prevs, v.aorMedTema), R, 0, true) : null;
  const sRows: string[][] = [];
  if (a1) sRows.push([v.aorAct ? 'ativo (1º)' : 'ativo', ...a1.subj]);
  if (v.aorSubj) sRows.push([a1 ? 'ativo (2º)' : 'ativo', ...v.aorSubj.map(J)]);
  if (a2m) sRows.push(['médio', ...a2m.subj]);
  if (pass) sRows.push(['passivo', ...pass.subj]);
  if (sRows.length) T.push(tab(`Subjuntivo — aoristo${g}`, sRows));
  const m0 = (f?: string) => (f ? nVogais(junta(prevs, f)) - nVogais(f) : 0);
  if (v.perf || v.perfMp || v.perfMpForms)
    T.push(
      tab(`Perfeito do indicativo${g}`, [
        ...(v.perf ? [['ativo', ...perfeitoAtivo(J(v.perf), R, m0(v.perf))]] : []),
        ...(v.perfMpForms ? [['médio-passivo', ...v.perfMpForms.map(J)]] : v.perfMp ? [['médio-passivo', ...perfeitoMp(J(v.perfMp), R, m0(v.perfMp))]] : []),
      ]),
    );
  const iRows: string[][] = [];
  if (v.presImp) iRows.push(['pres. ativo', ...v.presImp.map(imp)]);
  if (v.presImpMp) iRows.push(['pres. m/p', ...v.presImpMp.map(imp)]);
  if (a1) iRows.push(['aor. ativo (1º)', ...a1.imp]);
  if (v.aorImp) iRows.push([a1 ? 'aor. ativo (2º)' : 'aor. ativo', ...v.aorImp.map((f, i) => (i === 0 && raiz === 'ἵστημι' ? `${imp(f)} / ${prevs.length ? penultima(R, junta(prevs, 'στα'), true) : 'στά'}` : imp(f)))]);
  if (pass) iRows.push(['aor. passivo', ...pass.imp]);
  if (iRows.length) T.push({ caption: 'Imperativo (2ª/3ª sg · 2ª/3ª pl)', head: ['', '2ª sg', '3ª sg', '2ª pl', '3ª pl'], rows: iRows, wordClass: 'verb' } as MorphTable);
  const inf = (x?: string) => (x ? J(x) : '—');
  T.push({
    caption: 'Infinitivos',
    head: ['tempo', 'ativo', 'médio', 'passivo'],
    rows: [
      ['presente', inf(v.presInf?.[0]), inf(v.presInf?.[1]), inf(v.presInf?.[1])],
      ...(f1 ? [['futuro', futInf(f1), v.futMed ? futInf(J(v.futMed)) : '—', pass ? futInf(pass.fut) : '—']] : []),
      ...(aRows.length ? [['aoristo', [a1?.inf, v.aorInf?.[0] && J(v.aorInf[0])].filter(Boolean).join(' / ') || '—', v.aorInf?.[1] ? J(v.aorInf[1]) : a2m ? a2m.inf : '—', pass?.inf ?? '—']] : []),
      ...(v.perf ? [['perfeito', [semAcento(J(v.perf)).slice(0, -1) + 'έναι', ...(v.perfInf ?? []).map(J)].join(' / '), v.perfMp ? perfMpInf(J(v.perfMp), R) : '—', v.perfMp ? perfMpInf(J(v.perfMp), R) : '—']] : []),
    ],
    wordClass: 'verb',
  } as MorphTable);
  T.push({
    caption: 'Particípios (nom. sg. masc.)',
    head: ['tempo', 'ativo (m)', 'médio (m)', 'passivo (m)'],
    rows: [
      ['presente', inf(v.presPart?.[0]), inf(v.presPart?.[1]), '—'],
      ...(f1 ? [['futuro', futPart(f1), '—', '—']] : []),
      ...(aRows.length ? [['aoristo', [a1?.part, v.aorPart?.[0] && J(v.aorPart[0])].filter(Boolean).join(' / ') || '—', v.aorPart?.[1] ? J(v.aorPart[1]) : a2m ? a2m.part : '—', pass?.part ?? '—']] : []),
      ...(v.perf || v.perfMp
        ? [['perfeito', v.perf ? [semAcento(J(v.perf)).slice(0, -1) + 'ώς', ...(v.perfPart ?? []).map(J)].join(' / ') : '—', v.perfMp ? semAcento(J(v.perfMp)).slice(0, -3) + 'μένος' : '—', '—']]
        : []),
    ],
    wordClass: 'verb',
  } as MorphTable);
  return {
    tables: T.map((t) => ({ ...t, rows: t.rows.map((r) => r.map((c) => nfc(c))) })),
    notes: [...NOTA_COMPOSTO(prevs, raiz), ...(v.nota ? [v.nota] : [])],
    kind: 'verb-irregular',
  };
}

/** Aplica `f` antes do ν móvel: ἔδωκε(ν) → f(ἔδωκε)(ν). */
function comNu(s: string, f: (x: string) => string): string {
  const m = /^(.*)\(ν\)$/.exec(s);
  return m ? `${f(m[1])}(ν)` : f(s);
}

function perfeitoAtivo(p1: string, R: Recessivo, m: number): string[] {
  const s = semAcento(p1).slice(0, -1);
  return [R(`${s}α`, m), R(`${s}ας`, m), `${R(`${s}ε`, m)}(ν)`, R(`${s}αμεν`, m), R(`${s}ατε`, m), `${R(`${s}ασι`, m)}(ν)`];
}

interface FormasAor {
  ind: string[];
  subj: string[];
  imp: string[];
  inf: string;
  part: string;
  opt: string[];
}

const optativo = (R: Recessivo, t: string, v: string) => [R(`${t}${v}μι`), R(`${t}${v}ς`), R(`${t}${v}ς`).slice(0, -1), R(`${t}${v}μεν`), R(`${t}${v}τε`), R(`${t}${v}εν`)];

function aoristoSigmatico(aug: string, tema: string, R: Recessivo, m: number, medio = false): FormasAor {
  const t = semAcento(tema);
  const vogalIU = /[^αεοη][ιυ][λρνσ]?$/.test(nu(t));
  if (medio) {
    const a = semAcento(aug).slice(0, -4);
    return {
      ind: ['αμην', 'ω', 'ατο', 'αμεθα', 'ασθε', 'αντο'].map((e) => R(a + e, m)),
      subj: [R(`${t}ωμαι`), R(`${t}ῃ`), R(`${t}ηται`), R(`${t}ωμεθα`), R(`${t}ησθε`), R(`${t}ωνται`)],
      imp: [penultima(R, `${t}αι`, false, vogalIU), R(`${t}ασθω`), R(`${t}ασθε`), R(`${t}ασθωσαν`)],
      inf: R(`${t}ασθαι`),
      part: R(`${t}αμενος`),
      opt: [R(`${t}αιμην`), R(`${t}αιο`), R(`${t}αιτο`), R(`${t}αιμεθα`), R(`${t}αισθε`), R(`${t}αιντο`)],
    };
  }
  const a = semAcento(aug).slice(0, -1);
  return {
    ind: [R(`${a}α`, m), R(`${a}ας`, m), `${R(`${a}ε`, m)}(ν)`, R(`${a}αμεν`, m), R(`${a}ατε`, m), R(`${a}αν`, m)],
    subj: [R(`${t}ω`), R(`${t}ῃς`), R(`${t}ῃ`), R(`${t}ωμεν`), R(`${t}ητε`), `${R(`${t}ωσι`)}(ν)`],
    imp: [R(`${t}ον`), R(`${t}ατω`), R(`${t}ατε`), `${R(`${t}ατωσαν`)}`],
    inf: penultima(R, `${t}αι`, false, vogalIU),
    part: agudoPenultima(R, t, 'ας'),
    opt: optativo(R, t, 'αι'),
  };
}

function aoristoSegundo(aug: string, tema: string, R: Recessivo, m: number, medio = false, oxImp = false): FormasAor {
  const t = semAcento(tema);
  if (medio) {
    const a = semAcento(aug).slice(0, -4);
    return {
      ind: ['ομην', 'ου', 'ετο', 'ομεθα', 'εσθε', 'οντο'].map((e) => R(a + e, m)),
      subj: [R(`${t}ωμαι`), R(`${t}ῃ`), R(`${t}ηται`), R(`${t}ωμεθα`), R(`${t}ησθε`), R(`${t}ωνται`)],
      imp: [`${t}οῦ`, `${t}έσθω`, R(`${t}εσθε`), `${t}έσθωσαν`],
      inf: `${t}έσθαι`,
      part: `${t}όμενος`,
      opt: [R(`${t}οιμην`), R(`${t}οιο`), R(`${t}οιτο`), R(`${t}οιμεθα`), R(`${t}οισθε`), R(`${t}οιντο`)],
    };
  }
  const a = semAcento(aug).slice(0, -2);
  return {
    ind: [R(`${a}ον`, m), R(`${a}ες`, m), `${R(`${a}ε`, m)}(ν)`, R(`${a}ομεν`, m), R(`${a}ετε`, m), `${R(`${a}ον`, m)} / ${R(`${a}αν`, m)}`],
    subj: [R(`${t}ω`), R(`${t}ῃς`), R(`${t}ῃ`), R(`${t}ωμεν`), R(`${t}ητε`), `${R(`${t}ωσι`)}(ν)`],
    imp: [oxImp ? `${t}έ` : R(`${t}ε`), `${t}έτω`, R(`${t}ετε`), `${t}έτωσαν / ${t}όντων`],
    inf: `${t}εῖν`,
    part: `${t}ών`,
    opt: optativo(R, t, 'οι'),
  };
}

/** Aoristo radical: ἔβην (βῶ, βῆθι, βῆναι, βάς), ἔγνων (γνῶ, γνῶθι, γνῶναι, γνούς). */
function aoristoRadical(raiz: string, prevs: number[], R: Recessivo, aug: (f: string) => string): FormasAor {
  const J = (f: string) => junta(prevs, f);
  const cj = (f: string) => (prevs.length ? R(J(f)) : f);
  if (raiz === 'γινώσκω')
    return {
      ind: ['ἔγνων', 'ἔγνως', 'ἔγνω', 'ἔγνωμεν', 'ἔγνωτε', 'ἔγνωσαν'].map(aug),
      subj: ['γνῶ', 'γνῷς', 'γνῷ', 'γνῶμεν', 'γνῶτε', 'γνῶσι(ν)'].map(J),
      imp: [cj('γνῶθι'), cj('γνώτω'), cj('γνῶτε'), cj('γνώτωσαν')],
      inf: J('γνῶναι'),
      part: J('γνούς'),
      opt: ['γνοίην', 'γνοίης', 'γνοίη', 'γνοῖμεν', 'γνοῖτε', 'γνοῖεν'].map(J),
    };
  return {
    ind: ['ἔβην', 'ἔβης', 'ἔβη', 'ἔβημεν', 'ἔβητε', 'ἔβησαν'].map(aug),
    subj: ['βῶ', 'βῇς', 'βῇ', 'βῶμεν', 'βῆτε', 'βῶσι(ν)'].map(J),
    imp: [prevs.length ? `${cj('βῆθι')} / ${penultima(R, J('βα'), true)}` : 'βῆθι', prevs.length ? `${cj('βήτω')} / ${R(J('βατω'))}` : 'βήτω', prevs.length ? `${cj('βῆτε')} / ${R(J('βατε'))}` : 'βῆτε', cj('βήτωσαν')],
    inf: J('βῆναι'),
    part: J('βάς'),
    opt: ['βαίην', 'βαίης', 'βαίη', 'βαῖμεν', 'βαῖτε', 'βαῖεν'].map(J),
  };
}

const IMP_OXITONO = new Set(['ἔρχομαι', 'λέγω', 'ὁράω', 'εὑρίσκω', 'λαμβάνω']);
/** Aoristos em que o NT mistura as terminações do 1º aoristo (εἶπα, ἦλθα). */
const AOR1_EXTRA: Record<string, [string, string]> = { ἁμαρτάνω: ['ἡμάρτησα', 'ἁμαρτησ'], λείπω: ['ἔλειψα', 'λειψ'], λέγω: ['εἶπα', 'εἰπ'], ἔρχομαι: ['ἦλθα', 'ἐλθ'] };
/** Segundo aoristo passivo e aumentos alternativos que o texto usa ao lado do principal. */
const PASS_EXTRA: Record<string, Array<[string, string]>> = {
  ἀνοίγω: [['ἠνοίγην', 'ἀνοιγ'], ['ἀνεῴχθην', 'ἀνεῳχθ'], ['ἠνεῴχθην', 'ἠνεῳχθ']],
};
/** Ativos supletivos sem voz média no aoristo. */
const SEM_MEDIO = new Set(['ἔρχομαι', 'λέγω']);

/**
 * Verbo em -ω/-ομαι com partes principais conhecidas (ou líquido pela regra).
 * `presente` são as tabelas do motor comum: dele só ficam as do tema do presente.
 */
export function verboPorTemas(lemma: string, presente: MorphTable[], R: Recessivo, aumenta: (s: string) => string): VerboPorTemas | null {
  const sep = separa(lemma);
  let raiz = sep?.raiz ?? lemma;
  let prevs = sep?.prevs ?? [];
  let t: Temas | null = sep && TEMAS[sep.raiz] ? TEMAS[sep.raiz] : null;
  let augOk = true;
  if (!t) {
    const liq = temasLiquidos(lemma);
    if (!liq) return null;
    raiz = lemma;
    prevs = [];
    augOk = false;
    const augT = aumenta(liq.aorTema!);
    t = { ...liq, aor: `${augT}${liq.aor}`, aorPass: `${aumenta(liq.passTema!)}ην` };
  }
  const dep = /μαι$/.test(lemma);
  const J = (f: string) => junta(prevs, f);
  const mAug = (f: string) => (prevs.length ? nVogais(J(f)) - nVogais(f) : augOk ? 0 : 0);
  const aug = (f: string) => comNu(f, (x) => R(J(x), mAug(x)));
  const T: MorphTable[] = [];

  // Presente e imperfeito
  for (const p of presente) {
    if (/^(Presente|Subjuntivo — presente|Optativo — presente)/.test(p.caption)) T.push({ ...p, wordClass: 'verb' } as MorphTable);
    else if (p.caption.startsWith('Imperfeito')) {
      if (!t.impf) T.push({ ...p, wordClass: 'verb' } as MorphTable);
      else {
        const i1 = J(t.impf);
        const m = mAug(t.impf);
        if (/όμην$/.test(nfc(t.impf).replace(/ό/g, 'ό'))) {
          const s = semAcento(i1).slice(0, -4);
          T.push(tab(p.caption, [['médio-passivo', ...['ομην', 'ου', 'ετο', 'ομεθα', 'εσθε', 'οντο'].map((e) => R(s + e, m))]]));
        } else if (/ων$/.test(semAcento(t.impf))) {
          // Contrato: ἑώρων, ἑώρας, ἑώρα, ἑωρῶμεν.
          const s = semAcento(i1).slice(0, -2);
          T.push(tab(p.caption, [['ativo', R(`${s}ων`, m), R(`${s}ως`, m).slice(0, -2) + 'ας', R(`${s}ω`, m).slice(0, -1) + 'α', `${s}ῶμεν`, `${s}ᾶτε`, R(`${s}ων`, m)]]));
        } else {
          const s = semAcento(i1).slice(0, -2);
          T.push(tab(p.caption, [['ativo', R(`${s}ον`, m), R(`${s}ες`, m), `${R(`${s}ε`, m)}(ν)`, R(`${s}ομεν`, m), R(`${s}ετε`, m), R(`${s}ον`, m)], ...p.rows.filter((r) => r[0] === 'médio-passivo')]));
        }
      }
    }
  }
  const nome = ` — ${lemma}`;
  const passExtra = (PASS_EXTRA[raiz] ?? []).map(([a, th], i) => ({ rot: `passivo (${i + 2})`, soInd: i > 0, ...linhasPassivo(J(a), J(th), R, mAug(a)) }));
  const pass = t.aorPass && t.passTema ? linhasPassivo(J(t.aorPass), J(t.passTema), R, mAug(t.aorPass)) : null;
  // Futuro
  if (t.fut) {
    const f1 = J(t.fut);
    const depFut = /μαι$/.test(f1);
    const med = depFut || dep ? '' : /ῶ$/.test(f1) ? `${semAcento(f1).slice(0, -1)}οῦμαι` : `${f1.slice(0, -1)}ομαι`;
    T.push(
      tab(`Futuro do indicativo${nome}`, [
        [depFut ? 'médio' : 'ativo', ...futuro(f1)],
        ...(med ? [['médio', ...futuro(med)]] : []),
        ...(pass && pass.fut !== f1 ? [['passivo', ...futuro(pass.fut)]] : []),
        ...passExtra.filter((x) => !x.soInd).map((x) => [x.rot, ...futuro(x.fut)]),
      ]),
    );
  }
  // Aoristo
  let ativo: FormasAor | null = null;
  let medio: FormasAor | null = null;
  let extra: FormasAor | null = null;
  if (t.aor && t.aorTema) {
    const a = J(t.aor);
    const th = J(t.aorTema);
    const m = mAug(t.aor);
    const ab = semAcento(t.aor);
    if (raiz === 'βαίνω' || raiz === 'γινώσκω') ativo = aoristoRadical(raiz, prevs, R, aug);
    else if (/αμην$/.test(ab)) medio = aoristoSigmatico(a, th, R, m, true);
    else if (/ομην$/.test(ab)) medio = aoristoSegundo(a, th, R, m, true);
    else if (/ον$/.test(ab)) {
      ativo = aoristoSegundo(a, th, R, m, false, IMP_OXITONO.has(raiz) && !prevs.length);
      medio = aoristoSegundo(`${semAcento(a).slice(0, -2)}ομην`, th, R, m, true);
      if (raiz === 'ἔχω') {
        ativo.imp = [R(J('σχες')), J('σχέτω'), R(J('σχετε')), J('σχέτωσαν')];
        ativo.subj = ['σχῶ', 'σχῇς', 'σχῇ', 'σχῶμεν', 'σχῆτε', 'σχῶσι(ν)'].map(J);
      }
    } else {
      ativo = aoristoSigmatico(a, th, R, m);
      medio = aoristoSigmatico(`${semAcento(a).slice(0, -1)}αμην`, th, R, m, true);
      if (raiz === 'φέρω') {
        ativo.inf = `${J('ἐνεγκ')}εῖν / ${J('ἐνέγκαι')}`;
        ativo.imp = [prevs.length ? `${R(`${J('ἐνεγκ')}ε`)} / ${R(`${J('ἐνεγκ')}ον`)}` : 'ἔνεγκε / ἔνεγκον', ...ativo.imp.slice(1)];
      }
      if (raiz === 'χέω') ativo.inf = J('χέαι');
    }
    if (SEM_MEDIO.has(raiz)) medio = null;
    if (AOR1_EXTRA[raiz]) extra = aoristoSigmatico(J(AOR1_EXTRA[raiz][0]), J(AOR1_EXTRA[raiz][1]), R, mAug(AOR1_EXTRA[raiz][0]));
    // ἐλθ- tem infinitivo e particípio só do 2º aoristo; o α fica no indicativo e no imperativo.
    if (extra && raiz === 'ἔρχομαι') extra = { ...extra, inf: '', part: '', imp: ['—', ...extra.imp.slice(1)] };
  }
  // Voz média do aoristo só onde o verbo a usa: nos ativos supletivos ela não existe no texto, mas a forma é regular.
  const linhas = (k: 'ind' | 'subj' | 'opt') => [
    ...(ativo ? [['ativo', ...ativo[k]]] : []),
    ...(extra && (k === 'ind' || !['ἔρχομαι', 'λέγω'].includes(raiz)) ? [['ativo (1º)', ...extra[k]]] : []),
    ...(medio ? [['médio', ...medio[k]]] : []),
    ...(pass && k !== 'opt' ? [['passivo', ...pass[k]]] : []),
    ...(k !== 'opt' ? passExtra.filter((x) => k === 'ind' || !x.soInd).map((x) => [x.rot, ...x[k]]) : []),
  ];
  if (ativo || medio || pass) {
    T.push(tab(`Aoristo do indicativo${nome}`, linhas('ind')));
    T.push(tab(`Subjuntivo — aoristo${nome}`, linhas('subj')));
    if (ativo || medio) T.push(tab(`Optativo — aoristo${nome}`, linhas('opt')));
  }
  // Perfeito
  const p1 = t.perf ? J(t.perf) : '';
  const pm = t.perfMp ? J(t.perfMp) : '';
  if (p1 || pm)
    T.push(
      tab(`Perfeito do indicativo${nome}`, [
        ...(p1 ? [['ativo', ...perfeitoAtivo(p1, R, mAug(t.perf!))]] : []),
        ...(pm ? [['médio-passivo', ...perfeitoMp(pm, R, mAug(t.perfMp!))]] : []),
      ]),
    );
  if (p1) {
    // Mais-que-perfeito: o tema do perfeito com -ειν (ᾔδειν, ἐληλύθειν, ἐπεποίθειν).
    const s = semAcento(p1).slice(0, -1);
    T.push(tab(`Mais-que-perfeito do indicativo${nome}`, [['ativo', ...['ειν', 'εις', 'εις', 'ειμεν', 'ειτε', 'εισαν'].map((e, i) => (i === 2 ? R(s + e).slice(0, -1) : R(s + e)))]], 'No NT o aumento costuma faltar (πεπιστεύκεισαν, ἐληλύθει).'));
  }
  // Imperativo
  const pImp = presente.find((x) => x.caption.startsWith('Imperativo'));
  if (pImp) {
    const rows = pImp.rows.filter((r) => (dep ? r[0] === 'pres. m/p' : /^pres/.test(r[0])));
    if (ativo) rows.push(['aor. ativo', ...ativo.imp]);
    if (extra) rows.push(['aor. ativo (1º)', ...extra.imp]);
    if (medio) rows.push(['aor. médio', ...medio.imp]);
    if (pass) rows.push(['aor. passivo', ...pass.imp]);
    T.push({ ...pImp, rows, wordClass: 'verb' } as MorphTable);
  }
  const linhaDe = (cap: string) => presente.find((x) => x.caption.startsWith(cap))?.rows[0] ?? [];
  const pi = linhaDe('Infinitivos');
  const pp = linhaDe('Particípios');
  const f1 = t.fut ? J(t.fut) : '';
  T.push({
    caption: 'Infinitivos',
    head: ['tempo', 'ativo', 'médio', 'passivo'],
    rows: [
      ['presente', dep ? '—' : pi[1] ?? '—', pi[2] ?? '—', pi[2] ?? '—'],
      ...(f1 ? [['futuro', /μαι$/.test(f1) ? '—' : futInf(f1), /μαι$/.test(f1) ? futInf(f1) : '—', pass ? futInf(pass.fut) : '—']] : []),
      ...(ativo || medio || pass ? [['aoristo', [ativo?.inf, extra?.inf].filter(Boolean).join(' / ') || '—', medio?.inf ?? '—', [pass?.inf, ...passExtra.map((x) => (x.soInd ? '' : x.inf))].filter(Boolean).join(' / ') || '—']] : []),
      ...(p1 || pm ? [['perfeito', p1 ? `${semAcento(p1).slice(0, -1)}έναι` : '—', pm ? perfMpInf(pm, R) : '—', pm ? perfMpInf(pm, R) : '—']] : []),
    ],
    wordClass: 'verb',
  } as MorphTable);
  T.push({
    caption: 'Particípios (nom. sg. masc.)',
    head: ['tempo', 'ativo (m)', 'médio (m)', 'passivo (m)'],
    rows: [
      ['presente', dep ? '—' : pp[1] ?? '—', pp[2] ?? '—', pp[2] ?? '—'],
      ...(f1 ? [['futuro', /μαι$/.test(f1) ? '—' : futPart(f1), /μαι$/.test(f1) ? futPart(f1) : '—', '—']] : []),
      ...(ativo || medio || pass ? [['aoristo', [ativo?.part, extra?.part].filter(Boolean).join(' / ') || '—', medio?.part ?? '—', pass?.part ?? '—']] : []),
      ...(p1 || pm ? [['perfeito', p1 ? `${semAcento(p1).slice(0, -1)}ώς` : '—', pm ? `${semAcento(pm).slice(0, -3)}μένος` : '—', pm ? `${semAcento(pm).slice(0, -3)}μένος` : '—']] : []),
    ],
    wordClass: 'verb',
  } as MorphTable);
  return {
    tables: T.map((x) => ({ ...x, rows: x.rows.map((r) => r.map((c) => nfc(c))) })),
    notes: augOk ? NOTA_COMPOSTO(prevs, raiz) : ['Verbo de tema em líquida (λ, μ, ν, ρ): o futuro contrai (-ῶ, -εῖς) e o aoristo não leva σ.'],
    kind: null,
  };
}

/** Tema dos tempos fora do presente quando o presente o esconde: κηρύσσω → κηρυγ-, διδάσκω → διδαχ-. */
export function temaVerbal(stem: string): string {
  if (/[^σ]σσ$|ττ$/.test(nu(stem))) return `${stem.slice(0, -2)}γ`;
  if (/πτ$/.test(nu(stem))) return `${stem.slice(0, -2)}π`;
  if (/(κρα|στενα|στηρι|αλαλα|παι|εμπαι|σταλα|στιζ|βασταζx)ζ$/.test(nu(stem))) return `${stem.slice(0, -1)}γ`;
  return stem;
}
