// Hand-curated seed content (source: "seed"). The generator cross-checks pinyin against
// CC-CEDICT and attaches Make Me a Hanzi decompositions; this file is the authority for
// ordering, glosses and teaching notes. Verify with a teacher; corrections override seed.
//
// Order is the curriculum. Foundation items (tones, sandhi, high-value sound contrasts) come first,
// then everyday chunks and core verbs, so a beginner can say something useful in week 1 and verbs
// arrive in week 2. Strokes are never items; components are curated in src/components.ts.
// [hanzi, pinyin (tone marks), gloss, pos]
export const WORDS = [
	// ---- everyday chunks (say these on day one)
	["你好", "nǐ hǎo", "hello", "phr"], ["谢谢", "xièxie", "thank you", "v"], ["不客气", "bú kèqi", "you're welcome", "phr"],
	["对不起", "duìbuqǐ", "sorry", "phr"], ["没关系", "méi guānxi", "it doesn't matter; no problem", "phr"], ["再见", "zàijiàn", "goodbye", "phr"],
	["请", "qǐng", "please; to invite", "v"],
	// ---- pronouns
	["我", "wǒ", "I; me", "pron"], ["你", "nǐ", "you", "pron"], ["他", "tā", "he; him", "pron"], ["她", "tā", "she; her", "pron"],
	["我们", "wǒmen", "we; us", "pron"], ["你们", "nǐmen", "you (plural)", "pron"], ["他们", "tāmen", "they; them", "pron"],
	// ---- the verbs a beginner needs (week 2), before the remaining function words
	["吃", "chī", "to eat", "v"], ["喝", "hē", "to drink", "v"], ["去", "qù", "to go", "v"], ["来", "lái", "to come", "v"],
	["要", "yào", "to want; to need; will", "v"], ["想", "xiǎng", "to want to; to think; to miss", "v"], ["买", "mǎi", "to buy", "v"],
	["叫", "jiào", "to be called; to call", "v"], ["说", "shuō", "to speak; to say", "v"], ["看", "kàn", "to look; to watch; to read", "v"],
	// ---- numbers and measure words, once a few verbs are usable
	["一", "yī", "one", "num"], ["二", "èr", "two", "num"], ["三", "sān", "three", "num"], ["四", "sì", "four", "num"], ["五", "wǔ", "five", "num"],
	["六", "liù", "six", "num"], ["七", "qī", "seven", "num"], ["八", "bā", "eight", "num"], ["九", "jiǔ", "nine", "num"], ["十", "shí", "ten", "num"],
	["两", "liǎng", "two (before measure words)", "num"], ["个", "gè", "general measure word (often said neutral, ge)", "m"], ["岁", "suì", "years old", "m"],
	["块", "kuài", "yuan (spoken); piece", "m"], ["一点儿", "yìdiǎnr", "a little", "phr"],
	// ---- core grammar words
	["是", "shì", "to be", "v"], ["有", "yǒu", "to have; there is", "v"], ["在", "zài", "to be at; in; at", "v"],
	["不", "bù", "not; no", "adv"], ["没", "méi", "not (have)", "adv"], ["没有", "méiyǒu", "not have; there isn't", "v"],
	["的", "de", "'s; possessive/modifier particle", "part"], ["了", "le", "completed-action / change-of-state particle", "part"],
	["吗", "ma", "question particle (yes/no)", "part"], ["呢", "ne", "and you?; question particle", "part"], ["吧", "ba", "suggestion particle; right?", "part"],
	["听", "tīng", "to listen; to hear", "v"], ["写", "xiě", "to write", "v"], ["读", "dú", "to read aloud; to study", "v"],
	["做", "zuò", "to do; to make", "v"], ["回", "huí", "to return", "v"], ["住", "zhù", "to live; to stay", "v"],
	["喜欢", "xǐhuan", "to like", "v"], ["爱", "ài", "to love", "v"], ["认识", "rènshi", "to know (a person); to recognize", "v"],
	["会", "huì", "can (learned skill); will", "v"], ["能", "néng", "can; to be able to", "v"], ["坐", "zuò", "to sit; to take (transport)", "v"],
	["开", "kāi", "to open; to drive; to start", "v"], ["工作", "gōngzuò", "to work; job", "v"], ["学习", "xuéxí", "to study; to learn", "v"],
	// ---- question words
	["这", "zhè", "this", "pron"], ["那", "nà", "that", "pron"], ["谁", "shéi", "who", "pron"], ["什么", "shénme", "what", "pron"],
	["哪", "nǎ", "which", "pron"], ["哪儿", "nǎr", "where", "pron"], ["怎么", "zěnme", "how; why", "pron"], ["怎么样", "zěnmeyàng", "how about; how is it", "pron"],
	["多少", "duōshao", "how many; how much", "pron"], ["几", "jǐ", "how many (small number)", "pron"], ["为什么", "wèishénme", "why", "pron"],
	// ---- adverbs and connectors
	["也", "yě", "also; too", "adv"], ["都", "dōu", "all; both", "adv"], ["很", "hěn", "very", "adv"], ["和", "hé", "and; with", "conj"],
	["还", "hái", "still; also", "adv"], ["就", "jiù", "then; right away; precisely", "adv"], ["太", "tài", "too; extremely", "adv"],
	// ---- people and family
	["人", "rén", "person; people", "n"], ["朋友", "péngyou", "friend", "n"], ["老师", "lǎoshī", "teacher", "n"], ["学生", "xuésheng", "student", "n"],
	["同学", "tóngxué", "classmate", "n"], ["医生", "yīshēng", "doctor", "n"], ["先生", "xiānsheng", "Mr.; sir; husband", "n"], ["小姐", "xiǎojie", "Miss; young lady", "n"],
	["爸爸", "bàba", "dad", "n"], ["妈妈", "māma", "mom", "n"], ["儿子", "érzi", "son", "n"], ["女儿", "nǚ'ér", "daughter", "n"], ["家", "jiā", "home; family", "n"],
	["名字", "míngzi", "name", "n"],
	// ---- places
	["中国", "Zhōngguó", "China", "n"], ["北京", "Běijīng", "Beijing", "n"], ["美国", "Měiguó", "USA", "n"], ["学校", "xuéxiào", "school", "n"],
	["商店", "shāngdiàn", "shop; store", "n"], ["饭馆", "fànguǎn", "restaurant", "n"], ["医院", "yīyuàn", "hospital", "n"], ["出租车", "chūzūchē", "taxi", "n"],
	// ---- language
	["汉语", "Hànyǔ", "Chinese language", "n"], ["字", "zì", "character; word", "n"], ["书", "shū", "book", "n"],
	// ---- food and things
	["水", "shuǐ", "water", "n"], ["茶", "chá", "tea", "n"], ["米饭", "mǐfàn", "cooked rice", "n"], ["菜", "cài", "dish; vegetable", "n"], ["苹果", "píngguǒ", "apple", "n"],
	["水果", "shuǐguǒ", "fruit", "n"], ["杯子", "bēizi", "cup; glass", "n"], ["钱", "qián", "money", "n"], ["东西", "dōngxi", "thing; stuff", "n"], ["衣服", "yīfu", "clothes", "n"],
	["电话", "diànhuà", "telephone", "n"], ["电脑", "diànnǎo", "computer", "n"], ["电视", "diànshì", "television", "n"], ["电影", "diànyǐng", "movie", "n"],
	["狗", "gǒu", "dog", "n"], ["猫", "māo", "cat", "n"],
	// ---- adjectives
	["好", "hǎo", "good; well", "adj"], ["大", "dà", "big", "adj"], ["小", "xiǎo", "small", "adj"], ["多", "duō", "many; much", "adj"], ["少", "shǎo", "few; little", "adj"],
	["高兴", "gāoxìng", "happy; glad", "adj"], ["漂亮", "piàoliang", "pretty", "adj"], ["冷", "lěng", "cold", "adj"], ["热", "rè", "hot", "adj"],
	// ---- time and weather
	["天气", "tiānqì", "weather", "n"], ["雨", "yǔ", "rain", "n"], ["今天", "jīntiān", "today", "n"], ["明天", "míngtiān", "tomorrow", "n"], ["昨天", "zuótiān", "yesterday", "n"],
	["年", "nián", "year", "n"], ["月", "yuè", "month; moon", "n"], ["日", "rì", "day; sun", "n"], ["号", "hào", "day of the month; number", "m"], ["星期", "xīngqī", "week", "n"],
	["点", "diǎn", "o'clock; dot; a little", "m"], ["现在", "xiànzài", "now", "n"], ["上午", "shàngwǔ", "morning", "n"], ["下午", "xiàwǔ", "afternoon", "n"], ["中午", "zhōngwǔ", "noon", "n"],
	// ---- position
	["上", "shàng", "up; above; on", "n"], ["下", "xià", "down; below; next", "n"], ["前面", "qiánmiàn", "in front", "n"], ["里", "lǐ", "inside", "n"],
];

/** Additional accepted readings for polyphones. The first entry is the display reading. */
export const READINGS = {
	好: ["hǎo", "hào"], 还: ["hái", "huán"], 都: ["dōu", "dū"], 的: ["de", "dí", "dì"], 要: ["yào", "yāo"],
	没: ["méi", "mò"], 会: ["huì", "kuài"], 了: ["le", "liǎo"],
};

/** Foundation: tones, sandhi and the sound contrasts English speakers most often miss.
 * kind "syllable" gets hear+say; kind "sentence" gets hear+read+respond. */
export const FOUNDATION = [
	// ---- tones as a unit, before any vocabulary
	{ id: "tone-1", kind: "syllable", hanzi: "妈", pinyin: "ma", gloss: "Tone 1: high and level (mā)",
		note: "Chao 55. Hold it flat at the top of your comfortable range, like a sustained “ah”. Do not let it drift down.",
		examples: [["妈", "mā", "mother"], ["他", "tā", "he"], ["三", "sān", "three"]] },
	{ id: "tone-2", kind: "syllable", hanzi: "麻", pinyin: "ma", gloss: "Tone 2: rising (má)",
		note: "Chao 35. Start in the middle and rise to the top, like a surprised “what?”. The rise must be audible.",
		examples: [["麻", "má", "hemp"], ["人", "rén", "person"], ["谁", "shéi", "who"]] },
	{ id: "tone-3", kind: "syllable", hanzi: "马", pinyin: "ma", gloss: "Tone 3: low, then a small rise (mǎ)",
		note: "Chao 214. Dip low and let the voice come back up a little. Before another 3rd tone it rises instead (3-3 sandhi).",
		examples: [["马", "mǎ", "horse"], ["我", "wǒ", "I"], ["好", "hǎo", "good"]] },
	{ id: "tone-4", kind: "syllable", hanzi: "骂", pinyin: "ma", gloss: "Tone 4: falling (mà)",
		note: "Chao 51. Start high and drop fast, like a firm “no!”. Short and sharp, not a long sigh.",
		examples: [["骂", "mà", "scold"], ["是", "shì", "is"], ["去", "qù", "go"]] },
	{ id: "tone-neutral", kind: "sentence", hanzi: "好吗", pinyin: "hǎo ma", gloss: "Neutral tone: short and light (ma)",
		note: "Neutral is not a fifth tone: it loses its own contour and takes its pitch from the syllable before it. After a 3rd tone it sits high (好吗 hǎo ma); after a 4th it sits low (我的 wǒ de).",
		examples: [["好吗", "hǎo ma", "all right?"], ["我的", "wǒ de", "my"], ["走吧", "zǒu ba", "let's go"]] },
	// ---- sandhi in week 1
	{ id: "sandhi-3-3", kind: "sentence", hanzi: "很好", pinyin: "hěn hǎo", gloss: "3rd + 3rd → 2nd + 3rd (hén hǎo)",
		note: "The spelling never changes: 你好 is written nǐ hǎo and said ní hǎo. In a run of 3rd tones apply it right to left.",
		examples: [["很好", "hěn hǎo", "very good"], ["你好", "nǐ hǎo", "hello"], ["我有", "wǒ yǒu", "I have"]] },
	{ id: "sandhi-yi", kind: "sentence", hanzi: "一个", pinyin: "yī gè", gloss: "一: yī alone/ordinal, yí before 4th, yì before 1st–3rd",
		note: "yī when counting or final; yí ge before a 4th tone; yì bēi before a 1st. 第一 stays dì yī (ordinal), and 想一想 keeps yi neutral.",
		examples: [["一个", "yí ge", "one (measure word)"], ["一杯", "yì bēi", "one cup"], ["第一", "dì yī", "first"]] },
	{ id: "sandhi-bu", kind: "sentence", hanzi: "不是", pinyin: "bù shì", gloss: "不: bú before a 4th tone, bù elsewhere",
		note: "bú shì, bú qù before 4th tones; bù hē, bù lái, bù hǎo before 1st–3rd. The spelling keeps bù.",
		examples: [["不是", "bú shì", "is not"], ["不去", "bú qù", "not going"], ["不好", "bù hǎo", "not good"]] },
	// ---- contrasts English speakers most often miss
	{ id: "contrast-zh-z", kind: "syllable", hanzi: "知", pinyin: "zhī", gloss: "Contrast zh / z: curled tongue vs flat",
		note: "zh: curl the tongue tip back behind the ridge; z: tongue tip behind the front teeth, no curl. Pairs: 知 zhī / 资 zī, 找 zhǎo / 早 zǎo.",
		examples: [["知", "zhī", "know"], ["资", "zī", "capital"], ["找", "zhǎo", "find"]] },
	{ id: "contrast-ch-c", kind: "syllable", hanzi: "吃", pinyin: "chī", gloss: "Contrast ch / c: curled vs flat, both aspirated",
		note: "ch is zh plus a puff of air; c is z plus a puff. Pairs: 吃 chī / 词 cí, 超 chāo / 草 cǎo.",
		examples: [["吃", "chī", "eat"], ["词", "cí", "word"], ["草", "cǎo", "grass"]] },
	{ id: "contrast-sh-s", kind: "syllable", hanzi: "是", pinyin: "shì", gloss: "Contrast sh / s: curled vs flat",
		note: "sh: tongue curled back, no puff; s: flat behind the teeth. Pairs: 是 shì / 四 sì, 山 shān / 三 sān.",
		examples: [["是", "shì", "is"], ["四", "sì", "four"], ["山", "shān", "mountain"]] },
	{ id: "contrast-j-q", kind: "syllable", hanzi: "鸡", pinyin: "jī", gloss: "Contrast j / q: same tongue, q has a puff",
		note: "Both are made at the front of the palate. q is aspirated: hold a tissue in front of your mouth and make it move. Pairs: 鸡 jī / 七 qī, 家 jiā / 掐 qiā.",
		examples: [["鸡", "jī", "chicken"], ["七", "qī", "seven"], ["家", "jiā", "home"]] },
	{ id: "contrast-x-sh", kind: "syllable", hanzi: "西", pinyin: "xī", gloss: "Contrast x / sh: flat palate vs curled tongue",
		note: "x: tongue flat near the front palate, lips spread; sh: tongue curled back. Pairs: 西 xī / 十 shí, 小 xiǎo / 少 shǎo.",
		examples: [["西", "xī", "west"], ["十", "shí", "ten"], ["小", "xiǎo", "small"]] },
	{ id: "contrast-n-l", kind: "syllable", hanzi: "你", pinyin: "nǐ", gloss: "Contrast n / l: nasal vs lateral",
		note: "n lets air out through the nose; l lets it around the tongue. Pinch your nose: an n will stop, an l will not. Pairs: 你 nǐ / 李 lǐ, 南 nán / 蓝 lán.",
		examples: [["你", "nǐ", "you"], ["李", "lǐ", "plum; surname"], ["蓝", "lán", "blue"]] },
	{ id: "contrast-an-ang", kind: "syllable", hanzi: "三", pinyin: "sān", gloss: "Contrast an / ang: teeth vs back of the mouth",
		note: "an ends at the teeth; ang opens at the back with the tongue low. Pairs: 三 sān / 桑 sāng, 班 bān / 帮 bāng.",
		examples: [["三", "sān", "three"], ["桑", "sāng", "mulberry"], ["帮", "bāng", "help"]] },
	{ id: "contrast-en-eng", kind: "syllable", hanzi: "人", pinyin: "rén", gloss: "Contrast en / eng: short front vs back ng",
		note: "en is short and front; eng ends with ng at the back. Pairs: 人 rén / 仍 réng, 门 mén / 盟 méng.",
		examples: [["人", "rén", "person"], ["仍", "réng", "still"], ["门", "mén", "door"]] },
	{ id: "contrast-in-ing", kind: "syllable", hanzi: "心", pinyin: "xīn", gloss: "Contrast in / ing: teeth vs back ng",
		note: "in ends at the teeth; ing ends with ng. Pairs: 心 xīn / 星 xīng, 金 jīn / 京 jīng.",
		examples: [["心", "xīn", "heart"], ["星", "xīng", "star"], ["京", "jīng", "capital"]] },
	{ id: "contrast-u-ü", kind: "syllable", hanzi: "绿", pinyin: "lǜ", gloss: "Contrast u / ü: round lips for ü and keep the tongue forward",
		note: "ü: say “ee” and round your lips tightly. u: lips rounded but the tongue is back. Pairs: 绿 lǜ / 路 lù, 女 nǚ / 努 nǔ.",
		examples: [["绿", "lǜ", "green"], ["路", "lù", "road"], ["女", "nǚ", "woman"]] },
];

/** Insert a grammar pattern after the word that makes it usable. Every grammar id must be scheduled once. */
export const GRAMMAR_AFTER = {
	请: ["g-qing"], 是: ["g-shi"], 有: ["g-you"], 在: ["g-zai"], 不: ["g-bu"], 的: ["g-de"], 了: ["g-le"], 吗: ["g-ma"],
	也: ["g-dou-ye"], 太: ["g-tai"], 什么: ["g-qword"], 个: ["g-measure"], 想: ["g-modal"], 好: ["g-hen"], 今天: ["g-time"],
};

/** Insert a sentence chunk after the last word it needs. Every sentence must be scheduled once. */
export const SENTENCE_AFTER = {
	请: ["请坐。"],
	名字: ["你叫什么名字？", "我叫小明。"],
	学生: ["你是学生吗？", "我不是学生。"],
	美国: ["我是美国人。"],
	汉语: ["你会说汉语吗？"],
	一点儿: ["我会说一点儿汉语。"],
	什么: ["这是什么？"],
	钱: ["这个多少钱？"],
	茶: ["我想喝茶。"],
	水: ["我要一杯水。"],
	苹果: ["我喜欢吃苹果。"],
	天气: ["今天天气很好。"],
	哪儿: ["你去哪儿？"],
	家: ["我在家。"],
	点: ["现在几点？"],
};

/** Syllables introduced for ear training, after the first core words and then every few words. */
export const CORE_SYLLABLES = [
	"ma", "ni", "hao", "shi", "wo", "ta", "ren", "zhong", "guo", "shui", "cha", "chi", "he", "qu", "lai", "mai", "kan", "ting", "xie", "du", "jia", "dian", "shang", "xia",
];
export const SYLLABLE_START = 20;
export const SYLLABLE_EVERY = 7;

// kind "grammar": pattern + explanation + examples [hanzi, pinyin, gloss]
export const GRAMMAR = [
	{ id: "g-shi", name: "A 是 B (identity)", pattern: "A + 是 + B",
		note: "是 links two nouns. It is not used before an adjective: 我很高兴, not 我是高兴. Negative: 不是.",
		examples: [["我是学生。", "Wǒ shì xuésheng.", "I am a student."], ["她不是老师。", "Tā bú shì lǎoshī.", "She is not a teacher."]] },
	{ id: "g-bu", name: "不 negation", pattern: "不 + verb / adjective",
		note: "不 negates habits, preferences and states. Tone: 不 becomes bú before a 4th tone (bú shì, bú qù). 没(有) negates 有 and completed events.",
		examples: [["我不喝茶。", "Wǒ bù hē chá.", "I don't drink tea."], ["他不去学校。", "Tā bú qù xuéxiào.", "He isn't going to school."]] },
	{ id: "g-ma", name: "吗 yes/no question", pattern: "statement + 吗?",
		note: "Add 吗 to the end of a statement. Word order does not change. Answer by repeating the verb (是/不是, 有/没有), not with a word for “yes”.",
		examples: [["你是学生吗？", "Nǐ shì xuésheng ma?", "Are you a student?"], ["你喝茶吗？", "Nǐ hē chá ma?", "Do you drink tea?"]] },
	{ id: "g-hen", name: "很 + adjective", pattern: "subject + 很 + adjective",
		note: "An adjective used as a predicate normally takes a degree word; bare 好 sounds like a contrast. 很 is often weak ('is').",
		examples: [["我很好。", "Wǒ hěn hǎo.", "I'm fine."], ["今天很热。", "Jīntiān hěn rè.", "Today is hot."]] },
	{ id: "g-you", name: "有 / 没有", pattern: "subject + 有 / 没有 + noun",
		note: "有 means have or there is. The negative is always 没有, never 不有.",
		examples: [["我有一个朋友。", "Wǒ yǒu yí ge péngyou.", "I have a friend."], ["我没有钱。", "Wǒ méiyǒu qián.", "I have no money."]] },
	{ id: "g-de", name: "的 possession", pattern: "owner + 的 + noun",
		note: "的 marks possession or modification. It is often dropped for close relations and pronouns: 我妈妈, 我的书.",
		examples: [["这是我的书。", "Zhè shì wǒ de shū.", "This is my book."], ["他是我爸爸。", "Tā shì wǒ bàba.", "He is my dad."]] },
	{ id: "g-measure", name: "Number + measure word + noun", pattern: "number + 量词 + noun",
		note: "Chinese counts nouns through a measure word: 一个人, 三个苹果. Use 两, not 二, before a measure word. 个 is the default measure.",
		examples: [["我有两个儿子。", "Wǒ yǒu liǎng ge érzi.", "I have two sons."], ["我要三个苹果。", "Wǒ yào sān ge píngguǒ.", "I want three apples."]] },
	{ id: "g-zai", name: "在 + place", pattern: "subject + 在 + place (+ verb)",
		note: "在 states where someone is. Before a verb, 在 + place says where the action happens. Place goes before the verb.",
		examples: [["我在家。", "Wǒ zài jiā.", "I'm at home."], ["他在学校学习。", "Tā zài xuéxiào xuéxí.", "He studies at school."]] },
	{ id: "g-modal", name: "想 / 要 / 会 / 能 + verb", pattern: "subject + modal + verb",
		note: "Modals sit directly before the main verb. 想 wish to, 要 want/need/will, 会 can (learned), 能 can (able, allowed). Negate the modal: 不想, 不会, 不能.",
		examples: [["我想喝茶。", "Wǒ xiǎng hē chá.", "I'd like to drink tea."], ["你会说汉语吗？", "Nǐ huì shuō Hànyǔ ma?", "Can you speak Chinese?"]] },
	{ id: "g-le", name: "了 (completed action / new situation)", pattern: "verb + 了 / sentence + 了",
		note: "了 after a verb marks completion. Sentence-final 了 marks change of state ('now it's so'). Not a past tense. Negate a completed action with 没 and drop 了.",
		examples: [["我吃了。", "Wǒ chī le.", "I ate / I've eaten."], ["他没来。", "Tā méi lái.", "He didn't come."]] },
	{ id: "g-tai", name: "太…了", pattern: "太 + adjective + 了",
		note: "'Too …' or 'so …!' A frequent exclamation; the 了 is part of the frame.",
		examples: [["太好了！", "Tài hǎo le!", "Great!"], ["今天太冷了。", "Jīntiān tài lěng le.", "It's too cold today."]] },
	{ id: "g-dou-ye", name: "都 / 也 before the verb", pattern: "subject + 也 / 都 + verb",
		note: "Adverbs (也, 都, 很, 不) come after the subject and before the verb or adjective, never after.",
		examples: [["我也是学生。", "Wǒ yě shì xuésheng.", "I am a student too."], ["我们都喝茶。", "Wǒmen dōu hē chá.", "We all drink tea."]] },
	{ id: "g-qword", name: "Question words stay in place", pattern: "ordinary word order with 什么 / 哪儿 / 谁",
		note: "No fronting: replace the missing piece with the question word. No 吗 in the same sentence.",
		examples: [["你去哪儿？", "Nǐ qù nǎr?", "Where are you going?"], ["这是什么？", "Zhè shì shénme?", "What is this?"]] },
	{ id: "g-time", name: "Time words before the verb", pattern: "subject + time + verb",
		note: "Time words go after the subject (or at the start) and before the verb.",
		examples: [["我明天去学校。", "Wǒ míngtiān qù xuéxiào.", "I'm going to school tomorrow."], ["现在几点？", "Xiànzài jǐ diǎn?", "What time is it now?"]] },
	{ id: "g-qing", name: "请 + verb (polite request)", pattern: "请 + verb",
		note: "请 before a verb softens a request: 请坐 (please sit), 请喝茶.",
		examples: [["请坐。", "Qǐng zuò.", "Please sit."], ["请喝茶。", "Qǐng hē chá.", "Please have some tea."]] },
];

// kind "sentence": [hanzi, pinyin, gloss]. Greetings are already word chunks; these are whole-line
// productions scheduled after the words they need.
export const SENTENCES = [
	["请坐。", "Qǐng zuò.", "Please sit."],
	["你叫什么名字？", "Nǐ jiào shénme míngzi?", "What's your name?"], ["我叫小明。", "Wǒ jiào Xiǎo Míng.", "My name is Xiao Ming."],
	["你是学生吗？", "Nǐ shì xuésheng ma?", "Are you a student?"], ["我不是学生。", "Wǒ bú shì xuésheng.", "I'm not a student."],
	["我是美国人。", "Wǒ shì Měiguórén.", "I'm American."], ["你会说汉语吗？", "Nǐ huì shuō Hànyǔ ma?", "Can you speak Chinese?"],
	["我会说一点儿汉语。", "Wǒ huì shuō yìdiǎnr Hànyǔ.", "I can speak a little Chinese."], ["这是什么？", "Zhè shì shénme?", "What is this?"],
	["这个多少钱？", "Zhège duōshao qián?", "How much is this?"], ["我想喝茶。", "Wǒ xiǎng hē chá.", "I'd like some tea."],
	["我要一杯水。", "Wǒ yào yì bēi shuǐ.", "I'd like a glass of water."], ["我喜欢吃苹果。", "Wǒ xǐhuan chī píngguǒ.", "I like eating apples."],
	["今天天气很好。", "Jīntiān tiānqì hěn hǎo.", "The weather is nice today."], ["你去哪儿？", "Nǐ qù nǎr?", "Where are you going?"],
	["我在家。", "Wǒ zài jiā.", "I'm at home."], ["现在几点？", "Xiànzài jǐ diǎn?", "What time is it?"],
];
