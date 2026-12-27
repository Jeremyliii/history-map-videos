import tim from './timings.json';
import avail from './avail.json';
import {B, P, POWERS, REAL_FIRES} from '../ep01-versions/common';
import type {LonLat} from '../../render/src/lib/types';

const b = new B(tim as any, 0.6);   // 2 s lead: room for the first chapter card
b.cinema = true; b.doc = true;
const {S, E} = b;
const A = avail as any;
const I = (name: string, t0: number, t1: number) => b.illusAt(A, name, t0, t1);
const M = (a: number, c: number, r = 0.5) => a + (c - a) * r;

// ---- 画面：一句话基本只配一张图（切图太频繁会眼花），长句两张；一张图只出现一次 ----
const T = (n: number) => (n > 32 ? b.END : S('L' + String(n).padStart(2, '0'), -0.15));
// 规则：一张图至少停 3.5 秒。太短的句子，让它的图提前一点接在上一张后面（st = 这句画面的起点）
const MIN = 3.6;
const L = (tim as any).lines as any[];
const sec = (n: number) => L.find(l => l.id === 'L' + String(n).padStart(2, '0')).section;
const first = (n: number) => n >= 1 && n <= 31 && sec(n) !== sec(n - 1);   // first line of a section: its card covers the cut
const st = (n: number): number => (n > 32 ? b.END : Math.min(T(n) - (first(n) ? 1.0 : 0), T(n + 1) - MIN));
const pics = (n: number, ...names: string[]) =>
	names.forEach((nm, i) => I(nm, M(st(n), st(n + 1), i / names.length), M(st(n), st(n + 1), (i + 1) / names.length)));
const t05 = st(7), t06 = st(8), t23 = T(1), t24 = st(2);
// pics(2, '52_broken_clay_tablet_g');   (AI picture, replaced by film clip 12-17)
// pics(3, '135_hattusa_burnt_ruins_epic_g');   (AI picture, replaced by film clip 12-17)
// pics(4, '136_melt_temple_bronze_arrowheads_g');   (AI picture, replaced by film clip 12-17)
// pics(5, '137_syria_famine_grain_barter_g');   (AI picture, replaced by film clip 12-17)
// pics(6, '24_ugarit_harbor_epic_g');   (AI picture, replaced by film clip 12-17)
// pics(8, '128_cedar_wine_glass_cargo_g');   (AI picture, replaced by film clip 12-17)
// pics(9, '85_merchants_quay_g');   (AI picture, replaced by film clip 12-17)
// pics(10, '04_kings_brothers_g');   (AI picture, replaced by film clip 12-17)
// pics(11, '97_cracked_riverbed_g');   (AI picture, replaced by film clip 12-17)
// pics(12, '81_empty_granary_g');   (AI picture, replaced by film clip 12-17)
// pics(13, '98_messenger_tablet_g');   (AI picture, replaced by film clip 12-17)
// pics(14, '47_urgent_tablet_hands_g');   (AI picture, replaced by film clip 12-17)
// pics(15, '13_grain_ship_g');   (AI picture, replaced by film clip 12-17)
// pics(16, '28_horizon_sails_g');   (AI picture, replaced by film clip 12-17)
// pics(17, '01_ugarit_letter_g');   (AI picture, replaced by film clip 12-17)
// pics(18, '02_sea_peoples_fleet_g');   (AI picture, replaced by film clip 12-17)
// pics(19, '49_seven_dark_ships_g');   (AI picture, replaced by film clip 12-17)
// pics(20, '03_ugarit_burning_epic_g');   (AI picture, replaced by film clip 12-17)
// pics(21, '89_tablet_shelves_fire_g');   (AI picture, replaced by film clip 12-17)
// pics(22, '101_cyclopean_wall_quake_g');   (AI picture, replaced by film clip 12-17)
// pics(23, '138_pylos_oil_jars_fire_g');   (AI picture, replaced by film clip 12-17)
// pics(24, '15_revolt_g');   (AI picture, replaced by film clip 12-17)
// pics(25, '09_hattusa_empty_epic_g');   (AI picture, replaced by film clip 12-17)
// pics(26, '103_delta_sea_battle_epic_g');   (AI picture, replaced by film clip 12-17)
// pics(27, '129_egypt_retreat_canaan_g');   (AI picture, replaced by film clip 12-17)
// pics(28, '90_goats_mud_hut_g');   (AI picture, replaced by film clip 12-17)
// pics(29, '133_tyre_harbor_purple_cloth_g');   (AI picture, replaced by film clip 12-17)
// pics(30, '18_alphabet_g');   (AI picture, replaced by film clip 12-17)
// pics(31, '132_ugarit_quay_buried_sand_g');   // was two pictures while this line ran to the end of the film; with the ending line after it each got 3.1 s   (AI picture, replaced by film clip 12-17)
// pics(32, '172_ruins_and_new_harbor_g', '173_last_tin_ingot_question_g');   // 小结尾   (AI picture, replaced by film clip 12-17)

// 影视/实拍片段，一句一段（AI 图换成影视片段，要对得上台词）
I('clips/p1_L00.mp4', 0, st(1));   // 开头几秒用影视画面，不只放地图
I('clips/p1_L02.mp4', st(2), st(3));
I('clips/p1_L03.mp4', st(3), st(4));
I('clips/p1_L04.mp4', st(4), st(5));
I('clips/p1_L05.mp4', st(5), st(6));
I('clips/p1_L06.mp4', st(6), st(7));
I('clips/p1_L08.mp4', st(8), st(9));
I('clips/p1_L09.mp4', st(9), st(10));
I('clips/p1_L10.mp4', st(10), st(11));
I('clips/p1_L11.mp4', st(11), st(12));
I('clips/p1_L12.mp4', st(12), st(13));
I('clips/p1_L13.mp4', st(13), st(14));
I('clips/p1_L14.mp4', st(14), st(15));
I('clips/p1_L15.mp4', st(15), st(16));
I('clips/p1_L16.mp4', st(16), st(17));
I('clips/p1_L17.mp4', st(17), st(18));
I('clips/p1_L18.mp4', st(18), st(19));
I('clips/p1_L19.mp4', st(19), st(20));
I('clips/p1_L20.mp4', st(20), st(21));
I('clips/p1_L21.mp4', st(21), st(22));
I('clips/p1_L22.mp4', st(22), st(23));
I('clips/p1_L23.mp4', st(23), st(24));
I('clips/p1_L24.mp4', st(24), st(25));
I('clips/p1_L25.mp4', st(25), st(26));
I('clips/p1_L26.mp4', st(26), st(27));
I('clips/p1_L27.mp4', st(27), st(28));
I('clips/p1_L28.mp4', st(28), st(29));
I('clips/p1_L29.mp4', st(29), st(30));
I('clips/p1_L30.mp4', st(30), st(31));
I('clips/p1_L31.mp4', st(31), st(32));
I('clips/p1_L32.mp4', st(32), st(33));

b.chapterCards();

// 地图 2：铜、锡、金子的东地中海贸易网（L07）
b.tradeWeb(t05, t06, true);
b.year(t05, 1250);

// 地图 0（L00 开场）：先问一句“你听说过赫梯帝国吗”，地图上只亮赫梯；然后才是黑幕“垮掉的五十年”
b.shots.push([0, T(1)]); b.cut(0).cam(0, [37.5, 36.6], 31).cam(T(1), [38.5, 36.0], 28);   // Hatti and Babylon both in view
b.show(['hatti'], 0, T(1));
b.label(0.3, T(1), P.hattusa, '哈图沙', 'city');
b.arrow(3.75, 1.5, T(1), [P.hattusa, [36.3, 37.6], P.aleppo, P.emar, [42.5, 34.6], P.babylon], '#f2c14e', {width: 24, glow: true});   // Mursili I's march, c. 1595 BC
b.marker(5.2, T(1), P.babylon, 'battle', '巴比伦', undefined, {size: 70, always: true});
b.year(0, 1250);
// I('140_mursili_over_babylon_epic_g', 0, 3.6);   (AI picture removed 12-17)   // 开场图：前半句是图，后半句切回赫梯地图

// 地图 1（L01）：五十年里各城起火，铜锡海路断开，大国暗下去
b.hold(t23, t24, [32.2, 35.8], 26, 0, 0.96);
b.show([...POWERS, 'ugarit'], t23, t24);
const breakRoutes: [LonLat[], string, string?][] = [
	[[P.enkomi, [32.0, 35.9], P.uluburun, [27.6, 36.3], P.tiryns], '#f08a2c', '铜'],
	[[P.enkomi, [33.2, 33.0], P.piramesse], '#f08a2c'],
	[[P.babylon, [42.5, 34.6], P.emar, P.aleppo, P.ugarit], '#e6eef5', '锡'],
];
const span3 = t24 - t23, snap1 = t23 + 2.0;   // routes whole first, then they break
breakRoutes.forEach(([path, color, label]) =>
	b.arrow(t23, 0.5, t24, path, color, {width: 20, glow: true, head: false, flow: 1.6, flowR: 11, label, labelSize: 42, labelAt: 0.5, cutAt: snap1})
);
b.marker(snap1, t24, P.uluburun, 'cut', undefined, undefined, {size: 80});
b.marker(snap1 + 0.12, t24, P.emar, 'cut', undefined, undefined, {size: 80});
REAL_FIRES.forEach(([at, name], i) => b.marker(snap1 + 0.2 + i * 0.3, t24, at, 'fire', name, undefined, {size: 60}));
b.burn(['ugarit', 'hatti', 'mycenaean'], snap1, t24, 0.9);
b.burn(['egypt'], t23 + span3 * 0.65, t24, 0.45);
b.year(t23, 1185);


// ---- 音乐：开场低沉（避开明亮的叮叮声），之后每个小节换一段 ----
// (EchoesOfTime is 99% below 250 Hz: silent on a phone -> no audible music in the opening)
b.act(0, 'extras/x_mystery_ShadowsAndDust_ScottBuckley.mp3', 0, 3);   // Gemini (phone-speaker listen): -2 was only faintly audible
b.act(S('L06', -0.4), '12_hopeful_AgeOfWonder_ScottBuckley.mp3', 0, -1);   // PassageOfTime's bright plucks sounded too bright
b.act(S('L11', -0.4), '04_tension_Juggernaut_ScottBuckley.mp3', 0, -1);
b.act(S('L16', -0.3), '05_tension_TheEncounter_ScottBuckley.mp3', 20, 0);
b.act(S('L22', -0.4), '10_aftermath_MemoriesOfStone_ScottBuckley.mp3', 0, 0);
b.act(S('L28', -0.4), '11_aftermath_TheFall_ScottBuckley.mp3', 45, -1);

export const spec = b.spec('ep01-p1');
