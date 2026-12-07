/** Words used by the Journey chains that are not in the bundled starter set. `p` may list alternatives separated by "|".
 * Seed data: AI-authored and checked against CC-CEDICT by tests/journey.test.ts when the full dictionary is present. */
import type { LexEntry } from "./types.ts";

const w = (p: string, g: string, lvl: LexEntry["lvl"] = 1): LexEntry => ({ p, g, lvl });

/** Extra readings for starter words (sandhi, light tones, polyphones). Merged by `buildVocab`. */
export const EXTRA_READINGS: Record<string, string> = {
	一: "yī|yí|yì|yi", 不: "bù|bú|bu", 个: "gè|ge", 了: "le|liǎo", 好: "hǎo|hào", 还: "hái|huán", 都: "dōu|dū", 的: "de|dí|dì", 要: "yào|yāo", 没: "méi|mò", 会: "huì|kuài", 看: "kàn|kan", 点: "diǎn|dian", 些: "xiē|xie",
};

export const LEXICON: Record<string, LexEntry> = {
	// ---- arrive
	护照: w("hùzhào", "passport", 2), 您: w("nín", "you (polite)"), 给: w("gěi", "to give"), 这儿: w("zhèr", "here"), 那儿: w("nàr", "there"),
	拿: w("ná", "to take; to hold", 2), 着: w("zhe", "(continuing-action particle)", 2), 干: w("gàn", "to do (spoken)", 2), 旅游: w("lǚyóu", "to travel", 2),
	天: w("tiān", "day; sky"), 啊: w("a|á|ǎ|à", "(softening particle)"), 酒店: w("jiǔdiàn", "hotel", 2), 知道: w("zhīdào|zhīdao", "to know (a fact)", 2),
	欢迎: w("huānyíng", "welcome", 2), 再: w("zài", "again", 2), 遍: w("biàn", "time (of a whole action)", 3), 张: w("zhāng", "measure word for flat things", 2),
	手机: w("shǒujī", "mobile phone", 2), 卡: w("kǎ", "card", 2), 游客: w("yóukè", "tourist", 3), 可以: w("kěyǐ", "may; can"), 刷卡: w("shuākǎ", "to pay by card", 3),
	用: w("yòng", "to use", 2), 这个: w("zhège", "this one"), 地方: w("dìfang|dìfāng", "place", 2), 一下: w("yíxià|yīxià", "a bit; one time", 2),
	师傅: w("shīfu|shīfù", "master; driver", 2), 王府井: w("Wángfǔjǐng", "Wangfujing (Beijing shopping district)", 2), 快: w("kuài", "fast", 2),
	一点: w("yìdiǎn|yīdiǎn", "a little"), 国: w("guó", "country"), 加拿大: w("Jiānádà", "Canada", 2), 英国: w("Yīngguó", "the UK; England"), 第一次: w("dì yī cì|dì yí cì", "the first time", 2),
	对: w("duì", "right; correct"), 哦: w("ò|ó|ō", "oh"), 哪里: w("nǎlǐ", "not at all (modest reply)", 2), 只: w("zhǐ", "only", 2), 刚: w("gāng", "just (a moment ago)", 2),
	不错: w("búcuò", "not bad; pretty good", 2), 过奖: w("guòjiǎng", "to overpraise; you flatter me", 3), 到: w("dào", "to arrive"), 一共: w("yígòng|yīgòng", "altogether", 2), 付: w("fù", "to pay", 2), 百: w("bǎi", "hundred"),
	找: w("zhǎo", "to look for; to give change", 2), 发票: w("fāpiào", "receipt; invoice", 3), 扫: w("sǎo", "to scan; to sweep", 2), 码: w("mǎ", "code; number", 2),
	贵: w("guì", "expensive"), 便宜: w("piányi", "cheap"), 预订: w("yùdìng", "to reserve", 3), 订: w("dìng", "to book", 2), 网上: w("wǎngshàng", "online", 2),
	房间: w("fángjiān", "room"), 网: w("wǎng", "net; internet", 2), 办: w("bàn", "to handle; to do", 2), 入住: w("rùzhù", "to check in", 3), 请问: w("qǐngwèn", "excuse me; may I ask"),
	大卫: w("Dàwèi", "David"), 楼: w("lóu", "floor; building"), 别的: w("biéde", "other; else", 2), 问题: w("wèntí", "question; problem"), 早饭: w("zǎofàn", "breakfast"),
	电梯: w("diàntī", "lift; elevator", 2), 往: w("wǎng", "toward", 2), 右: w("yòu", "right (side)"), 密码: w("mìmǎ", "password", 3), 祝: w("zhù", "to wish", 2), 愉快: w("yúkuài", "happy; pleasant", 2),
	得: w("de", "(complement particle)", 1), 时候: w("shíhou", "time; moment"), 什么时候: w("shénme shíhou", "when"), 票: w("piào", "ticket"), 嘞: w("lei", "(cheerful final particle)", 2), 车: w("chē", "vehicle; car"), 饭: w("fàn", "meal; rice"),
	// ---- food
	还是: w("háishi", "or (in questions)", 2), 学: w("xué", "to study; to learn"), 位: w("wèi", "(polite measure word for people)", 2), 位子: w("wèizi", "seat", 2), 煎饼: w("jiānbing", "jianbing (savoury crêpe)", 2),
	辣: w("là", "spicy", 2), 加: w("jiā", "to add", 2), 蛋: w("dàn", "egg", 2), 现金: w("xiànjīn", "cash", 3), 支付宝: w("Zhīfùbǎo", "Alipay", 3), 小心: w("xiǎoxīn", "careful", 2), 烫: w("tàng", "scalding hot", 3),
	奶茶: w("nǎichá", "milk tea", 2), 杯: w("bēi", "cup; (measure word for drinks)", 2), 珍珠: w("zhēnzhū", "pearl; tapioca pearl", 3), 推荐: w("tuījiàn", "to recommend", 3), 分: w("fēn", "tenth; minute; point", 2),
	糖: w("táng", "sugar", 2), 冰: w("bīng", "ice", 2), 半: w("bàn", "half", 2), 无: w("wú", "without", 3), 全: w("quán", "whole; full", 3), 正常: w("zhèngcháng", "normal; regular", 3), 放: w("fàng", "to put; to add", 2),
	瓶: w("píng", "bottle", 2), 碗: w("wǎn", "bowl", 2), 牛肉: w("niúròu", "beef", 2), 面: w("miàn", "noodles; face", 2), 肉: w("ròu", "meat", 2), 素菜: w("sùcài", "vegetable dish", 3), 好吃: w("hǎochī", "tasty", 2),
	稍等: w("shāo děng|shāoděng", "wait a moment", 3), 喂: w("wèi", "hey; hello (on the phone)", 2), 买单: w("mǎidān", "to ask for the bill", 2), 结账: w("jiézhàng", "to settle the bill", 3), 够: w("gòu", "enough", 2),
	菜单: w("càidān", "menu", 2), 这边: w("zhèbiān|zhè biān", "this side; over here", 2), 等: w("děng", "to wait", 2), 行: w("xíng", "OK; all right", 2), 点儿: w("diǎnr", "a little; a bit", 1),
	// ---- directions
	地铁: w("dìtiě", "metro; subway", 1), 站: w("zhàn", "station; to stand", 1), 前: w("qián", "front; before", 1), 路口: w("lùkǒu", "junction; crossroads", 2), 拐: w("guǎi", "to turn", 2),
	左: w("zuǒ", "left (side)", 1), 银行: w("yínháng", "bank", 2), 旁边: w("pángbiān", "beside; next to", 2), 远: w("yuǎn", "far", 1), 近: w("jìn", "near", 2), 地图: w("dìtú", "map", 3),
	线: w("xiàn", "line", 2), 东: w("dōng", "east", 2), 西: w("xī", "west", 2), 南: w("nán", "south", 2), 北: w("běi", "north", 2), 出口: w("chūkǒu", "exit", 2), 入口: w("rùkǒu", "entrance", 2),
	售票: w("shòupiào", "ticket sales", 3), 自动: w("zìdòng", "automatic", 3), 换乘: w("huànchéng", "to change (lines)", 3), 站台: w("zhàntái", "platform", 3), 对面: w("duìmiàn", "opposite", 2),
	一直: w("yìzhí|yīzhí", "straight; continuously", 2), 走: w("zǒu", "to walk; to go", 1), 红绿灯: w("hónglǜdēng", "traffic lights", 3), 马路: w("mǎlù", "road", 2), 附近: w("fùjìn", "nearby", 2),
	最: w("zuì", "most", 2), 低: w("dī", "low", 2), 后: w("hòu", "after; behind", 1), 先: w("xiān", "first", 2), 然后: w("ránhòu", "then", 2), 过: w("guò|guo", "(experience particle); to cross", 2),
	边: w("biān", "side", 2), 外: w("wài", "outside", 1), 中: w("zhōng", "middle", 2), 迷路: w("mílù", "to get lost", 2), 英语: w("Yīngyǔ", "English (language)", 1),
	那边: w("nàbiān|nà biān", "that side; over there", 2), 下面: w("xiàmiàn", "below", 2), 左边: w("zuǒbiān", "left side", 2), 右边: w("yòubiān", "right side", 2), 后面: w("hòumiàn", "behind", 2), 里面: w("lǐmiàn", "inside", 1), 外面: w("wàimiàn", "outside", 2), 中间: w("zhōngjiān", "middle", 2),
	趟: w("tàng", "(measure word for scheduled trips)", 3), 见: w("jiàn", "to see; to meet", 1), 病: w("bìng", "illness; to be ill", 1), 别: w("bié", "do not", 1), 窗: w("chuāng", "window", 2), 难: w("nán", "difficult", 1), 东边: w("dōngbiān", "east side", 2), 挂: w("guà", "to hang; to register", 1), 事: w("shì", "matter; thing", 1), 假: w("jiǎ", "fake", 2), 真: w("zhēn", "real; truly", 1),
	// ---- friend
	李娜: w("lǐnà", "Li Na (a name)", 1), 姓: w("xìng", "surname; to be surnamed", 2), 来自: w("láizì", "to come from", 3), 老家: w("lǎojiā", "home town", 3), 公司: w("gōngsī", "company", 2),
	上班: w("shàngbān", "to go to work", 2), 大学: w("dàxué", "university", 1), 专业: w("zhuānyè", "major; speciality", 3), 程序员: w("chéngxùyuán", "programmer", 3), 设计: w("shèjì", "to design", 3),
	工程师: w("gōngchéngshī", "engineer", 3), 研究生: w("yánjiūshēng", "graduate student", 3), 半年: w("bànnián", "half a year", 2), 周末: w("zhōumò", "weekend", 2), 爱好: w("àihào", "hobby", 2),
	运动: w("yùndòng", "sport; to exercise", 2), 篮球: w("lánqiú", "basketball", 2), 爬山: w("páshān", "to hike; to climb a mountain", 2), 音乐: w("yīnyuè", "music", 1), 巴西: w("bāxī", "Brazil", 2),
	柔术: w("róushù", "jiu-jitsu", 3), 健身: w("jiànshēn", "to work out; fitness", 2), 微信: w("wēixìn", "WeChat", 2), 方便: w("fāngbiàn", "convenient", 2), 号码: w("hàomǎ", "number", 2),
	下次: w("xiàcì", "next time", 2), 一起: w("yìqǐ|yīqǐ", "together", 1), 咖啡: w("kāfēi", "coffee", 2), 平时: w("píngshí", "usually; everyday", 2), 觉得: w("juéde", "to feel; to think", 2), 意思: w("yìsi", "meaning", 2), 有意思: w("yǒu yìsi", "interesting", 2),
	班: w("bān", "class; scheduled run", 2), 设计师: w("shèjìshī", "designer", 3), 软件: w("ruǎnjiàn", "software", 3), 厉害: w("lìhai", "impressive; fierce", 3), 自学: w("zìxué", "to self-study", 3),
	开始: w("kāishǐ", "to begin", 1), 这么: w("zhème", "so; this much", 2), 才: w("cái", "only then; just", 2), 练: w("liàn", "to practise", 2), 但: w("dàn", "but", 2), 但是: w("dànshì", "but", 2),
	以后: w("yǐhòu", "afterwards", 2), 周: w("zhōu", "week", 1), 不好意思: w("bù hǎoyìsi", "excuse me; sorry", 2), 打架: w("dǎjià", "to fight; to brawl", 3), 加州: w("jiāzhōu", "California", 3),
	多伦多: w("duōlúnduō", "Toronto", 3), 伦敦: w("lúndūn", "London", 3), 飞机: w("fēijī", "airplane", 1), 长: w("cháng", "long", 1), 时间: w("shíjiān", "time", 2),
	// ---- market
	围巾: w("wéijīn", "scarf", 2), 丝绸: w("sīchóu", "silk", 3), 羊毛: w("yángmáo", "wool", 3), 卖: w("mài", "to sell", 2), 砍价: w("kǎnjià", "to haggle", 3), 包: w("bāo", "bag; to wrap", 2),
	送: w("sòng", "to give (as a gift); to see off", 2), 折: w("zhé", "discount; ten percent", 3), 质量: w("zhìliàng", "quality", 3), 真丝: w("zhēnsī", "real silk", 3), 老板: w("lǎobǎn", "boss; shopkeeper", 2),
	颜色: w("yánsè", "colour", 2), 手工: w("shǒugōng", "handmade; handwork", 3), 试: w("shì", "to try", 2), 件: w("jiàn", "(measure word for clothing/things)", 2), 套: w("tào", "set; (measure word for sets)", 3), 收: w("shōu", "to receive; to collect", 2),
	袋子: w("dàizi", "bag; sack", 2), 打开: w("dǎkāi", "to open", 2), 算: w("suàn", "to count; to be settled", 2),
	// ---- health
	不舒服: w("bù shūfu", "unwell", 2), 头疼: w("tóuténg", "headache", 2), 肚子: w("dùzi", "belly; stomach", 2), 发烧: w("fāshāo", "to have a fever", 2), 咳嗽: w("késou", "to cough", 2), 感冒: w("gǎnmào", "a cold; to catch a cold", 2),
	药: w("yào", "medicine", 1), 药店: w("yàodiàn", "pharmacy", 2), 挂号: w("guàhào", "to register (at a clinic)", 3), 内科: w("nèikē", "internal medicine", 3), 外科: w("wàikē", "surgery", 3), 大夫: w("dàifu", "doctor (spoken)", 2),
	严重: w("yánzhòng", "serious; severe", 3), 过敏: w("guòmǐn", "to be allergic", 3), 片: w("piàn", "tablet; slice", 2), 注意: w("zhùyì", "to pay attention", 2), 休息: w("xiūxi", "to rest", 1),
	开药: w("kāi yào", "to prescribe medicine", 2), 处方: w("chǔfāng", "prescription", 3), 保险: w("bǎoxiǎn", "insurance", 3), 疼: w("téng", "to hurt; painful", 1), 嗓子: w("sǎngzi", "throat; voice", 2),
	流鼻涕: w("liú bítì", "to have a runny nose", 3), 拉肚子: w("lā dùzi", "to have diarrhoea", 3), 胃: w("wèi", "stomach", 2), 体温: w("tǐwēn", "body temperature", 3), 护士: w("hùshi", "nurse", 2),
	打针: w("dǎzhēn", "to give an injection", 3), 抽血: w("chōuxuè", "to draw blood", 3), 化验: w("huàyàn", "laboratory test", 3), 结果: w("jiēguǒ", "result", 2), 药房: w("yàofáng", "hospital pharmacy", 3), 次: w("cì", "time (occurrence)", 1),
	好像: w("hǎoxiàng", "to seem; apparently", 2), 度: w("dù", "degree", 2), 治: w("zhì", "to treat; to cure", 2), 有没有: w("yǒu méiyǒu", "is there / do you have (or not)", 1), 更: w("gèng", "more", 2),
	副作用: w("fùzuòyòng", "side effect", 3), 青霉素: w("qīngméisù", "penicillin", 4), 科: w("kē", "department (hospital)", 3), 交: w("jiāo", "to hand over; to pay", 2), 担心: w("dānxīn", "to worry", 2),
	量: w("liáng", "to measure", 2), 头: w("tóu", "head", 1),
	// ---- booking
	山水: w("shānshuǐ", "Shanshui (a restaurant name); landscape", 2), 称呼: w("chēnghu", "to address; form of address", 3), 确认: w("quèrèn", "to confirm", 3), 靠窗: w("kàochuāng", "by the window", 3),
	桌子: w("zhuōzi", "table", 2), 素食: w("sùshí", "vegetarian food", 3), 忌口: w("jìkǒu", "dietary restriction", 4), 一会儿: w("yíhuìr", "a little while", 2), 取消: w("qǔxiāo", "to cancel", 3),
	改: w("gǎi", "to change", 2), 接: w("jiē", "to answer (a phone); to receive", 2), 打: w("dǎ", "to hit; to make (a call)", 1), 前台: w("qiántái", "front desk", 3), 留言: w("liúyán", "to leave a message", 3),
	晚上: w("wǎnshang", "evening; at night", 1), 包间: w("bāojiān", "private room", 3), 今晚: w("jīnwǎn", "tonight", 2), 关门: w("guānmén", "to close (a shop)", 2), 贵姓: w("guìxìng", "your surname (polite)", 2),
	留: w("liú", "to leave; to keep", 2), 要求: w("yāoqiú", "request; requirement", 3), 安静: w("ānjìng", "quiet", 2), 吃素: w("chīsù", "to eat vegetarian", 3), 王: w("wáng", "Wang (surname)", 1), 王明: w("wángmíng", "Wang Ming (a name)", 2),
	李: w("lǐ", "Li (surname)", 1),
	// ---- gym
	健身房: w("jiànshēnfáng", "gym", 2), 体验: w("tǐyàn", "to try out; experience", 3), 课: w("kè", "class; lesson", 1), 上课: w("shàngkè", "to have class", 1), 教练: w("jiàoliàn", "coach", 2), 道服: w("dàofú", "uniform (martial arts)", 3),
	穿: w("chuān", "to wear", 1), 借: w("jiè", "to borrow; to lend", 2), 月卡: w("yuèkǎ", "monthly pass", 3), 侧控: w("cèkòng", "side control (BJJ)", 3), 地面: w("dìmiàn", "ground; floor", 2), 技术: w("jìshù", "technique", 2),
	白带: w("báidài", "white belt", 2), 腰带: w("yāodài", "belt", 2), 拍: w("pāi", "to tap; to pat", 2), 认输: w("rènshū", "to concede; to tap out", 3), 规则: w("guīzé", "rules", 2), 用力: w("yònglì", "to use force", 2),
	轻: w("qīng", "light; gentle", 1), 累: w("lèi", "tired", 1), 训练: w("xùnliàn", "training", 2), 热身: w("rèshēn", "to warm up", 3), 受伤: w("shòushāng", "to get injured", 2), 垫子: w("diànzi", "mat", 2),
	停: w("tíng", "to stop", 1), 换: w("huàn", "to change; to swap", 1), 搭档: w("dādàng", "training partner", 3), 防守: w("fángshǒu", "defence", 2), 练习: w("liànxí", "to practise; practice", 2), 比赛: w("bǐsài", "match; competition", 2), 级别: w("jíbié", "level; rank", 3),
	节: w("jié", "(measure word for lessons)", 2), 免费: w("miǎnfèi", "free of charge", 2), 运动衣: w("yùndòngyī", "sportswear", 2), 自己: w("zìjǐ", "oneself", 1), 带: w("dài", "to bring; to carry", 1),
	跑: w("pǎo", "to run; to escape", 1), 指教: w("zhǐjiào", "to advise; guidance", 4), 懂: w("dǒng", "to understand", 1), 慢慢: w("mànmàn|màn man", "slowly", 1), 压: w("yā", "to press; to pin", 2),
	这里: w("zhèlǐ", "here", 1), 紧张: w("jǐnzhāng", "nervous; tense", 2), 保护: w("bǎohù", "to protect", 2), 感觉: w("gǎnjué", "to feel; feeling", 2), 学到: w("xuédào", "to learn (successfully)", 2), 
	// ---- general
	让: w("ràng", "to let; to make", 1), 帮: w("bāng", "to help", 1), 帮忙: w("bāngmáng", "to help (out)", 2), 问: w("wèn", "to ask", 1), 告诉: w("gàosu", "to tell", 1), 话: w("huà", "words; speech", 1), 说话: w("shuōhuà", "to speak", 1),
	慢: w("màn", "slow", 1), 有点儿: w("yǒudiǎnr", "a little; somewhat", 2), 一些: w("yìxiē|yīxiē", "some", 1), 如果: w("rúguǒ", "if", 2), 因为: w("yīnwèi", "because", 2), 所以: w("suǒyǐ", "so; therefore", 2), 或者: w("huòzhě", "or", 2),
	跟: w("gēn", "with; to follow", 1), 从: w("cóng", "from", 1), 离: w("lí", "from; away from", 2), 第: w("dì", "prefix for ordinal numbers", 1), 条: w("tiáo", "(measure word for long things)", 2), 双: w("shuāng", "pair; (measure word)", 2),
	需要: w("xūyào", "to need", 2), 应该: w("yīnggāi", "should", 2), 可能: w("kěnéng", "possible; maybe", 2), 一定: w("yídìng|yīdìng", "certainly", 2), 已经: w("yǐjīng", "already", 2), 正在: w("zhèngzài", "in the middle of (doing)", 2), 马上: w("mǎshàng", "right away", 2),
	小时: w("xiǎoshí", "hour", 1), 分钟: w("fēnzhōng", "minute", 1), 多久: w("duōjiǔ", "how long", 2), 手机号: w("shǒujīhào", "mobile number", 2),
};
