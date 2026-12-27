import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {cameraAt, PW, PH, SW, SH, PERSP} from './lib/geo';
import type {EpisodeSpec} from './lib/types';
import {BaseCanvas} from './components/BaseCanvas';
import {Ground} from './components/Ground';
import {ArrowLabels, Banners, Caption, Cards, Labels, Markers, PolityLabels, ScaleBar, Subtitles, YearBox} from './components/Screen';
import {Avatars, Countdown, Illustrations, illusCover, Myths, Titles, Chapters} from './components/Extras';
import {Atmosphere, GradeDefs, Grain, Letterbox, Vignette} from './components/Cinema';

// q < 1 draws the map canvas at lower resolution (e.g. 0.667 for a 720p render) to save time
export const Episode: React.FC<{spec: EpisodeSpec; q?: number}> = ({spec, q = 1}) => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const t = frame / fps;
	const cam = cameraAt(spec.camera, t);
	const cover = illusCover(spec.illus, t);
	const mapOn = cover < 0.999;
	const k = width / SW;
	const cin = spec.cinema;   // composition may be 1280x720: the whole 1920x1080 layout is scaled
	return (
		<AbsoluteFill style={{background: '#0d1820', overflow: 'hidden'}}>
			<div style={{position: 'absolute', left: 0, top: 0, width: SW, height: SH, transform: `scale(${k})`, transformOrigin: '0 0'}}>
				{cin ? <GradeDefs sat={cin.sat} /> : null}
				<div style={{position: 'absolute', inset: 0}}>
				{mapOn ? (<div style={{position: 'absolute', inset: 0, filter: 'saturate(1.25) contrast(1.06) brightness(1.04)'}}>
					<div style={{position: 'absolute', left: (SW - PW) / 2, top: (SH - PH) / 2, width: PW, height: PH,
						transform: `perspective(${PERSP}px) rotateX(${cam.tilt}deg)`, transformOrigin: `${PW / 2}px ${PH / 2}px`}}>
						<BaseCanvas cam={cam} t={t} layers={spec.layers} polities={spec.polities} geo={spec.geo} q={q * k} />
						<Ground cam={cam} t={t} arrows={spec.arrows} />
					</div>
					<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 65%, rgba(0,0,0,0.25) 100%)'}} />
					<PolityLabels cam={cam} t={t} polities={spec.polities} />
					<Labels cam={cam} t={t} labels={spec.labels} />
					<ArrowLabels cam={cam} t={t} arrows={spec.arrows} />
					<Markers cam={cam} t={t} markers={spec.markers} />
					<Avatars cam={cam} t={t} avatars={spec.avatars} chat={spec.chat} />
					<Myths t={t} myths={spec.myths} />
					<Cards t={t} cards={spec.cards} />
					<ScaleBar cam={cam} lang={(spec as any).lang} />
				</div>) : null}
				<div style={{position: 'absolute', inset: 0, filter: cin ? 'url(#docgrade)' : undefined}}><Illustrations t={t} illus={spec.illus} /></div>
				{cin ? <Atmosphere t={t} atmos={cin.atmos as any} /> : null}
				</div>
				{cin ? <Vignette /> : null}
				{cin ? <Grain frame={frame} opacity={cin.grain ?? 0.07} /> : null}
				<Titles t={t} titles={spec.titles} cinematic={!!cin} lang={(spec as any).lang} />
				{cover < 0.5 && !(cin?.letterbox ?? []).some(([a, b]) => t > a - 0.5 && t < b + 0.5) ? <YearBox lang={(spec as any).lang} t={t} keys={spec.year.keys} approx={spec.year.approx} texts={spec.yearText} /> : null}
				<Countdown t={t} cd={spec.countdown} />
				<Banners t={t} banners={spec.banners} />
				<div style={{position: 'absolute', right: 40, top: 34, fontFamily: '"Noto Sans CJK SC", sans-serif', fontSize: 24, fontWeight: 800, color: 'rgba(255,240,210,0.85)',
					WebkitTextStroke: '4px rgba(0,0,0,0.8)', paintOrder: 'stroke fill', letterSpacing: 3}}>{spec.series}</div>
				{cin ? <Letterbox t={t} spans={cin.letterbox} /> : null}
				<Chapters t={t} chapters={(spec as any).chapters} />
				<Subtitles t={t} subs={spec.subs} lang={(spec as any).lang} />
				{mapOn && !cin ? <Caption t={t} captions={spec.captions} /> : null}
			</div>
		</AbsoluteFill>
	);
};
