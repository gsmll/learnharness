import { L, fast, finish, hear, huh, more, no, say, step, twist } from "../dsl.ts";
import type { Chain } from "../types.ts";

const RESTAURANT = "Restaurant";

export const booking: Chain = {
	id: "booking", title: "Booking by phone", level: 2, after: "health",
	blurb: "No screen, no gestures: a phone call to reserve a table, with a name, a time and one special request.",
	start: "booking.call", legs: ["Call", "Details", "Confirm"],
	steps: [
		step({
			id: "booking.call", leg: "Call", title: "The restaurant answers", who: RESTAURANT,
			scene: "You are calling a small restaurant you liked. It rings three times.",
			say: L("喂，你好，山水饭馆。", "Wèi, nǐ hǎo, Shānshuǐ fànguǎn.", "Hello, Shanshui Restaurant."),
			options: [
				say("book", L("你好，我想订一个位子。", "Nǐ hǎo, wǒ xiǎng dìng yí gè wèizi.", "Hello, I'd like to book a table."), "neutral", "订 is the verb for reservations. 一个位子 = one table/seat.", { grammar: ["想 + verb", "想 before a verb makes a polite wish: 我想订位子 'I'd like to book a table'. 要订 would be blunter."] }),
				say("tonight", L("你好，今晚还有位子吗？", "Nǐ hǎo, jīnwǎn hái yǒu wèizi ma?", "Hello, do you still have a table tonight?"), "neutral", "Asks about availability first. 还 = 'still'."),
				say("two", L("你好，我要订两位，今天晚上。", "Nǐ hǎo, wǒ yào dìng liǎng wèi, jīntiān wǎnshang.", "Hello, I'd like to book for two, this evening."), "neutral", "Gives the whole request up front: number and time. 两位 is the polite counter for people."),
			],
			avoid: [
				no("want", "word-choice", L("喂，我要饭馆。", "Wèi, wǒ yào fànguǎn.", "Hey, I want a restaurant."), "You have reached the restaurant; 要饭馆 sounds like you want to buy one. Say 我想订位子.", { heard: "A pause: 什么？", instead: "book" }),
				no("you", "wrong-register", L("你是饭馆吗？", "Nǐ shì fànguǎn ma?", "Are you a restaurant?"), "Of course they are; the question wastes the opening. Say 你好，我想订位子.", { heard: "…对，山水饭馆。", instead: "book" }),
			],
			hear: [
				hear("r1", 6, L("好，几个人？几点？", "Hǎo, jǐ gè rén? Jǐ diǎn?", "OK, how many people? What time?"), "booking.details"),
				fast("r2", 2, L("几位？几点？", "Jǐ wèi? Jǐ diǎn?", "How many? What time?"), L("好，几位？几点？", "Hǎo, jǐ wèi? Jǐ diǎn?", "OK, how many people? What time?"), "booking.details", { note: "几位 is the polite form of 几个人. Less is said on the phone." }),
				huh("r3", 1, L("什么？你再说一遍。", "Shénme? Nǐ zài shuō yí biàn.", "Sorry? Say that again."), { note: "Phone audio is thin. Speak slightly slower than you think you need to." }),
			],
		}),
		step({
			id: "booking.details", leg: "Details", title: "How many, what time?", who: RESTAURANT,
			scene: "You hear a pen uncap.",
			say: L("几个人？几点？", "Jǐ gè rén? Jǐ diǎn?", "How many people? What time?"),
			options: [
				say("two", L("两个人，晚上七点。", "Liǎng gè rén, wǎnshang qī diǎn.", "Two people, seven in the evening."), "neutral", "Person count first, then the time. 晚上 before the clock time.", { grammar: ["Time word order", "Big time to small: 今天晚上七点. The clock time comes after the part of day."] }),
				say("six", L("两位，六点半。", "Liǎng wèi, liù diǎn bàn.", "Two, at six thirty."), "polite", "Two and a half past six: 六点半. 半 = half past."),
				say("later", L("七点半可以吗？", "Qī diǎn bàn kěyǐ ma?", "Would seven thirty work?"), "polite", "If the obvious time is busy, offering a later one is normal."),
				say("close", L("你们几点关门？", "Nǐmen jǐ diǎn guān mén?", "What time do you close?"), "neutral", "对 phone calls, this is a useful check before choosing a time."),
			],
			avoid: [
				no("order", "grammar", L("两个人，七个小时。", "Liǎng gè rén, qī gè xiǎoshí.", "Two people, seven hours."), "小时 is a duration, not a clock time. You want 七点.", { heard: "She repeats: 七个小时？", instead: "two" }),
				no("time", "grammar", L("七点晚上。", "Qī diǎn wǎnshang.", "Seven o'clock evening."), "Time runs from large to small: 晚上七点, not 七点晚上.", { heard: "She corrects it: 晚上七点，好。", instead: "two" }),
			],
			hear: [
				hear("r1", 6, L("好，七点，两位。怎么称呼？", "Hǎo, qī diǎn, liǎng wèi. Zěnme chēnghu?", "OK, seven o'clock, two people. What name should I put?"), "booking.name"),
				more("r2", 3, L("七点可以。您贵姓？", "Qī diǎn kěyǐ. Nín guì xìng?", "Seven is fine. May I have your surname?"), "booking.name", { note: "贵姓 is the polite 'your surname'. Answer 我姓王, not 我是王." }),
				fast("r3", 2, L("两位七点，好。留个名字？", "Liǎng wèi qī diǎn, hǎo. Liú ge míngzi?", "Two at seven, fine. A name?"), L("好，两位，七点。留个名字？", "Hǎo, liǎng wèi, qī diǎn. Liú ge míngzi?", "OK, two people at seven. Leave a name?"), "booking.name"),
				huh("r4", 1, L("几点？", "Jǐ diǎn?", "What time?"), { note: "Say the time alone: qī diǎn." }),
			],
		}),
		step({
			id: "booking.name", leg: "Details", title: "A name for the table", who: RESTAURANT,
			scene: "The pen is waiting above the reservation book.",
			say: L("怎么称呼？", "Zěnme chēnghu?", "What should I call you?"),
			options: [
				say("wang", L("我姓王，叫王明。", "Wǒ xìng Wáng, jiào Wáng Míng.", "My surname is Wang; Wang Ming."), "neutral", "姓 for surname, 叫 for the full name. Clear on a bad line.", { grammar: ["姓 vs 叫", "姓 + surname states the family name; 叫 + full name states what people call you. 我姓王，叫王明 is the standard pair."] }),
				say("david", L("我叫大卫。", "Wǒ jiào Dàwèi.", "I'm David."), "neutral", "A foreign name is fine; be ready to repeat it or spell it in pinyin."),
				say("phone", L("我姓李，你可以打我的电话。", "Wǒ xìng Lǐ, nǐ kěyǐ dǎ wǒ de diànhuà.", "My surname is Li; you can call my phone."), "neutral", "Giving them a way to reach you matters if the table is delayed."),
			],
			avoid: [
				no("name", "word-choice", L("我是王。", "Wǒ shì Wáng.", "I am Wang."), "With a surname, use 姓: 我姓王. 我是王 is grammatically possible but sounds like a statement of identity, not a name for the book.", { heard: "She writes 王 and moves on.", instead: "wang" }),
				no("no-verb", "grammar", L("我的名字王明。", "Wǒ de míngzi Wáng Míng.", "My name Wang Ming."), "Needs 是 or 叫: 我的名字叫王明 / 我叫王明.", { heard: "She fills in 王明 and asks the next question.", instead: "wang" }),
			],
			hear: [
				hear("r1", 7, L("好，王先生，两位，七点。还有别的要求吗？", "Hǎo, Wáng xiānsheng, liǎng wèi, qī diǎn. Háiyǒu bié de yāoqiú ma?", "OK, Mr Wang: two people at seven. Any other requests?"), "booking.request", { note: "王先生 = Mr Wang. She reads the booking back; listen for the time." }),
				fast("r2", 2, L("好，王先生，七点两位。还有事吗？", "Hǎo, Wáng xiānsheng, qī diǎn liǎng wèi. Háiyǒu shì ma?", "OK, Mr Wang, seven o'clock, two. Anything else?"), L("好，王先生，两位，七点。还有别的要求吗？", "Hǎo, Wáng xiānsheng, liǎng wèi, qī diǎn. Háiyǒu bié de yāoqiú ma?", "OK, Mr Wang: two people at seven. Any other requests?"), "booking.request"),
				huh("r3", 1, L("哪个王？", "Nǎ ge Wáng?", "Which Wang?"), { note: "Chinese surnames need clarifying. Say 王，三横王 if you know how, or just repeat it." }),
			],
		}),
		step({
			id: "booking.request", leg: "Confirm", title: "One request", who: RESTAURANT,
			scene: "Almost done. The restaurant is filling up behind her voice.",
			say: L("还有别的要求吗？", "Háiyǒu bié de yāoqiú ma?", "Any other requests?"),
			options: [
				say("window", L("有，可以给我们一张靠窗的桌子吗？", "Yǒu, kěyǐ gěi wǒmen yì zhāng kàochuāng de zhuōzi ma?", "Yes — could you give us a table by the window?"), "polite", "靠窗 = 'against the window'. 的 links the description to the noun; 张 counts tables.", { grammar: ["description + 的 + noun", "靠窗的桌子: the phrase before 的 describes the noun after it. Same pattern as 真丝的围巾."] }),
				say("quiet", L("有安静一点儿的位子吗？", "Yǒu ānjìng yìdiǎnr de wèizi ma?", "Is there a quieter table?"), "polite", "安静一点儿 = 'a bit quieter'. One of the most useful restaurant requests."),
				say("veg", L("我有一个朋友吃素。", "Wǒ yǒu yí gè péngyou chī sù.", "One of my friends is vegetarian."), "neutral", "吃素 = eat vegetarian. Stating it as a fact about a friend is softer than demanding a menu change."),
				say("none", L("没有了，谢谢。", "Méiyǒu le, xièxie.", "That's all, thanks."), "neutral", "没有了 politely closes the list."),
			],
			avoid: [
				no("windowbare", "word-choice", L("我要窗。", "Wǒ yào chuāng.", "I want window."), "窗户 is a window as an object; you want a table by it. Say 要靠窗的桌子.", { heard: "She pauses, then guesses 靠窗的？", instead: "window" }),
				no("grammar", "grammar", L("有安静吗？", "Yǒu ānjìng ma?", "Is there quiet?"), "An adjective cannot be the object of 有 here. Say 有安静一点儿的位子吗?", { heard: "She understands and says 里面安静一点儿。", instead: "quiet" }),
			],
			hear: [
				finish("r1", 6, L("可以，靠窗的。七点见！", "Kěyǐ, kàochuāng de. Qī diǎn jiàn!", "Yes, by the window. See you at seven!"), { title: "Table booked", text: "A phone call in Chinese, a name written down, a table by the window. No app, no pointing — just your voice and the language.", outcome: "great", nextChain: "gym" }),
				finish("r2", 2, L("好，靠窗。七点见！", "Hǎo, kàochuāng. Qī diǎn jiàn!", "OK, by the window. See you at seven!"), { title: "Table booked", text: "Short call, clear booking, window table. The restaurant will hold it for ten minutes; you will be there in five.", outcome: "great", nextChain: "gym" }, { slow: L("可以，靠窗的。七点见！", "Kěyǐ, kàochuāng de. Qī diǎn jiàn!", "Yes, by the window. See you at seven!") }),
				finish("r3", 1, L("靠窗的没有了，里面的可以吗？", "Kàochuāng de méiyǒu le, lǐmiàn de kěyǐ ma?", "The window tables are gone; is one inside OK?"), { title: "A table inside", text: "The window is taken, you accept a table inside, and the booking stands. Negotiating the substitute is the real skill.", outcome: "ok", nextChain: "gym" }, { kind: "surprise" }),
				huh("r4", 1, L("什么要求？", "Shénme yāoqiú?", "What request?"), { note: "Say the key word: 靠窗 (by the window)." }),
			],
		}),
	],
};
