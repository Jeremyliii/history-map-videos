// Overlays used by the re-arranged versions: painted illustrations (Ken Burns), chat avatars/bubbles over polities,
// a "距离崩塌 X 年" countdown, myth cards that get stamped ✗, centred title cards.
import React from 'react';
import {Img, OffthreadVideo, Sequence, staticFile, useVideoConfig} from 'remotion';
import {Cam, SW, SH, toScreen, window01} from '../lib/geo';
import type {Avatar, ChatMsg, Illus, Myth, TitleCard} from '../lib/types';
import {Emblem} from './Emblems';

const FONT = '"Noto Sans CJK SC", "Noto Sans SC", sans-serif';
const SERIF = '"Noto Serif CJK SC", "Noto Serif SC", serif';
const stroke = (w: number, c = 'rgba(10,8,6,0.92)') => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' as const});

export const illusCover = (illus: Illus[] | undefined, t: number) =>
	Math.max(0, ...(illus ?? []).map((il) => window01(t, il.t0, il.t1, il.fadeIn ?? il.fade ?? 0.6, il.fadeOut ?? il.fade ?? 0.6)));

export const Illustrations: React.FC<{t: number; illus?: Illus[]}> = ({t, illus}) => (
	<>
		{(illus ?? []).map((il, i) => {
			const fi = il.fadeIn ?? il.fade ?? 0.6, fo = il.fadeOut ?? il.fade ?? 0.6;
			const v = window01(t, il.t0, il.t1, fi, fo);
			if (v <= 0) return null;
			const p = Math.max(0, Math.min(1, (t - il.t0 + fi) / (il.t1 - il.t0 + fi + fo)));
			const e = p * p * (3 - 2 * p) * 0.6 + p * 0.4;
			const [s0, x0, y0] = il.from, [s1, x1, y1] = il.to;
			const sc = s0 + (s1 - s0) * e, x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e;
			if (il.src.endsWith('.mp4')) {   // a film clip (film footage instead of AI pictures), already cut to length
				return (
					<div key={i} style={{position: 'absolute', inset: 0, overflow: 'hidden', opacity: v, background: '#000'}}>
						<ClipAt src={il.src} t0={il.t0} zoom={sc} />
						<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)'}} />
						<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 260, background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.55))'}} />
					</div>
				);
			}
			return (
				<div key={i} style={{position: 'absolute', inset: 0, overflow: 'hidden', opacity: v, background: '#000'}}>
					<Img src={staticFile(il.bg ?? il.src)} style={{position: 'absolute', left: 0, top: 0, width: SW, height: SH, objectFit: 'cover',
						transform: `scale(${sc}) translate(${x}%, ${y}%)`, transformOrigin: '50% 50%'}} />
					{il.fg ? (   // 2.5D: the near layer moves ~1.8x the background
						<Img src={staticFile(il.fg)} style={{position: 'absolute', left: 0, top: 0, width: SW, height: SH, objectFit: 'cover',
							transform: `scale(${sc * (1.015 + 0.03 * e)}) translate(${x * 1.8 + (e - 0.5) * 1.6}%, ${y * 1.8}%)`, transformOrigin: '50% 60%'}} />
					) : null}
					<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.5) 100%)'}} />
					<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 260, background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.55))'}} />
				</div>
			);
		})}
	</>
);

const ClipAt: React.FC<{src: string; t0: number; zoom: number}> = ({src, t0, zoom}) => {
	const {fps} = useVideoConfig();
	return (
		<Sequence from={Math.round(t0 * fps)} layout="none">
			<OffthreadVideo src={staticFile(src)} muted style={{position: 'absolute', left: 0, top: 0, width: SW, height: SH, objectFit: 'cover',
				transform: `scale(${zoom})`, transformOrigin: '50% 50%'}} />
		</Sequence>
	);
};

export const Avatars: React.FC<{cam: Cam; t: number; avatars?: Avatar[]; chat?: ChatMsg[]}> = ({cam, t, avatars, chat}) => {
	if (!avatars) return null;
	const pos: Record<string, [number, number]> = {};
	return (
		<>
			{avatars.map((a) => {
				const v = window01(t, a.t0, a.t1, 0.4, 0.5);
				if (v <= 0) return null;
				const [x, y] = toScreen(cam, a.at[0], a.at[1]);
				pos[a.id] = [x, y];
				const off = a.off !== undefined && t >= a.off ? Math.min(1, (t - a.off) / 0.6) : 0;
				const pop = Math.min(1, (t - a.t0) / 0.35);
				return (
					<div key={a.id} style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * pop})`, opacity: v, textAlign: 'center',
						filter: off ? `grayscale(${off}) brightness(${1 - 0.35 * off})` : undefined}}>
						<div style={{display: 'inline-block', borderRadius: '50%', boxShadow: `0 0 0 5px ${a.color}, 0 4px 14px rgba(0,0,0,0.7)`}}><Emblem id={a.emblem} size={84} /></div>
						<div style={{fontFamily: FONT, fontSize: 28, fontWeight: 900, color: '#fff', marginTop: 6, ...stroke(6)}}>{a.name}</div>
						{off ? <div style={{fontFamily: FONT, fontSize: 22, fontWeight: 900, color: '#ddd', background: 'rgba(30,30,30,0.85)', borderRadius: 12, padding: '2px 12px', marginTop: 4, opacity: off}}>已下线</div> : null}
					</div>
				);
			})}
			{(chat ?? []).map((m, i) => {
				const v = window01(t, m.t0, m.t1, 0.25, 0.35);
				if (v <= 0 || !pos[m.from]) return null;
				const [x, y] = pos[m.from];
				const left = x > SW * 0.62;
				return (
					<div key={i} style={{position: 'absolute', left: left ? x - 70 : x + 70, top: y - 110, transform: `translate(${left ? '-100%' : '0'}, 0) scale(${0.85 + 0.15 * v})`,
						transformOrigin: left ? '100% 100%' : '0 100%', opacity: v, maxWidth: 520, fontFamily: FONT, fontSize: 30, fontWeight: 800, color: '#1a1a1a',
						background: '#f4f4f0', borderRadius: 18, padding: '12px 20px', boxShadow: '0 6px 18px rgba(0,0,0,0.5)', lineHeight: 1.3}}>
						{m.text}
					</div>
				);
			})}
		</>
	);
};

export const Countdown: React.FC<{t: number; cd?: {keys: [number, number][]; t0: number; t1: number}}> = ({t, cd}) => {
	if (!cd) return null;
	const v = window01(t, cd.t0, cd.t1, 0.5, 0.6);
	if (v <= 0) return null;
	let cur = cd.keys[0], since = 99;
	for (const k of cd.keys) if (t >= k[0]) { cur = k; since = t - k[0]; }
	if (t < cd.keys[0][0]) return null;
	// a new value is shown big in the centre for ~1.6 s, then docks at the top
	const big = since < 1.6 ? 1 : since < 2.2 ? 1 - (since - 1.6) / 0.6 : 0;
	const s = big * big * (3 - 2 * big);
	const zero = cur[1] <= 0;
	const scale = 1 + 1.4 * s;
	const top = 70 + (SH / 2 - 120 - 70) * s;
	const pop = since < 0.25 ? 1.25 - since : 1;
	return (
		<div style={{position: 'absolute', left: SW / 2, top, transform: `translate(-50%, 0) scale(${scale * pop})`, transformOrigin: '50% 0', opacity: v, textAlign: 'center', fontFamily: FONT}}>
			<div style={{display: 'inline-flex', alignItems: 'baseline', gap: 12, padding: '6px 30px', background: 'rgba(25,10,6,0.82)', border: `3px solid ${zero ? '#ff4a2a' : '#c9a45a'}`, borderRadius: 10}}>
				{zero ? <span style={{fontSize: 52, fontWeight: 900, color: '#ff5a3a', letterSpacing: 18}}>崩 塌</span> : (<>
					<span style={{fontSize: 30, fontWeight: 800, color: '#f0dcb0'}}>距离崩塌还有</span>
					<span style={{fontSize: 62, fontWeight: 900, color: '#fff', fontVariantNumeric: 'tabular-nums'}}>{cur[1]}</span>
					<span style={{fontSize: 30, fontWeight: 800, color: '#f0dcb0'}}>年</span>
				</>)}
			</div>
		</div>
	);
};

export const Myths: React.FC<{t: number; myths?: Myth[]}> = ({t, myths}) => (
	<>
		{(myths ?? []).map((m, i) => {
			const v = window01(t, m.t0, m.t1, 0.35, 0.5);
			if (v <= 0) return null;
			const st = t >= m.stamp ? Math.min(1, (t - m.stamp) / 0.22) : 0;
			const sc = st > 0 ? 2.2 - 1.2 * st : 0;
			return (
				<div key={i} style={{position: 'absolute', left: m.x, top: m.y, transform: `translate(-50%,-50%) rotate(${-3 + i * 3}deg) scale(${0.8 + 0.2 * v})`, opacity: v}}>
					<div style={{fontFamily: SERIF, fontSize: 60, fontWeight: 900, color: '#2a1a0a', background: 'linear-gradient(180deg,#f6e8c8,#e8d4a8)', padding: '18px 44px',
						border: '3px solid #8a6a3a', borderRadius: 6, boxShadow: '0 10px 26px rgba(0,0,0,0.55)', whiteSpace: 'nowrap', filter: st ? `grayscale(${0.5 * st})` : undefined}}>
						“{m.text}”
					</div>
					{st > 0 ? (
						<svg width={220} height={220} viewBox="0 0 100 100" style={{position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%,-50%) scale(${sc})`, opacity: Math.min(1, st * 1.5)}}>
							<path d="M18 18 L82 82 M82 18 L18 82" stroke="#d01e1e" strokeWidth="13" strokeLinecap="round" />
						</svg>
					) : null}
				</div>
			);
		})}
	</>
);

export const Titles: React.FC<{t: number; titles?: TitleCard[]; cinematic?: boolean; lang?: string}> = ({t, titles, cinematic, lang}) => (
	<>
		{(titles ?? []).map((c, i) => {
			const v = window01(t, c.t0, c.t1, cinematic ? 1.2 : 0.5, cinematic ? 0.8 : 0.6);
			if (v <= 0) return null;
			if (cinematic) {
				const k = Math.min(1, (t - c.t0) / (c.t1 - c.t0 + 0.8));
				return (
					<div key={i} style={{position: 'absolute', inset: 0, background: `rgba(4,3,2,${0.62 * v})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
						<div style={{opacity: v, transform: `scale(${1.04 - 0.04 * k})`, textAlign: 'center'}}>
							<div style={{fontFamily: lang === 'en' ? '"Noto Serif", serif' : SERIF, fontSize: lang === 'en' ? 84 : 92, fontWeight: 600, color: '#efe6d2', letterSpacing: lang === 'en' ? '0.16em' : '0.42em', paddingLeft: lang === 'en' ? '0.16em' : '0.42em', textTransform: lang === 'en' ? 'uppercase' : undefined, textShadow: '0 0 40px rgba(0,0,0,0.8)'}}>{c.text}</div>
							<div style={{width: 520, height: 1, margin: '26px auto 18px', background: 'linear-gradient(90deg, rgba(239,230,210,0), rgba(239,230,210,0.7), rgba(239,230,210,0))'}} />
							{c.sub ? <div style={{fontFamily: lang === 'en' ? '"Noto Serif", serif' : SERIF, fontSize: 30, fontWeight: 400, color: '#cfc4ab', letterSpacing: lang === 'en' ? '0.12em' : '0.35em', paddingLeft: lang === 'en' ? '0.12em' : '0.35em'}}>{c.sub}</div> : null}
						</div>
					</div>
				);
			}
			return (
				<div key={i} style={{position: 'absolute', inset: 0, background: `rgba(8,5,3,${0.55 * v})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: v}}>
					<div style={{fontFamily: SERIF, fontSize: 104, fontWeight: 900, color: '#fff2d6', letterSpacing: 14, transform: `scale(${0.94 + 0.06 * v})`, ...stroke(4), textShadow: '0 0 30px rgba(255,150,60,0.45)'}}>{c.text}</div>
					{c.sub ? <div style={{fontFamily: FONT, fontSize: 34, fontWeight: 700, color: '#e8d3a8', marginTop: 18, letterSpacing: 4}}>{c.sub}</div> : null}
				</div>
			);
		})}
	</>
);

// Black chapter card between script sections: hard cut to black, the section name fades up, quick fade back to the picture.
export const Chapters: React.FC<{t: number; chapters?: {t0: number; t1: number; text: string}[]}> = ({t, chapters}) => (
	<>
		{(chapters ?? []).map((c, i) => {
			if (t < c.t0 || t > c.t1 + 0.35) return null;
			const bg = t <= c.t1 ? 1 : 1 - (t - c.t1) / 0.35;
			const v = Math.min(1, Math.max(0, (t - c.t0 - 0.1) / 0.35)) * Math.min(1, Math.max(0, (c.t1 - t) / 0.25));
			const k = Math.min(1, (t - c.t0) / (c.t1 - c.t0));
			return (
				<div key={i} style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${bg})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
					<div style={{opacity: v, transform: `scale(${1 + 0.03 * k})`, textAlign: 'center'}}>
						<div style={{fontFamily: SERIF, fontSize: 96, fontWeight: 700, color: '#efe6d2', letterSpacing: '0.3em', paddingLeft: '0.3em'}}>{c.text}</div>
						<div style={{width: 360, height: 2, margin: '30px auto 0', background: 'linear-gradient(90deg, rgba(200,160,90,0), rgba(200,160,90,0.9), rgba(200,160,90,0))'}} />
					</div>
				</div>
			);
		})}
	</>
);
