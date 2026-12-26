# Notas das tabelas (zh)

Por que certas entradas são como são. JSON não aceita comentário, então eles ficam aqui.

## classe-por-palavra

- `起初`: ERR-75: segmentos do Intl.Segmenter('zh') que não batem com chaves do dicionário e precisam de classe curada.
- `有福`: ERR-124/142 (QA): classe no cabeçalho.

## classes-corrigidas

- `地`: chinês: 說/说 marcados como NOUN antes de VERB + palavras ausentes do dicionário ERR-124: 地 sozinho é o substantivo «terra» (dì); a partícula -地 só vive em compostos.
- `創造`: chinês
- `這`: 這/这 é demonstrativo com valor pronominal na CUV; o tagger marcou DET e o popup passava a exibir "artigo" depois de carregar o verbete.

## classes-fechadas-membros

- `particle`: CUV é texto tradicional: 過/嗎, não 过/吗, aparecem na tabela.

## leituras

- `為甚麼`: ERR-75: polifônicos da CUV — leitura contextual, não a padrão do pinyin-pro.

## glosas

- `愛`: O cabeçalho de 愛 (VERBO) exibia apenas '= amor' (substantivo), divergindo da tabela Caracteres ('amar; amor').
- `信`: O cabeçalho de 信 (VERBO) priorizava substantivos ('fé; confiança; crer; carta') antes do verbo 'crer', divergindo da tabela Caracteres.
