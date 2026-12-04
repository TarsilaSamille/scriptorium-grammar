// Parsing morfológico da ocorrência exata (superfície → traços morfológicos).
// Cruza a forma clicada no texto com as tabelas do paradigma gerado pelo motor
// para extrair seção, tempo/caso, pessoa/número e um resumo legível em pt/en/es.

import { bareKey } from './fullIndex';
import { loadMorphSync, type LangTab } from './adaptersSync';
import type { NormAnalysis } from './analysis';
import { trCaption, trText } from './table-i18n';

export interface OccurrenceMatch {
  section: string;
  caption: string;
  rowLabel: string;
  colLabel: string;
  cell: string;
  exact: boolean;
}

export interface OccurrenceParse {
  surface: string;
  lemma: string;
  kindId: string;
  kindLabel: string;
  extra: string;
  matches: OccurrenceMatch[];
  summary: string;
}

function splitCellForms(cell: string): string[] {
  return cell
    .split(/[\/,;·()]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s !== '—' && s !== '-');
}

function matchSurfaceInCell(surface: string, surfaceBare: string, cell: string): 'exact' | 'bare' | null {
  const trimmed = cell.trim();
  if (!trimmed || trimmed === '—') return null;
  if (trimmed === surface) return 'exact';
  const parts = splitCellForms(trimmed);
  for (const p of parts) {
    if (p === surface) return 'exact';
    // Trata ν móvel grego: λύουσι(ν) casa com λύουσι e λύουσιν
    const expanded = p.replace(/\(([^)]+)\)/g, '$1');
    const stripped = p.replace(/\([^)]+\)/g, '');
    if (expanded === surface || stripped === surface) return 'exact';
  }
  if (surfaceBare && bareKey(trimmed) === surfaceBare) return 'bare';
  for (const p of parts) {
    if (surfaceBare && bareKey(p) === surfaceBare) return 'bare';
    const expanded = p.replace(/\(([^)]+)\)/g, '$1');
    const stripped = p.replace(/\([^)]+\)/g, '');
    if (surfaceBare && (bareKey(expanded) === surfaceBare || bareKey(stripped) === surfaceBare)) {
      return 'bare';
    }
  }
  return null;
}

function localizedLemmaPrefix(uiLang: string): string {
  if (uiLang === 'en') return 'lemma';
  if (uiLang === 'es') return 'lema';
  return 'lema';
}

/**
 * Extrai a análise morfológica estruturada de uma ocorrência exata no texto.
 * Se `analysis` não for fornecida, executa o motor síncrono da língua.
 */
export function parseMorphOccurrence(
  lang: LangTab,
  surface: string,
  analysis?: NormAnalysis | null,
  uiLang: 'pt' | 'en' | 'es' = 'pt',
): OccurrenceParse | null {
  const cleanSurface = surface.trim();
  if (!cleanSurface) return null;
  const resolved = analysis ?? loadMorphSync(lang).analyze(cleanSurface);
  if (!resolved) return null;

  const surfaceBare = bareKey(cleanSurface);
  const exactMatches: OccurrenceMatch[] = [];
  const bareMatches: OccurrenceMatch[] = [];

  for (const t of resolved.tables) {
    const rawCaption = t.caption || '';
    const caption = trCaption(rawCaption, uiLang);
    const section = trText(t.section || '', uiLang);
    const head = t.head || [];

    for (const row of t.rows) {
      if (!row.length) continue;
      const rowLabel = trText(row[0] || '', uiLang);
      const startCol = head.length > 1 ? 1 : 0;
      for (let c = startCol; c < row.length; c++) {
        const cell = row[c] || '';
        const hit = matchSurfaceInCell(cleanSurface, surfaceBare, cell);
        if (!hit) continue;
        const colLabel = trText(head[c] || '', uiLang);
        const matchObj: OccurrenceMatch = {
          section,
          caption,
          rowLabel: c === 0 ? '' : rowLabel,
          colLabel,
          cell,
          exact: hit === 'exact',
        };
        if (hit === 'exact') exactMatches.push(matchObj);
        else bareMatches.push(matchObj);
      }
    }
  }

  // Deduplica matches idênticos (section + caption + rowLabel + colLabel)
  const seen = new Set<string>();
  const matches: OccurrenceMatch[] = [];
  for (const m of [...exactMatches, ...bareMatches]) {
    const k = `${m.section}|${m.caption}|${m.rowLabel}|${m.colLabel}`;
    if (seen.has(k)) continue;
    seen.add(k);
    matches.push(m);
  }

  const kindLabel = trText(resolved.kindLabel, uiLang);
  const primary = matches[0];
  const parts: string[] = [kindLabel];
  if (primary) {
    if (primary.section && primary.section.toLowerCase() !== kindLabel.toLowerCase()) {
      parts.push(primary.section);
    }
    if (primary.caption && !parts.some((p) => p.toLowerCase() === primary.caption.toLowerCase())) {
      parts.push(primary.caption);
    }
    if (primary.rowLabel) parts.push(primary.rowLabel);
    if (primary.colLabel && !/^(forma|form|valor|value|uso|use)$/i.test(primary.colLabel)) {
      parts.push(primary.colLabel);
    }
  }
  if (resolved.lemma && resolved.lemma !== cleanSurface) {
    parts.push(`${localizedLemmaPrefix(uiLang)} ${resolved.lemma}`);
  }

  return {
    surface: cleanSurface,
    lemma: resolved.lemma,
    kindId: resolved.kindId,
    kindLabel,
    extra: resolved.extra,
    matches: matches.slice(0, 6),
    summary: parts.filter(Boolean).join(' · '),
  };
}
