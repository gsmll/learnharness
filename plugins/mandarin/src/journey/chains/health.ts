import { L, fast, finish, hear, huh, more, no, say, step, twist } from "../dsl.ts";
import type { Chain } from "../types.ts";

const PHARMACIST = "Pharmacist";
const RECEPTION = "Receptionist";
const DOCTOR = "Doctor";

export const health: Chain = {
	id: "health", title: "At the pharmacy", level: 2, after: "friend",
	blurb: "A sore throat that will not go away: describe it, follow the dosage, and know when to see a doctor.",
	start: "health.pharmacy", legs: ["Pharmacy", "Doctor"],
	steps: [
		step({
			id: "health.pharmacy", leg: "Pharmacy", title: "Where does it hurt?", who: PHARMACIST,
			scene: "A small pharmacy. Your throat is raw and your head is throbbing. The pharmacist looks up from the counter.",
			say: L("你好，哪里不舒服？", "Nǐ hǎo, nǎlǐ bù shūfu?", "Hello, where are you unwell?"),
			options: [
				say("throat", L("我嗓子疼，头也疼。", "Wǒ sǎngzi téng, tóu yě téng.", "My throat hurts, and my head too."), "neutral", "Name each part + 疼. 也 links the second symptom.", { grammar: ["Body part + 疼", "疼 is an adjective used as a verb: 我嗓子疼 'my throat hurts'. No 是 and no 有."] }),
				say("cold", L("我好像感冒了。", "Wǒ hǎoxiàng gǎnmào le.", "I think I've caught a cold."), "neutral", "好像 = 'seems'. 了 marks the new state: you have caught it.", { grammar: ["好像 + clause", "好像 'it seems' goes before the whole statement: 我好像感冒了. It softens a self-diagnosis."] }),
				say("fever", L("我发烧，三十八度。", "Wǒ fāshāo, sānshí bā dù.", "I have a fever: thirty-eight degrees."), "neutral", "A number makes the pharmacist take it seriously. 度 = degrees Celsius."),
				say("medicine", L("有没有治感冒的药？", "Yǒu méiyǒu zhì gǎnmào de yào?", "Do you have anything for a cold?"), "neutral", "有没有 is the casual 'do you have or not'. 治 + illness + 的 + 药 = medicine that treats it.", { grammar: ["有没有", "有没有 is the spoken alternative to 有…吗: 有没有治感冒的药? Answer 有 or 没有."] }),
			],
			avoid: [
				no("le", "grammar", L("我感冒。", "Wǒ gǎnmào.", "I cold."), "As a state that has started, it needs 了: 我感冒了. Without it the sentence sounds like a dictionary entry.", { heard: "She asks: 感冒了？", instead: "cold" }),
				no("bing", "word-choice", L("我有病。", "Wǒ yǒu bìng.", "I have an illness."), "Literally true, but 有病 in speech often means 'you're crazy'. Say 我不舒服 or 我病了.", { heard: "A pause, then a careful 哪里不舒服？", instead: "throat" }),
			],
			hear: [
				hear("r1", 6, L("几天了？咳嗽吗？", "Jǐ tiān le? Késou ma?", "How many days? Any cough?"), "health.symptoms"),
				fast("r2", 2, L("几天了？咳嗽不咳嗽？", "Jǐ tiān le? Késou bu késou?", "How many days? Coughing or not?"), L("几天了？咳嗽吗？", "Jǐ tiān le? Késou ma?", "How many days? Any cough?"), "health.symptoms", { note: "咳嗽不咳嗽 is the A-不-A form of 咳嗽吗." }),
				huh("r3", 1, L("什么？哪里疼？", "Shénme? Nǎlǐ téng?", "Sorry? Where does it hurt?"), { note: "Point at your throat and say 嗓子." }),
			],
		}),
		step({
			id: "health.symptoms", leg: "Pharmacy", title: "How long, how bad?", who: PHARMACIST,
			scene: "She pulls a small notepad towards her.",
			say: L("几天了？咳嗽吗？", "Jǐ tiān le? Késou ma?", "How many days? Any cough?"),
			options: [
				say("two", L("两天了，有一点儿咳嗽。", "Liǎng tiān le, yǒu yìdiǎnr késou.", "Two days, with a bit of a cough."), "neutral", "Duration + 了 says how long it has been going on. 有一点儿 = 'a little'.", { grammar: ["Duration + 了", "两天了 means 'it has been two days now'. The 了 is a change-of-state: the situation has lasted until now."] }),
				say("yesterday", L("从昨天开始的。", "Cóng zuótiān kāishǐ de.", "It started yesterday."), "neutral", "从…开始 = 'starting from'. The final 的 is the 是…的 pattern with 是 omitted.", { grammar: ["从 … 开始", "从昨天开始 'from yesterday'. Add 的 at the end when explaining when something began: 从昨天开始的."] }),
				say("worse", L("三天了，晚上更严重。", "Sān tiān le, wǎnshang gèng yánzhòng.", "Three days, and worse at night."), "neutral", "更 = 'even more'. Time word 晚上 goes before the adjective.", { grammar: ["Time word position", "Put the time before the verb or adjective: 晚上更严重 'worse at night'. Not 更严重晚上."] }),
				say("no", L("不咳嗽，就是嗓子疼。", "Bù késou, jiù shì sǎngzi téng.", "No cough; it's just my throat."), "casual", "就是 here means 'it's just that', narrowing the problem.", { grammar: ["就是", "就是 can mean 'is exactly' or 'it's just that': 不咳嗽，就是嗓子疼. Context decides."] }),
			],
			avoid: [
				no("days", "grammar", L("我两天。", "Wǒ liǎng tiān.", "I two days."), "You cannot say 'I two days'. Say 两天了 or 我病了三天了.", { heard: "She writes 两天 and asks the next question.", instead: "two" }),
				no("start", "word-choice", L("昨天开始有。", "Zuótiān kāishǐ yǒu.", "Yesterday started have."), "有 needs an object, and the order is tangled. Say 从昨天开始的, or 昨天开始的.", { heard: "She works out 'yesterday' and moves on.", instead: "yesterday" }),
			],
			hear: [
				hear("r1", 6, L("好，我给你开点儿药。一天两次，一次一片。", "Hǎo, wǒ gěi nǐ kāi diǎnr yào. Yì tiān liǎng cì, yí cì yí piàn.", "OK, I'll give you some medicine. Twice a day, one tablet each time."), "health.medicine"),
				fast("r2", 2, L("三天了？那要吃药。一天两次，一次一片。", "Sān tiān le? Nà yào chī yào. Yì tiān liǎng cì, yí cì yí piàn.", "Three days? Then you need medicine. Twice a day, one tablet each time."), L("三天了？那要吃点儿药。一天两次，一次一片。", "Sān tiān le? Nà yào chī diǎnr yào. Yì tiān liǎng cì, yí cì yí piàn.", "Three days? Then you should take some medicine. Twice a day, one tablet each time."), "health.medicine"),
				huh("r3", 1, L("几天？", "Jǐ tiān?", "How many days?"), { note: "Just the number: liǎng tiān." }),
			],
		}),
		step({
			id: "health.medicine", leg: "Pharmacy", title: "The dosage", who: PHARMACIST,
			scene: "She sets a box on the counter and taps the label with one finger.",
			say: L("一天两次，一次一片，饭后吃。", "Yì tiān liǎng cì, yí cì yí piàn, fàn hòu chī.", "Twice a day, one tablet each time, after food."),
			options: [
				say("confirm", L("好，一天两次，一次一片。", "Hǎo, yì tiān liǎng cì, yí cì yí piàn.", "OK: twice a day, one tablet each time."), "neutral", "Repeating the dosage back is the single best safety habit in a pharmacy.", { grammar: ["一天两次", "Frequency is expressed as 一天 + number + 次: 一天两次 'twice a day', 一天三次 'three times a day'."] }),
				say("food", L("饭前还是饭后？", "Fàn qián háishi fàn hòu?", "Before or after food?"), "neutral", "The one detail most easily missed. 饭前 / 饭后 are fixed pairs with 前/后.", { grammar: ["饭前 / 饭后", "Time nouns are built with 前 'before' and 后 'after': 饭前, 饭后, 睡前, 三天后."] }),
				say("side", L("有副作用吗？", "Yǒu fùzuòyòng ma?", "Are there side effects?"), "polite", "A reasonable question, especially if you have to work afterwards."),
				say("allergy", L("我对青霉素过敏。", "Wǒ duì qīngméisù guòmǐn.", "I'm allergic to penicillin."), "neutral", "Say this before taking anything. 对 + substance + 过敏 is the fixed frame.", { grammar: ["对 + thing + 过敏", "Allergies use 对: 我对青霉素过敏 'I am allergic to penicillin'. Do not use 是."] }),
			],
			avoid: [
				no("pi", "grammar", L("一天两次片。", "Yì tiān liǎng cì piàn.", "A day two times tablet."), "片 needs its own number: 一次一片. Say 一天两次，一次一片.", { heard: "She repeats 一次一片 and points at the box.", instead: "confirm" }),
				no("order", "grammar", L("我吃两片一次。", "Wǒ chī liǎng piàn yí cì.", "I eat two tablets one time."), "The frequency phrase goes before the verb or after the dose in the fixed formula. Use 一次两片 if the dose really is two tablets.", { heard: "She corrects you: 一次一片。", instead: "confirm" }),
			],
			hear: [
				hear("r1", 7, L("对。多喝水，多休息。", "Duì. Duō hē shuǐ, duō xiūxi.", "Right. Drink plenty of water and rest."), "health.doctor", { note: "If it is not better in a few days, the pharmacist will send you to a doctor. That is where you are going." }),
				fast("r2", 2, L("对，饭后吃，多喝水。", "Duì, fàn hòu chī, duō hē shuǐ.", "Right, take it after food and drink water."), L("对。饭后吃，多喝水，多休息。", "Duì. Fàn hòu chī, duō hē shuǐ, duō xiūxi.", "Right. Take it after food, drink water, and rest."), "health.doctor"),
				huh("r3", 1, L("一天几次？", "Yì tiān jǐ cì?", "How many times a day?"), { note: "She is checking you understood: answer 两次." }),
			],
		}),
		step({
			id: "health.doctor", leg: "Doctor", title: "Registering at the clinic", who: RECEPTION,
			scene: "Two days later, still hoarse, you go to a walk-in clinic. A receptionist slides a form towards you.",
			say: L("你好，挂号吗？", "Nǐ hǎo, guà hào ma?", "Hello, registering?"),
			options: [
				say("yes", L("对，我嗓子疼，发烧。", "Duì, wǒ sǎngzi téng, fāshāo.", "Yes. My throat hurts and I have a fever."), "neutral", "Answers and gives the symptoms in one go, which decides the department."),
				say("department", L("请问，看嗓子挂哪个科？", "Qǐngwèn, kàn sǎngzi guà nǎ ge kē?", "Excuse me, which department do I register with for a throat?"), "polite", "挂号 + 科 is the hospital frame. 哪个科 = which department.", { grammar: ["哪个 + noun", "哪 + measure word asks 'which one': 哪个科, 哪个医生, 哪个楼."] }),
				say("insurance", L("我有保险，可以用吗？", "Wǒ yǒu bǎoxiǎn, kěyǐ yòng ma?", "I have insurance; can I use it?"), "polite", "Ask before paying. Foreign insurance is often not accepted; travel insurance is reimbursed later."),
				say("cost", L("挂号多少钱？", "Guà hào duōshao qián?", "How much is registration?"), "neutral", "Registration is cheap but not free; asking first avoids surprises."),
			],
			avoid: [
				no("ask", "off-topic", L("我要挂号吗？", "Wǒ yào guà hào ma?", "Do I need to register?"), "She just asked whether you are registering. Asking it back stalls the queue.", { heard: "She repeats, slower: 挂号吗？", instead: "yes" }),
				no("order", "grammar", L("我挂号医院。", "Wǒ guà hào yīyuàn.", "I register hospital."), "挂号 is already the verb for registering; the hospital is where, so use 在医院挂号 or just 挂号.", { heard: "She circles the form and points at the name field.", instead: "yes" }),
			],
			hear: [
				hear("r1", 6, L("好，内科，三楼。", "Hǎo, nèikē, sān lóu.", "OK, internal medicine, third floor."), "health.exam"),
				more("r2", 3, L("看嗓子挂内科。先交二十块。", "Kàn sǎngzi guà nèikē. Xiān jiāo èrshí kuài.", "For a throat, internal medicine. Twenty yuan first."), "health.exam", { note: "交 = hand over (money). 先 = pay first, then go up." }),
				fast("r3", 2, L("内科，三楼，先交钱。", "Nèikē, sān lóu, xiān jiāo qián.", "Internal medicine, third floor; pay first."), L("好，内科，三楼。先交二十块。", "Hǎo, nèikē, sān lóu. Xiān jiāo èrshí kuài.", "OK, internal medicine, third floor. Twenty yuan first."), "health.exam"),
				huh("r4", 1, L("挂号吗？你哪里不舒服？", "Guà hào ma? Nǐ nǎlǐ bù shūfu?", "Registering? Where are you unwell?"), { note: "Say 嗓子疼 and point at your throat." }),
			],
		}),
		step({
			id: "health.exam", leg: "Doctor", title: "In the consulting room", who: DOCTOR,
			scene: "The doctor gestures at the chair beside the desk and picks up a pen.",
			say: L("坐。怎么了？", "Zuò. Zěnme le?", "Sit. What's the matter?"),
			options: [
				say("detail", L("嗓子疼了三天，晚上发烧。", "Sǎngzi téng le sān tiān, wǎnshang fāshāo.", "My throat has hurt for three days, and I have a fever at night."), "neutral", "Symptom + 了 + duration. The clearest way to give a history.", { grammar: ["Symptom + 了 + duration", "嗓子疼了三天 'the throat has hurt for three days'. The 了 follows the verb/adjective, then the duration."] }),
				say("list", L("咳嗽，流鼻涕，头也疼。", "Késou, liú bítì, tóu yě téng.", "Cough, runny nose, and a headache too."), "neutral", "Lists are fine in a clinic; the doctor will ask follow-ups."),
				say("question", L("医生，严重吗？", "Yīshēng, yánzhòng ma?", "Doctor, is it serious?"), "polite", "A direct question that gets a direct answer. 医生 as a form of address is normal."),
				say("tried", L("我吃过药，但是没用。", "Wǒ chī guo yào, dànshì méi yòng.", "I've taken medicine, but it didn't help."), "neutral", "过 marks experience up to now; 没用 = 'no use'.", { grammar: ["Verb + 过", "过 after a verb says 'have done it at least once (in the past)': 我吃过药 'I have taken medicine'. It is not a completed action like 了."] }),
			],
			avoid: [
				no("order", "grammar", L("我病了三天嗓子。", "Wǒ bìng le sān tiān sǎngzi.", "I was ill three days throat."), "The body part is the subject here: 我嗓子疼了三天. 病了三天 alone means 'ill for three days'.", { heard: "He untangles it: 嗓子疼了三天？", instead: "detail" }),
				no("le", "grammar", L("我感冒三天。", "Wǒ gǎnmào sān tiān.", "I cold three days."), "Needs 了: 我感冒三天了. Without it, it sounds like a scheduled event.", { heard: "He writes 三天 and asks about fever.", instead: "detail" }),
			],
			hear: [
				finish("r1", 8, L("感冒，不严重。多休息，多喝水。", "Gǎnmào, bù yánzhòng. Duō xiūxi, duō hē shuǐ.", "A cold, not serious. Rest and drink water."), { title: "Just a cold", text: "The pharmacist's medicine was right, the doctor confirms it, and you have the words to describe your own body. That is a real safety skill, not just vocabulary.", outcome: "great", nextChain: "booking" }),
				finish("r2", 2, L("就是感冒，别担心。多喝水。", "Jiù shì gǎnmào, bié dānxīn. Duō hē shuǐ.", "It's just a cold, don't worry. Drink water."), { title: "Just a cold", text: "A five-minute consultation, a clear answer, and a plan. You understood the diagnosis and the advice.", outcome: "great", nextChain: "booking" }, { slow: L("就是感冒，不严重，别担心。多喝水，多休息。", "Jiù shì gǎnmào, bù yánzhòng, bié dānxīn. Duō hē shuǐ, duō xiūxi.", "It's just a cold, not serious; don't worry. Drink water and rest.") }),
				finish("r3", 1, L("你发烧吗？先量一下体温。", "Nǐ fāshāo ma? Xiān liáng yíxià tǐwēn.", "Do you have a fever? Let's take your temperature first."), { title: "Temperature checked", text: "The thermometer comes out, the fever is mild, and the diagnosis is the same. The detour cost ten minutes and taught you 量体温.", outcome: "ok", nextChain: "booking" }, { kind: "surprise" }),
				huh("r4", 1, L("什么？哪儿疼？", "Shénme? Nǎr téng?", "Sorry? Where does it hurt?"), { note: "Point and say 嗓子疼了三天." }),
			],
		}),
	],
};
