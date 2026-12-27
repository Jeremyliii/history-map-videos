// Things painted on the ground plane (they tilt with the map): movement arrows that grow along a curved path,
// sea routes (dashed), trade routes with moving cargo dots.
import React from 'react';
import {Cam, PW, PH, toPlane} from '../lib/geo';
import type {Arrow} from '../lib/types';

// Catmull-Rom through the points, sampled densely; returns points + cumulative length
export const spline = (pts: [number, number][], tension = 0.5, per = 24) => {
	if (pts.length < 2) return {p: pts, len: [0], L: 0};
	const out: [number, number][] = [];
	const P = [pts[0], ...pts, pts[pts.length - 1]];
	for (let i = 1; i < P.length - 2; i++) {
		const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
		for (let k = 0; k < per; k++) {
			const s = k / per, s2 = s * s, s3 = s2 * s;
			const m1 = [(p2[0] - p0[0]) * tension, (p2[1] - p0[1]) * tension];
			const m2 = [(p3[0] - p1[0]) * tension, (p3[1] - p1[1]) * tension];
			const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
			out.push([h00 * p1[0] + h10 * m1[0] + h01 * p2[0] + h11 * m2[0], h00 * p1[1] + h10 * m1[1] + h01 * p2[1] + h11 * m2[1]]);
		}
	}
	out.push(pts[pts.length - 1]);
	const len = [0];
	for (let i = 1; i < out.length; i++) len.push(len[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
	return {p: out, len, L: len[len.length - 1]};
};

export const pointAt = (sp: ReturnType<typeof spline>, d: number): [number, number, number] => {
	const {p, len} = sp;
	let i = 1;
	while (i < len.length - 1 && len[i] < d) i++;
	const f = len[i] === len[i - 1] ? 0 : (d - len[i - 1]) / (len[i] - len[i - 1]);
	const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * Math.max(0, Math.min(1, f));
	const y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * Math.max(0, Math.min(1, f));
	return [x, y, Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0])];
};

const easeOut = (x: number) => 1 - Math.pow(1 - x, 2.2);

export const ArrowShape: React.FC<{a: Arrow; cam: Cam; t: number}> = ({a, cam, t}) => {
	if (t < a.t0 || t > a.tEnd + 0.6) return null;
	const prog = easeOut(Math.max(0, Math.min(1, (t - a.t0) / Math.max(0.01, a.t1 - a.t0))));
	const fade = t > a.tEnd ? Math.max(0, 1 - (t - a.tEnd) / 0.6) : 1;
	const sp = spline(a.path.map(([lo, la]) => toPlane(cam, lo, la)), a.tension ?? 0.5);
	const w = a.width ?? 14;
	const cut = a.cutAt !== undefined && t >= a.cutAt;
	const col = cut ? '#7d2a20' : a.color;
	const head = a.head !== false;
	const headLen = head ? w * 2.4 : 0;
	const dEnd = prog * sp.L;
	const bodyEnd = Math.max(0, dEnd - headLen * 0.6);
	const pts: [number, number][] = [];
	for (let i = 0; i < sp.p.length && sp.len[i] <= bodyEnd; i++) pts.push(sp.p[i]);
	const [bx, by] = pointAt(sp, bodyEnd);
	pts.push([bx, by]);
	const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('');
	const [hx, hy, ang] = pointAt(sp, dEnd);
	const ca = Math.cos(ang), sa = Math.sin(ang);
	const hw = w * 1.45;
	const tri = `M${hx},${hy} L${hx - ca * headLen - sa * hw},${hy - sa * headLen + ca * hw} L${hx - ca * headLen * 0.72},${hy - sa * headLen * 0.72} L${hx - ca * headLen + sa * hw},${hy - sa * headLen - ca * hw} Z`;
	const dash = a.dashed || cut ? `${w * 1.6} ${w * 1.1}` : undefined;
	const flows: React.ReactNode[] = [];
	if (a.flow && prog >= 1 && !cut) {
		const n = Math.max(2, Math.round(sp.L / 160));
		for (let k = 0; k < n; k++) {
			const s = (((t - a.t1) * a.flow * 120) / sp.L + k / n) % 1;
			const [fx, fy] = pointAt(sp, s * sp.L);
			flows.push(<circle key={k} cx={fx} cy={fy} r={a.flowR ?? w * 0.75} fill="#fff6d0" stroke="#3a2a10" strokeWidth={1.5} />);
		}
	}
	return (
		<g opacity={fade * (cut ? 0.8 : 1)}>
			{a.glow && !cut ? <path d={d} fill="none" stroke={a.color} strokeOpacity={0.25} strokeWidth={w * 3} strokeLinecap="round" strokeLinejoin="round" /> : null}
			<path d={d} fill="none" stroke="#1a1410" strokeOpacity={0.75} strokeWidth={w + 5} strokeLinecap={dash ? 'butt' : 'round'} strokeLinejoin="round" strokeDasharray={dash} />
			<path d={d} fill="none" stroke={col} strokeWidth={w} strokeLinecap={dash ? 'butt' : 'round'} strokeLinejoin="round" strokeDasharray={dash} />
			{a.dot && prog > 0.0 ? (<>
				<circle cx={hx} cy={hy} r={w * 3.2} fill="#fff2b0" opacity={0.25} />
				<circle cx={hx} cy={hy} r={w * 1.9} fill="#fff6cf" opacity={0.55} />
				<circle cx={hx} cy={hy} r={w * 1.1} fill="#ffffff" stroke="#6a5a2a" strokeWidth={2} />
			</>) : null}
			{head && !a.dot && prog > 0.02 ? <path d={tri} fill={col} stroke="#1a1410" strokeOpacity={0.8} strokeWidth={3} strokeLinejoin="round" /> : null}
			{flows}
		</g>
	);
};

export const Ground: React.FC<{cam: Cam; t: number; arrows: Arrow[]}> = ({cam, t, arrows}) => (
	<svg width={PW} height={PH} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
		{arrows.map((a, i) => <ArrowShape key={i} a={a} cam={cam} t={t} />)}
	</svg>
);

// label position for an arrow (screen layer draws the text)
export const arrowLabelPoint = (a: Arrow, cam: Cam): [number, number] => {
	const sp = spline(a.path.map(([lo, la]) => toPlane(cam, lo, la)), a.tension ?? 0.5);
	const [x, y] = pointAt(sp, sp.L * (a.labelAt ?? 0.5));
	return [x, y];
};
