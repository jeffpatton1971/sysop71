import { mkdir, readFile, readdir, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { CHANNEL_ID, validateRange, type Bundle } from './youtube-analytics-lib';
import { HISTORY_START, buildHistory, dates, ledger, type Period } from './youtube-report-history';
import { extraSummary } from './youtube-extra-summary';
import { renderMarkdown, renderIndex } from './youtube-report-markdown';
import sharp from 'sharp';

function trendChart(report: Period): string {
  const all = dates(report.start, report.end), rows = new Map(report.days.map(d => [d.day, Number(d.channel.views)]));
  const maximum = Math.max(1, ...rows.values());
  const x = (i: number) => 42 + i / Math.max(1, all.length - 1) * 330;
  const y = (v: number) => 150 - v / maximum * 120;
  let points = '', marks = '', priorPresent = false;
  all.forEach((day, i) => {
    const value = rows.get(day);
    if (value === undefined) { priorPresent = false; return; }
    points += `${priorPresent ? 'L' : 'M'}${x(i)},${y(value)} `;
    marks += `<circle cx="${x(i)}" cy="${y(value)}" r="2" fill="currentColor"><title>${day}: ${value} views</title></circle>`;
    priorPresent = true;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="380" color="#20262c" viewBox="0 0 410 190" role="img" aria-label="Daily channel views. Missing dates appear as gaps." style="width:100%;max-width:820px;height:auto"><line x1="42" x2="372" y1="150" y2="150" stroke="currentColor" opacity=".4"/><text x="35" y="155" text-anchor="end" fill="currentColor" font-size="14">0</text><text x="35" y="35" text-anchor="end" fill="currentColor" font-size="14">${maximum}</text><path d="${points}" fill="none" stroke="currentColor" stroke-width="2"/>${marks}<text x="42" y="177" fill="currentColor" font-size="14">${report.start.slice(5)}</text><text x="372" y="177" text-anchor="end" fill="currentColor" font-size="14">${report.end.slice(5)}</text></svg>`;
}
async function main(): Promise<void> {
  const { values } = parseArgs({ options: { 'as-of': { type: 'string' }, archive: { type: 'string', default: '../youtube-report-archive' } } });
  const asOf = values['as-of'] || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  validateRange(asOf, asOf);
  if (asOf <= HISTORY_START) throw new Error('As-of date must be after September 1, 2026.');
  const archive = path.resolve(values.archive!);
  const sources = path.join(archive, 'sources');
  await mkdir(sources, { recursive: true });
  const input = path.resolve('.tmp/youtube-reports');
  for (const entry of await readdir(input, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    let bundle: Bundle;
    try { bundle = JSON.parse(await readFile(path.join(input, entry.name, 'reports.json'), 'utf8')); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue; throw error; }
    if (bundle.channelId !== CHANNEL_ID || !/^[a-f0-9]{32}$/.test(bundle.requestId)) throw new Error('Unexpected source identity.');
    if (!bundle.complete) continue;
    await writeFile(path.join(sources, `${bundle.requestId}.json`), JSON.stringify(bundle));
  }
  const bundles: Bundle[] = [];
  for (const file of await readdir(sources)) if (/^[a-f0-9]{32}\.json$/.test(file)) {
    const bundle = JSON.parse(await readFile(path.join(sources, file), 'utf8')) as Bundle;
    if (bundle.channelId !== CHANNEL_ID) throw new Error('Unexpected archived channel.');
    bundles.push(bundle);
  }
  if (!bundles.length) throw new Error('No successful source collections available.');
  const history = buildHistory(ledger(bundles), asOf);
  const titles = new Map(bundles.sort((a, b) => a.collectedAt.localeCompare(b.collectedAt)).flatMap(b => b.videos.map(v => [v.id, v.title] as const)));
  const generatedAt = new Date().toISOString();
  const atomicWrite = async (file: string, body: string) => {
    const temporary = `${file}.${process.pid}.tmp`;
    await writeFile(temporary, body);
    await rename(temporary, file);
  };
  for (const report of [...history.weekly, ...history.monthly]) {
    const dir = path.join(archive, report.kind);
    await mkdir(dir, { recursive: true });
    const stem = path.join(dir, `${report.kind}-${report.start}`);
    const extra = extraSummary(bundles, report.start, report.end);
    await atomicWrite(`${stem}.json`, JSON.stringify({ ...report, extra, generatedAt, asOf }, null, 2));
    await atomicWrite(`${stem}.md`, renderMarkdown(report, titles, generatedAt, extra));
    await sharp(Buffer.from(trendChart(report))).flatten({ background: '#ffffff' }).png().toFile(`${stem}-views.png`);
  }
  await atomicWrite(path.join(archive, 'README.md'), renderIndex(history, generatedAt));
  await atomicWrite(path.join(archive, 'history.json'), JSON.stringify({ asOf, generatedAt, weekly: history.weekly.map(r => ({ start: r.start, end: r.end, complete: r.complete, open: r.open, metrics: r.metrics })), monthly: history.monthly.map(r => ({ start: r.start, end: r.end, complete: r.complete, metrics: r.metrics })) }, null, 2));
  console.log(`Saved ${history.weekly.length} weekly and ${history.monthly.length} monthly reports: ${path.join(archive, 'README.md')}`);
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Report history failed.'); process.exitCode = 1; });
