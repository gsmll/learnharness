// Hand-curated seed content (source: "seed"). The generator cross-checks pinyin against
// CC-CEDICT and attaches Make Me a Hanzi decompositions; this file is the authority for
// ordering, glosses and teaching notes. Verify with a teacher; corrections override seed.
// [hanzi, pinyin (tone marks), gloss, pos]
export const WORDS = [
	// pronouns & greetings
	["我", "wǒ", "I; me", "pron"], ["你", "nǐ", "you", "pron"], ["他", "tā", "he; him", "pron"], ["她", "tā", "she; her", "pron"],
	["我们", "wǒmen", "we; us", "pron"], ["你们", "nǐmen", "you (plural)", "pron"], ["他们", "tāmen", "they; them", "pron"],
	["你好", "nǐ hǎo", "hello", "phr"], ["谢谢", "xièxie", "thank you", "v"], ["不客气", "bú kèqi", "you're welcome", "phr"],
	["对不起", "duìbuqǐ", "sorry", "phr"], ["没关系", "méi guānxi", "it doesn't matter; no problem", "phr"], ["再见", "zàijiàn", "goodbye", "phr"],
	["请", "qǐng", "please; to invite", "v"],
	// core function words
	["是", "shì", "to be", "v"], ["不", "bù", "not; no", "adv"], ["没", "méi", "not (have)", "adv"], ["没有", "méiyǒu", "not have; there isn't", "v"],
	["有", "yǒu", "to have; there is", "v"], ["在", "zài", "to be at; in; at", "v"], ["的", "de", "'s; possessive/modifier particle", "part"],
	["了", "le", "completed-action / change-of-state particle", "part"], ["吗", "ma", "question particle (yes/no)", "part"], ["呢", "ne", "and you?; question particle", "part"],
	["吧", "ba", "suggestion particle; right?", "part"], ["也", "yě", "also; too", "adv"], ["都", "dōu", "all; both", "adv"], ["很", "hěn", "very", "adv"],
	["和", "hé", "and; with", "conj"], ["还", "hái", "still; also", "adv"], ["就", "jiù", "then; right away; precisely", "adv"], ["太", "tài", "too; extremely", "adv"],
	// question words
	["这", "zhè", "this", "pron"], ["那", "nà", "that", "pron"], ["谁", "shéi", "who", "pron"], ["什么", "shénme", "what", "pron"], ["哪", "nǎ", "which", "pron"],
	["哪儿", "nǎr", "where", "pron"], ["怎么", "zěnme", "how; why", "pron"], ["怎么样", "zěnmeyàng", "how about; how is it", "pron"], ["多少", "duōshao", "how many; how much", "pron"],
	["几", "jǐ", "how many (small number)", "pron"], ["为什么", "wèishénme", "why", "pron"],
	// numbers & measure words
	["一", "yī", "one", "num"], ["二", "èr", "two", "num"], ["三", "sān", "three", "num"], ["四", "sì", "four", "num"], ["五", "wǔ", "five", "num"],
	["六", "liù", "six", "num"], ["七", "qī", "seven", "num"], ["八", "bā", "eight", "num"], ["九", "jiǔ", "nine", "num"], ["十", "shí", "ten", "num"],
	["两", "liǎng", "two (before measure words)", "num"], ["个", "gè", "general measure word (often said neutral, ge)", "m"], ["岁", "suì", "years old", "m"], ["块", "kuài", "yuan (spoken); piece", "m"],
	["一点儿", "yìdiǎnr", "a little", "phr"],
	// people & family
	["人", "rén", "person; people", "n"], ["朋友", "péngyou", "friend", "n"], ["老师", "lǎoshī", "teacher", "n"], ["学生", "xuésheng", "student", "n"],
	["同学", "tóngxué", "classmate", "n"], ["医生", "yīshēng", "doctor", "n"], ["先生", "xiānsheng", "Mr.; sir; husband", "n"], ["小姐", "xiǎojie", "Miss; young lady", "n"],
	["爸爸", "bàba", "dad", "n"], ["妈妈", "māma", "mom", "n"], ["儿子", "érzi", "son", "n"], ["女儿", "nǚ'ér", "daughter", "n"], ["家", "jiā", "home; family", "n"],
	["名字", "míngzi", "name", "n"],
	// places
	["中国", "Zhōngguó", "China", "n"], ["北京", "Běijīng", "Beijing", "n"], ["美国", "Měiguó", "USA", "n"], ["学校", "xuéxiào", "school", "n"],
	["商店", "shāngdiàn", "shop; store", "n"], ["饭馆", "fànguǎn", "restaurant", "n"], ["医院", "yīyuàn", "hospital", "n"], ["出租车", "chūzūchē", "taxi", "n"],
	// verbs
	["说", "shuō", "to speak; to say", "v"], ["看", "kàn", "to look; to watch; to read", "v"], ["听", "tīng", "to listen; to hear", "v"], ["写", "xiě", "to write", "v"],
	["读", "dú", "to read aloud; to study", "v"], ["吃", "chī", "to eat", "v"], ["喝", "hē", "to drink", "v"], ["买", "mǎi", "to buy", "v"], ["去", "qù", "to go", "v"],
	["来", "lái", "to come", "v"], ["回", "huí", "to return", "v"], ["做", "zuò", "to do; to make", "v"], ["叫", "jiào", "to be called; to call", "v"], ["住", "zhù", "to live; to stay", "v"],
	["喜欢", "xǐhuan", "to like", "v"], ["爱", "ài", "to love", "v"], ["想", "xiǎng", "to want to; to think; to miss", "v"], ["要", "yào", "to want; to need; will", "v"],
	["认识", "rènshi", "to know (a person); to recognize", "v"], ["会", "huì", "can (learned skill); will", "v"], ["能", "néng", "can; to be able to", "v"], ["坐", "zuò", "to sit; to take (transport)", "v"],
	["开", "kāi", "to open; to drive; to start", "v"], ["工作", "gōngzuò", "to work; job", "v"], ["学习", "xuéxí", "to study; to learn", "v"],
	// language
	["汉语", "Hànyǔ", "Chinese language", "n"], ["字", "zì", "character; word", "n"], ["书", "shū", "book", "n"],
	// food & things
	["水", "shuǐ", "water", "n"], ["茶", "chá", "tea", "n"], ["米饭", "mǐfàn", "cooked rice", "n"], ["菜", "cài", "dish; vegetable", "n"], ["苹果", "píngguǒ", "apple", "n"],
	["水果", "shuǐguǒ", "fruit", "n"], ["杯子", "bēizi", "cup; glass", "n"], ["钱", "qián", "money", "n"], ["东西", "dōngxi", "thing; stuff", "n"], ["衣服", "yīfu", "clothes", "n"],
	["电话", "diànhuà", "telephone", "n"], ["电脑", "diànnǎo", "computer", "n"], ["电视", "diànshì", "television", "n"], ["电影", "diànyǐng", "movie", "n"],
	["狗", "gǒu", "dog", "n"], ["猫", "māo", "cat", "n"],
	// adjectives
	["好", "hǎo", "good; well", "adj"], ["大", "dà", "big", "adj"], ["小", "xiǎo", "small", "adj"], ["多", "duō", "many; much", "adj"], ["少", "shǎo", "few; little", "adj"],
	["高兴", "gāoxìng", "happy; glad", "adj"], ["漂亮", "piàoliang", "pretty", "adj"], ["冷", "lěng", "cold", "adj"], ["热", "rè", "hot", "adj"],
	// time & weather
	["天气", "tiānqì", "weather", "n"], ["雨", "yǔ", "rain", "n"], ["今天", "jīntiān", "today", "n"], ["明天", "míngtiān", "tomorrow", "n"], ["昨天", "zuótiān", "yesterday", "n"],
	["年", "nián", "year", "n"], ["月", "yuè", "month; moon", "n"], ["日", "rì", "day; sun", "n"], ["号", "hào", "day of the month; number", "m"], ["星期", "xīngqī", "week", "n"],
	["点", "diǎn", "o'clock; dot; a little", "m"], ["现在", "xiànzài", "now", "n"], ["上午", "shàngwǔ", "morning", "n"], ["下午", "xiàwǔ", "afternoon", "n"], ["中午", "zhōngwǔ", "noon", "n"],
	// position
	["上", "shàng", "up; above; on", "n"], ["下", "xià", "down; below; next", "n"], ["前面", "qiánmiàn", "in front", "n"], ["里", "lǐ", "inside", "n"],
];

// kind "grammar": pattern + explanation + examples [hanzi, pinyin, gloss]
export const GRAMMAR = [
	{ id: "g-shi", name: "A 是 B (identity)", pattern: "A + 是 + B",
		note: "是 links two nouns. It is not used before an adjective: 我很高兴, not 我是高兴. Negative: 不是.",
		examples: [["我是学生。", "Wǒ shì xuésheng.", "I am a student."], ["她不是老师。", "Tā bú shì lǎoshī.", "She is not a teacher."]] },
	{ id: "g-bu", name: "不 negation", pattern: "不 + verb / adjective",
		note: "不 negates habits, preferences and states. Tone: 不 becomes bú before a 4th tone (bú shì, bú qù). 没(有) negates 有 and completed events.",
		examples: [["我不喝茶。", "Wǒ bù hē chá.", "I don't drink tea."], ["他不去学校。", "Tā bú qù xuéxiào.", "He isn't going to school."]] },
	{ id: "g-ma", name: "吗 yes/no question", pattern: "statement + 吗?",
		note: "Add 吗 to the end of a statement. Word order does not change. Answer by repeating the verb (是/不是, 有/没有).",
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
	{ id: "g-sandhi-3", name: "Third-tone sandhi (3-3)", pattern: "3rd + 3rd → 2nd + 3rd",
		note: "Before another 3rd tone, a 3rd tone is pronounced as 2nd. Spelling stays unchanged: 你好 is said ní hǎo.",
		examples: [["你好。", "Nǐ hǎo.", "Hello (said ní hǎo)."], ["我很好。", "Wǒ hěn hǎo.", "I'm fine (said wó hén hǎo)."]] },
	{ id: "g-sandhi-yi", name: "一 tone change", pattern: "一: yī → yí before 4th, yì before 1st-3rd",
		note: "一 is yī alone, in counting and at the end. Before a 4th tone it becomes yí (yí ge); before tones 1, 2 or 3 it becomes yì (yì bēi, yì zhāng).",
		examples: [["一个人。", "Yí ge rén.", "One person."], ["一杯水。", "Yì bēi shuǐ.", "A glass of water."]] },
	{ id: "g-sandhi-bu", name: "不 tone change", pattern: "不: bù → bú before 4th tone",
		note: "不 is bù before tones 1, 2, 3 and bú before a 4th tone: bú shì, bú qù, bù hē, bù hǎo.",
		examples: [["不是。", "Bú shì.", "No / It isn't."], ["我不好。", "Wǒ bù hǎo.", "I'm not well."]] },
];

// kind "sentence": [hanzi, pinyin, gloss]
export const SENTENCES = [
	["你好！", "Nǐ hǎo!", "Hello!"], ["谢谢！", "Xièxie!", "Thank you!"], ["不客气。", "Bú kèqi.", "You're welcome."], ["再见！", "Zàijiàn!", "Goodbye!"],
	["对不起。", "Duìbuqǐ.", "Sorry."], ["没关系。", "Méi guānxi.", "It doesn't matter."],
	["你叫什么名字？", "Nǐ jiào shénme míngzi?", "What's your name?"], ["我叫小明。", "Wǒ jiào Xiǎo Míng.", "My name is Xiao Ming."],
	["你是学生吗？", "Nǐ shì xuésheng ma?", "Are you a student?"], ["我不是学生。", "Wǒ bú shì xuésheng.", "I'm not a student."],
	["我是美国人。", "Wǒ shì Měiguórén.", "I'm American."], ["你会说汉语吗？", "Nǐ huì shuō Hànyǔ ma?", "Can you speak Chinese?"],
	["我会说一点儿汉语。", "Wǒ huì shuō yìdiǎnr Hànyǔ.", "I can speak a little Chinese."], ["这是什么？", "Zhè shì shénme?", "What is this?"],
	["这个多少钱？", "Zhège duōshao qián?", "How much is this?"], ["我想喝茶。", "Wǒ xiǎng hē chá.", "I'd like some tea."],
	["我要一杯水。", "Wǒ yào yì bēi shuǐ.", "I'd like a glass of water."], ["我喜欢吃苹果。", "Wǒ xǐhuan chī píngguǒ.", "I like eating apples."],
	["今天天气很好。", "Jīntiān tiānqì hěn hǎo.", "The weather is nice today."], ["你去哪儿？", "Nǐ qù nǎr?", "Where are you going?"],
	["我在家。", "Wǒ zài jiā.", "I'm at home."], ["现在几点？", "Xiànzài jǐ diǎn?", "What time is it?"],
];

// Pinyin syllables introduced first (hear + say channels).
export const CORE_SYLLABLES = [
	"ma", "ba", "pa", "fa", "da", "ta", "na", "la", "ga", "ka", "ha", "ni", "li", "mi", "bi", "wo", "he", "ge", "ke",
	"shi", "si", "zhi", "chi", "ri", "xi", "qi", "ji", "yi", "wu", "yu", "ai", "ao", "ou", "an", "en", "ang", "eng", "ong",
	"zhong", "guo", "ren", "hao", "hui", "shui", "xue", "xie", "tian", "xiao", "nu", "lu", "lv", "jiu", "you", "tai", "shang", "xia", "zai", "jia", "qu",
];
