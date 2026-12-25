/**
 * Regras declarativas de afixos bloqueados e derivações atestadas por raiz
 * indonésia (evita supergeração do molde de 20 linhas).
 */
import AFIXOS_BLOQUEADOS from '../../tabelas/id/afixos-bloqueados.json';

export type RegraAfixoId = { bloquear?: string[]; incluir?: string[] };

const REGRAS: Record<string, RegraAfixoId> = AFIXOS_BLOQUEADOS;

export function afixoBloqueadoId(raiz: string, afixo: string): boolean {
  return REGRAS[raiz.trim().toLowerCase()]?.bloquear?.includes(afixo) ?? false;
}

export function derivacoesIncluidasId(raiz: string): string[] {
  return REGRAS[raiz.trim().toLowerCase()]?.incluir ?? [];
}
