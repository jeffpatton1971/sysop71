[Report archive](../README.md) · [Detailed weekly report](weekly-2026-11-22.md)

# Sysop71 Gaming growth review

November 22–28, 2026. Prepared November 29, Central time.

**Full-length viewing has increased sharply, led by S2E59 and related-video discovery.** This is a promising result to test again, not yet evidence of sustained growth.

**Provisional:** YouTube has returned November 22–26 only. November 27–28 are missing, not zero. Comparisons below use Sunday–Thursday in each period; all four baseline weeks have complete seven-day data.

| Metric | Nov 22–26 | Nov 15–19 | Previous four weeks: Sun–Thu average |
| --- | --- | --- | --- |
| Views | 144 | 19 | 27.5 |
| Full-length views | 143 | 17 | 24.75 |
| Engaged views, all formats | 77 | 7 | 13.5 |
| Watch minutes, summed daily rows | 196 | 44 | 44.75 |

Current net subscribers: 0, with no gains or losses recorded. Shorts contributed one view and no engaged views. The four baseline weeks are October 25–31, November 1–7, November 8–14 and November 15–21. Their full-week views were 56, 39, 30 and 42; no five-day percentage change is calculated against those seven-day totals.

## Daily views

![November 22–26 daily views: 10, 11, 63, 34, 26. November 27–28 are missing.](daily-views-2026-11-22.png)

November 24 supplied 154 of the 196 reported daily watch minutes. That concentration means the weekly improvement depends heavily on one day.

## What appears to be working

- **The Warden Spawned Right Next to Me! — S2E59:** 63 views, 37 engaged views and 141 watch minutes summed from per-video daily rows. It is the strongest current candidate for a closely related follow-up.
- **I'm Finally Learning How to Navigate the Ancient City — S2E58:** 44 views, 13 engaged views and 20 reported watch minutes. The two titles offer a useful comparison, but differing release dates, exposure and traffic prevent a causal title-quality verdict.
- **Related videos:** 62 full-length views and 50 engaged views. Home/subscription feeds brought 59 views and 16 engaged views; search brought 11 views and 3 engaged views. Recommendation traffic, rather than search or Shorts, is the main current source of engaged viewing.

## Two experiments to prioritize

1. **Test another specific Ancient City story over the next two episodes.** Preserve the calm ASMR delivery, and describe the actual obstacle or event in the title. S2E59 provides a stronger candidate than a generic “more progress” theme, but topic and title effects remain hypotheses. Measure each episode's first seven days of engaged views and watch time against S2E58 and S2E59 at the same age. Use API impressions and CTR when available to distinguish more exposure from better packaging; review retention before changing the opening.
2. **Test a clear route to the next episode for 14 days.** Review S2E59 and the next relevant upload for a specific next-video end screen and one quiet invitation to continue. Record the existing configuration before making a change. Measure end-screen element clicks/click rate and subsequent episode viewing; monitor subscriber gains separately. Existing related-video traffic supports testing continuation, but does not prove that end screens caused the current growth. [YouTube end-screen guidance and measurement](https://support.google.com/youtube/answer/6388789).

No prior recommendation is assumed to have been implemented. These are proposed experiments, not completed changes or growth guarantees.

## Additional evidence: API update, November 29

**November 30 setup update:** Google Reporting API access is now verified. Thumbnail reach and end-screen reporting jobs both exist and are awaiting initial files. The collector selected the end-screen version offered by this channel. Retention returned four video curves for November 23–29; that window differs from this weekly report. No further API enablement or recurring manual export is required for these implemented reports. The November 29 status below records the earlier setup state.

The analysis above uses the November 22–26 observations collected earlier today. A subsequent collector update now requests these additional metrics automatically; recurring manual exports are no longer the default.

- Thumbnail impressions and CTR, plus end-screen impressions and clicks, are configured through the YouTube Reporting API. The live request is currently blocked because that API is disabled in the existing Cloud project. Once enabled, initial files can take 48 hours and new jobs normally provide about 30 days of history. Missing coverage remains explicit.
- The live Analytics request returned retention curves for S2E59, S2E58 and S2E56 for November 22–28. These are calendar-window observations, not each video's first seven days, and do not establish a title effect. Available curves appear in the weekly JSON.
- The two proposed experiments remain hypotheses. Review reach, retention and continuation metrics on matching dates before attributing any improvement to a change. [Reporting API metrics](https://developers.google.com/youtube/reporting/v1/reports/channel_reports).

## Revisions and limits

The previously provisional November 15–21 report is now complete: 42 views, 20 engaged views, 89 daily-summed watch minutes and net −1 subscriber. Its earlier 19 views covered November 15–19 only. Other prior weekly headline metrics were unchanged in this refresh.

Reporting days use Pacific time; delivery uses Central time. Watch time here sums integer-minute daily API rows: 196 minutes is about 3.27 hours, not an independently queried weekly total. Per-video and traffic sums can differ because of aggregation granularity. The November 16 co-view methodology change affects comparisons spanning that date; the four-week baseline crosses it. Engaged views are additional evidence, not a complete correction. No average duration is calculated from public views. [Metric definitions](https://developers.google.com/youtube/analytics/metrics).

Sources: [current weekly data](weekly-2026-11-22.json), dated weekly files in this archive, and the earlier November 29, 2026 collection at 06:01:19 UTC. The linked weekly summary may include later revisions.
