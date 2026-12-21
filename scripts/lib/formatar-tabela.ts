// Formatação única dos arquivos de `tabelas/`: uma entrada por linha enquanto
// couber, para o diff de uma correção mostrar só a entrada corrigida.
const LARGURA = 140;

export function formatarTabela(valor: unknown, recuo = ''): string {
  const curto = emLinha(valor);
  if (recuo && recuo.length + curto.length <= LARGURA) return curto;
  const dentro = `${recuo}  `;
  if (Array.isArray(valor)) {
    if (!valor.length) return '[]';
    return `[\n${valor.map((v) => dentro + formatarTabela(v, dentro)).join(',\n')}\n${recuo}]`;
  }
  if (valor && typeof valor === 'object') {
    const pares = Object.entries(valor);
    if (!pares.length) return '{}';
    return `{\n${pares.map(([k, v]) => `${dentro}${JSON.stringify(k)}: ${formatarTabela(v, dentro)}`).join(',\n')}\n${recuo}}`;
  }
  return curto;
}

function emLinha(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(emLinha).join(', ')}]`;
  if (v && typeof v === 'object') {
    const pares = Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${emLinha(x)}`);
    return pares.length ? `{ ${pares.join(', ')} }` : '{}';
  }
  return JSON.stringify(v);
}
