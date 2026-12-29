import { LoadCheck } from './fuel-load.model';
import { CHECK_GROUPS, checkBadgeLabel, checkBadgeTone } from './check-display';

function check(overrides: Partial<LoadCheck>): LoadCheck {
  return {
    id: 'k1',
    control: 'AmountCap',
    result: 'Passed',
    severity: null,
    reason: null,
    formula: null,
    values: [],
    reviewStatus: 'Open',
    reviewReason: null,
    reviewNote: null,
    reviewedAt: null,
    reviewedBy: null,
    reviewable: false,
    ...overrides,
  };
}

describe('check display', () => {
  it('groups each of the 14 controls exactly once', () => {
    const controls = CHECK_GROUPS.flatMap((group) => group.controls);
    expect(controls).toHaveLength(14);
    expect(new Set(controls).size).toBe(14);
  });

  it('labels the results with a symbol and the severity of an alert', () => {
    expect(checkBadgeLabel(check({}))).toBe('✓ Pasó');
    expect(checkBadgeLabel(check({ result: 'NotEvaluated' }))).toBe('– No evaluado');
    expect(checkBadgeLabel(check({ result: 'Alert', severity: 'Critical' }))).toBe(
      '! Alerta · Crítica',
    );
  });

  it('picks the tone by result and severity', () => {
    expect(checkBadgeTone(check({}))).toBe('success');
    expect(checkBadgeTone(check({ result: 'NotEvaluated' }))).toBe('info');
    expect(checkBadgeTone(check({ result: 'Alert', severity: 'Critical' }))).toBe('alert');
    expect(checkBadgeTone(check({ result: 'Alert', severity: 'Medium' }))).toBe('warning');
    expect(checkBadgeTone(check({ result: 'Alert', severity: 'Low' }))).toBe('info');
  });
});
