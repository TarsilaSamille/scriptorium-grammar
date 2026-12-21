// Substantivo hebraico (offline-first) — léxico + mishkalim + sufixos.
// Resolve o problema de entradas como הארץ (ha-aretz, "a terra", Gn 1:1):
// antes caíam no gerador verbal e "conjugavam" ארץ nos 7 binyanim — um verbo
// que não existe. Agora: clíticos (ה/ב/כ/ל/מ/ו/ש) + léxico de ~120 substantivos
// bíblicos com paradigma explícito + classes de mishkal (segolado m/f,
// qatal, feminina em ־ָה/־ֶת) com sufixos pronominais e construto.
// Usado por heb.ts: caminho substantivo tem prioridade; o verbal só abre
// com evidência morfológica (prefixos de yiqtol, sufixos de qatal, ל/m- etc.)
// ou raiz atestada como verbo.

import type { MorphTable } from '../morph-common';

export interface NounEntry {
  v: string; // absoluto singular vocalizado (אֶרֶץ)
  g: 'm' | 'f'; // gênero
  gloss: string; // PT
  pl?: string; // absoluto plural (אֲרָצוֹת)
  csg?: string; // construto singular (אֶרֶץ)
  cpl?: string; // construto plural (אַרְצוֹת)
  dual?: string; // dual (יָדַיִם)
  cdual?: string; // construto dual (יְדֵי)
  note?: string; // uso (gênero contraintuitivo, plural-only, duplo sentido…)
  /** Só existe no plural (שמים, מים): a linha "singular" é enganosa. */
  pluraliaTantum?: boolean;
  /** Raiz verbal aparentada (ירושלים ← שלם "paz") — exibida, sem paradigma. */
  root?: string;
  rootGloss?: string;
}

// Chave = consoantes mediais sem niqqud (ארץ, שמים, דבר…).
export const NOUN_LEXICON: Record<string, NounEntry> = {
  ארץ: {
    v: 'אֶרֶץ',
    g: 'f',
    gloss: 'terra, país, chão',
    pl: 'אֲרָצוֹת',
    csg: 'אֶרֶץ',
    cpl: 'אַרְצוֹת',
    note: 'Feminino sem terminação típica — o erro clássico do iniciante.',
  },
  שמים: {
    v: 'שָׁמַיִם',
    g: 'm',
    gloss: 'céu',
    pl: 'שָׁמַיִם',
    cpl: 'שְׁמֵי',
    pluraliaTantum: true,
    note: 'Só existe no plural (plural de extensão); o construto é שְׁמֵי.',
  },
  מים: {
    v: 'מַיִם',
    g: 'm',
    gloss: 'água',
    cpl: 'מֵי',
    note: 'Dual na origem (“as duas águas”); construto מֵי.',
  },
  אור: { v: 'אוֹר', g: 'm', gloss: 'luz', pl: 'אוֹרִים', csg: 'אוֹר' },
  מכאוב: {
    v: 'מַכְאוֹב',
    g: 'm',
    gloss: 'dor, sofrimento, aflição',
    pl: 'מַכְאֹבוֹת',
    csg: 'מַכְאוֹב',
  },
  רעה: {
    v: 'רֹעֶה',
    g: 'm',
    gloss: 'pastor, pastoreador',
    pl: 'רֹעִים',
    csg: 'רֹעֵה',
    note: 'De רעה “apascentar”; com sufixo 1ª sg: רֹעִי (“meu pastor”).',
  },
  חשך: { v: 'חֹשֶׁךְ', g: 'm', gloss: 'trevas, escuridão' },
  יום: {
    v: 'יוֹם',
    g: 'm',
    gloss: 'dia',
    pl: 'יָמִים',
    csg: 'יוֹם',
    cpl: 'יְמֵי',
    dual: 'יוֹמַיִם',
    note: 'Dual יוֹמַיִם = “dois dias”.',
  },
  לילה: {
    v: 'לַיְלָה',
    g: 'm',
    gloss: 'noite',
    pl: 'לֵילוֹת',
    csg: 'לֵיל',
    note: 'Masculino APESAR do ־ָה final.',
  },
  אלהים: {
    v: 'אֱלֹהִים',
    g: 'm',
    gloss: 'Deus',
    cpl: 'אֱלֹהֵי',
    note: 'Forma plural com sentido singular (plural de majestade); com verbos no singular = o Deus único.',
  },
  רוח: { v: 'רוּחַ', g: 'f', gloss: 'espírito, vento, sopro', pl: 'רוּחוֹת', csg: 'רוּחַ' },
  דבר: {
    v: 'דָּבָר',
    g: 'm',
    gloss: 'palavra, coisa, assunto',
    pl: 'דְּבָרִים',
    csg: 'דְּבַר',
    cpl: 'דִּבְרֵי',
    note: 'Também raiz verbal (דִּבֶּר “falar”, pi‘el): pesquise a forma verbal (ex. יְדַבֵּר) para conjugar.',
  },
  ראשית: {
    v: 'רֵאשִׁית',
    g: 'f',
    gloss: 'começo, primícias',
    note: 'בְּרֵאשִׁית (Gn 1:1) = בְּ + רֵאשִׁית, construto: “no começo de…”.',
  },
  אדם: {
    v: 'אָדָם',
    g: 'm',
    gloss: 'ser humano; Adão',
    note: 'הָאָדָם com artigo = “o homem”; sem artigo em Gn 1 = nome próprio.',
  },
  איש: { v: 'אִישׁ', g: 'm', gloss: 'homem', pl: 'אֲנָשִׁים', csg: 'אִישׁ', cpl: 'אַנְשֵׁי' },
  אשה: { v: 'אִשָּׁה', g: 'f', gloss: 'mulher', pl: 'נָשִׁים', csg: 'אֵשֶׁת', cpl: 'נְשֵׁי' },
  בן: { v: 'בֵּן', g: 'm', gloss: 'filho', pl: 'בָּנִים', csg: 'בֶּן', cpl: 'בְּנֵי' },
  בת: { v: 'בַּת', g: 'f', gloss: 'filha', pl: 'בָּנוֹת', csg: 'בַּת', cpl: 'בְּנוֹת' },
  אב: { v: 'אָב', g: 'm', gloss: 'pai', pl: 'אָבוֹת', csg: 'אֲבִי' },
  אם: { v: 'אֵם', g: 'f', gloss: 'mãe', pl: 'אִמָּהוֹת' },
  אח: { v: 'אָח', g: 'm', gloss: 'irmão', pl: 'אַחִים', csg: 'אֲחִי' },
  אחות: { v: 'אָחוֹת', g: 'f', gloss: 'irmã', pl: 'אֲחָיוֹת' },
  מלך: {
    v: 'מֶלֶךְ',
    g: 'm',
    gloss: 'rei',
    pl: 'מְלָכִים',
    csg: 'מֶלֶךְ',
    cpl: 'מַלְכֵי',
    note: 'Também raiz verbal (מָלַךְ “reinar”): a forma verbal se pesquisa à parte.',
  },
  מלכה: { v: 'מַלְכָּה', g: 'f', gloss: 'rainha', pl: 'מְלָכוֹת' },
  עם: { v: 'עַם', g: 'm', gloss: 'povo', pl: 'עַמִּים', csg: 'עַם' },
  גוי: { v: 'גּוֹי', g: 'm', gloss: 'nação', pl: 'גּוֹיִם' },
  עיר: { v: 'עִיר', g: 'f', gloss: 'cidade', pl: 'עָרִים', csg: 'עִיר' },
  בית: { v: 'בַּיִת', g: 'm', gloss: 'casa', pl: 'בָּתִּים', csg: 'בֵּית', cpl: 'בָּתֵּי' },
  הר: { v: 'הַר', g: 'm', gloss: 'monte', pl: 'הָרִים', csg: 'הַר' },
  שדה: { v: 'שָׂדֶה', g: 'm', gloss: 'campo', pl: 'שָׂדוֹת', csg: 'שְׂדֵה' },
  דרך: { v: 'דֶּרֶךְ', g: 'm', gloss: 'caminho', pl: 'דְּרָכִים', csg: 'דֶּרֶךְ' },
  יד: {
    v: 'יָד',
    g: 'f',
    gloss: 'mão',
    dual: 'יָדַיִם',
    csg: 'יַד',
    cdual: 'יְדֵי',
    note: 'Dual יָדַיִם (“duas mãos”) é a forma do par natural.',
  },
  עין: { v: 'עַיִן', g: 'f', gloss: 'olho; fonte', dual: 'עֵינַיִם', csg: 'עֵין' },
  אזן: { v: 'אֹזֶן', g: 'f', gloss: 'orelha', dual: 'אָזְנַיִם' },
  רגל: { v: 'רֶגֶל', g: 'f', gloss: 'pé', dual: 'רַגְלַיִם' },
  שנה: { v: 'שָׁנָה', g: 'f', gloss: 'ano', pl: 'שָׁנִים', csg: 'שְׁנַת' },
  עת: { v: 'עֵת', g: 'f', gloss: 'tempo, ocasião', pl: 'עִתִּים' },
  לב: { v: 'לֵב', g: 'm', gloss: 'coração', csg: 'לֵב' },
  נפש: { v: 'נֶפֶשׁ', g: 'f', gloss: 'alma, vida, garganta', pl: 'נְפָשׁוֹת', csg: 'נֶפֶשׁ' },
  בשר: { v: 'בָּשָׂר', g: 'm', gloss: 'carne' },
  דם: {
    v: 'דָּם',
    g: 'm',
    gloss: 'sangue',
    pl: 'דָּמִים',
    note: 'Plural דָּמִים = “sangue derramado” (Gn 4:10).',
  },
  לחם: {
    v: 'לֶחֶם',
    g: 'm',
    gloss: 'pão, alimento',
    note: 'Também raiz verbal (לָחַם “lutar”): homônimos de raiz distinta.',
  },
  זרע: {
    v: 'זֶרַע',
    g: 'm',
    gloss: 'semente, descendência',
    note: 'Também verbo (“semear”): o contexto decide.',
  },
  עץ: { v: 'עֵץ', g: 'm', gloss: 'árvore, madeira', pl: 'עֵצִים' },
  אבן: { v: 'אֶבֶן', g: 'f', gloss: 'pedra', pl: 'אֲבָנִים' },
  כסף: { v: 'כֶּסֶף', g: 'm', gloss: 'prata, dinheiro' },
  זהב: { v: 'זָהָב', g: 'm', gloss: 'ouro' },
  נחשת: { v: 'נְחֹשֶׁת', g: 'f', gloss: 'bronze, cobre' },
  שמש: { v: 'שֶׁמֶשׁ', g: 'm', gloss: 'sol', note: 'Gênero oscilante na Bíblia (m/f).' },
  ירח: { v: 'יָרֵחַ', g: 'm', gloss: 'lua' },
  כוכב: { v: 'כּוֹכָב', g: 'm', gloss: 'estrela', pl: 'כּוֹכָבִים' },
  עבד: {
    v: 'עֶבֶד',
    g: 'm',
    gloss: 'servo',
    pl: 'עֲבָדִים',
    csg: 'עֶבֶד',
    note: 'Também verbo (“servir, trabalhar”).',
  },
  אדון: { v: 'אָדוֹן', g: 'm', gloss: 'senhor', pl: 'אֲדֹנִים', csg: 'אֲדוֹן' },
  כהן: { v: 'כֹּהֵן', g: 'm', gloss: 'sacerdote', pl: 'כֹּהֲנִים' },
  נביא: { v: 'נָבִיא', g: 'm', gloss: 'profeta', pl: 'נְבִיאִים' },
  תורה: { v: 'תּוֹרָה', g: 'f', gloss: 'lei, instrução', pl: 'תּוֹרוֹת', csg: 'תּוֹרַת' },
  מצוה: { v: 'מִצְוָה', g: 'f', gloss: 'mandamento', pl: 'מִצְוֺת' },
  חק: { v: 'חֹק', g: 'm', gloss: 'estatuto', pl: 'חֻקִּים' },
  משפט: { v: 'מִשְׁפָּט', g: 'm', gloss: 'juízo, direito', pl: 'מִשְׁפָּטִים' },
  צדקה: { v: 'צְדָקָה', g: 'f', gloss: 'justiça' },
  חסד: { v: 'חֶסֶד', g: 'm', gloss: 'bondade fiel, amor de aliança' },
  אמת: { v: 'אֱמֶת', g: 'f', gloss: 'verdade' },
  שלום: { v: 'שָׁלוֹם', g: 'm', gloss: 'paz, bem-estar' },
  מלחמה: { v: 'מִלְחָמָה', g: 'f', gloss: 'guerra', pl: 'מִלְחָמוֹת' },
  חרב: { v: 'חֶרֶב', g: 'f', gloss: 'espada', pl: 'חֲרָבוֹת' },
  קול: { v: 'קוֹל', g: 'm', gloss: 'voz, som', pl: 'קֹלוֹת', csg: 'קוֹל' },
  שם: {
    v: 'שֵׁם',
    g: 'm',
    gloss: 'nome',
    pl: 'שֵׁמוֹת',
    csg: 'שֵׁם',
    note: 'Não confundir com שָׁם (“ali”, advérbio) nem com a raiz שׂים (“pôr”).',
  },
  כבוד: { v: 'כָּבוֹד', g: 'm', gloss: 'glória, honra' },
  קדש: {
    v: 'קֹדֶשׁ',
    g: 'm',
    gloss: 'santidade, santuário',
    note: 'Também raiz verbal (“santificar”).',
  },
  מקדש: { v: 'מִקְדָּשׁ', g: 'm', gloss: 'santuário, templo' },
  מזבח: { v: 'מִזְבֵּחַ', g: 'm', gloss: 'altar' },
  זבח: { v: 'זֶבַח', g: 'm', gloss: 'sacrifício', note: 'Também verbo (“sacrificar”).' },
  עולה: { v: 'עֹלָה', g: 'f', gloss: 'holocausto', pl: 'עֹלוֹת' },
  שבת: { v: 'שַׁבָּת', g: 'f', gloss: 'sábado', pl: 'שַׁבָּתוֹת' },
  חדש: { v: 'חֹדֶשׁ', g: 'm', gloss: 'mês, lua nova', pl: 'חֳדָשִׁים' },
  שער: { v: 'שַׁעַר', g: 'm', gloss: 'portão', pl: 'שְׁעָרִים' },
  חומה: { v: 'חוֹמָה', g: 'f', gloss: 'muralha' },
  ארון: { v: 'אֲרוֹן', g: 'm', gloss: 'arca' },
  בגד: { v: 'בֶּגֶד', g: 'm', gloss: 'roupa', pl: 'בְּגָדִים', note: 'Como verbo: “trair”.' },
  אש: { v: 'אֵשׁ', g: 'f', gloss: 'fogo' },
  עשן: { v: 'עָשָׁן', g: 'm', gloss: 'fumaça' },
  עפר: { v: 'עָפָר', g: 'm', gloss: 'pó, terra solta' },
  טל: { v: 'טַל', g: 'm', gloss: 'orvalho' },
  מטר: { v: 'מָטָר', g: 'm', gloss: 'chuva' },
  נהר: { v: 'נָהָר', g: 'm', gloss: 'rio', pl: 'נְהָרוֹת' },
  ים: { v: 'יָם', g: 'm', gloss: 'mar', pl: 'יַמִּים' },
  יבשה: { v: 'יַבָּשָׁה', g: 'f', gloss: 'terra seca' },
  רקיע: { v: 'רָקִיעַ', g: 'm', gloss: 'firmamento' },
  מאור: { v: 'מָאוֹר', g: 'm', gloss: 'luminar', pl: 'מְאֹרוֹת' },
  מועד: { v: 'מוֹעֵד', g: 'm', gloss: 'tempo marcado, festa', pl: 'מוֹעֲדִים' },
  אות: { v: 'אוֹת', g: 'f', gloss: 'sinal', pl: 'אֹתוֹת' },
  מלאך: { v: 'מַלְאָךְ', g: 'm', gloss: 'mensageiro, anjo', pl: 'מַלְאָכִים' },
  חלום: { v: 'חֲלוֹם', g: 'm', gloss: 'sonho', pl: 'חֲלֹמוֹת' },
  // QA1219-A7: Sl 1 e Gn 1:2.
  רשע: { v: 'רָשָׁע', g: 'm', gloss: 'ímpio; perverso', pl: 'רְשָׁעִים' },
  חפץ: { v: 'חֵפֶץ', g: 'm', gloss: 'prazer; deleite; desejo' },
  תהו: { v: 'תֹּהוּ', g: 'm', gloss: 'sem forma; vazio; caos' },
  בהו: { v: 'בֹּהוּ', g: 'm', gloss: 'vazio; desolação' },
  פנים: { v: 'פָּנִים', g: 'm', gloss: 'rosto', note: 'Só no plural; לִפְנֵי = “diante de”.' },
  יהוה: {
    v: 'יְהוָה',
    g: 'm',
    gloss: 'o SENHOR (nome divino)',
    note: 'Qere perpetuum: lê-se אֲדֹנָי (“meu Senhor”).',
  },
  אדני: { v: 'אֲדֹנָי', g: 'm', gloss: 'meu Senhor', note: 'Leitura (qere) do nome divino.' },
  ירושלים: {
    v: 'יְרוּשָׁלַיִם',
    g: 'f',
    gloss: 'Jerusalém',
    note: 'Forma dual fossilizada, uso feminino.',
    root: 'שלם',
    rootGloss: 'paz, integridade',
  },
  אף: {
    v: 'אַף',
    g: 'm',
    gloss: 'nariz; ira',
    note: 'Dual אַפַּיִם (“narinas”) virou a palavra para “ira” (respirar forte).',
  },
  פה: { v: 'פֶּה', g: 'm', gloss: 'boca', csg: 'פִּי' },
  לשון: { v: 'לָשׁוֹן', g: 'f', gloss: 'língua, idioma', pl: 'לְשֹׁנוֹת' },
  שן: { v: 'שֵׁן', g: 'f', gloss: 'dente', dual: 'שִׁנַּיִם' },
  זקן: {
    v: 'זָקֵן',
    g: 'm',
    gloss: 'velho, ancião',
    pl: 'זְקֵנִים',
    note: 'Também adjetivo (“idoso”).',
  },
  נער: { v: 'נַעַר', g: 'm', gloss: 'jovem, servo', pl: 'נְעָרִים' },
  בתולה: { v: 'בְּתוּלָה', g: 'f', gloss: 'virgem' },
  אלמנה: { v: 'אַלְמָנָה', g: 'f', gloss: 'viúva' },
  יתום: { v: 'יָתוֹם', g: 'm', gloss: 'órfão' },
  גר: { v: 'גֵּר', g: 'm', gloss: 'estrangeiro residente' },
  שבט: { v: 'שֵׁבֶט', g: 'm', gloss: 'tribo, vara', pl: 'שְׁבָטִים' },
  מטה: {
    v: 'מַטֶּה',
    g: 'm',
    gloss: 'cajado; tribo',
    pl: 'מַטּוֹת',
    note: 'Masculino apesar do ־ֶה final.',
  },
  אהל: { v: 'אֹהֶל', g: 'm', gloss: 'tenda', pl: 'אֹהָלִים' },
  משכן: { v: 'מִשְׁכָּן', g: 'm', gloss: 'tabernáculo' },
  עדה: { v: 'עֵדָה', g: 'f', gloss: 'congregação' },
  קהל: { v: 'קָהָל', g: 'm', gloss: 'assembleia' },
  דור: { v: 'דּוֹר', g: 'm', gloss: 'geração', pl: 'דּוֹרוֹת' },
  עולם: { v: 'עוֹלָם', g: 'm', gloss: 'eternidade, mundo' },
  קץ: { v: 'קֵץ', g: 'm', gloss: 'fim' },
  ראש: { v: 'רֹאשׁ', g: 'm', gloss: 'cabeça, topo', pl: 'רָאשִׁים' },
  שערה: {
    v: 'שֵׂעָר',
    g: 'm',
    gloss: 'cabelo',
    note: 'Com שׂ (sin) — não confundir com שַׁעַר (“portão”, com שׁ).',
  },
  בקר: {
    v: 'בֹּקֶר',
    g: 'm',
    gloss: 'manhã',
    note: 'Mesmas consoantes de בָּקָר (“gado”) — só a vogal distingue.',
  },
  ערב: { v: 'עֶרֶב', g: 'm', gloss: 'entardecer' },
  צהרים: { v: 'צָהֳרַיִם', g: 'm', gloss: 'meio-dia', note: 'Forma dual fossilizada.' },
  צבא: { v: 'צָבָא', g: 'm', gloss: 'exército', pl: 'צְבָאוֹת' },
  סוס: { v: 'סוּס', g: 'm', gloss: 'cavalo', pl: 'סוּסִים' },
  חמור: { v: 'חֲמוֹר', g: 'm', gloss: 'jumento' },
  שה: { v: 'שֶׂה', g: 'm', gloss: 'cordeiro' },
  עז: { v: 'עֵז', g: 'f', gloss: 'cabra', pl: 'עִזִּים' },
  שור: { v: 'שׁוֹר', g: 'm', gloss: 'boi', pl: 'שְׁוָרִים' },
  אריה: { v: 'אַרְיֵה', g: 'm', gloss: 'leão' },
  נחש: { v: 'נָחָשׁ', g: 'm', gloss: 'serpente' },
  צפור: { v: 'צִפּוֹר', g: 'f', gloss: 'pássaro' },
  דג: { v: 'דָּג', g: 'm', gloss: 'peixe', pl: 'דָּגִים' },
  תנין: { v: 'תַּנִּין', g: 'm', gloss: 'monstro marinho' },
  בהמה: { v: 'בְּהֵמָה', g: 'f', gloss: 'animal, gado' },
  חיה: {
    v: 'חַיָּה',
    g: 'f',
    gloss: 'animal selvagem',
    note: 'Mesmas consoantes do verbo חָיָה (“viver”).',
  },
  רמש: { v: 'רֶמֶשׂ', g: 'm', gloss: 'animal rastejante' },
  עוף: { v: 'עוֹף', g: 'm', gloss: 'ave' },
  זכר: {
    v: 'זָכָר',
    g: 'm',
    gloss: 'macho',
    note: 'Também verbo (“lembrar”) e substantivo זֵכֶר (“memorial”).',
  },
  נקבה: { v: 'נְקֵבָה', g: 'f', gloss: 'fêmea' },
  ספר: {
    v: 'סֵפֶר',
    g: 'm',
    gloss: 'livro, rolo',
    pl: 'סְפָרִים',
    note: 'Também raiz verbal (“contar, narrar”): pesquise a forma verbal para conjugar.',
  },
  שיר: { v: 'שִׁיר', g: 'm', gloss: 'cântico', pl: 'שִׁירִים', note: 'Também verbo (“cantar”).' },
  משל: { v: 'מָשָׁל', g: 'm', gloss: 'provérbio, parábola', pl: 'מְשָׁלִים' },
  חכמה: { v: 'חָכְמָה', g: 'f', gloss: 'sabedoria' },
  בינה: { v: 'בִּינָה', g: 'f', gloss: 'entendimento' },
  דעת: { v: 'דַּעַת', g: 'f', gloss: 'conhecimento' },
  עצה: { v: 'עֵצָה', g: 'f', gloss: 'conselho' },
  ברכה: { v: 'בְּרָכָה', g: 'f', gloss: 'bênção', pl: 'בְּרָכוֹת' },
  קללה: { v: 'קְלָלָה', g: 'f', gloss: 'maldição' },
  תפלה: { v: 'תְּפִלָּה', g: 'f', gloss: 'oração' },
};

// Raízes que são substantivo comum E verbo: sem marca verbal, o substantivo vence.
// Léxico com chaves normalizadas (finais→mediais: ארץ→ארצ), pois a busca usa medial().
const LEX: Record<string, NounEntry> = {};
for (const [k, v] of Object.entries(NOUN_LEXICON)) LEX[medial(k)] = v;
export function lookupNoun(consMedial: string): NounEntry | null {
  return LEX[consMedial] ?? null;
}

// Nomes próprios hebraicos frequentes (chave = consoantes mediais).
// Não flexionam: quem cai aqui recebe só identificação + significado,
// nunca os 7 binyanim nem paradigma de substantivo comum.
export interface HebrewProper {
  v: string;
  g: 'm' | 'f';
  gloss: string;
  note?: string;
  /** Raiz verbal da qual o nome deriva (ex. יוסף ← יסף "acrescentar").
   *  Mostrada no cartão com botão "Conjugar raiz" — o nome em si continua
   *  invariável, mas a raiz é importante (é ela que dá o sentido). */
  root?: string;
}
export const HEBREW_PROPER: Record<string, HebrewProper> = {
  משה: { v: 'מֹשֶׁה', g: 'm', gloss: 'Moisés (“tirado das águas”)' },
  אברהם: { v: 'אַבְרָהָם', g: 'm', gloss: 'Abraão (“pai de multidão”)' },
  דוד: {
    v: 'דָּוִד',
    g: 'm',
    gloss: 'Davi (“amado”)',
    note: 'Aparentado com דּוֹד (“amado, tio”) — sem raiz verbal; o sentido está no substantivo.',
  },
  שלמה: { v: 'שְׁלֹמֹה', g: 'm', gloss: 'Salomão (“pacífico”)', root: 'שלמ' },
  יעקב: { v: 'יַעֲקֹב', g: 'm', gloss: 'Jacó (“suplantador”, Gn 27:36)', root: 'עקב' },
  יוסף: { v: 'יוֹסֵף', g: 'm', gloss: 'José (“que Javé acrescente”)', root: 'יספ' },
  יצחק: { v: 'יִצְחָק', g: 'm', gloss: 'Isaque (“riso”)', root: 'צחק' },
  שרה: { v: 'שָׂרָה', g: 'f', gloss: 'Sara (“princesa”)' },
  רבקה: { v: 'רִבְקָה', g: 'f', gloss: 'Rebeca' },
  לאה: { v: 'לֵאָה', g: 'f', gloss: 'Lia' },
  רחל: { v: 'רָחֵל', g: 'f', gloss: 'Raquel (“ovelha”)' },
  יהודה: { v: 'יְהוּדָה', g: 'm', gloss: 'Judá (“louvor”)', root: 'ידה' },
  ישמעאל: { v: 'יִשְׁמָעֵאל', g: 'm', gloss: 'Ismael (“Deus ouve”)', root: 'שמע' },
  עשו: { v: 'עֵשָׂו', g: 'm', gloss: 'Esaú (“peludo”)' },
  לבן: { v: 'לָבָן', g: 'm', gloss: 'Labão (“branco”)', root: 'לבנ' },
  פרעה: { v: 'פַּרְעֹה', g: 'm', gloss: 'Faraó (título, não nome)' },
  שמואל: { v: 'שְׁמוּאֵל', g: 'm', gloss: 'Samuel (“pedido a Deus”, 1Sm 1:20)', root: 'שאל' },
  שאול: { v: 'שָׁאוּל', g: 'm', gloss: 'Saul (“pedido”)', root: 'שאל' },
  אליהו: { v: 'אֵלִיָּהוּ', g: 'm', gloss: 'Elias (“meu Deus é Javé”)' },
  אלישע: { v: 'אֱלִישָׁע', g: 'm', gloss: 'Eliseu (“Deus é salvação”)', root: 'ישע' },
  ישעיהו: { v: 'יְשַׁעְיָהוּ', g: 'm', gloss: 'Isaías (“Javé salva”)', root: 'ישע' },
  ירמיהו: { v: 'יִרְמְיָהוּ', g: 'm', gloss: 'Jeremias (“Javé exalta”)', root: 'רום' },
  יחזקאל: { v: 'יְחֶזְקֵאל', g: 'm', gloss: 'Ezequiel (“Deus fortalece”)', root: 'חזק' },
  דניאל: { v: 'דָּנִיֵּאל', g: 'm', gloss: 'Daniel (“Deus é meu juiz”)', root: 'דין' },
  אסתר: { v: 'אֶסְתֵּר', g: 'f', gloss: 'Ester (“estrela”)' },
  רות: { v: 'רוּת', g: 'f', gloss: 'Rute (“amizade”)' },
  נח: { v: 'נֹחַ', g: 'm', gloss: 'Noé (“descanso”)', root: 'נוח' },
  חוה: { v: 'חַוָּה', g: 'f', gloss: 'Eva (“vida”)', root: 'חיה' },
  קין: { v: 'קַיִן', g: 'm', gloss: 'Caim (“adquirido”, Gn 4:1)', root: 'קנה' },
  הבל: { v: 'הֶבֶל', g: 'm', gloss: 'Abel (“sopro”)' },
  שם: {
    v: 'שֵׁם',
    g: 'm',
    gloss: 'Sem (“nome, renome”)',
    note: 'Homônimo de שֵׁם (“nome”, comum): o contexto decide.',
  },
  חם: { v: 'חָם', g: 'm', gloss: 'Cam (“quente”)', root: 'חממ' },
  יפת: { v: 'יֶפֶת', g: 'm', gloss: 'Jafé (“expansão”, Gn 9:27)', root: 'פתה' },
  ישראל: { v: 'יִשְׂרָאֵל', g: 'm', gloss: 'Israel (“Deus prevalece”)', root: 'שרה' },
  מצרים: { v: 'מִצְרַיִם', g: 'f', gloss: 'Egito', note: 'Dual fossilizado, uso feminino.' },
  בבל: {
    v: 'בָּבֶל',
    g: 'f',
    gloss: 'Babilônia (“porta de Deus”; heb. “confusão”, Gn 11:9)',
    root: 'בלל',
  },
  אשור: { v: 'אַשּׁוּר', g: 'f', gloss: 'Assíria' },
  כנען: { v: 'כְּנַעַן', g: 'f', gloss: 'Canaã', root: 'כנע' },
  ציון: { v: 'צִיּוֹן', g: 'f', gloss: 'Sião' },
  גליל: { v: 'גָּלִיל', g: 'm', gloss: 'Galileia (“região, circuito”)', root: 'גלל' },
  ירדן: { v: 'יַרְדֵּן', g: 'm', gloss: 'Jordão (“o que desce”)', root: 'ירד' },
  סיני: { v: 'סִינַי', g: 'm', gloss: 'Sinai' },
};
// Chaves normalizadas (finais→mediais: אברהם→אברהמ), pois a busca usa medial().
const PROPER_NORM: Record<string, HebrewProper> = {};
for (const [k, v] of Object.entries(HEBREW_PROPER)) PROPER_NORM[medial(k)] = v;
export function lookupHebrewProper(consMedial: string): HebrewProper | null {
  return PROPER_NORM[consMedial] ?? null;
}
// Partículas invariáveis: não flexionam — recebem só nota, sem tabelas.
const PARTICLES: Record<string, string> = {
  את: 'marcador do objeto direto (não se traduz)',
  כי: 'porque; que',
  אשר: 'que, o/a qual',
  גם: 'também',
  הנה: 'eis',
  לא: 'não',
  אל: 'para; não (+ proibição)',
  על: 'sobre, contra',
  עם: 'com',
  מן: 'de',
  בין: 'entre',
  תחת: 'debaixo de',
  אחר: 'depois; outro',
  אחרי: 'depois de',
  לפני: 'diante de, antes de',
  כמו: 'como',
  כאשר: 'quando',
  אם: 'se',
  או: 'ou',
  פן: 'para que não',
  עוד: 'ainda',
  מאד: 'muito',
  רק: 'só, apenas',
  אך: 'mas; só',
  כל: 'todo, cada',
  זה: 'este',
  זאת: 'esta',
  אלה: 'estes/estas',
  מי: 'quem?',
  מה: 'que? (interrog.)',
  איה: 'onde?',
  פה: 'aqui',
  כה: 'assim',
  נא: 'por favor (súplica)',
  הלא: 'acaso não…? (pergunta)',
  אף: 'também, até',
  אז: 'então',
  לכן: 'portanto',
  אכן: 'verdadeiramente',
  אולי: 'talvez',
};
// As chaves mantêm as finais ם/ן do texto; a consulta chega com מ/נ (medial).
// Normalizar as chaves uma vez recupera גם, אם, עם, מן e פן.
let particleNorm: Record<string, string> | null = null;

export function lookupParticle(consMedial: string): string | null {
  if (PARTICLES[consMedial]) return PARTICLES[consMedial];
  particleNorm ??= Object.fromEntries(
    Object.entries(PARTICLES).map(([k, v]) => [medial(consOf(k)), v]),
  );
  return particleNorm[medial(consMedial)] ?? null;
}

const DUAL_NOUN_FIRST = new Set([
  'ספר',
  'זכר',
  'קדש',
  'לחם',
  'עבד',
  'מלך',
  'שיר',
  'אור',
  'בקר',
  'זבח',
  'בגד',
  'חיה',
]);

// Verbos extras (além do ROOT_GLOSS de heb.ts) para reconhecer morfologia verbal.
export const EXTRA_VERB_ROOTS = new Set([
  'גנב',
  'בכה',
  'צחק',
  'ילד',
  'גדל',
  'חזק',
  'מהר',
  'עזר',
  'נצל',
  'שרת',
  'נבא',
  'חלם',
  'קבר',
  'סגר',
  'פתח',
  'שבר',
  'הרג',
  'נכה',
  'ירה',
  'למד',
  'שכח',
  'עזב',
  'אסף',
  'קבץ',
  'חרש',
  'רעה',
  'אפה',
  'בשל',
  'לבש',
  'פשט',
  'רחץ',
  'משח',
  'קטר',
  'נסך',
  'שפך',
  'יצק',
  'יסד',
  'שכן',
  'נגע',
  'תפש',
  'אחז',
  'כתב',
  'ברא',
  'שמע',
]);

const NIQQUD_RE = /[ְֱֲֳִֵֶַָֹֺֻּֽֿׁׂ֑-֮׀]/g;
const HEB_RE = '[אבגדהוזחטיכךלמםנןסעפףצץקרשת]';

function stripVowels(s: string): string {
  return s.replace(NIQQUD_RE, '');
}
export function consOf(s: string): string {
  return Array.from(stripVowels(s))
    .filter((ch) => new RegExp(HEB_RE).test(ch))
    .join('');
}
export function medial(s: string): string {
  return s
    .replace(/ך/g, 'כ')
    .replace(/ם/g, 'מ')
    .replace(/ן/g, 'נ')
    .replace(/ף/g, 'פ')
    .replace(/ץ/g, 'צ');
}

const CLITIC_NAME: Record<string, string> = {
  ו: 'וְ (= e)',
  ש: 'שֶׁ (= que)',
  ה: 'הַ (= o/a)',
  ב: 'בְּ (= em)',
  כ: 'כְּ (= como)',
  ל: 'לְ (= para)',
  מ: 'מִ (= de)',
};

/** Remove proclíticos com lastro no léxico: ש/ה/ב/כ/ל/מ só saem se o resto
 *  existir no léxico (בְּרֵאשִׁית→ראשית OK, mas שָׁמַיִם e מִצְרַיִם ficam intactos).
 *  ו (conjunção) sai livre; וַ/וָ (consecutivo) nunca sai. */
export function stripProclitics(vocalized: string): { base: string; clitics: string[] } {
  let rest = vocalized.trim();
  const clitics: string[] = [];
  const cutFirst = (): string => {
    const chars = Array.from(rest);
    let i = 0;
    while (i < chars.length && NIQQUD_RE.test(chars[i])) i++;
    if (i < chars.length) i++;
    while (i < chars.length && NIQQUD_RE.test(chars[i])) i++;
    return chars
      .slice(i)
      .join('')
      .replace(/^[\u05BC\u05BD\u05BF]/, '');
  };
  for (let pass = 0; pass < 3; pass++) {
    const letters = medial(consOf(rest));
    if (letters.length <= 3) break;
    if (lookupNoun(letters)) break; // palavra inteira no léxico: não mexe
    const head = letters[0];
    if (head === 'ו' && /^[\u05B7\u05B8]/.test(rest.slice(1))) break; // wayyiqtol
    if (head !== 'ו' && 'שהבכלמ'.includes(head) === false) break;
    const after = cutFirst();
    const afterCons = medial(consOf(after));
    if (head !== 'ו' && !lookupNoun(afterCons)) break; // sem lastro: não arranca
    rest = after;
    clitics.push(head);
  }
  return { base: rest, clitics };
}

/** Evidência morfológica de verbo na base vocalizada. */
export function looksVerbal(baseVow: string, verbSet: Set<string>): boolean {
  const v = baseVow;
  // wayyiqtol / yiqtol: וַיִּ/יִּ/תִּ/אֶ/נִ… no início
  if (/^וַ[יתאנ]/.test(v)) return true;
  if (/^[ית][ְִַָ]/.test(v) && verbSet.has(medial(consOf(v).slice(1)).slice(0, 3))) return true;
  // yiqtol hifil com sufixo objeto (יַנְחֵנִי): o patah no prefixo e o -נִי
  // colado não podem derrubar a leitura verbal.
  const obj = v.match(/^[ית][ְִַָ](.+?)(נִי|ךָ|וֹ|ָה|נוּ|כֶם|כֵן|ם|ן)$/);
  if (obj) {
    const c = medial(consOf(v));
    const stem = c.slice(1).replace(/(ני|ך|ו|ה|נו|כם|כן|ם|ן)$/, '');
    if (
      verbSet.has(stem) ||
      verbSet.has(`${stem}ה`) ||
      verbSet.has(stem.slice(0, 3))
    )
      return true;
  }
  if (/^[אנ][ְֶַָ]/.test(v) && consOf(v).length >= 4) {
    const cand = medial(consOf(v).slice(1));
    if (verbSet.has(cand.slice(0, 3)) || verbSet.has(cand.slice(-3))) return true;
  }
  // sufixos de qatal — só com lastro na raiz verbal
  const qm = v.match(/(תִּי|תָּ|תְּ|נוּ|תֶּם|תֶּן|וּ)$/);
  if (qm && consOf(v).length >= 4) {
    const core = medial(consOf(v)).slice(0, -consOf(qm[1]).length);
    if (verbSet.has(core) || verbSet.has(core.slice(0, 3)) || verbSet.has(core.slice(-3)))
      return true;
  }
  // infinitivo ל… / particípio מ… — só com lastro na raiz verbal
  if (/^ל[ְִַ]/.test(v) && consOf(v).length >= 4) {
    const core = medial(consOf(v).slice(1));
    if (verbSet.has(core) || verbSet.has(core.slice(0, 3)) || verbSet.has(core.slice(-3)))
      return true;
  }
  if (/^מ[ְִֶַ]/.test(v) && consOf(v).length >= 4 && !/^מַ[^\u05B9]*\u05B9/.test(v)) {
    const core = medial(consOf(v).slice(1));
    if (verbSet.has(core) || verbSet.has(core.slice(0, 3)) || verbSet.has(core.slice(-3)))
      return true;
  }
  // particípio plural sem niqqud (מדברים, משמרים): מ + raiz + ים/ות.
  // Só no plural: no singular (מזבח, משפט, משכן…) o מ pode ser da raiz e o
  // substantivo vence — restringir evita transformar "altar" em verbo.
  if (v.startsWith('מ') && !/^מַ[^\u05B9]*\u05B9/.test(v)) {
    const cons = medial(consOf(v));
    const pl = cons.endsWith('ימ') || cons.endsWith('ות') ? cons.slice(1, -2) : null;
    if (pl && (verbSet.has(pl) || verbSet.has(pl.slice(0, 3)) || verbSet.has(pl.slice(-3))))
      return true;
  }
  const toFinal = (s: string) =>
    s.replace(/[כמנפצ]$/, (c) => ({ כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' })[c] ?? c);
  const hasRoot = (s: string) => verbSet.has(s) || verbSet.has(toFinal(s));
  // hif‘il הִ…/הֶ…/הַ… (inclui guturais como הֶאֱמִין → אמן) e nif‘al נִ…/נֶ… (ex.: נִגְלָתָה → גלה)
  if (/^ה[ִֶַ]/.test(v) && consOf(v).length >= 4) {
    const core = medial(consOf(v).slice(1));
    const noMater =
      core.length === 4 ? `${core[0]}${core.slice(1, 3).replace(/[יו]/g, '')}${core[3]}` : core;
    if (hasRoot(core) || hasRoot(noMater) || hasRoot(core.slice(0, 3))) return true;
  }
  if (/^נ[ִֵַ]/.test(v) && consOf(v).length >= 3) {
    const core = medial(consOf(v).slice(1)).replace(/(תה|ת|נו|תם|תן|ו|ה)$/, '');
    if (hasRoot(core) || hasRoot(`${core}ה`) || hasRoot(core.slice(0, 3))) return true;
  }
  if (v.startsWith('הִ') && consOf(v).length >= 4) return true;
  return false;
}

export type NounClass = 'seg-m' | 'seg-f' | 'qatal' | 'fem-ah' | 'fem-et' | 'other';

export function guessClass(
  entry: NounEntry | null,
  cons: string,
): { cls: NounClass; inferred: boolean } {
  if (entry?.v) {
    // Entrada explicitamente masculina que termina em ה (רעה = pastor) não é
    // "feminino em ־ָה": o léxico manda sobre a forma. Senão os sufixos saíam
    // de רָעָה ("mal") em vez de רֹעִי ("meu pastor").
    if (entry.g === 'm' && cons.endsWith('ה') && cons.length >= 3)
      return { cls: 'other', inferred: false };
    if (cons.endsWith('ה') && cons.length > 2) return { cls: 'fem-ah', inferred: false };
    if (cons.endsWith('ת') && cons.length > 2) return { cls: 'fem-et', inferred: false };
    if (cons.length === 3) {
      // Segolado: CֶCֶC (segol em ambas as sílabas, ex. מֶלֶךְ, סֵפֶר, עֶבֶד).
      // דָּבָר, יוֹם, חֹשֶׁךְ etc. são qatal/padrão — NÃO segolados.
      // QA1219-A8: também os segolados com tsere/holem na 1ª sílaba (סֵפֶר,
      // חֵפֶץ, קֹדֶשׁ) e os de gutural (נַעַר); pontos/dagesh não atrapalham.
      const sk = entry.v
        .normalize('NFD')
        .replace(/[\u0591-\u05AF\u05BC\u05BD\u05C1\u05C2]/g, '')
        .replace(/\u05B0$/, '');
      const isSegol =
        /^[א-ת][\u05B6\u05B5\u05B9\u05B7][א-ת]\u05B6[א-ת]$/.test(sk) || /^[א-ת]\u05B7[אהחע]\u05B7[א-ת]$/.test(sk);
      return {
        cls: isSegol ? (entry.g === 'f' ? 'seg-f' : 'seg-m') : 'qatal',
        inferred: false,
      };
    }
    return { cls: 'other', inferred: false };
  }
  // Palpite para fora do léxico
  if (cons.endsWith('ה') && cons.length > 2) return { cls: 'fem-ah', inferred: true };
  if (cons.endsWith('ת') && cons.length > 2) return { cls: 'fem-et', inferred: true };
  if (cons.length === 3) return { cls: 'seg-m', inferred: true };
  return { cls: 'other', inferred: true };
}

const SUF_PERSONS = [
  '1ª sg (meu)',
  '2ª ms (teu)',
  '2ª fs (tua)',
  '3ª ms (dele)',
  '3ª fs (dela)',
  '1ª pl (nosso)',
  '2ª mpl (vosso)',
  '2ª fpl (vossa)',
  '3ª mpl (deles)',
  '3ª fpl (delas)',
];

/** Sufixos sobre o singular. Recebe o "tronco" pronto por classe. */
function sgSuffixes(stemA: string, stemB: string): string[] {
  // hateph seguido de shewa vira vogal plena (נַעֲר + ְךָ → נַעַרְךָ).
  const fix = (f: string) =>
    f.normalize('NFD').replace(/\u05B2([\u05D0-\u05EA]\u05BC?)\u05B0/, '\u05B7$1\u05B0').normalize('NFC');
  return sgSuffixesRaw(stemA, stemB).map(fix);
}
function sgSuffixesRaw(stemA: string, stemB: string): string[] {
  return [
    `${stemA}ִי`,
    `${stemA}ְךָ`,
    `${stemA}ֵךְ`,
    `${stemA}וֹ`,
    `${stemA}ָהּ`,
    `${stemA}ֵנוּ`,
    `${stemB}כֶם`,
    `${stemB}כֶן`,
    `${stemA}ָם`,
    `${stemA}ָן`,
  ];
}

/**
 * QA1219-A8: os troncos são remontados a partir das consoantes, o que apagava
 * o ponto do shin/sin (רְשָעִי) e o dagesh lene inicial. Devolve à N-ésima
 * consoante do tronco os pontos que ela tinha na palavra original.
 */
function restoreDots(stem: string, vow: string): string {
  const orig = Array.from(vow.normalize('NFD'));
  const marks: string[] = [];
  let ci = -1;
  for (const ch of orig) {
    if (/[\u05D0-\u05EA]/.test(ch)) {
      ci++;
      marks[ci] = '';
    } else if (ci >= 0 && /[\u05C1\u05C2]/.test(ch)) {
      marks[ci] += ch;
    } else if (ci === 0 && ch === '\u05BC') {
      marks[0] += ch;
    }
  }
  let out = '';
  let k = -1;
  for (const ch of Array.from(stem.normalize('NFD'))) {
    out += ch;
    if (/[\u05D0-\u05EA]/.test(ch)) {
      k++;
      const m = marks[k] ?? '';
      if (ch === 'ש' && /[\u05C1\u05C2]/.test(m)) out += m.replace(/\u05BC/g, '');
      if (k === 0 && m.includes('\u05BC') && /[בגדכפת]/.test(ch)) out += '\u05BC';
    }
  }
  return out.normalize('NFC');
}

function segStem(vow: string): string {
  // CֶCֶC → CַCְCְ (אַרְצ־): troca as duas primeiras vogais. QA1219-A8: o tipo
  // do segolado vem da 1ª vogal: tsere = qitl (סֵפֶר → סִפְר־; gutural → חֶפְצ־),
  // holem = qutl (קֹדֶשׁ → קָדְשׁ־), seghol/patah = qatl (מֶלֶךְ → מַלְכּ־).
  const c = consOf(vow);
  const [a, b, d] = Array.from(medial(c)).slice(0, 3);
  const nfd = vow.normalize('NFD');
  const v1 = nfd.match(/[\u05B0-\u05BB\u05C7]/)?.[0] ?? '';
  const first =
    v1 === '\u05B5' ? (/[אהחע]/.test(a) ? '\u05B6' : '\u05B4') : v1 === '\u05B9' ? '\u05B8' : '\u05B7';
  const dl = d && /[בגדכפת]/.test(d) ? '\u05BC' : '';
  // Gutural no meio leva hateph-patah, não shewa: נַעַר → נַעֲרִי.
  const mid = /[אהחע]/.test(b) ? '\u05B2' : '\u05B0';
  return restoreDots(`${a}${first}${b}${mid}${d}${dl}`, vow);
}

function qatalStems(vow: string): [string, string] {
  const c = Array.from(medial(consOf(vow))).slice(0, 3);
  if (c.length < 3) return [vow, vow];
  const [a, b, d] = c;
  // QA1219-A8: sufixo pesado sobre o construto: דְּבַרְכֶם (não *דִּבַרְכֶם).
  const sh = /[אהחע]/.test(a) ? '\u05B2' : '\u05B0';
  return [restoreDots(`${a}ְ${b}ָ${d}`, vow), restoreDots(`${a}${sh}${b}ַ${d}ְ`, vow)]; // דְּבָר / דְּבַרְ
}

function femAhStems(vow: string): [string, string] {
  const base = stripVowels(vow).replace(/ה$/, '');
  const c = Array.from(medial(consOf(base))).join('');
  void c;
  // תּוֹרָה → tronco A תּוֹרָת / tronco B תּוֹרַתְ
  // reconstrói com a vogal original + ת
  const stemCore = base;
  return [`${stemCore}ָת`, `${stemCore}ַתְ`];
}

export interface NounAnalysis {
  baseVow: string; // base vocalizada p/ exibir
  entry: NounEntry | null;
  cls: NounClass;
  inferred: boolean;
  clitics: string[];
  tables: MorphTable[];
  notes: string[];
  gloss?: string;
  titleExtra: string;
}

const CLS_LABEL: Record<NounClass, string> = {
  'seg-m': 'segolado masculino',
  'seg-f': 'segolado feminino',
  qatal: 'modelo qatal',
  'fem-ah': 'feminino em ־ָה',
  'fem-et': 'feminino em ־ֶת',
  other: 'padrão',
};

function withArticle(vow: string): string {
  // הַ antes de consoante comum; הָ antes de א/ע/ר átonos
  const first = medial(consOf(vow))[0] ?? '';
  const art = 'אער'.includes(first) ? 'הָ' : 'הַ';
  // QA1219-A8: o artigo dobra a consoante seguinte (dagesh forte): הַמֶּלֶךְ.
  // Guturais e ר não levam dagesh (ה/ח só com duplicação virtual).
  if ('אהחער'.includes(first)) return `${art}${vow}`;
  const nfd = vow.normalize('NFD');
  if (nfd.length > 1 && /[\u05D0-\u05EA]/.test(nfd[0]) && !/^.[\u0591-\u05C7]*\u05BC/.test(nfd)) {
    return `${art}${(nfd[0] + '\u05BC' + nfd.slice(1)).normalize('NFC')}`;
  }
  return `${art}${vow}`;
}

export function analyzeHebrewNoun(rawInput: string): NounAnalysis | null {
  const input = (rawInput || '').trim();
  if (!input) return null;
  const { base, clitics } = stripProclitics(input);
  const cons = medial(consOf(base));
  if (!cons) return null;
  const key = cons;
  const entry = lookupNoun(key);
  const { cls, inferred } = guessClass(entry, cons);
  const baseVow = entry?.v ?? base;
  const tables: MorphTable[] = [];
  const notes: string[] = [];
  const sec = baseVow;

  const cliticLabel = clitics.length
    ? clitics.map((c) => CLITIC_NAME[c] ?? c).join(' + ') +
      (entry ? ' + artigo assimilado quando houver' : '')
    : '—';

  // T1 — identificação
  const numNote = entry?.pluraliaTantum
    ? 'pluralia tantum (plural de extensão) — não existe singular no léxico'
    : entry && !entry.pl && !entry.dual
      ? 'singular tantum no léxico'
      : '';
  tables.push({
    caption: 'A palavra',
    head: ['campo', 'valor'],
    rows: [
      ['forma no texto', input],
      ['clíticos', cliticLabel],
      ['base', baseVow],
      ['classe', CLS_LABEL[cls] + (inferred ? ' (inferida — confira)' : '')],
      ['gênero', entry ? (entry.g === 'f' ? 'feminino' : 'masculino') : 'incerto (fora do léxico)'],
      ['significado', entry?.gloss ?? '—'],
      ...(entry?.root
        ? [
            [
              'raiz aparentada',
              `${entry.root} (“${entry.rootGloss ?? 'ver paradigma'}”)`,
            ] as string[],
          ]
        : []),
      ...(numNote ? [['número', numNote] as string[]] : []),
    ],
    section: sec,
  });

  // T2 — absoluto / construto / artigo
  const csg =
    entry?.csg ??
    (cls === 'seg-m' || cls === 'seg-f'
      ? baseVow
      : cls === 'fem-ah'
        ? femAhStems(baseVow)[0].replace(/ָת$/, 'ַת')
        : cls === 'qatal'
          ? qatalStems(baseVow)[0].replace(/^(.)ְ(.)ָ(.)$/, '$1ְ$2ַ$3')
          : baseVow);
  const hasPl = !!entry?.pl;
  const cpl = entry?.cpl ?? '';
  tables.push({
    caption: 'Absoluto · construto · com artigo',
    head: ['', 'absoluto', 'construto (“X de…”)', 'com artigo'],
    rows: [
      ...(entry?.pluraliaTantum
        ? []
        : [['singular', baseVow, csg, withArticle(baseVow)] as string[]]),
      ...(hasPl ? [['plural', entry!.pl!, cpl || '—', withArticle(entry!.pl!)] as string[]] : []),
      ...(entry?.dual
        ? [['dual', entry.dual, entry.cdual ?? '—', withArticle(entry.dual)] as string[]]
        : []),
    ],
    note: 'O construto liga duas palavras (דְּבַר־יְהוָה “a palavra do SENHOR”); o artigo some no construto e reaparece no 2º termo.',
    section: sec,
  });

  // T3 — sufixos sobre o singular
  let sA = '',
    sB = '';
  if (cls === 'seg-m' || cls === 'seg-f') {
    const s = segStem(baseVow);
    sA = s;
    sB = `${s}ְ`;
  } else if (cls === 'qatal' && /\u05D5[\u05B9\u05BC]|\u05B4\u05D9/.test(baseVow.normalize('NFD'))) {
    // QA1219-A8: vogal longa escrita com mater (יוֹם, סוּס, שִׁיר) não reduz:
    // יוֹמִי, não יְוָמִי.
    const fixed = baseVow.normalize('NFC').replace(/[ךםןףץ]([\u0591-\u05C7]*)$/, (m, marks) => medial(m[0]) + marks.replace(/\u05B0/g, ''));
    sA = fixed;
    sB = `${fixed}ְ`;
  } else if (cls === 'qatal') {
    const [a, b] = qatalStems(baseVow);
    sA = a;
    sB = b;
  } else if (cls === 'fem-ah') {
    const [a, b] = femAhStems(baseVow);
    sA = a;
    sB = b;
  } else if (cls === 'fem-et') {
    sA = baseVow;
    sB = `${baseVow}ְ`;
  } else if (entry?.g === 'm' && cons.endsWith('ה') && cons.length >= 3) {
    // Lamed-he masculino (רֹעֶה): tema = base sem a vogal final + ה.
    const stem = baseVow.replace(/ֶה$/, '');
    sA = stem;
    sB = `${stem}ְ`;
  }
  if (sA) {
    tables.push({
      caption: 'Sufixos pronominais — singular (“minha terra”, “tua palavra”…) ',
      head: ['pessoa', 'forma'],
      rows: SUF_PERSONS.map((p, i) => [p, sgSuffixes(sA, sB)[i]]),
      note: 'Ex.: אַרְצִי “minha terra”, דְּבָרְךָ “tua palavra”, תּוֹרָתוֹ “a lei dele”.',
      section: sec,
    });
  }

  // T4 — sufixos sobre o plural
  if (entry?.pl) {
    const plStem = stripVowels(entry.pl).replace(/ם$/, '');
    const femPl = medial(consOf(entry.pl)).endsWith('ות');
    const forms = femPl
      ? [
          `${plStem}ַי`,
          `${plStem}ֶיךָ`,
          `${plStem}ַיִךְ`,
          `${plStem}ָיו`,
          `${plStem}ֶיהָ`,
          `${plStem}ֵינוּ`,
          `${plStem}ֵיכֶם`,
          `${plStem}ֵיכֶן`,
          `${plStem}ֵיהֶם`,
          `${plStem}ֵיהֶן`,
        ]
      : (() => {
          // ERR-134: o plural masculino já termina em -ִים; somar -ַי ao tema
          // consonantal "בני" duplicava o yod (בניַי). Tema leve = plural
          // absoluto sem -ִים (בָּנַי); tema pesado = construto sem -ֵי (בְּנֵיכֶם).
          const light = /\u05B4?ים$/.test(entry.pl)
            ? entry.pl.replace(/\u05B4?ים$/, '')
            : plStem.replace(/י$/, '');
          const heavy = entry.cpl && /\u05B5י$/.test(entry.cpl)
            ? entry.cpl.replace(/\u05B5י$/, '')
            : light;
          return [
            `${light}ַי`,
            `${light}ֶיךָ`,
            `${light}ַיִךְ`,
            `${light}ָיו`,
            `${light}ֶיהָ`,
            `${light}ֵינוּ`,
            `${heavy}ֵיכֶם`,
            `${heavy}ֵיכֶן`,
            `${heavy}ֵיהֶם`,
            `${heavy}ֵיהֶן`,
          ];
        })();
    tables.push({
      caption: 'Sufixos pronominais — plural (“minhas palavras”…) ',
      head: ['pessoa', 'forma'],
      rows: SUF_PERSONS.map((p, i) => [p, forms[i]]),
      note: 'Ex.: דְּבָרַי “minhas palavras”, בָּנָיו “os filhos dele”.',
      section: sec,
    });
  }

  // T5 — dual com sufixo (só se houver dual)
  if (entry?.dual) {
    const d0 = stripVowels(entry.dual).replace(/יִם$/, '');
    tables.push({
      caption: 'Dual com sufixo',
      head: ['pessoa', 'forma'],
      rows: [
        ['1ª sg (minhas duas…)', `${d0}ַי`],
        ['2ª ms', `${d0}ֶיךָ`],
        ['3ª ms', `${d0}ָיו`],
        ['1ª pl', `${d0}ֵינוּ`],
        ['3ª mpl', `${entry.cdual ?? ''}הֶם`],
      ],
      note: 'Ex.: עֵינַי “meus olhos”, יָדֶיךָ “tuas mãos”.',
      section: sec,
    });
  }

  if (entry?.note) notes.push(entry.note);
  if (inferred)
    notes.push(
      'Fora do léxico: classe e formas INFERIDAS pela regra — confira no dicionário da aba Leitura.',
    );
  if (DUAL_NOUN_FIRST.has(key))
    notes.push(
      'Esta raiz também é verbal — pesquise a forma verbal (ex. futuro com י/ת) para ver a conjugação.',
    );

  return {
    baseVow,
    entry,
    cls,
    inferred,
    clitics,
    tables,
    notes,
    gloss: entry?.gloss,
    titleExtra: `${baseVow} · substantivo ${entry ? (entry.g === 'f' ? 'feminino' : 'masculino') : ''}${entry?.gloss ? ` · “${entry.gloss}”` : ''}`,
  };
}

export { DUAL_NOUN_FIRST };
