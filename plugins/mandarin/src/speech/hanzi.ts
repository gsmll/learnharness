/** Traditional → simplified Chinese normalisation for speech recognition output.
 *
 * Whisper sometimes emits traditional characters even when asked for simplified Chinese. Recognition is
 * scored against a simplified target, so the text is normalised first. Two sources are used:
 * a compact built-in table of everyday characters and words (works offline), plus optional pairs derived
 * from CC-CEDICT at runtime (see `SpeechLexicon`), which covers the rest when that dataset is downloaded.
 */

/** `traditional→simplified` single-character pairs, whitespace separated. Every token is exactly two
 * characters, so a typo cannot shift the table. */
const CHAR_PAIRS = `
	個个 們们 這这 說说 時时 會会 對对 沒没 麼么 為为 來来 見见 現现 開开 關关 問问 題题 學学 習习 國国 語语
	話话 聽听 講讲 讀读 寫写 書书 車车 馬马 門门 東东 長长 興兴 樂乐 難难 買买 賣卖 錢钱 貴贵 塊块 張张 兩两
	點点 兒儿 媽妈 愛爱 歡欢 謝谢 請请 幫帮 餓饿 飯饭 魚鱼 雞鸡 湯汤 麵面 蘋苹 飛飞 機机 場场 過过 進进 後后
	裡里 邊边 間间 廁厕 衛卫 覺觉 夢梦 號号 鐘钟 幾几 熱热 涼凉 濕湿 乾干 淨净 髒脏 舊旧 壞坏 醜丑 強强 軟软
	輕轻 遠远 遲迟 閒闲 藥药 醫医 護护 檢检 驗验 針针 燒烧 發发 狀状 傷伤 頭头 腳脚 體体 臉脸 膚肤 紅红 黃黄
	藍蓝 綠绿 燈灯 電电 視视 腦脑 網网 線线 無无 連连 郵邮 給给 還还 換换 認认 識识 記记 業业 辦办 舖铺 價价
	銀银 轉转 帳帐 賬账 戶户 碼码 簽签 聲声 調调 詞词 頁页 結结 敗败 輸输 贏赢 試试 錯错 選选 擇择 決决 計计
	劃划 準准 備备 鐵铁 區区 縣县 橋桥 彎弯 經经 達达 離离 樓楼 層层 鎖锁 鑰钥 氣气 風风 陰阴 雲云 霧雾 颱台
	節节 週周 歲岁 萬万 億亿 誰谁 臺台 妳你 牠它 祂他 祢你 著着 嚐尝 嘗尝 隻只 噹当 喲哟 嗎吗 麼么 兒儿 後后
	與与 為为 於于 併并 倉仓 傘伞 倆俩 們们 個个 僑侨 僕仆 僱雇 兒儿 內内 兩两 冊册 凍冻 凱凯 別别 刪删 剛刚
	創创 劃划 劇剧 劉刘 劍剑 劑剂 勁劲 動动 務务 勝胜 勞劳 勢势 勳勋 勵励 勸劝 匯汇 區区 協协 卻却 嚴严 囑嘱
	團团 園园 圍围 國国 圖图 圓圆 聖圣 壓压 壞坏 墳坟 壇坛 壩坝 壯壮 壽寿 夠够 夢梦 夾夹 奪夺 奮奋 獎奖 婦妇
	媽妈 嬰婴 學学 寧宁 實实 寶宝 將将 專专 尋寻 對对 導导 屆届 層层 屬属 島岛 嶺岭 嶼屿 巒峦 巔巅 帥帅 師师
	帶带 帳帐 幣币 幫帮 幹干 幾几 庫库 廁厕 廟庙 廠厂 廢废 廣广 廳厅 張张 強强 彈弹 彌弥 彎弯 彥彦 徑径 從从
	復复 徹彻 恆恒 恥耻 悅悦 悶闷 惡恶 惱恼 愛爱 態态 慘惨 慚惭 慣惯 慮虑 慶庆 憂忧 憐怜 憑凭 憫悯 憲宪 憶忆
	應应 懲惩 懷怀 懸悬 懼惧 戀恋 戰战 戲戏 戶户 拋抛 挾挟 捨舍 掃扫 掛挂 採采 揀拣 揚扬 換换 揮挥 損损 搖摇
	搶抢 摟搂 摯挚 摳抠 撐撑 撓挠 撈捞 撿捡 擁拥 擇择 擊击 擋挡 擔担 據据 擠挤 擬拟 擴扩 擺摆 擾扰 攔拦 攜携
	攝摄 攤摊 攪搅 敗败 敘叙 敵敌 數数 斂敛 斷断 時时 晉晋 晝昼 暈晕 暉晖 暢畅 暫暂 曆历 曉晓 曖暧 曠旷 曬晒
	會会 東东 條条 棄弃 棟栋 棧栈 棲栖 楊杨 楓枫 業业 極极 構构 槍枪 槓杠 槳桨 樁桩 樂乐 樓楼 標标 樞枢 樣样
	樸朴 樹树 樺桦 橋桥 機机 橫横 檢检 檯台 櫃柜 櫥橱 櫻樱 欄栏 權权 欽钦 歐欧 歡欢 歲岁 歷历 歸归 殘残 殺杀
	毀毁 毆殴 氣气 氫氢 決决 沒没 沖冲 況况 洩泄 涼凉 淚泪 淨净 淪沦 淵渊 淺浅 減减 渦涡 測测 渾浑 湊凑 湯汤
	溫温 準准 溝沟 滅灭 滄沧 滯滞 滲渗 滾滚 滿满 漁渔 漢汉 漲涨 漸渐 潔洁 潛潜 潤润 澀涩 澆浇 澤泽 濁浊 濃浓
	濕湿 濟济 濤涛 濫滥 濱滨 濾滤 瀉泻 瀋沈 瀏浏 瀕濒 瀘泸 瀝沥 瀟潇 瀧泷 灣湾 為为 烏乌 無无 煉炼 煙烟 煩烦
	熱热 燈灯 燒烧 營营 燦灿 燭烛 燼烬 爐炉 爛烂 爭争 爺爷 牆墙 牽牵 犧牺 狀状 狹狭 猶犹 獄狱 獅狮 獎奖 獨独
	獲获 獵猎 獸兽 獻献 現现 環环 璽玺 瓊琼 甕瓮 產产 畢毕 畫画 異异 當当 疇畴 瘋疯 瘡疮 療疗 癢痒 癮瘾 癱瘫
	發发 皺皱 盡尽 監监 盤盘 盧卢 眾众 睏困 睜睁 睞睐 瞞瞒 瞭了 矯矫 礎础 礙碍 礦矿 礪砺 祿禄 禍祸 禪禅 禮礼
	禱祷 稅税 種种 稱称 積积 穩稳 穫获 窩窝 窮穷 窯窑 竄窜 竅窍 竊窃 筆笔 筍笋 箏筝 節节 範范 築筑 簡简 簾帘
	籃篮 籌筹 簽签 籠笼 籤签 籬篱 粵粤 糧粮 糰团 糾纠 紀纪 約约 紅红 紆纡 紋纹 納纳 紐纽 純纯 紗纱 紙纸 級级
	紛纷 紜纭 紡纺 細细 紳绅 紹绍 終终 組组 結结 絕绝 絞绞 絡络 絢绚 給给 統统 絲丝 絹绢 綁绑 綏绥 經经 綜综
	綠绿 綢绸 綫线 維维 綱纲 網网 綴缀 綸纶 綺绮 綻绽 綽绰 綾绫 綿绵 緊紧 緒绪 線线 緝缉 緞缎 締缔 緣缘 編编
	緩缓 緬缅 緯纬 練练 緻致 縈萦 縉缙 縊缢 縛缚 縣县 縫缝 縮缩 縱纵 縷缕 總总 績绩 繃绷 繅缫 繆缪 織织 繕缮
	繚缭 繞绕 繡绣 繩绳 繪绘 繫系 繭茧 繮缰 繳缴 繼继 續续 纏缠 纓缨 纔才 纖纤 纜缆 罰罚 罵骂 罷罢 羅罗 羈羁
	羨羡 義义 習习 翹翘 聖圣 聞闻 聯联 聰聪 聲声 聳耸 聶聂 職职 聽听 聾聋 肅肃 脅胁 脈脉 脛胫 脫脱 脹胀 腎肾
	腦脑 腫肿 腳脚 腸肠 膚肤 膠胶 膩腻 膽胆 膾脍 膿脓 臉脸 臍脐 臘腊 臟脏 臥卧 臨临 臺台 與与 興兴 舉举 舊旧
	艙舱 艦舰 艱艰 艷艳 芻刍 莊庄 莖茎 莢荚 華华 萊莱 萬万 葉叶 葦苇 葯药 葷荤 蒞莅 蒼苍 蓋盖 蓮莲 蔥葱 蔣蒋
	蔭荫 蕁荨 蕎荞 蕪芜 蕭萧 薑姜 薦荐 薩萨 藍蓝 藝艺 藥药 藹蔼 蘆芦 蘇苏 蘊蕴 蘋苹 蘭兰 蘿萝 處处 虛虚 虜虏
	號号 虧亏 蟲虫 蟻蚁 蠅蝇 蠟蜡 蠶蚕 蠻蛮 術术 衛卫 衝冲 補补 裝装 裡里 製制 複复 褲裤 襖袄 襪袜 襯衬 襲袭
	見见 規规 覓觅 視视 親亲 覺觉 覽览 觀观 觸触 訂订 計计 訊讯 討讨 訓训 託托 記记 訛讹 訝讶 訟讼 訪访 設设
	許许 訴诉 診诊 註注 証证 詁诂 詐诈 詔诏 評评 詞词 詠咏 詢询 試试 詩诗 詫诧 詭诡 詮诠 話话 該该 詳详 誇夸
	誌志 認认 誕诞 誘诱 語语 誠诚 誡诫 誣诬 誤误 誦诵 說说 誰谁 課课 誹诽 誼谊 調调 談谈 請请 諒谅 論论 諮咨
	諱讳 諳谙 諷讽 諸诸 諾诺 謀谋 謂谓 講讲 謝谢 謠谣 謎谜 謹谨 證证 譏讥 識识 譜谱 譯译 議议 護护 譽誉 讀读
	變变 讎雠 讓让 讚赞 豈岂 豎竖 豐丰 豬猪 貓猫 貝贝 貞贞 負负 財财 貢贡 貧贫 貨货 販贩 貪贪 貫贯 責责 貯贮
	貴贵 貶贬 買买 貸贷 費费 貼贴 貿贸 賀贺 賊贼 賓宾 賜赐 賞赏 賠赔 賢贤 賣卖 賤贱 賦赋 質质 賬账 賭赌 賴赖
	賺赚 購购 賽赛 贈赠 贊赞 贏赢 贓赃 贖赎 贛赣 趕赶 趙赵 趨趋 跡迹 踐践 踴踊 蹌跄 蹕跸 蹟迹 蹤踪 躍跃 躋跻
	躊踌 躑踯 躡蹑 軀躯 車车 軋轧 軌轨 軍军 軒轩 軟软 軸轴 較较 載载 輔辅 輕轻 輛辆 輝辉 輩辈 輪轮 輯辑 輸输
	輻辐 輾辗 轄辖 轉转 轍辙 轎轿 轟轰 轡辔 辦办 辭辞 辮辫 辯辩 農农 迴回 這这 連连 週周 進进 遊游 運运 過过
	達达 違违 遙遥 遜逊 遞递 遠远 適适 遲迟 遷迁 選选 遺遗 遼辽 邁迈 還还 邊边 邏逻 郵邮 鄉乡 鄒邹 鄧邓 鄭郑
	鄰邻 醃腌 醖酝 醜丑 醫医 醬酱 釀酿 釁衅 釋释 釐厘 釘钉 針针 釣钓 釦扣 釧钏 釵钗 鈍钝 鈔钞 鈕钮 鈣钙 鈴铃
	鉛铅 鉤钩 銀银 銅铜 銘铭 銳锐 銷销 鋁铝 鋅锌 鋒锋 鋪铺 鋼钢 錄录 錐锥 錘锤 錢钱 錦锦 錨锚 錫锡 錯错 錶表
	鍊炼 鍋锅 鍍镀 鍛锻 鍵键 鍾钟 鎖锁 鎊镑 鎬镐 鎮镇 鏈链 鏡镜 鏟铲 鏢镖 鑄铸 鑑鉴 鑒鉴 鑰钥 鑲镶 鑼锣 鑽钻
	長长 門门 閃闪 閉闭 開开 閏闰 閑闲 閒闲 間间 閘闸 閣阁 閥阀 閨闺 閱阅 闆板 闊阔 闌阑 闖闯 關关 闡阐 陣阵
	陰阴 陳陈 陸陆 陽阳 隊队 階阶 隕陨 際际 隨随 險险 隱隐 隴陇 隻只 雋隽 雖虽 雙双 雛雏 雜杂 雞鸡 離离 難难
	雲云 電电 霧雾 靈灵 靜静 韓韩 韻韵 頁页 頂顶 頃顷 項项 順顺 須须 預预 頑顽 頓顿 頗颇 領领 頤颐 頭头 頰颊
	頸颈 頻频 顆颗 題题 顏颜 願愿 顛颠 類类 顧顾 顫颤 顯显 風风 颯飒 颱台 颳刮 颶飓 飄飘 飛飞 飢饥 飯饭 飲饮
	飼饲 飽饱 飾饰 餃饺 餅饼 養养 餌饵 餓饿 餘余 館馆 餵喂 餾馏 饅馒 饋馈 饑饥 饒饶 饞馋 馬马 馭驭 馮冯 馳驰
	馴驯 駐驻 駕驾 駛驶 駝驼 駭骇 駱骆 駿骏 騎骑 騁骋 騙骗 騰腾 騷骚 騾骡 驅驱 驕骄 驗验 驚惊 驟骤 驢驴 驥骥
	髒脏 體体 髮发 鬆松 鬍胡 鬚须 鬥斗 鬧闹 鬱郁 魚鱼 魯鲁 鮮鲜 鯉鲤 鯊鲨 鯨鲸 鰓鳃 鰭鳍 鰻鳗 鱗鳞 鳥鸟 鳴鸣
	鳳凤 鴉鸦 鴕鸵 鴛鸳 鴨鸭 鴻鸿 鵝鹅 鵡鹉 鵬鹏 鶴鹤 鷗鸥 鷹鹰 鷺鹭 鸚鹦 鹹咸 鹽盐 麗丽 麥麦 麵面 黃黄 點点
	黨党 黴霉 齊齐 齒齿 齡龄 龍龙 龜龟 龔龚 龕龛
`;
/** Word-level pairs applied before single characters, because they resolve one-to-many cases. */
const WORD_PAIRS: Record<string, string> = {
	"什麼": "什么", "甚麼": "什么", "怎麼": "怎么", "這麼": "这么", "那麼": "那么", "為什麼": "为什么",
	"這樣": "这样", "那樣": "那样", "這裡": "这里", "那裡": "那里", "哪裡": "哪里", "這個": "这个",
	"那個": "那个", "這些": "这些", "那些": "那些", "哪個": "哪个", "誰": "谁",
	"因為": "因为", "雖然": "虽然", "還是": "还是", "已經": "已经", "曾經": "曾经", "應該": "应该",
	"必須": "必须", "開始": "开始", "結束": "结束", "時間": "时间", "現在": "现在", "以後": "以后",
	"未來": "未来", "週末": "周末", "禮拜": "礼拜", "分鐘": "分钟", "小時": "小时", "天氣": "天气",
	"太陽": "太阳", "媽媽": "妈妈", "爺爺": "爷爷", "兒子": "儿子", "女兒": "女儿", "同學": "同学",
	"老師": "老师", "學生": "学生", "醫生": "医生", "護士": "护士", "司機": "司机", "服務員": "服务员",
	"東西": "东西", "問題": "问题", "辦法": "办法", "國家": "国家", "房間": "房间", "廚房": "厨房",
	"廁所": "厕所", "臥室": "卧室", "客廳": "客厅", "褲子": "裤子", "襪子": "袜子", "眼鏡": "眼镜",
	"手錶": "手表", "手機": "手机", "電腦": "电脑", "電視": "电视", "電話": "电话", "相機": "相机",
	"鑰匙": "钥匙", "錢包": "钱包", "雨傘": "雨伞", "餐廳": "餐厅", "市場": "市场", "醫院": "医院",
	"學校": "学校", "銀行": "银行", "郵局": "邮局", "車站": "车站", "機場": "机场", "飯店": "饭店",
	"旅館": "旅馆", "圖書館": "图书馆", "公園": "公园", "電影院": "电影院", "捷運": "捷运", "地鐵": "地铁",
	"公車": "公车", "計程車": "计程车", "出租車": "出租车", "自行車": "自行车", "摩托車": "摩托车",
	"火車": "火车", "飛機": "飞机", "地圖": "地图", "護照": "护照", "簽證": "签证", "車票": "车票",
	"機票": "机票", "預訂": "预订", "訂單": "订单", "麵包": "面包", "米飯": "米饭", "麵條": "面条",
	"餃子": "饺子", "豬肉": "猪肉", "雞肉": "鸡肉", "魚肉": "鱼肉", "雞蛋": "鸡蛋", "蘋果": "苹果",
	"可樂": "可乐", "熱水": "热水", "開水": "开水", "鹽": "盐", "醬油": "酱油", "洋蔥": "洋葱",
	"馬鈴薯": "马铃薯", "黃瓜": "黄瓜", "蘿蔔": "萝卜", "新鮮": "新鲜", "免費": "免费", "現金": "现金",
	"發票": "发票", "收據": "收据", "謝謝": "谢谢", "對不起": "对不起", "沒關係": "没关系", "再見": "再见",
	"早安": "早安", "晚安": "晚安", "明天見": "明天见", "台灣": "台湾", "臺灣": "台湾", "中國": "中国",
	"美國": "美国", "英國": "英国", "韓國": "韩国", "廣州": "广州", "澳門": "澳门",
};

/** Built-in single-character map. Two-character entries are `traditional + simplified`. */
export const BUILTIN_CHAR_MAP: ReadonlyMap<string, string> = (() => {
	const map = new Map<string, string>();
	for (const token of CHAR_PAIRS.split(/\s+/).filter(Boolean)) {
		const pair = [...token];
		if (pair.length === 2) map.set(pair[0]!, pair[1]!);
	}
	return map;
})();

export const BUILTIN_WORD_MAP: ReadonlyMap<string, string> = new Map(Object.entries(WORD_PAIRS));

const WORD_LENGTHS = [...new Set([...BUILTIN_WORD_MAP.keys()].map(k => [...k].length))].sort((a, b) => b - a);

export interface NormalizeSources {
	/** Word-level traditional → simplified pairs, applied before single characters. */
	words?: ReadonlyMap<string, string>;
	/** Single-character traditional → simplified pairs. */
	chars?: ReadonlyMap<string, string>;
}

/** Convert traditional characters to simplified ones, longest word first.
 *
 * Unknown characters are preserved. Supplementary-plane characters count as one character.
 * When a word map maps a multi-character word, the whole word is replaced in one step so one-to-many
 * mappings (甚麼 → 什么) stay correct. */
export function normalizeHanzi(text: string, sources: NormalizeSources = {}): string {
	if (!text) return "";
	const words = sources.words ?? BUILTIN_WORD_MAP;
	const chars = sources.chars ?? BUILTIN_CHAR_MAP;
	const charLengths = [...new Set([...words.keys()].map(k => [...k].length))].sort((a, b) => b - a);
	const lengths = charLengths.length ? charLengths : WORD_LENGTHS;
	const input = [...text];
	let out = "";
	for (let i = 0; i < input.length;) {
		let matched = false;
		for (const length of lengths) {
			if (i + length > input.length) continue;
			const candidate = input.slice(i, i + length).join("");
			const replacement = words.get(candidate);
			if (replacement !== undefined) {
				out += replacement;
				i += length;
				matched = true;
				break;
			}
		}
		if (matched) continue;
		const ch = input[i]!;
		out += chars.get(ch) ?? ch;
		i++;
	}
	return out;
}

/** True when `text` contains characters the map would rewrite (used to report normalisation). */
export function hasTraditional(text: string, sources: NormalizeSources = {}): boolean {
	return normalizeHanzi(text, sources) !== text;
}
