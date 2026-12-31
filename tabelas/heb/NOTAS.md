# Notas das tabelas (heb)

Por que certas entradas são como são. JSON não aceita comentário, então eles ficam aqui.

## classes-corrigidas

- `ברא`: hebraico (chaves sem niqqud; correctedPos also testa a forma raspada)
- `בָּרָא`: Formas vocalizadas (niqqud preservado): a chave exata vence sempre.
- `לָרָקִיעַ`: Clítico + substantivo: a forma não é só preposição nem só substantivo.
- `יְהוָה`: Hebraico: tetragrama e pronomes.

## glosas

- `כָּתְבוּ`: Qatal Pa'al: a chave apontada vence a colisão com o verbete nu do dicionário (כתבו = imperativo, כתבה = "esta escritura").
- `יִכְתֹב`: Yiqtol Pa'al: o esqueleto nu do dicionário é Nif'al/jussivo e תכתבו traz um "!" espúrio. A curadoria apontada vence as duas colisões.
- `לָתֵת`: Glosas curadas de Ml 2:2 (scriptorium-grammar@9d9c19d). שָׂמִים é o particípio de שׂים ("pondo"), NÃO os céus (שָׁמַיִם).
- `דִּבֶּר`: Homógrafo verbal Pi'el 'דִּבֶּר' exibia glosa nominal '= palavra' no cabeçalho de VERBO · 7 BINYANIM.

## glosas-prioritarias

- `כָּתְבוּ`: Qatal Pa'al de כתב: as formas apontadas casam no dicionário com as chaves nuas (כתבו = "write!", כתבה = "this Scripture"). Na célula do pretérito a leitura é verbal, não imperativo nem substantivo.
- `יִכָּתֵב`: QA 2.4: Nif'al Futuro (passivo) e demais formas apontadas de כתב
- `לֵוִי`: QA 3.2: Êxodo 2 (sem vazamento indonésio)

## raizes

- `יספ`: Raízes que dão sentido a nomes próprios (cartão do nome linka para elas). Chaves em forma MEDIAL (פ/מ/נ, sem finais ף/ם/ן), pois a busca normaliza.
- `דבר`: Cabeçalho do verbo דבר exibia '= palavra' (glosa do substantivo דָּבָר) em vez de '= falar'.
- `נגד`: Verbo פ״נ no Hif'il 'הִגִּיד' recebia raiz falsa 'הגד' (prefixo ה tratado como 1ª radical), gerando formas corrompidas como 'הֶהֱגִּיד' (hehegid).

## substantivos

- `רשע`: QA1219-A7: Sl 1 e Gn 1:2.

## wayyiqtol-irregular

- `עשה`: QA1219-A8: ל״ה apocopado no wayyiqtol (וַיַּעַשׂ, não *וַיִּעְשֶׂה).

## palavras-fixas

- Verbos (wayyiqtol, qatal, particípios, infinitivos).
- QA1219-A7: Sl 1:2 e 1:5.
- Substantivos / nomes próprios.
- Partículas / cards específicos.
- Adjetivos.
- Substantivos.
- ERR-126/GRAM-76/ERR-134 (QA): nome divino, pronome e formas com sufixo/wayyiqtol.
- Conjunção aramaica.
- ERR-151: demonstrativos aramaicos (Daniel, Esdras), não pronome pessoal.

## glosas-celulas

- `*`: הִמְלִיךְ: Hif'il 3ª ms de מלך (3× no corpus) estava sem glosa PT.; וַיַּמְלֵךְ: Vav-consecutivo Hif'il de מלך (5× no corpus) estava sem glosa PT.; וַיַּמְלִיכוּ: Vav-consecutivo Hif'il 3ª pl de מלך (11× no corpus) estava sem glosa PT.; נִשְׁמַר: Nif'al qatal 3ª ms de שמר (1× no corpus) estava sem glosa PT.; תִּשָּׁמֵר: Nif'al yiqtol 2ª ms de שמר exibia glosa ativa 'guardarás' em vez de reflexiva/passiva.; אֱלֹהַי: Sufixo 1ª sg de אֱלֹהִים (53× no corpus) estava sem glosa PT.; אֱלֹהֶיהָ: Sufixo 3ª fs de אֱלֹהִים (5× no corpus) estava sem glosa PT.; אֱלֹהֵיהֶם: Sufixo 3ª mpl de אֱלֹהִים (63× no corpus) estava sem glosa PT.; אֱלֹהֵיהֶן: Sufixo 3ª fpl de אֱלֹהִים (2× no corpus) estava sem glosa PT.
- `בָּרָא`: Auditoria 30/12: corrigir tempo de יִבְרָא ('ele cria' -> 'ele criará') e imperativo בְּרָא ('criou; criar' -> 'cria!')
- `שָׁמַר`: Auditoria 30/12: remover tag técnica inglesa '(Qal imp. mpl)' em שִׁמְרוּ, completar תִּשְׁמֹר e desambiguar particípio Nifal נִשְׁמָר
- `מֶלֶךְ`: Auditoria 30/12: incluir artigo definido na glosa de הַמְּלָכִים ('reis' -> 'os reis')

## adjetivos

- `גדל`: 'גָּדוֹל' era reconhecido como ADJETIVO mas exibia 'Forma flexionada sem lematização automática' sem paradigma m.sg/f.sg/m.pl/f.pl.

## verbos-atestados

- Gerada por `scripts/gerar-verbos-atestados-heb.ts`. O texto é o Códice de Leningrado (WLC, domínio público) e a análise morfológica é do Open Scriptures Hebrew Bible, licença CC BY 4.0 (https://hb.openscriptures.org). A licença pede que o crédito apareça: não remover esta nota.
- `b`: binyanim que ocorrem (q Pa'al, N Nif'al, p Pi'el, P Pu'al, h Hif'il, H Huf'al, t Hitpa'el). `f`: só as células em que o texto difere do modelo regular.
