// Terrain basemap + polity fills, drawn on a canvas covering the ground plane.
// Layers are pre-rendered rasters in Web Mercator (tools/basemap.py + web_layers.py); finer layers fade in as the
// camera zooms past their resolution. Polity fills are clipped to land with the layers' own land masks, so
// coasts line up with the terrain exactly at every zoom.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import {Cam, PW, PH, toPlane, keyed} from '../lib/geo';
import type {Layer, Polity} from '../lib/types';

const cache = new Map<string, Promise<HTMLImageElement>>();
const loadImg = (src: string) => {
	if (!cache.has(src)) {
		cache.set(src, new Promise((res, rej) => {
			const im = new Image();
			im.onload = () => im.decode().then(() => res(im), () => res(im));
			im.onerror = rej;
			im.src = staticFile(src);
		}));
	}
	return cache.get(src)!;
};

let geoCache: Promise<any> | null = null;
const loadGeo = (src: string) => (geoCache ??= fetch(staticFile(src)).then((r) => r.json()));

const smooth = (a: number, b: number, x: number) => {
	const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

export const layerAlpha = (L: Layer, i: number, cam: Cam) => {
	if (i === 0) return 1;
	const native = L.width / (L.bounds.x1 - L.bounds.x0);
	return smooth(0.18, 0.4, cam.S / native);
};

const drawLayer = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, L: Layer, cam: Cam, alpha: number) => {
	if (alpha <= 0.001) return;
	const b = L.bounds;
	const dx0 = PW / 2 + (b.x0 - cam.cx) * cam.S, dy0 = PH / 2 + (b.y0 - cam.cy) * cam.S;
	const dx1 = PW / 2 + (b.x1 - cam.cx) * cam.S, dy1 = PH / 2 + (b.y1 - cam.cy) * cam.S;
	const cx0 = Math.max(0, dx0), cy0 = Math.max(0, dy0), cx1 = Math.min(PW, dx1), cy1 = Math.min(PH, dy1);
	if (cx1 <= cx0 || cy1 <= cy0) return;
	const sx = (v: number) => ((v - dx0) / (dx1 - dx0)) * L.width;
	const sy = (v: number) => ((v - dy0) / (dy1 - dy0)) * L.height;
	ctx.globalAlpha = alpha;
	ctx.drawImage(img, sx(cx0), sy(cy0), sx(cx1) - sx(cx0), sy(cy1) - sy(cy0), cx0, cy0, cx1 - cx0, cy1 - cy0);
	ctx.globalAlpha = 1;
};

const pathOf = (ctx: CanvasRenderingContext2D | Path2D, geom: any, cam: Cam) => {
	const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
	for (const poly of polys) for (const ring of poly) {
		ring.forEach((c: number[], i: number) => {
			const [x, y] = toPlane(cam, c[0], c[1]);
			if (i === 0) (ctx as any).moveTo(x, y); else (ctx as any).lineTo(x, y);
		});
		(ctx as any).closePath();
	}
};

const hexA = (hex: string, a: number) => {
	const n = parseInt(hex.slice(1), 16);
	return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const mix = (hex: string, grey: number) => {
	const n = parseInt(hex.slice(1), 16);
	const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
	const k = [70, 64, 60];
	return '#' + [r, g, b].map((v, i) => Math.round(v + (k[i] - v) * grey).toString(16).padStart(2, '0')).join('');
};

export const BaseCanvas: React.FC<{cam: Cam; t: number; layers: Layer[]; polities: Polity[]; geo: string; q?: number}> = ({cam, t, layers, polities, geo, q = 1}) => {
	const ref = useRef<HTMLCanvasElement>(null);
	const [assets, setAssets] = useState<{imgs: HTMLImageElement[]; lands: HTMLImageElement[]; geo: any} | null>(null);
	const [handle] = useState(() => delayRender('basemap assets', {timeoutInMilliseconds: 120000}));
	const off = useRef<{poly: HTMLCanvasElement; land: HTMLCanvasElement} | null>(null);

	useLayoutEffect(() => {
		Promise.all([Promise.all(layers.map((l) => loadImg(l.src))), Promise.all(layers.map((l) => loadImg(l.land))), loadGeo(geo)])
			.then(([imgs, lands, g]) => { setAssets({imgs, lands, geo: g}); continueRender(handle); });
	}, []);

	useLayoutEffect(() => {
		if (!assets || !ref.current) return;
		const ctx = ref.current.getContext('2d')!;
		ctx.setTransform(q, 0, 0, q, 0, 0);   // draw in plane units, canvas holds PW*q x PH*q pixels
		ctx.imageSmoothingQuality = 'high';
		ctx.fillStyle = '#1c3448';
		ctx.fillRect(0, 0, PW, PH);
		layers.forEach((L, i) => drawLayer(ctx, assets.imgs[i], L, cam, layerAlpha(L, i, cam)));

		const active = polities.filter((p) => keyed(p.vis, t) > 0.003);
		if (!active.length) return;
		if (!off.current) {
			const mk = () => { const c = document.createElement('canvas'); c.width = Math.round(PW * q); c.height = Math.round(PH * q); return c; };
			off.current = {poly: mk(), land: mk()};
		}
		const pc = off.current.poly.getContext('2d')!, lc = off.current.land.getContext('2d')!;
		pc.setTransform(q, 0, 0, q, 0, 0); lc.setTransform(q, 0, 0, q, 0, 0);
		pc.clearRect(0, 0, PW, PH);
		lc.clearRect(0, 0, PW, PH);
		layers.forEach((L, i) => drawLayer(lc, assets.lands[i], L, cam, layerAlpha(L, i, cam)));
		const feats: Record<string, any> = {};
		for (const f of assets.geo.features) feats[f.properties.id] = f.geometry;
		const band = Math.max(5, Math.min(16, cam.S / 9000));
		const span = cam.w * 360;
		const zk = 0.35 + 0.65 * smooth(5, 18, span);   // lighter fills when zoomed in, so the terrain stays readable
		for (const p of active) {
			const g = feats[p.id];
			if (!g) continue;
			const a = keyed(p.vis, t);
			const col = mix(p.color, keyed(p.ash, t));
			pc.save();
			if (p.reveal && t >= p.reveal.t0 && t < p.reveal.t1) {
				const r = Math.max(0, (t - p.reveal.t0) / (p.reveal.t1 - p.reveal.t0));
				const [ox, oy] = toPlane(cam, p.reveal.from[0], p.reveal.from[1]);
				pc.beginPath();
				pc.arc(ox, oy, (r * r * (3 - 2 * r)) * Math.hypot(PW, PH) * 1.2, 0, Math.PI * 2);
				pc.clip();
			}
			const path = new Path2D();
			pathOf(path, g, cam);
			pc.fillStyle = hexA(col, 0.6 * a * (0.8 + 0.2 * zk));   // strong fills, terrain shows through (like the reference film)
			pc.fill(path, 'evenodd');
			pc.save();
			pc.clip(path, 'evenodd');
			pc.lineJoin = 'round';
			pc.strokeStyle = hexA(col, 0.35 * a);
			pc.lineWidth = band * 2;
			pc.stroke(path);
			pc.restore();
			pc.strokeStyle = `rgba(255,250,235,${0.55 * a})`;
			pc.lineWidth = 2.2;
			pc.stroke(path);
			pc.restore();
		}
		pc.setTransform(1, 0, 0, 1, 0, 0);
		pc.globalCompositeOperation = 'destination-in';
		pc.drawImage(off.current.land, 0, 0);
		pc.globalCompositeOperation = 'source-over';
		ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.55; ctx.drawImage(off.current.poly, 0, 0, PW, PH);
		ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.6; ctx.drawImage(off.current.poly, 0, 0, PW, PH); ctx.globalAlpha = 1;
	});

	return <canvas ref={ref} width={Math.round(PW * q)} height={Math.round(PH * q)} style={{position: 'absolute', left: 0, top: 0, width: PW, height: PH}} />;
};
