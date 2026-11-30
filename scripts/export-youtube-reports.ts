import { mkdir, readFile, readdir, writeFile, copyFile, unlink } from 'node:fs/promises';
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
export function validateReportText(text: string): void {
  if (/\b[A-Za-z]:[\\/]|file:\/\/|access_token|refresh_token|client_secret/i.test(text)) throw new Error('Report contains local paths or credential-like fields; review before export.');
}
async function main() {
  const { values } = parseArgs({ options: { archive: { type: 'string', default: '../youtube-report-archive' } } });
  const archive = path.resolve(values.archive!), destination = path.resolve('reports/youtube');
  await mkdir(destination, { recursive: true });
  for (const kind of ['weekly', 'monthly']) {
    const target = path.join(destination, kind); await mkdir(target, { recursive: true });
    for (const name of await readdir(path.join(archive, kind))) {
      if (!/^(weekly|monthly)-\d{4}-\d{2}-\d{2}(-feedback)?\.(md|json)$/.test(name) && !/^(daily-views-\d{4}-\d{2}-\d{2}|(weekly|monthly)-\d{4}-\d{2}-\d{2}-views)\.png$/.test(name)) continue;
      const from = path.join(archive, kind, name), to = path.join(target, name);
      if (name.endsWith('.json')) {
        const summary = publicSummary(JSON.parse(await readFile(from, 'utf8')));
        await writeFile(to, JSON.stringify(summary, null, 2));
      } else if (name.endsWith('.md')) {
        const markdown = await readFile(from, 'utf8');
        validateReportText(markdown);
        await writeFile(to, markdown);
        // Only remove a legacy HTML file after its Markdown replacement is saved.
        await unlink(to.replace(/\.md$/, '.html')).catch(error => { if (error.code !== 'ENOENT') throw error; });
      } else await copyFile(from, to);
    }
  }
  await copyFile(path.join(archive, 'history.json'), path.join(destination, 'history.json'));
  const history = JSON.parse(await readFile(path.join(archive, 'history.json'), 'utf8'));
  const lines = ['# Sysop71 Gaming growth reports', '', 'Read the weekly and monthly reports directly in GitHub. This repository is public, so these reports are public too. Raw API bundles and credentials remain outside Git.', '', 'These reports are for repository review only. They are not included in the live site, its navigation, or its deployment package.', '', 'Monthly AI review and GitHub recommendation issues are a possible future addition; no issue publishing is enabled.', '', '## Reports', ''];
  for (const kind of ['monthly', 'weekly']) for (const r of [...history[kind]].reverse()) {
    lines.push(`- [${kind}: ${r.start}–${r.end}](${kind}/${kind}-${r.start}.md) ([data](${kind}/${kind}-${r.start}.json))${r.open ? ' — open week' : r.complete ? '' : ' — provisional'}`);
    const feedback = `${kind}-${r.start}-feedback.md`;
    if ((await readdir(path.join(destination, kind))).includes(feedback)) lines.push(`  - [Analysis and growth experiments](${kind}/${feedback})`);
  }
  await writeFile(path.join(destination, 'README.md'), lines.join('\n') + '\n');
  await unlink(path.join(destination, 'index.html')).catch(error => { if (error.code !== 'ENOENT') throw error; });
  console.log(`Exported readable reports and summaries: ${destination}`);
}
if (process.argv[1]?.endsWith('export-youtube-reports.ts')) main().catch(error => { console.error(error instanceof Error ? error.message : 'Report export failed.'); process.exitCode = 1; });
