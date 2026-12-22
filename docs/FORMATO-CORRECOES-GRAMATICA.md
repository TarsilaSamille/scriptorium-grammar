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
