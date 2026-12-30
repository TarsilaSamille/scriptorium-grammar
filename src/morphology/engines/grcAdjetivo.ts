// Adjetivos gregos fora do tipo 2-1-2 em -ος: πολύς e μέγας, contratos (χρυσοῦς),
// -ύς/-εῖα/-ύ (βαθύς), -ής/-ές (ἀληθής), -ων/-ον (ἄφρων) e comparativos (μείζων).

import IRREGULARES_JSON from '../../../tabelas/grc/adjetivos-irregulares.json';
import type { MorphTable } from '../morph-common';
import { semProto } from '../semProto';

interface AdjIrregular {
  glosa: string;
  fem: string;
  neu: string;
  rows: string[][];
  comp?: string;
  sup?: string;
}
const IRREGULARES = semProto(IRREGULARES_JSON) as unknown as Record<string, AdjIrregular>;

const HEAD = ['', 'masc sg', 'fem sg', 'neutro sg', 'masc pl', 'fem pl', 'neutro pl'];
const nfc = (s: string) => s.normalize('NFC');
const semAcento = (s: string) => nfc(s.normalize('NFD').replace(/[\u0300\u0301\u0342]/g, ''));
const COMPARATIVOS = /^(μειζ|πλει|κρεισσ|κρειττ|ελασσ|ελαττ|χειρ|ησσ|ηττ|βελτι)ων$/;
const nu = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function tabela(lemma: string, tipo: string, rows: string[][], note?: string): MorphTable {
  return { caption: `Adjetivo ${tipo} — ${lemma}`, section: 'Adjetivo', wordClass: 'adjective', head: HEAD, rows: rows.map((r) => r.map(nfc)), note } as MorphTable;
}

export interface AdjetivoGrego {
  tables: MorphTable[];
  stem: string;
  notes: string[];
}

export function adjetivoIrregular(lemmaRaw: string, R: (s: string, minSyl?: number) => string): AdjetivoGrego | null {
  const lemma = nfc(lemmaRaw);
  const irr = IRREGULARES[lemma];
  if (irr) {
    const tables = [tabela(`${lemma}, ${irr.fem}, ${irr.neu}`, 'irregular', irr.rows)];
    if (irr.comp) tables.push(...(adjetivoIrregular(irr.comp, R)?.tables ?? []));
    return {
      tables,
      stem: semAcento(irr.rows[1][1]).slice(0, -2),
      notes: [`Significado base: ${irr.glosa}.`, ...(irr.sup ? [`Comparativo ${irr.comp}, superlativo ${irr.sup}.`] : ['Contrato: -εος vira -οῦς.'])],
    };
  }
  const b = semAcento(lemma);
  const n = nu(lemma);
  const S = b.slice(0, -2);
  const oxitono = /\u0301[^αεηιοωυ]*$/.test(lemma.normalize('NFD'));
  if (/υς$/.test(n) && !/ους$/.test(n) && oxitono) {
    return {
      stem: `${S}υ-/${S}ε`,
      notes: ['Masculino e neutro na 3ª declinação, feminino na 1ª (-εῖα, -είας).'],
      tables: [
        tabela(`${lemma}, ${S}εῖα, ${S}ύ`, '3-1-3', [
          ['nominativo', lemma, `${S}εῖα`, `${S}ύ`, `${S}εῖς`, `${S}εῖαι`, `${S}έα`],
          ['genitivo', `${S}έως / ${S}έος`, `${S}είας`, `${S}έως / ${S}έος`, `${S}έων`, `${S}ειῶν`, `${S}έων`],
          ['dativo', `${S}εῖ`, `${S}είᾳ`, `${S}εῖ`, `${S}έσι(ν)`, `${S}είαις`, `${S}έσι(ν)`],
          ['acusativo', `${S}ύν`, `${S}εῖαν`, `${S}ύ`, `${S}εῖς`, `${S}είας`, `${S}έα`],
        ]),
      ],
    };
  }
  if (/ης$/.test(n)) {
    // Oxítonos (ἀληθής) e paroxítonos (πλήρης): o acento fica na sílaba do nominativo.
    const f = oxitono
      ? { ne: `${S}ές`, g: `${S}οῦς`, d: `${S}εῖ`, a: `${S}ῆ`, p: `${S}εῖς`, gp: `${S}ῶν`, dp: `${S}έσι(ν)`, np: `${S}ῆ` }
      : (() => {
          const T = R(`${S}ης`);
          const t = T.slice(0, -2);
          return { ne: R(`${S}ες`), g: `${t}ους`, d: `${t}ει`, a: `${t}η`, p: `${t}εις`, gp: `${t}ων`, dp: `${R(`${S}εσι`)}(ν)`, np: `${t}η` };
        })();
    const m = (x: string, neutro: string) => [x, x, neutro];
    return {
      stem: `${S}εσ`,
      notes: ['Adjetivo de duas terminações: masculino e feminino têm a mesma forma.'],
      tables: [
        tabela(`${lemma}, ${f.ne}`, 'de 2 terminações', [
          ['nominativo', ...m(lemma, f.ne), ...m(f.p, f.np)],
          ['genitivo', ...m(f.g, f.g), ...m(f.gp, f.gp)],
          ['dativo', ...m(f.d, f.d), ...m(f.dp, f.dp)],
          ['acusativo', ...m(f.a, f.ne), ...m(f.p, f.np)],
        ]),
      ],
    };
  }
  if (/ων$/.test(n) && !/(ντων|ῶν)$/.test(lemma) && (COMPARATIVOS.test(n) || /(φρων|μων)$/.test(n))) {
    const comp = COMPARATIVOS.test(n);
    const gp = R(`${S}ονων`);
    const c = (e: string) => R(`${S}ον${e}`);
    const curta = (curto: string, longo: string) => (comp ? `${longo} / ${curto}` : longo);
    // μείζονα/μείζω, πλείονες/πλείους: o comparativo tem também a forma contraída.
    const w = R(`${S}ω`);
    const u = R(`${S}ους`);
    const neu = R(`${S}ον`);
    return {
      stem: `${S}ον`,
      notes: comp ? ['Comparativo: tem formas contraídas ao lado das plenas (μείζονα / μείζω, πλείονες / πλείους).'] : ['Adjetivo de duas terminações, tema em -ον-.'],
      tables: [
        tabela(`${lemma}, ${neu}`, comp ? 'comparativo' : 'de 2 terminações', [
          ['nominativo', lemma, lemma, neu, curta(u, c('ες')), curta(u, c('ες')), curta(w, c('α'))],
          ['genitivo', c('ος'), c('ος'), c('ος'), gp, gp, gp],
          ['dativo', c('ι'), c('ι'), c('ι'), ...[0, 1, 2].map(() => `${R(`${S}οσι`)}(ν)`)],
          ['acusativo', curta(w, c('α')), curta(w, c('α')), neu, curta(u, R(`${S}ονες`).slice(0, -2) + 'ας'), curta(u, R(`${S}ονες`).slice(0, -2) + 'ας'), curta(w, c('α'))],
        ]),
      ],
    };
  }
  return null;
}
