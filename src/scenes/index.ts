import type { Scene } from '../film';
import { dimension } from './dimension';
import { enter } from './enter';
import { fold } from './fold';
import { figure } from './figure';
import { sheet } from './sheet';
import { title } from './title';

export const SCENES: Record<string, Scene> = { enter, title, dimension, fold, figure, sheet };
