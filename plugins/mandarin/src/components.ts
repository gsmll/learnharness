/** Curated teaching data for Chinese character components (radicals and recurring parts).
 * `source` is seed: hand-written meanings and mnemonics, not Make Me a Hanzi's character definitions
 * (which describe standalone characters, e.g. 巴 "to desire", and are wrong for components).
 *
 * Only components whose `teach` flag is true become review items, and only when they are bound forms
 * that occur inside a character the learner is meeting. Standalone characters (女, 子, 见 …) are
 * already taught as character or word items; strokes (丨, 丿, 乛 …) are never items — the character
 * tree and stroke animation show them instead. */

export type ComponentKind = "radical" | "part" | "stroke";

export interface ComponentInfo {
	/** The form as it appears inside characters, e.g. 亻 (not 人). */
	part: string;
	/** Chinese name used by teachers, e.g. 单人旁. */
	name: string;
	/** Real meaning as a component. */
	meaning: string;
	/** A short, concrete memory hook. */
	mnemonic: string;
	/** Characters in the starter set (or common ones) that use it. */
	examples: string[];
	kind: ComponentKind;
	/** Whether this component can become a review item. */
	teach: boolean;
	/** Full form when the component is a bound variant (亻 → 人). */
	full?: string;
}

const c = (part: string, name: string, meaning: string, mnemonic: string, examples: string[], opts: { kind?: ComponentKind; teach?: boolean; full?: string } = {}): ComponentInfo => ({
	part, name, meaning, mnemonic, examples, kind: opts.kind ?? "radical", teach: opts.teach ?? true, ...(opts.full ? { full: opts.full } : {}),
});
const stroke = (part: string, name: string, meaning: string, mnemonic: string): ComponentInfo =>
	c(part, name, meaning, mnemonic, [], { kind: "stroke", teach: false });
/** A standalone character: shown in the character tree, but taught as a character/word item, not a component. */
const standalone = (part: string, name: string, meaning: string, mnemonic: string, examples: string[]): ComponentInfo =>
	c(part, name, meaning, mnemonic, examples, { kind: "part", teach: false });

const COMPONENT_LIST: ComponentInfo[] = [
	// ---- bound radicals (become items when first met inside a character)
	c("亻", "单人旁", "person", "A person standing sideways: two legs and a leaning back.", ["你", "他", "休"], { full: "人" }),
	c("氵", "三点水", "water", "Three splashes: anything wet or flowing.", ["河", "海", "洗"], { full: "水" }),
	c("讠", "言字旁", "speech; words", "A mouth with sound lines coming out (simplified 言).", ["说", "话", "请"], { full: "言" }),
	c("扌", "提手旁", "hand", "A hand with fingers: actions you do with your hand.", ["打", "找", "提"], { full: "手" }),
	c("艹", "草字头", "grass; plant", "Two blades of grass on top.", ["茶", "药", "菜"]),
	c("辶", "走之旁", "walk; motion", "A foot moving along a road.", ["边", "过", "这"]),
	c("饣", "食字旁", "food; eat", "A bowl with food (simplified 食).", ["饭", "馆", "饿"], { full: "食" }),
	c("忄", "竖心旁", "heart; feeling", "A heart squeezed to a vertical line.", ["忙", "怕", "快"], { full: "心" }),
	c("钅", "金字旁", "metal; gold", "A metal ingot with a lid (simplified 金).", ["钱", "银", "钟"], { full: "金" }),
	c("灬", "四点底", "fire", "Four flames under a pot.", ["热", "煮", "照"], { full: "火" }),
	c("冫", "两点水", "ice; cold", "Two frozen drops — colder than 氵.", ["冷", "冰", "冻"]),
	c("宀", "宝盖头", "roof; house", "A roof over a room.", ["家", "安", "字"]),
	c("刂", "立刀旁", "knife; cut", "A blade standing upright (simplified 刀).", ["到", "别", "划"], { full: "刀" }),
	c("彳", "双人旁", "step; walk", "Half of 行: a leg taking a step.", ["很", "得", "街"]),
	c("⺼", "肉月旁", "flesh; body", "Looks like 月 but means meat: body parts.", ["脸", "胖", "脚"], { full: "肉" }),
	c("罒", "网字头", "net", "A net stretched flat (simplified 网).", ["罗", "罚", "罢"], { full: "网" }),
	c("犭", "反犬旁", "animal; dog", "A dog standing on its hind legs (simplified 犬).", ["狗", "猫", "猪"], { full: "犬" }),
	c("阝", "耳刀旁", "mound; city (left); village (right)", "A hill: on the left it means mounds and walls, on the right villages and places.", ["院", "都", "那"]),
	c("厂", "厂字头", "cliff; shed", "A cliff overhang you can shelter under.", ["厅", "历", "厚"]),
	c("冖", "秃宝盖", "cover; cloth", "A cloth draped over something.", ["写", "军", "冠"]),
	c("亠", "点横头", "lid; top", "A dot on a line: the top of a tall thing.", ["京", "高", "亮"]),
	c("丷", "八字头", "two strokes; horns", "Two horns or a pair of chopsticks.", ["关", "兴", "前"]),
	c("龰", "止字底", "foot; stop", "A foot with toes (simplified 止).", ["步", "武"], { full: "止" }),
	c("夂", "折文旁", "go slowly; leg", "A leg bending as it walks.", ["冬", "处", "各"]),
	c("⺮", "竹字头", "bamboo", "Two bamboo stalks with leaves (simplified 竹).", ["笑", "答", "第"], { full: "竹" }),
	c("纟", "绞丝旁", "silk; thread", "A twisted skein of silk (simplified 糸).", ["红", "绿", "给"], { full: "糸" }),
	c("疒", "病字旁", "sickness", "A person lying on a bed under a roof.", ["病", "疼", "痛"]),
	c("礻", "示字旁", "spirit; rite", "An altar with offerings (simplified 示).", ["礼", "社", "祝"], { full: "示" }),
	c("衤", "衣字旁", "clothing", "A robe with a collar (simplified 衣).", ["衬", "衫", "被"], { full: "衣" }),
	c("页", "页字旁", "head; page", "A head with a forehead and jaw.", ["头", "题", "颜"]),
	c("攵", "反文旁", "strike; action", "A hand holding a stick.", ["做", "教", "放"]),
	c("力", "力字旁", "strength", "A flexed arm and tendon.", ["加", "动", "努"]),
	c("彐", "雪字底", "snout; hand", "A hand with fingers pointing sideways.", ["雪", "当", "急"]),
	c("广", "广字头", "broad; building", "A wide roof on a hillside.", ["店", "床", "座"]),
	c("尸", "尸字头", "body; dwelling", "A body in a doorway (a house frame).", ["房", "层", "屋"]),
	c("弓", "弓字旁", "bow", "A drawn bow.", ["张", "引", "弯"]),
	c("矢", "矢字旁", "arrow", "An arrow with a point and flights.", ["知", "短", "矮"]),
	c("穴", "穴宝盖", "cave; hole", "A roof over an opening in rock.", ["空", "穿", "窗"]),
	c("立", "立字旁", "stand", "A person standing on the ground.", ["站", "音", "亲"]),
	c("米", "米字旁", "rice", "Grains scattered around a cross.", ["粉", "糖", "粮"]),
	c("足", "足字旁", "foot", "A foot with a knee and toes.", ["跑", "路", "跟"]),
	c("走", "走字旁", "walk; run", "A person striding with a foot below.", ["起", "越", "超"]),
	c("车", "车字旁", "vehicle", "A cart seen from above (simplified 車).", ["车", "轮", "转"], { full: "車" }),
	c("雨", "雨字头", "rain", "Drops falling from a cloud.", ["雪", "雲", "需"]),
	c("鱼", "鱼字旁", "fish", "A fish with a head, body and tail (simplified 魚).", ["鱼", "鲜", "鲸"], { full: "魚" }),
	c("鸟", "鸟字旁", "bird", "A bird with a beak and tail (simplified 鳥).", ["鸡", "鸭", "鸣"], { full: "鳥" }),
	// ---- parts and standalone characters (tree only, taught elsewhere)
	standalone("女", "女字旁", "woman", "A woman sitting with crossed arms.", ["她", "妈", "好"]),
	standalone("子", "子字旁", "child", "A baby with outstretched arms.", ["字", "学", "孩"]),
	standalone("口", "口字旁", "mouth", "An open mouth.", ["吃", "喝", "说"]),
	standalone("日", "日字旁", "sun; day", "The sun with a mark inside.", ["明", "时", "早"]),
	standalone("月", "月字旁", "moon; month", "A crescent moon.", ["明", "期", "朋"]),
	standalone("心", "心字底", "heart", "A heart with vessels.", ["想", "忘", "急"]),
	standalone("火", "火字旁", "fire", "Flames rising.", ["烧", "灯", "炒"]),
	standalone("水", "水字底", "water", "A stream with splashes.", ["泉", "泰", "浆"]),
	standalone("人", "人字头", "person", "Two legs walking.", ["会", "合", "全"]),
	standalone("手", "手字底", "hand", "A hand with five fingers.", ["拿", "掌", "拳"]),
	standalone("言", "言字旁", "speech", "A mouth with sound above it.", ["信", "誓", "誉"]),
	standalone("马", "马字旁", "horse", "A horse with a mane and legs.", ["妈", "骑", "骂"]),
	standalone("门", "门字框", "door", "A double door.", ["问", "间", "们"]),
	standalone("大", "大字头", "big", "A person with arms stretched wide.", ["天", "太", "头"]),
	standalone("小", "小字头", "small", "Three small specks.", ["少", "尖", "尚"]),
	standalone("木", "木字旁", "tree; wood", "A tree with branches and roots.", ["林", "校", "桌"]),
	standalone("目", "目字旁", "eye", "An eye turned on its side.", ["看", "眼", "睡"]),
	standalone("田", "田字旁", "field", "A field divided into plots.", ["男", "界", "留"]),
	standalone("禾", "禾木旁", "grain", "A grain plant with a drooping head.", ["和", "秋", "种"]),
	standalone("羊", "羊字旁", "sheep", "A sheep with horns.", ["美", "鲜", "群"]),
	standalone("土", "提土旁", "earth; soil", "A mound of earth.", ["地", "场", "城"]),
	standalone("又", "又字旁", "again; right hand", "A right hand with fingers.", ["友", "双", "取"]),
	standalone("匕", "匕字旁", "spoon; ladle", "A ladle seen from the side.", ["比", "北", "化"]),
	standalone("巴", "巴字旁", "snake; phonetic", "A snake coiled — often just a sound, as in 吧/爸.", ["吧", "爸", "把"]),
	standalone("占", "占字旁", "divine; phonetic", "A mouth over a crack in a bone — often a sound, as in 站/店.", ["站", "店", "点"]),
	standalone("见", "见字底", "see", "An eye on legs: seeing.", ["视", "观", "现"]),
	standalone("也", "也字旁", "also; phonetic", "A cup pouring — often just a sound, as in 他/她.", ["他", "她", "地"]),
	standalone("从", "双人旁", "two people", "One person following another.", ["众", "坐", "丛"]),
	standalone("乍", "乍字旁", "suddenly; phonetic", "A person bending over — often a sound, as in 作/昨.", ["作", "昨", "炸"]),
	standalone("且", "且字旁", "and also; phonetic", "A stack of blocks — often a sound, as in 组/姐.", ["组", "租", "姐"]),
	standalone("囗", "国字框", "enclosure", "A fence around a space.", ["国", "图", "园"]),
	standalone("夕", "夕字旁", "evening", "A crescent moon at dusk.", ["多", "名", "外"]),
	standalone("干", "干字旁", "dry; do", "A pole with a crossbar.", ["汗", "赶", "刊"]),
	standalone("十", "十字旁", "ten", "A cross: ten.", ["古", "计", "早"]),
	standalone("一", "一字", "one", "A single horizontal line.", ["天", "不", "百"]),
	standalone("二", "二字", "two", "Two horizontal lines.", ["元", "云", "些"]),
	standalone("八", "八字", "eight", "Two strokes opening like legs.", ["分", "公", "六"]),
	standalone("儿", "儿字底", "legs; child", "A pair of legs under a body.", ["元", "先", "见"]),
	standalone("乃", "乃字旁", "then; indeed", "A bent cord — often a sound.", ["仍", "奶", "扔"]),
	standalone("几", "几字旁", "small table; how many", "A low table seen from the side.", ["机", "鸡", "朵"]),
	standalone("了", "了字", "finish", "A child wrapped up — completion.", ["子", "字", "学"]),
	standalone("中", "中字", "middle", "A line through the centre of a box.", ["钟", "种", "冲"]),
	standalone("白", "白字旁", "white", "Sunlight with a ray: white.", ["百", "的", "怕"]),
	standalone("可", "可字旁", "can; may", "A mouth and a hook — permission.", ["河", "哥", "奇"]),
	standalone("至", "至字旁", "arrive", "An arrow reaching the ground.", ["到", "室", "致"]),
	standalone("青", "青字旁", "blue-green; young", "Fresh growth under a bright sky.", ["清", "请", "情"]),
	standalone("方", "方字旁", "square; direction", "A square with a flag.", ["房", "放", "旁"]),
	standalone("丁", "丁字旁", "nail; fourth", "A nail seen head-on.", ["打", "灯", "厅"]),
	standalone("主", "主字旁", "master; main", "A lamp with a flame.", ["住", "注", "住"]),
	// ---- strokes: never items
	stroke("一", "横", "horizontal stroke", "Left to right, level."),
	stroke("丨", "竖", "vertical stroke", "Top to bottom, straight."),
	stroke("丿", "撇", "left-falling stroke", "Sweep down and left."),
	stroke("丶", "点", "dot", "A short press."),
	stroke("乙", "横折弯钩", "bend and hook", "Turn and hook up."),
	stroke("亅", "竖钩", "vertical hook", "Down, then a small hook."),
	stroke("乚", "竖弯钩", "vertical bend hook", "Down, curve right, hook up."),
	stroke("乛", "横钩", "horizontal hook", "Across, then hook down."),
];

export const COMPONENTS: Record<string, ComponentInfo> = {};
for (const info of COMPONENT_LIST) COMPONENTS[info.part] = info;

/** Components the generator should treat as teachable review items. */
export function teachableComponents(): ComponentInfo[] {
	return Object.values(COMPONENTS).filter(x => x.teach && x.kind !== "stroke");
}

export function componentInfo(part: string): ComponentInfo | undefined {
	return COMPONENTS[part];
}

/** Real gloss for a component, or undefined when it is a stroke or unknown part. */
export function componentGloss(part: string): string | undefined {
	const info = COMPONENTS[part];
	if (!info || info.kind === "stroke") return undefined;
	return `${info.name}: ${info.meaning}`;
}

/** One-line teaching note with the mnemonic and example characters. */
export function componentNote(part: string): string | undefined {
	const info = COMPONENTS[part];
	if (!info) return undefined;
	const examples = info.examples.length ? ` Examples: ${info.examples.join(" ")}.` : "";
	return `${info.mnemonic}${examples}`;
}

export const isStrokePart = (part: string): boolean => COMPONENTS[part]?.kind === "stroke";
