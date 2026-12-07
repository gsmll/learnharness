import { L, fast, finish, hear, huh, more, no, say, step, twist } from "../dsl.ts";
import type { Chain } from "../types.ts";

const FRONT = "Front desk";
const COACH = "Coach";
const PARTNER = "Training partner";

export const gym: Chain = {
	id: "gym", title: "First BJJ class", level: 2, after: "booking",
	blurb: "A jiu-jitsu gym above a noodle shop: sign in, borrow a uniform, understand the drill, and survive the round.",
	start: "gym.front", legs: ["Front desk", "First class", "Training", "After"],
	steps: [
		step({
			id: "gym.front", leg: "Front desk", title: "Up the stairs", who: FRONT,
			scene: "Mats, a heavy bag, two people rolling. A woman at a small desk looks up as you come in.",
			say: L("你好，第一次来吗？", "Nǐ hǎo, dì yī cì lái ma?", "Hi, is this your first time?"),
			options: [
				say("trial", L("对，我想体验一节课。", "Duì, wǒ xiǎng tǐyàn yì jié kè.", "Yes, I'd like to try a class."), "neutral", "体验 = try out. 节课 counts a class session.", { grammar: ["节 for lessons", "Lessons and class periods take 节: 一节课, 两节课. 课 alone is the subject 'class'."] }),
				say("price", L("对，月卡多少钱？", "Duì, yuèkǎ duōshao qián?", "Yes — how much is a monthly pass?"), "neutral", "Ask the price before the trial; it also tells them you are serious."),
				say("schedule", L("你们晚上几点上课？", "Nǐmen wǎnshang jǐ diǎn shàngkè?", "What time are your evening classes?"), "neutral", "上课 = have class. Ask this when you are planning around work."),
				say("experience", L("我练过一点儿巴西柔术。", "Wǒ liàn guo yìdiǎnr Bāxī róushù.", "I've practised a little Brazilian jiu-jitsu."), "neutral", "过 marks experience. Saying this changes how they pair you up.", { grammar: ["Verb + 过", "练过 'have practised at some point'. It does not say how well or how recently."] }),
			],
			avoid: [
				no("first", "grammar", L("我第一次。", "Wǒ dì yī cì.", "I first time."), "A time expression needs a verb: 我第一次来. Without it, the sentence hangs.", { heard: "She supplies it: 第一次来？", instead: "trial" }),
				no("want", "word-choice", L("我要柔术。", "Wǒ yào róushù.", "I want jiu-jitsu."), "要 + a martial art sounds like you want to buy one. Say 我想学柔术 or 我想体验一节课.", { heard: "She smiles: 想学柔术？", instead: "trial" }),
			],
			hear: [
				hear("r1", 6, L("好，先换衣服。你有道服吗？", "Hǎo, xiān huàn yīfu. Nǐ yǒu dàofú ma?", "OK, change first. Do you have a uniform?"), "gym.gear"),
				fast("r2", 2, L("体验课啊，好。有道服吗？", "Tǐyàn kè a, hǎo. Yǒu dàofú ma?", "A trial class, great. Do you have a uniform?"), L("好，体验课。先换衣服，你有道服吗？", "Hǎo, tǐyàn kè. Xiān huàn yīfu, nǐ yǒu dàofú ma?", "OK, a trial class. Change first — do you have a uniform?"), "gym.gear"),
				more("r3", 2, L("月卡六百，体验课免费。你有道服吗？", "Yuèkǎ liù bǎi, tǐyàn kè miǎnfèi. Nǐ yǒu dàofú ma?", "Six hundred for a month; the trial is free. Do you have a uniform?"), "gym.gear", { note: "六百 = 600. 免费 = free of charge." }),
				huh("r4", 1, L("什么？第一次来？", "Shénme? Dì yī cì lái?", "Sorry? First time here?"), { note: "Nod and say 对，第一次." }),
			],
		}),
		step({
			id: "gym.gear", leg: "First class", title: "No uniform", who: FRONT,
			scene: "You look down at your ordinary gym clothes.",
			say: L("你有道服吗？", "Nǐ yǒu dàofú ma?", "Do you have a uniform?"),
			options: [
				say("borrow", L("没有。我可以借吗？", "Méiyǒu. Wǒ kěyǐ jiè ma?", "No. Can I borrow one?"), "neutral", "借 covers both borrow and lend; context decides. Here it is clearly borrow.", { grammar: ["借", "借 means 'borrow' or 'lend' depending on direction: 我借你 'I lend you', 我跟你借 'I borrow from you'."] }),
				say("buy", L("没有，你们卖吗？", "Méiyǒu, nǐmen mài ma?", "No — do you sell them?"), "neutral", "If you plan to stay, buying is often cheaper than renting repeatedly."),
				say("nogi", L("我穿运动衣，可以吗？", "Wǒ chuān yùndòngyī, kěyǐ ma?", "Can I wear sportswear?"), "neutral", "For no-gi this is normal. For gi class, they will probably insist on a uniform."),
				say("own", L("有，我自己带了。", "Yǒu, wǒ zìjǐ dài le.", "Yes, I brought my own."), "neutral", "自己 = myself; 带了 = brought (completed)."),
			],
			avoid: [
				no("ma", "grammar", L("我没有道服吗？", "Wǒ méiyǒu dàofú ma?", "Do I not have a uniform?"), "吗 turns a statement into a question about yourself. Answer the question: 没有.", { heard: "She tilts her head: 有没有？", instead: "borrow" }),
				no("bare", "rude", L("借我道服。", "Jiè wǒ dàofú.", "Lend me a uniform."), "A bare imperative to a stranger. Add 请问 / 可以…吗.", { heard: "She gets one, but without a smile.", instead: "borrow" }),
			],
			hear: [
				hear("r1", 7, L("可以，先穿这个。垫子在那边。", "Kěyǐ, xiān chuān zhège. Diànzi zài nàbiān.", "Sure, wear this for now. The mats are over there."), "gym.class"),
				fast("r2", 2, L("有，借你一件。去换吧。", "Yǒu, jiè nǐ yí jiàn. Qù huàn ba.", "Yes, I'll lend you one. Go and change."), L("有，借你一件。去换衣服吧。", "Yǒu, jiè nǐ yí jiàn. Qù huàn yīfu ba.", "Yes, I'll lend you one. Go and change."), "gym.class"),
				huh("r3", 1, L("有道服吗？", "Yǒu dàofú ma?", "Do you have a uniform?"), { note: "Shake your head and say 没有." }),
			],
		}),
		step({
			id: "gym.class", leg: "First class", title: "The coach explains", who: COACH,
			scene: "The coach claps once. Everyone sits on the edge of the mat. You find a space at the end.",
			say: L("今天练防守。你是白带，先学侧控怎么跑。", "Jīntiān liàn fángshǒu. Nǐ shì báidài, xiān xué cèkòng zěnme pǎo.", "Today we work on defence. You're a white belt, so first learn how to escape side control."),
			options: [
				say("yes", L("好，我是白带，请多指教。", "Hǎo, wǒ shì báidài, qǐng duō zhǐjiào.", "OK, I'm a white belt; please teach me."), "polite", "请多指教 is the standard humble phrase for a new teacher or training partner.", { grammar: ["请多指教", "A set phrase: 'please give me much guidance'. Use it when meeting a coach, a senior or a new training group."] }),
				say("ask", L("教练，侧控是什么？", "Jiàoliàn, cèkòng shì shénme?", "Coach, what is side control?"), "neutral", "Asking for the term is better than nodding at something you do not know."),
				say("honest", L("我刚开始，不太会。", "Wǒ gāng kāishǐ, bú tài huì.", "I've just started; I'm not very good."), "casual", "Sets expectations and usually earns patience.", { grammar: ["不太 + verb", "不太会 'not really able to'. Softer than 不会, which sounds more absolute."] }),
				say("repeat", L("请再说一遍，我没听懂。", "Qǐng zài shuō yí biàn, wǒ méi tīng dǒng.", "Please say that again; I didn't understand."), "polite", "听不懂 = listened but did not understand. 没听懂 = did not understand (just now)."),
			],
			avoid: [
				no("boast", "wrong-register", L("我会侧控，很厉害。", "Wǒ huì cèkòng, hěn lìhai.", "I know side control; I'm very good."), "Boasting on day one is not how a Chinese gym reads skill. Say 我练过一点儿 and let them see.", { heard: "The coach raises an eyebrow and pairs you with the biggest blue belt.", instead: "honest" }),
				no("what", "off-topic", L("白带是什么？", "Báidài shì shénme?", "What is a white belt?"), "You are wearing one. Asking this derails the class; ask about the technique instead.", { heard: "The coach points at your waist and keeps talking.", instead: "ask" }),
			],
			hear: [
				hear("r1", 6, L("好，先看我做。慢慢来。", "Hǎo, xiān kàn wǒ zuò. Màn man lái.", "OK, watch me first. Take it slowly."), "gym.partner", { note: "慢慢来 = 'take your time'. The most reassuring phrase in a new gym." }),
				fast("r2", 2, L("好，看我做，慢慢来。", "Hǎo, kàn wǒ zuò, màn man lái.", "OK, watch me. Slowly."), L("好，先看我做。慢慢来。", "Hǎo, xiān kàn wǒ zuò. Màn man lái.", "OK, watch me first. Take it slowly."), "gym.partner"),
				more("r3", 2, L("侧控就是从这里压住你。", "Cèkòng jiù shì cóng zhèlǐ yā zhù nǐ.", "Side control is pinning you from here."), "gym.partner", { note: "就是 'is exactly'. 压住 = press and hold. Coach language is often this concrete." }),
				huh("r4", 1, L("什么？没听懂？", "Shénme? Méi tīng dǒng?", "What? You didn't understand?"), { note: "Point at the position and say 这个？ The coach will show you." }),
			],
		}),
		step({
			id: "gym.partner", leg: "Training", title: "Drilling", who: PARTNER,
			scene: "You are paired with a blue belt. He kneels opposite you and taps the mat twice.",
			say: L("我们开始吧。你轻一点儿，好吗？", "Wǒmen kāishǐ ba. Nǐ qīng yìdiǎnr, hǎo ma?", "Let's start. Go a bit light, OK?"),
			options: [
				say("ok", L("好，我轻一点儿。", "Hǎo, wǒ qīng yìdiǎnr.", "OK, I'll go light."), "neutral", "Repeats the key word back, which is how you confirm a safety instruction.", { grammar: ["Adjective + 一点儿", "轻一点儿 'a bit lighter'. The same pattern as 慢一点儿 and 便宜一点儿."] }),
				say("tap", L("如果我拍垫子，你就停，好吗？", "Rúguǒ wǒ pāi diànzi, nǐ jiù tíng, hǎo ma?", "If I tap the mat, you stop, OK?"), "neutral", "Agree the tap signal before you start. 如果…就… is the frame.", { grammar: ["如果 … 就 …", "如果 'if' opens the condition, 就 introduces the result: 如果我拍垫子，你就停."] }),
				say("rules", L("比赛规则是什么？", "Bǐsài guīzé shì shénme?", "What are the competition rules?"), "neutral", "Match rules decide what is legal: heel hooks, neck cranks, reaping."),
				say("nervous", L("我有点儿紧张。", "Wǒ yǒudiǎnr jǐnzhāng.", "I'm a bit nervous."), "casual", "Honesty usually makes a training partner more careful, not less friendly."),
			],
			avoid: [
				no("force", "rude", L("我用力！", "Wǒ yònglì!", "I'll use force!"), "Announcing that you will go hard in a first drill is exactly what a partner does not want to hear.", { heard: "He pauses: 轻一点儿，好吗？", instead: "ok" }),
				no("stop", "rude", L("拍垫子停。", "Pāi diànzi tíng.", "Tap mat stop."), "A bare command with no 如果/就 or 好吗. Make it a proposal, not an order.", { heard: "He nods, but the warmth is gone.", instead: "tap" }),
			],
			hear: [
				hear("r1", 7, L("好。开始！注意保护自己。", "Hǎo. Kāishǐ! Zhùyì bǎohù zìjǐ.", "OK. Start! Watch out for yourself."), "gym.after", { note: "保护自己 = protect yourself. In a gym it means tap early, not 'fight harder'." }),
				fast("r2", 2, L("好，开始，轻一点儿啊。", "Hǎo, kāishǐ, qīng yìdiǎnr a.", "OK, start — light, yeah."), L("好，开始。你轻一点儿。", "Hǎo, kāishǐ. Nǐ qīng yìdiǎnr.", "OK, start. Go a bit light."), "gym.after"),
				huh("r3", 1, L("什么？轻一点儿？", "Shénme? Qīng yìdiǎnr?", "What? A bit lighter?"), { note: "Nod and say 好，轻一点儿." }),
			],
		}),
		step({
			id: "gym.after", leg: "After", title: "After class", who: COACH,
			scene: "Class over. Your forearms ache, your uniform is damp, and you survived every round.",
			say: L("感觉怎么样？累吗？", "Gǎnjué zěnmeyàng? Lèi ma?", "How do you feel? Tired?"),
			options: [
				say("good", L("很累，但是很有意思！", "Hěn lèi, dànshì hěn yǒu yìsi!", "Very tired, but really interesting!"), "casual", "The natural answer. 但是 contrasts the two halves.", { grammar: ["A，但是 B", "但是 'but' joins two full statements: 很累，但是很有意思. In speech 但 alone is also common."] }),
				say("learn", L("我学到了很多。下次还来。", "Wǒ xué dào le hěn duō. Xià cì hái lái.", "I learned a lot. I'll come again."), "neutral", "学到 = successfully learn. 还来 = still come, i.e. again.", { grammar: ["Verb + 到", "到 after a verb shows success or arrival: 学到 'get learned', 看到 'see', 找到 'find'."] }),
				say("ask", L("教练，下个星期有课吗？", "Jiàoliàn, xià ge xīngqī yǒu kè ma?", "Coach, are there classes next week?"), "polite", "Shows intent. 下个星期 = next week; 有课 = have class."),
				say("technique", L("侧控怎么跑，我还不太会。", "Cèkòng zěnme pǎo, wǒ hái bú tài huì.", "I still can't really escape side control."), "neutral", "Names the specific gap, which is what a coach can actually help with.", { grammar: ["怎么 + verb", "侧控怎么跑 'how to escape side control'. 怎么 + verb asks for or names the way to do it."] }),
			],
			avoid: [
				no("ma", "grammar", L("我很累吗？", "Wǒ hěn lèi ma?", "Am I very tired?"), "吗 asks the other person to tell you about your own state. Say 很累 without 吗.", { heard: "He laughs: 你说呢？", instead: "good" }),
				no("flat", "off-topic", L("柔术很难。", "Róushù hěn nán.", "Jiu-jitsu is hard."), "True but closed. It ends the conversation instead of answering how you feel.", { heard: "He nods and turns to the next student.", instead: "good" }),
			],
			hear: [
				finish("r1", 8, L("好！下周三晚上七点，还是这个时间。", "Hǎo! Xià zhōu sān wǎnshang qī diǎn, háishi zhège shíjiān.", "Great! Next Wednesday at seven in the evening, same time."), { title: "On the mat", text: "You signed in, borrowed a uniform, understood the drill, agreed a tap signal, and asked about next week. The gym is now a place you belong to.", outcome: "great" }),
				finish("r2", 2, L("很好！下周三七点见！", "Hěn hǎo! Xià zhōu sān qī diǎn jiàn!", "Great! See you Wednesday at seven!"), { title: "On the mat", text: "A first class survived, a schedule agreed, and a coach who now knows your name.", outcome: "great" }, { slow: L("很好！下周三晚上七点，还是这个时间。", "Hěn hǎo! Xià zhōu sān wǎnshang qī diǎn, háishi zhège shíjiān.", "Great! Next Wednesday at seven in the evening, same time.") }),
				finish("r3", 2, L("你学得很快。多练侧控。", "Nǐ xué de hěn kuài. Duō liàn cèkòng.", "You learn fast. Practise side control more."), { title: "On the mat", text: "You leave with one specific thing to practise and an open invitation to come back. That is how a gym becomes a habit.", outcome: "ok" }),
				huh("r4", 1, L("什么？累吗？", "Shénme? Lèi ma?", "Sorry? Tired?"), { note: "Nod and say 很累，但是很有意思." }),
			],
		}),
	],
};
