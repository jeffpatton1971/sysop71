import { CHANNEL_ID, fetchReport, type Bundle, type GetJson, type Report } from './youtube-analytics-lib';
export interface BulkFile { id: string; startTime: string; endTime: string; createTime: string; data: Report }
export interface BulkMetric { type: string; reportTypeId?: string; status: 'ok' | 'pending' | 'unavailable' | 'error'; jobId?: string; error?: string; files: BulkFile[] }
export interface RetentionMetric { video: string; startDate: string; endDate: string; status: 'ok' | 'empty' | 'error'; data?: Report; error?: string }
export interface ExtraMetrics { bulk: BulkMetric[]; retention: RetentionMetric[]; notes: string[]; reportTypes?: { id: string; deprecateTime?: string }[] }
export type PostJson = <T>(endpoint: string, body: Record<string, string>) => Promise<T>;
export type Download = (url: string) => Promise<string>;
const API = 'https://youtubereporting.googleapis.com/v1';
const TYPES = ['channel_reach_basic_a1', 'channel_end_screens_a2'];
export function parseBulkCsv(text: string): Report {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
    else if (!quoted && c === ',') { row.push(cell); cell = ''; }
    else if (!quoted && (c === '\n' || c === '\r')) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); if (row.some(v => v !== '')) rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (quoted) throw new Error('Unclosed CSV quote.');
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const names = rows.shift()?.map(v => v.replace(/^\uFEFF/, ''));
  if (!names?.length || new Set(names).size !== names.length) throw new Error('Invalid bulk CSV columns.');
  const numeric = new Set(['video_thumbnail_impressions', 'video_thumbnail_impressions_ctr', 'end_screen_element_impressions', 'end_screen_element_clicks', 'end_screen_element_click_rate']);
  return { columnHeaders: names.map(name => ({ name, dataType: numeric.has(name) ? 'FLOAT' : 'STRING' })), rows: rows.map(r => {
    if (r.length !== names.length) throw new Error('Invalid bulk CSV row width.');
    return r.map((v, i) => {
      if (!numeric.has(names[i]) || v === '') return v;
      const n = Number(v); if (!Number.isFinite(n)) throw new Error('Invalid bulk CSV number.'); return n;
    });
  }) };
}
export function validateBulkReport(data: Report, type: string): void {
  const names = data.columnHeaders.map(h => h.name);
  const counts = type === 'channel_reach_basic_a1'
    ? ['video_thumbnail_impressions'] : ['end_screen_element_impressions', 'end_screen_element_clicks'];
  const required = ['date', 'channel_id', 'video_id', ...counts,
    ...(type === 'channel_reach_basic_a1' ? ['video_thumbnail_impressions_ctr'] : [])];
  if (required.some(name => !names.includes(name))) throw new Error('Bulk report is missing required metric or dimension columns.');
  for (const row of data.rows || []) {
    for (const name of counts) {
      const value = row[names.indexOf(name)];
      if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new Error('Bulk report has a missing or invalid count.');
    }
    const date = String(row[names.indexOf('date')]);
    const iso = /^\d{8}$/.test(date) ? `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}` : date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !Number.isFinite(Date.parse(iso)) || new Date(iso).toISOString().slice(0, 10) !== iso) throw new Error('Bulk report has an invalid reporting date.');
  }
}
async function list<T>(get: GetJson, endpoint: string, property: string): Promise<T[]> {
  const values: T[] = [], seen = new Set<string>(); let token = '';
  do {
    const page = await get<Record<string, unknown>>(endpoint, { pageSize: '100', ...(token ? { pageToken: token } : {}) });
    const batch = page[property]; if (batch !== undefined && !Array.isArray(batch)) throw new Error('Invalid Reporting API list.');
    values.push(...(batch || []) as T[]);
    token = String(page.nextPageToken || '');
    if (token && (seen.has(token) || seen.size >= 100)) throw new Error('Reporting API pagination limit.');
    seen.add(token);
  } while (token);
  return values;
}
export function latestFiles<T extends { startTime: string; endTime: string; createTime: string }>(files: T[]): T[] {
  const latest = new Map<string, T>();
  for (const file of files) {
    const key = `${file.startTime}/${file.endTime}`;
    if (!latest.has(key) || latest.get(key)!.createTime < file.createTime) latest.set(key, file);
  }
  return [...latest.values()];
}
export async function collectExtra(bundle: Bundle, get: GetJson, post: PostJson, download: Download): Promise<ExtraMetrics> {
  const result: ExtraMetrics = { bulk: [], retention: [], notes: [
    'Bulk reach and end-screen reports are generated asynchronously; pending or unavailable is not zero.',
    'A new Reporting API job normally supplies only about 30 days of prior history. September cannot be assumed recoverable through a newly created job.',
    'Retention samples cover the ten most-engaged full-length videos in the final seven requested days. Curves are not averaged across videos or time windows.',
    'CTR values are preserved exactly as reported. Aggregate CTR must be weighted by impressions, never averaged across rows.',
  ] };
  try {
    const types = await list<{ id: string; deprecateTime?: string }>(get, `${API}/reportTypes`, 'reportTypes');
    result.reportTypes = types.map(({ id, deprecateTime }) => ({ id, deprecateTime }));
    const jobs = await list<{ id: string; reportTypeId: string; expireTime?: string }>(get, `${API}/jobs`, 'jobs');
    for (const type of TYPES) {
      const metric: BulkMetric = { type, status: 'pending', files: [] }; result.bulk.push(metric);
      try {
        // Both end-screen versions are documented; only select one actually offered
        // by this channel's catalogue. Keep the family key stable for archive merging.
        const candidates = type === 'channel_end_screens_a2' ? [type, 'channel_end_screens_a1'] : [type];
        const reportTypeId = candidates.find(id => types.some(t => t.id === id && !t.deprecateTime));
        if (!reportTypeId) { metric.status = 'unavailable'; continue; }
        metric.reportTypeId = reportTypeId;
        let job = jobs.find(j => j.reportTypeId === reportTypeId && (!j.expireTime || Date.parse(j.expireTime) > Date.now()));
        if (!job) job = await post(`${API}/jobs`, { reportTypeId, name: `Sysop71 growth ${reportTypeId}` });
        if (!job?.id) throw new Error('Reporting job did not return an ID.');
        metric.jobId = job.id;
        const files = await list<{ id: string; startTime: string; endTime: string; createTime: string; downloadUrl: string }>(get, `${API}/jobs/${encodeURIComponent(job.id)}/reports`, 'reports');
        // Include a two-day boundary buffer and filter actual Pacific dates after download.
        const start = Date.parse(bundle.startDate) - 86400000, end = Date.parse(bundle.endDate) + 2 * 86400000;
        for (const file of latestFiles(files).filter(f => Date.parse(f.startTime) < end && Date.parse(f.endTime) > start)) {
          const data = parseBulkCsv(await download(file.downloadUrl));
          const channelIndex = data.columnHeaders.findIndex(h => h.name === 'channel_id');
          if (channelIndex < 0 || data.rows?.some(row => row[channelIndex] && row[channelIndex] !== CHANNEL_ID)) throw new Error('Bulk report channel mismatch.');
          validateBulkReport(data, type);
          metric.files.push({ id: file.id, startTime: file.startTime, endTime: file.endTime, createTime: file.createTime, data });
        }
        if (metric.files.length) metric.status = 'ok';
      } catch (error) { metric.status = 'error'; metric.error = (error as Error).message; }
    }
  } catch (error) {
    for (const type of TYPES) result.bulk.push({ type, status: 'error', files: [], error: (error as Error).message });
  }
  const startDate = new Date(Math.max(Date.parse(bundle.startDate), Date.parse(bundle.endDate) - 6 * 86400000)).toISOString().slice(0, 10);
  const scores = new Map<string, number>();
  for (const r of bundle.reports.filter(r => r.name.startsWith('video-daily-') && r.status === 'ok')) {
    const columns = r.data!.columnHeaders.map(h => h.name);
    for (const row of r.data!.rows || []) if (String(row[columns.indexOf('day')]) >= startDate && row[columns.indexOf('creatorContentType')] === 'videoOnDemand') {
      const id = String(row[columns.indexOf('video')]);
      scores.set(id, (scores.get(id) || 0) + Number(row[columns.indexOf('engagedViews')]));
    }
  }
  for (const [video, score] of [...scores].sort((a, b) => b[1] - a[1]).slice(0, 10)) {
    if (!score) continue;
    const entry: RetentionMetric = { video, startDate, endDate: bundle.endDate, status: 'empty' }; result.retention.push(entry);
    try {
      entry.data = await fetchReport(get, { ids: `channel==${CHANNEL_ID}`, startDate, endDate: bundle.endDate, filters: `video==${video}`, dimensions: 'elapsedVideoTimeRatio', metrics: 'audienceWatchRatio,relativeRetentionPerformance' });
      if (entry.data.rows?.length) entry.status = 'ok';
    } catch (error) { entry.status = 'error'; entry.error = (error as Error).message; }
  }
  return result;
}
