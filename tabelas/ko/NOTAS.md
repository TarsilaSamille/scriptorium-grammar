# Notas das tabelas (ko)

Por que certas entradas são como são. JSON não aceita comentário, então eles ficam aqui.

## classes-corrigidas

- `하나님이`: coreano: partículas marcadas como ADV pelo tagger 하나님이 é 하나님 + 이 (partícula de sujeito): não abrir como nome próprio com a partícula colada no título.
- `이다`: M2-BUG-09: 이다 é cópula/verbo, não partícula de caso.
- `말`: QA 2.5: 말 ('palavra; discurso; cavalo') é substantivo; o verbo é 말하다/말다.
- `그`: coreano
- `기도`: Coreano: partículas e lemas honríficos.

## classes-fechadas-membros

- `pronoun`: Grupos distintos, todos pronome: pessoais (com os polidos), possessivos, demonstrativos (o mesmo 이/그/저 que serve de pronome pessoal), interrogativos e indefinidos. 저 é os dois ao mesmo tempo: pronome humble de 1ª pessoa E demonstrativo "esse" — a ambiguidade é do coreano, não da lista.
- `particle`: Partículas (조사) — classe própria, e não "preposição": o coreano não tem preposição, e a ordem de verificação põe a partícula antes da numeral. É por isso que 이 é reconhecido como partícula de sujeito e não como "dois", e que 만 é lido como "só" e não como "dez mil".
- `은 는 이 가 을 를 에 에서 에게 에게서 께 한테 한테서 로 으로 로서 로써 와 과 하고 까지 부터 보다 처럼 만큼 마다 조차 마저 밖에 대로 든지 나 몰래 이랑 의 도 만 안에`: 이다 saiu: é cópula/VERBO, não partícula de caso — o ViewModel não pode trocar o paradigma verbal pela tabela de partículas (M2-BUG-09).
- `conjunction`: Só conjunções independentes (escritas com espaço). As desinências de ligação — -(으)니까, -(으)면, -는데, -기 때문에 — são produtivas demais para uma lista e estão na TABELA, não aqui. 는데 saiu da lista: era uma partícula grudada num final de verbo, não uma conjunção autônoma.
- `numeral`: Dois sistemas, como o sino-coreano e o nativo. 만 e 이 também existem como partículas ("só", "de"), e 일 também é "dia": quem chegar aqui é a partícula, e o resto vai para a tabela como ambiguidade conhecida.

## desinencias

- ERR-125/142: 보시기에 = 보 + 시 (honorífico) + 기에 (“ao/porque”); 있나니 = 있 + 나니.
- KO-SYS-02 / KO-SYS-06: desinências bíblicas da KRV, da mais longa para a mais curta.
- Genérico, depois dos compostos: 되니라 → 되다, 하니라 → 하다.

## particulas

- `하다`: '하다' e '되da' são verbos-auxiliar que aparecem como palavra solta no contrato Web×Mobile; mantê-los aqui preserva o contrato (kind=word, 1 tabela).

## palavras-fixas

- Verbos (lema no dicionário -다).
- Adjetivos atributivos / descritivos.
- Advérbios.
- Substantivos compostos (sem falsa partícula).
- Nomes próprios / substantivos puros (não caem em falso verbo).
- Partículas isoladas NÃO ocorrem (classe real da palavra).
- Nome próprio.
- Nome + partícula (lema da raiz, partícula separada).
- ERR-142: 것 + 임 (이다 nominalizado) + 이요 (cópula conectiva).

## formas-da-palavra

- O verbete guarda a raiz sem -다; a forma de dicionário tem de aparecer
- na tabela, senão o painel mostra só "푸르" e o aluno não vê 푸르다.
- ERR-142: 기도 (“oração”) é uma palavra só, não 기 + partícula 도.

## glosas

- `가다`: O cabeçalho de '가다' exibia '...' antes de 'REGE 에 / 으로 (ir para)' por ausência de glosa curta.

## lemas-dicionario

- `사랑하`: ERR-602: mapear raiz 사랑하 para forma de citação 사랑하다 (adverbios, irregulares-raizes/reu e desinencias-krv já presentes em main)

## paradigmas-completos

- `계시다`: Verbo existencial honorífico 계시다 ('estar / permanecer', honorífico de 있다) não exibia tabela de conjugação.
