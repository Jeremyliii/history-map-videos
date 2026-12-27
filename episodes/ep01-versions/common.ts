// Shared building blocks for the six re-arranged versions of ep01 (same basemap, polities, sites).
// A version's timeline.ts calls build(tim, avail, plan): `plan` places map shots against line ids; illustrations
// come automatically from the 🎨 markers in script.md (via timings.json `before`).
import layers from '../ep01-bronze-collapse/public/basemap/layers.json';
import {toEnglish} from './en';
import {timeline} from '../../render/src/lib/timeline';
import type {Arrow, Avatar, Banner, Card, ChatMsg, EpisodeSpec, Illus, Label, LonLat, Marker, Myth, Polity, TitleCard} from '../../render/src/lib/types';
import type {CamKey} from '../../render/src/lib/geo';

export const P: Record<string, LonLat> = {
	hattusa: [34.617, 40.015], ugarit: [35.782, 35.602], pylos: [21.696, 37.028], mycenae: [22.756, 37.731], tiryns: [22.800, 37.599],
	thebesGr: [23.318, 38.320], knossos: [25.163, 35.298], emar: [38.112, 35.987], carchemish: [38.015, 36.829], kadesh: [36.519, 34.558],
	byblos: [35.646, 34.119], tyre: [35.196, 33.270], sidon: [35.373, 33.562], arwad: [35.859, 34.858], ashkelon: [34.547, 31.664], gaza: [34.452, 31.520],
	ashdod: [34.658, 31.756], ekron: [34.851, 31.781], memphis: [31.255, 29.850], piramesse: [31.836, 30.799], medinetHabu: [32.601, 25.720],
	assur: [43.262, 35.456], babylon: [44.425, 32.537], susa: [48.254, 32.190], enkomi: [33.870, 35.166], kition: [33.632, 34.921],
	uluburun: [29.686, 36.129], troy: [26.239, 39.957], miletus: [27.279, 37.530], gordion: [31.979, 39.650], tweini: [35.936, 35.372],
	ura: [33.93, 36.38], tarsus: [34.896, 36.918], melid: [38.361, 38.382], hamath: [36.750, 35.133], alalakh: [36.384, 36.238],
	qatna: [36.866, 34.835], aleppo: [37.163, 36.199], megiddo: [35.185, 32.585], lachish: [34.849, 31.565], hazor: [35.568, 33.017],
	tellAbuHawam: [35.03, 32.81], tanis: [31.880, 30.975], kestel: [34.74, 37.93], suez: [32.55, 30.0],
};
// strong, distinct fills like the reference film: red / green / pink / purple / blue / yellow
export const COL: Record<string, string> = {egypt: '#3fae5e', egypt_after: '#3fae5e', hatti: '#d8333a', assyria: '#e88ab8', kassite: '#8e5ee0', elam: '#e0803a',
	alashiya: '#f2c81e', mycenaean: '#2f7fe0', ugarit: '#f28c28', neo_hittite: '#c8414f', phoenicia: '#9a4ae0', philistia: '#4ab34a'};
const LAB: Record<string, {text: string; at: LonLat; size?: number; emblem?: string; sub?: string}> = {
	egypt: {text: '埃及', at: [29.4, 28.4], size: 64}, egypt_after: {text: '埃及', at: [29.4, 28.4], size: 60},
	hatti: {text: '赫梯', at: [33.8, 39.3], size: 66, rot: -8} as any, assyria: {text: '亚述', at: [41.8, 36.2], size: 54, rot: -6} as any,
	kassite: {text: '巴比伦', at: [44.3, 32.7], size: 50, rot: -32} as any, elam: {text: '埃兰', at: [50.2, 31.0], size: 40},
	alashiya: {text: '塞浦路斯', at: [33.2, 35.1], size: 26}, mycenaean: {text: '迈锡尼', at: [22.4, 37.6], size: 46, rot: 25} as any, ugarit: {text: '乌加里特', at: [36.6, 35.9], size: 28} as any,
	neo_hittite: {text: '新赫梯诸国', at: [36.6, 38.1], size: 34, emblem: 'neohittite'}, phoenicia: {text: '腓尼基', at: [37.4, 33.9], size: 34, emblem: 'phoenicia'},
	philistia: {text: '非利士人', at: [33.6, 31.3], size: 30, emblem: 'seapeoples'},
};
export const POWERS = ['egypt', 'hatti', 'kassite', 'assyria', 'mycenaean', 'alashiya'];
const FULL = [...POWERS, 'ugarit'];   // shown on every map (a full political map like the reference film)
export const AFTER = ['egypt_after', 'assyria', 'elam', 'neo_hittite', 'phoenicia', 'philistia'];
export const REAL_FIRES: [LonLat, string, string][] = [[P.pylos, '皮洛斯', '约前1180年'], [P.mycenae, '迈锡尼', '地震、火灾'], [P.tiryns, '梯林斯', '地震'],
	[P.thebesGr, '底比斯', '焚毁'], [P.hattusa, '哈图沙', '焚毁'], [P.ugarit, '乌加里特', '约前1185年'], [P.emar, '埃马尔', '约前1185年']];
export const FALSE_FIRES: [LonLat, string][] = [[P.alalakh, '阿拉拉赫'], [P.qatna, '卡特纳'], [P.kadesh, '卡迭石'], [P.hamath, '哈马'], [P.aleppo, '阿勒颇'],
	[P.megiddo, '米吉多'], [P.lachish, '拉吉'], [P.ashdod, '阿什杜德'], [P.ashkelon, '阿什凯隆'], [P.enkomi, '恩科米'], [P.kition, '基提翁']];

type Tim = Parameters<typeof timeline>[0] & {lines: {id: string; start: number; end: number; quote?: boolean; before?: {kind: string; name?: string; text: string}[]}[]};

export class B {
	lang: 'zh' | 'en' = 'zh';   // 'en': every picture string goes through en.ts (YouTube versions)
	S: (id: string, off?: number) => number; E: (id: string, off?: number) => number; W: (id: string, text: string, off?: number) => number;
	END: number; tim: Tim;
	camera: CamKey[] = []; labels: Label[] = []; arrows: Arrow[] = []; markers: Marker[] = []; cards: Card[] = []; banners: Banner[] = [];
	illus: Illus[] = []; avatars: Avatar[] = []; chat: ChatMsg[] = []; myths: Myth[] = []; titles: TitleCard[] = [];
	yearKeys: [number, number][] = []; yearText: [number, number, string][] = []; countdown?: {keys: [number, number][]; t0: number; t1: number};
	vis: Record<string, [number, number][]> = {}; ash: Record<string, [number, number][]> = {}; reveal: Record<string, Polity['reveal']> = {};
	captions: [number, string][] = [[0, '底图：AWS Terrain Tiles · Natural Earth ｜ 疆域为近似范围（据 Wikimedia Commons 地图绘制）']];
	subs: any[];
	lead = 0.6; chapters: {t0: number; t1: number; text: string}[] = [];
	constructor(tim: Tim, lead = 0.6) {
		this.lead = lead;
		const tl = timeline(tim as any, lead);
		this.S = tl.S; this.E = tl.E; this.W = tl.W; this.END = Math.max(...tim.lines.map((l) => l.end)) + lead + 2.0; this.tim = tim;   // ends on the last line + ~2 s hold
		const q = new Set(tim.lines.filter((l) => l.quote).map((l) => l.id));
		this.subs = tim.lines.flatMap((l) => l.chunks.map((c) => ({start: c.start + lead, end: c.end + lead, text: c.text.replace(/[“”"]/g, ''), quote: q.has(l.id)})));
	}
	// ---- primitives ------------------------------------------------------------------------------------------------
	cam(t: number, at: LonLat, span: number, tilt = 0) { this.camera.push({t, lon: at[0], lat: at[1], span, tilt}); return this; }
	// a new shot owns the camera from t0 on: drop keys of earlier shots that reach past it
	cut(t0: number) {
		const removed = this.camera.filter((k) => k.t >= t0 - 0.05);
		this.camera = this.camera.filter((k) => k.t < t0 - 0.05);
		const last = this.camera.reduce((m, k) => (!m || k.t > m.t ? k : m), undefined as CamKey | undefined);
		// the previous shot holds its view (where it would be by then) until ~1.1 s before the new shot, then the camera moves
		if (last && removed.length && last.t < t0 - 1.3) {
			const nxt = removed.sort((a, b) => a.t - b.t)[0];
			const p = Math.min(1, (t0 - 1.1 - last.t) / Math.max(0.01, nxt.t - last.t));
			this.camera.push({...last, t: t0 - 1.1, span: last.span + (nxt.span - last.span) * p, lon: last.lon + (nxt.lon - last.lon) * p, lat: last.lat + (nxt.lat - last.lat) * p});
		}
		return this;
	}
	shots: [number, number][] = [];
	hold(t0: number, t1: number, at: LonLat, span: number, tilt = 0, drift = 0.92) {
		this.shots.push([t0, t1]); this.cut(t0);
		if (this.cinema && !this.doc && t1 - t0 > 3.6) {   // split a long map hold: wide, then a hard cut to a closer framing, both drifting
			const tm = t0 + (t1 - t0) * 0.5;
			this.cam(t0, at, span, tilt); this.cam(tm - 0.04, at, span * 0.95, tilt);
			const at2: LonLat = [at[0] + span * 0.04, at[1] - span * 0.015];
			this.cam(tm, at2, span * 0.66, tilt + 8); this.cam(t1, at2, span * 0.6, tilt + 8); this.cuts.push(tm);
			return this;
		}
		this.cam(t0, at, span, tilt);
		this.cam(t1, at, span * drift, tilt); return this; }
	show(ids: string[], t0: number, t1: number) { for (const id of ids) (this.vis[id] ??= []).push([t0, t1]); return this; }
	burn(ids: string[], t0: number, t1: number, amount = 0.8) { for (const id of ids) (this.ash[id] ??= []).push([t0, t1, amount] as any); return this; }
	year(t: number, v: number) { this.yearKeys.push([t, v]); return this; }
	label(t0: number, t1: number, at: LonLat, text: string, kind: Label['kind'] = 'city', extra: Partial<Label> = {}) { this.labels.push({t0, t1, at, text, kind, ...extra}); return this; }
	arrow(t0: number, dur: number, tEnd: number, path: LonLat[], color: string, extra: Partial<Arrow> = {}) { this.arrows.push({t0, t1: t0 + dur, tEnd, path, color, ...extra}); return this; }
	marker(t: number, tEnd: number, at: LonLat, kind: Marker['kind'], label?: string, date?: string, extra: Partial<Marker> = {}) { this.markers.push({t, tEnd, at, kind, label, date, ...extra}); return this; }
	card(t0: number, t1: number, title: string, lines: string[], extra: Partial<Card> = {}) { this.cards.push({t0, t1, title, lines, ...extra}); return this; }
	title(t0: number, t1: number) { this.titles.push({t0, t1, text: '青铜时代大崩溃', sub: '约公元前1200年'}); return this; }
	banner(t0: number, t1: number, text: string, sub?: string) { this.banners.push({t0, t1, text, sub}); return this; }
	nick(id: string, text: string, t0: number, t1: number) { const l = LAB[id]; this.label(t0, t1, [l.at[0], l.at[1] - 0.9], text, 'note', {size: 28, anchor: 'center', color: '#ffe7b0'}); return this; }

	labelFrom = 0; labelUntil = 1e9;
	// ---- documentary mode (production.md): grade, sub-shots, atmosphere, sound plan -------------------------------
	// doc: documentary-film cutting (one calm shot per picture, dissolves, no hit-every-cut sound)
	cinema = false; doc = false; cuts: number[] = []; illusStarts: [number, number, string][] = [];
	sfxList: {t: number; file: string; gain: number}[] = []; beds: {t0: number; t1: number; file: string; gain: number}[] = [];
	music: {t0: number; file: string; offset: number; gain: number}[] = []; reveals: number[] = []; letterbox: [number, number][] = [];
	atmos: {t0: number; t1: number; kind: 'embers' | 'dust' | 'smoke' | 'rays'; strength?: number}[] = [];
	// black chapter card in the silence before each script section (## heading), a low boom on the cut.
	// Needs voice.json gap_section >= ~1.8 s and a lead of ~2 s so the first card has room.
	chapterCards(hit = 'impact/01_Boom_005.wav', gain = -14) {
		const L = this.tim.lines as any[];
		L.forEach((l, i) => {
			if (i && l.section === L[i - 1].section) return;
			if (String(l.section).startsWith('_')) return;   // '## _开场': a cold-open section without a card
			const t0 = i ? L[i - 1].end + this.lead + 0.12 : 0, t1 = l.start + this.lead - 0.08;
			if (t1 - t0 < 0.8) return;
			this.chapters.push({t0, t1, text: l.section});
			this.sfx(Math.max(0.05, t0 - 0.02), hit, gain);
		});
		return this;
	}
	sfx(t: number, file: string, gain = -18) { this.sfxList.push({t, file, gain}); return this; }
	bed(t0: number, t1: number, file: string, gain = -30) { this.beds.push({t0, t1, file, gain}); return this; }
	act(t0: number, file: string, offset = 0, gain = 0) { this.music.push({t0, file, offset, gain}); return this; }
	// 河西走廊 trick: riser, music decays ~4 s, hit on the cut
	revealAt(t: number, hit = 'impact/03_EffectiveTrailer_Booms_Vol2_011.wav') {
		this.reveals.push(t); this.sfx(t - 3.85, 'riser/03_Riser_088.wav', -16); this.sfx(t - 0.03, hit, -10); return this;
	}   // polity name labels only from this time on (v2 uses chat avatars instead)
	avatar(id: string, name: string, emblem: string, at: LonLat, t0: number, t1: number, off?: number, color = '#c9a45a') {
		this.avatars.push({id, name, emblem, at, t0, t1, off, color}); return this;
	}
	say(from: string, t0: number, t1: number, text: string) { this.chat.push({from, t0, t1, text}); return this; }

	// ---- illustrations from the 🎨 markers -------------------------------------------------------------------------
	autoIllus(avail: Record<string, string | null>, skip: string[] = []) {
		const L = this.tim.lines;
		for (let i = 0; i < L.length; i++) {
			const m = (L[i].before ?? []).find((b) => b.kind === 'illus');
			if (!m || skip.includes(m.name!)) continue;
			let j = i;
			while (j + 1 < L.length && !(L[j + 1].before ?? []).length) j++;
			this.illusAt(avail, m.name!, this.S(L[i].id, -0.25), this.E(L[j].id, 0.1));
		}
		return this;
	}
	illusAt(avail: Record<string, string | null>, name: string, t0: number, t1: number) {
		if (name.endsWith('.mp4')) {   // film clip: one shot, slow push-in only (the footage moves by itself)
			this.illus.push({t0, t1, src: name, from: [1.07, 0, 0], to: [1.07, 0, 0], fadeIn: t0 < 0.1 ? 0 : 0.5, fadeOut: 0.5});   // opening shot starts on a picture, not black
			return this;
		}
		const src = avail[name];
		if (!src) { console.warn('missing illustration', name); return this; }
		const k = this.illus.length;
		const moves: [[number, number, number], [number, number, number]][] = [
			[[1.04, 0, 0], [1.16, -1.5, -1]], [[1.16, 1.5, 0], [1.05, -1.5, 0]], [[1.05, -1.5, 1], [1.15, 1.5, -0.5]], [[1.14, 0, -1.5], [1.04, 0, 1.2]]];
		if (this.doc) {   // documentary: a picture is covered in ~4.5 s shots -- wide (2.5D parallax) then details -- joined by soft dissolves
			const det: [[number, number, number], [number, number, number]][] = [
				[[1.30, 6, 2], [1.37, 4.5, 1.2]], [[1.32, -6, -2], [1.25, -4.5, -1.2]], [[1.26, 0, 3.5], [1.33, 0, 2.2]], [[1.35, 5, -4], [1.28, 3.5, -3]]];
			const dur = t1 - t0, n = Math.max(1, Math.round(dur / 4.6)), X = 0.45;
			for (let i = 0; i < n; i++) {
				const a = t0 + (dur * i) / n, b = t0 + (dur * (i + 1)) / n;
				const [from, to] = i === 0 ? [[1.02, 0, 0], [1.09, -1.2, -0.6]] as typeof det[0] : det[(k + i) % det.length];
				const par = i === 0 && avail[name + '@fg'] ? {fg: avail[name + '@fg']!, bg: avail[name + '@bg']!} : {};
				this.illus.push({t0: i === 0 ? a : a - X, t1: b, src, from, to, fadeIn: i === 0 ? 0.8 : X, fadeOut: i === n - 1 ? 0.8 : X, ...par});
			}
			this.illusStarts.push([t0, t1, name]);
			return this;
		}
		if (!this.cinema) {
			const [from, to] = moves[k % moves.length];
			this.illus.push({t0, t1, src, from, to, fade: 0.55});
			return this;
		}
		// documentary cutting: one picture is covered in 2.6-3.6 s shots, each a different framing (wide, detail left/right,
		// push-in), hard-cut between them, always moving (production.md: 13-18 shots/min, nothing static > 3 s)
		const framings: [[number, number, number], [number, number, number]][] = [
			[[1.02, 0, 0], [1.10, 0, -0.8]], [[1.34, 7, 3], [1.40, 5.5, 2.5]], [[1.30, -7, -2], [1.38, -5, -3]],
			[[1.22, 0, 4], [1.30, 0, 2.5]], [[1.36, 6, -5], [1.30, 4.5, -4]], [[1.12, -3, 0], [1.20, 3, -1]]];
		const dur = t1 - t0, n = Math.max(1, Math.ceil(dur / 2.8));
		for (let i = 0; i < n; i++) {
			const a = t0 + (dur * i) / n, b = t0 + (dur * (i + 1)) / n;
			const [from, to] = framings[1 + ((i - 1 + k) % (framings.length - 1))];
			const par = i === 0 && avail[name + '@fg'] ? {fg: avail[name + '@fg']!, bg: avail[name + '@bg']!} : {};   // parallax on the establishing shot
			this.illus.push({t0: a, t1: b, src, from: i === 0 ? [1.02, 0, 0] : from, to: i === 0 ? [1.09, -1.2, -0.6] : to,
				fadeIn: i === 0 ? 0.45 : 0.04, fadeOut: i === n - 1 ? 0.45 : 0.04, ...par});
			if (i > 0) this.cuts.push(a);
		}
		this.illusStarts.push([t0, t1, name]);
		return this;
	}

	// ---- reusable map shots ------------------------------------------------------------------------------------
	overview(t0: number, t1: number, ids = POWERS, span = 30) { this.hold(t0, t1, [34.0, 34.6], span); this.show(ids, t0, t1); return this; }
	powers(t0: number, t1: number, nicks: [string, string, number][] = []) {
		this.hold(t0, t1, [34.0, 34.6], 31, 0, 0.94);
		for (const id of POWERS) {
			const n = nicks.find((x) => x[0] === id);
			const ts = n ? n[2] : t0;
			this.show([id], ts, t1);
			if (n) { this.reveal[id] = {t0: ts, t1: ts + 1.8, from: LAB[id].at}; this.nick(id, n[1], ts + 0.3, t1); }
		}
		this.year(t0, 1250);
		return this;
	}
	letters(t0: number, t1: number) {
		const L = '#f6e3b0';
		this.arrow(t0, 1.4, t1, [P.piramesse, [33.6, 35.6], P.hattusa], L, {width: 5, dashed: true, label: '“我的兄弟”', labelAt: 0.55});
		this.arrow(t0 + 0.3, 1.4, t1, [P.babylon, [39.0, 33.0], P.piramesse], L, {width: 5, dashed: true});
		this.arrow(t0 + 0.6, 1.4, t1, [P.assur, [38.5, 38.5], P.hattusa], L, {width: 5, dashed: true});
		this.arrow(t0 + 0.9, 1.4, t1, [P.mycenae, [27.0, 36.4], P.hattusa], L, {width: 5, dashed: true});
		return this;
	}
	fireSweep(t0: number, t1: number, ids = POWERS) {
		this.hold(t0, t1, [33.0, 35.8], 27);
		this.show(ids, t0, t1);
		REAL_FIRES.forEach(([at], i) => this.marker(t0 + 0.4 + i * 0.3, t1, at, 'fire'));
		this.burn(['hatti', 'mycenaean', 'ugarit'], t0 + 1, t1);
		return this;
	}
	// Map rules (thin short lines were unreadable): one idea per map, thick glowing
	// routes with cargo moving the way the goods go, bystanders hidden, few big words, the thing that changes is shown before it changes.
	tradeWeb(t0: number, t1: number, extra = true) {
		const C = '#f08a2c', T = '#e6eef5', G = '#f2c14e';
		const tr = (d: number, path: LonLat[], color: string, label?: string) => this.arrow(t0 + d, 1.4, t1, path, color, {width: 18, head: false, glow: true, flow: 1.5, flowR: 11, label, labelSize: 40, labelAt: 0.5});
		tr(0, [P.enkomi, [32.0, 35.9], P.uluburun, [27.6, 36.3], [25.0, 36.6], P.tiryns], C, '铜');
		tr(0.3, [P.enkomi, [33.2, 33.0], [32.3, 31.6], P.piramesse], C);
		tr(0.6, [P.babylon, [42.5, 34.6], P.emar, P.aleppo, P.ugarit], T, '锡');
		tr(0.9, [P.tyre, [34.0, 32.0], [32.6, 31.4], P.piramesse], G);
		if (extra) tr(1.1, [P.knossos, [27.0, 33.5], [30.5, 31.8], P.piramesse], G, '金');
		this.show(POWERS, t0, t1);
		this.shots.push([t0, t1]); this.cut(t0).cam(t0, [33.5, 35.0], 31).cam(t1, [33.5, 35.0], 27);
		return this;
	}
	sevenOrigins(t0: number, t1: number) {
		this.shots.push([t0, t1]); this.cut(t0).cam(t0, [30.5, 35.0], 28).cam(t0 + (t1 - t0) * 0.6, [31.8, 34.0], 41).cam(t1, [31.8, 34.0], 42);
		this.marker(t0, t1, P.uluburun, 'wreck', '沉船', undefined, {dx: -30, dy: 46, size: 64, always: true});
		const step = Math.min(0.4, (t1 - t0 - 2.2) / 7);
		([[[33.4, 35.1], '塞浦路斯'], [[35.0, 32.8], '迦南'], [[31.2, 30.2], '埃及'], [[22.8, 37.6], '迈锡尼'], [[44.4, 32.5], '巴比伦'], [[32.9, 24.4], '努比亚'], [[22.5, 42.5], '巴尔干']] as [LonLat, string][])
			.forEach(([from, name], i) => this.arrow(t0 + 0.7 + i * step, 0.9, t1, [from, P.uluburun], '#f2c14e', {width: 15, glow: true, flow: 1.8, flowR: 11, head: false, label: name, labelSize: 36, labelAt: 0.06}));
		this.year(t0, 1320);
		return this;
	}
	tinRoute(t0: number, t1: number, dur = 3.5) {
		const d = t1 - t0, tm = t0 + d * 0.55;
		this.shots.push([t0, t1]);
		this.cut(t0).cam(t0, [46.0, 36.0], 40).cam(tm, [39.5, 35.6], 22).cam(t1, [37.2, 35.4], 15);
		this.arrow(t0 + 0.2, d * 0.5, t1, [[64.0, 39.5], [54.0, 37.2], [46.0, 35.8], P.assur, [40.5, 36.3], P.emar, P.ugarit], '#e6eef5', {width: 24, glow: true, flow: 1.6, flowR: 13, label: '锡', labelSize: 46, labelAt: 0.72});
		this.label(t0 + 0.2, tm, [57.0, 40.2], '中亚', 'region', {size: 54});
		this.arrow(tm - 0.3, 1.1, t1, [P.enkomi, [34.9, 35.5], P.ugarit], '#f08a2c', {width: 24, glow: true, flow: 1.6, flowR: 13, label: '铜', labelSize: 46, labelAt: 0.45});
		this.label(tm - 0.5, t1, [33.2, 34.75], '塞浦路斯', 'region', {size: 40});
		this.marker(tm + 0.7, t1, P.ugarit, 'hub', '乌加里特', undefined, {size: 58, always: true, dx: 34, dy: -40});
		return this;
	}
	kadesh(t0: number, t1: number, treatyAt?: number) {
		this.hold(t0, t1, [35.4, 34.2], 11, 22);
		this.show(['egypt', 'hatti'], t0, t1);
		this.arrow(t0 + 0.2, 2.0, t1, [P.piramesse, [33.6, 31.3], [34.9, 32.6], [35.9, 33.8], P.kadesh], '#e8b13a', {width: 15, label: '埃及', labelAt: 0.45});
		this.arrow(t0 + 0.4, 2.0, t1, [P.hattusa, [35.3, 38.4], [36.4, 36.6], [36.6, 35.2], P.kadesh], '#d8434f', {width: 15, label: '赫梯', labelAt: 0.6});
		this.marker(t0 + 2.3, t1, P.kadesh, 'battle', '卡迭石之战', '约前1274年');
		if (treatyAt) this.card(treatyAt, t1, '埃及—赫梯和约', ['约前1259年', '法老后来还娶了赫梯公主'], {tag: '和平'});
		this.year(t0, 1274);
		return this;
	}
	grain(t0: number, t1: number) {
		this.hold(t0, t1, [33.4, 33.6], 14, 10);
		this.show(['egypt', 'hatti', 'alashiya'], t0, t1);
		this.burn(['hatti'], t0 + 0.5, t1, 0.35);
		this.arrow(t0 + 0.4, 2.4, t1, [P.piramesse, [32.6, 32.6], [33.4, 35.2], P.ura], '#f2c14e', {width: 10, dashed: true, label: '运粮船', labelAt: 0.55});
		this.label(t0 + 1, t1, P.ura, '乌拉港', 'city');
		this.year(t0, 1210);
		return this;
	}
	libyans(t0: number, t1: number) {
		this.hold(t0, t1, [30.2, 30.9], 10, 20);
		this.show(['egypt'], t0, t1);
		this.arrow(t0 + 0.3, 2.2, t1, [[25.2, 31.3], [27.6, 31.0], [29.6, 30.9]], '#a59ab5', {width: 16, label: '利比亚人 + 海上民族', labelAt: 0.45});
		this.marker(t0 + 2.4, t1, [30.0, 30.95], 'battle', '被埃及打退', '约前1208年', {dx: 26, dy: 40});
		this.year(t0, 1208);
		return this;
	}
	treeRing(t0: number, t1: number) {
		this.hold(t0, t1, [32.5, 39.2], 8, 20);
		this.show(['hatti'], t0, t1);
		this.marker(t0 + 0.4, t1, P.gordion, 'star', '杜松年轮', '前1198年起 连旱三年', {dx: 26, dy: 40});
		this.label(t0 + 0.4, t1, P.hattusa, '哈图沙', 'capital');
		this.card(t0 + 0.6, t1, '树轮里的大旱', ['公元前1198—前1196年', '连续三年，年轮窄得异常'], {tag: '安纳托利亚'});
		this.year(t0, 1198);
		return this;
	}
	grainLetter(t0: number, t1: number) {
		this.hold(t0, t1, [35.0, 36.2], 5.5, 15);
		this.show(['hatti', 'ugarit'], t0, t1);
		this.arrow(t0 + 0.3, 1.4, t1, [P.alalakh, [36.0, 35.9], P.ugarit], '#f2c14e', {width: 9, label: '粮食', labelAt: 0.5});
		this.arrow(t0 + 1.6, 2.0, t1, [P.ugarit, [35.3, 36.2], [34.6, 36.4], P.ura], '#f2c14e', {width: 9, dashed: true, label: '运往赫梯', labelAt: 0.5});
		this.label(t0 + 0.3, t1, P.ugarit, '乌加里特', 'capital', {dx: 26, dy: 18});
		this.label(t0 + 1.6, t1, P.ura, '乌拉港', 'city');
		return this;
	}
	ugarit(t0: number, t1: number, fire = true) {
		this.hold(t0, t1, [35.6, 35.5], 3.2, 25);
		this.show(['ugarit'], t0, t1);
		this.arrow(t0 + 0.2, 1.6, t1, [[34.2, 36.2], [35.0, 35.95], [35.62, 35.68]], '#e8432f', {width: 11, dashed: true, label: '七条敌船', labelAt: 0.4});
		if (fire) { this.marker(t0 + 1.8, t1, P.ugarit, 'fire', '乌加里特', '约前1185年', {dx: -26}); this.burn(['ugarit'], t0 + 1.8, t1); }
		this.year(t0, 1185);
		return this;
	}
	firesSeq(t0: number, t1: number, gap = 0.55) {
		this.shots.push([t0, t1]);
		this.cut(t0).cam(t0, [29.0, 37.5], 22).cam(t1, [31.0, 37.0], 24);
		this.show(POWERS, t0, t1);
		REAL_FIRES.forEach(([at, n, d], i) => this.marker(t0 + 0.5 + i * gap, t1, at, 'fire', n, d));
		this.burn(['mycenaean', 'hatti', 'ugarit'], t0 + 1, t1);
		this.year(t0, 1200).year(t0 + 3, 1185);
		return this;
	}
	seaPeoples(t0: number, t1: number) {
		const SEA = '#9aa3b5';
		this.hold(t0, t1, [30.5, 34.0], 24);
		this.show(['egypt', 'hatti', 'alashiya'], t0, t1);
		this.arrow(t0 + 0.2, 2.8, t1, [[26.5, 37.5], [28.5, 36.4], [31.0, 36.2], [33.0, 35.8], [35.0, 35.2], [35.3, 33.5], [34.4, 31.9]], SEA, {width: 13, dashed: true, label: '海上民族', labelAt: 0.3});
		this.arrow(t0 + 0.8, 2.8, t1, [[24.5, 36.0], [27.0, 34.6], [30.0, 32.4], [31.3, 31.65]], SEA, {width: 13, dashed: true});
		this.marker(t0 + 3.2, t1, [31.5, 31.55], 'battle', '尼罗河口', '前1177年', {dx: -26, dy: 36});
		this.year(t0, 1177);
		return this;
	}
	doubt(t0: number, t1: number, flipAt: number) {
		this.hold(t0, t1, [33.5, 35.4], 17);
		this.show(POWERS, t0, t1);
		REAL_FIRES.forEach(([at], i) => this.marker(t0 + 0.2 + i * 0.12, t1, at, 'fire'));
		FALSE_FIRES.forEach(([at, n], i) => { this.marker(t0 + 0.3 + i * 0.12, flipAt + i * 0.15, at, 'fire'); this.marker(flipAt + i * 0.15, t1, at, 'doubt'); });
		this.card(flipAt, t1, '一半的火是假的', ['教科书上的一百五十多个毁灭点', '九十多个：没烧过，或年代对不上'], {tag: '2023年的复查', side: 'left', top: 220});
		return this;
	}
	webBreak(t0: number, t1: number) {
		const C = '#d9823b', T = '#c9d3dc', G = '#f2c14e';
		const nodes: LonLat[] = [P.ugarit, P.enkomi, P.hattusa, P.mycenae, P.piramesse, P.babylon];
		const routes: [LonLat[], string][] = [[[P.enkomi, [32.0, 35.9], P.uluburun, [27.6, 36.3], [25.0, 36.6], P.tiryns], C], [[P.ugarit, [34.5, 35.4], P.enkomi], C],
			[[P.enkomi, [33.2, 33.0], [32.3, 31.6], P.piramesse], C], [[P.babylon, [42.5, 34.6], P.emar, P.aleppo, P.ugarit], T], [[P.tyre, [34.0, 32.0], [32.6, 31.4], P.piramesse], G],
			[[P.ugarit, [35.2, 37.6], P.hattusa], G]];
		const span = t1 - t0;
		routes.forEach(([path, c], i) => this.arrow(t0, 1.0, t0 + span * (0.35 + i * 0.1), path, c, {width: 7, dashed: true, head: false, flow: 1.4}));
		nodes.forEach((at, i) => this.marker(t0 + span * (0.25 + i * 0.1), t1, at, 'fire'));
		this.show(POWERS, t0, t1);
		this.burn(POWERS.filter((x) => x !== 'egypt'), t0 + span * 0.3, t0 + span * 0.9);
		this.hold(t0, t1, [33.0, 35.4], 27);
		return this;
	}
	aftermath(t0: number, t1: number) {
		this.shots.push([t0, t1]);
		this.cut(t0).cam(t0, [34.5, 34.8], 28).cam(t1, [34.0, 34.6], 31);
		this.show(AFTER, t0, t1);
		for (const id of ['neo_hittite', 'phoenicia', 'philistia']) this.reveal[id] = {t0, t1: t0 + 2.2, from: LAB[id].at};
		this.label(t0 + 0.5, t1, [22.6, 38.4], '希腊 · 黑暗时代', 'region', {size: 36, color: '#d9d4c8'});
		this.year(t0, 1100);
		return this;
	}

	// any stretch with neither a map shot nor an illustration gets a calm overview of the powers (never a stale camera)
	fillGaps() {
		const cov = [...this.shots, ...this.illus.map((i) => [i.t0, i.t1] as [number, number])].sort((a, b) => a[0] - b[0]);
		let t = 0;
		const gaps: [number, number][] = [];
		for (const [a, b] of cov) { if (a > t + 1.0) gaps.push([t, a]); t = Math.max(t, b); }
		if (this.END > t + 1.0) gaps.push([t, this.END]);
		for (const [a, b] of gaps) {
			this.camera.push({t: a + 0.05, lon: 34.0, lat: 34.6, span: 30, tilt: 0}, {t: b - 0.05, lon: 34.0, lat: 34.6, span: 28.5, tilt: 0});
			this.show(POWERS, a, b);
			console.warn('gap filled with overview', a.toFixed(1), b.toFixed(1));
		}
	}

	// automatic sound cues + atmosphere from what is on screen (documentary mode)
	autoSound() {
		const ILL: Record<string, {bed?: [string, number][]; atmos?: ('embers' | 'dust' | 'smoke' | 'rays')[]}> = {
			'01_ugarit_letter': {bed: [['fire/06_sm-fire-firewood-small-03-DPAmono.wav', -32], ['paper_quill/01_Handwriting_Quill_012.wav', -30]], atmos: ['dust']},
			'02_sea_peoples_fleet': {bed: [['sea_ships/03_JSE_Ocean_Waves_Strong_Cliff_09.wav', -28], ['crowd_army/02_EFX_EXT_GROUP_Battle_Approach_01_A.wav', -34]], atmos: ['smoke']},
			'03_ugarit_burning': {bed: [['fire/04_Burning_House_t2_Fire_high_intensity_with_sizzling_and_some_.wav', -26]], atmos: ['embers', 'smoke']},
			'06_diver_ingots': {bed: [['drone/05_Dark_Drone_Deep_Waves_Of_Darkness.wav', -30]], atmos: ['dust']},
			'07_uluburun_ship': {bed: [['sea_ships/05_JSE_Ocean_Waves_Gentle_Sand_07.wav', -28]], atmos: ['rays']},
			'08_pylos_fire': {bed: [['fire/05_Burning_House_t4_Fire_low_intensity_with_crackling_MKH8060.wav', -26]], atmos: ['embers', 'smoke']},
			'09_hattusa_empty': {bed: [['wind_desert/05_Wind_Gusty_Behind_Rock_Bird.wav', -30], ['horses_chariot/06_VEHWagn_Wood_Cart_Roll_On_Stone_Pavement_In_Courtyard_03_DRC.wav', -32]], atmos: ['dust', 'rays']},
			'10_ramesses': {bed: [['wind_desert/03_Bolivia_Uyuni_Desert_Amb_Ext_14_ST.wav', -30]], atmos: ['dust', 'rays']},
			'11_oxcarts': {bed: [['horses_chariot/06_VEHWagn_Wood_Cart_Roll_On_Stone_Pavement_In_Courtyard_03_DRC.wav', -30]], atmos: ['dust']},
			'12_drought': {bed: [['wind_desert/03_Bolivia_Uyuni_Desert_Amb_Ext_14_ST.wav', -27]], atmos: ['dust', 'rays']},
			'13_grain_ship': {bed: [['sea_ships/06_DA_03_Dock_Ambience_09_Boat_Berth_Creak_Port_T09.wav', -27]], atmos: ['dust']},
			'14_earthquake': {bed: [['earthquake/02_Earthquake_3_-_Big.wav', -26]], atmos: ['dust', 'smoke']},
			'15_revolt': {bed: [['crowd_army/05_EFX_EXT_GROUP_Unrest_Murmur_01_A.wav', -27], ['fire/06_sm-fire-firewood-small-03-DPAmono.wav', -30]], atmos: ['embers', 'smoke']},
			'16_archaeologist': {bed: [['wind_desert/05_Wind_Gusty_Behind_Rock_Bird.wav', -32]], atmos: ['dust', 'rays']},
			'17_dark_age': {bed: [['wind_desert/02_WEATHER_WIND_Synth_Static_Pitch_Evolutive_Low_Medium_Howling.wav', -31]], atmos: ['dust', 'rays']},
			'18_alphabet': {bed: [['fire/06_sm-fire-firewood-small-03-DPAmono.wav', -32]], atmos: ['dust']},
			'19_ever_given': {bed: [['sea_ships/06_DA_03_Dock_Ambience_09_Boat_Berth_Creak_Port_T09.wav', -29]], atmos: ['rays']},
			'20_tin_ingot': {bed: [['drone/06_DSGNDron_Mystery_Bells_JSE_CD.wav', -30]], atmos: ['dust']},
			'21_tin_caravan': {bed: [['wind_desert/03_Bolivia_Uyuni_Desert_Amb_Ext_14_ST.wav', -28], ['horses_chariot/02_G4F_SFX06_-_HORSES_-_Walking_on_stone_03.wav', -32]], atmos: ['dust']},
			'22_bronze_smith': {bed: [['fire/06_sm-fire-firewood-small-03-DPAmono.wav', -28]], atmos: ['embers']},
			'23_iron_sword': {bed: [['fire/06_sm-fire-firewood-small-03-DPAmono.wav', -28]], atmos: ['embers']},
			'24_ugarit_harbor': {bed: [['sea_ships/06_DA_03_Dock_Ambience_09_Boat_Berth_Creak_Port_T09.wav', -27], ['sea_ships/05_JSE_Ocean_Waves_Gentle_Sand_07.wav', -32]]},
			'25_scribe_hands': {bed: [['paper_quill/01_Handwriting_Quill_012.wav', -31], ['fire/06_sm-fire-firewood-small-03-DPAmono.wav', -36]]},
			'26_messenger': {bed: [['wind_desert/05_Wind_Gusty_Behind_Rock_Bird.wav', -36]]},
			'27_empty_harbor': {bed: [['sea_ships/05_JSE_Ocean_Waves_Gentle_Sand_07.wav', -26]]},
			'28_horizon_sails': {bed: [['wind_desert/01_WEATHER_WIND_Beach_Strong_Gusty_Storm_Sands_Seaweed_Tierra_D.wav', -30], ['sea_ships/03_JSE_Ocean_Waves_Strong_Cliff_09.wav', -32]]},
			'29_tablets_fire': {bed: [['fire/05_Burning_House_t4_Fire_low_intensity_with_crackling_MKH8060.wav', -25]], atmos: ['embers']},
			'30_sea_dusk': {bed: [['sea_ships/05_JSE_Ocean_Waves_Gentle_Sand_07.wav', -27]]},
			'31_tablet_dig': {bed: [['wind_desert/05_Wind_Gusty_Behind_Rock_Bird.wav', -32]]},
		};
		if (this.doc) {   // documentary: only the world of the picture (beds), fire glow where there is fire; no whooshes, pings or stamps
			for (const [a, b, name] of this.illusStarts) {
				const m = ILL[name] ?? {};
				for (const [f, g] of m.bed ?? []) this.bed(a, b, f, g);
				for (const k of m.atmos ?? []) this.atmos.push({t0: a, t1: b, kind: k, strength: k === 'rays' ? 0.6 : 0.8});
			}
			return;
		}
		const starts = this.illusStarts.slice().sort((x, y) => x[0] - y[0]);
		for (const [a, b, name] of starts) {
			const fromMap = !starts.some(([x, y]) => x < a && y > a - 0.6);   // only map -> picture gets a whoosh
			if (fromMap) this.sfx(a - 0.12, 'whoosh/07_transition_t04_soft_016.wav', -20);
			const m = ILL[name] ?? {};
			for (const [f, g] of m.bed ?? []) this.bed(a, b, f, g);
			for (const k of m.atmos ?? []) this.atmos.push({t0: a, t1: b, kind: k, strength: k === 'rays' ? 0.8 : 1});
		}
		// map shots: an airy whoosh where a new map shot starts after something else
		const ill = this.illusStarts.map(([a, b]) => [a, b]);
		const sh = this.shots.slice().sort((x, y) => x[0] - y[0]);
		let last = -9;
		for (const [a] of sh) {
			const covered = ill.some(([x, y]) => a > x + 0.3 && a < y - 0.3);
			if (!covered && a - last > 12 && a > 1) { this.sfx(a - 0.15, 'whoosh/03_W_a_P_Epic_Whoosh_8.wav', -22); last = a; }
		}
		const once = (arr: number[], t: number, gap: number) => { if (arr.some((x) => Math.abs(x - t) < gap)) return false; arr.push(t); return true; };
		const seen: Record<string, number[]> = {};
		for (const m of this.markers) {
			const k = m.kind; seen[k] ??= [];
			if (!once(seen[k], m.t, k === 'fire' ? 4 : k === 'doubt' ? 3 : 1.0)) continue;
			if (k === 'fire') this.sfx(m.t - 0.05, 'fire/02_Designed_Fire_-_Swooshes_-_Burst_evolving_34.wav', -20);
			else if (k === 'battle') { this.sfx(m.t - 0.05, 'sword_battle/04_SWSH_Sword_Slash_Impact_V2_Assorted_18_DDUMAIS_NONE.wav', -16); this.sfx(m.t, 'impact/05_Impact_038.wav', -20); }
			else if (k === 'quake') this.sfx(m.t - 0.1, 'earthquake/03_Bluezone_BC0292_alien_tripod_debris_rock_collapse_earthquake.wav', -16);
			else if (k === 'wreck') this.sfx(m.t - 0.05, 'sea_ships/02_GS_projectile_splash_004.wav', -18);
			else if (k === 'star') this.sfx(m.t - 0.05, 'map_ui/04_Ping_003.wav', -24);
			else if (k === 'doubt') this.sfx(m.t - 0.02, 'map_ui/03_Interface_Percussion_Snap.wav', -24);
			else if (k === 'ship') this.sfx(m.t - 0.05, 'stamp_thud/01_10_Hit_Deep_Thud.wav', -18);
		}
		const arrowT: number[] = [];
		for (const a of this.arrows) if (a.label && !a.flow && once(arrowT, a.t0, 1.2)) this.sfx(a.t0, 'map_ui/06_Woosh_Sweep_Slide_Infographics_Basic.wav', -22);
		for (const c of this.cards) this.sfx(c.t0, 'paper_quill/05_Paper_Pergament_Pages_Turn_Flip_20.wav', -22);
		const capT: number[] = [];
		for (const t of this.titles) this.revealAt(t.t0);
		for (const t of this.myths) { if (t.stamp < 1e8) this.sfx(t.stamp, 'stamp_thud/02_IMPACT_LOW_THUD_10.wav', -16); }
		// quotations of the letters: a quill scratching underneath
		for (const l of this.tim.lines) if (l.quote) this.sfx(l.start + 0.6, 'paper_quill/02_Handwriting_FountainPen_023.wav', -28);
	}

	spec(id: string): EpisodeSpec & {id: string} {
		this.fillGaps();
		if (this.cinema) this.autoSound();
		const ids = Object.keys(COL);
		const polities: Polity[] = ids.map((id) => {
			// full political map on every map shot (reference film); after-collapse states replace the old powers while shown
			const after = ['egypt_after', 'neo_hittite', 'phoenicia', 'philistia'].flatMap((k) => this.vis[k] ?? []);
			const holes = after.slice().sort((x, y) => x[0] - y[0]);
			const fullIv: [number, number][] = [];
			let cur = 0;
			for (const [x, y] of holes) { if (x > cur) fullIv.push([cur, x]); cur = Math.max(cur, y); }
			if (cur < this.END) fullIv.push([cur, this.END]);
			const iv = (FULL.includes(id) ? [...fullIv, ...(this.vis[id] ?? [])] : (this.vis[id] ?? [])).slice().sort((a, b) => a[0] - b[0]);
			const mergedIv: [number, number][] = [];
			for (const [a, b] of iv) {
				const last = mergedIv[mergedIv.length - 1];
				if (last && a <= last[1] + 1.0) last[1] = Math.max(last[1], b); else mergedIv.push([a, b]);
			}
			const merged: [number, number][] = [];
			for (const [a, b] of mergedIv) {
				if (a < 0.2) merged.push([0, 1]); else merged.push([a, 0], [a + 0.7, 1]);
				merged.push([b, 1], [b + 0.7, 0]);
			}
			if (!merged.length) merged.push([0, 0]);
			const ash: [number, number][] = [[0, 0]];
			for (const [a, b, amt] of ((this.ash[id] ?? []) as any[]).slice().sort((x, y) => x[0] - y[0])) {
				if (a < ash[ash.length - 1][0]) continue;
				ash.push([a, 0], [a + 1.5, amt], [b, amt], [b + 0.8, 0]);
			}
			const l = LAB[id];
			return {id, color: COL[id], vis: merged, ash, reveal: this.reveal[id],
				label: l ? {text: l.text, at: l.at, size: l.size, emblem: l.emblem, sub: l.sub, rot: (l as any).rot, t0: this.labelFrom, t1: this.labelUntil} as any : undefined};
		});
		const cam = this.camera.sort((a, b) => a.t - b.t);
		if (!cam.length || cam[0].t > 0) cam.unshift({t: 0, lon: 34, lat: 34.6, span: 30, tilt: 0});
		const yk = this.yearKeys.sort((a, b) => a[0] - b[0]);
		const year: [number, number][] = [];
		for (const [t, v] of yk) { if (year.length) year.push([t, year[year.length - 1][1]]); year.push([t + 0.8, v]); }
		const out = {id, fps: 30, duration: this.END, title: '青铜时代大崩溃', layers: layers as any, polities, geo: 'geo/polities.geojson',
			camera: cam, labels: this.labels, arrows: this.arrows, markers: this.markers, cards: this.cards, banners: this.banners,
			year: {keys: year.length ? year : [[0, 1200]], approx: true}, yearText: this.yearText, captions: this.captions, subs: this.subs,
			illus: this.illus, avatars: this.avatars, chat: this.chat, myths: this.myths, titles: this.titles, chapters: this.chapters, countdown: this.countdown,
			series: this.cinema ? '' : '青铜时代大崩溃',
			cinema: this.cinema ? {sat: 0.5, grain: this.doc ? 0.05 : 0.07, letterbox: this.letterbox, atmos: this.atmos} : undefined,
			audio: this.cinema ? {lead: this.lead, end: this.END, sfx: this.sfxList.sort((a, b) => a.t - b.t), beds: this.beds, music: this.music.sort((a, b) => a.t0 - b.t0),
				reveals: this.reveals, cuts: this.cuts, swell: this.doc ? [7, 9] : undefined} : undefined} as any;
		out.lang = this.lang;
		return this.lang === 'en' ? toEnglish(out) : out;
	}
}
