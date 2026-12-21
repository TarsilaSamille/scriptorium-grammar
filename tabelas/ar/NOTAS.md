# Notas das tabelas (ar)

Por que certas entradas são como são. JSON não aceita comentário, então eles ficam aqui.

## classes-corrigidas

- `في`: árabe: o tagger Stanza erra nestas partículas/clíticos. A chave é SEM harakat (a superfície do leitor também é limpa antes da consulta).
- `الْبَدْءِ`: Árabe: artigo/proclíticos e plural "corações".
- `إِلَيْكُمْ`: --- apply-correcoes-gramatica (gerado; edite pelo JSON de correções) ---

## classes-fechadas-membros

- `preposition`: "و" é conjunção (CCONJ no verbete); mantê-la em preposition fazia a Gramática discordar do popup e da própria tabela de conjunções.
- `particle`: ERR-129: لَمْ/لَنْ/لا são partículas de negação (لَمْ + jussivo), قَدْ de aspecto.

## glosas

- `كَتَبْتَ`: 2ª sg m do passado: o verbete traz "escreveu" (3ª pessoa).

## glosas-prioritarias

- `ذَهَبَ`: QA 2.1: paradigma vocalizado de ذهب ('ir') separado do substantivo ذَهَب ('ouro')
