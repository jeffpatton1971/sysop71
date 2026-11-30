import test from 'node:test';
import assert from 'node:assert/strict';
import { collectExtra, latestFiles, parseBulkCsv, validateBulkReport } from '../../scripts/youtube-extra-metrics';
import { CHANNEL_ID, type Bundle, type GetJson } from '../../scripts/youtube-analytics-lib';
import { extraSummary } from '../../scripts/youtube-extra-summary';
import { publicSummary, validatePublicHtml } from '../../scripts/export-youtube-reports';
import { buildHistory, type DayRecord } from '../../scripts/youtube-report-history';
const bundle = (): Bundle => ({ version: 1, channelId: CHANNEL_ID, requestId: 'a'.repeat(32), startDate: '2026-09-01', endDate: '2026-11-28', collectedAt: '2026-11-29T00:00:00Z', timezone: 'America/Los_Angeles', complete: true, reports: [], videos: [], notes: [] });
test('public HTML permits HTTPS citations but rejects local paths and credential fields', () => {
  validatePublicHtml('<a href="https://developers.google.com/youtube">Source</a>');
  assert.throws(() => validatePublicHtml('<a href="C:/private/report.json">Source</a>'));
  assert.throws(() => validatePublicHtml('access_token=secret'));
});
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
test('bulk reports reject missing metrics and blank counts rather than reporting zeros', () => {
  assert.throws(() => validateBulkReport(parseBulkCsv('date,channel_id,video_id\n'), 'channel_reach_basic_a1'), /missing required/);
  const header = 'date,channel_id,video_id,end_screen_element_impressions,end_screen_element_clicks\n';
  assert.throws(() => validateBulkReport(parseBulkCsv(header + `20261122,${CHANNEL_ID},v1,,0\n`), 'channel_end_screens_a2'), /missing or invalid count/);
  validateBulkReport(parseBulkCsv(header + `20261122,${CHANNEL_ID},v1,0,0\n`), 'channel_end_screens_a2');
  validateBulkReport(parseBulkCsv(header), 'channel_end_screens_a2');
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
test('end screens select the documented version actually offered to the channel', async () => {
  const created: string[] = [];
  const get: GetJson = async <T>(endpoint: string) => (endpoint.endsWith('reportTypes') ? { reportTypes: [{ id: 'channel_end_screens_a1' }] } : {}) as T;
  const extra = await collectExtra(bundle(), get, async <T>(_endpoint: string, body: Record<string, string>) => {
    created.push(body.reportTypeId); return { id: 'end-job' } as T;
  }, async () => '');
  assert.deepEqual(created, ['channel_end_screens_a1']);
  assert.equal(extra.bulk[1].type, 'channel_end_screens_a2');
  assert.equal(extra.bulk[1].reportTypeId, 'channel_end_screens_a1');
  assert.equal(extra.bulk[1].status, 'pending');
});
test('new jobs are created once per supported type and reject another channel in downloaded files', async () => {
  const created: string[] = [];
  const get: GetJson = async <T>(endpoint: string) => (endpoint.endsWith('reportTypes')
    ? { reportTypes: [{ id: 'channel_reach_basic_a1' }, { id: 'channel_end_screens_a2' }] }
    : endpoint.endsWith('/jobs') ? { jobs: [] }
    : { reports: [{ id: 'file', startTime: '2026-11-22T08:00:00Z', endTime: '2026-11-23T08:00:00Z', createTime: '2026-11-24T00:00:00Z', downloadUrl: 'https://youtubereporting.googleapis.com/download' }] }) as T;
  const extra = await collectExtra(bundle(), get, async <T>(_endpoint: string, body: Record<string, string>) => {
    created.push(body.reportTypeId); return { id: body.reportTypeId } as T;
  }, async () => 'date,channel_id,video_thumbnail_impressions\n20261122,another-channel,12\n');
  assert.deepEqual(created, ['channel_reach_basic_a1', 'channel_end_screens_a2']);
  assert.ok(extra.bulk.every(m => m.status === 'error' && m.error === 'Bulk report channel mismatch.' && m.files.length === 0));
});
test('disabled Reporting API retains a useful failure without discarding core analytics', async () => {
  const b = bundle();
  const get: GetJson = async () => { throw new Error('HTTP 403: API disabled'); };
  const extra = await collectExtra(b, get, async <T>() => ({} as T), async () => '');
  assert.equal(b.complete, true);
  assert.ok(extra.bulk.every(m => m.status === 'error' && m.error?.includes('403')));
});
test('valid bulk download selects the latest revision and preserves its observed counts', async () => {
  const downloaded: string[] = [];
  const interval = { startTime: '2026-11-22T08:00:00Z', endTime: '2026-11-23T08:00:00Z' };
  const get: GetJson = async <T>(endpoint: string) => (endpoint.endsWith('reportTypes')
    ? { reportTypes: [{ id: 'channel_reach_basic_a1' }] }
    : endpoint.endsWith('/jobs') ? { jobs: [{ id: 'reach', reportTypeId: 'channel_reach_basic_a1' }] }
    : { reports: [{ ...interval, id: 'old', createTime: '2026-11-23T08:00:00Z', downloadUrl: 'old' }, { ...interval, id: 'revised', createTime: '2026-11-24T08:00:00Z', downloadUrl: 'revised' }] }) as T;
  const extra = await collectExtra(bundle(), get, async <T>() => { throw new Error('Existing job should be reused'); }, async url => {
    downloaded.push(url);
    return `date,channel_id,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr\n20261122,${CHANNEL_ID},v1,120,0.05\n`;
  });
  assert.deepEqual(downloaded, ['revised']);
  assert.equal(extra.bulk[0].status, 'ok');
  assert.equal(extra.bulk[0].files[0].data.rows![0][3], 120);
});

test('reach summaries replace revisions, retain missing days and weight native CTR values', () => {
  const b = bundle();
  const data = parseBulkCsv(`date,channel_id,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr\n20261122,${CHANNEL_ID},v1,100,0.1\n20261122,${CHANNEL_ID},v2,900,0.02\n`);
  b.extra = { notes: [], retention: [], bulk: [{ type: 'channel_reach_basic_a1', status: 'ok', files: [{ id: 'a', startTime: '2026-11-22T08:00:00Z', endTime: '2026-11-23T08:00:00Z', createTime: '2026-11-24T00:00:00Z', data }] }] };
  const result = extraSummary([b, b], '2026-11-22', '2026-11-23').bulk[0];
  assert.equal(result.impressions, 1000);
  assert.equal(result.thumbnailCtrAsReturned, 0.028);
  assert.deepEqual(result.missingDates, ['2026-11-23']);
  assert.equal(result.status, 'partial');
  b.extra.bulk[0].files[0].data.rows!.push(['20261122', CHANNEL_ID, 'v3', 0, '']);
  assert.equal(extraSummary([b], '2026-11-22', '2026-11-23').bulk[0].thumbnailCtrAsReturned, 0.028);
  b.extra.bulk[0].files[0].data.rows!.push(['20261122', CHANNEL_ID, 'v4', 1, '']);
  assert.equal(extraSummary([b], '2026-11-22', '2026-11-23').bulk[0].thumbnailCtrAsReturned, null);
});

test('public report export omits raw daily records, source identifiers and arbitrary channel fields', () => {
  const day: DayRecord = { day: '2026-09-01', source: 'private-request', collectedAt: 'now', channel: { views: 2, access_token: 'do-not-copy' }, formats: [], videos: [], traffic: [], devices: [] };
  const p = buildHistory([day], '2026-09-06').weekly[0];
  const exported = JSON.stringify(publicSummary({ ...p, generatedAt: 'now', asOf: '2026-09-06' }));
  assert.ok(!exported.includes('private-request'));
  assert.ok(!exported.includes('access_token'));
  assert.ok(!exported.includes('do-not-copy'));
});
