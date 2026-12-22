import type { Scene } from '../film';
import { fold } from './fold';
import { figure } from './figure';
import { sheet } from './sheet';

export const SCENES: Record<string, Scene> = { fold, figure, sheet };
