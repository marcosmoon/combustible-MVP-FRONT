import { buildChanges } from './audit-changes';

describe('buildChanges', () => {
  it('builds one row per changed field with before and after', () => {
    const changes = buildChanges(
      '{"plate":"AAA-111","active":true}',
      '{"plate":"BBB-222","active":false}',
    );

    expect(changes.rows).toEqual([
      { field: 'plate', before: 'AAA-111', after: 'BBB-222' },
      { field: 'active', before: 'true', after: 'false' },
    ]);
    expect(changes.rawBefore).toBeNull();
  });

  it('marks a field present on one side only', () => {
    const changes = buildChanges(null, '{"name":"Ana","note":null}');

    expect(changes.rows).toEqual([
      { field: 'name', before: '—', after: 'Ana' },
      { field: 'note', before: '—', after: 'vacío' },
    ]);
  });

  it('returns the raw texts when a side is not valid JSON', () => {
    const changes = buildChanges('not json', '{"a":1}');

    expect(changes).toEqual({ rows: [], rawBefore: 'not json', rawAfter: '{"a":1}' });
  });

  it('returns the raw texts when a side is JSON but not an object', () => {
    expect(buildChanges('[1,2]', null).rawBefore).toBe('[1,2]');
    expect(buildChanges('"text"', null).rows).toEqual([]);
  });

  it('has no rows nor raw text when both sides are empty', () => {
    expect(buildChanges(null, '')).toEqual({ rows: [], rawBefore: null, rawAfter: null });
  });
});
