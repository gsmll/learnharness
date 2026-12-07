import { L, fast, finish, hear, huh, more, no, say, step, twist } from "../dsl.ts";
import type { Chain } from "../types.ts";

const LI = "Li Na";

export const friend: Chain = {
	id: "friend", title: "Meeting someone new", level: 1, after: "market",
	blurb: "A language-exchange evening: names, where you are from, what you do, what you love, and a reason to meet again.",
	start: "friend.meet", legs: ["Names", "Where you're from", "Work and study", "Hobbies"],
	steps: [
		step({
			id: "friend.meet", leg: "Names", title: "Two cups of tea", who: LI,
			scene: "A hostel common room, language-exchange night. A woman sets two cups of tea on the table and sits down opposite you.",
			say: L("你好！我叫李娜。你叫什么名字？", "Nǐ hǎo! Wǒ jiào Lǐ Nà. Nǐ jiào shénme míngzi?", "Hi! I'm Li Na. What's your name?"),
			options: [
				say("name", L("我叫大卫。", "Wǒ jiào Dàwèi.", "I'm David."), "neutral", "叫 is the verb for names. 我是大卫 also works, but 叫 is what people use when introducing themselves.", { grammar: ["叫 for names", "叫 + name introduces or asks a name: 我叫大卫, 你叫什么名字? Do not insert 是: 我叫是大卫 is wrong."] }),
				say("polite", L("你好，李娜。我叫大卫，很高兴认识你。", "Nǐ hǎo, Lǐ Nà. Wǒ jiào Dàwèi, hěn gāoxìng rènshi nǐ.", "Hi, Li Na. I'm David; nice to meet you."), "polite", "The full, warm introduction. 很高兴认识你 is the standard 'nice to meet you'."),
				say("return", L("我叫大卫，你呢？", "Wǒ jiào Dàwèi, nǐ ne?", "I'm David. And you?"), "casual", "Answering and bouncing the question back with 你呢 keeps the exchange going.", { grammar: ["你呢 + 3-3 grouping", "你呢 asks the same question again for that person. In 我很好，你呢 the rhythm groups 我 + 很好, so 很好 is said hén hǎo (3-3 sandhi), and in careful speech 我很 hǎo is also heard. Fixed greetings sandhi the whole pair: 你好 → ní hǎo."] }),
				say("ask", L("我叫大卫。你也是学生吗？", "Wǒ jiào Dàwèi. Nǐ yě shì xuésheng ma?", "I'm David. Are you a student too?"), "neutral", "A natural follow-up. 也 'also' links your answer to the new question."),
			],
			avoid: [
				no("order", "grammar", L("我的名字大卫。", "Wǒ de míngzi Dàwèi.", "My name David."), "Chinese needs a verb: 我的名字是大卫, or simply 我叫大卫. Dropping 是 is the classic beginner slip.", { heard: "She smiles and fills in: 你的名字是大卫。", instead: "name" }),
				no("howareyou", "wrong-register", L("你好吗？", "Nǐ hǎo ma?", "How are you?"), "你好吗 is for someone you already know and have not seen for a while. At a first meeting it sounds like a textbook.", { heard: "She pauses, then says 我很好，谢谢.", instead: "polite" }),
			],
			hear: [
				hear("r1", 6, L("大卫，你好！你是哪国人？", "Dàwèi, nǐ hǎo! Nǐ shì nǎ guó rén?", "David, hi! What country are you from?"), "friend.origin"),
				more("r2", 2, L("很高兴认识你！你从哪儿来？", "Hěn gāoxìng rènshi nǐ! Nǐ cóng nǎr lái?", "Nice to meet you too! Where are you from?"), "friend.origin", { note: "从 + place + 来 asks origin with a verb of motion, not 是." }),
				fast("r3", 2, L("大卫！好名字。你哪国人？", "Dàwèi! Hǎo míngzi. Nǐ nǎ guó rén?", "David! Nice name. What country are you from?"), L("大卫，你好！你是哪国人？", "Dàwèi, nǐ hǎo! Nǐ shì nǎ guó rén?", "David, hi! What country are you from?"), "friend.origin", { note: "你哪国人 drops both 是 and 人's classifier; very spoken, still polite among young people." }),
				huh("r4", 1, L("什么？你叫什么？", "Shénme? Nǐ jiào shénme?", "Sorry? What's your name?"), { note: "Your name may be unfamiliar. Say it slowly, then spell it in pinyin." }),
			],
		}),
		step({
			id: "friend.origin", leg: "Where you're from", title: "Where are you from?", who: LI,
			scene: "She wraps both hands around her teacup and leans in.",
			say: L("你是哪国人？从哪儿来？", "Nǐ shì nǎ guó rén? Cóng nǎr lái?", "What country are you from? Where have you come from?"),
			options: [
				say("us", L("我是美国人，从加州来。", "Wǒ shì Měiguó rén, cóng Jiāzhōu lái.", "I'm American, from California."), "neutral", "Country with 人, then the city or state with 从…来. Both halves answer her two questions.", { grammar: ["从 + place + 来", "从 marks the starting point: 从加州来 'come from California'. 我是美国人 answers the country question separately."] }),
				say("ca", L("我是加拿大人，从多伦多来。", "Wǒ shì Jiānádà rén, cóng Duōlúnduō lái.", "I'm Canadian, from Toronto."), "neutral", "Same frame, different place. Swap in your own city.", { swap: ["country", "place"] }),
				say("uk", L("我是英国人，从伦敦来。", "Wǒ shì Yīngguó rén, cóng Lúndūn lái.", "I'm British, from London."), "neutral", "Britain is 英国 in everyday Chinese; 联合王国 exists but nobody says it."),
				say("live", L("我现在住在北京。", "Wǒ xiànzài zhù zài Běijīng.", "I live in Beijing now."), "neutral", "Does not name a country, but redirects to where you are now, which is often the more interesting answer.", { grammar: ["住在 + place", "住 'live' takes 在 + place: 住在北京. 在 is not optional here."] }),
			],
			avoid: [
				no("no-ren", "grammar", L("我是美国。", "Wǒ shì Měiguó.", "I am America."), "A country is not a person. Add 人: 我是美国人. Without it you have said you are the country itself.", { heard: "She laughs: 美国人！", instead: "us" }),
				no("cong", "grammar", L("我从美国。", "Wǒ cóng Měiguó.", "I from America."), "从 needs a verb of motion after the place: 从美国来, 从美国飞过来. Alone it is a fragment.", { heard: "She waits for the rest of the sentence, then guesses 来.", instead: "us" }),
			],
			hear: [
				hear("r1", 6, L("哦，美国！你来北京做什么？", "Ō, Měiguó! Nǐ lái Běijīng zuò shénme?", "Oh, America! What are you doing in Beijing?"), "friend.work"),
				more("r2", 2, L("加州好地方！你做什么工作？", "Jiāzhōu hǎo dìfang! Nǐ zuò shénme gōngzuò?", "California is a nice place! What do you do?"), "friend.work"),
				twist("r3", 1, L("美国很远吧？坐飞机多长时间？", "Měiguó hěn yuǎn ba? Zuò fēijī duō cháng shíjiān?", "America is far, isn't it? How long is the flight?"), "friend.work", { note: "A normal detour. Answer with a number of hours: 十几个小时 (more than ten). Then she will ask about work." }),
				huh("r4", 1, L("哪儿？你说慢一点儿。", "Nǎr? Nǐ shuō màn yìdiǎnr.", "Where? Speak a bit slower."), { note: "Place names are hard. Say the country first, slowly: Měi-guó." }),
			],
		}),
		step({
			id: "friend.work", leg: "Work and study", title: "What do you do?", who: LI,
			scene: "She asks the question every new acquaintance asks in China.",
			say: L("你做什么工作？", "Nǐ zuò shénme gōngzuò?", "What work do you do?"),
			options: [
				say("software", L("我是程序员，做手机软件。", "Wǒ shì chéngxùyuán, zuò shǒujī ruǎnjiàn.", "I'm a programmer; I make mobile software."), "neutral", "Name the job, then the thing you make. 做 + product is 'work on/make'.", { grammar: ["职业 as a noun", "Put 是 before a job noun: 我是程序员, 我是老师. Add 做 + object for what the job actually involves."] }),
				say("design", L("我是设计师。", "Wǒ shì shèjìshī.", "I'm a designer."), "neutral", "Short and complete. Add 做平面设计 (graphic design) if she asks what kind."),
				say("student", L("我是学生，在学汉语。", "Wǒ shì xuésheng, zài xué Hànyǔ.", "I'm a student, studying Chinese."), "neutral", "在 + verb says what you are doing these days, not where you are.", { grammar: ["在 + verb", "在 before a verb marks an ongoing activity: 在学汉语 'am studying Chinese'. 在学校 would mean 'at school'."] }),
				say("teacher", L("我是英语老师。", "Wǒ shì Yīngyǔ lǎoshī.", "I'm an English teacher."), "neutral", "Job nouns are simple: language + 老师."),
			],
			avoid: [
				no("work", "grammar", L("我工作程序员。", "Wǒ gōngzuò chéngxùyuán.", "I work programmer."), "You cannot put a job noun straight after 工作. Say 我是程序员 or 我做程序员.", { heard: "She nods, mentally correcting it.", instead: "software" }),
				no("jobword", "grammar", L("我是程序员工作。", "Wǒ shì chéngxùyuán gōngzuò.", "I am programmer job."), "A job title and 工作 cannot be glued together after 是. Say 我是程序员, or 我做程序员工作.", { heard: "She repeats it correctly: 我是程序员。", instead: "software" }),
			],
			hear: [
				hear("r1", 6, L("程序员！很厉害。你学汉语多长时间了？", "Chéngxùyuán! Hěn lìhai. Nǐ xué Hànyǔ duō cháng shíjiān le?", "A programmer! Impressive. How long have you been studying Chinese?"), "friend.study"),
				more("r2", 2, L("哦，设计师。那你周末做什么？", "Ō, shèjìshī. Nà nǐ zhōumò zuò shénme?", "Oh, a designer. So what do you do at weekends?"), "friend.hobby", { note: "那 'in that case' pivots the conversation. 周末 does not need 在." }),
				fast("r3", 2, L("程序员啊，好工作。汉语学多久了？", "Chéngxùyuán a, hǎo gōngzuò. Hànyǔ xué duōjiǔ le?", "A programmer, good job. How long have you studied Chinese?"), L("程序员！很厉害。你学汉语多长时间了？", "Chéngxùyuán! Hěn lìhai. Nǐ xué Hànyǔ duō cháng shíjiān le?", "A programmer! Impressive. How long have you been studying Chinese?"), "friend.study", { note: "多久 and 多长时间 both mean 'how long'. 学多久了 is the shorter spoken form." }),
				huh("r4", 1, L("什么工作？", "Shénme gōngzuò?", "What job?"), { note: "Say the job word alone: chéng-xù-yuán." }),
			],
		}),
		step({
			id: "friend.study", leg: "Work and study", title: "How long have you studied?", who: LI,
			scene: "She switches to Chinese a little more deliberately, giving you room.",
			say: L("你学汉语多长时间了？", "Nǐ xué Hànyǔ duō cháng shíjiān le?", "How long have you been studying Chinese?"),
			options: [
				say("half", L("学了半年了。", "Xué le bàn nián le.", "I've been studying for half a year."), "neutral", "Verb + 了 + duration + 了: the first 了 marks the action, the final 了 says it still continues.", { grammar: ["Verb + 了 + duration", "学了半年 means 'studied for half a year'. Add 了 at the end (学了半年了) to say you still are."] }),
				say("school", L("我在大学学了两年汉语。", "Wǒ zài dàxué xué le liǎng nián Hànyǔ.", "I studied Chinese at university for two years."), "neutral", "Place phrase before the verb, duration after it. 两, not 二, before 年.", { grammar: ["Place + verb + duration", "Chinese order: subject, place, verb, duration, object: 我在大学学了两年汉语."] }),
				say("self", L("我自学的，学了三个月。", "Wǒ zìxué de, xué le sān gè yuè.", "I taught myself; three months."), "casual", "是…的 is implied: 我(是)自学的 explains how. Months take 个."),
				say("beginner", L("刚开始，只会说一点儿。", "Gāng kāishǐ, zhǐ huì shuō yìdiǎnr.", "I've just started; I can only say a little."), "casual", "Honest and disarming. 只会 = 'can only'.", { grammar: ["只 + 会 + verb", "只 limits what follows: 只会说一点儿 'can only speak a little'. 一点儿 is the object, not a measure of effort."] }),
			],
			avoid: [
				no("le", "grammar", L("我学汉语半年。", "Wǒ xué Hànyǔ bàn nián.", "I study Chinese half a year."), "Without 了 this reads like a habit, not a duration up to now. Say 我学了半年汉语, or 我学汉语学了半年.", { heard: "She understands, but repeats it with 了.", instead: "half" }),
				no("good", "word-choice", L("我学汉语很好。", "Wǒ xué Hànyǔ hěn hǎo.", "I study Chinese very well."), "汉语 is not the thing that is good here. Say 我汉语学得很好, or simply 我学得很快.", { heard: "She tilts her head, then asks 学了多久?", instead: "beginner" }),
			],
			hear: [
				hear("r1", 6, L("半年就说这么好！你周末喜欢做什么？", "Bàn nián jiù shuō zhème hǎo! Nǐ zhōumò xǐhuan zuò shénme?", "Half a year and you speak this well! What do you like doing at weekends?"), "friend.hobby"),
				fast("r2", 2, L("才半年？不错啊！周末干什么？", "Cái bàn nián? Búcuò a! Zhōumò gàn shénme?", "Only half a year? Not bad! What do you do at weekends?"), L("才半年？说得不错！周末喜欢做什么？", "Cái bàn nián? Shuō de búcuò! Zhōumò xǐhuan zuò shénme?", "Only half a year? You speak well! What do you like doing at weekends?"), "friend.hobby", { note: "才 'only' before the time makes it sound short. 干什么 is the spoken 做什么." }),
				more("r3", 2, L("你学得很快。周末喜欢什么？", "Nǐ xué de hěn kuài. Zhōumò xǐhuan shénme?", "You learn fast. What do you like at weekends?"), "friend.hobby"),
				huh("r4", 1, L("多长时间？", "Duō cháng shíjiān?", "How long?"), { note: "She only missed the number. Hold up fingers and say 半年." }),
			],
		}),
		step({
			id: "friend.hobby", leg: "Hobbies", title: "What you love", who: LI,
			scene: "The tea has gone cold. Neither of you has looked at your phone.",
			say: L("周末你喜欢做什么？", "Zhōumò nǐ xǐhuan zuò shénme?", "What do you like doing at weekends?"),
			options: [
				say("bjj", L("我喜欢练巴西柔术。", "Wǒ xǐhuan liàn Bāxī róushù.", "I like practising Brazilian jiu-jitsu."), "neutral", "练 is the verb for practising a skill or sport. 巴西柔术 = Brazilian jiu-jitsu.", { grammar: ["练 + skill", "练 is 'to practise' a physical skill: 练柔术, 练发音, 练字. 学 is the broader 'learn'."] }),
				say("gym", L("我去健身房，也喜欢爬山。", "Wǒ qù jiànshēnfáng, yě xǐhuan páshān.", "I go to the gym, and I also like hiking."), "neutral", "去 + place for the gym; 爬山 is the standard word for hiking."),
				say("music", L("我喜欢听音乐、看书。", "Wǒ xǐhuan tīng yīnyuè, kàn shū.", "I like listening to music and reading."), "neutral", "Two verbs, one 喜欢. The comma lists them; 和 is optional in speech."),
				say("return", L("你呢？你喜欢做什么？", "Nǐ ne? Nǐ xǐhuan zuò shénme?", "And you? What do you like doing?"), "casual", "Bounce the question back. 你呢 can stand alone before the full question.", { grammar: ["你呢", "你呢 replaces the whole previous question for a new subject. A full version is 你喜欢做什么?"] }),
			],
			avoid: [
				no("order", "grammar", L("我喜欢巴西柔术练。", "Wǒ xǐhuan Bāxī róushù liàn.", "I like Brazilian jiu-jitsu practise."), "The verb goes before its object: 练巴西柔术. Chinese does not put the verb at the end.", { heard: "She parses it, then repeats it correctly.", instead: "bjj" }),
				no("gymbuilding", "word-choice", L("我很喜欢健身房。", "Wǒ hěn xǐhuan jiànshēnfáng.", "I really like the gym."), "You like going to the gym, not the building. Say 我很喜欢去健身房.", { heard: "She laughs: 健身房？", instead: "gym" }),
			],
			hear: [
				hear("r1", 5, L("柔术！我也运动，但没练过柔术。", "Róushù! Wǒ yě yùndòng, dàn méi liàn guo róushù.", "Jiu-jitsu! I exercise too, but I've never practised jiu-jitsu."), "friend.invite", { note: "没 + verb + 过 = 'have never done it'. A good opening to explain your sport." }),
				more("r2", 3, L("健身房好啊。我也喜欢爬山。下次一起去？", "Jiànshēnfáng hǎo a. Wǒ yě xǐhuan páshān. Xià cì yìqǐ qù?", "The gym is great. I like hiking too. Shall we go together next time?"), "friend.invite"),
				twist("r3", 2, L("柔术？是打架吗？", "Róushù? Shì dǎjià ma?", "Jiu-jitsu? Is that fighting?"), "friend.invite", { note: "A common reaction. 是运动，不是打架 ('it's a sport, not a fight') is a useful sentence to have ready." }),
				huh("r4", 1, L("什么运动？", "Shénme yùndòng?", "What sport?"), { note: "Say it slowly: Bā-xī róu-shù. Or show a photo." }),
			],
		}),
		step({
			id: "friend.invite", leg: "Hobbies", title: "One more reason to meet", who: LI,
			scene: "She picks up her phone and holds it ready.",
			say: L("我们加个微信吧？以后一起喝咖啡。", "Wǒmen jiā ge Wēixìn ba? Yǐhòu yìqǐ hē kāfēi.", "Let's add each other on WeChat? We can get coffee sometime."),
			options: [
				say("yes", L("好啊，我扫你。", "Hǎo a, wǒ sǎo nǐ.", "Sure, I'll scan you."), "casual", "扫码 is the normal way to exchange contacts. 好啊 is an enthusiastic yes.", { grammar: ["Verb + 吧", "吧 turns a suggestion into 'let's': 我们加个微信吧. The speaker includes themselves, so 我们 is natural."] }),
				say("qr", L("好，你扫我。", "Hǎo, nǐ sǎo wǒ.", "OK, you scan me."), "casual", "Who scans whom is a one-word swap: 我扫你 / 你扫我."),
				say("later", L("这周不行，下周可以吗？", "Zhè zhōu bù xíng, xià zhōu kěyǐ ma?", "This week doesn't work; how about next week?"), "polite", "行 = 'works'. Refusing the time, not the person, is the polite move."),
				say("decline", L("不好意思，我不太用微信。", "Bù hǎoyìsi, wǒ bú tài yòng Wēixìn.", "Sorry, I don't really use WeChat."), "polite", "不好意思 softens a refusal. 不太 + verb = 'not really'.", { grammar: ["不太 + verb", "不太 softens a negative: 不太用 'don't really use', 不太会 'not very good at'. It is gentler than 不用 or 不会."] }),
			],
			avoid: [
				no("phone", "word-choice", L("我的微信是电话。", "Wǒ de Wēixìn shì diànhuà.", "My WeChat is telephone."), "A phone number and a WeChat account are different things. Say 我的手机号是… or 我们扫码吧.", { heard: "She frowns at the sentence, then offers her QR code anyway.", instead: "qr" }),
				no("ma", "grammar", L("我们加微信吗？", "Wǒmen jiā Wēixìn ma?", "Do we add WeChat?"), "吗 makes it a factual question, as if you are unsure whether the act is happening. An offer takes 吧.", { heard: "She hesitates: 可以啊…", instead: "yes" }),
			],
			hear: [
				finish("r1", 7, L("好，我扫你。下次见！", "Hǎo, wǒ sǎo nǐ. Xià cì jiàn!", "OK, I'll scan you. See you next time!"), { title: "A new friend", text: "One QR code later, you have a language partner and a standing coffee invitation. You introduced yourself, explained your work and your sport, and made a plan — all in Chinese.", outcome: "great", nextChain: "health" }),
				finish("r2", 2, L("好，扫这个码。下次一起喝咖啡！", "Hǎo, sǎo zhège mǎ. Xià cì yìqǐ hē kāfēi!", "OK, scan this code. Coffee next time!"), { title: "A new friend", text: "The code scans, the contact saves, and the invitation stands. A conversation that started with two cups of tea ends with a plan.", outcome: "great", nextChain: "health" }, { slow: L("好，你扫这个码。下次一起喝咖啡！", "Hǎo, nǐ sǎo zhège mǎ. Xià cì yìqǐ hē kāfēi!", "OK, scan this code. Coffee together next time!") }),
				finish("r3", 2, L("没问题。那下周见！", "Méi wèntí. Nà xià zhōu jiàn!", "No problem. See you next week, then!"), { title: "A new friend", text: "You keep the evening, postpone the coffee, and leave with a contact. Politeness preserved, plan intact.", outcome: "ok", nextChain: "health" }),
				huh("r4", 1, L("微信？你有微信吗？", "Wēixìn? Nǐ yǒu Wēixìn ma?", "WeChat? Do you have WeChat?"), { note: "Show the app on your phone and say 有." }),
			],
		}),
	],
};
