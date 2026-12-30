/**
 * Glossário dos termos gramaticais (português → en, es, id) para montar a
 * tradução de legendas e rótulos que não têm frase própria nas tabelas de
 * tradução. Só o texto estrutural passa por aqui; as formas nunca.
 */
import NOTAS_JSON from '../../tabelas/comum/notas.json';
import MODELOS_JSON from '../../tabelas/comum/notas-modelos.json';
import TERMOS_JSON from '../../tabelas/comum/termos.json';

const IDIOMAS = { en: 0, es: 1, id: 2 } as const;
type Idioma = keyof typeof IDIOMAS;
export const temGlossario = (lang: string): lang is Idioma => lang in IDIOMAS;

const TERMOS = new Map(Object.entries(TERMOS_JSON as unknown as Record<string, string[]>));
const NOTAS = new Map(Object.entries(NOTAS_JSON as unknown as Record<string, string[]>));
/** Nota comum já traduzida, pela frase inteira. */
export const traduzNota = (s: string, lang: Idioma): string | undefined => NOTAS.get(s)?.[IDIOMAS[lang]] ?? notaComVariavel(s, lang) ?? notaPorFrases(s, lang);

const LETRA = 'A-Za-zÀ-ÿªº';
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let regra: RegExp | null = null;
/** Termo mais longo primeiro: “presente do indicativo” vence “presente”. */
function regraDosTermos(): RegExp {
  regra ??= new RegExp(
    `(?<![${LETRA}\\d-])(?:${[...TERMOS.keys()].sort((a, b) => b.length - a.length).map(escapa).join('|')})(?![${LETRA}])`,
    'gi',
  );
  regra.lastIndex = 0;
  return regra;
}

const LIGACAO: Record<Idioma, Record<string, string>> = {
  en: { e: 'and', ou: 'or', em: 'in', com: 'with', sem: 'without', de: 'of' },
  es: { e: 'y', ou: 'o', em: 'en', com: 'con', sem: 'sin', de: 'de' },
  id: { e: 'dan', ou: 'atau', em: 'pada', com: 'dengan', sem: 'tanpa', de: 'dari' },
};

/**
 * Traduz os termos conhecidos de `s`. Com `estrito`, devolve null se sobrar
 * palavra em português: rótulo pela metade é pior que rótulo inteiro.
 */
export function traduzTermos(s: string, lang: Idioma, estrito: boolean): string | null {
  const partes: string[] = [];
  let achou = false;
  let pos = 0;
  let resto = '';
  const solto = (t: string) => {
    const liga = LIGACAO[lang];
    const out = t.replace(new RegExp(`(?<![${LETRA}\\d-])(e|ou|em|com|sem|de)(?![${LETRA}-])(?=\\s)`, 'g'), (m) => liga[m]);
    resto += t.replace(new RegExp(`(?<![${LETRA}\\d-])(e|ou|em|com|sem|de)(?![${LETRA}-])(?=\\s)`, 'g'), '');
    return out;
  };
  for (const m of s.matchAll(regraDosTermos())) {
    const alvo = TERMOS.get(m[0].toLowerCase())?.[IDIOMAS[lang]];
    if (alvo === undefined) continue;
    achou = true;
    partes.push(solto(s.slice(pos, m.index)));
    const maiuscula = /^[A-ZÀ-Ý][a-zà-ÿ-]/.test(m[0]);
    partes.push(maiuscula ? alvo[0].toUpperCase() + alvo.slice(1) : alvo);
    pos = m.index + m[0].length;
  }
  partes.push(solto(s.slice(pos)));
  if (!achou) return null;
  if (estrito && new RegExp(`[a-zà-ÿ]{2,}|(?<![${LETRA}-])[éoaà](?![${LETRA}-])`, 'i').test(resto.replace(/-[^\s)]+|[^\s(]+-/g, ''))) return null;
  return partes.join('');
}

/** Notas com uma parte que muda (os binyanim do verbo, a classe da raiz). */
const COM_VARIAVEL: { re: RegExp; em: Record<Idioma, string> }[] = [
  {
    re: /^Na Bíblia este verbo aparece em: (.+?)\. Os (?:outros|demais) binyanim abaixo só mostram o modelo e não ocorrem no texto\.$/,
    em: {
      en: 'In the Bible this verb appears in: $1. The other binyanim below only show the model and do not occur in the text.',
      es: 'En la Biblia este verbo aparece en: $1. Los demás binyanim de abajo solo muestran el modelo y no aparecen en el texto.',
      id: 'Dalam Alkitab verba ini muncul dalam: $1. Binyanim lain di bawah hanya menunjukkan pola dan tidak muncul dalam teks.',
    },
  },
  {
    re: /^Raiz (.+?): as formas que ocorrem na Bíblia estão como no texto; as demais seguem o modelo regular, que essa classe às vezes altera\. Confira o Wiktionary\.$/,
    em: {
      en: 'Root $1: forms that occur in the Bible are as in the text; the others follow the regular model, which this class sometimes changes. Check Wiktionary.',
      es: 'Raíz $1: las formas que aparecen en la Biblia están como en el texto; las demás siguen el modelo regular, que esta clase a veces altera. Consulta el Wikcionario.',
      id: 'Akar $1: bentuk yang muncul dalam Alkitab sama seperti di teks; yang lain mengikuti pola teratur, yang kadang diubah kelas ini. Periksa Wiktionary.',
    },
  },
  {
    re: /^Palavra invariável — classe identificada pelo verbete: (.+)\.$/,
    em: {
      en: 'Invariable word: class identified by the dictionary entry ($1).',
      es: 'Palabra invariable: clase identificada por la entrada del diccionario ($1).',
      id: 'Kata tak berubah: kelas dikenali dari entri kamus ($1).',
    },
  },
];

function notaComVariavel(s: string, lang: Idioma): string | undefined {
  const caso = COM_VARIAVEL.find((c) => c.re.test(s));
  return caso && s.replace(caso.re, caso.em[lang].replace('$1', (caso.re.exec(s)?.[1] ?? '').replace(/^oca\b/, { en: 'hollow', es: 'hueca', id: 'berongga' }[lang])));
}

/**
 * Frases com lacunas (“Contração: {1} = {2} + {3}.”). As lacunas são sempre
 * formas da língua estudada e passam sem mudança.
 */
type Modelo = { re: RegExp; lacunas: string[]; literal: number; em: string[] };
let modelos: { exatos: Map<string, string[]>; porInicio: Map<string, Modelo[]> } | null = null;
const inicioDe = (s: string) => /^[^\s{]+(?=\s)/.exec(s)?.[0] ?? '';

function indiceDeModelos() {
  if (modelos) return modelos;
  const exatos = new Map<string, string[]>();
  const porInicio = new Map<string, Modelo[]>();
  for (const [pt, em] of Object.entries(MODELOS_JSON as unknown as Record<string, string[]>)) {
    const lacunas = pt.match(/\{\d+\}/g);
    if (!lacunas) {
      exatos.set(pt, em);
      continue;
    }
    const partes = pt.split(/\{\d+\}/);
    const modelo = { re: new RegExp(`^${partes.map(escapa).join('(.+?)')}$`), lacunas, literal: partes.join('').length, em };
    const inicio = inicioDe(pt);
    porInicio.set(inicio, [...(porInicio.get(inicio) ?? []), modelo]);
  }
  // O modelo com mais texto próprio é o mais específico.
  for (const lista of porInicio.values()) lista.sort((a, b) => b.literal - a.literal);
  modelos = { exatos, porInicio };
  return modelos;
}

/** Lacuna com explicação em português dentro: o modelo não serve para esta frase. */
const PORTUGUES = new RegExp(
  `(?<![${LETRA}-])(?:não|são|é|com|sem|uma?|dos?|das?|pel[oa]s?|também|antes|depois|verbo|palavra|substantivo|adjetivo|pronome|preposição|artigo|plural|tema|raiz|forma|desinência)(?![${LETRA}-])`,
  'i',
);

function traduzFrase(frase: string, lang: Idioma): string | undefined {
  const { exatos, porInicio } = indiceDeModelos();
  const pronta = (NOTAS.get(frase) ?? exatos.get(frase))?.[IDIOMAS[lang]] ?? notaComVariavel(frase, lang);
  if (pronta) return pronta;
  const inicio = inicioDe(frase);
  for (const m of [...(porInicio.get(inicio) ?? []), ...(inicio ? (porInicio.get('') ?? []) : [])]) {
    const achado = m.re.exec(frase);
    if (!achado) continue;
    const valores = achado.slice(1);
    if (valores.some((v) => /[.!?]\s+\S/.test(v) || (/\s/.test(v.trim()) && PORTUGUES.test(v)))) continue;
    return m.em[IDIOMAS[lang]].replace(/\{(\d+)\}/g, (tudo) => valores[m.lacunas.indexOf(tudo)] ?? tudo);
  }
  return undefined;
}

/** Traduz a nota frase por frase; se faltar uma, a nota inteira fica em português. */
function notaPorFrases(s: string, lang: Idioma): string | undefined {
  const inteira = traduzFrase(s, lang);
  if (inteira) return inteira;
  const frases = s.split(/(?<=[.!?)])\s+(?=[A-ZÀ-Ý“(])/);
  if (frases.length < 2) return undefined;
  const prontas = frases.map((f) => traduzFrase(f, lang));
  return prontas.every((f) => f !== undefined) ? prontas.join(' ') : undefined;
}
