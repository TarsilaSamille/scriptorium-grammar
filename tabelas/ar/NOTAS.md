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
- `اِجْتَمَعَ`: Cabeçalho da Forma VIII 'اِجْتَمَعَ' exibia '= juntos' em vez de 'reunir-se; reuniu-se', contradizendo a própria nota de rodapé.

## glosas-prioritarias

- `ذَهَبَ`: QA 2.1: paradigma vocalizado de ذهب ('ir') separado do substantivo ذَهَب ('ouro')

## glosas-celulas

- `*`: كِتَاب: Substantivo isolado كِتَاب exibia glosa de estado construto 'livro de' em vez de 'livro'.; مَلِك: Célula singular de مَلِك exibia 'rei de' em conflito com '= rei' no cabeçalho.; أَرْسِلْ: Imperativo Forma IV أَرْسِلْ repetia 'enviar; enviou' em vez de imperativo 'envia!'.; يُرْسِلُ: Presente Forma IV يُرْسِلُ estava sem glosa PT.; إِرْسَال: Masdar Forma IV إِرْسَال estava sem glosa PT.; مُرْسِل: Particípio ativo Forma IV مُرْسِل estava sem glosa PT.; أَنَا: Pronome pessoal 1ª sg estava sem glosa PT na tabela de pronomes.; أَنْتَ: Pronome pessoal 2ª sg m estava sem glosa PT na tabela de pronomes.; أَنْتِ: Pronome pessoal 2ª sg f estava sem glosa PT na tabela de pronomes.; أَنْتُمْ: Pronome pessoal 2ª pl m estava sem glosa PT na tabela de pronomes.; أَنْتُنَّ: Pronome pessoal 2ª pl f estava sem glosa PT na tabela de pronomes.; هُمْ: Pronome pessoal 3ª pl m estava sem glosa PT na tabela de pronomes.

## glosas-derivados

- `V:كلم`: Tabela Forma V (تَكَلَّمَ — raiz كلم) não exibia glosas PT nas 5 linhas.
- `VIII:جمع`: Tabela Forma VIII (اِجْتَمَعَ — raiz جمع) não exibia glosas PT nas 5 linhas.
- `X:غفر`: Tabela Forma X (اِسْتَغْفَرَ — raiz غفر) não exibia glosas PT nas 5 linhas.
- `عَلَّمَ`: Auditoria Gramática AR 31/12 (v1.4.340 build 3e8ca50265bb): corrigir glosa de cabeçalho da Forma II عَلَّمَ (exibia 'conhecimento; ciência; saber' de عِلْم/عَلِمَ)
