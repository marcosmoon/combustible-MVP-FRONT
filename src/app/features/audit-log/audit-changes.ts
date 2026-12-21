export interface AuditChangeRow {
  field: string;
  before: string;
  after: string;
}

/** `rows` when both sides are JSON objects; otherwise the raw texts so nothing is lost. */
export interface AuditChanges {
  rows: AuditChangeRow[];
  rawBefore: string | null;
  rawAfter: string | null;
}

const MISSING = '—';
const EMPTY = 'vacío';

type ParsedSide = Record<string, unknown> | 'invalid';

function parseSide(text: string | null): ParsedSide {
  if (text === null || text.trim() === '') {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : 'invalid';
  } catch {
    return 'invalid';
  }
}

function show(value: unknown): string {
  if (value === null) {
    return EMPTY;
  }
  return typeof value === 'string' ? value : JSON.stringify(value);
}

/** Defensive: builds the field / before / after table from the two JSON texts of an entry. */
export function buildChanges(before: string | null, after: string | null): AuditChanges {
  const parsedBefore = parseSide(before);
  const parsedAfter = parseSide(after);
  if (parsedBefore === 'invalid' || parsedAfter === 'invalid') {
    return { rows: [], rawBefore: before, rawAfter: after };
  }
  const fields = [...new Set([...Object.keys(parsedBefore), ...Object.keys(parsedAfter)])];
  const rows = fields.map((field) => ({
    field,
    before: field in parsedBefore ? show(parsedBefore[field]) : MISSING,
    after: field in parsedAfter ? show(parsedAfter[field]) : MISSING,
  }));
  return { rows, rawBefore: null, rawAfter: null };
}
