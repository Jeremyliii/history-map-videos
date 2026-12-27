// "Documentary film" layers (research/production.md §四之二): colour grade (desaturate, crushed blacks, teal shadows /
// orange highlights), vignette, film grain, letterbox, atmosphere (embers, dust, smoke, light rays). All deterministic.
import React from 'react';
import {staticFile} from 'remotion';
import {SW, SH, window01} from '../lib/geo';

export type Atmos = {t0: number; t1: number; kind: 'embers' | 'dust' | 'smoke' | 'rays'; strength?: number};

// SVG filter used on the whole picture (maps and illustrations alike; subtitles stay clean)
// table curves: input 0, .2, .4, .6, .8, 1
export const GradeDefs: React.FC<{sat?: number}> = ({sat = 0.5}) => (
	<svg width={0} height={0} style={{position: 'absolute'}}>
		<defs>
			<filter id="docgrade" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
				<feColorMatrix type="saturate" values={String(sat)} />
				<feComponentTransfer>
					<feFuncR type="table" tableValues="0.075 0.15 0.33 0.57 0.82 0.98" />
					<feFuncG type="table" tableValues="0.075 0.155 0.33 0.55 0.79 0.95" />
					<feFuncB type="table" tableValues="0.095 0.175 0.345 0.53 0.74 0.90" />
				</feComponentTransfer>
			</filter>
		</defs>
	</svg>
);

export const Vignette: React.FC = () => (
	<div style={{position: 'absolute', inset: 0, pointerEvents: 'none',
		background: 'radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.42) 100%)'}} />
);

export const Grain: React.FC<{frame: number; opacity?: number}> = ({frame, opacity = 0.07}) => {
	const i = frame % 8;
	const ox = (frame * 137) % 512, oy = (frame * 251) % 512;
	return (
		<div style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity, mixBlendMode: 'overlay',
			backgroundImage: `url(${staticFile(`fx/grain_${i}.png`)})`, backgroundSize: '384px 384px', backgroundPosition: `${ox}px ${oy}px`}} />
	);
};

export const Letterbox: React.FC<{t: number; spans?: [number, number][]}> = ({t, spans}) => {
	let v = 0;
	for (const [a, b] of spans ?? []) v = Math.max(v, window01(t, a, b, 0.5, 0.5));
	if (v <= 0) return null;
	const h = 138 * v;   // 2.39:1 inside 16:9
	return (<>
		<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: h, background: '#000'}} />
		<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: h, background: '#000'}} />
	</>);
};

// deterministic pseudo-random
const rnd = (i: number, k: number) => {
	const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
	return x - Math.floor(x);
};

export const Atmosphere: React.FC<{t: number; atmos?: Atmos[]}> = ({t, atmos}) => (
	<>
		{(atmos ?? []).map((a, n) => {
			const v = window01(t, a.t0, a.t1, 0.8, 0.8) * (a.strength ?? 1);
			if (v <= 0) return null;
			const lt = t - a.t0;
			if (a.kind === 'embers') {
				return (
					<svg key={n} width={SW} height={SH} style={{position: 'absolute', inset: 0, opacity: v, mixBlendMode: 'screen'}}>
						{Array.from({length: 48}).map((_, i) => {
							const sp = 40 + rnd(i, 1) * 70, life = SH / sp + 2;
							const p = ((lt + rnd(i, 2) * life) % life) / life;
							const x = rnd(i, 3) * SW + Math.sin(lt * (0.6 + rnd(i, 4)) + i) * 30;
							const y = SH + 20 - p * (SH + 60);
							const r = 1.2 + rnd(i, 5) * 2.2;
							const fl = 0.55 + 0.45 * Math.sin(lt * (6 + rnd(i, 6) * 6) + i);
							return <circle key={i} cx={x} cy={y} r={r} fill="#ffb15a" opacity={(1 - p) * fl} style={{filter: 'blur(0.6px)'}} />;
						})}
					</svg>
				);
			}
			if (a.kind === 'dust') {
				return (
					<svg key={n} width={SW} height={SH} style={{position: 'absolute', inset: 0, opacity: v * 0.7}}>
						{Array.from({length: 70}).map((_, i) => {
							const x = (rnd(i, 1) * SW + lt * (8 + rnd(i, 2) * 14) + Math.sin(lt * 0.4 + i) * 20) % SW;
							const y = (rnd(i, 3) * SH + Math.cos(lt * 0.3 + i * 1.7) * 25 - lt * 4) % SH;
							return <circle key={i} cx={x} cy={(y + SH) % SH} r={0.8 + rnd(i, 4) * 1.6} fill="#f3e6c8" opacity={0.25 + 0.4 * rnd(i, 5)} />;
						})}
					</svg>
				);
			}
			if (a.kind === 'smoke') {
				return (
					<div key={n} style={{position: 'absolute', inset: 0, opacity: v * 0.55, mixBlendMode: 'screen', pointerEvents: 'none'}}>
						{[0, 1, 2].map((i) => {
							const x = ((rnd(i, 1) * 1.4 - 0.2) * SW + lt * (18 + i * 9)) % (SW * 1.4) - SW * 0.2;
							return <div key={i} style={{position: 'absolute', left: x - 500, top: SH * (0.15 + 0.25 * i) - 300, width: 1000, height: 600,
								background: 'radial-gradient(ellipse at center, rgba(170,160,150,0.35), rgba(120,110,100,0) 65%)', filter: 'blur(30px)'}} />;
						})}
					</div>
				);
			}
			// light rays
			return (
				<div key={n} style={{position: 'absolute', inset: 0, opacity: v * 0.22, mixBlendMode: 'screen', pointerEvents: 'none', overflow: 'hidden'}}>
					{[0, 1, 2].map((i) => (
						<div key={i} style={{position: 'absolute', left: SW * (0.15 + 0.22 * i) + lt * 6, top: -300, width: 160 + 80 * i, height: SH + 600,
							transform: 'rotate(24deg)', transformOrigin: 'top left',
							background: 'linear-gradient(90deg, rgba(255,220,160,0), rgba(255,220,160,0.9), rgba(255,220,160,0))', filter: 'blur(18px)'}} />
					))}
				</div>
			);
		})}
	</>
);
