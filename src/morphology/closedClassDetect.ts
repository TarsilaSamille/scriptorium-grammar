// closedClassDetect.ts — a qual classe fechada uma palavra pertence.
//
// Usado pela tela de gramática: quando a pessoa procura (ou clica num exemplo)
// uma palavra que é artigo, pronome, preposição, conjunção ou numeral, o
// motor de morfologia devolve "palavra invariável" e nenhuma tabela. Aqui a
// palavra é classificada e a tela abre direto a tabela da classe — é o mesmo
// caminho de clicar no botão da classe.
//
// A lista de membros é deliberadamente curta e explícita: uma classe fechada é
// justamente um sistema com poucos membros. A normalização é minúscula + NFC,
// e para hebraico/árabe removemos os sinais diacríticos (niqqud, harakat),
// porque o popover do leitor entrega a forma vocalizada.
//
// Ver docs/planos/CLASSES-DE-PALAVRAS.md.

import type { LangTab } from './adapters';
import type { WordClassId } from './wordClasses';
import { isClosedClass } from './wordClasses';
import { canonicalSurfaceKey, hasDistinctiveMarks } from '../utils/diacriticPolicy';

type Membros = Partial<Record<WordClassId, string>>;

const MEMBROS: Partial<Record<LangTab, Membros>> = {
  grc: {
    article: 'ὁ ἡ τό τοῦ τῆς τῷ τῇ τόν τήν τοῖς ταῖς τούς τάς τῶν',
    pronoun:
      'ἐγώ σύ αὐτός αὐτή αὐτό αὐτοῦ αὐτῆς αὐτῶν ἡμεῖς ὑμεῖς αὐτοί ἐμός ἐμή μου σός σή σου ἡμέτερος ἡμέτεραι ἡμέτερα ὑμέτερος ὑμέτεραι ὑμέτερα ἑαυτοῦ ἑαυτῆς ἑαυτῶν οὗτος αὕτη τοῦτο ἐκεῖνος ἐκείνη ἐκεῖνο ὅς ἥ ὅ τίς τί τις τι οὐδείς οὐδεμία οὐδέν οὐδὲν οὐθέν',
    preposition: 'ἐκ ἐξ ἐν εἰς πρός ἐπί μετά διά περί κατά παρά ὑπό σύν ἀπό πρὸς',
    conjunction: 'καί ἀλλά δέ γάρ οὖν εἰ ὅτι ὡς διότι ἀλλ᾽ ἢ ἤ ἀφ᾽ οὕτως',
    particle: 'οὐ οὐκ οὐχ μή ἄν μέν γε δή νῦν',
    numeral:
      'εἷς μία ἕν δύο τρία τέσσαρα τέτταρα πέντε ἕξ ἑπτά ὀκτώ ἐννέα δέκα πρῶτος δεύτερος τρίτος τέταρτος πέμπτος ἕκτος ἕβδομος ὄγδοος ἔνατος δέκατος',
  },
  la: {
    article: 'ille illa illud ille quidam quaedam quiddam quis qua quid',
    pronoun:
      'ego tu nos vos se sui sibi eius eorum mei mihi me tibi nobis vobis qui quae quod hic haec hoc his hunc hanc hos has hi hae is ea id iste ista istud ipse ipsa ipsum ipsi ipsius ipso ipsos ipsas ipsorum ipsis',
    preposition: 'ad in cum per pro sine de e ex sub super trans apud propter adversus contra',
    conjunction: 'et aut sed enim nam igitur quia quoniam cum ut ne nec neque quod si quando post',
    numeral:
      'unus una unum duo duae tres quattuor quinque sex septem octo novem decem primus secundus tertius quartus quintus sextus septimus octavus nonus decimus',
  },
  heb: {
    article: 'ה',
    pronoun: 'אֲנִי אֲנֹכִי אַתָּה אַתְּ הוּא הִיא אַתָּם אַתֶּם הֵם הֵן לִי לְךָ לוֹ לָהּ לָנוּ לָכֶם לָהֶם לָהֶן שֶׁלִּי שֶׁלְּךָ זֶה זֹאת אֵלֶּה',
    preposition: 'ב ל מ ו ע אל עם כ מן את על תחת אחרי לפני בין בתוך מאחורי',
    conjunction: 'ו או אבל כי אם אחר אשר כאשר כאשר לכן אז אזנ',
    particle: 'גם אף אז לכן אכן אולי עוד מאד רק אך',
    numeral: 'אחד אחת שניים שתים שלוש ארבע חמש שש שבע שמונ תשע עשר חמישה חמישים',
  },
  ar: {
    article: 'ال',
    pronoun:
      'أنا انت هو هي نحن انتم هن انا اياك إياه إياها إياهم اياكَ هذا هذه هذان هاتان هؤلاء ذلك تلك أولئك الذي التي الذين',
    // "و" é conjunção (CCONJ no verbete); mantê-la em preposition fazia a
    // Gramática discordar do popup e da própria tabela de conjunções.
    preposition: 'من إلى في على عن ب لـ كي مع حتى',
    conjunction: 'و أو بل لأن إذا إن حتى ف أم ثم',
    // ERR-129: لَمْ/لَنْ/لا são partículas de negação (لَمْ + jussivo), قَدْ de aspecto.
    particle: 'أيضا ايضا لا قد لم لن',
    numeral: 'واحد اثنان ثلاثة أربعة خمسة ستة سبعة ثمانية تسعة عشر',
  },
  de: {
    article: 'der die das den dem des',
    pronoun:
      'ich du er sie es wir ihr mein dein sein unsere euer dieser jener derselbe dieselbe dasselbe denselben demselben desselben derselben dieselben',
    preposition:
      'in an auf unter mit ohne für gegen um von zu nach bei seit bis durch über zwischen',
    conjunction:
      'und oder aber denn weil da deshalb also wenn während bis bevor obwohl falls damit sondern',
    numeral:
      'eins zwei drei vier fünf sechs sieben acht neun zehn erste zweite dritte vierte fünfte sechste siebte achte neunte zehnte',
  },
  en: {
    article: 'the a an',
    pronoun:
      'i me my mine you your he him his she her it we us our they them their this that these those who whom whose which thou thee thy thine ye thyself',
    preposition:
      'in on at to unto into of from with without for by through about after before between against during up upon under above over beneath beside beyond among',
    conjunction:
      'and or but because since when while until before if unless though although so therefore then for',
    numeral:
      'one two three four five six seven eight nine ten first second third fourth fifth sixth seventh eighth ninth tenth',
  },
  es: {
    article: 'el la los las lo un una unos unas',
    pronoun:
      'yo tú él ella nosotros vosotros ellos ellas mi tu su mis tus nuestros vuestro mío tuyo suyo este esta estos estas ese esa esos esas aquel aquella aquellos aquellas',
    preposition: 'a de en para por con sin sobre bajo entre hasta desde hacia ante tras contra al del',
    conjunction: 'y o pero porque pues cuando mientras si aunque conforme como para que por lo tanto luego',
    numeral:
      'uno dos tres cuatro cinco seis siete ocho nueve diez primero segundo tercero cuarto quinto sexto séptimo octavo noveno décimo',
  },
  fr: {
    article: 'le la les un une des du de l au aux',
    pronoun:
      'je tu il elle nous vous ils elles me te se mon ton son notre votre leur ce cet cette ces qui que dont',
    preposition:
      'à de en dans sur sous avec sans pour par chez entre jusqu depuis vers durant selon',
    conjunction:
      'et ou mais car parce que puisque quand lorsque pendant que si bien que quoique afin que pour que donc alors',
    numeral:
      'un deux trois quatre cinq six sept huit neuf dix premier deuxième troisième quatrième cinquième sixième septième huitième neuvième dixième',
  },
  it: {
    article: 'il lo la i gli le un uno una',
    pronoun:
      'io tu lui lei esso essa noi voi loro essi esse mio tuo suo nostro vostro questo quello chi che cui',
    preposition: 'a di da in per con senza su tra fra fino a presso verso durante',
    conjunction: 'e o ma perché poiché quando mentre se benché affinché quindi allora',
    numeral:
      'uno due tre quattro cinque sei sette otto nove dieci primo secondo terzo quarto quinto sesto settimo ottavo nono decimo',
  },
  id: {
    pronoun: 'saya aku kami kita kamu anda kalian kita dia ia mereka semua segala setiap sesuatu',
    preposition:
      'di ke daripada untuk bagi dengan oleh tanpa antara sampai sejak atas bawah dalam seperti',
    conjunction:
      'dan atau tetapi karena sebab ketika setelah sebelum jika meskipun agar supaya maka sehingga sekalipun walaupun biarpun sungguhpun kendatipun maupun ataupun adapun melainkan padahal sedangkan sementara apabila bilamana',
    numeral: 'satu dua tiga empat lima enam tujuh delapan sembilan sepuluh',
  },
  pt: {
    article: 'o a os as um uma uns umas',
    pronoun:
      'eu tu ele ela nós vós eles elas me te se lhe vos nosso teu seu meu este esta estes estas esse essa esses essas aquele aquela aqueles aquelas quem mim comigo ti contigo conosco convosco consigo',
    preposition:
      'a de para por em sobre sob entre até desde com sem contra perante trás após pelo pela pelos pelas',
    conjunction:
      'e ou mas porque pois quando como se embora ainda que para que a fim de que portanto logo',
    numeral:
      'um dois três quatro cinco seis sete oito nove dez primeiro segundo terceiro quarto quinto sexto sétimo oitavo nono décimo',
  },
  ru: {
    pronoun:
      'я ты он она оно мы вы они меня тебя нас вас его её их него неё нему ней ним них кто кого кому кем ком что этот эта это эти тот та то те свой своя своё свои',
    preposition: 'в на из с по за у к от о об для через чрез между над под без около после до',
    conjunction: 'и а но или что ибо ибоже понеже потому что когда пока если хотя чтобы поэтому значит же да',
    numeral:
      'один два три четыре пять шесть семь восемь девять десять первый второй третий четвёртый пятый',
  },
  // Chinês: sem artigo, sem flexão verbal — o que o sistema NÃO flexiona é
  // partícula (的 了 着 过 地 得 吗 呢 吧 们) e o que flexiona é verbo
  // (classe aberta). Por isso 'particle' aqui não é um extra: é a peça que
  // segura a gramática da língua.
  zh: {
    pronoun:
      '我 你 您 他 她 它 我们 你们 他们 她们 它们 我們 你們 他們 她們 它們 咱 咱们 咱們 这 那 這 这里 那里 這裏 這裡 这些 那些 這些 谁 谁 誰 什么 什麼 哪里 哪儿 哪裡 哪兒 怎么 怎样 怎麼 怎樣 几 幾 多少 自己 别人 別人 大家 凡事',
    preposition: '在 从 從 到 对 對 跟 向 往 由 按 依 据 據 除 为 為 比 朝 关于 对于 關於 對於',
    conjunction:
      '和 与 與 或 或者 还是 還是 但 但是 可是 而 而且 并 并且 並 並且 因为 由于 因為 由於 所以 因此 那么 那麼 如果 要是 虽然 尽管 雖然 儘管 即使 只要 除非 无论 不管 無論 既然 为了 以便 以免 為了 不仅 不但 不僅 与其 與其 然后 然後 不然 否则 否則 况且 況且 甚至',
    numeral:
      '零 一 二 两 兩 三 四 五 六 七 八 九 十 百 千 万 萬 亿 億 第一 第二 第三 第四 第五 第六 第七 第八 第九 第十',
    // CUV é texto tradicional: 過/嗎, não 过/吗, aparecem na tabela.
    particle: '的 了 着 著 過 地 得 所 之 嗎 呢 吧 啊 嘛 呗 啦 们 們 把 被',
  },
  // Japonês: a peça central da gramática é a partícula (助詞), e por isso ela tem
  // classe própria na taxonomia. Pontos de decisão:
  //  - pronome pessoal (私 僕 俺 君 あなた 彼 彼女), plural/coletivo (私たち 僕たち 彼ら…)
  //    e demonstrativo (これ それ あれ どれ この その あの ここ…) são subgrupos
  //    diferentes, mas os três vivem na tabela "Pronome" — daí ficarem todos aqui.
  //    この/その/あの e どの entram como a forma atributiva do mesmo demonstrativo:
  //    em texto corrido eles aparecem mais que a forma solta;
  //  - o japonês NÃO tem preposição: a lista de preposição fica vazia de propósito.
  //    Destino, sujeito, objeto, origem e intervalo são marcados pela partícula, que
  //    vem DEPOIS da palavra — é a distinção das lições 1, 3 e 9;
  //  - から e まで são partículas (de / até). O "porque" de から é a mesma forma, mas
  //    como partícula conjuntiva: por isso o app responde "particle", e a nota da
  //    tabela de conjunção remessa para cá;
  //  - と e が têm dois sentidos: と entra como conjunção (e / se) e が como partícula
  //    de sujeito, que é o sentido mais frequente da forma;
  //  - numeral japonês se escreve em kanji: as leituras (いち に さん) NÃO entram na
  //    lista de propósito, porque に é partícula e さん é só leitura.
  ja: {
    pronoun:
      '私 僕 俺 君 あなた 彼 彼女 ' +
      '私たち 私達 僕たち 俺たち 君たち あなたたち 彼ら 彼女たち ' +
      'これ それ あれ どれ この その あの どの どちら ' +
      'ここ そこ あそこ どこ 誰 何か 誰か',
    // preposição: não existe em japonês — ver a tabela "particle"
    conjunction: 'と なら ば たら ので のに とき けれど しかし だから ですが または',
    particle: 'は が を に で へ の も や から まで か ね よ',
    numeral: '一 二 三 四 五 六 七 八 九 十 百 千 万 億 兆',
  },
  // O coreano não tem artigo nem plural — e também não tem preposição: a função
  // é marcada pela partícula (조사), que vem DEPOIS do nome. Por isso as
  // partículas têm classe própria ("particle") e a lista de preposição fica
  // vazia de propósito; a tabela de preposição registra a ausência, do mesmo
  // jeito que a de artigo registra a ausência de artigo.
  ko: {
    // Grupos distintos, todos pronome: pessoais (com os polidos), possessivos,
    // demonstrativos (o mesmo 이/그/저 que serve de pronome pessoal), interrogativos
    // e indefinidos. 저 é os dois ao mesmo tempo: pronome humble de 1ª pessoa E
    // demonstrativo "esse" — a ambiguidade é do coreano, não da lista.
    pronoun:
      '나 너 내 너희 그 그들 전 우리 저희 저 저들 제 나의 너의 그의 우리의 너희 전 이거 그거 이것 그것 저것 이쪽 그쪽 저쪽 이때 그때 저때 누구 무언 무엇 어느 어떤 어디 언제 왜 어떻게 얼마 몇 아무 각 자신',
    // Partículas (조사) — classe própria, e não "preposição": o coreano não tem
    // preposição, e a ordem de verificação põe a partícula antes da numeral. É por
    // isso que 이 é reconhecido como partícula de sujeito e não como "dois", e que
    // 만 é lido como "só" e não como "dez mil".
    particle:
      // 이다 saiu: é cópula/VERBO, não partícula de caso — o ViewModel não
      // pode trocar o paradigma verbal pela tabela de partículas (M2-BUG-09).
      '은 는 이 가 을 를 에 에서 에게 에게서 께 한테 한테서 로 으로 로서 로써 와 과 하고 까지 부터 보다 처럼 만큼 마다 조차 마저 밖에 대로 든지 나 몰래 이랑 의 도 만 안에',
    // Só conjunções independentes (escritas com espaço). As desinências de
    // ligação — -(으)니까, -(으)면, -는데, -기 때문에 — são produtivas demais
    // para uma lista e estão na TABELA, não aqui. 는데 saiu da lista: era uma
    // partícula grudada num final de verbo, não uma conjunção autônoma.
    conjunction:
      '그리고 그러나 하지만 또한 그런데 그러면 그러니까 그러므로 그러니 그러기에 까닭에 따라 따라서 만약 만일 또는 혹은 아니면 그럼 아서 이라고 이라서',
    // Dois sistemas, como o sino-coreano e o nativo. 만 e 이 também existem como
    // partículas ("só", "de"), e 일 também é "dia": quem chegar aqui é a
    // partícula, e o resto vai para a tabela como ambiguidade conhecida.
    numeral:
      '일 이 삼 사 오 육 칠 팔 구 십 백 천 만 억 조 하나 둘 셋 넷 다섯 여섯 일곱 여덟 아홉 열 열한 스물 서른 마흔 쉰 예순 일흔 여든 아흔 첫째 둘째 셋째 넷째 다섯째 여섯째 일곱째 여덟째 아홉째 열째',
  },
};

const LATIN_ACCENT_SENSITIVE = new Set<LangTab>([
  'es',
  'fr',
  'pt',
  'it',
  'de',
  'la',
  'en',
  'id',
]);

/** Remove acentos em grc e sinais hebraicos/arábicos; preserva acentos nas línguas latinas (él != el, é != e). */
const normalizar = (s: string, lang?: LangTab): string => {
  const base = s.normalize('NFC').toLowerCase();
  const stripped =
    lang && LATIN_ACCENT_SENSITIVE.has(lang)
      ? base
      : base
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .replace(/[\u0591-\u05C7\u064B-\u0655\u0670\u06D6-\u06ED]/g, '');
  return stripped.replace(/[.,;:!?"'’“”()]/g, '').trim();
};

const cache = new Map<string, Set<string>>();
const grcExactCache = new Map<string, Set<string>>();

const tabela = (lang: LangTab, klass: WordClassId): Set<string> => {
  const chave = `${lang}/${klass}`;
  let set = cache.get(chave);
  if (!set) {
    set = new Set(
      normalizar(MEMBROS[lang]?.[klass] ?? '', lang)
        .split(/\s+/)
        .filter(Boolean),
    );
    cache.set(chave, set);
  }
  return set;
};

const tabelaGrcExact = (klass: WordClassId): Set<string> => {
  let set = grcExactCache.get(klass);
  if (!set) {
    set = new Set(
      (MEMBROS.grc?.[klass] ?? '')
        .split(/\s+/)
        .map((t) => canonicalSurfaceKey('grc', t))
        .filter(Boolean),
    );
    grcExactCache.set(klass, set);
  }
  return set;
};

/**
 * Os membros que a lista de closedClassDetect.ts declara para esta classe, já
 * normalizados. Os testes usam isto para conferir que a TABELA ensina todo
 * membro: se uma palavra entrar na lista e não entrar na tabela, quem clica nela
 * cai numa classe vazia.
 */
export const membrosDaClasse = (lang: LangTab, klass: WordClassId): string[] =>
  // NFC de volta: a busca interna normaliza em NFD (o que decompõe o hangul em
  // jamos) para poder comparar com o popover do leitor, mas quem consome esta
  // lista — o teste, e qualquer tela — precisa da sílaba como está escrita.
  [...tabela(lang, klass)].map((forma) => forma.normalize('NFC'));

const ORDEM_CLASSES: WordClassId[] = [
  'article',
  'pronoun',
  'preposition',
  'particle',
  'conjunction',
  'numeral',
];

/**
 * A qual classe fechada a palavra pertence, nesta língua.
 * Devolve null se for substantivo, verbo, adjetivo, advérbio — ou se a forma
 * não estiver na lista (neste caso a tela segue o caminho normal da análise).
 */
export const closedClassOf = (lang: LangTab, word: string): WordClassId | null => {
  const cleanEdge = word.replace(/^\{|\}$/g, '').trim();
  if (lang === 'grc' && hasDistinctiveMarks('grc', cleanEdge)) {
    const canon = canonicalSurfaceKey('grc', cleanEdge);
    if (canon) {
      for (const klass of ORDEM_CLASSES) {
        if (tabelaGrcExact(klass).has(canon)) return klass;
      }
      // Com espíritos/acentos explícitos (ex.: εἷς vs εἰς, οὐ vs οὗ), não
      // cair no bare-strip para evitar colisões entre classes distintas.
      return null;
    }
  }
  if (lang === 'heb') {
    const cleanHeb = cleanEdge
      .normalize('NFC')
      .replace(/[.,;:!?"'’“”(){}\[\]־]/g, '')
      .trim();
    if (/^א[ֵֶ]ת$/.test(cleanHeb)) return 'preposition';
    if (/^אַתְּ?$/.test(cleanHeb)) return 'pronoun';
  }
  const forma = normalizar(cleanEdge, lang);
  if (!forma) return null;
  const limpo = forma.replace(/^\{|\}$/g, '');
  // 'particle' antes de 'numeral': em coreano 이 (dois) e 만 (dez mil) são as mesmas
  // palavras que as partículas de sujeito e de "só", e a leitura de partícula é a
  // que vale no texto.
  for (const klass of ORDEM_CLASSES) {
    if (tabela(lang, klass).has(limpo)) return klass;
  }
  return null;
};

/** A palavra pertence a alguma classe fechada? */
export const isClosedClassWord = (lang: LangTab, word: string): boolean =>
  closedClassOf(lang, word) !== null;

/**
 * A classe FECHADA da palavra: pela lista de membros da classe, ou pela
 * etiqueta do verbete.
 *
 * A lista de membros é o caminho normal. A etiqueta do verbete entra quando a
 * palavra não está na lista — e ela manda sobre o motor de morfologia, que
 * desconhece o sistema fixo das classes fechadas ("αὐτός" sai como
 * substantivo, pela terminação em -ος, e um pronome não se declina).
 *
 * A etiqueta de uma classe ABERTA (substantivo, verbo) não devolve nada
 * aqui: essas não têm tabela, e quem as resolve é o motor.
 */
export const closedClassFor = (
  lang: LangTab,
  word: string,
  fromTag?: WordClassId | null,
): WordClassId | null => {
  // Um VERBO irregular (ex.: alemão "sein") não é classe fechada, mesmo que
  // a forma esteja na lista de pronomes — o motor decide essa homografia.
  if (fromTag === 'verb') return null;
  // ERR-124: 地 é partícula adverbial (-地) ou o substantivo “terra”; quando o
  // verbete diz NOUN (天地, 遍地), vale o substantivo.
  // Sozinho, sem etiqueta de partícula, 地 é quase sempre “terra” no texto
  // bíblico (Gn 1:1-2): o cartão abria como Partícula com glosa “terra”.
  if (lang === 'zh' && fromTag !== 'particle' && word.trim() === '地') return null;
  // אֵת (marcador de objeto direto) é preposição, não pronome — a raiz sem
  // niqqud את colide com o pronome אתּ/את, e a etiqueta do verbete não deve
  // sobrepor a distinção pontuada.
  if (lang === 'heb' && /^א[ֵֶ]ת$/.test(word.normalize('NFC'))) return 'preposition';
  // Grego com marcas explícitas: match canônico exato (εἷς → numeral, ὁ → artigo,
  // μή → partícula) vence etiqueta corrompida do verbete.
  if (lang === 'grc' && hasDistinctiveMarks('grc', word)) {
    const canon = canonicalSurfaceKey('grc', word);
    if (canon) {
      for (const klass of ORDEM_CLASSES) {
        if (tabelaGrcExact(klass).has(canon)) return klass;
      }
    }
  }
  const daLista = closedClassOf(lang, word);
  if (daLista) {
    // Se o verbete ou o usuário escolheu explicitamente uma classe fechada e a
    // palavra também pertence a essa classe (ex.: "for" = conjunção/preposição,
    // "uno" = pronome/numeral, "segundo" = preposição), respeita fromTag.
    if (fromTag && isClosedClass(fromTag) && fromTag !== daLista) {
      const forma = normalizar(word.replace(/^\{|\}$/g, ''), lang);
      if (tabela(lang, fromTag).has(forma) || daLista === 'numeral') {
        return fromTag;
      }
    }
    return daLista;
  }
  // A etiqueta entra quando a palavra não está na lista.
  if (fromTag && isClosedClass(fromTag)) return fromTag;
  return null;
};
