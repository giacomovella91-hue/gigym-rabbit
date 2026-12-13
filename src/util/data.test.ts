import { describe, expect, it } from 'vitest';
import { giornoLocale } from './data';

// I test girano con TZ=Europe/Rome (vedi vite.config.ts).
describe('giornoLocale', () => {
  it('dopo mezzanotte è già il giorno nuovo, anche se in UTC è ancora ieri', () => {
    const mezzanotteEMezza = new Date(2027, 0, 1, 0, 30);
    expect(mezzanotteEMezza.toISOString().slice(0, 10)).toBe('2026-12-31');
    expect(giornoLocale(mezzanotteEMezza)).toBe('2027-01-01');
  });

  it('a fine giornata resta il giorno stesso', () => {
    expect(giornoLocale(new Date(2027, 2, 28, 23, 59))).toBe('2027-03-28');
  });
});

describe('dataBreve', () => {
  it('formatta in italiano senza spostare il giorno', async () => {
    const { dataBreve } = await import('./data');
    expect(dataBreve('2027-03-28')).toBe('28 mar 2027');
    expect(dataBreve('2026-12-13')).toBe('13 dic 2026');
  });
});
