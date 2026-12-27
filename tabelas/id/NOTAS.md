# Notas das tabelas (id)

Por que certas entradas são como são. JSON não aceita comentário, então eles ficam aqui.

## classes-corrigidas

- `garam`: QA1219-A9: garam = «sal» (substantivo); o dicionário trazia ADJ.
- `dijadikan`: indonésio
- `gelap`: raiz adjetival: não abrir tabela de substantivo com plural gelap-gelap
- `berkata`: O verbete não traz POS confiável para voz meN-/ber-: o dicionário marca `berkata` como substantivo e `menjadi` como advérbio, mas as duas formas são verbos derivados das raízes reais `kata` e `jadi`.
- `terang`: Indonésio: afixos e classes.

## glosas

- `mengasihi`: O verbete traz a glosa em inglês ("to love"): no app em pt o motor responde pela raiz verbal em português.

## glosas-prioritarias

- `mengasihi`: O verbete do dicionário traz a glosa em inglês; a Gramática em pt não pode herdar "to love"/"word; say"/"we; us (excl.)".

## raizes-nao-adjetivas

- `garam`: QA1219-A9: substantivos concretos da lista de raízes comuns (garam = «sal»).

## palavras-fixas

- Verbos com prefixo meN- (não devem ser tratados como substantivo).
- Verbos com clíticos pronominais (ku- / ke-).
- Substantivos (não devem ser verbos).
- Verbos que caíam como substantivo (prefixo meN-).
- Substantivos derivados com sufixo -an.
- Substantivos compostos com reduplicação.
- Partículas enclíticas e classes fechadas.
- Palavras com inicial maiúscula que NÃO são nomes próprios.
- Advérbio de negação.

## afixos-bloqueados

- `tulis`: Overgeneration morfológica: formas não atestadas no indonésio padrão.
- `jalan`: Overgeneration morfológica: formas não atestadas/artificiais geradas mecanicamente na tabela de jalan.
- `bukan`: Bloquear remoção de sufixo '-an' em 'bukan' (ERR-556).

## glosas-celulas

- `*`: kita: Tabela de pronomes exibia sub-glosa 'nós (excl.)' em kami, mas omitia 'nós (incl.)' em kita.; kasih: Cabeçalho de dikasihi/kasih classifica como VERBO (VOZ ATIVA/PASSIVA) mas trazia glosa nominal 'amor' sem 'amar'.

## negacoes

- `bukan`: ERR-556: impedir que a partícula de negação 'bukan' caia em stemming '-an' gerando raiz fictícia 'buk' e paradigma inexistente 'mengebuk/dibuk'.
