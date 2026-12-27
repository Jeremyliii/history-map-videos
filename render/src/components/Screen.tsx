// Screen-space overlays: place labels (projected through the camera tilt, constant size), polity names with emblems,
// event markers (destruction bursts etc.), arrow labels, text cards, year counter, chapter banners, subtitles.
import React from 'react';
import {Cam, SW, SH, toScreen, planeToScreen, window01, keyed, kmPerPx} from '../lib/geo';
import type {Arrow, Banner, Card, Label, Marker, Polity, Sub} from '../lib/types';
import {Emblem} from './Emblems';
import {arrowLabelPoint} from './Ground';

const FONT = '"Noto Sans CJK SC", "Noto Sans SC", "WenQuanYi Zen Hei", sans-serif';
const stroke = (w: number, c = 'rgba(10,8,6,0.92)') => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' as const});

const onScreen = (x: number, y: number, m = 80) => x > -m && x < SW + m && y > -m && y < SH + m;

export const Labels: React.FC<{cam: Cam; t: number; labels: Label[]}> = ({cam, t, labels}) => (
	<>
		{labels.map((l, i) => {
			const a = window01(t, l.t0, l.t1, 0.45, 0.45);
			if (a <= 0) return null;
			const [x, y, k] = toScreen(cam, l.at[0], l.at[1]);
			if (!onScreen(x, y)) return null;
			const rise = (1 - a) * 10;
			const dx = l.dx ?? 0, dy = l.dy ?? 0;
			const lead = Math.hypot(dx, dy) > 30;
			if (l.kind === 'sea' || l.kind === 'region' || l.kind === 'mountain' || l.kind === 'river') {
				const size = (l.size ?? (l.kind === 'sea' ? 34 : l.kind === 'region' ? 40 : 26)) * Math.min(1.1, Math.max(0.85, k));
				const color = l.color ?? (l.kind === 'sea' ? '#bfe3f2' : l.kind === 'river' ? '#9fd0ea' : l.kind === 'mountain' ? '#e8dcc0' : '#fff3d6');
				return (
					<div key={i} style={{position: 'absolute', left: x + dx, top: y + dy + rise, transform: 'translate(-50%,-50%)', opacity: a * (l.kind === 'sea' ? 0.85 : 1),
						fontFamily: FONT, fontWeight: l.kind === 'region' ? 900 : 700, fontStyle: l.kind === 'sea' ? 'italic' : 'normal', fontSize: size,
						letterSpacing: l.kind === 'sea' ? size * 0.45 : l.kind === 'region' ? size * 0.18 : 2, color, whiteSpace: 'nowrap', ...stroke(l.kind === 'sea' ? 4 : 6, 'rgba(12,20,28,0.8)')}}>
						{l.text}
					</div>
				);
			}
			const capital = l.kind === 'capital';
			const size = l.size ?? (capital ? 34 : l.kind === 'note' ? 26 : 29);
			const anchor = l.anchor ?? (dx < -20 ? 'right' : dx > 20 ? 'left' : 'left');
			const tx = x + (lead ? dx : 14), ty = y + (lead ? dy : -2) + rise;
			return (
				<React.Fragment key={i}>
					{lead ? (
						<svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: a}} width={1} height={1}>
							<line x1={x} y1={y} x2={tx} y2={ty} stroke="#fff3d6" strokeWidth={2} strokeOpacity={0.85} />
						</svg>
					) : null}
					{l.kind !== 'note' ? (
						<div style={{position: 'absolute', left: x, top: y, width: capital ? 18 : 13, height: capital ? 18 : 13, transform: 'translate(-50%,-50%)',
							borderRadius: capital ? 3 : '50%', background: capital ? '#ffe08a' : '#fff', border: '3px solid #1a1208', boxShadow: '0 0 6px rgba(0,0,0,0.7)', opacity: a}} />
					) : null}
					<div style={{position: 'absolute', left: tx, top: ty, transform: `translate(${anchor === 'right' ? '-100%' : anchor === 'center' ? '-50%' : '0'}, -50%)`,
						opacity: a, fontFamily: FONT, color: l.color ?? '#fffaf0', whiteSpace: 'nowrap', textAlign: anchor === 'right' ? 'right' : 'left', padding: '0 4px'}}>
						<div style={{fontSize: size, fontWeight: 800, lineHeight: 1.1, ...stroke(6)}}>{l.text}</div>
						{l.sub ? <div style={{fontSize: size * 0.66, fontWeight: 700, color: '#ffd9a0', lineHeight: 1.25, ...stroke(5)}}>{l.sub}</div> : null}
					</div>
				</React.Fragment>
			);
		})}
	</>
);

export const PolityLabels: React.FC<{cam: Cam; t: number; polities: Polity[]}> = ({cam, t, polities}) => (
	<>
		{polities.map((p) => {
			if (!p.label) return null;
			const v = keyed(p.vis, t);
			const w = p.label.t0 !== undefined ? window01(t, p.label.t0, p.label.t1 ?? 1e9, 0.5, 0.5) : 1;
			const a = Math.min(1, v * 1.6) * w;
			if (a < 0.02) return null;
			const [x, y] = toScreen(cam, p.label.at[0], p.label.at[1]);
			if (!onScreen(x, y, 200)) return null;
			const size = p.label.size ?? 44;
			const ash = keyed(p.ash, t);
			return (
				<div key={p.id} style={{position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', opacity: a, display: 'flex', alignItems: 'center', gap: 10,
					filter: ash > 0.05 ? `grayscale(${ash})` : undefined}}>
					<div style={{fontFamily: FONT, whiteSpace: 'nowrap', transform: `rotate(${(p.label as any).rot ?? 0}deg)`}}>
						<div style={{fontSize: size, fontWeight: 700, letterSpacing: size * 0.55, marginRight: -size * 0.55, color: '#ffffff',
							textShadow: '0 2px 3px rgba(0,0,0,0.75), 0 0 14px rgba(0,0,0,0.45)'}}>{p.label.text}</div>
						{p.label.sub ? <div style={{fontSize: size * 0.48, fontWeight: 700, color: '#f2dcb0', marginTop: 2, ...stroke(5)}}>{p.label.sub}</div> : null}
					</div>
				</div>
			);
		})}
	</>
);

const Flame: React.FC<{s: number}> = ({s}) => (
	<svg width={s} height={s * 1.3} viewBox="0 0 40 52" style={{display: 'block', filter: 'drop-shadow(0 0 8px rgba(255,120,20,0.9))'}}>
		<path d="M20 2 C24 12 34 18 34 32 C34 43 27 50 20 50 C13 50 6 43 6 33 C6 25 11 21 13 14 C15 20 17 22 19 22 C19 15 18 8 20 2Z" fill="#ff5a1a" stroke="#3a1206" strokeWidth={2} />
		<path d="M20 22 C23 28 28 31 28 38 C28 44 24 47 20 47 C16 47 12 44 12 39 C12 34 15 32 16 28 C17 31 19 32 20 32 C20 29 19 25 20 22Z" fill="#ffd24a" />
	</svg>
);

const MarkerIcon: React.FC<{kind: Marker['kind']; s: number}> = ({kind, s}) => {
	if (kind === 'fire') return <Flame s={s} />;
	const common = {width: s, height: s, viewBox: '0 0 40 40', style: {display: 'block', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.8))'}};
	if (kind === 'quake') return <svg {...common}><circle cx="20" cy="20" r="18" fill="#3a2a1a" stroke="#ffcf6a" strokeWidth="2.5" /><path d="M6 22 L12 22 L15 12 L19 30 L23 10 L27 26 L30 20 L34 20" fill="none" stroke="#ffcf6a" strokeWidth="3" strokeLinejoin="round" /></svg>;
	if (kind === 'abandon') return <svg {...common}><circle cx="20" cy="20" r="18" fill="#3a2a1a" stroke="#d9c6a0" strokeWidth="2.5" /><path d="M10 30 L10 18 L20 10 L30 18 L30 30Z" fill="none" stroke="#d9c6a0" strokeWidth="3" /><path d="M17 30 L17 22 L23 22 L23 30" fill="none" stroke="#d9c6a0" strokeWidth="2.5" /></svg>;
	if (kind === 'doubt') return <svg {...common}><circle cx="20" cy="20" r="17" fill="rgba(40,40,40,0.7)" stroke="#bbb" strokeWidth="2.5" strokeDasharray="5 4" /><text x="20" y="28" fontSize="22" fontWeight="900" textAnchor="middle" fill="#ddd">?</text></svg>;
	if (kind === 'hub') return <svg {...common}><circle cx="20" cy="20" r="15" fill="#ffe9a8" stroke="#3a2a10" strokeWidth="3" /><circle cx="20" cy="20" r="7" fill="#d9823b" /></svg>;
	if (kind === 'battle' || kind === 'cut') return <svg {...common}><path d="M8 8 L32 32 M32 8 L8 32" stroke="#1a0c06" strokeWidth="9" strokeLinecap="round" /><path d="M8 8 L32 32 M32 8 L8 32" stroke="#ff3b2a" strokeWidth="5" strokeLinecap="round" /></svg>;
	if (kind === 'ship') return <svg {...common}><circle cx="20" cy="20" r="18" fill="#3a1a14" stroke="#ff6a4a" strokeWidth="2.5" /><path d="M7 22 L33 22 L30 29 L10 29Z M11 15 L29 15 L29 22 L11 22Z" fill="#ff8a6a" /></svg>;
	if (kind === 'wreck') return <svg {...common}><circle cx="20" cy="20" r="18" fill="#123040" stroke="#9fe0ff" strokeWidth="2.5" /><path d="M8 24 L32 24 C30 30 25 32 20 32 C15 32 10 30 8 24Z M19 10 L21 10 L21 24 L19 24Z" fill="#9fe0ff" /><path d="M6 15 C10 12 14 18 18 15" stroke="#9fe0ff" strokeWidth="2" fill="none" /></svg>;
	return <svg {...common}><path d="M20 3 L24 15 L37 15 L27 23 L31 36 L20 28 L9 36 L13 23 L3 15 L16 15Z" fill="#ffe08a" stroke="#3a2a10" strokeWidth="2" /></svg>;
};

export const Markers: React.FC<{cam: Cam; t: number; markers: Marker[]}> = ({cam, t, markers}) => (
	<>
		{markers.map((m, i) => {
			if (t < m.t || t > m.tEnd + 0.5) return null;
			const [x, y] = toScreen(cam, m.at[0], m.at[1]);
			if (!onScreen(x, y, 150)) return null;
			const age = t - m.t;
			const fade = t > m.tEnd ? 1 - (t - m.tEnd) / 0.5 : 1;
			const pop = Math.min(1, age / 0.25);
			const burst = m.kind === 'fire' || m.kind === 'battle' || m.kind === 'quake' || m.kind === 'cut';
			const ring = m.kind === 'hub' ? (age % 1.3) / 1.3 : burst && age < 1.4 ? age / 1.4 : -1;
			const s = m.size ?? 34; const ms = s / 34;
			const dx = m.dx ?? 22, dy = m.dy ?? 0;
			const flick = m.kind === 'fire' ? 1 + 0.06 * Math.sin(t * 17 + i) : 1;
			const span = cam.w * 360;
			const lab = m.always ? 1 : Math.max(0, Math.min(1, (16 - span) / 5));   // names of event sites only when zoomed in (avoid clutter on overviews)
			return (
				<React.Fragment key={i}>
					{ring >= 0 ? <div style={{position: 'absolute', left: x, top: y, width: (20 + ring * 170) * ms, height: (20 + ring * 170) * ms, transform: 'translate(-50%,-50%)', borderRadius: '50%',
						border: `${(5 * (1 - ring) + 1) * ms}px solid ${m.kind === 'quake' || m.kind === 'hub' ? '#ffcf6a' : '#ff6a2a'}`, opacity: (1 - ring) * fade, boxShadow: '0 0 20px rgba(255,90,20,0.8)'}} /> : null}
					<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-${m.kind === 'fire' ? 72 : 50}%) scale(${(0.4 + 0.6 * pop) * flick})`, opacity: fade}}>
						<MarkerIcon kind={m.kind} s={s} />
					</div>
					{m.label ? (
						<div style={{position: 'absolute', left: x + dx * Math.max(1, ms * 0.8), top: y + dy, transform: dx < 0 ? 'translate(-100%,-50%)' : 'translate(0,-50%)', opacity: fade * pop * lab,
							fontFamily: FONT, whiteSpace: 'nowrap', textAlign: dx < 0 ? 'right' : 'left'}}>
							<div style={{fontSize: Math.max(30, s * 0.8), fontWeight: 900, color: '#fff', ...stroke(7)}}>{m.label}</div>
							{m.date ? <div style={{fontSize: 22, fontWeight: 800, color: m.kind === 'doubt' ? '#cfcfcf' : '#ffb27a', ...stroke(5)}}>{m.date}</div> : null}
						</div>
					) : null}
				</React.Fragment>
			);
		})}
	</>
);

export const ArrowLabels: React.FC<{cam: Cam; t: number; arrows: Arrow[]}> = ({cam, t, arrows}) => (
	<>
		{arrows.map((a, i) => {
			if (!a.label) return null;
			const appear = a.t0 + (a.t1 - a.t0) * (a.labelAt ?? 0.5);
			const v = window01(t, appear, a.tEnd, 0.4, 0.6);
			if (v <= 0) return null;
			const [px, py] = arrowLabelPoint(a, cam);
			const [x, y] = planeToScreen(cam, px, py);
			return (
				<div key={i} style={{position: 'absolute', left: x, top: y - 30 - ((a.labelSize ?? 27) - 27), transform: 'translate(-50%,-50%)', opacity: v, fontFamily: FONT, fontSize: a.labelSize ?? 27, fontWeight: 900,
					color: '#fff', background: 'rgba(25,14,8,0.78)', border: `2px solid ${a.color}`, borderRadius: 6, padding: '3px 12px', whiteSpace: 'nowrap'}}>
					{a.label}
				</div>
			);
		})}
	</>
);

export const Cards: React.FC<{t: number; cards: Card[]}> = ({t, cards}) => (
	<>
		{cards.map((c, i) => {
			const v = window01(t, c.t0, c.t1, 0.45, 0.4);
			if (v <= 0) return null;
			const right = c.side !== 'left';
			const w = c.width ?? 640;
			const slide = (1 - v) * 60 * (right ? 1 : -1);
			return (
				<div key={i} style={{position: 'absolute', top: c.top ?? 150, [right ? 'right' : 'left']: 56, width: w, transform: `translateX(${slide}px)`, opacity: v,
					background: 'linear-gradient(180deg, rgba(38,26,16,0.93), rgba(22,15,10,0.93))', border: '2px solid #c9a45a', borderRadius: 10,
					boxShadow: '0 10px 30px rgba(0,0,0,0.55)', padding: '20px 26px 18px', fontFamily: FONT, color: '#f6ead2'}}>
					{c.tag ? <div style={{fontSize: 20, fontWeight: 800, color: '#c9a45a', letterSpacing: 3, marginBottom: 6}}>{c.tag}</div> : null}
					<div style={{fontSize: 34, fontWeight: 900, lineHeight: 1.25, marginBottom: 10, color: '#fff4dc'}}>{c.title}</div>
					{c.lines.map((ln, k) => {
						const lv = Math.max(0, Math.min(1, (t - c.t0 - 0.35 - k * 0.5) / 0.4));
						return <div key={k} style={{fontSize: 27, fontWeight: 700, lineHeight: 1.45, opacity: lv, marginTop: 4}}>{ln}</div>;
					})}
					{c.source ? <div style={{fontSize: 17, color: '#b8a27a', marginTop: 12, lineHeight: 1.3}}>{c.source}</div> : null}
				</div>
			);
		})}
	</>
);

export const YearBox: React.FC<{t: number; keys: [number, number][]; approx?: boolean; texts?: [number, number, string][]; lang?: string}> = ({t, keys, approx, texts, lang}) => {
	const v = Math.round(keyed(keys, t));
	const over = texts?.find(([a, b]) => t >= a && t < b);
	if (over) return (
		<div style={{position: 'absolute', left: 48, top: 36, fontFamily: FONT, color: '#fff4dc', background: 'linear-gradient(90deg, rgba(20,12,6,0.82), rgba(20,12,6,0.0))',
			padding: '10px 60px 12px 20px', borderLeft: '6px solid #6ac0ff', fontSize: 48, fontWeight: 900, lineHeight: 1.2, whiteSpace: 'nowrap'}}>{over[2]}</div>
	);
	return (
		<div style={{position: 'absolute', left: 48, top: 36, fontFamily: FONT, color: '#fff4dc', display: 'flex', alignItems: 'baseline', gap: 10,
			background: 'linear-gradient(90deg, rgba(20,12,6,0.82), rgba(20,12,6,0.0))', padding: '10px 60px 12px 20px', borderLeft: '6px solid #c9a45a'}}>
			{lang === 'en' ? (<>
				{approx ? <span style={{fontSize: 30, fontWeight: 800, color: '#e8c98a'}}>c.</span> : null}
				<span style={{fontSize: 58, fontWeight: 900, fontVariantNumeric: 'tabular-nums', letterSpacing: 2, ...stroke(3)}}>{v}</span>
				<span style={{fontSize: 30, fontWeight: 800}}>BC</span>
			</>) : (<>
			{approx ? <span style={{fontSize: 30, fontWeight: 800, color: '#e8c98a'}}>约</span> : null}
			<span style={{fontSize: 30, fontWeight: 800}}>公元前</span>
			<span style={{fontSize: 58, fontWeight: 900, fontVariantNumeric: 'tabular-nums', letterSpacing: 2, ...stroke(3)}}>{v}</span>
			<span style={{fontSize: 30, fontWeight: 800}}>年</span>
			</>)}
		</div>
	);
};

export const ScaleBar: React.FC<{cam: Cam; lang?: string}> = ({cam, lang}) => {
	const kpp = kmPerPx(cam);
	const nice = [10, 20, 50, 100, 200, 300, 500, 1000];
	const km = nice.reduce((best, n) => (n / kpp <= 200 ? n : best), nice[0]);
	const px = km / kpp;
	return (
		<div style={{position: 'absolute', left: 56, top: 150, fontFamily: FONT, color: '#efe4cc', fontSize: 20, fontWeight: 700, ...stroke(4)}}>
			<div style={{width: px, height: 8, border: '2px solid #efe4cc', borderTop: 'none', boxShadow: '0 1px 3px #000'}} />
			<div style={{marginTop: 2}}>{km} {lang === 'en' ? 'km' : '公里'}</div>
		</div>
	);
};

export const Banners: React.FC<{t: number; banners: Banner[]}> = ({t, banners}) => (
	<>
		{banners.map((b, i) => {
			const v = window01(t, b.t0, b.t1, 0.5, 0.6);
			if (v <= 0) return null;
			return (
				<div key={i} style={{position: 'absolute', left: SW / 2, top: 64, transform: `translate(-50%, ${(1 - v) * -20}px)`, opacity: v, textAlign: 'center', fontFamily: FONT}}>
					<div style={{fontSize: 46, fontWeight: 900, color: '#fff2d0', letterSpacing: 8, padding: '6px 46px', whiteSpace: 'nowrap',
						background: 'linear-gradient(90deg, rgba(30,18,8,0), rgba(30,18,8,0.85) 18%, rgba(30,18,8,0.85) 82%, rgba(30,18,8,0))', borderTop: '2px solid #c9a45a', borderBottom: '2px solid #c9a45a'}}>{b.text}</div>
					{b.sub ? <div style={{fontSize: 26, fontWeight: 700, color: '#e8d3a8', marginTop: 8, ...stroke(5)}}>{b.sub}</div> : null}
				</div>
			);
		})}
	</>
);

export const Subtitles: React.FC<{t: number; subs: Sub[]; lang?: string}> = ({t, subs, lang}) => {
	const s = subs.find((x) => t >= x.start && t < x.end);
	if (!s) return null;
	if (lang === 'en') return (   // English: Latin faces, no CJK letter-spacing; quotations in serif italics with curly quotes
		<div style={{position: 'absolute', left: 60, right: 60, bottom: 62, textAlign: 'center', fontFamily: s.quote ? '"Noto Serif", serif' : '"Noto Sans", sans-serif'}}>
			<span style={{fontSize: s.quote ? 60 : 62, fontWeight: 900, fontStyle: s.quote ? 'italic' : 'normal', color: s.quote ? '#ffd98a' : '#ffffff',
				...stroke(12, s.quote ? 'rgba(20,8,0,0.95)' : 'rgba(0,0,0,0.95)'), textShadow: s.quote ? '0 0 18px rgba(255,170,60,0.45)' : '0 4px 10px rgba(0,0,0,0.6)'}}>{s.quote ? `“${s.text}”` : s.text}</span>
		</div>
	);
	if (s.quote) return (
		<div style={{position: 'absolute', left: 0, right: 0, bottom: 58, textAlign: 'center', fontFamily: '"Noto Serif CJK SC", "Noto Serif SC", serif'}}>
			<span style={{fontSize: 64, fontWeight: 900, color: '#ffd98a', letterSpacing: 3, ...stroke(12, 'rgba(20,8,0,0.95)'), textShadow: '0 0 18px rgba(255,170,60,0.45)'}}>「{s.text}」</span>
		</div>
	);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, bottom: 62, textAlign: 'center', fontFamily: FONT}}>
			<span style={{fontSize: 66, fontWeight: 900, color: '#ffffff', letterSpacing: 2, ...stroke(12, 'rgba(0,0,0,0.95)'),
				textShadow: '0 4px 10px rgba(0,0,0,0.6)'}}>{s.text}</span>
		</div>
	);
};

export const Caption: React.FC<{t: number; captions: [number, string][]}> = ({t, captions}) => {
	let c = '';
	for (const [ct, txt] of captions) if (t >= ct) c = txt;
	if (!c) return null;
	return <div style={{position: 'absolute', right: 26, bottom: 14, fontFamily: FONT, fontSize: 16, color: 'rgba(240,230,210,0.75)', ...stroke(3)}}>{c}</div>;
};
