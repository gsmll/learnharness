import { L, fast, finish, hear, huh, more, no, say, step, twist } from "../dsl.ts";
import type { Chain } from "../types.ts";

const OFFICER = "Immigration officer";

export const arrive: Chain = {
	id: "arrive", title: "Landing in Beijing", level: 1, after: "first",
	blurb: "Passport control, a SIM card, a taxi and the hotel desk: your first hour in China.",
	start: "arrive.passport", legs: ["Immigration", "SIM card", "Taxi", "Hotel"],
	steps: [
		step({
			id: "arrive.passport", leg: "Immigration", title: "Passport, please", who: OFFICER,
			scene: "You have queued for forty minutes. The officer waves you forward to the booth and holds out a hand.",
			say: L("请给我你的护照。", "Qǐng gěi wǒ nǐ de hùzhào.", "Please give me your passport."),
			options: [
				say("here", L("好的，给你。", "Hǎo de, gěi nǐ.", "OK, here you go."), "casual", "The everyday way to hand something over: short, friendly, and correct.", { grammar: ["给 + person", "给 (gěi) is 'to give'; 给你 = 'to you'. It works as a whole sentence when you hand something over."] }),
				say("polite", L("给您。", "Gěi nín.", "Here you are (polite)."), "polite", "您 is the respectful 'you' for officials and elders. One syllable buys a lot of goodwill."),
				say("formal", L("您好，这是我的护照。", "Nín hǎo, zhè shì wǒ de hùzhào.", "Hello, this is my passport."), "polite", "A full greeting plus the object. Good when you want to sound composed.", { grammar: ["这是 + 我的 + noun", "A 是 B states what something is. 的 after a pronoun marks possession: 我的护照, my passport."] }),
				say("there", L("在这儿。", "Zài zhèr.", "It's right here."), "casual", "Literally 'at here'. Natural when you are already pulling it out of your bag."),
			],
			avoid: [
				no("howareyou", "word-choice", L("你好吗？", "Nǐ hǎo ma?", "How are you?"), "你好吗 asks after someone you already know. Officers read it as odd small talk. Greet with 你好 / 您好, no 吗.", { heard: "A blank look; the officer repeats the request.", instead: "formal" }),
				no("take", "rude", L("拿着。", "Ná zhe.", "Take it."), "A bare imperative with no 请 or 给. It sounds like you are tossing it at them.", { heard: "The officer frowns and takes it without a word.", instead: "here" }),
				no("have", "literal", L("我有护照。", "Wǒ yǒu hùzhào.", "I have a passport."), "True, but they asked you to give it. 我有 announces possession; hand it over with 给你.", { heard: "'Yes? Give it to me.' Awkward pause.", instead: "here" }),
			],
			hear: [
				hear("r1", 6, L("好。你来中国做什么？", "Hǎo. Nǐ lái Zhōngguó zuò shénme?", "OK. What are you coming to China to do?"), "arrive.purpose"),
				fast("r2", 2, L("来中国干什么？旅游，工作？", "Lái Zhōngguó gàn shénme? Lǚyóu, gōngzuò?", "Coming to China for what? Travel, work?"), L("你来中国，是旅游，还是工作？", "Nǐ lái Zhōngguó, shì lǚyóu, háishi gōngzuò?", "You're coming to China: travel, or work?"), "arrive.purpose", { note: "干什么 is the spoken 做什么. If you miss it, 请说慢一点儿 gets you the slow version." }),
				huh("r3", 1, L("什么？我要你的护照。", "Shénme? Wǒ yào nǐ de hùzhào.", "What? I need your passport."), { note: "They did not catch what you said. Say it again, clearly, and hold the passport out." }),
			],
		}),
		step({
			id: "arrive.purpose", leg: "Immigration", title: "Why are you here?", who: OFFICER,
			scene: "The officer opens your passport, checks the visa page and looks up.",
			say: L("你来中国做什么？", "Nǐ lái Zhōngguó zuò shénme?", "What are you coming to China to do?"),
			options: [
				say("tour", L("我来旅游。", "Wǒ lái lǚyóu.", "I've come to travel."), "neutral", "The shortest correct answer. Say what your visa says.", { grammar: ["来 + verb", "来 before a verb gives the purpose of coming: 来旅游, 来学习, 来工作."] }),
				say("friend", L("我来看朋友。", "Wǒ lái kàn péngyou.", "I've come to see a friend."), "neutral", "Fine for a visit. Expect a question about where the friend lives."),
				say("study", L("我来学习汉语。", "Wǒ lái xuéxí Hànyǔ.", "I've come to study Chinese."), "neutral", "Only if it matches your visa. 汉语 is the standard word for the language."),
				say("de", L("我是来旅游的。", "Wǒ shì lái lǚyóu de.", "I'm here to travel."), "polite", "是……的 fixes attention on the purpose. It sounds explanatory and calm, which is what you want at a border.", { grammar: ["是……的", "是 before the key information and 的 at the end highlights it: 我是来旅游的 ('it is to travel that I came')."] }),
				say("work", L("我来工作。", "Wǒ lái gōngzuò.", "I've come to work."), "casual", "Only if you hold a work visa; a tourist visa and this answer will cost you time."),
			],
			avoid: [
				no("qu", "grammar", L("我去中国旅游。", "Wǒ qù Zhōngguó lǚyóu.", "I'm going to China to travel."), "去 moves away from the speaker, 来 toward them. You are standing in China now, so you have come (来), not gone (去).", { heard: "The officer smiles and corrects you: 来。", instead: "tour" }),
				no("shi", "grammar", L("我是旅游。", "Wǒ shì lǚyóu.", "I am travel."), "旅游 is a verb, not a kind of person. Say 我来旅游, or 我是游客 for 'I'm a tourist'.", { heard: "'Tourist?' The officer fills in the blank for you.", instead: "tour" }),
				no("like", "off-topic", L("我喜欢中国。", "Wǒ xǐhuan Zhōngguó.", "I like China."), "Friendly, but it does not answer 'what are you here to do'. Answer the question first; compliments later.", { heard: "'Good. But what are you doing here?'", instead: "tour" }),
			],
			hear: [
				hear("r1", 6, L("住几天？", "Zhù jǐ tiān?", "How many days will you stay?"), "arrive.stay"),
				fast("r2", 2, L("那你住几天啊？", "Nà nǐ zhù jǐ tiān a?", "So how many days are you staying?"), L("你住几天？", "Nǐ zhù jǐ tiān?", "How many days will you stay?"), "arrive.stay", { note: "那 'in that case' and 啊 are conversational padding. The core question is 住几天." }),
				huh("r3", 1, L("你说什么？", "Nǐ shuō shénme?", "What did you say?"), { note: "Probably a tone problem on 来 or 旅游. Repeat slowly; 旅游 is lǚ-yóu, third tone then second." }),
			],
		}),
		step({
			id: "arrive.stay", leg: "Immigration", title: "How long?", who: OFFICER,
			scene: "The officer keeps typing and asks about the length of your stay.",
			say: L("住几天？", "Zhù jǐ tiān?", "How many days will you stay?"),
			options: [
				say("five", L("我住五天。", "Wǒ zhù wǔ tiān.", "I'm staying five days."), "neutral", "Number + 天 and nothing in between. Swap in your own number.", { grammar: ["Number + 天", "天 (day) is itself a unit, so there is no 个: 五天, 十天. Weeks do take 个: 两个星期."], swap: ["number"] }),
				say("week", L("我住一个星期。", "Wǒ zhù yí gè xīngqī.", "I'm staying one week."), "neutral", "Weeks are counted with 个. 一 turns into yí before the fourth tone of 个.", { grammar: ["一 sandhi", "一 is yī alone, yí before a 4th tone (一个), yì before 1st, 2nd and 3rd tones (一张, 一杯)."] }),
				say("two", L("两个星期。", "Liǎng gè xīngqī.", "Two weeks."), "casual", "Dropping the subject is normal in answers. 两 (not 二) before a measure word."),
				say("hotel", L("我住五天，住在酒店。", "Wǒ zhù wǔ tiān, zhù zài jiǔdiàn.", "Five days, at a hotel."), "neutral", "Answers the follow-up they usually ask next, so the officer can stop typing questions."),
				say("unsure", L("我还不知道。", "Wǒ hái bù zhīdào.", "I don't know yet."), "casual", "Honest, but it slows the line down. Use it only if your plans are truly open."),
			],
			avoid: [
				no("ge", "measure-word", L("我住五个天。", "Wǒ zhù wǔ ge tiān.", "I'm staying five days."), "天 already is the unit for days, so it takes no 个. (个 does go with 星期 and 月: 两个月.)", { heard: "Understood, with a slight smile.", instead: "five" }),
				no("ri", "word-choice", L("我住五日。", "Wǒ zhù wǔ rì.", "I'm staying five days."), "日 is the written form (and used for dates like 五日). In speech, days are 天.", { heard: "'Five days?' They repeat it with 天.", instead: "five" }),
			],
			hear: [
				hear("r1", 6, L("好，欢迎来中国！", "Hǎo, huānyíng lái Zhōngguó!", "OK, welcome to China!"), "arrive.sim", { note: "The officer stamps you in. Out through customs, the SIM card counters are next." }),
				twist("r2", 2, L("住在哪儿？", "Zhù zài nǎr?", "Where are you staying?"), "arrive.stay", { weightFor: { hotel: 0 }, note: "A common follow-up. 住在酒店 answers it; the hotel name works too." }),
				huh("r3", 1, L("几天？再说一遍。", "Jǐ tiān? Zài shuō yí biàn.", "How many days? Say it again."), { note: "They asked for a repeat, which is normal. Say the number slowly and add 天." }),
			],
		}),
		step({
			id: "arrive.sim", leg: "SIM card", title: "Asking for a SIM card", who: "Shop clerk",
			scene: "Past customs, you find a phone-company counter in the arrivals hall. A clerk looks up from her screen.",
			say: L("你好，你要买什么？", "Nǐ hǎo, nǐ yào mǎi shénme?", "Hello, what would you like to buy?"),
			options: [
				say("want", L("我要买一张手机卡。", "Wǒ yào mǎi yì zhāng shǒujī kǎ.", "I want to buy a SIM card."), "neutral", "Direct and clear: 要 + 买 + quantity + thing.", { grammar: ["张 for flat things", "Cards, tickets, sheets of paper and tables take the measure word 张 (zhāng): 一张手机卡, 两张票."] }),
				say("polite", L("我想买一张手机卡。", "Wǒ xiǎng mǎi yì zhāng shǒujī kǎ.", "I'd like to buy a SIM card."), "polite", "想 ('would like to') is softer than 要 ('want / need'). Good default with strangers."),
				say("ask", L("你们有手机卡吗？", "Nǐmen yǒu shǒujī kǎ ma?", "Do you have SIM cards?"), "casual", "A yes/no question is the easy way in if you are not sure what they sell."),
				say("tourist", L("我是游客，我想买一张手机卡。", "Wǒ shì yóukè, wǒ xiǎng mǎi yì zhāng shǒujī kǎ.", "I'm a tourist; I'd like to buy a SIM card."), "polite", "Saying you are a visitor steers them to the right plan and tells them to expect a passport."),
			],
			avoid: [
				no("ge", "measure-word", L("我要买一个手机卡。", "Wǒ yào mǎi yí gè shǒujī kǎ.", "I want to buy one SIM card."), "Everyone will understand, but 卡 takes 张, not the all-purpose 个. This is a classic beginner tell.", { heard: "Understood. She says 张 back to you, lightly.", instead: "want" }),
				no("phone", "word-choice", L("我想买电话。", "Wǒ xiǎng mǎi diànhuà.", "I want to buy a telephone."), "电话 is the telephone (the device or the call), not the card in it. You asked for a phone.", { heard: "'A phone? We sell cards here.'", instead: "polite" }),
				no("gei", "rude", L("给我手机卡！", "Gěi wǒ shǒujī kǎ!", "Give me a SIM card!"), "给我 + noun with no 请 and no verb sounds like an order. Fine to a friend, curt to a clerk.", { heard: "She looks at you flatly and slides a form across.", instead: "polite" }),
			],
			hear: [
				hear("r1", 7, L("好。一张五十块。要看你的护照。", "Hǎo. Yì zhāng wǔshí kuài. Yào kàn nǐ de hùzhào.", "OK. Fifty yuan a card. I need to see your passport."), "arrive.sim-pay"),
				fast("r2", 2, L("好的，五十一张，要看护照啊。", "Hǎo de, wǔshí yì zhāng, yào kàn hùzhào a.", "OK, fifty each, need to see the passport."), L("好。一张五十块。要看你的护照。", "Hǎo. Yì zhāng wǔshí kuài. Yào kàn nǐ de hùzhào.", "OK. Fifty yuan a card. I need to see your passport."), "arrive.sim-pay", { note: "Prices often drop 块 (五十一张). 要看 = 'need to look at'." }),
				huh("r3", 1, L("什么卡？", "Shénme kǎ?", "What card?"), { note: "She did not catch 手机卡. Say shǒujī kǎ slowly, or point at your phone." }),
			],
		}),
		step({
			id: "arrive.sim-pay", leg: "SIM card", title: "Passport and payment", who: "Shop clerk",
			scene: "The clerk holds out her hand for your passport and points at the price on the screen.",
			say: L("一张五十块，要看你的护照。", "Yì zhāng wǔshí kuài, yào kàn nǐ de hùzhào.", "Fifty yuan a card; I need to see your passport."),
			options: [
				say("passport", L("好，给你护照。", "Hǎo, gěi nǐ hùzhào.", "OK, here is my passport."), "casual", "Does what she asked. You can always ask questions while she registers the card."),
				say("polite", L("好的，这是我的护照，谢谢。", "Hǎo de, zhè shì wǒ de hùzhào, xièxie.", "OK, this is my passport, thank you."), "polite", "Same, with a bit more warmth."),
				say("card", L("可以刷卡吗？", "Kěyǐ shuā kǎ ma?", "Can I pay by card?"), "neutral", "Check how you can pay before she starts. 刷卡 = 'swipe a card'.", { grammar: ["可以……吗", "可以 + verb + 吗 asks permission: 可以刷卡吗, may I use a card? 可以 is 'be allowed to'; 能 is 'be able to'."] }),
				say("days", L("这张卡能用几天？", "Zhè zhāng kǎ néng yòng jǐ tiān?", "How many days can this card be used?"), "neutral", "Smart to ask before you pay. 这 + measure word: 这张 'this (flat thing)'.", { grammar: ["这 + measure word + noun", "这张卡, 那张票: a demonstrative needs a measure word before the noun."] }),
			],
			avoid: [
				no("expensive", "wrong-register", L("太贵了！便宜一点儿！", "Tài guì le! Piányi yìdiǎnr!", "Too expensive! Cheaper!"), "Bargaining belongs in markets. Carrier counters have fixed prices, and pushing here is awkward.", { heard: "'Fixed price.' She does not look up.", instead: "passport" }),
				no("reverse", "literal", L("我要看你的护照。", "Wǒ yào kàn nǐ de hùzhào.", "I need to see your passport."), "You just repeated her sentence with 我: now YOU are demanding to see HER passport. 要看 is what the clerk says to you.", { heard: "She laughs and says: 给我你的护照.", instead: "passport" }),
			],
			hear: [
				hear("ok", 6, L("好了，这是你的卡。欢迎来中国！", "Hǎo le, zhè shì nǐ de kǎ. Huānyíng lái Zhōngguó!", "All done, here's your card. Welcome to China!"), "arrive.taxi", { weightFor: { card: 0, days: 0 }, note: "SIM in, phone working. On to the taxi rank." }),
				more("card", 6, L("可以。护照呢？", "Kěyǐ. Hùzhào ne?", "Yes. And the passport?"), "arrive.sim-pay", { weightFor: { passport: 0, polite: 0, card: 8, days: 0 }, note: "The question was answered, and now she wants the passport. Hand it over." }),
				more("days", 6, L("三十天。护照呢？", "Sānshí tiān. Hùzhào ne?", "Thirty days. And the passport?"), "arrive.sim-pay", { weightFor: { passport: 0, polite: 0, card: 0, days: 8 } }),
				huh("r3", 1, L("你说什么？", "Nǐ shuō shénme?", "What did you say?"), { note: "Say it again, slower. Pointing at the card on the shelf helps." }),
			],
		}),
		step({
			id: "arrive.taxi", leg: "Taxi", title: "Where to?", who: "Taxi driver",
			scene: "Outside arrivals you join the official taxi line. A driver loads your bag into the boot and turns around.",
			say: L("你好，去哪儿？", "Nǐ hǎo, qù nǎr?", "Hello, where to?"),
			options: [
				say("shifu", L("师傅，去王府井。", "Shīfu, qù Wángfǔjǐng.", "Driver, to Wangfujing, please."), "casual", "师傅 is how you address drivers and tradespeople. Then just 去 + place. Swap in your own destination.", { grammar: ["去 + place", "去 (go) takes the place directly, with no preposition: 去王府井, 去机场, 去饭馆."], swap: ["place"] }),
				say("neutral", L("你好，我去王府井。", "Nǐ hǎo, wǒ qù Wángfǔjǐng.", "Hello, I'm going to Wangfujing."), "neutral", "Greeting first, full sentence second. Always works."),
				say("polite", L("请去王府井，谢谢。", "Qǐng qù Wángfǔjǐng, xièxie.", "To Wangfujing, please. Thanks."), "polite", "请 + verb turns the sentence into a polite request."),
				say("phone", L("我去这个地方，请看一下手机。", "Wǒ qù zhège dìfang, qǐng kàn yíxià shǒujī.", "I'm going to this place; please look at my phone."), "polite", "The safest move: show the address in Chinese on your screen. 一下 softens the request.", { grammar: ["Verb + 一下", "一下 after a verb means 'a quick …' and softens requests: 看一下 = take a quick look; 等一下 = wait a moment."] }),
			],
			avoid: [
				no("lai", "grammar", L("我来王府井。", "Wǒ lái Wángfǔjǐng.", "I'm coming to Wangfujing."), "来 means moving toward the speaker's location. Wangfujing is not where you are, so use 去.", { heard: "'去王府井?' He repeats it with 去.", instead: "shifu" }),
				no("xiansheng", "wrong-register", L("先生，去王府井。", "Xiānsheng, qù Wángfǔjǐng.", "Sir, to Wangfujing."), "Not rude, but 先生 sounds stiff, like a hotel concierge. Drivers are 师傅.", { heard: "He answers anyway, with a shrug.", instead: "shifu" }),
				no("hurry", "rude", L("快一点！去王府井！", "Kuài yìdiǎn! Qù Wángfǔjǐng!", "Hurry! To Wangfujing!"), "Ordering a stranger to hurry before you have even said hello.", { heard: "He drives, but he is not chatty.", instead: "polite" }),
			],
			hear: [
				hear("r1", 6, L("好，上车吧。你是哪国人？", "Hǎo, shàng chē ba. Nǐ shì nǎ guó rén?", "OK, get in. What country are you from?"), "arrive.taxi-chat", { weightFor: { phone: 0 } }),
				hear("r1b", 6, L("哦，看到了。上车吧。你是哪国人？", "Ò, kàn dào le. Shàng chē ba. Nǐ shì nǎ guó rén?", "Oh, I see it. Get in. Where are you from?"), "arrive.taxi-chat", { weightFor: { shifu: 0, neutral: 0, polite: 0, phone: 8 } }),
				fast("r2", 2, L("好嘞，上车上车！你哪国人啊？", "Hǎo lei, shàng chē shàng chē! Nǐ nǎ guó rén a?", "Sure, get in, get in! Where are you from?"), L("好，上车吧。你是哪国人？", "Hǎo, shàng chē ba. Nǐ shì nǎ guó rén?", "OK, get in. What country are you from?"), "arrive.taxi-chat", { weightFor: { phone: 0 }, note: "好嘞 is a cheerful Beijing 'sure thing'. 你哪国人 drops 是, which is common in speech." }),
				twist("r3", 2, L("王府井哪个酒店？", "Wángfǔjǐng nǎ ge jiǔdiàn?", "Which hotel in Wangfujing?"), "arrive.taxi", { weightFor: { phone: 0 }, note: "Perfectly normal. Show the address on your phone, or say the hotel's name." }),
				huh("r4", 1, L("什么？去哪儿？", "Shénme? Qù nǎr?", "What? Where to?"), { note: "Place names are hard on the ear. Repeat slowly or show the screen." }),
			],
		}),
		step({
			id: "arrive.taxi-chat", leg: "Taxi", title: "Where are you from?", who: "Taxi driver",
			scene: "The car pulls out onto the airport expressway. The driver glances in the mirror.",
			say: L("你是哪国人？", "Nǐ shì nǎ guó rén?", "What country are you from?"),
			options: [
				say("us", L("我是美国人。", "Wǒ shì Měiguó rén.", "I'm American."), "neutral", "我是 + country + 人. Swap in your own country: 英国人, 加拿大人, 中国人.", { grammar: ["Country + 人", "人 (person) comes right after the country name: 美国人 'American'. No 的 and no extra word."], swap: ["country"] }),
				say("uk", L("我是英国人。", "Wǒ shì Yīngguó rén.", "I'm British."), "neutral", "Same pattern with 英国 (England / UK)."),
				say("ca", L("我是加拿大人。", "Wǒ shì Jiānádà rén.", "I'm Canadian."), "neutral", "Country names are sounded out; 加拿大 is Jiā-ná-dà."),
				say("first", L("我是美国人，第一次来中国。", "Wǒ shì Měiguó rén, dì yī cì lái Zhōngguó.", "I'm American, and it's my first time in China."), "casual", "Volunteering something extra keeps the conversation going. 第一次 = 'the first time'."),
			],
			avoid: [
				no("noren", "grammar", L("我是美国。", "Wǒ shì Měiguó.", "I am America."), "Without 人 you have said you ARE the country. Add 人 for 'American'.", { heard: "He grins: 美国人!", instead: "us" }),
				no("echo", "off-topic", L("你是哪国人？", "Nǐ shì nǎ guó rén?", "What country are you from?"), "Parroting the question back. Swap 你 for 我 and replace 哪 with the answer.", { heard: "He laughs: 我是中国人！", instead: "us" }),
			],
			hear: [
				hear("r1", 6, L("哦，欢迎欢迎！你的汉语不错啊。", "Ò, huānyíng huānyíng! Nǐ de Hànyǔ búcuò a.", "Oh, welcome! Your Chinese isn't bad."), "arrive.praise"),
				fast("r2", 2, L("哦，欢迎！你汉语不错啊！", "Ò, huānyíng! Nǐ Hànyǔ búcuò a!", "Oh, welcome! Your Chinese is good!"), L("哦，欢迎欢迎！你的汉语不错啊。", "Ò, huānyíng huānyíng! Nǐ de Hànyǔ búcuò a.", "Oh, welcome! Your Chinese isn't bad."), "arrive.praise"),
				huh("r3", 1, L("哪国？再说一遍。", "Nǎ guó? Zài shuō yí biàn.", "Which country? Say it again."), { note: "Country names are tricky for drivers too. Try the Chinese name slowly." }),
			],
		}),
		step({
			id: "arrive.praise", leg: "Taxi", title: "A compliment", who: "Taxi driver",
			scene: "He is delighted that you speak any Chinese at all.",
			say: L("你的汉语不错啊。", "Nǐ de Hànyǔ búcuò a.", "Your Chinese isn't bad."),
			options: [
				say("thanks", L("谢谢！", "Xièxie!", "Thanks!"), "neutral", "Accepting graciously is common among younger people and with foreigners."),
				say("modest", L("哪里哪里，我只会一点儿。", "Nǎlǐ nǎlǐ, wǒ zhǐ huì yìdiǎnr.", "Not at all, I only know a little."), "polite", "Understand it when you hear it, but most younger speakers now find 哪里哪里 old-fashioned. 还好 or 过奖了 is the current modest reply.", { grammar: ["只 + 会", "只 'only' goes before the verb: 我只会一点儿 'I can only (do) a little'."] }),
				say("fine", L("还好，谢谢。", "Hái hǎo, xièxie.", "Still okay, thanks."), "neutral", "还好 is the everyday modest answer: not amazing, not bad. It deflects without sounding old-fashioned."),
				say("over", L("过奖了。", "Guòjiǎng le.", "You flatter me."), "polite", "A warm, slightly formal deflection that still sounds current. Use it when someone praises your Chinese."),
				say("student", L("还不太好，我刚学。", "Hái bú tài hǎo, wǒ gāng xué.", "Not very good yet; I just started."), "casual", "Honest and humble at once. 刚 + verb = 'just … recently'."),
			],
			avoid: [
				no("agree", "wrong-register", L("对，我的汉语很好。", "Duì, wǒ de Hànyǔ hěn hǎo.", "Yes, my Chinese is very good."), "Agreeing with a compliment sounds boastful. Deflect or thank.", { heard: "He laughs a little. 'Ha, confident!'", instead: "modest" }),
				no("bad", "word-choice", L("我的汉语不好，不好。", "Wǒ de Hànyǔ bù hǎo, bù hǎo.", "My Chinese is bad, bad."), "Modest is good; self-flagellation just makes him argue. Say you are still learning.", { heard: "'No, no, it's good!' He keeps insisting.", instead: "student" }),
			],
			hear: [
				hear("r1", 7, L("到了。一共六十八块。", "Dào le. Yígòng liùshí bā kuài.", "We're here. Sixty-eight yuan altogether."), "arrive.fare", { note: "到了 = 'we've arrived'. The fare is a meter total, not an offer." }),
				fast("r2", 2, L("到了到了，一共六十八。", "Dào le dào le, yígòng liùshí bā.", "Here we are, sixty-eight in all."), L("到了。一共六十八块。", "Dào le. Yígòng liùshí bā kuài.", "We're here. Sixty-eight yuan altogether."), "arrive.fare"),
				huh("r3", 1, L("什么？你说什么？", "Shénme? Nǐ shuō shénme?", "What? What did you say?"), { note: "Over engine noise, a short answer like 谢谢 carries best." }),
			],
		}),
		step({
			id: "arrive.fare", leg: "Taxi", title: "Paying the driver", who: "Taxi driver",
			scene: "The car stops outside the hotel. The meter says 68.",
			say: L("到了。一共六十八块。", "Dào le. Yígòng liùshí bā kuài.", "We're here. Sixty-eight yuan altogether."),
			options: [
				say("cash", L("好，给你一百块。", "Hǎo, gěi nǐ yì bǎi kuài.", "OK, here's a hundred."), "casual", "Hand over a note and let him make change. 一百 yìbǎi: 一 before a 3rd tone is yì."),
				say("phone", L("可以用手机付钱吗？", "Kěyǐ yòng shǒujī fù qián ma?", "Can I pay with my phone?"), "neutral", "Most drivers take phone payment now. 用 + thing = 'use': 用手机, with your phone.", { grammar: ["用 + tool + verb", "用 comes before the verb to show how: 用手机付钱 'pay using the phone'."] }),
				say("receipt", L("请给我一张发票。", "Qǐng gěi wǒ yì zhāng fāpiào.", "Please give me a receipt."), "polite", "Ask for 发票 if you need a receipt. Another 张 noun: it is a flat piece of paper."),
			],
			avoid: [
				no("expensive", "wrong-register", L("太贵了！", "Tài guì le!", "Too expensive!"), "Taxi fares are metered, not negotiated. Saying this accuses him of overcharging.", { heard: "'The meter says so.' He taps the display.", instead: "cash" }),
				no("have", "literal", L("我有一百块。", "Wǒ yǒu yì bǎi kuài.", "I have a hundred."), "A statement of fact, not a payment. Say 给你一百块 and hand it over.", { heard: "He looks at the note, then at you.", instead: "cash" }),
			],
			hear: [
				hear("cash", 8, L("找你三十二块。再见！", "Zhǎo nǐ sānshí'èr kuài. Zàijiàn!", "Here's thirty-two change. Bye!"), "arrive.checkin", { weightFor: { phone: 0, receipt: 0 }, note: "Change counted, bag out of the boot. Check-in is next." }),
				hear("phone", 8, L("可以，扫这个码。好了，再见！", "Kěyǐ, sǎo zhège mǎ. Hǎo le, zàijiàn!", "Sure, scan this code. Done, bye!"), "arrive.checkin", { weightFor: { cash: 0, receipt: 0 }, note: "A quick scan and you're done. Check-in is next." }),
				hear("receipt", 8, L("好，给你发票。再见！", "Hǎo, gěi nǐ fāpiào. Zàijiàn!", "OK, here's your receipt. Bye!"), "arrive.checkin", { weightFor: { cash: 0, phone: 0 }, note: "Receipt in hand. Check-in is next." }),
				huh("r4", 1, L("什么？", "Shénme?", "What?"), { note: "He did not catch that. Hold up a note while you repeat it." }),
			],
		}),
		step({
			id: "arrive.checkin", leg: "Hotel", title: "Checking in", who: "Front desk",
			scene: "The lobby is quiet. A receptionist is already smiling at you.",
			say: L("你好，欢迎！有预订吗？", "Nǐ hǎo, huānyíng! Yǒu yùdìng ma?", "Hello, welcome! Do you have a reservation?"),
			options: [
				say("name", L("有，我叫大卫。", "Yǒu, wǒ jiào Dàwèi.", "Yes, my name is David."), "neutral", "有 answers the 有……吗 question directly. Swap in your own name; spell it if she struggles.", { grammar: ["Answering 有……吗", "Answer with the verb itself: 有 (yes, have) or 没有 (no, don't have). 是的, 对 and 嗯 exist, but a question built on a verb is answered with that verb."], swap: ["name"] }),
				say("online", L("我在网上订了一个房间。", "Wǒ zài wǎngshàng dìng le yí gè fángjiān.", "I booked a room online."), "neutral", "了 after 订 marks that the booking is done.", { grammar: ["Verb + 了", "了 right after a verb marks a completed action: 订了 'booked (done)'. Used for single events in the past."] }),
				say("no", L("没有预订。有房间吗？", "Méiyǒu yùdìng. Yǒu fángjiān ma?", "No reservation. Do you have a room?"), "casual", "Plain and honest. Expect questions about nights and price."),
				say("checkin", L("请问，可以办入住吗？", "Qǐngwèn, kěyǐ bàn rùzhù ma?", "Excuse me, may I check in?"), "polite", "办入住 'handle check-in' is the formal hotel phrase. 请问 opens a polite question."),
			],
			avoid: [
				no("have", "literal", L("我有一个房间。", "Wǒ yǒu yí gè fángjiān.", "I have a room."), "It says you own one. To say you booked it, use 订了.", { heard: "'Which room, sir?' She looks puzzled.", instead: "online" }),
				no("live", "word-choice", L("我要住在这儿。", "Wǒ yào zhù zài zhèr.", "I want to live here."), "Understood, but it reads like 'I want to live here permanently'. Use 订了 or 办入住.", { heard: "A polite laugh. 'Of course. Do you have a booking?'", instead: "checkin" }),
				no("demand", "rude", L("我要房间！", "Wǒ yào fángjiān!", "I want a room!"), "A bare demand with an exclamation mark.", { heard: "Her smile fades slightly.", instead: "no" }),
			],
			hear: [
				hear("r1", 7, L("好的，请给我你的护照。你住八楼。还有别的问题吗？", "Hǎo de, qǐng gěi wǒ nǐ de hùzhào. Nǐ zhù bā lóu. Hái yǒu bié de wèntí ma?", "OK, your passport please. You're on the eighth floor. Any other questions?"), "arrive.room"),
				fast("r2", 2, L("好的，护照给我。八楼。还有问题吗？", "Hǎo de, hùzhào gěi wǒ. Bā lóu. Hái yǒu wèntí ma?", "OK, passport. Eighth floor. Any questions?"), L("好的，请给我你的护照。你住八楼。还有别的问题吗？", "Hǎo de, qǐng gěi wǒ nǐ de hùzhào. Nǐ zhù bā lóu. Hái yǒu bié de wèntí ma?", "OK, your passport please. You're on the eighth floor. Any other questions?"), "arrive.room"),
				huh("r3", 1, L("对不起，你说什么？", "Duìbuqǐ, nǐ shuō shénme?", "Sorry, what did you say?"), { note: "The staff may have mis-heard your name. Say it slowly or show the booking on your phone." }),
			],
		}),
		step({
			id: "arrive.room", leg: "Hotel", title: "Any questions?", who: "Front desk",
			scene: "She hands back your passport and a key card.",
			say: L("你住八楼。还有别的问题吗？", "Nǐ zhù bā lóu. Hái yǒu bié de wèntí ma?", "You're on the eighth floor. Any other questions?"),
			options: [
				say("breakfast", L("早饭几点？", "Zǎofàn jǐ diǎn?", "What time is breakfast?"), "casual", "Short question with 几点 (what time). Time words go before the verb or, as here, stand alone.", { grammar: ["几点", "几 + 点 asks 'what time': 几点吃饭? Answers use 点 as well: 七点."] }),
				say("net", L("房间里有网吗？", "Fángjiān lǐ yǒu wǎng ma?", "Is there internet in the room?"), "neutral", "房间里 'in the room'; 网 'net'. People say wifi too, but 有网吗 always works."),
				say("lift", L("请问，电梯在哪儿？", "Qǐngwèn, diàntī zài nǎr?", "Excuse me, where is the lift?"), "polite", "A + 在 + place; the question word 哪儿 stays where the answer would go.", { grammar: ["在 + 哪儿", "Location questions: thing + 在 + 哪儿? The answer replaces 哪儿: 电梯在那儿."] }),
				say("done", L("没有了，谢谢。", "Méiyǒu le, xièxie.", "No, thank you."), "neutral", "没有了 'there are none now' closes the topic. Always follow with 谢谢."),
			],
			avoid: [
				no("what", "grammar", L("早饭什么时候？", "Zǎofàn shénme shíhou?", "Breakfast when?"), "Grammatical, but 几点 is the natural way to ask for a clock time.", { instead: "breakfast" }),
				no("yes", "literal", L("是的，我有问题。", "Shì de, wǒ yǒu wèntí.", "Yes, I have a problem."), "有问题 means 'there is a problem', not 'I have a question'. For a question, ask it, or say 请问.", { heard: "'A problem? What's wrong?' She looks concerned.", instead: "lift" }),
			],
			hear: [
				finish("breakfast", 8, L("早饭七点到十点，在一楼。", "Zǎofàn qī diǎn dào shí diǎn, zài yī lóu.", "Breakfast is seven to ten, on the first floor."), { title: "Checked in", text: "Key card, room 8, and breakfast sorted. You made it from the gate to the bed without a word of English.", outcome: "great", nextChain: "food" }, { weightFor: { net: 0, lift: 0, done: 0 } }),
				finish("net", 8, L("有。密码在卡上。", "Yǒu. Mìmǎ zài kǎ shàng.", "Yes. The password is on the card."), { title: "Checked in", text: "Online and in your room. Time to find dinner.", outcome: "great", nextChain: "food" }, { weightFor: { breakfast: 0, lift: 0, done: 0 } }),
				finish("lift", 8, L("在那儿，往右。", "Zài nàr, wǎng yòu.", "Over there, to the right."), { title: "Checked in", text: "Lift found, key in hand. Time to find dinner.", outcome: "great", nextChain: "food" }, { weightFor: { breakfast: 0, net: 0, done: 0 } }),
				finish("done", 8, L("好，祝你住得愉快！", "Hǎo, zhù nǐ zhù de yúkuài!", "OK, enjoy your stay!"), { title: "Checked in", text: "Short and sweet. Time to find dinner.", outcome: "ok", nextChain: "food" }, { weightFor: { breakfast: 0, net: 0, lift: 0 } }),
				huh("r5", 1, L("对不起，请再说一遍。", "Duìbuqǐ, qǐng zài shuō yí biàn.", "Sorry, please say that again."), { note: "She asks you to repeat. Slow down and keep the sentence short." }),
			],
		}),
	],
};
