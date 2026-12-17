import { StatusBadgeTone } from '../ui/status-badge/status-badge';

/** Display bands of the risk score the API computes: 10 or more high, above 0 medium, 0 none. */
export function riskTone(score: number): StatusBadgeTone {
  if (score >= 10) {
    return 'alert';
  }
  return score > 0 ? 'warning' : 'success';
}

/** Score with its band in words, so the state never depends on color alone. */
export function riskLabel(score: number): string {
  if (score >= 10) {
    return `${score} · Alto`;
  }
  return score > 0 ? `${score} · Medio` : `${score} · Sin riesgo`;
}
