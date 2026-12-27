// Projection + camera maths shared by every layer.
// World coords: normalised Web Mercator (x,y in [0,1], y down). The camera looks at (cx,cy) with a view
// width of `w` mercator units across the 1920 px screen, optionally tilted (rotateX) about the screen centre.
import {interpolateZoom} from 'd3-interpolate';

export const SW = 1920, SH = 1080;          // screen
export const PW = 2880, PH = 2160;          // ground plane (bigger than the screen so a tilted view stays covered)
export const PERSP = 1600;

export const merc = (lon: number, lat: number): [number, number] => {
	const s = Math.sin((lat * Math.PI) / 180);
	return [(lon + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
};

export type CamKey = {t: number; lon: number; lat: number; span: number; tilt?: number; ease?: 'inout' | 'linear' | 'out'};
export type Cam = {cx: number; cy: number; w: number; S: number; tilt: number; lat: number};

const ease = (p: number, kind?: string) => {
	if (kind === 'linear') return p;
	if (kind === 'out') return 1 - Math.pow(1 - p, 3);
	return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
};

const toView = (k: CamKey): [number, number, number] => {
	const [x, y] = merc(k.lon, k.lat);
	return [x, y, k.span / 360];
};

export const cameraAt = (keys: CamKey[], t: number): Cam => {
	let a = keys[0], b = keys[0];
	for (let i = 0; i < keys.length; i++) {
		if (keys[i].t <= t) a = keys[i];
		if (keys[i].t >= t) { b = keys[i]; break; }
		b = keys[i];
	}
	let v: [number, number, number];
	let tilt: number;
	if (a === b || b.t === a.t) {
		v = toView(a);
		tilt = a.tilt ?? 0;
	} else {
		const p = ease(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))), b.ease);
		// van Wijk & Nuij smooth pan+zoom (d3.interpolateZoom), so long moves zoom out and back in
		v = interpolateZoom(toView(a), toView(b))(p) as [number, number, number];
		tilt = (a.tilt ?? 0) + ((b.tilt ?? 0) - (a.tilt ?? 0)) * p;
	}
	const S = SW / v[2];
	const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * v[1]))) * 180) / Math.PI;
	return {cx: v[0], cy: v[1], w: v[2], S, tilt, lat};
};

// world -> ground-plane pixels
export const toPlane = (cam: Cam, lon: number, lat: number): [number, number] => {
	const [x, y] = merc(lon, lat);
	return [PW / 2 + (x - cam.cx) * cam.S, PH / 2 + (y - cam.cy) * cam.S];
};

// ground-plane pixels -> screen pixels (same maths as the CSS perspective()+rotateX() on the plane)
export const planeToScreen = (cam: Cam, px: number, py: number): [number, number, number] => {
	const X = px - PW / 2, Y = py - PH / 2;
	const t = (cam.tilt * Math.PI) / 180;
	const z = Y * Math.sin(t);
	const k = PERSP / (PERSP - z);
	return [SW / 2 + X * k, SH / 2 + Y * Math.cos(t) * k, k];
};

export const toScreen = (cam: Cam, lon: number, lat: number) => {
	const [px, py] = toPlane(cam, lon, lat);
	return planeToScreen(cam, px, py);
};

export const kmPerPx = (cam: Cam) => (40075 * Math.cos((cam.lat * Math.PI) / 180)) / cam.S;

// keyframed scalar [[t, v], ...] with smoothstep between keys
export const keyed = (keys: [number, number][] | undefined, t: number, dflt = 0): number => {
	if (!keys || !keys.length) return dflt;
	if (t <= keys[0][0]) return keys[0][1];
	for (let i = 1; i < keys.length; i++) {
		if (t <= keys[i][0]) {
			const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
			const p = t1 === t0 ? 1 : (t - t0) / (t1 - t0);
			const s = p * p * (3 - 2 * p);
			return v0 + (v1 - v0) * s;
		}
	}
	return keys[keys.length - 1][1];
};

// 0 -> 1 fade in over `fi` s at t0, 1 -> 0 fade out over `fo` s at t1
export const window01 = (t: number, t0: number, t1: number, fi = 0.5, fo = 0.5) => {
	if (t < t0 || t > t1 + fo) return 0;
	const a = Math.min(1, (t - t0) / fi);
	const b = t > t1 ? 1 - (t - t1) / fo : 1;
	const v = Math.max(0, Math.min(a, b));
	return v * v * (3 - 2 * v);
};
