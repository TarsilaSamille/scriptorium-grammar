import { table, type MorphTable } from '../morph-common';

/**
 * O que faltava na tabela do verbo latino: passiva do infectum, todas as pessoas
 * do perfectum com as formas contraídas (vocasti, audierunt) e os particípios
 * declinados. As partes principais vêm do motor; os irregulares trazem o próprio
 * infectum (ERR-154).
 */
type Seis = [string, string, string, string, string, string];

export interface VerboLatino {
  display: string;
  conj: 'c1' | 'c2' | 'c3' | 'c3io' | 'c4';
  /** Tema do presente sem a vogal: voc-, vid-, dic-, cap-, aud-. */
  tema: string;
  /** Infinitivo ativo, de onde sai o subjuntivo imperfeito. */
  inf: string;
  perf?: string;
  part?: string;
  depoente?: boolean;
  /** Infectum próprio de irregular (ferre, ire, velle…), já com o prefixo. */
  proprio?: Partial<Record<'presente' | 'imperfeito' | 'futuro' | 'subj. presente' | 'subj. imperfeito' | 'imperativo', string[]>>;
  /** Rótulo customizado para a tabela de infectum próprio (ex.: fieri semidepoente). */
  captionProprio?: string;
  /** Tema do particípio presente e do gerúndio (vocant-/vocand-), quando foge à regra. */
  nt?: { ns: string; nt: string };
  semPassiva?: boolean;
}

const PESSOAS = ['eu', 'tu', 'ele', 'nós', 'vós', 'eles'];
const HEAD = ['tempo', ...PESSOAS];
const SEC = 'Conjugação completa';
const com = (tema: string, fins: string): string[] => fins.split(' ').map((f) => tema + f);

function passiva(v: VerboLatino): Record<string, string[]> {
  const { conj, tema: t, inf } = v;
  const i = conj === 'c3io' || conj === 'c4' ? 'i' : '';
  const presente = {
    c1: 'or aris atur amur amini antur',
    c2: 'eor eris etur emur emini entur',
    c3: 'or eris itur imur imini untur',
    c3io: 'ior eris itur imur imini iuntur',
    c4: 'ior iris itur imur imini iuntur',
  }[conj];
  const ba = conj === 'c1' ? 'a' : `${i}e`;
  const longa = conj === 'c1' || conj === 'c2';
  const a = conj === 'c1' ? 'e' : conj === 'c2' ? 'ea' : `${i}a`;
  return {
    presente: com(t, presente),
    imperfeito: com(`${t}${ba}ba`, 'r ris tur mur mini ntur'),
    futuro: longa ? com(`${t}${ba}b`, 'or eris itur imur imini untur') : com(`${t}${i}`, 'ar eris etur emur emini entur'),
    'subj. presente': com(`${t}${a}`, 'r ris tur mur mini ntur'),
    'subj. imperfeito': com(inf, 'r ris tur mur mini ntur'),
  };
}

/** Perfeitos em -v-: vocavisti / vocasti, audiverunt / audierunt. */
function contraidas(perf: string, fins: string): string[] {
  const m = /^(.*)([aeio])v$/.exec(perf);
  return fins.split(' ').map((f) => {
    const cheia = perf + f;
    if (!m) return cheia;
    const base = m[1] + m[2];
    const curtas: string[] = [];
    if (/^i?s/.test(f)) curtas.push(base + f.replace(/^i/, ''));
    if (m[2] === 'i' && /^(i|e)/.test(f) && f !== 'i') curtas.push(base + f);
    if (m[2] !== 'i' && /^er/.test(f)) curtas.push(base + f.slice(1));
    return [cheia, ...new Set(curtas)].join(' / ');
  });
}

function declinar(us: string): string {
  const t = us.slice(0, -2);
  return [...new Set(['us', 'a', 'um', 'i', 'ae', 'o', 'am', 'os', 'as', 'orum', 'arum', 'is'].map((f) => t + f))].join(' / ');
}

export function tabelasCompletasLa(v: VerboLatino): MorphTable[] {
  const { display, conj, tema: t, perf } = v;
  const saida: MorphTable[] = [];
  const linhas = (o: Record<string, string[]>): string[][] => Object.entries(o).map(([k, f]) => [k, ...f]);
  if (v.proprio) saida.push(table(v.captionProprio ?? `Infectum (ativo) — ${display}`, HEAD, linhas(v.proprio as Record<string, string[]>), undefined, SEC));
  if (!v.semPassiva)
    saida.push(
      table(
        v.depoente ? `Infectum — ${display}` : `Infectum (passivo) — ${display}`,
        HEAD,
        linhas(passiva(v)),
        v.depoente ? 'Forma passiva, sentido ativo.' : 'Era chamado, será chamado, que seja chamado…',
        SEC,
      ),
    );
  if (perf)
    saida.push(
      table(
        `Perfectum (ativo) — ${display}`,
        HEAD,
        [
          ['perfeito', ...contraidas(perf, 'i isti it imus istis erunt')],
          ['m-q-perfeito', ...contraidas(perf, 'eram eras erat eramus eratis erant')],
          ['futuro exato', ...contraidas(perf, 'ero eris erit erimus eritis erint')],
          ['subj. perfeito', ...contraidas(perf, 'erim eris erit erimus eritis erint')],
          ['subj. m-q-perf.', ...contraidas(perf, 'issem isses isset issemus issetis issent')],
          ['inf. perfeito', ...contraidas(perf, 'isse'), '', '', '', '', ''],
        ],
        undefined,
        SEC,
      ),
    );
  const i = conj === 'c3io' || conj === 'c4' ? 'i' : '';
  const vogal = conj === 'c1' ? 'a' : `${i}e`;
  const ns = v.nt?.ns ?? `${t}${vogal}ns`;
  const nt = v.nt?.nt ?? `${t}${vogal}nt`;
  const nd = `${nt.slice(0, -1)}d`;
  const part: string[][] = [['part. presente', [ns, ...com(nt, 'is i em e es ia ium ibus')].join(' / ')]];
  if (v.part && v.part !== '—') {
    part.push(['part. perfeito', declinar(v.part)]);
    part.push(['part. futuro', declinar(v.part === 'mortuus' ? 'moriturus' : v.part.replace(/us$/, 'urus'))]);
    part.push(['supino', `${v.part.slice(0, -2)}um / ${v.part.slice(0, -2)}u`]);
  }
  if (v.proprio || v.depoente) part.push(['infinitivo', display]);
  part.push(['gerúndio', com(nd, 'i o um').join(' / ')]);
  if (!v.semPassiva) part.push(['gerundivo', declinar(`${nd}us`)]);
  saida.push(table(`Particípios declinados — ${display}`, ['categoria', 'formas'], part, 'Nominativo primeiro; depois os outros casos do singular e do plural.', SEC));
  return saida;
}

const S6 = (s: string): Seis => s.split('|') as Seis;

/** Infectum dos irregulares e de seus compostos (offerre, transire, abesse). */
export function irregularLa(base: string, pre: string, preTul: string, preLat: string): MorphTable[] {
  const display = pre + base;
  const p = (s: string): string[] => S6(s).map((f) => pre + f);
  const v = (o: Partial<VerboLatino>): MorphTable[] =>
    tabelasCompletasLa({ display, conj: 'c3', tema: '', inf: display, semPassiva: true, ...o } as VerboLatino);
  const sub = (tema: string): string[] => com(tema, 'm s t mus tis nt');
  switch (base) {
    case 'ferre': {
      const t = v({
        tema: `${pre}fer`, semPassiva: false, perf: `${preTul}tul`, part: `${preLat}latus`,
        proprio: { presente: p('fero|fers|fert|ferimus|fertis|ferunt'), imperfeito: sub(`${pre}fereba`), futuro: p('feram|feres|feret|feremus|feretis|ferent'), 'subj. presente': sub(`${pre}fera`), 'subj. imperfeito': sub(display) },
      });
      t[1].rows[0] = ['presente', ...p('feror|ferris|fertur|ferimur|ferimini|feruntur')];
      return t;
    }
    case 'ire':
      return v({
        perf: `${pre}iv`, part: `${pre}itus`, nt: { ns: `${pre}iens`, nt: `${pre}eunt` },
        proprio: { presente: p('eo|is|it|imus|itis|eunt'), imperfeito: sub(`${pre}iba`), futuro: p('ibo|ibis|ibit|ibimus|ibitis|ibunt'), 'subj. presente': sub(`${pre}ea`), 'subj. imperfeito': sub(display) },
      });
    case 'dare':
      return v({
        conj: 'c1', tema: `${pre}d`, semPassiva: false, perf: `${pre}ded`, part: `${pre}datus`,
        proprio: { 'subj. presente': sub(`${pre}de`), 'subj. imperfeito': sub(display) },
      });
    case 'velle':
    case 'nolle':
    case 'malle': {
      const r = base[0] === 'v' ? 'vol' : base[0] === 'n' ? 'nol' : 'mal';
      const e = base.slice(0, 1) + (r === 'mal' ? 'al' : r === 'nol' ? 'ol' : 'el');
      return v({
        perf: `${pre}${r}u`, nt: { ns: `${pre}${r}ens`, nt: `${pre}${r}ent` },
        proprio: { imperfeito: sub(`${pre}${r}eba`), futuro: com(`${pre}${r}`, 'am es et emus etis ent'), 'subj. presente': com(`${pre}${e}i`, 'm s t mus tis nt'), 'subj. imperfeito': sub(display) },
      });
    }
    case 'fieri': {
      const f = `${pre}factus`;
      const fi = `${pre}facti`;
      const inf = v({
        nt: { ns: `${pre}fiens`, nt: `${pre}fient` }, part: f,
        captionProprio: `Infectum e imperativo (semidepoente) — ${display}`,
        proprio: {
          presente: p('fio|fis|fit|fimus|fitis|fiunt'),
          imperfeito: sub(`${pre}fieba`),
          futuro: p('fiam|fies|fiet|fiemus|fietis|fient'),
          'subj. presente': sub(`${pre}fia`),
          'subj. imperfeito': sub(`${pre}fiere`),
          imperativo: ['—', `${pre}fi`, '—', '—', `${pre}fite`, '—'],
        },
      }).slice(0, 1);
      inf.push(
        table(
          `Perfectum composto (semidepoente) — ${display}`,
          HEAD,
          [
            ['perfeito', `${f} sum`, `${f} es`, `${f} est`, `${fi} sumus`, `${fi} estis`, `${fi} sunt`],
            ['m-q-perfeito', `${f} eram`, `${f} eras`, `${f} erat`, `${fi} eramus`, `${fi} eratis`, `${fi} erant`],
            ['futuro exato', `${f} ero`, `${f} eris`, `${f} erit`, `${fi} erimus`, `${fi} eritis`, `${fi} erunt`],
            ['subj. perfeito', `${f} sim`, `${f} sis`, `${f} sit`, `${fi} simus`, `${fi} sitis`, `${fi} sint`],
            ['subj. m-q-perf.', `${f} essem`, `${f} esses`, `${f} esset`, `${fi} essemus`, `${fi} essetis`, `${fi} essent`],
          ],
          'Semidepoente: infectum com forma ativa (fio, fis, fit) e perfectum composto (factus sum) com sentido de “tornar-se / ser feito”.',
          SEC,
        ),
      );
      return inf;
    }
    case 'esse':
    case 'posse': {
      const pos = base === 'posse';
      // prodesse: prod- diante de vogal (prodest), pro- diante de consoante (prosum).
      const pro = pre === 'prod';
      const x = (f: string): string =>
        pos ? (f.startsWith('s') ? `pos${f}` : `pot${f}`) : pro && f.startsWith('s') ? `pro${f}` : pre + f;
      return v({
        perf: pos ? `${pre}potu` : `${pro ? 'pro' : pre}fu`,
        proprio: {
          presente: S6('sum|es|est|sumus|estis|sunt').map(x), imperfeito: com(x('era'), 'm s t mus tis nt'), futuro: S6('ero|eris|erit|erimus|eritis|erunt').map(x),
          'subj. presente': com(x('si'), 'm s t mus tis nt'), 'subj. imperfeito': sub(display),
        },
      }).slice(0, 2);
    }
    default:
      return [];
  }
}
