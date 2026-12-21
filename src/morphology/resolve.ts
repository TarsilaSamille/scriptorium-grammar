// Fonte única de classe e glosa para o popup de leitura e o painel de gramática.
//
// Antes, o popup lia só a etiqueta do verbete (QUando havia) e o painel lia o
// motor morfológico: as duas telas discordavam (true = adjetivo no popup e
// substantivo no painel; a = artigo no popup e "—" no painel). Aqui as duas
// passam a consumir a MESMA resolução: classe fechada > nome próprio > regras
// da língua > etiqueta do verbete. Nunca fallback cego para substantivo.

import { closedClassOf } from './closedClassDetect';
import { detectProperNoun } from './properNouns';
import { classFromTag, isClosedClass, isProperTag, type WordClassId } from './wordClasses';
import { normalizePos } from '../dictionary/pos';
import type { LangTab } from './adapters';

// Formas da KJV e classes fechadas que o motor resolve sem precisar de rede.
const KJV_VERBS = new Set([
  'shineth', 'maketh', 'cometh', 'goeth', 'saith', 'hath', 'doth', 'sayeth',
  'believeth', 'receiveth', 'speaketh', 'teacheth', 'loveth', 'feareth',
  'hopeth', 'calleth', 'asketh', 'seeketh', 'knocketh', 'abideth', 'dwelleth',
  'art', 'wast', 'wert', 'hast', 'hadst', 'didst', 'spake', 'brake', 'came',
  'saw', 'knew', 'gave', 'took', 'wrote', 'rose', 'knowest', 'believest',
  'multiply', 'forgive', 'forgave',
]);
const KJV_PRONOUNS = new Set(['thou', 'thee', 'thy', 'thine', 'ye', 'thyself']);
const MODALS = new Set([
  'can', 'could', 'may', 'might', 'must', 'shall', 'should', 'will', 'would', 'ought',
]);
const ADJECTIVES = new Set([
  'true', 'truer', 'truest', 'good', 'bad', 'great', 'small', 'little', 'old',
  'new', 'young', 'high', 'low', 'long', 'short', 'holy', 'righteous', 'wicked',
  'eternal', 'living', 'dead', 'first', 'last', 'full', 'empty', 'blind', 'deaf',
  'dumb', 'lame', 'sick', 'whole', 'clean', 'unclean', 'faithful', 'merciful',
  'gracious',
]);
const EN_ADVERBS = new Set([
  'not', 'very', 'too', 'also', 'now', 'then', 'today', 'always', 'never', 'often',
  'here', 'there', 'whence', 'thence', 'hence', 'whither', 'thither', 'hither',
]);
const EN_IRREGULAR_VERBS = new Set([
  'be', 'am', 'is', 'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had',
  'do', 'does', 'did', 'make', 'made', 'say', 'said', 'go', 'went', 'gone',
  'come', 'came', 'see', 'saw', 'seen', 'know', 'knew', 'known', 'take', 'took',
  'taken', 'give', 'gave', 'given', 'find', 'found', 'speak', 'spoke', 'spoken',
  'forgive', 'forgave', 'forgiven',
]);

// Espanhol (RV1960): classes fechadas que caíam no fallback de substantivo.
// `no`, `se`, `del` viravam "nos", "ses", "deles" — plurais inexistentes.
const ES_ADVERBS = new Set([
  'no', 'sí', 'ya', 'aún', 'aun', 'muy', 'más', 'menos', 'también', 'tampoco',
  'aquí', 'allí', 'ahí', 'ahora', 'siempre', 'nunca', 'jamás', 'a veces',
]);
const ES_CLITICS = new Set([
  'se', 'me', 'te', 'le', 'lo', 'la', 'nos', 'os', 'les', 'las', 'los',
]);
const ES_CONTRACTIONS = new Set(['del', 'al']);
const ES_ADJECTIVES = new Set([
  'lleno', 'llena', 'llenos', 'llenas', 'enviado', 'enviada', 'enviados',
  'enviadas', 'primero', 'primera', 'bueno', 'buena', 'grande', 'santo', 'nuevo', 'viejo', 'todo', 'toda', 'otro', 'otra', 'mucho', 'mucha',
]);
const ES_FIXED_NOUNS = new Set([
  'principio', 'principios', 'cielo', 'cielos', 'hombre', 'hombres', 'luz', 'luces',
  'pez', 'peces', 'ley', 'leyes',
]);

// Grego: substantivos puros em -ος que o motor reconhece e que não devem
// abrir o paradigma de adjetivo (λόγη, λόγα) quando não há POS no verbete.
const GRC_PURE_NOUNS = new Set(['λόγος', 'λόγοι', 'φῶς', 'φωτός', 'ἄνθρωπος', 'κόσμος']);

// Correções de POS para casos onde o tagger do dicionário errou.
// Chave: "${lang}/${word.lowerCase()}" -> POS correto.
// Mantido à mão enquanto o tagger não é retreinado para essas línguas.
export const POS_CORRECTIONS: Record<string, string> = {
  // γεννάω is an unambiguous contract verb; remove erroneous noun counts.
  'grc/γεννάω': 'VERB',
  // portugues: verbos marcados como ADP pelo tagger e adjetivos/conj comuns marcados como PROPN
  'pt/ressuscitara': 'VERB',
  'pt/pois': 'SCONJ',
  'pt/maligno': 'ADJ',
  // espanhol: verbos marcados como PROPN/ADP/etc pelo tagger
  'es/ven': 'VERB',
  'es/acechemos': 'VERB',
  'es/levanta': 'VERB',
  // falsos PROPN de início de versículo (presentes no port Kotlin do Mobile)
  'es/gozaos': 'VERB',
  'es/viendo': 'VERB',
  'es/sentándose': 'VERB',
  'es/llegó': 'VERB',
  'es/todos': 'ADJ',
  // alemão: verbos/substantivos marcados erroneamente como PROPN
  'de/ziehet': 'VERB',
  // japonês: advérbio composto não listado em partículas simples
  'ja/はじめに': 'ADV',
  'ja/初めに': 'ADV',
  'ja/いつまでも': 'ADV',
  // chinês: 說/说 marcados como NOUN antes de VERB + palavras ausentes do dicionário
  // ERR-124: 地 sozinho é o substantivo «terra» (dì); a partícula -地 só vive em compostos.
  'zh/地': 'NOUN',
  // QA1219-A9: garam = «sal» (substantivo); o dicionário trazia ADJ.
  'id/garam': 'NOUN',
  // QA1219-A11: beato é adjetivo (o plural beati já está mais abaixo).
  'it/beato': 'ADJ',
  'zh/說': 'VERB',
  'zh/说': 'VERB',
  'zh/沒有': 'VERB',
  'zh/没有': 'VERB',
  'zh/算不得': 'VERB',
  'zh/凡事': 'PRON',
  'zh/如今': 'ADV',
  'zh/雖然': 'SCONJ',
  'zh/虽然': 'SCONJ',
  'zh/若是': 'SCONJ',
  // italiano: 'olocausto' marcado como ADP pelo tagger
  'it/olocausto': 'NOUN',
  // coreano: partículas marcadas como ADV pelo tagger
  // 하나님이 é 하나님 + 이 (partícula de sujeito): não abrir como nome próprio
  // com a partícula colada no título.
  'ko/하나님이': 'NOUN',
  'ko/일에': 'ADP',
  'ko/자에게': 'ADP',
  'ko/자로': 'ADP',
  'ko/근신함을': 'ADP',
  'ko/잠언과': 'ADP',
  // M2-BUG-09: 이다 é cópula/verbo, não partícula de caso.
  'ko/이다': 'VERB',
  // QA 2.5: 말 ('palavra; discurso; cavalo') é substantivo; o verbo é 말하다/말다.
  'ko/말': 'NOUN',
  // árabe: o tagger Stanza erra nestas partículas/clíticos. A chave é SEM
  // harakat (a superfície do leitor também é limpa antes da consulta).
  'ar/في': 'ADP',
  'ar/هذا': 'PRON',
  'ar/يضيء': 'VERB',
  'ar/فِي': 'ADP',
  'ar/هذَا': 'PRON',
  'ar/يُضِيءُ': 'VERB',
  'ar/قَدْ': 'PART',
  'ar/مِنْ': 'ADP',
  'ar/مَنْ': 'PRON',
  'ar/من': 'ADP',
  'ar/قد': 'PART',
  'ar/لك': 'ADP',
  'ar/أن': 'SCONJ',
  'ar/إن': 'SCONJ',
  // QA 27/11 — correções curadas para formas que o tagger erra em todos os
  // idiomas. Eliminam os chips espúrios e as classes contraditórias no popup.
  // grego
  'grc/ἐν': 'ADP',
  'grc/πρὸς': 'ADP',
  'grc/ἦν': 'VERB',
  'grc/ὁ': 'DET',
  'grc/πάντα': 'ADJ',
  'grc/αὐτοῦ': 'PRON',
  // M2-BUG-04: o tagger marca ADJ (6) × VERB (2) e o painel abria
  // "Adjetivo (1 TABELA)" com nota de verbo contrato em -αω.
  'grc/ἀγαπάω': 'VERB',
  // inglês
  'en/created': 'VERB',
  'en/good': 'ADJ',
  'en/upon': 'ADP',
  // japonês
  'ja/牧者': 'NOUN',
  'ja/恐れません': 'VERB',
  'ja/乏い': 'ADJ',
  // alemão
  'de/weidet': 'VERB',
  'de/anfang': 'NOUN',
  'de/das': 'DET',
  'de/dasselbe': 'PRON',
  // chinês
  'zh/創造': 'VERB',
  'zh/好': 'ADJ',
  'zh/這是': 'PRON',
  // 這/这 é demonstrativo com valor pronominal na CUV; o tagger marcou DET e
  // o popup passava a exibir "artigo" depois de carregar o verbete.
  'zh/這': 'PRON',
  'zh/这': 'PRON',
  'zh/的': 'PART',
  // espanhol
  'es/faltará': 'VERB',
  'es/pastor': 'NOUN',
  'es/falto': 'ADJ',
  // francês
  'fr/suis': 'AUX',
  'fr/sont': 'AUX',
  'fr/est': 'AUX',
  'fr/sommes': 'AUX',
  'fr/fus': 'AUX',
  'fr/condamnation': 'NOUN',
  'fr/commencement': 'NOUN',
  // hebraico (chaves sem niqqud; correctedPos also testa a forma raspada)
  'heb/ברא': 'VERB',
  'heb/השמים': 'NOUN',
  'heb/טוב': 'ADJ',
  'heb/אשר': 'PRON',
  'heb/את': 'PART',
  // Formas vocalizadas (niqqud preservado): a chave exata vence sempre.
  'heb/בָּרָא': 'VERB',
  'heb/הַשָּׁמַיִם': 'NOUN',
  'heb/טוֹב': 'ADJ',
  'heb/אֲשֶׁר': 'PRON',
  'heb/אֵת': 'PART',
  // Clítico + substantivo: a forma não é só preposição nem só substantivo.
  'heb/לָרָקִיעַ': 'ADP+NOUN',
  // indonésio
  'id/dijadikan': 'VERB',
  'id/kegelapan': 'NOUN',
  // raiz adjetival: não abrir tabela de substantivo com plural gelap-gelap
  'id/gelap': 'ADJ',
  'id/dia': 'PRON',
  'id/Dia': 'PRON',
  'id/oleh': 'ADP',
  // O verbete não traz POS confiável para voz meN-/ber-: o dicionário marca
  // `berkata` como substantivo e `menjadi` como advérbio, mas as duas formas
  // são verbos derivados das raízes reais `kata` e `jadi`.
  'id/berkata': 'VERB',
  'id/menjadi': 'VERB',
  // latim
  'la/creavit': 'VERB',
  'la/inanis': 'ADJ',
  'la/his': 'PRON',
  'la/dixitque': 'VERB',
  // português
  'pt/faltará': 'VERB',
  'pt/o': 'DET',
  'pt/verdejantes': 'ADJ',
  'pt/comigo': 'PRON',
  'pt/pelo': 'ADP',
  // russo
  'ru/слово': 'NOUN',
  'ru/светит': 'VERB',
  'ru/него': 'PRON',
  // coreano
  'ko/그': 'PRON',
  'ko/좋았더라': 'ADJ',
  'ko/창조하시니라': 'VERB',
  // italiano
  'it/temerei': 'VERB',
  'it/pastore': 'NOUN',
  'en/there': 'ADV',
  'en/here': 'ADV',
  'en/now': 'ADV',
  'en/then': 'ADV',
  'en/where': 'ADV',
  'en/when': 'ADV',
  'en/how': 'ADV',
  'en/why': 'ADV',
  'en/not': 'ADV',
  'en/thus': 'ADV',
  'en/also': 'ADV',
  // ذهب e era são homógrafos: o POS do verbete (VERB/NOUN e AUX/VERB) manda,
  // senão as ocorrências nominais de "ouro" e o auxiliar `era` perdem a classe.
  'fr/créa': 'VERB',

  // === QA v1.4.251 (ERR-92..142): correções de POS por evidência do reteste ===
  // Francês: pretéritos e imperfeitos caíam como substantivo com plural sintético.
  'fr/étais': 'VERB', 'fr/était': 'VERB', 'fr/appela': 'VERB', 'fr/seront': 'VERB',
  'fr/venins': 'VERB', 'fr/venint': 'VERB', 'fr/vinînmes': 'VERB', 'fr/vininrent': 'VERB',
  'fr/vus': 'VERB', 'fr/vut': 'VERB', 'fr/vurent': 'VERB',
  'fr/prins': 'VERB', 'fr/print': 'VERB', 'fr/prinrent': 'VERB', 'fr/prirent': 'VERB', 'fr/vint': 'VERB', 'fr/vinrent': 'VERB',
  'fr/heureux': 'ADJ', 'fr/eaux': 'NOUN',
  // Italiano: passato remoto e plurais irregulares.
  'it/creò': 'VERB', 'it/creòi': 'NOUN', 'it/occhi': 'NOUN', 'it/uomini': 'NOUN',
  'it/beatii': 'ADJ', 'it/dite': 'NOUN', 'it/manii': 'NOUN',
  'it/beati': 'ADJ', 'it/dita': 'NOUN', 'it/mani': 'NOUN', 'it/tenebre': 'NOUN',
  // Alemão: adjetivo e substantivos com gênero errado.
  'de/selig': 'ADJ', 'de/Finsternis': 'NOUN', 'de/Bücher': 'NOUN', 'de/Wassern': 'NOUN',
  'de/nannte': 'VERB', 'de/vergib': 'VERB',
  // Português: formas de ser/ir, preposição e plurais.
  'pt/fosse': 'VERB', 'pt/homens': 'NOUN', 'pt/céus': 'NOUN',
  'pt/boas': 'ADJ', 'pt/bem-aventurados': 'ADJ',
  // Espanhol: plurais e subjuntivo de querer/saber.
  'es/hay': 'VERB', 'es/cielos': 'NOUN', 'es/hombres': 'NOUN', 'es/luces': 'NOUN',
  'es/bienaventurados': 'ADJ', 'es/peces': 'NOUN', 'es/leyes': 'NOUN',
  'es/sées': 'VERB', 'es/sée': 'VERB', 'es/séen': 'VERB',
  // Inglês: -ly não é advérbio em "multiply"; forgive é irregular.
  'en/multiply': 'VERB', 'en/forgive': 'VERB', 'en/forgived': 'VERB',
  // Grego: aoristos eram lidos como substantivo; artigos como adjetivo.
  'grc/ἐποίησεν': 'VERB', 'grc/ἐκάλεσεν': 'VERB', 'grc/θεοῦ': 'NOUN', 'grc/μακάριος': 'ADJ', 'grc/μακαρίου': 'ADJ', 'grc/μακάριοι': 'ADJ', 'grc/τῇ': 'DET',
  'grc/τέκνα': 'NOUN', 'grc/πόλεως': 'NOUN', 'grc/βασιλέως': 'NOUN',
  'grc/οὐρανόν': 'NOUN', 'grc/ἔρχομαι': 'VERB',
  // Coreano: partículas e lemas honríficos.
  'ko/기도': 'NOUN', 'ko/보시기에': 'VERB', 'ko/영접하는': 'VERB', 'ko/계시니라': 'VERB',
  'ko/있나니': 'VERB', 'ko/것임이요': 'NOUN',
  // Indonésio: afixos e classes.
  'id/terang': 'ADJ', 'id/datang': 'VERB', 'id/pergi': 'VERB', 'id/Firman': 'NOUN',
  'id/menciptakan': 'VERB', 'id/berfirman': 'VERB', 'id/jadilah': 'VERB',
  // Árabe: artigo/proclíticos e plural "corações".
  'ar/الْبَدْءِ': 'NOUN', 'ar/السَّمَاوَاتِ': 'NOUN', 'ar/الأَرْضَ': 'NOUN',
  'ar/النُّورَ': 'NOUN', 'ar/الْعَالَمُ': 'NOUN', 'ar/طُوبَى': 'NOUN',
  'ar/قُلُوبِ': 'NOUN', 'ar/ذَهَبَ': 'VERB',
  // Hebraico: tetragrama e pronomes.
  'heb/יְהוָה': 'PROPN', 'heb/בָּנִים': 'NOUN', 'heb/אָנֹכִי': 'PRON',
  // --- apply-correcoes-gramatica (gerado; edite pelo JSON de correções) ---
  'ar/إِلَيْكُمْ': 'ADP',
  'ar/بِحَسَبِ': 'ADP',
  'ar/بَعْدِي': 'ADP',
  'ar/بَيْنَنَا': 'ADP',
  'ar/رَبِّي': 'NOUN',
  'ar/عَبْرَةَ': 'PROPN',
  'ar/عَلَيْكَ': 'ADP',
  'ar/عَلَيْكُمْ': 'ADP',
  'ar/عَلَيْنَا': 'ADP',
  'ar/عَلَيْهِ': 'ADP',
  'ar/عِنْدَهُ': 'ADP',
  'ar/قَبْلَكُمْ': 'ADP',
  'ar/قَبْلِي': 'ADP',
  'ar/قُدَّامَهُ': 'ADP',
  'ar/قُدَّامِي': 'ADP',
  'ar/لَهُمَا': 'ADP',
  'ar/لِي': 'ADP',
  'ar/هُوَذَا': 'INTJ',
  'ar/وَلكِنَّنَا': 'CCONJ',
  'de/allein': 'ADV',
  'de/also': 'ADV',
  'de/andere': 'ADJ',
  'de/arm': 'ADJ',
  'de/da': 'ADV',
  'de/darum': 'ADV',
  'de/doch': 'ADV',
  'de/dritte': 'ADJ',
  'de/eingeborenen': 'ADJ',
  'de/erste': 'ADJ',
  'de/ersten': 'ADJ',
  'de/finster': 'ADJ',
  'de/finstern': 'ADJ',
  'de/gerecht': 'ADJ',
  'de/gesinnt': 'ADJ',
  'de/getrost': 'ADJ',
  'de/gewiß': 'ADJ',
  'de/gott': 'PROPN',
  'de/grünes': 'ADJ',
  'de/hin': 'ADV',
  'de/ihr': 'PRON',
  'de/letzten': 'ADJ',
  'de/messias': 'PROPN',
  'de/nütze': 'ADJ',
  'de/offen': 'ADJ',
  'de/rechte': 'ADJ',
  'de/rechtes': 'ADJ',
  'de/satt': 'ADJ',
  'de/siehe': 'INTJ',
  'de/so': 'ADV',
  'de/vollkommen': 'ADJ',
  'de/warum': 'ADV',
  'de/weiter': 'ADV',
  'de/wert': 'ADJ',
  'de/wie': 'ADV',
  'de/wo': 'ADV',
  'de/woher': 'ADV',
  'en/about': 'ADP',
  'en/above': 'ADP',
  'en/after': 'ADP',
  'en/all': 'DET',
  'en/anointed': 'ADJ',
  'en/answer': 'NOUN',
  'en/arm': 'NOUN',
  'en/before': 'ADP',
  'en/beginning': 'NOUN',
  'en/beside': 'ADP',
  'en/beyond': 'ADP',
  'en/black': 'ADJ',
  'en/but': 'CCONJ',
  'en/by': 'ADP',
  'en/cause': 'NOUN',
  'en/creeping': 'ADJ',
  'en/dead': 'ADJ',
  'en/distress': 'NOUN',
  'en/dry': 'ADJ',
  'en/dumb': 'ADJ',
  'en/even': 'ADV',
  'en/fifth': 'ADJ',
  'en/fish': 'NOUN',
  'en/form': 'NOUN',
  'en/fourth': 'ADJ',
  'en/gathering': 'NOUN',
  'en/glory': 'NOUN',
  'en/god': 'PROPN',
  'en/god\'s': 'PROPN',
  'en/grave': 'NOUN',
  'en/ground': 'NOUN',
  'en/hearing': 'NOUN',
  'en/hiding': 'NOUN',
  'en/holy': 'ADJ',
  'en/hope': 'NOUN',
  'en/in': 'ADP',
  'en/judge': 'NOUN',
  'en/light': 'NOUN',
  'en/like': 'ADP',
  'en/means': 'NOUN',
  'en/measure': 'NOUN',
  'en/meek': 'ADJ',
  'en/mortal': 'ADJ',
  'en/name': 'NOUN',
  'en/name\'s': 'NOUN',
  'en/no': 'DET',
  'en/nothing': 'PRON',
  'en/offering': 'NOUN',
  'en/old': 'ADJ',
  'en/on': 'ADP',
  'en/open': 'ADJ',
  'en/over': 'ADP',
  'en/own': 'ADJ',
  'en/perfect': 'ADJ',
  'en/place': 'NOUN',
  'en/plant': 'NOUN',
  'en/poor': 'ADJ',
  'en/present': 'ADJ',
  'en/raca': 'INTJ',
  'en/reason': 'NOUN',
  'en/record': 'NOUN',
  'en/report': 'NOUN',
  'en/reward': 'NOUN',
  'en/right': 'ADJ',
  'en/righteous': 'ADJ',
  'en/root': 'NOUN',
  'en/sacrifice': 'NOUN',
  'en/salt': 'NOUN',
  'en/saving': 'ADP',
  'en/second': 'ADJ',
  'en/shadow': 'NOUN',
  'en/shoe\'s': 'NOUN',
  'en/sin': 'NOUN',
  'en/sixth': 'ADJ',
  'en/slaughter': 'NOUN',
  'en/spoil': 'NOUN',
  'en/stone': 'NOUN',
  'en/subject': 'ADJ',
  'en/tenth': 'ADJ',
  'en/that': 'SCONJ',
  'en/these': 'DET',
  'en/third': 'ADJ',
  'en/this': 'DET',
  'en/through': 'ADP',
  'en/travail': 'NOUN',
  'en/under': 'ADP',
  'en/unjust': 'ADJ',
  'en/until': 'ADP',
  'en/water': 'NOUN',
  'en/weak': 'ADJ',
  'en/white': 'ADJ',
  'en/whole': 'ADJ',
  'en/within': 'ADP',
  'en/without': 'ADP',
  'en/witness': 'NOUN',
  'en/works': 'NOUN',
  'es/abierta': 'ADJ',
  'es/acuerdo': 'NOUN',
  'es/adelante': 'ADV',
  'es/al': 'ADP',
  'es/antes': 'ADV',
  'es/antiguos': 'ADJ',
  'es/aun': 'ADV',
  'es/blanco': 'ADJ',
  'es/bueno': 'ADJ',
  'es/buenos': 'ADJ',
  'es/conforme': 'ADP',
  'es/cuales': 'PRON',
  'es/cuarto': 'ADJ',
  'es/culpable': 'ADJ',
  'es/décima': 'ADJ',
  'es/del': 'ADP',
  'es/derecha': 'ADJ',
  'es/después': 'ADV',
  'es/dios': 'PROPN',
  'es/escrito': 'VERB',
  'es/fuera': 'ADV',
  'es/grande': 'ADJ',
  'es/grandes': 'ADJ',
  'es/hechas': 'VERB',
  'es/injustos': 'ADJ',
  'es/justo': 'ADJ',
  'es/justos': 'ADJ',
  'es/librado': 'VERB',
  'es/limpio': 'ADJ',
  'es/llamado': 'VERB',
  'es/malo': 'ADJ',
  'es/malos': 'ADJ',
  'es/mansos': 'ADJ',
  'es/marinos': 'ADJ',
  'es/mayor': 'ADJ',
  'es/mayores': 'ADJ',
  'es/menor': 'ADJ',
  'es/mira': 'VERB',
  'es/misericordiosos': 'ADJ',
  'es/negro': 'ADJ',
  'es/ninguna': 'DET',
  'es/otra': 'DET',
  'es/pequeño': 'ADJ',
  'es/pequeños': 'ADJ',
  'es/perfecto': 'ADJ',
  'es/perfectos': 'ADJ',
  'es/pobres': 'ADJ',
  'es/quinto': 'ADJ',
  'es/recibido': 'VERB',
  'es/renuevo': 'NOUN',
  'es/sal': 'NOUN',
  'es/santo': 'ADJ',
  'es/seco': 'ADJ',
  'es/según': 'ADP',
  'es/segundo': 'ADJ',
  'es/sexto': 'ADJ',
  'es/tanto': 'ADV',
  'es/tercero': 'ADJ',
  'es/toda': 'DET',
  'es/todo': 'DET',
  'es/último': 'ADJ',
  'es/unigénito': 'ADJ',
  'es/vacía': 'ADJ',
  'es/verdadero': 'ADJ',
  'es/verde': 'ADJ',
  'es/viviente': 'ADJ',
  'es/vivientes': 'ADJ',
  'fr/abba': 'PROPN',
  'fr/adultère': 'NOUN',
  'fr/autre': 'ADJ',
  'fr/ce': 'DET',
  'fr/coupe': 'NOUN',
  'fr/débonnaires': 'ADJ',
  'fr/pauvres': 'ADJ',
  'fr/présentes': 'ADJ',
  'fr/ton': 'DET',
  'fr/voici': 'INTJ',
  'fr/voie': 'NOUN',
  'fr/voyant': 'VERB',
  'grc/ἀμὴν': 'INTJ',
  'grc/ἄρσεν': 'ADJ',
  'grc/δ': 'CCONJ',
  'grc/δικαιῶν': 'VERB',
  'grc/ἔμπροσθέν': 'ADP',
  'grc/ἐνώπιόν': 'ADP',
  'grc/ἔξω': 'ADV',
  'grc/ἐπαύριον': 'ADV',
  'grc/κακά': 'ADJ',
  'grc/κἀκεῖ': 'CCONJ',
  'grc/λαλοῦντος': 'VERB',
  'grc/ὀπίσω': 'ADP',
  'grc/ὅπου': 'ADV',
  'grc/ὅσα': 'PRON',
  'grc/ὅσοι': 'PRON',
  'grc/οὗ': 'PRON',
  'grc/οὐδεὶς': 'PRON',
  'grc/οὐδέν': 'PRON',
  'grc/πέραν': 'ADP',
  'grc/πλουσίους': 'ADJ',
  'grc/πολλῶν': 'ADJ',
  'grc/ῥακά': 'INTJ',
  'grc/τὰ': 'DET',
  'grc/ταπεινώσει': 'NOUN',
  'grc/ὑποκάτω': 'ADP',
  'grc/χριστὸν': 'PROPN',
  'grc/χριστὸς': 'PROPN',
  'grc/χριστοῦ': 'PROPN',
  'grc/χωρὶς': 'ADP',
  'heb/אַל': 'PART',
  'heb/אֱלֹהֵי': 'NOUN',
  'heb/אֶת': 'PART',
  'heb/אִתָּךְ': 'ADP',
  'heb/בָהּ': 'ADP',
  'heb/בָּהּ': 'ADP',
  'heb/זַרְעֹו': 'NOUN',
  'heb/יִרְאָתֹו': 'NOUN',
  'heb/לְפָנָיו': 'ADP',
  'heb/עִמָּדִי': 'ADP',
  'heb/עַמִּי': 'NOUN',
  'heb/עֲצוּמִים': 'ADJ',
  'heb/צַדִּיקִים': 'ADJ',
  'heb/קִבְרֹו': 'NOUN',
  'heb/שְׁמֹו': 'NOUN',
  'heb/תְּבוּאָתָהּ': 'NOUN',
  'heb/תְּבוּאָתֶךָ': 'NOUN',
  'id/ada': 'VERB',
  'id/ahli': 'NOUN',
  'id/antara': 'ADP',
  'id/artinya': 'NOUN',
  'id/atas': 'ADP',
  'id/atas-nya': 'ADP',
  'id/atasnya': 'ADP',
  'id/bagaimanakah': 'ADV',
  'id/bagi': 'ADP',
  'id/bagiku': 'ADP',
  'id/bagimu': 'ADP',
  'id/baginya': 'ADP',
  'id/bahkan': 'ADV',
  'id/bencilah': 'VERB',
  'id/berdaya': 'VERB',
  'id/bergembiralah': 'VERB',
  'id/berkuasalah': 'VERB',
  'id/bersama': 'ADP',
  'id/bersayap': 'VERB',
  'id/berumput': 'VERB',
  'id/besertaku': 'ADP',
  'id/biarlah': 'VERB',
  'id/binasa': 'VERB',
  'id/bulunya': 'NOUN',
  'id/dalam': 'ADP',
  'id/dalamnya': 'ADP',
  'id/damai': 'NOUN',
  'id/dan': 'CCONJ',
  'id/demi': 'ADP',
  'id/demikianlah': 'ADV',
  'id/diam': 'VERB',
  'id/dimuliakan-nya': 'VERB',
  'id/gambar-nya': 'NOUN',
  'id/gunanya': 'NOUN',
  'id/hadapan': 'NOUN',
  'id/hamba-ku': 'NOUN',
  'id/hidupku': 'NOUN',
  'id/hikmatnya': 'NOUN',
  'id/ini': 'DET',
  'id/itu': 'DET',
  'id/jahil': 'ADJ',
  'id/jubahmu': 'NOUN',
  'id/kafir': 'NOUN',
  'id/kaki-nya': 'NOUN',
  'id/kasut-nya': 'NOUN',
  'id/kecuali': 'ADP',
  'id/kedua': 'NUM',
  'id/keempat': 'NUM',
  'id/keenam': 'NUM',
  'id/kehendaknya': 'NOUN',
  'id/kekurangan': 'VERB',
  'id/kelaparan': 'NOUN',
  'id/kelima': 'NUM',
  'id/kemudian': 'ADV',
  'id/kemuliaan-nya': 'NOUN',
  'id/kepada-nya': 'ADP',
  'id/kepadaku': 'ADP',
  'id/kepadamu': 'ADP',
  'id/kepadanya': 'ADP',
  'id/kepalaku': 'NOUN',
  'id/kepalamu': 'NOUN',
  'id/kepenuhan-nya': 'NOUN',
  'id/kepunyaan-nya': 'NOUN',
  'id/kesakitan': 'NOUN',
  'id/ketiga': 'NUM',
  'id/keturunannya': 'NOUN',
  'id/maka': 'CCONJ',
  'id/makananmu': 'NOUN',
  'id/makanannya': 'NOUN',
  'id/maksudnya': 'NOUN',
  'id/mari': 'INTJ',
  'id/marilah': 'INTJ',
  'id/mati': 'VERB',
  'id/matinya': 'NOUN',
  'id/menaklukkannya': 'VERB',
  'id/menantikannya': 'VERB',
  'id/mengapakah': 'ADV',
  'id/menginginkannya': 'VERB',
  'id/menguasainya': 'VERB',
  'id/menurut': 'ADP',
  'id/menyatakan-nya': 'VERB',
  'id/mulanya': 'NOUN',
  'id/mulutnya': 'NOUN',
  'id/mungkinkah': 'ADV',
  'id/musuhmu': 'NOUN',
  'id/nama-nya': 'NOUN',
  'id/namanya': 'NOUN',
  'id/nyawanya': 'NOUN',
  'id/oleh-nya': 'ADP',
  'id/olehnya': 'ADP',
  'id/padaku': 'ADP',
  'id/padamu': 'ADP',
  'id/para': 'DET',
  'id/pembantunya': 'NOUN',
  'id/penuhilah': 'VERB',
  'id/perbuatanmu': 'NOUN',
  'id/persembahanmu': 'NOUN',
  'id/rabi': 'NOUN',
  'id/saja': 'ADV',
  'id/sampai': 'ADP',
  'id/sebagai': 'ADP',
  'id/sebelah': 'NOUN',
  'id/sebenarnya': 'ADV',
  'id/secara': 'ADP',
  'id/segeralah': 'ADV',
  'id/sehelai': 'NUM',
  'id/sejauh': 'ADP',
  'id/sekalian': 'DET',
  'id/semua': 'DET',
  'id/semula': 'ADV',
  'id/seorang': 'DET',
  'id/serta': 'CCONJ',
  'id/sesudah': 'ADP',
  'id/sumpahmu': 'NOUN',
  'id/sungguh': 'ADV',
  'id/taklukkanlah': 'VERB',
  'id/terangmu': 'NOUN',
  'id/tongkat-mu': 'NOUN',
  'id/umat-ku': 'NOUN',
  'id/umurnya': 'NOUN',
  'id/untuk': 'ADP',
  'id/upahmu': 'NOUN',
  'id/ya': 'INTJ',
  'it/buono': 'ADJ',
  'it/dio': 'PROPN',
  'it/presente': 'ADJ',
  'it/raca': 'INTJ',
  'it/santo': 'ADJ',
  'it/stesso': 'ADJ',
  'ja/あらわせない': 'VERB',
  'ja/あわれみ': 'NOUN',
  'ja/いつくしみ': 'NOUN',
  'ja/いない': 'VERB',
  'ja/おこない': 'NOUN',
  'ja/かつ': 'CCONJ',
  'ja/さて': 'CCONJ',
  'ja/さばき': 'NOUN',
  'ja/したがい': 'VERB',
  'ja/しない': 'VERB',
  'ja/そう': 'ADV',
  'ja/できない': 'VERB',
  'ja/とて': 'PART',
  'ja/ながく': 'ADJ',
  'ja/なさい': 'VERB',
  'ja/ならない': 'VERB',
  'ja/パリサイ': 'PROPN',
  'ja/ふり向き': 'VERB',
  'ja/むなしく': 'ADJ',
  'ja/メシヤ': 'PROPN',
  'ja/よう': 'NOUN',
  'ja/よらない': 'VERB',
  'ja/レビ人': 'PROPN',
  'ja/わからない': 'VERB',
  'ja/似た': 'VERB',
  'ja/何に': 'PRON',
  'ja/入れられるで': 'VERB',
  'ja/分けよ': 'VERB',
  'ja/勝': 'VERB',
  'ja/受た': 'VERB',
  'ja/受るで': 'VERB',
  'ja/呼ばれるで': 'VERB',
  'ja/喜こび': 'VERB',
  'ja/完全': 'ADJ',
  'ja/尊': 'VERB',
  'ja/引': 'VERB',
  'ja/得た': 'VERB',
  'ja/得ない': 'VERB',
  'ja/忌': 'VERB',
  'ja/怒': 'VERB',
  'ja/思': 'VERB',
  'ja/思い出したなら': 'VERB',
  'ja/思ったで': 'VERB',
  'ja/慕うべき': 'VERB',
  'ja/憎め': 'VERB',
  'ja/打つなら': 'VERB',
  'ja/投入れられない': 'VERB',
  'ja/投込まれるで': 'VERB',
  'ja/持たない': 'VERB',
  'ja/望むなら': 'VERB',
  'ja/果たすべき': 'VERB',
  'ja/栄': 'VERB',
  'ja/死ぬべき': 'VERB',
  'ja/殺ろすなら': 'VERB',
  'ja/治めよ': 'VERB',
  'ja/満ちよ': 'VERB',
  'ja/犯させるなら': 'VERB',
  'ja/現われよ': 'VERB',
  'ja/生きるで': 'VERB',
  'ja/生きるなら': 'VERB',
  'ja/生めよ': 'VERB',
  'ja/知らない': 'VERB',
  'ja/祈ったら': 'VERB',
  'ja/第': 'PART',
  'ja/答': 'VERB',
  'ja/考': 'VERB',
  'ja/自分': 'PRON',
  'ja/良かった': 'ADJ',
  'ja/落込まない': 'VERB',
  'ja/行': 'VERB',
  'ja/見た': 'VERB',
  'ja/見たら': 'VERB',
  'ja/見ない': 'VERB',
  'ja/見よ': 'VERB',
  'ja/見るで': 'VERB',
  'ja/見るべき': 'VERB',
  'ja/賜わらない': 'VERB',
  'ja/足りない': 'VERB',
  'ja/飢': 'VERB',
  'ko/갈릴리로': 'PROPN',
  'ko/같이': 'ADV',
  'ko/것이니라': 'NOUN',
  'ko/게바는': 'PROPN',
  'ko/그가': 'PRON',
  'ko/그것들을': 'PRON',
  'ko/그것을': 'PRON',
  'ko/그는': 'PRON',
  'ko/그들에게': 'PRON',
  'ko/그들은': 'PRON',
  'ko/그들을': 'PRON',
  'ko/그들의': 'PRON',
  'ko/그로': 'PRON',
  'ko/그를': 'PRON',
  'ko/그에': 'PRON',
  'ko/그에게': 'PRON',
  'ko/그와': 'PRON',
  'ko/그의': 'PRON',
  'ko/그이가': 'PRON',
  'ko/그이를': 'PRON',
  'ko/나는': 'PRON',
  'ko/나다나엘이': 'PROPN',
  'ko/나도': 'PRON',
  'ko/나를': 'PRON',
  'ko/나보다': 'PRON',
  'ko/나사렛에서': 'PROPN',
  'ko/나에게': 'PRON',
  'ko/나의': 'PRON',
  'ko/날이니라': 'NOUN',
  'ko/내가': 'PRON',
  'ko/너는': 'PRON',
  'ko/너로': 'PRON',
  'ko/너를': 'PRON',
  'ko/너희가': 'PRON',
  'ko/너희는': 'PRON',
  'ko/너희도': 'PRON',
  'ko/너희를': 'PRON',
  'ko/너희에게': 'PRON',
  'ko/너희의': 'PRON',
  'ko/네가': 'PRON',
  'ko/누가': 'PRON',
  'ko/당신은': 'PRON',
  'ko/목자시니': 'NOUN',
  'ko/무엇으로': 'PRON',
  'ko/무엇을': 'PRON',
  'ko/베다니에서': 'PROPN',
  'ko/빌립은': 'PROPN',
  'ko/빌립을': 'PROPN',
  'ko/빌립이': 'PROPN',
  'ko/성령도': 'PROPN',
  'ko/성령으로': 'PROPN',
  'ko/성령의': 'PROPN',
  'ko/성령이': 'PROPN',
  'ko/시몬을': 'PROPN',
  'ko/안드레와': 'PROPN',
  'ko/양이로다': 'NOUN',
  'ko/없고': 'ADJ',
  'ko/없나니': 'ADJ',
  'ko/없이': 'ADV',
  'ko/없이는': 'ADV',
  'ko/엘리야도': 'PROPN',
  'ko/여호와께서는': 'PROPN',
  'ko/예수께로': 'PROPN',
  'ko/예수니라': 'PROPN',
  'ko/예수시니': 'PROPN',
  'ko/우리가': 'PRON',
  'ko/우리까지도': 'PRON',
  'ko/우리는': 'PRON',
  'ko/우리도': 'PRON',
  'ko/우리를': 'PRON',
  'ko/우리에게': 'PRON',
  'ko/우리의': 'PRON',
  'ko/이': 'DET',
  'ko/이가': 'PRON',
  'ko/이들에게': 'PRON',
  'ko/이를': 'PRON',
  'ko/이보다': 'PRON',
  'ko/이사야의': 'PROPN',
  'ko/이에서': 'PRON',
  'ko/이와': 'PRON',
  'ko/이의': 'PRON',
  'ko/임금이로소이다': 'NOUN',
  'ko/자기를': 'PRON',
  'ko/자기에게': 'PRON',
  'ko/자기의': 'PRON',
  'ko/자들이니라': 'NOUN',
  'ko/자시니라': 'NOUN',
  'ko/저가': 'PRON',
  'ko/저로': 'PRON',
  'ko/저희가': 'PRON',
  'ko/저희는': 'PRON',
  'ko/저희로': 'PRON',
  'ko/주께': 'PROPN',
  'ko/주께서': 'PROPN',
  'ko/주를': 'PROPN',
  'ko/주의': 'PROPN',
  'ko/평안이니라': 'NOUN',
  'ko/하나는': 'NUM',
  'ko/하나님이시니': 'PROPN',
  'ko/하나님이시니라': 'PROPN',
  'ko/하나도': 'NUM',
  'la/absconditus': 'VERB',
  'la/adversus': 'ADP',
  'la/altera': 'ADJ',
  'la/amen': 'INTJ',
  'la/ascendentes': 'VERB',
  'la/confessus': 'VERB',
  'la/conversus': 'VERB',
  'la/deo': 'PROPN',
  'la/descendentem': 'VERB',
  'la/despectum': 'ADJ',
  'la/deus': 'PROPN',
  'la/diligentibus': 'VERB',
  'la/dominus': 'PROPN',
  'la/ecce': 'INTJ',
  'la/eo': 'PRON',
  'la/exspectantes': 'VERB',
  'la/futura': 'ADJ',
  'la/intuitus': 'VERB',
  'la/maria': 'NOUN',
  'la/medio': 'ADJ',
  'la/oblatus': 'VERB',
  'la/percussi': 'VERB',
  'la/primum': 'ADJ',
  'la/quid': 'PRON',
  'la/quis': 'PRON',
  'la/quomodo': 'ADV',
  'la/revelatum': 'VERB',
  'la/scriptum': 'ADJ',
  'la/secundum': 'ADP',
  'la/solum': 'ADV',
  'la/supra': 'ADP',
  'la/tamen': 'ADV',
  'la/unus': 'NUM',
  'la/usque': 'ADP',
  'pt/acima': 'ADV',
  'pt/antigos': 'ADJ',
  'pt/ao': 'ADP',
  'pt/aos': 'ADP',
  'pt/boa': 'ADJ',
  'pt/bom': 'ADJ',
  'pt/bons': 'ADJ',
  'pt/branco': 'ADJ',
  'pt/casa': 'NOUN',
  'pt/cheio': 'ADJ',
  'pt/como': 'ADP',
  'pt/deste': 'ADP',
  'pt/deus': 'PROPN',
  'pt/domésticos': 'ADJ',
  'pt/entre': 'ADP',
  'pt/grande': 'ADJ',
  'pt/humildes': 'ADJ',
  'ru/бог': 'PROPN',
  'ru/бога': 'PROPN',
  'ru/будущее': 'NOUN',
  'ru/верующим': 'VERB',
  'ru/водимые': 'VERB',
  'ru/возлюбившего': 'VERB',
  'ru/воскресивший': 'VERB',
  'ru/восходящих': 'VERB',
  'ru/впереди': 'ADV',
  'ru/господи': 'PROPN',
  'ru/да': 'PART',
  'ru/же': 'PART',
  'ru/живущим': 'VERB',
  'ru/крестящий': 'VERB',
  'ru/нет': 'PART',
  'ru/обреченных': 'VERB',
  'ru/одесную': 'ADV',
  'ru/ослабленный': 'VERB',
  'ru/отлучит': 'VERB',
  'ru/покорившего': 'VERB',
  'ru/пославший': 'VERB',
  'ru/пославшим': 'VERB',
  'ru/последовавших': 'VERB',
  'ru/пребывающего': 'VERB',
  'ru/только': 'PART',
  'zh/阿': 'INTJ',
  'ar/أَرْسَلُونَا': 'VERB',
  'ar/أَعْطَيْتُكُمْ': 'VERB',
  'ar/أَمَامَ': 'ADP',
  'ar/بَيْنَ': 'ADP',
  'ar/تَعْرِفُونَهُ': 'VERB',
  'ar/دَعَاكَ': 'VERB',
  'ar/دَعَاهُ': 'VERB',
  'ar/طَرِيقِهِ': 'NOUN',
  'ar/عِنْدَ': 'ADP',
  'ar/لِجَمِيعِ': 'ADP',
  'ar/يَتْبَعَانِنِي': 'VERB',
  'ar/يُحِبُّونَكُمْ': 'VERB',
  'ar/يُعَزِّيَانِنِي': 'VERB',
  'de/besser': 'ADJ',
  'de/kleinste': 'ADJ',
  'de/kleinsten': 'ADJ',
  'es/córtala': 'VERB',
  'es/cual': 'PRON',
  'es/mirándole': 'VERB',
  'es/reconcíliate': 'VERB',
  'es/sujetándole': 'VERB',
  'es/vecon': 'VERB',
  'fr/celui-là': 'PRON',
  'fr/cherchez-vous': 'VERB',
  'fr/connais-tu': 'VERB',
  'fr/dédaigné': 'VERB',
  'fr/donnera-t-il': 'VERB',
  'fr/méritez-vous': 'VERB',
  'fr/reconnu': 'VERB',
  'fr/réjouissez-vous': 'VERB',
  'fr/rendra-t-on': 'VERB',
  'fr/y': 'PRON',
  'grc/ἀπολύων': 'VERB',
  'grc/βλέπων': 'VERB',
  'grc/βληθὲν': 'VERB',
  'grc/καθίσαντος': 'VERB',
  'heb/הֹוצֵאתִיךָ': 'VERB',
  'heb/הָיְתָה': 'VERB',
  'heb/חֲמִישִׁי': 'ADJ',
  'heb/יְהִי': 'VERB',
  'heb/יִפְתַּח': 'VERB',
  'heb/מְבָרַךְ': 'ADJ',
  'heb/מְרַחֶפֶת': 'VERB',
  'heb/רְבִיעִי': 'ADJ',
  'heb/שַׂגִּיא': 'ADJ',
  'heb/שֵׁנִי': 'ADJ',
  'heb/תְלִיתָאָה': 'ADJ',
  'heb/תְלִיתָיָא': 'ADJ',
  'it/abbandonato': 'VERB',
  'it/agli': 'ADP',
  'it/al': 'ADP',
  'it/all\'': 'ADP',
  'it/alla': 'ADP',
  'it/alle': 'ADP',
  'it/allo': 'ADP',
  'it/annunziato': 'VERB',
  'it/avente': 'VERB',
  'it/caduto': 'VERB',
  'it/caricato': 'VERB',
  'it/cavalo': 'VERB',
  'it/ciascuno': 'PRON',
  'it/colpito': 'VERB',
  'it/creduto': 'VERB',
  'it/cresciuto': 'VERB',
  'it/dai': 'ADP',
  'it/dal': 'ADP',
  'it/dalla': 'ADP',
  'it/dalle': 'ADP',
  'it/dallo': 'ADP',
  'it/degli': 'ADP',
  'it/dei': 'ADP',
  'it/del': 'ADP',
  'it/dell\'': 'ADP',
  'it/della': 'ADP',
  'it/delle': 'ADP',
  'it/dello': 'ADP',
  'it/desiderarla': 'VERB',
  'it/disprezzato': 'VERB',
  'it/domandargli': 'VERB',
  'it/esserlo': 'VERB',
  'it/fanne': 'VERB',
  'it/fermarsi': 'VERB',
  'it/moltiplicatevi': 'VERB',
  'it/ne': 'PRON',
  'it/nei': 'ADP',
  'it/nel': 'ADP',
  'it/nella': 'ADP',
  'it/nelle': 'ADP',
  'it/nello': 'ADP',
  'it/percosso': 'VERB',
  'it/piacerci': 'VERB',
  'it/rendetevela': 'VERB',
  'it/riconciliarti': 'VERB',
  'it/riempite': 'VERB',
  'it/rivelato': 'VERB',
  'it/seguimi': 'VERB',
  'it/separarci': 'VERB',
  'it/spregiato': 'VERB',
  'it/stroncarlo': 'VERB',
  'it/stroncato': 'VERB',
  'it/sugli': 'ADP',
  'it/sui': 'ADP',
  'it/sul': 'ADP',
  'it/sull\'': 'ADP',
  'it/sulla': 'ADP',
  'it/tagliala': 'VERB',
  'it/trafitto': 'VERB',
  'it/umiliato': 'VERB',
  'it/vi': 'PRON',
  'it/voltatosi': 'VERB',
  'ko/같고': 'ADJ',
  'la/faciens': 'VERB',
  'la/habens': 'VERB',
  'la/posita': 'VERB',
  'la/vescendum': 'VERB',
  'la/vivens': 'VERB',
  'la/viventium': 'VERB',
  'pt/ajuntem-se': 'VERB',
  'pt/aproximar-se': 'VERB',
  'pt/aproximaram-se': 'VERB',
  'pt/conciliar-te': 'VERB',
  'pt/deitar-me': 'VERB',
  'pt/inclinam-se': 'VERB',
  'pt/muitos': 'PRON',
  'pt/multipliquem-se': 'VERB',
  'pt/nada': 'PRON',
  'pt/perguntou-lhe': 'VERB',
  'pt/perguntou-lhes': 'VERB',
  'pt/quais': 'PRON',
  'pt/respondeu-lhe': 'VERB',
  'pt/respondeu-lhes': 'VERB',
  'pt/restaurar-lhe': 'VERB',
  'pt/tirar-te': 'VERB',
  'pt/voltando-se': 'VERB',
  'ru/живых': 'ADJ',
  'ru/презрен': 'VERB',
  'ru/преисполнена': 'VERB',
  'ru/пресмыкающемуся': 'VERB',
  'ru/пресмыкающимся': 'VERB',
  'ru/пресмыкающихся': 'VERB',
  'ru/сеющую': 'VERB',
  'ru/слышанному': 'VERB',
  'ru/угодно': 'ADJ',
  'ru/умален': 'VERB',
  'fr/d\'adoption': 'ADP',
  'fr/l\'attendons': 'PRON',
  'fr/l\'espérer': 'PRON',
};

/** Chave exata em NFC, com apóstrofos tipográficos unificados — sem remover
 *  diacríticos. Remover niqqud fazia אֵת cair em אַתְּ e οὐ em οὗ. */
const posKey = (word: string): string =>
  word.normalize('NFC').replace(/[\u2018\u2019\u02BC]/g, "'");

/** POS corrigido: 1) chave exata em NFC; 2) fallback só por caixa. */
export function correctedPos(lang: string, word: string): string | undefined {
  const nfc = posKey(word);
  return POS_CORRECTIONS[`${lang}/${nfc}`] ?? POS_CORRECTIONS[`${lang}/${nfc.toLowerCase()}`];
}

/**
 * Classe a partir da etiqueta do verbete, com as correções que o inglês
 * exige. O pacote KJV marca `not` como PART — em inglês bíblico é advérbio
 * de negação; a nota de partícula era herdada das línguas CJK.
 */
export function tagToClass(lang: string, tag?: string, word?: string): WordClassId | null {
  // Correção de POS do tagger: se sabemos que o dicionário errou (ou faltou), usamos o POS certo.
  // Isso vem ANTES da verificação de nome próprio e de tag vazia, pois um verbete marcado como
  // PROPN pelo tagger pode ser na verdade um verbo (ex.: 'ven' em espanhol) e formas chinesas
  // ausentes do pacote ainda possuem classe lexical definida aqui.
  const fixed = correctedPos(lang, word ?? '');
  if (fixed) return classFromTag(fixed);
  const t = String(tag ?? '').trim();
  if (!t || /^(X|UNKNOWN|---)$/i.test(t)) return null;
  if (isProper(lang, word ?? '', t)) return null;
  // Indonésio não tem artigo: o DET do Stanza marca demonstrativos e
  // quantificadores (itu, suatu, segala) — entram na classe dos pronomes.
  // ERR-149: o mesmo vale para latim, russo, chinês, coreano e japonês,
  // que não têm artigo (la=86, ru=77, zh=26 falsos "Artigo" na auditoria).
  if (['id', 'la', 'ru', 'zh', 'ko', 'ja'].includes(lang) && /^DET$/i.test(t)) return 'pronoun';
  // Grego: o tagger marca quantificadores como DET (ex.: πᾶσαν); só é artigo se for ὁ/ἡ/τό.
  if (lang === 'grc' && /^DET$/i.test(t)) {
    return closedClassOf('grc', word ?? '') === 'article' ? 'article' : 'adjective';
  }
  if (lang === 'en' && /^(PART|PARTICLE)$/i.test(t)) {
    return /^(not|never|always|often|again|thus|thence|whence)$/i.test(word ?? '') ? 'adverb' : null;
  }
  if (lang === 'en' && /^(AUX)$/i.test(t)) return 'verb';
  // O tagger marcou "shineth" como NOUN, mas é verbo arcaico (-eth). Nunca
  // deixar uma tag ruidosa vencer as listas lexicais confiáveis da língua.
  // Quando a palavra está numa lista léxica, retorna a classe dessa lista
  // em vez de null (que faria o resolvedor cair para classFromTag e usar a
  // tag errada do dicionário).
  if (lang === 'en' && /^(NOUN|NN|NNS|NPROPN)$/i.test(t)) {
    const w = (word ?? '').toLowerCase();
    if (KJV_VERBS.has(w) || MODALS.has(w)) return 'verb';
    if (EN_IRREGULAR_VERBS.has(w)) return 'verb';
    if (EN_ADVERBS.has(w)) return 'adverb';
    if (ADJECTIVES.has(w)) return 'adjective';
  }
  // Partículas coreanas (ex.: 에게, 에, 로) são partículas — mantêm como 'particle'
  // em vez de serem remapeadas para 'preposition' (ERR-51).
  const surface = (word ?? '').trim().toLowerCase();
  const fechada = closedClassOf(lang as LangTab, surface);
  if (fechada === 'particle') return 'particle';
  const fromTag = classFromTag(t);
  return fromTag;
}

/**
 * Converte uma etiqueta UD explícita selecionada nos chips de "Classes possíveis"
 * para a classe correspondente, sem heurísticas lexicais que forcem a volta à
 * classe dominante (ex.: `NOUN` em "speak" precisa devolver `'noun'`).
 */
export function explicitTagToClass(lang: string, tag?: string): WordClassId | 'proper' | null {
  const norm = normalizePos(tag) ?? String(tag ?? '').trim();
  if (!norm || /^(X|UNKNOWN|---)$/i.test(norm)) return null;
  if (/^(PROPN|prop\b|pr[oó]prio)/i.test(norm) || isProperTag(norm)) return 'proper';
  if (lang === 'id' && /^DET$/i.test(norm)) return 'pronoun';
  if (lang === 'en' && /^AUX$/i.test(norm)) return 'verb';
  return classFromTag(norm);
}

/**
 * O tagger marca cada ocorrência; `pos` é só a etiqueta de UMA delas. Em
 * "in" (ADP 309 / ADV 4 / VERB 1), usar `pos` fazia o popup chamar VERBO.
 * A classe exibida deve vir da contagem dominante.
 */
export function dominantPos(
  counts?: Record<string, number> | null,
  fallback?: string,
): string | undefined {
  if (counts && Object.keys(counts).length) {
    const entries = Object.entries(counts).filter(([, n]) => n > 0);
    if (entries.length) {
      const maxCount = Math.max(...entries.map(([, n]) => n));
      const tied = entries.filter(([, n]) => n === maxCount).map(([tag]) => tag);
      if (fallback && tied.includes(fallback)) return fallback;
      return tied[0];
    }
  }
  return fallback || undefined;
}

/**
 * Detecta falsos PROPN gerados por inicial maiúscula em início de versículo
 * quando o dicionário conhece um infinitivo verbal diferente da superfície
 * (ex.: ES "Gozaos" com pos=PROPN e root="gozar").
 */
export function isLikelyFalseProperVerb(
  lang: string,
  surface: string,
  root?: string,
  pos?: string,
): boolean {
  if (!pos) return false;
  const tag = String(pos).trim();
  if (!/^(PROPN|prop\b|pr[oó]prio|VERB)/i.test(tag)) return false;
  if (!root) return false;
  const s = surface.trim().toLowerCase();
  const r = root.trim().toLowerCase();
  if (!s || !r || r === s) return false;
  if (lang === 'es' || lang === 'pt') return /(ar|er|ir|arse|erse|irse)$/.test(r);
  if (lang === 'fr') return /(er|ir|re)$/.test(r);
  if (lang === 'it') return /(are|ere|ire)$/.test(r);
  if (lang === 'de') return /(en|eln|ern)$/.test(r);
  if (lang === 'grc') return /(ω|ομαι|μι)$/.test(r);
  if (lang === 'en') return !detectProperNoun(s) && /^[a-z]+$/.test(r);
  return false;
}

/** O verbete diz que é nome próprio (direto ou pela etiqueta PROPN). */
export const isProper = (lang: string, word: string, tag?: string, proper?: boolean): boolean =>
  !correctedPos(lang, word) &&
  (Boolean(proper) || /^(PROPN|prop\b|pr[oó]prio)/i.test(String(tag ?? '')) || (lang === 'en' && !!detectProperNoun(word)));

/**
 * Classe resolvida de forma idêntica para popup e painel.
 * Prioridade: nome próprio > tabela fechada > ETIQUETA DO VERBETE > regras
 * locais > motor. Antes o motor vinha primeiro e uma etiqueta correta do
 * dicionário era ignorada — era por isso que tanta coisa errava.
 */
export function resolvedClass(
  lang: string,
  word: string,
  tag?: string,
  proper?: boolean,
  motorKind?: WordClassId | null,
): WordClassId | null {
  const surface = String(word ?? '').trim().toLowerCase();
  const tab = lang as LangTab;
  if (isProper(lang, surface, tag, proper)) return null; // 'proper' não é WordClassId
  // A tag do dicionário é dado lexical: vale mais que a lista e que o motor,
  // que não conhecem o inventário de classes do aplicativo. Quando a tag é
  // uma classe FECHADA ela manda até sobre a lista — é o caso de "segundo"/
  // "secondo" (ADP no verbete, mas na lista de numerais por ser "second").
  // Uma tag ABERTA (noun/verb) não pode apagar um membro forte da lista, como
  // "conforme", que o verbete erra como NOUN mas a lista sabe que é conjunção.
  const fromTag = tagToClass(lang, tag, surface);
  if (fromTag && isClosedClass(fromTag)) return fromTag;
  const fechada = closedClassOf(tab, surface);
  if (fechada) return fechada;
  if (fromTag) return fromTag;
  if (lang === 'en') {
    if (KJV_PRONOUNS.has(surface)) return 'pronoun';
    if (KJV_VERBS.has(surface) || MODALS.has(surface) || EN_IRREGULAR_VERBS.has(surface)) return 'verb';
    if (ADJECTIVES.has(surface)) return 'adjective';
    if (EN_ADVERBS.has(surface)) return 'adverb';
    // Nunca devolver 'noun' por falta de informação.
    return motorKind && motorKind !== 'noun' ? motorKind : null;
  }
  if (lang === 'grc') {
    if (GRC_PURE_NOUNS.has(surface)) return 'noun';
    // No grego, a classe vinda do motor é lexical explícita — não é o fallback
    // cego que a regra geral evita.
    return motorKind ?? null;
  }
  if (lang === 'es') {
    if (ES_CLITICS.has(surface)) return 'pronoun';
    if (ES_CONTRACTIONS.has(surface)) return 'preposition'; // del = de + el; al = a + el
    if (ES_ADVERBS.has(surface)) return 'adverb';
    if (ES_ADJECTIVES.has(surface)) return 'adjective';
    if (ES_FIXED_NOUNS.has(surface)) return 'noun';
    return motorKind && motorKind !== 'noun' ? motorKind : null;
  }
  return motorKind && motorKind !== 'noun' ? motorKind : null;
}

/** Classe correspondente ao `kindId` do motor morfológico. */
export function kindToClass(kind?: string | null): WordClassId | null {
  switch (kind) {
    case 'noun': return 'noun';
    case 'verb':
    case 'verb-irregular':
    case 'verb-regular':
    case 'verb-contract':
    case 'verb-deponent':
    case 'modal':
      return 'verb';
    case 'adjective': return 'adjective';
    case 'adverb': return 'adverb';
    case 'pronoun': return 'pronoun';
    case 'article': return 'article';
    case 'preposition': return 'preposition';
    case 'conjunction': return 'conjunction';
    case 'numeral': return 'numeral';
    case 'particle': return 'particle';
    // de: verb-weak/verb-strong/verb-modal; grc/heb/ar: verb-*.
    default: return kind && /^verb-/.test(kind) ? 'verb' : null;
  }
}

/**
 * Glosa sem tautologia: "= with" para "with" não é definição.
 * Quando `studyLang !== targetLang` (ex.: es → pt), cognatos idênticos
 * ("ver" = "ver", "subir" = "subir", "monte" = "monte") são glosas válidas
 * e não devem ser descartados.
 */
export function cleanGloss(
  word: string,
  gloss: string | null | undefined,
  opts?: { studyLang?: string; targetLang?: string },
): string | null {
  if (!gloss) return null;
  const g = String(gloss).trim();
  if (!g || /^(sem definição|-+|\.\.\.|…|\?)$/i.test(g)) return null;
  const crossLang = Boolean(opts?.studyLang && opts?.targetLang && opts.studyLang !== opts.targetLang);
  if (crossLang) return g;
  const norm = (s: string) =>
    s.normalize('NFD').replace(/[\u0300-\u036F]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
  const a = norm(g);
  const b = norm(word);
  if (a === b || a === `to ${b}` || a === `o ${b}` || a === `a ${b}`) return null;
  return g;
}
