// Period emblems drawn from scratch (simplified motifs known from the period's own art; no modern logos):
//  hatti      double-headed eagle (Alaca Höyük / Yazılıkaya reliefs)
//  egypt      wedjat eye (Eye of Horus)
//  mycenae    Lion Gate relief: column between two lions on a triangle
//  assyria    winged sun disc
//  babylon    eight-pointed star of Shamash (Kassite kudurru stones)
//  alashiya   oxhide copper ingot (Cyprus' export)
//  ugarit     merchant ship
//  elam       stepped temple / ziggurat motif
//  seapeoples feathered headdress (Medinet Habu reliefs)
//  phoenicia  ship with purple sail
//  neohittite lion (Carchemish / Malatya orthostats)
import React from 'react';

const G = '#e9c56a', D = '#2a1c10';

const motifs: Record<string, React.ReactNode> = {
	hatti: (
		<g fill={G} stroke={D} strokeWidth={1.2} strokeLinejoin="round">
			<path d="M32 22 C29 22 27 25 27 28 L27 44 C27 48 30 51 32 54 C34 51 37 48 37 44 L37 28 C37 25 35 22 32 22Z" />
			<path d="M27 30 C20 26 13 24 8 26 C11 29 12 31 11 34 C15 33 19 34 22 37 C20 39 18 42 18 45 C22 43 25 42 27 42Z" />
			<path d="M37 30 C44 26 51 24 56 26 C53 29 52 31 53 34 C49 33 45 34 42 37 C44 39 46 42 46 45 C42 43 39 42 37 42Z" />
			<path d="M29 23 C27 19 24 17 21 18 L24 21 C25 22 27 23 29 23Z M35 23 C37 19 40 17 43 18 L40 21 C39 22 37 23 35 23Z" />
			<circle cx="22.5" cy="19.2" r="0.9" fill={D} /><circle cx="41.5" cy="19.2" r="0.9" fill={D} />
		</g>
	),
	egypt: (
		<g fill="none" stroke={G} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
			<path d="M12 30 C20 21 42 20 52 29 C42 37 22 37 12 30Z" />
			<circle cx="31" cy="29" r="5" fill={G} />
			<path d="M10 22 C22 15 42 15 54 21" />
			<path d="M28 36 L27 50 C27 54 23 54 22 51" />
			<path d="M36 35 C42 40 46 46 50 47" />
		</g>
	),
	mycenae: (
		<g fill={G} stroke={D} strokeWidth={1}>
			<path d="M32 10 L54 52 L10 52Z" opacity={0.35} />
			<path d="M29 24 L35 24 L34 50 L30 50Z" />
			<path d="M26 22 L38 22 L37 25 L27 25Z" />
			<path d="M28 50 C25 44 22 40 17 39 L15 50Z M36 50 C39 44 42 40 47 39 L49 50Z" />
			<circle cx="18" cy="35" r="3" /><circle cx="46" cy="35" r="3" />
		</g>
	),
	assyria: (
		<g fill={G} stroke={D} strokeWidth={1}>
			<circle cx="32" cy="30" r="7" />
			<path d="M24 29 C16 24 9 24 4 26 C9 28 10 30 9 32 C14 31 19 32 24 33Z" />
			<path d="M40 29 C48 24 55 24 60 26 C55 28 54 30 55 32 C50 31 45 32 40 33Z" />
			<path d="M29 37 L32 50 L35 37Z" />
		</g>
	),
	babylon: (
		<g fill={G} stroke={D} strokeWidth={1}>
			<path d="M32 8 L36 26 L54 22 L39 32 L54 42 L36 38 L32 56 L28 38 L10 42 L25 32 L10 22 L28 26Z" />
			<circle cx="32" cy="32" r="5" fill={D} /><circle cx="32" cy="32" r="3" fill={G} />
		</g>
	),
	alashiya: (
		<g fill="#c9783a" stroke={D} strokeWidth={1.4}>
			<path d="M12 20 C16 24 20 25 24 24 L40 24 C44 25 48 24 52 20 C50 28 50 36 52 44 C48 40 44 39 40 40 L24 40 C20 39 16 40 12 44 C14 36 14 28 12 20Z" />
			<path d="M20 30 L44 30 M20 34 L44 34" stroke="#8a4a20" strokeWidth={1} />
		</g>
	),
	ugarit: (
		<g fill={G} stroke={D} strokeWidth={1.2} strokeLinejoin="round">
			<path d="M8 40 L56 40 C52 48 44 50 32 50 C20 50 12 48 8 40Z" />
			<path d="M31 14 L33 14 L33 40 L31 40Z" />
			<path d="M33 16 C42 20 46 28 46 36 L33 36Z" fill="#f4e6c0" />
		</g>
	),
	elam: (
		<g fill={G} stroke={D} strokeWidth={1}>
			<path d="M12 50 L52 50 L52 44 L46 44 L46 36 L40 36 L40 28 L24 28 L24 36 L18 36 L18 44 L12 44Z" />
			<path d="M28 28 L28 20 L36 20 L36 28Z" />
		</g>
	),
	seapeoples: (
		<g stroke={D} strokeWidth={1}>
			{Array.from({length: 9}).map((_, i) => (
				<path key={i} d={`M${16 + i * 4} 40 C${15 + i * 4} 30 ${14 + i * 4} 22 ${16 + i * 4} 12 C${18 + i * 4} 22 ${18 + i * 4} 30 ${18 + i * 4} 40Z`} fill={G} />
			))}
			<path d="M13 40 L51 40 L51 47 L13 47Z" fill="#c9783a" />
			<circle cx="22" cy="43.5" r="1.6" fill={G} /><circle cx="32" cy="43.5" r="1.6" fill={G} /><circle cx="42" cy="43.5" r="1.6" fill={G} />
		</g>
	),
	phoenicia: (
		<g stroke={D} strokeWidth={1.2} strokeLinejoin="round">
			<path d="M6 40 L58 40 C54 48 44 50 32 50 C20 50 10 48 6 40Z M54 40 C58 34 58 30 56 26" fill={G} />
			<path d="M31 12 L33 12 L33 40 L31 40Z" fill={G} />
			<path d="M18 16 L46 16 L44 34 L20 34Z" fill="#8a2a7a" />
		</g>
	),
	neohittite: (
		<g fill={G} stroke={D} strokeWidth={1}>
			<path d="M10 44 C10 36 16 30 24 30 L40 30 C44 24 50 22 54 24 C56 28 54 34 50 36 L50 48 L45 48 L44 40 L30 40 L28 48 L23 48 L22 40 C18 40 16 42 16 48 L11 48Z" />
			<circle cx="51" cy="27" r="1.2" fill={D} />
		</g>
	),
};

export const Emblem: React.FC<{id: string; size?: number; ring?: string}> = ({id, size = 64, ring = '#e9c56a'}) => (
	<svg width={size} height={size} viewBox="0 0 64 64" style={{display: 'block', filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.6))'}}>
		<defs>
			<radialGradient id={`bg-${id}`} cx="40%" cy="35%" r="70%">
				<stop offset="0%" stopColor="#5a3a24" /><stop offset="100%" stopColor="#24160c" />
			</radialGradient>
		</defs>
		<circle cx="32" cy="32" r="30" fill={`url(#bg-${id})`} stroke={ring} strokeWidth="2.5" />
		<circle cx="32" cy="32" r="26.5" fill="none" stroke={ring} strokeOpacity="0.45" strokeWidth="1" />
		<g transform="translate(6.4 6.4) scale(0.8)">{motifs[id] ?? null}</g>
	</svg>
);
