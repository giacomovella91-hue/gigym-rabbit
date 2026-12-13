import { describe, expect, it } from 'vitest';
import { STATI, stato } from './stati';

describe('stati del coniglio', () => {
  it('sono 20, in ordine, con sprite e sagoma', () => {
    expect(STATI).toHaveLength(20);
    STATI.forEach((s, i) => {
      expect(s.livello).toBe(i + 1);
      expect(s.sprite).toBeTruthy();
      expect(s.sagoma).toBeTruthy();
      expect(s.nome.length).toBeGreaterThan(0);
    });
  });

  it('coprono la forma da 0 a 100 a passi di 5', () => {
    STATI.forEach((s, i) => expect(s.formaDa).toBe(i * 5));
    expect(STATI[19].formaA).toBe(100);
  });

  it('lo stato iniziale (forma 30) è il 7, Tè caldo', () => {
    expect(stato(7).chiave).toBe('te-caldo');
  });
});
