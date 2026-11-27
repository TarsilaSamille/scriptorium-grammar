/**
 * O link da lemma no Wiktionary em inglês.
 *
 * A URL é a mesma para todas as línguas — muda só a âncora, que aponta para
 * a seção da língua dentro da página da palavra (`#Greek`, `#Hebrew`, …).
 *
 * Cada motor tinha a sua própria cópia da linha, com o nome da língua
 * embutido na âncora. Quando a âncora mudou, foram quinze lugares para
 * mudar — e o Wiktionary abre a página mesmo sem a âncora, então o
 * defeito passava despercebido.
 */
export const wiktionaryUrl = (lemma: string, anchor: string): string =>
  `https://en.wiktionary.org/wiki/${encodeURIComponent(lemma)}#${anchor}`;
