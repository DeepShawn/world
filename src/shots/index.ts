import type { Shot } from '../film';
import { CH01 } from './ch01';
import { CH02 } from './ch02';
import { CH03 } from './ch03';
import { CH04 } from './ch04';
import { CH05 } from './ch05';
import { CH06 } from './ch06';
import { CH07 } from './ch07';
import { CH08 } from './ch08';
import { CH09 } from './ch09';
import { CH10 } from './ch10';
/** Every shot of the film, in order of its number. */
export const SHOTS: readonly Shot[] = [...CH01, ...CH02, ...CH03, ...CH04, ...CH05, ...CH06, ...CH07, ...CH08, ...CH09, ...CH10];
