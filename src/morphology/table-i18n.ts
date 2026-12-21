// Tradução do "cromo" das tabelas de gramática (captions, seções, cabeçalhos,
// rótulos, kind labels, notas) para o idioma do site. As FORMAS nunca são
// traduzidas — só texto estrutural em português. Sem match → mantém original.

const EXACT: Record<string, string> = {
  'A palavra': 'The word',
  'Advérbio': 'Adverb',
  'Artigo definido': 'Definite article',
  'Artículos definidos e indefinidos': 'Definite and indefinite articles',
  'Casos dos pronomes pessoais (ego · tu)': 'Personal pronoun cases (ego · tu)',
  'Casos dos pronomes pessoais (ego · tu · sui)': 'Personal pronoun cases (ego · tu · sui)',
  'Conjunção': 'Conjunction',
  'Conjugação': 'Conjugation',
  'Cópula': 'Copula',
  'Declinação de is, ea, id (ele, ela, este)': 'Declension of is, ea, id (he, she, it)',
  'Declinação de qui, quae, quod (que, o qual / quem)': 'Declension of qui, quae, quod (who, which)',
  'Demonstrativpronomen': 'Demonstrative pronoun',
  'Déterminants': 'Determiners',
  'Existência': 'Existence verb',
  'Forma não analisada': 'Unanalyzed form',
  'Forma arcaica (KJV)': 'Archaic form (KJV)',
  'Nome + partícula': 'Noun + particle',
  'Numeral': 'Numeral',
  'Optativo': 'Optative',
  'Palavra': 'Word',
  'Partícula / pronome': 'Particle / pronoun',
  'Partícula relativa': 'Relative particle',
  'Plurais quebrados (padrões)': 'Broken plurals (patterns)',
  'Preposição': 'Preposition',
  'Contração': 'Contraction',
  'Plurale tantum': 'Plurale tantum',
  'Preposição + sufixo': 'Preposition + suffix',
  'Pronome / adjetivo': 'Pronoun / adjective',
  'Pronome possessivo': 'Possessive pronoun',
  'Pronome recíproco': 'Reciprocal pronoun',
  'Sufixos pronominais': 'Pronominal suffixes',
  'Vav-consecutivo (wayyiqtol)': 'Vav-consecutive (wayyiqtol)',
  'Verbo defectivo': 'Defective verb',
  '3ª declinação': '3rd declension',
  '助詞 (partículas)': '助詞 (particles)',
  // pessoas / números
  '1ª sg': '1sg',
  '2ª sg': '2sg',
  '3ª sg': '3sg',
  '1ª pl': '1pl',
  '2ª pl': '2pl',
  '3ª pl': '3pl',
  '2ª sg m': '2sg m',
  '2ª sg f': '2sg f',
  '3ª sg m': '3sg m',
  '3ª sg f': '3sg f',
  '2ª pl m': '2pl m',
  '2ª pl f': '2pl f',
  '3ª pl m': '3pl m',
  '3ª pl f': '3pl f',
  '2ª ms': '2ms',
  '3ª ms': '3ms',
  '3ª mpl': '3mpl',
  // casos
  nominativo: 'nominative',
  genitivo: 'genitive',
  dativo: 'dative',
  acusativo: 'accusative',
  ablativo: 'ablative',
  vocativo: 'vocative',
  instrumental: 'instrumental',
  preposicional: 'prepositional',
  // vozes / categorias
  ativo: 'active',
  médio: 'middle',
  passivo: 'passive',
  'médio-passivo': 'middle-passive',
  forma: 'form',
  tempo: 'tense',
  modo: 'mood',
  categoria: 'category',
  número: 'number',
  caso: 'case',
  pessoa: 'person',
  gênero: 'gender',
  grau: 'degree',
  tipo: 'type',
  classe: 'class',
  voz: 'voice',
  exemplo: 'example',
  'forma no texto': 'form in text',
  clíticos: 'clitics',
  ativa: 'active',
  passiva: 'passive',
  'ativa + -kan': 'active + -kan',
  'ativa + -i': 'active + -i',
  'passiva + -kan': 'passive + -kan',
  'passiva + -i': 'passive + -i',
  'acidental (ter-)': 'accidental (ter-)',
  'intransitiva (ber-)': 'intransitive (ber-)',
  'forma com per-': 'per- form',
  'causativa (memper-)': 'causative (memper-)',
  'nominalização (peN-)': 'nominalization (peN-)',
  'nominalização + -an': 'nominalization + -an',
  'abstrato (ke-…-an)': 'abstract noun (ke-…-an)',
  'superlativo (ter-)': 'superlative (ter-)',
  binyan: 'binyan',
  dual: 'dual',
  singular: 'singular',
  plural: 'plural',
  masculino: 'masculine',
  feminino: 'feminine',
  neutro: 'neuter',
  'masc.': 'masc.',
  'fem.': 'fem.',
  positivo: 'positive',
  comparativo: 'comparative',
  superlativo: 'superlative',
  demonstrativo: 'demonstrative',
  interrogativo: 'interrogative',
  relativo: 'relative',
  sujeito: 'subject',
  objeto: 'object',
  'possessivo adj.': 'possessive adj.',
  'possessivo pron.': 'possessive pron.',
  reflexivo: 'reflexive',
  possessivo: 'possessive',
  '3ª': '3rd',
  independente: 'independent',
  sufixo: 'suffix',
  'sufixo (-i/-ka…)': 'suffix',
  predicativo: 'predicative',
  significado: 'meaning',
  posição: 'position',
  formas: 'forms',
  // tempos como rótulo de linha
  futuro: 'future',
  condicional: 'conditional',
  condizionale: 'conditional',
  presente: 'present',
  passado: 'past',
  perfeito: 'perfect',
  imperfeito: 'imperfect',
  imperfetto: 'imperfect',
  imperativo: 'imperative',
  infinitivo: 'infinitive',
  infinito: 'infinitive',
  gerúndio: 'gerund',
  gerundio: 'gerund',
  gerundivo: 'gerundive',
  particípio: 'participle',
  participio: 'participle',
  'fut. presente': 'future',
  'fut. pretérito': 'conditional',
  'fut. perf.': 'future perfect',
  'pres. perf.': 'present perfect',
  'pass. perf.': 'past perfect',
  'pres. cont.': 'present continuous',
  'pass. cont.': 'past continuous',
  'm-q-perfeito': 'pluperfect',
  aoristo: 'aorist',
  'aor. ativo': 'aorist active',
  'aor. médio': 'aorist middle',
  'aor. passivo': 'aorist passive',
  'pres. ativo': 'present active',
  'pres. m/p': 'present mid./pass.',
  'konj. I': 'subj. I',
  'konj. II': 'subj. II',
  'futuro I': 'future I',
  'futuro II': 'future II',
  'imperativo sg': 'sg. imperative',
  'imperativo pl': 'pl. imperative',
  'imperativo tú': 'imperative tú',
  'imperativo vosotros': 'imperative vosotros',
  'imperativo Ud.': 'imperative Ud.',
  'imperativo Uds.': 'imperative Uds.',
  'imperativo 2ª f': '2nd f imperative',
  'imperativo 2ª m': '2nd m imperative',
  'imperativo 2ª pl m': '2nd pl m imperative',
  'particípio ativo': 'active participle',
  'particípio passado': 'past participle',
  'particípio passivo': 'passive participle',
  'part. futuro': 'future participle',
  'part. perfeito': 'perfect participle',
  'part. presente': 'present participle',
  'particípio I': 'participle I',
  'particípio II': 'participle II',
  'inf. futuro': 'future infinitive',
  'inf. perfeito': 'perfect infinitive',
  'inf. presente': 'present infinitive',
  'subj. imperfeito': 'imperfect subjunctive',
  'subj. presente': 'present subjunctive',
  'ex.: 1ª sg': 'e.g. 1sg',
  masdar: 'masdar',
  'masdar (nome verbal)': 'masdar',
  'após der/die/das': 'after der/die/das',
  'após ein/mein': 'after ein/mein',
  'sem artigo': 'no article',
  'masculino (provável)': 'masculine (likely)',
  'feminino (provável)': 'feminine (likely)',
  'masculino / feminino (indefinido)': 'masculine / feminine (unsure)',
  'masculino / feminino (ver dicionário)': 'masculine / feminine (see dictionary)',
  'comum de dois gêneros': 'common gender',
  'masc./fem. em -ь (ver dicionário)': '-ь masc./fem. (see dictionary)',
  // seções
  Indicativo: 'Indicative',
  Condicional: 'Conditional',
  'Conjuntivo (Konjunktiv)': 'Subjunctive',
  'Imperativo · infinitivo · particípio': 'Imperative · infinitive · participle',
  'Imperativo · formas nominais': 'Imperative · nominal forms',
  'Imperativo · forme nominali': 'Imperative · nominal forms',
  Subjuntivo: 'Subjunctive',
  'Subjuntivo (congiuntivo)': 'Subjunctive',
  'Indicativo · infectum (presente)': 'Infectum indicative (present)',
  'Indicativo · perfectum (passado)': 'Perfectum indicative (past)',
  Substantivo: 'Noun',
  'Substantivo (الأسماء)': 'Noun',
  Adjetivo: 'Adjective',
  Verbo: 'Verb',
  'Verbo (تصريف الأفعال)': 'Verb',
  Pronome: 'Pronoun',
  // kind labels
  'Verbo regular em -ω': 'Regular -ω verb',
  'Verbo contrato': 'Contract verb',
  'Verbo depoente': 'Deponent verb',
  'Verbo irregular / em -μι': 'Irregular / -μι verb',
  'Verbo depoente (forma passiva, sentido ativo)': 'Deponent verb (passive form, active meaning)',
  'Verbo · 7 binyanim': 'Verb · 7 binyanim',
  'Verbo · 1ª conjugação (-āre)': '1st-conjugation verb (-āre)',
  'Verbo · 2ª conjugação (-ēre)': '2nd-conjugation verb (-ēre)',
  'Verbo · 3ª conjugação (-ere)': '3rd-conjugation verb (-ere)',
  'Verbo · 4ª conjugação (-īre)': '4th-conjugation verb (-īre)',
  'Verbo · 3ª conjugação em -io (capio)': '3rd-io conjugation verb (capio)',
  'Verbo fraco (regular)': 'Weak (regular) verb',
  'Verbo forte': 'Strong verb',
  'Verbo irregular': 'Irregular verb',
  'Verbo modal / auxiliar': 'Modal / auxiliary verb',
  'Substantivo (declinação)': 'Noun (declension)',
  'Verbo (conjugação regular)': 'Regular verb',
  'Verbo (conjugação)': 'Verb',
  'Verbo I forma (são)': 'Form-I verb (sound)',
  'Verbo (fraco/geminado — aproximado)': 'Weak/geminate verb (approximate)',
  'Verbo (voz ativa/passiva)': 'Verb (active/passive voice)',
  'Kata dasar (raiz)': 'Root word (kata dasar)',
  'Nome próprio': 'Proper noun',
  Partícula: 'Particle',
  // notas do indonésio (texto integral)
  'meN- = voz ativa; di- = passiva; ter- = acidental/passiva sem agente; ber- = estado/ação intransitiva; -kan/-i = transitivizadores; -lah = imperativo/ênfase.':
    'meN- = active voice; di- = passive; ter- = accidental/agentless passive; ber- = stative/intransitive; -kan/-i = transitivizers; -lah = imperative/emphasis.',
  'Plural por reduplicação plena (buku-buku = livros).':
    'Plural by full reduplication (buku-buku = books).',
  '-ku/-mu/-nya = meu/teu/seu (enclíticos).': '-ku/-mu/-nya = my/your/his (enclitics).',
  'Comparação com lebih (mais) / paling (o mais); ter- = o mais (superlativo preso).':
    'Comparison with lebih (more) / paling (most); ter- = most (bound superlative).',
  'Kata dasar: os afixos abaixo são derivacionais (formam palavras novas), não flexão obrigatória.':
    'Kata dasar: the affixes below are derivational (they form new words), not obligatory inflection.',
  'saya/anda = formal; kami = nós (excl.), kita = nós (incl.); -ku/-mu/-nya também marcam objeto e definitude.':
    'saya/anda = formal; kami = we (excl.), kita = we (incl.); -ku/-mu/-nya also mark object and definiteness.',
  'Palavra invariável (preposição, conjunção, pronome relativo, advérbio ou auxiliar).':
    'Invariable word (preposition, conjunction, relative pronoun, adverb or auxiliary).',
  'Nome próprio: sem plural nem comparação (possessivos mantidos).':
    'Proper noun: no plural or comparison (possessives kept).',
  'no texto': 'as written',
  ocorrência: 'occurrence',
  'proclítico ku- (eu)': 'proclitic ku- (I)',
  'proclítico kau- (tu)': 'proclitic kau- (you)',
  'ku- + -kan (eu)': 'ku- + -kan (I)',
  'kau- + -kan (tu)': 'kau- + -kan (you)',
  // notas (texto integral)
  '-ος pode ser substantivo masculino ou adjetivo. Acima: as duas leituras.':
    '-ος can be a masculine noun or an adjective. Both readings above.',
  'Adjetivo longo (declinável); curto é predicativo (нов, нова).':
    'Long adjective (declinable); short form is predicative (нов, нова).',
  'Advérbio em -mente (invariável).': '-mente adverb (invariable).',
  'Alternância г→ж (могу/можешь). Sem imperativo.': 'г→ж alternation (могу/можешь). No imperative.',
  'Aoristo 1º transitivo («pus de pé»); aoristo 2º/perfeito intransitivo («estou de pé»).':
    '1st aorist transitive ("stood [sth] up"); 2nd aorist/perfect intransitive ("I stand").',
  'Atemático no presente/imperfeito; regular (sigmatico) no futuro/aoristo.':
    'Athematic in present/imperfect; regular (sigmatic) in future/aorist.',
  'Auxiliar com particípio concordado (è venuta).':
    'Auxiliary with agreeing participle (è venuta).',
  'Auxiliar da maioria dos verbos (ho creduto).': 'Auxiliary of most verbs (ho creduto).',
  'Auxiliar da maioria dos verbos (j’ai cru).': 'Auxiliary of most verbs (j’ai cru).',
  'Auxiliar de todos os perfeitos (he amado). Existencial invariável: hay, había, hubo, habrá.':
    'Auxiliary of all perfects (he amado). Invariable existential: hay, había, hubo, habrá.',
  'Auxiliar do perfeito da maioria dos verbos (er hat geglaubt).':
    'Perfect auxiliary of most verbs (er hat geglaubt).',
  'Auxiliar do perfeito dos verbos de movimento/mudança (er ist gekommen).':
    'Perfect auxiliary of motion/change verbs (er ist gekommen).',
  'Auxiliar dos perfeitos (tenho amado).': 'Perfect auxiliary (tenho amado).',
  'Auxiliar dos tempos compostos com particípio concordado (elle est venue).':
    'Compound-tense auxiliary with agreeing participle (elle est venue).',
  'Casos (إعراب) marcam-se por vogais finais: -ُ nominativo, -َ acusativo, -ِ genitivo.':
    'Cases marked by final vowels: -ُ nominative, -َ accusative, -ِ genitive.',
  'Classe não identificada automaticamente. Confira o lema no dicionário da aba Leitura.':
    'Class not auto-detected. Check the lemma in the Reading tab dictionary.',
  'Classe não identificada. Tente o infinitivo (-are/-ere/-ire) ou o nominativo do substantivo.':
    'Class not identified. Try the infinitive (-are/-ere/-ire) or the noun nominative.',
  'Curto demais para extrair raiz — pode ser partícula ou pronome.':
    'Too short for root extraction — may be a particle or pronoun.',
  'Depoente da 3ª conjugação.': '3rd-conjugation deponent.',
  'Existencial invariável: há, havia, houve, haverá.':
    'Invariable existential: há, havia, houve, haverá.',
  'Feminino da 1ª declinação (puro após ρ/ε/ι; senão pode seguir -η no sg.).':
    '1st-declension feminine (pure after ρ/ε/ι; else may follow -η in sg.).',
  'Forma de perfeito, tradução no presente: «sei».': 'Perfect form, translated as present: "sei".',
  'Forma pode ser adjetivo ou substantivo — ambas as leituras acima.':
    'May be adjective or noun — both readings above.',
  'Forma pode ser adjetivo ou substantivo.': 'May be adjective or noun.',
  'Masculino da 1ª declinação.': '1st-declension masculine.',
  'Mista: singular 1ª conjugação, plural 2ª.': 'Mixed: singular 1st conjugation, plural 2nd.',
  'Modais regem infinitivo sem zu (ich muss gehen). No perfeito com outro verbo usam o “Ersatzinfinitiv”.':
    'Modals take bare infinitive (ich muss gehen). In the perfect with another verb they use the "Ersatzinfinitiv".',
  'Não identifiquei uma raiz trilítera (ex.: כתב, ברא, שמע). Tente a forma base sem prefixos.':
    'No triliteral root identified (e.g.: כתב, ברא, שמע). Try the base form without prefixes.',
  'Não reconheci como substantivo nem como verbo. Tente a forma base.':
    'Not recognized as noun or verb. Try the base form.',
  'O verbo mais irregular do inglês.': 'The most irregular English verb.',
  'Palavra invariável (artigo, conjunção, preposição, advérbio).':
    'Invariable word (article, conjunction, preposition, adverb).',
  'Palavra invariável (artigo, pronome, advérbio, preposição ou conjunção).':
    'Invariable word (article, pronoun, adverb, preposition or conjunction).',
  'Palavra invariável ou pronome (declinação pronominal à parte).':
    'Invariable word or pronoun (pronominal declension aside).',
  'Partícula invariável (preposição, conjunção ou partícula de negação/futuro).':
    'Invariable particle (preposition, conjunction or negation/future particle).',
  'Perfectivo; imperfeito correspondente: давать.': 'Perfective; counterpart: давать.',
  'Perfectivo; imperfeito: брать.': 'Perfective; imperfective: брать.',
  'Plural: +s; -eau→-eaux, -al→-aux (journal→journaux); -s/-x/-z invariáveis.':
    'Plural: +s; -eau→-eaux, -al→-aux (journal→journaux); -s/-x/-z invariable.',
  'Plural: +s; -s/-x/-ch/-sh + -es; consoante+y → -ies; f→-ves (knife→knives).':
    'Plural: +s; -s/-x/-ch/-sh + -es; consonant+y → -ies; f→-ves (knife→knives).',
  'Plural: -o→-i (libro→libri), -a→-e (casa→case), -e→-i (cane→cani).':
    'Plural: -o→-i (libro→libri), -a→-e (casa→case), -e→-i (cane→cani).',
  'Plural: -s; -m→-ns, -l→-is, -r/-z→-es; -ão→-ãos/-ães/-ões.':
    'Plural: -s; -m→-ns, -l→-is, -r/-z→-es; -ão→-ãos/-ães/-ões.',
  'Verbo em -ire com infixo -isc- (finisco, finisci…). Verbo regular.':
    '-ire verb with -isc- infix (finisco, finisci…). Regular verb.',
  'würd- + infinitivo forma o “Konjunktiv-Ersatz” (ich würde gehen). Passiva: werden + part. II.':
    '"würd-" + infinitive forms the "Konjunktiv-Ersatz" (ich würde gehen). Passive: werden + past participle.',
  'Plural regular: -s após vogal átona, -es após consoante (árbol→árboles), -z→-ces (luz→luces).':
    'Regular plural: -s after unstressed vowel, -es after consonant (árbol→árboles), -z→-ces (luz→luces).',
  'Presente quase não se usa (frase nominal: он дома). Futuro: буду/будешь… + infinitivo ou forma bound.':
    'Present rarely used (nominal sentence: он дома). Future: буду/будешь… + infinitive.',
  'Pretérito e imperfeito do subjuntivo de ser e ir são idênticos (fui, fosse).':
    'Preterite and imperfect subjunctive of ser and ir are identical (fui, fosse).',
  'Pretérito e subjuntivo -ra de ser e ir são idênticos (fui, fuera) — só o contexto distingue.':
    'Preterite and -ra subjunctive of ser and ir are identical (fui, fuera) — context distinguishes.',
  'Progressivo: stare + gerúndio (sto leggendo).': 'Progressive: stare + gerund (sto leggendo).',
  'Rege infinitivo (possum facere “posso fazer”).': 'Takes infinitive (possum facere "I can do").',
  'Se for adjetivo de 3 terminações com fem. em -α, ajuste mental η→α.':
    'For 3-ending adjectives with fem. -α, mentally adjust η→α.',
  'Supletivo (vado/andiamo/andrò).': 'Suppletive (vado/andiamo/andrò).',
  'Supletivo (vais/allons/irai). Futuro próximo: aller + infinitivo.':
    'Suppletive (vais/allons/irai). Near future: aller + infinitive.',
  'Supletivo (vou/ia/fui).': 'Suppletive (vou/ia/fui).',
  'Supletivo: voy (presente) / fui (pretérito, igual ao de ser).':
    'Suppletive: voy (present) / fui (past, same as ser).',
  'Verbo atemático: sem vogal temática; memorizar as formas.':
    'Athematic verb: no theme vowel; memorize the forms.',
  'Verbo com alternância vocálica ou tema forte (ver notas por tempo).':
    'Vowel-alternating or strong-stem verb (see notes per tense).',
  'Verbo em -ire com infixo -isc- (finisco, finisci…).':
    '-ire verb with -isc- infix (finisco, finisci…).',
  'Verbo em -μι com reduplicação no presente (δι-δω-).':
    '-μι verb with present reduplication (δι-δω-).',
  'Verbo em -μι com reduplicação no presente (τι-θη-).':
    '-μι verb with present reduplication (τι-θη-).',
  'Verbo em -μι fora da lista de irregulares frequentes: veja o Wiktionary para a tabela completa; o padrão segue reduplicação + alternância de tema.':
    '-μι verb outside the frequent-irregular list: see Wiktionary for the full table; the pattern is reduplication + stem alternation.',
  'Verbo irregular de tema alternante.': 'Stem-alternating irregular verb.',
  'Verbo regular (sufixo verbal).': 'Regular verb (verbal suffix).',
  'Verbo regular.': 'Regular verb.',
  'würde- + infinitivo forma o “Konjunktiv-Ersatz” (ich würde gehen). Passiva: werden + part. II.':
    '"würd-" + infinitive forms the "Konjunktiv-Ersatz" (ich würde gehen). Passive: werden + past participle.',
  'Konjunktiv I (discurso indireto) deriva do presente; II (irreal, “se…”) deriva do pretérito com umlaut nos fortes (käme, gäbe).':
    'Konjunktiv I (indirect speech) derives from the present; II (unreal, "if…") from the past with umlaut in strong verbs (käme, gäbe).',
  'Futuro I = werden + infinitivo; futuro II = werden + particípio II + sein/haben.':
    'Futuro I = werden + infinitive; futuro II = werden + past participle + sein/haben.',
  'Perfeito = haben + particípio II; mais-que-perfeito = hatte + particípio II.':
    'Perfect = haben + past participle; pluperfect = hatte + past participle.',
  'Perfeito = sein + particípio II; mais-que-perfeito = war + particípio II.':
    'Perfect = sein + past participle; pluperfect = war + past participle.',
  'Perfeitos com haber + particípio (he amado); progressivo com estar + gerúndio.':
    'Perfects with haber + participle (he amado); progressive with estar + gerund.',
  'Perfeitos com avoir/être + particípio (j’ai cru, elle est venue).':
    'Perfects with avoir/être + participle (j’ai cru, elle est venue).',
  'Perfeitos com avoir/être + particípio.': 'Perfects with avoir/être + participle.',
  'Perfeitos com avere/essere + particípio (ho creduto, è venuto).':
    'Perfects with avere/essere + participle (ho creduto, è venuto).',
  'Perfeitos com avere/essere + particípio.': 'Perfects with avere/essere + participle.',
  'Perfeitos com ter/haver + particípio (tenho amado).':
    'Perfects with ter/haver + participle (tenho amado).',
  'Perfeitos com ter/haver + particípio.': 'Perfects with ter/haver + participle.',
  'Monossílabos: -er/-est; longos: more/most.': 'Short: -er/-est; long: more/most.',
  'Grau: más/menos + adjetivo; superlativo el/la más…; -ísimo (buenísimo).':
    'Degree: más/menos + adjective; superlative el/la más…; -ísimo (buenísimo).',
  'Grau: plus/moins + adjetivo; superlativo le/la/les plus…; meilleur (melhor), pire (pior).':
    'Degree: plus/moins + adjective; superlative le/la/les plus…; meilleur (better), pire (worse).',
  'Grau: più/meno + adjetivo; superlativo il più…; migliore (melhor), peggiore (pior).':
    'Degree: più/meno + adjective; superlative il più…; migliore (better), peggiore (worse).',
  'Grau: mais/menos + adjetivo; superlativo o/a mais…; melhor, pior, maior, menor.':
    'Degree: mais/menos + adjective; superlative o/a mais…; melhor, pior, maior, menor.',
  '1ª conjugação (-ать/-ять/-еть).': '1st conjugation (-ать/-ять/-еть).',
  '2ª conjugação (-ить).': '2nd conjugation (-ить).',
  'Com prefixo perfectivo: só passado + futuro (presente morfológico = futuro: я прочитаю). Sem presente.':
    'With perfectivizing prefix: past + future only (morphological present = future: я прочитаю). No present.',
  'Imperfectivo: presente + futuro composto (буду читать) + passado.':
    'Imperfective: present + compound future (буду читать) + past.',
  'Acusativo = nominativo (inanimado) ou genitivo (animado).':
    'Accusative = nominative (inanimate) or genitive (animate).',
  'Duro (-ый) × mole (-ий, após sibilante). Comparativo: -ее (новее); superlativo самый + adjetivo.':
    'Hard (-ый) vs soft (-ий, after sibilants). Comparative: -ее (новее); superlative самый + adjective.',
  'Masc. segue день; fem. segue ночь.': 'Masc. follows день; fem. follows ночь.',
  '2ª declinação masculina: consoante (стол, закон).':
    'Masculine 2nd declension: consonant (стол, закон).',
  'Neutros em -о/-е (слово, поле).': 'Neuters in -о/-е (слово, поле).',
  '1ª declinação: femininos em -а/-я (книга, земля).':
    '1st declension: feminines in -а/-я (книга, земля).',
  '-ь pode ser masculino (день) ou feminino (ночь) — ver dicionário.':
    '-ь can be masculine (день) or feminine (ночь) — see dictionary.',
  'Auxiliar de continuous (is coming) e passiva (was written).':
    'Continuous auxiliary (is coming) and passive (was written).',
  'Sufixos após o tema فَعَلَ: -تُ، -تَ، -تِ، ـَ، -َتْ، -نَا، -تُمْ، -تُنَّ، -وا، -نَ.':
    'Suffixes after the فَعَلَ stem: -تُ، -تَ، -تِ، ـَ، -َتْ، -نَا، -تُمْ، -تُنَّ، -وا، -نَ.',
  'Prefixos أ/ت/ي/ن + tema يَفْعُلُ; 2ª fsg e plurais masculinos levam -نَ (نَّرفع).':
    'Prefixes أ/ت/ي/ن + يَفْعُلُ stem; 2nd fsg and masculine plurals take -نَ.',
  'Raiz fraca/geminada: formas reais alternam (قال/يقول، مدّ/يمدّ) — acima o esquema são.':
    'Weak/geminate root: real forms alternate (قال/يقول، مدّ/يمدّ) — scheme above is for sound roots.',
  'идти (numa direção) × ходить (vai-e-vem). Passado supletivo шёл.':
    'идти (one direction) × ходить (back-and-forth). Suppletive past шёл.',
  'Artigo definido — declinação completa': 'Definite article — full declension',
  'Artigo indefinido (ou indefinido substantivo)':
    'Indefinite article (or substantival indefinite)',
  Artigos: 'Articles',
  Artigo: 'Article',
  Artículos: 'Articles',
  Articoli: 'Articles',
  Artikel: 'Article',
  'Артикль (russo: não tem)': 'Article (Russian has none)',
  'המילה האומתת (o artigo definido)': 'ה־ — the definite article',
  'أداة التعريف (o artigo definido)': 'أداة التعريف — the definite article',
  'Tidak ada artikel (não há artigo)': 'Tidak ada artikel (no article)',
  '没有冠词 (não há artigo)': '没有冠词 (no article)',
  '冠詞なし (não há artigo)': '冠詞なし (no article)',
  '前置き詞なし (não há preposição)': '前置き詞なし (no preposition)',
  '人称代名詞 (pronomes pessoais)': '人称代名詞 (personal pronouns)',
  '集合代名詞 (pronomes coletivos: o "plural" do japonês)':
    '集合代名詞 (collective pronouns: the Japanese "plural")',
  '指示代名詞 (demonstrativos e interrogativos)': '指示代名詞 (demonstratives and interrogatives)',
  '不定代名詞 (pronomes indeterminados)': '不定代名詞 (indefinite pronouns)',
  '助詞 (partículas) — a peça central da gramática': '助詞 (particles) — the core of the grammar',
  '紛らわしい助詞の対 (os pares que o iniciante confunde)':
    '紛らわしい助詞の対 (the pairs beginners mix up)',
  'Partículas (negação, modalidade e ênfase)':
    'Particles (negation, modality, and emphasis)',
  'Declinação de ipse, ipsa, ipsum (o mesmo, ele mesmo)':
    'Declension of ipse, ipsa, ipsum (himself, the very one)',
  'Declinação de hic, haec, hoc (este, esta, isto)':
    'Declension of hic, haec, hoc (this)',
  'Artigos — definição por gênero e número':
    'Articles — gender and number agreement',
  'Personalpronomen — Kasus (declinação por caso)':
    'Personal pronouns — case declension',
  'Declinação — он / она / оно / они':
    'Declension — он / она / оно / они',
  'Advérbios e partículas invariáveis':
    'Invariable adverbs and particles',
  'ה"א הידיעה (o artigo definido)':
    'ה"א הידיעה (the definite article)',
  '관사 없음 (não há artigo)':
    '관사 없음 (no articles)',
  '대명사 (pronomes pessoais e honoríficos)':
    '대명사 (personal and honorific pronouns)',
  '전치사 없음 (não há preposição)':
    '전치사 없음 (no prepositions)',
  '조사 (partículas que declaram função na frase)':
    '조사 (case particles marking sentence function)',
  '보조사 (partículas que se somam a outra partícula)':
    '보조사 (auxiliary particles stacked on other particles)',
  '접속사 (conjunções independentes, escritas com espaço)':
    '접속사 (independent conjunctions, written with a space)',
  '접속 어미 (desinências de ligação — a mesma função, colada ao verbo)':
    '접속 어미 (connective verb endings — same role, attached to the verb)',
  '고유어 수 (nativo — para pessoas e para o que não se conta um a um)':
    '고유어 수 (native Korean numerals — for people and general counting)',
  '接続詞・接続助詞 (conjunções e partículas conjuntivas)':
    '接続詞・接続助詞 (conjunctions and conjunctive particles)',
  '仮定 (os três "se", lado a lado)': '仮定 (the three "if", side by side)',
  '万進法 (a escala a partir de dez)': '万進法 (the scale from ten up)',
  'Sino-japonês (com contador)': 'Sino-Japanese (with counter)',
  'Nativo (itens soltos)': 'Native (loose items)',
  'De qual pronome vem': 'Which pronoun it comes from',
  'O que indica': 'What it indicates',
  Educado: 'Polite',
  'Íntimo ou falado': 'Intimate or colloquial',
  'Exemplo de escrita': 'Written example',
  'Pronomes pessoais': 'Personal pronouns',
  'Pronomes possessivos': 'Possessive pronouns',
  'Pronomes demonstrativos, interrogativos e relativos':
    'Demonstrative, interrogative and relative pronouns',
  Pronomes: 'Pronouns',
  'Pronomes demonstrativos e relativos': 'Demonstrative and relative pronouns',
  'Pronomes possessivos e demonstrativos': 'Possessive and demonstrative pronouns',
  'Pronomes oblíquos tônicos': 'Oblique (stressed) pronouns',
  'Demonstrativpronomen — derselbe/dieselbe/dasselbe':
    'Demonstrative pronouns — derselbe/dieselbe/dasselbe',
  Местоимения: 'Местоимения (pronouns)',
  '人称代词 (pronomes pessoais)': '人称代词 (personal pronouns)',
  '指示代词与疑问代词 (demonstrativos e interrogativos)':
    '指示与疑问代词 (demonstrative and interrogative)',
  '代名詞 (pronomes)': '代名詞 (pronouns)',
  '인칭대명사 (pronomes pessoais)': '인칭대명사 (personal pronouns)',
  'Pronomes pessoais (hebraico)': 'Personal pronouns (Hebrew)',
  'الضمائر (pronomes)': 'الضمائر (pronouns)',
  'Kata ganti (pronomes)': 'Kata ganti (pronouns)',
  'Preposições e os casos que regem': 'Prepositions and the case they govern',
  'Preposições latinas e o caso que regem': 'Latin prepositions and the case they govern',
  'Preposições principais': 'Main prepositions',
  'Common English prepositions': 'Common English prepositions',
  Preposições: 'Preposições',
  Prépositions: 'Prepositions',
  Preposizioni: 'Preposizioni',
  'Präpositionen (Auswahl)': 'Präpositionen (Auswahl)',
  Предлоги: 'Предлоги (prepositions)',
  'Preposições de uma letra': 'One-letter prepositions',
  'حروف الجر (preposições)': 'حروف الجر (prepositions)',
  'Kata depan (preposições)': 'Kata depan (prepositions)',
  '介词 (preposições)': '介词 (prepositions)',
  '当 dāng: verbo ou conjunção?': '当 dāng — verb or conjunction?',
  '結構助詞 (partículas estruturais)': '結構助詞 (structural particles)',
  '语气助词 (partículas de atitude)': '语气助词 (stance particles)',
  '其他助词 (outras partículas)': '其他助词 (other particles)',
  '两 liǎng: o "dois" do classifier': '两 liǎng — the "two" before a classifier',
  '助詞 (partículas funcionais)': '助詞 (particles)',
  'Conjunções gregas mais usadas no Novo Testamento':
    'The most common Greek conjunctions in the New Testament',
  'Conjunções latinas': 'Latin conjunctions',
  Conjunções: 'Conjunctions',
  Conjunctions: 'Conjunctions',
  Congiunzioni: 'Congiunzioni',
  Konjunktionen: 'Konjunktionen',
  'Konjunktionen (conjunções)': 'Konjunktionen (conjunctions)',
  'Conjunções alemãs': 'German conjunctions',
  'Artikel (artigos)': 'Artikel (articles)',
  'Pronomen (pronomes)': 'Pronomen (pronouns)',
  'Präpositionen (preposições)': 'Präpositionen (prepositions)',
  'Zahlwörter (numerais)': 'Zahlwörter (numerals)',
  Союзы: 'Союзы (conjunctions)',
  'أدوات الربط (conjunções)': 'أدوات الربط (conjunctions)',
  'Kata penghubung (conjunções)': 'Kata penghubung (conjunctions)',
  '连词 (conjunções)': '连词 (conjunctions)',
  '接続詞 (conjunções)': '接続詞 (conjunctions)',
  '접속사 (conjunções)': '접속사 (conjunctions)',
  'Números cardinais (1–10)': 'Cardinal numerals (1–10)',
  'Números cardinais': 'Cardinal numerals',
  'Numerais cardinais': 'Cardinal numerals',
  Numerais: 'Numerals',
  'Numeri cardinali': 'Numeri cardinali (cardinals)',
  Zahlwörter: 'Zahlwörter (numerals)',
  Числительные: 'Числительные (numerals)',
  Números: 'Numerals',
  '数词 (numerais)': '数词 (numerals)',
  '数 (numerais)': '数 (numerals)',
  '수 (numerais)': '수 (numerals)',
  'Bilangan (numerais)': 'Bilangan (numerals)',
  الأرقام: 'الأرقام (numerals)',
  Caso: 'Case',
  'Gênero / número': 'Gender / number',
  'Gênero / número / plural': 'Gender / number',
  Pessoa: 'Person',
  Padrão: 'Pattern',
  Forma: 'Form',
  'Forma-chave': 'Key form',
  Questão: 'Question',
  Pergunta: 'Question',
  Tradução: 'Translation',
  Sentido: 'Meaning',
  'Equivale a': 'Equivalent to',
  'Exemplo no grego': 'Greek example',
  Tipo: 'Type',
  Uso: 'Use',
  Função: 'Function',
  Perto: 'Near',
  Longe: 'Far',
  Leitura: 'Reading',
  Quando: 'When',
  Atitude: 'Stance',
  Nota: 'Note',
  Reflexivo: 'Reflexive',
  'Demonstrativo (pronome)': 'Demonstrative (pronoun)',
  'Demonstrativo (plural)': 'Demonstrative (plural)',
  'Interrogativo (pessoa)': 'Interrogative (person)',
  'Interrogativo (coisa)': 'Interrogative (thing)',
  'Interrogativo (lugar)': 'Interrogative (place)',
  'Interrogativo (modo)': 'Interrogative (manner)',
  'Indefinido (outro)': 'Indefinite (other)',
  '2ª (polido)': '2nd (polite)',
  '2ª (incl.)': '2nd (inclusive)',
  Significado: 'Meaning',
  'Caso regido': 'Case governed',
  Cardinal: 'Cardinal',
  Ordinal: 'Ordinal',
  Número: 'Number',
  Genérico: 'Generic',
  Количественное: 'Cardinal',
  Порядковое: 'Ordinal',
  Число: 'Число',
  Направление: 'Direction',
  Категория: 'Category',
  'O artigo grego é uma palavra declinável completa: concorda com o substantivo em gênero, número e caso.':
    'The Greek article is a fully declined word: it agrees with the noun in gender, number and case.',
  'O grego dispensa o artigo indefinido numa frase comum; τις é o pronome interrogativo e οὐδείς, a negação.':
    'Greek has no indefinite article in ordinary speech; τις is the interrogative pronoun and οὐδείς is "none".',
  'Português tem 4 definidos + 4 indefinidos = 8 itens, um sistema completo e fixo.':
    'Portuguese has 4 definite + 4 indefinite forms = 8 items: a complete, fixed system.',
  '“comigo” é contração de com + mim: pronome oblíquo tônico, não substantivo (não tem plural *comigos).':
    '“comigo” is a contraction of com + mim: a stressed oblique pronoun, not a noun (there is no plural *comigos).',
  'Pronome demonstrativo de identidade: derselbe, dieselbe, dasselbe (“o mesmo”). Não é verbo fraco.':
    'Identity demonstrative pronoun: derselbe, dieselbe, dasselbe (“the same”). It is not a weak verb.',
  'O latim clássico não tinha artigo definido; o demonstrativo (ille, illa, illud) originou os artigos das línguas românicas.':
    'Classical Latin had no definite article; the demonstrative (ille, illa, illud) gave rise to Romance articles.',
  'O latim tem dois casos na preposição: acusativo e ablativo.':
    'Latin has two cases in the preposition: accusative and ablative.',
  'O alemão tem artigo definido (der/die/das, 4 casos × 3 gêneros + plural) e artigo indefinido (ein/eine/ein, declinado em 4 casos × 3 gêneros, sem plural).':
    'German has a definite article (der/die/das, 4 cases × 3 genders + plural) and an indefinite article (ein/eine/ein, declined in 4 cases × 3 genders, no plural).',
  'O russo é uma das línguas que não tem artigo: a ausência do artigo é o item "vazio" da classe fechada — um contraexemplo útil.':
    'Russian is one of the languages without articles: the empty slot is itself data — a useful counter-example.',
  'O artigo hebraico é o prefixo הַ־ (ha-), invariável em gênero e número. Em cadeia construta (“X de Y”), o artigo vai só no 2º termo (בֵּית הַמֶּלֶךְ “a casa do rei”); em termos coordenados com וְ, cada um recebe o seu (הַבַּיִת וְהַשָּׁעָר “a casa e o portão”).':
    'The Hebrew article is the prefix הַ־ (ha-), invariable in gender and number. In a construct chain (“X of Y”), the article goes only on the 2nd noun (בֵּית הַמֶּלֶךְ “the house of the king”); in coordinated nouns with וְ, each takes its own (הַבַּיִת וְהַשָּׁעָר “the house and the gate”).',
  'O pronome possessivo é um sufixo: בֵּיתִי (minha casa) = בֵּית + י.':
    'The possessive pronoun is a suffix: בֵּיתִי (my house) = בֵּית + י.',
  'As preposições hebraicas mais frequentes têm uma letra só: por isso uma classe fechada em hebraico cabe numa linha.':
    'The most frequent Hebrew prepositions are a single letter each: that is why a closed class fits in one line of Hebrew.',
  'O possesivo é sufixo: كتابي (meu livro) = كتاب + ي.':
    'The possessive is a suffix: كتابي (my book) = كتاب + ي.',
  'Em prosa, a conjunção copulativa vira apenas a letra waw (ו) — uma letra que liga orações.':
    'In prose the copulative conjunction is just the letter waw (ו) — one letter joining clauses.',
  'O hebraico tem dual, que o português e o grego não têm: dois = שְׁנַיִם (masc.) / שְׁתַּיִם (fem.).':
    'Hebrew has a dual that Portuguese and Greek lack: two = שְׁנַיִם (masc.) / שְׁתַּיִם (fem.).',
  'O sistema é decimal: de 3 a 10 a forma é a mesma nos três gêneros (em contraste com PT/ES).':
    'The system is decimal: from 3 to 10 the form is the same in all three genders (unlike PT/ES).',
  'Como o russo e o coreano, o indonésio é uma língua sem artigo: a definitude vem do contexto ou de "itu".':
    'Like Russian and Korean, Indonesian has no article: definiteness comes from context or from "itu".',
  'Os numerais cardinais são invariáveis: satu, dua, tiga não concordam com o substantivo.':
    'Cardinal numerals are invariable: satu, dua, tiga do not agree with the noun.',
  'O chinês não tem artigo; a classe "artigo" é um slot vazio — a língua está no lado mais aberto do espectro.':
    'Chinese has no article; the "article" class is an empty slot — the language sits at the open end of the spectrum.',
  'O plural não é uma palavra nova: é o pronome + a partícula 们/們. Os três pronomes de 3ª pessoa (tā: 他, 她, 它) têm o mesmo som na fala, mas grafias diferentes na escrita.':
    'The plural is not a new word: it is the pronoun plus the particle 们/們. The three third-person pronouns (tā: 他, 她, 它) sound identical in speech, though distinct in writing.',
  'Preposições e casos regidos': 'Prepositions and governed cases',
  'Pessoais': 'Personal',
  'Possessivos': 'Possessive',
  'Demonstrativos': 'Demonstrative',
  'O Mandarin não inverte a ordem para perguntar: 疑問代詞 fica no mesmo lugar do termo que substitui, e a interrogação é marcada por 嗎, 呢 ou pelo tom.':
    'Mandarin does not invert the order to ask a question: the interrogative pronoun stays where the term it replaces would go, and the question is marked by 嗎, 呢 or by tone.',
  'Atenção: 把 (bǎ) e 被 (bèi) NÃO estão aqui — são marcadores de construção (ver Partícula), não preposições. Também não são partículas aspectuais: não marcam aspecto.':
    'Note: 把 (bǎ) and 被 (bèi) are NOT here — they are construction markers (see Particle), not prepositions. They are not aspectual particles either: they do not mark aspect.',
  'As conjunções do Mandarin são quase todas DOIS itens: porque…portanto, embora…mas, se…então. A segunda metade (而且, 但是, 所以, 就) às vezes fica de fora, e é a omissão que dá a leveza da escrita.':
    'Mandarin conjunctions usually come in PAIRS: because…therefore, although…but, if…then. The second half (而且, 但是, 所以, 就) is often left out, and that omission is what gives the writing its lightness.',
  '当 sozinho é verbo ("ocupar, servir de"). Só vira conjunção dentro da locução 当…的时候; por isso ele não entra na lista de membros da classe conjunção.':
    '当 on its own is a verb ("to hold a post"). It only becomes a conjunction inside the phrase 当…的时候; that is why it is not in the conjunction member list.',
  'Sistema decimal posicional: um é o mesmo em 1 (一), 10 (十一) e 1000 (一千). O ordinal é sempre 第 + cardinal — não há palavra nova para ordinal.':
    'Positional decimal system: one is the same in 1 (一), 10 (十一) and 1000 (一千). The ordinal is always 第 + cardinal — no new word is coined for the ordinal.',
  'A forma 两 não flexiona. O numeral 二 é que muda de pronúncia: èr no isolamento, ér antes de um classifier.':
    'The form 两 does not inflect. The numeral 二 is what changes pronunciation: èr in isolation, ér before a classifier.',
  'O verbo mandarim não flexiona: o ASPECTO é inteiro feito de partícula. 著, 過 e 得 não são preposições nem advérbios — não têm forma própria.':
    'The Mandarin verb does not inflect: ASPECT is made entirely of particles. 著, 過 and 得 are neither prepositions nor adverbs — they have no form of their own.',
  'A pergunta do Mandarin não inverte nada: mantém a ordem da afirmação e acrescenta a partícula no fim (é a lição 21).':
    'A Mandarin question inverts nothing: it keeps the order of the statement and adds the particle at the end (that is lesson 21).',
  '把 e 被 são MARCADORES, não preposições: não indicam relação de sentido por si, só dislocam o objeto (把) ou marcam o paciente (被). Por isso vivem aqui.':
    '把 and 被 are MARKERS, not prepositions: on their own they do not express a semantic relation, they only displace the object (把) or mark the patient (被). That is why they live here.',
  'O japonês não tem artigo; o que às vezes aparece como "o" é は, partícula de tópico, não artigo.':
    'Japanese has no article; what sometimes looks like "the" is は, a topic particle, not an article.',
  'O coreano não tem artigo; 은/는 marca tópico, não determinidade.':
    'Korean has no article; 은/는 marks topic, not definiteness.',
  'O sistema é decimal posicional: um é o mesmo em 1 (一), 10 (十一) e 1000 (一千).':
    'The system is positional decimal: one is the same in 1 (一), 10 (十一) and 1000 (一千).',
  'O japonês tem dois sistemas: sino-japonês (counters) e nativo wago (itens soltos).':
    'Japanese has two systems: Sino-Japanese (with counters) and native wago (loose items).',
  'Sistema sino-coreano, com classifiers obrigatórios: 1 é sempre 일 개 (um item), nunca il sozinho.':
    'Sino-Korean system with mandatory counters: 1 is always 일 개 (one item), never il alone.',
};

// caption heads (antes do " — lema"), longest-first aplicado em runtime
const FRAG: Record<string, string> = {
  'Verbo II forma': 'Form II verb',
  'Verbo III forma': 'Form III verb',
  'Verbo IV forma': 'Form IV verb',
  'Verbo V forma': 'Form V verb',
  'Verbo VI forma': 'Form VI verb',
  'Verbo VII forma': 'Form VII verb',
  'Verbo VIII forma': 'Form VIII verb',
  'Verbo IX forma': 'Form IX verb',
  'Verbo X forma': 'Form X verb',
  'Presente do indicativo': 'Present indicative',
  'Presente (Präsens)': 'Present',
  'Presente (sentido ativo)': 'Present (active)',
  'Presente (المضارع)': 'Present',
  'Presente/futuro': 'Present/future',
  Presente: 'Present',
  'Pretérito perfecto simple': 'Preterite',
  'Pretérito imperfecto': 'Imperfect',
  'Pretérito imperfeito': 'Imperfect',
  'Pretérito perfeito': 'Preterite',
  'Pretérito (Präteritum)': 'Past',
  Pretérito: 'Past',
  'Passado (الماضي)': 'Past',
  'Passado simples': 'Simple past',
  Passado: 'Past',
  'Passato remoto': 'Remote past',
  'Imperfeito (-ba-)': 'Imperfect (-ba-)',
  Imperfeito: 'Imperfect',
  Imperfetto: 'Imperfect',
  'Futuro / condicional': 'Future / conditional',
  'Futuro / condizionale': 'Future / conditional',
  'Futuro do presente / do pretérito': 'Future / conditional',
  'Futuro I / II': 'Future I / II',
  'Futuro · imperativo · nominais': 'Future · imperative · nominals',
  Futuro: 'Future',
  'Mais-que-perfeito · futuro exato': 'Pluperfect · exact future',
  'Perfeito / mais-que-perfeito': 'Perfect / pluperfect',
  'Perfeito (passado pontual)': 'Perfect (punctual past)',
  'Perfeito · futuro': 'Perfect · future',
  'Perfeito · particípios': 'Perfect · participles',
  Perfeito: 'Perfect',
  'Simple present / past': 'Simple present / past',
  Continuous: 'Continuous',
  Perfect: 'Perfect',
  'Conjuntivo I / II': 'Subjunctive I / II',
  Congiuntivo: 'Subjunctive',
  'Subjuntivo imperfeito': 'Imperfect subjunctive',
  'Subjuntivo presente': 'Present subjunctive',
  Subjuntivo: 'Subjunctive',
  'Imperativo · formas nominais': 'Imperative · nominal forms',
  'Imperativo · forme nominali': 'Imperative · nominal forms',
  'Imperativo · infinitivo': 'Imperative · infinitive',
  'Imperativo · infinitivos · particípios': 'Imperative · infinitives · participles',
  'Imperativo · masdar': 'Imperative · masdar',
  Imperativo: 'Imperative',
  'Infinitivos · particípios': 'Infinitives · participles',
  Particípios: 'Participles',
  Declinação: 'Declension',
  'Substantivo em -ь': '-ь noun',
  'Substantivo fem. -а/-я': 'Feminine -а/-я noun',
  'Substantivo masc.': 'Masculine noun',
  'Substantivo neutro': 'Neuter noun',
  'Substantivo fem.': 'Feminine noun',
  Substantivo: 'Noun',
  'Adjetivo 1ª classe': '1st-class adjective',
  'Adjetivo 2ª classe': '2nd-class adjective',
  Adjetivo: 'Adjective',
  'Pronomes pessoais': 'Personal pronouns',
  'Demonstrativos · interrogativos': 'Demonstratives · interrogatives',
  'Vozes e afixos': 'Voices and affixes',
};

const FRAG_KEYS = Object.keys(FRAG).sort((a, b) => b.length - a.length);

/** Traduz texto estrutural exato (seção, head, rótulo, kind, nota integral). */
const ES_EXACT: Record<string, string> = {
  'Contração': 'Contracción',
  Substantivo: 'Sustantivo',
  Adjetivo: 'Adjetivo',
  Verbo: 'Verbo',
  Advérbio: 'Adverbio',
  Pronome: 'Pronombre',
  Artigo: 'Artículo',
  'Artigo definido': 'Artículo definido',
  Preposição: 'Preposición',
  'Preposição + sufixo': 'Preposición + sufijo',
  Conjunção: 'Conjunción',
  Numeral: 'Numeral',
  Partícula: 'Partícula',
  'Partícula / pronome': 'Partícula / pronombre',
  'Partícula relativa': 'Partícula relativa',
  'Nome próprio': 'Nombre propio',
  Palavra: 'Palabra',
  'A palavra': 'La palabra',
  'Forma não analisada': 'Forma no analizada',
  'Forma arcaica (KJV)': 'Forma arcaica (KJV)',
  Indicativo: 'Indicativo',
  Subjuntivo: 'Subjuntivo',
  Imperativo: 'Imperativo',
  Infinitivo: 'Infinitivo',
  Particípio: 'Participio',
  Optativo: 'Optativo',
  Conjugação: 'Conjugación',
  Declinação: 'Declinación',
  '3ª declinação': '3ª declinación',
  Cópula: 'Cópula',
  Existência: 'Verbo de existencia',
  'Nome + partícula': 'Sustantivo + partícula',
  'Sufixos pronominais': 'Sufijos pronominales',
  'Plurais quebrados (padrões)': 'Plurales fractos (patrones)',
  'Pronome possessivo': 'Pronombre posesivo',
  'Pronome recíproco': 'Pronombre recíproco',
  'Pronome / adjetivo': 'Pronombre / adjetivo',
  'Verbo defectivo': 'Verbo defectivo',
  'Vav-consecutivo (wayyiqtol)': 'Vav-consecutivo (wayyiqtol)',
  Singular: 'Singular',
  Plural: 'Plural',
  Dual: 'Dual',
  Caso: 'Caso',
  Nominativo: 'Nominativo',
  Genitivo: 'Genitivo',
  Dativo: 'Dativo',
  Acusativo: 'Acusativo',
  Vocativo: 'Vocativo',
  Ablativo: 'Ablativo',
  Instrumental: 'Instrumental',
  Preposicional: 'Preposicional',
  Presente: 'Presente',
  Passado: 'Pasado',
  Futuro: 'Futuro',
  Imperfeito: 'Imperfecto',
  Perfeito: 'Perfecto',
  Aoristo: 'Aoristo',
  'Mais-que-perfeito': 'Pluscuamperfecto',
  Ativo: 'Activo',
  Passivo: 'Pasivo',
  Médio: 'Medio',
  'Médio-passivo': 'Medio-pasivo',
  Masculino: 'Masculino',
  Feminino: 'Femenino',
  Neutro: 'Neutro',
  função: 'función',
  Observação: 'Observación',
  Prépositions: 'Preposiciones',
  Déterminants: 'Determinantes',
  'Verbo regular em -ω': 'Verbo regular en -ω',
  'Verbo contrato': 'Verbo contracto',
  'Verbo depoente': 'Verbo deponente',
  'Verbo irregular / em -μι': 'Verbo irregular / en -μι',
  'Substantivo (declinação)': 'Sustantivo (declinación)',
  'Pronome (declinação)': 'Pronombre (declinación)',
  'Nome próprio (indeclinável)': 'Nombre propio (indeclinable)',
  'Verbo · 7 binyanim': 'Verbo · 7 binyanim',
  // Notas pedagógicas integrais em espanhol
  'meN- = voz ativa; di- = passiva; ter- = acidental/passiva sem agente; ber- = estado/ação intransitiva; -kan/-i = transitivizadores; -lah = imperativo/ênfase.':
    'meN- = voz activa; di- = pasiva; ter- = accidental/pasiva sin agente; ber- = estado/acción intransitiva; -kan/-i = transitivizadores; -lah = imperativo/énfasis.',
  'Plural por reduplicação plena (buku-buku = livros).':
    'Plural por reduplicación plena (buku-buku = libros).',
  '-ku/-mu/-nya = meu/teu/seu (enclíticos).': '-ku/-mu/-nya = mi/tu/su (enclíticos).',
  'Comparação com lebih (mais) / paling (o mais); ter- = o mais (superlativo preso).':
    'Comparación con lebih (más) / paling (el más); ter- = el más (superlativo prefijado).',
  'Kata dasar: os afixos abaixo são derivacionais (formam palavras novas), não flexão obrigatória.':
    'Kata dasar: los afijos siguientes son derivativos (forman palabras nuevas), no flexión obligatoria.',
  'Palavra invariável (preposição, conjunção, pronome relativo, advérbio ou auxiliar).':
    'Palabra invariable (preposición, conjunción, pronombre relativo, adverbio o auxiliar).',
  'Nome próprio: sem plural nem comparação (possessivos mantidos).':
    'Nombre propio: sin plural ni comparación (posesivos conservados).',
  '-ος pode ser substantivo masculino ou adjetivo. Acima: as duas leituras.':
    '-ος puede ser sustantivo masculino o adjetivo. Arriba: ambas lecturas.',
  'Adjetivo longo (declinável); curto é predicativo (нов, нова).':
    'Adjetivo largo (declinable); el corto es predicativo (нов, нова).',
  'Advérbio em -mente (invariável).': 'Adverbio en -mente (invariable).',
  'Alternância г→ж (могу/можешь). Sem imperativo.': 'Alternancia г→ж (могу/можешь). Sin imperativo.',
  'Auxiliar com particípio concordado (è venuta).': 'Auxiliar con participio concordado (è venuta).',
  'Auxiliar da maioria dos verbos (ho creduto).': 'Auxiliar de la mayoría de los verbos (ho creduto).',
  'Auxiliar da maioria dos verbos (j’ai cru).': 'Auxiliar de la mayoría de los verbos (j’ai cru).',
  'Auxiliar de todos os perfeitos (he amado). Existencial invariável: hay, había, hubo, habrá.':
    'Auxiliar de todos los perfectos (he amado). Existencial invariable: hay, había, hubo, habrá.',
  'Auxiliar do perfeito da maioria dos verbos (er hat geglaubt).':
    'Auxiliar del perfecto de la mayoría de los verbos (er hat geglaubt).',
  'Auxiliar do perfeito dos verbos de movimento/mudança (er ist gekommen).':
    'Auxiliar del perfecto de los verbos de movimiento/cambio (er ist gekommen).',
  'Auxiliar dos perfeitos (tenho amado).': 'Auxiliar de los perfectos (tenho amado).',
  'Auxiliar dos tempos compostos com particípio concordado (elle est venue).':
    'Auxiliar de tiempos compuestos con participio concordado (elle est venue).',
  'Casos (إعراب) marcam-se por vogais finais: -ُ nominativo, -َ acusativo, -ِ genitivo.':
    'Los casos (إعراب) se marcan con vocales finales: -ُ nominativo, -َ acusativo, -ِ genitivo.',
  'Classe não identificada automaticamente. Confira o lema no dicionário da aba Leitura.':
    'Clase no identificada automáticamente. Consulte el lema en el diccionario de la pestaña Lectura.',
  'Curto demais para extrair raiz — pode ser partícula ou pronome.':
    'Demasiado corto para extraer raíz — puede ser partícula o pronombre.',
  'Depoente da 3ª conjugação.': 'Deponente de la 3ª conjugación.',
  'Feminino da 1ª declinação (puro após ρ/ε/ι; senão pode seguir -η no sg.).':
    'Femenino de la 1ª declinación (puro tras ρ/ε/ι; si no, puede seguir -η en sg.).',
  'Forma pode ser adjetivo ou substantivo — ambas as leituras acima.':
    'Puede ser adjetivo o sustantivo — ambas lecturas arriba.',
  'Forma pode ser adjetivo ou substantivo.': 'Puede ser adjetivo o sustantivo.',
  'Masculino da 1ª declinação.': 'Masculino de la 1ª declinación.',
  'O verbo mais irregular do inglês.': 'El verbo más irregular del inglés.',
  'Palavra invariável (artigo, conjunção, preposição, advérbio).':
    'Palabra invariable (artículo, conjunción, preposición, adverbio).',
  'Palavra invariável (artigo, pronome, advérbio, preposição ou conjunção).':
    'Palabra invariable (artículo, pronombre, adverbio, preposición o conjunción).',
  'Partícula invariável (preposição, conjunção ou partícula de negação/futuro).':
    'Partícula invariable (preposición, conjunción o partícula de negación/futuro).',
  'Plural: +s; -eau→-eaux, -al→-aux (journal→journaux); -s/-x/-z invariáveis.':
    'Plural: +s; -eau→-eaux, -al→-aux (journal→journaux); -s/-x/-z invariables.',
  'Plural: +s; -s/-x/-ch/-sh + -es; consoante+y → -ies; f→-ves (knife→knives).':
    'Plural: +s; -s/-x/-ch/-sh + -es; consonante+y → -ies; f→-ves (knife→knives).',
  'Plural: -o→-i (libro→libri), -a→-e (casa→case), -e→-i (cane→cani).':
    'Plural: -o→-i (libro→libri), -a→-e (casa→case), -e→-i (cane→cani).',
  'Plural: -s; -m→-ns, -l→-is, -r/-z→-es; -ão→-ãos/-ães/-ões.':
    'Plural: -s; -m→-ns, -l→-is, -r/-z→-es; -ão→-ãos/-ães/-ões.',
  'Plural regular: -s após vogal átona, -es após consoante (árbol→árboles), -z→-ces (luz→luces).':
    'Plural regular: -s tras vocal átona, -es tras consonante (árbol→árboles), -z→-ces (luz→luces).',
  'Supletivo (vou/ia/fui).': 'Supletivo (vou/ia/fui).',
  'Supletivo: voy (presente) / fui (pretérito, igual ao de ser).':
    'Supletivo: voy (presente) / fui (pretérito, igual que ser).',
  'Verbo atemático: sem vogal temática; memorizar as formas.':
    'Verbo atemático: sin vocal temática; memorizar las formas.',
  'Verbo com alternância vocálica ou tema forte (ver notas por tempo).':
    'Verbo con alternancia vocálica o raíz fuerte (ver notas por tiempo).',
  'Verbo em -ire com infixo -isc- (finisco, finisci…).':
    'Verbo en -ire con infijo -isc- (finisco, finisci…).',
  'Substantivo invariável em japonês.': 'Sustantivo invariable en japonés.',
  'Substantivo invariável em japonês (não flexiona em gênero ou número; casos marcados por partículas).':
    'Sustantivo invariable en japonés (no flexiona en género ni número; los casos se marcan con partículas).',
  'Nome próprio indeclinável.': 'Nombre propio indeclinable.',
};

function trCaptionTailEs(tail: string): string {
  return tail
    .replace(/\(tema /g, '(raíz ')
    .replace(/ — raiz /g, ' — raíz ')
    .replace(/ — declinação completa$/, ' — declinación completa')
    .replace(/ — a peça central da gramática$/, ' — núcleo de la gramática japonesa')
    .replace(/ — o passado narrativo/, ' — pasado narrativo')
    .replace(/\(a ele\)/g, '(a él)')
    .replace(/\(a mim\)/g, '(a mí)');
}

export function trText(s: string, lang: string): string {
  if (!s) return s;
  if (lang === 'es') {
    if (s.startsWith('Gênero: ')) {
      const rest = s.slice('Gênero: '.length).replace(/\.$/, '');
      return `Género: ${ES_EXACT[rest] ?? rest}.`;
    }
    const flexM = s.match(/^Forma flexionada de (.+)\.$/);
    if (flexM) return `Forma flexionada de ${flexM[1]}.`;
    return ES_EXACT[s] ?? s;
  }
  if (lang !== 'en') return s;
  if (s.startsWith('Gênero: ')) {
    const rest = s.slice('Gênero: '.length).replace(/\.$/, '');
    return `Gender: ${EXACT[rest] ?? rest}.`;
  }
  const flexM = s.match(/^Forma flexionada de (.+)\.$/);
  if (flexM) return `Inflected form of ${flexM[1]}.`;
  return EXACT[s] ?? s;
}

/** Traduz caption "Cabeça — lema" preservando o lema. */
function trCaptionTail(tail: string): string {
  return tail
    .replace(/\(tema /g, '(stem ')
    .replace(/ — raiz /g, ' — root ')
    .replace(/ — presente$/, ' — present')
    .replace(/ — declinação completa$/, ' — full declension')
    .replace(/ — a peça central da gramática$/, ' — core of Japanese grammar')
    .replace(/ — o passado narrativo/, ' — narrative past')
    .replace(/ — singular/, ' — singular')
    .replace(/ — plural/, ' — plural')
    .replace(/\(a ele\)/g, '(to him)')
    .replace(/\(a mim\)/g, '(to me)')
    .replace(/“e escreveu”/g, '“and he wrote”')
    .replace(/“minha terra”, “tua palavra”/g, '“my land”, “your word”')
    .replace(/“minhas palavras”/g, '“my words”')
    .replace(/“uns aos outros”/g, '“one another”')
    .replace(/“outro”/g, '“other”')
    .replace(/“dizer, afirmar”/g, '“to say, affirm”');
}

export function trCaption(cap: string, lang: string): string {
  if (!cap) return cap;
  if (lang === 'es') {
    const sep = cap.indexOf(' — ');
    const head = sep === -1 ? cap : cap.slice(0, sep);
    const tail = sep === -1 ? '' : trCaptionTailEs(cap.slice(sep));
    if (ES_EXACT[head]) return ES_EXACT[head] + tail;
    return head.replace(/^Verbo ([IVX]+) forma/, 'Verbo forma $1') + tail;
  }
  if (lang !== 'en') return cap;
  const sep = cap.indexOf(' — ');
  const head = sep === -1 ? cap : cap.slice(0, sep);
  const tail = sep === -1 ? '' : trCaptionTail(cap.slice(sep));
  if (EXACT[head]) return EXACT[head] + tail;
  for (const k of FRAG_KEYS) {
    if (head.startsWith(k)) return FRAG[k] + head.slice(k.length) + tail;
  }
  return cap;
}

/** Traduz prefixos do campo extra ("tema: X", "raiz: X"). */
export function trExtra(extra: string, lang: string): string {
  if (!extra) return extra;
  if (lang === 'es') return extra.replace(/^raiz: /, 'raíz: ');
  if (lang !== 'en') return extra;
  return extra.replace(/^tema: /, 'stem: ').replace(/^raiz: /, 'root: ');
}
