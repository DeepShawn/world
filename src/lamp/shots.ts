import type { Shot } from './film';
import { act1 } from './act1';
import { act2 } from './act2';
export const SHOTS: readonly Shot[] = [...act1, ...act2];
