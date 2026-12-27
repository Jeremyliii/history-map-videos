import React from 'react';
import {Composition} from 'remotion';
import {Episode} from './Episode';
import {episodes, episodes720} from './episodes';

// One composition per episode; render with --public-dir ../episodes/<id>/public
export const Root: React.FC = () => (
	<>
		{episodes.map((spec) => (
			<Composition key={spec.id} id={spec.id} component={Episode as any} durationInFrames={Math.ceil(spec.duration * spec.fps)} fps={spec.fps}
				width={1920} height={1080} defaultProps={{spec}} />
		))}
		{episodes720.map((spec) => (
			<Composition key={spec.id} id={spec.id} component={Episode as any} durationInFrames={Math.ceil(spec.duration * spec.fps)} fps={spec.fps}
				width={1280} height={720} defaultProps={{spec}} />
		))}
	</>
);
