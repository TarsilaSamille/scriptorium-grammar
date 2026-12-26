/**
 * Publica a gramática, no mesmo caminho do `apply-correcoes` do dicionário:
 *   1. commit em main do scriptorium-grammar, com a versão nova no package.json;
 *   2. tag vAAAA.MM.DD.N + release (é dela que o app do celular baixa os dados);
 *   3. submódulo grammar-core do scriptorium (web);
 *   4. submódulo grammar-src do scriptorium-mobile.
 *
 * Cada etapa confere o que já está no GitHub, então rodar de novo depois de uma
 * falha continua de onde parou. Os commits de web e mobile são montados em cima
 * de origin/main sem tocar nos arquivos abertos dessas pastas.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { RAIZ } from './tabelas';

const REPO = 'TarsilaSamille/scriptorium-grammar';
/** O que um commit de correção pode levar. Código (src/, scripts/) nunca entra sozinho. */
const PUBLICAVEL = ['tabelas', 'data', 'dist', 'package.json', 'src/morphology/__snapshots__'];

function exec(cmd: string, args: string[], cwd: string, env?: Record<string, string>): string {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', env: { ...process.env, ...env }, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`${cmd} ${args.slice(0, 3).join(' ')}: ${(r.stderr || r.stdout || String(r.error)).trim().slice(-1500)}`);
  return r.stdout.trim();
}
const git = (cwd: string, ...a: string[]) => exec('git', a, cwd);
const tenta = (f: () => string): string | null => {
  try {
    return f();
  } catch {
    return null;
  }
};

export const proximaTag = (tags: string[], hoje: Date): string => {
  const d = `v${hoje.getFullYear()}.${String(hoje.getMonth() + 1).padStart(2, '0')}.${String(hoje.getDate()).padStart(2, '0')}.`;
  const usados = tags.filter((t) => t.startsWith(d)).map((t) => Number(t.slice(d.length))).filter(Number.isInteger);
  return `${d}${Math.max(0, ...usados) + 1}`;
};

const versao = (): string => JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).version;
const pastaPai = (): string => process.env.MESTRADO_ROOT ?? path.resolve(RAIZ, '..');

/** Confere, antes de gravar qualquer coisa, se dá para publicar daqui. */
export function impedimento(): string | null {
  for (const p of ['scriptorium', 'scriptorium-mobile']) {
    if (!fs.existsSync(path.join(pastaPai(), p, '.git'))) return `não achei a pasta ${path.join(pastaPai(), p)}`;
  }
  if (tenta(() => exec('gh', ['auth', 'status'], RAIZ)) === null) return 'o comando gh não está conectado ao GitHub (rode: gh auth login)';
  const fora = git(RAIZ, 'status', '--porcelain', '--', 'src', 'scripts', 'bun.lock');
  if (fora) return `há código da gramática sem commit, e ele entraria no motor sem revisão:\n${fora}`;
  git(RAIZ, 'fetch', '-q', '--tags', 'origin', 'main');
  if (git(RAIZ, 'rev-list', '--count', 'origin/main..HEAD') !== '0') return 'há commits da gramática que ainda não estão na main do GitHub';
  if (git(RAIZ, 'rev-list', '--count', 'HEAD..origin/main') !== '0') {
    if (tenta(() => git(RAIZ, 'merge', '--ff-only', 'origin/main')) === null) {
      return 'a pasta da gramática está atrás da main e não consegui atualizá-la (há arquivos mudados no caminho)';
    }
    return 'ATUALIZADO';
  }
  return null;
}

/** Já existe release com exatamente estes dados e este bundle? */
function jaPublicado(): boolean {
  const tag = `v${versao()}`;
  if (tenta(() => git(RAIZ, 'rev-parse', '-q', '--verify', `refs/tags/${tag}`)) === null) return false;
  return spawnSync('git', ['diff', '--quiet', tag, '--', 'data', 'dist', 'tabelas'], { cwd: RAIZ }).status === 0;
}

/** Põe a versão nova no package.json quando há algo novo. Roda antes do `sync`. */
export function prepararVersao(): string {
  if (jaPublicado()) return `v${versao()}`;
  const atual = `v${versao()}`;
  const tags = git(RAIZ, 'tag', '-l').split('\n');
  // Falha no meio da publicação anterior: a versão já subiu, mas a tag não.
  const naMain = tenta(() => JSON.parse(git(RAIZ, 'show', 'origin/main:package.json')).version);
  const semMudanca = spawnSync('git', ['diff', '--quiet', 'origin/main', '--', ...PUBLICAVEL], { cwd: RAIZ }).status === 0;
  if (semMudanca && naMain === versao() && !tags.includes(atual)) return atual;
  const nova = proximaTag(tags, new Date());
  const arq = path.join(RAIZ, 'package.json');
  fs.writeFileSync(arq, fs.readFileSync(arq, 'utf8').replace(/("version":\s*")[^"]+"/, `$1${nova.slice(1)}"`));
  return nova;
}

function etapa<T>(nome: string, erros: string[], fn: () => T): T | null {
  console.log(`\n--- ${nome} ---`);
  try {
    return fn();
  } catch (e) {
    console.error(`FALHA em ${nome}: ${(e as Error).message}`);
    erros.push(nome);
    return null;
  }
}

function publicarGramatica(tag: string, resumo: string): string {
  git(RAIZ, 'add', '--', ...PUBLICAVEL);
  if (git(RAIZ, 'diff', '--cached', '--name-only', '--', ...PUBLICAVEL)) {
    git(RAIZ, 'commit', '-q', '--no-verify', '-m', `fix(gramática): correções ${tag}${resumo ? ` [${resumo}]` : ''}`, '--', ...PUBLICAVEL);
  }
  const sha = git(RAIZ, 'rev-parse', 'HEAD');
  if (sha !== git(RAIZ, 'rev-parse', 'origin/main')) {
    git(RAIZ, 'push', 'origin', `${sha}:refs/heads/main`);
    console.log(`  main -> ${sha.slice(0, 10)}`);
  } else console.log(`  main já está em ${sha.slice(0, 10)}`);
  return sha;
}

function publicarRelease(tag: string, sha: string): void {
  if (tenta(() => git(RAIZ, 'rev-parse', '-q', '--verify', `refs/tags/${tag}`)) === null) git(RAIZ, 'tag', '-a', tag, sha, '-m', `Grammar data ${tag}`);
  if (!git(RAIZ, 'ls-remote', '--tags', 'origin', `refs/tags/${tag}`)) git(RAIZ, 'push', 'origin', `refs/tags/${tag}`);
  const arquivos = tenta(() => exec('gh', ['release', 'view', tag, '--repo', REPO, '--json', 'assets', '-q', '[.assets[].name]|sort|join(",")'], RAIZ));
  if (arquivos === 'checksums.json,grammar-data.zip') return console.log(`  release ${tag} já existe`);
  // Os dados saem da tag, não da pasta: é o que está publicado.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gramatica-'));
  try {
    exec('sh', ['-c', 'git archive "$1" data | tar -x -C "$2"', 'sh', tag, tmp], RAIZ);
    const data = path.join(tmp, 'data');
    const nomes = fs.readdirSync(data, { recursive: true }).map(String).filter((f) => f.endsWith('.json')).sort();
    const somas = Object.fromEntries(nomes.map((f) => [f, createHash('sha256').update(fs.readFileSync(path.join(data, f))).digest('hex')]));
    fs.writeFileSync(path.join(tmp, 'checksums.json'), JSON.stringify(somas, null, 2));
    exec('zip', ['-q', path.join(tmp, 'grammar-data.zip'), ...nomes], data);
    const pacotes = [path.join(tmp, 'grammar-data.zip'), path.join(tmp, 'checksums.json')];
    const criar = () => exec('gh', ['release', 'create', tag, ...pacotes, '--repo', REPO, '--verify-tag', '--title', `Grammar data ${tag}`, '--notes', 'Somente data/*.json. O bundle JavaScript permanece embutido no APK/AAB.'], RAIZ);
    // O workflow da tag também cria a release; quem chegar depois só confirma os arquivos.
    if (tenta(criar) === null) exec('gh', ['release', 'upload', tag, ...pacotes, '--repo', REPO, '--clobber'], RAIZ);
    console.log(`  release ${tag} criada`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** Commit que só troca o ponteiro do submódulo, montado sobre origin/main. */
function publicarPonteiro(pasta: string, submodulo: string, sha: string, tag: string): void {
  const cwd = path.join(pastaPai(), pasta);
  for (let vez = 1; ; vez++) {
    git(cwd, 'fetch', '-q', '--no-recurse-submodules', 'origin', 'main');
    const base = git(cwd, 'rev-parse', 'origin/main');
    const atual = git(cwd, 'ls-tree', base, submodulo).split(/\s+/)[2];
    if (atual === sha || tenta(() => git(RAIZ, 'merge-base', '--is-ancestor', sha, atual)) !== null) {
      console.log(`  ${submodulo} já tem ${sha.slice(0, 10)}`);
      break;
    }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'indice-'));
    let novo: string;
    try {
      const env = { GIT_INDEX_FILE: path.join(tmp, 'index') };
      exec('git', ['read-tree', base], cwd, env);
      exec('git', ['update-index', '--cacheinfo', `160000,${sha},${submodulo}`], cwd, env);
      const arvore = exec('git', ['write-tree'], cwd, env);
      novo = git(cwd, 'commit-tree', arvore, '-p', base, '-m', `chore(gramática): atualiza submódulo ${submodulo} para ${tag}`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    // --no-verify: só o ponteiro muda e os testes do motor já rodaram; o CI testa o resto.
    try {
      git(cwd, 'push', '--no-verify', 'origin', `${novo}:refs/heads/main`);
      console.log(`  ${pasta} main -> ${novo.slice(0, 10)} (${submodulo} em ${sha.slice(0, 10)})`);
      break;
    } catch (e) {
      if (vez >= 3) throw e; // alguém publicou no meio: refaz em cima do novo main
    }
  }
  atualizarPasta(cwd, submodulo);
}

/** Avança a pasta local só quando isso não toca em nada aberto; senão, avisa. */
function atualizarPasta(cwd: string, submodulo: string): void {
  git(cwd, 'fetch', '-q', '--no-recurse-submodules', 'origin', 'main');
  const ok = tenta(() => git(cwd, 'merge', '--ff-only', '-q', 'origin/main')) !== null;
  const sub = path.join(cwd, submodulo);
  if (ok && fs.existsSync(path.join(sub, '.git'))) {
    const certo = tenta(() => {
      const alvo = git(cwd, 'ls-tree', 'HEAD', submodulo).split(/\s+/)[2];
      git(sub, 'fetch', '-q', 'origin', 'main');
      return git(sub, 'checkout', '-q', '--detach', alvo);
    });
    if (certo !== null) return console.log('  pasta local atualizada');
  }
  console.log(`  aviso: publicado no GitHub, mas a pasta ${path.basename(cwd)} tem trabalho aberto e ficou como estava`);
}

export function publicar(tag: string, resumo: string, semApps = false): string[] {
  const erros: string[] = [];
  const sha = etapa('ETAPA 1/4: gramática', erros, () => publicarGramatica(tag, resumo));
  if (!sha) return erros;
  etapa('ETAPA 2/4: tag e release', erros, () => publicarRelease(tag, sha));
  if (semApps) {
    console.log('\n--- ETAPAS 3 e 4: web e mobile recebem o ponteiro depois, junto com o dicionário ---');
    return erros;
  }
  // O commit da versão, não o topo da main: mudança só em script não refaz os testes do web.
  const daTag = tenta(() => git(RAIZ, 'rev-parse', '-q', '--verify', `refs/tags/${tag}^{commit}`)) ?? sha;
  etapa('ETAPA 3/4: Web (scriptorium/grammar-core)', erros, () => publicarPonteiro('scriptorium', 'grammar-core', daTag, tag));
  etapa('ETAPA 4/4: Mobile (scriptorium-mobile/grammar-src)', erros, () => publicarPonteiro('scriptorium-mobile', 'grammar-src', daTag, tag));
  return erros;
}
