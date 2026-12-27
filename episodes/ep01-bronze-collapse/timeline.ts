// Episode 01 — 青铜时代大崩溃: everything that happens on screen, timed against the voice (timings.json).
// Coordinates: [lon, lat]. Sites: Pleiades where available (see sources.md), otherwise Wikipedia.
import tim from './timings.json';
import layers from './public/basemap/layers.json';
import {timeline} from '../../render/src/lib/timeline';
import type {Arrow, Banner, Card, EpisodeSpec, Label, LonLat, Marker, Polity} from '../../render/src/lib/types';
import type {CamKey} from '../../render/src/lib/geo';

const {S, E, W, subs, total} = timeline(tim as any, 0.6);
const END = total + 1.6;

// ---- places -------------------------------------------------------------------------------------------------
const P: Record<string, LonLat> = {
	hattusa: [34.617, 40.015], ugarit: [35.782, 35.602], pylos: [21.696, 37.028], mycenae: [22.756, 37.731], tiryns: [22.800, 37.599],
	thebesGr: [23.318, 38.320], knossos: [25.163, 35.298], emar: [38.112, 35.987], carchemish: [38.015, 36.829], kadesh: [36.519, 34.558],
	byblos: [35.646, 34.119], tyre: [35.196, 33.270], sidon: [35.373, 33.562], arwad: [35.859, 34.858], ashkelon: [34.547, 31.664], gaza: [34.452, 31.520],
	ashdod: [34.658, 31.756], ekron: [34.851, 31.781], memphis: [31.255, 29.850], piramesse: [31.836, 30.799], medinetHabu: [32.601, 25.720],
	assur: [43.262, 35.456], babylon: [44.425, 32.537], susa: [48.254, 32.190], enkomi: [33.870, 35.166], kition: [33.632, 34.921],
	uluburun: [29.686, 36.129], troy: [26.239, 39.957], miletus: [27.279, 37.530], gordion: [31.979, 39.650], tweini: [35.936, 35.372],
	larnaca: [33.618, 34.894], ura: [33.93, 36.38], tarsus: [34.896, 36.918], melid: [38.361, 38.382], hamath: [36.750, 35.133],
	alalakh: [36.384, 36.238], qatna: [36.866, 34.835], aleppo: [37.163, 36.199], megiddo: [35.185, 32.585], tellAbuHawam: [35.03, 32.81],
	tanis: [31.880, 30.975], kestel: [34.74, 37.93],
};

// ---- polities (outlines: public/geo/polities.geojson, built by build_geo.py) -------------------------------------------
const ON = (t: number, d = 0.8): [number, number][] => [[t, 0], [t + d, 1]];
const OFF = (t: number, d = 1.2): [number, number][] => [[t, 1], [t + d, 0]];
const polities: Polity[] = [
	{id: 'egypt', color: '#e3a53a', vis: [[0, 1], [S('L03', 1.0), 1], [S('L03', 2.6), 0.35], [S('L05', 2), 0.35], [S('L06', 0.5), 0], [S('L07'), 0], [S('L07', 1.0), 1], [S('L44', 2.5), 1], [S('L44', 4.0), 0]],
		reveal: {t0: S('L07'), t1: S('L07', 2.5), from: P.medinetHabu},
		label: {text: '埃及新王国', at: [28.6, 30.0], size: 42, emblem: 'egypt', t0: 0, t1: S('L44', 4)}},
	{id: 'egypt_after', color: '#e3a53a', vis: [[S('L44', 2.5), 0], [S('L44', 4.0), 1], [END, 1]],
		label: {text: '埃及', sub: '失去迦南', at: [28.6, 30.0], size: 40, emblem: 'egypt', t0: S('L44', 3)}},
	{id: 'hatti', color: '#c8414f', vis: [[0, 1], [W('L04', '赫梯帝国'), 1], [W('L04', '赫梯帝国', 1.2), 0], [S('L06', 0.2), 0], [S('L08'), 0], [S('L08', 0.8), 1], [S('L28'), 1], [S('L28', 4), 0.45], [S('L55'), 0.45], [S('L56', 1.2), 0]],
		ash: [[S('L23'), 0], [S('L23', 2), 0.25], [S('L28'), 0.25], [S('L28', 3), 0.8]],
		reveal: {t0: S('L08'), t1: S('L08', 2.5), from: P.hattusa},
		label: {text: '赫梯帝国', at: [33.6, 39.25], size: 46, emblem: 'hatti', t0: 0, t1: S('L56', 1)}},
	{id: 'assyria', color: '#3f7fcf', vis: [[0, 1], [S('L03', 1.0), 1], [S('L03', 2.6), 0.35], [S('L06', 0.5), 0], [W('L09', '亚述'), 0], [W('L09', '亚述', 0.8), 1], [END, 1]],
		reveal: {t0: W('L09', '亚述'), t1: W('L09', '亚述', 2), from: P.assur},
		label: {text: '亚述', at: [42.4, 36.6], size: 40, emblem: 'assyria'}},
	{id: 'kassite', color: '#8c55b5', vis: [[0, 1], [S('L03', 1.0), 1], [S('L03', 2.6), 0.35], [S('L06', 0.5), 0], [W('L09', '巴比伦'), 0], [W('L09', '巴比伦', 0.8), 1], [S('L59', 1.5), 1], [S('L59', 3.5), 0]],
		ash: [[S('L59', 0.5), 0], [S('L59', 2), 0.8]],
		reveal: {t0: W('L09', '巴比伦'), t1: W('L09', '巴比伦', 2), from: P.babylon},
		label: {text: '加喜特巴比伦', at: [45.6, 31.4], size: 36, emblem: 'babylon', t0: 0, t1: S('L59', 3)}},
	{id: 'elam', color: '#c46a35', vis: [[S('L59'), 0], [S('L59', 0.8), 1], [END, 1]],
		label: {text: '埃兰', at: [50.2, 31.0], size: 34, emblem: 'elam', t0: S('L59')}},
	{id: 'alashiya', color: '#c08a4a', vis: [[0, 1], [S('L03', 1.0), 1], [S('L03', 2.6), 0.35], [S('L06', 0.5), 0], [W('L09', '塞浦路斯'), 0], [W('L09', '塞浦路斯', 0.8), 1], [S('L55'), 1], [S('L56'), 0.6]],
		label: {text: '阿拉西亚', sub: '塞浦路斯', at: [33.2, 34.15], size: 32, emblem: 'alashiya', t0: 0, t1: S('L55')}},
	{id: 'mycenaean', color: '#2f9e8f', vis: [[0, 1], [W('L04', '迈锡尼'), 1], [W('L04', '迈锡尼', 1.5), 0.3], [S('L06', 0.5), 0], [W('L09', '迈锡尼'), 0], [W('L09', '迈锡尼', 0.8), 1], [S('L27', 1), 1], [S('L27', 4), 0.5], [S('L62'), 0.5], [S('L62', 2), 0]],
		ash: [[S('L25'), 0], [S('L27', 4), 0.75]],
		reveal: {t0: W('L09', '迈锡尼'), t1: W('L09', '迈锡尼', 2), from: P.mycenae},
		label: {text: '迈锡尼诸王国', at: [22.3, 36.35], size: 36, emblem: 'mycenae', t0: 0, t1: S('L62', 1.5)}},
	{id: 'ugarit', color: '#d070a0', vis: [[S('L08', 2.5), 0], [S('L08', 3.2), 1], [S('L29'), 1], [S('L29', 2.5), 0]]},
	{id: 'neo_hittite', color: '#b8505c', vis: [[S('L56', 0.6), 0], [S('L56', 1.8), 1], [END, 1]], reveal: {t0: S('L56', 0.6), t1: S('L56', 3), from: P.carchemish},
		label: {text: '新赫梯诸国', at: [36.6, 38.1], size: 36, emblem: 'neohittite', t0: S('L56', 1)}},
	{id: 'phoenicia', color: '#8a4ad0', vis: [[S('L57'), 0], [S('L57', 0.8), 1], [END, 1]],
		label: {text: '腓尼基', at: [37.4, 33.9], size: 34, emblem: 'phoenicia', t0: S('L57')}},
	{id: 'philistia', color: '#4ab34a', vis: [[S('L58'), 0], [S('L58', 0.8), 1], [END, 1]],
		label: {text: '非利士人', at: [33.6, 31.3], size: 32, emblem: 'seapeoples', t0: S('L58')}},
];

// ---- camera -----------------------------------------------------------------------------------------------
const OVER: Omit<CamKey, 't'> = {lon: 34.0, lat: 34.6, span: 30};
const cam = (t: number, lon: number, lat: number, span: number, tilt = 0, ease?: CamKey['ease']): CamKey => ({t, lon, lat, span, tilt, ease});
const camera: CamKey[] = [
	cam(0, 34.5, 34.4, 33), cam(S('L02', 5), 34.0, 34.6, 29),
	cam(S('L03', 0.5), 33.0, 35.6, 26), cam(S('L04', 5.5), 30.5, 37.2, 22, 18),
	cam(S('L05', 3.5), 34.5, 34.4, 31, 0),
	cam(S('L06', 2), OVER.lon, OVER.lat, OVER.span),
	cam(S('L07', 0.8), 31.6, 29.4, 17), cam(E('L07'), 31.6, 29.6, 16),
	cam(S('L08', 0.8), 34.8, 37.8, 15), cam(E('L08'), 35.0, 37.6, 14),
	cam(S('L09', 1.0), 39.5, 34.5, 26), cam(E('L09', -1.5), 33.0, 35.6, 30),
	cam(E('L10'), OVER.lon, OVER.lat, 31),
	cam(S('L11', 1.0), 35.3, 34.0, 11, 25), cam(E('L11'), 35.6, 34.3, 10, 25),
	cam(S('L12', 1.2), 24.8, 37.6, 11, 15), cam(E('L12'), 24.6, 37.7, 10.5, 15),
	cam(S('L13', 0.5), 33.5, 35.0, 28, 0), cam(S('L14', 2), 39.0, 34.5, 40), cam(E('L14'), 38.5, 34.6, 39),
	cam(S('L15', 1.2), 30.4, 35.6, 8, 20), cam(E('L15', 0.5), 29.9, 35.9, 5.5, 28),
	cam(S('L16', 1.0), 29.8, 35.9, 5.0, 30), cam(E('L17'), 29.8, 35.9, 4.6, 30),
	cam(S('L18', 0.8), 31.5, 33.8, 34, 0), cam(E('L18'), 31.5, 34.0, 33),
	cam(S('L19', 0.6), 29.0, 35.0, 24), cam(E('L20'), OVER.lon, OVER.lat, 31),
	cam(S('L21', 1.2), 30.2, 30.9, 10, 22), cam(E('L21'), 30.4, 31.0, 9.5, 22),
	cam(S('L22', 0.8), 32.8, 33.4, 12, 10), cam(E('L23'), 33.5, 35.0, 20, 0),
	cam(S('L24', 0.5), 30.5, 36.0, 26), cam(E('L24'), 30.5, 36.2, 25),
	cam(S('L25', 1.0), 22.3, 37.4, 3.6, 25), cam(E('L26'), 22.3, 37.4, 3.3, 28),
	cam(S('L27', 0.8), 22.8, 37.8, 3.2, 25), cam(E('L27'), 22.9, 37.9, 3.0, 25),
	cam(S('L28', 1.2), 34.6, 39.8, 6, 25), cam(E('L28'), 34.6, 39.9, 5.4, 28),
	cam(S('L29', 1.0), 35.75, 35.5, 2.6, 25), cam(E('L29'), 35.8, 35.55, 2.4, 25),
	cam(S('L30', 1.0), 37.2, 35.9, 5.5, 20), cam(E('L30'), 37.3, 35.9, 5.2, 20),
	cam(S('L31', 1.0), 33.6, 35.4, 6.5, 20), cam(E('L31'), 33.8, 35.3, 6.2, 20),
	cam(S('L32', 1.0), 33.6, 35.3, 5.4, 10), cam(E('L35'), 33.7, 35.3, 5.0, 10),
	cam(S('L36', 0.5), 30.5, 35.5, 22, 0), cam(E('L37'), 30.0, 35.0, 24),
	cam(S('L38', 0.8), 32.6, 26.2, 5.5, 20), cam(E('L38'), 32.6, 26.0, 5.0, 25),
	cam(S('L39', 1.0), 32.5, 35.8, 24, 0), cam(E('L41'), 33.0, 34.2, 20),
	cam(S('L42', 1.0), 33.3, 31.7, 9.5, 18), cam(E('L43'), 33.3, 31.8, 9, 18),
	cam(S('L44', 1.0), 32.5, 30.0, 14, 0), cam(E('L45'), 31.5, 33.5, 24),
	cam(S('L46', 0.5), 33.5, 36.0, 24), cam(S('L47', 2.5), 32.0, 39.0, 8, 20), cam(E('L47'), 32.0, 39.2, 7.5, 20),
	cam(S('L48', 0.8), 34.8, 35.2, 5.5, 15), cam(E('L48'), 34.8, 35.2, 5.2, 15),
	cam(S('L49', 0.8), 35.0, 36.2, 5.5, 15), cam(E('L49'), 34.9, 36.2, 5.4, 15),
	cam(S('L50', 0.8), 29.0, 37.0, 22, 0), cam(E('L52'), 31.0, 36.0, 24),
	cam(S('L53', 1.5), 36.3, 35.2, 6, 12), cam(E('L53'), 36.3, 35.3, 5.8, 12),
	cam(S('L54', 1.0), OVER.lon, OVER.lat, 30, 0), cam(E('L54'), OVER.lon, OVER.lat, 29),
	cam(S('L55', 0.5), 34.5, 35.0, 24), cam(S('L56', 0.8), 36.5, 37.0, 9, 15), cam(E('L56'), 36.6, 37.0, 8.5, 15),
	cam(S('L57', 0.8), 35.6, 33.9, 5.5, 18), cam(E('L57', -1.5), 35.5, 33.9, 5.2, 18), cam(E('L57'), 30.0, 34.5, 22, 0),
	cam(S('L58', 0.3), 34.6, 31.7, 3.2, 18), cam(E('L58'), 34.6, 31.7, 3.0, 18),
	cam(S('L59', 0.8), 45.5, 32.4, 10, 15), cam(E('L59'), 45.5, 32.5, 9.5, 15),
	cam(S('L60', 0.8), 42.5, 35.5, 12, 10), cam(E('L60'), 42.5, 35.5, 11.5, 10),
	cam(S('L61', 1.0), 33.3, 32.0, 9, 15), cam(E('L61'), 33.4, 32.2, 8.5, 15),
	cam(S('L62', 0.8), 23.5, 37.8, 9, 15), cam(E('L62'), 23.6, 37.8, 8.5, 15),
	cam(S('L63', 0.8), 30.0, 35.5, 26, 0), cam(E('L63'), 30.5, 35.3, 27),
	cam(S('L64', 0.5), 34.0, 34.8, 32), cam(END, 34.0, 34.6, 36),
];

// ---- labels -------------------------------------------------------------------------------------------------
const L = (t0: number, t1: number, at: LonLat, text: string, kind: Label['kind'] = 'city', extra: Partial<Label> = {}): Label => ({t0, t1, at, text, kind, ...extra});
const labels: Label[] = [
	// permanent-ish geography
	L(0, END, [24.6, 33.5], '地 中 海', 'sea', {size: 40}),
	L(S('L06'), END, [25.0, 38.8], '爱琴海', 'sea', {size: 28}),
	L(S('L06'), S('L13'), [35.2, 42.6], '黑 海', 'sea'),
	L(S('L06'), S('L15'), [32.4, 22.0], '尼 罗 河', 'river', {size: 22}),
	// act 1
	L(S('L07', 0.6), E('L07', 1), P.memphis, '孟斐斯', 'city', {dx: -24, anchor: 'right'}),
	L(S('L07', 1.0), E('L07', 1), P.piramesse, '培尔-拉美西斯', 'capital', {sub: '都城'}),
	L(S('L07', 1.4), E('L07', 1), P.medinetHabu, '底比斯', 'city'),
	L(S('L07', 2.0), E('L07', 1), [35.2, 32.0], '迦南', 'region', {size: 30}),
	L(S('L08', 0.8), E('L09'), P.hattusa, '哈图沙', 'capital', {sub: '赫梯都城'}),
	L(S('L08', 2.0), E('L08', 1), P.carchemish, '卡尔凯美什', 'city'),
	L(S('L08', 2.6), E('L08', 1), P.ugarit, '乌加里特', 'city', {sub: '赫梯附庸', dx: -26, anchor: 'right'}),
	L(W('L09', '亚述'), E('L09'), P.assur, '阿舒尔', 'city'),
	L(W('L09', '巴比伦'), E('L09'), P.babylon, '巴比伦', 'capital'),
	L(W('L09', '迈锡尼'), E('L09'), P.mycenae, '迈锡尼', 'city'),
	L(S('L11', 1.0), E('L11', 0.5), P.byblos, '比布鲁斯', 'city', {dx: -24, anchor: 'right'}),
	L(S('L12', 1.0), E('L12'), P.mycenae, '迈锡尼', 'city', {dx: 30, dy: -34}),
	L(S('L12', 1.4), E('L12'), P.pylos, '皮洛斯', 'city', {dx: -24, anchor: 'right'}),
	L(S('L12', 1.8), E('L12'), P.thebesGr, '底比斯', 'city'),
	L(S('L12', 2.2), E('L12'), P.knossos, '克诺索斯', 'city'),
	L(S('L12', 2.0), E('L12'), P.miletus, '米利都', 'city', {sub: '赫梯称米拉瓦塔'}),
	L(W('L12', '阿希亚瓦'), E('L12'), [25.3, 36.9], '阿希亚瓦？', 'region', {size: 44, color: '#bff5ea'}),
	L(S('L15', 1.5), E('L18', -0.5), [30.3, 36.6], '吕基亚海岸', 'region', {size: 26}),
	L(S('L21', 1.2), E('L21'), [27.5, 30.6], '利比亚人', 'region', {size: 30}),
	L(S('L22', 0.5), E('L23'), P.ura, '乌拉港', 'city', {sub: '位置推测'}),
	L(S('L25', 1), E('L27'), [22.0, 37.35], '美塞尼亚', 'region', {size: 24}),
	L(S('L25', 1), E('L27'), [22.65, 37.85], '阿尔戈利斯', 'region', {size: 24}),
	L(S('L32', 0.5), E('L35'), P.enkomi, '恩科米', 'city', {sub: '阿拉西亚王城？'}),
	L(S('L34', 0.5), E('L34'), [30.0, 36.6], '吕基亚', 'region', {size: 30}),
	L(S('L38', 0.8), E('L38', 0.5), P.medinetHabu, '梅迪内特哈布', 'capital', {sub: '拉美西斯三世祭庙'}),
	L(S('L39', 1.8), E('L39'), [35.0, 37.1], '科德（基兹瓦特纳）', 'note', {size: 24}),
	L(S('L39', 2.6), E('L39'), P.carchemish, '卡尔凯美什', 'city'),
	L(S('L39', 3.2), E('L39'), [28.2, 38.5], '阿尔扎瓦', 'region', {size: 28}),
	L(S('L41', 0.5), E('L41', 0.5), [34.7, 31.6], '后来的非利士人地区', 'note', {size: 24, dx: -60, dy: 50, anchor: 'right'}),
	L(S('L42', 1), E('L43'), P.piramesse, '培尔-拉美西斯', 'capital'),
	L(S('L47', 2.5), E('L47'), P.gordion, '戈尔迪翁', 'city', {sub: '杜松年轮采样地'}),
	L(S('L47', 2.5), E('L47'), P.hattusa, '哈图沙', 'capital'),
	L(S('L48', 0.8), E('L48'), P.larnaca, '拉纳卡盐湖', 'city', {sub: '花粉岩芯', dx: -26, anchor: 'right'}),
	L(S('L48', 1.2), E('L48'), P.tweini, '特尔·图埃尼', 'city', {sub: '花粉剖面'}),
	L(S('L49', 0.8), E('L49'), P.alalakh, '穆基什（阿拉拉赫）', 'city'),
	L(S('L49', 0.8), E('L49'), P.ugarit, '乌加里特', 'capital', {dx: 26, dy: 18}),
	L(S('L49', 1.5), E('L49'), P.ura, '乌拉港', 'city', {sub: '位置推测'}),
	L(S('L56', 1.5), E('L56'), P.carchemish, '卡尔凯美什', 'capital'),
	L(S('L56', 1.8), E('L56'), P.melid, '梅利德', 'city'),
	L(S('L56', 2.1), E('L56'), [35.2, 38.7], '塔巴尔', 'region', {size: 26}),
	L(S('L56', 2.4), E('L56'), P.hamath, '哈马', 'city'),
	L(W('L57', '泰尔'), E('L57'), P.tyre, '泰尔', 'city', {dx: -24, anchor: 'right'}),
	L(W('L57', '西顿'), E('L57'), P.sidon, '西顿', 'city', {dx: -24, anchor: 'right'}),
	L(W('L57', '比布鲁斯'), E('L57'), P.byblos, '比布鲁斯', 'city', {dx: -24, anchor: 'right'}),
	L(S('L57', 2.6), E('L57'), P.arwad, '阿尔瓦德', 'city', {dx: -24, anchor: 'right'}),
	L(S('L58', 0.4), E('L58', 1), P.gaza, '加沙', 'city', {dx: -24, anchor: 'right'}),
	L(S('L58', 0.6), E('L58', 1), P.ashkelon, '阿什凯隆', 'city', {dx: -24, anchor: 'right'}),
	L(S('L58', 0.8), E('L58', 1), P.ashdod, '阿什杜德', 'city', {dx: -24, anchor: 'right'}),
	L(S('L58', 1.0), E('L58', 1), P.ekron, '以革伦', 'city'),
	L(S('L59', 0.8), E('L59'), P.babylon, '巴比伦', 'capital'),
	L(S('L59', 0.8), E('L59'), P.susa, '苏萨', 'capital'),
	L(S('L60', 0.8), E('L60'), P.assur, '阿舒尔', 'capital'),
	L(S('L61', 1.0), E('L61'), P.tanis, '塔尼斯', 'city'),
	L(S('L61', 1.0), E('L61'), P.byblos, '比布鲁斯', 'city', {dx: -24, anchor: 'right'}),
	L(S('L62', 0.8), E('L62', 0.5), [22.6, 38.4], '希腊 · 黑暗时代', 'region', {size: 40, color: '#d9d4c8'}),
];

// ---- arrows / routes -------------------------------------------------------------------------------------------
const GOLD = '#f2c14e', COPPER = '#d9823b', TIN = '#c9d3dc', LETTER = '#f6e3b0', SEA = '#9aa3b5', RED = '#e8432f';
const A = (t0: number, dur: number, tEnd: number, path: LonLat[], color: string, extra: Partial<Arrow> = {}): Arrow => ({t0, t1: t0 + dur, tEnd, path, color, ...extra});
const trade = (t0: number, tEnd: number, path: LonLat[], color: string, label?: string, labelAt = 0.5): Arrow =>
	A(t0, 1.6, tEnd, path, color, {width: 7, dashed: true, head: false, flow: 1.4, label, labelAt});
const tradeRoutes = (t0: number, tEnd: number): Arrow[] => [
	trade(t0, tEnd, [P.enkomi, [32.0, 35.9], P.uluburun, [27.6, 36.3], [25.0, 36.6], P.tiryns], COPPER),
	trade(t0 + 0.2, tEnd, [P.ugarit, [34.5, 35.4], P.enkomi], COPPER),
	trade(t0 + 0.4, tEnd, [P.enkomi, [33.2, 33.0], [32.3, 31.6], P.piramesse], COPPER),
	trade(t0 + 0.6, tEnd, [P.babylon, [42.5, 34.6], P.emar, P.aleppo, P.ugarit], TIN),
	trade(t0 + 0.8, tEnd, [P.tyre, [34.0, 32.0], [32.6, 31.4], P.piramesse], GOLD),
	trade(t0 + 1.0, tEnd, [P.knossos, [27.0, 33.5], [30.5, 31.8], P.piramesse], GOLD),
];
const arrows: Arrow[] = [
	// intro: the connected world
	...tradeRoutes(S('L02', 2.0), S('L03', 0.8)),
	// diplomatic letters between courts (Amarna-era)
	A(S('L10', 0.3), 1.6, E('L10', 0.3), [P.piramesse, [33.6, 35.6], P.hattusa], LETTER, {width: 5, dashed: true, head: true, label: '书信', labelAt: 0.55}),
	A(S('L10', 0.6), 1.6, E('L10', 0.3), [P.babylon, [39.0, 33.0], P.piramesse], LETTER, {width: 5, dashed: true}),
	A(S('L10', 0.9), 1.6, E('L10', 0.3), [P.assur, [38.5, 38.5], P.hattusa], LETTER, {width: 5, dashed: true}),
	A(S('L10', 1.2), 1.6, E('L10', 0.3), [P.enkomi, [32.5, 32.0], P.piramesse], LETTER, {width: 5, dashed: true}),
	// Kadesh c. 1274 BC
	A(S('L11', 0.8), 2.6, E('L11', 0.5), [P.piramesse, [33.6, 31.3], [34.9, 32.6], [35.9, 33.8], P.kadesh], '#e8b13a', {width: 16, label: '埃及军', labelAt: 0.45}),
	A(S('L11', 1.0), 2.6, E('L11', 0.5), [P.hattusa, [35.3, 38.4], [36.4, 36.6], [36.6, 35.2], P.kadesh], '#d8434f', {width: 16, label: '赫梯军', labelAt: 0.6}),
	// trade web
	...tradeRoutes(S('L13', 0.3), E('L20', 0.3)),
	A(W('L14', '铜'), 1.8, E('L14', 0.5), [P.enkomi, [31.5, 35.6], [27.8, 36.4]], COPPER, {width: 13, label: '铜：塞浦路斯', labelAt: 0.4}),
	A(W('L14', '锡就远了'), 2.6, E('L14', 0.8), [[62.0, 39.0], [52.0, 36.8], [46.0, 35.6], P.assur, [40.5, 36.3], P.emar, P.ugarit], TIN, {width: 13, label: '锡：一部分来自中亚', labelAt: 0.5}),
	A(W('L14', '锡就远了', 1.0), 1.6, E('L14', 0.8), [P.kestel, [34.4, 37.2], P.tarsus], TIN, {width: 10, label: '锡：托罗斯山', labelAt: 0.4}),
	// Uluburun ship's route (reconstructed)
	A(S('L15', 1.4), 3.0, E('L18', -1), [P.tellAbuHawam, [34.3, 34.2], [33.0, 35.8], [31.2, 36.2], P.uluburun], SEA, {width: 9, dashed: true, label: '推测航线', labelAt: 0.45}),
	A(S('L15', 3.6), 1.6, E('L18', -1), [P.uluburun, [27.8, 36.3], [25.0, 36.7], P.tiryns], SEA, {width: 7, dashed: true, head: true, glow: false}),
	// goods from at least seven regions (Cline)
	...([[[33.4, 35.1], '塞浦路斯'], [[35.0, 32.8], '迦南'], [[31.2, 30.2], '埃及'], [[32.9, 24.4], '努比亚'], [[44.4, 32.5], '巴比伦'], [[22.8, 37.6], '迈锡尼'], [[22.5, 42.5], '巴尔干']] as [LonLat, string][])
		.map(([from, name], i) => A(S('L18', 0.4 + i * 0.25), 1.4, E('L18', 0.4), [from, P.uluburun], GOLD, {width: 6, label: name, labelAt: 0.12, head: true})),
	// Mycenaean pots east, eastern goods west
	A(S('L19', 0.6), 1.8, E('L19', 0.3), [P.mycenae, [27.0, 35.2], [32.0, 33.6], P.ugarit], '#46c2b0', {width: 11, label: '迈锡尼陶器', labelAt: 0.5}),
	A(S('L19', 1.4), 1.8, E('L19', 0.3), [P.mycenae, [26.0, 34.2], [30.0, 32.0], P.piramesse], '#46c2b0', {width: 11}),
	A(W('L19', '在希腊'), 1.8, E('L19', 0.3), [P.piramesse, [27.5, 33.0], [24.0, 35.0], P.tiryns], GOLD, {width: 11, label: '埃及、近东的货物', labelAt: 0.5}),
	// Merneptah c. 1208 BC
	A(S('L21', 2.8), 2.6, E('L21', 0.8), [[25.2, 31.3], [27.6, 31.0], [29.6, 30.9]], '#a59ab5', {width: 16, label: '利比亚人 + 海上民族', labelAt: 0.45}),
	A(S('L22', 0.8), 2.4, E('L23', 0.5), [P.piramesse, [32.6, 32.6], [33.4, 35.2], P.ura], GOLD, {width: 9, dashed: true, label: '运粮船', labelAt: 0.55}),
	// Suppiluliuma II at sea off Cyprus
	A(S('L31', 1.0), 2.0, E('L31', 0.5), [P.ura, [33.4, 35.9], [33.0, 35.55]], '#d8434f', {width: 12, dashed: true, label: '赫梯舰队', labelAt: 0.5}),
	// letter Ugarit -> Alashiya
	A(S('L32', 2.0), 1.8, E('L35'), [P.ugarit, [34.9, 35.6], P.enkomi], LETTER, {width: 6, dashed: true, label: '书信 RS 18.147', labelAt: 0.5}),
	A(S('L33', 0.2), 1.6, E('L34'), [[34.2, 36.2], [35.0, 35.95], [35.62, 35.68]], RED, {width: 11, dashed: true, label: '敌船', labelAt: 0.4}),
	// sea peoples' movements (schematic: Medinet Habu names their lands as Hatti, Qode, Carchemish, Arzawa, Alashiya)
	A(S('L37', 0.2), 3.0, E('L45'), [[26.5, 37.5], [28.5, 36.4], [31.0, 36.2], [33.0, 35.8], [35.0, 35.2], [35.3, 33.5], [34.4, 31.9]], SEA, {width: 13, dashed: true, label: '海上民族（示意）', labelAt: 0.3}),
	A(S('L37', 0.8), 3.0, E('L45'), [[24.5, 36.0], [27.0, 34.6], [30.0, 32.4], [31.3, 31.65]], SEA, {width: 13, dashed: true}),
	A(S('L39', 2.0), 2.4, E('L41'), [[29.0, 38.8], [31.5, 37.8], [34.8, 37.1], [37.6, 36.9]], SEA, {width: 11, dashed: true}),
	A(S('L41', 0.3), 1.6, E('L41', 0.8), [[33.0, 33.2], [34.4, 31.75]], '#4ab34a', {width: 12, label: '佩莱赛特 → 非利士人？', labelAt: 0.1}),
	// Ramesses III year 8: Djahy (land) and the Nile mouths (sea)
	A(S('L43', 0.2), 2.0, E('L44'), [P.piramesse, [32.9, 31.1], [34.3, 31.6], [34.9, 32.5]], '#e8b13a', {width: 16, label: '埃及陆军', labelAt: 0.5}),
	A(S('L43', 1.2), 2.0, E('L44'), [[33.2, 33.2], [32.0, 32.0], [31.4, 31.65]], SEA, {width: 13, dashed: true, label: '海上民族船队', labelAt: 0.35}),
	// grain letter
	A(S('L49', 1.2), 1.6, E('L49', 0.5), [P.alalakh, [36.0, 35.9], P.ugarit], GOLD, {width: 9, label: '粮食', labelAt: 0.5}),
	A(S('L49', 2.6), 2.2, E('L49', 0.5), [P.ugarit, [35.3, 36.2], [34.6, 36.4], P.ura], GOLD, {width: 9, dashed: true, label: '2000 单位', labelAt: 0.5}),
	// aftermath
	A(S('L57', 2.8), 2.4, E('L57', 0.2), [P.tyre, [32.0, 33.6], [27.0, 34.2], [21.5, 35.0], [17.5, 35.6]], '#8a4ad0', {width: 11, dashed: true, label: '腓尼基人向西航行', labelAt: 0.5}),
	A(S('L59', 1.0), 2.2, E('L59', 0.5), [P.susa, [46.6, 32.6], P.babylon], RED, {width: 16, label: '埃兰入侵', labelAt: 0.5}),
	A(S('L61', 1.4), 2.2, E('L61', 0.5), [P.tanis, [33.2, 32.0], [34.6, 33.3], P.byblos], GOLD, {width: 9, dashed: true, label: '温阿蒙', labelAt: 0.5}),
];

// ---- markers ---------------------------------------------------------------------------------------------------
const M = (t: number, tEnd: number, at: LonLat, kind: Marker['kind'], label?: string, date?: string, extra: Partial<Marker> = {}): Marker => ({t, tEnd, at, kind, label, date, ...extra});
const quickFires = [P.pylos, P.mycenae, P.hattusa, P.ugarit, P.emar, P.thebesGr, P.tiryns].map((at, i) => M(S('L03', 0.6 + i * 0.28), S('L05', 0.5), at, 'fire'));
const markers: Marker[] = [
	...quickFires,
	M(S('L11', 3.4), E('L11', 0.5), P.kadesh, 'battle', '卡迭石之战', '约前1274年'),
	M(S('L15', 1.2), E('L18', 0.3), P.uluburun, 'wreck', '乌鲁布伦沉船', '约前14世纪末', {dx: -26, dy: 34}),
	M(S('L21', 4.6), E('L21', 0.8), [30.0, 30.95], 'battle', '麦伦普塔赫击退联军', '约前1208年 · 地点不确定', {dx: 26, dy: 40}),
	// the destructions (only well-attested ones; see script.md)
	M(S('L25', 1.4), S('L46'), P.pylos, 'fire', '皮洛斯', '约前1180年 焚毁'),
	M(W('L27', '迈锡尼'), S('L46'), P.mycenae, 'fire', '迈锡尼', '地震、火灾', {dx: -26}),
	M(W('L27', '梯林斯'), S('L46'), P.tiryns, 'quake', '梯林斯', '约前1200年 地震'),
	M(W('L27', '底比斯'), S('L46'), P.thebesGr, 'fire', '底比斯', '焚毁'),
	M(S('L28', 1.6), S('L46'), P.hattusa, 'fire', '哈图沙', '焚毁 · 此前可能已被放弃'),
	M(S('L29', 1.2), S('L46'), P.ugarit, 'fire', '乌加里特', '约前1185年前后 被毁', {dx: -26}),
	M(S('L30', 1.2), S('L46'), P.emar, 'fire', '埃马尔', '约前1185年 被毁'),
	M(S('L31', 2.6), E('L31', 0.4), [32.8, 35.45], 'battle', '海战', '塞浦路斯外海', {dx: -26}),
	M(S('L33', 0.8), E('L34'), P.ugarit, 'fire'),
	M(S('L39', 2.0), E('L39', 0.5), P.hattusa, 'fire', '赫梯'),
	M(S('L39', 2.4), E('L39', 0.5), [35.0, 37.0], 'fire'),
	M(S('L39', 2.8), E('L39', 0.5), P.carchemish, 'fire'),
	M(S('L39', 3.2), E('L39', 0.5), [28.2, 38.2], 'fire'),
	M(S('L39', 3.6), E('L39', 0.5), P.enkomi, 'fire', '阿拉西亚'),
	M(S('L43', 2.0), E('L44'), [34.95, 32.6], 'battle', '扎希之战', '陆战 · 大致位置', {dx: 26}),
	M(S('L43', 3.0), E('L44'), [31.5, 31.55], 'battle', '尼罗河口海战', '约前1177年（或前1175年）', {dx: -26, dy: 36}),
	M(S('L47', 2.8), E('L47', 0.5), P.gordion, 'star', '树木年轮', '前1198—前1196年 连续大旱', {dx: 26, dy: 44}),
	M(S('L48', 0.8), E('L48'), P.larnaca, 'star'),
	M(S('L48', 1.2), E('L48'), P.tweini, 'star'),
	...[P.mycenae, P.tiryns, P.troy, P.ugarit, P.knossos, P.miletus].map((at, i) => M(S('L50', 1.2 + i * 0.3), E('L50', 0.5), at, 'quake')),
	...[[P.alalakh, '阿拉拉赫'], [P.qatna, '卡特纳'], [P.kadesh, '卡迭石'], [P.hamath, '哈马'], [P.aleppo, '阿勒颇']].map(([at, n], i) =>
		M(W('L53', '很多地图上', i * 0.35), E('L53', 0.5), at as LonLat, 'doubt', n as string, '没有毁灭证据', {dx: 26})),
	M(S('L59', 2.6), E('L59', 0.5), P.babylon, 'fire', '巴比伦陷落', '约前1155年', {dx: -26}),
];

// ---- cards -----------------------------------------------------------------------------------------------------
const C = (t0: number, t1: number, title: string, lines: string[], source?: string, extra: Partial<Card> = {}): Card => ({t0, t1, title, lines, source, ...extra});
const cards: Card[] = [
	C(W('L04', '希腊人'), E('L04', 0.3), '文字消失', ['线形文字B：约前1200年后不再使用', '希腊字母：约前8世纪才出现'], '来源：WP "Linear B", "Greek Dark Ages"', {tag: '希腊'}),
	C(S('L10', 0.4), E('L10', 0.4), '大国国王的书信', ['埃及、赫梯、巴比伦、亚述、阿拉西亚……', '国王之间互称“兄弟”', '联姻、互赠黄金、战车、马匹'], '阿马尔奈书信（约前1360—前1330年）等；Cline 2021', {tag: '外交'}),
	C(W('L11', '十几年后'), E('L11', 0.3), '埃及—赫梯和约', ['约前1259年', '拉美西斯二世 × 哈图西里三世', '现存最早的和平条约之一'], '来源：WP "Egyptian–Hittite peace treaty"', {tag: '和约'}),
	C(S('L16', 0.2), E('L17', 0.5), '乌鲁布伦沉船的货物', ['铜锭 354 块，约 10 吨（塞浦路斯铜）', '锡 约 1 吨 → 可炼约 11 吨青铜', '玻璃锭 约 175 块 · 乌木 · 象牙', '刻有奈费尔提蒂之名的金圣甲虫'], '来源：WP "Uluburun shipwreck"（Pulak 发掘）', {tag: '约前1320年'}),
	C(S('L26', 0.3), E('L26', 0.5), '线形文字B泥板', ['皮洛斯王宫出土一千多块', '原本是没烧过的泥板', '王宫大火把它们烧成了陶'], '来源：Cline 2021；WP "Linear B"', {tag: '皮洛斯'}),
	C(S('L33', 0.2), E('L35', 0.5), '乌加里特国王致阿拉西亚国王', ['“敌人的船来了，我的城市被烧……”', '“我的军队都在赫梯，我的船都在吕基亚。”', '“敌人的七艘船，给我们造成了很大的破坏。”'], 'RS 18.147，据 Cline 2021 英译转述；“窑中泥板”之说已被否定', {tag: '泥板书信', width: 640, side: 'left', top: 200}),
	C(S('L39', 0.2), E('L40', 0.6), '梅迪内特哈布 · 第八年铭文', ['“外国人在他们的岛屿上密谋……”', '“没有一个国家能抵挡他们……”', '佩莱赛特 · 提杰克尔 · 舍克莱什 · 德年 · 韦舍什'], '拉美西斯三世祭庙第二塔门，据 WP "Sea Peoples" 英译转述', {tag: '埃及铭文', width: 700}),
	C(S('L42', 0.2), E('L42', 0.6), '拉美西斯三世第八年', ['约前1177年（Cline，Kitchen 年表）', '或约前1175年（另一年表）'], '绝对年代均为约数', {tag: '年代有争议'}),
	C(S('L45', 0.2), E('L45', 0.6), '海上民族：凶手还是难民？', ['他们可能是入侵者', '也可能是被同一场灾难赶出家园的人', '很可能两者都有'], 'Cline 2021；Knapp & Manning 2016', {tag: '解读'}),
	C(S('L47', 0.3), E('L47', 0.5), '嫌疑人一：干旱', ['安纳托利亚杜松树轮', '前1198—前1196年 连续三年严重干旱', '与赫梯崩溃时间吻合'], 'Manning et al., Nature 614 (2023)', {tag: '证据'}),
	C(S('L48', 0.2), E('L48', 0.5), '花粉记录', ['塞浦路斯拉纳卡盐湖、叙利亚特尔·图埃尼', '约前1200年前后转干'], 'Kaniewski et al., PLoS ONE 8 (2013)；也有学者质疑饥荒普遍性', {tag: '证据'}),
	C(S('L50', 0.3), E('L50', 0.5), '嫌疑人二：地震', ['“地震风暴”：几十年里连串地震', '迈锡尼、梯林斯等有地震破坏迹象'], 'Nur & Cline, J. Archaeological Science 27 (2000)；后来的研究认为影响被高估', {tag: '假说'}),
	C(S('L51', 0.3), E('L51', 0.5), '嫌疑人三：战争方式', ['投枪、长剑武装的步兵', '对付昂贵的战车部队'], 'Drews 1993, The End of the Bronze Age', {tag: '假说'}),
	C(S('L52', 0.2), E('L52', 0.5), '其他嫌疑人', ['内乱 · 饥荒 · 瘟疫', '贸易网中断：缺铜、缺锡、缺粮'], 'Knapp & Manning 2016；Cline 2021', {tag: '假说'}),
	C(S('L53', 0.3), E('L53', 0.6), '毁灭点可靠吗？', ['153 处“毁灭”中约 94 处', '证据不足、年代有误或根本没发生'], 'Millek 2023, Destruction and Its Impact…', {tag: '反方证据', side: 'left', top: 220}),
	C(S('L54', 0.3), E('L54', 0.6), '主流看法：完美风暴', ['干旱 + 地震 + 战乱 + 移民', '+ 贸易网断裂', '叠加在一起，压垮了整个体系'], 'Cline 2021；Knapp & Manning 2016', {tag: '结论'}),
	C(S('L63', 0.3), E('L63', 0.6), '废墟上的新东西', ['铁器时代', '腓尼基字母 → 希腊字母', '希腊城邦'], '', {tag: '之后'}),
];

const banners: Banner[] = [
	{t0: S('L05', 0.8), t1: E('L05', 0.6), text: '青铜时代大崩溃', sub: '约公元前1200—前1150年'},
	{t0: S('L06'), t1: S('L06', 2.6), text: '第一幕 · 大国俱乐部'},
	{t0: S('L13'), t1: S('L13', 2.2), text: '第二幕 · 贸易网'},
	{t0: S('L24'), t1: S('L24', 3.0), text: '第三幕 · 大火'},
	{t0: S('L36'), t1: S('L37', 2.0), text: '第四幕 · 海上民族'},
	{t0: S('L46'), t1: S('L46', 2.6), text: '第五幕 · 嫌疑人'},
	{t0: S('L55'), t1: S('L55', 2.2), text: '第六幕 · 废墟之后'},
	{t0: S('L67', 0.3), t1: END - 0.5, text: '下一集 · 走出黑暗时代'},
];

const year: [number, number][] = [
	[0, 1200], [S('L06'), 1200], [S('L06', 1.2), 1250], [S('L11', 0.5), 1250], [S('L11', 1.5), 1274], [W('L11', '十几年后'), 1274], [W('L11', '十几年后', 1), 1259],
	[S('L12'), 1259], [S('L12', 1), 1250], [S('L15', 0.5), 1250], [S('L15', 1.5), 1320], [S('L19'), 1320], [S('L19', 1), 1250],
	[S('L21', 1.5), 1250], [S('L21', 2.5), 1208], [S('L24'), 1208], [S('L24', 1), 1200], [S('L25', 1), 1200], [S('L25', 2), 1180],
	[S('L27'), 1180], [S('L27', 1), 1190], [S('L29'), 1190], [S('L29', 1), 1185], [S('L31'), 1185], [S('L31', 1), 1190],
	[S('L32'), 1190], [S('L32', 1), 1185], [S('L36'), 1185], [S('L36', 1), 1180], [S('L42', 1), 1180], [S('L42', 2), 1177],
	[S('L44'), 1177], [S('L44', 2), 1150], [S('L46'), 1150], [S('L47', 1), 1198], [S('L48'), 1198], [S('L48', 1), 1200],
	[S('L55'), 1200], [S('L55', 1.5), 1100], [S('L59'), 1100], [S('L59', 1), 1155], [S('L60'), 1155], [S('L60', 1), 1100],
	[S('L61', 1), 1100], [S('L61', 2), 1075], [S('L62'), 1075], [S('L62', 1), 1000], [S('L64'), 1000],
];

const captions: [number, string][] = [
	[0, '底图：AWS Terrain Tiles（SRTM 等）· Natural Earth ｜ 疆域据 Enyavar《Ancient Near East 1200BC》、《Map Hittite rule》(Wikimedia, CC BY-SA)，为近似范围'],
	[S('L15'), '乌鲁布伦沉船：WP / Pulak ｜ 航线为推测'],
	[S('L24'), '毁灭点：只标证据较可靠的遗址；年代均为约数（Cline 2021；Millek 2023）'],
	[S('L36'), '海上民族路线为示意，铭文未记录具体航线 ｜ 梅迪内特哈布铭文据 WP 英译'],
	[S('L46'), '各项证据见 script.md 出处'],
	[S('L55'), '约前1100—前900年形势，据 Enyavar《Ancient Near East 0900BC》等，近似范围'],
];

export const spec: EpisodeSpec & {id: string} = {
	id: 'ep01-bronze-collapse', fps: 30, duration: END, title: '青铜时代大崩溃', series: '地图推演 · 青铜时代大崩溃',
	layers: layers as any, polities, geo: 'geo/polities.geojson', camera, labels, arrows, markers, cards, banners,
	year: {keys: year, approx: true}, captions, subs,
};
