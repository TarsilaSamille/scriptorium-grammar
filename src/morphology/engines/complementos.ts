import type { MorphTable } from '../morph-common';

/**
 * Linhas que saem por regra de outras já prontas na tabela do verbo e que o
 * texto bíblico usa: feminino e plural do particípio, mais-que-perfeito simples
 * e infinitivo pessoal do português, futuro do subjuntivo do espanhol,
 * subjuntivo imperfeito do francês e infinitivo apocopado do italiano.
 * Vale para qualquer verbo, regular, irregular ou composto (ERR-154).
 */
export type LinguaRomanica = 'pt' | 'es' | 'fr' | 'it';

const partes = (c: string): string[] => c.split(' / ').map((x) => x.trim()).filter(Boolean);
const troca = (formas: string[], pares: [RegExp, string][]): string[] =>
  formas.map((f) => partes(f).map((p) => pares.reduce((a, [de, para]) => a.replace(de, para), p)).join(' / '));

const PARTICIPIO_INVARIAVEL: Partial<Record<LinguaRomanica, Set<string>>> = {
  es: new Set(['sido']),
  fr: new Set(['été']),
};

/** falado → falada, falados, faladas; mis → mise, mises. */
function concordancia(lang: LinguaRomanica, part: string): string {
  const saida: string[] = [];
  for (const p of partes(part)) {
    if (!/^[a-zà-ÿœ]+$/.test(p)) continue;
    if (PARTICIPIO_INVARIAVEL[lang]?.has(p)) continue;
    if (lang === 'fr') {
      const f = `${p.replace(/û$/, 'u')}e`;
      saida.push(f, ...(/[sx]$/.test(p) ? [] : [`${p.replace(/û$/, 'u')}s`]), `${f}s`);
    } else if (p.endsWith('o')) {
      const t = p.slice(0, -1);
      saida.push(`${t}a`, ...(lang === 'it' ? [`${t}i`, `${t}e`] : [`${t}os`, `${t}as`]));
    }
  }
  return [...new Set(saida)].join(' / ');
}

/** falar → falares, falarmos…; sair → saíres, sairmos, saírem; pôr → pores. */
function infinitivoPessoal(inf: string): string[] {
  const nu = inf.replace(/ôr$/, 'or');
  const hiato = /(?:[aeo]|[^gq]u)ir$/.test(nu) ? nu.replace(/ir$/, 'ír') : nu;
  return [inf, `${hiato}es`, inf, `${nu}mos`, `${nu}des`, `${hiato}em`];
}

export function completarVerbo(lang: LinguaRomanica, tables: MorphTable[]): MorphTable[] {
  const fim = tables.findIndex((t) => /^(Imperativo · form)/.test(t.caption));
  if (fim < 0) return tables;
  const saida = tables.map((t) => ({ ...t, rows: t.rows.map((r) => [...r]) }));
  const nominais = saida[fim];
  const linha = (rotulo: string): string | undefined => nominais.rows.find((r) => r[0] === rotulo)?.[1];
  const subj = saida.find((t) => /^(Subjuntivo|Congiuntivo)( —|$)/.test(t.caption));
  const doSubj = (rotulo: string): string[] | undefined => subj?.rows.find((r) => r[0] === rotulo)?.slice(1);

  const part = linha(lang === 'it' ? 'participio' : 'particípio');
  // ERR-459: particípio de ser/estar com haver/ter é invariável (sido, estado não tem *sida).
  const conc = part && !(lang !== 'it' && /^(sido)$/.test(part)) ? concordancia(lang, part) : '';
  if (conc) nominais.rows.push(['particípio (fem. e plural)', conc]);
  const inf = linha(lang === 'it' ? 'infinito' : 'infinitivo');

  if (lang === 'pt') {
    const imperfeito = doSubj('imperfeito');
    const perfeito = saida.find((t) => t.caption.startsWith('Pretérito perfeito —'));
    if (imperfeito?.length === 6 && perfeito)
      perfeito.rows.push(['mais-que-perf.', ...troca(imperfeito, [[/sse(s|mos|m)?$/, 'ra$1'], [/sseis$/, 'reis']])]);
    if (inf && /^[a-zà-ÿ-]+r$/.test(inf) && subj) subj.rows.push(['infinitivo pessoal', ...infinitivoPessoal(inf)]);
  }
  if (lang === 'es') {
    const ra = doSubj('imperfecto (-ra)');
    if (ra?.length === 6) subj!.rows.push(['futuro (-re)', ...troca(ra, [[/ra(s|mos|is|n)?$/, 're$1']])]);
  }
  if (lang === 'fr') {
    const passado = saida.find((t) => t.caption.startsWith('Passado simples —'))?.rows[0]?.slice(1);
    if (passado?.length === 6 && !doSubj('imperfeito')) {
      const er = passado[0].endsWith('ai');
      const tema = passado[0].slice(0, -2);
      const v = er ? ['a', 'â'] : ['i', 'î'];
      const formas = [`${v[0]}sse`, `${v[0]}sses`, `${v[1]}t`, `${v[0]}ssions`, `${v[0]}ssiez`, `${v[0]}ssent`];
      const i = saida.findIndex((t) => t.caption.startsWith('Subjuntivo presente —'));
      if (i >= 0)
        saida.splice(i + 1, 0, {
          ...saida[i],
          caption: saida[i].caption.replace('Subjuntivo presente', 'Subjuntivo imperfeito'),
          rows: [['ativo', ...formas.map((f) => tema + f)]],
        });
    }
  }
  if (lang === 'it' && inf && /(?:[aeiì]re|rre)$/.test(inf))
    nominais.rows.push(['infinito tronco', inf.replace(/rre$/, 'r').replace(/re$/, 'r')]);
  return saida;
}
