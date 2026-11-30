import type { Bundle } from './youtube-analytics-lib';
import { dates, records } from './youtube-report-history';
import { latestFiles, validateBulkReport } from './youtube-extra-metrics';

export function extraSummary(bundles: Bundle[], start: string, end: string) {
  const ordered = [...bundles].sort((a, b) => a.collectedAt.localeCompare(b.collectedAt));
  const available = ordered.filter(b => b.extra);
  const latest = available.at(-1)?.extra;
  const bulk = ['channel_reach_basic_a1', 'channel_end_screens_a2'].map(type => {
    const state = latest?.bulk.find(b => b.type === type);
    const files = latestFiles(available.flatMap(b => b.extra!.bulk.filter(m => m.type === type).flatMap(m => m.files)));
    const observed = new Set<string>();
    const rows = files.flatMap(file => {
      validateBulkReport(file.data, type);
      const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(file.startTime));
      if (day >= start && day <= end) observed.add(day);
      return records(file.data).filter(row => {
        const raw = String(row.date || '');
        const date = /^\d{8}$/.test(raw) ? `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6)}` : raw;
        return date >= start && date <= end;
      });
    });
    const missingDates = dates(start, end).filter(d => !observed.has(d));
    const numeric = (name: string) => rows.reduce((s, r) => s + Number(r[name] || 0), 0);
    const impressions = type === 'channel_reach_basic_a1' ? numeric('video_thumbnail_impressions') : numeric('end_screen_element_impressions');
    const clicks = type === 'channel_end_screens_a2' ? numeric('end_screen_element_clicks') : undefined;
    // Keep thumbnail CTR in Google's native units until live values verify the scale.
    const exposedRows = rows.filter(r => Number(r.video_thumbnail_impressions) > 0);
    const weightedCtr = type === 'channel_reach_basic_a1' && impressions > 0 && exposedRows.every(r => typeof r.video_thumbnail_impressions_ctr === 'number')
      ? exposedRows.reduce((s, r) => s + Number(r.video_thumbnail_impressions) * Number(r.video_thumbnail_impressions_ctr), 0) / impressions : null;
    return { type, reportTypeId: state?.reportTypeId, status: observed.size ? (missingDates.length ? 'partial' : 'available') : (state?.status === 'ok' ? 'no-coverage' : state?.status || 'not-collected'), availableDays: observed.size, missingDates,
      impressions: observed.size ? impressions : null, clicks: observed.size ? clicks : undefined,
      clickRate: clicks !== undefined && impressions > 0 ? clicks / impressions : null, thumbnailCtrAsReturned: weightedCtr };
  });
  const retention = new Map<string, NonNullable<Bundle['extra']>['retention'][number]>();
  for (const b of available) for (const r of b.extra!.retention) if (r.startDate >= start && r.endDate <= end) retention.set(`${r.video}/${r.startDate}/${r.endDate}`, r);
  return { bulk, retention: [...retention.values()].map(({ error, ...r }) => r), notes: latest?.notes || ['Additional metrics have not been collected for this archive.'] };
}
