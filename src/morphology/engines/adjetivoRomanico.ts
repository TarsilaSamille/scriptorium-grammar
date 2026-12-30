// Feminino e plural dos adjetivos (e plural dos nomes) em português, espanhol e francês.

export interface FormasAdj {
  masc: string;
  fem: string;
  mpl: string;
  fpl: string;
}

const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300\u0301\u0302]/g, '').normalize('NFC');

// ---- português ---------------------------------------------------------------
const PT_AO_AES = new Set(['alemão', 'capitão', 'pão', 'cão', 'catalão', 'charlatão', 'escrivão', 'tabelião', 'sacristão', 'guardião']);
const PT_AO_AOS = new Set(['cristão', 'pagão', 'são', 'vão', 'irmão', 'mão', 'cidadão', 'cortesão', 'órfão', 'órgão', 'bênção', 'sótão', 'chão', 'grão', 'ancião', 'temporão', 'aldeão', 'pagão']);

/** Plural português de nome ou adjetivo: fóssil → fósseis, fuzil → fuzis, papel → papéis, feliz → felizes. */
export function pluralPt(w: string): string {
  const b = w.slice(0, -1);
  if (/ão$/.test(w)) return PT_AO_AOS.has(w) ? `${w}s` : `${w.slice(0, -2)}${PT_AO_AES.has(w) ? 'ães' : 'ões'}`;
  if (/m$/.test(w)) return `${b}ns`;
  const temAcento = /[áéíóúâêô]/.test(w);
  if (/il$/.test(w)) return temAcento ? `${w.slice(0, -2)}eis` : `${b}s`;
  if (/el$/.test(w)) return temAcento ? `${b}is` : `${w.slice(0, -2)}éis`;
  if (/ol$/.test(w)) return temAcento ? `${b}is` : `${w.slice(0, -2)}óis`;
  if (/[au]l$/.test(w)) return /^(mal|cônsul)$/.test(w) ? `${w}es` : `${b}is`;
  if (/ês$/.test(w)) return `${w.slice(0, -2)}eses`;
  if (/ás$/.test(w)) return `${w.slice(0, -2)}ases`;
  if (/[rz]$/.test(w)) return `${w}es`;
  if (/s$/.test(w)) return w;
  return `${w}s`;
}

const PT_FEM: Record<string, string> = { judeu: 'judia', sandeu: 'sandia', ateu: 'ateia', plebeu: 'plebeia', bom: 'boa', mau: 'má', só: 'só', réu: 'ré' };
const PT_OR_INVARIAVEL = /^(maior|menor|melhor|pior|superior|inferior|anterior|posterior|exterior|interior|ulterior|multicor|incolor)$/;

export function adjetivoPt(w: string): FormasAdj {
  let fem = w;
  if (PT_FEM[w]) fem = PT_FEM[w];
  else if (/o$/.test(w) && !/ão$/.test(w)) fem = `${w.slice(0, -1)}a`;
  else if (/ão$/.test(w)) fem = /^(chorão|comilão|brincalhão|valentão|mandão)$/.test(w) ? `${w.slice(0, -2)}ona` : `${w.slice(0, -2)}ã`;
  else if (/eu$/.test(w)) fem = `${w.slice(0, -2)}eia`;
  else if (/ês$/.test(w)) fem = /^(cortês|montês|pedrês)$/.test(w) ? w : `${w.slice(0, -2)}esa`;
  else if (/or$/.test(w) && !PT_OR_INVARIAVEL.test(w)) fem = `${w}a`;
  else if (/u$/.test(w)) fem = `${w}a`;
  else if (w === 'espanhol') fem = 'espanhola';
  return { masc: w, fem, mpl: pluralPt(w), fpl: pluralPt(fem) };
}

// ---- espanhol -----------------------------------------------------------------
/** O acento do singular cai quando o plural ganha sílaba (inglés → ingleses) e aparece em joven → jóvenes. */
export function pluralEs(w: string): string {
  if (/z$/.test(w)) return `${w.slice(0, -1)}ces`;
  if (/^(joven|virgen|origen|imagen|orden|margen|examen|volumen|crimen|germen|certamen|dictamen|gravamen|resumen)$/.test(w)) {
    const i = w.search(/[aeiou][^aeiou]+[aeiou][^aeiou]*$/);
    const V: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
    return `${w.slice(0, i)}${V[w[i]]}${w.slice(i + 1)}es`;
  }
  if (/[áéó]$/.test(w)) return `${w}s`;
  if (/[íú]$/.test(w)) return `${w}es`;
  if (/[aeiou]$/.test(w)) return `${w}s`;
  if (/[aeo][íú][ns]$/.test(w)) return `${w}es`; // país → países
  if (/[áéíóú][ns]$/.test(w)) return `${semAcento(w)}es`;
  if (/[aeiou]s$/.test(w) && w.length > 4) return w;
  return `${w}es`;
}

const ES_APOCOPE: Record<string, string> = { grande: 'gran', bueno: 'buen', malo: 'mal', primero: 'primer', tercero: 'tercer', santo: 'san', alguno: 'algún', ninguno: 'ningún', postrero: 'postrer', ciento: 'cien', cualquiera: 'cualquier' };
const ES_OR_INVARIAVEL = /^(mayor|menor|mejor|peor|superior|inferior|anterior|posterior|exterior|interior|ulterior|citerior)$/;
const ES_FEM_CONSOANTE = /^(español|andaluz|holgazán|haragán|alemán|catalán|musulmán|charlatán|capitán|truhán)$/;

export function adjetivoEs(palavra: string): FormasAdj {
  if (palavra === 'cualquiera') return { masc: 'cualquiera / cualquier', fem: 'cualquiera / cualquier', mpl: 'cualesquiera', fpl: 'cualesquiera' };
  let w = palavra;
  if (/a$/.test(w) && !/(ista|cola|crata|ícola|ígena|belga|persa|hipócrita|idólatra|homicida|suicida)$/.test(w)) w = `${w.slice(0, -1)}o`;
  let fem = w;
  if (/o$/.test(w)) fem = `${w.slice(0, -1)}a`;
  else if (/(or|és|ón|ín)$/.test(w) && !ES_OR_INVARIAVEL.test(w) && !/^(cortés|montés|marrón|afín)$/.test(w)) fem = `${semAcento(w)}a`;
  else if (ES_FEM_CONSOANTE.test(w)) fem = `${semAcento(w)}a`;
  const curta = ES_APOCOPE[w];
  // grande encurta antes de nome dos dois gêneros; os outros, só no masculino.
  return { masc: curta ? `${w} / ${curta}` : w, fem: w === 'grande' ? 'grande / gran' : fem, mpl: pluralEs(w), fpl: pluralEs(fem) };
}

// ---- francês --------------------------------------------------------------------
const FR_FEM: Record<string, string> = {
  blanc: 'blanche', franc: 'franche', sec: 'sèche', frais: 'fraîche', public: 'publique', turc: 'turque', caduc: 'caduque', grec: 'grecque',
  long: 'longue', oblong: 'oblongue', doux: 'douce', faux: 'fausse', roux: 'rousse', gros: 'grosse', bas: 'basse', gras: 'grasse', las: 'lasse',
  épais: 'épaisse', exprès: 'expresse', profès: 'professe', gentil: 'gentille', nul: 'nulle', favori: 'favorite', coi: 'coite', bénin: 'bénigne',
  malin: 'maligne', aigu: 'aiguë', ambigu: 'ambiguë', exigu: 'exiguë', contigu: 'contiguë', sot: 'sotte', pâlot: 'pâlotte', vieillot: 'vieillotte',
  complet: 'complète', incomplet: 'incomplète', concret: 'concrète', discret: 'discrète', indiscret: 'indiscrète', inquiet: 'inquiète', secret: 'secrète',
  replet: 'replète', désuet: 'désuète', paysan: 'paysanne', vengeur: 'vengeresse', pécheur: 'pécheresse', enchanteur: 'enchanteresse', traître: 'traîtresse', maître: 'maîtresse', bref: 'brève',
  hébreu: 'hébraïque', tiers: 'tierce', muet: 'muette', dû: 'due', dissous: 'dissoute', absous: 'absoute', andalou: 'andalouse', partisan: 'partisane',
};
const FR_AL_ALS = /^(bancal|fatal|final|glacial|natal|naval|banal|boréal|austral)$/;
const FR_TRICE = /^(créateur|destructeur|dévastateur|protecteur|conducteur|directeur|réformateur|séducteur|consolateur|médiateur|observateur|libérateur|accusateur|imitateur|producteur|corrupteur|dominateur|conservateur|révélateur|provocateur|évocateur|novateur|moteur|électeur|législateur|opérateur|négociateur|salvateur|usurpateur)$/;

export function adjetivoFr(w: string): FormasAdj {
  let fem = `${w}e`;
  if (FR_FEM[w]) fem = FR_FEM[w];
  else if (/e$/.test(w)) fem = w;
  else if (/er$/.test(w)) fem = `${w.slice(0, -2)}ère`;
  else if (/(érieur|meilleur|majeur|mineur)$/.test(w)) fem = `${w}e`;
  else if (FR_TRICE.test(w) || /[aiuc]teur$/.test(w) && !/(menteur|flatteur)$/.test(w)) fem = `${w.slice(0, -4)}trice`;
  else if (/eur$/.test(w)) fem = `${w.slice(0, -1)}se`;
  else if (/x$/.test(w)) fem = `${w.slice(0, -1)}se`;
  else if (/f$/.test(w)) fem = `${w.slice(0, -1)}ve`;
  else if (/(el|eil|en|on|et|as)$/.test(w)) fem = `${w}${w.slice(-1)}e`;
  const mpl = /[sxz]$/.test(w) ? w : /al$/.test(w) ? (FR_AL_ALS.test(w) ? `${w}s` : `${w.slice(0, -2)}aux`) : /eau$/.test(w) || w === 'hébreu' ? `${w}x` : `${w}s`;
  return { masc: w, fem, mpl, fpl: `${fem}s` };
}
