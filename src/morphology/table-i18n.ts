// Tradução do "cromo" das tabelas de gramática (captions, seções, cabeçalhos,
// rótulos, kind labels, notas) para o idioma do site. As FORMAS nunca são
// traduzidas — só texto estrutural em português. Sem match → mantém original.

import EXACT_JSON from '../../tabelas/comum/traducao-en.json';
import FRAG_JSON from '../../tabelas/comum/traducao-en-trechos.json';
import ES_EXACT_JSON from '../../tabelas/comum/traducao-es.json';
import PT_EXACT_JSON from '../../tabelas/comum/traducao-pt.json';
import { semProto } from './semProto';
import { temGlossario, traduzNota, traduzTermos } from './termosI18n';
const EXACT: Record<string, string> = semProto(EXACT_JSON as unknown as Record<string, string>);

// caption heads (antes do " — lema"), longest-first aplicado em runtime
const FRAG: Record<string, string> = semProto(FRAG_JSON as unknown as Record<string, string>);

/** Trecho traduzido só pela metade (“Imperfect do indicativo”). */
const FRAG_PARCIAL = /\b(do|da|de|dos|e|em|com|ou|indicativo|particípio|formas|ativo|passivo|médio|presente|futuro|perfeito|aoristo|comparativo|superlativo|passado)\b/;
const FRAG_KEYS = Object.keys(FRAG).sort((a, b) => b.length - a.length);

/** Traduz texto estrutural exato (seção, head, rótulo, kind, nota integral). */
const ES_EXACT: Record<string, string> = semProto(ES_EXACT_JSON as unknown as Record<string, string>);
const PT_EXACT: Record<string, string> = semProto(PT_EXACT_JSON as unknown as Record<string, string>);

function trCaptionTailEs(tail: string): string {
  return tail
    .replace(/\(tema /g, '(raíz ')
    .replace(/ — raiz /g, ' — raíz ')
    .replace(/ — declinação completa$/, ' — declinación completa')
    .replace(/\(([123])ª declinação( · (masc\.|fem\.|neutro))?\)$/, (_m, n: string, _g, g?: string) =>
      `(${n}.ª declinación${g ? ` · ${g === 'neutro' ? 'neutro' : g}` : ''})`)
    .replace(/ — a peça central da gramática$/, ' — núcleo de la gramática japonesa')
    .replace(/ — o passado narrativo/, ' — pasado narrativo')
    .replace(/\(a ele\)/g, '(a él)')
    .replace(/\(a mim\)/g, '(a mí)');
}

export function trText(s: string, lang: string): string {
  const exato = trTextExato(s, lang);
  if (exato !== s || !s || !temGlossario(lang)) return exato;
  const nota = traduzNota(s, lang);
  if (nota) return nota;
  if (s.length > 60) return s;
  return traduzTermos(s, lang, true) ?? s;
}

function trTextExato(s: string, lang: string): string {
  if (!s) return s;
  if (lang === 'es') {
    if (s.startsWith('Gênero: ')) {
      const rest = s.slice('Gênero: '.length).replace(/\.$/, '');
      return `Género: ${ES_EXACT[rest] ?? traduzTermos(rest, 'es', true) ?? rest}.`;
    }
    const flexM = s.match(/^Forma flexionada de ([^()]+)\.$/);
    if (flexM) return `Forma flexionada de ${flexM[1]}.`;
    return ES_EXACT[s] ?? s;
  }
  if (lang === 'pt') return PT_EXACT[s] ?? s;
  if (lang !== 'en') return s;
  if (s.startsWith('Gênero: ')) {
    const rest = s.slice('Gênero: '.length).replace(/\.$/, '');
    return `Gender: ${EXACT[rest] ?? traduzTermos(rest, 'en', true) ?? rest}.`;
  }
  const flexM = s.match(/^Forma flexionada de ([^()]+)\.$/);
  if (flexM) return `Inflected form of ${flexM[1]}.`;
  return EXACT[s] ?? s;
}

/** Traduz caption "Cabeça — lema" preservando o lema. */
function trCaptionTail(tail: string): string {
  return tail
    .replace(/\(tema /g, '(stem ')
    .replace(/ — raiz /g, ' — root ')
    .replace(/ — declinação completa$/, ' — full declension')
    .replace(/\(([123])ª declinação( · (masc\.|fem\.|neutro))?\)$/, (_m, n: string, _g, g?: string) =>
      `(${n === '1' ? '1st' : n === '2' ? '2nd' : '3rd'} declension${g ? ` · ${g === 'neutro' ? 'neut.' : g}` : ''})`)
    .replace(/ — a peça central da gramática$/, ' — core of Japanese grammar')
    .replace(/ — o passado narrativo/, ' — narrative past')
    .replace(/ — singular/, ' — singular')
    .replace(/ — plural/, ' — plural')
    .replace(/\(a ele\)/g, '(to him)')
    .replace(/\(a mim\)/g, '(to me)')
    .replace(/“e escreveu”/g, '“and he wrote”')
    .replace(/“minha terra”, “tua palavra”/g, '“my land”, “your word”')
    .replace(/“minhas palavras”/g, '“my words”')
    .replace(/“uns aos outros”/g, '“one another”')
    .replace(/“outro”/g, '“other”')
    .replace(/“dizer, afirmar”/g, '“to say, affirm”');
}

export function trCaption(cap: string, lang: string): string {
  if (!cap || !temGlossario(lang)) return trCaptionExato(cap, lang);
  // A frase própria vence; o que ela deixou em português passa pelo glossário.
  const [cabeca, ...resto] = cap.split(' — ');
  const inteira = trCaptionExato(cap, lang);
  const pronta = lang !== 'id' && trCaptionExato(cabeca, lang);
  const [cab, ...cauda] = (inteira === cap ? cap : inteira).split(' — ');
  const nova = pronta && pronta !== cabeca && !/^(Imperativo|Verbo) /.test(pronta) && !FRAG_PARCIAL.test(pronta) ? cab : (traduzTermos(cabeca, lang, false) ?? cab);
  // A primeira parte depois do travessão costuma ser o lema: só as seguintes traduzem.
  const inicial = nova.charAt(0).toUpperCase() + nova.slice(1);
  return [/^[A-ZÀ-Ý\d]/.test(cabeca) ? inicial : nova, ...cauda.map((c, i) => (i === 0 && resto.length > 0 && !/^(Subjuntivo|Optativo|Imperativo)$/.test(cabeca) && !/^(fraca|forte|mista|singular|plural|o passado|raiz|contrato|predicativo e|declinação completa|definição por|inglês moderno|a mesma função|a peça central|nenhum, nada)(?![a-zà-ÿ])/.test(c) ? c.replace(/ \(.+$| · .+$/, (p) => traduzTermos(p, lang, false) ?? p) : (traduzTermos(c, lang, false) ?? c)))].join(' — ');
}

function trCaptionExato(cap: string, lang: string): string {
  if (!cap) return cap;
  if (lang === 'es') {
    const sep = cap.indexOf(' — ');
    const head = sep === -1 ? cap : cap.slice(0, sep);
    const tail = sep === -1 ? '' : trCaptionTailEs(cap.slice(sep));
    if (ES_EXACT[head]) return ES_EXACT[head] + tail;
    return head.replace(/^Verbo ([IVX]+) forma/, 'Verbo forma $1') + tail;
  }
  if (lang === 'pt') {
    const sep = cap.indexOf(' — ');
    const head = sep === -1 ? cap : cap.slice(0, sep);
    const tail = sep === -1 ? '' : cap.slice(sep);
    if (PT_EXACT[head]) return PT_EXACT[head] + tail;
    return cap;
  }
  if (lang !== 'en') return cap;
  if (EXACT[cap]) return EXACT[cap];
  const sep = cap.indexOf(' — ');
  const head = sep === -1 ? cap : cap.slice(0, sep);
  const tail = sep === -1 ? '' : trCaptionTail(cap.slice(sep));
  if (EXACT[head]) return EXACT[head] + tail;
  for (const k of FRAG_KEYS) {
    if (head.startsWith(k)) return FRAG[k] + head.slice(k.length) + tail;
  }
  return cap;
}

/**
 * Traduz o campo extra ("tema: X", "raiz: X", "X · substantivo masculino ·
 * “luz”"). O sentido entre aspas só existe em português: nos outros idiomas ele
 * sai, porque a tela já mostra a tradução da palavra ao lado do lema.
 */
export function trExtra(extra: string, lang: string): string {
  if (!extra || !temGlossario(lang)) return extra;
  const [tema, raiz, deriv] = { en: ['stem', 'root', 'derivation'], es: ['tema', 'raíz', 'derivación'], id: ['pokok kata', 'akar', 'derivasi'] }[lang];
  const comPrefixo = extra.replace(/^tema: /, `${tema}: `).replace(/^raiz: /, `${raiz}: `).replace(/^derivação: /, `${deriv}: `);
  return comPrefixo
    .split(' · ')
    .filter((p, i) => i === 0 || !/^“.*”$/.test(p.trim()))
    .map((p, i) => (i === 0 ? p : (traduzTermos(p, lang, true) ?? p)))
    .join(' · ');
}
