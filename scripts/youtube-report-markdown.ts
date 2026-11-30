import { dates, grouped, type Period } from './youtube-report-history';
import type { extraSummary } from './youtube-extra-summary';

export const markdownText = (value: unknown): string => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('\\', '\\\\').replaceAll('|', '&#124;').replace(/[\r\n]+/g, ' ')
  .replace(/([`*_[\]])/g, '\\$1');
const number = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 1 });
const formatName = (key: string) => ({ shorts: 'Shorts', videoOnDemand: 'Full-length / on-demand', liveStream: 'Livestreams', creatorContentTypeUnspecified: 'Unspecified' }[key] || key);
const trafficName = (key: string) => ({ YT_SEARCH: 'YouTube search', SUBSCRIBER: 'Home and subscription feeds', RELATED_VIDEO: 'Related videos', YT_CHANNEL: 'Channel pages', SHORTS_CONTENT_LINKS: 'Links in Shorts (SHORTS_CONTENT_LINKS)', NOTIFICATION: 'Notifications', EXT_URL: 'External websites', PLAYLIST: 'Playlists', NO_LINK_OTHER: 'Direct / other', YT_OTHER_PAGE: 'Other YouTube pages' }[key] || key);
export const markdownTable = (head: string[], rows: unknown[][]): string => [head, head.map(() => '---'), ...rows]
  .map(row => `| ${row.map(markdownText).join(' | ')} |`).join('\n');

export function renderMarkdown(report: Period, titles: Map<string, string>, generatedAt: string, extra: ReturnType<typeof extraSummary>): string {
  const m = report.metrics, prior = report.previous;
  const comparable = report.complete && !report.open && prior.complete && (report.kind === 'monthly' || report.days.length === 7);
  const trend = comparable ? `Views per day: ${number(m.views / report.days.length)} versus ${number(prior.metrics.views / prior.days)} in the preceding ${report.kind === 'weekly' ? 'week' : 'month'}. ${prior.metrics.views ? `Change: ${number(((m.views / report.days.length) / (prior.metrics.views / prior.days) - 1) * 100)}%.` : 'The preceding period had zero views; percentage growth is undefined.'}` : 'Both periods must be complete and comparable before reporting a growth percentage. This comparison does not yet meet that requirement.';
  const videos = grouped(report.days.flatMap(d => d.videos), 'video');
  const topVideos = Object.entries(videos).sort((a, b) => b[1].engagedViews - a[1].engagedViews).slice(0, 5);
  const episodes = grouped(report.days.flatMap(d => d.videos).filter(r => r.creatorContentType === 'videoOnDemand'), 'video');
  const topEpisodes = Object.entries(episodes).sort((a, b) => b[1].estimatedMinutesWatched - a[1].estimatedMinutesWatched).slice(0, 3);
  const traffic = grouped(report.days.flatMap(d => d.traffic).filter(r => r.creatorContentType === 'videoOnDemand'), 'insightTrafficSourceType');
  const shorts = report.formats.shorts?.views || 0, full = report.formats.videoOnDemand?.views || 0;
  const links = traffic.SHORTS_CONTENT_LINKS?.views || 0;
  const days = new Map(report.days.map(d => [d.day, d.channel]));
  const sections = [
    '[Report archive](../README.md)',
    `# Sysop71 Gaming ${report.kind} report`,
    `${report.start} through ${report.end} · scheduled ${report.due} at midnight Central`,
    `**${report.open ? 'Open week' : report.complete ? 'All daily channel rows available' : 'Provisional: delayed or missing data'}** · ${report.days.length} of ${dates(report.start, report.end).length} days observed.`,
    report.missingDates.length ? `Missing dates: ${report.missingDates.join(', ')}. Missing dates are not zero activity.` : '',
    `Reconstructed/updated ${generatedAt} from currently available API history. These are not snapshots originally captured on the historical scheduled date.`,
    '## Overview',
    markdownTable(['Metric', 'Observed period'], [['Views', number(m.views)], ['Engaged views', number(m.engagedViews)], ['Watch hours (sum of daily whole-minute rows)', number(m.estimatedMinutesWatched / 60)], ['Subscribers gained / lost', `${m.subscribersGained} / ${m.subscribersLost}`], ['Net subscribers', m.subscribersGained - m.subscribersLost]]),
    '## Daily views',
    `![Daily channel views; missing dates appear as gaps.](${report.kind}-${report.start}-views.png)`,
    markdownTable(['Date (Pacific)', 'Views', 'Engaged views', 'Watch minutes'], dates(report.start, report.end).map(day => {
      const row = days.get(day); return [day, row?.views ?? 'Missing', row?.engagedViews ?? 'Missing', row?.estimatedMinutesWatched ?? 'Missing'];
    })),
    '## Growth trend', trend,
    comparable ? markdownTable(['Metric', 'Current period', 'Prior period'], [['Views', m.views, prior.metrics.views], ['Engaged views', m.engagedViews, prior.metrics.engagedViews], ['Net subscribers', m.subscribersGained - m.subscribersLost, prior.metrics.subscribersGained - prior.metrics.subscribersLost]]) : '',
    '## Formats',
    markdownTable(['Format', 'Views', 'Engaged views', 'Subscribers gained'], Object.entries(report.formats).map(([name, v]) => [formatName(name), v.views, v.engagedViews, v.subscribersGained])),
    comparable ? '## Format growth' : '',
    comparable ? markdownTable(['Format', 'Current views/day', 'Prior views/day', 'Current engaged views', 'Prior engaged views'], [...new Set([...Object.keys(report.formats), ...Object.keys(prior.formats)])].map(name => [formatName(name), report.formats[name] ? number(report.formats[name].views / report.days.length) : 'No returned rows', prior.formats[name] ? number(prior.formats[name].views / prior.days) : 'No returned rows', report.formats[name]?.engagedViews ?? '—', prior.formats[name]?.engagedViews ?? '—'])) : '',
    '## Leading videos by engaged views',
    markdownTable(['Video', 'Views', 'Engaged views', 'Watch minutes (daily row sum)'], topVideos.map(([id, v]) => [titles.get(id) || id, v.views, v.engagedViews, v.estimatedMinutesWatched])),
    '## Leading full-length videos by watch minutes',
    markdownTable(['Video', 'Engaged views', 'Watch minutes (daily row sum)'], topEpisodes.map(([id, v]) => [titles.get(id) || id, v.engagedViews, v.estimatedMinutesWatched])),
    '## Full-length discovery',
    markdownTable(['Traffic source', 'Views', 'Engaged views'], Object.entries(traffic).sort((a, b) => b[1].views - a[1].views).map(([source, v]) => [trafficName(source), v.views, v.engagedViews])),
    report.weeklySegments ? '## Weekly contributions within this month' : '',
    report.weeklySegments ? markdownTable(['Dates within month', 'Observed days', 'Views', 'Engaged views'], report.weeklySegments.map(w => [`${w.start}–${w.end}`, w.observedDays, w.metrics.views, w.metrics.engagedViews])) : '',
    '## Additional metric coverage',
    markdownTable(['Report', 'Coverage', 'Days available', 'Impressions', 'Clicks'], extra.bulk.map(r => [r.type.includes('reach') ? 'Thumbnail reach / CTR' : 'End screens', r.status, r.availableDays, r.impressions ?? 'Unavailable', r.clicks ?? '—'])),
    `Retention curves: ${extra.retention.filter(r => r.status === 'ok').length} available for selected videos and explicitly dated windows in the report JSON. Missing, pending and unavailable data are not zero. Newly created bulk jobs do not provide unlimited historical coverage.`,
    '## Growth experiments to consider',
    `- ${shorts > 0 ? `Shorts recorded ${number(shorts)} views; the full-length traffic rows recorded ${number(links)} views under SHORTS_CONTENT_LINKS. Test a closely matched Short with its related episode link. Measure linked episode engaged views and watch time over four comparable weeks; Shorts reach alone is not proof of episode growth.` : 'No Shorts views were present in the returned format rows. If production time allows, test one episode-linked Short per week for four weeks. Track Shorts reach separately from full-length engaged views and linked traffic.'}\n- Full-length videos recorded ${number(full)} views. Compare the strongest episode's opening and title with a similar episode, then test one packaging change. Use the collected reach and retention data when available; incomplete API coverage does not establish that a title or thumbnail caused a change.`,
    '## Coverage and interpretation',
    '- Analytics dates use Pacific time. Report delivery uses America/Chicago, including daylight saving time. September 1–5 is the initial partial week.\n- Daily watch minutes are returned as integers; their sum can differ from an independent period-total query. No average duration is calculated by dividing public views into watch time.\n- Season labels and video titles alone are not evidence that Shorts viewers became episode viewers. No causal growth claim is made.\n- The November 16, 2026 co-view methodology change can affect comparisons spanning that date. Preserve reported values; engaged views provide an additional comparison, not a complete correction.\n- Later runs refresh overlapping historical dates and rebuild these reports. Monthly totals use dated weekly records clipped to the calendar month, avoiding overlap.',
    `Machine-readable summary: [report JSON](${report.kind}-${report.start}.json). [YouTube metric definitions](https://developers.google.com/youtube/analytics/metrics).`,
  ];
  return sections.filter(Boolean).join('\n\n') + '\n';
}

export function renderIndex(history: { weekly: Period[]; monthly: Period[] }, generatedAt: string): string {
  const list = (reports: Period[]) => [...reports].reverse().map(r => `- [${r.start} through ${r.end}](${r.kind}/${r.kind}-${r.start}.md) — ${r.open ? 'open week' : r.complete ? 'daily rows available' : 'provisional'}; ${number(r.metrics.views)} observed views`).join('\n');
  return `# Sysop71 Gaming report archive\n\nWeekly: Sunday at midnight Central. Monthly: first day at midnight Central.\n\nHistory begins September 1, 2026. Updated ${generatedAt}. Historical reports are reconstructed from current API data; provisional reports are refreshed on subsequent runs.\n\n## Monthly reports\n\n${list(history.monthly)}\n\n## Weekly reports\n\n${list(history.weekly)}\n`;
}
