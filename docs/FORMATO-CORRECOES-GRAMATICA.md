# Correções de gramática: formato

Cada idioma tem uma pasta `tabelas/<idioma>/` com um JSON por assunto (`verbos-irregulares`, `plurais`, `preposicoes`…).
A lista completa, com a descrição e o tipo de cada tabela, está em `tabelas/indice.json`.
Uma correção é um JSON pequeno que diz **qual tabela**, **qual palavra** e **qual valor**.

## O arquivo

Nome: `correcoes-gramatica-<idioma>.json`. Um idioma por arquivo.

```json
{
  "schema": "scriptorium-grammar-fixes/2",
  "lang": "pt",
  "aplicar": [ { "op": "plurais", "chave": "males", "valor": "mal" } ]
}
```

## O que vai aqui e o que não vai

| Erro | Onde corrigir |
|---|---|
| Conjugação, plural, grau, declinação, artigo, preposição | aqui |
| Classe da palavra (POS) ou raiz de uma palavra | dicionário (`op: "pos"` / `op: "lemma"`; o comando separa sozinho) |
| Tradução, glosa, transliteração | dicionário |
| Regra que erra em muitas palavras (ex.: todo verbo em -ger) | código do motor: anote em `revisar` |

## Onde fica cada erro frequente

Antes de anotar em `revisar`, procure aqui: estes erros já se corrigem por JSON.

| Erro que o QA vê | Tabela (`op`) | Exemplo de correção |
|---|---|---|
| Palavra pontual com lema ou classe errados (sia → essere, 가요 → 가다) | `<idioma>/palavras-fixas` | `{ "op": "palavras-fixas", "chave": "sia", "valor": { "lemma": "essere", "kind": "verb-irregular", "gloss": "seja" } }` |
| Forma flexionada que não leva ao lema (봤다, 들어요) | `ko/formas-verbais`, `es/formas-verbais`… | `{ "op": "formas-verbais", "chave": "봤다", "valor": "보다" }` |
| Preposição ou conjunção lida como substantivo | `<idioma>/classes-fechadas-membros` | `{ "op": "classes-fechadas-membros", "campo": "preposition", "adicionar": ["del"] }` |
| Árabe: masdar da I forma (عِلْم, مُلْك) | `ar/masdar-forma-1` | `{ "op": "masdar-forma-1", "chave": "علم", "valor": "عِلْم" }` |
| Árabe: preposição com sufixo (عَلَيْهِ, لَهُمْ) | `ar/preposicoes-com-sufixo` | `{ "op": "preposicoes-com-sufixo", "chave": "مع", "valor": ["مَعَ", "com"] }` |
| Árabe: plural próprio e gênero (كِتَاب → كُتُب) | `ar/nomes-com-plural` | `{ "op": "nomes-com-plural", "chave": "كتاب", "valor": ["m", "كُتُب"] }` |
| Hebraico: adjetivo com gênero e número (קָדוֹשׁ) | `heb/adjetivos` | ver o tipo em `indice.json` |
| Hebraico: construto ou plural de substantivo | `heb/substantivos` | `{ "op": "substantivos", "chave": "שלום", "campo": "csg", "valor": "שְׁלוֹם" }` |
| Hebraico: tabela dos pronomes pessoais | `heb/pronomes-pessoais` | linha `[pessoa, forma, sentido]` |
| Italiano: preposições articuladas (nello, della) | `it/preposicoes-articuladas` | linha `[preposição, il, lo, la, l', i, gli, le]` |
| Coreano: substantivo sem tabela de partículas (말씀) | `ko/nomes-com-particulas` | `{ "op": "nomes-com-particulas", "adicionar": ["하늘"] }` |
| Latim: palavra da 5ª declinação (fides, dies) | `la/quinta-declinacao` | `{ "op": "quinta-declinacao", "adicionar": ["meridies"] }` |
| Grego: -ις masculino (ὄφις) | `grc/terceira-is-masculinos` | `{ "op": "terceira-is-masculinos", "adicionar": ["οφις"] }` (sem acento) |
| Russo: substantivo em -ь masculino (путь, день) | `ru/masculinos-em-mole` | `{ "op": "masculinos-em-mole", "adicionar": ["камень"] }` |
| Indonésio: negação e o uso dela | `id/negacoes` | `{ "op": "negacoes", "chave": "tidak", "valor": "não (nega verbo e adjetivo)" }` |
| Glosa de uma célula da tabela | `<idioma>/glosas-celulas` | ver o tipo em `indice.json` |

## Tipos de correção

| Tipo | Campos |
|---|---|
| Trocar ou criar um valor | `op`, `chave`, `valor` |
| Trocar um campo dentro da palavra | `op`, `chave`, `campo`, `valor` (`campo` pode ser `"part"` ou `["pres", 2]`; conta a partir de 0) |
| Pôr ou tirar palavras de uma lista | `op`, `adicionar: [...]` e/ou `remover: [...]` |
| Mudar uma célula de tabela de classe | `op: "classes-fechadas"`, `classe`, `tabela`, `linha`, `coluna`, `valor` |
| Classe da palavra | `op: "pos"`, `word`, `pos` (UD: NOUN, VERB, ADJ…) |
| Lema | `op: "lemma"`, `word`, `lemma` |

Campos opcionais em qualquer correção:

- `antes`: o valor atual. Se for diferente, a correção não entra e aparece como conflito.
- `nota`: motivo ou fonte; vai para `tabelas/<idioma>/NOTAS.md`.
- `testar`: palavras para mostrar antes e depois.
- `livros` (só em `pos` e `lemma`): números dos livros; sem isso o comando procura no dicionário.

`revisar` é uma lista livre no arquivo, ao lado de `aplicar`. O comando ignora: é para dúvidas e pedidos de mudança no código.

## Aplicar

Na pasta `mestrado`:

```bash
mise run apply-correcoes-gramatica --dry-run ~/Downloads/correcoes-gramatica
```

Sem `--dry-run` ele faz o caminho inteiro, como o `apply-correcoes` do dicionário:

1. grava em `tabelas/`, refaz `data/` e o bundle, mostra antes e depois e roda os testes;
2. publica na `main` com versão nova, cria a tag e a release (é dela que o app baixa a gramática nova);
3. atualiza o submódulo `grammar-core` no web e `grammar-src` no mobile;
4. esvazia os JSONs aplicados (`revisar` fica).

Com `--no-publish` ele para no passo 1. Se houver correção recusada, em conflito ou teste falhando, nada é publicado.
Se a publicação parar no meio, rode o mesmo comando de novo (ou `--so-publicar`, sem JSONs) que ele continua.
