import test from 'node:test';
import assert from 'node:assert/strict';
import MarkdownIt from 'markdown-it';
import { buildHistory, type DayRecord } from '../../scripts/youtube-report-history';
import { renderMarkdown } from '../../scripts/youtube-report-markdown';

test('GitHub Markdown preserves title characters and explicit missing-day coverage', () => {
  const day: DayRecord = { day: '2026-09-01', source: 'fixture', collectedAt: 'now', channel: { views: 5, engagedViews: 3, estimatedMinutesWatched: 8, subscribersGained: 0, subscribersLost: 0 }, formats: [], traffic: [], devices: [], videos: [{ video: 'v1', creatorContentType: 'videoOnDemand', views: 5, engagedViews: 3, estimatedMinutesWatched: 8 }] };
  const report = buildHistory([day], '2026-09-06').weekly[0];
  const md = renderMarkdown(report, new Map([['v1', 'A | B [test] <tag> *stars*']]), '2026-09-06', { bulk: [], retention: [], notes: [] });
  const html = new MarkdownIt().render(md);
  assert.match(html, /A \| B \[test\] &lt;tag&gt; \*stars\*/);
  assert.match(md, /2026-09-02 \| Missing \| Missing \| Missing/);
  assert.match(md, /\[Report archive\]\(\.\.\/README.md\)/);
  assert.match(md, /weekly-2026-09-01-views.png/);
  assert.ok(!md.includes('.html'));
  assert.ok(!html.includes('<tag>'));
});
