// Registry: each episode folder exports its spec from timeline.ts
import {spec as ep01} from '../../episodes/ep01-bronze-collapse/timeline';
import {spec as p3} from '../../episodes/ep01-p3/timeline';
import {spec as p2} from '../../episodes/ep01-p2/timeline';
import {spec as p1} from '../../episodes/ep01-p1/timeline';
import {spec as p1en} from '../../episodes/ep01-p1-en/timeline';
import {spec as p2en} from '../../episodes/ep01-p2-en/timeline';
export const episodes = [ep01];
// re-arranged versions render at 1280x720 (layout is scaled from 1920x1080, map canvas at 2/3 resolution)
export const episodes720 = [p1, p2, p3, p1en, p2en];
