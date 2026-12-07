import { L, fast, finish, hear, huh, more, no, say, step, twist } from "../dsl.ts";
import type { Chain } from "../types.ts";

const LOCAL = "Passer-by";
const STAFF = "Ticket office";

export const directions: Chain = {
	id: "directions", title: "Finding the metro", level: 1, after: "food",
	blurb: "Lost on a corner, then down into the subway: ask the way, ask again, and buy the right ticket.",
	start: "directions.street", legs: ["Asking the way", "Metro"],
	steps: [
		step({
			id: "directions.street", leg: "Asking the way", title: "Looking lost", who: LOCAL,
			scene: "You are on a street corner holding your phone out and turning it around. A woman with a shopping bag stops beside you.",
			say: L("你好，你在找什么？", "Nǐ hǎo, nǐ zài zhǎo shénme?", "Hello, what are you looking for?"),
			options: [
				say("metro", L("我在找地铁站。", "Wǒ zài zhǎo dìtiě zhàn.", "I'm looking for the metro station."), "neutral", "States the goal directly. 在 before the verb marks an action in progress ('am looking').", { grammar: ["在 + verb", "在 + a verb describes what is happening now: 我在找… ('I am looking for…'). Do not confuse it with 在 + place ('at')."] }),
				say("lost", L("我迷路了。", "Wǒ mílù le.", "I'm lost."), "casual", "Two words and 了: the situation has become true. People immediately switch to helping.", { grammar: ["了 for a new state", "了 after 迷路 says the state is now true ('I have got lost'), not that it happened once in the past."] }),
				say("ask", L("请问，地铁站怎么走？", "Qǐngwèn, dìtiě zhàn zěnme zǒu?", "Excuse me, how do I get to the metro station?"), "polite", "请问 opens a request to a stranger; 怎么走 asks for the route, not just the location."),
				say("english", L("你会说英语吗？", "Nǐ huì shuō Yīngyǔ ma?", "Do you speak English?"), "polite", "A legitimate fallback, but try the Chinese first: most people will still point the way.", { grammar: ["会 + verb", "会 is 'can' for a learned skill: 会说英语, 会开车. 能 is 'can' in the sense of being able or allowed."] }),
			],
			avoid: [
				no("want", "word-choice", L("我要地铁站。", "Wǒ yào dìtiě zhàn.", "I want a metro station."), "你要 + a place sounds like you are ordering one. Say 我要去地铁站, or 我在找地铁站.", { heard: "She looks puzzled, then points vaguely down the road.", instead: "metro" }),
				no("ma", "grammar", L("地铁站在哪儿吗？", "Dìtiě zhàn zài nǎr ma?", "The metro station is where?"), "哪儿 already makes the question. Adding 吗 stacks two question forms and sounds broken.", { heard: "She repeats it correctly: 地铁站在哪儿？", instead: "ask" }),
			],
			hear: [
				hear("r1", 6, L("地铁站啊，一直往前走，到路口往右拐。", "Dìtiě zhàn a, yìzhí wǎng qián zǒu, dào lùkǒu wǎng yòu guǎi.", "The metro? Go straight ahead, and turn right at the junction."), "directions.route"),
				fast("r2", 2, L("一直走，路口右拐，银行旁边就是。", "Yìzhí zǒu, lùkǒu yòu guǎi, yínháng pángbiān jiù shì.", "Straight on, right at the junction, it's right next to the bank."), L("一直往前走，到路口往右拐，地铁站在银行旁边。", "Yìzhí wǎng qián zǒu, dào lùkǒu wǎng yòu guǎi, dìtiě zhàn zài yínháng pángbiān.", "Go straight ahead, turn right at the junction; the metro station is beside the bank."), "directions.route", { note: "一直走 drops 往前, and 就是 means 'that's exactly it'. Same route, fewer words." }),
				twist("r3", 1, L("地铁？这边有两个地铁站。你要去哪儿？", "Dìtiě? Zhèbiān yǒu liǎng gè dìtiě zhàn. Nǐ yào qù nǎr?", "Metro? There are two stations around here. Where are you going?"), "directions.route", { note: "Two stations nearby is normal in Beijing. The line you need decides which one." }),
				huh("r4", 1, L("什么？再说一遍。", "Shénme? Zài shuō yí biàn.", "What? Say that again."), { note: "Say the key word 地铁站 on its own, slowly." }),
			],
		}),
		step({
			id: "directions.route", leg: "Asking the way", title: "The route", who: LOCAL,
			scene: "She points down the street with her bag and waits to see if you understood.",
			say: L("一直往前走，到路口往右拐，地铁站在银行旁边。", "Yìzhí wǎng qián zǒu, dào lùkǒu wǎng yòu guǎi, dìtiě zhàn zài yínháng pángbiān.", "Go straight ahead, turn right at the junction; the metro station is beside the bank."),
			options: [
				say("thanks", L("好的，谢谢！", "Hǎo de, xièxie!", "OK, thank you!"), "casual", "Short, warm, and enough."),
				say("repeat", L("请再说一遍，慢一点儿。", "Qǐng zài shuō yí biàn, màn yìdiǎnr.", "Please say that again, a bit slower."), "polite", "The most useful repair in the language. 慢一点儿 = 'a bit slower'.", { grammar: ["Adjective + 一点儿", "一点儿 after an adjective asks for 'a bit more' of it: 慢一点儿, 快一点儿, 便宜一点儿."] }),
				say("landmark", L("银行在左边还是右边？", "Yínháng zài zuǒbiān háishi yòubiān?", "Is the bank on the left or the right?"), "neutral", "Checks the one detail that decides the turn.", { grammar: ["A 还是 B", "还是 offers a choice in a question; the answer names one option, not 是/不是."] }),
				say("distance", L("远不远？", "Yuǎn bu yuǎn?", "Is it far?"), "casual", "A-不-A turns an adjective into a yes/no question. Very spoken.", { grammar: ["A 不 A", "Repeat the adjective around 不: 远不远, 好不好, 贵不贵. It means the same as 远吗."] }),
				say("confirm", L("所以，先往前走，然后右拐，对吗？", "Suǒyǐ, xiān wǎng qián zǒu, ránhòu yòu guǎi, duì ma?", "So: first straight ahead, then turn right, right?"), "neutral", "Repeats the route in order, which is how you make it stick.", { grammar: ["先 … 然后 …", "先 marks the first step, 然后 the next: 先往前走，然后右拐. Add 最后 for the final step."] }),
			],
			avoid: [
				no("again-bank", "off-topic", L("银行在哪儿？", "Yínháng zài nǎr?", "Where is the bank?"), "She just told you the bank is beside the station. Asking again makes her repeat the whole route.", { heard: "She sighs and points: 那边，地铁站旁边。", instead: "landmark" }),
				no("bank-want", "word-choice", L("我要去银行。", "Wǒ yào qù yínháng.", "I want to go to the bank."), "You want the metro, not the bank. The bank is only the landmark for the turn.", { heard: "She starts giving you directions to the bank instead.", instead: "thanks" }),
			],
			hear: [
				hear("r1", 7, L("不客气。不远，走五分钟。", "Bú kèqi. Bù yuǎn, zǒu wǔ fēnzhōng.", "You're welcome. Not far: five minutes on foot."), "directions.metro", { note: "五分钟 = five minutes. You walk, and the station entrance is there." }),
				fast("r2", 2, L("不远，五分钟就到。", "Bù yuǎn, wǔ fēnzhōng jiù dào.", "Not far, five minutes and you're there."), L("不远，走五分钟就到了。", "Bù yuǎn, zǒu wǔ fēnzhōng jiù dào le.", "Not far; walk five minutes and you've arrived."), "directions.metro", { note: "就 + 到 = 'arrive in no time'. 就到了 adds the change-of-state 了." }),
				more("r3", 1, L("你一个人来旅游吗？", "Nǐ yí gè rén lái lǚyóu ma?", "Are you travelling alone?"), "directions.metro", { note: "A friendly extra question. You can answer 是 or 不是 while walking." }),
				huh("r4", 1, L("啊？什么？", "Á? Shénme?", "Huh? What?"), { note: "She did not catch your question. Point at the bank and repeat 银行." }),
			],
		}),
		step({
			id: "directions.metro", leg: "Metro", title: "At the ticket window", who: STAFF,
			scene: "The station is busy. The ticket machines have queues, so you join the service window instead.",
			say: L("你好，去哪儿？", "Nǐ hǎo, qù nǎr?", "Hello, where are you going?"),
			options: [
				say("place", L("我去王府井。", "Wǒ qù Wángfǔjǐng.", "I'm going to Wangfujing."), "neutral", "Place names go straight after 去. The clerk needs the destination, nothing else."),
				say("line", L("去王府井，坐几号线？", "Qù Wángfǔjǐng, zuò jǐ hào xiàn?", "To Wangfujing: which line?"), "neutral", "Asks the line number at the same time as naming the stop.", { grammar: ["几 + measure word", "几 asks for a small number: 几号线 (which line), 几张 (how many tickets), 几点 (what time)."] }),
				say("how", L("请问，怎么买票？", "Qǐngwèn, zěnme mǎi piào?", "Excuse me, how do I buy a ticket?"), "polite", "Use this if the machines defeat you. 怎么 + verb asks how to do something."),
				say("phone", L("可以用手机买票吗？", "Kěyǐ yòng shǒujī mǎi piào ma?", "Can I buy a ticket with my phone?", ), "neutral", "Most Chinese metros accept a QR code from Alipay or WeChat; ask before queueing.", { grammar: ["可以 … 吗", "可以 + verb + 吗 asks whether something is allowed or possible; the answer is 可以 or 不可以."] }),
			],
			avoid: [
				no("ma", "grammar", L("我去王府井吗？", "Wǒ qù Wángfǔjǐng ma?", "Am I going to Wangfujing?"), "吗 turns your statement into a question about your own plans. Say it without 吗, or ask 去王府井怎么走？", { heard: "She blinks, then asks: 你去不去？", instead: "place" }),
				no("topic", "grammar", L("王府井，去。", "Wángfǔjǐng, qù.", "Wangfujing, go."), "Dropping 我 is fine; dropping the whole frame is not. Say 我去王府井 or 去王府井.", { heard: "She works it out and prints a ticket anyway.", instead: "place" }),
			],
			hear: [
				hear("r1", 7, L("坐一号线，五块。", "Zuò yī hào xiàn, wǔ kuài.", "Take Line 1. Five yuan."), "directions.metro-pay", { note: "一号线 = Line 1. 坐 + line is how you say 'take the … line'." }),
				fast("r2", 2, L("一号线，五块，那边买票。", "Yī hào xiàn, wǔ kuài, nàbiān mǎi piào.", "Line 1, five yuan, buy over there."), L("坐一号线，五块。在那边买票。", "Zuò yī hào xiàn, wǔ kuài. Zài nàbiān mǎi piào.", "Take Line 1; it's five yuan. Buy the ticket over there."), "directions.metro-pay", { note: "The three facts arrive in a burst. 那边 points; look where the hand goes." }),
				more("r3", 1, L("王府井？一号线，这边走。", "Wángfǔjǐng? Yī hào xiàn, zhèbiān zǒu.", "Wangfujing? Line 1, this way."), "directions.metro-pay", { note: "A short confirmation plus a direction. 这边走 = 'walk this way'." }),
				huh("r4", 1, L("哪儿？你再说一遍。", "Nǎr? Nǐ zài shuō yí biàn.", "Where? Say it again."), { note: "Place names are the hardest part. Show the characters on your phone." }),
			],
		}),
		step({
			id: "directions.metro-pay", leg: "Metro", title: "How many tickets?", who: STAFF,
			scene: "She taps the screen and looks up for the number of tickets.",
			say: L("一号线，五块。要几张？", "Yī hào xiàn, wǔ kuài. Yào jǐ zhāng?", "Line 1, five yuan. How many tickets?"),
			options: [
				say("one", L("一张。", "Yì zhāng.", "One."), "casual", "Tickets are flat: 张. 一 is yì before the first tone of 张.", { grammar: ["一 before a tone", "一 is yī alone, yì before a 1st, 2nd or 3rd tone (一张, 一杯), and yí before a 4th tone (一个)."] }),
				say("two", L("两张，谢谢。", "Liǎng zhāng, xièxie.", "Two, thanks."), "casual", "两, not 二, before a measure word."),
				say("change", L("我只有一百块，可以找钱吗？", "Wǒ zhǐ yǒu yì bǎi kuài, kěyǐ zhǎo qián ma?", "I only have a hundred; can you give change?"), "polite", "只 + 有 = 'only have'. 找钱 = give change (the same 找 as 'look for').", { grammar: ["只 + verb", "只 'only' goes before the verb or 有: 我只有一百块, 我只买一张."] }),
				say("scan", L("我可以扫码吗？", "Wǒ kěyǐ sǎo mǎ ma?", "Can I scan to pay?"), "neutral", "扫码 is the standard phrase at every counter and machine."),
			],
			avoid: [
				no("ge", "measure-word", L("一个票。", "Yí gè piào.", "One ticket."), "Tickets are 张, not 个. 一个票 is understood but immediately marks you as a beginner.", { heard: "She prints one anyway and says 一张 back.", instead: "one" }),
				no("ren", "measure-word", L("一张人。", "Yì zhāng rén.", "One flat person."), "张 counts flat things, not people. For people it is 一个人, or politely 一位.", { heard: "She laughs despite herself.", instead: "one" }),
			],
			hear: [
				hear("r1", 8, L("好，这是你的票。站台在下面。", "Hǎo, zhè shì nǐ de piào. Zhàntái zài xiàmiàn.", "OK, here's your ticket. The platform is downstairs."), "directions.platform"),
				fast("r2", 2, L("好，一张。给你票。", "Hǎo, yì zhāng. Gěi nǐ piào.", "OK, one. Here's your ticket."), L("好，一张票。给你。", "Hǎo, yì zhāng piào. Gěi nǐ.", "OK, one ticket. Here you are."), "directions.platform"),
				huh("r3", 1, L("几张？", "Jǐ zhāng?", "How many?"), { note: "She only needs the number. Hold up one finger and say 一张." }),
			],
		}),
		step({
			id: "directions.platform", leg: "Metro", title: "Which way?", who: STAFF,
			scene: "Down the escalator, the concourse splits left and right. A station worker in a yellow vest is directing the crowd.",
			say: L("一号线在下面，往东走。", "Yī hào xiàn zài xiàmiàn, wǎng dōng zǒu.", "Line 1 is downstairs; go east."),
			options: [
				say("thanks", L("好的，谢谢！", "Hǎo de, xièxie!", "OK, thanks!"), "casual", "Enough when the way is obvious."),
				say("stops", L("到王府井有几站？", "Dào Wángfǔjǐng yǒu jǐ zhàn?", "How many stops to Wangfujing?"), "neutral", "站 counts stops as well as stations. 几站 = how many stops.", { grammar: ["到 + place + 有几站", "到王府井有几站? 'To Wangfujing, how many stops are there?' 到 marks the destination, 有 the existence."] }),
				say("direction", L("往东是左边吗？", "Wǎng dōng shì zuǒbiān ma?", "Is east on the left?"), "neutral", "Checks the compass against your body, which is what actually matters underground."),
				say("train", L("车几分钟一班？", "Chē jǐ fēnzhōng yì bān?", "How often does the train come?"), "neutral", "班 counts scheduled runs: trains, flights, buses.", { grammar: ["几分钟一班", "Number + 分钟 + 一班 means 'one every N minutes': 五分钟一班, 十分钟一班."] }),
			],
			avoid: [
				no("east", "word-choice", L("东边在哪儿？", "Dōngbiān zài nǎr?", "Where is the east side?"), "Asking where 'east' is makes no sense on a concourse. Ask 往东怎么走 or 哪边是东.", { heard: "He points vaguely and turns back to the crowd.", instead: "direction" }),
				no("line", "off-topic", L("我坐几号线？", "Wǒ zuò jǐ hào xiàn?", "Which line do I take?"), "You were just told Line 1. Asking again wastes the one question you have with a busy worker.", { heard: "一号线！He points at the sign.", instead: "stops" }),
			],
			hear: [
				finish("r1", 7, L("三站。上车吧。", "Sān zhàn. Shàng chē ba.", "Three stops. Get on."), { title: "On the train", text: "Three stops, one change of direction, and the doors close behind you. You asked a stranger for help, understood the route, and bought the right ticket: the whole metro system is now yours.", outcome: "great", nextChain: "market" }),
				finish("r2", 2, L("三站就到，快上车。", "Sān zhàn jiù dào, kuài shàng chē.", "Three stops and you're there; get on."), { title: "On the train", text: "Three stops, doors closing, and you are on. The city's underground is no longer a mystery.", outcome: "great", nextChain: "market" }, { slow: L("三站就到了，快上车吧。", "Sān zhàn jiù dào le, kuài shàng chē ba.", "Three stops and you've arrived; hurry and get on.") }),
				finish("r3", 1, L("这趟车不到王府井，要换乘。", "Zhè tàng chē bú dào Wángfǔjǐng, yào huànchéng.", "This train doesn't go to Wangfujing; you need to change."), { title: "A change of plan", text: "You catch the announcement in time, change at the next station, and still arrive. Reading the signs and asking again saved you.", outcome: "ok", nextChain: "market" }, { kind: "surprise" }),
				huh("r4", 1, L("啊？往东，那边。", "Á? Wǎng dōng, nàbiān.", "Huh? East, over there."), { note: "He repeats with a pointing hand. Follow the hand, not the word." }),
			],
		}),
	],
};
