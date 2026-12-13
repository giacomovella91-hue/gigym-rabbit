import { describe, expect, it } from 'vitest';
import { avanzamento } from './avanzamento';

describe('avanzamento verso la soglia', () => {
  it('dentro la fascia dello stato', () => {
    expect(avanzamento(30, 7)).toBe(0); // inizio dello stato 7
    expect(avanzamento(36, 7)).toBe(1); // soglia di salita
    expect(avanzamento(33, 7)).toBeCloseTo(0.5);
  });
  it('sotto la fascia (isteresi) resta a 0, allo stato 20 è pieno', () => {
    expect(avanzamento(27, 7)).toBe(0);
    expect(avanzamento(96, 20)).toBe(1);
  });
});
