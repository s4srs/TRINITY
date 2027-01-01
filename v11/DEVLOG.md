# Trinity development log
## 0.1 (Phase 1, not yet tested on a device)
Done: navigation, responsive layout, date selection, daily intention/reflection/gratitude (autosave), past intentions (latest 14), birth details form, JSON backup/restore, schema v1, offline cache.
Not done: Time, Sadhana, Life, astrology calculations, insights, dashboard totals, CSV export, backup encryption.
Before schema v2: add an automatic pre-migration backup.
## 0.2 Time
One-tap timer, manual and backdated entries, edit, delete, custom categories, daily goal, streak, 7-day, month and year totals. Schema v2 adds a store only.
Not done: countdown/focus/meditation timers, weekly/monthly/yearly goals, calendar grid, planned-vs-actual chart, CSV.
## 0.3 Tasks
Three priority levels; one-time with deadline, daily and weekly (Monday to Sunday) tasks; streaks; overdue marking; Home summary. Schema v3 adds a store only. No phone reminders yet.
## 0.4
Evening check-in, weekly review, japa counter, meditation journal, natal positions, Vimshottari to pratyantar, transits, Moon-based daily note. Schema v4 adds stores only.
Not done: divisional charts, yogas, aspects, full horoscope sections.
## 0.5
City picker (India), own audio files (not in backups), saved YouTube links. Schema v5 adds a store only.
## 0.6
D9, D10, dignity, retrograde, antardasha list, JHora text notes, chart chat (Claude sign-in when hosted here, own API key when self-hosted).
## 0.7
Import full horoscope JSON from jagannathahora.com (independent of desktop JHora); chat receives a shortened copy. get-chart.html fetches it.
## 0.8
Life tab: check-in, daily remedy, practice setter, habit analysis, manual screen time, spending and budget. Schema v6 adds stores only.
## 0.9
Food and water log, saved foods, daily totals, energy split, seven-day averages. Schema v7 adds a store only.
Not done: editing a food entry, custom meal names, body measurements and exercise log.
## 0.10 Astrology engine boundary
The existing approximate Astronomy Engine calculations now sit behind `astro-engine.js`. The provider interface is replaceable; no Swiss Ephemeris/AGPL code or licence change is included. Existing calculations and IndexedDB schema remain unchanged. The service-worker cache was bumped so installed PWAs fetch the new module.

## Install
Upload all files to any HTTPS static host, open in Chrome on Android, then menu > Add to Home screen / Install app.
Data belongs to that web address: export a backup before moving hosts.

## 0.11 Personalised Jyotish analysis engine
Added a deterministic interpretation module for whole-sign house lordships, natural Parashari graha drishti, dignity, combustion approximation, retrograde motion estimate, conjunctions, instant Panchanga, active Vimshottari stack and transparent daily synthesis across work, resources, relationships, body/routine and sadhana. A matching imported Jagannatha Hora JSON supplies its exact Vimshottari sequence as a calibration reference; mismatched birth profiles are not used. No database schema or existing records changed. The daily scores are explicitly heuristic, not a classical Shadbala calculation or guaranteed prediction. The service-worker cache was bumped and the new module added to precache.

Validation: the Jyotish engine was syntax-checked and its JHora calibration/Panchanga smoke tests passed against the imported Amravati reference chart (Jupiter/Saturn/Rahu active on 2027-01-02; next PD transition 2027-01-20 13:31 IST; natal Panchanga labels matched JHora). Added a Node test file and a GitHub Actions validation workflow; verify the workflow run in Actions after the branch push.

The matched JHora reference now also contributes Shadbala totals/required ratios, Bhava Bala, Sarvashtakavarga bindus for transit signs, imported yoga/dosha summaries, and D9/D10 placements. These reference-only layers are used only when the exported birth details match the saved profile. Tests cover this path.

Daily synthesis now weights matching JHora Shadbala ratios, relevant Bhava Bala, transit-sign Sarvashtakavarga bindus and D9 Vargottama status; imported JHora retrograde/combustion/dignity state lists take precedence over estimates when available. The latest test also validates these imported planetary states.

The old generic favourable-day label was removed from the chart overview; the full daily synthesis is now the single source for category-level daily guidance.

Release cache: bumped the service-worker cache to `trinity-v14-jyotish-intelligence` after all engine/UI edits so existing installed PWAs refresh the new module and report.
