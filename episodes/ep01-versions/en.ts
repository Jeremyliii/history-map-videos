// English strings for the YouTube versions (b.lang = 'en'): every Chinese string that reaches the picture is looked up
// here when the spec is built; a missing one stops the build, so no Chinese can slip into an English episode.
export const EN: Record<string, string> = {
	'埃及': 'Egypt', '赫梯': 'Hittites', '亚述': 'Assyria', '巴比伦': 'Babylon', '埃兰': 'Elam', '塞浦路斯': 'Cyprus',
	'迈锡尼希腊': 'Mycenae', '新赫梯诸国': 'Neo-Hittite States', '腓尼基': 'Phoenicia', '非利士人': 'Philistines',
	'皮洛斯': 'Pylos', '迈锡尼': 'Mycenae', '梯林斯': 'Tiryns', '底比斯': 'Thebes', '哈图沙': 'Hattusa', '乌加里特': 'Ugarit', '埃马尔': 'Emar',
	'约前1180年': 'c. 1180 BC', '约前1185年': 'c. 1185 BC', '地震、火灾': 'earthquake, fire', '地震': 'earthquake', '焚毁': 'burned',
	'阿拉拉赫': 'Alalakh', '卡特纳': 'Qatna', '卡迭石': 'Kadesh', '哈马': 'Hamath', '阿勒颇': 'Aleppo', '米吉多': 'Megiddo', '拉吉': 'Lachish',
	'阿什杜德': 'Ashdod', '阿什凯隆': 'Ashkelon', '恩科米': 'Enkomi', '基提翁': 'Kition',
	'底图：AWS Terrain Tiles · Natural Earth ｜ 疆域为近似范围（据 Wikimedia Commons 地图绘制）':
		'Base map: AWS Terrain Tiles · Natural Earth | Borders approximate (after Wikimedia Commons maps)',
	'青铜时代大崩溃': 'The Bronze Age Collapse', '约公元前1200年': 'c. 1200 BC',
	'“我的兄弟”': '“My brother”', '铜': 'copper', '锡': 'tin', '金': 'gold', '乌鲁布伦沉船': 'Uluburun shipwreck', '约前1320年': 'c. 1320 BC',
	'迦南': 'Canaan', '努比亚': 'Nubia', '巴尔干': 'Balkans',
	'沉船': 'shipwreck', '中亚': 'Central Asia', '生命线中断': 'Lifeline cut',
	'锡：几千公里外的中亚': 'Tin: from Central Asia, thousands of km away', '铜：塞浦路斯': 'Copper: Cyprus',
	'卡迭石之战': 'Battle of Kadesh', '约前1274年': 'c. 1274 BC', '埃及—赫梯和约': 'Egyptian–Hittite Treaty', '约前1259年': 'c. 1259 BC',
	'法老后来还娶了赫梯公主': 'The pharaoh later married a Hittite princess', '和平': 'Peace',
	'运粮船': 'grain ships', '乌拉港': 'Ura', '利比亚人 + 海上民族': 'Libyans + Sea Peoples', '被埃及打退': 'Driven back by Egypt', '约前1208年': 'c. 1208 BC',
	'杜松年轮': 'Juniper tree rings', '前1198年起 连旱三年': 'three dry years from 1198 BC', '树轮里的大旱': 'The drought in the tree rings',
	'公元前1198—前1196年': '1198–1196 BC', '连续三年，年轮窄得异常': 'Three years of abnormally narrow rings', '安纳托利亚': 'Anatolia',
	'粮食': 'grain', '运往赫梯': 'to the Hittites', '七条敌船': 'seven enemy ships', '海上民族': 'Sea Peoples', '尼罗河口': 'Nile Delta', '前1177年': '1177 BC',
	'一半的火是假的': 'Half the fires never happened', '教科书上的一百五十多个毁灭点': 'The textbook lists 150+ destroyed sites',
	'九十多个：没烧过，或年代对不上': '90+ never burned, or the dates do not fit', '2023年的复查': 'A 2023 re-examination',
	'希腊 · 黑暗时代': 'Greece · Dark Age',
	'苏伊士运河': 'Suez Canal', '地 中 海': 'MEDITERRANEAN SEA', '2021 年': '2021',
	'地中海青铜时代大崩溃': 'The Bronze Age Collapse', '约公元前1200年 · 埃及、赫梯、希腊、叙利亚海岸': 'c. 1200 BC · Egypt, the Hittites, Greece & the Syrian Coast',
};

const CJK = /[㐀-鿿]/;
/** Replace every string in a built spec; subtitles (spec.subs) are already English and are left alone. */
export function toEnglish<T>(spec: T): T {
	const missing = new Set<string>();
	const walk = (v: any, key?: string): any => {
		if (typeof v === 'string') {
			if (!CJK.test(v)) return v;
			if (v in EN) return EN[v];
			missing.add(v); return v;
		}
		if (Array.isArray(v)) return v.map((x) => walk(x));
		if (v && typeof v === 'object') { for (const k of Object.keys(v)) if (k !== 'audio') v[k] = walk(v[k], k); return v; }
		return v;
	};
	walk(spec);
	if (missing.size) throw new Error('no English for: ' + [...missing].join(' | '));
	return spec;
}
