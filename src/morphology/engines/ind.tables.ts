// ---- léxico funcional ----
import PRONOUNS_JSON from '../../../tabelas/id/pronomes.json';
import FUNCTION_JSON from '../../../tabelas/id/palavras-funcionais.json';
import CLITICS_JSON from '../../../tabelas/id/cliticos.json';
import SUFFIXES_JSON from '../../../tabelas/id/sufixos.json';
import PREFIXES_JSON from '../../../tabelas/id/prefixos.json';
import COMMON_ROOTS_JSON from '../../../tabelas/id/raizes.json';
import PROPER_JSON from '../../../tabelas/id/nomes-proprios.json';
export const PRONOUNS = new Set<string>(PRONOUNS_JSON);
export const FUNCTION = new Set<string>(FUNCTION_JSON);

export const CLITICS = CLITICS_JSON as unknown as string[];
export const SUFFIXES = SUFFIXES_JSON as unknown as string[];
export const PREFIXES = PREFIXES_JSON as unknown as string[];

// Raízes comuns (validação do lema: evita aceitar radical parcial como
// 'ciptakan', 'atakan', 'rempuan'). Minúsculas, sem afixo.
export const COMMON_ROOTS = new Set<string>(COMMON_ROOTS_JSON);

// Nomes próprios bíblicos (não flexionam: sem plural, possessivo verbal ou
// comparação). Minúsculos; a detecção também aceita entrada capitalizada.
export const PROPER = new Set<string>(PROPER_JSON);
