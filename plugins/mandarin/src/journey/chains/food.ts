import { L, fast, finish, hear, huh, more, no, say, step, twist } from "../dsl.ts";
import type { Chain } from "../types.ts";

export const food: Chain = {
	id: "food", title: "Eating in the city", level: 1, after: "arrive",
	blurb: "A jianbing from a street cart, a bubble tea with the sugar just right, then a proper sit-down meal and the bill.",
	start: "food.stall", legs: ["Street stall", "Bubble tea", "Restaurant"],
	steps: [
		step({
			id: "food.stall", leg: "Street stall", title: "At the jianbing cart", who: "Vendor",
			scene: "Morning rush. A vendor spreads batter on a round griddle, cracks an egg, and glances up at you.",
			say: L("你好，吃什么？", "Nǐ hǎo, chī shénme?", "Hi, what will you have?"),
			options: [
				say("want", L("我要一个煎饼。", "Wǒ yào yí gè jiānbing.", "I'll have a jianbing."), "neutral", "要 + number + measure word + food is the standard order.", { grammar: ["Number + measure word + noun", "Chinese puts the number and measure word BEFORE the noun: 一个煎饼, never 煎饼一个."] }),
				say("lai", L("来一个煎饼。", "Lái yí gè jiānbing.", "One jianbing, please."), "casual", "来 + quantity + thing is how people actually order ('bring me one'). Quick and local."),
				say("thanks", L("一个煎饼，谢谢。", "Yí gè jiānbing, xièxie.", "One jianbing, thanks."), "casual", "Number, item, thanks. Hard to get wrong."),
				say("what", L("这是什么？", "Zhè shì shénme?", "What's this?"), "casual", "Point and ask. Vendors are used to it, and it earns you a new word."),
				say("nochili", L("我想要一个煎饼，不要辣。", "Wǒ xiǎng yào yí gè jiānbing, bú yào là.", "I'd like a jianbing, no chili."), "polite", "Orders and changes in one go: 不要 + ingredient cancels it.", { grammar: ["不要 + noun", "Use 不要 (not 没) to refuse something in an order: 不要辣, 不要葱, no chili, no scallion."] }),
			],
			avoid: [
				no("order", "grammar", L("我要煎饼一个。", "Wǒ yào jiānbing yí gè.", "I want jianbing one."), "The measure phrase goes before the noun. This order is English-style and sounds broken.", { heard: "He grins and says it back: 一个煎饼.", instead: "want" }),
				no("bei", "measure-word", L("我要一杯煎饼。", "Wǒ yào yì bēi jiānbing.", "I want a cup of jianbing."), "杯 is for liquids in cups. A jianbing is a folded crêpe: 个 (or 套) is right.", { heard: "'一个!' He laughs and keeps cooking.", instead: "want" }),
			],
			hear: [
				hear("r1", 6, L("好。要辣吗？要加蛋吗？", "Hǎo. Yào là ma? Yào jiā dàn ma?", "OK. Chili? Want an egg added?"), "food.extras"),
				fast("r2", 2, L("辣不辣？加不加蛋？", "Là bu là? Jiā bu jiā dàn?", "Spicy or not? Egg or not?"), L("要辣吗？要加蛋吗？", "Yào là ma? Yào jiā dàn ma?", "Chili? Want an egg added?"), "food.extras", { note: "A-不-A is the spoken yes/no question: 辣不辣 = 辣吗. Answer with the verb or its negative." }),
				huh("r3", 1, L("什么？", "Shénme?", "What?"), { note: "Noisy street. Say the order again, short and slow: 一个煎饼." }),
			],
		}),
		step({
			id: "food.extras", leg: "Street stall", title: "Chili? Egg?", who: "Vendor",
			scene: "The batter is set. He holds the chili sauce brush over it and waits.",
			say: L("要辣吗？要加蛋吗？", "Yào là ma? Yào jiā dàn ma?", "Chili? Want an egg added?"),
			options: [
				say("both", L("要辣，加一个蛋。", "Yào là, jiā yí gè dàn.", "Chili, and add an egg."), "casual", "Answer each question with its verb: 要 for the chili, 加 for the egg.", { grammar: ["Answer with the verb", "Chinese answers yes/no questions by repeating the verb: 要 (yes) / 不要 (no); 加 / 不加."] }),
				say("noegg", L("不要辣，加蛋。", "Bú yào là, jiā dàn.", "No chili, add egg."), "casual", "不 becomes bú before 4th tone (不要)."),
				say("none", L("不要辣，不加蛋。", "Bú yào là, bù jiā dàn.", "No chili, no egg."), "casual", "Plain. 不 before 加 (1st tone) stays bù."),
				say("little", L("少放点儿辣。", "Shǎo fàng diǎnr là.", "Go easy on the chili."), "casual", "少 + verb = 'do less of it'. Good for a first jianbing.", { grammar: ["少 + verb", "少 before a verb asks for less: 少放辣 'put less chili', 少吃点儿 'eat a bit less'."] }),
			],
			avoid: [
				no("meiyou", "grammar", L("没辣。", "Méi là.", "Not spicy."), "没 negates 有 or a completed action. To refuse an ingredient in an order, use 不要.", { heard: "'什么？没辣?' He looks puzzled, then guesses.", instead: "none" }),
				no("like", "word-choice", L("我不喜欢辣。", "Wǒ bù xǐhuan là.", "I don't like spicy."), "Understood, but it is a preference, not an order. He may still ask you again.", { heard: "'Oh, no chili?' He asks again to make sure.", instead: "none" }),
			],
			hear: [
				hear("r1", 7, L("好。八块。扫码还是现金？", "Hǎo. Bā kuài. Sǎo mǎ háishi xiànjīn?", "OK. Eight yuan. Scan or cash?"), "food.stall-pay"),
				fast("r2", 2, L("行，八块，扫码现金？", "Xíng, bā kuài, sǎo mǎ xiànjīn?", "Sure, eight, scan or cash?"), L("好。八块。扫码还是现金？", "Hǎo. Bā kuài. Sǎo mǎ háishi xiànjīn?", "OK. Eight yuan. Scan or cash?"), "food.stall-pay"),
				huh("r3", 1, L("要不要辣？", "Yào bu yào là?", "Chili or not?"), { note: "He did not catch your answer. Say 要 or 不要 clearly." }),
			],
		}),
		step({
			id: "food.stall-pay", leg: "Street stall", title: "Scan or cash?", who: "Vendor",
			scene: "He wraps the jianbing in paper, a QR code taped to the cart.",
			say: L("八块。扫码还是现金？", "Bā kuài. Sǎo mǎ háishi xiànjīn?", "Eight yuan. Scan or cash?"),
			options: [
				say("scan", L("扫码。", "Sǎo mǎ.", "Scan."), "casual", "One word answers the 'A or B' question: pick one."),
				say("cash", L("现金，给你十块。", "Xiànjīn, gěi nǐ shí kuài.", "Cash; here's ten."), "casual", "Name the method, then hand over a note.", { grammar: ["A 还是 B", "还是 offers a choice inside a question ('A or B'). In the answer, just say your pick."] }),
				say("alipay", L("可以用支付宝吗？", "Kěyǐ yòng Zhīfùbǎo ma?", "Can I use Alipay?"), "neutral", "Foreign cards can be linked to Alipay or WeChat Pay; many stalls only take those."),
			],
			avoid: [
				no("both", "grammar", L("是。", "Shì.", "Yes."), "还是 asks you to choose. 是 is not a choice and he will ask again.", { heard: "'扫码还是现金?' He asks again.", instead: "scan" }),
				no("expensive", "wrong-register", L("八块？太贵了！", "Bā kuài? Tài guì le!", "Eight yuan? Too expensive!"), "Street-food prices are fixed and cheap. Haggling here comes across as petty.", { heard: "He shrugs: 就这个价。", instead: "scan" }),
			],
			hear: [
				hear("r1", 7, L("好了，给你。小心烫！", "Hǎo le, gěi nǐ. Xiǎoxīn tàng!", "Done, here you go. Careful, it's hot!"), "food.tea", { note: "小心烫 = 'watch out, hot'. You will hear 小心 a lot." }),
				fast("r2", 2, L("好了好了，拿好，小心烫啊！", "Hǎo le hǎo le, ná hǎo, xiǎoxīn tàng a!", "Done, hold it tight, careful hot!"), L("好了，给你。小心烫！", "Hǎo le, gěi nǐ. Xiǎoxīn tàng!", "Done, here you go. Careful, it's hot!"), "food.tea"),
				huh("r3", 1, L("什么？扫码还是现金？", "Shénme? Sǎo mǎ háishi xiànjīn?", "What? Scan or cash?"), { note: "Pick one and say it more clearly." }),
			],
		}),
		step({
			id: "food.tea", leg: "Bubble tea", title: "Ordering bubble tea", who: "Tea shop staff",
			scene: "You spot a bubble-tea shop on the corner. The cashier looks up from the ordering screen.",
			say: L("你好，喝什么？", "Nǐ hǎo, hē shénme?", "Hi, what will you drink?"),
			options: [
				say("naicha", L("我要一杯奶茶。", "Wǒ yào yì bēi nǎichá.", "I'll have a milk tea."), "neutral", "杯 is the measure word for drinks in cups. 一 before 1st tone is yì.", { grammar: ["杯 for drinks", "Cups and glasses of drink: 一杯奶茶, 两杯水. Bottles take 瓶, bowls 碗."] }),
				say("pearl", L("一杯珍珠奶茶，谢谢。", "Yì bēi zhēnzhū nǎichá, xièxie.", "One pearl milk tea, thanks."), "casual", "珍珠奶茶 is bubble tea by name: 'pearl milk tea'."),
				say("lai", L("来一杯奶茶。", "Lái yì bēi nǎichá.", "One milk tea, please."), "casual", "The same 来 + quantity + thing order as at the cart."),
				say("recommend", L("有什么推荐的吗？", "Yǒu shénme tuījiàn de ma?", "Any recommendations?"), "polite", "A good opener when the menu is huge. 推荐 = recommend."),
			],
			avoid: [
				no("ge", "measure-word", L("我要一个奶茶。", "Wǒ yào yí gè nǎichá.", "I want one milk tea."), "Understood and heard daily, but 杯 is the measure for cup drinks. Use 杯 until you are fluent.", { heard: "Fine; no one blinks.", instead: "naicha" }),
				no("ping", "measure-word", L("我要一瓶奶茶。", "Wǒ yào yì píng nǎichá.", "I want a bottle of milk tea."), "瓶 is for bottled drinks. Here the tea is served in a cup, so 杯.", { heard: "'一杯?' She holds up a cup.", instead: "naicha" }),
			],
			hear: [
				hear("r1", 6, L("好。要几分糖？要冰的还是热的？", "Hǎo. Yào jǐ fēn táng? Yào bīng de háishi rè de?", "OK. How much sugar? Iced or hot?"), "food.tea-custom"),
				fast("r2", 2, L("几分糖？冰的热的？", "Jǐ fēn táng? Bīng de rè de?", "How much sugar? Iced or hot?"), L("要几分糖？要冰的还是热的？", "Yào jǐ fēn táng? Yào bīng de háishi rè de?", "How much sugar? Iced or hot?"), "food.tea-custom"),
				twist("r3", 1, L("要加珍珠吗？", "Yào jiā zhēnzhū ma?", "Want pearls added?"), "food.tea-custom", { weightFor: { pearl: 0 }, note: "加 + topping is how you add pearls, pudding, etc." }),
				huh("r4", 1, L("什么？再说一遍。", "Shénme? Zài shuō yí biàn.", "What? Say it again."), { note: "Name the drink slowly: nǎi-chá (3rd, 2nd)." }),
			],
		}),
		step({
			id: "food.tea-custom", leg: "Bubble tea", title: "Sugar and ice", who: "Tea shop staff",
			scene: "On the menu: sugar 全糖 / 七分 / 半糖 / 三分 / 无糖; ice 正常冰 / 少冰 / 去冰 / 热.",
			say: L("要几分糖？要冰的还是热的？", "Yào jǐ fēn táng? Yào bīng de háishi rè de?", "How much sugar? Iced or hot?"),
			options: [
				say("half", L("半糖，少冰。", "Bàn táng, shǎo bīng.", "Half sugar, less ice."), "casual", "The classic sensible order. Sugar levels are said as 全糖 / 半糖 / 无糖, ice as 少冰 / 去冰.", { grammar: ["半 + noun", "半 'half' goes straight onto the noun: 半糖, 半个, 半天."] }),
				say("none", L("无糖，去冰。", "Wú táng, qù bīng.", "No sugar, no ice."), "casual", "无糖 'sugar-free', 去冰 'remove the ice'. Exact menu words."),
				say("full", L("全糖，正常冰。", "Quán táng, zhèngcháng bīng.", "Full sugar, regular ice."), "casual", "The default. Not recommended unless you have a sweet tooth."),
				say("hot", L("热的，三分糖。", "Rè de, sān fēn táng.", "Hot, 30% sugar."), "casual", "三分糖 = three-tenths sugar. 的 after an adjective stands for 'the … one'.", { grammar: ["Adjective + 的", "热的 means 'the hot one'. 的 after an adjective makes it stand in for a noun: 冰的, 大的, 小的."] }),
			],
			avoid: [
				no("gesugar", "measure-word", L("半个糖。", "Bàn ge táng.", "Half a sugar."), "Sugar level is 半糖, with no measure word: 半糖 is a set menu term.", { heard: "'半糖?' She confirms with the menu term.", instead: "half" }),
				no("small", "word-choice", L("我要很少很少的糖。", "Wǒ yào hěn shǎo hěn shǎo de táng.", "I want very very little sugar."), "Understandable, but nobody orders this way; the levels are fixed (三分糖, 半糖). Pick a level.", { heard: "She taps 三分糖 on the screen to confirm.", instead: "half" }),
			],
			hear: [
				hear("r1", 7, L("好的，二十五块。扫码。", "Hǎo de, èrshíwǔ kuài. Sǎo mǎ.", "OK, twenty-five yuan. Scan to pay."), "food.table", { note: "Prices are quick: 二十五 èrshíwǔ. Hold your phone to the scanner and you're done. The bubble-tea shop ends here, and a restaurant is next." }),
				fast("r2", 2, L("好嘞，二十五，扫码啊。", "Hǎo lei, èrshíwǔ, sǎo mǎ a.", "Sure, twenty-five, scan please."), L("好的，二十五块。扫码。", "Hǎo de, èrshíwǔ kuài. Sǎo mǎ.", "OK, twenty-five yuan. Scan to pay."), "food.table"),
				huh("r3", 1, L("什么？几分糖？", "Shénme? Jǐ fēn táng?", "What? How much sugar?"), { note: "Say the sugar level first; ice second." }),
			],
		}),
		step({
			id: "food.table", leg: "Restaurant", title: "A table for…", who: "Waitress",
			scene: "Lunchtime at a small noodle place. A waitress meets you at the door with a menu in her hand.",
			say: L("几位？", "Jǐ wèi?", "How many (people)?"),
			options: [
				say("one", L("一位。", "Yí wèi.", "One."), "neutral", "位 is the polite measure word for people, used by staff. Answer in kind.", { grammar: ["位 for people", "位 (wèi) is a polite measure word for people: 几位, 两位. Staff use it; for yourself you can say 一个人."] }),
				say("alone", L("就我一个人。", "Jiù wǒ yí gè rén.", "Just me."), "casual", "就 'only, just' + 一个人. Friendly and clear."),
				say("two", L("两位。", "Liǎng wèi.", "Two."), "neutral", "两 (not 二) before a measure word."),
				say("seat", L("我一个人，有位子吗？", "Wǒ yí gè rén, yǒu wèizi ma?", "I'm alone; do you have a seat?"), "polite", "Asking for a seat when the place looks full."),
			],
			avoid: [
				no("renwei", "measure-word", L("一位人。", "Yí wèi rén.", "One-polite person."), "位 already counts people; do not add 人 after it. Say 一位, or 一个人.", { heard: "She guesses what you mean and nods.", instead: "one" }),
				no("iam", "literal", L("我是一位。", "Wǒ shì yí wèi.", "I am one."), "是 plus a bare measure phrase sounds like 'I am a person-unit'. Just answer 一位.", { heard: "'一位? 这边请。'", instead: "one" }),
			],
			hear: [
				hear("r1", 6, L("好，这边请。菜单在这儿，想好了叫我。", "Hǎo, zhè biān qǐng. Càidān zài zhèr, xiǎng hǎo le jiào wǒ.", "OK, this way please. Menu's here; call me when you've decided."), "food.order"),
				fast("r2", 2, L("好的，这边请，想好了叫我。", "Hǎo de, zhè biān qǐng, xiǎng hǎo le jiào wǒ.", "OK, this way, call me when you've decided."), L("好，这边请。想好了叫我。", "Hǎo, zhè biān qǐng. Xiǎng hǎo le jiào wǒ.", "OK, this way please. Call me when you've decided."), "food.order"),
				huh("r3", 1, L("几位？一个人吗？", "Jǐ wèi? Yí gè rén ma?", "How many? Just one?"), { note: "She asks again, more simply. Nod and say 一位." }),
			],
		}),
		step({
			id: "food.order", leg: "Restaurant", title: "Ordering a meal", who: "Waitress",
			scene: "You have studied the picture menu. She returns with a pad.",
			say: L("想好了吗？吃点儿什么？", "Xiǎng hǎo le ma? Chī diǎnr shénme?", "Ready? What will you have?"),
			options: [
				say("noodles", L("我要一碗牛肉面。", "Wǒ yào yì wǎn niúròu miàn.", "I'll have a bowl of beef noodles."), "neutral", "碗 counts bowls of food. 牛肉面 is the most reliable noodle order in the country.", { grammar: ["碗 for bowls", "Soups, noodles and rice are counted in bowls: 一碗面, 两碗米饭."] }),
				say("two", L("一碗牛肉面，一碗米饭。", "Yì wǎn niúròu miàn, yì wǎn mǐfàn.", "A bowl of beef noodles and a bowl of rice."), "casual", "List items with a comma and the measure word each time."),
				say("good", L("有什么好吃的？", "Yǒu shénme hǎochī de?", "What's good?"), "casual", "好吃 = tasty (to eat). Ask this and you will usually get a house special."),
				say("point", L("这个，这个，还有这个。", "Zhège, zhège, hái yǒu zhège.", "This, this, and this."), "casual", "Pointing at the menu is completely normal."),
				say("veg", L("我不吃肉，有素菜吗？", "Wǒ bù chī ròu, yǒu sùcài ma?", "I don't eat meat; do you have vegetable dishes?"), "polite", "State the restriction and ask. 素菜 are vegetarian dishes; also ask about broth (汤)."),
			],
			avoid: [
				no("ge", "measure-word", L("我要一个牛肉面。", "Wǒ yào yí gè niúròu miàn.", "I want one beef noodles."), "个 works in a pinch, but noodles in a bowl take 碗 and the waitress will notice.", { heard: "'一碗牛肉面.' She writes it down.", instead: "noodles" }),
				no("order", "grammar", L("我要牛肉面一碗。", "Wǒ yào niúròu miàn yì wǎn.", "I want beef noodles one bowl."), "The number + measure word goes BEFORE the noun.", { heard: "She smiles and repeats it correctly.", instead: "noodles" }),
			],
			hear: [
				hear("r1", 6, L("好，请等一下。", "Hǎo, qǐng děng yíxià.", "OK, please wait a moment."), "food.pay", { note: "A short wait, and the meal. Now for the bill." }),
				fast("r2", 2, L("好嘞，稍等啊。", "Hǎo lei, shāo děng a.", "Sure, just a moment."), L("好，请等一下。", "Hǎo, qǐng děng yíxià.", "OK, please wait a moment."), "food.pay", { note: "稍等 = 'wait a bit', a very common service phrase." }),
				twist("r3", 1, L("要辣吗？", "Yào là ma?", "Spicy?"), "food.order", { weightFor: { veg: 0, good: 0 }, note: "Follow-up on spice level. Say 不要辣 or 微辣 (a little)." }),
				huh("r4", 1, L("什么？你要什么？", "Shénme? Nǐ yào shénme?", "What? What do you want?"), { note: "Point at the picture and say 这个." }),
			],
		}),
		step({
			id: "food.pay", leg: "Restaurant", title: "The bill", who: "Waitress",
			scene: "You have finished. The room has emptied; the waitress is clearing the next table.",
			say: L("还要别的吗？", "Hái yào bié de ma?", "Anything else?"),
			options: [
				say("bill", L("不要了，买单。", "Bú yào le, mǎidān.", "No thanks; the bill, please."), "casual", "买单 (mǎidān) is the everyday word for asking for the bill.", { grammar: ["不要了", "了 after 不要 marks a change of state: 'not any more'. 不要了 politely says no."] }),
				say("jiezhang", L("请结账。", "Qǐng jiézhàng.", "Please settle the bill."), "polite", "结账 is the polite, slightly formal 'check, please'."),
				say("howmuch", L("多少钱？", "Duōshao qián?", "How much?"), "casual", "Direct and understood everywhere."),
				say("thanks", L("够了，谢谢，买单。", "Gòu le, xièxie, mǎidān.", "That's enough, thanks. The bill."), "neutral", "够了 'enough' stops further offers. Pair with 谢谢 to stay polite."),
			],
			avoid: [
				no("shout", "wrong-register", L("喂！买单！", "Wèi! Mǎidān!", "Hey! Bill!"), "喂 is how you answer a phone, not how you summon staff. Use 服务员 or 你好, then 买单.", { heard: "She comes, but not warmly.", instead: "bill" }),
				no("pay", "word-choice", L("我要付钱。", "Wǒ yào fù qián.", "I want to pay money."), "Literal and stiff. Natural phrases are 买单 or 结账.", { heard: "She understands and fetches the bill.", instead: "bill" }),
			],
			hear: [
				finish("r1", 7, L("好的。一共四十八块。扫码还是现金？", "Hǎo de. Yígòng sìshí bā kuài. Sǎo mǎ háishi xiànjīn?", "OK. Forty-eight yuan in total. Scan or cash?"), { title: "Fed and paid", text: "From a street cart to a table of your own, you have ordered in Chinese three ways. Next: getting around.", outcome: "great", nextChain: "directions" }),
				fast("r2", 2, L("好，四十八，扫码现金？", "Hǎo, sìshí bā, sǎo mǎ xiànjīn?", "OK, forty-eight, scan or cash?"), L("好的。一共四十八块。扫码还是现金？", "Hǎo de. Yígòng sìshí bā kuài. Sǎo mǎ háishi xiànjīn?", "OK. Forty-eight yuan in total. Scan or cash?"), "food.pay"),
				huh("r3", 1, L("买单吗？", "Mǎidān ma?", "The bill?"), { note: "She checks. Say 对, 买单." }),
			],
		}),
	],
};
