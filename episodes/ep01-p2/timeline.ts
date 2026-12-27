import tim from './timings.json';
import avail from './avail.json';
import {B, P, POWERS, REAL_FIRES} from '../ep01-versions/common';
import type {LonLat} from '../../render/src/lib/types';

// 第二期（12-15 重做）：稿子和每句配图由 LLM（Gemini）生成，做法同第一期
const b = new B(tim as any, 0.6);
b.cinema = true; b.doc = true;
const {S, E} = b;
const A = avail as any;
const I = (name: string, t0: number, t1: number) => b.illusAt(A, name, t0, t1);
const M = (a: number, c: number, r = 0.5) => a + (c - a) * r;

// ---- 画面：一句话一张图，每张至少停 3.5 秒，一张图只出现一次 ----
const N = 31;
const T = (n: number) => (n <= 0 ? 0 : n > N ? b.END : S('L' + String(n).padStart(2, '0'), -0.15));
const MIN = 3.6;
const L = (tim as any).lines as any[];
const sec = (n: number) => L.find(l => l.id === 'L' + String(n).padStart(2, '0')).section;
const first = (n: number) => n >= 1 && n <= N && sec(n) !== sec(n - 1);   // first line of a section: its card covers the cut
const st = (n: number): number => (n <= 0 ? 0 : n > N ? b.END : Math.min(T(n) - (first(n) ? 1.0 : 0), T(n + 1) - MIN));
const pics = (n: number, ...names: string[]) =>
	names.forEach((nm, i) => I(nm, M(st(n), st(n + 1), i / names.length), M(st(n), st(n + 1), (i + 1) / names.length)));
// pics(0, '145_silent_royal_armory_g');   (AI picture, replaced by film clip 12-17)
// pics(1, '146_bronze_army_battlefield_g');   (AI picture, replaced by film clip 12-17)
// pics(2, '147_cyprus_mine_bent_sword_g');   (AI picture, replaced by film clip 12-17)
// pics(3, '148_royal_foundry_alloying_g');   (AI picture, replaced by film clip 12-17)
// pics(4, '149_egyptian_copper_treasury_g');   (AI picture, replaced by film clip 12-17)
// pics(5, '150_tin_ingot_arsenal_g');   (AI picture, replaced by film clip 12-17)
// pics(6, '151_eastern_mediterranean_search_g');   (AI picture, replaced by film clip 12-17)
// pics(7, '152_central_asian_tin_mine_g');   (AI picture, replaced by film clip 12-17)
// pics(8, '153_pamir_blizzard_caravan_g');   (AI picture, replaced by film clip 12-17)
// pics(9, '154_mesopotamian_river_caravan_g');   (AI picture, replaced by film clip 12-17)
// pics(10, '155_mesopotamian_customs_gate_g');   (AI picture, replaced by film clip 12-17)
// pics(11, '156_ugarit_harbor_unloading_g');   (AI picture, replaced by film clip 12-17)
// pics(13, '157_uluburun_shipwreck_storm_g');   (AI picture, replaced by film clip 12-17)
// pics(14, '158_underwater_wreck_discovery_g');   (AI picture, replaced by film clip 12-17)
// pics(16, '159_palace_foundry_night_shift_g');   (AI picture, replaced by film clip 12-17)
// pics(17, '160_battle_of_kadesh_chariots_g');   (AI picture, replaced by film clip 12-17)
// pics(18, '161_chariot_bronze_wheel_charge_g');   (AI picture, replaced by film clip 12-17)
// pics(19, '44_med_fleet_sails_epic');   (AI picture, replaced by film clip 12-17)
// pics(21, '162_burning_emar_caravan_halted_g');   (AI picture, replaced by film clip 12-17)
// pics(22, '163_fall_of_ugarit_harbor_g');   (AI picture, replaced by film clip 12-17)
// pics(23, '164_hiding_bronze_hoard_g');   (AI picture, replaced by film clip 12-17)
// pics(24, '165_ruined_mycenaean_citadel_g');   (AI picture, replaced by film clip 12-17)
// pics(25, '166_scavenging_scrap_bronze_g');   (AI picture, replaced by film clip 12-17)
// pics(26, '167_extinguished_bronze_foundry_g');   (AI picture, replaced by film clip 12-17)
// pics(27, '168_desperate_iron_mining_g');   (AI picture, replaced by film clip 12-17)
// pics(28, '169_widespread_village_iron_smelting_g');   (AI picture, replaced by film clip 12-17)
// pics(29, '170_forging_glowing_iron_sword_g');   (AI picture, replaced by film clip 12-17)
// pics(30, '171_greek_iron_age_market_g');   (AI picture, replaced by film clip 12-17)
// pics(31, '174_cold_furnaces_iron_hillside_g', '175_new_iron_sword_who_next_g');   // 小结尾（Gemini 推荐版，12-16）   (AI picture, replaced by film clip 12-17)

// 影视/实拍片段，一句一段（AI 图换成影视片段，要对得上台词）
I('clips/p2_L00.mp4', st(0), st(1));
I('clips/p2_L01.mp4', st(1), st(2));
I('clips/p2_L02.mp4', st(2), st(3));
I('clips/p2_L03.mp4', st(3), st(4));
I('clips/p2_L04.mp4', st(4), st(5));
I('clips/p2_L05.mp4', st(5), st(6));
I('clips/p2_L06.mp4', st(6), st(7));
I('clips/p2_L07.mp4', st(7), st(8));
I('clips/p2_L08.mp4', st(8), st(9));
I('clips/p2_L09.mp4', st(9), st(10));
I('clips/p2_L10.mp4', st(10), st(11));
I('clips/p2_L11.mp4', st(11), st(12));
I('clips/p2_L13.mp4', st(13), st(14));
I('clips/p2_L14.mp4', st(14), st(15));
I('clips/p2_L16.mp4', st(16), st(17));
I('clips/p2_L17.mp4', st(17), st(18));
I('clips/p2_L18.mp4', st(18), st(19));
I('clips/p2_L19.mp4', st(19), st(20));
I('clips/p2_L21.mp4', st(21), st(22));
I('clips/p2_L22.mp4', st(22), st(23));
I('clips/p2_L23.mp4', st(23), st(24));
I('clips/p2_L24.mp4', st(24), st(25));
I('clips/p2_L25.mp4', st(25), st(26));
I('clips/p2_L26.mp4', st(26), st(27));
I('clips/p2_L27.mp4', st(27), st(28));
I('clips/p2_L28.mp4', st(28), st(29));
I('clips/p2_L29.mp4', st(29), st(30));
I('clips/p2_L30.mp4', st(30), st(31));
I('clips/p2_L31.mp4', st(31), st(32));

b.chapterCards();

// 地图 1（L12）：中亚的锡经两河流域到乌加里特，和塞浦路斯的铜汇合
const m1a = st(12), m1b = st(13);
b.tinRoute(m1a, m1b);
b.year(m1a, 1350);

// 地图 2（L15）：乌鲁布伦沉船，一条木船汇集七地货物
b.sevenOrigins(st(15), st(16));

// 地图 3（L20）：运锡运铜的路线断成几截，几座城起火
const t21 = st(20), t22 = st(21);
const tinNorth: LonLat[] = [[58.0, 38.0], [50.0, 36.4], P.assur, P.emar, P.ugarit];
const seaCopper: LonLat[] = [P.enkomi, [32.0, 35.8], P.uluburun, [26.8, 36.6], P.mycenae];
const snap = t21 + 2.8;   // the routes are shown whole first, then they break
b.shots.push([t21, t22]); b.cut(t21).cam(t21, [37.0, 35.2], 36).cam(snap, [36.6, 35.2], 35).cam(snap + 0.25, [36.0, 35.2], 31).cam(t22, [36.0, 35.2], 29);
b.show(['hatti', 'ugarit', 'mycenaean'], t21, t22);
b.arrow(t21, 0.5, t22, tinNorth, '#e6eef5', {width: 22, glow: true, head: false, flow: 1.6, flowR: 12, label: '锡', labelSize: 44, labelAt: 0.4, cutAt: snap});
b.arrow(t21, 0.5, t22, seaCopper, '#f08a2c', {width: 22, glow: true, head: false, flow: 1.6, flowR: 12, label: '铜', labelSize: 44, labelAt: 0.5, cutAt: snap});
b.marker(snap, t22, P.emar, 'cut', undefined, undefined, {size: 84});
b.marker(snap + 0.12, t22, P.uluburun, 'cut', undefined, undefined, {size: 84});
REAL_FIRES.forEach(([at, name], i) => b.marker(snap + 0.2 + i * 0.22, t22, at, 'fire', name, undefined, {size: 62}));
b.burn(['ugarit', 'hatti', 'mycenaean'], snap, t22, 0.9);
b.label(snap + 0.5, t22, [38.5, 32.6], '生命线中断', 'region', {size: 68, color: '#ff6a55'});
b.year(t21, 1185);

// ---- 音乐：开场要在手机上听得见、不刺耳（第一期的教训），之后每个小节换一段 ----
b.act(0, 'extras/x_mystery_ShadowsAndDust_ScottBuckley.mp3', 0, 3);
b.act(S('L06', -0.4), '07_epic_Uprising_ScottBuckley.mp3', 12, -2);
b.act(S('L11', -0.4), '12_hopeful_AgeOfWonder_ScottBuckley.mp3', 0, -1);
b.act(S('L16', -0.4), '04_tension_Juggernaut_ScottBuckley.mp3', 0, -1);
b.act(S('L20', -0.3), '10_aftermath_MemoriesOfStone_ScottBuckley.mp3', 30, 0);
b.act(S('L25', -0.4), '11_aftermath_TheFall_ScottBuckley.mp3', 45, -1);

export const spec = b.spec('ep01-p2');
