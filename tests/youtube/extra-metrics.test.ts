import test from 'node:test';
import assert from 'node:assert/strict';
import { collectExtra, latestFiles, parseBulkCsv } from '../../scripts/youtube-extra-metrics';
import { CHANNEL_ID, type Bundle, type GetJson } from '../../scripts/youtube-analytics-lib';
const bundle = (): Bundle => ({ version: 1, channelId: CHANNEL_ID, requestId: 'a'.repeat(32), startDate: '2026-09-01', endDate: '2026-11-28', collectedAt: '2026-11-29T00:00:00Z', timezone: 'America/Los_Angeles', complete: true, reports: [], videos: [], notes: [] });
test('bulk CSV preserves identifiers, quoted cells and unknowns while parsing metrics', () => {
  const r = parseBulkCsv('date,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr\r\n20261122,"ab,""cd",20,0.05\r\n20261123,,0,\r\n');
  assert.deepEqual(r.rows, [['20261122', 'ab,"cd', 20, 0.05], ['20261123', '', 0, '']]);
  assert.throws(() => parseBulkCsv('a,b\n"unclosed'), /quote/);
  assert.throws(() => parseBulkCsv('a,b\nx,y,z'), /width/);
});
test('bulk revisions replace the same reporting interval instead of adding to it', () => {
  const a = { startTime: '2026-11-01', endTime: '2026-11-02', createTime: '2026-11-03', id: 'old' };
  assert.deepEqual(latestFiles([a, { ...a, createTime: '2026-11-04', id: 'new' }]).map(f => f.id), ['new']);
});
test('existing bulk jobs are reused and generation delays are explicitly pending', async () => {
  const get: GetJson = async <T>(endpoint: string) => (endpoint.endsWith('reportTypes') ? { reportTypes: [{ id: 'channel_reach_basic_a1' }, { id: 'channel_end_screens_a2' }] } : endpoint.endsWith('/jobs') ? { jobs: [{ id: 'reach', reportTypeId: 'channel_reach_basic_a1' }, { id: 'end', reportTypeId: 'channel_end_screens_a2' }] } : { reports: [] }) as T;
  let writes = 0;
  const extra = await collectExtra(bundle(), get, async <T>() => { writes++; return {} as T; }, async () => '');
  assert.equal(writes, 0);
  assert.deepEqual(extra.bulk.map(m => m.status), ['pending', 'pending']);
});
test('a missing report type does not create a job or manufacture zero metrics', async () => {
  const get: GetJson = async <T>() => ({}) as T;
  const extra = await collectExtra(bundle(), get, async <T>() => { throw new Error('Unexpected job creation'); }, async () => '');
  assert.deepEqual(extra.bulk.map(m => m.status), ['unavailable', 'unavailable']);
});
test('disabled Reporting API retains a useful failure without discarding core analytics', async () => {
  const b = bundle();
  const get: GetJson = async () => { throw new Error('HTTP 403: API disabled'); };
  const extra = await collectExtra(b, get, async <T>() => ({} as T), async () => '');
  assert.equal(b.complete, true);
  assert.ok(extra.bulk.every(m => m.status === 'error' && m.error?.includes('403')));
});
