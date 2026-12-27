import tim from './timings.json';
import avail from './avail.json';
import {B, P, POWERS, REAL_FIRES} from '../ep01-versions/common';
import type {LonLat} from '../../render/src/lib/types';

const b = new B(tim as any);
b.cinema = true; b.doc = true;
const {S, E} = b;
const A = avail as any;
const I = (name: string, t0: number, t1: number) => b.illusAt(A, name, t0, t1);
const M = (a: number, c: number, r = 0.5) => a + (c - a) * r;

// ---- 土层里的黑灰 ----
const t01 = E('L02', 0.1);
const t02 = E('L04', 0.1);
I('16_archaeologist', 0, M(0, t01, 0.34));
I('71_black_ash_stratum', M(0, t01, 0.34), M(0, t01, 0.67));
I('72_palace_ruin_ash', M(0, t01, 0.67), t01);

I('31_tablet_dig', t01, M(t01, t02, 0.34));
I('73_excavation_table_clues', M(t01, t02, 0.34), M(t01, t02, 0.66));
I('51_temple_relief_closeup', M(t01, t02, 0.66), t02);

// ---- 说法一：海盗灭了文明 ----
const t03 = E('L05', 0.1);
const t04 = E('L07', 0.1);
const t05 = E('L08', 0.2);
const t06 = E('L09', 0.1);
const t07 = S('L13', -0.1);
I('02_sea_peoples_fleet', t02, M(t02, t03));
b.titles.push({t0: E('L04', 0.15), t1: E('L04', 2.65), text: '青铜时代大崩溃', sub: '约公元前1200年'});
I('49_seven_dark_ships', M(t02, t03), t03);

I('10_ramesses', t03, M(t03, t04, 0.35));
I('74_medinet_habu_inscription', M(t03, t04, 0.35), M(t03, t04, 0.68));
I('75_sea_battle_prows', M(t03, t04, 0.68), t04);

// 地图 1：海上民族一路南下，前 1177 年在尼罗河口遇阻
b.seaPeoples(t04, t05);

I('11_oxcarts', t05, M(t05, t06));
I('76_refugee_wheel_closeup', M(t05, t06), t06);

I('01_ugarit_letter', t06, M(t06, t07, 0.28));
I('77_reed_stylus_panic', M(t06, t07, 0.28), M(t06, t07, 0.52));
I('48_soldiers_marching_north', M(t06, t07, 0.52), M(t06, t07, 0.76));
I('03_ugarit_burning', M(t06, t07, 0.76), t07);

// ---- 说法二：铁器打垮青铜 ----
const t08 = E('L15', 0.1);
const t09 = E('L16', 0.2);
const t10 = S('L18', -0.1);
I('23_iron_sword', t07, M(t07, t08, 0.26));
I('78_bronze_vs_early_iron', M(t07, t08, 0.26), M(t07, t08, 0.54));
I('22_bronze_smith', M(t07, t08, 0.54), M(t07, t08, 0.77));
I('21_tin_caravan', M(t07, t08, 0.77), t08);

// 地图 2：锡从中亚长途运往地中海，端口一旦失守便无锡可用
b.tinRoute(t08, t09, 2.8);
b.label(t08 + 1.2, t09, P.ugarit, '乌加里特', 'city', {dx: -24, dy: -20});
b.year(t08, 1200);

I('68_cold_empty_forge', t09, M(t09, t10));
I('69_digging_iron_ore', M(t09, t10), t10);

// ---- 说法三：一夜之间塌光 ----
const m19 = M(S('L19'), E('L19'), 0.52);
const t11 = E('L20', 0.2);
const t12 = S('L23', -0.1);
I('08_pylos_fire', t10, M(t10, m19, 0.35));
I('29_tablets_fire', M(t10, m19, 0.35), M(t10, m19, 0.68));
I('79_coast_fires_myth', M(t10, m19, 0.68), m19);

// 地图 3：一百五十多个毁灭点逐个复查，一大半翻成问号
b.doubt(m19, t11, S('L20', -0.15));
b.year(m19, 1185);

I('09_hattusa_empty', t11, M(t11, t12, 0.34));
I('80_abandoned_throne_hall', M(t11, t12, 0.34), M(t11, t12, 0.66));
I('14_earthquake', M(t11, t12, 0.66), t12);

// ---- 真正的推手 ----
const t13 = E('L23', 0.1);
const t14 = E('L25', 0.1);
const t15 = E('L26', 0.1);
const t16 = E('L27', 0.2);
I('46_tree_rings_drought', t12, M(t12, t13));
I('12_drought', M(t12, t13), t13);

I('81_empty_granary', t13, M(t13, t14));
I('26_messenger', M(t13, t14), t14);

I('15_revolt', t14, M(t14, t15));
I('27_empty_harbor', M(t14, t15), t15);

// 地图 4：崩溃之后的东地中海，大帝国退场，新赫梯与腓尼基浮现
b.aftermath(t15, t16);

I('82_phoenician_potsherd', t16, M(t16, b.END, 0.36));
I('17_dark_age', M(t16, b.END, 0.36), M(t16, b.END, 0.68));
I('30_sea_dusk', M(t16, b.END, 0.68), b.END);

// ---- 音乐：考古抽丝剥茧起，拆穿前两个说法推进张力，第三个说法加速，转入真相前抽干音乐 ----
b.act(0, '03_mystery_EchoesOfTime_KevinMacLeod.mp3', 0, -3);
b.act(S('L05', -0.4), '06_tension_Interloper_KevinMacLeod.mp3', 0, -2);
b.act(S('L18', -0.4), '08_epic_FiveArmies_KevinMacLeod.mp3', 18, -4);
b.act(S('L23', -0.3), '', 0);
b.act(S('L24', -0.3), '10_aftermath_MemoriesOfStone_ScottBuckley.mp3', 15, -2);
b.act(S('L28', -0.3), '12_hopeful_AgeOfWonder_ScottBuckley.mp3', 0, -3);

export const spec = b.spec('ep01-p3');
