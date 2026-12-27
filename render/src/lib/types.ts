// Episode spec consumed by <Episode/>. All times are seconds on the video clock.
import type {CamKey} from './geo';

export type LonLat = [number, number];

export type Layer = {name: string; src: string; land: string; width: number; height: number;
	bounds: {x0: number; y0: number; x1: number; y1: number}};

export type Polity = {
	id: string;                 // feature id in polities.geojson
	color: string;
	vis: [number, number][];    // opacity keyframes
	ash?: [number, number][];   // 0..1: fill turns to burnt grey (collapse)
	reveal?: {t0: number; t1: number; from: LonLat};  // radial wipe-in
	label?: {text: string; at: LonLat; size?: number; emblem?: string; t0?: number; t1?: number; sub?: string};
};

export type Label = {t0: number; t1: number; at: LonLat; text: string; sub?: string;
	kind: 'capital' | 'city' | 'region' | 'sea' | 'river' | 'note' | 'site' | 'mountain';
	dx?: number; dy?: number; size?: number; color?: string; anchor?: 'left' | 'right' | 'center'};

export type Arrow = {t0: number; t1: number; tEnd: number; path: LonLat[]; color: string; width?: number;
	dashed?: boolean; dot?: boolean; label?: string; labelAt?: number; head?: boolean; flow?: number; glow?: boolean; tension?: number;
	labelSize?: number; flowR?: number; cutAt?: number};   // cutAt: from this time the route is shown broken (dark red dashes, no cargo)

export type Marker = {t: number; tEnd: number; at: LonLat; kind: 'fire' | 'quake' | 'abandon' | 'doubt' | 'battle' | 'wreck' | 'star' | 'ship' | 'cut' | 'hub';
	label?: string; date?: string; dx?: number; dy?: number; size?: number; always?: boolean};   // always: name shown on wide views too

export type Card = {t0: number; t1: number; title: string; lines: string[]; source?: string; side?: 'left' | 'right'; tag?: string;
	icon?: string; width?: number; top?: number};

export type Banner = {t0: number; t1: number; text: string; sub?: string};

export type Sub = {start: number; end: number; text: string; quote?: boolean};

// full-screen painted illustration with a slow Ken Burns move; kb = [scale, x%, y%] at start and end
export type Illus = {t0: number; t1: number; src: string; from: [number, number, number]; to: [number, number, number]; fade?: number; fadeIn?: number; fadeOut?: number; fg?: string; bg?: string};
export type Avatar = {id: string; name: string; emblem: string; at: LonLat; t0: number; t1: number; off?: number; color: string};
export type ChatMsg = {t0: number; t1: number; from: string; text: string};
export type Myth = {t0: number; t1: number; text: string; x: number; y: number; stamp: number};
export type TitleCard = {t0: number; t1: number; text: string; sub?: string};

export type EpisodeSpec = {
	fps: number; duration: number; title: string; series: string;
	layers: Layer[]; polities: Polity[]; geo: string;   // staticFile path of polities.geojson
	camera: CamKey[];
	labels: Label[]; arrows: Arrow[]; markers: Marker[]; cards: Card[]; banners: Banner[];
	year: {keys: [number, number][]; approx?: boolean; from?: number; to?: number};
	captions: [number, string][];
	subs: Sub[];
	emblems?: {t0: number; t1: number; ids: string[]}[];
	illus?: Illus[]; avatars?: Avatar[]; chat?: ChatMsg[]; myths?: Myth[]; titles?: TitleCard[]; chapters?: {t0: number; t1: number; text: string}[];
	countdown?: {keys: [number, number][]; t0: number; t1: number};
	yearText?: [number, number, string][];
	cinema?: {sat?: number; grain?: number; letterbox?: [number, number][]; atmos?: {t0: number; t1: number; kind: 'embers' | 'dust' | 'smoke' | 'rays'; strength?: number}[]};
};
