import { mkdir, readFile, readdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import type { Period } from './youtube-report-history';

// Explicitly authorized readable report archive for the public site repository.
// Raw bundles, credentials, download URLs and local machine paths are never copied.
export function publicSummary(report: Period & { generatedAt: string; asOf: string; extra?: unknown }) {
  return { kind: report.kind, start: report.start, end: report.end, due: report.due,
    generatedAt: report.generatedAt, asOf: report.asOf, complete: report.complete, open: report.open,
    missingDates: report.missingDates, metrics: report.metrics, formats: report.formats, previous: report.previous,
    weeklySegments: report.weeklySegments,
    daily: report.days.map(d => ({ day: d.day, views: d.channel.views, engagedViews: d.channel.engagedViews,
      estimatedMinutesWatched: d.channel.estimatedMinutesWatched, subscribersGained: d.channel.subscribersGained, subscribersLost: d.channel.subscribersLost })), extra: report.extra };
}
export function validatePublicHtml(html: string): void {
  if (/\b[A-Za-z]:[\\/]|file:\/\/|access_token|refresh_token|client_secret/i.test(html)) throw new Error('Report contains local paths or credential-like fields; review before export.');
}
async function main() {
  const { values } = parseArgs({ options: { archive: { type: 'string', default: '../youtube-report-archive' } } });
  const archive = path.resolve(values.archive!), destination = path.resolve('reports/youtube');
  await mkdir(destination, { recursive: true });
  for (const kind of ['weekly', 'monthly']) {
    const target = path.join(destination, kind); await mkdir(target, { recursive: true });
    for (const name of await readdir(path.join(archive, kind))) {
      if (!/^(weekly|monthly)-\d{4}-\d{2}-\d{2}(-feedback)?\.(html|json)$/.test(name) && !/^daily-views-\d{4}-\d{2}-\d{2}\.png$/.test(name)) continue;
      const from = path.join(archive, kind, name), to = path.join(target, name);
      if (name.endsWith('.json')) {
        const summary = publicSummary(JSON.parse(await readFile(from, 'utf8')));
        await writeFile(to, JSON.stringify(summary, null, 2));
      } else if (name.endsWith('.html')) {
        const html = await readFile(from, 'utf8');
        validatePublicHtml(html);
        await writeFile(to, html);
      } else await copyFile(from, to);
    }
  }
  await copyFile(path.join(archive, 'index.html'), path.join(destination, 'index.html'));
  await copyFile(path.join(archive, 'history.json'), path.join(destination, 'history.json'));
  const history = JSON.parse(await readFile(path.join(archive, 'history.json'), 'utf8'));
  const lines = ['# Sysop71 Gaming growth reports', '', 'Weekly and monthly reports stored by request in the sysop71.com repository. These files are public. Raw API bundles and credentials remain outside Git.', '', 'The HTML archive is not automatically a route on the live website. Publishing a website view is a separate change.', '', '## Reports', ''];
  for (const kind of ['monthly', 'weekly']) for (const r of [...history[kind]].reverse()) {
    lines.push(`- [${kind}: ${r.start}–${r.end}](${kind}/${kind}-${r.start}.html) ([data](${kind}/${kind}-${r.start}.json))${r.complete ? '' : ' — provisional'}`);
    const feedback = `${kind}-${r.start}-feedback.html`;
    if ((await readdir(path.join(destination, kind))).includes(feedback)) lines.push(`  - [Analysis and growth experiments](${kind}/${feedback})`);
  }
  await writeFile(path.join(destination, 'README.md'), lines.join('\n') + '\n');
  console.log(`Exported readable reports and summaries: ${destination}`);
}
if (process.argv[1]?.endsWith('export-youtube-reports.ts')) main().catch(error => { console.error(error instanceof Error ? error.message : 'Report export failed.'); process.exitCode = 1; });
