# Sysop71 Gaming: December 6–12 growth review

[Report archive](../README.md) · [Weekly tables](weekly-2026-12-06.md) · [JSON summary](weekly-2026-12-06.json)

Prepared December 13, 2026, for the Sunday midnight America/Chicago report. All activity dates below are YouTube reporting days in America/Los_Angeles. Source: the [successful read-only collection](https://github.com/jeffpatton1971/sysop71/actions/runs/49074713906), requested September 14–December 12 and collected December 13 at 06:04 UTC. Earlier archived data preserves September 1–13.

**Provisional: core analytics cover December 6–10 only. December 11–12 are missing, not zero.** Thumbnail and end-screen files separately cover December 6–11. Retention queries requested December 6–12; their response does not establish complete daily coverage for that window.

## What changed

Full-length views fell from 259 to 92 on matched Sunday–Thursday dates, a **64.5% decline**. Engaged full-length views fell from 110 to 48 (56.4%). This is a decline in full-length activity, not a change driven by Shorts: Shorts contributed just one view this period.

Metadata confirms S2E69 was published December 9 Central and S2E70 December 10, following S2E68 on December 4. S2E71–73 were published December 11–12, outside the available core daily rows. The upload pause is relevant context, but these observational totals cannot isolate its effect or establish an algorithmic penalty. New episodes also have unequal time to accumulate views.

| Metric | Dec 6–10 (Sun–Thu) | Nov 29–Dec 3 (Sun–Thu) | Change |
| --- | ---: | ---: | ---: |
| Channel views | 93 | 264 | −64.8% |
| Engaged views | 49 | 112 | −56.3% |
| Watch minutes, daily channel sums | 73 | 158 | −53.8% |
| Net subscribers | +1 | +2 | −1 |
| Full-length views | 92 | 259 | −64.5% |
| Full-length engaged views | 48 | 110 | −56.4% |
| Full-length watch minutes, daily format sums | 73 | 157 | −53.5% |
| Shorts views / engaged views | 1 / 1 | 5 / 2 | Small counts |

The current watch-time total is **1 hour 13 minutes**, calculated from integer-minute daily channel rows. It is not an independent aggregate watch-time query. Rounding at different dimensions can produce different sums: the prior matched channel total is 158 minutes versus 157 in full-length rows and zero whole minutes in Shorts rows. Zero whole minutes does not establish zero seconds watched. Average-duration metrics have not been averaged or reconstructed by dividing watch time by public views.

## Previous complete week and four-week context

| Complete week (Pacific dates) | Channel views | Full-length views | Full-length engaged views | Channel watch minutes | Net subscribers | Full-length views, Sun–Thu only |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Nov 8–14](weekly-2026-11-08.md) | 30 | 27 | 18 | 39 | −1 | 14 |
| [Nov 15–21](weekly-2026-11-15.md) | 42 | 40 | 20 | 89 | −1 | 17 |
| [Nov 22–28](weekly-2026-11-22.md) | 301 | 300 | 182 | 530 | 0 | 143 |
| [Nov 29–Dec 5](weekly-2026-11-29.md) | 339 | 334 | 129 | 203 | +2 | 259 |

The four complete weeks averaged 25.0 full-length views per calendar day; their matched Sunday–Thursday windows averaged 108.25 full-length views. This week's 92 is below that matched average, but above the first two windows. The latest complete week gained full-length views over November 22–28 while losing engaged views and watch time; higher public views alone did not indicate stronger viewing depth.

![Full-length views on matched Sunday–Thursday dates across five weeks.](daily-views-2026-12-06.png)

**Methodology boundary:** the four-week baseline crosses November 16, when YouTube began including television co-views in public views and watch time; engaged views exclude co-views. Treat the early-to-late November rise as descriptive, not a clean growth estimate. The primary December comparison is entirely after this change. [Google revision history](https://developers.google.com/youtube/reporting/revision_history?hl=en).

## Episodes and discovery

These are viewing totals during December 6–10, not equal-age launch comparisons or lifetime totals.

| Episode | Views | Engaged views | Watch minutes, daily video sums |
| --- | ---: | ---: | ---: |
| [S2E68: Constructing the Zombie Farm Water System](https://www.youtube.com/watch?v=NLc7UDy__1U) | 23 | 4 | 32 |
| [S2E65: Lost in the Deep Dark](https://www.youtube.com/watch?v=Wmlhab9TW-Y) | 4 | 4 | 13 |
| [S2E69: Activating the Zombie Farm for the First Time](https://www.youtube.com/watch?v=CP0ki6aSlnQ) | 25 | 19 | 12 |
| [S2E70: Improving the Zombie Farm](https://www.youtube.com/watch?v=ubiIQm8sKaw) | 17 | 16 | 11 |

S2E68 led watch minutes, while S2E69 led views and engaged views and received the one attributed subscriber gain. Small counts and different episode ages limit rankings.

| Full-length discovery source | Dec 6–10 views | Nov 29–Dec 3 views | Dec 6–10 engaged views |
| --- | ---: | ---: | ---: |
| Related videos | 41 | 128 | 37 |
| Home and subscription feeds | 38 | 112 | 4 |
| YouTube search | 7 | 14 | 3 |
| Channel pages | 3 | 1 | 1 |
| Direct / other | 3 | 3 | 3 |
| Other YouTube pages | 0 returned | 1 | 0 returned |

Related videos and Home/subscription feeds together supplied 79 of 92 full-length views (85.9%). The API's SUBSCRIBER category includes Home and subscription feeds; it is not a count of views exclusively from subscribers. Aggregate traffic does not establish Shorts-to-episode conversion.

## Reach, retention, and end screens

**Thumbnail reach, December 6–11:** 7,997 impressions and **0.74% impression-weighted CTR**, versus 10,516 impressions and 0.67% for the matching November 29–December 4 six-day window. Impressions declined 24.0%, while CTR increased about 0.07 percentage points. This is a separate six-day comparison, not an explanation of the five-day core totals.

| Episode | Dec 6–11 impressions | Weighted CTR |
| --- | ---: | ---: |
| S2E69 | 3,553 | 0.70% |
| S2E70 | 2,962 | 0.47% |
| S2E71 | 621 | 0.81% |
| S2E68 | 319 | 0.94% |

CTR is calculated as `100 × sum(impressions × returned CTR) / sum(impressions)`, not an average of row percentages. The returned scale was checked against live rows: four impressions with 0.25 and seven with 0.142857 correspond to one impression-derived click each; 1 means 100%, not 1%. The current weighted numerator is 59 and denominator 7,997. These are registered thumbnail impressions, not every opportunity to encounter a video. [Google Reporting API metric definitions](https://developers.google.com/youtube/reporting/v1/reports/metrics).

**Retention:** two curves returned and five selected-video requests were empty for the December 6–12 requested window. S2E69's audience-watch ratio was 0.2632 at 3% elapsed (about 36 seconds), falling to 0.1579 at 5% (about 60 seconds). S2E70's ratio was 0.4375 at 2% elapsed (about 39 seconds) and 0.125 at 5% (about 98 seconds). These small-sample curves suggest testing the opening, but do not prove viewers disliked any specific scene. Curves are not averaged; empty responses and absent segments are not zero. Ratios measure segment viewing, may include replay, and are not unique-viewer survival probabilities. [Google retention definitions](https://developers.google.com/youtube/analytics/metrics#audienceWatchRatio).

**End screens:** the overall download ended with HTTP 429 while retrieving historical files. Valid files for all six dates December 6–11 were retained: **3 element impressions, 0 clicks** (0/3). December 12 is missing. This is too little exposure to judge effectiveness. Some older end-screen dates remain unavailable; collection success for core metrics must not conceal that partial bulk error.

Reach files currently span October 31–December 11. Newly created bulk jobs have limited backfill; this does not establish recoverable September impressions. No manual Studio export is needed for these supported metrics.

## Two experiments for the next two weeks

1. **Test a clearer thumbnail on S2E70, December 13–26.** It received 2,962 impressions at 0.47% CTR. Use a frame showing the farm's visible result with one clear focal point; hold its title fixed and record the change date. After seven observed days, compare that video's impression-weighted CTR, impressions, and engaged views with its own seven pre-change observed days. Recheck at 14 days. A tentative target is at least 0.70% CTR with 1,000 post-change impressions; if exposure is smaller, call it inconclusive. This is a before/after hypothesis, not a controlled attribution claim; the baseline above covers fewer days and must be refreshed for that test.

2. **Test a calm, immediate opening on the next two full-length episodes, December 13–26.** Show the episode's goal or result in the first 15–20 seconds while preserving the relaxing style, then move directly into gameplay. For each video separately, inspect the API retention bucket nearest 30–40 seconds and 5% elapsed in the next two weekly windows. A tentative target is an audience-watch ratio above 0.50 near 30–40 seconds, compared with the current 0.2632 and 0.4375 samples. Track engaged views alongside it and treat fewer than 30 engaged views per episode as exploratory. Compare similar lengths and ages where possible; do not blend curves or treat a seven-day calendar query as seven days since publication.

These are proposed experiments; this report does not assume any earlier recommendation was implemented. End-screen optimization can wait for more exposure rather than treating three impressions as a reliable test.

## Reconciliation and reproducibility

- November 22–28 is now complete: **301 views, 182 engaged views, 530 daily-summed watch minutes**, replacing the prior six-day 265 / 158 / 440 totals. The earlier feedback remains a dated interpretation of its original coverage.
- November 29–December 5 is now complete: **339 views, 131 engaged views, 203 watch minutes, +2 net subscribers**. Its previously empty provisional period was missing data, not zero activity.
- [November's calendar-month report](../monthly/monthly-2026-11-01.md) now includes all 30 days: 525 views, 301 engaged views, 756 daily-summed watch minutes, net −1. Monthly totals use daily contributions clipped to month boundaries; weeks are never counted twice.
- Reports from September 1 onward are reconstructions from the archived data currently available, not historical snapshots. September 1–5 remains the intentionally short first week. This refresh covered September 14 onward and retained the earlier archive for September 1–13.
- The linked weekly JSON provides channel daily totals, format totals, bulk coverage, and retention curves. Public reports contain summaries only; raw source bundles remain in the private archive. These reports are for GitHub review and are excluded from the website.
