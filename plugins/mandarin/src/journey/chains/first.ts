import { L, fast, finish, hear, huh, more, no, say, step, twist } from "../dsl.ts";
import type { Chain } from "../types.ts";

const LI = "Li Na";

/** Days 1–3: six turns made almost entirely of the first starter chunks. This is the first door, before the
 * airport: greet, give your name, say where you are from, thank, apologise, say goodbye. */
export const first: Chain = {
	id: "first", title: "First day, first words", level: 1,
	blurb: "A classmate says hello, hands you tea and walks you to class. Six short turns, about twenty words.",
	start: "first.hello", legs: ["Meeting", "Tea", "Class"],
	steps: [
		step({
			id: "first.hello", leg: "Meeting", title: "Someone says hello", who: LI,
			scene: "Your first morning on campus. A classmate stops, smiles and says hello.",
			say: L("你好！我叫李娜。你叫什么名字？", "Nǐ hǎo! Wǒ jiào Lǐ Nà. Nǐ jiào shénme míngzi?", "Hello! I'm Li Na. What's your name?"),
			options: [
				say("name", L("你好！我叫大卫。", "Nǐ hǎo! Wǒ jiào Dàwèi.", "Hello! I'm David."), "neutral", "The shortest complete answer: greeting, 叫, your name.", { grammar: ["叫 + name", "叫 (jiào) is 'to be called'. 我叫大卫 = 'I am called David'; no 是 is needed."], swap: ["name"] }),
				say("andyou", L("你好，我叫大卫，你呢？", "Nǐ hǎo, wǒ jiào Dàwèi, nǐ ne?", "Hello, I'm David. And you?"), "casual", "Answer, then bounce the question back. 你呢 does the work of the whole question.", { grammar: ["你呢", "呢 after a pronoun means 'and you?'. It replaces the question you were just asked."] }),
				say("slow", L("我，我叫大卫。", "Wǒ, wǒ jiào Dàwèi.", "I—I'm David."), "neutral", "A small hesitation is normal. The line is still complete and polite."),
			],
			avoid: [
				no("howareyou", "wrong-register", L("你好吗？", "Nǐ hǎo ma?", "How are you?"), "你好吗 is for someone you already know and have not seen for a while. At a first meeting, just greet and give your name.", { heard: "She smiles politely and waits for your name.", instead: "name" }),
				no("bare", "grammar", L("我大卫。", "Wǒ Dàwèi.", "I David."), "Chinese needs a verb here: 我叫大卫. Without 叫, the sentence is just two nouns.", { heard: "'You… David?' She works it out, but it sounds broken.", instead: "name" }),
			],
			hear: [
				hear("r1", 6, L("很高兴认识你。", "Hěn gāoxìng rènshi nǐ.", "Nice to meet you."), "first.from"),
				more("r2", 2, L("大卫，你是哪国人？", "Dàwèi, nǐ shì nǎ guó rén?", "David, what country are you from?"), "first.from"),
				huh("r3", 1, L("什么？你叫什么？", "Shénme? Nǐ jiào shénme?", "Sorry? What are you called?"), { note: "Say your name again, slowly, and point to yourself." }),
			],
		}),
		step({
			id: "first.from", leg: "Meeting", title: "Where are you from?", who: LI,
			scene: "She waits for your answer, then leads you toward the tea table.",
			say: L("你是哪国人？", "Nǐ shì nǎ guó rén?", "What country are you from?"),
			options: [
				say("usa", L("我是美国人。", "Wǒ shì Měiguó rén.", "I'm American."), "neutral", "Country + 人. This is the pattern for every nationality.", { grammar: ["是 + country + 人", "是 links you to the noun: 我是美国人. 人 is the person suffix: 美国 + 人."], swap: ["country"] }),
				say("china", L("我是中国人。", "Wǒ shì Zhōngguó rén.", "I'm Chinese."), "neutral", "The same pattern with 中国. Only say it if it is true.", { swap: ["country"] }),
				say("student", L("我是学生。", "Wǒ shì xuésheng.", "I'm a student."), "neutral", "You can answer with who you are instead of a country. The question was 哪国人, so expect a follow-up."),
			],
			avoid: [
				no("missing", "grammar", L("我是美国。", "Wǒ shì Měiguó.", "I am America."), "美国 is the country; you are a person. Add 人: 我是美国人.", { heard: "'You are America?' She laughs.", instead: "usa" }),
				no("double", "grammar", L("我是美国人人。", "Wǒ shì Měiguó rén rén.", "I'm American person person."), "One 人 is enough. 美国人 already means 'American person'.", { heard: "She hears the stutter but understands.", instead: "usa" }),
			],
			hear: [
				hear("r1", 6, L("哦，美国人。中国很好。请喝茶。", "Ò, Měiguó rén. Zhōngguó hěn hǎo. Qǐng hē chá.", "Oh, American. China is great. Please have some tea."), "first.thanks"),
				fast("r2", 2, L("美国人啊，好。喝茶吗？", "Měiguó rén a, hǎo. Hē chá ma?", "American, huh. Tea?"), L("哦，美国人。请喝茶。", "Ò, Měiguó rén. Qǐng hē chá.", "Oh, American. Please have some tea."), "first.thanks"),
				huh("r3", 1, L("哪国人？", "Nǎ guó rén?", "Which country?"), { note: "Answer with the country, not the city: 我是美国人." }),
			],
		}),
		step({
			id: "first.thanks", leg: "Tea", title: "Tea", who: LI,
			scene: "She pours you a cup and slides it across the table.",
			say: L("请喝茶。", "Qǐng hē chá.", "Please have some tea."),
			options: [
				say("thanks", L("谢谢！", "Xièxie!", "Thanks!"), "casual", "Two syllables and a smile. This is what most people say."),
				say("like", L("谢谢你，我很喜欢喝茶。", "Xièxie nǐ, wǒ hěn xǐhuan hē chá.", "Thank you, I really like tea."), "polite", "Adds a reason and keeps the conversation going.", { grammar: ["很 + verb", "很 before a verb or adjective softens it: 很喜欢 = 'like it a lot', 很好 = 'very good'. 我很好 is usually wǒ hén hǎo, grouped 我 + 很好, not wó hěn hǎo; the fixed greeting 你好 is ní hǎo."] }),
				say("ok", L("好，谢谢。", "Hǎo, xièxie.", "OK, thank you."), "neutral", "Accept with 好, then thank. Short and natural."),
			],
			avoid: [
				no("welcome", "word-choice", L("不客气。", "Bú kèqi.", "You're welcome."), "不客气 answers thanks; it does not accept an offer. Say 谢谢, or 好，谢谢.", { heard: "'You're welcome?' She laughs. 'I gave you the tea!'", instead: "thanks" }),
				no("ma", "grammar", L("谢谢吗？", "Xièxie ma?", "Thank you?"), "谢谢 is not a yes/no question; 吗 does not attach to it. Say 谢谢.", { heard: "A puzzled pause.", instead: "thanks" }),
			],
			hear: [
				hear("r1", 7, L("不客气。啊，对不起！", "Bú kèqi. A, duìbuqǐ!", "You're welcome. Ah, sorry!"), "first.sorry", { note: "She bumps the table as she stands up. The scene moves to an apology." }),
				more("r2", 2, L("不客气。你的汉语很好。", "Bú kèqi. Nǐ de Hànyǔ hěn hǎo.", "You're welcome. Your Chinese is good."), "first.sorry"),
				huh("r3", 1, L("什么？", "Shénme?", "What?"), { note: "Say 谢谢 again, clearly." }),
			],
		}),
		step({
			id: "first.sorry", leg: "Tea", title: "An accidental bump", who: LI,
			scene: "She stands up too quickly and knocks your arm. Tea sloshes, but nothing breaks.",
			say: L("啊，对不起！", "A, duìbuqǐ!", "Ah, sorry!"),
			options: [
				say("fine", L("没关系。", "Méi guānxi.", "It's fine."), "casual", "The standard reply to an apology. Two words, no blame.", { grammar: ["没 + noun", "没 negates having or existing: 没关系 = 'there is no relationship/problem'. 没 alone is 'not have'; 不 negates verbs and adjectives."] }),
				say("nothing", L("没事。", "Méi shì.", "No harm done."), "casual", "Even shorter and very common. 事 is 'matter, thing'."),
				say("please", L("没关系，请。", "Méi guānxi, qǐng.", "It's fine, please go ahead."), "polite", "Dismisses it and invites her to continue. 请 softens the whole exchange."),
			],
			avoid: [
				no("welcome", "word-choice", L("不客气。", "Bú kèqi.", "You're welcome."), "An apology needs 没关系 or 没事, not 不客气 (which answers thanks).", { heard: "'You're welcome?' She looks confused, then smiles.", instead: "fine" }),
				no("you", "grammar", L("对不起你。", "Duìbuqǐ nǐ.", "Sorry you."), "对不起 already contains the person it is directed at implicitly. Add nothing, or say 对不起啊.", { heard: "She understands, but it sounds like a translation.", instead: "fine" }),
			],
			hear: [
				hear("r1", 6, L("没关系。你也是学生吗？", "Méi guānxi. Nǐ yě shì xuésheng ma?", "It's fine. Are you also a student?"), "first.student"),
				more("r2", 3, L("没事没事。你是学生吗？", "Méi shì méi shì. Nǐ shì xuésheng ma?", "No harm, no harm. Are you a student?"), "first.student"),
				huh("r3", 1, L("什么？", "Shénme?", "What?"), { note: "Say 没关系 again." }),
			],
		}),
		step({
			id: "first.student", leg: "Class", title: "Student or teacher?", who: LI,
			scene: "You walk toward the classroom together. She asks about your role here.",
			say: L("你也是学生吗？", "Nǐ yě shì xuésheng ma?", "Are you also a student?"),
			options: [
				say("yes", L("是，我是学生。", "Shì, wǒ shì xuésheng.", "Yes, I'm a student."), "neutral", "Answer with the verb 是 first, then the full sentence. Chinese has no separate word for 'yes' in this pattern.", { grammar: ["Answer with the verb", "For a 是……吗 question, answer 是 or 不是. For 有……吗, answer 有 or 没有. The verb is the yes."] }),
				say("teacher", L("我不是学生，我是老师。", "Wǒ bú shì xuésheng, wǒ shì lǎoshī.", "I'm not a student; I'm a teacher."), "neutral", "Negate with 不是, then give the true role. The contrast makes it clear.", { swap: ["name"] }),
				say("you", L("我是学生，你呢？", "Wǒ shì xuésheng, nǐ ne?", "I'm a student. And you?"), "casual", "Answer and turn the question back, the same 你呢 pattern as before."),
			],
			avoid: [
				no("bare", "grammar", L("我是。", "Wǒ shì.", "I am."), "太 short to land: 我是 needs something after it. Say 是，我是学生.", { heard: "'You are…?' She waits for the rest.", instead: "yes" }),
				no("order", "grammar", L("不是学生我。", "Bú shì xuésheng wǒ.", "Not student I."), "The subject comes first: 我不是学生. Chinese word order is subject–verb–object.", { heard: "She has to reorder it in her head.", instead: "teacher" }),
			],
			hear: [
				hear("r1", 7, L("我也是学生。明天见！", "Wǒ yě shì xuésheng. Míngtiān jiàn!", "I'm a student too. See you tomorrow!"), "first.bye"),
				fast("r2", 2, L("我也是。明天见！", "Wǒ yě shì. Míngtiān jiàn!", "Me too. See you tomorrow!"), L("我也是学生。明天见！", "Wǒ yě shì xuésheng. Míngtiān jiàn!", "I'm a student too. See you tomorrow!"), "first.bye"),
				twist("r3", 1, L("我不是学生，我是老师！", "Wǒ bú shì xuésheng, wǒ shì lǎoshī!", "I'm not a student — I'm the teacher!"), "first.bye", { note: "A joke. 我是老师 is the line she just used on you." }),
				huh("r4", 1, L("什么？你是学生吗？", "Shénme? Nǐ shì xuésheng ma?", "Sorry? Are you a student?"), { note: "Answer with 是 or 不是 first, then the full sentence." }),
			],
		}),
		step({
			id: "first.bye", leg: "Class", title: "See you tomorrow", who: LI,
			scene: "The classroom door is open. She waves and turns to go.",
			say: L("我也是学生。明天见！", "Wǒ yě shì xuésheng. Míngtiān jiàn!", "I'm a student too. See you tomorrow!"),
			options: [
				say("tomorrow", L("明天见！", "Míngtiān jiàn!", "See you tomorrow!"), "casual", "The natural reply when you will meet again tomorrow.", { grammar: ["Time + 见", "见 is 'to see/meet'. A time word before it makes a goodbye: 明天见, 下周见."] }),
				say("bye", L("再见！", "Zàijiàn!", "Goodbye!"), "neutral", "Works any time. Slightly more final than 明天见."),
				say("ok", L("好，明天见。", "Hǎo, míngtiān jiàn.", "OK, see you tomorrow."), "polite", "Accept the plan, then say the goodbye. 好 makes it warm."),
			],
			avoid: [
				no("again", "word-choice", L("再看见。", "Zài kànjiàn.", "See again."), "再看见 is a literal 'see again'; the goodbye word is 再见.", { heard: "'See again?' She pauses, then waves.", instead: "bye" }),
				no("look", "grammar", L("明天看。", "Míngtiān kàn.", "Tomorrow look."), "看 is 'look', not 'meet'. Say 明天见.", { heard: "She looks puzzled, then says 明天见.", instead: "tomorrow" }),
			],
			hear: [
				finish("r1", 8, L("再见！", "Zàijiàn!", "Goodbye!"), { title: "First day, first words", text: "You greeted, gave your name, said where you are from, thanked, apologised and said goodbye — six turns, about twenty words, no English. Tomorrow the airport.", outcome: "great", nextChain: "arrive" }),
				finish("r2", 2, L("好，明天见！", "Hǎo, míngtiān jiàn!", "OK, see you tomorrow!"), { title: "First day, first words", text: "A short, warm goodbye. The words are small; using them is the whole point.", outcome: "great", nextChain: "arrive" }, { slow: L("好，明天见！", "Hǎo, míngtiān jiàn!", "OK, see you tomorrow!") }),
				huh("r3", 1, L("什么？", "Shénme?", "What?"), { note: "Say 明天见 again." }),
			],
		}),
	],
};
