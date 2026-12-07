import { L, fast, finish, hear, huh, more, no, say, step, twist } from "../dsl.ts";
import type { Chain } from "../types.ts";

const VENDOR = "Market vendor";

export const market: Chain = {
	id: "market", title: "Haggling at the market", level: 2, after: "directions",
	blurb: "A silk scarf, a price that is not the price, and the small dance of walking away without actually leaving.",
	start: "market.stall", legs: ["Stall", "Bargain", "Pay"],
	steps: [
		step({
			id: "market.stall", leg: "Stall", title: "Looking at scarves", who: VENDOR,
			scene: "A tourist market. Silk scarves in every colour hang from a frame. The vendor notices you slowing down.",
			say: L("你好，想看什么？", "Nǐ hǎo, xiǎng kàn shénme?", "Hello, what would you like to look at?"),
			options: [
				say("price", L("这条围巾多少钱？", "Zhè tiáo wéijīn duōshao qián?", "How much is this scarf?"), "neutral", "条 counts long things like scarves, ties and trousers. 这 + 条 = 'this one'.", { grammar: ["这 + measure word + noun", "A demonstrative cannot sit straight on a noun: 这围巾 is wrong; say 这条围巾 or 这个."] }),
				say("look", L("我先看看。", "Wǒ xiān kàn kan.", "I'll just have a look first."), "casual", "The standard browsing line. 先 'first' plus the softened 看看 buys you time without committing.", { grammar: ["Verb reduplication", "看看, 试试, 问问 soften an action and make it casual: 'have a look', 'give it a try'. The second syllable is neutral."] }),
				say("silk", L("这是真丝的吗？", "Zhè shì zhēnsī de ma?", "Is this real silk?"), "neutral", "Asks about the material before the price, which changes how you bargain.", { grammar: ["是 … 的", "是 … 的 frames a fact about the thing: 这是真丝的吗? The answer is 是 or 不是."] }),
				say("gift", L("我想买一条送给朋友。", "Wǒ xiǎng mǎi yì tiáo sòng gěi péngyou.", "I'd like to buy one as a gift for a friend."), "neutral", "Saying it is a gift gives you a reason to care about quality — and a reason to ask for a better price.", { grammar: ["送给 + person", "送给 combines 送 'give as a gift' with 给 'to': 送给朋友 'give it to a friend'."] }),
			],
			avoid: [
				no("order", "grammar", L("多少钱这个？", "Duōshao qián zhège?", "How much this?"), "The subject comes before the price question. Say 这个多少钱? or 这条多少钱?", { heard: "She answers anyway: 这个三百八。", instead: "price" }),
				no("ma", "grammar", L("我要一条围巾吗？", "Wǒ yào yì tiáo wéijīn ma?", "Do I want a scarf?"), "吗 turns your intention into a question about yourself. Say 我要一条围巾 without 吗.", { heard: "She smiles: 你要不要？", instead: "price" }),
			],
			hear: [
				hear("r1", 6, L("这条啊，三百八。手工的。", "Zhè tiáo a, sān bǎi bā. Shǒugōng de.", "This one? Three hundred and eighty. It's handmade."), "market.price"),
				fast("r2", 2, L("三百八，真丝的，手工的。", "Sān bǎi bā, zhēnsī de, shǒugōng de.", "Three eighty, real silk, handmade."), L("这条三百八十块，是真丝的，手工的。", "Zhè tiáo sān bǎi bāshí kuài, shì zhēnsī de, shǒugōng de.", "This one is three hundred and eighty yuan; it's real silk and handmade."), "market.price", { note: "Prices are said in short forms: 三百八 = 三百八十. 块 is often dropped." }),
				more("r3", 1, L("真丝的，不贵。三百八。", "Zhēnsī de, bú guì. Sān bǎi bā.", "Real silk, not expensive. Three eighty."), "market.price"),
				huh("r4", 1, L("哪条？这条？", "Nǎ tiáo? Zhè tiáo?", "Which one? This one?"), { note: "Point at the scarf and say 这条." }),
			],
		}),
		step({
			id: "market.price", leg: "Bargain", title: "Three hundred and eighty", who: VENDOR,
			scene: "She lifts the scarf off the rail and holds it against the light so you can see the weave.",
			say: L("这条三百八。", "Zhè tiáo sān bǎi bā.", "This one is three hundred and eighty."),
			options: [
				say("expensive", L("太贵了！能便宜一点儿吗？", "Tài guì le! Néng piányi yìdiǎnr ma?", "That's too expensive! Could you make it a bit cheaper?"), "casual", "The opening move. 太 … 了 = 'too …'; 能 … 吗 asks whether she can.", { grammar: ["太 + adjective + 了", "太贵了 is the standard complaint: too expensive. 太 … 了 frames an extreme; without 了 it sounds unfinished."] }),
				say("lower", L("两百五，可以吗？", "Liǎng bǎi wǔ, kěyǐ ma?", "Two hundred and fifty, OK?"), "casual", "Names your price straight away. 两百五 is 250; the last digit is understood.", { grammar: ["Short numbers", "两百五 = 两百五十. In prices the final 十 is often dropped: 一百二 (120), 三百八 (380)."] }),
				say("floor", L("老板，最低多少钱？", "Lǎobǎn, zuìdī duōshao qián?", "Boss, what's your lowest price?"), "casual", "Asks her to skip the game. 老板 is friendly and normal in a market.", { grammar: ["最 + adjective", "最 makes a superlative: 最低 'lowest', 最好 'best', 最后 'last'. 最低多少钱 is a set bargaining phrase."] }),
				say("quality", L("质量怎么样？", "Zhìliàng zěnmeyàng?", "How's the quality?"), "neutral", "Questions the value rather than the number. A useful pause before naming a price."),
				say("walk", L("太贵了，我再看看。", "Tài guì le, wǒ zài kàn kan.", "Too expensive; I'll look around a bit more."), "casual", "The classic walk-away. 再 + verb = 'do it again / some more'.", { grammar: ["再 + verb", "再 means 'again' or 'more' for a future action: 再看看 'look around some more', 再便宜一点儿 'a bit cheaper still'."] }),
			],
			avoid: [
				no("le", "grammar", L("太贵吗？", "Tài guì ma?", "Too expensive?"), "太 needs 了: 太贵了. Without it the complaint loses its force and sounds like a genuine question.", { heard: "She hears a question, not a complaint, and nods.", instead: "expensive" }),
				no("bare", "rude", L("便宜！", "Piányi!", "Cheap!"), "A bare adjective shouted at a vendor sounds like an order. Say 能便宜一点儿吗?", { heard: "She ignores it and keeps folding scarves.", instead: "expensive" }),
				no("lowball", "wrong-register", L("三百八太贵了，三十八吧。", "Sān bǎi bā tài guì le, sānshí bā ba.", "Three eighty is too expensive; thirty-eight."), "A tenth of the asking price is not a counter-offer, it is an insult. Open at about two-thirds.", { heard: "She laughs without warmth and turns away.", instead: "lower" }),
			],
			hear: [
				hear("r1", 6, L("便宜不了。你说多少？", "Piányi bu liǎo. Nǐ shuō duōshao?", "I can't go cheaper. How much do you say?"), "market.haggle", { note: "V + 不了 = 'cannot manage to V': 便宜不了 'can't be cheaper'. She is inviting your number." }),
				fast("r2", 2, L("这是真丝的，不能便宜。", "Zhè shì zhēnsī de, bù néng piányi.", "It's real silk; I can't make it cheaper."), L("这是真丝的，不能便宜了。", "Zhè shì zhēnsī de, bù néng piányi le.", "It's real silk; it can't get any cheaper."), "market.haggle"),
				twist("r3", 1, L("三百八还贵？你看看这个质量。", "Sān bǎi bā hái guì? Nǐ kàn kan zhège zhìliàng.", "Three eighty is still too expensive? Look at this quality."), "market.haggle", { note: "She defends the price. This is part of the ritual; do not take it personally." }),
				huh("r4", 1, L("多少？你要多少？", "Duōshao? Nǐ yào duōshao?", "How much? How much do you want?"), { note: "She wants a number. Hold up fingers and say 两百五." }),
			],
		}),
		step({
			id: "market.haggle", leg: "Bargain", title: "Naming a price", who: VENDOR,
			scene: "She folds her arms, but she is still listening.",
			say: L("你说多少？", "Nǐ shuō duōshao?", "How much do you say?"),
			options: [
				say("two", L("两百，行不行？", "Liǎng bǎi, xíng bu xíng?", "Two hundred — will that work?"), "casual", "A-不-A on 行 asks 'does it work?'. Low, but not insulting.", { grammar: ["A 不 A", "行不行, 好不好, 贵不贵: repeating the verb or adjective around 不 makes a yes/no question."] }),
				say("twofive", L("两百五，我马上买。", "Liǎng bǎi wǔ, wǒ mǎshàng mǎi.", "Two fifty and I'll buy it right now."), "casual", "Adds an incentive: immediate purchase. 马上 = right away."),
				say("bundle", L("我买两条，五百，怎么样？", "Wǒ mǎi liǎng tiáo, wǔ bǎi, zěnmeyàng?", "I'll take two for five hundred — how about that?"), "casual", "Bundling is the strongest move in a market. 怎么样 asks for her reaction.", { grammar: ["怎么样", "怎么样 at the end of an offer is 'how about it?'. It is softer than 可以吗."] }),
				say("leave", L("两百五不行就算了，谢谢。", "Liǎng bǎi wǔ bù xíng jiù suàn le, xièxie.", "If two fifty doesn't work, never mind. Thanks."), "casual", "A polite walk-away. 就算了 = 'then forget it'. Often brings the price down before you reach the next stall.", { grammar: ["就 … 了", "不行就算了 'if it doesn't work, then it's settled/dropped'. 就 marks the natural consequence."] }),
			],
			avoid: [
				no("threat", "rude", L("两百五，不卖我走。", "Liǎng bǎi wǔ, bù mài wǒ zǒu.", "Two fifty, or I leave."), "The threat is too blunt; it corners her. Say 不行就算了 and actually start to leave.", { heard: "She shrugs: 走吧。", instead: "leave" }),
				no("fake", "rude", L("这是假的吧？", "Zhè shì jiǎ de ba?", "This is fake, isn't it?"), "Accusing a vendor of selling fakes ends the friendly frame. Ask about the material instead.", { heard: "Her face closes. 真的，真丝的。", instead: "leave" }),
			],
			hear: [
				hear("r1", 5, L("两百太低了。两百八，最低了。", "Liǎng bǎi tài dī le. Liǎng bǎi bā, zuìdī le.", "Two hundred is too low. Two eighty, that's the lowest."), "market.deal"),
				hear("r2", 2, L("三百，不能再低了。", "Sān bǎi, bù néng zài dī le.", "Three hundred; I can't go lower."), "market.deal", { weightFor: { two: 3 } }),
				hear("r3", 3, L("两条五百五，好吧？", "Liǎng tiáo wǔ bǎi wǔ, hǎo ba?", "Two for five fifty, OK?"), "market.deal", { weightFor: { bundle: 8 } }),
				fast("r4", 2, L("最低两百八，要就拿走。", "Zuìdī liǎng bǎi bā, yào jiù ná zǒu.", "Two eighty is the lowest; take it if you want it."), L("最低两百八，你要的话就拿走。", "Zuìdī liǎng bǎi bā, nǐ yào de huà jiù ná zǒu.", "Two eighty is the lowest; if you want it, take it."), "market.deal", { note: "要就拿走 drops the subject and the 的话: 'want it, take it'." }),
				huh("r5", 1, L("多少？你说多少？", "Duōshao? Nǐ shuō duōshao?", "How much? How much did you say?"), { note: "Say the number alone, clearly: liǎng bǎi wǔ." }),
			],
		}),
		step({
			id: "market.deal", leg: "Pay", title: "Deal", who: VENDOR,
			scene: "She sighs, folds the scarf, and holds out her hand for the money.",
			say: L("好吧，两百八，给你。", "Hǎo ba, liǎng bǎi bā, gěi nǐ.", "Fine, two eighty. Here you are."),
			options: [
				say("thanks", L("好，谢谢老板！", "Hǎo, xièxie lǎobǎn!", "Great, thanks boss!"), "casual", "Thanks plus 老板 closes the deal warmly. A little warmth buys goodwill for next time."),
				say("scan", L("可以扫码吗？", "Kěyǐ sǎo mǎ ma?", "Can I scan to pay?"), "neutral", "Most stalls take QR payment; ask before you dig for cash."),
				say("bag", L("请给我一个袋子。", "Qǐng gěi wǒ yí gè dàizi.", "Please give me a bag."), "polite", "A bag is often assumed, but asking is fine. 一个袋子: 个 for bags.", { grammar: ["请 + 给 + person + thing", "请 gěi wǒ yí gè dàizi: 'please give me a bag'. The thing comes after the person."] }),
				say("check", L("我可以打开看看吗？", "Wǒ kěyǐ dǎkāi kàn kan ma?", "May I open it and have a look?"), "polite", "Opening it before paying is normal for silk. 打开 + 看看 = two verbs in sequence."),
			],
			avoid: [
				no("again", "wrong-register", L("两百五行不行？", "Liǎng bǎi wǔ xíng bu xíng?", "Would two fifty work?"), "You already agreed at two eighty. Re-opening the price after a deal reads as bad faith.", { heard: "She stops wrapping it: 说好了两百八。", instead: "thanks" }),
				no("overpay", "literal", L("给你三百。", "Gěi nǐ sān bǎi.", "Here's three hundred."), "Overpaying without asking for change invites her to keep it. Say 给你三百，找我二十.", { heard: "She takes it and waits to see if you ask for change.", instead: "thanks" }),
			],
			hear: [
				finish("r1", 8, L("好，扫码吧。欢迎下次再来！", "Hǎo, sǎo mǎ ba. Huānyíng xià cì zài lái!", "OK, scan here. Come again next time!"), { title: "Scarf bought", text: "You paid two eighty for a scarf that started at three eighty, and you did it without a single English word. The market is now a place you can operate in.", outcome: "great", nextChain: "friend" }),
				finish("r2", 2, L("扫码扫码，下次再来！", "Sǎo mǎ sǎo mǎ, xià cì zài lái!", "Scan, scan — come again!"), { title: "Scarf bought", text: "The QR code beeps, the scarf goes in the bag, and the vendor is already greeting the next customer. A clean, adult transaction.", outcome: "great", nextChain: "friend" }, { slow: L("好，扫码吧。欢迎下次再来！", "Hǎo, sǎo mǎ ba. Huānyíng xià cì zài lái!", "OK, scan here. Come again next time!") }),
				huh("r3", 1, L("什么？扫码还是现金？", "Shénme? Sǎo mǎ háishi xiànjīn?", "What? Scan or cash?"), { note: "Say 扫码 clearly, or hold up your phone." }),
			],
		}),
	],
};
