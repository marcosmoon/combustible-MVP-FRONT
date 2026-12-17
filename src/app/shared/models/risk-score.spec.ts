import { riskLabel, riskTone } from './risk-score';

describe('risk score bands', () => {
  it.each([
    [14, 'alert', '14 · Alto'],
    [10, 'alert', '10 · Alto'],
    [4, 'warning', '4 · Medio'],
    [0, 'success', '0 · Sin riesgo'],
  ])('maps %i', (score, tone, label) => {
    expect(riskTone(score)).toBe(tone);
    expect(riskLabel(score)).toBe(label);
  });
});
