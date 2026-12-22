import { spline } from '../core/math';

/** Half-width of the skirt at a height, measured from the character sheet (1 unit = 10 cm, feet at 0). */
export const skirtHalf = spline([[1.4, 4.68], [1.75, 4.62], [2.9, 4.42], [3.9, 4.22], [5.3, 3.8], [7, 2.98], [8.3, 2.25], [9.5, 1.55], [10.5, 0.98], [10.95, 0.8]]);
